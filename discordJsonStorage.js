import { createHash, randomBytes, scryptSync, createCipheriv, createDecipheriv } from "node:crypto";
import { gzipSync, gunzipSync } from "node:zlib";
import { PermissionFlagsBits, ChannelType } from "discord.js";

const GUILD_ID = () => String(process.env.BIXIE_STORAGE_GUILD_ID || "1567006531738804224");
const TOPIC_PREFIX = "BIXIE_STORAGE_V1|backups|";
const MARKER = "BIXIE_RUNTIME_JSON_V1";
const LEGACY_MARKER = "MOLLY_RUNTIME_JSON_V1";
const MAX_HISTORY_PAGES = 100;
let client = null;
let channelPromise = null;
let channelAvailable = false;
const pending = new Map();
const MIRROR_BATCH_INTERVAL_MS = 1_000;
const MIRROR_MAX_WAIT_MS = 3_000;
const MIRROR_RETRY_MS = 30_000;
let mirrorFlushTimer = null;
let mirrorFlushMaxTimer = null;
let retryTimer = null;
let mirrorFlushInFlight = null;
let inFlightDocuments = 0;
// One bounded history scan builds an index for all JSON documents. Without this
// index, reading or updating each key would re-download the entire channel history.
let recordsIndex = null;
let recordsIndexPromise = null;

const sha256 = value => createHash("sha256").update(value).digest("hex");
const keyOf = value => Buffer.from(String(value), "utf8").toString("base64url");
const decodeKey = value => Buffer.from(value, "base64url").toString("utf8");

function secret() {
  const value = String(process.env.BIXIE_STORAGE_SECRET || "");
  if (value.length < 32) throw new Error("BIXIE_STORAGE_SECRET debe tener al menos 32 caracteres para el almacenamiento runtime.");
  return value;
}

function encrypt(keyName, value) {
  const plain = Buffer.from(JSON.stringify(value), "utf8");
  const digest = sha256(plain);
  const compressed = gzipSync(plain, { level: 9 });
  const salt = randomBytes(16);
  const nonce = randomBytes(12);
  const key = scryptSync(secret(), salt, 32);
  const aad = Buffer.from(MARKER + "|" + keyName, "utf8");
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(aad);
  const encrypted = Buffer.concat([cipher.update(compressed), cipher.final()]);
  const envelope = {
    version: 1, salt: salt.toString("base64"), nonce: nonce.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"), digest, data: encrypted.toString("base64")
  };
  return Buffer.from(JSON.stringify(envelope), "utf8");
}

function decrypt(keyName, bytes, markerVersion = MARKER) {
  const envelope = JSON.parse(bytes.toString("utf8"));
  if (envelope?.version !== 1 || !envelope.salt || !envelope.nonce || !envelope.tag || !envelope.digest || !envelope.data) {
    throw new Error("Sobre cifrado runtime inválido.");
  }
  const salt = Buffer.from(envelope.salt, "base64");
  const nonce = Buffer.from(envelope.nonce, "base64");
  const tag = Buffer.from(envelope.tag, "base64");
  if (salt.length !== 16 || nonce.length !== 12 || tag.length !== 16) throw new Error("Metadatos de cifrado runtime inválidos.");
  const key = scryptSync(secret(), salt, 32);
  const decipher = createDecipheriv("aes-256-gcm", key, nonce);
  decipher.setAAD(Buffer.from(markerVersion + "|" + keyName, "utf8"));
  decipher.setAuthTag(tag);
  const compressed = Buffer.concat([decipher.update(Buffer.from(envelope.data, "base64")), decipher.final()]);
  const plain = gunzipSync(compressed);
  if (sha256(plain) !== envelope.digest) throw new Error("Hash runtime incorrecto para " + keyName + ".");
  return JSON.parse(plain.toString("utf8"));
}

function parseMarker(message) {
  const match = /^(BIXIE_RUNTIME_JSON_V1|MOLLY_RUNTIME_JSON_V1)\|([A-Za-z0-9_-]+)\|([a-f0-9]{64})$/.exec(String(message.content || "").trim());
  if (!match) return null;
  try { return { key: decodeKey(match[2]), digest: match[3], version: match[1] }; } catch { return null; }
}

