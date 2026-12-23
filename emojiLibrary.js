import fs from "node:fs";
import path from "node:path";
import { SlashCommandBuilder } from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { buildEmbedFromTemplate } from "./embedStorage.js";

export const EMOJI_LIBRARY_CATEGORIES = Object.freeze([
  { value: "cute", name: "Cute" },
  { value: "dances", name: "Danzas" },
  { value: "verification", name: "Verificación" },
  { value: "security", name: "Seguridad" },
  { value: "honeypot", name: "Honeypot" },
  { value: "events", name: "Eventos" },
  { value: "general", name: "General" }
]);
export const BIXIE_SYSTEM_EMOJI_FALLBACKS = Object.freeze({
  cute: "💗", dances: "💃", verification: "✅", security: "🛡️", honeypot: "🍯",
  events: "🎉", general: "✨", help: "ℹ️", info: "ℹ️", community: "👥",
  shop: "🛍️", economy: "🪙", roles: "🎭", success: "✅", error: "❌", warning: "⚠️"
});
const FILE = path.resolve("./bixie-emoji-library.json");
const CATEGORY_NAMES = Object.fromEntries(EMOJI_LIBRARY_CATEGORIES.map(item => [item.value, item.name]));
const SYSTEM_ALIASES = Object.freeze({
  help: "info", community: "group", shop: "shopping_bag", economy: "coin",
  roles: "masks", success: "check", warning: "warning", error: "cross"
});
const TWEMOJI_BASE = "https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/72x72/";

