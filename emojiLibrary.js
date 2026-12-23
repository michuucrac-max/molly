import fs from "node:fs";
import path from "node:path";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { buildEmbedFromTemplate, saveEmbedTemplate } from "./embedStorage.js";

export const EMOJI_LIBRARY_TARGET_VAULTS = 10;
export const EMOJI_LIBRARY_MAX_BYTES = 256 * 1024;
export const EMOJI_LIBRARY_DEFAULT_VAULT_IDS = Object.freeze([
  "1567006531738804224", "1585377430825337046", "1585377751009992859",
  "1585378006585712652", "1585378261897183487", "1585386407487217706",
  "1585386661422964767", "1585386914452603123", "1585387168711319594"
]);
export const EMOJI_LIBRARY_CATEGORIES = Object.freeze([
  { value: "cute", name: "Emociones cute" },
  { value: "dances", name: "Danzas" },
  { value: "verification", name: "Verificación" },
  { value: "security", name: "Seguridad" },
  { value: "honeypot", name: "Honeypot" },
  { value: "events", name: "Eventos" },
  { value: "general", name: "General" }
]);
export const BIXIE_SYSTEM_EMOJI_FALLBACKS = Object.freeze({
  cute: "💗", dances: "💃", verification: "✅", security: "🛡️",
  honeypot: "🍯", events: "🎉", general: "✨", help: "ℹ️",
  community: "👥", shop: "🛍️", economy: "🪙", roles: "🎭",
  success: "✅", error: "❌", info: "ℹ️", warning: "⚠️"
});
export const EMOJI_LIBRARY_BOOTSTRAP_ITEMS = Object.freeze([
  ["happy", "😄", "cute", "1f604"], ["tears", "🥹", "cute", "1f979"],
  ["wink", "😉", "cute", "1f609"], ["heart", "❤️", "cute", "2764"],
  ["laugh", "😂", "cute", "1f602"], ["wave", "👋", "cute", "1f44b"],
  ["dance", "💃", "dances", "1f483"], ["dancer", "🕺", "dances", "1f57a"],
  ["party", "🥳", "dances", "1f973"], ["check", "✅", "verification", "2705"],
  ["medal", "🏅", "verification", "1f3c5"], ["shield", "🛡️", "security", "1f6e1"],
  ["lock", "🔒", "security", "1f512"], ["warning", "⚠️", "security", "26a0"],
  ["honeypot", "🍯", "honeypot", "1f36f"], ["bee", "🐝", "honeypot", "1f41d"],
  ["confetti", "🎉", "events", "1f389"], ["gift", "🎁", "events", "1f381"],
  ["birthday", "🎂", "events", "1f382"], ["balloon", "🎈", "events", "1f388"],
  ["sparkles", "✨", "general", "2728"], ["star", "⭐", "general", "2b50"],
  ["group", "👥", "general", "1f465"], ["shopping_bag", "🛍️", "general", "1f6cd"],
  ["coin", "🪙", "general", "1fa99"], ["masks", "🎭", "general", "1f3ad"],
  ["cross", "❌", "general", "274c"], ["info", "ℹ️", "general", "2139"]
]);
const TWEMOJI_BASE = "https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/72x72/";
const FILE = path.resolve("./bixie-emoji-library.json");
const CATEGORY_NAMES = Object.fromEntries(EMOJI_LIBRARY_CATEGORIES.map(item => [item.value, item.name]));
const SYSTEM_ALIASES = Object.freeze({ help: "info", community: "group", shop: "shopping_bag", economy: "coin", roles: "masks" });

