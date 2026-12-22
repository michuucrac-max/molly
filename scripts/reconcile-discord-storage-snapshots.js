import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { createHash, scryptSync, createDecipheriv } from "node:crypto";
import { inflateRawSync } from "node:zlib";

const ROOT = process.cwd();
const EXPORT_PREFIX = "discord-storage-export-";
const DYNAMIC_FIELDS = new Set([
  "users", "globalUsers", "members", "guilds", "servers", "verification",
  "autoReactions", "autoReactionSettings", "rankRewards", "guildEvents",
  "guildLanguages", "security", "xpSettings", "giveaways", "activityRoleRules",
  "serverTagRoles", "interactionRoles", "channelIds", "botIds", "subscribers"
]);

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}
function canonicalJson(value) {
  if (Array.isArray(value)) return "[" + value.map(canonicalJson).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonicalJson(value[key])).join(",") + "}";
  }
  return JSON.stringify(value);
}
function parsePart(content, label) {
  const separator = content.indexOf("\n\n");
  if (separator < 0) throw new Error("Cabecera BXF incompleta: " + label);
  const headers = {};
  for (const line of content.slice(0, separator).split("\n")) {
    if (line === "BXF:02") { headers.format = "BXF:02"; continue; }
    const index = line.indexOf(":");
    if (index < 1) throw new Error("Cabecera BXF inválida: " + label);
    const key = line.slice(0, index);
    if (headers[key] !== undefined) throw new Error("Cabecera BXF duplicada: " + label);
    headers[key] = line.slice(index + 1);
  }
  const body = content.slice(separator + 2).trim();
  const match = /^(\d+)\/(\d+)$/.exec(headers.PART || "");
  if (headers.format !== "BXF:02" || !headers.RECORD || !headers.SHA256 ||
      !headers.TYPE || !headers.ENCODING || !match || !body ||
      !/^[A-Za-z0-9+/]*={0,2}$/.test(body)) {
    throw new Error("Parte BXF inválida: " + label);
  }
  return { headers, body, part: Number(match[1]), total: Number(match[2]), label };
}
function decryptPayload(buffer, headers, secret) {
  if (!secret || secret.length < 32) {
    throw new Error("BIXIE_STORAGE_SECRET no está disponible para validar un registro cifrado.");
  }
  const salt = Buffer.from(headers.SALT || "", "base64");
  const nonce = Buffer.from(headers.NONCE || "", "base64");
  const tag = Buffer.from(headers.TAG || "", "base64");
  const aad = Buffer.from(headers.AAD || "", "base64");
  if (salt.length !== 16 || nonce.length !== 12 || tag.length !== 16 || !aad.length) {
    throw new Error("Metadatos de cifrado inválidos.");
  }
  const key = scryptSync(secret, salt, 32);
  const decipher = createDecipheriv("aes-256-gcm", key, nonce);
  decipher.setAAD(aad);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(buffer), decipher.final()]);
}
function decodeGroup(parts, secret) {
  const ordered = [...parts].sort((a, b) => a.part - b.part);
  const first = ordered[0];
  if (!first || ordered.length !== first.total ||
      ordered.some((part, index) => part.part !== index + 1 || part.total !== first.total)) {
    throw new Error("Partes BXF incompletas en " + (first?.headers.RECORD || "registro"));
  }
  for (const part of ordered) {
    for (const key of ["TYPE", "RECORD", "SHA256", "ENCODING", "SALT", "NONCE", "TAG", "AAD", "CIPHER", "KDF"]) {
      if ((part.headers[key] || "") !== (first.headers[key] || "")) {
        throw new Error("Cabeceras BXF inconsistentes en " + first.headers.RECORD);
      }
    }
  }
  let packed = Buffer.from(ordered.map(part => part.body).join(""), "base64");
  if (first.headers.TYPE === "ENCRYPTED") {
    if (first.headers.CIPHER !== "AES-256-GCM" || first.headers.KDF !== "scrypt") {
      throw new Error("Esquema de cifrado no compatible.");
    }
    packed = decryptPayload(packed, first.headers, secret);
  } else if (first.headers.TYPE !== "OBFUSCATED" || first.headers.ENCODING !== "DEFLATE+BASE64") {
    throw new Error("Codificación BXF no compatible.");
  }
  const plain = inflateRawSync(packed);
  if (sha256(plain) !== first.headers.SHA256) throw new Error("Hash incorrecto en " + first.headers.RECORD);
  const parsed = JSON.parse(plain.toString("utf8"));
  if (parsed?.format !== "BXF" || parsed?.formatVersion !== 2) throw new Error("Payload BXF:02 inválido.");
  return parsed;
}
async function findLatestExport() {
  const base = path.join(ROOT, ".molly-data");
  const entries = await fs.readdir(base, { withFileTypes: true });
  const names = entries.filter(item => item.isDirectory() && item.name.startsWith(EXPORT_PREFIX))
    .map(item => item.name).sort().reverse();
  if (!names.length) throw new Error("No se encontró ninguna exportación BXF.");
  return path.join(base, names[0]);
}
function typeOf(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}
function safeKey(key, parent) {
  const value = String(key);
  if (/^v?\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/.test(value)) return value;
  if (DYNAMIC_FIELDS.has(parent) || /^\d{15,20}$/.test(value)) return "*";
  return /^[a-zA-Z_$][a-zA-Z0-9_$.-]{0,60}$/.test(value) ? value : "[clave]";
}
function compareStructures(databaseValue, localValue) {
  const counts = {
    localOnlyFields: 0,
    databaseOnlyFields: 0,
    scalarDifferences: 0,
    typeDifferences: 0,
    arrayLengthDifferences: 0
  };
  const examples = [];
  const pathCounts = {};
  const add = (kind, pathName, detail = "") => {
    counts[kind]++;
    const key = kind + ":" + (pathName || "$");
    pathCounts[key] = (pathCounts[key] || 0) + 1;
    if (examples.length < 25) examples.push({ kind, path: pathName || "$", detail });
  };
  function walk(db, local, pathName, parent = "", depth = 0) {
    if (depth > 16) return;
    const dbType = typeOf(db);
    const localType = typeOf(local);
    if (dbType !== localType) {
      add("typeDifferences", pathName, "DB=" + dbType + "; local=" + localType);
      return;
    }
    if (dbType === "object") {
      const dbKeys = Object.keys(db);
      const localKeys = Object.keys(local);
      const dbSet = new Set(dbKeys);
      const localSet = new Set(localKeys);
      for (const key of localKeys) if (!dbSet.has(key)) add("localOnlyFields", pathName + "." + safeKey(key, parent));
      for (const key of dbKeys) if (!localSet.has(key)) add("databaseOnlyFields", pathName + "." + safeKey(key, parent));
      const common = dbKeys.filter(key => localSet.has(key));
      const idMap = common.length > 8 && common.filter(key => /^\d{15,20}$/.test(key)).length > common.length / 2;
      for (const key of common) {
        walk(db[key], local[key], pathName + "." + (idMap ? "*" : safeKey(key, parent)), key, depth + 1);

      }
      return;
    }
    if (dbType === "array") {
      if (db.length !== local.length) add("arrayLengthDifferences", pathName, "DB=" + db.length + "; local=" + local.length);
      // Large release/history arrays are sequence datasets; report size, not their contents.
      if (Math.max(db.length, local.length) > 40) return;
      for (let index = 0; index < Math.min(db.length, local.length); index++) {
        walk(db[index], local[index], pathName + "[" + index + "]", parent, depth + 1);

      }
      return;
    }
    if (db !== local) add("scalarDifferences", pathName, "type=" + dbType);
  }
  walk(databaseValue, localValue, "$");
  return {
    counts,
    total: Object.values(counts).reduce((sum, count) => sum + count, 0),
    pathCounts,
    examples,
    examplesLimited: Object.values(counts).reduce((sum, count) => sum + count, 0) > examples.length
  };
}
function compareVersionStrings(a, b) {
  const parse = value => value.replace(/^v/, "").split(/[.+-]/).slice(0, 3).map(part => Number(part) || 0);
  const left = parse(a);
  const right = parse(b);
  for (let index = 0; index < 3; index++) {
    if (left[index] !== right[index]) return left[index] - right[index];
  }
  return a.localeCompare(b);
}

