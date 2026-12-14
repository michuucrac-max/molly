// Contadores persistentes de invocaciones Slash y por prefijo, separados por servidor y globales.
import fs from "node:fs/promises";
import path from "node:path";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";

const STORE_KEY = "molly-command-usage-v1";
const LOCAL_PATH = path.resolve(process.cwd(), ".molly-data", "command-usage.json");
const emptyStats = () => ({ version: 1, total: 0, commands: {}, guilds: {} });
let stats = emptyStats();
let initialized = false;
let initPromise = null;
let saveTimer = null;
let writeQueue = Promise.resolve();

function validStats(value) {
  return value && typeof value === "object" && !Array.isArray(value) &&
    value.version === 1 && value.commands && typeof value.commands === "object" &&
    value.guilds && typeof value.guilds === "object";
}
function normalizeName(value) {
  return String(value || "").trim().toLowerCase().replace(/^\//, "").slice(0, 64);
}
function entryFor(container, name) {
  container[name] ||= { total: 0, slash: 0, prefix: 0, lastUsedAt: 0 };
  const entry = container[name];
  entry.total = Math.max(0, Number(entry.total) || 0);
  entry.slash = Math.max(0, Number(entry.slash) || 0);
  entry.prefix = Math.max(0, Number(entry.prefix) || 0);
  entry.lastUsedAt = Math.max(0, Number(entry.lastUsedAt) || 0);
  return entry;
}

export async function initializeCommandStats() {
  if (initialized) return stats;
  if (initPromise) return initPromise;
  initPromise = (async () => {
    let stored = null;
    if (isDatabaseReady()) {
      try { stored = await getStoredJson(STORE_KEY, null); }
      catch (error) { console.warn("[MOLLY][COMMAND-STATS] No se pudieron leer los contadores de PostgreSQL:", error.message); }
    }
    if (!validStats(stored)) {
      try {
        const local = JSON.parse(await fs.readFile(LOCAL_PATH, "utf8"));
        if (validStats(local)) stored = local;
      } catch {}
    }
    stats = validStats(stored) ? stored : emptyStats();
    stats.total = Math.max(0, Number(stats.total) || 0);
    initialized = true;
    return stats;
  })();
  try { return await initPromise; }
  finally { initPromise = null; }
}

function persistSoon() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    flushCommandStats().catch(error => console.error("[MOLLY][COMMAND-STATS] No se pudieron guardar los contadores:", error.message));
  }, 2500);
  saveTimer.unref?.();
}

export function recordCommandExecution(guildId, commandName, source = "slash") {
  const name = normalizeName(commandName);
  if (!name || !["slash", "prefix"].includes(source)) return false;
  if (!initialized) {
    initializeCommandStats().then(() => recordCommandExecution(guildId, name, source))
      .catch(error => console.error("[MOLLY][COMMAND-STATS] No se pudo inicializar el registro:", error.message));
    return true;
  }
  const now = Date.now();
  const globalEntry = entryFor(stats.commands, name);
  globalEntry.total++;
  globalEntry[source]++;
  globalEntry.lastUsedAt = now;
  stats.total++;
  if (guildId) {
    const guild = stats.guilds[String(guildId)] ||= { total: 0, commands: {} };
    guild.total = Math.max(0, Number(guild.total) || 0) + 1;
    const guildEntry = entryFor(guild.commands, name);
    guildEntry.total++;
    guildEntry[source]++;
    guildEntry.lastUsedAt = now;
  }
  persistSoon();
  return true;
}

export function getCommandUsage(guildId, commandName) {
  const name = normalizeName(commandName);
  const globalEntry = stats.commands[name] || {};
  const guildEntry = guildId ? stats.guilds[String(guildId)]?.commands?.[name] || {} : {};
  return {
    total: Math.max(0, Number(globalEntry.total) || 0),
    slash: Math.max(0, Number(globalEntry.slash) || 0),
    prefix: Math.max(0, Number(globalEntry.prefix) || 0),
    guild: Math.max(0, Number(guildEntry.total) || 0),
    guildSlash: Math.max(0, Number(guildEntry.slash) || 0),
    guildPrefix: Math.max(0, Number(guildEntry.prefix) || 0),
    guildLastUsedAt: Math.max(0, Number(guildEntry.lastUsedAt) || 0),
    lastUsedAt: Math.max(0, Number(globalEntry.lastUsedAt) || 0)
  };
}

export function getCommandUsageSummary() {
  const topCommands = Object.entries(stats.commands || {})
    .map(([name, value]) => ({ name, total: Math.max(0, Number(value?.total) || 0), slash: Math.max(0, Number(value?.slash) || 0), prefix: Math.max(0, Number(value?.prefix) || 0) }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 20);
  const totals = Object.values(stats.commands || {}).reduce((sum, value) => ({ slash: sum.slash + Math.max(0, Number(value?.slash) || 0), prefix: sum.prefix + Math.max(0, Number(value?.prefix) || 0) }), { slash: 0, prefix: 0 });
  return { total: Math.max(0, Number(stats.total) || 0), slash: totals.slash, prefix: totals.prefix, unique: Object.keys(stats.commands || {}).length, topCommands };
}

export async function flushCommandStats() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  if (!initialized) await initializeCommandStats();
  const snapshot = structuredClone(stats);
  writeQueue = writeQueue.catch(() => {}).then(async () => {
    await fs.mkdir(path.dirname(LOCAL_PATH), { recursive: true });
    const tempPath = LOCAL_PATH + ".tmp";
    await fs.writeFile(tempPath, JSON.stringify(snapshot, null, 2), "utf8");
    await fs.rename(tempPath, LOCAL_PATH);
    if (isDatabaseReady()) await setStoredJson(STORE_KEY, snapshot);
  });
  await writeQueue;
  return true;
}
