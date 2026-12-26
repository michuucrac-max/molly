import crypto from "node:crypto";
import { verifyTurnstileToken } from "../verificationTurnstile.js";
import { createWebButtonWordChallenge } from "../verificationCaptcha.js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { getProfile } from "../logic.js";
import { getGlobalEconomyProfile, getGlobalEconomyRank } from "../economyFeatures.js";
import { getRaceProfile, setActiveRace, getRaceCatalog, getRaceMutations, createWebRaceRoll, chooseWebRaceResults, replaceWebRaceSlots, rejectWebRaceRoll } from "../raceFeatures.js";
import { getSocialProfile, getSocialUpdates, getSocialFeed, getSocialSuggestions, getSocialConnections, getSocialFollowActivity, updateSocialProfile, updateSocialIdentity, getSocialIdentity, isFollowing, toggleFollow, publishSocialUpdate, editSocialUpdate, deleteSocialUpdate, flushSocialStorage, refreshSocialStorage } from "../socialFeatures.js";
import { getEngagementProfile } from "../engagementFeatures.js";
import { getWebMultiServerSettings, updateWebMultiServerSettings } from "../multiServerFeatures.js";
import { decodeBotProfileImageData, getGuildBotProfile, updateGuildBotProfile, resetGuildBotProfile } from "../botProfileFeatures.js";
import { getCommandUsageSummary } from "../commandStats.js";
import { PermissionFlagsBits, ChannelType, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "../database.js";
import { updateWebCommunitySettings, getWebGuildEventSettings, updateWebGuildEventSettings, applyCommunityPlaceholders, sendCommunityEventTest, getWebAutoReactionSettings, updateWebAutoReactionSettings, getWebAllianceSettings, updateWebAllianceSettings, getWebVerificationSettings, updateWebVerificationSettings, getWebVerificationProfiles, createWebVerificationProfile, duplicateWebVerificationProfile, deleteWebVerificationProfile, createWebVerificationPanel, deleteWebVerificationPanel, publishWebVerificationPanel, publishAllWebVerificationPanels, completeWebVerification, isWebVerificationCompleted, recordWebVerificationCompletion, getVerificationCooldownRemaining, setVerificationCooldown, clearVerificationCooldown, formatVerificationMessage, refreshCommunityConfig, getWebHoneypotSettings, updateWebHoneypotSettings, refreshWebHoneypotNotice, getWebActivityRoleRules, updateWebActivityRoleRules } from "../communityFeatures.js";
import { getSavedEmbeds, saveEmbedTemplate, getDiscordEmbedTextLength } from "../embedStorage.js";
import { getTicketDashboardSettings, updateTicketDashboardSettings, publishTicketDashboardPanel } from "../ticketFeatures.js";
import { getAutoModerationDashboardSettings, updateAutoModerationDashboardSettings } from "../automodFeatures.js";
import { getModerationDashboardSettings, updateModerationLogChannel, executeModerationDashboardAction } from "../moderationFeatures.js";
import { getWebApplicationForm, getWebApplicationSettings, listWebApplicationForms, createWebApplicationForm, updateWebApplicationForm, publishWebApplicationPanel, flushEngagementStorage, submitWebApplication, notifyApplicationResponse, deleteApplicationForm, canManageApplications, canManageApplicationForm } from "../engagementFeatures.js";
import { getBabelTowerStatus, getBabelTowerCooldownForUser, addBabelTowerBlock, subscribeBabelTowerUpdates } from "../babelTowerFeatures.js";
import { configurePageBuilder, getPageBuilderAccess, getPageBuilderProjects, savePageBuilderProject, deletePageBuilderProject, setPageBuilderProjectPublished, getPublishedPage, sanitizePageBuilderProject, buildPageDocument, renderPublishedPageWrapper, getPageBuilderPublicUrl } from "../pageBuilderFeatures.js";

// ─────────────────────────────────────────────────────────────
// WEB FILES · El portal sirve desde web/public, sin depender del cwd.
// ─────────────────────────────────────────────────────────────
const WEB_PUBLIC_DIR = fileURLToPath(new URL("./public/", import.meta.url));

const SESSION_KEY = "molly-web-sessions.json";
const DIRECTORY_KEY = "molly-server-directory.json";
const BOT_DIRECTORY_KEY = "molly-bot-directory.json";
const METRICS_KEY = "molly-server-metrics.json";
const FANARTS_KEY = "molly-fanarts.json";
const DEVELOPER_METRICS_KEY = "molly-developer-metrics.json";
const SESSION_TTL = 7 * 24 * 60 * 60 * 1000;
const BUMP_COOLDOWN = 2 * 60 * 60 * 1000;
let sessionCache = null;
let directoryCache = null;
let botDirectoryCache = null;
let botDirectoryWrite = Promise.resolve();
let metricsCache = null;
let fanartsCache = null;
let developerMetricsCache = null;
let developerMetricsWrite = Promise.resolve();
let sessionWrite = Promise.resolve();
let directoryWrite = Promise.resolve();
let portalClient = null;
const publicFormRate = new Map();
const webVerificationChallenges = new Map();
const WEB_VERIFICATION_DISPLAY_MS = 5000;
const MAX_ACTIVE_WEB_VERIFICATION_CHALLENGES = 4000;
const WEB_VERIFICATION_FAILURE_COOLDOWN_MS = 15_000;
const webVerificationCleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [key, challenge] of webVerificationChallenges) {
    if (challenge.expiresAt <= now) {
      webVerificationChallenges.delete(key);
      if (challenge.guildId && challenge.userId) setVerificationCooldown(challenge.guildId, challenge.userId, 15_000, challenge.verifierId || "default");
    }
  }
}, 60_000);
webVerificationCleanupTimer.unref?.();
const moderatorAvatarRefreshAt = new Map();
const socialUpdateRate = new Map();

function isVerifiedDeveloperProfile(userId) {
  try {
    const config = JSON.parse(readFileSync(new URL("../developers.json", import.meta.url), "utf8"));
    return (config.developers || []).find(item => String(item.id) === String(userId) && item.verified === true) || null;
  } catch { return false; }
}

const snowflake = value => typeof value === "string" && /^\d{17,20}$/.test(value);
const safeText = (value, max) => String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max);
const safeMultilineText = (value, max) => String(value ?? "")
  .replace(/\r\n?/g, "\n")
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
  .replace(/\t/g, "  ")
  .trim()
  .slice(0, max);
const hash = value => crypto.createHmac("sha256", process.env.WEB_SESSION_SECRET || "unconfigured").update(value).digest("hex");
const randomToken = () => crypto.randomBytes(32).toString("base64url");
function getTurnstileHostname(){
  if(!process.env.TURNSTILE_SITE_KEY||!process.env.TURNSTILE_SECRET_KEY||!process.env.PUBLIC_BASE_URL)return null;
  try{
    const url=new URL(process.env.PUBLIC_BASE_URL);
    return url.protocol==="https:"&&url.hostname?url.hostname:null;
  }catch{return null;}
}
function isTurnstileConfigured(){return Boolean(getTurnstileHostname());}

async function loadSessions() {
  if (!isDatabaseReady()) throw new Error("PostgreSQL no está disponible para recuperar la sesión.");
  const stored = await getStoredJson(SESSION_KEY, {});
  sessionCache = stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
  return sessionCache;
}
async function saveSessions() {
  if (!isDatabaseReady()) throw new Error("PostgreSQL no está disponible para guardar la sesión.");
  const snapshot = structuredClone(sessionCache || {});
  sessionWrite = sessionWrite.catch(() => {}).then(() => setStoredJson(SESSION_KEY, snapshot));
  await sessionWrite;
  return true;
}
async function loadDirectory() {
  if (directoryCache) return directoryCache;
  directoryCache = isDatabaseReady() ? await getStoredJson(DIRECTORY_KEY, { servers: {} }) : { servers: {} };
  if (!directoryCache || typeof directoryCache !== "object" || !directoryCache.servers) directoryCache = { servers: {} };
  return directoryCache;
}
async function saveDirectory() {
  const snapshot = structuredClone(directoryCache || { servers: {} });
  directoryWrite = directoryWrite.catch(() => {}).then(() => setStoredJson(DIRECTORY_KEY, snapshot));
  return directoryWrite;
}
async function loadBotDirectory() {
  if (botDirectoryCache) return botDirectoryCache;
  botDirectoryCache = isDatabaseReady() ? await getStoredJson(BOT_DIRECTORY_KEY, { bots: {} }) : { bots: {} };
  if (!botDirectoryCache || typeof botDirectoryCache !== "object" || !botDirectoryCache.bots) botDirectoryCache = { bots: {} };
  return botDirectoryCache;
}
async function saveBotDirectory() {
  const snapshot = structuredClone(botDirectoryCache || { bots: {} });
  botDirectoryWrite = botDirectoryWrite.catch(() => {}).then(() => setStoredJson(BOT_DIRECTORY_KEY, snapshot));
  return botDirectoryWrite;
}
function mediaKind(url) {
  try {
    const path = new URL(String(url || "")).pathname.toLowerCase();
    if (/\.(mp4|webm|mov|m4v)$/.test(path)) return "video";
    if (/\.(gif)$/.test(path)) return "gif";
    return url ? "image" : "none";
  } catch { return "none"; }
}
function cookieValue(req, name) {
  const raw = req.headers.cookie || "";
  for (const part of raw.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    if (key === name) {
      try { return decodeURIComponent(part.slice(index + 1)); }
      catch { return null; }
    }
  }
  return null;
}
function appendCookie(res, value) {
  const current = res.getHeader("Set-Cookie");
  const cookies = current ? (Array.isArray(current) ? current : [current]) : [];
  res.setHeader("Set-Cookie", [...cookies, value]);
}
async function loadMetrics() {
  if (metricsCache) return metricsCache;
  metricsCache = await getStoredJson(METRICS_KEY, { guilds: {} });
  if (!metricsCache || typeof metricsCache !== "object" || !metricsCache.guilds) metricsCache = { guilds: {} };
  return metricsCache;
}
let metricsSaveTimer = null;
let metricsWritePromise = Promise.resolve();
let developerMetricsSaveTimer = null;
let developerMetricsWritePromise = Promise.resolve();
const METRICS_SAVE_DEBOUNCE_MS = 15000;

function scheduleMetricsSave() {
  if (!isDatabaseReady() || metricsSaveTimer) return;
  metricsSaveTimer = setTimeout(() => {
    metricsSaveTimer = null;
    const snapshot = structuredClone(metricsCache || { guilds: {} });
    metricsWritePromise = metricsWritePromise.catch(() => {}).then(() => setStoredJson(METRICS_KEY, snapshot));
    metricsWritePromise.catch(error => console.error("[BIXIE][WEB-METRICS] No se pudieron guardar las métricas:", error.message));
  }, METRICS_SAVE_DEBOUNCE_MS);
  metricsSaveTimer.unref?.();
}
function utcDay(timestamp = Date.now()) { return new Date(timestamp).toISOString().slice(0, 10); }
async function addMetric(guildId, type, amount = 1) {
  if (!snowflake(String(guildId)) || !["messages","joins","leaves","bumps"].includes(type) || !isDatabaseReady()) return;
  const data = await loadMetrics();
  const guild = data.guilds[String(guildId)] ||= { days: {}, firstTrackedAt: Date.now() };
  const day = guild.days[utcDay()] ||= { messages: 0, joins: 0, leaves: 0, bumps: 0 };
  day[type] = Math.max(0, Number(day[type]) || 0) + Math.max(0, Number(amount) || 0);
  guild.lastUpdatedAt = Date.now();
  scheduleMetricsSave();
}
async function loadFanarts() {
  if (fanartsCache) return fanartsCache;
  fanartsCache = await getStoredJson(FANARTS_KEY, { items: {} });
  if (!fanartsCache || typeof fanartsCache !== "object" || !fanartsCache.items) fanartsCache = { items: {} };
  return fanartsCache;
}
async function saveFanarts() {
  if (!isDatabaseReady()) throw new Error("La base de datos no está disponible.");
  await setStoredJson(FANARTS_KEY, fanartsCache || { items: {} });
}

async function loadDeveloperMetrics() {
  if (developerMetricsCache) return developerMetricsCache;
  const stored = await getStoredJson(DEVELOPER_METRICS_KEY, { days: {} });
  developerMetricsCache = stored && typeof stored === "object" && !Array.isArray(stored) && stored.days
    ? stored : { days: {} };
  return developerMetricsCache;
}
function scheduleDeveloperMetricsSave() {
  if (!isDatabaseReady() || developerMetricsSaveTimer) return;
  developerMetricsSaveTimer = setTimeout(() => {
    developerMetricsSaveTimer = null;
    const snapshot = structuredClone(developerMetricsCache || { days: {} });
    developerMetricsWritePromise = developerMetricsWritePromise.catch(() => {}).then(() => setStoredJson(DEVELOPER_METRICS_KEY, snapshot));
    developerMetricsWritePromise.catch(error => console.error("[BIXIE][WEB-METRICS] No se pudieron guardar las visitas:", error.message));
  }, METRICS_SAVE_DEBOUNCE_MS);
  developerMetricsSaveTimer.unref?.();
}
export async function flushWebMetrics() {
  if (metricsSaveTimer) { clearTimeout(metricsSaveTimer); metricsSaveTimer = null; }
  if (developerMetricsSaveTimer) { clearTimeout(developerMetricsSaveTimer); developerMetricsSaveTimer = null; }
  if (isDatabaseReady()) {
    if (metricsCache) metricsWritePromise = metricsWritePromise.catch(() => {}).then(() => setStoredJson(METRICS_KEY, structuredClone(metricsCache)));
    if (developerMetricsCache) developerMetricsWritePromise = developerMetricsWritePromise.catch(() => {}).then(() => setStoredJson(DEVELOPER_METRICS_KEY, structuredClone(developerMetricsCache)));
  }
  await Promise.all([metricsWritePromise, developerMetricsWritePromise]);
}
export async function recordWebsiteVisit(pathname = "/") {
  if (!isDatabaseReady()) return false;
  const data = await loadDeveloperMetrics();
  const today = utcDay();
  const day = data.days[today] ||= { views: 0, pages: {} };
  data.totalViews = Math.max(0, Number(data.totalViews) || 0) + 1;
  day.views = (Number(day.views) || 0) + 1;
  const page = safeText(pathname, 120) || "/";
  day.pages[page] = (Number(day.pages[page]) || 0) + 1;
  const oldDays = Object.keys(data.days).sort();
  while (oldDays.length > 90) delete data.days[oldDays.shift()];
  scheduleDeveloperMetricsSave();
  return true;
}
async function getDeveloperMetrics(client) {
  const website = await loadDeveloperMetrics();
  const today = utcDay();
  let websiteViews = Math.max(0, Number(website.totalViews) || 0), websiteViewsToday = 0;
  const pageTotals = {};
  for (const [date, day] of Object.entries(website.days || {})) {
    const views = Math.max(0, Number(day.views) || 0);
    if (date === today) websiteViewsToday = views;
    for (const [page, count] of Object.entries(day.pages || {})) pageTotals[page] = (pageTotals[page] || 0) + Math.max(0, Number(count) || 0);
  }
  const serverMetrics = await loadMetrics();
  const botTotals = { messages: 0, joins: 0, leaves: 0, bumps: 0 };
  for (const guild of Object.values(serverMetrics.guilds || {})) {
    for (const day of Object.values(guild.days || {})) {
      for (const key of Object.keys(botTotals)) botTotals[key] += Math.max(0, Number(day[key]) || 0);
    }
  }
  const moderation = await getStoredJson("moderation-data.json", { guilds: {} }).catch(() => ({ guilds: {} }));
  let automodActions = 0;
  for (const guild of Object.values(moderation?.guilds || {})) {
    automodActions += Math.max(0, Number(guild.automodActionsTotal) || (Array.isArray(guild.cases) ? guild.cases : []).filter(entry => /automod|anti-raid|automática/i.test(String(entry.action || ""))).length);
  }
  const config = JSON.parse(readFileSync(new URL("../developers.json", import.meta.url), "utf8"));
  const guildCount = client.isReady() ? client.guilds.cache.size : 0;
  const memberCount = client.isReady() ? client.guilds.cache.reduce((sum, guild) => sum + (Number(guild.memberCount) || 0), 0) : 0;
  const enabledAutoModGuilds = client.isReady() ? [...client.guilds.cache.values()].filter(guild => {
    try { const s=getAutoModerationDashboardSettings(guild.id); return s.enabled || s.raidEnabled || s.banWaveEnabled || s.unbanWaveEnabled || s.kickWaveEnabled || s.timeoutWaveEnabled || s.untimeoutWaveEnabled; } catch { return false; }
  }).length : 0;
  return {
    website: { views: websiteViews, viewsToday: websiteViewsToday, topPages: Object.entries(pageTotals).sort((a,b) => b[1]-a[1]).slice(0,8).map(([path,views]) => ({ path, views })) },
    bot: { guilds: guildCount, members: memberCount, uptimeSeconds: Math.floor(process.uptime()), latencyMs: client.isReady() && Number.isFinite(client.ws.ping) ? Math.max(0, Math.round(client.ws.ping)) : null, memoryMb: Math.round(process.memoryUsage().rss / 1024 / 1024), ...botTotals },
    automod: { actions: automodActions, enabledGuilds: enabledAutoModGuilds },
    commands: getCommandUsageSummary(),
    collectedAt: new Date().toISOString()
  };
}

function isMollyDeveloper(userId) {
  try {
    const data = JSON.parse(readFileSync(new URL("../developers.json", import.meta.url), "utf8"));
    return Array.isArray(data.developers) && data.developers.some(item => String(item.id) === String(userId) && item.verified === true);
  } catch { return false; }
}

function setSessionCookie(res, token, secure) {
  res.cookie("bixie_session", token, {
    httpOnly: true,
    secure: Boolean(secure),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL
  });
}
function clearSessionCookie(res, secure) {
  res.clearCookie("bixie_session", {
    httpOnly: true,
    secure: Boolean(secure),
    sameSite: "lax",
    path: "/"
  });
}
async function getSession(req) {
  const token = cookieValue(req, "bixie_session");
  if (!token || token.length > 128) return null;
  const sessions = await loadSessions();
  const key = hash(token);
  const session = sessions[key];
  if (!session || Number(session.expiresAt) < Date.now()) {
    if (session) { delete sessions[key]; await saveSessions().catch(() => {}); }
    return null;
  }
  return { ...session, token, key };
}
function secureRequest(req) {
  const forwardedProto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim().toLowerCase();
  const publicUrl = String(process.env.PUBLIC_BASE_URL || process.env.DISCORD_REDIRECT_URL || "").trim().toLowerCase();
  return Boolean(req.secure || forwardedProto === "https" || publicUrl.startsWith("https://"));
}
function requireCsrf(req, res, session) {
  const supplied = req.get("x-csrf-token") || req.body?.csrfToken;
  if (!supplied || supplied.length > 128 || supplied !== session.csrfToken) {
    res.status(403).json({ error: "Validación de seguridad fallida. Recargá la página." });
    return false;
  }
  return true;
}
async function requireSession(req, res, next) {
  try {
    const session = await getSession(req);
    if (!session) return res.status(401).json({ error: "Tu sesión terminó. Volvé a conectar Discord para continuar." });
    req.mollySession = session;
    next();
  } catch (error) {
    console.error("[BIXIE][SESSION][ERROR]", { path: req.path, message: error.message, databaseReady: isDatabaseReady() });
    res.status(503).json({ error: "Oops, parece que hubo un pequeño problema. Intentá de nuevo en unos segundos." });
  }
}
function publicUser(user) {
  return {
    id: String(user.id),
    username: user.username,
    globalName: user.globalName || user.username,
    avatar: user.avatar || null,
    avatarUrl: avatarUrl(user)
  };
}
function avatarUrl(user) {
  if (!user?.id) return "https://cdn.discordapp.com/embed/avatars/0.png";
  if (!user.avatar) return "https://cdn.discordapp.com/embed/avatars/0.png";
  const extension = String(user.avatar).startsWith("a_") ? "gif" : "png";
  return "https://cdn.discordapp.com/avatars/" + encodeURIComponent(String(user.id)) + "/" + encodeURIComponent(String(user.avatar)) + "." + extension + "?size=128";
}
function userCanManageGuild(guildInfo) {
  try {
    const permissions = BigInt(guildInfo.permissions || "0");
    return guildInfo.owner === true ||
      (permissions & 0x8n) === 0x8n ||
      (permissions & 0x20n) === 0x20n;
  } catch { return false; }
}
function userCanInviteGuild(guildInfo) {
  try {
    const permissions = BigInt(guildInfo.permissions || "0");
    return guildInfo.owner === true || (permissions & 0x8n) === 0x8n || (permissions & 0x20n) === 0x20n;
  } catch { return false; }
}
async function authorizeGuild(client, session, guildId) {
  const id = String(guildId || "");
  const userId = String(session?.user?.id || "");
  if (!snowflake(id) || !snowflake(userId) || !(session?.managedGuildIds || []).includes(id)) return null;
  const guild = client?.guilds?.cache?.get(id);
  if (!guild) return null;
  // OAuth2 permissions are a snapshot. Refresh the member for each protected request.
  const member = await guild.members.fetch({ user: userId, force: true }).catch(() => null);
  if (!member || String(member.id) !== userId) return null;
  const canManage = String(guild.ownerId) === userId ||
    member.permissions.has(PermissionFlagsBits.Administrator) ||
    member.permissions.has(PermissionFlagsBits.ManageGuild);
  return canManage ? guild : null;
}
async function authorizeGuildMember(client, session, guildId) {
  if (!snowflake(String(guildId)) || !snowflake(String(session?.user?.id || ""))) return null;
  const guild = client.guilds.cache.get(String(guildId));
  if (!guild) return null;
  try {
    const member = await guild.members.fetch({ user: String(session.user.id), force: true });
    return member?.user?.id === String(session.user.id) ? guild : null;
  } catch {
    return null;
  }
}

function canDashboardAssignRole(guild, actorMember, botMember, role) {
  if (!guild || !actorMember || !botMember || !role ||
      role.managed || role.id === guild.id ||
      !botMember.permissions.has(PermissionFlagsBits.ManageRoles) ||
      role.position >= botMember.roles.highest.position) return false;
  const actorIsOwner = guild.ownerId === actorMember.id;
  const actorIsAdministrator = actorMember.permissions.has(PermissionFlagsBits.Administrator);
  if (actorIsOwner || actorIsAdministrator) return true;
  return actorMember.permissions.has(PermissionFlagsBits.ManageRoles) &&
    role.position < actorMember.roles.highest.position;
}
async function validateDashboardRoleIds(guild, userId, values) {
  const ids=[...new Set((Array.isArray(values)?values:[]).map(String).filter(Boolean))];
  if(!ids.length)return {ok:true,ids};
  const [actor,bot,roles]=await Promise.all([
    guild.members.fetch({user:String(userId),force:true}).catch(()=>null),
    guild.members.fetchMe().catch(()=>guild.members.me||null),
    guild.roles.fetch()
  ]);
  if(!actor)return {ok:false,status:403,error:"No se pudo confirmar tu cuenta en este servidor."};
  const actorCanManage=guild.ownerId===actor.id||
    actor.permissions.has(PermissionFlagsBits.Administrator)||
    actor.permissions.has(PermissionFlagsBits.ManageRoles);
  if(!actorCanManage)return {ok:false,status:403,error:"Necesitas Gestionar roles para seleccionar roles que puedas otorgar."};
  if(!bot?.permissions.has(PermissionFlagsBits.ManageRoles))return {ok:false,status:400,error:"Bixie necesita el permiso Gestionar roles."};
  for(const id of ids){
    const role=roles.get(id);
    if(!canDashboardAssignRole(guild,actor,bot,role))return {ok:false,status:400,error:"Uno de los roles seleccionados no existe o no puedes otorgarlo por permisos o jerarquía."};
  }
  return {ok:true,ids};
}
async function authorizeFormGuild(client, session, guildId) {
  const guild = await authorizeGuild(client, session, guildId);
  if (!guild) return null;
  const member = await guild.members.fetch(String(session.user.id)).catch(() => null);
  return member && canManageApplications(member) ? guild : null;
}
function validInvite(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (url.hostname === "discord.gg" || url.hostname === "www.discord.gg" || url.hostname === "discord.com" || url.hostname === "www.discord.com") && (url.hostname.includes("discord.gg") || url.pathname.startsWith("/invite/"));
  } catch { return false; }
}
function validHttps(value) {
  if (!value) return true;
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}
function validHttpsOrUserAvatar(value) {
  return String(value || "").trim().toLowerCase() === "{user}" || validHttps(value);
}
function fillUserAvatarUrl(value, member) {
  const avatarUrl = member?.user?.displayAvatarURL?.({ extension: "png", size: 512 }) || "";
  return String(value || "").replace(/\{user\}/gi, avatarUrl);
}

