import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";

const FILE = path.resolve("./saved-embeds.json");
function readLocal() {
  try {
    const data = JSON.parse(fs.readFileSync(FILE, "utf8"));
    return data && typeof data === "object" ? data : { guilds: {} };
  } catch { return { guilds: {} }; }
}
let library = readLocal();
library.guilds ||= {};
library.published ||= {};
library.migrations ||= {};

/**
 * Module imports happen before Discord's ClientReady database initialization.
 * Hydrate the embed library after PostgreSQL becomes available so saved
 * templates survive restarts on hosts with ephemeral local disks.
 */
export async function initializeEmbedStorage() {
  if (!isDatabaseReady()) return false;
  const stored = await getStoredJson("saved-embeds.json", null);
  if (stored && typeof stored === "object" && !Array.isArray(stored)) {
    library = stored;
    library.guilds = library.guilds && typeof library.guilds === "object" && !Array.isArray(library.guilds)
      ? library.guilds
      : {};
    library.published = library.published && typeof library.published === "object" && !Array.isArray(library.published)
      ? library.published
      : {};
    library.migrations = library.migrations && typeof library.migrations === "object" && !Array.isArray(library.migrations)
      ? library.migrations
      : {};
    return true;
  }
  // Migrate any local templates into PostgreSQL on the first boot after DB setup.
  library.guilds ||= {};
  await setStoredJson("saved-embeds.json", structuredClone(library));
  return true;
}
const pendingWrites = [];
function read() { return library; }
export async function flushEmbedStorage() { await Promise.all(pendingWrites); }
function write(data) {
  const temp = FILE + ".tmp";
  try {
    fs.writeFileSync(temp, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(temp, FILE);
    library = data;
    if (isDatabaseReady()) {
      const snapshot = structuredClone(data);
      const pending = setStoredJson("saved-embeds.json", snapshot)
        .catch(error => console.error("[MOLLY][DB] Error guardando saved-embeds.json:", error.message));
      pendingWrites.push(pending);
      pending.finally(() => {
        const index = pendingWrites.indexOf(pending);
        if (index >= 0) pendingWrites.splice(index, 1);
      });
    }
    return true;
  } catch (error) {
    try { if (fs.existsSync(temp)) fs.unlinkSync(temp); } catch {}
    console.error("[MOLLY] Error guardando la biblioteca de embeds:", error);
    return false;
  }
}
export function getSavedEmbeds(guildId) {
  const data = read();
  return Array.isArray(data.guilds?.[guildId]) ? data.guilds[guildId] : [];
}
export function getSavedEmbed(guildId, id) {
  return getSavedEmbeds(guildId).find(item => String(item.id) === String(id)) || null;
}

export function getPublishedEmbeds(guildId) {
  const records = library.published && library.published[String(guildId)];
  if (!Array.isArray(records)) return [];
  return records.slice().sort((a, b) =>
    String(a.title || "").localeCompare(String(b.title || ""), "es", { sensitivity: "base" }) ||
    Number(b.updatedAt || 0) - Number(a.updatedAt || 0)
  );
}

export function getPublishedEmbed(guildId, messageId) {
  return getPublishedEmbeds(guildId).find(item => String(item.messageId) === String(messageId)) || null;
}

export function getPublishedEmbedMigration(guildId) {
  const migrations = library.migrations?.publishedEmbedHistory;
  return migrations && typeof migrations[String(guildId)] === "object"
    ? migrations[String(guildId)]
    : null;
}

/**
 * Merge a group of message snapshots and optional migration progress into one
 * in-memory document write. The DB write-behind queue then persists one final
 * JSON snapshot instead of issuing one query per imported embed.
 */
export function savePublishedEmbedsBatch(guildId, entries = [], migrationState = null, removeImportedMessageIds = []) {
  const guild = String(guildId || "");
  if (!/^\d{17,20}$/.test(guild)) return false;
  library.published ||= {};
  const records = Array.isArray(library.published[guild]) ? library.published[guild] : [];
  const byMessage = new Map(records.map(item => [String(item.messageId), item]));
  // Remove only previous historical imports now classified as automatic noise.
  // Manually saved/current publications remain untouched.
  const excludedIds = new Set((Array.isArray(removeImportedMessageIds) ? removeImportedMessageIds : []).map(String));
  for (const messageId of excludedIds) {
    const existing = byMessage.get(messageId);
    if (existing?.importedFromHistory === true) byMessage.delete(messageId);
  }
  for (const entry of Array.isArray(entries) ? entries : []) {
    const channel = String(entry.channelId || "");
    const message = String(entry.messageId || "");
    if (!/^\d{17,20}$/.test(channel) || !/^\d{17,20}$/.test(message)) continue;
    const previous = byMessage.get(message) || {};
    const draft = entry.draft && typeof entry.draft === "object" ? structuredClone(entry.draft) : previous.draft || null;
    const title = String(entry.title || draft?.title || previous.title || "").trim().slice(0, 256)
      || "Embed sin título · " + message.slice(-5);
    byMessage.set(message, {
      ...previous,
      guildId: guild,
      channelId: channel,
      messageId: message,
      title,
      draft,
      importedFromHistory: entry.importedFromHistory === true || previous.importedFromHistory === true,
      createdAt: Number(entry.createdAt || previous.createdAt || 0) || null,
      updatedAt: Number(entry.updatedAt || Date.now())
    });
  }
  library.published[guild] = [...byMessage.values()];
  if (migrationState && typeof migrationState === "object") {
    library.migrations ||= {};
    library.migrations.publishedEmbedHistory ||= {};
    library.migrations.publishedEmbedHistory[guild] = {
      ...(library.migrations.publishedEmbedHistory[guild] || {}),
      ...structuredClone(migrationState)
    };
  }
  return write(library);
}

export function savePublishedEmbed(guildId, channelId, messageId, draft = null) {
  const guild = String(guildId || "");
  const channel = String(channelId || "");
  const message = String(messageId || "");
  if (!/^\d{17,20}$/.test(guild) || !/^\d{17,20}$/.test(channel) || !/^\d{17,20}$/.test(message)) return false;
  const snapshot = draft && typeof draft === "object" ? structuredClone(draft) : null;
  return savePublishedEmbedsBatch(guild, [{
    channelId: channel,
    messageId: message,
    title: snapshot?.title || "",
    draft: snapshot
  }]);
}

export function removePublishedEmbed(guildId, messageId) {
  const guild = String(guildId || "");
  const message = String(messageId || "");
  if (!guild || !message || !Array.isArray(library.published && library.published[guild])) return false;
  const before = library.published[guild].length;
  library.published[guild] = library.published[guild].filter(item => String(item.messageId) !== message);
  return before !== library.published[guild].length ? write(library) : false;
}
export function saveEmbedTemplate(guildId, name, draft) {
  if (!guildId || !name?.trim()) return null;
  const data = read();
  data.guilds ||= {};
  const list = data.guilds[guildId] ||= [];
  const cleanName = name.trim().slice(0, 80);
  const existing = list.find(item => item.name.toLowerCase() === cleanName.toLowerCase());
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
  if (existing) Object.assign(existing, item);
  else {
    if (list.length >= 50) return null;
    list.push(item);
  }
  return write(data) ? item : null;
}