function releaseVersionInventory(value) {
  const keys = value && typeof value === "object" && !Array.isArray(value)
    ? Object.keys(value).filter(key => /^v?\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/.test(key))
    : [];
  return {
    count: keys.length,
    highest: [...keys].sort(compareVersionStrings).at(-1) || null,
    lowest: [...keys].sort(compareVersionStrings)[0] || null,
    newestSample: [...keys].sort(compareVersionStrings).reverse().slice(0, 10),
    oldestSample: [...keys].sort(compareVersionStrings).slice(0, 5)
  };
}

function changedReleaseFields(databaseEntry, localEntry) {
  if (!databaseEntry || !localEntry || typeof databaseEntry !== "object" || typeof localEntry !== "object") {
    return ["$value"];
  }
  const fields = new Set([...Object.keys(databaseEntry), ...Object.keys(localEntry)]);
  return [...fields].filter(field => canonicalJson(databaseEntry[field]) !== canonicalJson(localEntry[field]))
    .map(field => safeKey(field, "releaseEntry"))
    .sort();
}

function compareReleaseVersionInventories(databaseValue, localValue) {
  const databaseKeys = new Set(Object.keys(databaseValue || {}).filter(key => /^v?\\d+\\.\\d+\\.\\d+(?:[-+][\\w.-]+)?$/.test(key)));
  const localKeys = new Set(Object.keys(localValue || {}).filter(key => /^v?\\d+\\.\\d+\\.\\d+(?:[-+][\\w.-]+)?$/.test(key)));
  const localOnly = [...localKeys].filter(key => !databaseKeys.has(key)).sort(compareVersionStrings).reverse();
  const databaseOnly = [...databaseKeys].filter(key => !localKeys.has(key)).sort(compareVersionStrings).reverse();
  const shared = [...localKeys].filter(key => databaseKeys.has(key));
  const contentDifferent = shared.filter(key => canonicalJson(databaseValue[key]) !== canonicalJson(localValue[key]))
    .sort(compareVersionStrings).reverse();
  return {
    localOnlyCount: localOnly.length,
    databaseOnlyCount: databaseOnly.length,
    sharedCount: shared.length,
    sharedContentDifferentCount: contentDifferent.length,
    localOnlySample: localOnly.slice(0, 15),
    databaseOnlySample: databaseOnly.slice(0, 15),
    sharedContentDifferent: contentDifferent.map(version => ({
      version,
      changedFields: changedReleaseFields(databaseValue[version], localValue[version])
    }))
  };
}