const apiRequestWindows = new Map();
function webApiRateLimit(req, res, next) {
  const now = Date.now();
  const key = String(req.ip || req.socket?.remoteAddress || "unknown").slice(0, 128);
  let bucket = apiRequestWindows.get(key);
  if (!bucket || now - bucket.startedAt >= 60_000) bucket = { startedAt: now, count: 0 };
  bucket.count += 1;
  apiRequestWindows.set(key, bucket);
  if (apiRequestWindows.size > 10000) {
    for (const [ip, entry] of apiRequestWindows) if (now - entry.startedAt > 120_000) apiRequestWindows.delete(ip);
    while (apiRequestWindows.size > 10000) apiRequestWindows.delete(apiRequestWindows.keys().next().value);
  }
  if (bucket.count > 300) {
    res.setHeader("Retry-After", String(Math.max(1, Math.ceil((60_000 - (now - bucket.startedAt)) / 1000))));
    return res.status(429).json({ error: "Se alcanzó el límite temporal de solicitudes. Esperá un momento y volvé a intentar." });
  }
  return next();
}
export function mountWebPortal(app, client) {
  portalClient = client;
  configurePageBuilder(client);
  app.use("/api", webApiRateLimit);

  const resolvePageBuilderGuild = async (req, res, guildId) => {
    const id = String(guildId || "");
    const sessionGuilds = Array.isArray(req.mollySession?.guilds) ? req.mollySession.guilds : [];
    if (!snowflake(id) || !sessionGuilds.some(item => String(item.id) === id)) {
      res.status(403).json({ error: "Ese servidor no pertenece a la cuenta de Discord conectada." });
      return null;
    }
    const guild = client?.guilds?.cache?.get(id) || await client?.guilds?.fetch(id).catch(() => null);
    if (!guild) {
      res.status(403).json({ error: "Bixie no está instalada en este servidor. Agrégala desde el selector y vuelve a intentarlo." });
      return null;
    }
    const member = await guild.members.fetch({ user: String(req.mollySession.user.id), force: true }).catch(() => null);
    if (!member) {
      res.status(403).json({ error: "Tu cuenta ya no pertenece a este servidor." });
      return null;
    }
    return guild;
  };

  app.get("/api/page-builder/guilds", requireSession, async (req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    try {
      if (!client?.isReady?.()) return res.status(503).json({ error: "Bixie todavía está conectándose a Discord." });
      const candidates = (Array.isArray(req.mollySession.guilds) ? req.mollySession.guilds : [])
        .filter(item => snowflake(String(item.id)));
      const guilds = [];
      for (const item of candidates) {
        const id = String(item.id);
        const guild = client.guilds.cache.get(id);
        if (guild) {
          const member = await guild.members.fetch({ user: String(req.mollySession.user.id), force: true }).catch(() => null);
          if (!member) continue;
        }
        const canInvite = userCanManageGuild(item);
        const inviteParams = new URLSearchParams({
          client_id: String(process.env.DISCORD_CLIENT_ID || ""),
          scope: "bot applications.commands",
          permissions: "101392",
          guild_id: id,
          disable_guild_select: "true"
        });
        guilds.push({
          id,
          name: String(guild?.name || item.name || ("Servidor · " + id.slice(-4))),
          icon: guild?.iconURL?.({ size: 128, extension: "png" }) ||
            (item.icon ? "https://cdn.discordapp.com/icons/" + id + "/" + item.icon + ".png?size=128" : null),
          installed: Boolean(guild),
          inviteUrl: guild || !canInvite ? null : "https://discord.com/oauth2/authorize?" + inviteParams.toString()
        });
      }
      return res.json({ guilds });
    } catch (error) {
      console.error("[BIXIE][PAGE-BUILDER][GUILDS]", error.message);
      return res.status(503).json({ error: "No se pudieron consultar tus servidores de Discord." });
    }
  });

  app.get("/api/page-builder/access", requireSession, async (req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    try {
      const guildId = String(req.query.guildId || "");
      if (!await resolvePageBuilderGuild(req, res, guildId)) return;
      const access = await getPageBuilderAccess(req.mollySession.user.id, guildId);
      return res.json({ access, csrfToken: req.mollySession.csrfToken });
    } catch (error) {
      console.error("[BIXIE][PAGE-BUILDER][ACCESS]", error.message);
      return res.status(error.status || 503).json({ error: error.message || "No se pudo comprobar el servidor seleccionado." });
    }
  });

  app.get("/api/page-builder/projects", requireSession, async (req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    try {
      const guildId = String(req.query.guildId || "");
      if (!await resolvePageBuilderGuild(req, res, guildId)) return;
      const access = await getPageBuilderAccess(req.mollySession.user.id, guildId);
      const projects = await getPageBuilderProjects(req.mollySession.user.id, guildId);
      return res.json({ projects, access });
    } catch (error) {
      console.error("[BIXIE][PAGE-BUILDER][PROJECTS]", error.message);
      return res.status(error.status || 503).json({ error: error.message || "No se pudieron cargar los proyectos desde Discord." });
    }
  });

  app.post("/api/page-builder/preview", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    try {
      const guildId = String(req.body?.guildId || "");
      if (!await resolvePageBuilderGuild(req, res, guildId)) return;
      await getPageBuilderAccess(req.mollySession.user.id, guildId);
      const project = {
        ...sanitizePageBuilderProject(req.body?.project || {}),
        guildId,
        ownerId: String(req.mollySession.user.id)
      };
      const pageId = String(req.body?.pageId || "home");
      const document = buildPageDocument(project, pageId, { preview: true });
      return res.json({ document });
    } catch (error) {
      return res.status(error.status || 400).json({ error: error.message || "No se pudo preparar la vista previa." });
    }
  });

  app.post("/api/page-builder/projects", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    try {
      const guildId = String(req.body?.guildId || "");
      if (!await resolvePageBuilderGuild(req, res, guildId)) return;
      const project = await savePageBuilderProject(req.mollySession.user.id, guildId, req.body?.project || req.body || {});
      return res.status(201).json({
        ok: true, project,
        url: project.published ? getPageBuilderPublicUrl(guildId, req.mollySession.user.id, project.slug) : null
      });
    } catch (error) {
      return res.status(error.status || 400).json({ error: error.message || "No se pudo guardar el proyecto." });
    }
  });

  app.put("/api/page-builder/projects/:projectId", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    try {
      const guildId = String(req.body?.guildId || "");
      if (!await resolvePageBuilderGuild(req, res, guildId)) return;
      const project = await savePageBuilderProject(req.mollySession.user.id, guildId, req.body?.project || req.body || {}, req.params.projectId);
      return res.json({
        ok: true, project,
        url: project.published ? getPageBuilderPublicUrl(guildId, req.mollySession.user.id, project.slug) : null
      });
    } catch (error) {
      return res.status(error.status || 400).json({ error: error.message || "No se pudo actualizar el proyecto." });
    }
  });

  app.delete("/api/page-builder/projects/:projectId", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    try {
      const guildId = String(req.body?.guildId || "");
      if (!await resolvePageBuilderGuild(req, res, guildId)) return;
      await deletePageBuilderProject(req.mollySession.user.id, guildId, req.params.projectId);
      return res.json({ ok: true });
    } catch (error) {
      return res.status(error.status || 400).json({ error: error.message || "No se pudo eliminar el proyecto." });
    }
  });

  app.post("/api/page-builder/projects/:projectId/publish", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    try {
      const guildId = String(req.body?.guildId || "");
      if (!await resolvePageBuilderGuild(req, res, guildId)) return;
      const project = await setPageBuilderProjectPublished(req.mollySession.user.id, guildId, req.params.projectId, true);
      return res.json({
        ok: true, project,
        url: getPageBuilderPublicUrl(guildId, req.mollySession.user.id, project.slug)
      });
    } catch (error) {
      return res.status(error.status || 400).json({ error: error.message || "No se pudo publicar la página." });
    }
  });

  app.post("/api/page-builder/projects/:projectId/unpublish", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    try {
      const guildId = String(req.body?.guildId || "");
      if (!await resolvePageBuilderGuild(req, res, guildId)) return;
      const project = await setPageBuilderProjectPublished(req.mollySession.user.id, guildId, req.params.projectId, false);
      return res.json({ ok: true, project, url: null });
    } catch (error) {
      return res.status(error.status || 400).json({ error: error.message || "No se pudo retirar la página." });
    }
  });

  app.get("/p/:guildId/:userId/:slug/:pageSlug", async (req, res) => {
    try {
      const project = await getPublishedPage(req.params.guildId, req.params.userId, req.params.slug, req.params.pageSlug);
      if (!project) return res.status(404).send("Esta página no existe o no está publicada.");
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Referrer-Policy", "no-referrer");
      return res.send(renderPublishedPageWrapper(project));
    } catch (error) {
      console.error("[BIXIE][PAGE-BUILDER][PUBLISH]", error.message);
      return res.status(503).send("No se pudo cargar esta página.");
    }
  });

  app.get("/p/:guildId/:userId/:slug", async (req, res) => {
    try {
      const project = await getPublishedPage(req.params.guildId, req.params.userId, req.params.slug);
      if (!project) return res.status(404).send("Esta página no existe o no está publicada.");
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Referrer-Policy", "no-referrer");
      return res.send(renderPublishedPageWrapper(project));
    } catch (error) {
      console.error("[BIXIE][PAGE-BUILDER][PUBLISH]", error.message);
      return res.status(503).send("No se pudo cargar esta página.");
    }
  });

  app.get("/babel", (_req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.sendFile("babel.html", { root: WEB_PUBLIC_DIR });
  });

  app.get("/api/babel/status", (_req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, public");
    return res.json(getBabelTowerStatus(80));
  });

  app.get("/api/babel/me", async (req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    try {
      const session = await getSession(req);
      if (!session?.user?.id) return res.json({ authenticated: false });
      return res.json({
        authenticated: true,
        user: session.user,
        csrfToken: session.csrfToken,
        cooldownRemainingMs: getBabelTowerCooldownForUser(session.user.id)
      });
    } catch (error) {
      console.error("[BIXIE][BABEL][SESSION]", error.message);
      return res.status(503).json({ authenticated: false, error: "No se pudo comprobar tu sesión." });
    }
  });

  app.get("/api/babel/events", (req, res) => {
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();
    res.write(": Torre de Babel conectada\n\n");
    const heartbeat = setInterval(() => {
      if (!res.writableEnded) res.write(": keep-alive\n\n");
    }, 25000);
    heartbeat.unref?.();
    const unsubscribe = subscribeBabelTowerUpdates(payload => {
      if (!res.writableEnded) res.write("data: " + JSON.stringify(payload) + "\n\n");
    });
    const close = () => {
      clearInterval(heartbeat);
      unsubscribe();
    };
    req.on("aborted", close);
    res.on("close", close);
  });

  app.post("/api/babel/blocks", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const user = req.mollySession.user || {};
    try {
      const result = await addBabelTowerBlock({
        userId: user.id,
        username: user.globalName || user.username || "Usuario",
        message: req.body?.message,
        shape: req.body?.shape,
        color: req.body?.color
      });
      if (!result.ok && result.error === "cooldown") {
        return res.status(429).json({
          error: "Ya aportaste un bloque. Podrás añadir otro cuando termine el tiempo de espera.",
          remainingMs: result.remainingMs
        });
      }
      if (!result.ok && result.error === "empty_message") {
        return res.status(400).json({ error: "Escribe un mensaje antes de añadir tu bloque." });
      }
      if (!result.ok) return res.status(400).json({ error: "No se pudo validar tu aportación." });
      return res.status(201).json({ ok: true, block: result.block, totalBlocks: result.totalBlocks });
    } catch (error) {
      console.error("[BIXIE][BABEL][CREATE]", error.message);
      return res.status(503).json({ error: "No se pudo guardar el bloque. No se ha añadido a la torre." });
    }
  });
  app.get("/api/developer/metrics", requireSession, async (req, res) => {
    const developerId = String(req.mollySession.user.id);
    if (!isMollyDeveloper(developerId)) return res.status(403).json({ error: "Acceso reservado al equipo de desarrollo." });
    try {
      const metrics = await getDeveloperMetrics(client);
      const config = JSON.parse(readFileSync(new URL("../developers.json", import.meta.url), "utf8"));
      const developer = (config.developers || []).find(item => String(item.id) === developerId && item.verified === true);
      metrics.automodBadgeTarget = Number(developer?.automodBadgeTarget) > 0 ? Number(developer.automodBadgeTarget) : null;
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
      return res.json({ ok: true, metrics });
    } catch (error) {
      console.error("[BIXIE][DEVELOPER][METRICS]", error.message);
      return res.status(503).json({ error: "No se pudieron cargar las métricas de desarrollo." });
    }
  });
  // /api/public-release se sirve desde index.js y lee package.json + release-notes.json.
  app.get("/my-profile", async (req, res) => {
    try {
      const session = await getSession(req);
      if (!session?.user?.id) return res.redirect("/auth/discord");
      return res.redirect("/profile/" + encodeURIComponent(session.user.id));
    } catch { return res.redirect("/auth/discord"); }
  });
  app.get("/economy", (_req, res) => res.redirect(301, "/"));
  app.get("/social", (_req, res) => res.redirect(301, "/"));
  app.get("/api/social/feed", requireSession, async (req, res) => {
    try {
      await refreshSocialStorage();
      const userId = String(req.mollySession.user.id);
      const entries = getSocialFeed(userId, 50);
      const suggestions = getSocialSuggestions(userId, 12);
      const ids = [...new Set([...entries.map(item => item.userId), ...suggestions.map(item => item.userId)])];
      const users = new Map();
      await Promise.all(ids.map(async id => { try { const user = await client.users.fetch(id); users.set(id, { id, name: user.globalName || user.username, username: user.username, avatarUrl: getSocialProfile(id).avatarUrl || avatarUrl(user) }); } catch {} }));
      const feed = entries.filter(item => users.has(item.userId)).map(item => ({ ...item, author: users.get(item.userId) }));
      const discover = suggestions.filter(item => users.has(item.userId)).map(item => ({ ...item, ...users.get(item.userId) }));
      res.setHeader("Cache-Control", "no-store, private");
      return res.json({ feed, discover, viewer: { id: userId, name: req.mollySession.user.globalName || req.mollySession.user.username, avatarUrl: req.mollySession.user.avatarUrl || "" } });
    } catch (error) { console.error("[BIXIE][SOCIAL][FEED]", error.message); return res.status(503).json({ error: "No se pudo cargar Social." }); }
  });
  app.post("/api/profiles/:userId/customize", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const userId = String(req.params.userId);
    if (!snowflake(userId) || userId !== String(req.mollySession.user.id)) return res.status(403).json({ error: "Solo podés editar tu propio perfil." });
    try {
      const profile = updateSocialProfile(userId, { bio: safeMultilineText(req.body?.bio, 190), status: safeText(req.body?.status, 60), color: safeText(req.body?.color, 7), avatarUrl: safeText(req.body?.avatarUrl, 500), bannerUrl: safeText(req.body?.bannerUrl, 500), backgroundColor: safeText(req.body?.backgroundColor, 7), backgroundTransparent: req.body?.backgroundTransparent === true, backgroundUrl: safeText(req.body?.backgroundUrl, 500), theme: safeText(req.body?.theme, 20), layout: safeText(req.body?.layout, 20) });
      await flushSocialStorage();
      return res.json({ ok: true, profile });
    } catch (error) { return res.status(400).json({ error: error.message || "No se pudo guardar el perfil." }); }
  });

  app.get("/api/races/catalog", (req,res) => res.json({races:getRaceCatalog(),mutations:getRaceMutations()}));
  app.post("/api/profiles/:userId/race/roll", requireSession, async (req,res) => {
    if (!requireCsrf(req,res,req.mollySession)) return;
    const userId=String(req.params.userId);
    if (!snowflake(userId)||userId!==String(req.mollySession.user.id)) return res.status(403).json({error:"Solo puedes girar por razas en tu propio perfil."});
    try { return res.json(await createWebRaceRoll(userId,req.body?.amount)); }
    catch(error) { return res.status(400).json({error:error.message||"No se pudo iniciar el giro."}); }
  });
  app.post("/api/profiles/:userId/race/choose", requireSession, async (req,res) => {
    if (!requireCsrf(req,res,req.mollySession)) return;
    const userId=String(req.params.userId);
    if (!snowflake(userId)||userId!==String(req.mollySession.user.id)) return res.status(403).json({error:"Solo puedes guardar razas en tu propio perfil."});
    try { return res.json(await chooseWebRaceResults(userId,req.body?.token,req.body?.indexes)); }
    catch(error) { return res.status(400).json({error:error.message||"No se pudo guardar la selección."}); }
  });
  app.post("/api/profiles/:userId/race/replace", requireSession, async (req,res) => {
    if (!requireCsrf(req,res,req.mollySession)) return;
    const userId=String(req.params.userId);
    if (!snowflake(userId)||userId!==String(req.mollySession.user.id)) return res.status(403).json({error:"Solo puedes reemplazar razas en tu propio perfil."});
    try { return res.json(await replaceWebRaceSlots(userId,req.body?.token,req.body?.slots)); }
    catch(error) { return res.status(400).json({error:error.message||"No se pudieron reemplazar las razas."}); }
  });
  app.post("/api/profiles/:userId/race/reject", requireSession, async (req,res) => {
    if (!requireCsrf(req,res,req.mollySession)) return;
    const userId=String(req.params.userId);
    if (!snowflake(userId)||userId!==String(req.mollySession.user.id)) return res.status(403).json({error:"Solo puedes rechazar giros de tu propio perfil."});
    try { return res.json(await rejectWebRaceRoll(userId,req.body?.token)); }
    catch(error) { return res.status(400).json({error:error.message||"No se pudo rechazar el giro."}); }
  });
  app.post("/api/profiles/:userId/race/active", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const userId=String(req.params.userId);
    if (!snowflake(userId) || userId!==String(req.mollySession.user.id)) return res.status(403).json({error:"Solo puedes cambiar tu propia raza."});
    const slot=Number(req.body?.slot);
    if (!Number.isInteger(slot) || slot<0 || slot>2 || !await setActiveRace(userId,slot)) return res.status(400).json({error:"Ese espacio de raza no está disponible."});
    return res.json({ok:true,races:getRaceProfile(userId)});
  });
  app.get("/profile/:userId", (req, res) => {
    if (!snowflake(String(req.params.userId))) return res.status(404).send("Perfil no encontrado.");
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.sendFile("profile.html", { root: WEB_PUBLIC_DIR });
  });
  app.get("/api/profiles/:userId", async (req, res) => {
    const userId = String(req.params.userId);
    if (!snowflake(userId)) return res.status(404).json({ error: "Perfil no encontrado." });
    try {
      await refreshSocialStorage();
      const user = await client.users.fetch(userId, { force: true });
      let viewerId = "";
      try { viewerId = (await getSession(req))?.user?.id || ""; } catch {}
      const profile = getSocialProfile(userId);
      const legacy = getProfile(userId);
      const profileStats = {
        stars: Number(legacy.stars) || 0,
        interactions: {
          given: Object.entries(legacy.interactions?.given || {}).filter(([, count]) => Number(count) > 0).map(([name, count]) => ({ name, count: Number(count) || 0 })),
          received: Object.entries(legacy.interactions?.received || {}).filter(([, count]) => Number(count) > 0).map(([name, count]) => ({ name, count: Number(count) || 0 }))
        },
        gifs: { sent: Number(legacy.gifs?.sent) || 0, received: Number(legacy.gifs?.received) || 0 },
        activity: {
          messages: Number(legacy.stats?.messages) || 0,
          commands: Number(legacy.stats?.commands) || 0,
          summaries: Number(legacy.stats?.summaries) || 0
        }
      };
      const engagementRows = [...client.guilds.cache.keys()].map(guildId => getEngagementProfile(guildId, userId));
      const achievements = new Map();
      const pets = new Set();
      const petDetails = new Map();
      for (const item of engagementRows) {
        for (const achievement of item.achievements || []) achievements.set(String(achievement.id || achievement.label), { id: achievement.id || achievement.label, label: achievement.label, emoji: achievement.emoji || "🏅" });
        for (const pet of item.pets || []) pets.add(String(pet));
        for (const pet of item.petDetails || []) petDetails.set(String(pet.id), pet);
      }
      const engagement = {
        messages: engagementRows.reduce((sum, item) => sum + (Number(item.messages) || 0), 0),
        commands: engagementRows.reduce((sum, item) => sum + (Number(item.commands) || 0), 0),
        achievements: [...achievements.values()],
        pets: [...pets], petDetails: [...petDetails.values()]
      };
      const community = await loadCommunity();
      const publicBadges = [...(isVerifiedDeveloperProfile(user.id)?.badges || [])];
      if (community.moderatorIds.includes(String(user.id))) publicBadges.push("moderator");
      const economy = getGlobalEconomyProfile(userId);
      if (economy) {
        const ranking = getGlobalEconomyRank(userId);
        economy.rank = ranking?.rank ?? null;
        economy.rankedUsers = ranking?.total ?? 0;
      }
      return res.json({
        user: { id: user.id, username: user.username, globalName: user.globalName || user.username, avatarUrl: profile.avatarUrl || avatarUrl(user), badges: [...new Set(publicBadges)] },
        profile, profileStats, engagement, economy, races: viewerId === userId ? getRaceProfile(userId) : null,
        updates: getSocialUpdates(userId), authenticated: Boolean(viewerId), isOwner: viewerId === userId, isDeveloper: viewerId === userId && isMollyDeveloper(viewerId),
        following: Boolean(viewerId && viewerId !== userId && isFollowing(viewerId, userId))
      });
    } catch { return res.status(404).json({ error: "No se pudo encontrar este perfil de Discord." }); }
  });
  app.post("/api/profiles/:userId/follow", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const userId = String(req.params.userId), followerId = String(req.mollySession.user.id);
    if (!snowflake(userId) || userId === followerId) return res.status(400).json({ error: "No podés seguir ese perfil." });
    try {
      await refreshSocialStorage();
      await client.users.fetch(userId);
    } catch { return res.status(404).json({ error: "Ese perfil no está disponible." }); }
    updateSocialIdentity(followerId, {
      username: req.mollySession.user.username,
      globalName: req.mollySession.user.globalName || req.mollySession.user.username,
      avatarUrl: req.mollySession.user.avatarUrl || ""
    });
    const following = toggleFollow(followerId, userId);
    await flushSocialStorage();
    return res.json({ ok: true, following, profile: getSocialProfile(userId) });
  });
  app.get("/api/profiles/:userId/follow-activity", async (req, res) => {
    const userId = String(req.params.userId);
    if (!snowflake(userId)) return res.status(400).json({ error: "Perfil no válido." });
    try {
      await refreshSocialStorage();
      const events = getSocialFollowActivity(userId, 30);
      const ids = [...new Set(events.flatMap(event => [event.followerId, event.targetId]))];
      const users = {};
      await Promise.all(ids.map(async id => {
        try {
          const user = await client.users.fetch(id);
          const saved = getSocialIdentity(id);
          const resolvedAvatar = getSocialProfile(id).avatarUrl || saved.avatarUrl || avatarUrl(user);
          updateSocialIdentity(id, { username: user.username, globalName: user.globalName || user.username, avatarUrl: resolvedAvatar });
          users[id] = { id, username: user.username, globalName: user.globalName || user.username, avatarUrl: resolvedAvatar };
        } catch {}
      }));
      return res.json({ events: events.filter(event => users[event.followerId] && users[event.targetId]).map(event => ({ ...event, follower: users[event.followerId], target: users[event.targetId] })) });
    } catch { return res.status(503).json({ error: "No se pudo cargar la actividad de seguimiento." }); }
  });
  app.get("/api/profiles/:userId/connections", async (req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    const userId = String(req.params.userId), kind = String(req.query.kind || "");
    if (!snowflake(userId) || !["followers", "following"].includes(kind)) return res.status(400).json({ error: "Lista de perfiles no válida." });
    try {
      await refreshSocialStorage();
      const ids = getSocialConnections(userId, kind).slice().reverse().slice(0, 100);
      // Si el visitante actual forma parte de la lista, aprovechar su sesión OAuth
      // para completar la identidad guardada incluso para seguimientos antiguos.
      try {
        const session = await getSession(req);
        const viewer = session?.user;
        if (viewer?.id) {
          updateSocialIdentity(String(viewer.id), {
            username: viewer.username,
            globalName: viewer.globalName || viewer.username,
            avatarUrl: viewer.avatarUrl || ""
          });
          await flushSocialStorage();
        }
      } catch {}
      const users = await Promise.all(ids.map(async id => {
        const saved = getSocialIdentity(id);
        try {
          const user = await client.users.fetch(id);
          const resolvedAvatar = getSocialProfile(id).avatarUrl || saved.avatarUrl || avatarUrl(user);
          updateSocialIdentity(id, {
            username: user.username,
            globalName: user.globalName || user.username,
            avatarUrl: resolvedAvatar
          });
          return { id, username: user.username, globalName: user.globalName || user.username, avatarUrl: resolvedAvatar };
        } catch {
          if (saved.username || saved.globalName) return { id, username: saved.username || "Usuario", globalName: saved.globalName || saved.username || "Usuario", avatarUrl: saved.avatarUrl || getSocialProfile(id).avatarUrl || "" };
          return { id, username: "Usuario de Discord", globalName: "Usuario de Discord", avatarUrl: getSocialProfile(id).avatarUrl || "" };
        }
      }));
      return res.json({ kind, users: users.filter(Boolean), total: getSocialConnections(userId, kind).length });
    } catch { return res.status(503).json({ error: "No se pudo cargar la lista de perfiles." }); }
  });
  app.post("/api/profiles/:userId/updates", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const userId = String(req.params.userId);
    if (!snowflake(userId) || userId !== String(req.mollySession.user.id)) return res.status(403).json({ error: "Solo podés publicar novedades en tu propio perfil." });
    const now = Date.now(), previous = socialUpdateRate.get(userId) || [], recent = previous.filter(time => now - time < 60 * 60 * 1000);
    if (recent.length >= 3) return res.status(429).json({ error: "Podés publicar hasta 3 novedades por hora." });
    let attachments = [];
    try {
      attachments = socialAttachments(req.body?.attachments);
      if (attachments.some(file => !file.type.startsWith("image/"))) throw new Error("Las novedades solo admiten imágenes.");
      if (attachments.reduce((sum,file)=>sum+file.size,0) > 3*1024*1024) throw new Error("Las imágenes no pueden superar 3 MB en total.");
    } catch (error) { return res.status(400).json({ error: error.message }); }
    let update;
    try { update = publishSocialUpdate(userId, safeText(req.body?.text, 280), attachments); await flushSocialStorage(); }
    catch (error) { return res.status(400).json({ error: error.message }); }
    recent.push(now); socialUpdateRate.set(userId, recent);
    let sent = 0, failed = 0;
    const recipients = [...new Set(update.followers)].filter(id => id !== userId);
    const publicBaseUrl = String(process.env.PUBLIC_BASE_URL || "").replace(/\/+$/, "");
    for (let i = 0; i < recipients.length; i += 5) {
      const batch = recipients.slice(i, i + 5);
      const results = await Promise.all(batch.map(async id => {
        try {
          const follower = await client.users.fetch(id);
          await follower.send({ content: "💌 **Nueva actualización de " + safeText(req.mollySession.user.globalName || req.mollySession.user.username, 80) + "**\n\n" + (update.text || "Compartió una imagen.") + (publicBaseUrl ? "\n\nVer perfil: " + publicBaseUrl + "/profile/" + userId : ""), allowedMentions: { parse: [] } });
          return true;
        } catch { return false; }
      }));
      sent += results.filter(Boolean).length; failed += results.length - results.filter(Boolean).length;
    }
    return res.status(201).json({ ok: true, update: { id:update.id, text:update.text, attachments:update.attachments, createdAt:update.createdAt, expiresAt:update.expiresAt }, notifications: { sent, failed } });
  });
  app.put("/api/profiles/:userId/updates/:updateId", requireSession, async (req,res) => {
    if (!requireCsrf(req,res,req.mollySession)) return;
    const userId=String(req.params.userId);
    if (!snowflake(userId) || userId!==String(req.mollySession.user.id)) return res.status(403).json({error:"Solo podés editar tus propias novedades."});
    let attachments;
    if (req.body?.attachments !== undefined) {
      try { attachments=socialAttachments(req.body.attachments); if(attachments.some(file=>!file.type.startsWith("image/"))||attachments.reduce((sum,file)=>sum+file.size,0)>3*1024*1024) throw new Error("Adjuntá solo imágenes de hasta 3 MB en total."); }
      catch(error){return res.status(400).json({error:error.message});}
    }
    try { const update=editSocialUpdate(userId,req.params.updateId,safeText(req.body?.text,280),attachments); await flushSocialStorage(); return res.json({ok:true,update}); }
    catch(error){return res.status(404).json({error:error.message});}
  });
  app.delete("/api/profiles/:userId/updates/:updateId", requireSession, async (req,res) => {
    if (!requireCsrf(req,res,req.mollySession)) return;
    const userId=String(req.params.userId);
    if (!snowflake(userId) || userId!==String(req.mollySession.user.id)) return res.status(403).json({error:"Solo podés eliminar tus propias novedades."});
    try { deleteSocialUpdate(userId,req.params.updateId); await flushSocialStorage(); return res.json({ok:true}); }
    catch(error){return res.status(404).json({error:error.message});}
  });
  app.get("/api/dashboard/:guildId/forms", requireSession, async (req, res) => {
    const guild = await authorizeFormGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "No podés administrar este servidor." });
    return res.json({ forms: listWebApplicationForms(guild.id) });
  });
  app.post("/api/dashboard/:guildId/forms", requireSession, async (req,res)=>{
    const guild=await authorizeFormGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"No podés administrar este servidor."});
    if(!requireCsrf(req,res,req.mollySession))return;
    const member=await guild.members.fetch(req.mollySession.user.id).catch(()=>null);
    if(!member||!canManageApplications(member))return res.status(403).json({error:"Solo el personal autorizado del servidor puede crear formularios."});
    try{const form=createWebApplicationForm(guild.id,req.mollySession.user.id);await flushEngagementStorage();return res.status(201).json({ok:true,form});}
    catch(error){return res.status(400).json({error:error.message||"No se pudo crear el formulario."});}
  });
  app.put("/api/dashboard/:guildId/forms/:formId", requireSession, async (req,res)=>{
    const guild=await authorizeFormGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"No podés administrar este servidor."});
    if(!requireCsrf(req,res,req.mollySession))return;
    const member=await guild.members.fetch(req.mollySession.user.id).catch(()=>null);
    if(!member||!canManageApplicationForm(guild.id,req.params.formId,req.mollySession.user.id,member))return res.status(403).json({error:"Solo administradores y staff pueden modificar formularios."});
    const channelId=safeText(req.body?.channelId,20),responseChannelId=safeText(req.body?.responseChannelId,20);
    for(const id of [channelId,responseChannelId].filter(Boolean)){
      if(!snowflake(id))return res.status(400).json({error:"El ID del canal no es válido."});
      const channel=await guild.channels.fetch(id).catch(()=>null);
      if(!channel?.isTextBased()||channel.guildId!==guild.id)return res.status(400).json({error:"Elegí canales de texto de este servidor."});
    }
    try{
      const form=updateWebApplicationForm(guild.id,{title:req.body?.title,description:req.body?.description,questions:req.body?.questions,channelId,responseChannelId,mode:req.body?.mode,enabled:Array.isArray(req.body?.questions)?req.body.questions.length>0:undefined},req.params.formId);
      await flushEngagementStorage();return res.json({ok:true,form});
    }catch(error){return res.status(400).json({error:error.message||"No se pudo guardar el formulario."});}
  });
  app.delete("/api/dashboard/:guildId/forms/:formId",requireSession,async(req,res)=>{
    const guild=await authorizeFormGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"No podés administrar este servidor."});
    if(!requireCsrf(req,res,req.mollySession))return;
    const member=await guild.members.fetch(req.mollySession.user.id).catch(()=>null);
    if(!member||!canManageApplicationForm(guild.id,req.params.formId,req.mollySession.user.id,member))return res.status(403).json({error:"Solo administradores y staff pueden eliminar formularios."});
    try{await deleteApplicationForm(client,guild.id,req.params.formId);return res.json({ok:true});}
    catch(error){return res.status(400).json({error:error.message||"No se pudo eliminar el formulario."});}
  });
  app.post("/api/dashboard/:guildId/forms/:formId/publish",requireSession,async(req,res)=>{
    const guild=await authorizeFormGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"No podés administrar este servidor."});
    if(!requireCsrf(req,res,req.mollySession))return;
    const member=await guild.members.fetch(req.mollySession.user.id).catch(()=>null);
    if(!member||!canManageApplicationForm(guild.id,req.params.formId,req.mollySession.user.id,member))return res.status(403).json({error:"Solo administradores y staff pueden publicar formularios."});
    try{return res.json({ok:true,...await publishWebApplicationPanel(client,guild.id,req.params.formId)});}
    catch(error){return res.status(400).json({error:error.message||"No se pudo publicar el formulario."});}
  });
  app.put("/api/dashboard/:guildId/forms", requireSession, async (req, res) => {
    const guild = await authorizeFormGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "No podés administrar este servidor." });
    if (!requireCsrf(req, res, req.mollySession)) return;
    const member=await guild.members.fetch(req.mollySession.user.id).catch(()=>null);
    if(!member||!canManageApplications(member))return res.status(403).json({error:"Solo administradores y staff pueden gestionar formularios."});
    const channelId = safeText(req.body?.channelId, 20);
    const responseChannelId = safeText(req.body?.responseChannelId, 20);
    for (const id of [channelId,responseChannelId].filter(Boolean)) {
      if (!snowflake(id)) return res.status(400).json({ error: "El ID del canal no es válido." });
      const channel = await guild.channels.fetch(id).catch(() => null);
      if (!channel?.isTextBased() || channel.guildId !== guild.id) return res.status(400).json({ error: "Elegí canales de texto de este servidor." });
    }
    try {
      const form = updateWebApplicationForm(guild.id, {
        title: req.body?.title,
        description: req.body?.description,
        questions: req.body?.questions,
        channelId,
        responseChannelId,
        mode: req.body?.mode,
        enabled: Array.isArray(req.body?.questions) ? req.body.questions.length > 0 : undefined
      });
      await flushEngagementStorage();
      return res.json({ ok: true, form: getWebApplicationSettings(guild.id) });
    } catch (error) { return res.status(400).json({ error: error.message || "No se pudo guardar el formulario." }); }
  });
  app.delete("/api/dashboard/:guildId/forms", requireSession, async (req, res) => {
    const guild = await authorizeFormGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "No podés administrar este servidor." });
    if (!requireCsrf(req, res, req.mollySession)) return;
    const member=await guild.members.fetch(req.mollySession.user.id).catch(()=>null);
    if(!member||!canManageApplications(member))return res.status(403).json({error:"Solo administradores y staff pueden gestionar formularios."});
    try { const current=getWebApplicationSettings(guild.id); await deleteApplicationForm(client,guild.id,current?.id); return res.json({ok:true}); }
    catch (error) { return res.status(400).json({error:error.message||"No se pudo eliminar el formulario."}); }
  });
  app.post("/api/dashboard/:guildId/forms/publish", requireSession, async (req, res) => {
    const guild = await authorizeFormGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "No podés administrar este servidor." });
    if (!requireCsrf(req, res, req.mollySession)) return;
    const member=await guild.members.fetch(req.mollySession.user.id).catch(()=>null);
    if(!member||!canManageApplications(member))return res.status(403).json({error:"Solo administradores y staff pueden gestionar formularios."});
    try {
      const published = await publishWebApplicationPanel(client, guild.id);
      return res.json({ ok: true, ...published });
    } catch (error) { return res.status(400).json({ error: error.message || "No se pudo publicar el formulario." }); }
  });
  app.get("/apply/:guildId/:formId",(req,res)=>{
    if(!snowflake(String(req.params.guildId))||!getWebApplicationForm(String(req.params.guildId),String(req.params.formId)))return res.status(404).send("Este formulario ya no está disponible.");
    res.setHeader("Cache-Control","no-store, no-cache, must-revalidate, private");res.sendFile("apply.html",{ root: WEB_PUBLIC_DIR });
  });
  app.get("/apply/:guildId",(req,res)=>{
    if(!snowflake(String(req.params.guildId)))return res.status(404).send("Cuestionario no encontrado.");
    res.setHeader("Cache-Control","no-store, no-cache, must-revalidate, private");res.sendFile("apply.html",{ root: WEB_PUBLIC_DIR });
  });
  app.get("/api/public-forms/:guildId",(req,res)=>{
    if(!snowflake(String(req.params.guildId)))return res.status(404).json({error:"Este cuestionario no está disponible."});
    const form=getWebApplicationForm(String(req.params.guildId));
    if(!form)return res.status(404).json({error:"Este cuestionario no está disponible."});
    res.setHeader("Cache-Control","no-store, private");return res.json({form});
  });
  app.post("/api/public-forms/:guildId/responses",async(req,res)=>{
    if(!snowflake(String(req.params.guildId)))return res.status(404).json({error:"Este cuestionario no está disponible."});
    const result=await submitWebApplication(String(req.params.guildId),String(req.body?.respondentId||""),String(req.body?.name||""),req.body?.answers);
    if(!result.ok)return res.status(result.status||400).json({error:result.error});
    if(result.submission)await notifyApplicationResponse(client,String(req.params.guildId),result.submission,result.formId).catch(error=>console.error("[BIXIE] No se pudo notificar la respuesta web:",error));
    return res.status(201).json({ok:true,message:"¡Respuesta enviada correctamente!"});
  });
  app.get("/api/public-forms/:guildId/:formId",(req,res)=>{
    if(!snowflake(String(req.params.guildId)))return res.status(404).json({error:"Este cuestionario no está disponible."});
    const form=getWebApplicationForm(String(req.params.guildId),String(req.params.formId));
    if(!form)return res.status(404).json({error:"Este cuestionario no está disponible."});
    res.setHeader("Cache-Control","no-store, private");return res.json({form});
  });
  app.post("/api/public-forms/:guildId/:formId/responses",async(req,res)=>{
    if(!snowflake(String(req.params.guildId)))return res.status(404).json({error:"Este cuestionario no está disponible."});
    const key = String(req.ip || req.socket?.remoteAddress || "unknown");
    const now = Date.now();
    const recent = (publicFormRate.get(key) || []).filter(time => now - time < 15 * 60 * 1000);
    if (recent.length >= 10) return res.status(429).json({ error: "Se alcanzó el límite temporal de respuestas. Intentá más tarde." });
    recent.push(now); publicFormRate.set(key, recent);
    const result = await submitWebApplication(String(req.params.guildId), String(req.body?.respondentId || ""), String(req.body?.name || ""), req.body?.answers,String(req.params.formId));
    if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
    if(result.submission)await notifyApplicationResponse(client,String(req.params.guildId),result.submission,String(req.params.formId)).catch(error=>console.error("[BIXIE] No se pudo notificar la respuesta web:",error));
    return res.status(201).json({ ok: true, message: "¡Respuesta enviada correctamente!" });
  });
  app.get("/verify", (_req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.setHeader("Pragma", "no-cache");
    res.sendFile("verify.html", { root: WEB_PUBLIC_DIR });
  });
  // ─────────────────────────────────────────────────────────
  // PUBLIC PAGES · Páginas HTML, documentación y dashboard.
  // ─────────────────────────────────────────────────────────
  app.get("/builder", (_req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.setHeader("Pragma", "no-cache");
    res.sendFile("builder.html", { root: WEB_PUBLIC_DIR });
  });
  app.get("/dashboard", (_req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.setHeader("Pragma", "no-cache");
    res.sendFile("dashboard.html", { root: WEB_PUBLIC_DIR });
  });
  app.get("/preferences", (_req, res) => res.redirect(301, "/"));
  app.get("/help", (_req, res) => { res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private"); res.setHeader("Pragma", "no-cache"); res.sendFile("help.html", { root: WEB_PUBLIC_DIR }); });
  app.get("/info", (_req, res) => { res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private"); res.setHeader("Pragma", "no-cache"); res.sendFile("help.html", { root: WEB_PUBLIC_DIR }); });
  app.get("/terms", (_req, res) => res.sendFile("terms.html", { root: WEB_PUBLIC_DIR }));
  app.get("/privacy", (_req, res) => res.sendFile("privacy.html", { root: WEB_PUBLIC_DIR }));
  app.get("/donate", (_req, res) => res.sendFile("donate.html", { root: WEB_PUBLIC_DIR }));
  app.get("/servers", (_req, res) => { res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private"); res.sendFile("servers.html", { root: WEB_PUBLIC_DIR }); });
  app.get("/bots", (_req, res) => { res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private"); res.sendFile("bots.html", { root: WEB_PUBLIC_DIR }); });
  app.get("/servers/:guildId", (req, res) => { if (!snowflake(String(req.params.guildId))) return res.redirect("/servers"); res.redirect(302, "/servers"); });
  app.get("/fanarts", (_req, res) => res.sendFile("fanarts.html", { root: WEB_PUBLIC_DIR }));
  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;
  const redirectUri = process.env.DISCORD_REDIRECT_URL;
  const sessionSecret = process.env.WEB_SESSION_SECRET;
  const oauthConfigured = Boolean(clientId && clientSecret && redirectUri && sessionSecret && sessionSecret.length >= 32);
  const oauthRequiredVariables = ["DISCORD_CLIENT_ID", "DISCORD_CLIENT_SECRET", "DISCORD_REDIRECT_URL", "WEB_SESSION_SECRET"];
  const oauthMissingVariables = oauthRequiredVariables.filter(key => !process.env[key] || (key === "WEB_SESSION_SECRET" && process.env[key].length < 32));
  const publicBaseUrl = String(process.env.PUBLIC_BASE_URL || "").trim().replace(/\/+$/, "");
  const oauthRedirectHost = (() => { try { return new URL(String(redirectUri || "")).host; } catch { return null; } })();
  const publicBaseHost = (() => { try { return new URL(publicBaseUrl).host; } catch { return null; } })();
  const oauthRedirectMatchesPublicBase = publicBaseUrl
    ? String(redirectUri || "").replace(/\/+$/, "") === publicBaseUrl + "/auth/discord/callback"
    : null;

  // Public diagnostic: reports readiness and missing variable NAMES only, never secrets or values.
  app.get("/api/auth/status", (_req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    return res.json({
      oauthConfigured,
      missingVariables: oauthMissingVariables,
      databaseReady: isDatabaseReady(),
      redirectHost: oauthRedirectHost,
      publicBaseHost,
      redirectMatchesPublicBase: oauthRedirectMatchesPublicBase
    });
  });

  app.get("/auth/discord", (req, res) => {
    if (!oauthConfigured) {
      console.error("[BIXIE][OAUTH][CONFIG] Faltan variables: " + ["DISCORD_CLIENT_ID","DISCORD_CLIENT_SECRET","DISCORD_REDIRECT_URL","WEB_SESSION_SECRET"].filter((key) => !process.env[key] || (key === "WEB_SESSION_SECRET" && process.env[key].length < 32)).join(", "));
      return res.status(503).send("El inicio de sesión todavía no está configurado. Revisá la configuración OAuth de Discord y la URL de retorno en Altare.");
    }
    const state = randomToken();
    const requestedServer = String(req.query.server || "");
    const requestedNext = String(req.query.next || "");
    const requestedVerifier=String(req.query.verifier||"");
    const verifierQuery=/^[a-f0-9]{16}$/.test(requestedVerifier)?"&verifier="+requestedVerifier:"";
    const next=requestedNext==="babel"?"/babel":requestedNext==="verify"&&snowflake(requestedServer)?"/verify?guild="+requestedServer+verifierQuery:["servers","bots","dashboard","builder"].includes(requestedNext)?"/"+requestedNext:snowflake(requestedServer)?"/dashboard?server="+requestedServer:"/dashboard";
    res.setHeader("Set-Cookie", [
      "bixie_oauth_state=" + encodeURIComponent(state) + "; Path=/auth/discord; HttpOnly; SameSite=Lax; Max-Age=600" + (secureRequest(req) ? "; Secure" : ""),
      "bixie_oauth_next=" + encodeURIComponent(next) + "; Path=/auth/discord; HttpOnly; SameSite=Lax; Max-Age=600" + (secureRequest(req) ? "; Secure" : "")
    ]);
    const params = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, response_type: "code", scope: "identify guilds guilds.join", state, prompt: "consent" });
    res.redirect("https://discord.com/oauth2/authorize?" + params.toString());
  });

  app.get("/auth/discord/callback", async (req, res) => {
    if (!oauthConfigured) return res.status(503).send("OAuth de Discord no configurado.");
    const { code, state, error } = req.query;
    const expectedState = cookieValue(req, "bixie_oauth_state");
    const savedNext = cookieValue(req, "bixie_oauth_next");
    const oauthNext=["/servers","/bots","/dashboard","/babel","/builder"].includes(savedNext)?savedNext:/^\/dashboard\?server=\d{17,20}$/.test(savedNext)||/^\/verify\?guild=\d{17,20}(?:&verifier=[a-f0-9]{16})?$/.test(savedNext)?savedNext:"/dashboard";
    res.append("Set-Cookie", "bixie_oauth_state=; Path=/auth/discord; HttpOnly; SameSite=Lax; Max-Age=0" + (secureRequest(req) ? "; Secure" : ""));
    res.append("Set-Cookie", "bixie_oauth_next=; Path=/auth/discord; HttpOnly; SameSite=Lax; Max-Age=0" + (secureRequest(req) ? "; Secure" : ""));
    if (error || !code || !state || !expectedState || String(state) !== expectedState) {
      console.error("[BIXIE][OAUTH][STATE] Callback rechazado", { discordError: error || null, hasCode: Boolean(code), hasState: Boolean(state), hasStateCookie: Boolean(expectedState), stateMatches: Boolean(state && expectedState && String(state) === expectedState) });
      return res.redirect("/dashboard?login=state_error");
    }
    let oauthStage = "token_exchange";
    try {
      const tokenResponse = await fetch("https://discord.com/api/v10/oauth2/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, grant_type: "authorization_code", code: String(code), redirect_uri: redirectUri })
      });
      if (!tokenResponse.ok) {
        const details = await tokenResponse.text().catch(() => "");
        throw new Error("Discord token endpoint HTTP " + tokenResponse.status + (details ? ": " + details.slice(0, 350) : ""));
      }
      const tokenData = await tokenResponse.json();
      if (!tokenData.access_token) throw new Error("Discord respondió sin access_token.");
      oauthStage = "discord_user_and_guilds"; 
      const headers = { Authorization: "Bearer " + tokenData.access_token };
      const userResponse = await fetch("https://discord.com/api/v10/users/@me", { headers });
      if (!userResponse.ok) throw new Error("Discord API user HTTP " + userResponse.status);
      const user = await userResponse.json();
      const guilds = [];
      let before = null;
      const seenGuildIds = new Set();
      for (let page = 0; page < 25; page++) {
        const query = new URLSearchParams({ limit: "200" });
        if (before) query.set("before", before);
        const guildResponse = await fetch("https://discord.com/api/v10/users/@me/guilds?" + query.toString(), { headers });
        if (!guildResponse.ok) throw new Error("Discord API guilds HTTP " + guildResponse.status);
        const batch = await guildResponse.json();
        if (!Array.isArray(batch)) throw new Error("Discord devolvió una lista de servidores no válida.");
        for (const item of batch) {
          const id = String(item?.id || "");
          if (snowflake(id) && !seenGuildIds.has(id)) {
            seenGuildIds.add(id);
            guilds.push(item);
          }
        }
        if (batch.length < 200) break;
        const nextBefore = String(batch[batch.length - 1]?.id || "");
        if (!snowflake(nextBefore) || nextBefore === before) break;
        before = nextBefore;
      }
      oauthStage = "guild_join";
      const homeGuildId = String(process.env.BIXIE_HOME_GUILD_ID || "1578155596480249927");
      let homeGuildJoin = "failed";
      try {
        const homeGuild = await client.guilds.fetch(homeGuildId);
        const existingMember = await homeGuild.members.fetch(user.id).catch(() => null);
        if (existingMember) {
          homeGuildJoin = "already_member";
        } else {
          await homeGuild.members.add(user.id, { accessToken: tokenData.access_token });
          homeGuildJoin = "joined";
        }
      } catch (joinError) {
        console.warn("[BIXIE][OAUTH][GUILD_JOIN] No se pudo incorporar al usuario al servidor oficial:", {
          guildId: homeGuildId,
          userId: user.id,
          message: joinError.message
        });
      }
      oauthStage = "database_session_save";
      const managedGuilds = guilds.filter(userCanManageGuild).map(g => String(g.id));
      if (!isDatabaseReady()) throw new Error("La base de datos no está disponible para guardar tu sesión. Revisá que DATABASE_URL esté configurada en Altare y que PostgreSQL esté disponible.");
      const rawSession = randomToken();
      const sessions = await loadSessions();
      sessions[hash(rawSession)] = {
        user: publicUser(user),
        managedGuildIds: managedGuilds,
        managedGuilds: guilds.filter(userCanManageGuild).map(g => ({ id: String(g.id), name: String(g.name || "Servidor sin nombre"), icon: g.icon || null, owner: g.owner === true, permissions: String(g.permissions || "0") })),
        guilds: guilds.map(g => ({ id: String(g.id), name: String(g.name || "Servidor sin nombre"), icon: g.icon || null, owner: g.owner === true, permissions: String(g.permissions || "0") })),
        csrfToken: randomToken(),
        createdAt: Date.now(),
        expiresAt: Date.now() + SESSION_TTL
      };
      for (const [key, value] of Object.entries(sessions)) if (Number(value.expiresAt) < Date.now()) delete sessions[key];
      await saveSessions();
      setSessionCookie(res, rawSession, secureRequest(req));
      const successUrl = new URL(oauthNext, "https://bixie.invalid");
      successUrl.searchParams.set("login", "success");
      successUrl.searchParams.set("community", homeGuildJoin);
      res.redirect(successUrl.pathname + successUrl.search);
    } catch (error) {
      console.error("[BIXIE][OAUTH][ERROR] Falló OAuth", { stage: oauthStage, name: error.name, message: error.message, databaseReady: isDatabaseReady() });
      res.redirect("/dashboard?login=error&stage=" + encodeURIComponent(oauthStage));
    }
  });

  app.get("/api/auth/me", async (req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.setHeader("Pragma", "no-cache");
    try {
      const session = await getSession(req);
      if (!session) return res.json({ authenticated: false });
      try {
        const freshUser = await client.users.fetch(String(session.user.id), { force: true });
        session.user = publicUser(freshUser);
        if (sessionCache && session.key && sessionCache[session.key]) {
          sessionCache[session.key].user = session.user;
          await saveSessions();
        }
      } catch (refreshError) {
      }
      return res.json({ authenticated: true, user: session.user, csrfToken: session.csrfToken });
    } catch (error) {
      console.error("[BIXIE][AUTH][ME][ERROR]", { name: error.name, message: error.message, databaseReady: isDatabaseReady() });
      return res.status(503).json({ authenticated: false, error: "No pudimos recuperar tu sesión. Intentá recargar en unos segundos." });
    }
  });

  app.post("/api/auth/logout", async (req, res) => {
    try {
      const session = await getSession(req);
      if (session) {
        if (!requireCsrf(req, res, session)) return;
        const sessions = await loadSessions();
        delete sessions[session.key];
        await saveSessions();
      }
      clearSessionCookie(res, secureRequest(req));
      return res.json({ ok: true });
    } catch (error) {
      console.error("[BIXIE][AUTH][LOGOUT][ERROR]", { name: error.name, message: error.message });
      clearSessionCookie(res, secureRequest(req));
      return res.status(503).json({ error: "No pudimos cerrar la sesión en el servidor. Volvé a intentarlo." });
    }
  });

  app.get("/api/dashboard/guilds", requireSession, async (req, res) => {
    const userId = req.mollySession?.user?.id || null;
    try {
      const session = req.mollySession || {};
      const savedGuilds = Array.isArray(session.guilds) ? session.guilds : null;
      const metadata = savedGuilds || (Array.isArray(session.managedGuilds) ? session.managedGuilds : []);
      const byId = new Map(metadata.map(item => [String(item.id), item]));
      // Fail closed: only return servers where OAuth confirms ownership, Administrator or Manage Server.
      const visibleGuilds = [...byId.values()].filter(item =>
        snowflake(String(item.id)) && userCanManageGuild(item)
      );
      if (!client?.guilds?.cache || !client.isReady?.()) {
        return res.status(503).json({ error: "Bixie todavía está conectándose a Discord. Esperá unos segundos y recargá el dashboard." });
      }
      const guilds = [];
      const directory = await loadDirectory();
      const currentManageable = [];
      for (let offset = 0; offset < visibleGuilds.length; offset += 5) {
        const batch = await Promise.all(visibleGuilds.slice(offset, offset + 5).map(async item => {
          const guild = client.guilds.cache.get(String(item.id));
          if (!guild) return item;
          const member = await guild.members.fetch({ user: userId, force: true }).catch(() => null);
          const canManage = String(guild.ownerId) === String(userId) ||
            Boolean(member?.permissions?.has(PermissionFlagsBits.Administrator) ||
              member?.permissions?.has(PermissionFlagsBits.ManageGuild));
          return canManage ? item : null;
        }));
        currentManageable.push(...batch.filter(Boolean));
      }
      for (const item of currentManageable) {
        const guildId = String(item.id);
        const guild = client.guilds.cache.get(guildId);
        const installed = Boolean(guild);
        const canManage = userCanManageGuild(item);
        const canInvite = userCanInviteGuild(item);
        const icon = guild?.iconURL?.({size:128,extension:"png"}) ||
          (item.icon ? "https://cdn.discordapp.com/icons/"+guildId+"/"+item.icon+".png?size=128" : null);
        const banner = guild?.bannerURL?.({size:1024,extension:"png"}) || null;
        const inviteParams = new URLSearchParams({
          client_id: String(clientId || ""),
          scope: "bot applications.commands",
          permissions: "0",
          guild_id: guildId,
          disable_guild_select: "true"
        });
        guilds.push({
          id:guildId,
          name:String(guild?.name||item.name||("Servidor · "+guildId.slice(-4))),
          icon:icon||"https://cdn.discordapp.com/embed/avatars/"+(Number(guildId.slice(-1))%6)+".png",
          banner,
          memberCount:installed && Number.isFinite(guild.memberCount)?guild.memberCount:0,
          installed,
          canManage,
          canInvite,
          inviteUrl:!installed && canInvite?"https://discord.com/oauth2/authorize?"+inviteParams.toString():null,
          registered:Boolean(directory.servers?.[guildId]?.verifiedAt),
          registeredByYou:Boolean(directory.servers?.[guildId]?.verifiedAt&&String(directory.servers[guildId].registeredBy||directory.servers[guildId].ownerId||"")===userId)
        });
      }
      res.setHeader("Cache-Control", "no-store, private");
      return res.json({
        guilds,
        diagnostics: {
          discordMemberCount: currentManageable.length,
          discordAuthorizedCount: guilds.filter(g => g.canManage).length,
          botAvailableCount: guilds.filter(g => g.installed).length,
          inviteAvailableCount: guilds.filter(g => g.inviteUrl).length,
          botGuildCacheCount: client.guilds.cache.size,
          unavailableCount: 0
        }
      });
    } catch (error) {
      console.error("[BIXIE][DASHBOARD][GUILDS][ERROR]", {
        name: error.name, message: error.message, stack: error.stack, userId
      });
      return res.status(500).json({ error: "Error interno al preparar la lista de servidores. Revisá los registros [BIXIE][DASHBOARD][GUILDS][ERROR] en Render." });
    }
  });

  app.get("/api/dashboard/:guildId/overview", requireSession, async (req, res) => {
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "No podés administrar este servidor." });
    try {
      const member = await guild.members.fetch(req.mollySession.user.id).catch(() => null);
      if (!member) return res.status(403).json({ error: "No pudimos consultar tu miembro en este servidor." });
      const profile = getProfile(req.mollySession.user.id);
      const rank = profile?.guildStats?.[guild.id] || { level: 0, xp: 0 };
      const metrics = await loadMetrics();
      const guildMetrics = metrics.guilds[guild.id] || { days: {}, firstTrackedAt: Date.now() };
      const today = new Date();
      const series = [];
      for (let offset = 13; offset >= 0; offset--) {
        const date = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - offset));
        const key = date.toISOString().slice(0, 10);
        series.push({ date: key, ...(guildMetrics.days[key] || { messages: 0, joins: 0, leaves: 0, bumps: 0 }) });
      }
      return res.json({
        guild: { id: guild.id, name: guild.name, icon: guild.iconURL({ size: 256 }), ownerId: guild.ownerId, createdAt: guild.createdTimestamp, memberCount: guild.memberCount, channelCount: guild.channels.cache.size, roleCount: guild.roles.cache.size, boostCount: guild.premiumSubscriptionCount || 0, verificationLevel: guild.verificationLevel },
        user: { id: member.id, username: member.user.globalName || member.user.username, avatar: avatarUrl(member.user), level: Number(rank.level) || 0, xp: Number(rank.xp) || 0, highestRole: member.roles.highest?.name || "@everyone", highestRoleColor: member.roles.highest?.hexColor || "#99aab5", joinedAt: member.joinedTimestamp || null },
        metrics: series, firstTrackedAt: guildMetrics.firstTrackedAt || null,
        statsNotice: "Las estadísticas históricas comienzan a recopilarse desde que se activa esta versión. Los días anteriores pueden aparecer en cero."
      });
    } catch (error) {
      console.error("[BIXIE][DASHBOARD][OVERVIEW][ERROR]", { guildId: guild.id, message: error.message });
      return res.status(500).json({ error: "No se pudo cargar la información del servidor." });
    }
  });

  app.get("/api/dashboard/:guildId/bot-profile", requireSession, async (req, res) => {
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "Necesitas permisos de administración y Bixie debe estar instalada en este servidor." });
    try {
      const profile = await getGuildBotProfile(guild);
      res.setHeader("Cache-Control", "no-store, private");
      return res.json(profile);
    } catch (error) {
      console.error("[BIXIE][DASHBOARD][BOT-PROFILE][READ]", { guildId: guild.id, message: error.message });
      return res.status(503).json({ error: "No se pudo consultar el perfil de Bixie en Discord." });
    }
  });

  app.put("/api/dashboard/:guildId/bot-profile", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "Necesitas permisos de administración y Bixie debe estar instalada en este servidor." });
    const body = req.body || {};
    const imagePayloadSize = String(body.avatarData || "").length + String(body.bannerData || "").length;
    if (imagePayloadSize > 9_000_000) return res.status(400).json({ error: "El tamaño combinado de avatar y banner es demasiado grande. Reduce las imágenes e inténtalo de nuevo." });
    const patch = {};
    if (body.nickname !== undefined) {
      if (typeof body.nickname !== "string" || body.nickname.length > 32) return res.status(400).json({ error: "El apodo debe tener como máximo 32 caracteres." });
      patch.nickname = body.nickname;
    }
    if (body.bio !== undefined) {
      if (typeof body.bio !== "string" || body.bio.length > 190) return res.status(400).json({ error: "La biografía debe tener como máximo 190 caracteres." });
      patch.bio = body.bio;
    }
    try {
      if (body.avatarData !== undefined) patch.avatar = decodeBotProfileImageData(body.avatarData, "avatar");
      if (body.bannerData !== undefined) patch.banner = decodeBotProfileImageData(body.bannerData, "banner");
      if (!Object.keys(patch).length) return res.status(400).json({ error: "No hay cambios para aplicar." });
      await updateGuildBotProfile(guild, patch);
      const profile = await getGuildBotProfile(guild);
      return res.json({ ok: true, profile });
    } catch (error) {
      const message = String(error?.message || "No se pudo actualizar el perfil de Bixie.");
      console.warn("[BIXIE][DASHBOARD][BOT-PROFILE][UPDATE]", { guildId: guild.id, message });
      return res.status(/formato|imagen|caracteres|límite|Selecciona/i.test(message) ? 400 : 502).json({ error: message.slice(0, 500) });
    }
  });

  app.post("/api/dashboard/:guildId/bot-profile/reset", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "Necesitas permisos de administración y Bixie debe estar instalada en este servidor." });
    try {
      await resetGuildBotProfile(guild);
      return res.json({ ok: true, profile: await getGuildBotProfile(guild) });
    } catch (error) {
      console.warn("[BIXIE][DASHBOARD][BOT-PROFILE][RESET]", { guildId: guild.id, message: error.message });
      return res.status(502).json({ error: "Discord no permitió restablecer el perfil de Bixie. Comprueba sus permisos e inténtalo de nuevo." });
    }
  });

  app.get("/api/dashboard/:guildId/moderation", requireSession, async (req, res) => {
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "No podés administrar este servidor." });
    const member = await guild.members.fetch(req.mollySession.user.id).catch(() => null);
    if (!member?.permissions.has(PermissionFlagsBits.ManageGuild) && !member?.permissions.has(PermissionFlagsBits.Administrator)) return res.status(403).json({ error: "Necesitás Gestionar servidor para configurar la moderación." });
    try { return res.json({ automod: getAutoModerationDashboardSettings(guild.id), moderation: await getModerationDashboardSettings(guild.id) }); }
    catch (error) { console.error("[BIXIE][DASHBOARD][MODERATION][READ]", error); return res.status(500).json({ error: "No se pudo cargar la configuración de moderación." }); }
  });

  app.put("/api/dashboard/:guildId/moderation", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "No podés administrar este servidor." });
    const member = await guild.members.fetch(req.mollySession.user.id).catch(() => null);
    if (!member?.permissions.has(PermissionFlagsBits.ManageGuild) && !member?.permissions.has(PermissionFlagsBits.Administrator)) return res.status(403).json({ error: "Necesitás Gestionar servidor para configurar la moderación." });
    try {
      const body = req.body || {}, a = body.automod || {}, m = body.moderation || {}, patch = {};
      const boolKeys = ["enabled","invites","links","mentions","caps","spam","raidEnabled","banWaveEnabled","unbanWaveEnabled","kickWaveEnabled","timeoutWaveEnabled","untimeoutWaveEnabled","botSpamEnabled"];
      const intRules = {maxMentions:[1,20],capsPercent:[50,100],spamMessages:[3,15],windowSeconds:[3,30],timeoutMinutes:[1,60],raidThreshold:[3,30],raidWindowSeconds:[5,60],raidAccountAgeHours:[1,168],raidTimeoutMinutes:[1,60],banWaveThreshold:[3,30],banWaveWindowSeconds:[5,120],unbanWaveThreshold:[3,30],unbanWaveWindowSeconds:[5,120],kickWaveThreshold:[3,30],kickWaveWindowSeconds:[5,120],timeoutWaveThreshold:[3,30],timeoutWaveWindowSeconds:[5,120],untimeoutWaveThreshold:[3,30],untimeoutWaveWindowSeconds:[5,120],waveActorTimeoutMinutes:[1,40320],botSpamMessages:[3,20],botSpamWindowSeconds:[3,60],botSpamDeleteDays:[0,7],botSpamInviterTimeoutMinutes:[1,40320]};
      for (const key of boolKeys) if (a[key] !== undefined) { if(typeof a[key]!=="boolean")return res.status(400).json({error:"Valor booleano no válido: "+key});patch[key]=a[key]; }
      for (const [key,[min,max]] of Object.entries(intRules)) if(a[key]!==undefined){const value=Number(a[key]);if(!Number.isInteger(value)||value<min||value>max)return res.status(400).json({error:key+" debe estar entre "+min+" y "+max+"."});patch[key]=value;}
      if(a.raidAction!==undefined){if(!["alert","timeout","kick","ban"].includes(a.raidAction))return res.status(400).json({error:"Acción anti-raid no válida."});patch.raidAction=a.raidAction;}
      for(const key of ["banWaveAction","unbanWaveAction","kickWaveAction","timeoutWaveAction","untimeoutWaveAction"])if(a[key]!==undefined){if(!["alert","timeout_actor","ban_actor"].includes(a[key]))return res.status(400).json({error:"Acción de ola no válida."});patch[key]=a[key];}
      if(a.unverifiedBotAction!==undefined){if(!["alert","kick"].includes(a.unverifiedBotAction))return res.status(400).json({error:"Acción para bots no verificados no válida."});patch.unverifiedBotAction=a.unverifiedBotAction;}
      if(a.botAdditionAction!==undefined){if(!["alert","kick","ban"].includes(a.botAdditionAction))return res.status(400).json({error:"Acción de incorporación de bots no válida."});patch.botAdditionAction=a.botAdditionAction;}
      if(a.botSpamAction!==undefined){if(!["alert","kick","ban"].includes(a.botSpamAction))return res.status(400).json({error:"Acción anti-spam para bots no válida."});patch.botSpamAction=a.botSpamAction;}
      if(a.botSpamInviterAction!==undefined){if(!["alert","timeout","ban"].includes(a.botSpamInviterAction))return res.status(400).json({error:"Acción para quien añadió el bot no válida."});patch.botSpamInviterAction=a.botSpamInviterAction;}
      for(const key of ["exemptChannels","exemptRoles"])if(a[key]!==undefined){
        if(!Array.isArray(a[key])||a[key].length>50||a[key].some(id=>!snowflake(String(id))))return res.status(400).json({error:"La lista "+key+" contiene IDs no válidos."});
        const list=[...new Set(a[key].map(String))];
        if(key==="exemptChannels"){
          for(const id of list){const item=await guild.channels.fetch(id).catch(()=>null);if(!item)return res.status(400).json({error:"Un canal de excepción no pertenece a este servidor."});}
        }else{
          const validation=await validateDashboardRoleIds(guild,req.mollySession.user.id,list);
          if(!validation.ok)return res.status(validation.status).json({error:validation.error});
        }
        patch[key]=list;
      }
      if(a.allowedBotIds!==undefined){
        if(!Array.isArray(a.allowedBotIds)||a.allowedBotIds.length>100||a.allowedBotIds.some(id=>!snowflake(String(id))))return res.status(400).json({error:"La lista de bots permitidos contiene IDs no válidos."});
        patch.allowedBotIds=[...new Set(a.allowedBotIds.map(String))];
      }
      for(const [key,max] of [["blockedWords",80],["allowedDomains",253]])if(a[key]!==undefined){
        if(!Array.isArray(a[key])||a[key].length>100)return res.status(400).json({error:"Lista no válida: "+key});
        const list=a[key].map(x=>safeText(x,max)).filter(Boolean);
        if(key==="allowedDomains"&&list.some(x=>!/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(x)))return res.status(400).json({error:"Hay un dominio no válido."});
        patch[key]=[...new Set(list)];
      }
      if(m.logChannelId!==undefined){
        const id=String(m.logChannelId||"").trim();
        if(id){if(!snowflake(id))return res.status(400).json({error:"ID del canal de registros no válido."});const channel=await guild.channels.fetch(id).catch(()=>null);if(!channel||!channel.isTextBased()||channel.type===ChannelType.GuildVoice)return res.status(400).json({error:"El canal de registros debe ser un canal de texto de este servidor."});await updateModerationLogChannel(guild.id,id);}
        else await updateModerationLogChannel(guild.id,null);
      }
      const automod=Object.keys(patch).length?await updateAutoModerationDashboardSettings(guild.id,patch):getAutoModerationDashboardSettings(guild.id);
      return res.json({ok:true,automod,moderation:await getModerationDashboardSettings(guild.id),message:"Moderación sincronizada con los comandos de Discord."});
    } catch(error) {
      console.error("[BIXIE][DASHBOARD][MODERATION][WRITE]",error);
      return res.status(500).json({error:"No se pudo guardar la configuración de moderación."});
    }
  });


  app.post("/api/dashboard/:guildId/moderation/actions", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "No podés administrar este servidor." });
    try {
      const body=req.body||{};
      const result=await executeModerationDashboardAction(guild,req.mollySession.user.id,String(body.action||""),body);
      return res.json(result);
    } catch(error) {
      console.error("[BIXIE][DASHBOARD][MODERATION][ACTION]",error);
      return res.status(Number(error.status)||500).json({error:error.message||"No se pudo completar la acción de moderación."});
    }
  });

  app.get("/api/dashboard/:guildId/settings", requireSession, async (req, res) => {
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "No tenés permisos de administración o Bixie no está en ese servidor." });
    const config = await getStoredJson("community-config.json", {});
    res.json({
      guild: { id: guild.id, name: guild.name },
      chatRevival: {
        enabled: config.chatRevival?.enabled !== false,
        channelId: config.chatRevival?.channelIds?.[guild.id] || "",
        roleId: config.chatRevival?.roleId || "",
        inactiveMinutes: Number(config.chatRevival?.inactiveMinutes) || 90,
        message: config.chatRevival?.message || ""
      },
      bump: {
        enabled: config.bump?.enabled !== false,
        reminderMinutes: Number(config.bump?.reminderMinutes) || 120,
        botId: config.bump?.botIds?.[guild.id] || config.bump?.botId || ""
      }
    });
  });

  app.put("/api/dashboard/:guildId/settings", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "No tenés permisos de administración o Bixie no está en ese servidor." });
    if (!isDatabaseReady()) return res.status(503).json({ error: "La base de datos no está disponible." });
    const body = req.body || {};
    const config = await getStoredJson("community-config.json", {});
    config.chatRevival ||= {}; config.chatRevival.channelIds ||= {}; config.bump ||= {};
    const channelId = String(body.chatRevival?.channelId || "");
    const roleId = String(body.chatRevival?.roleId || "");
    if (channelId) {
      if (!snowflake(channelId)) return res.status(400).json({ error: "El ID del canal no es válido." });
      const channel = await guild.channels.fetch(channelId).catch(() => null);
      if (!channel || !channel.isTextBased() || channel.type === ChannelType.GuildVoice) return res.status(400).json({ error: "Elegí un canal de texto de este servidor." });
    }
    if(roleId){
      if(!snowflake(roleId))return res.status(400).json({error:"El rol no es válido."});
      const validation=await validateDashboardRoleIds(guild,req.mollySession.user.id,[roleId]);
      if(!validation.ok)return res.status(validation.status).json({error:validation.error});
    }
    const revival = body.chatRevival || {};
    const bump = body.bump || {};
    const minutes = Number(revival.inactiveMinutes);
    const bumpMinutes = Number(bump.reminderMinutes);
    const bumpBotId = String(bump.botId || "").trim();
    if (bump.botId !== undefined && bumpBotId && !snowflake(bumpBotId)) return res.status(400).json({ error: "El ID del bot debe ser un ID de Discord válido de 17 a 20 dígitos." });
    if (revival.inactiveMinutes !== undefined && (!Number.isInteger(minutes) || minutes < 10 || minutes > 10080)) return res.status(400).json({ error: "La inactividad debe estar entre 10 y 10080 minutos." });
    if (bump.reminderMinutes !== undefined && (!Number.isInteger(bumpMinutes) || bumpMinutes < 15 || bumpMinutes > 10080)) return res.status(400).json({ error: "El recordatorio debe estar entre 15 y 10080 minutos." });
    if (revival.message !== undefined) config.chatRevival.message = safeMultilineText(revival.message, 500);
    if (revival.enabled !== undefined) config.chatRevival.enabled = Boolean(revival.enabled);
    if (revival.inactiveMinutes !== undefined) config.chatRevival.inactiveMinutes = minutes;
    if (channelId) config.chatRevival.channelIds[guild.id] = channelId; else if (revival.channelId === "") delete config.chatRevival.channelIds[guild.id];
    if (roleId) config.chatRevival.roleId = roleId;
    if (bump.enabled !== undefined) config.bump.enabled = Boolean(bump.enabled);
    if (bump.reminderMinutes !== undefined) config.bump.reminderMinutes = bumpMinutes;
    // El mensaje del recordatorio de bump es fijo y no admite personalización.
    config.bump.botIds ||= {};
    if (bump.botId !== undefined) { if (bumpBotId) config.bump.botIds[guild.id] = bumpBotId; else delete config.bump.botIds[guild.id]; }
    await updateWebCommunitySettings(guild.id, { chatRevival: revival, bump });
    res.json({ ok: true, message: "Configuración guardada." });
  });

  app.get("/api/dashboard/:guildId/embeds", requireSession, async (req, res) => {
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "Bixie debe estar instalada y necesitás permisos de administración." });
    return res.json({ embeds: getSavedEmbeds(guild.id) });
  });

  app.post("/api/dashboard/:guildId/embeds", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "Bixie debe estar instalada y necesitás permisos de administración." });
    const body = req.body || {};
    const name = safeText(body.name, 80);
    const color = String(body.color || "E8A8D8").replace(/^#/, "");
    const image = safeText(body.image, 1000);
    const thumbnail = safeText(body.thumbnail, 1000);
    const footer = safeText(body.footer, 2048);
    const rawButtons = Array.isArray(body.buttons) ? body.buttons : [];
    if (!name) return res.status(400).json({ error: "Poné un nombre para guardar el embed." });
    if (!/^[0-9a-fA-F]{6}$/.test(color)) return res.status(400).json({ error: "El color debe ser hexadecimal." });
    if ((image && !validHttps(image)) || (thumbnail && !validHttpsOrUserAvatar(thumbnail))) return res.status(400).json({ error: "La imagen debe usar HTTPS y la miniatura debe usar HTTPS o {user}." });
    if (rawButtons.length > 5) return res.status(400).json({ error: "Cada embed puede tener hasta 5 botones." });
    const buttons = [];
    for (const [index, item] of rawButtons.entries()) {
      const action = String(item?.action || "channel");
      const style = String(item?.style || "primary");
      const label = safeText(item?.label || "Abrir", 80);
      if (!label || !["channel", "url", "ephemeral_embed", "ephemeral_embeds", "message", "dm", "role"].includes(action) || !["primary", "secondary", "success"].includes(style)) return res.status(400).json({ error: "Revisá la configuración de uno de los botones." });
      const button = { id: String(index), label, action, style, channelId: "", url: "", embedId: "", embedIds: [], message: "" };
      if (action === "channel") {
        button.channelId = String(item.channelId || "");
        const target = snowflake(button.channelId) ? await guild.channels.fetch(button.channelId).catch(() => null) : null;
        if (!target || !target.isTextBased() || target.type === ChannelType.GuildVoice) return res.status(400).json({ error: "Uno de los botones apunta a un canal no válido de este servidor." });
      } else if (action === "url") {
        button.url = safeText(item.url, 1000);
        if (!validHttps(button.url)) return res.status(400).json({ error: "Los botones web necesitan una URL HTTPS válida." });
      } else if (action === "role") {
        button.roleId = String(item.roleId || "");
        if(!snowflake(button.roleId))return res.status(400).json({error:"El botón necesita un rol válido."});
        const validation=await validateDashboardRoleIds(guild,req.mollySession.user.id,[button.roleId]);
        if(!validation.ok)return res.status(validation.status).json({error:validation.error});
      } else if (action === "message" || action === "dm") {
        button.message = safeMultilineText(item.message, 1900);
        if (!button.message) return res.status(400).json({ error: "Escribí el mensaje que enviará este botón." });
      } else if (action === "ephemeral_embed") {
        button.embedId = String(item.embedId || "");
        if (!getSavedEmbeds(guild.id).some(embed => embed.id === button.embedId)) return res.status(400).json({ error: "Elegí un embed guardado para la respuesta privada." });
      } else {
        button.embedIds = Array.isArray(item.embedIds) ? item.embedIds.map(String).slice(0, 10) : [];
        if (!button.embedIds.length || button.embedIds.some(id => !getSavedEmbeds(guild.id).some(embed => embed.id === id))) return res.status(400).json({ error: "Elegí uno o varios embeds guardados para la respuesta privada." });
      }
      buttons.push(button);
    }
    const title = safeText(body.title, 256);
    const description = safeMultilineText(body.description, 4096);
    if (getDiscordEmbedTextLength({ title, description, footer }) > 6000) {
      return res.status(400).json({ error: "Discord permite hasta 6000 caracteres combinados en el texto del embed. Reduce el título, la descripción o el pie." });
    }
    const saved = saveEmbedTemplate(guild.id, name, { title, description, color, image, thumbnail, footer, buttons });
    if (!saved) return res.status(400).json({ error: "No se pudo guardar. Comprueba el límite de 50 plantillas y que el embed no supere los 6000 caracteres combinados." });
    return res.json({ ok: true, embed: saved, embeds: getSavedEmbeds(guild.id) });
  });

  app.post("/api/dashboard/:guildId/embeds/publish", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "Bixie debe estar instalada y necesitás permisos de administración." });
    const body = req.body || {};
    const channelId = String(body.channelId || "");
    if (!snowflake(channelId)) return res.status(400).json({ error: "Selecciona un canal de texto válido." });
    const channel = await guild.channels.fetch(channelId).catch(() => null);
    if (!channel?.isTextBased() || channel.type === ChannelType.GuildVoice || String(channel.guildId) !== String(guild.id)) {
      return res.status(400).json({ error: "El canal debe ser un canal de texto de este servidor." });
    }
    const title = safeText(body.title, 256);
    const description = safeMultilineText(body.description, 4096);
    const color = String(body.color || "E8A8D8").replace(/^#/, "");
    const image = safeText(body.image, 1000);
    const thumbnail = safeText(body.thumbnail, 1000);
    const footer = safeText(body.footer, 2048);
    const rawButtons = Array.isArray(body.buttons) ? body.buttons : [];
    if (getDiscordEmbedTextLength({ title, description, footer }) > 6000) return res.status(400).json({ error: "Discord permite hasta 6000 caracteres combinados en el texto del embed. Reduce algún campo antes de publicarlo." });
    if (!/^[0-9a-f]{6}$/i.test(color)) return res.status(400).json({ error: "El color debe ser hexadecimal de seis caracteres." });
    if ((image && !validHttps(image)) || (thumbnail && !validHttpsOrUserAvatar(thumbnail))) return res.status(400).json({ error: "La imagen debe usar HTTPS y la miniatura debe usar HTTPS o {user}." });
    if (rawButtons.length > 5) return res.status(400).json({ error: "Cada embed admite hasta cinco botones." });
    const bot = await guild.members.fetchMe();
    const botPermissions = channel.permissionsFor(bot);
    if (!botPermissions?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) {
      return res.status(403).json({ error: "Bixie necesita Ver canal, Enviar mensajes e Insertar enlaces en ese canal." });
    }
    const actor = await guild.members.fetch(req.mollySession.user.id).catch(() => null);
    if (!actor || (!actor.permissions.has(PermissionFlagsBits.ManageMessages) && !actor.permissions.has(PermissionFlagsBits.Administrator) && guild.ownerId !== actor.id)) {
      return res.status(403).json({ error: "Necesitas Administrar mensajes para publicar embeds." });
    }
    const renderedTitle = title ? applyCommunityPlaceholders(title, guild, channel).slice(0, 256) : "";
    const renderedDescription = description ? applyCommunityPlaceholders(description, guild, channel).slice(0, 4096) : "";
    const renderedFooter = footer ? applyCommunityPlaceholders(footer, guild, channel).slice(0, 2048) : "";
    if (getDiscordEmbedTextLength({ title:renderedTitle, description:renderedDescription, footer:renderedFooter }) > 6000) {
      return res.status(400).json({ error: "Los placeholders aumentaron el texto por encima de los 6000 caracteres combinados permitidos. Reduce algún campo." });
    }
    const embed = new EmbedBuilder().setColor(Number.parseInt(color, 16));
    if (renderedTitle) embed.setTitle(renderedTitle);
    if (renderedDescription) embed.setDescription(renderedDescription);
    if (image) embed.setImage(image);
    if (thumbnail) embed.setThumbnail(fillUserAvatarUrl(thumbnail, actor));
    if (renderedFooter) embed.setFooter({ text: renderedFooter });
    if (!title && !description && !image && !thumbnail && !footer) {
      return res.status(400).json({ error: "Agrega al menos un título, descripción, imagen o pie antes de publicar." });
    }
    const row = new ActionRowBuilder();
    for (const item of rawButtons) {
      const action = String(item?.action || "url");
      const label = safeText(item?.label || "Abrir", 80);
      if (!label) return res.status(400).json({ error: "Hay un botón sin texto." });
      const button = new ButtonBuilder().setLabel(label);
      if (action === "url") {
        const url = safeText(item?.url, 1000);
        if (!validHttps(url)) return res.status(400).json({ error: "Los botones de enlace necesitan una URL HTTPS válida." });
        button.setStyle(ButtonStyle.Link).setURL(url);
      } else if (action === "channel") {
        const targetId = String(item?.channelId || "");
        const target = snowflake(targetId) ? await guild.channels.fetch(targetId).catch(() => null) : null;
        if (!target?.isTextBased() || target.type === ChannelType.GuildVoice || String(target.guildId) !== String(guild.id)) {
          return res.status(400).json({ error: "Cada botón de canal debe apuntar a un canal de texto de este servidor." });
        }
        button.setStyle(ButtonStyle.Link).setURL("https://discord.com/channels/" + guild.id + "/" + target.id);
      } else {
        return res.status(400).json({ error: "Los botones interactivos necesitan una plantilla guardada. Para publicar sin guardar, utiliza botones de enlace o de canal." });
      }
      row.addComponents(button);
    }
    const payload = { embeds: [embed], allowedMentions: { parse: [] } };
    if (rawButtons.length) payload.components = [row];
    try {
      const message = await channel.send(payload);
      return res.json({ ok: true, channelId: channel.id, channelName: channel.name, messageId: message.id, saved: false, editable: false });
    } catch (error) {
      console.error("[BIXIE][DASHBOARD][EMBEDS][PUBLISH]", { guildId: guild.id, channelId: channel.id, message: error.message });
      return res.status(502).json({ error: "Discord no permitió publicar el embed. Comprueba los permisos del canal." });
    }
  });

  app.post("/api/dashboard/:guildId/embeds/:embedId/send", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "Bixie debe estar instalada y necesitás permisos de administración." });
    const saved = getSavedEmbeds(guild.id).find(item => item.id === req.params.embedId);
    if (!saved) return res.status(404).json({ error: "No encontré ese embed guardado." });
    const channelId = String(req.body?.channelId || "");
    if (!snowflake(channelId)) return res.status(400).json({ error: "Indicá un ID de canal válido." });
    const channel = await guild.channels.fetch(channelId).catch(() => null);
    if (!channel?.isTextBased() || channel.type === ChannelType.GuildVoice) return res.status(400).json({ error: "Elegí un canal de texto de este servidor." });
    const bot = await guild.members.fetchMe();
    if (!channel.permissionsFor(bot)?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) return res.status(403).json({ error: "Bixie no tiene permisos para publicar embeds en ese canal." });
    const embed = new EmbedBuilder().setColor(Number.parseInt(saved.color || "E8A8D8", 16) || 0xE8A8D8);
    if (saved.title) embed.setTitle(applyCommunityPlaceholders(saved.title, guild, channel).slice(0, 256));
    if (saved.description) embed.setDescription(applyCommunityPlaceholders(saved.description, guild, channel).slice(0, 4096));
    if (saved.image) embed.setImage(saved.image);
    if (saved.thumbnail) {
      const actor = await guild.members.fetch(String(req.mollySession.user.id)).catch(() => null);
      embed.setThumbnail(fillUserAvatarUrl(saved.thumbnail, actor));
    }
    if (saved.footer) embed.setFooter({ text: applyCommunityPlaceholders(saved.footer, guild, channel).slice(0, 2048) });
    const rows = [];
    if (Array.isArray(saved.buttons) && saved.buttons.length) {
      const row = new ActionRowBuilder();
      for (const [index, item] of saved.buttons.slice(0, 5).entries()) {
        const styles = { primary: ButtonStyle.Primary, secondary: ButtonStyle.Secondary, success: ButtonStyle.Success };
        const button = new ButtonBuilder().setLabel(item.label || "Abrir");
        if (item.action === "url") button.setStyle(ButtonStyle.Link).setURL(item.url);
        else if (item.action === "channel") button.setStyle(ButtonStyle.Link).setURL("https://discord.com/channels/" + guild.id + "/" + item.channelId);
        else button.setStyle(styles[item.style] || ButtonStyle.Primary).setCustomId("molly:embed:" + saved.id + ":" + index);
        row.addComponents(button);
      }
      rows.push(row);
    }
    await channel.send({ embeds: [embed], components: rows, allowedMentions: { parse: [] } });
    return res.json({ ok: true, channelId: channel.id });
  });

  app.get("/api/dashboard/:guildId/tickets", requireSession, async (req, res) => {
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "Bixie debe estar instalada y necesitás permisos de administración." });
    return res.json(getTicketDashboardSettings(guild.id));
  });

  app.put("/api/dashboard/:guildId/tickets", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "Bixie debe estar instalada y necesitás permisos de administración." });
    const body = req.body || {}, patch = {};
    for (const key of ["panelChannelId", "logsChannelId"]) {
      if (body[key] === undefined) continue;
      const id = String(body[key] || "");
      if (id) { if (!snowflake(id)) return res.status(400).json({ error: "El ID del canal no es válido." }); const ch = await guild.channels.fetch(id).catch(() => null); if (!ch?.isTextBased() || ch.type === ChannelType.GuildVoice) return res.status(400).json({ error: "Elegí un canal de texto de este servidor." }); }
      patch[key] = id;
    }
    if (body.categoryId !== undefined) { const id = String(body.categoryId || ""); if (id) { if (!snowflake(id)) return res.status(400).json({ error: "El ID de categoría no es válido." }); const ch = await guild.channels.fetch(id).catch(() => null); if (ch?.type !== ChannelType.GuildCategory) return res.status(400).json({ error: "Elegí una categoría de este servidor." }); } patch.categoryId = id; }
    if (body.supportRoleIds !== undefined) {
      if (!Array.isArray(body.supportRoleIds) || body.supportRoleIds.length > 5 || body.supportRoleIds.some(id=>!snowflake(String(id)))) return res.status(400).json({ error: "Podés elegir hasta 5 roles válidos de soporte." });
      const validation=await validateDashboardRoleIds(guild,req.mollySession.user.id,body.supportRoleIds);
      if(!validation.ok)return res.status(validation.status).json({error:validation.error});
      patch.supportRoleIds=validation.ids;
    }
    if (body.nameFormat !== undefined) { if (!["number", "username", "number_username", "ticket_de_username"].includes(body.nameFormat)) return res.status(400).json({ error: "El formato de nombre no es válido." }); patch.nameFormat = body.nameFormat; }
    for (const key of ["panelEmbedKey", "ticketEmbedKey"]) if (body[key] !== undefined) { const id = String(body[key] || ""); if (id && !getSavedEmbeds(guild.id).some(item => item.id === id)) return res.status(400).json({ error: "No encontré uno de los embeds seleccionados." }); patch[key] = id; }
    if (body.types !== undefined) { if (!body.types || typeof body.types !== "object" || Array.isArray(body.types)) return res.status(400).json({ error: "Los tipos de tickets no son válidos." }); patch.types = body.types; }
    try { return res.json({ ok: true, settings: await updateTicketDashboardSettings(guild.id, patch) }); }
    catch (error) { console.error("[BIXIE][DASHBOARD][TICKETS][ERROR]", { guildId: guild.id, message: error.message }); return res.status(500).json({ error: error.message || "No se pudo guardar la configuración de tickets." }); }
  });

  app.post("/api/dashboard/:guildId/tickets/publish", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "Bixie debe estar instalada y necesitás permisos de administración." });
    try { return res.json({ ok: true, panel: await publishTicketDashboardPanel(guild) }); }
    catch (error) { return res.status(400).json({ error: error.message || "No se pudo publicar el panel de tickets." }); }
  });
  app.get("/api/dashboard/:guildId/welcome", requireSession, async (req, res) => {
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "Bixie debe estar instalada y necesitás permisos de administración." });
    res.setHeader("Cache-Control", "no-store, private");
    return res.json(getWebGuildEventSettings(guild.id));
  });

  app.put("/api/dashboard/:guildId/welcome", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "Bixie debe estar instalada y necesitás permisos de administración." });
    if (!isDatabaseReady()) return res.status(503).json({ error: "La base de datos no está disponible." });
    const body = req.body || {};
    const patch = {};
    if (body.welcomeMode !== undefined) {
      if (!["public", "private", "both"].includes(body.welcomeMode)) return res.status(400).json({ error: "La modalidad de bienvenida no es válida." });
      patch.welcomeMode = body.welcomeMode;
    }
    if (body.welcomeChannelId !== undefined) {
      const id = String(body.welcomeChannelId || "");
      if (id) {
        if (!snowflake(id)) return res.status(400).json({ error: "El ID del canal no es válido." });
        const channel = await guild.channels.fetch(id).catch(() => null);
        if (!channel?.isTextBased() || channel.type === ChannelType.GuildVoice) return res.status(400).json({ error: "Elegí un canal de texto de este servidor." });
      }
      patch.welcomeChannelId = id;
    }
    if (body.welcomeRoleId !== undefined) {
      const id = String(body.welcomeRoleId || "");
      if(id){
        if(!snowflake(id))return res.status(400).json({error:"El rol no es válido."});
        const validation=await validateDashboardRoleIds(guild,req.mollySession.user.id,[id]);
        if(!validation.ok)return res.status(validation.status).json({error:validation.error});
      }
      patch.welcomeRoleId=id;
    }
    for (const [key, max] of [["welcomeMessage", 12000], ["welcomeDmMessage", 12000], ["welcomeEmbedTitle", 256], ["welcomeEmbedDescription", 4096], ["welcomeEmbedImage", 1000]]) {
      if (body[key] !== undefined) patch[key] = safeText(body[key], max);
    }
    if (body.welcomeEmbedColor !== undefined) {
      const color = String(body.welcomeEmbedColor).replace(/^#/, "");
      if (!/^[0-9a-fA-F]{6}$/.test(color)) return res.status(400).json({ error: "El color del embed debe ser hexadecimal." });
      patch.welcomeEmbedColor = color;
    }
    if (patch.welcomeEmbedImage && !validHttps(patch.welcomeEmbedImage)) return res.status(400).json({ error: "La imagen debe utilizar un enlace HTTPS." });
    try {
      const settings = await updateWebGuildEventSettings(guild.id, patch);
      return res.json({ ok: true, settings });
    } catch (error) {
      console.error("[BIXIE][DASHBOARD][WELCOME][ERROR]", { guildId: guild.id, message: error.message });
      return res.status(500).json({ error: "No se pudo guardar la configuración de bienvenida." });
    }
  });
  app.get("/api/dashboard/:guildId/community", requireSession, async (req, res) => {
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "No podés administrar este servidor ahora." });
    res.setHeader("Cache-Control", "no-store, private");
    return res.json(getWebGuildEventSettings(guild.id));
  });

  app.put("/api/dashboard/:guildId/community", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "No podés administrar este servidor ahora." });
    if (!isDatabaseReady()) return res.status(503).json({ error: "No pudimos guardar los cambios. Intentá de nuevo en un momento." });
    const body = req.body || {}, patch = {};
    const channelKeys = ["welcomeChannelId", "goodbyeChannelId", "boostChannelId", "logChannelId"];
    const roleKeys = ["welcomeRoleId", "goodbyeRoleId", "boostRoleId"];
    for (const key of channelKeys) {
      if (body[key] === undefined) continue;
      const id = String(body[key] || "");
      if (id) {
        if (!snowflake(id)) return res.status(400).json({ error: "Revisá el canal seleccionado." });
        const ch = await guild.channels.fetch(id).catch(() => null);
        if (!ch?.isTextBased() || ch.type === ChannelType.GuildVoice) return res.status(400).json({ error: "Elegí un canal de texto de este servidor." });
      }
      patch[key] = id;
    }
    for (const key of roleKeys) {
      if (body[key] === undefined) continue;
      const id = String(body[key] || "");
      if(id){
        if(!snowflake(id))return res.status(400).json({error:"Uno de los roles seleccionados no es válido."});
        const validation=await validateDashboardRoleIds(guild,req.mollySession.user.id,[id]);
        if(!validation.ok)return res.status(validation.status).json({error:validation.error});
      }
      patch[key]=id;
    }
    if (body.welcomeMode !== undefined) {
      if (!["public", "private", "both"].includes(body.welcomeMode)) return res.status(400).json({ error: "Elegí una modalidad de bienvenida válida." });
      patch.welcomeMode = body.welcomeMode;
    }
    if (body.goodbyeMode !== undefined) {
      if (!["public", "private", "both"].includes(body.goodbyeMode)) return res.status(400).json({ error: "Elegí una modalidad de despedida válida." });
      patch.goodbyeMode = body.goodbyeMode;
    }
    const textKeys = ["welcomeMessage","welcomeDmMessage","welcomeEmbedTitle","welcomeEmbedDescription","welcomeEmbedFooter","welcomeEmbedAuthor","welcomeDmEmbedTitle","welcomeDmEmbedDescription","welcomeDmEmbedFooter","welcomeDmEmbedAuthor","goodbyeMessage","goodbyeDmMessage","goodbyeEmbedTitle","goodbyeEmbedDescription","goodbyeEmbedFooter","goodbyeEmbedAuthor","goodbyeDmEmbedTitle","goodbyeDmEmbedDescription","goodbyeDmEmbedFooter","goodbyeDmEmbedAuthor","boostMessage","boostEmbedTitle","boostEmbedDescription","boostEmbedFooter","boostEmbedAuthor"];
    for (const key of textKeys) if (body[key] !== undefined) { const lower=key.toLowerCase(); const max=lower.includes("description")?4096:lower.includes("title")?256:(["welcomemessage","welcomedmmessage"].includes(lower)?12000:1800); patch[key]=lower.includes("title")?safeText(body[key],max):safeMultilineText(body[key],max); }
    const imageKeys = ["welcomeEmbedImage","welcomeEmbedThumbnail","welcomeEmbedAuthorIcon","welcomeDmEmbedImage","welcomeDmEmbedThumbnail","welcomeDmEmbedAuthorIcon","goodbyeEmbedImage","goodbyeEmbedThumbnail","goodbyeEmbedAuthorIcon","goodbyeDmEmbedImage","goodbyeDmEmbedThumbnail","goodbyeDmEmbedAuthorIcon","boostEmbedImage","boostEmbedThumbnail","boostEmbedAuthorIcon"];
    for (const key of imageKeys) if (body[key] !== undefined) {
      const value = safeText(body[key], 1000);
      const avatarField = /(?:Thumbnail|AuthorIcon)$/.test(key);
      const validImage = avatarField ? validHttpsOrUserAvatar(value) : validHttps(value);
      if (value && !validImage) return res.status(400).json({ error: "Las imágenes deben tener HTTPS; miniatura e icono del autor también aceptan {user}." });
      patch[key] = value;
    }
    const colorKeys = ["welcomeEmbedColor","welcomeDmEmbedColor","goodbyeEmbedColor","goodbyeDmEmbedColor","boostEmbedColor"];
    for (const key of colorKeys) if (body[key] !== undefined) {
      const value = String(body[key]).replace(/^#/, "");
      if (!/^[0-9a-fA-F]{6}$/.test(value)) return res.status(400).json({ error: "Revisá el color del embed." });
      patch[key] = value;
    }
    const templateKeys = ["welcomeEmbedTemplateId","welcomeDmEmbedTemplateId","goodbyeEmbedTemplateId","goodbyeDmEmbedTemplateId","boostEmbedTemplateId"];
    for (const key of templateKeys) if (body[key] !== undefined) {
      const value = String(body[key] || "");
      if (value && !getSavedEmbeds(guild.id).some(item => item.id === value)) return res.status(400).json({ error: "No encontramos una de las plantillas seleccionadas." });
      patch[key] = value;
    }
    try {
      const settings = await updateWebGuildEventSettings(guild.id, patch);
      return res.json({ ok: true, settings });
    } catch (error) {
      console.error("[BIXIE][DASHBOARD][COMMUNITY][ERROR]", { guildId: guild.id, message: error.message });
      return res.status(500).json({ error: "Oops, no pudimos guardar esos cambios. Intentá de nuevo." });
    }
  });


  app.get("/api/dashboard/:guildId/entertainment", requireSession, async (req, res) => {
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "No podés administrar este servidor ahora." });
    res.setHeader("Cache-Control", "no-store, private");
    return res.json(getWebMultiServerSettings(guild.id));
  });

  app.put("/api/dashboard/:guildId/entertainment", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "No podés administrar este servidor ahora." });
    if (!isDatabaseReady()) return res.status(503).json({ error: "No pudimos guardar los cambios. Intentá de nuevo en un momento." });
    const body = req.body || {};
    const patch = {};
    for (const [section, fields] of Object.entries({
      anonymous: ["enabled", "channelId", "title", "footer", "cooldownSeconds"],
      museum: ["enabled", "sourceChannelId", "outputChannelId", "emoji"],
      suggestions: ["enabled", "cooldownSeconds"]
    })) {
      if (!body[section] || typeof body[section] !== "object") continue;
      patch[section] = {};
      for (const key of fields) if (body[section][key] !== undefined) patch[section][key] = body[section][key];
    }
    if (body.autoReplies !== undefined) patch.autoReplies = body.autoReplies;
    for (const path of [
      ["anonymous", "channelId"],
      ["museum", "sourceChannelId"],
      ["museum", "outputChannelId"]
    ]) {
      const [section, key] = path;
      if (patch[section]?.[key] === undefined) continue;
      const id = String(patch[section][key] || "");
      if (id) {
        if (!snowflake(id)) return res.status(400).json({ error: "Revisá uno de los canales seleccionados." });
        const channel = await guild.channels.fetch(id).catch(() => null);
        if (!channel?.isTextBased() || channel.type === ChannelType.GuildVoice) {
          return res.status(400).json({ error: "Elegí canales de texto de este servidor." });
        }
      }
      patch[section][key] = id;
    }
    try {
      const settings = await updateWebMultiServerSettings(guild.id, patch);
      return res.json({ ok: true, settings });
    } catch (error) {
      return res.status(400).json({ error: safeText(error.message || "No se pudo guardar la configuración.", 500) });
    }
  });

  app.get("/api/dashboard/:guildId/verifiers",requireSession,async(req,res)=>{
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    try { await refreshCommunityConfig(); }
    catch(error) { console.error("[BIXIE][DASHBOARD][VERIFIERS][SYNC]",error.message); return res.status(503).json({error:"No se pudo sincronizar la lista de verificadores. Inténtalo de nuevo."}); }
    res.setHeader("Cache-Control","no-store, private");
    return res.json({verifiers:getWebVerificationProfiles(guild.id)});
  });
  app.post("/api/dashboard/:guildId/verifiers",requireSession,async(req,res)=>{
    if(!requireCsrf(req,res,req.mollySession))return;
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    try { await refreshCommunityConfig(); }
    catch(error) { return res.status(503).json({error:"No se pudo sincronizar la configuración antes de crear el verificador."}); }
    try{return res.status(201).json({ok:true,verifier:await createWebVerificationProfile(guild.id,req.body?.name)});}
    catch(error){return res.status(400).json({error:error.message||"No se pudo crear el verificador."});}
  });
  app.post("/api/dashboard/:guildId/verifiers/:verifierId/duplicate",requireSession,async(req,res)=>{
    if(!requireCsrf(req,res,req.mollySession))return;
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    try { await refreshCommunityConfig(); }
    catch(error) { return res.status(503).json({error:"No se pudo sincronizar la configuración antes de duplicar el verificador."}); }
    try{
      const verifier=await duplicateWebVerificationProfile(guild.id,req.params.verifierId);
      return res.status(201).json({ok:true,verifier});
    }catch(error){return res.status(400).json({error:error.message||"No se pudo duplicar el verificador."});}
  });
  app.post("/api/dashboard/:guildId/verifiers/:verifierId/panels",requireSession,async(req,res)=>{
    if(!requireCsrf(req,res,req.mollySession))return;
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    try{await refreshCommunityConfig();}catch{return res.status(503).json({error:"No se pudo sincronizar la configuración antes de crear el embed."});}
    try{return res.status(201).json({ok:true,panel:await createWebVerificationPanel(guild.id,req.params.verifierId,req.body?.name)});}
    catch(error){return res.status(400).json({error:error.message||"No se pudo crear el embed CAPTCHA."});}
  });
  app.delete("/api/dashboard/:guildId/verifiers/:verifierId/panels/:panelId",requireSession,async(req,res)=>{
    if(!requireCsrf(req,res,req.mollySession))return;
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    try{await refreshCommunityConfig();}catch{return res.status(503).json({error:"No se pudo sincronizar la configuración antes de eliminar el embed."});}
    try{
      const settings=getWebVerificationSettings(guild.id,req.params.verifierId);
      const panel=settings.panels.find(item=>item.id===req.params.panelId);
      if(!panel||panel.id==="main")return res.status(400).json({error:"El panel principal no se puede eliminar."});
      if(panel.messageId&&panel.messageChannelId){
        const channel=await guild.channels.fetch(panel.messageChannelId).catch(()=>null);
        const message=channel?.isTextBased()?await channel.messages.fetch(panel.messageId).catch(()=>null):null;
        if(message)await message.delete().catch(()=>{});
      }
      await deleteWebVerificationPanel(guild.id,req.params.verifierId,req.params.panelId);
      return res.json({ok:true});
    }catch(error){return res.status(400).json({error:error.message||"No se pudo eliminar el embed CAPTCHA."});}
  });
  app.delete("/api/dashboard/:guildId/verifiers/:verifierId",requireSession,async(req,res)=>{
    if(!requireCsrf(req,res,req.mollySession))return;
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    try { await refreshCommunityConfig(); }
    catch(error) { return res.status(503).json({error:"No se pudo sincronizar la configuración antes de eliminar el verificador."}); }
    try{
      const settings=getWebVerificationSettings(guild.id,req.params.verifierId);
      for(const panel of settings.panels||[]){
        if(!panel.messageId||!panel.messageChannelId)continue;
        const panelChannel=await guild.channels.fetch(panel.messageChannelId).catch(()=>null);
        const panelMessage=panelChannel?.isTextBased()?await panelChannel.messages.fetch(panel.messageId).catch(()=>null):null;
        if(panelMessage)await panelMessage.delete().catch(()=>{});
      }
      await deleteWebVerificationProfile(guild.id,req.params.verifierId);
      return res.json({ok:true});
    }catch(error){return res.status(400).json({error:error.message||"No se pudo eliminar el verificador."});}
  });

  app.get("/api/dashboard/:guildId/verification", requireSession, async (req,res)=>{
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    try { await refreshCommunityConfig(); }
    catch (error) { console.error("[BIXIE][DASHBOARD][VERIFICATION][SYNC]", error.message); }
    res.setHeader("Cache-Control","no-store, private");return res.json({...getWebVerificationSettings(guild.id,String(req.query.verifierId||"default")),turnstileAvailable:isTurnstileConfigured()});
  });
  app.put("/api/dashboard/:guildId/verification", requireSession, async (req,res)=>{
    if(!requireCsrf(req,res,req.mollySession))return;
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    if(!isDatabaseReady())return res.status(503).json({error:"La base de datos no está disponible."});
    try { await refreshCommunityConfig(); }
    catch (error) { console.error("[BIXIE][DASHBOARD][VERIFICATION][SYNC]", error.message); return res.status(503).json({error:"No se pudo sincronizar la configuración con PostgreSQL. Inténtalo de nuevo."}); }
    const body=req.body||{},patch={},verifierId=String(body.verifierId||"default");
    const actorMember=await guild.members.fetch({user:req.mollySession.user.id,force:true}).catch(()=>null);
    const botMember=guild.members.me||await guild.members.fetchMe().catch(()=>null);
    if(!actorMember)return res.status(403).json({error:"No se pudo confirmar tu cuenta en este servidor."});
    const roleFields=["roleId","temporaryRoleId","finalRoleId","removeOnVerifyRoleId"];
    const roleSelectionSubmitted=body.rewardRoles!==undefined||body.joinRoleIds!==undefined||body.removeOnVerifyRoleIds!==undefined||roleFields.some(key=>body[key]!==undefined);
    if(roleSelectionSubmitted){
      const actorCanManageRoles=guild.ownerId===actorMember.id||
        actorMember.permissions.has(PermissionFlagsBits.Administrator)||
        actorMember.permissions.has(PermissionFlagsBits.ManageRoles);
      if(!actorCanManageRoles)return res.status(403).json({error:"Necesitas Gestionar roles para configurar los roles del CAPTCHA."});
      if(!botMember?.permissions.has(PermissionFlagsBits.ManageRoles))return res.status(400).json({error:"Bixie necesita el permiso Gestionar roles."});
    }
    if(body.enabled!==undefined)patch.enabled=Boolean(body.enabled);
    if(body.challengeStyle!==undefined)patch.challengeStyle=String(body.challengeStyle);
    if(patch.challengeStyle==="web_turnstile"&&!isTurnstileConfigured())return res.status(503).json({error:"Para activar Cloudflare Turnstile faltan TURNSTILE_SITE_KEY y TURNSTILE_SECRET_KEY en el entorno de Bixie."});
    for(const key of ["expiresSeconds","maxAttempts","temporaryMinutes","webWaitSeconds"])if(body[key]!==undefined)patch[key]=Number(body[key]);
    if(body.name!==undefined)patch.name=String(body.name||"").trim().slice(0,64);
    if(body.panelId!==undefined){
      const panelId=String(body.panelId||"");
      const currentPanel=getWebVerificationSettings(guild.id,verifierId).panels.find(item=>item.id===panelId);
      if(!currentPanel)return res.status(400).json({error:"El embed CAPTCHA seleccionado no existe."});
      patch.panelId=panelId;
      if(body.panelName!==undefined){
        const value=String(body.panelName||"").trim();
        if(!value||value.length>64)return res.status(400).json({error:"El nombre del embed debe tener entre 1 y 64 caracteres."});
        patch.panelName=value;
      }
      for(const [bodyKey,patchKey,max] of [["panelTitle","panelTitle",256],["panelDescription","panelDescription",4096]]){
        if(body[bodyKey]===undefined)continue;
        const value=String(body[bodyKey]??"");
        if(value.length>max)return res.status(400).json({error:"El campo "+bodyKey+" supera el límite de "+max+" caracteres."});
        patch[patchKey]=safeMultilineText(value,max);
      }
      if(body.panelColor!==undefined){
        const color=String(body.panelColor||"").replace(/^#/,"");
        if(!/^[0-9a-f]{6}$/i.test(color))return res.status(400).json({error:"El color del embed debe tener seis caracteres hexadecimales."});
        patch.panelColor=color.toUpperCase();
      }
    }else{
      const verificationPanelFields={verificationPanelTitle:256,verificationPanelDescription:4096};
      for(const [key,max] of Object.entries(verificationPanelFields)){
        if(body[key]===undefined)continue;
        const value=String(body[key]??"");
        if(value.length>max)return res.status(400).json({error:"El campo "+key+" supera el límite de "+max+" caracteres."});
        patch[key]=safeMultilineText(value,max);
      }
      if(body.verificationPanelColor!==undefined){
        const color=String(body.verificationPanelColor||"").replace(/^#/,"");
        if(!/^[0-9a-f]{6}$/i.test(color))return res.status(400).json({error:"El color del embed debe tener seis caracteres hexadecimales."});
        patch.verificationPanelColor=color.toUpperCase();
      }
    }
    const verificationMessageFields=["verificationWrongMessage","verificationAttemptsExhaustedMessage","verificationExpiredMessage","verificationSuccessMessage","verificationSystemErrorMessage"];
    for(const key of verificationMessageFields){
      if(body[key]===undefined)continue;
      const value=String(body[key]??"");
      if(value.length>1900)return res.status(400).json({error:"El campo "+key+" supera el límite de 1900 caracteres."});
      patch[key]=safeMultilineText(value,1900);
    }
    if(body.rewardRoles!==undefined){
      if(!Array.isArray(body.rewardRoles)||body.rewardRoles.length>10)return res.status(400).json({error:"Selecciona hasta diez roles de recompensa."});
      const rewards=body.rewardRoles.map(item=>({
        roleId:String(item?.roleId||""),
        durationMinutes:Number(item?.durationMinutes)||0,
        replacementRoleId:String(item?.replacementRoleId||"")
      }));
      if(rewards.some(item=>!snowflake(item.roleId)||!Number.isInteger(item.durationMinutes)||item.durationMinutes<0||item.durationMinutes>43200||(item.replacementRoleId&&!snowflake(item.replacementRoleId))))return res.status(400).json({error:"Uno de los roles o períodos temporales no es válido."});
      const targetIds=rewards.flatMap(item=>[item.roleId,item.replacementRoleId].filter(Boolean));
      const validation=await validateDashboardRoleIds(guild,req.mollySession.user.id,targetIds);
      if(!validation.ok)return res.status(validation.status).json({error:validation.error});
      if(new Set(rewards.map(item=>item.roleId)).size!==rewards.length)return res.status(400).json({error:"No repitas un rol en las recompensas."});
      patch.rewardRoles=rewards;
      patch.roleId=rewards[0]?.roleId||"";
    }
    if(body.joinRoleIds!==undefined){
      if(!Array.isArray(body.joinRoleIds)||body.joinRoleIds.length>5||body.joinRoleIds.some(id=>!snowflake(String(id))))return res.status(400).json({error:"Selecciona hasta cinco roles automáticos válidos."});
      const roleIds=[...new Set(body.joinRoleIds.map(String))];
      for(const id of roleIds){
        const role=await guild.roles.fetch(id).catch(()=>null);
        if(!canDashboardAssignRole(guild,actorMember,botMember,role))return res.status(400).json({error:"Uno de los roles automáticos no existe o no puedes otorgarlo por permisos o jerarquía."});
      }
      patch.joinRoleIds=roleIds;
    }
    if(body.profileType!==undefined){
      if(!["entry","special","temporary"].includes(String(body.profileType)))return res.status(400).json({error:"Selecciona un tipo de verificador válido."});
      patch.profileType=String(body.profileType);
    }
    if(body.requiredRoleIds!==undefined){
      if(!Array.isArray(body.requiredRoleIds)||body.requiredRoleIds.length>10||body.requiredRoleIds.some(id=>!snowflake(String(id))))return res.status(400).json({error:"Selecciona hasta diez roles requeridos válidos."});
      const requiredRoleIds=[...new Set(body.requiredRoleIds.map(String))];
      const validation=await validateDashboardRoleIds(guild,req.mollySession.user.id,requiredRoleIds);
      if(!validation.ok)return res.status(validation.status).json({error:validation.error});
      patch.requiredRoleIds=requiredRoleIds;
    }
    if(body.removeOnVerifyRoleIds!==undefined){
      if(!Array.isArray(body.removeOnVerifyRoleIds)||body.removeOnVerifyRoleIds.length>10||body.removeOnVerifyRoleIds.some(id=>!snowflake(String(id))))return res.status(400).json({error:"Selecciona hasta diez roles válidos para retirar al verificar."});
      const roleIds=[...new Set(body.removeOnVerifyRoleIds.map(String))];
      const validation=await validateDashboardRoleIds(guild,req.mollySession.user.id,roleIds);
      if(!validation.ok)return res.status(validation.status).json({error:validation.error});
      patch.removeOnVerifyRoleIds=roleIds;
      patch.removeOnVerifyRoleId=roleIds[0]||"";
    }
    for(const key of ["channelId","roleId","temporaryRoleId","finalRoleId","removeOnVerifyRoleId"]){
      if(body[key]===undefined)continue;
      const id=String(body[key]||"");
      if(id&&!snowflake(id))return res.status(400).json({error:"El ID seleccionado no es válido."});
      if(key==="channelId"&&id){
        const channel=await guild.channels.fetch(id).catch(()=>null);
        if(!channel?.isTextBased()||channel.type===ChannelType.GuildVoice)return res.status(400).json({error:"El canal de verificación debe ser un canal de texto de este servidor."});
      }
      if(key!=="channelId"&&id){
        const role=await guild.roles.fetch(id).catch(()=>null);
        if(!canDashboardAssignRole(guild,actorMember,botMember,role))return res.status(400).json({error:"Uno de los roles no existe o no puedes otorgarlo por permisos o jerarquía."});
      }
      patch[key]=id;
    }
    const nextVerificationSettings={...getWebVerificationSettings(guild.id,verifierId),...patch};
    const verificationRoleIds=["roleId","temporaryRoleId","finalRoleId"]
      .map(key=>String(nextVerificationSettings[key]||"")).filter(Boolean)
      .concat((nextVerificationSettings.removeOnVerifyRoleIds||[]).length
        ? nextVerificationSettings.removeOnVerifyRoleIds.map(String).filter(Boolean)
        : [String(nextVerificationSettings.removeOnVerifyRoleId||"")].filter(Boolean));
    if(new Set(verificationRoleIds).size!==verificationRoleIds.length)return res.status(400).json({error:"Cada función del CAPTCHA necesita un rol distinto."});
    try{return res.json({ok:true,settings:await updateWebVerificationSettings(guild.id,patch,verifierId)});}
    catch(error){return res.status(400).json({error:error.message||"No se pudo guardar la verificación."});}
  });
  app.post("/api/dashboard/:guildId/verifiers/publish-all", requireSession, async (req,res)=>{
    if(!requireCsrf(req,res,req.mollySession))return;
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    try { await refreshCommunityConfig(); }
    catch(error) { return res.status(503).json({error:"No se pudo sincronizar la configuración antes de publicar los verificadores."}); }
    try {
      const result=await publishAllWebVerificationPanels(guild);
      return res.json({ok:true,published:result.published,failed:result.failed});
    } catch(error) {
      return res.status(400).json({error:error.message||"No se pudieron publicar los paneles CAPTCHA."});
    }
  });
  app.post("/api/dashboard/:guildId/verification/publish", requireSession, async (req,res)=>{
    if(!requireCsrf(req,res,req.mollySession))return;
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    try { await refreshCommunityConfig(); }
    catch (error) { console.error("[BIXIE][DASHBOARD][VERIFICATION][SYNC]", error.message); return res.status(503).json({error:"No se pudo sincronizar la configuración. Inténtalo de nuevo."}); }
    try{return res.json({ok:true,...await publishWebVerificationPanel(guild,String(req.body?.verifierId||"default"),String(req.body?.panelId||"main"))});}
    catch(error){return res.status(400).json({error:error.message||"No se pudo publicar el panel CAPTCHA."});}
  });
  app.get("/api/verification/:guildId", requireSession, async (req,res) => {
    const guild = await authorizeGuildMember(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "Necesitás ser miembro de este servidor y Bixie debe estar instalada." });
    const verifierId=String(req.query.verifier||"default");
    const settings=getWebVerificationSettings(guild.id,verifierId);
    if(!settings.enabled||!["web_wait","web_sequence","web_turnstile"].includes(settings.challengeStyle))return res.status(404).json({error:"La verificación web no está activa en este servidor."});
    if(settings.challengeStyle==="web_turnstile"&&!isTurnstileConfigured())return res.status(503).json({error:"La verificación web segura no está configurada todavía."});
    if (!settings.roleId) return res.status(409).json({ error: "El servidor todavía no configuró el rol de verificado." });
    const member = await guild.members.fetch(req.mollySession.user.id).catch(() => null);
    if(settings.requiredRoleIds?.length&&(!member||!settings.requiredRoleIds.every(roleId=>member.roles.cache.has(roleId))))return res.status(403).json({error:"Este verificador requiere roles específicos del servidor."});
    const key = guild.id + ":" + req.mollySession.user.id + ":" + verifierId;
    let activeChallenge = webVerificationChallenges.get(key) || null;
    if (activeChallenge && activeChallenge.expiresAt <= Date.now()) {
      webVerificationChallenges.delete(key);
      setVerificationCooldown(guild.id, req.mollySession.user.id, 15_000, verifierId);
      activeChallenge = null;
    }
    const cooldownRemaining = getVerificationCooldownRemaining(guild.id, req.mollySession.user.id, verifierId);
    res.setHeader("Cache-Control", "no-store, private");
    return res.json({
      ok: true,
      user: { id: req.mollySession.user.id, username: req.mollySession.user.globalName || req.mollySession.user.username },
      guild: { id: guild.id, name: guild.name, icon: guild.iconURL({ size: 128 }) },
      style:settings.challengeStyle,
      turnstileSiteKey:settings.challengeStyle==="web_turnstile"?String(process.env.TURNSTILE_SITE_KEY||""):null,
      waitSeconds:settings.webWaitSeconds,
      expiresSeconds: settings.expiresSeconds,
      alreadyVerified:Boolean(isWebVerificationCompleted(guild.id,req.mollySession.user.id,verifierId)||(verifierId==="default"&&Boolean(member?.roles.cache.has(settings.roleId)))),
      challengeActive:Boolean(activeChallenge&&activeChallenge.style===settings.challengeStyle&&String(activeChallenge.verifierId||"default")===verifierId),
      challengeExpiresAt: activeChallenge?.expiresAt || null,
      retryAfterSeconds: Math.max(0, Math.ceil(cooldownRemaining / 1000)),
      csrfToken: req.mollySession.csrfToken
    });
  });
  app.post("/api/verification/:guildId/start", requireSession, async (req,res) => {
    if (!requireCsrf(req,res,req.mollySession)) return;
    const guild = await authorizeGuildMember(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "Necesitás ser miembro de este servidor y Bixie debe estar instalada." });
    const verifierId=String(req.body?.verifierId||"default");
    const settings=getWebVerificationSettings(guild.id,verifierId);
    if(!settings.enabled||!["web_wait","web_sequence","web_turnstile"].includes(settings.challengeStyle))return res.status(404).json({error:"La verificación web no está activa en este servidor."});
    if(settings.challengeStyle==="web_turnstile"&&!isTurnstileConfigured())return res.status(503).json({error:"La verificación web segura no está configurada todavía."});
    const member = await guild.members.fetch(req.mollySession.user.id).catch(() => null);
    if (!member) return res.status(403).json({ error: "No encontramos tu membresía en este servidor." });
    if(settings.requiredRoleIds?.length&&!settings.requiredRoleIds.every(roleId=>member.roles.cache.has(roleId)))return res.status(403).json({error:"Este verificador requiere roles específicos del servidor."});
    if(isWebVerificationCompleted(guild.id,req.mollySession.user.id,verifierId))return res.status(409).json({error:"already_verified"});
    if(verifierId==="default"&&settings.roleId&&member.roles.cache.has(settings.roleId)){
      recordWebVerificationCompletion(guild.id,req.mollySession.user.id,verifierId);
      return res.status(409).json({error:"already_verified"});
    }

    const key = guild.id + ":" + req.mollySession.user.id + ":" + verifierId;
    const now = Date.now();
    const existing = webVerificationChallenges.get(key);
    if (existing && existing.expiresAt > now && existing.style === settings.challengeStyle && String(existing.verifierId||"default")===verifierId) {
      if (existing.style === "web_sequence") existing.readyAt = now + WEB_VERIFICATION_DISPLAY_MS;
      return res.json({
        ok: true,
        style: existing.style,
        challengeId: existing.challengeId,
        imageData:existing.imageData||null,
        turnstileSiteKey:existing.style==="web_turnstile"?String(process.env.TURNSTILE_SITE_KEY||""):null,
        sequenceLength:existing.sequence?.length||0,
        choices:existing.choices||[],
        readyAt: existing.readyAt,
        expiresAt: existing.expiresAt,
        displayMs: WEB_VERIFICATION_DISPLAY_MS,
        waitSeconds: existing.style === "web_wait" ? settings.webWaitSeconds : 0,
        attemptsLeft: existing.attemptsLeft
      });
    }
    if (existing) webVerificationChallenges.delete(key);

    const cooldownRemaining = getVerificationCooldownRemaining(guild.id, req.mollySession.user.id, verifierId);
    if (cooldownRemaining > 0) {
      return res.status(429).json({
        error: "Espera " + Math.ceil(cooldownRemaining / 1000) + " segundos antes de iniciar otro desafío.",
        retryAfterSeconds: Math.ceil(cooldownRemaining / 1000)
      });
    }

    for (const [activeKey, active] of webVerificationChallenges) {
      if (Number(active?.expiresAt) <= now) webVerificationChallenges.delete(activeKey);
    }
    if (!webVerificationChallenges.has(key) && webVerificationChallenges.size >= MAX_ACTIVE_WEB_VERIFICATION_CHALLENGES) {
      return res.status(503).json({error:"Hay demasiadas verificaciones activas en este momento. Inténtalo de nuevo más tarde."});
    }

    const expiresAt=now+settings.expiresSeconds*1000;
    const isTurnstileChallenge=settings.challengeStyle==="web_turnstile";
    const wordChallenge=isTurnstileChallenge?{}:createWebButtonWordChallenge();
    const isWaitChallenge=settings.challengeStyle==="web_wait";
    const challenge = {
      guildId: guild.id,
      userId: req.mollySession.user.id,
      style:settings.challengeStyle,
      verifierId,
      challengeId:randomToken(),
      ...wordChallenge,
      readyAt:isTurnstileChallenge?now:now+(isWaitChallenge?settings.webWaitSeconds*1000:WEB_VERIFICATION_DISPLAY_MS),
      expiresAt,
      attemptsLeft: settings.maxAttempts
    };
    webVerificationChallenges.set(key, challenge);
    return res.json({
      ok: true,
      style: challenge.style,
      challengeId: challenge.challengeId,
      imageData:challenge.imageData||null,
      sequenceLength:challenge.sequence?.length||0,
      choices:challenge.choices||[],
      turnstileSiteKey:isTurnstileChallenge?String(process.env.TURNSTILE_SITE_KEY||""):null,
      readyAt: challenge.readyAt,
      expiresAt,
      displayMs: WEB_VERIFICATION_DISPLAY_MS,
      waitSeconds: isWaitChallenge ? settings.webWaitSeconds : 0,
      attemptsLeft: challenge.attemptsLeft
    });
  });
  app.post("/api/verification/:guildId/complete", requireSession, async (req,res) => {
    if (!requireCsrf(req,res,req.mollySession)) return;
    const guild = await authorizeGuildMember(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "Necesitás ser miembro de este servidor y Bixie debe estar instalada." });
    const verifierId = String(req.body?.verifierId || "default");
    const key = guild.id + ":" + req.mollySession.user.id + ":" + verifierId;
    const challenge = webVerificationChallenges.get(key);
    if (!challenge || challenge.guildId !== guild.id || challenge.userId !== req.mollySession.user.id || String(challenge.verifierId || "default") !== verifierId) {
      return res.status(409).json({ error: "No hay un desafío activo. Iniciá la verificación nuevamente." });
    }

    const verificationSettings=getWebVerificationSettings(guild.id,challenge.verifierId||"default");
    const verificationMember=await guild.members.fetch(req.mollySession.user.id).catch(()=>null);
    if(!verificationMember||(verificationSettings.requiredRoleIds?.length&&!verificationSettings.requiredRoleIds.every(roleId=>verificationMember.roles.cache.has(roleId)))){
      webVerificationChallenges.delete(key);
      return res.status(403).json({error:"Ya no cumples los roles requeridos para este verificador."});
    }
    if (challenge.style !== verificationSettings.challengeStyle) {
      webVerificationChallenges.delete(key);
      return res.status(409).json({ error: "El método de verificación cambió. Iniciá un desafío nuevo." });
    }
    if(["web_sequence","web_wait","web_turnstile"].includes(challenge.style)&&
        (!challenge.challengeId||String(req.body?.challengeId||"")!==challenge.challengeId)){
      return res.status(409).json({error:"Este desafío ya no es válido. Retomá la verificación para generar uno nuevo."});
    }
    const username = String(req.mollySession.user.globalName || req.mollySession.user.username || "");
    const messageValues = { mention: username, username, server: guild.name, attempts: 0 };
    const now = Date.now();
    if (now >= challenge.expiresAt) {
      webVerificationChallenges.delete(key);
      setVerificationCooldown(guild.id, req.mollySession.user.id, 15_000, challenge.verifierId || "default");
      return res.status(410).json({
        error: formatVerificationMessage(verificationSettings, "verificationExpiredMessage", messageValues)
      });
    }
    if (["web_wait", "web_sequence"].includes(challenge.style) && now < challenge.readyAt) {
      return res.status(425).json({
        error: challenge.style === "web_wait"
          ? "Todavía falta completar la espera de seguridad."
          : "Espera a que la imagen desaparezca antes de comprobar la respuesta.",
        remainingMs: challenge.readyAt - now
      });
    }

    if(challenge.style==="web_turnstile"){
      try{
        const expectedHostname=getTurnstileHostname();
        if(!expectedHostname)throw Object.assign(new Error("Cloudflare Turnstile no está configurado correctamente en Altare."),{status:503});
        await verifyTurnstileToken({
          token:req.body?.turnstileToken,
          secret:process.env.TURNSTILE_SECRET_KEY,
          expectedHostname,
          expectedAction:"bixie_verification",
          expectedCdata:challenge.challengeId,
          remoteIp:req.ip
        });
      }catch(error){
        if(Number(error.status)===400){
          challenge.attemptsLeft=Math.max(0,Number(challenge.attemptsLeft)-1);
          if(challenge.attemptsLeft<=0){
            webVerificationChallenges.delete(key);
            setVerificationCooldown(guild.id, req.mollySession.user.id, 60_000, challenge.verifierId || "default");
          }
        }
        return res.status(Number(error.status)||502).json({
          error:error.message||"No se pudo validar el CAPTCHA externo.",
          ...(Number(error.status)===400?{attemptsLeft:challenge.attemptsLeft}:{} )
        });
      }
    }else if(["web_wait","web_sequence"].includes(challenge.style)){
      const answer=req.body?.sequence;
      const correct = Array.isArray(answer) &&
        answer.length === challenge.sequence.length &&
        answer.every((value, index) => value === challenge.sequence[index]);
      if (!correct) {
        const attemptsLeft = Math.max(0, challenge.attemptsLeft - 1);
        if (attemptsLeft <= 0) {
          webVerificationChallenges.delete(key);
          setVerificationCooldown(guild.id, req.mollySession.user.id, 60_000, challenge.verifierId || "default");
          return res.status(400).json({
            error: formatVerificationMessage(verificationSettings, "verificationAttemptsExhaustedMessage", messageValues),
            attemptsLeft
          });
        }

        const nextWord = createWebButtonWordChallenge();
        const displayMs = WEB_VERIFICATION_DISPLAY_MS;
        const nextChallenge = {
          ...challenge,
          ...nextWord,
          challengeId: randomToken(),
          readyAt: Date.now() + (challenge.style === "web_wait"
            ? verificationSettings.webWaitSeconds * 1000
            : displayMs),
          attemptsLeft
        };
        webVerificationChallenges.set(key, nextChallenge);
        return res.status(400).json({
          error: formatVerificationMessage(verificationSettings, "verificationWrongMessage", {
            ...messageValues,
            attempts: attemptsLeft
          }),
          attemptsLeft,
          challenge: {
            challengeId: nextChallenge.challengeId,
            imageData: nextChallenge.imageData,
            sequenceLength: nextChallenge.sequence.length,
            choices: nextChallenge.choices,
            readyAt: nextChallenge.readyAt,
            waitSeconds: nextChallenge.style === "web_wait" ? verificationSettings.webWaitSeconds : 0,
            style: nextChallenge.style,
            displayMs
          }
        });
      }
    }

    webVerificationChallenges.delete(key);
    clearVerificationCooldown(guild.id, req.mollySession.user.id, challenge.verifierId || "default");
    try {
      const result=await completeWebVerification(client,guild.id,req.mollySession.user.id,challenge.verifierId||"default");
      return res.json({
        ok: true,
        ...result,
        message: result.successMessage || formatVerificationMessage(verificationSettings, "verificationSuccessMessage", messageValues)
      });
    } catch (error) {
      setVerificationCooldown(guild.id, req.mollySession.user.id, 3000, challenge.verifierId || "default");
      console.error("[BIXIE][WEB_VERIFICATION]", {
        guildId: guild.id,
        userId: req.mollySession.user.id,
        message: error.message
      });
      return res.status(400).json({
        error: formatVerificationMessage(verificationSettings, "verificationSystemErrorMessage", messageValues)
      });
    }
  });
  app.get("/api/dashboard/:guildId/honeypot", requireSession, async (req,res)=>{
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    res.setHeader("Cache-Control","no-store, private");return res.json(getWebHoneypotSettings(guild.id));
  });
  app.put("/api/dashboard/:guildId/honeypot", requireSession, async (req,res)=>{
    if(!requireCsrf(req,res,req.mollySession))return;
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    if(!isDatabaseReady())return res.status(503).json({error:"La base de datos no está disponible."});
    const body=req.body||{},patch={};
    if(body.action!==undefined)patch.action=String(body.action);
    if(body.banDeleteDays!==undefined)patch.banDeleteDays=Number(body.banDeleteDays);
    if(body.timeoutMinutes!==undefined){
      const timeoutMinutes=Number(body.timeoutMinutes);
      if(!Number.isInteger(timeoutMinutes)||timeoutMinutes<1||timeoutMinutes>40320)return res.status(400).json({error:"El timeout debe estar entre 1 y 40320 minutos."});
      patch.timeoutMinutes=timeoutMinutes;
    }
    for(const key of ["noticeMode","noticeMessage","embedTitle","embedDescription","embedColor","embedAuthor","embedAuthorIcon","embedThumbnail","embedImage","embedFooter"])if(body[key]!==undefined)patch[key]=String(body[key]||"");
    for(const [bodyKey,patchKey] of [["channelId","channelId"],["noticeChannelId","noticeChannelId"]]){
      if(body[bodyKey]===undefined)continue;
      const id=String(body[bodyKey]||"");
      if(id&&!snowflake(id))return res.status(400).json({error:"El ID del canal no es válido."});
      if(id){const channel=await guild.channels.fetch(id).catch(()=>null);if(!channel||channel.type!==ChannelType.GuildText)return res.status(400).json({error:"Honeypot necesita canales de texto de este servidor."});}
      patch[patchKey]=id;
    }
    try{
      const settings=await updateWebHoneypotSettings(guild.id,patch);
      return res.json({ok:true,settings});
    }catch(error){return res.status(400).json({error:error.message||"No se pudo guardar Honeypot."});}
  });
  app.post("/api/dashboard/:guildId/honeypot/refresh", requireSession, async (req,res)=>{
    if(!requireCsrf(req,res,req.mollySession))return;
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    if(!isDatabaseReady())return res.status(503).json({error:"La base de datos no está disponible."});
    try{await refreshWebHoneypotNotice(guild);return res.json({ok:true});}
    catch(error){return res.status(400).json({error:error.message||"No se pudo actualizar el aviso de Honeypot."});}
  });
  app.get("/api/dashboard/:guildId/activity-roles", requireSession, async (req,res)=>{
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    res.setHeader("Cache-Control","no-store, private");return res.json(getWebActivityRoleRules(guild.id));
  });
  app.put("/api/dashboard/:guildId/activity-roles", requireSession, async (req,res)=>{
    if(!requireCsrf(req,res,req.mollySession))return;
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    if(!isDatabaseReady())return res.status(503).json({error:"La base de datos no está disponible."});
    const rules=Array.isArray(req.body?.rules)?req.body.rules:[];
    if(rules.length>20)return res.status(400).json({error:"Puedes configurar hasta 20 reglas."});
    for(const rule of rules){
      const requiredId=String(rule.requiredRoleId||"");
      if(requiredId){
        if(!snowflake(requiredId)||!await guild.roles.fetch(requiredId).catch(()=>null))return res.status(400).json({error:"El rol inicial no pertenece a este servidor."});
      }
      const grantIds=[String(rule.addRoleId||""),String(rule.removeRoleId||"")].filter(Boolean);
      if(grantIds.some(id=>!snowflake(id)))return res.status(400).json({error:"Uno de los roles no es válido."});
      const validation=await validateDashboardRoleIds(guild,req.mollySession.user.id,grantIds);
      if(!validation.ok)return res.status(validation.status).json({error:validation.error});
    }
    try{return res.json({ok:true,...await updateWebActivityRoleRules(guild.id,rules)});}
    catch(error){return res.status(400).json({error:error.message||"No se pudieron guardar las reglas de actividad."});}
  });



  app.get("/api/dashboard/:guildId/roles", requireSession, async (req,res)=>{
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    try{
      const [actor,bot,roles]=await Promise.all([
        guild.members.fetch({user:req.mollySession.user.id,force:true}).catch(()=>null),
        guild.members.fetchMe().catch(()=>guild.members.me||null),
        guild.roles.fetch()
      ]);
      if(!actor)return res.status(403).json({error:"No se pudo confirmar tu cuenta en este servidor."});
      const actorCanManageRoles=guild.ownerId===actor.id||
        actor.permissions.has(PermissionFlagsBits.Administrator)||
        actor.permissions.has(PermissionFlagsBits.ManageRoles);
      if(!actorCanManageRoles)return res.status(403).json({error:"Necesitas Gestionar roles para elegir roles que puedas otorgar."});
      if(!bot?.permissions.has(PermissionFlagsBits.ManageRoles))return res.status(400).json({error:"Bixie necesita el permiso Gestionar roles."});
      const available=[...roles.values()]
        .filter(role=>canDashboardAssignRole(guild,actor,bot,role))
        .sort((a,b)=>b.position-a.position)
        .map(role=>({id:role.id,name:role.name,position:role.position}));
      res.setHeader("Cache-Control","no-store, private");
      return res.json({roles:available});
    }catch(error){
      console.error("[BIXIE][DASHBOARD][ROLES]",{guildId:guild.id,message:error.message});
      return res.status(500).json({error:"No se pudieron cargar los roles que puedes gestionar."});
    }
  });

  app.get("/api/dashboard/:guildId/channels", requireSession, async (req,res)=>{
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    try{
      const [fetchedChannels,botMember]=await Promise.all([
        guild.channels.fetch(),
        guild.members.fetchMe().catch(()=>guild.members.me||null)
      ]);
      const channels=[...fetchedChannels.values()]
        .filter(channel=>channel?.isTextBased()&&channel.type!==ChannelType.GuildVoice)
        .map(channel=>{
          const permissions=botMember?channel.permissionsFor(botMember):null;
          return {
            id:channel.id,name:channel.name,category:channel.parent?.name||"",
            canView:permissions?.has(PermissionFlagsBits.ViewChannel)??false,
            canSend:permissions?.has(PermissionFlagsBits.SendMessages)??false,
            canEmbed:permissions?.has(PermissionFlagsBits.EmbedLinks)??false,
            canReadHistory:permissions?.has(PermissionFlagsBits.ReadMessageHistory)??false
          };
        })
        .sort((a,b)=>(a.category||"").localeCompare(b.category||"","es")||a.name.localeCompare(b.name,"es"));
      const categories=[...fetchedChannels.values()]
        .filter(channel=>channel?.type===ChannelType.GuildCategory)
        .map(channel=>({id:channel.id,name:channel.name}))
        .sort((a,b)=>a.name.localeCompare(b.name,"es"));
      res.setHeader("Cache-Control","no-store, private");
      return res.json({channels,categories});
    }catch(error){
      console.error("[BIXIE][DASHBOARD][CHANNELS]",{guildId:guild.id,message:error.message});
      return res.status(500).json({error:"No se pudieron detectar los canales del servidor."});
    }
  });
  app.get("/api/dashboard/:guildId/autoreactions", requireSession, async (req,res)=>{
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    res.setHeader("Cache-Control","no-store, private");return res.json(getWebAutoReactionSettings(guild.id));
  });
  app.put("/api/dashboard/:guildId/autoreactions", requireSession, async (req,res)=>{
    if(!requireCsrf(req,res,req.mollySession))return;
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    if(!isDatabaseReady())return res.status(503).json({error:"La base de datos no está disponible."});
    const rules=Array.isArray(req.body?.rules)?req.body.rules:[];
    for(const rule of rules){
      if(!["all","images","files"].includes(String(rule.mode||"")))return res.status(400).json({error:"Seleccioná un tipo de mensaje válido."});
      if(!String(rule.emoji||"").trim()||String(rule.emoji).length>100)return res.status(400).json({error:"Escribí un emoji válido."});
      if(!Array.isArray(rule.channelIds)||!rule.channelIds.length)return res.status(400).json({error:"Seleccioná al menos un canal."});
      for(const id of rule.channelIds){if(!snowflake(String(id)))return res.status(400).json({error:"Uno de los canales no es válido."});const channel=await guild.channels.fetch(String(id)).catch(()=>null);if(!channel?.isTextBased()||channel.type===ChannelType.GuildVoice)return res.status(400).json({error:"Todos los canales deben ser canales de texto de este servidor."});}
    }
    try{return res.json({ok:true,...await updateWebAutoReactionSettings(guild.id,rules)});}
    catch(error){return res.status(400).json({error:error.message||"No se pudieron guardar las autorreacciones."});}
  });
  app.get("/api/dashboard/:guildId/alliances", requireSession, async (req,res)=>{
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    res.setHeader("Cache-Control","no-store, private");return res.json(getWebAllianceSettings(guild.id));
  });
  app.put("/api/dashboard/:guildId/alliances", requireSession, async (req,res)=>{
    if(!requireCsrf(req,res,req.mollySession))return;
    const guild=await authorizeGuild(client,req.mollySession,req.params.guildId);
    if(!guild)return res.status(403).json({error:"Bixie debe estar instalada y necesitás permisos de administración."});
    if(!isDatabaseReady())return res.status(503).json({error:"La base de datos no está disponible."});
    const patch={};
    for(const key of ["intakeChannelId","publishChannelId"]){if(req.body?.[key]===undefined)continue;const id=String(req.body[key]||"");if(id){if(!snowflake(id))return res.status(400).json({error:"El canal seleccionado no es válido."});const channel=await guild.channels.fetch(id).catch(()=>null);if(!channel?.isTextBased()||channel.type===ChannelType.GuildVoice)return res.status(400).json({error:"Elegí un canal de texto de este servidor."});}patch[key]=id;}
    if(req.body?.enabled!==undefined)patch.enabled=Boolean(req.body.enabled);
    for(const key of ["messageTemplate","embedTitle","embedDescription","embedFooter","embedColor"])if(req.body?.[key]!==undefined)patch[key]=String(req.body[key]);
    try{return res.json({ok:true,settings:await updateWebAllianceSettings(guild.id,patch)});}
    catch(error){return res.status(400).json({error:error.message||"No se pudo guardar el sistema de alianzas."});}
  });

  app.post("/api/dashboard/:guildId/community/test", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "No podés administrar este servidor ahora." });
    const event = String(req.body?.event || "");
    if (!["welcome", "welcomeDm", "goodbye", "goodbyeDm", "boost", "logs"].includes(event)) return res.status(400).json({ error: "Seleccioná un evento válido." });
    try {
      const message = await sendCommunityEventTest(client, guild.id, event, req.mollySession.user.id);
      return res.json({ ok: true, message });
    } catch (error) {
      return res.status(400).json({ error: safeText(error.message || "No se pudo enviar la prueba.", 500) });
    }
  });

  // Comunidad pública de Bixie: publicaciones, comentarios, reacciones y moderación.
  const COMMUNITY_KEY = "molly-community-feed-v1";
  let communityCache = null;
  let communityWrite = Promise.resolve();
  const communityRate = new Map();
  async function loadCommunity() {
    if (communityCache) return communityCache;
    const stored = await getStoredJson(COMMUNITY_KEY, { posts: {}, reports: [], moderationLog: [], moderatorIds: [] });
    communityCache = stored && typeof stored === "object" && stored.posts && typeof stored.posts === "object" ? stored : { posts: {}, reports: [], moderationLog: [], moderatorIds: [] };
    communityCache.reports = Array.isArray(communityCache.reports) ? communityCache.reports : [];
    communityCache.moderationLog = Array.isArray(communityCache.moderationLog) ? communityCache.moderationLog : [];
    communityCache.moderatorIds = [...new Set((Array.isArray(communityCache.moderatorIds) ? communityCache.moderatorIds : []).map(String).filter(snowflake))];
    return communityCache;
  }
  async function saveCommunity() {
    if (!isDatabaseReady()) throw new Error("La base de datos no está disponible.");
    const snapshot = structuredClone(communityCache || { posts: {} });
    communityWrite = communityWrite.catch(() => {}).then(() => setStoredJson(COMMUNITY_KEY, snapshot));
    await communityWrite;
  }
  async function isCommunityModerator(userId) {
    if (!userId) return false;
    const id = String(userId);
    if (isMollyDeveloper(id) || id === String(process.env.OWNER_ID || "")) return true;
    const data = await loadCommunity();
    return data.moderatorIds.includes(id);
  }
  function purgeExpiredCommunity(data) {
    const now = Date.now();
    let changed = false;
    for (const [id, post] of Object.entries(data.posts || {})) {
      if (post.deletedAt || now >= (Number(post.expiresAt) || Number(post.createdAt) + 86400000)) { delete data.posts[id]; changed = true; continue; }
      const before = (post.comments || []).length;
      post.comments = (post.comments || []).filter(comment => !comment.deletedAt && now < (Number(comment.expiresAt) || Number(comment.createdAt) + 86400000));
      if (post.comments.length !== before) changed = true;
    }
    return changed;
  }
  function socialAttachments(raw) {
    if (!Array.isArray(raw)) return [];
    if (raw.length > 5) throw new Error("Podés adjuntar hasta 5 archivos por publicación.");
    let total = 0;
    return raw.map(item => {
      const name = safeText(item?.name || "archivo", 100);
      const type = String(item?.type || "").toLowerCase();
      const data = String(item?.data || "");
      if (!/^(image\/(png|jpeg|webp|gif)|audio\/(mpeg|mp4|ogg|wav|webm)|video\/(mp4|webm)|application\/pdf|text\/plain)$/.test(type)) throw new Error("Tipo de archivo no compatible.");
      const match = data.match(/^data:([a-z0-9.+/-]+);base64,([a-z0-9+/=]+)$/i);
      if (!match || match[1].toLowerCase() !== type) throw new Error("Uno de los archivos adjuntos no es válido.");
      total += match[2].length;
      if (total > 7 * 1024 * 1024) throw new Error("El total de archivos no puede superar 5 MB.");
      return { name, type, data, size: Math.floor(match[2].length * 0.75) };
    });
  }
  function recordCommunityModeration(data, moderatorId, action, targetId, details = {}) {
    data.moderationLog ||= [];
    data.moderationLog.push({ id: crypto.randomUUID(), moderatorId: String(moderatorId), action, targetId: String(targetId), details, createdAt: Date.now() });
    if (data.moderationLog.length > 500) data.moderationLog.splice(0, data.moderationLog.length - 500);
  }
  function communityLimit(userId, action, max, windowMs) {
    const key = String(userId) + ":" + action;
    const now = Date.now();
    const recent = (communityRate.get(key) || []).filter(time => now - time < windowMs);
    if (recent.length >= max) return false;
    recent.push(now);
    communityRate.set(key, recent);
    return true;
  }
  function publicCommunityPost(post, viewerId = "") {
    const comments = Array.isArray(post.comments) ? post.comments : [];
    const reactions = post.reactions && typeof post.reactions === "object" ? post.reactions : {};
    return {
      id: post.id, text: post.text, category: post.category, pinned: post.pinned === true, editedAt: post.editedAt || null,
      attachments: Array.isArray(post.attachments) ? post.attachments : [], expiresAt: Number(post.expiresAt) || (Number(post.createdAt) + 86400000),
      author: post.author ? { ...post.author, id: post.authorId, avatarUrl: getSocialProfile(post.authorId).avatarUrl || post.author.avatarUrl } : null, authorId: post.authorId, createdAt: post.createdAt,
      reactionCount: Object.keys(reactions).length, reacted: Boolean(viewerId && reactions[viewerId]),
      comments: comments.filter(comment => !comment.deletedAt && Date.now() < (Number(comment.expiresAt) || (Number(comment.createdAt) + 86400000))).slice(-30).map(comment => ({ id: comment.id, text: comment.text, attachments: Array.isArray(comment.attachments) ? comment.attachments : [], author: comment.author ? { ...comment.author, id: comment.authorId, avatarUrl: getSocialProfile(comment.authorId).avatarUrl || comment.author.avatarUrl } : null, authorId: comment.authorId, createdAt: comment.createdAt }))
    };
  }
  app.get("/community", (_req, res) => res.redirect(301, "/"));
  app.get("/api/community/posts", async (req, res) => {
    try {
      const data = await loadCommunity();
      if (purgeExpiredCommunity(data)) await saveCommunity();
      let viewerId = "";
      try { viewerId = (await getSession(req))?.user?.id || ""; } catch {}
      const posts = Object.values(data.posts).filter(post => !post.deletedAt && Date.now() < (Number(post.expiresAt) || (Number(post.createdAt) + 86400000)))
        .sort((a,b) => Number(b.pinned)-Number(a.pinned) || Number(b.createdAt)-Number(a.createdAt))
        .slice(0, 80).map(post => publicCommunityPost(post, viewerId));
      res.setHeader("Cache-Control", "no-store");
      const restriction = viewerId ? (data.socialRestrictions || []).find(item => item.userId === String(viewerId) && (item.type === "ban" || Number(item.until) > Date.now())) : null;
      return res.json({ posts, authenticated: Boolean(viewerId), viewerId, canModerate: await isCommunityModerator(viewerId), canManageModerators: isMollyDeveloper(viewerId), restriction: restriction ? { type: restriction.type, reason: restriction.reason, until: restriction.until || null } : null });
    } catch (error) {
      console.error("[BIXIE][COMMUNITY][READ]", error.message);
      return res.status(503).json({ error: "No se pudo cargar Comunidad. Intentá nuevamente." });
    }
  });
  app.post("/api/community/posts", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    if (!isDatabaseReady()) return res.status(503).json({ error: "La base de datos no está disponible." });
    const text = safeText(req.body?.text, 1200);
    const category = String(req.body?.category || "general");
    let attachments = [];
    try { attachments = socialAttachments(req.body?.attachments); } catch (error) { return res.status(400).json({ error: error.message }); }
    if (text.length < 2 && !attachments.length) return res.status(400).json({ error: "Escribí un mensaje o adjuntá un archivo." });
    if (!["general","updates","help","ideas"].includes(category)) return res.status(400).json({ error: "Elegí una categoría válida." });
    const userId = req.mollySession.user.id;
    const communityState = await loadCommunity();
    const restriction = (communityState.socialRestrictions || []).find(item => item.userId === String(userId) && (item.type === "ban" || Number(item.until) > Date.now()));
    if (restriction) return res.status(403).json({ error: restriction.type === "ban" ? "No tenés permitido usar Social por ahora." : "Tu acceso a Social está suspendido hasta " + new Date(restriction.until).toLocaleString("es-CO") + "." });
    if (!communityLimit(userId, "post", 8, 60 * 60 * 1000)) return res.status(429).json({ error: "Llegaste al límite temporal de publicaciones. Probá más tarde." });
    try {
      const data = await loadCommunity();
      const id = crypto.randomUUID();
      data.posts[id] = {
        id, text, category, authorId: userId,
        author: { ...publicUser(req.mollySession.user), avatarUrl: avatarUrl(req.mollySession.user) },
        createdAt: Date.now(), expiresAt: Date.now() + 86400000, attachments, pinned: false, comments: [], reactions: {}
      };
      await saveCommunity();
      return res.status(201).json({ ok: true, post: publicCommunityPost(data.posts[id], userId) });
    } catch (error) {
      console.error("[BIXIE][COMMUNITY][POST]", error.message);
      return res.status(503).json({ error: "No se pudo publicar. Intentá nuevamente." });
    }
  });
  app.post("/api/community/posts/:id/comments", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const text = safeText(req.body?.text, 500);
    if (text.length < 1) return res.status(400).json({ error: "Escribí un comentario." });
    const userId = req.mollySession.user.id;
    const communityState = await loadCommunity();
    const restriction = (communityState.socialRestrictions || []).find(item => item.userId === String(userId) && (item.type === "ban" || Number(item.until) > Date.now()));
    if (restriction) return res.status(403).json({ error: restriction.type === "ban" ? "No tenés permitido usar Social por ahora." : "Tu acceso a Social está suspendido hasta " + new Date(restriction.until).toLocaleString("es-CO") + "." });
    if (!communityLimit(userId, "comment", 30, 60 * 60 * 1000)) return res.status(429).json({ error: "Estás comentando muy rápido. Probá más tarde." });
    try {
      const data = await loadCommunity();
      const post = data.posts[String(req.params.id)];
      if (!post || post.deletedAt || Date.now() >= (Number(post.expiresAt) || Number(post.createdAt) + 86400000)) return res.status(404).json({ error: "La publicación ya no está disponible." });
      post.comments ||= [];
      if (post.comments.length >= 300) return res.status(400).json({ error: "Esta publicación alcanzó el límite de comentarios." });
      const comment = { id: crypto.randomUUID(), text, expiresAt: Date.now() + 86400000, authorId: userId, author: { ...publicUser(req.mollySession.user), avatarUrl: avatarUrl(req.mollySession.user) }, createdAt: Date.now() };
      post.comments.push(comment);
      await saveCommunity();
      return res.status(201).json({ ok: true, comment: { ...comment } });
    } catch (error) {
      console.error("[BIXIE][COMMUNITY][COMMENT]", error.message);
      return res.status(503).json({ error: "No se pudo guardar el comentario." });
    }
  });
  app.post("/api/community/posts/:id/report", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const userId = String(req.mollySession.user.id);
    const reason = safeText(req.body?.reason, 240);
    if (reason.length < 3) return res.status(400).json({ error: "Contanos brevemente qué debería revisar el equipo." });
    if (!communityLimit(userId, "report", 5, 60 * 60 * 1000)) return res.status(429).json({ error: "Alcanzaste el límite temporal de reportes." });
    try {
      const data = await loadCommunity();
      const post = data.posts[String(req.params.id)];
      if (!post || post.deletedAt || Date.now() >= (Number(post.expiresAt) || Number(post.createdAt) + 86400000)) return res.status(404).json({ error: "La publicación ya no está disponible." });
      if (String(post.authorId) === userId) return res.status(400).json({ error: "No podés reportar tu propia publicación." });
      data.reports ||= [];
      if (data.reports.some(item => item.postId === post.id && item.reporterId === userId && !item.resolvedAt)) return res.status(409).json({ error: "Ya enviaste un reporte sobre esta publicación." });
      const report = { id: crypto.randomUUID(), postId: post.id, reporterId: userId, reason, status: "open", createdAt: Date.now() };
      data.reports.push(report);
      await saveCommunity();
      return res.status(201).json({ ok: true, message: "Reporte enviado al equipo de moderación." });
    } catch (error) {
      console.error("[BIXIE][COMMUNITY][REPORT]", error.message);
      return res.status(503).json({ error: "No se pudo enviar el reporte." });
    }
  });
  app.post("/api/community/posts/:id/comments/:commentId/report", requireSession, async (req,res) => {
    if(!requireCsrf(req,res,req.mollySession))return;
    const reporterId=String(req.mollySession.user.id),reason=safeText(req.body?.reason,240);
    if(reason.length<3)return res.status(400).json({error:"Contanos brevemente qué debería revisar el equipo."});
    if(!communityLimit(reporterId,"report",5,60*60*1000))return res.status(429).json({error:"Alcanzaste el límite temporal de reportes."});
    const data=await loadCommunity(),post=data.posts[String(req.params.id)],comment=post?.comments?.find(item=>item.id===String(req.params.commentId));
    if(!post||!comment||comment.deletedAt)return res.status(404).json({error:"El comentario ya no está disponible."});
    if(String(comment.authorId)===reporterId)return res.status(400).json({error:"No podés denunciar tu propio comentario."});
    data.reports||=[];
    if(data.reports.some(item=>item.commentId===comment.id&&item.reporterId===reporterId&&!item.resolvedAt))return res.status(409).json({error:"Ya enviaste un reporte sobre este comentario."});
    data.reports.push({id:crypto.randomUUID(),postId:post.id,commentId:comment.id,reporterId,reason,status:"open",createdAt:Date.now()});
    await saveCommunity();return res.status(201).json({ok:true,message:"Denuncia enviada al equipo de moderación."});
  });
  app.get("/api/community/moderation/reports", requireSession, async (req, res) => {
    if (!await isCommunityModerator(req.mollySession.user.id)) return res.status(403).json({ error: "No tenés permisos de moderación." });
    try {
      const data = await loadCommunity();
      const reports = (data.reports || []).filter(item => !item.resolvedAt).sort((a,b) => Number(b.createdAt)-Number(a.createdAt)).slice(0,100).map(item => {
        const post = data.posts[item.postId];
        return { ...item, postText: post?.text || "Publicación eliminada", postAuthorId: post?.authorId || "", postDeleted: Boolean(post?.deletedAt), commentText: post?.comments?.find(comment=>comment.id===item.commentId)?.text || "", reportType: item.commentId ? "comment" : "post" };
      });
      return res.json({ reports, moderationLog: (data.moderationLog || []).slice(-50).reverse() });
    } catch (error) {
      console.error("[BIXIE][COMMUNITY][MODERATION][READ]", error.message);
      return res.status(503).json({ error: "No se pudieron cargar los reportes." });
    }
  });
  app.get("/api/community/moderation/moderators", requireSession, async (req, res) => {
    if (!isMollyDeveloper(req.mollySession.user.id)) return res.status(403).json({ error: "Solo los desarrolladores de Bixie pueden administrar los moderadores." });
    try {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
      const data = await loadCommunity();
      const moderators = await Promise.all(data.moderatorIds.map(async id => {
        try {
          const lastRefresh = moderatorAvatarRefreshAt.get(id) || 0;
          const force = !lastRefresh || Date.now() - lastRefresh >= 15_000;
          const user = await client.users.fetch(id, { force });
          if (force) moderatorAvatarRefreshAt.set(id, Date.now());
          const extension = user.avatar?.startsWith("a_") ? "gif" : "png";
          return { id, username: user.username, globalName: user.globalName || user.username, avatarUrl: avatarUrl(user) };
        } catch { return { id, username: "Usuario de Discord", globalName: "Usuario de Discord", avatarUrl: null }; }
      }));
      return res.json({ moderators });
    } catch (error) {
      console.error("[BIXIE][COMMUNITY][MODERATORS][READ]", error.message);
      return res.status(503).json({ error: "No se pudo cargar la lista de moderadores." });
    }
  });
  app.post("/api/community/moderation/moderators", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const developerId = String(req.mollySession.user.id);
    if (!isMollyDeveloper(developerId)) return res.status(403).json({ error: "Solo los desarrolladores de Bixie pueden asignar insignias de moderador." });
    const targetId = String(req.body?.userId || "").trim();
    const action = String(req.body?.action || "");
    if (!snowflake(targetId)) return res.status(400).json({ error: "Ingresá un ID de usuario de Discord válido." });
    if (!["add", "remove"].includes(action)) return res.status(400).json({ error: "La acción de moderación no es válida." });
    if (isMollyDeveloper(targetId) || targetId === String(process.env.OWNER_ID || "")) {
      return res.status(400).json({ error: "Esta cuenta ya tiene permisos superiores y no necesita la insignia de moderador." });
    }
    if (action === "add" && !await client.users.fetch(targetId).catch(() => null)) {
      return res.status(404).json({ error: "No encontramos esa cuenta de Discord. Revisá el ID." });
    }
    try {
      const data = await loadCommunity();
      const current = new Set(data.moderatorIds);
      if (action === "add") {
        if (current.has(targetId)) return res.status(409).json({ error: "Esa persona ya tiene la insignia de moderador." });
        if (current.size >= 100) return res.status(400).json({ error: "Se alcanzó el máximo de 100 moderadores." });
        current.add(targetId);
      } else {
        if (!current.has(targetId)) return res.status(404).json({ error: "Ese usuario no tiene la insignia de moderador." });
        current.delete(targetId);
      }
      data.moderatorIds = [...current];
      recordCommunityModeration(data, developerId, action === "add" ? "grant_moderator" : "revoke_moderator", targetId);
      await saveCommunity();
      return res.json({ ok: true, action, moderatorIds: data.moderatorIds });
    } catch (error) {
      console.error("[BIXIE][COMMUNITY][MODERATORS][WRITE]", error.message);
      return res.status(503).json({ error: "No se pudo actualizar el equipo de moderación." });
    }
  });
  app.get("/api/community/moderation/announcements", requireSession, async (req, res) => {
    if (!await isCommunityModerator(req.mollySession.user.id)) return res.status(403).json({ error: "No tenés permisos de administración." });
    const data = await loadCommunity();
    return res.json({ announcements: (data.socialAnnouncements || []).slice().sort((a,b) => Number(b.createdAt)-Number(a.createdAt)).slice(0,50) });
  });
  app.post("/api/community/moderation/announcements", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const authorId = String(req.mollySession.user.id);
    if (!await isCommunityModerator(authorId)) return res.status(403).json({ error: "Solo administradores pueden publicar novedades internas." });
    const title = safeText(req.body?.title, 100), text = safeMultilineText(req.body?.text, 1200);
    if (!title || !text) return res.status(400).json({ error: "Completá el título y el contenido de la novedad." });
    const data = await loadCommunity(); data.socialAnnouncements ||= [];
    data.socialAnnouncements.push({ id: crypto.randomUUID(), title, text, authorId, author: safeText(req.mollySession.user.globalName || req.mollySession.user.username, 80), createdAt: Date.now() });
    data.socialAnnouncements = data.socialAnnouncements.slice(-100);
    recordCommunityModeration(data, authorId, "publish_social_announcement", data.socialAnnouncements.at(-1).id);
    await saveCommunity();
    return res.status(201).json({ ok: true });
  });
  app.get("/api/community/moderation/users", requireSession, async (req, res) => {
    if (!await isCommunityModerator(req.mollySession.user.id)) return res.status(403).json({ error: "No tenés permisos de moderación." });
    const data = await loadCommunity();
    const restrictions = (data.socialRestrictions || []).slice().sort((a,b) => Number(b.createdAt)-Number(a.createdAt)).slice(0,200);
    const users = await Promise.all(restrictions.map(async item => {
      try { const user = await client.users.fetch(item.userId); return { ...item, username: user.username, globalName: user.globalName || user.username, avatarUrl: avatarUrl(user) }; }
      catch { return { ...item, username: "Usuario de Discord", globalName: "Usuario de Discord", avatarUrl: null }; }
    }));
    return res.json({ restrictions: users });
  });
  app.post("/api/community/moderation/users", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const moderatorId = String(req.mollySession.user.id);
    if (!await isCommunityModerator(moderatorId)) return res.status(403).json({ error: "No tenés permisos de moderación." });
    const userId = String(req.body?.userId || "").trim(), action = String(req.body?.action || "");
    const reason = safeText(req.body?.reason || "Sin motivo indicado", 240);
    if (!snowflake(userId) || userId === moderatorId) return res.status(400).json({ error: "ID de usuario no válido." });
    if (!["ban", "suspend", "unsuspend", "unban"].includes(action)) return res.status(400).json({ error: "Acción no válida." });
    const durationHours = Number(req.body?.durationHours || 24);
    if (action === "suspend" && (!Number.isInteger(durationHours) || durationHours < 1 || durationHours > 8760)) return res.status(400).json({ error: "La suspensión debe durar entre 1 hora y 1 año." });
    try {
      const data = await loadCommunity(); data.socialRestrictions ||= [];
      data.socialRestrictions = data.socialRestrictions.filter(item => item.userId !== userId);
      if (action === "ban" || action === "suspend") data.socialRestrictions.push({ userId, type: action, reason, until: action === "suspend" ? Date.now() + durationHours * 3600000 : null, moderatorId, createdAt: Date.now() });
      recordCommunityModeration(data, moderatorId, "social_" + action, userId, { reason, durationHours: action === "suspend" ? durationHours : null });
      await saveCommunity(); return res.json({ ok: true, action });
    } catch { return res.status(503).json({ error: "No se pudo guardar la medida de moderación." }); }
  });
  app.post("/api/community/moderation/reports/:id/resolve", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const moderatorId = String(req.mollySession.user.id);
    if (!await isCommunityModerator(moderatorId)) return res.status(403).json({ error: "No tenés permisos de moderación." });
    try {
      const data = await loadCommunity();
      const report = (data.reports || []).find(item => item.id === String(req.params.id) && !item.resolvedAt);
      if (!report) return res.status(404).json({ error: "El reporte ya no está disponible." });
      const action = req.body?.action === "remove_post" ? "remove_post" : "dismiss";
      if (action === "remove_post") {
        const post = data.posts[report.postId];
        if (post && !post.deletedAt) { if(report.commentId){const comment=post.comments?.find(item=>item.id===report.commentId);if(comment){comment.deletedAt=Date.now();comment.deletedBy=moderatorId;}}else{post.deletedAt = Date.now(); post.deletedBy = moderatorId;} }
      }
      report.resolvedAt = Date.now();
      report.resolvedBy = moderatorId;
      report.resolution = action;
      recordCommunityModeration(data, moderatorId, action, report.commentId || report.postId, { reportId: report.id, commentId: report.commentId || null });
      await saveCommunity();
      return res.json({ ok: true, resolution: action });
    } catch (error) {
      console.error("[BIXIE][COMMUNITY][MODERATION][RESOLVE]", error.message);
      return res.status(503).json({ error: "No se pudo completar la acción de moderación." });
    }
  });
  app.delete("/api/community/posts/:id/comments/:commentId", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const moderatorId = String(req.mollySession.user.id);
    try {
      const data = await loadCommunity();
      const post = data.posts[String(req.params.id)];
      if (!post || post.deletedAt) return res.status(404).json({ error: "La publicación no está disponible." });
      const comment = (post.comments || []).find(item => item.id === String(req.params.commentId));
      if (!comment) return res.status(404).json({ error: "El comentario no existe." });
      if (String(comment.authorId) !== moderatorId && !(await isCommunityModerator(moderatorId))) return res.status(403).json({ error: "Solo quien escribió el comentario o el equipo de moderación puede eliminarlo." });
      comment.deletedAt = Date.now();
      comment.deletedBy = moderatorId;
      recordCommunityModeration(data, moderatorId, "delete_comment", comment.id, { postId: post.id });
      await saveCommunity();
      return res.json({ ok: true });
    } catch (error) {
      console.error("[BIXIE][COMMUNITY][COMMENT][DELETE]", error.message);
      return res.status(503).json({ error: "No se pudo eliminar el comentario." });
    }
  });
  app.post("/api/community/posts/:id/react", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    try {
      const data = await loadCommunity();
      const post = data.posts[String(req.params.id)];
      if (!post || post.deletedAt) return res.status(404).json({ error: "La publicación ya no está disponible." });
      post.reactions ||= {};
      const userId = req.mollySession.user.id;
      if (post.reactions[userId]) delete post.reactions[userId]; else post.reactions[userId] = "like";
      await saveCommunity();
      return res.json({ ok: true, reacted: Boolean(post.reactions[userId]), reactionCount: Object.keys(post.reactions).length });
    } catch (error) {
      console.error("[BIXIE][COMMUNITY][REACTION]", error.message);
      return res.status(503).json({ error: "No se pudo guardar la reacción." });
    }
  });
  app.put("/api/community/posts/:id", requireSession, async (req,res) => {
    if (!requireCsrf(req,res,req.mollySession)) return;
    const data=await loadCommunity(), post=data.posts[String(req.params.id)];
    if(!post||post.deletedAt||Date.now()>=(Number(post.expiresAt)||Number(post.createdAt)+86400000))return res.status(404).json({error:"La publicación ya no está disponible."});
    if(String(post.authorId)!==String(req.mollySession.user.id))return res.status(403).json({error:"Solo quien publicó puede editar este mensaje."});
    const text=safeText(req.body?.text,1200);
    let attachments;try{attachments=socialAttachments(req.body?.attachments); }catch(error){return res.status(400).json({error:error.message});}
    if(text.length<2&&!attachments.length)return res.status(400).json({error:"Escribí un mensaje o adjuntá un archivo."});
    post.text=text;post.attachments=attachments;post.editedAt=Date.now();await saveCommunity();
    return res.json({ok:true,post:publicCommunityPost(post,req.mollySession.user.id)});
  });
  app.delete("/api/community/posts/:id", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const data = await loadCommunity();
    const post = data.posts[String(req.params.id)];
    if (!post || post.deletedAt) return res.status(404).json({ error: "La publicación no existe." });
    const moderator = await isCommunityModerator(req.mollySession.user.id);
    if (post.authorId !== req.mollySession.user.id && !moderator) return res.status(403).json({ error: "Solo quien publicó o el equipo de Bixie puede eliminar esto." });
    post.deletedAt = Date.now();
    post.deletedBy = req.mollySession.user.id;
    recordCommunityModeration(data, req.mollySession.user.id, "delete_post", post.id, { authorId: post.authorId });
    await saveCommunity();
    return res.json({ ok: true });
  });
  app.post("/api/community/posts/:id/pin", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    if (!await isCommunityModerator(req.mollySession.user.id)) return res.status(403).json({ error: "Solo el equipo de moderación puede destacar anuncios." });
    const data = await loadCommunity();
    const post = data.posts[String(req.params.id)];
    if (!post || post.deletedAt) return res.status(404).json({ error: "La publicación no existe." });
    post.pinned = !post.pinned;
    post.pinnedAt = post.pinned ? Date.now() : null;
    recordCommunityModeration(data, req.mollySession.user.id, post.pinned ? "pin_post" : "unpin_post", post.id);
    await saveCommunity();
    return res.json({ ok: true, pinned: post.pinned });
  });

  app.get("/api/fanarts", async (_req, res) => {
    const data = await loadFanarts();
    const items = Object.values(data.items).filter(item => item.status === "approved").map(item => ({ id: item.id, image: item.image, title: item.title, authorName: item.authorName, authorId: item.authorId, likes: Number(item.likes) || 0, dislikes: Number(item.dislikes) || 0, createdAt: item.createdAt, featured: false }));
    items.sort((a,b) => (b.likes-a.likes) || (a.dislikes-b.dislikes) || (b.createdAt-a.createdAt));
    if (items[0]) items[0].featured = true;
    res.setHeader("Cache-Control", "public, max-age=30");
    res.json({ fanarts: items, featured: items[0] || null });
  });

  app.post("/api/fanarts", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const title = safeText(req.body?.title || "Fanart de Bixie", 80);
    const mime = String(req.body?.mime || "").toLowerCase();
    const raw = String(req.body?.imageData || "");
    const match = raw.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,([a-z0-9+/=]+)$/i);
    if (!match || match[1].toLowerCase() !== mime || raw.length > 8_500_000) return res.status(400).json({ error: "Subí una imagen PNG, JPG, WEBP o GIF de hasta 6 MB." });
    const buffer = Buffer.from(match[2], "base64");
    if (!buffer.length || buffer.length > 6 * 1024 * 1024) return res.status(400).json({ error: "La imagen supera el límite de 6 MB." });
    const existingFanarts = await loadFanarts();
    const recentUploads = Object.values(existingFanarts.items).filter(item => item.authorId === req.mollySession.user.id && Date.now() - Number(item.createdAt || 0) < 24 * 60 * 60 * 1000).length;
    if (recentUploads >= 3) return res.status(429).json({ error: "Podés enviar hasta 3 fanarts cada 24 horas." });
    const storageId = process.env.BIXIE_IMAGE_CHANNEL_ID;
    if (!storageId) return res.status(503).json({ error: "El almacenamiento de imágenes todavía no está configurado." });
    try {
      const channel = await client.channels.fetch(storageId);
      if (!channel?.isTextBased?.()) return res.status(503).json({ error: "El canal de almacenamiento no está disponible." });
      const ext = { "image/png":"png", "image/jpeg":"jpg", "image/webp":"webp", "image/gif":"gif" }[mime];
      const fileName = "fanart-" + Date.now() + "-" + req.mollySession.user.id.slice(-5) + "." + ext;
      const message = await channel.send({ content: "🎨 Fanart enviado para revisión · " + req.mollySession.user.id, files: [{ attachment: buffer, name: fileName }] });
      const attachment = message.attachments.first();
      if (!attachment?.url) throw new Error("Discord no devolvió el archivo.");
      const data = await loadFanarts();
      const id = crypto.randomUUID();
      data.items[id] = { id, title, image: attachment.url.split("?")[0], authorId: req.mollySession.user.id, authorName: safeText(req.mollySession.user.globalName || req.mollySession.user.username, 64), likes: 0, dislikes: 0, votes: {}, status: "pending", createdAt: Date.now(), storageMessageId: message.id };
      await saveFanarts();
      return res.status(201).json({ ok: true, message: "¡Fanart enviado! Aparecerá públicamente después de la revisión." });
    } catch (error) {
      console.error("[BIXIE][FANART][UPLOAD][ERROR]", { message: error.message });
      return res.status(503).json({ error: "No se pudo guardar el fanart. Revisá el almacenamiento de imágenes." });
    }
  });

  app.post("/api/fanarts/:id/vote", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const type = String(req.body?.type || "");
    if (!["like","dislike"].includes(type)) return res.status(400).json({ error: "Voto no válido." });
    const data = await loadFanarts();
    const item = data.items[String(req.params.id)];
    if (!item || item.status !== "approved") return res.status(404).json({ error: "Ese fanart no está disponible." });
    const userId = req.mollySession.user.id;
    if (item.authorId === userId) return res.status(403).json({ error: "No podés votar tu propio fanart." });
    const previous = item.votes?.[userId];
    if (previous) return res.status(409).json({ error: "Solo podés votar una vez cada fanart." });
    item.votes ||= {};
    item.votes[userId] = type;
    if (type === "like") item.likes = (Number(item.likes)||0)+1;
    else item.dislikes = (Number(item.dislikes)||0)+1;
    await saveFanarts();
    return res.json({ ok: true, likes: item.likes, dislikes: item.dislikes });
  });

  app.get("/api/fanarts/moderation", requireSession, async (req, res) => {
    if (!isMollyDeveloper(req.mollySession.user.id)) return res.status(403).json({ error: "Solo el equipo de Bixie puede moderar fanarts." });
    const data = await loadFanarts();
    return res.json({ pending: Object.values(data.items).filter(item => item.status === "pending") });
  });
  app.post("/api/fanarts/:id/moderate", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    if (!isMollyDeveloper(req.mollySession.user.id)) return res.status(403).json({ error: "Solo el equipo de Bixie puede moderar fanarts." });
    const status = String(req.body?.status || "");
    if (!["approved","rejected"].includes(status)) return res.status(400).json({ error: "Estado no válido." });
    const data = await loadFanarts();
    const item = data.items[String(req.params.id)];
    if (!item) return res.status(404).json({ error: "No se encontró el fanart." });
    item.status = status;
    item.moderatedAt = Date.now();
    item.moderatedBy = req.mollySession.user.id;
    await saveFanarts();
    return res.json({ ok: true });
  });

  app.get("/api/servers/:guildId/bump-status", requireSession, async (req, res) => {
    const guild = await authorizeGuildMember(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "Para consultar el bump tenés que pertenecer a este servidor." });
    const directory = await loadDirectory();
    const item = directory.servers[guild.id];
    if (!item?.verifiedAt || String(item.guildId || "") !== guild.id) {
      return res.status(404).json({ registered: false, error: "Este servidor no está publicado en Bixie Servers." });
    }
    const lastBumpAt = Number(item.lastBumpAt) || 0;
    const remainingMs = lastBumpAt ? Math.max(0, BUMP_COOLDOWN - (Date.now() - lastBumpAt)) : 0;
    return res.json({ registered: true, bumpCount: Math.max(0,Number(item.bumpCount)||0), lastBumpAt: lastBumpAt || null, remainingMs, nextBumpAt: lastBumpAt ? lastBumpAt + BUMP_COOLDOWN : null });
  });

  app.get("/api/servers/:guildId", async (req, res) => {
    const guildId = String(req.params.guildId);
    if (!snowflake(guildId)) return res.status(404).json({ error: "Servidor no encontrado." });
    const directory = await loadDirectory();
    const item = directory.servers[guildId];
    const guild = client.guilds.cache.get(guildId);
    if (!item?.verifiedAt || !guild) return res.status(404).json({ error: "Este servidor no tiene una ficha pública disponible." });
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    return res.json({ id: guild.id, name: guild.name, icon: guild.iconURL({ size: 256 }) || "https://cdn.discordapp.com/embed/avatars/" + (Number(guild.id.slice(-1)) % 6) + ".png", discordBanner: guild.bannerURL?.({ size: 1024, extension: "png" }) || null, memberCount: guild.memberCount, description: item.description || "", invite: item.invite || "", website: item.website || "", banner: item.banner || item.bannerUrl || item.bannerURL || "", bannerType: mediaKind(item.banner || item.bannerUrl || item.bannerURL || ""), tags: item.tags || [], category: item.category || "community", language: item.language || "es", bumpCount: Math.max(0,Number(item.bumpCount)||0), lastBumpAt: item.lastBumpAt || null, verifiedAt: item.verifiedAt || null });
  });

  app.get("/api/servers", async (_req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    const directory = await loadDirectory();
    const servers = Object.values(directory.servers).filter(item => item.verifiedAt && client.guilds.cache.has(item.guildId)).map(item => {
      const guild = client.guilds.cache.get(item.guildId);
      return {
        id: guild.id, name: guild.name, icon: guild.iconURL({ size: 128 }) || "https://cdn.discordapp.com/embed/avatars/" + (Number(guild.id.slice(-1)) % 6) + ".png",
        memberCount: guild.memberCount, description: item.description,
        invite: item.invite, tags: item.tags, category: item.category || "community", language: item.language || "es", website: item.website,
        banner: item.banner || item.bannerUrl || item.bannerURL || "", bannerType: mediaKind(item.banner || item.bannerUrl || item.bannerURL || ""), bumpCount: Math.max(0,Number(item.bumpCount)||0), lastBumpAt: item.lastBumpAt || null, verifiedAt: item.verifiedAt || null
      };
    });
    servers.sort((a, b) => Number(b.lastBumpAt || 0) - Number(a.lastBumpAt || 0));
    res.json({ servers });
  });

  app.get("/api/bots", async (_req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    const directory = await loadBotDirectory();
    const bots = Object.values(directory.bots).filter(item => item?.verifiedAt).map(item => ({
      id: item.applicationId, name: item.name, description: item.description || "",
      invite: item.invite || "", website: item.website || "", avatar: item.avatar || "", banner: item.banner || "",
      registeredAt: item.verifiedAt
    }));
    bots.sort((a,b) => Number(b.registeredAt || 0) - Number(a.registeredAt || 0));
    return res.json({ bots });
  });

  app.post("/api/bots/register", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const userId = String(req.mollySession.user.id);
    const applicationId = safeText(req.body?.applicationId, 24);
    const publicKey = safeText(req.body?.publicKey, 128).toLowerCase();
    const name = safeText(req.body?.name, 80);
    const description = safeMultilineText(req.body?.description, 500);
    const invite = safeText(req.body?.invite, 250);
    const website = safeText(req.body?.website, 250);
    const avatar = safeText(req.body?.avatar, 500);
    const banner = safeText(req.body?.banner, 500);
    if (!snowflake(applicationId)) return res.status(400).json({ error: "Ingresá un ID de aplicación de Discord válido." });
    if (!/^[a-f0-9]{64}$/.test(publicKey)) return res.status(400).json({ error: "La clave pública debe contener exactamente 64 caracteres hexadecimales." });
    if (!name) return res.status(400).json({ error: "El nombre del bot es obligatorio." });
    if (invite && !validHttps(invite)) return res.status(400).json({ error: "El enlace de invitación debe usar HTTPS." });
    if (!validHttps(website) || !validHttps(avatar) || !validHttps(banner)) return res.status(400).json({ error: "Los enlaces deben utilizar HTTPS." });
    const directory = await loadBotDirectory();
    const current = directory.bots[applicationId];
    if (current?.verifiedAt && String(current.registeredBy) !== userId) return res.status(409).json({ error: "Este bot ya está publicado por otra cuenta." });
    const duplicate = Object.values(directory.bots).find(item => item?.verifiedAt && (String(item.applicationId) === applicationId || String(item.publicKey).toLowerCase() === publicKey) && String(item.applicationId) !== applicationId);
    if (duplicate) return res.status(409).json({ error: "Este bot o su clave pública ya están registrados." });
    const userBot = Object.values(directory.bots).find(item => item?.verifiedAt && String(item.registeredBy) === userId && String(item.applicationId) !== applicationId);
    if (userBot) return res.status(409).json({ error: "Cada cuenta puede publicar un solo bot en Bixie Bots." });
    directory.bots[applicationId] = {
      ...(current || {}), applicationId, publicKey, name, description, invite, website, avatar, banner,
      registeredBy: current?.registeredBy || userId, verifiedAt: current?.verifiedAt || Date.now()
    };
    await saveBotDirectory();
    return res.status(201).json({ ok: true, bot: { applicationId, name } });
  });

  app.post("/api/servers/register", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const guild = await authorizeGuild(client, req.mollySession, String(req.body?.guildId || ""));
    if (!guild) return res.status(403).json({ error: "No tenés permisos para registrar ese servidor, o Bixie no está allí." });
    const directory = await loadDirectory();
    const userId = String(req.mollySession.user.id);
    const current = directory.servers[guild.id] || {};
    const alreadyRegistered = Boolean(current.verifiedAt);
    if (alreadyRegistered && String(current.registeredBy || current.ownerId || "") !== userId) {
      return res.status(409).json({ error: "Este servidor ya está publicado por otra cuenta." });
    }
    const otherListing = Object.values(directory.servers).find(item => item?.verifiedAt && String(item.registeredBy || item.ownerId || "") === userId && String(item.guildId || "") !== guild.id);
    if (otherListing) return res.status(409).json({ error: "Cada cuenta puede publicar un solo servidor en Bixie Servers." });
    directory.servers[guild.id] = {
      ...current,
      guildId: guild.id, ownerId: guild.ownerId, registeredBy: current.registeredBy || userId,
      description: current.description || "¡Bienvenidos a nuestra comunidad!",
      invite: current.invite || "", tags: current.tags || [], category: current.category || "community", language: current.language || "es",
      website: current.website || "", banner: current.banner || current.bannerUrl || current.bannerURL || "",
      bumpCount: current.bumpCount || 0, lastBumpAt: current.lastBumpAt || null,
      verifiedAt: current.verifiedAt || Date.now()
    };
    await saveDirectory();
    res.json({ ok: true, alreadyRegistered, server: { id: guild.id, name: guild.name } });
  });

  app.get("/api/servers/:guildId/manage", requireSession, async (req, res) => {
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "No tenés permisos para administrar este servidor." });
    const directory = await loadDirectory();
    const item = directory.servers[guild.id];
    if (!item) return res.status(404).json({ error: "El servidor todavía no está registrado." });
    if (String(item.registeredBy || item.ownerId || "") !== String(req.mollySession.user.id)) return res.status(403).json({ error: "La ficha pública está administrada por otra cuenta." });
    res.json({ description: item.description, invite: item.invite, website: item.website, banner: item.banner || item.bannerUrl || item.bannerURL || "", tags: item.tags || [], category: item.category || "community", language: item.language || "es" });
  });

  app.put("/api/servers/:guildId", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const guild = await authorizeGuild(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "No tenés permisos para editar este servidor." });
    const directory = await loadDirectory();
    const item = directory.servers[guild.id];
    if (!item) return res.status(404).json({ error: "Primero registrá este servidor en el directorio." });
    if (String(item.registeredBy || item.ownerId || "") !== String(req.mollySession.user.id)) return res.status(403).json({ error: "La ficha pública está administrada por otra cuenta." });
    const body = req.body || {};
    const description = safeText(body.description, 500);
    const invite = safeText(body.invite, 250);
    const website = safeText(body.website, 250);
    const banner = body.banner === undefined ? (item.banner || item.bannerUrl || item.bannerURL || "") : safeText(body.banner, 500);
    const tags = Array.isArray(body.tags) ? body.tags.slice(0, 5).map(x => safeText(x, 24)).filter(Boolean) : [];
    const category = safeText(body.category || "community", 32).toLowerCase();
    const language = safeText(body.language || "es", 12).toLowerCase();
    const allowedCategories = ["community","gaming","anime","art","music","education","technology","roleplay","social","support","other"];
    if (!allowedCategories.includes(category)) return res.status(400).json({ error: "Elegí una categoría válida." });
    if (!/^[a-z]{2,3}(-[a-z]{2})?$/.test(language)) return res.status(400).json({ error: "El idioma debe ser un código corto, por ejemplo es o en." });
    if (invite && !validInvite(invite)) return res.status(400).json({ error: "La invitación debe ser un enlace oficial de Discord." });
    if (!validHttps(website) || !validHttps(banner)) return res.status(400).json({ error: "Los enlaces deben utilizar HTTPS." });
    if (banner && !/^https:\/\//i.test(banner)) return res.status(400).json({ error: "El banner debe usar HTTPS." });
    item.description = description;
    item.invite = invite;
    item.website = website;
    item.banner = banner;
    item.tags = [...new Set(tags)];
    item.category = category;
    item.language = language;
    await saveDirectory();
    res.json({ ok: true });
  });

  app.post("/api/servers/:guildId/bump", requireSession, async (req, res) => {
    if (!requireCsrf(req, res, req.mollySession)) return;
    const guild = await authorizeGuildMember(client, req.mollySession, req.params.guildId);
    if (!guild) return res.status(403).json({ error: "Solo los miembros de este servidor pueden hacerle bump desde Bixie." });
    const directory = await loadDirectory();
    const item = directory.servers[guild.id];
    if (!item?.verifiedAt || String(item.guildId || "") !== guild.id) {
      return res.status(404).json({ error: "Este servidor todavía no está publicado en Bixie Servers." });
    }
    const result = await recordServerBump(guild.id, req.mollySession.user.id, "web");
    if (!result.ok && result.remainingMs) return res.status(429).json({ error: "Este servidor ya recibió un bump. Podés volver a destacarlo en " + Math.ceil(result.remainingMs / 60000) + " minutos.", remainingMs: result.remainingMs });
    if (!result.ok && result.error === "not_registered") return res.status(404).json({ error: "Este servidor no está publicado en Bixie Servers." });
    if (!result.ok) return res.status(503).json({ error: "Oops, no pudimos registrar el bump. Intentá de nuevo." });
    return res.json({ ok: true, bumpCount: result.bumpCount, lastBumpAt: result.lastBumpAt, nextBumpAt: result.nextBumpAt });
  });
}

