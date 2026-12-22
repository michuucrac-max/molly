import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { createHash, scryptSync, createDecipheriv } from "node:crypto";
import { inflateRawSync } from "node:zlib";
import {
  Client,
  ChannelType,
  GatewayIntentBits,
  PermissionFlagsBits,
  Events
} from "discord.js";

const ROOT = process.cwd();
const EXPORT_PREFIX = "discord-storage-reconciled-";
const DEFAULT_GUILD_ID = "1567006531738804224";
const CHANNELS = {
  users: { name: "user-storage", description: "Almacenamiento BXF de usuarios." },
  servers: { name: "server-storage", description: "Almacenamiento BXF de servidores." },
  backups: { name: "storage-backups", description: "Documentos originales, respaldos e índices BXF." }
};
const CHANNEL_TOPIC_PREFIX = "BIXIE_STORAGE_V1";
const FILE_MARKER = "BIXIE_STORAGE_FILE_V1";
const INDEX_MARKER = "BIXIE_STORAGE_INDEX_V1";
const REQUIRED_CHANNEL_PERMISSIONS=[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.SendMessages,PermissionFlagsBits.AttachFiles,PermissionFlagsBits.ManageMessages];
const STATE_PATH = path.join(ROOT, ".molly-data", "discord-storage-upload-index.json");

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
  if (headers.format !== "BXF:02" || !headers.TYPE || !headers.RECORD || !headers.SHA256 ||
      !headers.ENCODING || !match || !body || !/^[A-Za-z0-9+/]*={0,2}$/.test(body)) {
    throw new Error("Parte BXF inválida: " + label);
  }
  return { headers, body, part: Number(match[1]), total: Number(match[2]), label };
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
    if (!secret || secret.length < 32) throw new Error("BIXIE_STORAGE_SECRET no está disponible.");
    if (first.headers.CIPHER !== "AES-256-GCM" || first.headers.KDF !== "scrypt" ||
        first.headers.ENCODING !== "DEFLATE+AES-256-GCM+BASE64") {
      throw new Error("Esquema de cifrado BXF no compatible.");
    }
    const salt = Buffer.from(first.headers.SALT || "", "base64");
    const nonce = Buffer.from(first.headers.NONCE || "", "base64");
    const tag = Buffer.from(first.headers.TAG || "", "base64");
    const aad = Buffer.from(first.headers.AAD || "", "base64");
    if (salt.length !== 16 || nonce.length !== 12 || tag.length !== 16 || !aad.length) {
      throw new Error("Metadatos criptográficos incompletos: " + first.headers.RECORD);
    }
    const key = scryptSync(secret, salt, 32);
    const decipher = createDecipheriv("aes-256-gcm", key, nonce);
    decipher.setAAD(aad);
    decipher.setAuthTag(tag);
    packed = Buffer.concat([decipher.update(packed), decipher.final()]);
  } else if (first.headers.TYPE !== "OBFUSCATED" || first.headers.ENCODING !== "DEFLATE+BASE64") {
    throw new Error("Codificación BXF no compatible: " + first.headers.RECORD);
  }
  const plain = inflateRawSync(packed);
  if (sha256(plain) !== first.headers.SHA256) throw new Error("Hash de contenido incorrecto: " + first.headers.RECORD);
  const parsed = JSON.parse(plain.toString("utf8"));
  if (parsed?.format !== "BXF" || parsed?.formatVersion !== 2) throw new Error("Payload BXF:02 inválido.");
  return parsed;
}
async function findLatestPackage() {
  const base = path.join(ROOT, ".molly-data");
  const entries = await fs.readdir(base, { withFileTypes: true });
  const candidates = entries.filter(entry => entry.isDirectory() && entry.name.startsWith(EXPORT_PREFIX))
    .map(entry => entry.name).sort().reverse();
  if (!candidates.length) throw new Error("No existe un paquete consolidado. Ejecuta storage:consolidate primero.");
  return path.join(base, candidates[0]);
}
async function verifyPackage(packageDir, secret) {
  const manifestPath = path.join(packageDir, "global-storage", "manifest.txt");
  const manifestPart = parsePart(await fs.readFile(manifestPath, "utf8"), "global-storage/manifest.txt");
  const manifest = decodeGroup([manifestPart], secret);
  if (manifest.format !== "BXF" || manifest.formatVersion !== 2 ||
      !Array.isArray(manifest.files) || !manifest.totals || !Array.isArray(manifest.originalDatabaseDocuments)) {
    throw new Error("El manifiesto consolidado no es válido.");
  }
  const grouped = new Map();
  for (const item of manifest.files) {
    if (typeof item.path !== "string" || path.isAbsolute(item.path)) throw new Error("Ruta inválida en el manifiesto.");
    const absolute = path.resolve(ROOT, item.path);
    if (!absolute.startsWith(packageDir + path.sep)) throw new Error("Ruta fuera del paquete: " + item.path);
    const content = await fs.readFile(absolute, "utf8");
    if (Buffer.byteLength(content, "utf8") !== item.bytes || sha256(content) !== item.sha256) {
      throw new Error("Hash o tamaño incorrecto: " + item.path);
    }
    const parsed = parsePart(content, item.path);
    if (parsed.part !== item.part || parsed.total !== item.totalParts) {
      throw new Error("Número de parte incorrecto: " + item.path);
    }
    if (!grouped.has(parsed.headers.RECORD)) grouped.set(parsed.headers.RECORD, []);
    grouped.get(parsed.headers.RECORD).push(parsed);
  }
  if (manifest.totals?.outputParts !== manifest.files.length) {
    throw new Error("El número de partes no coincide con el manifiesto.");
  }
  const decoded = [];
  for (const [recordId, parts] of grouped) {
    decoded.push({ recordId, record: decodeGroup(parts, secret) });
  }
  const count = predicate => decoded.filter(item => predicate(item.record, item.recordId)).length;
  const totals = {
    documents: count((item, id) => item.recordType === "source-document" && id.startsWith("document-")),
    users: count(item => item.recordType === "user"),
    servers: count(item => item.recordType === "server"),
    originalDocuments: count((item, id) => item.recordType === "source-document" && id.startsWith("original-database-")),
    snapshots: count(item => item.recordType === "local-snapshot")
  };
  if (totals.documents !== manifest.totals.sourceDocuments ||
      totals.users !== manifest.totals.users ||
      totals.servers !== manifest.totals.servers ||
      totals.originalDocuments !== manifest.totals.originalDatabaseDocuments ||
      totals.snapshots !== manifest.totals.localSnapshots) {
    throw new Error("Los registros reconstruidos no coinciden con los totales del manifiesto.");
  }
  const originalKeys = new Set(decoded
    .filter(item => item.recordId.startsWith("original-database-"))
    .map(item => item.record.storeKey));
  if ((manifest.originalDatabaseDocuments || []).some(key => !originalKeys.has(key)) ||
      originalKeys.size !== (manifest.originalDatabaseDocuments || []).length) {
    throw new Error("Falta un documento original de PostgreSQL en el paquete.");
  }
  const files = [];
  for (const item of manifest.files) {
    const absolute = path.resolve(ROOT, item.path);
    files.push({
      absolute,
      relativePath: path.relative(packageDir, absolute).split(path.sep).join("/"),
      bytes: item.bytes,
      sha256: item.sha256,
      part: item.part,
      totalParts: item.totalParts
    });
  }
  const summaryPath = path.join(packageDir, "CONSOLIDATED-SUMMARY.txt");
  const summaryContent = await fs.readFile(summaryPath, "utf8");
  files.push({
    absolute: summaryPath,
    relativePath: "CONSOLIDATED-SUMMARY.txt",
    bytes: Buffer.byteLength(summaryContent, "utf8"),
    sha256: sha256(summaryContent),
    part: 1,
    totalParts: 1
  });
  const manifestContent = await fs.readFile(manifestPath, "utf8");
  files.push({
    absolute: manifestPath,
    relativePath: "global-storage/manifest.txt",
    bytes: Buffer.byteLength(manifestContent, "utf8"),
    sha256: sha256(manifestContent),
    part: manifestPart.part,
    totalParts: manifestPart.total
  });
  files.sort((a, b) => a.relativePath.localeCompare(b.relativePath) || a.part - b.part);
  return { manifest, files, totals: { ...totals, parts: files.length } };
}
function channelKey(relativePath) {
  if (relativePath.startsWith("user-storage/")) return "users";
  if (relativePath.startsWith("server-storage/")) return "servers";
  return "backups";
}
function markerFor(file) {
  return FILE_MARKER + "|" + encodeURIComponent(file.relativePath) + "|" +
    file.sha256 + "|" + file.part + "/" + file.totalParts;
}
function parseMarker(message) {
  const line = String(message.content || "").split("\n")[0];
  const bits = line.split("|");
  if (bits.length !== 4 || bits[0] !== FILE_MARKER) return null;
  const match = /^(\d+)\/(\d+)$/.exec(bits[3]);
  if (!match || !/^[a-f0-9]{64}$/.test(bits[2])) return null;
  try {
    return { relativePath: decodeURIComponent(bits[1]), sha256: bits[2], part: Number(match[1]), totalParts: Number(match[2]) };
  } catch {
    return null;
  }
}
async function readChannelIndex(channel) {
  const result = new Map();
  let before;
  while (true) {
    const batch = await channel.messages.fetch({ limit: 100, ...(before ? { before } : {}) });
    if (!batch.size) break;
    for (const message of batch.values()) {
      const marker = parseMarker(message);
      if (!marker) continue;
      const attachment = message.attachments.first();
      if (!attachment) continue;
      const key = marker.relativePath + "|" + marker.part;
      if (!result.has(key) && attachment.size > 0) {
        result.set(key, {
          channelId: channel.id,
          messageId: message.id,
          attachmentId: attachment.id,
          filename: attachment.name,
          bytes: attachment.size,
          sha256: marker.sha256,
          relativePath: marker.relativePath,
          part: marker.part,
          totalParts: marker.totalParts
        });
      }
    }
    if (batch.size < 100) break;
    const oldest = [...batch.values()].reduce((a, b) => BigInt(a.id) < BigInt(b.id) ? a : b);
    before = oldest.id;
  }
  return result;
}
async function saveState(state) {
  await fs.mkdir(path.dirname(STATE_PATH), { recursive: true });
  const temporaryPath = STATE_PATH + ".tmp";
  await fs.writeFile(temporaryPath, JSON.stringify(state, null, 2) + "\n", "utf8");
  await fs.rename(temporaryPath, STATE_PATH);
}