function compareActivityRecency(databaseValue, localValue) {
  const databaseGuilds = databaseValue?.guilds && typeof databaseValue.guilds === "object" ? databaseValue.guilds : {};
  const localGuilds = localValue?.guilds && typeof localValue.guilds === "object" ? localValue.guilds : {};
  const ids = [...new Set([...Object.keys(databaseGuilds), ...Object.keys(localGuilds)])];
  const result = {
    databaseGuildCount: Object.keys(databaseGuilds).length,
    localGuildCount: Object.keys(localGuilds).length,
    sharedGuilds: 0,
    databaseOnlyGuilds: 0,
    localOnlyGuilds: 0,
    bothTimestampsPresent: 0,
    localNewer: 0,
    databaseNewer: 0,
    equal: 0,
    missingOrInvalidTimestamps: 0,
    localNewerChannelPair: 0,
    databaseNewerChannelPair: 0
  };
  for (const id of ids) {
    const db = databaseGuilds[id];
    const local = localGuilds[id];
    if (!db) { result.localOnlyGuilds++; continue; }
    if (!local) { result.databaseOnlyGuilds++; continue; }
    result.sharedGuilds++;
    const dbTime = db?.lastActivityAt;
    const localTime = local?.lastActivityAt;
    if (typeof dbTime !== "number" || !Number.isFinite(dbTime) ||
        typeof localTime !== "number" || !Number.isFinite(localTime)) {
      result.missingOrInvalidTimestamps++;
      continue;
    }
    result.bothTimestampsPresent++;
    if (localTime > dbTime) {
      result.localNewer++;
      if (local?.lastActivityChannelId) result.localNewerChannelPair++;
    } else if (dbTime > localTime) {
      result.databaseNewer++;
      if (db?.lastActivityChannelId) result.databaseNewerChannelPair++;
    } else {
      result.equal++;
    }
  }
  return result;
}

