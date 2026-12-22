import "dotenv/config";
import pg from "pg";
import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";

const { Pool } = pg;
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("[BIXIE][STORAGE-AUDIT] Falta DATABASE_URL. No se imprimió ningún dato de conexión.");
  process.exit(1);
}

const root = process.cwd();
const excludedRootFiles = new Set(["package.json", "package-lock.json", "developers.json"]);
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

function canonicalJson(value) {
  if (Array.isArray(value)) return "[" + value.map(canonicalJson).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonicalJson(value[key])).join(",") + "}";
  }
  return JSON.stringify(value);
}

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

function collectionCountsFor(value) {
  const counts = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return counts;
  for (const field of collectionFields) {
    const collection = value[field];
    if (collection && typeof collection === "object") counts[field] = String(Object.keys(collection).length);
  }
  return counts;
}

function normalizePostgresConnectionString(value) {
  try {
    const url = new URL(value);
    const sslMode = String(url.searchParams.get("sslmode") || "").toLowerCase();
    if (["prefer", "require", "verify-ca"].includes(sslMode)) {
      url.searchParams.set("sslmode", "verify-full");
    }
    return url.toString();
  } catch {
    return value;
  }
}

function compareVersionStrings(left, right) {
  const a = left.split(".").map(part => Number(part) || 0);
  const b = right.split(".").map(part => Number(part) || 0);
  for (let index = 0; index < Math.max(a.length, b.length); index++) {
    const difference = (a[index] || 0) - (b[index] || 0);
    if (difference) return difference;
  }
  return 0;
}