async function resolveChannel() {
  if (!client?.isReady?.()) throw new Error("Discord no está listo para el almacenamiento runtime.");
  if (channelPromise) return channelPromise;
  channelPromise = (async () => {
    const guild = await client.guilds.fetch(GUILD_ID());
    await guild.channels.fetch();
    const channel = guild.channels.cache.find(item =>
      item.type === ChannelType.GuildText &&
      item.name === "storage-backups" &&
      String(item.topic || "").startsWith(TOPIC_PREFIX)
    );
    if (!channel) throw new Error("No se encontró #storage-backups protegido para el almacenamiento runtime.");
    const everyone = channel.permissionOverwrites.cache.get(guild.roles.everyone.id);
    if (!everyone?.deny.has(PermissionFlagsBits.ViewChannel)) {
      throw new Error("#storage-backups no es privado para @everyone; se bloqueó el almacenamiento runtime.");
    }
    const permissions = channel.permissionsFor(client.user);
    const required = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles];
    if (required.some(permission => !permissions?.has(permission))) throw new Error("Faltan permisos en #storage-backups.");
    channelAvailable = true;
    return channel;
  })();
  try { return await channelPromise; } catch (error) { channelPromise = null; channelAvailable = false; throw error; }
}

export function configureDiscordJsonStorage(discordClient) {
  client = discordClient;
  channelPromise = null;
  channelAvailable = false;
  recordsIndex = null;
  recordsIndexPromise = null;
}

export function isDiscordJsonStorageReady() {
  return Boolean(client?.isReady?.() && channelAvailable);
}

async function buildRecordsIndex(channel) {
  if (recordsIndex) return recordsIndex;
  if (recordsIndexPromise) return recordsIndexPromise;

  recordsIndexPromise = (async () => {
    const index = new Map();
    let before;
    let scannedPages = 0;
    for (; scannedPages < MAX_HISTORY_PAGES; scannedPages++) {
      const batch = await channel.messages.fetch({ limit: 100, ...(before ? { before } : {}) });
      if (!batch.size) break;
      for (const message of batch.values()) {
        if (message.author?.id !== client.user.id) continue;
        const marker = parseMarker(message);
        if (!marker) continue;
        const entries = index.get(marker.key) || [];
        entries.push({ message, marker });
        index.set(marker.key, entries);
      }
      if (batch.size < 100) {
        scannedPages++;
        break;
      }
      before = [...batch.values()].reduce((oldest, item) =>
        !oldest || BigInt(item.id) < BigInt(oldest.id) ? item : oldest, null)?.id;
      if (!before) {
        scannedPages++;
        break;
      }
    }
    for (const entries of index.values()) {
      entries.sort((a, b) => Number(b.message.createdTimestamp) - Number(a.message.createdTimestamp));
    }
    recordsIndex = index;
    console.info("[BIXIE][DISCORD-DB] Índice de documentos cargado:", {
      documents: index.size,
      scannedPages
    });
    return index;
  })();

  try {
    return await recordsIndexPromise;
  } catch (error) {
    recordsIndexPromise = null;
    throw error;
  }
}

async function findRecords(channel, targetKey) {
  const index = await buildRecordsIndex(channel);
  return index.get(String(targetKey)) || [];
}

function updateIndexedRecord(key, message, digest) {
  if (!recordsIndex) return;
  recordsIndex.set(String(key), [{
    message,
    marker: { key: String(key), digest, version: MARKER }
  }]);
}

export async function readDiscordStoredJson(key) {
  // Database modules may request JSON during ES-module evaluation, before the
  // Discord ClientReady event. Do not treat that expected startup window as
  // a storage failure; callers can retry after configureDiscordJsonStorage().
  if (!client?.isReady?.()) return { found: false, value: null, deferred: true };
  const channel = await resolveChannel();
  const records = await findRecords(channel, String(key));
  const latest = records[0];
  if (!latest) return { found: false, value: null };
  const attachment = latest.message.attachments.first();
  if (!attachment) throw new Error("El registro runtime no tiene adjunto: " + key);
  const response = await fetch(attachment.url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error("No se pudo descargar el registro runtime: HTTP " + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  const value = decrypt(String(key), bytes, latest.marker.version);
  const actualDigest = sha256(Buffer.from(JSON.stringify(value), "utf8"));
  if (actualDigest !== latest.marker.digest) throw new Error("El marcador no coincide con el contenido cifrado de " + key + ".");
  return { found: true, value, messageId: latest.message.id };
}

function scheduleMirrorFlush() {
  if (retryTimer || !pending.size) return;
  if (!mirrorFlushMaxTimer) {
    mirrorFlushMaxTimer = setTimeout(() => {
      mirrorFlushMaxTimer = null;
      if (mirrorFlushTimer) clearTimeout(mirrorFlushTimer);
      mirrorFlushTimer = null;
      flushDiscordJsonStorage().catch(() => {});
    }, MIRROR_MAX_WAIT_MS);
    mirrorFlushMaxTimer.unref?.();
  }
  if (mirrorFlushTimer) clearTimeout(mirrorFlushTimer);
  mirrorFlushTimer = setTimeout(() => {
    mirrorFlushTimer = null;
    flushDiscordJsonStorage().catch(() => {});
  }, MIRROR_BATCH_INTERVAL_MS);
  mirrorFlushTimer.unref?.();
}

function scheduleMirrorRetry() {
  if (retryTimer || !pending.size) return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    flushDiscordJsonStorage().catch(() => {});
  }, MIRROR_RETRY_MS);
  retryTimer.unref?.();
}