export function normalizeEmojiLibraryName(value) {
  const name = String(value || "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9_]/g, "_").replace(/_+/g, "_").replace(/^_+|_+$/g, "");
  if (name.length < 2 || name.length > 32) throw new Error("El nombre debe tener entre 2 y 32 caracteres.");
  return name;
}
export function twemojiImageUrl(codepoint) {
  const clean = String(codepoint || "").toLowerCase();
  if (!/^[0-9a-f]+(?:-[0-9a-f]+)*$/.test(clean)) throw new Error("Código Unicode de emoji no válido.");
  return TWEMOJI_BASE + clean + ".png";
}
export function normalizeEmojiLibraryImageUrl(value) {
  let url;
  try { url = new URL(String(value || "").trim()); }
  catch { throw new Error("Introduce una URL directa de imagen válida."); }
  if (url.protocol !== "https:" || url.username || url.password ||
      /^(localhost|.*\.local)$/i.test(url.hostname) ||
      /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(url.hostname)) {
    throw new Error("La imagen debe estar en una URL pública HTTPS.");
  }
  if (!/\.(png|jpe?g|gif|webp)$/i.test(url.pathname)) {
    throw new Error("Usa un enlace directo a una imagen PNG, JPG, GIF o WebP.");
  }
  url.hash = "";
  return url.href;
}

const DEFAULT_ITEMS = [
  ["happy", "😄", "cute", "1f604"], ["tears", "🥹", "cute", "1f979"],
  ["wink", "😉", "cute", "1f609"], ["heart", "❤️", "cute", "2764"],
  ["laugh", "😂", "cute", "1f602"], ["wave", "👋", "cute", "1f44b"],
  ["dance", "💃", "dances", "1f483"], ["dancer", "🕺", "dances", "1f57a"],
  ["party_dance", "🥳", "dances", "1f973"], ["check", "✅", "verification", "2705"],
  ["medal", "🏅", "verification", "1f3c5"], ["shield", "🛡️", "security", "1f6e1"],
  ["lock", "🔒", "security", "1f512"], ["warning", "⚠️", "security", "26a0"],
  ["honeypot", "🍯", "honeypot", "1f36f"], ["bee", "🐝", "honeypot", "1f41d"],
  ["confetti", "🎉", "events", "1f389"], ["gift", "🎁", "events", "1f381"],
  ["birthday", "🎂", "events", "1f382"], ["balloon", "🎈", "events", "1f388"],
  ["sparkles", "✨", "general", "2728"], ["star", "⭐", "general", "2b50"],
  ["group", "👥", "general", "1f465"], ["shopping_bag", "🛍️", "general", "1f6cd"],
  ["coin", "🪙", "general", "1fa99"], ["masks", "🎭", "general", "1f3ad"],
  ["cross", "❌", "general", "274c"], ["info", "ℹ️", "general", "2139"]
];
export const EMOJI_LIBRARY_DEFAULT_ITEMS = Object.freeze(DEFAULT_ITEMS.map(([name, unicode, category, codepoint]) =>
  Object.freeze({ name, unicode, category, url: twemojiImageUrl(codepoint), builtin: true, source: "Twemoji" })
));

function emptyLibrary() {
  return { version: 3, items: Object.fromEntries(EMOJI_LIBRARY_DEFAULT_ITEMS.map(item => [item.name, { ...item }])) };
}
function normalizeLibrary(value) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const items = Object.fromEntries(EMOJI_LIBRARY_DEFAULT_ITEMS.map(item => [item.name, { ...item }]));
  const storedItems = source.items && typeof source.items === "object" && !Array.isArray(source.items) ? source.items : {};
  for (const [rawName, rawItem] of Object.entries(storedItems)) {
    if (!rawItem || typeof rawItem !== "object") continue;
    let name;
    try { name = normalizeEmojiLibraryName(rawItem.name || rawName); } catch { continue; }
    const category = CATEGORY_NAMES[rawItem.category] ? rawItem.category : "general";
    let imageUrl;
    try { imageUrl = normalizeEmojiLibraryImageUrl(rawItem.url || rawItem.imageUrl); } catch { continue; }
    const builtin = items[name]?.builtin === true;
    const unicode = String(rawItem.unicode || items[name]?.unicode || "✨").slice(0, 12);
    items[name] = { name, category, unicode, url: imageUrl, builtin, source: rawItem.source || "URL externa" };
  }
  return { version: 3, items };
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
export function getEmojiLibraryItems(category = null) {
  return Object.values(library.items)
    .filter(item => !category || item.category === category)
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
}
export function replaceBixieEmojiTokens(value, items = library.items) {
  return String(value ?? "").replace(/\{emoji:([a-z0-9_]{2,32})\}/gi, (match, rawName) => {
    const item = items[String(rawName).toLowerCase()];
    return item?.unicode || match;
  });
}
export function resolveBixieEmojiText(value) {
  return replaceBixieEmojiTokens(value, library.items);
}
export function getBixieSystemEmoji(name, fallback = null) {
  const key = String(name || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
  const item = library.items[key] || library.items[SYSTEM_ALIASES[key]];
  return String(item?.unicode || fallback || BIXIE_SYSTEM_EMOJI_FALLBACKS[key] || "✨");
}
export function getBixieSystemEmojiUrl(name) {
  const key = String(name || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
  const item = library.items[key] || library.items[SYSTEM_ALIASES[key]];
  return item?.url || null;
}
function categoryLabel(category) { return CATEGORY_NAMES[category] || CATEGORY_NAMES.general; }
function requireOwner(userId) {
  if (!process.env.OWNER_ID || String(process.env.OWNER_ID) !== String(userId)) {
    throw new Error("Esta acción está reservada al propietario de Bixie.");
  }
}
function addEmojiResource({ name, category, url, unicode = "✨" }) {
  const safeName = normalizeEmojiLibraryName(name);
  if (!CATEGORY_NAMES[category]) throw new Error("Selecciona una categoría válida.");
  const safeUrl = normalizeEmojiLibraryImageUrl(url);
  const symbol = String(unicode || "✨").trim().slice(0, 12);
  if (!symbol) throw new Error("Escribe un símbolo Unicode para el texto.");
  if (library.items[safeName]) throw new Error("Ya existe un emoji con ese nombre.");
  const item = { name: safeName, category, unicode: symbol, url: safeUrl, builtin: false, source: "URL externa", updatedAt: Date.now() };
  library.items[safeName] = item;
  return item;
}
function removeEmojiResource(name) {
  const safeName = normalizeEmojiLibraryName(name);
  const item = library.items[safeName];
  if (!item) throw new Error("No encontré ese emoji en la biblioteca.");
  if (item.builtin) throw new Error("Los emojis incluidos de forma predeterminada no se pueden retirar.");
  delete library.items[safeName];
  return item;
}
function emojiCard(item, page, pageCount) {
  return buildEmbedFromTemplate({
    title: item.unicode + " · " + item.name,
    description: "Categoría: **" + categoryLabel(item.category) + "**\nSímbolo de texto: " + item.unicode + "\n[Ver imagen original](" + item.url + ")",
    color: "E8A8D8",
    url: item.url,
    thumbnail: item.url,
    footer: "Bixie · Biblioteca de emojis · Página " + page + "/" + pageCount
  }, resolveBixieEmojiText);
}
export function buildPublicEmojiList(category = null, page = 1) {
  const records = getEmojiLibraryItems(category);
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(records.length / pageSize));
  const currentPage = Math.max(1, Math.min(pageCount, Number(page) || 1));
  return records.slice((currentPage - 1) * pageSize, currentPage * pageSize)
    .map(item => emojiCard(item, currentPage, pageCount));
}
async function addAndSaveEmoji(options) {
  const item = addEmojiResource(options);
  await saveLibrary();
  return item;
}
async function removeAndSaveEmoji(name) {
  const item = removeEmojiResource(name);
  await saveLibrary();
  return item;
}

const categoryChoices = EMOJI_LIBRARY_CATEGORIES.map(item => ({ name: item.name, value: item.value }));
export const emojiLibrarySlashCommands = [
  new SlashCommandBuilder().setName("emojis").setDescription("Consulta los emojis de Bixie por categoría.")
    .addStringOption(option => option.setName("category").setDescription("Filtra por categoría.").setRequired(false).addChoices(...categoryChoices))
    .addIntegerOption(option => option.setName("page").setDescription("Página del catálogo.").setMinValue(1).setMaxValue(100).setRequired(false))
    .toJSON(),
  new SlashCommandBuilder().setName("emoji-library").setDescription("Administra los emojis externos por URL de Bixie.")
    .addSubcommand(sub => sub.setName("add").setDescription("Guarda un emoji mediante una URL pública de imagen.")
      .addStringOption(option => option.setName("name").setDescription("Nombre de referencia del emoji.").setMinLength(2).setMaxLength(32).setRequired(true))
      .addStringOption(option => option.setName("category").setDescription("Categoría de la biblioteca.").setRequired(true).addChoices(...categoryChoices))
      .addStringOption(option => option.setName("image_url").setDescription("URL HTTPS directa de PNG, JPG, GIF o WebP.").setMaxLength(1000).setRequired(true))
      .addStringOption(option => option.setName("symbol").setDescription("Símbolo Unicode para el texto.").setMaxLength(12).setRequired(false)))
    .addSubcommand(sub => sub.setName("remove").setDescription("Retira un emoji personalizado de la biblioteca.")
      .addStringOption(option => option.setName("name").setDescription("Nombre de referencia del emoji.").setRequired(true)))
    .addSubcommand(sub => sub.setName("list").setDescription("Muestra la biblioteca de una categoría.")
      .addStringOption(option => option.setName("category").setDescription("Categoría que quieres consultar.").setRequired(false).addChoices(...categoryChoices)))
    .addSubcommand(sub => sub.setName("status").setDescription("Muestra el total de emojis por categoría."))
    .toJSON()
];

export async function handleEmojiLibrarySlash(interaction) {
  if (!interaction?.isChatInputCommand?.() || !["emoji-library", "emojis"].includes(interaction.commandName)) return false;
  const publicList = interaction.commandName === "emojis";
  await interaction.deferReply({ ephemeral: !publicList }).catch(() => {});
  try {
    if (!publicList) requireOwner(interaction.user.id);
    const sub = publicList ? "list" : interaction.options.getSubcommand();
    if (sub === "add") {
      const item = await addAndSaveEmoji({
        name: interaction.options.getString("name", true),
        category: interaction.options.getString("category", true),
        url: interaction.options.getString("image_url", true),
        unicode: interaction.options.getString("symbol") || "✨"
      });
      await interaction.editReply({ content: "Añadido: **" + item.name + "** · " + categoryLabel(item.category) + "\n" + item.url });
      return true;
    }
    if (sub === "remove") {
      const item = await removeAndSaveEmoji(interaction.options.getString("name", true));
      await interaction.editReply({ content: "Retirado: **" + item.name + "** de la biblioteca." });
      return true;
    }
    if (sub === "status") {
      const counts = EMOJI_LIBRARY_CATEGORIES.map(category => category.name + ": " + getEmojiLibraryItems(category.value).length);
      await interaction.editReply({ content: "Biblioteca de emojis mediante URLs HTTPS\n" + counts.join("\n") });
      return true;
    }
    const category = interaction.options.getString("category") || null;
    const page = publicList ? (interaction.options.getInteger("page") || 1) : 1;
    const embeds = buildPublicEmojiList(category, page);
    await interaction.editReply({ content: embeds.length ? undefined : "No hay emojis en esa categoría.", embeds });
    return true;
  } catch (error) {
    await interaction.editReply({ content: String(error?.message || "No se pudo completar la operación.") }).catch(() => {});
    return true;
  }
}

export async function handleEmojiLibraryPrefix(message, commandName, args = []) {
  const command = String(commandName || "").toLowerCase();
  if (!["emoji-library", "emojilib", "emojis"].includes(command)) return false;
  const values = Array.isArray(args) ? [...args] : String(args || "").trim().split(/\s+/).filter(Boolean);
  try {
    if (command === "emojis") {
      const category = String(values[0] || "").toLowerCase() || null;
      if (category && !CATEGORY_NAMES[category]) throw new Error("Categoría no válida. Usa cute, dances, verification, security, honeypot, events o general.");
      const page = Math.max(1, Number.parseInt(values[1] || "1", 10) || 1);
      const embeds = buildPublicEmojiList(category, page);
      await message.reply({ content: embeds.length ? undefined : "No hay emojis en esa categoría.", embeds, allowedMentions: { parse: [] } });
      return true;
    }
    requireOwner(message.author.id);
    const sub = String(values.shift() || "status").toLowerCase();
    if (sub === "add") {
      const name = values.shift();
      const category = String(values.shift() || "general").toLowerCase();
      const imageUrl = values.shift();
      const unicode = values.join(" ") || "✨";
      const item = await addAndSaveEmoji({ name, category, url: imageUrl, unicode });
      await message.reply("Añadido: **" + item.name + "** · " + categoryLabel(item.category) + "\n" + item.url);
      return true;
    }
    if (sub === "remove") {
      const item = await removeAndSaveEmoji(values.shift());
      await message.reply("Retirado: **" + item.name + "** de la biblioteca.");
      return true;
    }
    if (sub === "list") {
      const category = String(values.shift() || "").toLowerCase() || null;
      const embeds = buildPublicEmojiList(category, 1);
      await message.reply({ content: embeds.length ? undefined : "No hay emojis en esa categoría.", embeds });
      return true;
    }
    if (sub === "status") {
      const counts = EMOJI_LIBRARY_CATEGORIES.map(category => category.name + ": " + getEmojiLibraryItems(category.value).length);
      await message.reply("Biblioteca de emojis mediante URLs HTTPS\n" + counts.join("\n"));
      return true;
    }
    await message.reply("Usa b;emoji-library add nombre categoría URL [símbolo], remove nombre, list [categoría] o status.");
    return true;
  } catch (error) {
    await message.reply(String(error?.message || "No se pudo completar la operación."));
    return true;
  }
}
