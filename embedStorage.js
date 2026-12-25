import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { EmbedBuilder } from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";

const FILE = path.resolve("./saved-embeds.json");
const STORAGE_KEY = "saved-embeds.json";

function readLocal() {
  try {
    const data = JSON.parse(fs.readFileSync(FILE, "utf8"));
    return data && typeof data === "object" ? data : { guilds: {} };
  } catch {
    return { guilds: {} };
  }
}

let library = readLocal();
library.guilds ||= {};
library.migrations ||= {};
const pendingWrites = [];

function normalizeLibrary(value) {
  const data = value && typeof value === "object" && !Array.isArray(value)
    ? value
    : { guilds: {} };
  data.guilds = data.guilds && typeof data.guilds === "object" && !Array.isArray(data.guilds)
    ? data.guilds
    : {};
  data.migrations = data.migrations && typeof data.migrations === "object" && !Array.isArray(data.migrations)
    ? data.migrations
    : {};
  // Published Discord messages are intentionally not part of the template library.
  // Remove the large snapshots imported by the previous publication-history feature.
  const legacyPublishedCount = data.published && typeof data.published === "object"
    ? Object.values(data.published).reduce((sum, records) => sum + (Array.isArray(records) ? records.length : 0), 0)
    : 0;
  const hadPublishedMap = Object.hasOwn(data, "published");
  delete data.published;
  const hadHistoryMigration = Object.hasOwn(data.migrations, "publishedEmbedHistory");
  delete data.migrations.publishedEmbedHistory;
  return { data, cleaned: legacyPublishedCount > 0 || hadPublishedMap || hadHistoryMigration, legacyPublishedCount };
}

