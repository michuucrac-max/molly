import "dotenv/config";
import pg from "pg";
import fs from "node:fs/promises";
import path from "node:path";

const { Pool } = pg;
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("[BIXIE][STORAGE-AUDIT] Falta DATABASE_URL. No se imprimió ningún dato de conexión.");
  process.exit(1);
}

const root = process.cwd();
const excludedRootFiles = new Set(["package.json", "package-lock.json", "developers.json", "release-notes.json"]);
const storageKeyAliases = new Map([
  [".molly-data/command-usage.json", "molly-command-usage-v1"],
  ["command-usage.json", "molly-command-usage-v1"]
]);
const filePattern = /[.]json(?:[.](?:bak|tmp))?$/i;
const collectionFields = [
  "users", "globalUsers", "guilds", "servers", "bots", "items", "posts",
  "commands", "days", "marriages", "sent", "verification", "autoReactions",
  "autoReactionSettings", "rankRewards", "guildEvents", "guildLanguages",
  "security", "xpSettings", "giveaways", "channelIds", "activityRoleRules"
];

function quoteIdentifier(value) {
  return '"' + String(value).replaceAll('"', '""') + '"';
}

async function scanJsonFiles(directory, relativePrefix = "", recursive = false) {
  const found = [];
  let entries;
  try { entries = await fs.readdir(directory, { withFileTypes: true }); }
  catch (error) {
    if (error.code === "ENOENT") return found;
    throw error;
  }

  for (const entry of entries) {
    const absolute = path.join(directory, entry.name);
    const relative = path.posix.join(relativePrefix, entry.name);
    if (entry.isDirectory()) {
      if (recursive) found.push(...await scanJsonFiles(absolute, relative, true));
      continue;
    }
    if (!entry.isFile() || !filePattern.test(entry.name)) continue;
    if (!relativePrefix && excludedRootFiles.has(entry.name)) continue;
    const stat = await fs.stat(absolute);
    found.push({ path: relative || entry.name, bytes: stat.size, modifiedAt: stat.mtime.toISOString() });
  }
  return found;
}

const pool = new Pool({
  connectionString,
  max: 1,
  connectionTimeoutMillis: 15000,
  idleTimeoutMillis: 10000
});

