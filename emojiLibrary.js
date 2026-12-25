import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { Resolver } from "node:dns/promises";
import { isIP } from "node:net";
import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { buildEmbedFromTemplate, saveEmbedTemplate } from "./embedStorage.js";
import { toDiscordEmojiImageData } from "./emojiImageData.js";

export const EMOJI_LIBRARY_TARGET_VAULTS = 10;
export const EMOJI_LIBRARY_AUTO_REFRESH_VERSION = 3;
export const EMOJI_CATALOG_AUTOMATION_ENABLED = false;
export const EMOJI_LIBRARY_ORPHAN_CLEANUP_VERSION = 3;
export const EMOJI_LIBRARY_TARGET_ITEMS = 1000;
export const EMOJI_LIBRARY_PER_GUILD_TARGET = Object.freeze({ static: 50, animated: 50 });
export const EMOJI_LIBRARY_MAX_BYTES = 256 * 1024;
export const EMOJI_LIBRARY_DNS_TIMEOUT_MS = 7000;
export const EMOJI_LIBRARY_SOURCE_API = "https://emoji.gg/api";
export const EMOJI_LIBRARY_CHARACTER_SOURCE = "https://cdn.discordapp.com/emojis/1585361690264998018.webp?size=60&animated=true";
export const EMOJI_LIBRARY_BABYFUR_CURATED_SOURCES = Object.freeze([
  { id: "186116", sourceId: "babyfur-186116", category: "babyfur", title: "Snowleopard Sleep", image: "https://cdn3.emoji.gg/emojis/186116-snowleopard-sleep.png", animated: false, submitted_by: "bxtchology", page: "https://emoji.gg/emoji/186116-snowleopard-sleep", license: "Basic License" },
  { id: "588254", sourceId: "babyfur-588254", category: "babyfur", title: "Black Cat Baby", image: "https://cdn3.emoji.gg/emojis/588254-blackcatbaby.png", animated: false, submitted_by: "xchasex", page: "https://emoji.gg/emoji/588254-blackcatbaby", license: "Basic License" },
  { id: "365162", sourceId: "babyfur-365162", category: "babyfur", title: "British Shorthair Cat Baby", image: "https://cdn3.emoji.gg/emojis/365162-britishshorthaircatbaby.png", animated: false, submitted_by: "xchasex", page: "https://emoji.gg/emoji/365162-britishshorthaircatbaby", license: "Basic License" },
  { id: "110032", sourceId: "babyfur-110032", category: "babyfur", title: "Cow Baby", image: "https://cdn3.emoji.gg/emojis/110032-cowbaby.png", animated: false, submitted_by: "xchasex", page: "https://emoji.gg/emoji/110032-cowbaby", license: "Basic License" },
  { id: "235286", sourceId: "babyfur-235286", category: "babyfur", title: "Chicken Baby", image: "https://cdn3.emoji.gg/emojis/235286-chickenbaby.png", animated: false, submitted_by: "xchasex", page: "https://emoji.gg/emoji/235286-chickenbaby", license: "Basic License" },
  { id: "831417", sourceId: "babyfur-831417", category: "babyfur", title: "Baby Raptor", image: "https://cdn3.emoji.gg/emojis/831417-babyraptorffxivminion.gif", animated: true, submitted_by: "morticia", page: "https://emoji.gg/emoji/831417-babyraptorffxivminion", license: "Basic License" },
  { id: "663435", sourceId: "babyfur-663435", category: "babyfur", title: "Baby Chick", image: "https://cdn3.emoji.gg/emojis/663435-babychick.gif", animated: true, submitted_by: "xchasex", page: "https://emoji.gg/emoji/663435-babychick", license: "Basic License" }
]);
export const EMOJI_LIBRARY_SLOW_REQUEST_THRESHOLD_MS = 12000;
export const EMOJI_LIBRARY_DEFAULT_VAULT_IDS = Object.freeze([
  "1567006531738804224", "1585377430825337046", "1585377751009992859",
  "1585378006585712652", "1585378518903034068", "1585378261897183487",
  "1585386407487217706", "1585386661422964767", "1585386914452603123", "1585387168711319594"
]);
export const EMOJI_LIBRARY_CATEGORIES = Object.freeze([
  { value: "security", name: "Seguridad" },
  { value: "babyfur", name: "Babyfur" },
  { value: "jobs", name: "Trabajos" },
  { value: "character", name: "Personaje" },
  { value: "memes", name: "Memes" },
  { value: "anime", name: "Anime" },
  { value: "gaming", name: "Videojuegos" }
]);
export const BIXIE_SYSTEM_EMOJI_FALLBACKS = Object.freeze({
  cute: "💗", furry: "🐾", babyfur: "🧸", pokemon: "⚡", pokemon_cute: "🌟",
  animals: "🐾", reactions: "💬", verification: "✅", not_verified: "❎",
  security: "🛡️", moderation: "📋", honeypot: "🍯", anime: "🌸", anime_cute: "🎀",
  gaming: "🎮", jobs: "🧰", character: "✨", memes: "😂", pixel: "👾",
  aesthetic: "✨", hearts: "💖", blobs: "🫧", animated: "🎞️", media: "🎬",
  flags: "🏳️", general: "✨", help: "ℹ️", community: "👥", shop: "🛍️",
  economy: "🪙", roles: "🎭", tools: "🧰", support: "🎟️", tickets: "🎟️",
  experience: "⭐", voice: "🔊", profile: "👤", birthday: "🎂", social: "💬",
  consumables: "🧪", cosmetics: "🎀", materials: "🧵", collectibles: "🏆",
  crates: "🎁", housing: "🏡", avatar: "👤", market: "🌙",
  moderation: "🛡️", loading: "⏳", success: "✅", error: "❌", info: "ℹ️", warning: "⚠️"
});
const EMOJI_GG_CATEGORY_MAP = Object.freeze({
  1: "memes", 2: "anime", 3: "memes", 4: "anime", 5: "anime", 6: "memes",
  7: "memes", 8: "memes", 10: "gaming", 11: "memes", 12: "memes", 13: "memes",
  14: "security", 15: "memes", 16: "security", 17: "memes", 18: "anime",
  19: "security", 20: "memes", 21: "gaming", 22: "memes", 23: "anime"
});
const EMOJI_GG_BLOCKED_CONTENT = /(?:nsfw|18\+|porn|porno|hentai|nude|nudes|sex(?:ual)?|fetish|erotic|titty|boob|breast|nipple|penis|vagina|cock|dick|cum|lewd|ecchi|bdsm|abdl|age.?play|loli|shota|diaper(?:s)?|gore|guro|blood(?:y)?|mutilat|weapon|firearm|gun|knife|suicide|self.?harm)/i;
const EMOJI_GG_VIOLENT_NAMES = /(?:^|\s)(?:weapons?|firearms?|guns?|knives|swords?|blades?|daggers?|spears?|bombs?|grenades?|explosions?|murder|kills?|shoot(?:s|ing)?|stab(?:s|bing)?|fights?|violence|violent|assault|punch(?:es|ing)?)(?:$|\s)/i;
function normalizeEmojiSafetyText(value) {
  return String(value || "").replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ").toLowerCase().replace(/\s+/g, " ").trim();
}
const EMOJI_GG_HONEYPOT_NAMES = /(?:honey|honeypot|honey.?jar|honey.?pot|miel|beehive)/i;
const EMOJI_GG_UNVERIFIED_NAMES = /(?:unverified|not.?verified|no.?verify|unverify|invalid|denied|rejected|reject|failed|cross.?mark|x.?mark|red.?x)/i;
const EMOJI_GG_VERIFICATION_NAMES = /(?:verify|verified|verification|check.?mark|checkmark|captcha|approved|approve|verified|human.?check)/i;
const EMOJI_GG_MODERATION_NAMES = /(?:moderation|moderator|modlog|mod.?tools|admin|staff|ban(?:ned)?|unban|mute(?:d)?|kick|timeout|warn(?:ing)?|purge|slowmode|audit|report|automod)/i;
const EMOJI_GG_SECURITY_NAMES = /(?:shield|secure|security|lock|key|privacy|safe|guard|protect|firewall|anti.?raid)/i;
const EMOJI_GG_BABYFUR_NAMES = /(?:baby.?fur|babyfursona|cub.?fur|cubfur)/i;
const EMOJI_GG_POKEMON_NAMES = /(?:pok[eé]mon|pikachu|eevee|bulbasaur|ivysaur|venusaur|charmander|charmeleon|charizard|squirtle|wartortle|blastoise|jigglypuff|psyduck|meowth|snorlax|mewtwo|mew\b|togepi|piplup|lucario|sprigatito|fuecoco|quaxly)/i;
const EMOJI_GG_FURRY_NAMES = /(?:furry|fursona|protogen|kemono|anthro|yeen|fox|wolf|paw|fluffy|vixen|husky|fursuit|catboy|catgirl)/i;
const EMOJI_GG_CUTE_NAMES = /(?:cute|kawaii|kitty|kitten|cat|bunny|bun_|rabbit|mochi|chiikawa|plush|chibi|angel|baby|love|kiss|blush|snuggle|hug|pastel|sakura)/i;
const LEGACY_UNICODE_EMOJI_NAMES = Object.freeze([
  "happy", "tears", "wink", "heart", "laugh", "wave", "dance", "dancer",
  "party", "check", "medal", "shield", "lock", "warning", "honeypot", "bee",
  "confetti", "gift", "birthday", "balloon", "sparkles", "star", "group",
  "shopping_bag", "coin", "masks", "cross", "info"
]);
const FILE = path.resolve("./bixie-emoji-library.json");
const CATEGORY_NAMES = Object.freeze({ ...Object.fromEntries(EMOJI_LIBRARY_CATEGORIES.map(item => [item.value, item.name])), general: "General" });
const SYSTEM_ALIASES = Object.freeze({
  help: "security", community: "memes", shop: "jobs", economy: "memes", roles: "security",
  success: "verification", error: "not_verified", warning: "security", info: "help"
});

// Mapea las funciones internas de Bixie al catálogo ya cargado en sus servidores.
// Primero busca por nombre/título; la categoría solo se usa como último recurso.
const SYSTEM_EMOJI_RULES = Object.freeze({
  cute: { names: ["cute", "kawaii", "kitty", "kitten", "bunny", "rabbit", "mochi", "baby"], categories: ["babyfur", "character", "anime"] },
  furry: { names: ["furry", "fox", "wolf", "paw", "fluffy", "fursona"], categories: ["babyfur", "character"] },
  babyfur: { names: ["babyfur", "baby", "cub", "plush"], categories: ["babyfur"] },
  pokemon: { names: ["pokemon", "pikachu", "eevee", "mew", "piplup"], categories: ["gaming"] },
  pokemon_cute: { names: ["pokemon", "eevee", "pikachu", "cute"], categories: ["gaming"] },
  animals: { names: ["animal", "cat", "dog", "bunny", "fox", "paw"], categories: ["babyfur", "character"] },
  reactions: { names: ["reaction", "laugh", "wink", "wave", "blush", "smile"], categories: ["memes", "babyfur"] },
  verification: { names: ["verified", "verify", "verification", "checkmark", "captcha", "approved", "human_check"], categories: ["security"] },
  not_verified: { names: ["not_verified", "unverified", "no_verify", "reject", "denied", "invalid", "cross_mark"], categories: ["security"] },
  security: { names: ["shield", "security", "secure", "lock", "guard", "protect", "key"], categories: ["security"] },
  moderation: { names: ["moderation", "moderator", "mod", "ban", "mute", "kick", "warn", "purge", "automod"], categories: ["security"] },
  honeypot: { names: ["honeypot", "honey", "honey_pot", "beehive"], categories: ["security"] },
  anime: { names: ["anime", "manga", "sakura", "neko", "waifu"], categories: ["anime"] },
  anime_cute: { names: ["anime", "chibi", "sakura", "kawaii", "cute"], categories: ["anime", "character"] },
  gaming: { names: ["gaming", "game", "controller", "pixel", "arcade"], categories: ["gaming"] },
  jobs: { names: ["work", "job", "career", "maid", "gardener", "chef", "worker", "tool"], categories: ["jobs"] },
  character: { names: ["character", "avatar", "face", "portrait", "sparkle"], categories: ["character", "babyfur", "anime"] },
  memes: { names: ["meme", "reaction", "laugh", "lol", "bruh"], categories: ["memes"] },
  pixel: { names: ["pixel", "8bit", "retro", "arcade"], categories: ["gaming", "memes"] },
  aesthetic: { names: ["aesthetic", "pastel", "sparkle", "sakura", "cute"], categories: ["character", "anime"] },
  hearts: { names: ["heart", "love", "kiss", "affection"], categories: ["character", "babyfur", "anime"] },
  blobs: { names: ["blob", "slime", "bubble", "bubbles"], categories: ["character", "memes"] },
  animated: { names: ["animated", "dance", "motion", "spin"], categories: ["memes", "anime", "character"], animated: true },
  media: { names: ["media", "video", "movie", "camera", "film"], categories: ["memes", "gaming"] },
  flags: { names: ["flag", "country", "world"], categories: ["character", "memes"] },
  general: { names: ["sparkle", "star", "shine", "cute"], categories: ["character", "babyfur", "anime"] },
  help: { names: ["help", "info", "guide", "question", "faq", "book"], categories: ["security", "character"] },
  community: { names: ["community", "group", "people", "welcome", "party"], categories: ["memes", "character"] },
  shop: { names: ["shop", "store", "shopping", "bag", "cart"], categories: ["jobs", "memes"] },
  economy: { names: ["coin", "money", "bolt", "wallet", "currency", "cash"], categories: ["jobs", "memes"] },
  roles: { names: ["role", "mask", "badge", "theater"], categories: ["security", "character"] },
  tools: { names: ["tool", "wrench", "hammer", "gear", "work"], categories: ["jobs"] },
  support: { names: ["support", "ticket", "help", "message"], categories: ["security", "memes"] },
  tickets: { names: ["ticket", "support", "help", "envelope"], categories: ["security", "memes"] },
  experience: { names: ["experience", "xp", "level", "star", "trophy", "achievement"], categories: ["gaming", "character"] },
  voice: { names: ["voice", "audio", "sound", "speaker", "microphone", "wave"], categories: ["memes", "gaming"] },
  profile: { names: ["profile", "avatar", "user", "face", "portrait"], categories: ["character", "babyfur"] },
  birthday: { names: ["birthday", "cake", "party", "balloon", "gift"], categories: ["character", "memes", "babyfur"] },
  social: { names: ["social", "chat", "message", "speech", "people", "heart"], categories: ["memes", "character"] },
  consumables: { names: ["potion", "food", "drink", "snack", "medicine", "item"], categories: ["jobs", "character"] },
  cosmetics: { names: ["cosmetic", "makeup", "bow", "ribbon", "clothes", "style"], categories: ["character", "anime"] },
  materials: { names: ["material", "thread", "fabric", "stone", "wood", "iron", "craft"], categories: ["jobs"] },
  collectibles: { names: ["collectible", "trophy", "medal", "badge", "gem", "crystal", "card"], categories: ["gaming", "memes"] },
  crates: { names: ["crate", "box", "gift", "loot", "treasure"], categories: ["gaming", "memes"] },
  housing: { names: ["house", "home", "room", "furniture", "bed"], categories: ["jobs", "character"] },
  avatar: { names: ["avatar", "profile", "user", "face", "portrait"], categories: ["character", "anime"] },
  market: { names: ["market", "shop", "store", "coin", "money"], categories: ["jobs", "memes"] },
  loading: { names: ["loading", "wait", "clock", "hourglass", "spin"], categories: ["memes", "character"], animated: true },
  success: { names: ["success", "verified", "checkmark", "approved", "done"], categories: ["security"] },
  error: { names: ["error", "wrong", "reject", "denied", "cross"], categories: ["security"] },
  info: { names: ["info", "help", "question", "guide"], categories: ["security", "character"] },
  warning: { names: ["warning", "alert", "caution", "attention"], categories: ["security"] }
});
function normalizeSystemEmojiSearchText(value) {
  return String(value || "").normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase()
    .replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}