function emptyLibrary() {
  return { version: 3, targetVaultCount: EMOJI_LIBRARY_TARGET_VAULTS, vaultGuildIds: [...EMOJI_LIBRARY_DEFAULT_VAULT_IDS], items: {}, galleries: {} };
}
export function normalizeEmojiLibraryVaultIds(value) {
  const candidates = [...EMOJI_LIBRARY_DEFAULT_VAULT_IDS, ...(Array.isArray(value) ? value : [])];
  return [...new Set(candidates.map(item => String(item || "").trim()).filter(id => /^\d{17,20}$/.test(id)))]
    .slice(0, EMOJI_LIBRARY_TARGET_VAULTS);
}
function normalizeLibrary(value) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const rawItems = source.items && typeof source.items === "object" && !Array.isArray(source.items) ? source.items : {};
  const items = {};
  for (const [rawName, rawItem] of Object.entries(rawItems)) {
    if (!rawItem || typeof rawItem !== "object") continue;
    let name;
    try { name = normalizeEmojiLibraryName(rawItem.name || rawName); } catch { continue; }
    if (!/^\d{17,20}$/.test(String(rawItem.emojiId || "")) || !/^\d{17,20}$/.test(String(rawItem.vaultGuildId || ""))) continue;
    items[name] = {
      ...rawItem,
      name,
      category: CATEGORY_NAMES[rawItem.category] ? rawItem.category : "general",
      emojiId: String(rawItem.emojiId),
      vaultGuildId: String(rawItem.vaultGuildId),
      storageType: rawItem.storageType === "guild" ? "guild" : "legacy"
    };
  }
  return {
    version: 3,
    targetVaultCount: EMOJI_LIBRARY_TARGET_VAULTS,
    vaultGuildIds: normalizeEmojiLibraryVaultIds(source.vaultGuildIds),
    items,
    galleries: source.galleries && typeof source.galleries === "object" && !Array.isArray(source.galleries) ? source.galleries : {}
  };
}
function loadLocal() {
  try { return normalizeLibrary(JSON.parse(fs.readFileSync(FILE, "utf8"))); }
  catch { return emptyLibrary(); }
}
let library = loadLocal();
async function saveLibrary() {
  if (isDatabaseReady()) await setStoredJson("bixie-emoji-library.json", library);
  const temporary = FILE + ".tmp";
  fs.writeFileSync(temporary, JSON.stringify(library, null, 2));
  fs.renameSync(temporary, FILE);
}
export async function initializeEmojiLibraryStorage() {
  const stored = isDatabaseReady() ? await getStoredJson("bixie-emoji-library.json", null) : null;
  library = normalizeLibrary(stored || loadLocal());
  if (!stored || Number(stored?.version) !== 3) await saveLibrary();
  return true;
}
export function normalizeEmojiLibraryName(value) {
  const name = String(value || "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9_]/g, "_").replace(/_+/g, "_").replace(/^_+|_+$/g, "");
  if (name.length < 2 || name.length > 32) throw new Error("El nombre debe tener entre 2 y 32 caracteres.");
  return name;
}
export function getEmojiLibraryEmojiLimits(guildOrTier) {
  const tier = typeof guildOrTier === "object" ? Number(guildOrTier?.premiumTier) || 0 : Number(guildOrTier) || 0;
  const limit = [50, 100, 150, 250][Math.max(0, Math.min(3, tier))];
  return { static: limit, animated: limit };
}
export function getEmojiLibraryEmojiCounts(guild) {
  const emojis = [...(guild?.emojis?.cache?.values?.() || [])];
  return {
    static: emojis.filter(item => !item.animated).length,
    animated: emojis.filter(item => Boolean(item.animated)).length,
    total: emojis.length
  };
}
export function getEmojiLibraryEmojiAvailability(guild) {
  const limits = getEmojiLibraryEmojiLimits(guild);
  const counts = getEmojiLibraryEmojiCounts(guild);
  return {
    limits,
    counts,
    remaining: {
      static: Math.max(0, limits.static - counts.static),
      animated: Math.max(0, limits.animated - counts.animated)
    }
  };
}
export function buildGuildEmojiTag(name, id, animated = false) {
  const safeName = normalizeEmojiLibraryName(name);
  if (!/^\d{17,20}$/.test(String(id || ""))) return "";
  return "<" + (animated ? "a" : "") + ":" + safeName + ":" + id + ">";
}
export function replaceBixieEmojiTokens(value, items = library.items) {
  return String(value ?? "").replace(/\{emoji:([a-z0-9_]{2,32})\}/gi, (match, rawName) =>
    items[String(rawName).toLowerCase()]?.emojiTag || match
  );
}
export function resolveBixieEmojiText(value) {
  return replaceBixieEmojiTokens(value, library.items);
}
export function getBixieSystemEmoji(name, fallback = null) {
  const key = String(name || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
  const item = library.items[key] || library.items[SYSTEM_ALIASES[key]];
  return String(item?.emojiTag || fallback || BIXIE_SYSTEM_EMOJI_FALLBACKS[key] || "✨");
}


export function normalizeEmojiSourceUrl(raw) {
  let url;
  try { url = new URL(String(raw || "").trim()); }
  catch { throw new Error("Introduce una URL directa de imagen válida."); }
  if (url.protocol !== "https:" || url.username || url.password || !url.hostname) {
    throw new Error("La imagen debe usar una URL pública HTTPS.");
  }
  url.hash = "";
  return url;
}
export function detectEmojiFormat(bytes) {
  const data = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes || []);
  if (data.length >= 8 && data.subarray(0, 8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]))) return "png";
  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return "jpg";
  if (data.length >= 6 && ["GIF87a","GIF89a"].includes(data.subarray(0,6).toString("ascii"))) return "gif";
  if (data.length >= 12 && data.subarray(0,4).toString("ascii") === "RIFF" && data.subarray(8,12).toString("ascii") === "WEBP") return "webp";
  if (data.length >= 12 && data.subarray(4,8).toString("ascii") === "ftyp" && ["avif","avis"].includes(data.subarray(8,12).toString("ascii"))) return "avif";
  return null;
}
function countGifFrames(bytes) {
  if (bytes.length < 13) return 0;
  let offset = 13, frames = 0, steps = 0;
  const flags = bytes[10];
  if (flags & 0x80) offset += 3 * (2 ** ((flags & 0x07) + 1));
  while (offset < bytes.length && steps++ < 10000) {
    const marker = bytes[offset++];
    if (marker === 0x3b) break;
    if (marker === 0x2c) {
      if (offset + 9 > bytes.length) break;
      const imageFlags = bytes[offset + 8];
      offset += 9;
      if (imageFlags & 0x80) offset += 3 * (2 ** ((imageFlags & 0x07) + 1));
      if (offset >= bytes.length) break;
      offset++;
      while (offset < bytes.length) {
        const size = bytes[offset++];
        if (!size) break;
        offset += size;
      }
      frames++;
    } else if (marker === 0x21) {
      if (offset >= bytes.length) break;
      offset++;
      while (offset < bytes.length) {
        const size = bytes[offset++];
        if (!size) break;
        offset += size;
      }
    } else break;
    if (offset > bytes.length) break;
  }
  return frames;
}
export function isAnimatedEmojiFile(format, bytes, url = "") {
  if (format === "gif") return countGifFrames(bytes) > 1;
  if (format === "png") return Buffer.from(bytes).includes(Buffer.from("acTL"));
  if (format === "webp") {
    if (/animated=true/i.test(String(url))) return true;
    const data = Buffer.from(bytes);
    let offset = 12;
    while (offset + 8 <= data.length) {
      const chunk = data.toString("ascii", offset, offset + 4);
      const size = data.readUInt32LE(offset + 4);
      if (chunk === "VP8X" && offset + 8 < data.length) return Boolean(data[offset + 8] & 0x02);
      offset += 8 + size + (size % 2);
    }
  }
  return false;
}
function isPrivateEmojiAddress(address) {
  const value = String(address || "").toLowerCase().replace(/^::ffff:/, "");
  const family = isIP(value);
  if (family === 4) {
    const [a,b,c] = value.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 168 || (b === 0 && c === 0))) ||
      (a === 198 && (b === 18 || b === 19 || b === 51)) || (a === 203 && b === 0 && c === 113);
  }
  if (family === 6) return value === "::" || value === "::1" || value.startsWith("fc") ||
    value.startsWith("fd") || /^fe[89ab]/.test(value) || value.startsWith("ff");
  return true;
}
async function assertPublicEmojiHost(url) {
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(hostname)) {
    if (isPrivateEmojiAddress(hostname)) throw new Error("La URL debe apuntar a una dirección pública.");
    return;
  }
  let addresses;
  try { addresses = await lookup(hostname, { all: true, verbatim: true }); }
  catch { throw new Error("No pude comprobar el dominio de la imagen."); }
  if (!addresses.length || addresses.some(item => isPrivateEmojiAddress(item.address))) {
    throw new Error("La URL debe apuntar a un servidor público.");
  }
}
export async function fetchEmojiSource(rawUrl) {
  const url = normalizeEmojiSourceUrl(rawUrl);
  await assertPublicEmojiHost(url);
  const response = await fetch(url.href, {
    redirect: "error",
    signal: AbortSignal.timeout(12000),
    headers: { "user-agent": "Bixie-Emoji-Creator/1.0" }
  });
  if (!response.ok) throw new Error("No pude descargar la imagen (HTTP " + response.status + ").");
  if (!response.body) throw new Error("El enlace no devolvió un archivo de imagen.");
  const declared = Number(response.headers.get("content-length") || 0);
  if (declared >= EMOJI_LIBRARY_MAX_BYTES) throw new Error("El emoji debe pesar menos de 256 KiB.");
  const reader = response.body.getReader(), chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total >= EMOJI_LIBRARY_MAX_BYTES) {
        await reader.cancel().catch(() => {});
        throw new Error("El emoji debe pesar menos de 256 KiB.");
      }
      chunks.push(Buffer.from(value));
    }
  } finally { reader.releaseLock?.(); }
  const bytes = Buffer.concat(chunks, total);
  const format = detectEmojiFormat(bytes);
  if (!format) throw new Error("La URL no contiene un PNG, JPEG, GIF, WebP o AVIF válido.");
  return { bytes, format, animated: isAnimatedEmojiFile(format, bytes, url.href) };
}
function categoryLabel(category) { return CATEGORY_NAMES[category] || CATEGORY_NAMES.general; }
function imageUrlForEmoji(id, animated) {
  return "https://cdn.discordapp.com/emojis/" + id + ".webp" + (animated ? "?animated=true" : "");
}
function categorySlug(category) { return "bixie-" + String(category || "general").replace(/[^a-z0-9-]/g, "-"); }
function requireOwner(userId) {
  if (!process.env.OWNER_ID || String(process.env.OWNER_ID) !== String(userId)) {
    throw new Error("Esta acción está reservada al propietario de Bixie porque modifica emojis compartidos por todos los servidores.");
  }
}
async function getVaultCandidates(client, category = null, animated = false) {
  const candidates = [];
  const type = animated ? "animated" : "static";
  for (const guildId of library.vaultGuildIds) {
    const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
    if (!guild) continue;
    const bot = guild.members.me || await guild.members.fetchMe().catch(() => null);
    if (!bot) continue;
    const canCreate = bot.permissions.has(PermissionFlagsBits.CreateGuildExpressions);
    if (!canCreate || !bot.permissions.has(PermissionFlagsBits.ManageChannels)) continue;
    await guild.channels.fetch().catch(() => null);
    const emojis = await guild.emojis.fetch().catch(() => null);
    if (!emojis || guild.channels.cache.size >= 480) continue;
    const availability = getEmojiLibraryEmojiAvailability(guild);
    if (availability.remaining[type] <= 0) continue;
    const assigned = Object.values(library.items).filter(item => item.vaultGuildId === guildId).length;
    const usage = availability.counts[type] / Math.max(1, availability.limits[type]);
    candidates.push({ guild, availability, score: usage + assigned * 0.002 + guild.channels.cache.size * 0.0001 });
  }
  return candidates.sort((a, b) => a.score - b.score);
}
async function chooseVault(client, category = null, animated = false) {
  const candidates = await getVaultCandidates(client, category, animated);
  if (!candidates.length) {
    throw new Error("No hay un servidor de reserva disponible con permiso Crear expresiones, Administrar canales y cupos libres para emojis " + (animated ? "animados" : "estáticos") + ". Revisa los diez servidores configurados.");
  }
  if (category) {
    const preferred = Object.values(library.items).find(item => item.category === category && item.vaultGuildId)?.vaultGuildId;
    const existing = candidates.find(item => item.guild.id === preferred);
    if (existing) return existing.guild;
  }
  return candidates[0].guild;
}
async function ensureGalleryCategory(guild, category) {
  await guild.channels.fetch().catch(() => null);
  const base = categorySlug(category);
  const groups = [...guild.channels.cache.values()]
    .filter(channel => channel.type === ChannelType.GuildCategory && (channel.name === base || channel.name.startsWith(base + "-")))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
  for (const group of groups) {
    if (guild.channels.cache.filter(channel => channel.parentId === group.id).size < 50) return group;
  }
  if (guild.channels.cache.size >= 480) throw new Error("El servidor de galería está cerca del límite de canales.");
  const suffix = groups.length ? "-" + (groups.length + 1) : "";
  return guild.channels.create({ name: (base + suffix).slice(0, 100), type: ChannelType.GuildCategory, reason: "Categoría de la galería de Bixie" });
}
async function ensureGalleryChannel(guild, category) {
  await guild.channels.fetch().catch(() => null);
  const parent = await ensureGalleryCategory(guild, category);
  const key = guild.id + ":" + category;
  const saved = library.galleries[key] && typeof library.galleries[key] === "object" ? library.galleries[key] : {};
  let channel = saved.channelId ? await guild.channels.fetch(saved.channelId).catch(() => null) : null;
  if (channel?.type !== ChannelType.GuildText || channel.parentId !== parent.id) {
    channel = [...guild.channels.cache.values()].find(item =>
      item.type === ChannelType.GuildText && item.parentId === parent.id && item.name === "emojis"
    ) || null;
  }
  if (!channel) {
    if (guild.channels.cache.size >= 480) throw new Error("El servidor de galería está cerca del límite de canales.");
    channel = await guild.channels.create({
      name: "emojis", type: ChannelType.GuildText, parent: parent.id,
      topic: ("Biblioteca oficial de emojis de Bixie · " + categoryLabel(category)).slice(0, 1024),
      reason: "Crear la galería agrupada de " + categoryLabel(category)
    });
  }
  library.galleries[key] = {
    ...saved,
    channelId: channel.id,
    messageIds: Array.isArray(saved.messageIds) ? saved.messageIds.filter(Boolean) : []
  };
  await saveLibrary();
  return channel;
}
function galleryDraft(category, items, page, pageCount, total) {
  return {
    title: getBixieSystemEmoji(category) + " Bixie · " + categoryLabel(category) + (pageCount > 1 ? " · " + page + "/" + pageCount : ""),
    description: "Emojis propios de Bixie creados en sus servidores de reserva.\nUsa {emoji:nombre} en las plantillas de embed y mensajes compatibles.",
    color: "E8A8D8",
    footer: "Biblioteca oficial de Bixie · " + total + " emoji(s) en esta categoría",
    fields: items.map(item => ({
      name: ((item.emojiTag || "") + "  " + item.name).slice(0, 256),
      value: "Plantilla: {emoji:" + item.name + "} · " + (item.animated ? "Animado" : "Estático"),
      inline: true
    }))
  };
}
async function publishGalleryCategory(guild, category) {
  const items = listItems(category).filter(item => item.vaultGuildId === guild.id);
  const key = guild.id + ":" + category;
  if (!items.length) return { guild, channel: null, count: 0 };
  const channel = await ensureGalleryChannel(guild, category);
  const chunks = [];
  for (let index = 0; index < items.length; index += 20) chunks.push(items.slice(index, index + 20));
  const templateName = ("Bixie · Emojis · " + categoryLabel(category)).slice(0, 80);
  const initialDraft = galleryDraft(category, chunks[0], 1, chunks.length, items.length);
  const template = saveEmbedTemplate(guild.id, templateName, initialDraft) || initialDraft;
  const saved = library.galleries[key];
  const messageIds = [...saved.messageIds];
  for (let index = 0; index < chunks.length; index++) {
    const draft = { ...template, ...galleryDraft(category, chunks[index], index + 1, chunks.length, items.length) };
    const embed = buildEmbedFromTemplate(draft, resolveBixieEmojiText);
    const previous = messageIds[index] ? await channel.messages.fetch(messageIds[index]).catch(() => null) : null;
    if (previous) await previous.edit({ embeds: [embed] });
    else {
      const message = await channel.send({ embeds: [embed] });
      messageIds[index] = message.id;
      library.galleries[key] = { ...saved, channelId: channel.id, messageIds: [...messageIds] };
      await saveLibrary();
    }
  }
  for (const obsoleteId of messageIds.slice(chunks.length)) {
    const obsolete = await channel.messages.fetch(obsoleteId).catch(() => null);
    if (obsolete) await obsolete.delete().catch(() => {});
  }
  library.galleries[key] = { ...saved, channelId: channel.id, messageIds: messageIds.slice(0, chunks.length) };
  await saveLibrary();
  return { guild, channel, count: items.length };
}
function listItems(category) {
  return Object.values(library.items)
    .filter(item => !category || item.category === category)
    .sort((a, b) => a.name.localeCompare(b.name));
}
function listEmbed(category) {
  const items = listItems(category);
  return buildEmbedFromTemplate({
    title: getBixieSystemEmoji(category || "general") + " Bixie · Biblioteca de emojis",
    description: items.length ? "Usa {emoji:nombre} en plantillas de embed y textos compatibles." : "Todavía no hay emojis en esta categoría.",
    color: "E8A8D8",
    footer: items.length + " emoji(s) en la biblioteca",
    fields: items.slice(0, 20).map(item => ({
      name: item.emojiTag + "  " + item.name,
      value: categoryLabel(item.category) + " · " + (item.animated ? "Animado" : "Estático"),
      inline: true
    }))
  }, resolveBixieEmojiText);
}


