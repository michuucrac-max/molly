import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import {
  Client,
  GatewayIntentBits,
  PermissionFlagsBits,
  Events
} from "discord.js";

const ROOT = process.cwd();
const INDEX_PATH = path.join(ROOT, ".molly-data", "discord-storage-upload-index.json");
const DEFAULT_GUILD_ID = "1567006531738804224";
const CHANNELS = {
  users: { name: "user-storage", description: "Almacenamiento BXF de usuarios." },
  servers: { name: "server-storage", description: "Almacenamiento BXF de servidores." },
  backups: { name: "storage-backups", description: "Documentos originales, respaldos e índices BXF." }
};
const CHANNEL_TOPIC_PREFIX = "BIXIE_STORAGE_V1";
const FILE_MARKER = "BIXIE_STORAGE_FILE_V1";
const INDEX_MARKER = "BIXIE_STORAGE_INDEX_V1";

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}
function channelKey(relativePath) {
  if (relativePath.startsWith("user-storage/")) return "users";
  if (relativePath.startsWith("server-storage/")) return "servers";
  return "backups";
}
function expectedFileMarker(record) {
  return FILE_MARKER + "|" + encodeURIComponent(record.relativePath) + "|" +
    record.sha256 + "|" + record.part + "/" + record.totalParts;
}
async function downloadAndHash(url, label) {
  const response = await fetch(url, { signal: AbortSignal.timeout(45_000) });
  if (!response.ok) throw new Error(label + ": Discord devolvió HTTP " + response.status + ".");
  const bytes = Buffer.from(await response.arrayBuffer());
  return { bytes: bytes.length, sha256: sha256(bytes) };
}
function assertPrivateChannel(channel, guild, botUserId) {
  const everyone = channel.permissionOverwrites.cache.get(guild.id);
  const bot = channel.permissionOverwrites.cache.get(botUserId);
  const owner = channel.permissionOverwrites.cache.get(guild.ownerId);
  const requiredBotPermissions = [
    PermissionFlagsBits.ViewChannel,
    PermissionFlagsBits.ReadMessageHistory,
    PermissionFlagsBits.SendMessages,
    PermissionFlagsBits.AttachFiles,
    PermissionFlagsBits.ManageMessages
  ];
  if (!everyone?.deny.has(PermissionFlagsBits.ViewChannel)) {
    throw new Error("#" + channel.name + " no deniega Ver canal a @everyone.");
  }
  if (requiredBotPermissions.some(permission => !bot?.allow.has(permission))) {
    throw new Error("#" + channel.name + " no concede al bot todos los permisos de almacenamiento.");
  }
  if (!owner?.allow.has(PermissionFlagsBits.ViewChannel) ||
      !owner.allow.has(PermissionFlagsBits.ReadMessageHistory)) {
    throw new Error("#" + channel.name + " no concede lectura al propietario del servidor.");
  }
}
async function verifyFileRecord(guild, record, botUserId) {
  if (!record || !/^([a-f0-9]{64})$/.test(record.sha256 || "") ||
      !Number.isInteger(record.part) || !Number.isInteger(record.totalParts) ||
      record.part < 1 || record.totalParts < record.part) {
    throw new Error("El índice contiene un registro de archivo inválido.");
  }
  const key = channelKey(record.relativePath);
  const config = CHANNELS[key];
  const channel = await guild.channels.fetch(record.channelId).catch(() => null);
  if (!channel || channel.name !== config.name ||
      !String(channel.topic || "").startsWith(CHANNEL_TOPIC_PREFIX + "|" + key + "|")) {
    throw new Error("No se encontró el canal de almacenamiento esperado para " + record.relativePath + ".");
  }
  assertPrivateChannel(channel, guild, botUserId);

  const message = await channel.messages.fetch(record.messageId).catch(() => null);
  if (!message || message.guildId !== guild.id || message.author?.id !== botUserId ||
      message.content.split("\n")[0] !== expectedFileMarker(record)) {
    throw new Error("No se encontró el mensaje o marcador de " + record.relativePath + " (parte " + record.part + ").");
  }
  const attachment = message.attachments.get(record.attachmentId) ||
    message.attachments.find(item => item.name === record.filename);
  if (!attachment || attachment.name !== record.filename ||
      attachment.size !== record.bytes) {
    throw new Error("El adjunto no coincide con el índice: " + record.relativePath + " (parte " + record.part + ").");
  }
  const remote = await downloadAndHash(attachment.url, record.relativePath + " (parte " + record.part + ")");
  if (remote.bytes !== record.bytes || remote.sha256 !== record.sha256) {
    throw new Error("La suma SHA-256 no coincide para " + record.relativePath + " (parte " + record.part + ").");
  }
  return remote.bytes;
}
async function verifyIndexAttachment(guild, index, botUserId) {
  const saved = index.indexMessage;
  if (!saved?.channelId || !saved.messageId || !saved.attachmentId || !saved.sha256) {
    throw new Error("El índice no contiene la referencia de STORAGE-INDEX.json.");
  }
  const channel = await guild.channels.fetch(saved.channelId).catch(() => null);
  if (!channel || channel.name !== CHANNELS.backups.name) {
    throw new Error("No se encontró el canal privado que contiene STORAGE-INDEX.json.");
  }
  const message = await channel.messages.fetch(saved.messageId).catch(() => null);
  if (!message || message.author?.id !== botUserId || message.content !== INDEX_MARKER + "|" + saved.sha256) {
    throw new Error("No se encontró el marcador de STORAGE-INDEX.json.");
  }
  const attachment = message.attachments.get(saved.attachmentId);
  if (!attachment) throw new Error("Falta el adjunto STORAGE-INDEX.json.");
  const remote = await downloadAndHash(attachment.url, "STORAGE-INDEX.json");
  if (remote.sha256 !== saved.sha256 || remote.bytes !== attachment.size) {
    throw new Error("STORAGE-INDEX.json no supera la comprobación SHA-256.");
  }
  return remote.bytes;
}
async function main() {
  const token = process.env.TOKEN || process.env.DISCORD_TOKEN;
  if (!token) throw new Error("Falta TOKEN o DISCORD_TOKEN para conectar el bot.");
  const guildId = process.env.BIXIE_STORAGE_GUILD_ID || DEFAULT_GUILD_ID;
  const index = JSON.parse(await fs.readFile(INDEX_PATH, "utf8"));
  const records = Object.values(index.files || {});
  if (!records.length) throw new Error("El índice local no contiene archivos cargados.");
  if (index.guildId !== guildId) throw new Error("El índice local pertenece a otro servidor de almacenamiento.");

  const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages]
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

    const verifiedChannels = new Set();
    const failures = [];
    let verified = 0;
    let bytesVerified = 0;
    let cursor = 0;
    const workers = Array.from({ length: Math.min(4, records.length) }, async () => {
      while (cursor < records.length) {
        const record = records[cursor++];
        try {
          const key = channelKey(record.relativePath);
          if (!verifiedChannels.has(key)) {
            const channel = await guild.channels.fetch(record.channelId);
            assertPrivateChannel(channel, guild, client.user.id);
            verifiedChannels.add(key);
          }
          bytesVerified += await verifyFileRecord(guild, record, client.user.id);
          verified++;
        } catch (error) {
          failures.push(error.message);
        }
      }
    });
    await Promise.all(workers);
    let indexBytes = 0;
    try {
      indexBytes = await verifyIndexAttachment(guild, index, client.user.id);
    } catch (error) {
      failures.push(error.message);
    }

    const summary = {
      guildId,
      indexedFiles: records.length,
      verifiedFiles: verified,
      bytesVerified,
      indexAttachmentVerified: indexBytes > 0,
      indexBytes,
      privateChannelsVerified: verifiedChannels.size,
      integrity: failures.length ? "FAILED" : "OK",
      failures: failures.slice(0, 20)
    };
    console.log("[BIXIE][STORAGE-VERIFY] Resultado:");
    console.log(JSON.stringify(summary, null, 2));
    if (failures.length) process.exitCode = 1;
  } finally {
    client.destroy();
  }
}
main().catch(error => {
  console.error("[BIXIE][STORAGE-VERIFY] " + error.message);
  process.exitCode = 1;
});
