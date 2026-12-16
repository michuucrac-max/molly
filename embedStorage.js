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
export function getSavedEmbed(guildId, id) {
  return getSavedEmbeds(guildId).find(item => item.id === id) || null;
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