try {
  const identity = await pool.query("SELECT current_database() AS database_name, current_schema() AS schema_name");
  const db = identity.rows[0];
  const tableResult = await pool.query([
    "SELECT table_schema, table_name",
    "FROM information_schema.tables",
    "WHERE table_type = 'BASE TABLE'",
    "AND table_schema NOT IN ('information_schema', 'pg_catalog')",
    "ORDER BY table_schema, table_name"
  ].join(" "));

  const tables = [];
  for (const item of tableResult.rows) {
    const fullName = quoteIdentifier(item.table_schema) + "." + quoteIdentifier(item.table_name);
    const [countResult, columnsResult] = await Promise.all([
      pool.query("SELECT COUNT(*)::text AS row_count FROM " + fullName),
      pool.query([
        "SELECT column_name, data_type, udt_name, is_nullable",
        "FROM information_schema.columns",
        "WHERE table_schema = $1 AND table_name = $2",
        "ORDER BY ordinal_position"
      ].join(" "), [item.table_schema, item.table_name])
    ]);
    tables.push({
      schema: item.table_schema,
      name: item.table_name,
      rows: countResult.rows[0]?.row_count || "0",
      columns: columnsResult.rows.map(column => ({
        name: column.column_name,
        type: column.data_type === "USER-DEFINED" ? column.udt_name : column.data_type,
        nullable: column.is_nullable === "YES"
      }))
    });
  }

  let documents = [];
  const jsonStore = tableResult.rows.find(row => row.table_name === "molly_json_store");
  if (jsonStore) {
    const tableName = quoteIdentifier(jsonStore.table_schema) + "." + quoteIdentifier(jsonStore.table_name);
    const collectionSql = collectionFields.map(field =>
      "CASE WHEN jsonb_typeof(value -> '" + field + "') = 'object' " +
      "THEN (SELECT COUNT(*)::text FROM jsonb_object_keys(value -> '" + field + "')) " +
      "ELSE NULL END AS " + quoteIdentifier(field + "_count")
    ).join(", ");
    const storeSql = [
      "SELECT store_key,",
      "jsonb_typeof(value) AS value_type,",
      "pg_column_size(value)::text AS jsonb_bytes,",
      "CASE WHEN jsonb_typeof(value) = 'object'",
      "THEN ARRAY(SELECT key FROM jsonb_object_keys(value) AS keys(key) ORDER BY key LIMIT 80)",
      "ELSE ARRAY[]::text[] END AS top_level_keys,",
      collectionSql + ",",
      "updated_at",
      "FROM " + tableName,
      "ORDER BY store_key"
    ].join(" ");
    const result = await pool.query(storeSql);
    documents = result.rows.map(row => {
      const collectionCounts = {};
      for (const field of collectionFields) {
        const count = row[field + "_count"];
        if (count !== null && count !== undefined) collectionCounts[field] = count;
      }
      return {
        key: row.store_key,
        valueType: row.value_type,
        jsonbBytes: row.jsonb_bytes,
        topLevelKeys: row.top_level_keys || [],
        collectionCounts,
        updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null
      };
    });
  }

  const localFiles = [
    ...await scanJsonFiles(root, "", false),
    ...await scanJsonFiles(path.join(root, ".molly-data"), ".molly-data", true)
  ].sort((a, b) => a.path.localeCompare(b.path));

  const databaseKeys = new Set(documents.map(item => item.key));
  const localNames = new Set(localFiles.map(item => {
    const normalized = path.basename(item.path).replace(/[.]json(?:[.](?:bak|tmp))?$/i, ".json");
    return storageKeyAliases.get(item.path) || storageKeyAliases.get(normalized) || normalized;
  }));
  const report = {
    generatedAt: new Date().toISOString(),
    database: { name: db.database_name, currentSchema: db.schema_name },
    tables,
    jsonDocuments: documents,
    localJsonFiles: localFiles,
    reconciliationHints: {
      databaseDocumentCount: documents.length,
      localJsonFileCount: localFiles.length,
      localFilesWithoutMatchingDatabaseKey: localFiles.filter(file => {
        const normalized = path.basename(file.path).replace(/[.]json(?:[.](?:bak|tmp))?$/i, ".json");
        const mappedKey = storageKeyAliases.get(file.path) || storageKeyAliases.get(normalized) || normalized;
        return !databaseKeys.has(mappedKey) && !databaseKeys.has(normalized) && !databaseKeys.has(normalized.replace(/[.]json$/i, ""));
      }).map(file => file.path),
      databaseKeysWithoutSameNamedLocalFile: documents.filter(doc => !localNames.has(doc.key)).map(doc => doc.key)
    },
    privacy: {
      dataValuesIncluded: false,
      connectionStringIncluded: false,
      note: "Este informe contiene solo nombres de tablas/campos, cantidades, tamaños y fechas; no incluye valores de registros."
    }
  };

  const reportText = JSON.stringify(report, null, 2);
  const reportPath = path.join(root, ".molly-data", "storage-audit-report.json");
  await fs.mkdir(path.dirname(reportPath), { recursive: true });
  await fs.writeFile(reportPath, reportText + "\n", "utf8");
  console.log("[BIXIE][STORAGE-AUDIT] Informe de inventario (sin valores privados):");
  console.log(reportText);
  console.log("[BIXIE][STORAGE-AUDIT] Informe guardado en .molly-data/storage-audit-report.json");
} catch (error) {
  console.error("[BIXIE][STORAGE-AUDIT] Falló la inspección:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end().catch(() => {});
}