async function ensureChannel(guild, botUser, ownerId, key) {
  const config = CHANNELS[key];
  const topic = CHANNEL_TOPIC_PREFIX + "|" + key + "|" + config.description;
  let channel = guild.channels.cache.find(item =>
    item.name === config.name && item.type === ChannelType.GuildText
  );
  const me = await guild.members.fetch(botUser.id);

  if (channel) {
    if (!String(channel.topic || "").startsWith(CHANNEL_TOPIC_PREFIX + "|" + key + "|")) {
      throw new Error("Ya existe #" + config.name + " pero no está identificado como canal de almacenamiento; no lo modificaré.");
    }

    const everyoneOverwrite = channel.permissionOverwrites.cache.get(guild.roles.everyone.id);
    const botOverwrite = channel.permissionOverwrites.cache.get(botUser.id);
    const ownerOverwrite = channel.permissionOverwrites.cache.get(ownerId);
    const needsRepair =
      !everyoneOverwrite?.deny.has(PermissionFlagsBits.ViewChannel) ||
      REQUIRED_CHANNEL_PERMISSIONS.some(permission => !botOverwrite?.allow.has(permission)) ||
      !ownerOverwrite?.allow.has(PermissionFlagsBits.ViewChannel) ||
      !ownerOverwrite?.allow.has(PermissionFlagsBits.ReadMessageHistory);

    if (needsRepair) {
      if (!me.permissions.has(PermissionFlagsBits.ManageChannels)) {
        throw new Error("Bixie necesita Administrar canales para reparar la privacidad y los permisos de #" + config.name + ".");
      }
      const ownerMember = await guild.members.fetch(ownerId).catch(() => null);
      if (!ownerMember) throw new Error("No se pudo localizar al propietario del servidor para proteger #" + config.name + ".");

      await channel.permissionOverwrites.edit(guild.roles.everyone.id, {
        ViewChannel: false
      }, { reason: "Mantener privado el almacenamiento de Bixie" });
      await channel.permissionOverwrites.edit(botUser.id, {
        ViewChannel: true,
        ReadMessageHistory: true,
        SendMessages: true,
        AttachFiles: true,
        ManageMessages: true
      }, { reason: "Habilitar almacenamiento y protección automática de Bixie" });
      await channel.permissionOverwrites.edit(ownerMember.id, {
        ViewChannel: true,
        ReadMessageHistory: true
      }, { reason: "Permitir al propietario consultar el almacenamiento privado de Bixie" });
    }
  } else {
    if (!me.permissions.has(PermissionFlagsBits.ManageChannels)) {
      throw new Error("Bixie necesita el permiso Administrar canales para crear #" + config.name + ".");
    }
    const ownerMember = await guild.members.fetch(ownerId);
    if (!ownerMember) throw new Error("No se pudo localizar al propietario del servidor.");

    const overwrites = [
      { id: guild.roles.everyone.id, type: 0, deny: [PermissionFlagsBits.ViewChannel] },
      {
        id: botUser.id,
        type: 1,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.AttachFiles,
          PermissionFlagsBits.ManageMessages
        ]
      },
      {
        id: ownerId,
        type: 1,
        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory]
      }
    ];
    const extraIds = String(process.env.BIXIE_STORAGE_ACCESS_USER_IDS || "")
      .split(",").map(value => value.trim()).filter(Boolean);
    for (const id of extraIds) {
      if (!/^\\d{17,20}$/.test(id) || id === ownerId || id === botUser.id) continue;
      const member = await guild.members.fetch(id).catch(() => null);
      if (!member) {
        console.warn("[BIXIE][STORAGE-UPLOAD] Se omitió un usuario adicional que no pertenece al servidor.");
        continue;
      }
      overwrites.push({
        id: member.id,
        type: 1,
        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory]
      });
    }
    channel = await guild.channels.create({
      name: config.name,
      type: ChannelType.GuildText,
      topic,
      permissionOverwrites: overwrites,
      reason: "Crear almacenamiento privado BXF de Bixie"
    });
  }

  const permissions = channel.permissionsFor(botUser);
  if (REQUIRED_CHANNEL_PERMISSIONS.some(permission => !permissions?.has(permission))) {
    throw new Error("Faltan permisos de lectura, adjuntos o gestión en #" + config.name + ".");
  }
  return channel;
}