function getSystemEmojiEntries(items) {
  if (!items || typeof items !== "object") return [];
  const values = items instanceof Map ? [...items.entries()] : Object.entries(items);
  return values.filter(([, item]) => item && typeof item === "object" &&
    (typeof item.emojiTag === "string" && item.emojiTag.length > 0));
}
export function getBixieSystemEmojiItem(name, items = library.items) {
  const key = String(name || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
  const alias = SYSTEM_ALIASES[key];
  const direct = items?.[key];
  if (direct?.emojiTag) return direct;

  const rule = SYSTEM_EMOJI_RULES[key];
  if (!rule) return null;
  const entries = getSystemEmojiEntries(items);
  if (!entries.length) return null;

  const ranked = entries.map(([rawName, item]) => {
    const itemName = String(item.name || rawName || "").toLowerCase();
    const nameText = normalizeSystemEmojiSearchText(itemName);
    const searchable = normalizeSystemEmojiSearchText([
      itemName, item.sourceTitle, item.sourceDescription, item.title
    ].filter(Boolean).join(" "));
    const isExplicitlyNegative = /(?:^|\s)(?:not verified|unverified|no verify|rejected|denied|invalid)(?:\s|$)/.test(searchable);
    if (["verification", "success"].includes(key) && isExplicitlyNegative) return null;
    if (["not_verified", "error"].includes(key) && /(?:^|\s)(?:verified|approved|success)(?:\s|$)/.test(searchable)) return null;
    let score = 0;
    for (const candidate of rule.names || []) {
      const normalizedCandidate = normalizeSystemEmojiSearchText(candidate);
      if (!normalizedCandidate) continue;
      if (nameText === normalizedCandidate) score = Math.max(score, 1000);
      else if (nameText.includes(normalizedCandidate)) score = Math.max(score, 100 + normalizedCandidate.length);
      else if (searchable.includes(normalizedCandidate)) score = Math.max(score, 25 + normalizedCandidate.length);
    }
    if (rule.animated === true && item.animated === true) score += 2;
    if (rule.animated !== true && item.animated === false) score += 1;
    return { item, score, name: itemName };
  }).filter(Boolean);
  const bestNamed = ranked.filter(entry => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))[0];
  if (bestNamed) return bestNamed.item;

  const categoryOrder = Array.isArray(rule.categories) ? rule.categories : [];
  for (const category of categoryOrder) {
    const match = ranked.filter(entry => String(entry.item.category || "") === category)
      .sort((a, b) => Number(Boolean(a.item.animated)) - Number(Boolean(b.item.animated)) ||
        a.name.localeCompare(b.name))[0];
    if (match) return match.item;
  }
  const aliasItem = alias ? items?.[alias] : null;
  return aliasItem?.emojiTag ? aliasItem : null;
}

function emptyLibrary() {
  return {
    version: 4, targetVaultCount: EMOJI_LIBRARY_TARGET_VAULTS, targetItemCount: EMOJI_LIBRARY_TARGET_ITEMS,
    autoRefreshVersion: 0, autoRefreshStartedAt: null, autoRefreshCompletedAt: null,
    vaultGuildIds: [...EMOJI_LIBRARY_DEFAULT_VAULT_IDS], items: {}, galleries: {},
    importState: { source: "emoji.gg", completed: false, status: "idle", target: EMOJI_LIBRARY_TARGET_ITEMS, total: 0, lastError: null }
  };
}
export function normalizeEmojiLibraryVaultIds(value) {
  const candidates = [...EMOJI_LIBRARY_DEFAULT_VAULT_IDS, ...(Array.isArray(value) ? value : [])];
  return [...new Set(candidates.map(item => String(item || "").trim()).filter(id => /^\d{17,20}$/.test(id)))]
    .slice(0, EMOJI_LIBRARY_TARGET_VAULTS);
}
function normalizeLibrary(value) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const rawItems = source.items && typeof source.items === "object" && !Array.isArray(source.items) ? source.items : {};
  const rawImportState = source.importState && typeof source.importState === "object" && !Array.isArray(source.importState) ? source.importState : {};
  const items = {};
  for (const [rawName, rawItem] of Object.entries(rawItems)) {
    if (!rawItem || typeof rawItem !== "object") continue;
    let name;
    try { name = normalizeEmojiLibraryName(rawItem.name || rawName); } catch { continue; }
    if (!/^\d{17,20}$/.test(String(rawItem.emojiId || "")) || !/^\d{17,20}$/.test(String(rawItem.vaultGuildId || ""))) continue;
    items[name] = {
      ...rawItem,
      name,
      category: CATEGORY_NAMES[rawItem.category] ? rawItem.category : "memes",
      emojiId: String(rawItem.emojiId),
      vaultGuildId: String(rawItem.vaultGuildId),
      storageType: rawItem.storageType === "guild" ? "guild" : "legacy"
    };
  }
  return {
    version: 4,
    targetVaultCount: EMOJI_LIBRARY_TARGET_VAULTS,
    targetItemCount: EMOJI_LIBRARY_TARGET_ITEMS,
    autoRefreshVersion: Math.max(0, Math.trunc(Number(source.autoRefreshVersion) || 0)),
    autoRefreshStartedAt: Number(source.autoRefreshStartedAt) || null,
    autoRefreshCompletedAt: Number(source.autoRefreshCompletedAt) || null,
    vaultGuildIds: normalizeEmojiLibraryVaultIds(source.vaultGuildIds),
    items,
    galleries: source.galleries && typeof source.galleries === "object" && !Array.isArray(source.galleries) ? source.galleries : {},
    importState: {
      ...rawImportState,
      source: "emoji.gg",
      target: EMOJI_LIBRARY_TARGET_ITEMS,
      completed: Boolean(rawImportState.completed),
      status: ["idle", "running", "paused", "completed", "resetting", "reset-paused"].includes(rawImportState.status)
        ? rawImportState.status : (rawImportState.completed ? "completed" : "idle"),
      total: Object.keys(items).length,
      lastError: rawImportState.lastError ? String(rawImportState.lastError).slice(0, 1000) : null
    }
  };
}
export function getEmojiLibraryAutoRefreshAction(state = {}) {
  const source = state && typeof state === "object" ? state : {};
  const importState = source.importState && typeof source.importState === "object" ? source.importState : {};
  if (!EMOJI_CATALOG_AUTOMATION_ENABLED || importState.autoImportDisabled === true) return "disabled";
  const version = Math.max(0, Math.trunc(Number(source.autoRefreshVersion) || 0));
  if (version < EMOJI_LIBRARY_AUTO_REFRESH_VERSION) return "reset";
  if (["resetting", "reset-paused"].includes(importState.status)) return "resume-reset";
  if (importState.completed && importState.status === "completed") return "verify";
  return "import";
}

