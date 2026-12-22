import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import {
  createHash,
  randomBytes,
  scryptSync,
  createCipheriv,
  createDecipheriv
} from "node:crypto";
import { deflateRawSync, inflateRawSync } from "node:zlib";

const ROOT = process.cwd();
const EXPORT_PREFIX = "discord-storage-export-";
const OUTPUT_PREFIX = "discord-storage-reconciled-";
const MAX_DEPTH = 10;
const USER_MAP_FIELDS = new Set(["users", "globalUsers", "members"]);
const SERVER_MAP_FIELDS = new Set([
  "guilds", "servers", "verification", "autoReactions", "autoReactionSettings",
  "rankRewards", "guildEvents", "guildLanguages", "security", "xpSettings",
  "giveaways", "activityRoleRules", "serverTagRoles", "interactionRoles"
]);

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function canonicalJson(value) {
  if (Array.isArray(value)) return "[" + value.map(canonicalJson).join(",") + "]";
  if (isObject(value)) return "{" + Object.keys(value).sort().map(key =>
    JSON.stringify(key) + ":" + canonicalJson(value[key])).join(",") + "}";
  return JSON.stringify(value);
}
function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}
function safeSlug(value) {
  return String(value).normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90) || "record";
}
function isSnowflake(value) {
  return /^\d{17,20}$/.test(String(value));
}
function addRecord(target, id, record) {
  const key = String(id);
  if (!isSnowflake(key)) return false;
  if (!target.has(key)) target.set(key, []);
  target.get(key).push(record);
  return true;
}
function extractNestedUsers(value, documentKey, sourcePath, userRecords, guildId, depth = 0) {
  if (!isObject(value) || depth > MAX_DEPTH) return;
  for (const [field, child] of Object.entries(value)) {
    if (!isObject(child)) continue;
    if (USER_MAP_FIELDS.has(field)) {
      for (const [userId, userValue] of Object.entries(child)) {
        addRecord(userRecords, userId, {
          documentKey, path: sourcePath + "." + field + "." + userId, guildId, value: userValue
        });
      }
    } else {
      extractNestedUsers(child, documentKey, sourcePath + "." + field, userRecords, guildId, depth + 1);
    }
  }
}
function partitionDocument(document, userRecords, serverRecords) {
  const key = String(document.storeKey);
  const value = document.value;
  if (!isObject(value)) return;
  for (const field of ["users", "globalUsers"]) {
    const collection = value[field];
    if (!isObject(collection)) continue;
    for (const [userId, userValue] of Object.entries(collection)) {
      addRecord(userRecords, userId, { documentKey: key, path: field + "." + userId, value: userValue });
    }
  }
  for (const field of ["guilds", "servers"]) {
    const collection = value[field];
    if (!isObject(collection)) continue;
    for (const [guildId, guildValue] of Object.entries(collection)) {
      if (!addRecord(serverRecords, guildId, {
        documentKey: key, path: field + "." + guildId, value: guildValue
      })) continue;
      extractNestedUsers(guildValue, key, field + "." + guildId, userRecords, guildId);
    }
  }
  if (key === "community-config.json") {
    for (const field of SERVER_MAP_FIELDS) {
      const collection = value[field];
      if (!isObject(collection)) continue;
      for (const [guildId, guildValue] of Object.entries(collection)) {
        addRecord(serverRecords, guildId, { documentKey: key, path: field + "." + guildId, value: guildValue });
      }
    }
    for (const nestedPath of ["chatRevival.channelIds", "bump.botIds"]) {
      const [parent, field] = nestedPath.split(".");
      const collection = value[parent]?.[field];
      if (!isObject(collection)) continue;
      for (const [guildId, entryValue] of Object.entries(collection)) {
        addRecord(serverRecords, guildId, { documentKey: key, path: nestedPath + "." + guildId, value: entryValue });
      }
    }
    if (isSnowflake(value.guildId)) {
      addRecord(serverRecords, value.guildId, { documentKey: key, path: "guildId", value: value.guildId });
    }
  }
  if (key === "molly-one-time-guild-setup-v1" && isSnowflake(value.guildId)) {
    addRecord(serverRecords, value.guildId, { documentKey: key, path: "$document", value });
  }
  if (key === "molly-web-sessions.json") {
    for (const [sessionHash, session] of Object.entries(value)) {
      const userId = session?.user?.id || session?.userId || session?.discordUserId;
      if (!isSnowflake(userId)) continue;
      addRecord(userRecords, userId, {
        documentKey: key, path: "sessions." + sessionHash, value: session, sensitive: true
      });
    }
  }
  const preferenceMatch = key.match(/^molly-web-preferences-(\d{17,20})$/);
  if (preferenceMatch) {
    addRecord(userRecords, preferenceMatch[1], { documentKey: key, path: "$document", value });
  }
  if (key === "social-profiles.json" && Array.isArray(value.followActivity)) {
    value.followActivity.forEach((event, index) => {
      if (!isObject(event)) return;
      const record = { documentKey: key, path: "followActivity." + index, value: event };
      addRecord(userRecords, event.followerId, record);
      if (String(event.targetId) !== String(event.followerId)) addRecord(userRecords, event.targetId, record);
    });
  }
  if (key === "updates-state.json" && Array.isArray(value.subscribers)) {
    value.subscribers.forEach((userId, index) => {
      if (isSnowflake(userId)) addRecord(userRecords, userId, {
        documentKey: key, path: "subscribers." + index, value: { subscribed: true }
      });
    });
  }
}
function parsePart(content, label) {
  const separator = content.indexOf("\n\n");
  if (separator < 0) throw new Error("Cabecera BXF incompleta: " + label);
  const headers = {};
  for (const line of content.slice(0, separator).split("\n")) {
    if (line === "BXF:02") { headers.format = "BXF:02"; continue; }
    const index = line.indexOf(":");
    if (index < 1) throw new Error("Campo BXF inválido: " + label);
    const key = line.slice(0, index);
    if (headers[key] !== undefined) throw new Error("Campo BXF duplicado: " + key);
    headers[key] = line.slice(index + 1);
  }
  const body = content.slice(separator + 2).trim();
  const match = /^(\d+)\/(\d+)$/.exec(headers.PART || "");
  if (headers.format !== "BXF:02" || !headers.RECORD || !headers.SHA256 || !headers.TYPE ||
      !headers.ENCODING || !match || !body || !/^[A-Za-z0-9+/]*={0,2}$/.test(body)) {
    throw new Error("Parte BXF inválida: " + label);
  }
  return { headers, body, part: Number(match[1]), total: Number(match[2]), label };
}
function decryptCompressed(buffer, headers, secret) {
  if (!secret || secret.length < 32) throw new Error("BIXIE_STORAGE_SECRET es necesaria para leer los registros cifrados.");
  const salt = Buffer.from(headers.SALT || "", "base64");
  const nonce = Buffer.from(headers.NONCE || "", "base64");
  const tag = Buffer.from(headers.TAG || "", "base64");
  const aad = Buffer.from(headers.AAD || "", "base64");
  if (salt.length !== 16 || nonce.length !== 12 || tag.length !== 16 || !aad.length) {
    throw new Error("Metadatos criptográficos incompletos en " + headers.RECORD);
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
    throw new Error("Partes BXF incompletas: " + (first?.headers.RECORD || "desconocido"));
  }
  for (const part of ordered) {
    for (const key of ["TYPE", "RECORD", "SHA256", "ENCODING", "SALT", "NONCE", "TAG", "AAD", "CIPHER", "KDF"]) {
      if ((part.headers[key] || "") !== (first.headers[key] || "")) {
        throw new Error("Cabeceras BXF inconsistentes: " + first.headers.RECORD);
      }
    }
  }
  let packed = Buffer.from(ordered.map(part => part.body).join(""), "base64");
  if (first.headers.TYPE === "ENCRYPTED") {
    if (first.headers.CIPHER !== "AES-256-GCM" || first.headers.KDF !== "scrypt" ||
        first.headers.ENCODING !== "DEFLATE+AES-256-GCM+BASE64") throw new Error("Cifrado BXF no compatible.");
    packed = decryptCompressed(packed, first.headers, secret);
  } else if (first.headers.TYPE !== "OBFUSCATED" || first.headers.ENCODING !== "DEFLATE+BASE64") {
    throw new Error("Codificación BXF no compatible.");
  }
  const plain = inflateRawSync(packed);
  if (sha256(plain) !== first.headers.SHA256) throw new Error("Hash incorrecto: " + first.headers.RECORD);
  const parsed = JSON.parse(plain.toString("utf8"));
  if (parsed?.format !== "BXF" || parsed?.formatVersion !== 2) throw new Error("Registro BXF:02 inválido.");
  return parsed;
}
function encryptCompressed(compressed, secret, associatedData) {
  const salt = randomBytes(16);
  const nonce = randomBytes(12);
  const key = scryptSync(secret, salt, 32);
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(Buffer.from(associatedData, "utf8"));
  const ciphertext = Buffer.concat([cipher.update(compressed), cipher.final()]);
  return {
    ciphertext,
    salt: salt.toString("base64"),
    nonce: nonce.toString("base64"),
    tag: cipher.getAuthTag().toString("base64")
  };
}
async function writeBxf(outputDir, stem, recordId, payload, maxBytes, sensitive = false) {
  const plain = Buffer.from(canonicalJson(payload), "utf8");
  const digest = sha256(plain);
  const compressed = deflateRawSync(plain, { level: 9 });
  let body;
  let securityHeaders;
  if (sensitive) {
    const secret = process.env.BIXIE_STORAGE_SECRET || "";
    if (secret.length < 32) throw new Error("BIXIE_STORAGE_SECRET debe tener al menos 32 caracteres.");
    const aad = "BXF:02|" + recordId;
    const envelope = encryptCompressed(compressed, secret, aad);
    body = envelope.ciphertext.toString("base64");
    securityHeaders = [
      "TYPE:ENCRYPTED", "CIPHER:AES-256-GCM", "KDF:scrypt",
      "ENCODING:DEFLATE+AES-256-GCM+BASE64",
      "SALT:" + envelope.salt, "NONCE:" + envelope.nonce, "TAG:" + envelope.tag,
      "AAD:" + Buffer.from(aad, "utf8").toString("base64")
    ];
  } else {
    body = compressed.toString("base64");
    securityHeaders = ["TYPE:OBFUSCATED", "ENCODING:DEFLATE+BASE64"];
  }
  let chunkSize = Math.max(1024, maxBytes - 2048);
  let parts = [];
  while (true) {
    const count = Math.max(1, Math.ceil(body.length / chunkSize));
    parts = [];
    let fits = true;
    for (let index = 0; index < count; index++) {
      const piece = body.slice(index * chunkSize, (index + 1) * chunkSize);
      const header = ["BXF:02", ...securityHeaders, "RECORD:" + safeSlug(recordId),
        "SHA256:" + digest, "PART:" + (index + 1) + "/" + count, ""].join("\n") + "\n";
      const content = header + piece + "\n";
      const bytes = Buffer.byteLength(content, "utf8");
      if (bytes > maxBytes) { fits = false; break; }
      parts.push({ content, bytes, part: index + 1, totalParts: count });
    }
    if (fits) break;
    chunkSize = Math.floor(chunkSize * 0.9);
    if (chunkSize < 256) throw new Error("No se pudo dividir " + recordId);
  }
  const written = [];
  for (const part of parts) {
    const filename = stem + (parts.length > 1 ? ".part" + String(part.part).padStart(3, "0") : "") + ".txt";
    const filePath = path.join(outputDir, filename);
    await fs.writeFile(filePath, part.content, { encoding: "utf8", flag: "wx" });
    written.push({
      path: path.relative(ROOT, filePath).split(path.sep).join("/"),
      bytes: part.bytes,
      sha256: sha256(part.content),
      part: part.part,
      totalParts: part.totalParts,
      sensitive
    });
  }
  return written;
}
function newestTimestamp(a, b) {
  const validA = typeof a === "number" && Number.isFinite(a);
  const validB = typeof b === "number" && Number.isFinite(b);
  if (!validA) return validB ? "b" : null;
  if (!validB) return "a";
  return b > a ? "b" : "a";
}
function mergeCommunityState(databaseValue, localValue) {
  const result = structuredClone(databaseValue);
  if (!isObject(localValue)) return result;
  if (!isObject(result.guilds)) result.guilds = {};
  for (const [guildId, localGuild] of Object.entries(localValue.guilds || {})) {
    if (!isObject(localGuild)) continue;
    const dbGuild = result.guilds[guildId];
    if (!isObject(dbGuild)) {
      result.guilds[guildId] = structuredClone(localGuild);
      continue;
    }
    const newer = newestTimestamp(dbGuild.lastActivityAt, localGuild.lastActivityAt);
    if (newer === "b") {
      dbGuild.lastActivityAt = localGuild.lastActivityAt;
      if (localGuild.lastActivityChannelId) dbGuild.lastActivityChannelId = localGuild.lastActivityChannelId;
      else delete dbGuild.lastActivityChannelId;
    }
  }
  const rootActivity = newestTimestamp(result.lastActivityAt, localValue.lastActivityAt);
  if (rootActivity === "b") {
    result.lastActivityAt = localValue.lastActivityAt;
    if (localValue.lastActivityChannelId) result.lastActivityChannelId = localValue.lastActivityChannelId;
    else delete result.lastActivityChannelId;
  }
  return result;
}
function mergeReleaseNotes(databaseValue, localValue) {
  const result = isObject(databaseValue) ? structuredClone(databaseValue) : {};
  if (!isObject(localValue)) return result;
  for (const [version, entry] of Object.entries(localValue)) {
    // The local working history is the current catalogue; it wins on the 17
    // shared descriptions while database-only entries, if any, remain intact.
    result[version] = structuredClone(entry);
  }
  return result;
}
async function findLatestExport() {
  const base = path.join(ROOT, ".molly-data");
  const entries = await fs.readdir(base, { withFileTypes: true });
  const names = entries.filter(entry => entry.isDirectory() && entry.name.startsWith(EXPORT_PREFIX))
    .map(entry => entry.name).sort().reverse();
  if (!names.length) throw new Error("No se encontró la exportación BXF verificada.");
  return path.join(base, names[0]);
}
async function loadExport(exportDir, secret) {
  const manifestPath = path.join(exportDir, "global-storage", "manifest.txt");
  const manifestPart = parsePart(await fs.readFile(manifestPath, "utf8"), "manifest");
  const manifest = decodeGroup([manifestPart], secret);
  if (manifest.format !== "BXF" || manifest.formatVersion !== 2 || !Array.isArray(manifest.files)) {
    throw new Error("Manifiesto BXF inválido.");
  }
  const groups = new Map();
  for (const file of manifest.files) {
    const absolute = path.resolve(ROOT, file.path);
    if (!absolute.startsWith(exportDir + path.sep)) throw new Error("Ruta fuera de la exportación.");
    const content = await fs.readFile(absolute, "utf8");
    if (Buffer.byteLength(content, "utf8") !== file.bytes || sha256(content) !== file.sha256) {
      throw new Error("Integridad incorrecta en " + file.path);
    }
    const part = parsePart(content, file.path);
    if (part.part !== file.part || part.total !== file.totalParts) throw new Error("Parte incorrecta: " + file.path);
    if (!groups.has(part.headers.RECORD)) groups.set(part.headers.RECORD, []);
    groups.get(part.headers.RECORD).push(part);
  }
  const documents = new Map();
  const snapshots = [];
  const originalRecords = [];
  for (const [recordId, parts] of groups) {
    const samplePath = parts[0].label;
    if (!samplePath.includes("/global-storage/document-") && !samplePath.includes("/local-snapshots/")) continue;
    const record = decodeGroup(parts, secret);
    if (record.recordType === "source-document") {
      documents.set(record.storeKey, record.value);
      originalRecords.push(record);
    } else if (record.recordType === "local-snapshot") {
      snapshots.push(record);
    }
  }
  if (documents.size !== manifest.documents?.length) throw new Error("No se pudieron reconstruir todos los documentos originales.");
  if (snapshots.length !== manifest.localSnapshots?.length) throw new Error("No se pudieron reconstruir todas las copias locales.");
  return { manifest, documents, snapshots, originalRecords };
}
async function main() {
  const sourceDir = process.argv[2] ? path.resolve(ROOT, process.argv[2]) : await findLatestExport();
  const secret = process.env.BIXIE_STORAGE_SECRET || "";
  const maxBytes = Number(process.env.BIXIE_STORAGE_PART_BYTES || 5_000_000);
  if (!Number.isInteger(maxBytes) || maxBytes < 32_768 || maxBytes > 8_000_000) {
    throw new Error("BIXIE_STORAGE_PART_BYTES fuera de rango.");
  }
  const loaded = await loadExport(sourceDir, secret);
  const documents = new Map([...loaded.documents.entries()].map(([key, value]) => [key, structuredClone(value)]));
  const findSnapshot = key => loaded.snapshots.find(item =>
    item.storeKey === key && item.classification !== "historical-backup");
  const releaseSnapshot = findSnapshot("release-notes.json");
  if (releaseSnapshot) documents.set("release-notes.json",
    mergeReleaseNotes(documents.get("release-notes.json"), releaseSnapshot.value));
  const communityState = findSnapshot("community-state.json");
  if (communityState) documents.set("community-state.json",
    mergeCommunityState(documents.get("community-state.json"), communityState.value));
  // PostgreSQL remains authoritative for community configuration and runtime status.
  // All conflicting local copies and .bak files are kept below as historical BXF records.

  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const outputDir = path.resolve(ROOT, ".molly-data", OUTPUT_PREFIX + stamp);
  const globalDir = path.join(outputDir, "global-storage");
  const userDir = path.join(outputDir, "user-storage");
  const serverDir = path.join(outputDir, "server-storage");
  const backupDir = path.join(outputDir, "storage-backups");
  const originalDir = path.join(backupDir, "original-database");
  const snapshotsDir = path.join(backupDir, "local-snapshots");
  await Promise.all([globalDir, userDir, serverDir, originalDir, snapshotsDir]
    .map(directory => fs.mkdir(directory, { recursive: true })));

  const userRecords = new Map();
  const serverRecords = new Map();
  const files = [];
  const documentReport = [];
  for (const [storeKey, value] of [...documents.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    partitionDocument({ storeKey, value }, userRecords, serverRecords);
    const sensitive = storeKey === "molly-web-sessions.json";
    const parts = await writeBxf(globalDir, "document-" + safeSlug(storeKey.replace(/\.json$/i, "")),
      "document:" + storeKey,
      { format: "BXF", formatVersion: 2, recordType: "source-document", storeKey, value },
      maxBytes, sensitive);
    files.push(...parts);
    documentReport.push({ key: storeKey, parts: parts.length, encrypted: sensitive, sha256: sha256(canonicalJson(value)) });
  }

  const userReport = [];
  for (const [userId, records] of [...userRecords.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const sensitive = records.some(record => record.sensitive === true);
    const parts = await writeBxf(userDir, "user-" + userId, "user:" + userId,
      { format: "BXF", formatVersion: 2, recordType: "user", userId, records }, maxBytes, sensitive);
    files.push(...parts);
    userReport.push({ id: userId, records: records.length, parts: parts.length, encrypted: sensitive });
  }

  const serverReport = [];
  for (const [serverId, records] of [...serverRecords.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const parts = await writeBxf(serverDir, "server-" + serverId, "server:" + serverId,
      { format: "BXF", formatVersion: 2, recordType: "server", serverId, records }, maxBytes, false);
    files.push(...parts);
    serverReport.push({ id: serverId, records: records.length, parts: parts.length });
  }

  // Preserve the untouched PostgreSQL source documents and every local snapshot.
  for (const record of loaded.originalRecords) {
    const key = record.storeKey;
    const sensitive = key === "molly-web-sessions.json";
    const parts = await writeBxf(originalDir, "db-original-" + safeSlug(key.replace(/\.json$/i, "")),
      "original-database:" + key, record, maxBytes, sensitive);
    files.push(...parts);
  }
  const snapshotReport = [];
  for (let index = 0; index < loaded.snapshots.length; index++) {
    const snapshot = loaded.snapshots[index];
    const safeName = safeSlug(snapshot.storeKey.replace(/\.json$/i, ""));
    const digest = sha256(canonicalJson(snapshot));
    const parts = await writeBxf(snapshotsDir, "snapshot-" + safeName + "-" + digest.slice(0, 10),
      "local-snapshot:" + safeName + ":" + digest, snapshot, maxBytes, false);
    files.push(...parts);
    snapshotReport.push({
      key: snapshot.storeKey,
      sources: snapshot.sourcePaths || [],
      classification: snapshot.classification,
      parts: parts.length,
      sha256: digest
    });
  }

  const manifest = {
    format: "BXF",
    formatVersion: 2,
    generatedAt: new Date().toISOString(),
    sourceExport: path.relative(ROOT, sourceDir).split(path.sep).join("/"),
    reconciliationPolicy: {
      communityConfig: "PostgreSQL wins; all local variants retained in storage-backups.",
      communityState: "PostgreSQL base; newer local lastActivityAt and its channel pair win per guild.",
      releaseNotes: "Local working catalogue wins shared version conflicts; all PostgreSQL originals retained in storage-backups.",
      status: "PostgreSQL wins; local variant retained in storage-backups.",
      historicalBackups: "Preserved separately and never merged into current records."
    },
    policy: {
      sourceDatabaseModified: false,
      discordUploadPerformed: false,
      originalDatabaseDocumentsPreserved: true,
      localSnapshotsPreserved: true,
      obfuscationIsNotEncryption: true,
      webSessionsEncrypted: true
    },
    totals: {
      sourceDocuments: documentReport.length,
      users: userReport.length,
      servers: serverReport.length,
      userRecords: userReport.reduce((sum, item) => sum + item.records, 0),
      serverRecords: serverReport.reduce((sum, item) => sum + item.records, 0),
      originalDatabaseDocuments: loaded.originalRecords.length,
      localSnapshots: snapshotReport.length,
      outputParts: files.length,
      encryptedDocuments: documentReport.filter(item => item.encrypted).length,
      encryptedUserFiles: userReport.filter(item => item.encrypted).length
    },
    documents: documentReport,
    users: userReport,
    servers: serverReport,
    originalDatabaseDocuments: loaded.originalRecords.map(item => item.storeKey),
    localSnapshots: snapshotReport,
    files
  };
  const manifestParts = await writeBxf(globalDir, "manifest", "manifest", manifest, maxBytes, false);
  const summary = {
    outputDirectory: path.relative(ROOT, outputDir).split(path.sep).join("/"),
    sourceExport: path.relative(ROOT, sourceDir).split(path.sep).join("/"),
    sourceDocuments: documentReport.length,
    users: userReport.length,
    servers: serverReport.length,
    originalDatabaseDocuments: loaded.originalRecords.length,
    localSnapshots: snapshotReport.length,
    outputParts: files.length + manifestParts.length,
    encryptedDocuments: documentReport.filter(item => item.encrypted).length,
    encryptedUserFiles: userReport.filter(item => item.encrypted).length,
    databaseModified: false,
    discordUploadPerformed: false
  };
  await fs.writeFile(path.join(outputDir, "CONSOLIDATED-SUMMARY.txt"), [
    "BIXIE RECONCILED DISCORD STORAGE PACKAGE",
    "Format: BXF:02",
    "Database modified: no",
    "Discord upload performed: no",
    "Community config/state source: PostgreSQL base",
    "Release notes source: merged local working catalogue",
    "Original database documents and local snapshots: preserved under storage-backups",
    "Web sessions: AES-256-GCM encrypted",
    "Ordinary BXF records: compressed and obfuscated; obfuscation is not encryption",
    "Source export: " + summary.sourceExport,
    "Documents: " + summary.sourceDocuments,
    "Users: " + summary.users,
    "Servers: " + summary.servers,
    "Original DB documents preserved: " + summary.originalDatabaseDocuments,
    "Local snapshots preserved: " + summary.localSnapshots,
    "Output parts: " + summary.outputParts
  ].join("\n") + "\n", "utf8");

  console.log("[BIXIE][STORAGE-CONSOLIDATE] Paquete reconciliado preparado:");
  console.log(JSON.stringify(summary, null, 2));
  console.log("[BIXIE][STORAGE-CONSOLIDATE] PostgreSQL no fue modificado y no se subió nada a Discord.");
}

main().catch(error => {
  console.error("[BIXIE][STORAGE-CONSOLIDATE] " + error.message);
  process.exitCode = 1;
});