async function loadState(guildId, packageDir) {
  try {
    const state = JSON.parse(await fs.readFile(STATE_PATH, "utf8"));
    if (state.guildId === guildId) return state;
  } catch {}
  return {
    version: 1,
    guildId,
    packageDirectory: path.relative(ROOT, packageDir).split(path.sep).join("/"),
    createdAt: new Date().toISOString(),
    files: {},
    indexMessage: null
  };
}
async function main() {
  const token = process.env.TOKEN || process.env.DISCORD_TOKEN;
  if (!token) throw new Error("Falta TOKEN o DISCORD_TOKEN para conectar el bot.");
  const guildId = process.env.BIXIE_STORAGE_GUILD_ID || DEFAULT_GUILD_ID;
  const secret = process.env.BIXIE_STORAGE_SECRET || "";
  const packageDir = await findLatestPackage();
  const verified = await verifyPackage(packageDir, secret);
  console.log("[BIXIE][STORAGE-UPLOAD] Paquete BXF verificado:", JSON.stringify({
    packageDirectory: path.relative(ROOT, packageDir).split(path.sep).join("/"),
    files: verified.files.length,
    documents: verified.totals.documents,
    users: verified.totals.users,
    servers: verified.totals.servers,
    localSnapshots: verified.totals.snapshots
  }));

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent
    ]
  });
  try {
    const ready = new Promise((resolve, reject) => {
      client.once(Events.ClientReady, resolve);
      client.once(Events.Error, reject);
      client.login(token).catch(reject);
    });
    await ready;
    const guild = await client.guilds.fetch(guildId);
    await guild.fetch();
    await guild.channels.fetch();
    const channels = {};
    for (const key of Object.keys(CHANNELS)) {
      channels[key] = await ensureChannel(guild, client.user, guild.ownerId, key);
    }
    const index = await loadState(guildId, packageDir);
    index.packageDirectory = path.relative(ROOT, packageDir).split(path.sep).join("/");
    const existing = new Map();
    for (const key of Object.keys(CHANNELS)) {
      const channelMessages = await readChannelIndex(channels[key]);
      for (const [fileKey, value] of channelMessages) existing.set(fileKey, value);
    }

    let uploaded = 0;
    let created = 0;
    const refreshedFiles = {};
    for (const file of verified.files) {
      const slotKey = file.relativePath + "|" + file.part;
      const previous = existing.get(slotKey);
      const target = channels[channelKey(file.relativePath)];
      const filename = path.basename(file.relativePath);
      let message = previous?.messageId
        ? await target.messages.fetch(previous.messageId).catch(() => null)
        : null;
      const payload = {
        content: markerFor(file),
        files: [{ attachment: file.absolute, name: filename }],
        attachments: [],
        allowedMentions: { parse: [] }
      };
      if (message) {
        // Re-upload in place; never delete Bixie's existing Discord messages.
        message = await message.edit(payload);
      } else {
        message = await target.send(payload);
        created++;
      }
      const attachment = message.attachments.first();
      if (!attachment || attachment.size !== file.bytes || attachment.name !== filename) {
        throw new Error("Discord no confirmó correctamente el adjunto " + file.relativePath + ".");
      }
      const record = {
        channelId: target.id,
        messageId: message.id,
        attachmentId: attachment.id,
        filename,
        bytes: attachment.size,
        sha256: file.sha256,
        relativePath: file.relativePath,
        part: file.part,
        totalParts: file.totalParts,
        uploadedAt: new Date().toISOString()
      };
      refreshedFiles[slotKey] = record;
      existing.set(slotKey, record);
      uploaded++;
      if (uploaded % 10 === 0) {
        console.log("[BIXIE][STORAGE-UPLOAD] Progreso:", uploaded, "archivos subidos o actualizados;", created, "mensajes nuevos.");
      }
    }
    index.files = refreshedFiles;
    await saveState(index);

    const indexPayload = {
      format: "BIXIE_DISCORD_STORAGE_INDEX",
      version: 1,
      guildId,
      packageDirectory: index.packageDirectory,
      generatedAt: index.createdAt,
      files: Object.values(index.files).sort((a, b) =>
        a.relativePath.localeCompare(b.relativePath) || a.part - b.part)
    };
    const indexFile = path.join(packageDir, "STORAGE-INDEX.json");
    const indexContent = JSON.stringify(indexPayload, null, 2) + "\n";
    await fs.writeFile(indexFile, indexContent, "utf8");
    const indexHash = sha256(indexContent);
    const indexMarker = INDEX_MARKER + "|" + indexHash;
    let indexMessage = null;
    for (const message of (await channels.backups.messages.fetch({ limit: 100 })).values()) {
      if (String(message.content || "").startsWith(INDEX_MARKER + "|")) {
        indexMessage = message;
        break;
      }
    }
    const indexMessageWasCreated = !indexMessage;
    const indexMessagePayload = {
      content: indexMarker,
      files: [{ attachment: indexFile, name: "STORAGE-INDEX.json" }],
      attachments: [],
      allowedMentions: { parse: [] }
    };
    if (indexMessage) {
      indexMessage = await indexMessage.edit(indexMessagePayload);
    } else {
      indexMessage = await channels.backups.send(indexMessagePayload);
      created++;
    }
    index.indexMessage = {
      channelId: channels.backups.id,
      messageId: indexMessage.id,
      attachmentId: indexMessage.attachments.first()?.id || null,
      sha256: indexHash
    };
    await saveState(index);

    const summary = {
      guildId,
      packageDirectory: index.packageDirectory,
      channels: Object.fromEntries(Object.entries(channels).map(([key, value]) => [key, {
        name: value.name, id: value.id
      }])),
      packageParts: verified.files.length,
      uploaded,
      skippedAlreadyPresent: 0,
      messagesCreated: created,
      messagesEdited: uploaded - created + (indexMessageWasCreated ? 1 : 0),
      indexedFiles: Object.keys(index.files).length,
      indexMessageId: indexMessage.id,
      uploadComplete: true,
      databaseModified: false
    };
    console.log("[BIXIE][STORAGE-UPLOAD] Transferencia completada:");
    console.log(JSON.stringify(summary, null, 2));
    console.log("[BIXIE][STORAGE-UPLOAD] Los archivos se conservaron en Altare y PostgreSQL no fue modificado.");
  } finally {
    client.destroy();
  }
}
main().catch(error => {
  console.error("[BIXIE][STORAGE-UPLOAD] " + error.message);
  process.exitCode = 1;
});