function writeLocal(data) {
  const temporary = FILE + ".tmp";
  try {
    fs.writeFileSync(temporary, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(temporary, FILE);
    return true;
  } catch (error) {
    try { if (fs.existsSync(temporary)) fs.unlinkSync(temporary); } catch {}
    console.error("[BIXIE] Error guardando la biblioteca local de plantillas:", error.message);
    return false;
  }
}

/**
 * Hydrate explicit user-saved templates after PostgreSQL is ready.
 * Old automatically indexed publications are purged once so deleted Discord
 * messages cannot leave orphaned entries or large snapshots in the database.
 */
export async function initializeEmbedStorage() {
  if (!isDatabaseReady()) return false;
  const stored = await getStoredJson(STORAGE_KEY, null);
  const normalized = normalizeLibrary(stored && typeof stored === "object" ? stored : readLocal());
  library = normalized.data;
  if (!stored || normalized.cleaned) {
    await setStoredJson(STORAGE_KEY, structuredClone(library));
    writeLocal(library);
    if (normalized.legacyPublishedCount > 0) {
      console.info("[BIXIE][EMBEDS] Se retiraron " + normalized.legacyPublishedCount + " referencias antiguas de publicaciones; solo se conservan plantillas guardadas explícitamente.");
    }
  }
  return true;
}

function read() { return library; }

export async function flushEmbedStorage() {
  await Promise.all(pendingWrites);
}

function write(data) {
  if (!writeLocal(data)) return false;
  library = data;
  if (isDatabaseReady()) {
    const snapshot = structuredClone(data);
    const pending = setStoredJson(STORAGE_KEY, snapshot)
      .catch(error => console.error("[BIXIE][DB] Error guardando saved-embeds.json:", error.message));
    pendingWrites.push(pending);
    pending.finally(() => {
      const index = pendingWrites.indexOf(pending);
      if (index >= 0) pendingWrites.splice(index, 1);
    });
  }
  return true;
}

export function getSavedEmbeds(guildId) {
  const data = read();
  return Array.isArray(data.guilds?.[String(guildId)]) ? data.guilds[String(guildId)] : [];
}

export function getSavedEmbed(guildId, id) {
  return getSavedEmbeds(guildId).find(item => String(item.id) === String(id)) || null;
}

export function removeSavedEmbed(guildId, id) {
  const guild = String(guildId || "");
  const templateId = String(id || "");
  if (!guild || !templateId || !Array.isArray(library.guilds?.[guild])) return false;
  const before = library.guilds[guild].length;
  library.guilds[guild] = library.guilds[guild].filter(item => String(item.id) !== templateId);
  return before !== library.guilds[guild].length ? write(library) : false;
}

export function getDiscordEmbedTextLength(draft = {}) {
  const fields = Array.isArray(draft.fields) ? draft.fields : [];
  const author = typeof draft.author === "object" ? draft.author?.name : draft.author;
  const footer = typeof draft.footer === "object" ? draft.footer?.text : draft.footer;
  return [
    draft.title, draft.description, author, footer,
    ...fields.flatMap(field => [field?.name, field?.value])
  ].reduce((total, value) => total + String(value || "").length, 0);
}

export function buildEmbedFromTemplate(draft = {}, resolveText = value => String(value ?? "")) {
  const text = value => String(resolveText(String(value ?? "")) ?? "");
  const rawColor = String(draft.color || "E8A8D8").replace(/^#/, "");
  const color = /^[0-9a-f]{6}$/i.test(rawColor) ? Number.parseInt(rawColor, 16) : 0xE8A8D8;
  const embed = new EmbedBuilder().setColor(color);
  if (draft.author) embed.setAuthor({
    name: text(draft.author).slice(0, 256),
    ...(draft.authorIcon ? { iconURL: draft.authorIcon } : {}),
    ...(draft.authorUrl ? { url: draft.authorUrl } : {})
  });
  if (draft.title) embed.setTitle(text(draft.title).slice(0, 256));
  if (draft.description) embed.setDescription(text(draft.description).slice(0, 4096));
  if (Array.isArray(draft.fields) && draft.fields.length) {
    embed.addFields(draft.fields.slice(0, 25).map(field => ({
      name: text(field.name || "Campo").slice(0, 256),
      value: text(field.value || " ").slice(0, 1024),
      ...(field.inline === true ? { inline: true } : {})
    })));
  }
  if (draft.thumbnail) embed.setThumbnail(draft.thumbnail);
  if (draft.image) embed.setImage(draft.image);
  const footerSource = typeof draft.footer === "object" && draft.footer ? draft.footer.text : draft.footer;
  const footerIcon = draft.footerIcon || (typeof draft.footer === "object" && draft.footer
    ? draft.footer.iconURL || draft.footer.icon_url
    : null);
  if (footerSource || footerIcon) {
    const resolvedFooter = text(footerSource).slice(0, 2048);
    const emoji = resolvedFooter.match(/<(a?):[a-z0-9_]{2,32}:(\d{17,20})>/i);
    const footerText = resolvedFooter
      .replace(emoji?.[0] || "", "")
      .replace(/\s{2,}/g, " ")
      .trim()
      .slice(0, 2048) || "Bixie";
    embed.setFooter({
      text: footerText,
      ...(footerIcon ? { iconURL: footerIcon } : emoji
        ? { iconURL: "https://cdn.discordapp.com/emojis/" + emoji[2] + (emoji[1] ? ".gif" : ".png") + "?size=64&quality=lossless" }
        : {})
    });
  }
  if (draft.timestamp && Number.isFinite(Date.parse(draft.timestamp))) embed.setTimestamp(new Date(draft.timestamp));
  if (draft.url) embed.setURL(String(draft.url).slice(0, 1000));
  const hasEmbedContent = Boolean(
    draft.title || draft.description || draft.author || draft.authorIcon || draft.authorUrl ||
    draft.image || draft.thumbnail || draft.footer || draft.footerIcon || draft.fields?.length || draft.timestamp
  );
  if (!hasEmbedContent) embed.setDescription("Selecciona un campo en el menú para comenzar.");
  return embed;
}
export function saveEmbedTemplate(guildId, name, draft) {
  const guild = String(guildId || "");
  if (!guild || !name?.trim()) return null;
  const data = read();
  data.guilds ||= {};
  const list = data.guilds[guild] ||= [];
  const cleanName = name.trim().slice(0, 80);
  const existing = list.find(item => String(item.name || "").toLowerCase() === cleanName.toLowerCase());
  const item = {
    id: existing?.id || randomUUID().replaceAll("-", "").slice(0, 16),
    name: cleanName,
    title: String(draft.title || "").slice(0, 256),
    description: String(draft.description || "").slice(0, 4096),
    url: String(draft.url || "").slice(0, 1000),
    color: String(draft.color || "E8A8D8").replace(/^#/, "").slice(0, 6),
    author: String(draft.author || "").slice(0, 256),
    authorIcon: String(draft.authorIcon || "").slice(0, 1000),
    authorUrl: String(draft.authorUrl || "").slice(0, 1000),
    image: String(draft.image || "").slice(0, 1000),
    thumbnail: String(draft.thumbnail || "").slice(0, 1000),
    footer: String(draft.footer || "").slice(0, 2048),
    footerIcon: String(draft.footerIcon || "").slice(0, 1000),
    timestamp: draft.timestamp && Number.isFinite(Date.parse(draft.timestamp)) ? new Date(draft.timestamp).toISOString() : null,
    fields: Array.isArray(draft.fields) ? draft.fields.slice(0, 25).map(field => ({
      name: String(field.name || "Campo").slice(0, 256),
      value: String(field.value || " ").slice(0, 1024),
      inline: field.inline === true
    })) : [],
    buttons: Array.isArray(draft.buttons) ? draft.buttons.slice(0, 5).map((button, index) => ({
      id: String(button.id || index).slice(0, 32),
      label: String(button.label || "Botón").slice(0, 80),
      style: ["primary", "secondary", "success"].includes(button.style) ? button.style : "primary",
      action: ["channel", "url", "ephemeral_embed", "ephemeral_embeds", "message", "dm", "role"].includes(button.action) ? button.action : "channel",
      channelId: String(button.channelId || "").slice(0, 20),
      roleId: String(button.roleId || "").slice(0, 20),
      url: String(button.url || "").slice(0, 1000),
      embedId: String(button.embedId || "").slice(0, 32),
      embedIds: Array.isArray(button.embedIds) ? button.embedIds.slice(0, 10).map(id => String(id).slice(0, 32)) : [],
      message: String(button.message || "").slice(0, 1900)
    })) : [],
    updatedAt: Date.now()
  };
  if (getDiscordEmbedTextLength(item) > 6000) return null;
  if (existing) Object.assign(existing, item);
  else {
    if (list.length >= 50) return null;
    list.push(item);
  }
  return write(data) ? item : null;
}