export async function recordServerRegistration(guildId, userId) {
  if (!isDatabaseReady()) return { ok: false, error: "database_unavailable" };
  if (!snowflake(String(guildId))) return { ok: false, error: "invalid_guild" };
  const guild = portalClient?.guilds?.cache?.get(String(guildId));
  if (!guild) return { ok: false, error: "bot_not_in_server" };
  const directory = await loadDirectory();
  const current = directory.servers[guild.id] || {};
  const alreadyRegistered = Boolean(current.verifiedAt);
  const registeringUser = String(userId || "");
  if (alreadyRegistered && String(current.registeredBy || current.ownerId || "") !== registeringUser) return { ok: false, error: "already_registered_by_other" };
  const otherListing = Object.values(directory.servers).find(item => item?.verifiedAt && String(item.registeredBy || item.ownerId || "") === registeringUser && String(item.guildId || "") !== guild.id);
  if (otherListing) return { ok: false, error: "user_server_limit" };
  directory.servers[guild.id] = {
    ...current,
    guildId: guild.id, ownerId: guild.ownerId,
    description: current.description || "¡Bienvenidos a nuestra comunidad!",
    invite: current.invite || "", tags: current.tags || [], category: current.category || "community", language: current.language || "es",
    website: current.website || "", banner: current.banner || current.bannerUrl || current.bannerURL || "",
    bumpCount: current.bumpCount || 0, lastBumpAt: current.lastBumpAt || null,
    verifiedAt: current.verifiedAt || Date.now(),
    registeredBy: current.registeredBy || registeringUser
  };
  await saveDirectory();
  return { ok: true, alreadyRegistered, server: { id: guild.id, name: guild.name } };
}