async function writeMirrorDocument(channel, key, snapshot) {
  const encrypted = encrypt(key, snapshot);
  const digest = sha256(Buffer.from(JSON.stringify(snapshot), "utf8"));
  const previous = await findRecords(channel, key);
  const payload = {
    content: MARKER + "|" + keyOf(key) + "|" + digest,
    files: [{ attachment: encrypted, name: "bixie-runtime-" + sha256(key).slice(0, 16) + ".bjson" }],
    attachments: [],
    allowedMentions: { parse: [] }
  };
  // Replace the attachment on Bixie's existing message; never delete messages.
  const record = previous[0];
  const saved = record
    ? await record.message.edit(payload)
    : await channel.send(payload);
  if (!saved.attachments.first()) throw new Error("Discord no confirmó el adjunto runtime.");
  updateIndexedRecord(key, saved, digest);
}

export function mirrorDiscordStoredJson(key, value) {
  const normalizedKey = String(key);
  return new Promise((resolve, reject) => {
    const entry = pending.get(normalizedKey) || { value: null, waiters: [] };
    // Keep only the newest complete snapshot until the next periodic mirror batch.
    entry.value = structuredClone(value);
    entry.waiters.push({ resolve, reject });
    pending.set(normalizedKey, entry);
    scheduleMirrorFlush();
  });
}

export async function flushDiscordJsonStorage() {
  if (mirrorFlushTimer) clearTimeout(mirrorFlushTimer);
  if (mirrorFlushMaxTimer) clearTimeout(mirrorFlushMaxTimer);
  if (retryTimer) clearTimeout(retryTimer);
  mirrorFlushTimer = null;
  mirrorFlushMaxTimer = null;
  retryTimer = null;

  if (mirrorFlushInFlight) {
    const activeFlush = mirrorFlushInFlight;
    await activeFlush;
    if (mirrorFlushInFlight === activeFlush) mirrorFlushInFlight = null;
    if (pending.size) return flushDiscordJsonStorage();
    return true;
  }
  if (!pending.size) return true;

  const batch = [...pending.entries()];
  for (const [key] of batch) pending.delete(key);

  let processed = 0;
  const task = (async () => {
    try {
      const channel = await resolveChannel();
      for (; processed < batch.length; processed++) {
        const [key, originalEntry] = batch[processed];
        let entry = originalEntry;

        // If a newer snapshot arrived while this batch was waiting, consume it
        // now so the mirror performs one edit with the latest complete value.
        const newer = pending.get(key);
        if (newer) {
          pending.delete(key);
          entry = { value: newer.value, waiters: [...entry.waiters, ...newer.waiters] };
        }

        await writeMirrorDocument(channel, key, entry.value);
        for (const waiter of entry.waiters) waiter.resolve(true);
      }

      console.info("[BIXIE][DISCORD-DB] Lote de réplica completado:", { documents: processed });
    } catch (error) {
      // Requeue failed and unprocessed snapshots. Never replace a newer value.
      for (let index = processed; index < batch.length; index++) {
        const [key, entry] = batch[index];
        const newer = pending.get(key);
        if (newer) pending.delete(key);
        const waiters = [...entry.waiters, ...(newer?.waiters || [])];
        pending.set(key, { value: newer?.value ?? entry.value, waiters: [] });
        for (const waiter of waiters) waiter.reject(error);
      }
      scheduleMirrorRetry();
      console.error("[BIXIE][DISCORD-DB] Lote de almacenamiento principal pendiente; se reintentará sin borrar los mensajes existentes:", {
        completed: processed,
        pendingDocuments: pending.size + inFlightDocuments,
        error: error.message
      });
      throw error;
    } finally {
      inFlightDocuments = 0;
    }
  })();

  inFlightDocuments = batch.length;
  mirrorFlushInFlight = task;
  try {
    await task;
    return true;
  } finally {
    if (mirrorFlushInFlight === task) mirrorFlushInFlight = null;
    if (pending.size && !retryTimer) scheduleMirrorFlush();
  }
}

export function getDiscordJsonStorageStatus() {
  const connected = Boolean(client?.isReady?.());
  return {
    configured: Boolean(client),
    connected,
    channelVerified: channelAvailable,
    ready: connected && channelAvailable,
    mode: String(process.env.BIXIE_STORAGE_BACKEND || "discord").toLowerCase(),
    primary: String(process.env.BIXIE_STORAGE_BACKEND || "discord").toLowerCase() !== "postgres",
    pendingDocuments: pending.size + inFlightDocuments
  };
}