// Only exposes non-sensitive metadata needed to decide which copy is current.
// Status text and release-note descriptions are deliberately never printed.
function documentMetadataFor(key, value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;

  if (key === "status.json") {
    const statuses = Array.isArray(value.statuses) ? value.statuses : [];
    return {
      version: Number.isFinite(Number(value.version)) ? Number(value.version) : null,
      language: typeof value.language === "string" ? value.language : null,
      interval: Number.isFinite(Number(value.interval)) ? Number(value.interval) : null,
      statusesCount: statuses.length,
      statusTypes: [...new Set(statuses.map(item => String(item?.type || "unknown")))].sort()
    };
  }

  if (key === "release-notes.json") {
    const versions = Object.keys(value)
      .filter(version => /^\d+\.\d+\.\d+$/.test(version))
      .sort(compareVersionStrings);
    return {
      versionEntries: versions.length,
      latestVersions: versions.slice(-8).reverse()
    };
  }

  return null;
}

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
  connectionString: normalizePostgresConnectionString(connectionString),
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
      "SELECT store_key, value,",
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
        metadata: documentMetadataFor(row.store_key, row.value),
        contentHash: sha256(canonicalJson(row.value)),
        updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null
      };
    });
  }

  const localFiles = [
    ...await scanJsonFiles(root, "", false),
    ...await scanJsonFiles(path.join(root, ".molly-data"), ".molly-data", true)
  ].sort((a, b) => a.path.localeCompare(b.path));

  const primaryFiles = localFiles.filter(file => !/[.](?:bak|tmp)$/i.test(file.path));
  const backupFiles = localFiles.filter(file => /[.]bak$/i.test(file.path));
  const databaseByKey = new Map();
  for (const document of documents) databaseByKey.set(document.key, document);

  const localComparisons = [];
  for (const file of primaryFiles) {
    const normalized = path.basename(file.path).replace(/[.]json$/i, ".json");
    const dbKey = storageKeyAliases.get(file.path) || storageKeyAliases.get(normalized) || normalized;
    const dbDocument = databaseByKey.get(dbKey) || databaseByKey.get(normalized);
    let localValue = null;
    let parseError = null;
    try {
      localValue = JSON.parse(await fs.readFile(path.resolve(root, file.path), "utf8"));
    } catch (error) {
      parseError = error.message;
    }
    const localHash = parseError ? null : sha256(canonicalJson(localValue));
    localComparisons.push({
      path: file.path,
      databaseKey: dbDocument?.key || null,
      status: parseError ? "invalid_json" : !dbDocument ? "no_database_document" : localHash === dbDocument.contentHash ? "exact_match" : "different_content",
      localBytes: file.bytes,
      localContentHash: localHash,
      databaseContentHash: dbDocument?.contentHash || null,
      localCollectionCounts: parseError ? null : collectionCountsFor(localValue),
      databaseCollectionCounts: dbDocument?.collectionCounts || null,
      localMetadata: parseError ? null : documentMetadataFor(dbKey || normalized, localValue),
      databaseMetadata: dbDocument?.metadata || null,
      localTopLevelKeys: !parseError && localValue && typeof localValue === "object" && !Array.isArray(localValue) ? Object.keys(localValue).sort().slice(0, 80) : []
    });
  }

  const backupComparisons = [];
  for (const file of backupFiles) {
    const basePath = file.path.replace(/[.]bak$/i, "");
    const normalized = path.basename(basePath).replace(/[.]json$/i, ".json");
    const dbKey = storageKeyAliases.get(basePath) || storageKeyAliases.get(normalized) || normalized;
    const dbDocument = databaseByKey.get(dbKey) || databaseByKey.get(normalized);
    if (!dbDocument) {
      backupComparisons.push({ path: file.path, databaseKey: null, status: "no_database_document" });
      continue;
    }
    try {
      const backupValue = JSON.parse(await fs.readFile(path.resolve(root, file.path), "utf8"));
      const backupHash = sha256(canonicalJson(backupValue));
      backupComparisons.push({
        path: file.path,
        databaseKey: dbDocument.key,
        status: backupHash === dbDocument.contentHash ? "exact_match" : "different_content",
        backupCollectionCounts: collectionCountsFor(backupValue),
        databaseCollectionCounts: dbDocument.collectionCounts
      });
    } catch {
      backupComparisons.push({ path: file.path, databaseKey: dbDocument.key, status: "invalid_json" });
    }
  }

  const primaryMappedKeys = new Set(localComparisons.map(item => item.databaseKey).filter(Boolean));
  const comparisonSummary = {
    exactMatches: localComparisons.filter(item => item.status === "exact_match").length,
    differentContent: localComparisons.filter(item => item.status === "different_content").length,
    invalidJson: localComparisons.filter(item => item.status === "invalid_json").length,
    localOnly: localComparisons.filter(item => item.status === "no_database_document").length,
    databaseOnly: documents.filter(item => !primaryMappedKeys.has(item.key)).length,
    backupExactMatches: backupComparisons.filter(item => item.status === "exact_match").length,
    backupDifferentContent: backupComparisons.filter(item => item.status === "different_content").length
  };

  const databaseKeys = new Set(documents.map(item => item.key));
  const localNames = new Set(localFiles.map(item => {
    const normalized = path.basename(item.path).replace(/[.]json(?:[.](?:bak|tmp))?$/i, ".json");
    return storageKeyAliases.get(item.path) || storageKeyAliases.get(normalized) || normalized;
  }));
  let applicationVersion = null;
  try {
    const packageData = JSON.parse(await fs.readFile(path.join(root, "package.json"), "utf8"));
    applicationVersion = String(packageData.version || "") || null;
  } catch {}

  const report = {
    generatedAt: new Date().toISOString(),
    application: { version: applicationVersion },
    database: { name: db.database_name, currentSchema: db.schema_name },
    tables,
    jsonDocuments: documents,
    localJsonFiles: localFiles,
    localJsonComparisons: localComparisons,
    localBackupComparisons: backupComparisons,
    reconciliationHints: {
      databaseDocumentCount: documents.length,
      localJsonFileCount: localFiles.length,
      localFilesWithoutMatchingDatabaseKey: localFiles.filter(file => {
        const normalized = path.basename(file.path).replace(/[.]json(?:[.](?:bak|tmp))?$/i, ".json");
        const mappedKey = storageKeyAliases.get(file.path) || storageKeyAliases.get(normalized) || normalized;
        return !databaseKeys.has(mappedKey) && !databaseKeys.has(normalized) && !databaseKeys.has(normalized.replace(/[.]json$/i, ""));
      }).map(file => file.path),
      databaseKeysWithoutSameNamedLocalFile: documents.filter(doc => !localNames.has(doc.key)).map(doc => doc.key),
      semanticComparisonSummary: comparisonSummary
    },
    privacy: {
      dataValuesIncluded: false,
      connectionStringIncluded: false,
      note: "El informe compara el contenido mediante huellas SHA-256 y conteos estructurales, sin imprimir valores privados ni claves de usuario."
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
