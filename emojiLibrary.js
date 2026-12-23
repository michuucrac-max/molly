import fs from "node:fs";
import path from "node:path";
import { SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder } from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";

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
  { value: "general", name: "General" }
]);
const FILE = path.resolve("./bixie-emoji-library.json");
const CATEGORY_NAMES = Object.fromEntries(EMOJI_LIBRARY_CATEGORIES.map(item => [item.value, item.name]));
const STICKER_SLOTS_BY_TIER = [5, 15, 30, 60];

function emptyLibrary() {
  return { version: 1, targetVaultCount: EMOJI_LIBRARY_TARGET_VAULTS, vaultGuildIds: [...EMOJI_LIBRARY_DEFAULT_VAULT_IDS], items: {} };
}
export function normalizeEmojiLibraryVaultIds(value) {
  const candidates = [...EMOJI_LIBRARY_DEFAULT_VAULT_IDS, ...(Array.isArray(value) ? value : [])];
  return [...new Set(candidates.map(item => String(item || "").trim()).filter(id => /^\d{17,20}$/.test(id)))]
    .slice(0, EMOJI_LIBRARY_TARGET_VAULTS);
}
function normalizeLibrary(value) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return {
    version: 1,
    targetVaultCount: EMOJI_LIBRARY_TARGET_VAULTS,
    vaultGuildIds: normalizeEmojiLibraryVaultIds(source.vaultGuildIds),
    items: source.items && typeof source.items === "object" && !Array.isArray(source.items) ? source.items : {}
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
async function chooseVault(client) {
  const candidates = await getVaultCandidates(client);
  if (!candidates.length) throw new Error("No hay una galería disponible: Bixie debe estar en un servidor configurado y tener Administrar canales, Crear/administrar expresiones y un cupo de sticker libre.");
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
async function ensureGalleryChannel(guild, item) {
  let channel = item.channelId ? await guild.channels.fetch(item.channelId).catch(() => null) : null;
  if (channel?.type === ChannelType.GuildText) return channel;
  const parent = await ensureGalleryCategory(guild, item.category);
  channel = await guild.channels.create({
    name: item.name.replace(/_/g, "-").slice(0, 90),
    type: ChannelType.GuildText,
    parent: parent.id,
    topic: ("Sticker y emoji oficial de Bixie · " + item.name + " · " + categoryLabel(item.category)).slice(0, 1024),
    reason: "Canal de galería para " + item.name
  });
  item.channelId = channel.id;
  item.vaultGuildId = guild.id;
  await saveLibrary();
  return channel;
}
function galleryEmbed(item) {
  return new EmbedBuilder().setColor(0xE8A8D8)
    .setTitle(((item.emojiTag || "") + " " + item.name).slice(0, 256))
    .setDescription("Categoría: " + categoryLabel(item.category) +
      "\nFormato: " + (item.animated ? "Animado" : "Estático") +
      "\nEn plantillas de embed: {emoji:" + item.name + "}" +
      "\nCódigo Discord: " + item.emojiTag)
    .setImage(item.imageUrl)
    .setFooter({ text: "Bixie · Biblioteca visual oficial" });
}
async function publishGalleryEntry(client, item) {
  let guild = item.vaultGuildId ? (client.guilds.cache.get(item.vaultGuildId) || await client.guilds.fetch(item.vaultGuildId).catch(() => null)) : null;
  if (!guild) { guild = await chooseVault(client); item.vaultGuildId = guild.id; }
  const channel = await ensureGalleryChannel(guild, item);
  const sticker = item.stickerId ? await guild.stickers.fetch(item.stickerId).catch(() => null) : null;
  if (sticker && !item.stickerMessageId) {
    const stickerMessage = await channel.send({ stickers: [sticker] });
    item.stickerMessageId = stickerMessage.id;
  }
  const previous = item.messageId ? await channel.messages.fetch(item.messageId).catch(() => null) : null;
  if (previous) await previous.edit({ embeds: [galleryEmbed(item)] });
  else {
    const message = await channel.send({ embeds: [galleryEmbed(item)] });
    item.messageId = message.id;
  }
  item.updatedAt = Date.now();
  await saveLibrary();
  return { guild, channel };
}
function listItems(category) {
  return Object.values(library.items).filter(item => !category || item.category === category).sort((a, b) => a.name.localeCompare(b.name));
}
function listEmbed(category) {
  const items = listItems(category);
  const embed = new EmbedBuilder().setColor(0xE8A8D8)
    .setTitle("Bixie · Biblioteca de emojis y stickers")
    .setDescription(items.length ? "En las plantillas de embed puedes escribir {emoji:nombre}." : "Todavía no hay recursos en esta categoría.")
    .setFooter({ text: items.length + " recurso(s) en la biblioteca" });
  for (const item of items.slice(0, 20)) {
    embed.addFields({ name: item.emojiTag + "  " + item.name, value: categoryLabel(item.category) + " · " + (item.animated ? "Animado" : "Estático") + (item.channelId ? " · <#" + item.channelId + ">" : ""), inline: false });
  }
  if (items.length > 20) embed.setDescription("Mostrando 20 de " + items.length + " recursos; filtra por categoría para acotar la lista.");
  return embed;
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
  const guild = await chooseVault(client);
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
    return { item, guild: result.guild, channel: result.channel };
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
  return item;
}
async function syncLibrary(client) {
  const appEmojis = await client.application.emojis.fetch();
  const result = { updated: 0, missing: 0, failed: [] };
  for (const item of listItems()) {
    const emoji = appEmojis.get(item.emojiId);
    if (!emoji) { result.missing++; continue; }
    item.emojiTag = buildApplicationEmojiTag(item.name, emoji.id, Boolean(emoji.animated));
    item.imageUrl = imageUrlForEmoji(emoji.id, Boolean(emoji.animated));
    try { await publishGalleryEntry(client, item); result.updated++; }
    catch (error) { result.failed.push(item.name + ": " + (error?.message || "falló la publicación")); }
  }
  await saveLibrary();
  return result;
}

const categoryChoices = EMOJI_LIBRARY_CATEGORIES.map(item => ({ name: item.name, value: item.value }));
export const emojiLibrarySlashCommands = [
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
  if (!interaction?.isChatInputCommand?.() || interaction.commandName !== "emoji-library") return false;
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
        ? "Recurso " + result.item.name + " creado. Emoji " + result.item.emojiTag + ", sticker publicado en " + result.guild.name + " y canal <#" + result.channel.id + ">."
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
  if (!["emoji-library", "emojilib"].includes(String(commandName || "").toLowerCase())) return false;
  try {
    requireOwner(message.author.id);
    const values = Array.isArray(args) ? [...args] : String(args || "").trim().split(/\s+/).filter(Boolean);
    const sub = String(values.shift() || "status").toLowerCase();
    if (sub === "status") {
      await message.reply(formatStatus(await statusData(message.client)));
      return true;
    }
    if (sub === "list") {
      const category = String(values.shift() || "").toLowerCase() || null;
      if (category && !EMOJI_LIBRARY_CATEGORIES.some(item => item.value === category)) throw new Error("Categoría no válida. Usa cute, dances, verification, security, honeypot o general.");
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
    await message.reply("Usa b;emoji-library status, list [categoría], sync o add nombre categoría con una imagen adjunta.");
    return true;
  } catch (error) {
    await message.reply(String(error?.message || "No se pudo completar la operación."));
    return true;
  }
}
