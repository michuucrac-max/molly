import fs from "node:fs";
import path from "node:path";
import { SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder } from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { buildEmbedFromTemplate, saveEmbedTemplate } from "./embedStorage.js";

export const EMOJI_LIBRARY_APP_LIMIT = 2000;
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
const FILE = path.resolve("./bixie-emoji-library.json");
const CATEGORY_NAMES = Object.fromEntries(EMOJI_LIBRARY_CATEGORIES.map(item => [item.value, item.name]));
export const EMOJI_LIBRARY_IMPORT_CATEGORY_BY_NAME = Object.freeze({
  cute: "cute", happy: "cute", cry: "cute", wink: "cute",
  success: "verification", security: "security", honeypot: "honeypot",
  event: "events", giveaway: "events", birthday: "events",
  general: "general", help: "general", community: "general", shop: "general", economy: "general", roles: "general"
});
export const BIXIE_SYSTEM_EMOJI_FALLBACKS = Object.freeze({
  cute: "💗", dances: "💃", verification: "✅", security: "🛡️", honeypot: "🍯",
  events: "🎉", general: "✨", help: "ℹ️", community: "👥", shop: "🛍️",
  economy: "🪙", roles: "🎭", success: "✅", error: "❌", info: "ℹ️", warning: "⚠️"
});
const STICKER_SLOTS_BY_TIER = [5, 15, 30, 60];

function emptyLibrary() {
  return { version: 2, targetVaultCount: EMOJI_LIBRARY_TARGET_VAULTS, vaultGuildIds: [...EMOJI_LIBRARY_DEFAULT_VAULT_IDS], items: {}, galleries: {} };
}
export function normalizeEmojiLibraryVaultIds(value) {
  const candidates = [...EMOJI_LIBRARY_DEFAULT_VAULT_IDS, ...(Array.isArray(value) ? value : [])];
  return [...new Set(candidates.map(item => String(item || "").trim()).filter(id => /^\d{17,20}$/.test(id)))]
    .slice(0, EMOJI_LIBRARY_TARGET_VAULTS);
}
function normalizeLibrary(value) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return {
    version: 2,
    targetVaultCount: EMOJI_LIBRARY_TARGET_VAULTS,
    vaultGuildIds: normalizeEmojiLibraryVaultIds(source.vaultGuildIds),
    items: source.items && typeof source.items === "object" && !Array.isArray(source.items) ? source.items : {},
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
  if (!stored) await saveLibrary();
  return true;
}

