import "dotenv/config";
import pg from "pg";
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

const { Pool } = pg;
const USER_MAP_FIELDS = new Set(["users", "globalUsers", "members"]);
const SERVER_MAP_FIELDS = new Set([
  "guilds",
  "servers",
  "verification",
  "autoReactions",
  "autoReactionSettings",
  "rankRewards",
  "guildEvents",
  "guildLanguages",
  "security",
  "xpSettings",
  "giveaways",
  "activityRoleRules",
  "serverTagRoles",
  "interactionRoles"
]);
const MAX_DEPTH = 10;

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

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isSnowflake(value) {
  return /^\d{17,20}$/.test(String(value));
}

function safeSlug(value) {
  return String(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90) || "document";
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
          documentKey,
          path: sourcePath + "." + field + "." + userId,
          guildId,
          value: userValue
        });
      }
    } else {
      extractNestedUsers(child, documentKey, sourcePath + "." + field, userRecords, guildId, depth + 1);
    }
  }
}

function partitionDocument(document, userRecords, serverRecords) {
  const key = String(document.store_key);
  const value = document.value;
  if (!isObject(value)) return;

  // Per-user data shared across servers, such as profiles, global economy,
  // race collections, social profiles and TTS preferences.
  for (const field of ["users", "globalUsers"]) {
    const collection = value[field];
    if (!isObject(collection)) continue;
    for (const [userId, userValue] of Object.entries(collection)) {
      addRecord(userRecords, userId, {
        documentKey: key,
        path: field + "." + userId,
        value: userValue
      });
    }
  }

  // Per-server data. The complete guild value is retained in the server file;
  // nested user/member maps are also indexed in each user's file.
  for (const field of ["guilds", "servers"]) {
    const collection = value[field];
    if (!isObject(collection)) continue;
    for (const [guildId, guildValue] of Object.entries(collection)) {
      if (!addRecord(serverRecords, guildId, {
        documentKey: key,
        path: field + "." + guildId,
        value: guildValue
      })) continue;
      extractNestedUsers(guildValue, key, field + "." + guildId, userRecords, guildId);
    }
  }

  // community-config.json keeps most guild settings in top-level maps.
  // Only actual Discord snowflake keys are moved to server partitions.
  if (key === "community-config.json") {
    for (const field of SERVER_MAP_FIELDS) {
      const collection = value[field];
      if (!isObject(collection)) continue;
      for (const [guildId, guildValue] of Object.entries(collection)) {
        addRecord(serverRecords, guildId, {
          documentKey: key,
          path: field + "." + guildId,
          value: guildValue
        });
      }
    }
    for (const nestedPath of ["chatRevival.channelIds", "bump.botIds"]) {
      const [parent, field] = nestedPath.split(".");
      const collection = value[parent]?.[field];
      if (!isObject(collection)) continue;
      for (const [guildId, entryValue] of Object.entries(collection)) {
        addRecord(serverRecords, guildId, {
          documentKey: key,
          path: nestedPath + "." + guildId,
          value: entryValue
        });
      }
    }
    if (isSnowflake(value.guildId)) {
      addRecord(serverRecords, value.guildId, {
        documentKey: key,
        path: "guildId",
        value: value.guildId
      });
    }
  }

  // One-time setup state belongs to the one server identified in the document.
  if (key === "molly-one-time-guild-setup-v1" && isSnowflake(value.guildId)) {
    addRecord(serverRecords, value.guildId, {
      documentKey: key,
      path: "$document",
      value
    });
  }

  // Portal sessions are sensitive: archive encrypted and attach each session
  // to its account file, which will also be encrypted as a whole.
  if (key === "molly-web-sessions.json") {
    for (const [sessionHash, session] of Object.entries(value)) {
      const userId = session?.user?.id || session?.userId || session?.discordUserId;
      if (!isSnowflake(userId)) continue;
      addRecord(userRecords, userId, {
        documentKey: key,
        path: "sessions." + sessionHash,
        value: session,
        sensitive: true
      });
    }
  }

  // Portal preferences are stored as one database document per Discord user.
  const preferenceMatch = key.match(/^molly-web-preferences-(\d{17,20})$/);
  if (preferenceMatch) {
    addRecord(userRecords, preferenceMatch[1], {
      documentKey: key,
      path: "$document",
      value
    });
  }

  // Follow events are visible to both people involved. Keep the original
  // ordered array in the archived source document; user files get references.
  if (key === "social-profiles.json" && Array.isArray(value.followActivity)) {
    value.followActivity.forEach((event, index) => {
      if (!isObject(event)) return;
      const record = {
        documentKey: key,
        path: "followActivity." + index,
        value: event
      };
      addRecord(userRecords, event.followerId, record);
      if (String(event.targetId) !== String(event.followerId)) {
        addRecord(userRecords, event.targetId, record);
      }
    });
  }

  // Subscribers are account-scoped even when stored as a simple array.
  if (key === "updates-state.json" && Array.isArray(value.subscribers)) {
    value.subscribers.forEach((userId, index) => {
      if (!isSnowflake(userId)) return;
      addRecord(userRecords, userId, {
        documentKey: key,
        path: "subscribers." + index,
        value: { subscribed: true }
      });
    });
  }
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

function verifyEncrypted(envelope, secret, associatedData) {
  const key = scryptSync(secret, Buffer.from(envelope.salt, "base64"), 32);
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(envelope.nonce, "base64"));
  decipher.setAAD(Buffer.from(associatedData, "utf8"));
  decipher.setAuthTag(Buffer.from(envelope.tag, "base64"));
  return Buffer.concat([
    decipher.update(envelope.ciphertext),
    decipher.final()
  ]);
}