async function main() {
  const exportDir = process.argv[2] ? path.resolve(ROOT, process.argv[2]) : await findLatestExport();
  const manifestPath = path.join(exportDir, "global-storage", "manifest.txt");
  const secret = process.env.BIXIE_STORAGE_SECRET || "";
  const manifest = decodeGroup([parsePart(await fs.readFile(manifestPath, "utf8"), "manifest")], secret);
  if (manifest.format !== "BXF" || manifest.formatVersion !== 2 || !Array.isArray(manifest.files)) {
    throw new Error("Manifiesto BXF:02 inválido.");
  }

  const grouped = new Map();
  for (const item of manifest.files) {
    if (typeof item.path !== "string" || path.isAbsolute(item.path)) throw new Error("Ruta inválida en manifiesto.");
    const absolute = path.resolve(ROOT, item.path);
    if (!absolute.startsWith(exportDir + path.sep)) throw new Error("Archivo fuera de la exportación.");
    const content = await fs.readFile(absolute, "utf8");
    if (Buffer.byteLength(content, "utf8") !== item.bytes || sha256(content) !== item.sha256) {
      throw new Error("Integridad incorrecta en " + item.path);
    }
    const part = parsePart(content, item.path);
    if (part.part !== item.part || part.total !== item.totalParts) throw new Error("Parte no coincide con manifiesto: " + item.path);
    if (!grouped.has(part.headers.RECORD)) grouped.set(part.headers.RECORD, []);
    grouped.get(part.headers.RECORD).push(part);
  }

  const databaseDocuments = new Map();
  const localSnapshots = [];
  for (const [recordId, parts] of grouped) {
    const samplePath = parts[0].label;
    const isLocalSnapshot = samplePath.includes("/local-snapshots/");
    const isSourceDocument = samplePath.includes("/global-storage/document-");
    if (!isLocalSnapshot && !isSourceDocument) continue;
    if (parts[0].headers.TYPE === "ENCRYPTED") continue;
    const record = decodeGroup(parts, secret);
    if (record.recordType === "source-document") databaseDocuments.set(record.storeKey, record.value);
    if (record.recordType === "local-snapshot") localSnapshots.push(record);
  }

  const snapshots = localSnapshots.map(snapshot => {
    const databasePresent = databaseDocuments.has(snapshot.storeKey);
    const databaseValue = databaseDocuments.get(snapshot.storeKey);
    const comparison = databasePresent
      ? compareStructures(databaseValue, snapshot.value)
      : null;
    const entry = {
      key: snapshot.storeKey,
      sources: snapshot.sourcePaths || [],
      classification: snapshot.classification,
      recordedComparison: snapshot.comparison,
      databasePresent,
      differenceSummary: comparison,
      snapshotSha256: sha256(canonicalJson(snapshot.value))
    };
    if (snapshot.storeKey === "release-notes.json") {
      entry.releaseVersions = {
        database: databasePresent ? releaseVersionInventory(databaseValue) : null,
        local: releaseVersionInventory(snapshot.value),
        comparison: databasePresent
          ? compareReleaseVersionInventories(databaseValue, snapshot.value)
          : null
      };
    }
    if (snapshot.storeKey === "community-state.json" && databasePresent) {
      entry.activityRecency = compareActivityRecency(databaseValue, snapshot.value);
    }
    return entry;
  });

  if (manifest.localSnapshots?.length !== snapshots.length) {
    throw new Error("La cantidad de copias locales no coincide con el manifiesto.");
  }
  const report = {
    title: "BIXIE STORAGE RECONCILIATION REPORT",
    exportDirectory: path.relative(ROOT, exportDir).split(path.sep).join("/"),
    generatedAt: new Date().toISOString(),
    readOnly: true,
    databaseModified: false,
    discordUploadPerformed: false,
    privacy: "No raw config values, Discord IDs, user data values, session tokens, or message contents are included.",
    totals: {
      snapshots: snapshots.length,
      distinctDocuments: new Set(snapshots.map(item => item.key)).size,
      databaseComparisons: snapshots.filter(item => item.databasePresent).length,
      localOnly: snapshots.filter(item => !item.databasePresent).length
    },
    snapshots
  };
  const outputPath = path.join(exportDir, "STORAGE-RECONCILIATION-REPORT.json");
  await fs.writeFile(outputPath, JSON.stringify(report, null, 2) + "\n", "utf8");

  const consoleSummary = {
    output: path.relative(ROOT, outputPath).split(path.sep).join("/"),
    ...report.totals,
    snapshots: snapshots.map(item => ({
      key: item.key,
      sources: item.sources,
      classification: item.classification,
      recordedComparison: item.recordedComparison,
      databasePresent: item.databasePresent,
      differences: item.differenceSummary?.counts || null,
      totalDifferences: item.differenceSummary?.total ?? null,
      examples: item.differenceSummary?.examples || [],
      releaseVersions: item.releaseVersions || undefined
    })),
    integrity: "OK",
    databaseModified: false,
    discordUploadPerformed: false
  };
  console.log("[BIXIE][STORAGE-RECONCILE] Informe generado:");
  console.log(JSON.stringify(consoleSummary, null, 2));
  console.log("[BIXIE][STORAGE-RECONCILE] El informe no contiene valores privados ni identificadores de Discord.");
}

main().catch(error => {
  console.error("[BIXIE][STORAGE-RECONCILE] " + error.message);
  process.exitCode = 1;
});