export function normalizeEmojiLibraryName(value) {
  const name = String(value || "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9_]/g, "_").replace(/_+/g, "_").replace(/^_+|_+$/g, "");
  if (name.length < 2 || name.length > 30) throw new Error("El nombre debe tener entre 2 y 30 caracteres para que el emoji y el sticker compartan el mismo nombre.");
  return name;
}
export function getEmojiLibraryStickerLimit(guildOrTier) {
  const tier = typeof guildOrTier === "object" ? Number(guildOrTier?.premiumTier) || 0 : Number(guildOrTier) || 0;
  return STICKER_SLOTS_BY_TIER[Math.max(0, Math.min(3, tier))];
}
export function buildApplicationEmojiTag(name, id, animated = false) {
  const safeName = normalizeEmojiLibraryName(name);
  if (!/^\d{17,20}$/.test(String(id || ""))) return "";
  return "<" + (animated ? "a" : "") + ":" + safeName + ":" + id + ">";
}
export function replaceBixieEmojiTokens(value, items = {}) {
  return String(value ?? "").replace(/\{emoji:([a-z0-9_]{2,32})\}/gi, (match, rawName) => items[String(rawName).toLowerCase()]?.emojiTag || match);
}
export function resolveBixieEmojiText(value) {
  return replaceBixieEmojiTokens(value, library.items);
}
export function getBixieSystemEmoji(name, fallback = null) {
  const key = String(name || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
  const aliases = { verification: "success", events: "event" };
  const item = library.items[key] || library.items[aliases[key]];
  if (item?.emojiTag) return item.emojiTag;
  return String(fallback ?? BIXIE_SYSTEM_EMOJI_FALLBACKS[key] ?? "✨");
}
export function inspectStickerAsset(buffer) {
  const bytes = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer || []);
  if (!bytes.length || bytes.length > EMOJI_LIBRARY_MAX_BYTES) throw new Error("El archivo debe pesar como máximo 256 KiB.");
  let format = "", width = 0, height = 0, animated = false;
  if (bytes.length >= 24 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    format = "png";
    width = bytes.readUInt32BE(16);
    height = bytes.readUInt32BE(20);
    animated = bytes.includes(Buffer.from("acTL"));
  } else if (bytes.length >= 10 && ["GIF87a", "GIF89a"].includes(bytes.subarray(0, 6).toString("ascii"))) {
    format = "gif";
    width = bytes.readUInt16LE(6);
    height = bytes.readUInt16LE(8);
    animated = countGifFrames(bytes) > 1;
  } else {
    throw new Error("Usa una imagen PNG/APNG o GIF para crear el emoji y el sticker con el mismo diseño.");
  }
  if (!width || !height || width > 320 || height > 320) throw new Error("Para el sticker, la imagen debe medir como máximo 320 × 320 píxeles.");
  return { format, width, height, animated };
}
function countGifFrames(bytes) {
  if (bytes.length < 13) return 0;
  let offset = 13;
  const screenFlags = bytes[10];
  if (screenFlags & 0x80) offset += 3 * (2 ** ((screenFlags & 0x07) + 1));
  let frames = 0;
  let steps = 0;
  while (offset < bytes.length && steps++ < 10000) {
    const marker = bytes[offset++];
    if (marker === 0x3b) break;
    if (marker === 0x2c) {
      if (offset + 9 > bytes.length) break;
      const imageFlags = bytes[offset + 8];
      offset += 9;
      if (imageFlags & 0x80) offset += 3 * (2 ** ((imageFlags & 0x07) + 1));
      if (offset >= bytes.length) break;
      offset += 1;
      while (offset < bytes.length) {
        const size = bytes[offset++];
        if (size === 0) break;
        offset += size;
      }
      frames++;
    } else if (marker === 0x21) {
      if (offset >= bytes.length) break;
      offset += 1;
      while (offset < bytes.length) {
        const size = bytes[offset++];
        if (size === 0) break;
        offset += size;
      }
    } else {
      break;
    }
    if (offset > bytes.length) break;
  }
  return frames;
}
async function fetchAttachment(attachment) {
  const url = new URL(String(attachment?.url || ""));
  if (url.protocol !== "https:" || url.hostname.toLowerCase() !== "cdn.discordapp.com" ||
      !url.pathname.startsWith("/attachments/") || url.username || url.password) {
    throw new Error("Adjunta el archivo directamente en Discord; solo se aceptan adjuntos del CDN oficial.");
  }
  if (Number(attachment.size || 0) > EMOJI_LIBRARY_MAX_BYTES) throw new Error("El archivo supera el límite de 256 KiB.");
  const response = await fetch(url.href, { redirect: "error", signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error("No pude descargar el archivo adjunto (HTTP " + response.status + ").");
  if (Number(response.headers.get("content-length") || 0) > EMOJI_LIBRARY_MAX_BYTES) throw new Error("El archivo supera el límite de 256 KiB.");
  const bytes = Buffer.from(await response.arrayBuffer());
  return { bytes, ...inspectStickerAsset(bytes) };
}
function categoryLabel(category) { return CATEGORY_NAMES[category] || CATEGORY_NAMES.general; }
function imageUrlForEmoji(id, animated) {
  return "https://cdn.discordapp.com/emojis/" + id + (animated ? ".gif" : ".png") + "?size=512";
}
function categorySlug(category) { return "bixie-" + String(category || "general").replace(/[^a-z0-9-]/g, "-"); }
function isOwner(userId) { return Boolean(process.env.OWNER_ID && String(process.env.OWNER_ID) === String(userId)); }
function requireOwner(userId) {
  if (!isOwner(userId)) throw new Error("Este comando está reservado al propietario de Bixie porque modifica recursos compartidos por todos los servidores.");
}

async function getVaultCandidates(client) {
  const candidates = [];
  for (const guildId of library.vaultGuildIds) {
    let guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
    if (!guild) continue;
    const bot = guild.members.me || await guild.members.fetchMe().catch(() => null);
    if (!bot) continue;
    const canExpressions = bot.permissions.has(PermissionFlagsBits.CreateGuildExpressions) ||
      bot.permissions.has(PermissionFlagsBits.ManageGuildExpressions);
    if (!canExpressions || !bot.permissions.has(PermissionFlagsBits.ManageChannels)) continue;
    await guild.channels.fetch().catch(() => null);
    const stickers = await guild.stickers.fetch().catch(() => null);
    if (!stickers) continue;
    const stickerLimit = getEmojiLibraryStickerLimit(guild);
    if (stickers.size >= stickerLimit || guild.channels.cache.size >= 480) continue;
    const assigned = Object.values(library.items).filter(item => item.vaultGuildId === guildId).length;
    candidates.push({ guild, score: stickers.size / stickerLimit + assigned * 0.002 + guild.channels.cache.size * 0.0001 });
  }
  return candidates.sort((a, b) => a.score - b.score);
}
async function chooseVault(client, category = null) {
  const candidates = await getVaultCandidates(client);
  if (!candidates.length) throw new Error("No hay una galería disponible: Bixie debe estar en un servidor configurado y tener Administrar canales, Crear/administrar expresiones y un cupo de sticker libre.");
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
  library.galleries[key] = { ...saved, channelId: channel.id, messageIds: Array.isArray(saved.messageIds) ? saved.messageIds.filter(Boolean) : [] };
  await saveLibrary();
  return channel;
}
function galleryDraft(category, items, page, pageCount, total) {
  return {
    title: getBixieSystemEmoji(category) + " Bixie · " + categoryLabel(category) + (pageCount > 1 ? " · " + page + "/" + pageCount : ""),
    description: "Emojis propios de Bixie disponibles en los servidores donde está instalada.\\nUsa {emoji:nombre} en plantillas y mensajes compatibles.",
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
async function publishGalleryEntry(client, item) {
  let guild = item.vaultGuildId ? (client.guilds.cache.get(item.vaultGuildId) || await client.guilds.fetch(item.vaultGuildId).catch(() => null)) : null;
  if (!guild) { guild = await chooseVault(client, item.category); item.vaultGuildId = guild.id; }
  const sticker = item.stickerId ? await guild.stickers.fetch(item.stickerId).catch(() => null) : null;
  const result = await publishGalleryCategory(guild, item.category);
  if (sticker && result.channel && !item.stickerMessageId) {
    const stickerMessage = await result.channel.send({ stickers: [sticker] }).catch(() => null);
    item.stickerMessageId = stickerMessage?.id || null;
    await saveLibrary();
  }
  return result;
}
function listItems(category) {
  return Object.values(library.items).filter(item => !category || item.category === category).sort((a, b) => a.name.localeCompare(b.name));
}
function listEmbed(category) {
  const items = listItems(category);
  return buildEmbedFromTemplate({
    title: getBixieSystemEmoji(category || "general") + " Bixie · Biblioteca de emojis y stickers",
    description: items.length ? "Usa {emoji:nombre} en plantillas de embed y textos compatibles." : "Todavía no hay recursos en esta categoría.",
    color: "E8A8D8", footer: items.length + " recurso(s) en la biblioteca",
    fields: items.slice(0, 20).map(item => ({
      name: item.emojiTag + "  " + item.name,
      value: categoryLabel(item.category) + " · " + (item.animated ? "Animado" : "Estático"),
      inline: true
    }))
  }, resolveBixieEmojiText);
}
async function buildPublicEmojiList(client, category = null, page = 1) {
  const appEmojis = await client.application.emojis.fetch();
  const metadata = new Map(Object.values(library.items).map(item => [String(item.emojiId), item]));
  const records = [...appEmojis.values()]
    .map(emoji => ({ emoji, item: metadata.get(String(emoji.id)) || null }))
    .filter(record => !category || (record.item?.category || "general") === category)
    .sort((a, b) => String(a.emoji.name).localeCompare(String(b.emoji.name), "es"));
  const pageSize = 20;
  const pageCount = Math.max(1, Math.ceil(records.length / pageSize));
  const current = Math.max(1, Math.min(pageCount, Number(page) || 1));
  const visible = records.slice((current - 1) * pageSize, current * pageSize);
  const draft = {
    title: getBixieSystemEmoji(category || "general") + " Bixie · " + (category ? categoryLabel(category) : "Todos los emojis"),
    description: records.length ? "Emojis propios de la aplicación de Bixie. Puedes usarlos en cualquier servidor donde Bixie esté instalada." : "Todavía no hay emojis en esta categoría.",
    color: "E8A8D8",
    footer: "Página " + current + "/" + pageCount + " · " + records.length + " emoji(s)",
    fields: visible.map(({emoji, item}) => ({
      name: (emoji.animated ? "<a:" : "<:") + emoji.name + ":" + emoji.id + ">  " + emoji.name,
      value: "Categoría: " + categoryLabel(item?.category || "general") + "\\nPlantilla: {emoji:" + emoji.name + "}",
      inline: true
    }))
  };
  return buildEmbedFromTemplate(draft, resolveBixieEmojiText);
}
async function statusData(client) {
  const appEmojis = await client.application.emojis.fetch();
  const vaults = [];
  for (const id of library.vaultGuildIds) {
    const guild = client.guilds.cache.get(id) || await client.guilds.fetch(id).catch(() => null);
    if (!guild) { vaults.push({ id, name: null, available: false, used: null, limit: 0 }); continue; }
    const bot = guild.members.me || await guild.members.fetchMe().catch(() => null);
    await guild.channels.fetch().catch(() => null);
    const stickers = await guild.stickers.fetch().catch(() => null);
    const canExpressions = Boolean(bot && (bot.permissions.has(PermissionFlagsBits.CreateGuildExpressions) || bot.permissions.has(PermissionFlagsBits.ManageGuildExpressions)));
    const canManageChannels = Boolean(bot?.permissions.has(PermissionFlagsBits.ManageChannels));
    const limit = getEmojiLibraryStickerLimit(guild);
    const available = Boolean(stickers && canExpressions && canManageChannels && stickers.size < limit && guild.channels.cache.size < 480);
    vaults.push({ id, name: guild.name, available, canExpressions, canManageChannels,
      used: stickers?.size ?? null, limit, channels: guild.channels.cache.size });
  }
  return { appCount: appEmojis.size, itemCount: Object.keys(library.items).length, vaults,
    available: vaults.filter(item => item.available).length,
    missing: Math.max(0, EMOJI_LIBRARY_TARGET_VAULTS - library.vaultGuildIds.length) };
}
function formatStatus(status) {
  const lines = [
    "Emojis propios de Bixie: " + status.appCount + "/" + EMOJI_LIBRARY_APP_LIMIT,
    "Recursos registrados: " + status.itemCount,
    "Galerías configuradas: " + library.vaultGuildIds.length + "/" + EMOJI_LIBRARY_TARGET_VAULTS,
    "Galerías accesibles: " + status.available + "/" + library.vaultGuildIds.length
  ];
  if (status.missing) lines.push("Faltan " + status.missing + " ID(s) de servidor.");
  lines.push("", ...status.vaults.map((item, i) =>
    (i + 1) + ". " + (item.name || "No accesible") + " · " + item.id +
    (item.used !== undefined ? " · Stickers " + item.used + "/" + item.limit : "")));
  return lines.join("\n");
}

async function createLibraryResource(client, options) {
  const name = normalizeEmojiLibraryName(options.name);
  const category = options.category;
  if (!EMOJI_LIBRARY_CATEGORIES.some(item => item.value === category)) throw new Error("Selecciona una categoría válida.");
  if (library.items[name]) throw new Error("Ya existe un recurso llamado " + name + ".");
  const { bytes, format, width, height, animated } = await fetchAttachment(options.attachment);
  const appEmojis = await client.application.emojis.fetch();
  if (appEmojis.size >= EMOJI_LIBRARY_APP_LIMIT) throw new Error("La aplicación llegó al límite de " + EMOJI_LIBRARY_APP_LIMIT + " emojis propios.");
  if (appEmojis.some(item => String(item.name).toLowerCase() === name)) throw new Error("Ya existe un emoji propio llamado " + name + ".");
  const guild = await chooseVault(client, category);
  const description = String(options.description || (categoryLabel(category) + " · Bixie")).slice(0, 100);
  const tags = String(options.tags || "✨").trim().slice(0, 200) || "✨";
  const sticker = await guild.stickers.create({ file: bytes, name, description, tags, reason: "Añadir " + name + " a la galería de Bixie" });
  let emoji;
  try {
    emoji = await client.application.emojis.create({ attachment: bytes, name });
  } catch (error) {
    await guild.stickers.delete(sticker.id, "Revertir sticker porque falló el emoji compartido").catch(() => {});
    throw new Error("Discord no pudo crear el emoji compartido; el sticker se revirtió. " + (error?.message || ""));
  }
  const item = {
    name, category, emojiId: emoji.id, emojiTag: buildApplicationEmojiTag(name, emoji.id, Boolean(emoji.animated)),
    stickerId: sticker.id, stickerMessageId: null, vaultGuildId: guild.id, channelId: null, messageId: null,
    imageUrl: imageUrlForEmoji(emoji.id, Boolean(emoji.animated)), sourceFormat: format,
    animated: Boolean(emoji.animated || animated), width, height, description, tags,
    createdAt: Date.now(), updatedAt: Date.now()
  };
  library.items[name] = item;
  await saveLibrary();
  try {
    const result = await publishGalleryEntry(client, item);
    return { item, guild: result.guild, channel: result.channel, count: result.count };
  } catch (error) {
    return { item, guild, channel: null, galleryError: error?.message || String(error) };
  }
}
async function removeResource(client, rawName) {
  const name = normalizeEmojiLibraryName(rawName);
  const item = library.items[name];
  if (!item) throw new Error("No encontré " + name + " en la biblioteca.");
  const guild = item.vaultGuildId ? (client.guilds.cache.get(item.vaultGuildId) || await client.guilds.fetch(item.vaultGuildId).catch(() => null)) : null;
  if (guild) {
    if (item.stickerId) await guild.stickers.delete(item.stickerId, "Retirar " + name + " de la biblioteca").catch(() => {});
    if (item.channelId) {
      const channel = await guild.channels.fetch(item.channelId).catch(() => null);
      if (channel?.type === ChannelType.GuildText && channel.name === name.replace(/_/g, "-")) {
        await channel.delete("Retirar el recurso " + name + " de la galería").catch(() => {});
      }
    }
  }
  if (item.emojiId) await client.application.emojis.delete(item.emojiId).catch(() => {});
  delete library.items[name];
  await saveLibrary();
  if (guild) await publishGalleryCategory(guild, item.category).catch(() => {});
  return item;
}
async function syncLibrary(client) {
  const appEmojis = await client.application.emojis.fetch();
  const result = { updated: 0, missing: 0, failed: [] };
  const groups = new Map();
  for (const item of listItems()) {
    const emoji = appEmojis.get(item.emojiId);
    if (!emoji) { result.missing++; continue; }
    item.emojiTag = buildApplicationEmojiTag(item.name, emoji.id, Boolean(emoji.animated));
    item.imageUrl = imageUrlForEmoji(emoji.id, Boolean(emoji.animated));
    const key = String(item.vaultGuildId || "") + ":" + item.category;
    if (!groups.has(key)) groups.set(key, { guildId: item.vaultGuildId, category: item.category });
  }
  for (const group of groups.values()) {
    const guild = group.guildId ? (client.guilds.cache.get(group.guildId) || await client.guilds.fetch(group.guildId).catch(() => null)) : null;
    if (!guild) { result.failed.push(group.category + ": servidor de galería no accesible"); continue; }
    try { await publishGalleryCategory(guild, group.category); result.updated++; }
    catch (error) { result.failed.push(group.category + ": " + (error?.message || "falló la publicación")); }
  }
  await saveLibrary();
  return result;
}

const categoryChoices = EMOJI_LIBRARY_CATEGORIES.map(item => ({ name: item.name, value: item.value }));
export const emojiLibrarySlashCommands = [
  new SlashCommandBuilder().setName("emojis").setDescription("Muestra todos los emojis propios de Bixie.")
    .addStringOption(option => option.setName("category").setDescription("Filtra por categoría.").setRequired(false).addChoices(...categoryChoices))
    .addIntegerOption(option => option.setName("page").setDescription("Página del catálogo.").setMinValue(1).setMaxValue(100).setRequired(false))
    .toJSON(),
  new SlashCommandBuilder().setName("emoji-library").setDescription("Administra la biblioteca compartida de emojis y stickers de Bixie.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(sub => sub.setName("add").setDescription("Crea un emoji compartido y publica su sticker en una galería.")
      .addStringOption(option => option.setName("name").setDescription("Nombre único compartido por el emoji y el sticker (2–30 caracteres).").setMinLength(2).setMaxLength(30).setRequired(true))
      .addStringOption(option => option.setName("category").setDescription("Categoría de la galería.").setRequired(true).addChoices(...categoryChoices))
      .addAttachmentOption(option => option.setName("image").setDescription("PNG/APNG o GIF, hasta 256 KiB y 320 × 320 px.").setRequired(true))
      .addStringOption(option => option.setName("description").setDescription("Descripción opcional del sticker.").setMaxLength(100).setRequired(false))
      .addStringOption(option => option.setName("tags").setDescription("Etiqueta opcional del sticker; por defecto ✨.").setMaxLength(200).setRequired(false)))
    .addSubcommand(sub => sub.setName("list").setDescription("Muestra los recursos de la biblioteca.")
      .addStringOption(option => option.setName("category").setDescription("Filtra por categoría.").setRequired(false).addChoices(...categoryChoices)))
    .addSubcommand(sub => sub.setName("remove").setDescription("Retira un emoji y su sticker de la biblioteca.")
      .addStringOption(option => option.setName("name").setDescription("Nombre exacto del recurso.").setRequired(true)))
    .addSubcommand(sub => sub.setName("status").setDescription("Consulta cupos y estado de las galerías."))
    .addSubcommand(sub => sub.setName("sync").setDescription("Actualiza las publicaciones de los recursos guardados."))
    .addSubcommandGroup(group => group.setName("server").setDescription("Configura los servidores de la galería.")
      .addSubcommand(sub => sub.setName("add").setDescription("Añade un servidor a la lista de galerías.")
        .addStringOption(option => option.setName("guild_id").setDescription("ID del servidor donde está Bixie.").setMinLength(17).setMaxLength(20).setRequired(true))))
    .toJSON()
];

export async function handleEmojiLibrarySlash(interaction) {
  if (!interaction?.isChatInputCommand?.() || !["emoji-library", "emojis"].includes(interaction.commandName)) return false;
  if (interaction.commandName === "emojis") {
    await interaction.deferReply();
    try {
      const category = interaction.options.getString("category") || null;
      const page = interaction.options.getInteger("page") || 1;
      await interaction.editReply({ embeds: [await buildPublicEmojiList(interaction.client, category, page)] });
    } catch (error) {
      await interaction.editReply({ content: String(error?.message || "No se pudo consultar la biblioteca de emojis.") }).catch(() => {});
    }
    return true;
  }
  await interaction.deferReply({ ephemeral: true }).catch(() => {});
  try {
    requireOwner(interaction.user.id);
    const group = interaction.options.getSubcommandGroup(false);
    const sub = interaction.options.getSubcommand();
    if (group === "server" && sub === "add") {
      const id = interaction.options.getString("guild_id", true).trim();
      if (!/^\d{17,20}$/.test(id)) throw new Error("El ID del servidor no tiene un formato válido.");
      if (library.vaultGuildIds.includes(id)) throw new Error("Ese servidor ya está configurado.");
      if (library.vaultGuildIds.length >= EMOJI_LIBRARY_TARGET_VAULTS) throw new Error("Ya están configurados los diez servidores.");
      library.vaultGuildIds.push(id);
      await saveLibrary();
      const guild = interaction.client.guilds.cache.get(id) || await interaction.client.guilds.fetch(id).catch(() => null);
      await interaction.editReply({ content: guild ? "Añadido: " + guild.name + ". La galería ya tiene diez servidores configurados." :
        "ID añadido; Bixie todavía no tiene acceso a ese servidor. Se activará cuando Bixie esté instalada allí." });
      return true;
    }
    if (sub === "add") {
      const result = await createLibraryResource(interaction.client, {
        name: interaction.options.getString("name", true),
        category: interaction.options.getString("category", true),
        attachment: interaction.options.getAttachment("image", true),
        description: interaction.options.getString("description") || "",
        tags: interaction.options.getString("tags") || "✨"
      });
      await interaction.editReply({ content: result.channel
        ? "Recurso " + result.item.name + " creado. Emoji " + result.item.emojiTag + "; agregado al mensaje de la categoría " + categoryLabel(result.item.category) + " en <#" + result.channel.id + ">."
        : "El recurso " + result.item.name + " y su emoji quedaron guardados; falló la galería: " + result.galleryError + ". Ejecuta /emoji-library sync para reintentar." });
      return true;
    }
    if (sub === "list") {
      await interaction.editReply({ embeds: [listEmbed(interaction.options.getString("category") || null)] });
      return true;
    }
    if (sub === "remove") {
      const removed = await removeResource(interaction.client, interaction.options.getString("name", true));
      await interaction.editReply({ content: "Recurso " + removed.name + " retirado de la biblioteca compartida." });
      return true;
    }
    if (sub === "status") {
      await interaction.editReply({ content: formatStatus(await statusData(interaction.client)) });
      return true;
    }
    if (sub === "sync") {
      const result = await syncLibrary(interaction.client);
      await interaction.editReply({ content: "Sincronización completada: " + result.updated + " publicaciones actualizadas; " + result.missing + " emojis ausentes." +
        (result.failed.length ? "\nErrores: " + result.failed.slice(0, 10).join(" · ") : "") });
      return true;
    }
  } catch (error) {
    await interaction.editReply({ content: String(error?.message || "No se pudo administrar la biblioteca.") }).catch(() => {});
    return true;
  }
  await interaction.editReply({ content: "Acción de biblioteca no reconocida." });
  return true;
}

export async function handleEmojiLibraryPrefix(message, commandName, args = []) {
  if (!["emoji-library", "emojilib", "emojis"].includes(String(commandName || "").toLowerCase())) return false;
  try {
    const values = Array.isArray(args) ? [...args] : String(args || "").trim().split(/\s+/).filter(Boolean);
    if (String(commandName || "").toLowerCase() === "emojis") {
      const category = String(values[0] || "").toLowerCase() || null;
      if (category && !EMOJI_LIBRARY_CATEGORIES.some(item => item.value === category)) {
        throw new Error("Categoría no válida. Usa cute, dances, verification, security, honeypot, events o general.");
      }
      const page = Math.max(1, Number.parseInt(values[1] || "1", 10) || 1);
      await message.reply({ embeds: [await buildPublicEmojiList(message.client, category, page)] });
      return true;
    }
    requireOwner(message.author.id);
    const sub = String(values.shift() || "status").toLowerCase();
    if (sub === "import") {
      const attachments = [...(message.attachments?.values?.() || [])].slice(0, 10);
      if (!attachments.length) {
        await message.reply("Adjunta uno o varios PNG/APNG o GIF y usa b;emoji-library import. El nombre del archivo determina el nombre del emoji y su categoría.");
        return true;
      }
      const imported = [];
      const failed = [];
      for (const attachment of attachments) {
        const fileName = String(attachment.name || "").split(/[\\/]/).pop();
        const name = fileName.replace(/\\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9_]/g, "_").replace(/^_+|_+$/g, "").slice(0, 30);
        const category = EMOJI_LIBRARY_IMPORT_CATEGORY_BY_NAME[name] || "general";
        if (name.length < 2) { failed.push(fileName + ": nombre de archivo no válido"); continue; }
        try {
          const result = await createLibraryResource(message.client, { name, category, attachment, description: "Emoji oficial de Bixie · " + categoryLabel(category), tags: "bixie,system" });
          imported.push(result.item.emojiTag + " " + name + " · " + categoryLabel(category));
        } catch (error) {
          failed.push(name + ": " + String(error?.message || "no se pudo importar"));
        }
      }
      const summary = ["Importación de emojis de Bixie", "Registrados: " + imported.length + "/" + attachments.length, ...imported.slice(0, 8)];
      if (failed.length) summary.push("No importados: " + failed.slice(0, 5).join(" · "));
      await message.reply({ content: summary.join("\\n"), allowedMentions: { parse: [] } });
      return true;
    }
    if (sub === "status") {
      await message.reply(formatStatus(await statusData(message.client)));
      return true;
    }
    if (sub === "list") {
      const category = String(values.shift() || "").toLowerCase() || null;
      if (category && !EMOJI_LIBRARY_CATEGORIES.some(item => item.value === category)) throw new Error("Categoría no válida. Usa cute, dances, verification, security, honeypot, events o general.");
      await message.reply({ embeds: [listEmbed(category)] });
      return true;
    }
    if (sub === "sync") {
      const result = await syncLibrary(message.client);
      await message.reply("Sincronización: " + result.updated + " publicaciones actualizadas; " + result.missing + " emojis ausentes.");
      return true;
    }
    if (sub === "add") {
      const name = values.shift(), category = String(values.shift() || "general").toLowerCase();
      const attachment = message.attachments.first();
      if (!name || !attachment) {
        await message.reply("Adjunta un PNG/APNG o GIF y escribe b;emoji-library add nombre categoría. También puedes usar /emoji-library add.");
        return true;
      }
      const result = await createLibraryResource(message.client, { name, category, attachment });
      await message.reply(result.channel ? "Recurso " + result.item.name + " creado y publicado en <#" + result.channel.id + ">." :
        "Recurso guardado, pero falló la publicación: " + result.galleryError);
      return true;
    }
    await message.reply("Usa b;emoji-library status, list [categoría], sync, import con varios archivos o add nombre categoría con una imagen adjunta.");
    return true;
  } catch (error) {
    await message.reply(String(error?.message || "No se pudo completar la operación."));
    return true;
  }
}