async function writeBxf(outputDir, stem, payload, options = {}) {
  const maxBytes = options.maxBytes;
  const sensitive = options.sensitive === true;
  const recordId = String(options.recordId || stem);
  const canonical = canonicalJson(payload);
  const plain = Buffer.from(canonical, "utf8");
  const digest = sha256(plain);
  const compressed = deflateRawSync(plain, { level: 9 });
  let body;
  let securityHeaders = [];
  let encryptedEnvelope = null;
  const associatedData = "BXF:02|" + recordId;

  if (sensitive) {
    const secret = process.env.BIXIE_STORAGE_SECRET;
    encryptedEnvelope = encryptCompressed(compressed, secret, associatedData);
    body = encryptedEnvelope.ciphertext.toString("base64");
    securityHeaders = [
      "TYPE:ENCRYPTED",
      "CIPHER:AES-256-GCM",
      "KDF:scrypt",
      "ENCODING:DEFLATE+AES-256-GCM+BASE64",
      "SALT:" + encryptedEnvelope.salt,
      "NONCE:" + encryptedEnvelope.nonce,
      "TAG:" + encryptedEnvelope.tag,
      "AAD:" + Buffer.from(associatedData, "utf8").toString("base64")
    ];
    const verifiedCompressed = verifyEncrypted({
      ...encryptedEnvelope,
      ciphertext: Buffer.from(body, "base64")
    }, secret, associatedData);
    const verifiedPlain = inflateRawSync(verifiedCompressed);
    if (sha256(verifiedPlain) !== digest) throw new Error("Falló la verificación criptográfica de " + recordId);
  } else {
    body = compressed.toString("base64");
    securityHeaders = [
      "TYPE:OBFUSCATED",
      "ENCODING:DEFLATE+BASE64"
    ];
    const verifiedPlain = inflateRawSync(Buffer.from(body, "base64"));
    if (sha256(verifiedPlain) !== digest) throw new Error("Falló la verificación de integridad de " + recordId);
  }

  // Split only the encoded body. Concatenating the PART bodies in order
  // reconstructs the exact same compressed stream.
  let chunkSize = Math.max(1024, maxBytes - 2048);
  let parts = [];
  while (true) {
    const count = Math.max(1, Math.ceil(body.length / chunkSize));
    parts = [];
    let fits = true;
    for (let index = 0; index < count; index++) {
      const piece = body.slice(index * chunkSize, (index + 1) * chunkSize);
      const header = [
        "BXF:02",
        ...securityHeaders,
        "RECORD:" + safeSlug(recordId),
        "SHA256:" + digest,
        "PART:" + (index + 1) + "/" + count,
        ""
      ].join("\n") + "\n";
      const content = header + piece + "\n";
      const bytes = Buffer.byteLength(content, "utf8");
      if (bytes > maxBytes) {
        fits = false;
        break;
      }
      parts.push({ content, bytes, part: index + 1, totalParts: count });
    }
    if (fits) break;
    chunkSize = Math.floor(chunkSize * 0.9);
    if (chunkSize < 256) throw new Error("No se pudo dividir el archivo " + recordId);
  }

  const written = [];
  for (const part of parts) {
    const suffix = parts.length > 1 ? ".part" + String(part.part).padStart(3, "0") : "";
    const fileName = stem + suffix + ".txt";
    const filePath = path.join(outputDir, fileName);
    await fs.writeFile(filePath, part.content, { encoding: "utf8", flag: "wx" });
    written.push({
      path: path.relative(process.cwd(), filePath).split(path.sep).join("/"),
      bytes: part.bytes,
      sha256: sha256(part.content),
      part: part.part,
      totalParts: part.totalParts,
      sensitive
    });
  }

  return {
    files: written,
    plaintextSha256: digest,
    plaintextBytes: plain.length,
    compressedBytes: compressed.length,
    encodedBytes: body.length,
    parts: written.length,
    sensitive
  };
}