function loadLocal() {
  try { return normalizeLibrary(JSON.parse(fs.readFileSync(FILE, "utf8"))); }
  catch { return emptyLibrary(); }
}
let library = loadLocal();
let librarySaveQueue = Promise.resolve();
async function saveLibrary() {
  const write = async () => {
    const snapshot = JSON.stringify(library, null, 2);
    if (isDatabaseReady()) await setStoredJson("bixie-emoji-library.json", JSON.parse(snapshot));
    const temporary = FILE + ".tmp";
    fs.writeFileSync(temporary, snapshot);
    fs.renameSync(temporary, FILE);
  };
  const task = librarySaveQueue.then(write, write);
  librarySaveQueue = task.catch(() => {});
  return task;
}
export async function initializeEmojiLibraryStorage() {
  const stored = isDatabaseReady() ? await getStoredJson("bixie-emoji-library.json", null) : null;
  library = normalizeLibrary(stored || loadLocal());
  const wasActive = ["running", "resetting"].includes(library.importState.status);
  library.importState.autoImportDisabled = true;
  library.importState.autoImportDisabledAt = library.importState.autoImportDisabledAt || Date.now();
  if (wasActive) {
    library.importState.status = "paused";
    library.importState.completed = false;
    library.importState.stopRequestedAt = Date.now();
    library.importState.currentVaultStatus = "disabled";
    library.importState.lastError = "La importación automática del catálogo fue desactivada. El creador manual /emoji template permanece disponible.";
    library.importState.lastActivityAt = Date.now();
  }
  if (!stored || Number(stored?.version) !== 4 || stored?.importState?.autoImportDisabled !== true || wasActive) {
    await saveLibrary();
  }
  return true;
}
const EMOJI_GG_JOB_NAMES = /(?:maid|gardener|plumber|blacksmith|smith|tailor|electrician|mechanic|baker|barista|librarian|nurse.?assistant|nurse|courier|delivery|florist|firefighter|security.?guard|construction.?worker|butler|housekeeper|forger|forging|worker|work|job|career|chef|cook|farmer|miner|fisher|fishing|builder|carpenter|teacher|doctor|artist|postman|waiter|waitress|scientist|engineer|craftsman)/i;
const EMOJI_GG_ANIME_NAMES = /(?:anime|manga|waifu|chibi|sakura|senpai|cosplay|neko)/i;
const EMOJI_GG_GAME_NAMES = /(?:game|gaming|gamer|controller|joystick|console|arcade|pixel|pokemon|pok[eé]mon|pikachu|eevee|mario|sonic|minecraft|roblox|zelda|kirby|splatoon|fortnite|valorant|genshin|honkai|playstation|xbox|nintendo)/i;
const EMOJI_GG_MEME_NAMES = /(?:meme|reaction|laugh|lol|bruh|sus|among.?us|troll|rage|facepalm|cringe|bonk|yeet)/i;
export function classifyEmojiCatalogItem(item) {
  const categoryId = Number(item?.category);
  const title = normalizeEmojiSafetyText(item?.title || item?.slug || "");
  const description = normalizeEmojiSafetyText(item?.description || "");
  const searchable = title + " " + description;
  if (categoryId === 9 || EMOJI_GG_BLOCKED_CONTENT.test(searchable) || EMOJI_GG_VIOLENT_NAMES.test(title)) return null;
  if (EMOJI_GG_BABYFUR_NAMES.test(searchable)) return "babyfur";
  if (EMOJI_GG_JOB_NAMES.test(searchable)) return "jobs";
  if (EMOJI_GG_HONEYPOT_NAMES.test(searchable) || EMOJI_GG_UNVERIFIED_NAMES.test(title) ||
      EMOJI_GG_VERIFICATION_NAMES.test(title) || EMOJI_GG_MODERATION_NAMES.test(title) ||
      EMOJI_GG_SECURITY_NAMES.test(title)) return "security";
  if (EMOJI_GG_POKEMON_NAMES.test(searchable) || EMOJI_GG_GAME_NAMES.test(searchable) ||
      [10, 21].includes(categoryId)) return "gaming";
  if (EMOJI_GG_ANIME_NAMES.test(searchable) || categoryId === 4) return "anime";
  if (EMOJI_GG_MEME_NAMES.test(searchable) || [1, 2, 3, 6, 7, 11, 12, 13, 15, 17, 20, 22].includes(categoryId)) return "memes";
  return EMOJI_GG_CATEGORY_MAP[categoryId] || null;
}
export function isBlockedEmojiCatalogItem(item) {
  const name = normalizeEmojiSafetyText(item?.name || "");
  const title = normalizeEmojiSafetyText(item?.sourceTitle || item?.title || "");
  const description = normalizeEmojiSafetyText(item?.sourceDescription || item?.description || "");
  return EMOJI_GG_BLOCKED_CONTENT.test(name + " " + title + " " + description) ||
    EMOJI_GG_VIOLENT_NAMES.test(name + " " + title);
}
export function filterEmojiLibraryItems(items = [], category = null, animationType = "all") {
  const type = ["all", "static", "animated"].includes(animationType) ? animationType : "all";
  return (Array.isArray(items) ? items : []).filter(item =>
    (!category || item.category === category) &&
    (type === "all" || (type === "animated" ? Boolean(item.animated) : !item.animated))
  );
}
export function normalizeEmojiCatalogName(title, sourceId, usedNames = new Set()) {
  let base;
  try { base = normalizeEmojiLibraryName(title); }
  catch {
    base = String(title || "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
      .replace(/[^a-z0-9_]/g, "_").replace(/_+/g, "_").replace(/^_+|_+$/g, "").slice(0, 25);
  }
  if (base.length < 2) base = "emote";
  const suffix = String(sourceId || "").replace(/\D/g, "").slice(-6) || "item";
  let candidate = base.slice(0, 32);
  if (usedNames.has(candidate)) candidate = (base.slice(0, 24) + "_" + suffix).slice(0, 32);
  let index = 2;
  while (usedNames.has(candidate)) candidate = (base.slice(0, 21) + "_" + suffix + "_" + index++).slice(0, 32);
  usedNames.add(candidate);
  return candidate;
}
export function isBixieAuthoredCatalogEmoji(emoji, botUserId, trackedIds = new Set(), catalogNameMatch = false) {
  const emojiId = String(emoji?.id || "");
  const authorId = String(emoji?.author?.id || emoji?.user?.id || "");
  return Boolean(emojiId && !trackedIds.has(emojiId) && catalogNameMatch === true &&
    authorId && authorId === String(botUserId || ""));
}
export function isBixieAuthoredAnimatedEmoji(emoji, botUserId, trackedIds = new Set(), catalogNameMatch = false) {
  return Boolean(emoji?.animated === true &&
    isBixieAuthoredCatalogEmoji(emoji, botUserId, trackedIds, catalogNameMatch));
}
export function isEmojiCatalogNameMatch(emojiName, candidate) {
  const actual = String(emojiName || "").trim().toLowerCase();
  if (!actual || !candidate?.title || !candidate?.sourceId) return false;
  const base = normalizeEmojiCatalogName(candidate.title, candidate.sourceId, new Set());
  if (actual === base) return true;
  const suffix = String(candidate.sourceId).replace(/\D/g, "").slice(-6) || "item";
  const firstDuplicate = (base.slice(0, 24) + "_" + suffix).slice(0, 32);
  if (actual === firstDuplicate) return true;
  const duplicatePrefix = (base.slice(0, 21) + "_" + suffix + "_").slice(0, 31);
  return actual.startsWith(duplicatePrefix) && /^\d+$/.test(actual.slice(duplicatePrefix.length));
}

export function splitEmojiCatalogByAnimation(items = []) {
  const queues = { static: [], animated: [] };
  for (const item of Array.isArray(items) ? items : []) {
    const image = String(item?.image || "").trim();
    const animated = typeof item?.animated === "boolean"
      ? item.animated
      : Boolean(item?.asset?.animated || /\.gif(?:$|\?)/i.test(image));
    queues[animated ? "animated" : "static"].push(item);
  }
  return queues;
}

export function buildEmojiCatalogQueue(items = []) {
  const queues = new Map(), sourceIds = new Set(), imageUrls = new Set();
  for (const item of items || []) {
    const sourceId = String(item?.id || "").trim();
    const image = String(item?.image || "").trim();
    const title = String(item?.title || "").trim();
    if (!/^\d{1,20}$/.test(sourceId) || !title || !image) continue;
    let url;
    try { url = new URL(image); } catch { continue; }
    if (url.protocol !== "https:" || url.hostname.toLowerCase() !== "cdn3.emoji.gg" || !/^\/emojis\//i.test(url.pathname)) continue;
    if (sourceIds.has(sourceId) || imageUrls.has(url.href)) continue;
    const category = classifyEmojiCatalogItem(item);
    if (!category) continue;
    sourceIds.add(sourceId); imageUrls.add(url.href);
    if (!queues.has(category)) queues.set(category, []);
    queues.get(category).push({ ...item, sourceId, image: url.href, category });
  }
  for (const queue of queues.values()) queue.sort((a, b) => Number(b.faves || 0) - Number(a.faves || 0));
  const order = ["security", "babyfur", "jobs", "anime", "gaming", "memes"];
  const result = [];
  let more = true;
  while (more) {
    more = false;
    for (const category of order) {
      const item = queues.get(category)?.shift();
      if (item) { result.push(item); more = true; }
    }
  }
  return result;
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
export function getEmojiLibraryEmojiCounts(guild, emojiCollection = guild?.emojis?.cache) {
  const emojis = [...(emojiCollection?.values?.() || [])];
  return {
    static: emojis.filter(item => !item.animated).length,
    animated: emojis.filter(item => Boolean(item.animated)).length,
    total: emojis.length
  };
}
export function getEmojiLibraryEmojiAvailability(guild, emojiCollection = guild?.emojis?.cache) {
  const limits = getEmojiLibraryEmojiLimits(guild);
  const counts = getEmojiLibraryEmojiCounts(guild, emojiCollection);
  return {
    limits,
    counts,
    remaining: {
      static: Math.max(0, limits.static - counts.static),
      animated: Math.max(0, limits.animated - counts.animated)
    }
  };
}
export function getVerifiedEmojiLibraryGuildCounts(items = [], guildId, discordEmojis = []) {
  const values = Array.isArray(discordEmojis)
    ? discordEmojis
    : [...(discordEmojis?.values?.() || [])];
  const byId = new Map(values.filter(emoji => emoji?.id).map(emoji => [String(emoji.id), emoji]));
  const verified = (Array.isArray(items) ? items : []).filter(item =>
    String(item?.vaultGuildId || "") === String(guildId || "") && byId.has(String(item?.emojiId || ""))
  );
  return {
    static: verified.filter(item => !Boolean(byId.get(String(item.emojiId))?.animated)).length,
    animated: verified.filter(item => Boolean(byId.get(String(item.emojiId))?.animated)).length,
    total: verified.length
  };
}
export function getEmojiLibraryGuildCounts(items = [], guildId) {
  const guildItems = (Array.isArray(items) ? items : []).filter(item =>
    String(item?.vaultGuildId || "") === String(guildId || "")
  );
  return {
    static: guildItems.filter(item => !item.animated).length,
    animated: guildItems.filter(item => Boolean(item.animated)).length,
    total: guildItems.length
  };
}
export function isEmojiLibraryGuildComplete(items = [], guildId) {
  const counts = getEmojiLibraryGuildCounts(items, guildId);
  return counts.static >= EMOJI_LIBRARY_PER_GUILD_TARGET.static &&
    counts.animated >= EMOJI_LIBRARY_PER_GUILD_TARGET.animated;
}
export function buildGuildEmojiTag(name, id, animated = false) {
  const safeName = normalizeEmojiLibraryName(name);
  if (!/^\d{17,20}$/.test(String(id || ""))) return "";
  return "<" + (animated ? "a" : "") + ":" + safeName + ":" + id + ">";
}
export function replaceBixieEmojiTokens(value, items = library.items) {
  return String(value ?? "").replace(/\{emoji:([a-z0-9_]{2,32})\}/gi, (match, rawName) => {
    const key = String(rawName).toLowerCase();
    const item = getBixieSystemEmojiItem(key, items);
    return item?.emojiTag || BIXIE_SYSTEM_EMOJI_FALLBACKS[key] || match;
  });
}
export function resolveBixieEmojiText(value) {
  return replaceBixieEmojiTokens(value, library.items);
}
export function getBixieSystemEmoji(name, fallback = null) {
  const key = String(name || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
  const item = getBixieSystemEmojiItem(key, library.items);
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

  return null;
}
function isAnimatedWebpFile(bytes) {
  const data = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes || []);
  if (data.length < 21 || data.subarray(0, 4).toString("ascii") !== "RIFF" ||
      data.subarray(8, 12).toString("ascii") !== "WEBP") return false;
  let offset = 12, chunks = 0;
  while (offset + 8 <= data.length && chunks++ < 1000) {
    const type = data.subarray(offset, offset + 4).toString("ascii");
    const size = data.readUInt32LE(offset + 4);
    const payload = offset + 8;
    if (payload + size > data.length) return false;
    if (type === "ANIM" || type === "ANMF") return true;
    // VP8X feature flags: bit 1 marks the WebP animation feature.
    if (type === "VP8X" && size >= 1 && (data[payload] & 0x02) !== 0) return true;
    offset = payload + size + (size & 1);
  }
  return false;
}
export function isAnimatedEmojiFile(format, bytes) {
  const data = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes || []);
  if (format === "gif") {
    // Emoji.gg explicitly publishes animated emotes as GIF files. Do not
    // downgrade a valid GIF just because it contains one frame or a parser
    // cannot decode its frame table.
    return data.length >= 6 && ["GIF87a", "GIF89a"].includes(data.subarray(0, 6).toString("ascii"));
  }
  return format === "webp" && isAnimatedWebpFile(data);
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
  const resolver = new Resolver();
  let timer = null;
  const pendingLookup = Promise.allSettled([
    resolver.resolve4(hostname),
    resolver.resolve6(hostname)
  ]);
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      resolver.cancel();
      const error = new Error("La comprobación DNS del dominio tardó más de " +
        (EMOJI_LIBRARY_DNS_TIMEOUT_MS / 1000) + " segundos.");
      error.code = "BIXIE_EMOJI_DNS_TIMEOUT";
      reject(error);
    }, EMOJI_LIBRARY_DNS_TIMEOUT_MS);
  });
  let results;
  try { results = await Promise.race([pendingLookup, timeout]); }
  finally { if (timer) clearTimeout(timer); }
  const addresses = results.flatMap(result =>
    result.status === "fulfilled" ? result.value.map(address => ({ address })) : []
  );
  if (!addresses.length) throw new Error("No pude comprobar el dominio de la imagen.");
  if (addresses.some(item => isPrivateEmojiAddress(item.address))) {
    throw new Error("La URL debe apuntar a un servidor público.");
  }
}
export async function fetchEmojiSource(rawUrl, { onStage } = {}) {
  const setStage = async stage => {
    if (typeof onStage === "function") await onStage(stage);
  };
  const url = normalizeEmojiSourceUrl(rawUrl);
  await setStage("Comprobando DNS");
  await assertPublicEmojiHost(url);
  await setStage("Descargando imagen");
  const response = await fetch(url.href, {
    redirect: "error",
    signal: AbortSignal.timeout(12000),
    headers: { "user-agent": "Bixie-Emoji-Creator/1.0" }
  });
  if (!response.ok) throw new Error("No pude descargar la imagen (HTTP " + response.status + ").");
  if (!response.body) throw new Error("El enlace no devolvió un archivo de imagen.");
  const declared = Number(response.headers.get("content-length") || 0);
  if (declared >= EMOJI_LIBRARY_MAX_BYTES) throw new Error("El emoji debe pesar menos de 256 KiB.");
  await setStage("Recibiendo imagen");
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
  await setStage("Validando imagen");
  const format = detectEmojiFormat(bytes);
  if (!format) throw new Error("La URL no contiene un PNG, JPEG, GIF o WebP válido.");
  if (format === "png" && bytes.includes(Buffer.from("acTL"))) throw new Error("Para un emoji animado, utiliza un GIF; los PNG se crean como emojis estáticos.");
  return { bytes, format, animated: isAnimatedEmojiFile(format, bytes) };
}
function categoryLabel(category) { return CATEGORY_NAMES[category] || CATEGORY_NAMES.memes; }
function imageUrlForEmoji(id, animated) {
  return "https://cdn.discordapp.com/emojis/" + id + (animated ? ".gif" : ".png") + "?size=512";
}
function categorySlug(category) { return "bixie-" + String(category || "general").replace(/[^a-z0-9-]/g, "-"); }
export function getEmojiLibraryDeveloperIds() {
  const ids = new Set();
  const add = value => {
    const id = String(value || "").trim();
    if (/^\d{17,20}$/.test(id)) ids.add(id);
  };
  add(process.env.OWNER_ID);
  for (const key of ["DEVELOPER_IDS", "PROGRAMMER_IDS"]) {
    for (const value of String(process.env[key] || "").split(/[\s,;]+/)) add(value);
  }
  try {
    const config = JSON.parse(fs.readFileSync(new URL("./developers.json", import.meta.url), "utf8"));
    for (const developer of Array.isArray(config?.developers) ? config.developers : []) {
      if (developer?.verified === true && Array.isArray(developer.badges) && developer.badges.includes("developer")) {
        add(developer.id);
      }
    }
  } catch (error) {
    console.error("[BIXIE][EMOJI-LIBRARY] No se pudo leer developers.json:", error?.message || error);
  }
  return [...ids];
}
export function isEmojiLibraryDeveloper(userId) {
  return getEmojiLibraryDeveloperIds().includes(String(userId || "").trim());
}
function requireDeveloper(userId) {
  if (!isEmojiLibraryDeveloper(userId)) {
    throw new Error("Esta función está reservada a los programadores verificados de Bixie.");
  }
}
export function getEmojiLibraryResetTargets(items = library.items) {
  const entries = Array.isArray(items) ? items.map(item => [item?.name, item]) : Object.entries(items || {});
  const targets = new Map();
  for (const [rawName, item] of entries) {
    const name = String(item?.name || rawName || "").trim();
    const vaultGuildId = String(item?.vaultGuildId || "").trim();
    const emojiId = String(item?.emojiId || "").trim();
    if (!name || !/^\d{17,20}$/.test(vaultGuildId) || !/^\d{17,20}$/.test(emojiId)) continue;
    const key = vaultGuildId + ":" + emojiId;
    if (!targets.has(key)) targets.set(key, { vaultGuildId, emojiId, names: [] });
    targets.get(key).names.push(name);
  }
  return [...targets.values()];
}
export function getCatalogEmojiRemovalTargets(items = library.items) {
  // Todo registro de esta biblioteca pertenece al sistema antiguo de importación.
  // Los emojis creados con /emoji no se guardan aquí.
  return getEmojiLibraryResetTargets(items);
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
    const availability = getEmojiLibraryEmojiAvailability(guild, emojis);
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
async function ensureGalleryChannel(guild) {
  await guild.channels.fetch().catch(() => null);
  const key = guild.id + ":general";
  const saved = library.galleries[key] && typeof library.galleries[key] === "object" ? library.galleries[key] : {};
  const bot = guild.members.me || await guild.members.fetchMe().catch(() => null);
  const canPost = channel => {
    const perms = bot?.permissionsIn(channel);
    return Boolean(perms && [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks].every(bit => perms.has(bit)));
  };
  let channel = saved.channelId ? await guild.channels.fetch(saved.channelId).catch(() => null) : null;
  if (channel?.type !== ChannelType.GuildText || !canPost(channel)) channel = null;
  if (!channel) {
    const names = ["general", "emojis", "emoji-gallery", "emoji-library"];
    channel = names.map(name => [...guild.channels.cache.values()].find(item =>
      item.type === ChannelType.GuildText && item.name.toLowerCase() === name && canPost(item)
    )).find(Boolean) || null;
  }
  if (!channel) {
    if (!bot?.permissions.has(PermissionFlagsBits.ManageChannels)) throw new Error("Bixie necesita Gestionar canales o permisos en un canal general existente.");
    if (guild.channels.cache.size >= 480) throw new Error("El servidor está cerca del límite de canales.");
    const desiredName = [...guild.channels.cache.values()].some(item => item.type === ChannelType.GuildText && item.name === "general") ? "emojis" : "general";
    channel = await guild.channels.create({
      name: desiredName, type: ChannelType.GuildText,
      topic: "Catálogo de emojis personalizados creados por Bixie · Colección general",
      reason: "Crear el catálogo general de emojis de Bixie"
    });
  }
  library.galleries[key] = { ...saved, channelId: channel.id, messageIds: Array.isArray(saved.messageIds) ? saved.messageIds.filter(Boolean) : [] };
  await saveLibrary();
  return channel;
}
function galleryDraft(items, page, pageCount, total) {
  return {
    title: getBixieSystemEmoji("general") + " Bixie · Biblioteca de emojis",
    description: "Colección de emojis personalizados de distintos estilos, temas y expresiones. Usa {emoji:nombre} en plantillas y mensajes compatibles.",
    color: "E8A8D8",
    footer: "Catálogo de Bixie · " + total + " emojis · Página " + page + "/" + pageCount + " · Créditos de origen conservados",
    fields: items.map(item => ({
      name: ((item.emojiTag || "") + "  " + item.name).slice(0, 256),
      value: categoryLabel(item.category) + " · " + (item.animated ? "Animado" : "Estático"),
      inline: true
    }))
  };
}
async function publishGuildGallery(guild) {
  const items = listItems().filter(item => item.vaultGuildId === guild.id);
  const key = guild.id + ":general";
  const saved = library.galleries[key] && typeof library.galleries[key] === "object" ? library.galleries[key] : {};
  if (!items.length) {
    for (const id of saved.messageIds || []) {
      const oldChannel = saved.channelId ? await guild.channels.fetch(saved.channelId).catch(() => null) : null;
      const oldMessage = oldChannel?.messages ? await oldChannel.messages.fetch(id).catch(() => null) : null;
      if (oldMessage?.author?.id === guild.client.user.id) await oldMessage.delete().catch(() => {});
    }
    delete library.galleries[key];
    await saveLibrary();
    return { guild, channel: null, count: 0 };
  }
  const channel = await ensureGalleryChannel(guild);
  const chunks = [];
  for (let i = 0; i < items.length; i += 20) chunks.push(items.slice(i, i + 20));
  const templateName = "Bixie · Emojis · General";
  const initialDraft = galleryDraft(chunks[0], 1, chunks.length, items.length);
  const template = saveEmbedTemplate(guild.id, templateName, initialDraft) || initialDraft;
  const messageIds = [...(library.galleries[key]?.messageIds || [])];
  for (let i = 0; i < chunks.length; i++) {
    const draft = { ...template, ...galleryDraft(chunks[i], i + 1, chunks.length, items.length) };
    const embed = buildEmbedFromTemplate(draft, resolveBixieEmojiText);
    const previous = messageIds[i] ? await channel.messages.fetch(messageIds[i]).catch(() => null) : null;
    if (previous?.author?.id === guild.client.user.id) await previous.edit({ embeds: [embed] });
    else {
      const message = await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
      messageIds[i] = message.id;
      library.galleries[key] = { channelId: channel.id, messageIds: [...messageIds] };
      await saveLibrary();
    }
  }
  for (const oldId of messageIds.slice(chunks.length)) {
    const old = await channel.messages.fetch(oldId).catch(() => null);
    if (old?.author?.id === guild.client.user.id) await old.delete().catch(() => {});
  }
  library.galleries[key] = { channelId: channel.id, messageIds: messageIds.slice(0, chunks.length) };
  await saveLibrary();
  return { guild, channel, count: items.length };
}
async function publishGalleryCategory(guild, _category = null) {
  return publishGuildGallery(guild);
}

function listItems(category, animationType = "all") {
  return filterEmojiLibraryItems(Object.values(library.items), category, animationType)
    .sort((a, b) => a.name.localeCompare(b.name));
}
function listEmbed(category, animationType = "all") {
  const items = listItems(category, animationType);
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


async function buildPublicEmojiList(_client, category = null, page = 1, animationType = "all") {
  const records = listItems(category, animationType);
  const pageSize = 20;
  const pageCount = Math.max(1, Math.ceil(records.length / pageSize));
  const current = Math.max(1, Math.min(pageCount, Number(page) || 1));
  const visible = records.slice((current - 1) * pageSize, current * pageSize);
  const draft = {
    title: getBixieSystemEmoji(category || "general") + " Bixie · " + (category ? categoryLabel(category) : "Todos los emojis"),
    description: records.length
      ? "Emojis creados por Bixie en sus servidores privados de reserva. Filtro: " +
        (animationType === "animated" ? "animados" : animationType === "static" ? "no animados" : "todos") +
        ". Usa {emoji:nombre} en textos y plantillas compatibles."
      : "Todavía no hay emojis que coincidan con este filtro.",
    color: "E8A8D8",
    footer: "Página " + current + "/" + pageCount + " · " + records.length + " emoji(s) · " +
      (animationType === "animated" ? "Animados" : animationType === "static" ? "Estáticos" : "Todos"),
    fields: visible.map(item => ({
      name: (item.emojiTag || BIXIE_SYSTEM_EMOJI_FALLBACKS.general) + "  " + item.name,
      value: categoryLabel(item.category) + " · " + (item.animated ? "Animado" : "Estático"),
      inline: true
    }))
  };
  return buildEmbedFromTemplate(draft, resolveBixieEmojiText);
}
function reconcileEmojiLibraryGuild(guild, discordEmojis) {
  const byId = new Map([...(discordEmojis?.values?.() || [])].map(emoji => [String(emoji.id), emoji]));
  let removed = 0;
  let corrected = 0;
  for (const [name, item] of Object.entries(library.items)) {
    if (String(item.vaultGuildId || "") !== String(guild.id)) continue;
    const emoji = byId.get(String(item.emojiId || ""));
    if (!emoji) {
      delete library.items[name];
      removed++;
      continue;
    }
    const animated = Boolean(emoji.animated);
    const emojiTag = buildGuildEmojiTag(emoji.name || item.name, emoji.id, animated);
    const imageUrl = imageUrlForEmoji(emoji.id, animated);
    if (item.animated !== animated || item.emojiTag !== emojiTag || item.imageUrl !== imageUrl || item.storageType !== "guild") {
      item.animated = animated;
      item.emojiTag = emojiTag;
      item.imageUrl = imageUrl;
      item.storageType = "guild";
      item.updatedAt = Date.now();
      corrected++;
    }
  }
  return {
    removed,
    corrected,
    counts: getVerifiedEmojiLibraryGuildCounts(Object.values(library.items), guild.id, discordEmojis)
  };
}
async function statusData(client) {
  const vaults = [];
  let removedMissing = 0;
  let correctedRecords = 0;
  let needsSave = false;
  for (const id of library.vaultGuildIds) {
    const guild = client.guilds.cache.get(id) || await client.guilds.fetch(id).catch(() => null);
    if (!guild) {
      vaults.push({ id, name: null, available: false, verified: false, used: null, limits: { static: 0, animated: 0 }, remaining: { static: 0, animated: 0 }, managed: null });
      continue;
    }
    const bot = guild.members.me || await guild.members.fetchMe().catch(() => null);
    await guild.channels.fetch().catch(() => null);
    const emojis = await guild.emojis.fetch().catch(() => null);
    if (!emojis) {
      vaults.push({ id, name: guild.name, available: false, verified: false, used: null, limits: { static: 0, animated: 0 }, remaining: { static: 0, animated: 0 }, managed: null, channels: guild.channels.cache.size });
      continue;
    }
    const reconciliation = reconcileEmojiLibraryGuild(guild, emojis);
    removedMissing += reconciliation.removed;
    correctedRecords += reconciliation.corrected;
    needsSave ||= reconciliation.removed > 0 || reconciliation.corrected > 0;
    const canCreate = Boolean(bot?.permissions.has(PermissionFlagsBits.CreateGuildExpressions));
    const canManageChannels = Boolean(bot?.permissions.has(PermissionFlagsBits.ManageChannels));
    const availability = getEmojiLibraryEmojiAvailability(guild, emojis);
    const available = Boolean(canCreate && canManageChannels &&
      (availability.remaining.static > 0 || availability.remaining.animated > 0) && guild.channels.cache.size < 480);
    vaults.push({
      id, name: guild.name, available, verified: true, canCreate, canManageChannels,
      used: availability.counts, limits: availability.limits, remaining: availability.remaining,
      managed: reconciliation.counts, managedTarget: { ...EMOJI_LIBRARY_PER_GUILD_TARGET },
      channels: guild.channels.cache.size
    });
  }
  if (needsSave) await saveLibrary();
  const verifiedCounts = vaults.filter(item => item.verified && item.managed)
    .reduce((total, item) => ({
      static: total.static + item.managed.static,
      animated: total.animated + item.managed.animated,
      total: total.total + item.managed.total
    }), { static: 0, animated: 0, total: 0 });
  return {
    itemCount: verifiedCounts.total,
    animatedCount: verifiedCounts.animated,
    staticCount: verifiedCounts.static,
    recordedCount: Object.keys(library.items).length,
    removedMissing,
    correctedRecords,
    importState: { ...library.importState },
    vaults,
    available: vaults.filter(item => item.available).length,
    missing: Math.max(0, EMOJI_LIBRARY_TARGET_VAULTS - library.vaultGuildIds.length)
  };
}
function formatStatus(status) {
  const state = status.importState || {};
  const stateLabel = state.autoImportDisabled ? "desactivada; creador manual disponible" : state.status === "running" ? "en curso" : state.status === "resetting" ? "reiniciando" : state.status === "reset-paused" ? "reinicio pausado" : state.status === "completed" ? "completo" : state.status === "paused" ? "pausado" : "pendiente";
  const lines = [
    "Biblioteca Bixie verificada en Discord: " + status.itemCount + "/" + EMOJI_LIBRARY_TARGET_ITEMS + " emojis",
    "Animados: " + status.animatedCount + " · Estáticos: " + status.staticCount,
    "Registros guardados: " + status.recordedCount,
    "Importación secuencial: " + stateLabel + (state.lastError ? " · " + state.lastError : ""),
    "Servidores configurados: " + library.vaultGuildIds.length + "/" + EMOJI_LIBRARY_TARGET_VAULTS,
    "Servidores con cupos y permisos: " + status.available + "/" + library.vaultGuildIds.length
  ];
  if (state.catalogScanProgress && state.status === "running") {
    const progress = state.catalogScanProgress;
    lines.push("Búsqueda de recursos: " + (progress.type === "animated" ? "GIF animados" : "imágenes estáticas") +
      " · " + (Number(progress.scanned) || 0) + "/" + (Number(progress.total) || 0) +
      (progress.candidate ? " · " + progress.candidate : "") +
      (progress.stage ? " · Etapa: " + progress.stage : ""));
  }
  if (state.currentVaultName && state.status === "running") {
    lines.push("Servidor en proceso: " + state.currentVaultName + " · " +
      (Number(state.currentVaultIndex) || 0) + "/" + (Number(state.currentVaultCount) || EMOJI_LIBRARY_TARGET_VAULTS));
  }
  if (state.resetProgress && ["resetting", "reset-paused"].includes(state.status)) {
    const progress = state.resetProgress;
    lines.push("Reinicio de emojis: " + (Number(progress.processed) || 0) + "/" + (Number(progress.total) || 0) +
      " · retirados: " + (Number(progress.removed) || 0) + " · ya ausentes: " + (Number(progress.missing) || 0));
  }
  if (state.stopRequestedAt && ["running", "resetting"].includes(state.status)) {
    lines.push("Pausa solicitada; se detendrá al terminar la operación actual.");
  }
  if (status.removedMissing) lines.push("Registros retirados porque Discord ya no contiene esos emojis: " + status.removedMissing + ".");
  if (status.correctedRecords) lines.push("Registros corregidos según el tipo real de Discord: " + status.correctedRecords + ".");
  if (status.missing) lines.push("Faltan " + status.missing + " servidor(es) de reserva.");
  lines.push("", ...status.vaults.map((item, index) =>
    (index + 1) + ". " + (item.name || "No accesible") + " · " + item.id +
    (item.used ? " · En Discord: " + item.used.static + "/" + item.limits.static + " estáticos y " + item.used.animated + "/" + item.limits.animated + " animados" : "") +
    (item.managed ? " · Bixie verificados: " + item.managed.static + "/50 estáticos y " + item.managed.animated + "/50 animados" : item.verified === false ? " · Biblioteca Bixie: sin verificar" : "")
  ));
  return lines.join("\n");
}
async function createLibraryResource(client, options) {
  const name = normalizeEmojiLibraryName(options.name);
  const category = options.category;
  if (!CATEGORY_NAMES[category]) throw new Error("Selecciona una categoría válida.");
  if (library.items[name] && !options.migrate) throw new Error("Ya existe un emoji llamado " + name + ".");
  const asset = options.asset || await fetchEmojiSource(options.imageUrl);
  const guild = options.guild || await chooseVault(client, category, asset.animated);
  if (!options.skipFetch) await guild.emojis.fetch().catch(() => null);
  const contentHash = options.contentHash || createHash("sha256").update(asset.bytes).digest("hex");
  if (Object.values(library.items).some(item => item.contentHash && item.contentHash === contentHash)) {
    throw new Error("Esta imagen ya está guardada en la biblioteca; se omitió para evitar emojis repetidos.");
  }
  const existing = guild.emojis.cache.find(item => String(item.name).toLowerCase() === name.toLowerCase());
  if (existing && existing.id !== options.existingEmoji?.id) throw new Error("El nombre ya está ocupado en el servidor de reserva " + guild.name + ".");
  if (!options.existingEmoji && typeof options.onStage === "function") {
    await options.onStage("Enviando solicitud de creación a Discord");
  }
  const emoji = options.existingEmoji || await guild.emojis.create({
    attachment: toDiscordEmojiImageData(asset.bytes),
    name,
    reason: "Crear emoji de Bixie · " + categoryLabel(category)
  });
  if (typeof options.onStage === "function") await options.onStage("Discord confirmó la creación");
  const discordAnimated = Boolean(emoji.animated);
  if (discordAnimated !== Boolean(asset.animated)) {
    if (!options.existingEmoji) {
      await guild.emojis.delete(emoji.id, "Retirar un emoji cuyo tipo de animación no confirmó Discord").catch(() => {});
    }
    throw new Error("Discord no confirmó el tipo " + (asset.animated ? "animado" : "estático") +
      " para " + name + " en " + guild.name + "; se evitó registrar una clasificación incorrecta.");
  }
  const item = {
    name,
    category,
    emojiId: emoji.id,
    emojiTag: buildGuildEmojiTag(emoji.name || name, emoji.id, discordAnimated),
    vaultGuildId: guild.id,
    storageType: "guild",
    imageUrl: imageUrlForEmoji(emoji.id, discordAnimated),
    sourceFormat: asset.format,
    animated: discordAnimated,
    contentHash,
    source: options.sourceMeta?.source || "manual",
    sourceId: options.sourceMeta?.sourceId || null,
    sourceCreator: options.sourceMeta?.creator || null,
    sourceTitle: options.sourceMeta?.title || null,
    sourceDescription: options.sourceMeta?.description || null,
    sourcePage: options.sourceMeta?.page || null,
    sourceLicense: options.sourceMeta?.license || null,
    sourceImageUrl: options.sourceMeta?.imageUrl || options.imageUrl || null,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  library.items[name] = item;
  if (!options.skipSave) await saveLibrary();
  if (!options.skipGallery) {
    try {
      const published = await publishGuildGallery(guild);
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
  if (guild) await publishGuildGallery(guild).catch(() => {});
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
          attachment: toDiscordEmojiImageData(asset.bytes),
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
    const key = String(item.vaultGuildId);
    if (!groups.has(key)) groups.set(key, { guild });
  }
  for (const { guild } of groups.values()) {
    try {
      await publishGuildGallery(guild);
      result.updated++;
    } catch (error) {
      result.failed.push(guild?.name + ": " + (error?.message || "falló la publicación"));
    }
  }
  await saveLibrary();
  return result;
}
export async function purgeCatalogImportedEmojiLibrary(client) {
  const knownCatalogCandidates = Object.values(library.items)
    .filter(item => item?.sourceId && (item?.sourceTitle || item?.name))
    .map(item => ({ id: String(item.sourceId), sourceId: String(item.sourceId), title: String(item.sourceTitle || item.name) }));
  const targets = getCatalogEmojiRemovalTargets(library.items);
  const result = { removed: 0, alreadyMissing: 0, failed: [], orphanedRemoved: 0 };
  const byGuild = new Map();
  for (const target of targets) {
    if (!byGuild.has(target.vaultGuildId)) byGuild.set(target.vaultGuildId, []);
    byGuild.get(target.vaultGuildId).push(target);
  }

  for (const [guildId, guildTargets] of byGuild) {
    const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
    if (!guild) {
      result.failed.push(guildId + ": Bixie no tiene acceso al servidor.");
      continue;
    }
    const inventory = await guild.emojis.fetch().catch(error => {
      result.failed.push(guild.name + ": no se pudo consultar el inventario: " + (error?.message || error));
      return null;
    });
    if (!inventory) continue;

    for (const target of guildTargets) {
      const emoji = inventory.get(target.emojiId);
      let confirmed = false;
      if (!emoji) {
        result.alreadyMissing++;
        confirmed = true;
      } else {
        try {
          await guild.emojis.delete(target.emojiId, "Retirar emoji del antiguo catálogo importado de Bixie");
          result.removed++;
          confirmed = true;
          await waitForEmojiSeed();
        } catch (error) {
          if (Number(error?.code) === 10014 || Number(error?.status) === 404) {
            result.alreadyMissing++;
            confirmed = true;
          } else {
            result.failed.push(guild.name + "/" + (emoji.name || target.emojiId) + ": " + (error?.message || "no se pudo eliminar"));
          }
        }
      }
      if (confirmed) {
        for (const name of target.names) {
          const current = library.items[name];
          if (String(current?.emojiId || "") === target.emojiId &&
              String(current?.vaultGuildId || "") === guildId) {
            delete library.items[name];
          }
        }
      }
    }
    await saveLibrary();
    await publishGuildGallery(guild).catch(error => {
      result.failed.push("Galería " + guild.name + ": " + (error?.message || "no se pudo actualizar"));
    });
  }

  // Algunas versiones pudieron crear emojis y fallar antes de guardar su ID.
  // Esta comprobación se ejecuta una sola vez por versión y se reintenta si falla.
  const orphanCleanupNeeded =
    Number(library.importState.orphanedAnimatedCleanupVersion) < EMOJI_LIBRARY_ORPHAN_CLEANUP_VERSION ||
    library.importState.orphanedAnimatedCleanupCompleted !== true;
  if (orphanCleanupNeeded) {
    let sourceCatalog = null;
    try {
      sourceCatalog = await fetchEmojiCommunityCatalog();
    } catch (error) {
      result.failed.push("No se pudo consultar el catálogo para verificar emojis antiguos sin registro: " + (error?.message || error));
    }
    if (sourceCatalog) {
      const orphanCandidates = [
        ...knownCatalogCandidates,
        ...sourceCatalog.map(item => ({
          id: String(item?.id || ""),
          sourceId: String(item?.id || ""),
          title: String(item?.title || "")
        })).filter(item => item.sourceId && item.title)
      ];
      const uniqueCandidates = [...new Map(orphanCandidates.filter(item => item.sourceId && item.title)
        .map(item => [String(item.sourceId), item])).values()];
      try {
        const orphanCleanup = await removeOrphanedManagedAnimatedEmojis(client, uniqueCandidates);
        result.orphanedRemoved = Number(orphanCleanup.removed) || 0;
        result.removed += result.orphanedRemoved;
      } catch (error) {
        result.failed.push("No se pudo verificar la retirada de todos los emojis antiguos sin registro: " + (error?.message || error));
      }
    }
  }

  library.importState.autoImportDisabled = true;
  library.importState.status = "paused";
  library.importState.completed = false;
  library.importState.total = Object.keys(library.items).length;
  library.importState.catalogPurgeAt = Date.now();
  library.importState.catalogPurgeResult = {
    removed: result.removed,
    alreadyMissing: result.alreadyMissing,
    orphanedRemoved: result.orphanedRemoved,
    failed: result.failed.length
  };
  library.importState.lastError = result.failed.length
    ? "La biblioteca antigua está desactivada; quedan " + Object.keys(library.items).length + " registros importados pendientes de retirar o verificar."
    : "Biblioteca antigua retirada: se eliminaron todos sus emojis registrados y los elementos sin registro con autoría comprobada. El creador manual /emoji sigue disponible.";
  await saveLibrary();
  console.info("[BIXIE][EMOJI-LIBRARY] Purga total de emojis registrados y huérfanos:", JSON.stringify(result));
  return result;
}

let emojiCatalogSeedRunning = false;
let emojiLibraryResetRunning = false;
let emojiLibraryStopRequested = false;
export const EMOJI_LIBRARY_OPERATION_PACING_MS = 100;
const waitForEmojiSeed = () => new Promise(resolve => setTimeout(resolve, EMOJI_LIBRARY_OPERATION_PACING_MS));
function assertEmojiLibraryNotStopped(taskName) {
  if (!emojiLibraryStopRequested) return;
  const error = new Error("Pausa solicitada por un programador durante " + taskName + ". El estado y el progreso se guardaron; usa resume para continuar.");
  error.code = "BIXIE_EMOJI_PAUSE";
  throw error;
}
async function fetchEmojiCommunityCatalog() {
  const response = await fetch(EMOJI_LIBRARY_SOURCE_API, {
    redirect: "error", signal: AbortSignal.timeout(20000),
    headers: { "user-agent": "Bixie-Emoji-Catalog/1.0" }
  });
  if (!response.ok) throw new Error("Emoji.gg respondió HTTP " + response.status + ".");
  const payload = await response.json();
  if (!Array.isArray(payload)) throw new Error("La API de Emoji.gg no devolvió una lista válida.");
  return payload;
}
async function loadEmojiVaultPool(client) {
  const pool = [];
  for (const guildId of library.vaultGuildIds) {
    assertEmojiLibraryNotStopped("la comprobación de servidores");
    const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
    if (!guild) throw new Error("No puedo acceder al servidor de reserva " + guildId + ". La importación se detuvo para no saltar el orden.");
    const bot = guild.members.me || await guild.members.fetchMe().catch(() => null);
    if (!bot) throw new Error("No pude obtener los permisos de Bixie en " + guild.name + ".");
    if (!bot.permissions.has(PermissionFlagsBits.CreateGuildExpressions)) {
      throw new Error("Falta el permiso Crear expresiones en " + guild.name + ". La importación se detuvo en este servidor.");
    }
    if (!bot.permissions.has(PermissionFlagsBits.ManageChannels)) {
      throw new Error("Falta el permiso Administrar canales para publicar la galería en " + guild.name + ".");
    }
    await guild.channels.fetch().catch(() => null);
    const emojis = await guild.emojis.fetch().catch(() => null);
    if (!emojis) throw new Error("No pude verificar los emojis actuales de " + guild.name + ".");
    if (guild.channels.cache.size >= 480) throw new Error(guild.name + " está cerca del límite de canales y no puede publicar la galería.");
    pool.push({ guild, availability: getEmojiLibraryEmojiAvailability(guild, emojis) });
  }
  return pool;
}
async function removeLegacyUnicodeEmojiSeed(client) {
  if (library.importState.legacyCleanupCompleted) return 0;
  let removed = 0;
  for (const name of LEGACY_UNICODE_EMOJI_NAMES) {
    assertEmojiLibraryNotStopped("la limpieza de emojis antiguos");
    const item = library.items[name];
    if (!item || item.storageType !== "guild" || !item.emojiId || !item.vaultGuildId) {
      delete library.items[name];
      continue;
    }
    const guild = client.guilds.cache.get(item.vaultGuildId) || await client.guilds.fetch(item.vaultGuildId).catch(() => null);
    if (guild) {
      const emoji = await guild.emojis.fetch(item.emojiId).catch(() => null);
      if (emoji) await guild.emojis.delete(item.emojiId, "Retirar la semilla Unicode antigua de Bixie").then(() => removed++).catch(() => {});
    }
    delete library.items[name];
  }
  for (const [key, gallery] of Object.entries(library.galleries || {})) {
    assertEmojiLibraryNotStopped("la limpieza de galerías antiguas");
    const guildId = String(key).split(":")[0];
    const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
    if (guild && gallery?.channelId) {
      const channel = await guild.channels.fetch(gallery.channelId).catch(() => null);
      for (const messageId of gallery.messageIds || []) {
        const message = channel?.messages ? await channel.messages.fetch(messageId).catch(() => null) : null;
        if (message?.author?.id === client.user.id) await message.delete().catch(() => {});
      }
    }
  }
  library.galleries = {};
  library.importState.legacyCleanupCompleted = true;
  await saveLibrary();
  return removed;
}
async function refreshImportedCommunityCatalog(client) {
  if (library.importState.catalogRefreshPerGuild50Completed) return 0;
  const previousItems = listItems().filter(item => String(item.source || "").toLowerCase() === "emoji.gg");
  let removed = 0;
  const failed = [];
  for (const item of previousItems) {
    assertEmojiLibraryNotStopped("la renovación del catálogo anterior");
    const guild = item.vaultGuildId
      ? (client.guilds.cache.get(item.vaultGuildId) || await client.guilds.fetch(item.vaultGuildId).catch(() => null))
      : null;
    if (!guild || !item.emojiId) {
      failed.push(item.name + ": no pude acceder al servidor que almacena el emoji anterior.");
      continue;
    }
    try {
      await guild.emojis.delete(item.emojiId, "Renovar el catálogo anterior de emojis de Bixie");
    } catch (error) {
      if (Number(error?.code) !== 10014 && Number(error?.status) !== 404) {
        failed.push(item.name + ": " + (error?.message || "no se pudo retirar el emoji anterior"));
        continue;
      }
    }
    delete library.items[item.name];
    removed++;
    if (removed % 10 === 0) await saveLibrary();
    await waitForEmojiSeed();
  }
  await saveLibrary();
  if (failed.length) {
    library.importState.catalogRefreshFailures = failed.slice(0, 20);
    await saveLibrary();
    throw new Error("No pude retirar todos los emojis anteriores. " + failed.slice(0, 5).join(" · "));
  }
  library.importState.catalogRefreshPerGuild50Completed = true;
  library.importState.catalogRefreshRemoved = removed;
  library.importState.catalogRefreshAt = Date.now();
  library.importState.catalogRefreshFailures = [];
  await saveLibrary();
  return removed;
}
async function removeOrphanedManagedAnimatedEmojis(client, catalog = []) {
  const state = library.importState;
  const CLEANUP_VERSION = EMOJI_LIBRARY_ORPHAN_CLEANUP_VERSION;
  if (Number(state.orphanedAnimatedCleanupVersion) >= CLEANUP_VERSION &&
      state.orphanedAnimatedCleanupCompleted) {
    return {
      removed: Number(state.orphanedAnimatedRemoved) || 0,
      scanned: Number(state.orphanedAnimatedScanned) || 0,
      alreadyCompleted: true
    };
  }

  const trackedIds = new Set(Object.values(library.items)
    .map(item => String(item.emojiId || ""))
    .filter(Boolean));
  const removedByGuild = new Map();
  let removed = 0;
  let scanned = 0;
  let preservedOtherAuthors = 0;
  let authorLookupFailures = 0;

  state.orphanedAnimatedCleanupStartedAt = state.orphanedAnimatedCleanupStartedAt || Date.now();
  state.orphanedAnimatedCleanupStatus = "running";
  state.orphanedAnimatedCleanupVersion = CLEANUP_VERSION;
  state.orphanedAnimatedCleanupLastError = null;
  state.orphanedAnimatedCleanupFailures = [];
  await saveLibrary();

  try {
    for (const guildId of library.vaultGuildIds) {
      assertEmojiLibraryNotStopped("la búsqueda de emojis antiguos sin registro");
      const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
      if (!guild) throw new Error("No puedo acceder al servidor de reserva " + guildId + " para verificar sus emojis antiguos.");

      let inventory;
      try {
        inventory = await guild.emojis.fetch();
      } catch (error) {
        throw new Error("No pude consultar todos los emojis de " + guild.name + " durante la limpieza de emojis antiguos: " + (error?.message || error));
      }

      const animatedBefore = inventory.size;
      let guildRemoved = 0;
      const attemptedDeletionIds = [];

      for (const emoji of inventory.values()) {
        assertEmojiLibraryNotStopped("la verificación de emojis antiguos");
        if (trackedIds.has(String(emoji.id))) continue;
        const catalogNameMatch = catalog.some(candidate => isEmojiCatalogNameMatch(emoji.name, candidate));
        if (!catalogNameMatch) continue;
        scanned++;

        // A matching Emoji.gg catalogue name and Bixie's own creator ID are
        // both required. This leaves custom GIFs from other features/users alone.
        let author = emoji.author || emoji.user || null;
        if (!author?.id && typeof emoji.fetchAuthor === "function") {
          author = await emoji.fetchAuthor().catch(error => {
            authorLookupFailures++;
            console.warn("[BIXIE][EMOJI-LIBRARY] No se pudo verificar el autor del emoji:", guild.name, emoji.name, error?.message || error);
            return null;
          });
        }
        if (!author?.id) authorLookupFailures++;
        if (!isBixieAuthoredCatalogEmoji({ id: emoji.id, animated: emoji.animated, author }, client.user.id, trackedIds, catalogNameMatch)) {
          preservedOtherAuthors++;
          continue;
        }

        try {
          await guild.emojis.delete(emoji.id, "Retirar emoji antiguo de catálogo creado por Bixie");
          attemptedDeletionIds.push(String(emoji.id));
          trackedIds.add(String(emoji.id));
          removed++;
          guildRemoved++;
          state.orphanedAnimatedRemoved = removed;
          state.orphanedAnimatedScanned = scanned;
          state.orphanedAnimatedCleanupLastGuildId = guildId;
          state.orphanedAnimatedCleanupLastEmojiId = String(emoji.id);
          state.lastActivityAt = Date.now();
          if (removed % 10 === 0) await saveLibrary();
          await waitForEmojiSeed();
        } catch (error) {
          const message = guild.name + "/" + emoji.name + ": " + (error?.message || "no se pudo retirar");
          state.orphanedAnimatedCleanupFailures = [
            ...(Array.isArray(state.orphanedAnimatedCleanupFailures) ? state.orphanedAnimatedCleanupFailures : []),
            message
          ].slice(-50);
          console.error("[BIXIE][EMOJI-LIBRARY] No se pudo retirar un emoji huérfano:", message);
        }
      }

      const verifiedInventory = await guild.emojis.fetch();
      const stillPresent = attemptedDeletionIds.filter(id => verifiedInventory.has(id));
      if (stillPresent.length) {
        const detail = stillPresent.slice(0, 5).join(", ");
        throw new Error("Discord todavía devuelve " + stillPresent.length + " emojis que Bixie intentó retirar de " + guild.name + ": " + detail);
      }

      const animatedAfter = verifiedInventory.size;
      state.orphanedAnimatedScanned = scanned;
      state.orphanedAnimatedRemoved = removed;
      state.orphanedAnimatedCleanupLastGuildId = guildId;
      state.orphanedAnimatedCleanupProgress = {
        guildId,
        guildName: guild.name,
        emojiCountBefore: animatedBefore,
        removed: guildRemoved,
        emojiCountAfter: animatedAfter,
        verifiedAt: Date.now()
      };
      await saveLibrary();
      console.info("[BIXIE][EMOJI-LIBRARY] Limpieza de emojis importados verificada · " + guild.name +
        " · emojis antes: " + animatedBefore +
        " · retirados de Bixie: " + guildRemoved +
        " · emojis después: " + animatedAfter);
    }

    state.orphanedAnimatedCleanupCompleted = true;
    state.orphanedAnimatedCleanupVersion = CLEANUP_VERSION;
    state.orphanedAnimatedCleanupStatus = "completed";
    state.orphanedAnimatedCleanupAt = Date.now();
    state.orphanedAnimatedCleanupLastError = null;
    await saveLibrary();
    console.info("[BIXIE][EMOJI-LIBRARY] Limpieza de emojis huérfanos finalizada:", JSON.stringify({
      removed, scanned, preservedOtherAuthors, authorLookupFailures,
      cleanupVersion: CLEANUP_VERSION
    }));
    return { removed, scanned, preservedOtherAuthors, authorLookupFailures, alreadyCompleted: false };
  } catch (error) {
    state.orphanedAnimatedCleanupStatus = "paused";
    state.orphanedAnimatedCleanupLastError = String(error?.message || error).slice(0, 1000);
    state.orphanedAnimatedScanned = scanned;
    state.orphanedAnimatedRemoved = removed;
    state.lastActivityAt = Date.now();
    await saveLibrary().catch(() => {});
    throw error;
  }
}
async function removeUnsafeCatalogItems(client, sourceCatalog = []) {
  const sourceById = new Map((sourceCatalog || []).map(item => [String(item?.id || ""), item]));
  const removed = [], failed = [];
  for (const [name, stored] of Object.entries(library.items)) {
    assertEmojiLibraryNotStopped("la revisión de contenido");
    const source = sourceById.get(String(stored.sourceId || ""));
    const probe = {
      ...stored,
      sourceTitle: stored.sourceTitle || source?.title || "",
      sourceDescription: stored.sourceDescription || source?.description || ""
    };
    if (!isBlockedEmojiCatalogItem(probe)) continue;
    const guild = stored.vaultGuildId
      ? (client.guilds.cache.get(stored.vaultGuildId) || await client.guilds.fetch(stored.vaultGuildId).catch(() => null))
      : null;
    if (guild && stored.emojiId) {
      try {
        await guild.emojis.delete(stored.emojiId, "Retirar emoji no apto o violento de la biblioteca de Bixie");
      } catch (error) {
        failed.push(name + ": " + (error?.message || "no se pudo retirar de Discord"));
        continue;
      }
    }
    delete library.items[name];
    removed.push(name);
  }
  if (removed.length) await saveLibrary();
  return { removed, failed };
}
async function publishAllGuildGalleries(client) {
  const guildIds = [...new Set(Object.values(library.items).map(item => item.vaultGuildId).filter(Boolean))];
  const failed = [];
  for (const guildId of guildIds) {
    const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
    if (guild) {
      try { await publishGuildGallery(guild); }
      catch (error) { failed.push("Galería " + guild.name + ": " + (error?.message || "error")); }
    }
  }
  return failed;
}
export function getEmojiCatalogProgress() {
  const items = Object.values(library.items);
  const vaults = library.vaultGuildIds.map((guildId, index) => {
    const counts = getEmojiLibraryGuildCounts(items, guildId);
    return { index: index + 1, guildId, ...counts, complete: counts.static >= 50 && counts.animated >= 50 };
  });
  return {
    status: library.importState.status || (library.importState.completed ? "completed" : "idle"),
    completed: Boolean(library.importState.completed),
    target: EMOJI_LIBRARY_TARGET_ITEMS,
    total: items.length,
    animated: items.filter(item => Boolean(item.animated)).length,
    static: items.filter(item => !item.animated).length,
    vaults,
    currentVaultId: library.importState.currentVaultId || null,
    lastRunAt: library.importState.lastRunAt || null,
    lastSourceId: library.importState.lastSourceId || null,
    lastError: library.importState.lastError || null
  };
}
async function runEmojiCatalogSeed(client) {
  const summary = {
    target: library.vaultGuildIds.length * 100, perGuild: { ...EMOJI_LIBRARY_PER_GUILD_TARGET },
    created: 0, recovered: 0, removedUnsafe: 0, removedOldCatalog: 0,
    duplicateImages: 0, skipped: 0, failed: [], animated: 0, static: 0, guilds: []
  };
  const state = library.importState;
  state.status = "running";
  state.completed = false;
  state.lastRunAt = Date.now();
  state.lastError = null;
  state.target = EMOJI_LIBRARY_TARGET_ITEMS;
  state.currentVaultId = null;
  await saveLibrary();
  try {
    assertEmojiLibraryNotStopped("el inicio de la importación");
    const sourceCatalog = await fetchEmojiCommunityCatalog();
    const catalog = buildEmojiCatalogQueue(sourceCatalog);
    const catalogByType = splitEmojiCatalogByAnimation(catalog);
    const sourceStatic = catalogByType.static.length;
    const sourceAnimated = catalogByType.animated.length;
    state.catalogReceived = sourceCatalog.length;
    state.catalogAccepted = catalog.length;
    state.catalogStatic = sourceStatic;
    state.catalogAnimated = sourceAnimated;
    state.catalogCheckedAt = Date.now();
    console.info("[BIXIE][EMOJI-LIBRARY] Catálogo recibido y filtrado:", JSON.stringify({
      received: sourceCatalog.length,
      accepted: catalog.length,
      staticCandidates: sourceStatic,
      animatedCandidates: sourceAnimated
    }));
    if (library.vaultGuildIds.length < EMOJI_LIBRARY_TARGET_VAULTS) {
      throw new Error("La biblioteca necesita " + EMOJI_LIBRARY_TARGET_VAULTS + " servidores de reserva; actualmente hay " +
        library.vaultGuildIds.length + ". No se retirará ni importará ningún emoji hasta completar la configuración.");
    }
    const requiredPerType = EMOJI_LIBRARY_TARGET_VAULTS * EMOJI_LIBRARY_PER_GUILD_TARGET.static;
    if (catalog.length < requiredPerType * 2 || sourceStatic < requiredPerType || sourceAnimated < requiredPerType) {
      throw new Error("El catálogo de emoji.gg no aporta recursos suficientes para completar los diez servidores: " +
        catalog.length + " aceptados (" + sourceStatic + " estáticos y " + sourceAnimated +
        " animados); se necesitan al menos " + requiredPerType + " de cada tipo. No se eliminará la colección anterior.");
    }
    summary.catalogCandidates = catalog.length;
    summary.catalogStaticCandidates = sourceStatic;
    summary.catalogAnimatedCandidates = sourceAnimated;

    // Check every reserve server before touching the current collection.
    const initialVaultPool = await loadEmojiVaultPool(client);
    console.info("[BIXIE][EMOJI-LIBRARY] Servidores de reserva comprobados antes de la limpieza:",
      initialVaultPool.map(vault => ({ name: vault.guild.name, static: vault.availability.remaining.static, animated: vault.availability.remaining.animated }))
    );
    summary.removedLegacy = await removeLegacyUnicodeEmojiSeed(client);
    summary.removedOldCatalog = await refreshImportedCommunityCatalog(client);
    const cleanup = await removeUnsafeCatalogItems(client, sourceCatalog);
    summary.removedUnsafe = cleanup.removed.length;
    summary.failed.push(...cleanup.failed);
    const orphanedAnimatedCleanup = await removeOrphanedManagedAnimatedEmojis(client, catalog);
    summary.removedOrphanedAnimated = orphanedAnimatedCleanup.removed;
    summary.orphanedAnimatedScanned = orphanedAnimatedCleanup.scanned;
    summary.preservedOtherAuthors = orphanedAnimatedCleanup.preservedOtherAuthors || 0;
    const vaultPool = await loadEmojiVaultPool(client);
    if (!vaultPool.length) throw new Error("No hay servidores de reserva configurados con permisos para crear emojis.");
    for (const vault of vaultPool) {
      const managed = getVerifiedEmojiLibraryGuildCounts(Object.values(library.items), vault.guild.id, vault.guild.emojis.cache);
      for (const type of ["static", "animated"]) {
        const needed = Math.max(0, EMOJI_LIBRARY_PER_GUILD_TARGET[type] - managed[type]);
        if (vault.availability.remaining[type] < needed) {
          throw new Error(vault.guild.name + " no tiene cupos suficientes para completar la biblioteca: faltan " +
            needed + " espacios " + (type === "static" ? "estáticos" : "animados") +
            " y sólo quedan " + vault.availability.remaining[type] + ". Se conservarán los emojis restantes.");
        }
      }
    }
    const poolByType = { static: [], animated: [] };
    const hashes = new Set(Object.values(library.items).map(item => item.contentHash).filter(Boolean));
    const sourceIds = new Set(Object.values(library.items).map(item => String(item.sourceId || "")).filter(Boolean));
    const usedNames = new Set(Object.keys(library.items));
    const cursors = { static: 0, animated: 0 };
    let fetchedAssets = 0;
    const updateCatalogStage = async stage => {
      state.catalogScanProgress = {
        ...state.catalogScanProgress,
        stage,
        updatedAt: Date.now()
      };
      state.lastActivityAt = Date.now();
      await saveLibrary();
    };

    async function nextAsset(type) {
      const candidates = catalogByType[type] || [];
      while (!poolByType[type].length && cursors[type] < candidates.length) {
        assertEmojiLibraryNotStopped("la descarga del catálogo");
        const candidate = candidates[cursors[type]++];
        const scanned = cursors[type];
        state.catalogScanProgress = {
          type,
          scanned,
          total: candidates.length,
          candidate: String(candidate.title || candidate.slug || candidate.sourceId || "").slice(0, 100),
          stage: "Preparando recurso",
          updatedAt: Date.now()
        };
        state.lastActivityAt = Date.now();
        if (scanned === 1 || scanned % 25 === 0) {
          console.info("[BIXIE][EMOJI-LIBRARY] Exploración de recursos " +
            (type === "animated" ? "animados" : "estáticos") + ": " + scanned + "/" + candidates.length +
            " · " + state.catalogScanProgress.candidate);
          await saveLibrary();
        }
        if (sourceIds.has(candidate.sourceId)) { summary.skipped++; continue; }
        let asset;
        try {
          asset = await fetchEmojiSource(candidate.image, { onStage: updateCatalogStage });
          state.catalogScanProgress = {
            ...state.catalogScanProgress,
            stage: "Recurso listo para importar",
            updatedAt: Date.now()
          };
          await saveLibrary();
          assertEmojiLibraryNotStopped("la descarga del catálogo");
        }
        catch (error) {
          if (error?.code === "BIXIE_EMOJI_PAUSE" || error?.code === "BIXIE_EMOJI_DNS_TIMEOUT") throw error;
          const failure = candidate.title + ": " + (error?.message || "imagen no válida");
          summary.failed.push(failure);
          if (summary.failed.length <= 12 || summary.failed.length % 25 === 0) {
            console.warn("[BIXIE][EMOJI-LIBRARY] No se pudo descargar un recurso del catálogo:", failure);
          }
          continue;
        }
        if (Boolean(asset.animated) !== (type === "animated")) {
          const failure = candidate.title + ": el archivo descargado no coincide con el tipo " +
            (type === "animated" ? "animado" : "estático") + " anunciado por el catálogo.";
          summary.failed.push(failure);
          if (summary.failed.length <= 12 || summary.failed.length % 25 === 0) {
            console.warn("[BIXIE][EMOJI-LIBRARY] Tipo de archivo inesperado:", failure);
          }
          continue;
        }
        const contentHash = createHash("sha256").update(asset.bytes).digest("hex");
        if (hashes.has(contentHash)) { summary.duplicateImages++; continue; }
        poolByType[type].push({ candidate, asset, contentHash });
        fetchedAssets++;
      }
      return poolByType[type].shift() || null;
    }

    for (let vaultIndex = 0; vaultIndex < vaultPool.length; vaultIndex++) {
      assertEmojiLibraryNotStopped("la importación");
      const vault = vaultPool[vaultIndex];
      const guild = vault.guild;
      state.currentVaultId = guild.id;
      state.currentVaultName = guild.name;
      state.currentVaultIndex = vaultIndex + 1;
      state.currentVaultCount = vaultPool.length;
      state.currentVaultStatus = "running";
      const startingEmojis = await guild.emojis.fetch();
      const startingReconciliation = reconcileEmojiLibraryGuild(guild, startingEmojis);
      if (startingReconciliation.removed || startingReconciliation.corrected) await saveLibrary();
      vault.availability = getEmojiLibraryEmojiAvailability(guild, startingEmojis);
      let managed = startingReconciliation.counts;
      const serverSummary = {
        index: vaultIndex + 1, guildId: guild.id, guildName: guild.name,
        before: { static: managed.static, animated: managed.animated },
        created: { static: 0, animated: 0 },
        recovered: { static: 0, animated: 0 },
        verified: { static: 0, animated: 0 },
        status: "running"
      };
      state.vaultProgress = state.vaultProgress && typeof state.vaultProgress === "object" ? state.vaultProgress : {};
      state.vaultProgress[guild.id] = { ...serverSummary, updatedAt: Date.now() };
      await saveLibrary();

      for (const type of ["static", "animated"]) {
        while (managed[type] < EMOJI_LIBRARY_PER_GUILD_TARGET[type]) {
          assertEmojiLibraryNotStopped("la importación");
          if (vault.availability.remaining[type] <= 0) {
            throw new Error(guild.name + " se quedó sin cupos " + (type === "static" ? "estáticos" : "animados") +
              ". Bixie lleva " + managed[type] + "/" + EMOJI_LIBRARY_PER_GUILD_TARGET[type] + " en este servidor. Libera un espacio y ejecuta resume.");
          }
          const entry = await nextAsset(type);
          assertEmojiLibraryNotStopped("la importación");
          if (!entry) {
            const scanned = cursors[type];
            const available = (catalogByType[type] || []).length;
            throw new Error("El catálogo de origen se agotó para recursos " +
              (type === "animated" ? "animados" : "estáticos") + " antes de completar " + guild.name + ": " +
              scanned + "/" + available + " candidatos inspeccionados; el servidor quedó en " +
              managed.static + "/50 estáticos y " + managed.animated + "/50 animados. La importación quedó pausada.");
          }
          const { candidate, asset, contentHash } = entry;
          let name = normalizeEmojiCatalogName(candidate.title, candidate.sourceId, usedNames);
          let orphan = guild.emojis.cache.find(emoji =>
            Boolean(emoji.animated) === Boolean(asset.animated) &&
            isEmojiCatalogNameMatch(emoji.name, candidate)
          ) || null;
          if (orphan) {
            try {
              await updateCatalogStage("Verificando si el emoji ya existe en Discord");
              const orphanAsset = await fetchEmojiSource(imageUrlForEmoji(orphan.id, Boolean(orphan.animated)));
              const orphanHash = createHash("sha256").update(orphanAsset.bytes).digest("hex");
              if (orphanHash !== contentHash || Boolean(orphan.animated) !== Boolean(asset.animated)) orphan = null;
            } catch { orphan = null; }
          }
          if (!orphan && guild.emojis.cache.some(emoji => emoji.name.toLowerCase() === name.toLowerCase())) {
            usedNames.delete(name);
            name = normalizeEmojiCatalogName(candidate.title + "_" + candidate.sourceId.slice(-5), candidate.sourceId, usedNames);
          }
          try {
            const result = await createLibraryResource(client, {
              name, category: candidate.category, imageUrl: candidate.image,
              asset, contentHash, guild, existingEmoji: orphan,
              skipFetch: true, skipSave: true, skipGallery: true,
              sourceMeta: {
                source: "emoji.gg", sourceId: candidate.sourceId,
                creator: candidate.submitted_by || null, title: candidate.title,
                description: candidate.description || null, page: "https://emoji.gg",
                license: candidate.license ?? null, imageUrl: candidate.image
              },
              onStage: updateCatalogStage
            });
            const stored = result.item;
            if (!stored?.emojiId || String(stored.vaultGuildId) !== String(guild.id)) {
              throw new Error("Discord no confirmó el ID del emoji creado en " + guild.name + ".");
            }
            sourceIds.add(candidate.sourceId);
            hashes.add(contentHash);
            managed = getVerifiedEmojiLibraryGuildCounts(Object.values(library.items), guild.id, guild.emojis.cache);
            if (orphan) serverSummary.recovered[type]++;
            else {
              vault.availability.remaining[type]--;
              vault.availability.counts[type]++;
              serverSummary.created[type]++;
              summary.created++;
              summary[type]++;
            }
            state.lastSourceId = candidate.sourceId;
            state.lastSourceTitle = candidate.title;
            state.total = Object.keys(library.items).length;
            state.updatedAt = Date.now();
            state.lastActivityAt = Date.now();
            serverSummary.verified[type] = managed[type];
            state.vaultProgress[guild.id] = { ...serverSummary, updatedAt: Date.now() };
            const confirmedTotal = summary.created + summary.recovered;
            if (confirmedTotal === 1 || confirmedTotal % 10 === 0) {
              await updateCatalogStage("Emoji guardado y verificado en Discord");
              await saveLibrary();
              console.info("[BIXIE][EMOJI-LIBRARY] " + guild.name + " · " + managed.static + "/50 estáticos · " + managed.animated + "/50 animados · ID confirmado: " + stored.emojiId);
            }
            await waitForEmojiSeed();
            assertEmojiLibraryNotStopped("la importación");
          } catch (error) {
            usedNames.delete(name);
            if (error?.code === "BIXIE_EMOJI_PAUSE") throw error;
            const failure = guild.name + "/" + name + ": " + (error?.message || "Discord no pudo crear el emoji");
            summary.failed.push(failure);
            if (summary.failed.length <= 12 || summary.failed.length % 25 === 0) {
              console.warn("[BIXIE][EMOJI-LIBRARY] Discord no pudo crear el recurso:", failure);
            }
            if (String(error?.message || "").includes("429") || Number(error?.code) === 429) throw error;
          }
        }
      }

      await saveLibrary();
      const freshEmojis = await guild.emojis.fetch();
      const finalReconciliation = reconcileEmojiLibraryGuild(guild, freshEmojis);
      if (finalReconciliation.removed) {
        summary.failed.push(...Array.from({ length: finalReconciliation.removed }, () =>
          guild.name + ": se retiró un registro cuyo ID no existe en Discord."
        ));
      }
      managed = finalReconciliation.counts;
      serverSummary.verified = { static: managed.static, animated: managed.animated };
      serverSummary.status = managed.static >= 50 && managed.animated >= 50 ? "completed" : "paused";
      state.vaultProgress[guild.id] = { ...serverSummary, verifiedAt: Date.now(), updatedAt: Date.now() };
      await saveLibrary();

      const verifiedStatic = managed.static;
      const verifiedAnimated = managed.animated;
      if (verifiedStatic < 50 || verifiedAnimated < 50) {
        throw new Error("Verificación final fallida en " + guild.name + ": " +
          verifiedStatic + "/50 estáticos y " + verifiedAnimated + "/50 animados. No pasaré al siguiente servidor.");
      }
      const gallery = await publishGuildGallery(guild);
      if (!gallery.channel) throw new Error("La galería de " + guild.name + " no pudo publicarse.");
      summary.guilds.push({ guildId: guild.id, guildName: guild.name, static: verifiedStatic, animated: verifiedAnimated, galleryChannelId: gallery.channel.id });
      state.lastCompletedVaultId = guild.id;
      state.currentVaultStatus = "completed";
      state.total = Object.keys(library.items).length;
      await saveLibrary();
      console.info("[BIXIE][EMOJI-LIBRARY] SERVIDOR COMPLETADO: " + guild.name + " · 50/50 estáticos · 50/50 animados · " + verifiedStatic + verifiedAnimated);
    }

    summary.galleryFailures = await publishAllGuildGalleries(client);
    summary.total = Object.keys(library.items).length;
    summary.verifiedTotal = summary.guilds.reduce((sum, item) => sum + item.static + item.animated, 0);
    summary.capacityRemaining = Math.max(0, EMOJI_LIBRARY_TARGET_ITEMS - summary.verifiedTotal);
    summary.catalogCandidates = catalog.length;
    summary.assetsFetched = fetchedAssets;
    summary.vaultsUsed = summary.guilds.length;
    const allVaultsConfigured = library.vaultGuildIds.length >= EMOJI_LIBRARY_TARGET_VAULTS && vaultPool.length >= EMOJI_LIBRARY_TARGET_VAULTS;
    const allVaultsComplete = summary.guilds.length >= EMOJI_LIBRARY_TARGET_VAULTS;
    state.total = summary.total;
    state.verifiedTotal = summary.verifiedTotal;
    state.status = allVaultsConfigured && allVaultsComplete ? "completed" : "paused";
    state.completed = allVaultsConfigured && allVaultsComplete;
    state.currentVaultId = null;
    state.currentVaultStatus = state.completed ? "completed" : "paused";
    state.finishedAt = Date.now();
    state.lastError = state.completed ? null :
      "Se completaron " + summary.guilds.length + "/" + EMOJI_LIBRARY_TARGET_VAULTS + " servidores. Configura los diez servidores y vuelve a ejecutar resume.";
    if (summary.failed.length) state.lastError = summary.failed.slice(0, 8).join(" · ");
    await saveLibrary();
    console.info("[BIXIE][EMOJI-LIBRARY] Importación secuencial verificada:", JSON.stringify(summary));
    return summary;
  } catch (error) {
    state.status = "paused";
    state.completed = false;
    state.currentVaultStatus = "paused";
    const primaryError = error?.code === "BIXIE_EMOJI_PAUSE"
      ? "Importación pausada por un programador. El progreso está guardado; ejecuta resume cuando quieras continuar."
      : String(error?.message || error || "Error desconocido");
    const failureDetails = summary.failed.slice(0, 8).join(" · ");
    state.lastError = [primaryError, failureDetails].filter(Boolean).join(" | ").slice(0, 1000);
    state.lastFailedAt = Date.now();
    console.error("[BIXIE][EMOJI-LIBRARY] Importación pausada; resumen de diagnóstico:", JSON.stringify({
      created: summary.created,
      recovered: summary.recovered,
      static: summary.static,
      animated: summary.animated,
      catalogCandidates: summary.catalogCandidates || 0,
      catalogStaticCandidates: summary.catalogStaticCandidates || 0,
      catalogAnimatedCandidates: summary.catalogAnimatedCandidates || 0,
      assetsScanned: { ...cursors },
      catalogScanProgress: state.catalogScanProgress || null,
      removedOrphanedAnimated: summary.removedOrphanedAnimated || 0,
      failedCount: summary.failed.length,
      failed: summary.failed.slice(0, 20),
      error: primaryError
    }));
    state.total = Object.keys(library.items).length;
    await saveLibrary().catch(saveError => console.error("[BIXIE][EMOJI-LIBRARY] No se pudo guardar el estado de reanudación:", saveError?.message || saveError));
    throw error;
  }
}

function isLegacyEmojiCatalogueItem(item) {
  const source = String(item?.source || "").trim().toLowerCase();
  return source === "emoji.gg" || source === "bixie-curated" || source === "bixie-emoji-v2";
}
function isUnknownEmojiDeleteError(error) {
  return Number(error?.code) === 10014 || Number(error?.status) === 404;
}
async function purgeCoreEmojiInventory(client, coreGuild) {
  const state = library.importState;
  if (state.corePurgeCompleted === true && String(state.corePurgeGuildId) === String(coreGuild.id)) {
    return { skipped: true, removed: Number(state.corePurgeRemoved) || 0 };
  }
  const bot = coreGuild.members.me || await coreGuild.members.fetchMe().catch(() => null);
  if (!bot?.permissions?.has(PermissionFlagsBits.ManageGuildExpressions)) {
    throw new Error("Bixie necesita el permiso Administrar expresiones en Core para retirar todos sus emojis.");
  }
  state.corePurgeStatus = "running";
  state.corePurgeGuildId = coreGuild.id;
  state.corePurgeStartedAt = state.corePurgeStartedAt || Date.now();
  state.corePurgeLastError = null;
  await saveLibrary();
  let removed = Number(state.corePurgeRemoved) || 0;
  const inventory = await coreGuild.emojis.fetch();
  for (const emoji of inventory.values()) {
    assertEmojiLibraryNotStopped("la limpieza total de Core");
    try {
      await coreGuild.emojis.delete(emoji.id, "Renovación del catálogo de emojis de Bixie en Core");
      removed++;
    } catch (error) {
      if (!isUnknownEmojiDeleteError(error)) {
        state.corePurgeRemoved = removed;
        state.corePurgeLastError = String(error?.message || error).slice(0, 500);
        await saveLibrary();
        throw new Error("No se pudo borrar " + (emoji.name || emoji.id) + " de Core: " + (error?.message || error));
      }
    }
    state.corePurgeRemoved = removed;
    state.corePurgeLastEmojiId = String(emoji.id);
    state.lastActivityAt = Date.now();
    if (removed % 10 === 0) await saveLibrary();
    await waitForEmojiSeed();
  }
  const verified = await coreGuild.emojis.fetch();
  if (verified.size !== 0) {
    throw new Error("Discord todavía devuelve " + verified.size + " emojis en Core. La limpieza no se marcará como terminada.");
  }
  for (const [name, item] of Object.entries(library.items)) {
    if (String(item?.vaultGuildId || "") === String(coreGuild.id)) delete library.items[name];
  }
  state.corePurgeCompleted = true;
  state.corePurgeStatus = "completed";
  state.corePurgeCompletedAt = Date.now();
  state.corePurgeRemoved = removed;
  state.total = Object.keys(library.items).length;
  await saveLibrary();
  await publishGuildGallery(coreGuild).catch(error => {
    console.warn("[BIXIE][EMOJI-LIBRARY] No se pudo limpiar la galería anterior de Core:", error?.message || error);
  });
  console.info("[BIXIE][EMOJI-LIBRARY] Limpieza total de Core verificada:", JSON.stringify({
    guildId: coreGuild.id, removed, remaining: verified.size
  }));
  return { skipped: false, removed };
}
async function removePreviousEmojiCatalogue(client, guildPool, coreGuildId) {
  const oldItems = Object.entries(library.items).filter(([, item]) => isLegacyEmojiCatalogueItem(item));
  const guildById = new Map(guildPool.map(entry => [String(entry.guild.id), entry.guild]));
  const failures = [];
  let removed = 0;
  for (const [name, item] of oldItems) {
    assertEmojiLibraryNotStopped("la sustitución del catálogo anterior");
    const guildId = String(item?.vaultGuildId || "");
    if (guildId === String(coreGuildId)) {
      delete library.items[name];
      removed++;
      continue;
    }
    const guild = guildById.get(guildId);
    if (!guild || !item?.emojiId) {
      failures.push(name + ": no pude localizar el servidor o el ID anterior.");
      continue;
    }
    const emoji = guild.emojis.cache.get(String(item.emojiId));
    if (emoji) {
      try {
        await guild.emojis.delete(String(item.emojiId), "Sustituir el catálogo anterior de Bixie");
      } catch (error) {
        if (!isUnknownEmojiDeleteError(error)) {
          failures.push(guild.name + "/" + name + ": " + (error?.message || "no se pudo borrar"));
          continue;
        }
      }
    }
    delete library.items[name];
    removed++;
    stateLastCleanupCheckpoint();
    if (removed % 10 === 0) await saveLibrary();
    await waitForEmojiSeed();
  }
  if (failures.length) {
    library.importState.catalogReplacementFailures = failures.slice(0, 30);
    await saveLibrary();
    throw new Error("No se pudieron retirar todos los emojis del catálogo anterior: " + failures.slice(0, 5).join(" · "));
  }
  library.importState.catalogReplacementFailures = [];
  library.importState.catalogReplacementRemoved = removed;
  await saveLibrary();
  return removed;
}
function stateLastCleanupCheckpoint() {
  library.importState.catalogReplacementLastActivityAt = Date.now();
  library.importState.total = Object.keys(library.items).length;
}
async function awaitEmojiCreationWithoutBlockingOtherGuilds(promise, guild, name) {
  // Never abandon or retry an unresolved create request; it may still be queued in discord.js.
  let timer = null;
  const settled = promise.then(
    value => ({ kind: "settled", value }),
    error => ({ kind: "settled", error })
  );
  const slow = new Promise(resolve => {
    timer = setTimeout(() => resolve({ kind: "slow" }), EMOJI_LIBRARY_SLOW_REQUEST_THRESHOLD_MS);
  });
  const first = await Promise.race([settled, slow]);
  if (timer) clearTimeout(timer);
  if (first.kind === "slow") {
    const state = library.importState;
    state.slowRequests = Array.isArray(state.slowRequests) ? state.slowRequests : [];
    const slowEntry = {
      guildId: guild.id, guildName: guild.name, emojiName: name,
      thresholdMs: EMOJI_LIBRARY_SLOW_REQUEST_THRESHOLD_MS, detectedAt: Date.now(),
      status: "still-pending"
    };
    state.slowRequests.push(slowEntry);
    state.slowRequests = state.slowRequests.slice(-50);
    state.lastActivityAt = Date.now();
    await saveLibrary();
    console.warn("[BIXIE][EMOJI-LIBRARY][SLOW] Discord tarda en confirmar el emoji; esta cola espera sin repetir el POST y las otras colas siguen trabajando.", JSON.stringify({
      guildId: guild.id, guildName: guild.name, name,
      thresholdMs: EMOJI_LIBRARY_SLOW_REQUEST_THRESHOLD_MS
    }));
    try {
      const value = await promise;
      slowEntry.status = "confirmed";
      slowEntry.completedAt = Date.now();
      await saveLibrary();
      return value;
    } catch (error) {
      slowEntry.status = "failed";
      slowEntry.completedAt = Date.now();
      slowEntry.error = String(error?.message || error).slice(0, 300);
      await saveLibrary().catch(() => {});
      throw error;
    }
  }
  if (first.error) throw first.error;
  return first.value;
}
async function runManualEmojiCatalogDistribution(client) {
  const state = library.importState;
  const summary = {
    target: EMOJI_LIBRARY_TARGET_ITEMS, targetPerGuild: { ...EMOJI_LIBRARY_PER_GUILD_TARGET },
    created: 0, static: 0, animated: 0, removedOld: 0, removedCore: 0,
    candidates: 0, categories: {}, failed: [], guilds: [], slowRequests: []
  };
  state.status = "running";
  state.completed = false;
  state.lastRunAt = Date.now();
  state.lastError = null;
  state.target = EMOJI_LIBRARY_TARGET_ITEMS;
  state.lastActivityAt = Date.now();
  await saveLibrary();

  try {
    assertEmojiLibraryNotStopped("la preparación del catálogo");
    const [sourceCatalog, characterAsset, babyfurResults] = await Promise.all([
      fetchEmojiCommunityCatalog(),
      fetchEmojiSource(EMOJI_LIBRARY_CHARACTER_SOURCE),
      Promise.allSettled(EMOJI_LIBRARY_BABYFUR_CURATED_SOURCES.map(async source => {
        const asset = await fetchEmojiSource(source.image);
        if (asset.animated !== source.animated) {
          throw new Error("El formato descargado no coincide con el tipo esperado.");
        }
        return { ...source, category: "babyfur", asset, curated: true };
      }))
    ]);
    const catalog = buildEmojiCatalogQueue(sourceCatalog);
    const characterCandidate = {
      id: "1585361690264998018",
      sourceId: "character-1585361690264998018",
      title: "Bixie Character",
      image: EMOJI_LIBRARY_CHARACTER_SOURCE,
      category: "character",
      animated: Boolean(characterAsset.animated),
      asset: characterAsset,
      curated: true,
      page: "https://discord.com",
      license: "Discord emoji asset"
    };
    catalog.push(characterCandidate);
    const babyfurCurated = babyfurResults
      .filter(result => result.status === "fulfilled")
      .map(result => result.value);
    const babyfurRejected = babyfurResults
      .map((result, index) => result.status === "rejected"
        ? EMOJI_LIBRARY_BABYFUR_CURATED_SOURCES[index].title + ": " + String(result.reason?.message || result.reason)
        : null)
      .filter(Boolean);
    if (babyfurRejected.length) {
      console.warn("[BIXIE][EMOJI-LIBRARY] Algunos recursos baby-animal curados no están disponibles:", JSON.stringify(babyfurRejected));
    }
    catalog.push(...babyfurCurated);
    const catalogByType = splitEmojiCatalogByAnimation(catalog);
    const categoryCounts = Object.fromEntries(EMOJI_LIBRARY_CATEGORIES.map(category => [category.value, 0]));
    for (const item of catalog) if (categoryCounts[item.category] !== undefined) categoryCounts[item.category]++;
    summary.categories = categoryCounts;
    summary.candidates = catalog.length;
    state.catalogReceived = sourceCatalog.length;
    state.catalogAccepted = catalog.length;
    state.catalogStatic = catalogByType.static.length;
    state.catalogAnimated = catalogByType.animated.length;
    state.catalogCheckedAt = Date.now();
    state.catalogCategories = categoryCounts;
    await saveLibrary();

    if (library.vaultGuildIds.length !== EMOJI_LIBRARY_TARGET_VAULTS) {
      throw new Error("La distribución necesita exactamente diez servidores configurados.");
    }
    const vaultPool = await loadEmojiVaultPool(client);
    if (vaultPool.length !== EMOJI_LIBRARY_TARGET_VAULTS) {
      throw new Error("Bixie no pudo verificar los diez servidores. No se borró ningún emoji.");
    }
    const coreMatches = vaultPool.filter(entry => String(entry.guild.name || "").trim().toLowerCase() === "core");
    if (coreMatches.length !== 1) {
      throw new Error("Debe existir exactamente un servidor llamado Core entre los diez servidores configurados. Se detuvo la operación sin borrar emojis.");
    }
    const coreGuild = coreMatches[0].guild;
    const corePurgeAlreadyDone = state.corePurgeCompleted === true &&
      String(state.corePurgeGuildId || "") === String(coreGuild.id);
    if (!corePurgeAlreadyDone) {
      const coreBot = coreGuild.members.me || await coreGuild.members.fetchMe().catch(() => null);
      if (!coreBot?.permissions?.has(PermissionFlagsBits.ManageGuildExpressions)) {
        throw new Error("Bixie necesita Administrar expresiones en Core para borrar todo su inventario. No se ha borrado nada.");
      }
    }

    const oldByGuild = new Map();
    for (const item of Object.values(library.items)) {
      if (!isLegacyEmojiCatalogueItem(item) || !item?.emojiId || !item?.vaultGuildId) continue;
      const guildId = String(item.vaultGuildId);
      if (!oldByGuild.has(guildId)) oldByGuild.set(guildId, new Set());
      oldByGuild.get(guildId).add(String(item.emojiId));
    }
    let requiredStatic = 0, requiredAnimated = 0;
    for (const entry of vaultPool) {
      const guild = entry.guild;
      const inventory = guild.emojis.cache;
      const counts = getEmojiLibraryEmojiCounts(guild, inventory);
      const isCore = guild.id === coreGuild.id;
      const afterStatic = isCore && !corePurgeAlreadyDone ? 0 :
        Math.max(0, counts.static - [...(oldByGuild.get(guild.id) || [])].filter(id => inventory.get(id)?.animated === false).length);
      const afterAnimated = isCore && !corePurgeAlreadyDone ? 0 :
        Math.max(0, counts.animated - [...(oldByGuild.get(guild.id) || [])].filter(id => inventory.get(id)?.animated).length);
      const needStatic = Math.max(0, EMOJI_LIBRARY_PER_GUILD_TARGET.static - afterStatic);
      const needAnimated = Math.max(0, EMOJI_LIBRARY_PER_GUILD_TARGET.animated - afterAnimated);
      const limits = getEmojiLibraryEmojiLimits(guild);
      if (needStatic > Math.max(0, limits.static - afterStatic) ||
          needAnimated > Math.max(0, limits.animated - afterAnimated)) {
        throw new Error(guild.name + " no tiene cupos suficientes para llegar a 50 emojis normales y 50 animados. No se borró ningún emoji.");
      }
      entry.distributionPlan = {
        before: counts, afterCleanup: { static: afterStatic, animated: afterAnimated },
        create: { static: needStatic, animated: needAnimated }
      };
      requiredStatic += needStatic;
      requiredAnimated += needAnimated;
    }
    const babyfurStaticCount = catalogByType.static.filter(item => item.category === "babyfur").length;
    const babyfurAnimatedCount = catalogByType.animated.filter(item => item.category === "babyfur").length;
    if (babyfurStaticCount < 1 || babyfurAnimatedCount < 1) {
      throw new Error("La categoría Babyfur necesita al menos un recurso normal y uno animado. No se borró ningún emoji.");
    }
    const missingCategories = Object.keys(categoryCounts).filter(category => categoryCounts[category] < 1);
    if (missingCategories.length) {
      throw new Error("El catálogo no contiene al menos un recurso seguro para estas categorías: " + missingCategories.join(", ") + ". No se borró ningún emoji.");
    }
    if (catalogByType.static.length < requiredStatic || catalogByType.animated.length < requiredAnimated) {
      throw new Error("No hay suficientes imágenes válidas para completar los cupos sin riesgo: hacen falta " +
        requiredStatic + " normales y " + requiredAnimated + " animadas; hay " +
        catalogByType.static.length + " y " + catalogByType.animated.length + ". No se borró ningún emoji.");
    }

    console.info("[BIXIE][EMOJI-LIBRARY] Prevalidación de la distribución terminada:", JSON.stringify({
      core: { name: coreGuild.name, id: coreGuild.id, purgeAlreadyDone: corePurgeAlreadyDone },
      requiredStatic, requiredAnimated,
      servers: vaultPool.map(entry => ({ name: entry.guild.name, ...entry.distributionPlan }))
    }));

    assertEmojiLibraryNotStopped("la limpieza de Core");
    const corePurge = await purgeCoreEmojiInventory(client, coreGuild);
    summary.removedCore = corePurge.removed;
    await publishGuildGallery(coreGuild).catch(error => {
      console.warn("[BIXIE][EMOJI-LIBRARY] No se pudo limpiar la galería anterior de Core:", error?.message || error);
    });
    summary.removedOld = await removePreviousEmojiCatalogue(client, vaultPool, coreGuild.id);

    const poolByType = {
      static: [...catalogByType.static],
      animated: [...catalogByType.animated]
    };
    const sourceIds = new Set(Object.values(library.items).map(item => String(item.sourceId || "")).filter(Boolean));
    const hashes = new Set(Object.values(library.items).map(item => String(item.contentHash || "")).filter(Boolean));
    const usedNames = new Set(Object.keys(library.items));
    let globalCreated = 0;
    const nextAsset = async type => {
      const queue = poolByType[type];
      while (queue.length) {
        assertEmojiLibraryNotStopped("la preparación de un emoji");
        const candidate = queue.shift();
        const sourceId = String(candidate.sourceId || candidate.id || "");
        if (sourceIds.has(sourceId)) continue;
        let asset;
        try {
          asset = candidate.asset || await fetchEmojiSource(candidate.image, {
            onStage: stage => {
              state.catalogScanProgress = {
                type, candidate: String(candidate.title || candidate.slug || sourceId).slice(0, 100),
                stage, updatedAt: Date.now()
              };
              state.lastActivityAt = Date.now();
            }
          });
        } catch (error) {
          summary.failed.push(String(candidate.title || sourceId) + ": " + (error?.message || "imagen no válida"));
          continue;
        }
        const actualType = asset.animated ? "animated" : "static";
        if (actualType !== type) {
          poolByType[actualType].push({ ...candidate, asset, animated: asset.animated });
          continue;
        }
        const contentHash = createHash("sha256").update(asset.bytes).digest("hex");
        if (hashes.has(contentHash)) {
          sourceIds.add(sourceId);
          continue;
        }
        sourceIds.add(sourceId);
        hashes.add(contentHash);
        let name;
        try {
          name = normalizeEmojiCatalogName(candidate.title, sourceId, usedNames);
        } catch {
          name = normalizeEmojiCatalogName("bixie_" + sourceId.replace(/[^a-z0-9]/gi, "").slice(-12), sourceId, usedNames);
        }
        return { candidate, asset, contentHash, name };
      }
      return null;
    };

    const processVault = async (entry, index) => {
      const guild = entry.guild;
      const serverSummary = {
        index: index + 1, guildId: guild.id, guildName: guild.name,
        before: entry.distributionPlan.before,
        created: { static: 0, animated: 0 },
        verified: { ...entry.distributionPlan.afterCleanup },
        status: "running"
      };
      state.vaultProgress = state.vaultProgress && typeof state.vaultProgress === "object" ? state.vaultProgress : {};
      state.vaultProgress[guild.id] = { ...serverSummary, updatedAt: Date.now() };
      await saveLibrary();
      try {
        for (const type of ["static", "animated"]) {
          const target = EMOJI_LIBRARY_PER_GUILD_TARGET[type];
          let inventory = await guild.emojis.fetch();
          let counts = getEmojiLibraryEmojiCounts(guild, inventory);
          while (counts[type] < target) {
            assertEmojiLibraryNotStopped("la distribución de emojis");
            const next = await nextAsset(type);
            if (!next) throw new Error("Se agotaron los recursos " + (type === "static" ? "normales" : "animados") +
              " antes de llenar " + guild.name + ". Se conservará el progreso y se podrá reanudar con b;emoji start.");
            let name = next.name;
            if (guild.emojis.cache.some(emoji => String(emoji.name).toLowerCase() === name.toLowerCase())) {
              usedNames.delete(name);
              name = normalizeEmojiCatalogName(next.candidate.title + "_" + String(next.candidate.sourceId).slice(-6), next.candidate.sourceId, usedNames);
            }
            const sourceMeta = {
              source: "bixie-emoji-v2",
              sourceId: String(next.candidate.sourceId || next.candidate.id),
              creator: next.candidate.submitted_by || (next.candidate.curated ? "Bixie reference asset" : null),
              title: next.candidate.title,
              description: next.candidate.description || null,
              page: next.candidate.page || (next.candidate.curated ? "https://discord.com" : "https://emoji.gg"),
              license: next.candidate.license ?? null,
              imageUrl: next.candidate.image
            };
            const creation = createLibraryResource(client, {
              name,
              category: next.candidate.category,
              imageUrl: next.candidate.image,
              asset: next.asset,
              contentHash: next.contentHash,
              guild,
              skipFetch: true,
              skipSave: true,
              skipGallery: true,
              sourceMeta
            });
            try {
              const result = await awaitEmojiCreationWithoutBlockingOtherGuilds(creation, guild, name);
              if (!result.item?.emojiId || String(result.item.vaultGuildId) !== String(guild.id)) {
                throw new Error("Discord no confirmó el ID del emoji nuevo.");
              }
              serverSummary.created[type]++;
              summary.created++;
              summary[type]++;
              globalCreated++;
              inventory = guild.emojis.cache;
              counts = getEmojiLibraryEmojiCounts(guild, inventory);
              serverSummary.verified = { static: counts.static, animated: counts.animated };
              state.total = Object.keys(library.items).length;
              state.lastSourceId = sourceMeta.sourceId;
              state.lastSourceTitle = sourceMeta.title;
              state.lastActivityAt = Date.now();
              state.vaultProgress[guild.id] = { ...serverSummary, updatedAt: Date.now() };
              if (globalCreated % 5 === 0) await saveLibrary();
              await waitForEmojiSeed();
            } catch (error) {
              summary.failed.push(guild.name + "/" + name + ": " + (error?.message || "falló la creación"));
              console.warn("[BIXIE][EMOJI-LIBRARY] Se omitió un recurso sin repetir la solicitud de creación:", guild.name, name, error?.message || error);
              if (Number(error?.code) === 50013 || Number(error?.status) === 403) {
                throw new Error("Faltan permisos para continuar en " + guild.name + ": " + (error?.message || error));
              }
            }
          }
        }
        const verifiedInventory = await guild.emojis.fetch();
        const verifiedCounts = getEmojiLibraryEmojiCounts(guild, verifiedInventory);
        serverSummary.verified = { static: verifiedCounts.static, animated: verifiedCounts.animated };
        if (verifiedCounts.static < EMOJI_LIBRARY_PER_GUILD_TARGET.static ||
            verifiedCounts.animated < EMOJI_LIBRARY_PER_GUILD_TARGET.animated) {
          throw new Error("La verificación final no alcanzó 50 normales y 50 animados en " + guild.name + ".");
        }
        serverSummary.status = "completed";
        state.vaultProgress[guild.id] = { ...serverSummary, verifiedAt: Date.now(), updatedAt: Date.now() };
        await saveLibrary();
        try {
          const gallery = await publishGuildGallery(guild);
          if (!gallery.channel && Object.values(library.items).some(item => item.vaultGuildId === guild.id)) {
            throw new Error("No se pudo publicar la galería.");
          }
        } catch (error) {
          summary.failed.push("Galería " + guild.name + ": " + (error?.message || error));
          console.warn("[BIXIE][EMOJI-LIBRARY] La distribución se completó, pero falló la galería:", guild.name, error?.message || error);
        }
        summary.guilds.push({
          guildId: guild.id, guildName: guild.name,
          static: verifiedCounts.static, animated: verifiedCounts.animated
        });
        console.info("[BIXIE][EMOJI-LIBRARY] Servidor completado:", JSON.stringify({
          name: guild.name, static: verifiedCounts.static, animated: verifiedCounts.animated
        }));
      } catch (error) {
        serverSummary.status = "paused";
        serverSummary.error = String(error?.message || error).slice(0, 500);
        state.vaultProgress[guild.id] = { ...serverSummary, updatedAt: Date.now() };
        summary.failed.push(guild.name + ": " + (error?.message || error));
        state.lastActivityAt = Date.now();
        await saveLibrary();
        console.error("[BIXIE][EMOJI-LIBRARY] Una cola de servidor quedó pausada; las demás continúan:", guild.name, error?.stack || error);
      }
    };

    const settled = await Promise.allSettled(vaultPool.map((entry, index) => processVault(entry, index)));
    summary.serverWorkers = settled.map((result, index) => ({
      guildId: vaultPool[index].guild.id,
      status: result.status,
      reason: result.status === "rejected" ? String(result.reason?.message || result.reason) : null
    }));
    summary.totalLibraryItems = Object.keys(library.items).length;
    summary.verifiedTotal = summary.guilds.reduce((total, item) => total + item.static + item.animated, 0);
    summary.slowRequests = (state.slowRequests || []).filter(item => item.detectedAt >= state.lastRunAt);
    const completedGuilds = summary.guilds.length === EMOJI_LIBRARY_TARGET_VAULTS;
    state.total = Object.keys(library.items).length;
    state.verifiedTotal = summary.verifiedTotal;
    state.status = completedGuilds ? "completed" : "paused";
    state.completed = completedGuilds;
    state.currentVaultId = null;
    state.currentVaultStatus = completedGuilds ? "completed" : "paused";
    state.finishedAt = Date.now();
    state.lastError = completedGuilds ? null :
      "Se completaron " + summary.guilds.length + "/" + EMOJI_LIBRARY_TARGET_VAULTS + " servidores. Ejecuta b;emoji start para continuar.";
    if (summary.failed.length && !completedGuilds) state.lastError = summary.failed.slice(0, 6).join(" · ").slice(0, 1000);
    await saveLibrary();
    console.info("[BIXIE][EMOJI-LIBRARY] Distribución manual finalizada:", JSON.stringify(summary));
    return summary;
  } catch (error) {
    state.status = "paused";
    state.completed = false;
    state.lastFailedAt = Date.now();
    state.lastError = String(error?.message || error).slice(0, 1000);
    state.lastActivityAt = Date.now();
    await saveLibrary().catch(() => {});
    console.error("[BIXIE][EMOJI-LIBRARY] La distribución manual se pausó:", error?.stack || error);
    throw error;
  }
}
export function startEmojiCatalogDistribution(client) {
  if (emojiLibraryResetRunning || emojiCatalogSeedRunning) return { started: false, reason: "already-running" };
  emojiLibraryStopRequested = false;
  emojiCatalogSeedRunning = true;
  setImmediate(() => {
    runManualEmojiCatalogDistribution(client)
      .catch(error => console.error("[BIXIE][EMOJI-LIBRARY] Distribución pendiente de reanudación:", error?.message || error))
      .finally(() => { emojiCatalogSeedRunning = false; emojiLibraryStopRequested = false; });
  });
  console.info("[BIXIE][EMOJI-LIBRARY] Distribución manual iniciada por un programador.", JSON.stringify({
    target: EMOJI_LIBRARY_TARGET_ITEMS, vaults: library.vaultGuildIds.length
  }));
  return { started: true, target: EMOJI_LIBRARY_TARGET_ITEMS, vaults: library.vaultGuildIds.length };
}
export async function handleEmojiLibraryPrefix(client, message, commandName, args = []) {
  if (String(commandName || "").toLowerCase() !== "emoji") return false;
  const words = Array.isArray(args) ? args : String(args || "").trim().split(/\s+/);
  if (String(words[0] || "").toLowerCase() !== "start") return false;
  if (!isEmojiLibraryDeveloper(message?.author?.id)) {
    await message.reply("Este comando está reservado a los programadores verificados de Bixie.").catch(() => {});
    return true;
  }
  const result = startEmojiCatalogDistribution(client);
  if (!result.started) {
    await message.reply("La distribución de emojis ya está en ejecución.").catch(() => {});
    return true;
  }
  await message.reply("Distribución iniciada: Bixie revisará los diez servidores, limpiará Core y comenzará a llenar los cupos normales y animados. Las solicitudes lentas quedarán pendientes sin duplicarse mientras avanzan las otras colas.").catch(() => {});
  return true;
}

export async function seedDefaultEmojiLibrary(client, { force = false } = {}) {
  if (!EMOJI_CATALOG_AUTOMATION_ENABLED) return { started: false, reason: "disabled" };
  if (emojiLibraryResetRunning || ["resetting", "reset-paused"].includes(library.importState.status)) {
    return { started: false, reason: "reset-required" };
  }
  if (emojiCatalogSeedRunning) return { started: false, reason: "already-running" };
  let complete = library.vaultGuildIds.length >= EMOJI_LIBRARY_TARGET_VAULTS;
  let needsSave = false;
  const orphanCleanupVerified =
    Number(library.importState.orphanedAnimatedCleanupVersion) >= EMOJI_LIBRARY_ORPHAN_CLEANUP_VERSION &&
    library.importState.orphanedAnimatedCleanupCompleted === true;
  if (complete && library.importState.completed && !force && orphanCleanupVerified) {
    for (const guildId of library.vaultGuildIds) {
      const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
      if (!guild) { complete = false; continue; }
      const emojis = await guild.emojis.fetch().catch(() => null);
      if (!emojis) { complete = false; continue; }
      const reconciliation = reconcileEmojiLibraryGuild(guild, emojis);
      needsSave ||= reconciliation.removed > 0 || reconciliation.corrected > 0;
      if (reconciliation.counts.static < 50 || reconciliation.counts.animated < 50) complete = false;
    }
    if (needsSave) await saveLibrary();
  }
  if (complete && library.importState.completed && !force && orphanCleanupVerified) {
    return { started: false, reason: "already-complete", total: Object.keys(library.items).length };
  }
  emojiLibraryStopRequested = false;
  emojiCatalogSeedRunning = true;
  setImmediate(() => {
    runEmojiCatalogSeed(client)
      .catch(error => console.error("[BIXIE][EMOJI-LIBRARY] La importación quedó pausada y puede reanudarse:", error?.stack || error))
      .finally(() => { emojiCatalogSeedRunning = false; emojiLibraryStopRequested = false; });
  });
  console.info("[BIXIE][EMOJI-LIBRARY] Importación iniciada o reanudada. Estado anterior:", library.importState.status, "· objetivo:", EMOJI_LIBRARY_TARGET_ITEMS);
  return { started: true, target: EMOJI_LIBRARY_TARGET_ITEMS, resume: true };
}

async function resetManagedEmojiLibrary(client) {
  const targets = getEmojiLibraryResetTargets();
  const byGuild = new Map();
  for (const target of targets) {
    if (!library.vaultGuildIds.includes(target.vaultGuildId)) {
      throw new Error("El emoji " + target.emojiId + " apunta a un servidor que ya no está configurado. Se detuvo el reinicio para no borrar fuera de las reservas.");
    }
    if (!byGuild.has(target.vaultGuildId)) byGuild.set(target.vaultGuildId, []);
    byGuild.get(target.vaultGuildId).push(target);
  }
  const previous = library.importState.resetProgress || {};
  let removed = Number(previous.removed) || 0;
  let missing = Number(previous.missing) || 0;
  let processed = Number(previous.processed) || 0;
  const total = Math.max(Number(previous.total) || 0, processed + targets.length);
  library.importState = {
    ...library.importState,
    source: "emoji.gg",
    status: "resetting",
    completed: false,
    target: EMOJI_LIBRARY_TARGET_ITEMS,
    resetStartedAt: library.importState.resetStartedAt || Date.now(),
    resetProgress: { processed, total, removed, missing },
    lastActivityAt: Date.now(),
    stopRequestedAt: null,
    lastError: null
  };
  await saveLibrary();
  for (const [guildId, guildTargets] of byGuild) {
    assertEmojiLibraryNotStopped("el reinicio");
    const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
    if (!guild) throw new Error("No puedo acceder al servidor de reserva " + guildId + ". El reinicio quedó pausado y se puede repetir.");
    const inventory = await guild.emojis.fetch().catch(() => null);
    if (!inventory) throw new Error("No pude verificar el inventario de " + guild.name + ". No borraré registros sin confirmar Discord.");
    const handledIds = new Set();
    for (const target of guildTargets) {
      assertEmojiLibraryNotStopped("el reinicio");
      if (handledIds.has(target.emojiId)) continue;
      handledIds.add(target.emojiId);
      const emoji = inventory.get(target.emojiId);
      let deletedOrMissing = !emoji;
      if (emoji) {
        try {
          await guild.emojis.delete(target.emojiId, "Reinicio solicitado de la biblioteca de emojis de Bixie");
          deletedOrMissing = true;
          removed++;
          await waitForEmojiSeed();
        } catch (error) {
          if (Number(error?.code) === 10014 || Number(error?.status) === 404) {
            deletedOrMissing = true;
            missing++;
          } else {
            throw new Error("No pude retirar " + (emoji.name || target.emojiId) + " de " + guild.name + ": " + (error?.message || error));
          }
        }
      } else {
        missing++;
      }
      if (deletedOrMissing) {
        for (const name of target.names) {
          if (library.items[name]?.emojiId === target.emojiId && library.items[name]?.vaultGuildId === guildId) {
            delete library.items[name];
          }
        }
        processed++;
        library.importState.resetProgress = { processed, total, removed, missing };
        library.importState.total = Object.keys(library.items).length;
        library.importState.lastActivityAt = Date.now();
        if (processed % 10 === 0) await saveLibrary();
      }
    }
    await saveLibrary();
    assertEmojiLibraryNotStopped("el reinicio");
    await publishGuildGallery(guild).catch(error => {
      console.warn("[BIXIE][EMOJI-LIBRARY] No se pudo limpiar la galería tras el reinicio:", guild.name, error?.message || error);
    });
  }
  for (const [key] of Object.entries(library.galleries || {})) {
    assertEmojiLibraryNotStopped("el reinicio");
    const guildId = String(key).split(":")[0];
    if (byGuild.has(guildId)) continue;
    const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
    if (guild) await publishGuildGallery(guild).catch(() => {});
  }
  assertEmojiLibraryNotStopped("el reinicio");
  const resetAt = Date.now();
  library.importState = {
    source: "emoji.gg",
    completed: false,
    status: "idle",
    target: EMOJI_LIBRARY_TARGET_ITEMS,
    total: 0,
    lastError: null,
    resetAt,
    resetRemoved: removed,
    resetAlreadyMissing: missing
  };
  await saveLibrary();
  return { removed, missing, resetAt };
}
export function startEmojiLibraryReset(client) {
  if (!EMOJI_CATALOG_AUTOMATION_ENABLED) return { started: false, reason: "disabled" };
  if (emojiLibraryResetRunning) return { started: false, reason: "resetting" };
  if (emojiCatalogSeedRunning) return { started: false, reason: "already-running" };
  emojiLibraryStopRequested = false;
  emojiLibraryResetRunning = true;
  setImmediate(async () => {
    try {
      const result = await resetManagedEmojiLibrary(client);
      if (emojiLibraryStopRequested) {
        library.importState.status = "reset-paused";
        library.importState.completed = false;
        library.importState.lastError = "Reinicio pausado. Los emojis pendientes siguen registrados; usa resume para continuar.";
        library.importState.lastActivityAt = Date.now();
        await saveLibrary();
        return;
      }
      emojiLibraryResetRunning = false;
      emojiLibraryStopRequested = false;
      const importResult = await seedDefaultEmojiLibrary(client, { force: true });
      if (!importResult.started) throw new Error("Los emojis se reiniciaron, pero la nueva importación no pudo arrancar: " + importResult.reason);
      console.info("[BIXIE][EMOJI-LIBRARY] Reinicio terminado; importación limpia iniciada:", JSON.stringify(result));
    } catch (error) {
      const stopped = error?.code === "BIXIE_EMOJI_PAUSE";
      library.importState.status = "reset-paused";
      library.importState.completed = false;
      library.importState.lastError = stopped
        ? "Reinicio pausado por un programador. El progreso está guardado; ejecuta resume para continuar."
        : String(error?.message || error).slice(0, 1000);
      library.importState.resetPausedAt = Date.now();
      library.importState.lastActivityAt = Date.now();
      await saveLibrary().catch(() => {});
      console.error("[BIXIE][EMOJI-LIBRARY] Reinicio pausado:", error?.stack || error);
    } finally {
      emojiLibraryResetRunning = false;
      emojiLibraryStopRequested = false;
    }
  });
  return { started: true, resumed: library.importState.status === "reset-paused" };
}
export async function initializeEmojiLibraryAutomatically(client) {
  if (!EMOJI_CATALOG_AUTOMATION_ENABLED) return { started: false, disabled: true, action: "disabled" };
  let action = getEmojiLibraryAutoRefreshAction(library);
  if (action === "reset") {
    const startedAt = Date.now();
    const resetTargets = getEmojiLibraryResetTargets();
    library.autoRefreshVersion = EMOJI_LIBRARY_AUTO_REFRESH_VERSION;
    library.autoRefreshStartedAt = startedAt;
    library.autoRefreshCompletedAt = null;
    library.importState = {
      ...library.importState,
      source: "emoji.gg",
      status: "reset-paused",
      completed: false,
      resetStartedAt: startedAt,
      resetProgress: { processed: 0, total: resetTargets.length, removed: 0, missing: 0 },
      lastActivityAt: startedAt,
      stopRequestedAt: null,
      lastError: "Renovación automática programada: se retirarán los GIF administrados anteriores antes de importar el catálogo corregido."
    };
    await saveLibrary();
    action = "resume-reset";
    console.info("[BIXIE][EMOJI-LIBRARY] Primera ejecución de la renovación automática registrada. Elementos anteriores controlados:", resetTargets.length);
  }

  if (action === "resume-reset") {
    const result = startEmojiLibraryReset(client);
    if (!result.started && result.reason !== "resetting") {
      throw new Error("No se pudo iniciar la renovación automática de la biblioteca: " + result.reason);
    }
    console.info("[BIXIE][EMOJI-LIBRARY] Renovación automática de GIF iniciada o reanudada sin comandos.");
    return { ...result, action: "reset" };
  }

  const result = await seedDefaultEmojiLibrary(client);
  if (result.started) {
    console.info("[BIXIE][EMOJI-LIBRARY] Importación automática iniciada o reanudada sin comandos.");
  } else {
    console.info("[BIXIE][EMOJI-LIBRARY] Comprobación automática del catálogo:", result.reason || "sin cambios");
  }
  return { ...result, action: "import" };
}

export async function stopEmojiLibraryTask() {
  const active = emojiLibraryResetRunning || emojiCatalogSeedRunning;
  if (!active) {
    const staleReset = library.importState.status === "resetting";
    const staleImport = library.importState.status === "running";
    if (staleReset || staleImport) {
      library.importState.status = staleReset ? "reset-paused" : "paused";
      library.importState.completed = false;
      library.importState.stopRequestedAt = Date.now();
      library.importState.lastActivityAt = Date.now();
      library.importState.lastError = "Se recuperó un estado activo sin tarea ejecutándose. El progreso quedó pausado; usa resume para continuar.";
      await saveLibrary();
      return { requested: false, recovered: true, task: staleReset ? "reset" : "import" };
    }
    return { requested: false, alreadyPaused: ["paused", "reset-paused"].includes(library.importState.status) };
  }
  emojiLibraryStopRequested = true;
  library.importState.stopRequestedAt = Date.now();
  library.importState.lastError = "Pausa solicitada; se detendrá después de la operación actual de Discord.";
  await saveLibrary();
  return { requested: true, stopping: true };
}