export async function recordServerMetric(guildId, type, amount = 1) { await addMetric(guildId, type, amount); }

export async function isServerRegistered(guildId) {
  if (!isDatabaseReady() || !snowflake(String(guildId))) return false;
  const directory = await loadDirectory();
  const item = directory.servers[String(guildId)];
  return Boolean(item && item.verifiedAt);
}

export async function recordServerBump(guildId, userId, source = "discord") {
  if (!isDatabaseReady()) return { ok: false, error: "database_unavailable" };
  if (!snowflake(String(guildId))) return { ok: false, error: "invalid_guild" };
  const guild = portalClient?.guilds?.cache?.get(String(guildId));
  if (!guild) return { ok: false, error: "bot_not_in_server" };
  const directory = await loadDirectory();
  const item = directory.servers[String(guildId)];
  if (!item?.verifiedAt || String(item.guildId || "") !== String(guildId)) return { ok: false, error: "not_registered" };
  const now = Date.now();
  const last = Number(item.lastBumpAt) || 0;
  const remainingMs = BUMP_COOLDOWN - (now - last);
  if (remainingMs > 0) return { ok: false, remainingMs, bumpCount: Math.max(0,Number(item.bumpCount)||0), lastBumpAt: last };
  item.lastBumpAt = now;
  item.bumpCount = (Number(item.bumpCount) || 0) + 1;
  item.lastBumpSource = source === "web" ? "web" : "discord";
  item.lastBumpedBy = String(userId || "");
  await saveDirectory();
  await addMetric(guildId, "bumps", 1);
  return { ok: true, bumpCount: item.bumpCount, lastBumpAt: now, nextBumpAt: now + BUMP_COOLDOWN };
}