async function collectLocalSnapshots(root, databaseDocuments) {
  const databaseByKey = new Map(databaseDocuments.map(item => [String(item.store_key), item]));
  const sources = [
    { directory: root, prefix: "" },
    { directory: path.join(root, ".molly-data"), prefix: ".molly-data" }
  ];
  const grouped = new Map();
  const excluded = new Set(["package.json", "package-lock.json", "developers.json", "storage-audit-report.json"]);

  for (const source of sources) {
    let entries = [];
    try {
      entries = await fs.readdir(source.directory, { withFileTypes: true });
    } catch (error) {
      if (error.code === "ENOENT") continue;
      throw error;
    }

    for (const entry of entries) {
      if (!entry.isFile() || excluded.has(entry.name)) continue;
      if (!/\.json(?:\.bak)?$/i.test(entry.name)) continue;
      const relativePath = source.prefix ? source.prefix + "/" + entry.name : entry.name;
      const isBackup = /\.bak$/i.test(entry.name);
      const baseName = entry.name.replace(/\.bak$/i, "");
      let storeKey = baseName;
      if (baseName === "command-usage.json") storeKey = "molly-command-usage-v1";

      const raw = await fs.readFile(path.join(source.directory, entry.name), "utf8");
      let value;
      let parseStatus = "valid_json";
      try {
        value = JSON.parse(raw);
      } catch {
        value = raw;
        parseStatus = "raw_text";
      }
      const canonical = parseStatus === "valid_json" ? canonicalJson(value) : raw;
      const hash = sha256(canonical);
      const databaseDocument = databaseByKey.get(storeKey);
      const databaseHash = databaseDocument ? sha256(canonicalJson(databaseDocument.value)) : null;
      const comparison = !databaseDocument
        ? "local_only"
        : hash === databaseHash
          ? "exact_match"
          : "different_content";

      // Exact working copies add no new data. Differing copies and historic
      // backups are retained as separately labelled snapshots.
      if (comparison === "exact_match") continue;

      const groupKey = [storeKey, hash, isBackup ? "backup" : "current"].join("|");
      const existing = grouped.get(groupKey);
      if (existing) {
        existing.sourcePaths.push(relativePath);
      } else {
        grouped.set(groupKey, {
          storeKey,
          hash,
          value,
          parseStatus,
          comparison,
          isBackup,
          sourcePaths: [relativePath]
        });
      }
    }
  }

  return [...grouped.values()].sort((a, b) =>
    a.storeKey.localeCompare(b.storeKey) || a.sourcePaths[0].localeCompare(b.sourcePaths[0])
  );
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Falta DATABASE_URL; no se realizó ninguna exportación.");

  const maxBytes = Number(process.env.BIXIE_STORAGE_PART_BYTES || 5_000_000);
  if (!Number.isInteger(maxBytes) || maxBytes < 32_768 || maxBytes > 8_000_000) {
    throw new Error("BIXIE_STORAGE_PART_BYTES debe estar entre 32768 y 8000000 bytes.");
  }

  const pool = new Pool({
    connectionString: normalizePostgresConnectionString(connectionString),
    max: 1,
    connectionTimeoutMillis: 15_000,
    idleTimeoutMillis: 10_000
  });

  let exportDir = null;
  try {
    const tableCheck = await pool.query(
      "SELECT to_regclass(current_schema() || '.molly_json_store') IS NOT NULL AS table_exists"
    );
    if (!tableCheck.rows[0]?.table_exists) throw new Error("No existe molly_json_store en el esquema actual.");

    const result = await pool.query(
      "SELECT store_key, value FROM molly_json_store ORDER BY store_key"
    );
    const documents = result.rows;
    const sessionDocument = documents.find(item => item.store_key === "molly-web-sessions.json");
    const sessionCount = isObject(sessionDocument?.value) ? Object.keys(sessionDocument.value).length : 0;
    const secret = process.env.BIXIE_STORAGE_SECRET || "";
    if (sessionCount > 0 && secret.length < 32) {
      throw new Error("Hay sesiones del portal que requieren cifrado. Configura BIXIE_STORAGE_SECRET con al menos 32 caracteres antes de exportar; no se escribió ningún archivo.");
    }

    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
    exportDir = path.resolve(process.cwd(), ".molly-data", "discord-storage-export-" + stamp);
    const globalDir = path.join(exportDir, "global-storage");
    const userDir = path.join(exportDir, "user-storage");
    const serverDir = path.join(exportDir, "server-storage");
    const localDir = path.join(exportDir, "local-snapshots");
    await Promise.all([
      fs.mkdir(globalDir, { recursive: true }),
      fs.mkdir(userDir, { recursive: true }),
      fs.mkdir(serverDir, { recursive: true }),
      fs.mkdir(localDir, { recursive: true })
    ]);

    const userRecords = new Map();
    const serverRecords = new Map();
    const documentReports = [];
    const outputFiles = [];

    for (const document of documents) {
      partitionDocument(document, userRecords, serverRecords);
      const key = String(document.store_key);
      const sensitive = key === "molly-web-sessions.json";
      const archive = await writeBxf(
        globalDir,
        "document-" + safeSlug(key.replace(/\.json$/i, "")),
        {
          format: "BXF",
          formatVersion: 2,
          recordType: "source-document",
          storeKey: key,
          value: document.value
        },
        { maxBytes, sensitive, recordId: "document:" + key }
      );
      outputFiles.push(...archive.files);
      documentReports.push({
        key,
        sha256: sha256(canonicalJson(document.value)),
        valueType: document.value === null ? "null" : Array.isArray(document.value) ? "array" : typeof document.value,
        archiveParts: archive.parts,
        archiveBytes: archive.plaintextBytes,
        sensitive,
        userPartitions: 0,
        serverPartitions: 0
      });
    }

    const localSnapshots = await collectLocalSnapshots(process.cwd(), documents);
    const localSnapshotReport = [];
    for (let index = 0; index < localSnapshots.length; index++) {
      const snapshot = localSnapshots[index];
      const classification = snapshot.isBackup
        ? "historical-backup"
        : snapshot.storeKey === "release-notes.json" && snapshot.comparison === "different_content"
          ? "newer-local-release-notes-candidate"
          : snapshot.comparison === "local_only"
            ? "local-only-copy"
            : "alternate-local-copy";
      const result = await writeBxf(
        localDir,
        "local-" + safeSlug(snapshot.storeKey.replace(/.json$/i, "")) + "-" + snapshot.hash.slice(0, 10) + (snapshot.isBackup ? "-backup" : ""),
        {
          format: "BXF",
          formatVersion: 2,
          recordType: "local-snapshot",
          storeKey: snapshot.storeKey,
          sourcePaths: snapshot.sourcePaths,
          classification,
          comparison: snapshot.comparison,
          parseStatus: snapshot.parseStatus,
          value: snapshot.value
        },
        { maxBytes, recordId: "local-snapshot:" + snapshot.storeKey + ":" + snapshot.hash }
      );
      outputFiles.push(...result.files);
      localSnapshotReport.push({
        storeKey: snapshot.storeKey,
        sourcePaths: snapshot.sourcePaths,
        sha256: snapshot.hash,
        comparison: snapshot.comparison,
        classification,
        parts: result.parts
      });
    }

    const userReport = [];
    for (const [userId, records] of [...userRecords.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      const sensitive = records.some(record => record.sensitive === true);
      const result = await writeBxf(
        userDir,
        "user-" + userId,
        { format: "BXF", formatVersion: 2, recordType: "user", userId, records },
        { maxBytes, sensitive, recordId: "user:" + userId }
      );
      outputFiles.push(...result.files);
      userReport.push({ id: userId, records: records.length, parts: result.parts, encrypted: sensitive });
    }

    const serverReport = [];
    for (const [serverId, records] of [...serverRecords.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      const result = await writeBxf(
        serverDir,
        "server-" + serverId,
        { format: "BXF", formatVersion: 2, recordType: "server", serverId, records },
        { maxBytes, recordId: "server:" + serverId }
      );
      outputFiles.push(...result.files);
      serverReport.push({ id: serverId, records: records.length, parts: result.parts });
    }

    const manifest = {
      format: "BXF",
      formatVersion: 2,
      generatedAt: new Date().toISOString(),
      source: {
        database: "postgres",
        schema: "current_schema",
        table: "molly_json_store",
        documentCount: documents.length
      },
      policy: {
        originalDocumentsAreCompleteArchive: true,
        userAndServerFilesAreDerivedIndexes: true,
        unclassifiedFieldsRemainInsideOriginalDocuments: true,
        differingLocalCopiesAndBackupsAreArchived: true,
        discordUploadPerformed: false,
        databaseModified: false,
        obfuscationIsNotEncryption: true,
        webSessionsEncrypted: sessionCount > 0
      },
      limits: { maxPartBytes: maxBytes },
      totals: {
        sourceDocuments: documents.length,
        users: userReport.length,
        servers: serverReport.length,
        userRecords: userReport.reduce((sum, item) => sum + item.records, 0),
        serverRecords: serverReport.reduce((sum, item) => sum + item.records, 0),
        outputParts: outputFiles.length,
        encryptedSourceDocuments: documentReports.filter(item => item.sensitive).length,
        encryptedUserFiles: userReport.filter(item => item.encrypted).length,
        localSnapshots: localSnapshotReport.length,
        historicalBackups: localSnapshotReport.filter(item => item.classification === "historical-backup").length
      },
      documents: documentReports,
      localSnapshots: localSnapshotReport,
      users: userReport,
      servers: serverReport,
      files: outputFiles
    };

    const manifestResult = await writeBxf(
      globalDir,
      "manifest",
      manifest,
      { maxBytes, recordId: "manifest" }
    );

    const summary = {
      exportDirectory: path.relative(process.cwd(), exportDir).split(path.sep).join("/"),
      sourceDocuments: documents.length,
      users: userReport.length,
      servers: serverReport.length,
      userRecords: manifest.totals.userRecords,
      serverRecords: manifest.totals.serverRecords,
      outputParts: outputFiles.length + manifestResult.parts,
      encryptedSessionsDocument: sessionCount > 0,
      encryptedUserFiles: userReport.filter(item => item.encrypted).length,
      localSnapshots: localSnapshotReport.length,
      historicalBackups: localSnapshotReport.filter(item => item.classification === "historical-backup").length,
      maxPartBytes: maxBytes,
      discordUploadPerformed: false,
      databaseModified: false
    };

    await fs.writeFile(
      path.join(exportDir, "EXPORT-SUMMARY.txt"),
      [
        "BIXIE DISCORD STORAGE EXPORT",
        "Format: BXF:02",
        "Mode: local preparation only; no Discord upload",
        "Database modified: no",
        "Source documents: " + summary.sourceDocuments,
        "Users: " + summary.users,
        "Servers: " + summary.servers,
        "User records: " + summary.userRecords,
        "Server records: " + summary.serverRecords,
        "Output parts: " + summary.outputParts,
        "Encrypted sessions document: " + summary.encryptedSessionsDocument,
        "Encrypted user files: " + summary.encryptedUserFiles,
        "Local snapshots: " + summary.localSnapshots,
        "Historical backups: " + summary.historicalBackups,
        "Maximum part bytes: " + summary.maxPartBytes,
        "Manifest: global-storage/manifest.txt"
      ].join("\n") + "\n",
      "utf8"
    );

    console.log("[BIXIE][STORAGE-EXPORT] Preparación local completada:");
    console.log(JSON.stringify(summary, null, 2));
    console.log("[BIXIE][STORAGE-EXPORT] Los documentos originales están archivados completos; los archivos por usuario/servidor son índices derivados.");
  } finally {
    await pool.end().catch(() => {});
  }
}

main().catch(error => {
  console.error("[BIXIE][STORAGE-EXPORT] " + error.message);
  process.exitCode = 1;
});