async function buildPublicEmojiList(_client, category = null, page = 1) {
  const records = listItems(category);
  const pageSize = 20;
  const pageCount = Math.max(1, Math.ceil(records.length / pageSize));
  const current = Math.max(1, Math.min(pageCount, Number(page) || 1));
  const visible = records.slice((current - 1) * pageSize, current * pageSize);
  const draft = {
    title: getBixieSystemEmoji(category || "general") + " Bixie · " + (category ? categoryLabel(category) : "Todos los emojis"),
    description: records.length
      ? "Emojis creados por Bixie en sus servidores privados de reserva. Usa {emoji:nombre} en textos y plantillas compatibles."
      : "Todavía no hay emojis creados en esta categoría.",
    color: "E8A8D8",
    footer: "Página " + current + "/" + pageCount + " · " + records.length + " emoji(s)",
    fields: visible.map(item => ({
      name: (item.emojiTag || BIXIE_SYSTEM_EMOJI_FALLBACKS.general) + "  " + item.name,
      value: "Categoría: " + categoryLabel(item.category) + " · Servidor: " + item.vaultGuildId,
      inline: true
    }))
  };
  return buildEmbedFromTemplate(draft, resolveBixieEmojiText);
}
async function statusData(client) {
  const vaults = [];
  for (const id of library.vaultGuildIds) {
    const guild = client.guilds.cache.get(id) || await client.guilds.fetch(id).catch(() => null);
    if (!guild) {
      vaults.push({ id, name: null, available: false, used: null, limits: { static: 0, animated: 0 }, remaining: { static: 0, animated: 0 } });
      continue;
    }
    const bot = guild.members.me || await guild.members.fetchMe().catch(() => null);
    await guild.channels.fetch().catch(() => null);
    const emojis = await guild.emojis.fetch().catch(() => null);
    const canCreate = Boolean(bot?.permissions.has(PermissionFlagsBits.CreateGuildExpressions));
    const canManageChannels = Boolean(bot?.permissions.has(PermissionFlagsBits.ManageChannels));
    const availability = getEmojiLibraryEmojiAvailability(guild);
    const available = Boolean(emojis && canCreate && canManageChannels &&
      (availability.remaining.static > 0 || availability.remaining.animated > 0) && guild.channels.cache.size < 480);
    vaults.push({
      id, name: guild.name, available, canCreate, canManageChannels,
      used: availability.counts, limits: availability.limits, remaining: availability.remaining,
      channels: guild.channels.cache.size
    });
  }
  return {
    itemCount: Object.keys(library.items).length,
    vaults,
    available: vaults.filter(item => item.available).length,
    missing: Math.max(0, EMOJI_LIBRARY_TARGET_VAULTS - library.vaultGuildIds.length)
  };
}
function formatStatus(status) {
  const lines = [
    "Emojis creados por Bixie: " + status.itemCount,
    "Servidores de reserva configurados: " + library.vaultGuildIds.length + "/" + EMOJI_LIBRARY_TARGET_VAULTS,
    "Servidores con cupos y permisos disponibles: " + status.available + "/" + library.vaultGuildIds.length
  ];
  if (status.missing) lines.push("Faltan " + status.missing + " ID(s) de servidor de reserva.");
  lines.push("", ...status.vaults.map((item, index) =>
    (index + 1) + ". " + (item.name || "No accesible") + " · " + item.id +
    (item.used ? " · Estáticos " + item.used.static + "/" + item.limits.static + " · Animados " + item.used.animated + "/" + item.limits.animated : "")
  ));
  return lines.join("\n");
}
async function createLibraryResource(client, options) {
  const name = normalizeEmojiLibraryName(options.name);
  const category = options.category;
  if (!CATEGORY_NAMES[category]) throw new Error("Selecciona una categoría válida.");
  if (library.items[name] && !options.migrate) throw new Error("Ya existe un emoji llamado " + name + ".");
  const asset = await fetchEmojiSource(options.imageUrl);
  const guild = await chooseVault(client, category, asset.animated);
  await guild.emojis.fetch().catch(() => null);
  const existing = guild.emojis.cache.find(item => String(item.name).toLowerCase() === name.toLowerCase());
  if (existing) throw new Error("El nombre ya está ocupado en el servidor de reserva " + guild.name + ".");
  const emoji = await guild.emojis.create({
    attachment: asset.bytes,
    name,
    reason: "Crear emoji de Bixie · " + categoryLabel(category)
  });
  const item = {
    name,
    category,
    emojiId: emoji.id,
    emojiTag: buildGuildEmojiTag(emoji.name || name, emoji.id, Boolean(emoji.animated || asset.animated)),
    vaultGuildId: guild.id,
    storageType: "guild",
    imageUrl: imageUrlForEmoji(emoji.id, Boolean(emoji.animated || asset.animated)),
    sourceFormat: asset.format,
    animated: Boolean(emoji.animated || asset.animated),
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  library.items[name] = item;
  await saveLibrary();
  if (!options.skipGallery) {
    try {
      const published = await publishGalleryCategory(guild, category);
      return { item, guild: published.guild, channel: published.channel, count: published.count };
    } catch (error) {
      return { item, guild, channel: null, galleryError: error?.message || String(error) };
    }
  }
  return { item, guild, channel: null, count: 0 };
}
async function removeResource(client, rawName) {
  const name = normalizeEmojiLibraryName(rawName);
  const item = library.items[name];
  if (!item) throw new Error("No encontré " + name + " en la biblioteca.");
  const guild = item.vaultGuildId
    ? (client.guilds.cache.get(item.vaultGuildId) || await client.guilds.fetch(item.vaultGuildId).catch(() => null))
    : null;
  if (guild && item.emojiId) await guild.emojis.delete(item.emojiId, "Retirar " + name + " de la biblioteca de Bixie").catch(() => {});
  delete library.items[name];
  await saveLibrary();
  if (guild) await publishGalleryCategory(guild, item.category).catch(() => {});
  return item;
}
async function syncLibrary(client) {
  const result = { updated: 0, missing: 0, migrated: 0, failed: [] };
  const groups = new Map();
  for (const item of listItems()) {
    let guild = item.vaultGuildId
      ? (client.guilds.cache.get(item.vaultGuildId) || await client.guilds.fetch(item.vaultGuildId).catch(() => null))
      : null;
    let emoji = null;
    if (guild) {
      const emojis = await guild.emojis.fetch().catch(() => null);
      emoji = emojis?.get(item.emojiId) || null;
    }
    if (!emoji && item.storageType !== "guild" && item.imageUrl) {
      try {
        const asset = await fetchEmojiSource(item.imageUrl);
        guild = await chooseVault(client, item.category, asset.animated);
        emoji = await guild.emojis.create({
          attachment: asset.bytes,
          name: item.name,
          reason: "Migrar emoji anterior al servidor de reserva de Bixie"
        });
        item.vaultGuildId = guild.id;
        item.emojiId = emoji.id;
        item.storageType = "guild";
        item.animated = Boolean(emoji.animated || asset.animated);
        item.imageUrl = imageUrlForEmoji(emoji.id, item.animated);
        item.sourceFormat = asset.format;
        result.migrated++;
      } catch (error) {
        result.failed.push(item.name + ": no se pudo migrar: " + (error?.message || "error"));
        continue;
      }
    }
    if (!emoji) {
      result.missing++;
      result.failed.push(item.name + ": emoji ausente o servidor de reserva inaccesible.");
      continue;
    }
    item.emojiTag = buildGuildEmojiTag(emoji.name || item.name, emoji.id, Boolean(emoji.animated));
    item.imageUrl = imageUrlForEmoji(emoji.id, Boolean(emoji.animated));
    item.storageType = "guild";
    item.updatedAt = Date.now();
    const key = String(item.vaultGuildId) + ":" + item.category;
    if (!groups.has(key)) groups.set(key, { guild, category: item.category });
  }
  for (const { guild, category } of groups.values()) {
    try {
      await publishGalleryCategory(guild, category);
      result.updated++;
    } catch (error) {
      result.failed.push(category + ": " + (error?.message || "falló la publicación"));
    }
  }
  await saveLibrary();
  return result;
}
export async function seedDefaultEmojiLibrary(client) {
  const summary = { created: 0, existing: 0, migrated: 0, failed: [] };
  const changedGroups = new Map();
  for (const [name, unicode, category, codepoint] of EMOJI_LIBRARY_BOOTSTRAP_ITEMS) {
    const existing = library.items[name];
    if (existing?.storageType === "guild" && existing.emojiId && existing.vaultGuildId) {
      const guild = client.guilds.cache.get(existing.vaultGuildId) || await client.guilds.fetch(existing.vaultGuildId).catch(() => null);
      const emoji = guild ? await guild.emojis.fetch(existing.emojiId).catch(() => null) : null;
      if (emoji) {
        existing.emojiTag = buildGuildEmojiTag(emoji.name || name, emoji.id, Boolean(emoji.animated));
        existing.imageUrl = imageUrlForEmoji(emoji.id, Boolean(emoji.animated));
        summary.existing++;
        continue;
      }
    }
    const sourceUrl = TWEMOJI_BASE + codepoint + ".png";
    try {
      const result = await createLibraryResource(client, {
        name,
        category,
        imageUrl: existing?.imageUrl || sourceUrl,
        skipGallery: true,
        migrate: Boolean(existing)
      });
      if (existing?.storageType !== "guild") summary.migrated++;
      else summary.created++;
      changedGroups.set(result.guild.id + ":" + category, { guild: result.guild, category });
    } catch (error) {
      summary.failed.push(name + ": " + (error?.message || "no se pudo crear"));
    }
  }
  for (const { guild, category } of changedGroups.values()) {
    try { await publishGalleryCategory(guild, category); }
    catch (error) { summary.failed.push(category + ": no se pudo publicar la plantilla: " + (error?.message || "error")); }
  }
  if (summary.created || summary.migrated || summary.failed.length) {
    console.info("[BIXIE][EMOJI-LIBRARY] Semillas:", JSON.stringify(summary));
  }
  return summary;
}

const categoryChoices = EMOJI_LIBRARY_CATEGORIES.map(item => ({ name: item.name, value: item.value }));
export const emojiLibrarySlashCommands = [
  new SlashCommandBuilder().setName("emojis").setDescription("Muestra todos los emojis creados por Bixie en sus servidores de reserva.")
    .addStringOption(option => option.setName("category").setDescription("Filtra por categoría.").setRequired(false).addChoices(...categoryChoices))
    .addIntegerOption(option => option.setName("page").setDescription("Página del catálogo.").setMinValue(1).setMaxValue(100).setRequired(false))
    .toJSON(),
  new SlashCommandBuilder().setName("emoji-library").setDescription("Administra emojis de Bixie creados en los servidores de reserva.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(sub => sub.setName("add").setDescription("Crea un emoji real mediante una URL pública.")
      .addStringOption(option => option.setName("name").setDescription("Nombre del emoji (2–32 caracteres).").setMinLength(2).setMaxLength(32).setRequired(true))
      .addStringOption(option => option.setName("category").setDescription("Categoría de la galería.").setRequired(true).addChoices(...categoryChoices))
      .addStringOption(option => option.setName("image_url").setDescription("URL HTTPS directa a una imagen de emoji.").setMaxLength(1000).setRequired(true)))
    .addSubcommand(sub => sub.setName("list").setDescription("Muestra los emojis creados.")
      .addStringOption(option => option.setName("category").setDescription("Filtra por categoría.").setRequired(false).addChoices(...categoryChoices)))
    .addSubcommand(sub => sub.setName("remove").setDescription("Retira un emoji de su servidor de reserva.")
      .addStringOption(option => option.setName("name").setDescription("Nombre exacto del emoji.").setRequired(true)))
    .addSubcommand(sub => sub.setName("status").setDescription("Consulta los cupos y permisos de los servidores de reserva."))
    .addSubcommand(sub => sub.setName("sync").setDescription("Comprueba IDs y actualiza las galerías guardadas."))
    .addSubcommandGroup(group => group.setName("server").setDescription("Configura los servidores de reserva de emojis.")
      .addSubcommand(sub => sub.setName("add").setDescription("Añade un servidor a los diez servidores de reserva.")
        .addStringOption(option => option.setName("guild_id").setDescription("ID del servidor donde está Bixie.").setMinLength(17).setMaxLength(20).setRequired(true))))
    .toJSON()
];
export async function handleEmojiLibrarySlash(interaction) {
  if (!interaction?.isChatInputCommand?.() || !["emoji-library", "emojis"].includes(interaction.commandName)) return false;
  const publicList = interaction.commandName === "emojis";
  await interaction.deferReply({ ephemeral: !publicList }).catch(() => {});
  try {
    if (!publicList) requireOwner(interaction.user.id);
    const group = publicList ? null : interaction.options.getSubcommandGroup(false);
    const sub = publicList ? "list" : interaction.options.getSubcommand();
    if (group === "server" && sub === "add") {
      const id = interaction.options.getString("guild_id", true).trim();
      if (!/^\d{17,20}$/.test(id)) throw new Error("El ID del servidor no tiene un formato válido.");
      if (library.vaultGuildIds.includes(id)) throw new Error("Ese servidor ya está configurado.");
      if (library.vaultGuildIds.length >= EMOJI_LIBRARY_TARGET_VAULTS) throw new Error("Ya están configurados los diez servidores.");
      library.vaultGuildIds.push(id);
      await saveLibrary();
      const guild = interaction.client.guilds.cache.get(id) || await interaction.client.guilds.fetch(id).catch(() => null);
      await interaction.editReply({ content: guild
        ? "Añadido: " + guild.name + ". Servidores de reserva: " + library.vaultGuildIds.length + "/" + EMOJI_LIBRARY_TARGET_VAULTS + "."
        : "ID añadido; Bixie todavía no tiene acceso a ese servidor. Se activará cuando Bixie esté instalada allí." });
      return true;
    }
    if (!publicList && sub === "add") {
      const result = await createLibraryResource(interaction.client, {
        name: interaction.options.getString("name", true),
        category: interaction.options.getString("category", true),
        imageUrl: interaction.options.getString("image_url", true)
      });
      await interaction.editReply({ content: result.channel
        ? "Emoji " + result.item.emojiTag + " creado en " + result.guild.name + " y agregado a la galería <#" + result.channel.id + ">."
        : "Emoji " + result.item.name + " creado en " + result.guild.name + ", pero no pude actualizar la galería: " + result.galleryError + ". Ejecuta /emoji-library sync para reintentar." });
      return true;
    }
    if (!publicList && sub === "remove") {
      const removed = await removeResource(interaction.client, interaction.options.getString("name", true));
      await interaction.editReply({ content: "Emoji " + removed.name + " retirado del servidor de reserva y de la biblioteca." });
      return true;
    }
    if (!publicList && sub === "status") {
      await interaction.editReply({ content: formatStatus(await statusData(interaction.client)) });
      return true;
    }
    if (!publicList && sub === "sync") {
      const result = await syncLibrary(interaction.client);
      await interaction.editReply({ content: "Sincronización: " + result.updated + " galerías actualizadas; " + result.missing + " emojis ausentes; " + result.migrated + " emojis migrados." +
        (result.failed.length ? "\nErrores: " + result.failed.slice(0, 10).join(" · ") : "") });
      return true;
    }
    const category = interaction.options.getString("category") || null;
    const page = publicList ? (interaction.options.getInteger("page") || 1) : 1;
    await interaction.editReply({ embeds: [await buildPublicEmojiList(interaction.client, category, page)] });
    return true;
  } catch (error) {
    await interaction.editReply({ content: String(error?.message || "No se pudo administrar la biblioteca.") }).catch(() => {});
    return true;
  }
}


export async function handleEmojiLibraryPrefix(message, commandName, args = []) {
  const command = String(commandName || "").toLowerCase();
  if (!["emoji-library", "emojilib", "emojis"].includes(command)) return false;
  try {
    const values = Array.isArray(args) ? [...args] : String(args || "").trim().split(/\s+/).filter(Boolean);
    if (command === "emojis") {
      const category = String(values[0] || "").toLowerCase() || null;
      if (category && !CATEGORY_NAMES[category]) throw new Error("Categoría no válida. Usa cute, dances, verification, security, honeypot, events o general.");
      const page = Math.max(1, Number.parseInt(values[1] || "1", 10) || 1);
      await message.reply({ embeds: [await buildPublicEmojiList(message.client, category, page)], allowedMentions: { parse: [] } });
      return true;
    }
    requireOwner(message.author.id);
    const sub = String(values.shift() || "status").toLowerCase();
    if (sub === "template") {
      await message.reply("Bixie · Plantilla de creación de emojis\n" +
        "Cada línea crea un emoji real en uno de los servidores privados de reserva. La URL solo se usa para crearlo; después Bixie utiliza el ID guardado.\n" +
        "EMOJI|URL_HTTPS|nombre|categoría\n" +
        "EMOJI|https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/72x72/1f604.png|happy|cute\n" +
        "Categorías: cute, dances, verification, security, honeypot, events, general. Para un lote usa b;emoji-library import y pega debajo una línea por emoji.");
      return true;
    }
    if (sub === "import") {
      const raw = String(message.content || "");
      const body = raw.split(/\r?\n/).slice(1).join("\n").trim();
      const rows = body.split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith("#"));
      if (!rows.length) throw new Error("Primero usa b;emoji-library template y después pega una línea EMOJI|URL|nombre|categoría por recurso.");
      if (rows.length > 20) throw new Error("Puedes crear hasta 20 emojis por lote.");
      const created = [], failed = [], groups = new Map();
      for (const line of rows) {
        const parts = line.split("|").map(value => value.trim());
        if (parts.length !== 4 || parts[0].toUpperCase() !== "EMOJI") {
          failed.push(line.slice(0, 70) + ": formato incorrecto");
          continue;
        }
        const [, imageUrl, name, category] = parts;
        try {
          const result = await createLibraryResource(message.client, { name, category: category.toLowerCase(), imageUrl, skipGallery: true });
          created.push(result.item.emojiTag + " " + name);
          groups.set(result.guild.id + ":" + category, { guild: result.guild, category: category.toLowerCase() });
        } catch (error) {
          failed.push(name + ": " + (error?.message || "no se pudo crear"));
        }
      }
      for (const { guild, category } of groups.values()) await publishGalleryCategory(guild, category).catch(() => {});
      await message.reply({
        content: ["Bixie · Lote de emojis", "Creados: " + created.length + "/" + rows.length, ...created.slice(0, 10), ...(failed.length ? ["Errores: " + failed.slice(0, 6).join(" · ")] : [])].join("\n"),
        allowedMentions: { parse: [] }
      });
      return true;
    }
    if (sub === "status") {
      await message.reply(formatStatus(await statusData(message.client)));
      return true;
    }
    if (sub === "list") {
      const category = String(values.shift() || "").toLowerCase() || null;
      if (category && !CATEGORY_NAMES[category]) throw new Error("Categoría no válida.");
      await message.reply({ embeds: [listEmbed(category)] });
      return true;
    }
    if (sub === "sync") {
      const result = await syncLibrary(message.client);
      await message.reply("Sincronización: " + result.updated + " galerías; " + result.missing + " ausentes; " + result.migrated + " migrados." +
        (result.failed.length ? "\nErrores: " + result.failed.slice(0, 8).join(" · ") : ""));
      return true;
    }
    if (sub === "add") {
      const name = values.shift();
      const category = String(values.shift() || "general").toLowerCase();
      const imageUrl = values.shift();
      if (!name || !imageUrl) throw new Error("Usa b;emoji-library add nombre categoría URL_HTTPS.");
      const result = await createLibraryResource(message.client, { name, category, imageUrl });
      await message.reply("Emoji " + result.item.emojiTag + " creado en " + result.guild.name + (result.channel ? " y publicado en <#" + result.channel.id + ">." : "."));
      return true;
    }
    await message.reply("Usa b;emoji-library template, import, add nombre categoría URL, list [categoría], sync o status.");
    return true;
  } catch (error) {
    await message.reply(String(error?.message || "No se pudo completar la operación."));
    return true;
  }
}
