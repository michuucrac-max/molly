import fs from "node:fs";
import { DASHBOARD_ROUTED_COMMANDS as CONFIGURED_DASHBOARD_ROUTED_COMMANDS, CORE_STANDALONE_COMMAND_NAMES } from "./commands/registry.js";

// ─────────────────────────────────────────────────────────────
// ROUTING · Rutas agrupadas y comandos directos desde commands/sections/*.json
// ─────────────────────────────────────────────────────────────
import { economySlashCommands } from "./economyFeatures.js";
import { birthdaySlashCommands } from "./birthdayFeatures.js";
import { raceSlashCommands } from "./raceFeatures.js";
import { socialSlashCommands } from "./socialFeatures.js";
import { avatarSlashCommands } from "./avatarFeatures.js";
import path from "node:path";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { recordPageBuilderInvite } from "./pageBuilderFeatures.js";
import { randomBytes, randomInt } from "node:crypto";
import { createButtonWordChallenge, applyButtonWordChallengeStep } from "./verificationCaptcha.js";
import { setGuildLevel, setCommunityXpConfig } from "./logic.js";
import { getSavedEmbeds, getSavedEmbed, saveEmbedTemplate, getDiscordEmbedTextLength } from "./embedStorage.js";
import { serverToolSlashCommands } from "./serverToolsFeatures.js";
import { resolveBixieEmojiText, getBixieSystemEmoji } from "./emojiLibrary.js";
import { buildBixieEmbed, buildBixieProgressEmbed, BIXIE_COLORS, buildBixieFooterPayload } from "./bixiePresentation.js";
import { BIXIE_IMAGE_ASSETS, resolveBixieImageAsset } from "./discordImageAssets.js";
import { inspectRoleNicknameTemplate, roleNicknameTemplateError, resolveRoleNicknameBaseName } from "./roleNicknameTemplate.js";
import { moderationSlashCommands, purgeSlashCommands } from "./moderationFeatures.js";
import { interactionSlashCommands } from "./interactionFeatures.js";
import { ttsSlashCommands } from "./ttsFeatures.js";
import { temporaryVoiceSlashCommands } from "./temporaryVoiceFeatures.js";
import { babelTowerSlashCommands } from "./babelTowerFeatures.js";
import { scheduledRoleSlashCommands } from "./scheduledRoleFeatures.js";
import { ticketsSlashCommand, ticketDashboardRows } from "./ticketFeatures.js";
import { prefixSlashCommands, getGuildPrefix } from "./prefixConfig.js";
import { engagementSlashCommands, engagementDashboardRows, canManageApplications } from "./engagementFeatures.js";
import { collectDashboardText, collectDashboardFields } from "./dashboardInput.js";
// Commands for the independent multi-server community modules.
import { multiServerSlashCommands } from "./multiServerFeatures.js";
import { botProfileSlashCommands } from "./botProfileFeatures.js";
import { communityAutomationSlashCommands } from "./communityAutomationFeatures.js";
import { localizeSlashCommand } from "./spanishCommands.js";
import { getCommandUsage } from "./commandStats.js";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelSelectMenuBuilder,
  RoleSelectMenuBuilder,
  StringSelectMenuBuilder,
  ChannelType,
  EmbedBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
  REST,
  Routes
} from "discord.js";

const RUNTIME_DATA_DIR = path.resolve("./.molly-data");
const CONFIG_PATH = path.join(RUNTIME_DATA_DIR, "community-config.json");
const STATE_PATH = path.join(RUNTIME_DATA_DIR, "community-state.json");
const LEGACY_CONFIG_PATH = path.resolve("./community-config.json");
const LEGACY_STATE_PATH = path.resolve("./community-state.json");
const DEFAULT_STATE = { guilds: {} };

// Load local JSON before PostgreSQL initialization. The database migration runs
// later during ClientReady, so this helper must not assume the DB is ready here.
async function loadCommunityDocument(name, file, fallback, legacyFile = null) {
  if (isDatabaseReady()) {
    try {
      const stored = await getStoredJson(name, null);
      if (stored && typeof stored === "object" && !Array.isArray(stored)) return stored;
    } catch (error) {
      console.warn("[BIXIE][DB] No se pudo leer " + name + "; se usará el respaldo local:", error.message);
    }
  }
  // Los respaldos nuevos viven en .molly-data (ignorado por Git). Se conserva
  // la lectura del JSON histórico de la raíz para migraciones y restauraciones.
  for (const candidate of [file, legacyFile].filter(Boolean)) {
    try {
      if (!fs.existsSync(candidate)) continue;
      const parsed = JSON.parse(fs.readFileSync(candidate, "utf8"));
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
      console.warn("[BIXIE] El archivo " + name + " no contiene un objeto JSON válido.");
    } catch (error) {
      console.error("[BIXIE] No se pudo leer el respaldo " + name + ":", error.message);
    }
  }
  return structuredClone(fallback);
}
const DEFAULT_INVITE_MESSAGE = "{member} entró al servidor gracias a la invitación de {inviter}. {inviter} ha invitado a {inviteCount} personas en total.";
const DEFAULT_CONFIG = {
  chatRevival: { enabled: true, inactiveMinutes: 90, channelIds: {},
    message: "Mmmm, parece que este servidor está un poco tranquilo... ¡Necesitamos revivir el chat! {role}" },
  bump: { enabled: true, botId: "302050872383242240", reminderMinutes: 120,
    message: "¡Ya puedes volver a hacer bump! Gracias por apoyar a nuestra comunidad." },
  dashboard: { enabled: true }
};
let config = await loadCommunityDocument("community-config.json", CONFIG_PATH, DEFAULT_CONFIG, LEGACY_CONFIG_PATH);
config.chatRevival ||= {}; config.chatRevival.channelIds ||= {};
config.autoReactions ||= {};
config.autoReactionSettings ||= {};
config.verification ||= {};
config.activityRoleRules ||= {};
config.serverTagRoles ||= {};
config.roleNicknameFormats ||= {};
config.roleNicknameSelection ||= {};
config.guildEvents ||= {};
config.guildLanguages ||= {};
config.security ||= {};
config.xpSettings ||= {};
setCommunityXpConfig(config);
config.rankRewards ||= {};
config.giveaways ||= {};
const verificationChallenges = new Map();
const verificationChallengeInFlight = new Set();
function verificationChallengeKey(guildId, userId, verifierId = "default") {
  return String(guildId) + ":" + String(userId) + ":" + String(verifierId || "default");
}
const pendingAutoReactionSetup = new Map();
const roleTransitionInFlight = new Set();
const inviteGuildTaskQueues = new Map();
const pendingInviteCredits = new Map();
let inviteTrackingClient = null;
let inviteCreateHandler = null;
let inviteDeleteHandler = null;
let inviteGuildCreateHandler = null;

let state = await loadCommunityDocument("community-state.json", STATE_PATH, DEFAULT_STATE, LEGACY_STATE_PATH);
let revivalInterval;
const pendingCommunityWrites = new Map();
let communityStateSaveTimer = null;
let communityStateMaxSaveTimer = null;
let communityConfigMutationVersion = 0;
let communityConfigRefreshedAt = 0;
let communityConfigRefreshPromise = null;
const COMMUNITY_CONFIG_REFRESH_TTL_MS = 5000;
function flushCommunityStateSnapshot() {
  if (communityStateSaveTimer) clearTimeout(communityStateSaveTimer);
  if (communityStateMaxSaveTimer) clearTimeout(communityStateMaxSaveTimer);
  communityStateSaveTimer = null;
  communityStateMaxSaveTimer = null;
  atomicJsonWrite(STATE_PATH, state, "community-state.json");
}
function scheduleCommunityStateSave() {
  if (!communityStateMaxSaveTimer) {
    communityStateMaxSaveTimer = setTimeout(flushCommunityStateSnapshot, 5000);
    communityStateMaxSaveTimer.unref?.();
  }
  if (communityStateSaveTimer) clearTimeout(communityStateSaveTimer);
  communityStateSaveTimer = setTimeout(flushCommunityStateSnapshot, 1200);
  communityStateSaveTimer.unref?.();
}
export async function flushCommunityStorage() {
  if (communityStateSaveTimer || communityStateMaxSaveTimer) flushCommunityStateSnapshot();
  await Promise.all([...pendingCommunityWrites.values()]);
}
function writeLocalJsonSnapshot(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = file + ".tmp";
  const backup = file + ".bak";
  fs.writeFileSync(temp, JSON.stringify(data, null, 2), "utf8");
  if (fs.existsSync(file) && (!fs.existsSync(backup) || Date.now() - fs.statSync(backup).mtimeMs > 86400000)) {
    fs.copyFileSync(file, backup);
  }
  fs.renameSync(temp, file);
}
const pendingCommunitySnapshots = new Map();
function atomicJsonWrite(file, data, key) {
  const snapshot = structuredClone(data);
  if (isDatabaseReady()) {
    // Cada módulo entrega snapshots al buffer central. No serializar aquí:
    // la cola PostgreSQL combina los cambios repetidos del mismo documento.
    pendingCommunitySnapshots.set(key, snapshot);
    const next = setStoredJson(key, snapshot).catch(error => {
      // Solo el snapshot más reciente puede convertirse en respaldo local.
      if (pendingCommunitySnapshots.get(key) === snapshot) {
        try { writeLocalJsonSnapshot(file, snapshot); }
        catch (fallbackError) {
          console.error("[BIXIE] No se pudo crear el respaldo local de " + key + ":", fallbackError.message);
        }
      }
      throw error;
    });
    pendingCommunityWrites.set(key, next);
    next.catch(error => console.error("[BIXIE][DB] Error guardando " + key + ":", error.message));
    next.finally(() => {
      if (pendingCommunityWrites.get(key) === next) pendingCommunityWrites.delete(key);
      if (pendingCommunitySnapshots.get(key) === snapshot) pendingCommunitySnapshots.delete(key);
    }).catch(() => {});
    return;
  }
  try {
    writeLocalJsonSnapshot(file, snapshot);
  } catch (error) {
    try { if (fs.existsSync(file + ".tmp")) fs.unlinkSync(file + ".tmp"); } catch {}
    console.error("[BIXIE] Error guardando respaldo local " + key + ":", error.message);
  }
}
function saveConfig() { communityConfigMutationVersion++; setCommunityXpConfig(config); atomicJsonWrite(CONFIG_PATH, config, "community-config.json"); }

// Recarga la configuración compartida antes de procesar paneles administrativos.
// El bot puede iniciar antes de que PostgreSQL esté listo y conservar una copia
// local antigua; sin esta sincronización, los selectores y los botones pueden
// consultar valores distintos a los que acaba de guardar el otro dashboard.
export async function refreshCommunityConfig({ force = false } = {}) {
  if (!isDatabaseReady()) return config;
  if (pendingCommunityWrites.has("community-config.json")) return config;
  if (!force && Date.now() - communityConfigRefreshedAt < COMMUNITY_CONFIG_REFRESH_TTL_MS) return config;
  if (communityConfigRefreshPromise) return communityConfigRefreshPromise;
  const mutationVersion = communityConfigMutationVersion;
  const refreshPromise = (async () => {
    const stored = await getStoredJson("community-config.json", null);
    if (communityConfigMutationVersion !== mutationVersion || pendingCommunityWrites.has("community-config.json")) return config;
    if (!stored || typeof stored !== "object" || Array.isArray(stored)) { communityConfigRefreshedAt = Date.now(); return config; }
    for (const key of Object.keys(config)) if (!(key in stored)) delete config[key];
    Object.assign(config, stored);
    config.chatRevival ||= {}; config.chatRevival.channelIds ||= {};
    config.autoReactions ||= {}; config.autoReactionSettings ||= {};
    config.verification ||= {}; config.activityRoleRules ||= {};
    config.serverTagRoles ||= {}; config.guildEvents ||= {}; config.guildLanguages ||= {};
    config.security ||= {}; config.xpSettings ||= {}; config.rankRewards ||= {};
    config.giveaways ||= {};
    setCommunityXpConfig(config);
    communityConfigRefreshedAt = Date.now();
    return config;
  })();
  communityConfigRefreshPromise = refreshPromise;
  try { return await refreshPromise; }
  finally { if (communityConfigRefreshPromise === refreshPromise) communityConfigRefreshPromise = null; }
}

export async function initializeCommunityStorage() {
  if (!isDatabaseReady()) return false;
  const [storedConfig, storedState] = await Promise.all([
    getStoredJson("community-config.json", null),
    getStoredJson("community-state.json", null)
  ]);

  if (storedConfig && typeof storedConfig === "object" && !Array.isArray(storedConfig)) {
    config = storedConfig;
  }
  if (storedState && typeof storedState === "object" && !Array.isArray(storedState)) {
    state = storedState;
  }

  config.chatRevival ||= {};
  config.chatRevival.channelIds ||= {};
  config.autoReactions ||= {};
  config.autoReactionSettings ||= {};
  config.verification ||= {};
  config.activityRoleRules ||= {};
  config.serverTagRoles ||= {};
  config.guildEvents ||= {};
  config.guildLanguages ||= {};
  config.security ||= {};
  config.xpSettings ||= {};
  config.rankRewards ||= {};
  config.giveaways ||= {};
  state.guilds ||= {};

  setCommunityXpConfig(config);
  communityConfigMutationVersion++;
  communityConfigRefreshedAt = Date.now();
  return true;
}

if (config.bump?.message === "¡Ya puedes volver a hacer bump en DISBOARD! Gracias por apoyar a Ellie's Wonderland.") {
  config.bump.message = "¡Ya puedes volver a hacer bump! Gracias por apoyar a nuestra comunidad.";
  config.bump.botIds ||= {};
  atomicJsonWrite(CONFIG_PATH, config, "community-config.json");
}

export function getWebCommunitySettings(guildId) {
  return {
    chatRevival: {
      enabled: config.chatRevival?.enabled !== false,
      channelId: config.chatRevival?.channelIds?.[String(guildId)] || "",
      roleId: config.chatRevival?.roleId || "",
      inactiveMinutes: Number(config.chatRevival?.inactiveMinutes) || 90,
      message: config.chatRevival?.message || ""
    },
    bump: {
      enabled: config.bump?.enabled !== false,
      reminderMinutes: Number(config.bump?.reminderMinutes) || 120,
      botId: config.bump?.botIds?.[String(guildId)] || config.bump?.botId || ""
    }
  };
}

export function getWebGuildEventSettings(guildId) {
  const settings = guildSettings("guildEvents", String(guildId));
  const keys = [
    "welcomeChannelId", "welcomeMessage", "welcomeEmbedTitle", "welcomeEmbedDescription", "welcomeEmbedColor", "welcomeEmbedImage", "welcomeEmbedThumbnail", "welcomeEmbedFooter", "welcomeEmbedAuthor", "welcomeEmbedAuthorIcon", "welcomeEmbedTemplateId",
    "welcomeDmMessage", "welcomeDmEmbedTitle", "welcomeDmEmbedDescription", "welcomeDmEmbedColor", "welcomeDmEmbedImage", "welcomeDmEmbedThumbnail", "welcomeDmEmbedFooter", "welcomeDmEmbedAuthor", "welcomeDmEmbedAuthorIcon", "welcomeDmEmbedTemplateId",
    "goodbyeChannelId", "goodbyeMode", "goodbyeMessage", "goodbyeEmbedTitle", "goodbyeEmbedDescription", "goodbyeEmbedColor", "goodbyeEmbedImage", "goodbyeEmbedThumbnail", "goodbyeEmbedFooter", "goodbyeEmbedAuthor", "goodbyeEmbedAuthorIcon", "goodbyeEmbedTemplateId",
    "goodbyeDmMessage", "goodbyeDmEmbedTitle", "goodbyeDmEmbedDescription", "goodbyeDmEmbedColor", "goodbyeDmEmbedImage", "goodbyeDmEmbedThumbnail", "goodbyeDmEmbedFooter", "goodbyeDmEmbedAuthor", "goodbyeDmEmbedAuthorIcon", "goodbyeDmEmbedTemplateId",
    "boostChannelId", "boostMessage", "boostRoleId", "boostEmbedTitle", "boostEmbedDescription", "boostEmbedColor", "boostEmbedImage", "boostEmbedThumbnail", "boostEmbedFooter", "boostEmbedAuthor", "boostEmbedAuthorIcon", "boostEmbedTemplateId",
    "logChannelId"
  ];
  const result = {};
  for (const key of keys) result[key] = settings[key] ?? "";
  result.welcomeMode = ["public", "private", "both"].includes(settings.welcomeMode) ? settings.welcomeMode : "public";
  result.goodbyeMode = ["public", "private", "both"].includes(settings.goodbyeMode) ? settings.goodbyeMode : "public";
  return result;
}

export async function updateWebGuildEventSettings(guildId, patch = {}) {
  const id = String(guildId);
  
  const settings = guildSettings("guildEvents", id);
  const allowed = [
    "welcomeChannelId", "welcomeMode", "welcomeMessage", "welcomeEmbedTitle", "welcomeEmbedDescription", "welcomeEmbedColor", "welcomeEmbedImage", "welcomeEmbedThumbnail", "welcomeEmbedFooter", "welcomeEmbedAuthor", "welcomeEmbedAuthorIcon", "welcomeEmbedTemplateId",
    "welcomeDmMessage", "welcomeDmEmbedTitle", "welcomeDmEmbedDescription", "welcomeDmEmbedColor", "welcomeDmEmbedImage", "welcomeDmEmbedThumbnail", "welcomeDmEmbedFooter", "welcomeDmEmbedAuthor", "welcomeDmEmbedAuthorIcon", "welcomeDmEmbedTemplateId",
    "goodbyeChannelId", "goodbyeMode", "goodbyeMessage", "goodbyeEmbedTitle", "goodbyeEmbedDescription", "goodbyeEmbedColor", "goodbyeEmbedImage", "goodbyeEmbedThumbnail", "goodbyeEmbedFooter", "goodbyeEmbedAuthor", "goodbyeEmbedAuthorIcon", "goodbyeEmbedTemplateId",
    "goodbyeDmMessage", "goodbyeDmEmbedTitle", "goodbyeDmEmbedDescription", "goodbyeDmEmbedColor", "goodbyeDmEmbedImage", "goodbyeDmEmbedThumbnail", "goodbyeDmEmbedFooter", "goodbyeDmEmbedAuthor", "goodbyeDmEmbedAuthorIcon", "goodbyeDmEmbedTemplateId",
    "boostChannelId", "boostMessage", "boostRoleId", "boostEmbedTitle", "boostEmbedDescription", "boostEmbedColor", "boostEmbedImage", "boostEmbedThumbnail", "boostEmbedFooter", "boostEmbedAuthor", "boostEmbedAuthorIcon", "boostEmbedTemplateId",
    "logChannelId"
  ];
  for (const key of allowed) if (patch[key] !== undefined) settings[key] = patch[key];
  saveConfig();
  await flushCommunityStorage();
  return getWebGuildEventSettings(id);
}
const DEFAULT_VERIFICATION_PANEL_DESCRIPTIONS = Object.freeze({
  code: "Pulsa el botón para recibir por privado un código de un solo uso y escríbelo en este canal.",
  math: "Pulsa el botón para resolver una operación enviada por mensaje privado.",
  buttons: "Memoriza una palabra breve y reconstruye su secuencia letra por letra con botones privados en Discord.",
  web_wait: "Inicia sesión con Discord y completa la espera de seguridad en la página de Bixie.",
  web_sequence: "Inicia sesión con Discord, memoriza una palabra breve y fórmala con los botones en la página de Bixie.",
  web_turnstile: "Inicia sesión con Discord y completa la comprobación externa de seguridad para continuar."
});
const DEFAULT_VERIFICATION_MESSAGES = Object.freeze({
  verificationWrongMessage: "{emoji:error} Ese código no coincide, {mention}. Te quedan {attempts} intentos.",
  verificationAttemptsExhaustedMessage: "{emoji:warning} Se agotaron los intentos, {mention}. Puedes tocar **Verificarme** para empezar otra vez.",
  verificationExpiredMessage: "{emoji:info} El desafío caducó, {mention}. Pulsa **Verificarme** para intentarlo de nuevo.",
  verificationSuccessMessage: "{emoji:success} ¡Listo, {mention}! Ya puedes entrar y disfrutar del servidor.",
  verificationSystemErrorMessage: "{emoji:warning} Tu respuesta fue correcta, {mention}, pero Bixie no pudo asignar el rol. Avísale a un moderador."
});

function defaultVerificationMessage(settings = {}, key) {
  const style = String(settings.challengeStyle || "code");
  const discordButtonDefaults = {
    verificationWrongMessage: "{emoji:error} Esa no era la opción correcta. Te quedan {attempts} intentos.",
    verificationAttemptsExhaustedMessage: "{emoji:warning} Se agotaron los intentos. Toca **Verificarme** para generar otro desafío.",
    verificationExpiredMessage: "{emoji:info} El desafío caducó. Toca **Verificarme** para empezar de nuevo.",
    verificationSuccessMessage: "{emoji:success} ¡Todo listo! Ya tienes acceso al servidor.",
    verificationSystemErrorMessage: "{emoji:warning} La respuesta era correcta, pero Bixie no pudo asignar el rol. Avísale a un moderador."
  };
  const webDefaults = {
    verificationWrongMessage: "{emoji:error} La palabra no coincide. Te quedan {attempts} intentos.",
    verificationAttemptsExhaustedMessage: "{emoji:warning} Se agotaron los intentos. Puedes iniciar otro desafío cuando quieras.",
    verificationExpiredMessage: "{emoji:info} El desafío terminó. Inicia uno nuevo para continuar.",
    verificationSuccessMessage: "{emoji:success} ¡Verificación completada! Ya puedes volver a Discord.",
    verificationSystemErrorMessage: "{emoji:warning} No se pudo completar la verificación. Avísale a un moderador."
  };
  if (style === "buttons" && Object.hasOwn(discordButtonDefaults, key)) return discordButtonDefaults[key];
  if (["web_wait","web_sequence","web_turnstile"].includes(style) && Object.hasOwn(webDefaults, key)) return webDefaults[key];
  return DEFAULT_VERIFICATION_MESSAGES[key] || "";
}

export function formatVerificationMessage(settings = {}, key, values = {}) {
  const template = String(settings?.[key] || defaultVerificationMessage(settings, key));
  const rendered = template.replace(/\{([a-z][a-z0-9_]*)\}/gi, (match, name) => {
    const value = values[String(name).toLowerCase()];
    return value === undefined || value === null ? match : String(value);
  });
  return resolveBixieEmojiText(rendered).slice(0, 1900);
}

const BUMP_REMINDER_IMAGE_URL = BIXIE_IMAGE_ASSETS.bumpReminder.fallbackUrl;
const BUMP_THANKS_IMAGE_URL = BIXIE_IMAGE_ASSETS.bumpThanks.fallbackUrl;

function buildVerificationPanelEmbed(settings = {}, panel = null) {
  const style = ["code","math","buttons","web_wait","web_sequence","web_turnstile"].includes(settings.challengeStyle)
    ? settings.challengeStyle
    : "code";
  const configuredTitle = panel?.title ?? settings.verificationPanelTitle;
  const title = resolveBixieEmojiText(String(panel?.title ?? settings.verificationPanelTitle ?? (getBixieSystemEmoji("verification", "✅") + " Verificación de Bixie"))).slice(0, 256);
  const configuredDescription = panel?.description ?? settings.verificationPanelDescription;
  const defaultDescription = getBixieSystemEmoji("general", "✨") + " " + DEFAULT_VERIFICATION_PANEL_DESCRIPTIONS[style];
  const description = resolveBixieEmojiText(String(configuredDescription || defaultDescription)).slice(0, 4096);
  const color = String(panel?.color ?? settings.verificationPanelColor ?? "").replace(/^#/, "");
  const numericColor = /^[0-9a-f]{6}$/i.test(color) ? Number.parseInt(color, 16) : BIXIE_COLORS.brand;
  return buildBixieEmbed({
    title,
    description: description || defaultDescription,
    color: numericColor,
    category: "verification",
    footer: panel?.name && panel.id !== "main"
      ? "Bixie · " + String(panel.name).slice(0, 200)
      : "Bixie · Un pasito y ya casi estás dentro"
  });
}

export function getWebVerificationSettings(guildId, verifierId = "default") {
  const root=config.verification?.[String(guildId)]||{};
  const id=String(verifierId||"default");
  const v=id==="default"?root:(Array.isArray(root.verifiers)?root.verifiers.find(item=>String(item.id)===id):null)||{};
  const styles=["code","math","buttons","web_wait","web_sequence","web_turnstile"];
  const challengeStyle=styles.includes(v.challengeStyle)?v.challengeStyle:"code";
  const panelColor=String(v.verificationPanelColor||"E8A8D8").replace(/^#/,"");
  const rewardRoles=Array.isArray(v.rewardRoles)
    ? v.rewardRoles.slice(0,10).filter(item=>item&&typeof item==="object").map(item=>({
        roleId:String(item.roleId||""),
        durationMinutes:Math.max(0,Math.min(43200,Number(item.durationMinutes)||0)),
        replacementRoleId:String(item.replacementRoleId||"")
      })).filter(item=>item.roleId)
    : (v.roleId?[{roleId:String(v.roleId),durationMinutes:0,replacementRoleId:""}]:[]);
  return {
    verifierId:id,
    name:String(v.name||(id==="default"?"Verificación principal":"Verificador")).slice(0,64),
    enabled:v.enabled===true,
    profileType:["entry","special","temporary"].includes(v.profileType)?v.profileType:"entry",
    requiredRoleIds:Array.isArray(v.requiredRoleIds)?[...new Set(v.requiredRoleIds.map(String).filter(id=>/^[0-9]{17,20}$/.test(id)))].slice(0,10):[],
    channelId:v.channelId||"",
    roleId:v.roleId||(rewardRoles[0]?.roleId||""),
    rewardRoles,
    temporaryRoleId:v.temporaryRoleId||"",
    finalRoleId:v.finalRoleId||"",
    removeOnVerifyRoleId:v.removeOnVerifyRoleId||"",
    removeOnVerifyRoleIds:Array.isArray(v.removeOnVerifyRoleIds)?v.removeOnVerifyRoleIds.map(String).filter(Boolean).slice(0,10):(v.removeOnVerifyRoleId?[String(v.removeOnVerifyRoleId)]:[]),
    panelMessageId:String(v.panelMessageId||""),
    panelChannelId:String(v.panelChannelId||""),
    joinRoleIds:Array.isArray(v.joinRoleIds)?v.joinRoleIds.map(String).slice(0,5):[],
    temporaryMinutes:Number(v.temporaryMinutes)||60,
    challengeStyle,
    expiresSeconds:Math.max(60,Number(v.expiresSeconds)||300),
    maxAttempts:Math.max(1,Number(v.maxAttempts)||5),
    webWaitSeconds:Math.max(5,Math.min(60,Number(v.webWaitSeconds)||10)),
    verificationPanelTitle:String(v.verificationPanelTitle||"🔐 Verificación de Bixie").slice(0,256),
    verificationPanelDescription:String(v.verificationPanelDescription||"").slice(0,4096),
    verificationPanelColor:/^[0-9a-f]{6}$/i.test(panelColor)?panelColor.toUpperCase():"E8A8D8",
    panels:[
      {
        id:"main",name:String(v.verificationPanelName||"Panel principal").slice(0,64),
        title:String(v.verificationPanelTitle||"🔐 Verificación de Bixie").slice(0,256),
        description:String(v.verificationPanelDescription||"").slice(0,4096),
        color:/^[0-9a-f]{6}$/i.test(panelColor)?panelColor.toUpperCase():"E8A8D8",
        messageId:String(v.panelMessageId||""),messageChannelId:String(v.panelChannelId||"")
      },
      ...(Array.isArray(v.panels)
        ? v.panels.filter(item=>item&&/^[a-f0-9]{12}$/.test(String(item.id||""))).slice(0,10).map(item=>({
            id:String(item.id),name:String(item.name||"Panel adicional").slice(0,64),
            title:String(item.title||"🔐 Verificación de Bixie").slice(0,256),
            description:String(item.description||"").slice(0,4096),
            color:/^[0-9a-f]{6}$/i.test(String(item.color||""))?String(item.color).toUpperCase():"E8A8D8",
            messageId:String(item.messageId||""),messageChannelId:String(item.messageChannelId||"")
          }))
        : [])
    ],
    ...Object.fromEntries(Object.keys(DEFAULT_VERIFICATION_MESSAGES).map(key=>[
      key,String(v[key]||"").slice(0,1900)
    ]))
  };
}

export function getWebVerificationProfiles(guildId) {
  const root=config.verification?.[String(guildId)]||{};
  const extra=Array.isArray(root.verifiers)?root.verifiers:[];
  return [
    getWebVerificationSettings(guildId,"default"),
    ...extra.filter(item=>item&&/^[a-f0-9]{16}$/.test(String(item.id||""))).map(item=>getWebVerificationSettings(guildId,item.id))
  ];
}

export async function createWebVerificationProfile(guildId,name="") {
  const id=String(guildId);
  const label=String(name||"").replace(/[\u0000-\u001f\u007f]/g,"").trim().slice(0,64);
  if(!label)throw new Error("Escribe un nombre para el verificador.");
  config.verification||={};
  const root=config.verification[id]||{};
  root.verifiers=Array.isArray(root.verifiers)?root.verifiers:[];
  if(root.verifiers.length>=20)throw new Error("Cada servidor puede tener hasta 20 verificadores adicionales.");
  const verifierId=randomBytes(8).toString("hex");
  root.verifiers.push({
    id:verifierId,name:label,enabled:false,channelId:"",roleId:"",rewardRoles:[],
    challengeStyle:"code",expiresSeconds:300,maxAttempts:5,webWaitSeconds:10
  });
  config.verification[id]=root;
  saveConfig();
  await flushCommunityStorage();
  return getWebVerificationSettings(id,verifierId);
}

export async function createWebVerificationPanel(guildId,verifierId="default",name="") {
  const id=String(guildId),profileId=String(verifierId||"default");
  const label=String(name||"").replace(/[\u0000-\u001f\u007f]/g,"").trim().slice(0,64);
  if(!label)throw new Error("Escribe un nombre para el nuevo embed CAPTCHA.");
  config.verification ||= {};
  const root=config.verification[id]||{};
  const profile=profileId==="default"?root:(Array.isArray(root.verifiers)?root.verifiers.find(item=>String(item.id)===profileId):null);
  if(!profile)throw new Error("No se encontró ese verificador.");
  profile.panels=Array.isArray(profile.panels)?profile.panels:[];
  if(profile.panels.length>=10)throw new Error("Cada verificador admite hasta diez embeds adicionales.");
  const panelId=randomBytes(6).toString("hex");
  const current=getWebVerificationSettings(id,profileId);
  profile.panels.push({id:panelId,name:label,title:label,description:current.verificationPanelDescription||"",color:current.verificationPanelColor||"E8A8D8",messageId:"",messageChannelId:""});
  if(profileId!=="default")root.verifiers=(root.verifiers||[]).map(item=>String(item.id)===profileId?profile:item);
  config.verification[id]=root;
  saveConfig();await flushCommunityStorage();
  return getWebVerificationSettings(id,profileId).panels.find(item=>item.id===panelId);
}

export async function deleteWebVerificationPanel(guildId,verifierId="default",panelId="") {
  const id=String(guildId),profileId=String(verifierId||"default"),targetId=String(panelId||"");
  if(!targetId||targetId==="main")throw new Error("El panel principal no se puede eliminar.");
  const root=config.verification?.[id];
  const profile=profileId==="default"?root:(Array.isArray(root?.verifiers)?root.verifiers.find(item=>String(item.id)===profileId):null);
  if(!profile||!Array.isArray(profile.panels)||!profile.panels.some(item=>String(item.id)===targetId))throw new Error("No se encontró ese embed CAPTCHA.");
  const removed=profile.panels.find(item=>String(item.id)===targetId);
  profile.panels=profile.panels.filter(item=>String(item.id)!==targetId);
  if(profileId!=="default")root.verifiers=(root.verifiers||[]).map(item=>String(item.id)===profileId?profile:item);
  config.verification[id]=root;
  saveConfig();await flushCommunityStorage();
  return removed;
}

export async function duplicateWebVerificationProfile(guildId,sourceVerifierId="default") {
  const id=String(guildId),sourceId=String(sourceVerifierId||"default");
  const source=getWebVerificationSettings(id,sourceId);
  config.verification||={};
  const root=config.verification[id]||{};
  root.verifiers=Array.isArray(root.verifiers)?root.verifiers:[];
  if(root.verifiers.length>=20)throw new Error("Cada servidor puede tener hasta 20 verificadores adicionales.");
  const verifierId=randomBytes(8).toString("hex");
  const copy={...source};
  delete copy.verifierId;
  copy.id=verifierId;
  copy.name=(String(source.name||"Verificador")+" (copia)").slice(0,64);
  copy.enabled=false;
  copy.panelMessageId="";
  copy.panelChannelId="";
  copy.panels=(Array.isArray(copy.panels)?copy.panels:[]).map(item=>({...item,messageId:"",messageChannelId:""}));
  root.verifiers.push(copy);
  config.verification[id]=root;
  saveConfig();
  await flushCommunityStorage();
  return getWebVerificationSettings(id,verifierId);
}

export async function deleteWebVerificationProfile(guildId,verifierId) {
  const id=String(guildId),profileId=String(verifierId||"");
  if(!profileId||profileId==="default")throw new Error("El verificador principal no se puede eliminar.");
  const root=config.verification?.[id];
  if(!root||!Array.isArray(root.verifiers)||!root.verifiers.some(item=>String(item.id)===profileId))throw new Error("No se encontró ese verificador.");
  root.verifiers=root.verifiers.filter(item=>String(item.id)!==profileId);
  saveConfig();
  await flushCommunityStorage();
  return true;
}

export async function updateWebVerificationSettings(guildId,patch={},verifierId="default") {
  const id=String(guildId),profileId=String(verifierId||"default");
  config.verification||={};
  const root=config.verification[id]||{};
  const current=profileId==="default"?root:(Array.isArray(root.verifiers)?root.verifiers.find(item=>String(item.id)===profileId):null);
  if(!current)throw new Error("No se encontró ese verificador.");
  const next={...current};
  if(patch.panelId!==undefined){
    const panelId=String(patch.panelId||"");
    const panelName=patch.panelName===undefined?undefined:String(patch.panelName||"").replace(/[\u0000-\u001f\u007f]/g,"").trim().slice(0,64);
    const panelTitle=patch.panelTitle===undefined?undefined:String(patch.panelTitle||"").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,"").slice(0,256);
    const panelDescription=patch.panelDescription===undefined?undefined:String(patch.panelDescription||"").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,"").slice(0,4096);
    const rawPanelColor=patch.panelColor===undefined?undefined:String(patch.panelColor||"").replace(/^#/,"");
    if(panelName!==undefined&&!panelName)throw new Error("El nombre del embed no puede estar vacío.");
    if(rawPanelColor!==undefined&&!/^[0-9a-f]{6}$/i.test(rawPanelColor))throw new Error("El color del embed debe ser hexadecimal de seis caracteres.");
    if(panelId==="main"){
      if(panelName!==undefined)next.verificationPanelName=panelName;
      if(panelTitle!==undefined)next.verificationPanelTitle=panelTitle;
      if(panelDescription!==undefined)next.verificationPanelDescription=panelDescription;
      if(rawPanelColor!==undefined)next.verificationPanelColor=rawPanelColor.toUpperCase();
    }else{
      next.panels=Array.isArray(next.panels)?next.panels:[];
      const panelIndex=next.panels.findIndex(item=>String(item.id)===panelId);
      if(panelIndex<0)throw new Error("No se encontró el embed CAPTCHA seleccionado.");
      const updatedPanel={...next.panels[panelIndex]};
      if(panelName!==undefined)updatedPanel.name=panelName;
      if(panelTitle!==undefined)updatedPanel.title=panelTitle;
      if(panelDescription!==undefined)updatedPanel.description=panelDescription;
      if(rawPanelColor!==undefined)updatedPanel.color=rawPanelColor.toUpperCase();
      next.panels[panelIndex]=updatedPanel;
    }
  }
  const numericKeys=["expiresSeconds","maxAttempts","temporaryMinutes","webWaitSeconds"];
  for(const key of ["name","enabled","profileType","requiredRoleIds","channelId","roleId","rewardRoles","temporaryRoleId","finalRoleId","removeOnVerifyRoleId","removeOnVerifyRoleIds","joinRoleIds","challengeStyle",...numericKeys]){
    if(patch[key]!==undefined)next[key]=patch[key];
  }
  if(next.profileType!==undefined&&!["entry","special","temporary"].includes(String(next.profileType)))throw new Error("Selecciona un tipo de verificador válido.");
  if(next.requiredRoleIds!==undefined){
    if(!Array.isArray(next.requiredRoleIds)||next.requiredRoleIds.length>10)throw new Error("Configura hasta diez roles requeridos.");
    next.requiredRoleIds=[...new Set(next.requiredRoleIds.map(String).filter(Boolean))];
    if(next.requiredRoleIds.some(roleId=>!/^[0-9]{17,20}$/.test(roleId)))throw new Error("Uno de los roles requeridos no es válido.");
  }
  if(next.removeOnVerifyRoleIds!==undefined){
    if(!Array.isArray(next.removeOnVerifyRoleIds)||next.removeOnVerifyRoleIds.length>10)throw new Error("Configura hasta diez roles para retirar al verificar.");
    next.removeOnVerifyRoleIds=[...new Set(next.removeOnVerifyRoleIds.map(String).filter(Boolean))];
    next.removeOnVerifyRoleId=next.removeOnVerifyRoleIds[0]||"";
  }
  if(next.rewardRoles!==undefined){
    if(!Array.isArray(next.rewardRoles)||next.rewardRoles.length>10)throw new Error("Configura hasta diez roles de recompensa.");
    next.rewardRoles=next.rewardRoles.map(item=>({
      roleId:String(item?.roleId||""),
      durationMinutes:Number(item?.durationMinutes)||0,
      replacementRoleId:String(item?.replacementRoleId||"")
    }));
  }
  if(next.name!==undefined){
    next.name=String(next.name||"").replace(/[\u0000-\u001f\u007f]/g,"").trim().slice(0,64);
    if(!next.name)throw new Error("El nombre del verificador no puede estar vacío.");
  }
  for(const key of ["verificationPanelTitle","verificationPanelDescription","verificationWrongMessage","verificationAttemptsExhaustedMessage","verificationExpiredMessage","verificationSuccessMessage","verificationSystemErrorMessage"]){
    if(patch[key]!==undefined&&(patch.panelId===undefined||!["verificationPanelTitle","verificationPanelDescription"].includes(key)))next[key]=String(patch[key]||"").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,"").slice(0,key==="verificationPanelTitle"?256:key==="verificationPanelDescription"?4096:1900);
  }
  if(patch.verificationPanelColor!==undefined&&patch.panelId===undefined){
    const color=String(patch.verificationPanelColor||"").replace(/^#/,"");
    if(!/^[0-9a-f]{6}$/i.test(color))throw new Error("El color del embed debe ser hexadecimal de seis caracteres.");
    next.verificationPanelColor=color.toUpperCase();
  }
  if(!["code","math","buttons","web_wait","web_sequence","web_turnstile"].includes(next.challengeStyle||"code"))throw new Error("Selecciona un método CAPTCHA válido.");
  if(!Number.isInteger(Number(next.webWaitSeconds??10))||Number(next.webWaitSeconds??10)<5||Number(next.webWaitSeconds??10)>60)throw new Error("La espera web debe estar entre 5 y 60 segundos.");
  if(!Number.isInteger(Number(next.expiresSeconds??300))||Number(next.expiresSeconds??300)<60||Number(next.expiresSeconds??300)>1800)throw new Error("La vigencia debe estar entre 60 y 1800 segundos.");
  if(!Number.isInteger(Number(next.maxAttempts??5))||Number(next.maxAttempts??5)<1||Number(next.maxAttempts??5)>10)throw new Error("Los intentos deben estar entre 1 y 10.");
  if(!Number.isInteger(Number(next.temporaryMinutes??60))||Number(next.temporaryMinutes??60)<1||Number(next.temporaryMinutes??60)>43200)throw new Error("La duración del rol temporal debe estar entre 1 y 43200 minutos.");
  if(Array.isArray(next.rewardRoles)){
    if(next.rewardRoles.length>10)throw new Error("Configura hasta diez roles de recompensa.");
    const rewardIds=new Set();
    const replacementIds=new Set();
    for(const reward of next.rewardRoles){
      if(!/^\d{17,20}$/.test(reward.roleId)||rewardIds.has(reward.roleId))throw new Error("Los roles de recompensa deben ser válidos y no repetirse.");
      rewardIds.add(reward.roleId);
      if(!Number.isInteger(reward.durationMinutes)||reward.durationMinutes<0||reward.durationMinutes>43200)throw new Error("La duración de cada rol debe estar entre 0 y 43200 minutos.");
      if(reward.replacementRoleId){
        if(!/^\d{17,20}$/.test(reward.replacementRoleId)||reward.replacementRoleId===reward.roleId||replacementIds.has(reward.replacementRoleId))throw new Error("Los roles de reemplazo deben ser válidos y no repetirse.");
        replacementIds.add(reward.replacementRoleId);
      }
    }
    for(const replacementId of replacementIds){
      if(rewardIds.has(replacementId))throw new Error("Un rol de reemplazo no puede ser otra recompensa del mismo verificador.");
    }
    for(const key of ["temporaryRoleId","finalRoleId","removeOnVerifyRoleId"]){
      if(next[key]&&rewardIds.has(String(next[key])))throw new Error("Un rol de recompensa no puede duplicar una función de rol del CAPTCHA.");
    }
    if((next.removeOnVerifyRoleIds||[]).some(roleId=>rewardIds.has(String(roleId))))throw new Error("Un rol para retirar no puede duplicar una recompensa del CAPTCHA.");
  }
  if(profileId==="default")config.verification[id]=next;
  else{
    root.verifiers=(Array.isArray(root.verifiers)?root.verifiers:[]).map(item=>String(item.id)===profileId?next:item);
    config.verification[id]=root;
  }
  saveConfig();
  await flushCommunityStorage();
  return getWebVerificationSettings(id,profileId);
}

async function findExistingVerificationPanelMessage(channel,guild,verifierId,panel,webMode=false){
  try{
    const messages=await channel.messages.fetch({limit:100});
    const customId=String(verifierId||"default")==="default"?"molly_verify_start":"molly_verify_start:"+String(verifierId);
    const baseUrl=(process.env.PUBLIC_BASE_URL||"https://bixie.go.altare.global").replace(/\/$/,"");
    const matches=[...messages.values()].filter(message=>{
      if(!message.author?.bot||message.author.id!==guild.client.user.id)return false;
      const embed=message.embeds?.[0];
      if(!embed)return false;
      const footer=String(embed.footer?.text||"");
      if(panel.id==="main"&&footer.startsWith("Bixie · "))return false;
      if(panel.id!=="main"&&footer!=="Bixie · "+String(panel.name||""))return false;
      const components=(message.components||[]).flatMap(row=>row.components||[]);
      return components.some(component=>{
        const id=String(component.customId||"");
        const url=String(component.url||"");
        if(webMode){
          if(!url)return false;
          try{
            const parsed=new URL(url);
            return parsed.origin===new URL(baseUrl).origin&&parsed.pathname.endsWith("/verify")&&
              parsed.searchParams.get("guild")===String(guild.id)&&
              (String(verifierId||"default")==="default"?!parsed.searchParams.has("verifier"):parsed.searchParams.get("verifier")===String(verifierId));
          }catch{return false;}
        }
        return id===customId;
      });
    }).sort((a,b)=>b.createdTimestamp-a.createdTimestamp);
    return matches[0]||null;
  }catch{return null;}
}

export async function publishWebVerificationPanel(guild,verifierId="default",panelId="main") {
  const settings=getWebVerificationSettings(guild.id,verifierId);
  const selectedPanel=settings.panels.find(item=>String(item.id)===String(panelId||"main"));
  if(!selectedPanel)throw new Error("No se encontró el embed CAPTCHA seleccionado.");
  const hasRewardRole=Array.isArray(settings.rewardRoles)&&settings.rewardRoles.length>0;
  if(!settings.enabled||!settings.channelId||(!settings.roleId&&!hasRewardRole))throw new Error("Guarda y activa el CAPTCHA con un canal y al menos un rol de recompensa antes de publicar el panel.");
  const channel = await guild.channels.fetch(settings.channelId).catch(() => null);
  if (!channel?.isTextBased() || channel.guildId !== guild.id) throw new Error("El canal de verificación no está disponible.");
  const webMode = ["web_wait","web_sequence","web_turnstile"].includes(settings.challengeStyle);
  const row = new ActionRowBuilder().addComponents(webMode
    ? new ButtonBuilder().setLabel("Verificarme").setStyle(ButtonStyle.Link).setURL((process.env.PUBLIC_BASE_URL || "https://bixie.go.altare.global").replace(/\/$/, "") + "/verify?guild=" + guild.id + (String(verifierId||"default")==="default"?"":"&verifier="+encodeURIComponent(String(verifierId))))
    : new ButtonBuilder().setCustomId(String(verifierId||"default")==="default"?"molly_verify_start":"molly_verify_start:"+String(verifierId)).setLabel("Verificarme").setStyle(ButtonStyle.Success));
  const payload={embeds:[buildVerificationPanelEmbed(settings,selectedPanel)],components:[row]};
  let previous=null;
  if(selectedPanel.messageId&&selectedPanel.messageChannelId===channel.id){
    previous=await channel.messages.fetch(selectedPanel.messageId).catch(()=>null);
  } else if(selectedPanel.messageId&&selectedPanel.messageChannelId){
    const oldChannel=await guild.channels.fetch(selectedPanel.messageChannelId).catch(()=>null);
    const oldMessage=oldChannel?.isTextBased()?await oldChannel.messages.fetch(selectedPanel.messageId).catch(()=>null):null;
    if(oldMessage)await oldMessage.delete().catch(()=>{});
  }
  // Los paneles antiguos no siempre guardaban su messageId: busca la publicación
  // por el botón único de este verificador antes de enviar un mensaje nuevo.
  if(!previous)previous=await findExistingVerificationPanelMessage(channel,guild,verifierId,selectedPanel,webMode);
  const message=previous?await previous.edit(payload):await channel.send(payload);
  const root=config.verification?.[String(guild.id)]||{};
  const profile=String(verifierId||"default")==="default"?root:(Array.isArray(root.verifiers)?root.verifiers.find(item=>String(item.id)===String(verifierId)):null);
  if(!profile)throw new Error("No se encontró ese verificador.");
  if(selectedPanel.id==="main"){
    profile.panelMessageId=message.id;
    profile.panelChannelId=channel.id;
  }else{
    profile.panels=(Array.isArray(profile.panels)?profile.panels:[]).map(item=>String(item.id)===String(selectedPanel.id)?{...item,messageId:message.id,messageChannelId:channel.id}:item);
  }
  if(String(verifierId||"default")!=="default")root.verifiers=(root.verifiers||[]).map(item=>String(item.id)===String(verifierId)?profile:item);
  config.verification[String(guild.id)]={...root,...(String(verifierId||"default")==="default"?profile:{verifiers:root.verifiers})};
  saveConfig();
  await flushCommunityStorage();
  return {channelId:channel.id,channelName:channel.name,messageId:message.id,updated:Boolean(previous),panelId:selectedPanel.id,panelName:selectedPanel.name};
}

export async function publishAllWebVerificationPanels(guild) {
  const profiles = getWebVerificationProfiles(guild.id).filter(profile => profile.enabled);
  if (!profiles.length) throw new Error("Activa al menos un verificador CAPTCHA antes de publicar.");
  const results = [];
  for (const profile of profiles) {
    for(const panel of profile.panels){
      try {
        const result = await publishWebVerificationPanel(guild, profile.verifierId, panel.id);
        results.push({ name: profile.name+" · "+panel.name, ...result });
      } catch (error) {
        results.push({ name: profile.name+" · "+panel.name, error: String(error?.message || error) });
      }
    }
  }
  const published = results.filter(item => !item.error);
  if (!published.length) throw new Error("No se pudo publicar ningún panel: " + results.map(item => item.name + ": " + item.error).join(" · "));
  return { published, failed: results.filter(item => item.error) };
}

const DEFAULT_HONEYPOT_BANNER_URL = BIXIE_IMAGE_ASSETS.honeypot.fallbackUrl;
function isBixieDefaultHoneypotImage(value) {
  const url=String(value||"");
  return !url || [BIXIE_IMAGE_ASSETS.honeypot.attachmentId,...(BIXIE_IMAGE_ASSETS.honeypot.legacyAttachmentIds||[])].some(id=>url.includes("/"+id+"/"));
}
export function getWebHoneypotSettings(guildId) {
  const settings = config.security?.[String(guildId)] || {};
  return {
    channelId: settings.trapChannelId || "",
    noticeChannelId: settings.trapNoticeDestinationId || "",
    action: ["ban","timeout","delete"].includes(settings.trapAction) ? settings.trapAction : "ban",
    banDeleteDays: Math.max(0, Math.min(7, Number(settings.banDeleteDays) || 0)),
    timeoutMinutes: Math.max(1, Math.min(40320, Number(settings.trapTimeoutMinutes) || 60)),
    noticeMode: settings.trapNoticeMode === "message" ? "message" : "embed",
    noticeMessage: settings.trapNoticeMessage || "",
    embedTitle: settings.trapEmbedTitle || "",
    embedDescription: settings.trapEmbedDescription || "",
    embedColor: settings.trapEmbedColor || "E7A1A1",
    embedAuthor: settings.trapEmbedAuthor || "",
    embedAuthorIcon: settings.trapEmbedAuthorIcon || "",
    embedThumbnail: settings.trapEmbedThumbnail || "",
    embedImage: isBixieDefaultHoneypotImage(settings.trapEmbedImage) ? DEFAULT_HONEYPOT_BANNER_URL : settings.trapEmbedImage,
    embedFooter: settings.trapEmbedFooter || ""
  };
}
export async function updateWebHoneypotSettings(guildId, patch = {}) {
  const id = String(guildId), current = getWebHoneypotSettings(id);
  const next = { ...current };
  if (patch.channelId !== undefined) next.channelId = String(patch.channelId || "");
  if (patch.noticeChannelId !== undefined) next.noticeChannelId = String(patch.noticeChannelId || "");
  if (patch.action !== undefined) next.action = String(patch.action);
  if (patch.banDeleteDays !== undefined) next.banDeleteDays = Number(patch.banDeleteDays);
  if (patch.timeoutMinutes !== undefined) next.timeoutMinutes = Number(patch.timeoutMinutes);
  if (patch.noticeMode !== undefined) next.noticeMode = String(patch.noticeMode);
  if (patch.noticeMessage !== undefined) next.noticeMessage = String(patch.noticeMessage || "");
  for (const key of ["embedTitle","embedDescription","embedColor","embedAuthor","embedAuthorIcon","embedThumbnail","embedImage","embedFooter"]) {
    if (patch[key] !== undefined) next[key] = String(patch[key] || "");
  }
  if (next.channelId && !/^\d{17,20}$/.test(next.channelId)) throw new Error("El canal Honeypot no es válido.");
  if (next.noticeChannelId && !/^\d{17,20}$/.test(next.noticeChannelId)) throw new Error("El canal de publicación del aviso no es válido.");
  if (!["ban","timeout","delete"].includes(next.action)) throw new Error("Selecciona una acción válida para Honeypot.");
  if (!["embed","message"].includes(next.noticeMode)) throw new Error("Selecciona un formato de aviso válido.");
  if (next.noticeMessage.length > 1900) throw new Error("El mensaje Honeypot no puede superar 1900 caracteres.");
  const honeypotEmbedLimits = { embedTitle:256, embedDescription:4096, embedAuthor:256, embedFooter:2048 };
  for (const [key, max] of Object.entries(honeypotEmbedLimits)) {
    if (String(next[key] || "").length > max) throw new Error("El campo " + key + " supera el límite de " + max + " caracteres.");
  }
  if (getDiscordEmbedTextLength({ title:next.embedTitle, description:next.embedDescription, author:next.embedAuthor, footer:next.embedFooter }) > 6000) {
    throw new Error("El embed Honeypot supera los 6000 caracteres combinados que permite Discord.");
  }
  if (!Number.isInteger(next.banDeleteDays) || next.banDeleteDays < 0 || next.banDeleteDays > 7) throw new Error("Los días de historial deben estar entre 0 y 7.");
  if (!Number.isInteger(next.timeoutMinutes) || next.timeoutMinutes < 1 || next.timeoutMinutes > 40320) throw new Error("El timeout debe estar entre 1 y 40320 minutos.");
  if (next.embedColor && !/^#?[0-9a-fA-F]{6}$/.test(next.embedColor)) throw new Error("El color del embed debe ser hexadecimal de seis caracteres.");
  for (const key of ["embedAuthorIcon","embedThumbnail","embedImage"]) {
    if (!next[key]) continue;
    let valid = false; try { valid = new URL(next[key]).protocol === "https:"; } catch {}
    if (!valid) throw new Error("Las imágenes del embed deben usar URL HTTPS válidas.");
  }
  config.security ||= {};
  config.security[id] ||= {};
  config.security[id].trapChannelId = next.channelId;
  config.security[id].trapNoticeDestinationId = next.noticeChannelId;
  config.security[id].trapAction = next.action;
  config.security[id].banDeleteDays = next.banDeleteDays;
  config.security[id].trapTimeoutMinutes = next.timeoutMinutes;
  config.security[id].trapNoticeMode = next.noticeMode;
  config.security[id].trapNoticeMessage = next.noticeMessage;
  for (const key of ["embedTitle","embedDescription","embedColor","embedAuthor","embedAuthorIcon","embedThumbnail","embedImage","embedFooter"]) config.security[id]["trap" + key[0].toUpperCase() + key.slice(1)] = next[key];
  
  saveConfig();
  await flushCommunityStorage();
  return getWebHoneypotSettings(id);
}
export async function refreshWebHoneypotNotice(guild) {
  if (!guild) return false;
  await refreshHoneypotNotice(guild, guildSettings("security", guild.id));
  return true;
}

export function getWebActivityRoleRules(guildId) {
  const rules = config.activityRoleRules?.[String(guildId)] || [];
  return { rules: structuredClone(Array.isArray(rules) ? rules : []) };
}
export async function updateWebActivityRoleRules(guildId, rules = []) {
  const id = String(guildId);
  if (!Array.isArray(rules) || rules.length > 20) throw new Error("Puedes configurar hasta 20 reglas de roles por actividad.");
  const normalized = rules.map((rule, index) => {
    const requiredRoleId = String(rule.requiredRoleId || "").trim();
    const addRoleId = String(rule.addRoleId || "").trim();
    const removeRoleId = String(rule.removeRoleId || "").trim();
    const messageThreshold = Number(rule.messageThreshold);
    if (!/^\d{17,20}$/.test(addRoleId) || (requiredRoleId && !/^\d{17,20}$/.test(requiredRoleId)) || (removeRoleId && !/^\d{17,20}$/.test(removeRoleId)) || !Number.isInteger(messageThreshold) || messageThreshold < 1 || messageThreshold > 50000 || (removeRoleId && removeRoleId === addRoleId)) {
      throw new Error("Cada regla necesita un umbral válido, un rol de destino y roles de origen/retiro válidos.");
    }
    return { id: String(rule.id || (Date.now() + "-" + index)), enabled: rule.enabled !== false, requiredRoleId, messageThreshold, addRoleId, removeRoleId };
  });
  config.activityRoleRules ||= {};
  config.activityRoleRules[id] = normalized;
  
  saveConfig();
  await flushCommunityStorage();
  return getWebActivityRoleRules(id);
}

export function getWebAutoReactionSettings(guildId) {
  const id=String(guildId);
  const rules=config.autoReactionSettings?.[id]||[];
  return { rules: structuredClone(Array.isArray(rules)?rules:[]) };
}
export async function updateWebAutoReactionSettings(guildId, rules = []) {
  const id=String(guildId);
  if(!Array.isArray(rules)||rules.length>25)throw new Error("Puedes configurar hasta 25 reglas de autorreacción.");
  const normalized=rules.map(rule=>{
    const mode=String(rule.mode||"");
    const emoji=String(rule.emoji||"").trim();
    const channelIds=[...new Set((Array.isArray(rule.channelIds)?rule.channelIds:[]).map(String).filter(x=>/^\d{17,20}$/.test(x)))];
    if(!["all","images","files"].includes(mode)||!emoji||emoji.length>100||!channelIds.length)throw new Error("Cada regla necesita canales, un tipo de mensaje y un emoji válido.");
    return {id:String(rule.id||randomInt(1,1e9)),mode,emoji,channelIds,enabled:rule.enabled!==false};
  });
  config.autoReactionSettings ||= {};
  config.autoReactionSettings[id]=normalized;
  
  saveConfig();await flushCommunityStorage();
  return getWebAutoReactionSettings(id);
}

export function getWebAllianceSettings(guildId) {
  const id=String(guildId),all=config.alliances?.[id]||{};
  return {
    enabled:all.enabled===true,
    intakeChannelId:all.intakeChannelId||"",
    publishChannelId:all.publishChannelId||"",
    messageTemplate:all.messageTemplate||"🤝 ¡Tenemos una nueva alianza!\n**{alliance}**\n{allianceDescription}\nInvitación: {allianceLink}\nRepresentante: {allianceOwner}",
    embedTitle:all.embedTitle||"Nueva alianza: {alliance}",
    embedDescription:all.embedDescription||"{allianceDescription}\n\n**Invitación:** {allianceLink}\n**Representante:** {allianceOwner}\n**Miembros:** {allianceMembers}",
    embedFooter:all.embedFooter||"Alianzas · {server}",
    embedColor:all.embedColor||"E8A8D8",
    records:Array.isArray(all.records)?all.records.slice(-50):[]
  };
}
export async function updateWebAllianceSettings(guildId, patch={}) {
  const id=String(guildId);config.alliances ||= {};const current=getWebAllianceSettings(id);
  const next={...current,...patch};
  if(!["",""].includes(String(next.intakeChannelId||""))&&!/^\d{17,20}$/.test(String(next.intakeChannelId)))throw new Error("El canal de recepción no es válido.");
  if(next.publishChannelId&&!/^\d{17,20}$/.test(String(next.publishChannelId)))throw new Error("El canal de publicación no es válido.");
  if(String(next.messageTemplate||"").length>1900)throw new Error("El mensaje de alianza no puede superar 1900 caracteres.");
  const allianceEmbedLimits={embedTitle:256,embedDescription:4096,embedFooter:2048};
  for(const [key,max] of Object.entries(allianceEmbedLimits))if(String(next[key]||"").length>max)throw new Error("El campo "+key+" supera el límite de "+max+" caracteres.");
  if(getDiscordEmbedTextLength({title:next.embedTitle,description:next.embedDescription,footer:next.embedFooter})>6000)throw new Error("El embed de alianza supera los 6000 caracteres combinados que permite Discord.");
  const color=String(next.embedColor||"E8A8D8").replace(/^#/,"");if(!/^[0-9a-f]{6}$/i.test(color))throw new Error("El color debe ser hexadecimal.");
  config.alliances[id]={...next,embedColor:color.toUpperCase(),records:current.records};
  
  saveConfig();await flushCommunityStorage();return getWebAllianceSettings(id);
}

export async function updateWebCommunitySettings(guildId, patch = {}) {
  const id = String(guildId);
  config.chatRevival ||= {};
  config.chatRevival.channelIds ||= {};
  config.bump ||= {};
  
  const revival = patch.chatRevival || {};
  const bump = patch.bump || {};
  if (revival.enabled !== undefined) config.chatRevival.enabled = Boolean(revival.enabled);
  if (revival.channelId !== undefined) {
    if (revival.channelId) config.chatRevival.channelIds[id] = String(revival.channelId);
    else delete config.chatRevival.channelIds[id];
  }
  if (revival.roleId !== undefined) { if (revival.roleId) config.chatRevival.roleId = String(revival.roleId); else delete config.chatRevival.roleId; }
  if (revival.inactiveMinutes !== undefined) config.chatRevival.inactiveMinutes = Number(revival.inactiveMinutes);
  if (revival.message !== undefined) config.chatRevival.message = String(revival.message);
  if (bump.enabled !== undefined) config.bump.enabled = Boolean(bump.enabled);
  if (bump.reminderMinutes !== undefined) config.bump.reminderMinutes = Number(bump.reminderMinutes);
  // El texto del recordatorio de bump es una plantilla oficial fija; no admite personalización.
  config.bump.botIds ||= {};
  if (bump.botId !== undefined) { const botId = String(bump.botId).trim(); if (/^\d{17,20}$/.test(botId)) config.bump.botIds[id] = botId; else if (!botId) delete config.bump.botIds[id]; }
  saveConfig();
  await flushCommunityStorage();
  return getWebCommunitySettings(id);
}
function saveState() { scheduleCommunityStateSave(); }
// Legacy IDs are used only to preserve old configuration migrations. Message
// handling is no longer restricted to an allowlist: every connected guild works.
function getGuildState(guildId) {
  if (!state.guilds || typeof state.guilds !== "object") state.guilds = {};
  if (!state.guilds[guildId]) {
    const legacy = {};
    state.guilds[guildId] = {
      lastActivityAt: legacy.lastActivityAt ?? null,
      lastActivityChannelId: legacy.lastActivityChannelId ?? null,
      revivalSentForActivityAt: legacy.revivalSentForActivityAt ?? null,
      lastBumpAt: legacy.lastBumpAt ?? null,
      lastBumpChannelId: legacy.lastBumpChannelId ?? null,
      bumpReminderSentFor: legacy.bumpReminderSentFor ?? null,
      roleTransitions: legacy.roleTransitions ?? {},
      honeypotBans: Number(legacy.honeypotBans) || 0,
      inviteCounts: {},
      inviteUseCounts: {},
      inviteTrackingInitialized: false
    };
  }
  const guildState = state.guilds[guildId];
  guildState.inviteCounts ||= {};
  guildState.inviteUseCounts ||= {};
  guildState.roleTransitions ||= {};
  guildState.verificationCompletions ||= {};
  guildState.verificationCooldowns ||= {};
  guildState.inviteTrackingInitialized = guildState.inviteTrackingInitialized === true;
  return guildState;
}
export function getVerificationCooldownRemaining(guildId,userId,verifierId="default"){
  const guildState=getGuildState(String(guildId));
  const key=String(userId)+":"+String(verifierId||"default");
  const legacyKey=String(userId);
  const expiresAt=Number(guildState.verificationCooldowns?.[key] ?? (verifierId==="default"?guildState.verificationCooldowns?.[legacyKey]:0))||0;
  if(!expiresAt)return 0;
  const remaining=expiresAt-Date.now();
  if(remaining<=0){
    delete guildState.verificationCooldowns[key];
    saveState();
    return 0;
  }
  return remaining;
}
export function setVerificationCooldown(guildId,userId,durationMs=60_000,verifierId="default"){
  const guildState=getGuildState(String(guildId));
  guildState.verificationCooldowns||={};
  const now=Date.now();
  for(const [key,value] of Object.entries(guildState.verificationCooldowns)){
    if(Number(value)<=now)delete guildState.verificationCooldowns[key];
  }
  const expiresAt=now+Math.max(1000,Math.min(30*60_000,Number(durationMs)||60_000));
  guildState.verificationCooldowns[String(userId)+":"+String(verifierId||"default")]=expiresAt;
  const entries=Object.entries(guildState.verificationCooldowns);
  if(entries.length>5000){
    entries.sort((a,b)=>Number(a[1])-Number(b[1]));
    for(const [key] of entries.slice(0,entries.length-5000))delete guildState.verificationCooldowns[key];
  }
  saveState();
  return expiresAt;
}
export function clearVerificationCooldown(guildId,userId,verifierId="default"){
  const guildState=getGuildState(String(guildId));
  const key=String(userId)+":"+String(verifierId||"default");
  const legacyKey=String(userId);
  if(!guildState.verificationCooldowns?.[key] && !(verifierId==="default"&&guildState.verificationCooldowns?.[legacyKey]))return false;
  delete guildState.verificationCooldowns[key];
  if(verifierId==="default")delete guildState.verificationCooldowns[legacyKey];
  saveState();
  return true;
}
function isVerifierCompleted(guildId,userId,verifierId="default"){
  const guildState=getGuildState(String(guildId));
  return Boolean(guildState.verificationCompletions?.[String(userId)]?.[String(verifierId||"default")]);
}
function recordVerifierCompleted(guildId,userId,verifierId="default",details={}){
  const guildState=getGuildState(String(guildId));
  guildState.verificationCompletions||={};
  guildState.verificationCompletions[String(userId)]||={};
  guildState.verificationCompletions[String(userId)][String(verifierId||"default")]={
    completedAt:Date.now(),
    roleIds:Array.isArray(details.roleIds)?details.roleIds.map(String).slice(0,10):[]
  };
  saveState();
}
export function isWebVerificationCompleted(guildId,userId,verifierId="default"){
  return isVerifierCompleted(guildId,userId,verifierId);
}
export function recordWebVerificationCompletion(guildId,userId,verifierId="default"){
  recordVerifierCompleted(guildId,userId,verifierId,{});
  return true;
}

export function applyCommunityPlaceholders(template, guild, channel, extra = {}) {
  const now = new Date();
  const member = extra.memberObject || extra.memberRef || null;
  const user = member?.user || member;
  const createdAt = user?.createdAt || (user?.createdTimestamp ? new Date(user.createdTimestamp) : null);
  const joinedAt = member?.joinedAt || (member?.joinedTimestamp ? new Date(member.joinedTimestamp) : null);
  const formatDate = value => value instanceof Date && !Number.isNaN(value.getTime()) ? value.toLocaleDateString("es-CO") : "";
  const daysSince = value => value instanceof Date && !Number.isNaN(value.getTime()) ? String(Math.max(0, Math.floor((now-value)/86400000))) : "";
  const values = {
    server: guild?.name || "este servidor", serverName: guild?.name || "este servidor",
    serverId: guild?.id || "", serverIcon: guild?.iconURL?.({size:256}) || "",
    memberCount: String(guild?.memberCount ?? 0), channel: channel?.name ? "#" + channel.name : "este canal",
    channelId: channel?.id || "", date: now.toLocaleDateString("es-CO"),
    time: now.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" }),
    year: String(now.getFullYear()), month: String(now.getMonth()+1), timestamp: String(Math.floor(now.getTime()/1000)),
    accountCreated: formatDate(createdAt), accountAgeDays: daysSince(createdAt),
    joinedAt: formatDate(joinedAt), serverJoinAgeDays: daysSince(joinedAt),
    serverCreatedAt: formatDate(guild?.createdAt), serverAgeDays: daysSince(guild?.createdAt),
    role: "", member: "", user: "", author: "", target: "", targetName: "",
    username: user?.username || "", globalName: user?.globalName || "",
    displayName: member?.displayName || user?.globalName || user?.username || "",
    userId: user?.id || member?.id || "", avatar: user?.displayAvatarURL?.({size:256}) || "",
    "user.image": user?.displayAvatarURL?.({size:256}) || "",
    level: "", xp: "", nextLevel: "",
    ticketNumber: "", ticketType: "", ticketDescription: "",
    ...extra
  };
  delete values.memberObject; delete values.memberRef;
  const lookup = Object.fromEntries(Object.entries(values).map(([key, value]) => [key.toLowerCase(), value]));
  return String(template ?? "")
    .replace(/\{([a-z][a-z0-9_.]*)\}/gi, (match, key) => {
      const value = lookup[String(key).toLowerCase()];
      return value === undefined || value === null ? match : String(value);
    })
    .replace(/@\(\s*rol\s*\)/gi, values.role || "");
}
const applyPlaceholders = applyCommunityPlaceholders;

function isAdmin(memberOrInteraction) {
  // Slash interactions expose resolved permission bits on memberPermissions;
  // interaction.member.permissions may be a raw API string without .has().
  const permissions = memberOrInteraction?.memberPermissions ?? memberOrInteraction?.permissions;
  const has = permission => Boolean(permissions?.has?.(permission));
  return Boolean(
    has(PermissionFlagsBits.Administrator) ||
    has(PermissionFlagsBits.ManageGuild) ||
    memberOrInteraction?.guild?.ownerId === memberOrInteraction?.user?.id
  );
}
function canManageRoleSettings(interaction) {
  return Boolean(
    interaction.memberPermissions?.has(PermissionFlagsBits.ManageRoles) ||
    interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ||
    interaction.guild?.ownerId === interaction.user?.id
  );
}
const DASHBOARD_LOCALE_TEXT={
  "es-419": {
    "Dashboard language": "Idioma del dashboard",
    "Language settings": "Idioma",
    "Language saved for this server: **": "Idioma guardado para este servidor: **"
  },
  "en-GB": {
    "Comunidad": "Community",
    "Seguridad": "Security",
    "Experiencia y niveles": "Experience and levels",
    "Servidor y visibilidad": "Server and visibility",
    "Herramientas": "Tools",
    "Tickets y soporte": "Tickets and support",
    "Economía": "Economy",
    "Inicio y ajustes": "Home and settings",
    "Seguridad y moderación": "Security and moderation",
    "Funciones de comunidad": "Community features",
    "Sistema de tickets": "Ticket system",
    "Selecciona una categoría": "Choose a category",
    "Panel principal y accesos básicos": "Main panel and quick access",
    "Bienvenidas, formularios e invitaciones": "Welcome messages, forms and invites",
    "CAPTCHA, Honeypot, roles automáticos y AutoMod": "CAPTCHA, Honeypot, automatic roles and AutoMod",
    "XP, rangos y recompensas": "XP, ranks and rewards",
    "Registro, ficha pública y bumps": "Registration, public listing and bumps",
    "Autorreacciones y utilidades": "Auto-reactions and utilities",
    "Atención y solicitudes de miembros": "Member support and applications",
    "Monedas, tienda y actividades": "Currency, shop and activities",
    "Idioma del dashboard": "Dashboard language",
    "Funciones disponibles": "Available features",
    "Abrir esta función desde el panel": "Open this feature from the dashboard",
    "Administrar disponibilidad de este comando": "Manage this command's availability",
    "Qué quieres configurar": "What would you like to configure",
    "Prefijo del servidor": "Server prefix",
    "Cambiar prefijo": "Change prefix",
    "Editar intervalo y mensaje": "Edit interval and message",
    "Selecciona qué quieres hacer": "Choose what you want to do",
    "Añadir regla por canal y tipo de mensaje": "Add a rule by channel and message type",
    "Eliminar regla": "Delete rule",
    "Ver reglas": "View rules",
    "Abrir Bixie Servers": "Open Bixie Servers",
    "Configurar bump y recordatorios": "Configure bumps and reminders",
    "Editar recordatorio automático": "Edit automatic reminder",
    "Configurar economía": "Configure economy",
    "Editar duración": "Edit duration",
    "Selecciona el rol": "Select the role",
    "Elegí el rol": "Choose the role",
    "Language settings": "Language settings",
    "Idioma guardado para este servidor: **": "Language saved for this server: **",
    "Necesitas el permiso Gestionar servidor para cambiar el idioma.": "You need the Manage Server permission to change the language.",
    "El idioma seleccionado no es válido.": "The selected language is not valid.",
    "Selecciona un ajuste para editar intervalos y mensajes.": "Choose a setting to edit intervals and messages.",
    "Activado": "Enabled",
    "Desactivado": "Disabled",
    "sin configurar": "not configured",
    "Sin configurar": "Not configured",
    "ninguno": "none",
    "Pública": "Public",
    "Privada": "Private",
    "Ambas": "Both",
    "Editar": "Edit",
    "Publicar": "Publish",
    "Crear": "Create",
    "Eliminar": "Delete",
    "Guardar": "Save",
    "Volver": "Back",
    "Seleccionar": "Select",
    "Canal": "Channel",
    "Rol": "Role",
    "Mensaje": "Message",
    "Descripción": "Description",
    "Estado": "Status",
    "Añadir": "Add",
    "Quitar": "Remove",
    "Ver": "View",
    "Activar": "Enable",
    "Desactivar": "Disable",
    "Elegí una acción": "Choose an action",
    "Seleccioná una acción": "Choose an action",
    "Crear regla": "Create rule",
    "Acciones manuales": "Manual actions",
    "Protección automática": "Automatic protection",
    "Registros y expedientes": "Logs and cases",
    "Selecciona un módulo": "Choose a module",
    "Seleccioná un módulo": "Choose a module",
    "Selecciona el canal": "Select the channel",
    "Seleccioná el canal": "Select the channel",
    "Selecciona un canal de texto": "Select a text channel",
    "Elegí un canal": "Choose a channel",
    "Seleccioná qué querés hacer": "Choose what you want to do",
    "Editar mensaje": "Edit message",
    "Publicar panel": "Publish panel",
    "Guardar cambios": "Save changes",
    "Cancelar": "Cancel",
    "Continuar": "Continue",
    "Configuración guardada": "Settings saved",
    "Configuración actualizada": "Settings updated",
    "Esta configuración está disponible dentro de un servidor.": "These settings are only available in a server.",
    "Necesitas el permiso Gestionar servidor para abrir esta sección del dashboard.": "You need the Manage Server permission to open this dashboard section.",
    "Este comando solo funciona dentro de un servidor.": "This command only works in a server.",
    "Configurar": "Configure",
    "Titulo del embed": "Embed title",
    "Título del embed": "Embed title",
    "Canal donde se publicará el evento": "Channel where the event will be posted",
    "Rol que se mencionará (opcional)": "Role to mention (optional)",
    "Selecciona qué parte del mensaje quieres editar": "Choose which part of the message to edit",
    "Seleccionar canal donde se publicarán": "Select the channel where posts will be published",
    "4 · Rol que recibirá el aviso": "4 · Role to receive the notice",
    "2 · Configurar economía": "2 · Configure economy",
    "CAPTCHA y verificación": "CAPTCHA and verification",
    "Roles automáticos": "Automatic roles",
    "Método, vigencia e intentos": "Method, duration and attempts",
    "Canal de verificación": "Verification channel",
    "Duración del rol temporal": "Temporary role duration",
    "Acción del Honeypot": "Honeypot action",
    "Roles por reacción": "Reaction roles",
    "Centro de seguridad y moderación": "Security and moderation centre",
    "Selecciona qué parte quieres configurar": "Choose which section to configure",
    "Abrir centro de seguridad y moderación": "Open security and moderation centre",
    "Selecciona una acción": "Choose an action",
    "Elegí qué debe hacer el Honeypot": "Choose what the Honeypot should do",
    "Elegí cómo se enviará la bienvenida": "Choose how the welcome message will be sent",
    "Selecciona el rol que se mencionará": "Choose the role to mention",
    "Selecciona el método CAPTCHA": "Choose the CAPTCHA method",
    "Código privado": "Private code",
    "Operación matemática": "Math challenge",
    "Desafío con botones": "Button challenge",
    "Seleccioná un canal de texto": "Choose a text channel",
    "Seleccioná una regla": "Choose a rule",
    "Escribe el ID del canal donde se publicará el sorteo.": "Enter the ID of the channel where the giveaway will be posted.",
    "duración en minutos": "duration in minutes",
    "Escribe la duración (1 a 10080 minutos).": "Enter the duration (1–10,080 minutes).",
    "Escribe el ID del mensaje del sorteo que querés finalizar.": "Enter the ID of the giveaway message you want to end.",
    "título del embed": "embed title",
    "Escribe el título del embed. Puedes usar los mismos placeholders.": "Enter the embed title. You can use the same placeholders.",
    "descripción del embed": "embed description",
    "Escribe la descripción del embed. Puedes usar los mismos placeholders.": "Enter the embed description. You can use the same placeholders.",
    "¿Qué mensajes deben activar la reacción?": "Which messages should trigger the reaction?",
    "Mensajes con imágenes": "Messages with images",
    "Seleccioná un rol": "Choose a role",
    "Escribe el ID del mensaje al que se vinculará el emoji.": "Enter the ID of the message to link the emoji to.",
    "Escribe el emoji que los miembros deberán reaccionar.": "Enter the emoji members must react with.",
    "Cantidad de mensajes válidos necesarios (1 a 50000). Actual: ": "Number of valid messages required (1–50,000). Current: ",
    "ID del rol que se asignará al alcanzar el objetivo.": "ID of the role to assign when the goal is reached.",
    "ID del rol que se retirará al alcanzar el objetivo. Escribe limpiar si no quieres retirar ninguno.": "ID of the role to remove when the goal is reached. Type clear to remove none.",
    "Escribe la duración en minutos (1 a 10080).": "Enter the duration in minutes (1–10,080).",
    "Escribe los días de historial al banear (0 a 7). Actual: ": "Enter the number of message history days to delete when banning (0–7). Current: ",
    "Escribe la duración del rol temporal en minutos (1 a 43200).": "Enter the temporary role duration in minutes (1–43,200).",
    "Escribe el título del embed (o «limpiar»).": "Enter the embed title (or “clear”).",
    "Escribe la descripción del embed (o «limpiar»).": "Enter the embed description (or “clear”).",
    "Elegí una regla": "Choose a rule",
    "Escribe el ID del rol que se entregará.": "Enter the ID of the role to award.",
    "Editar campo seleccionado": "Edit selected field",
    "Volver al Dashboard": "Back to the dashboard",
    "Plantilla de embed (opcional)": "Embed template (optional)",
    "Plantilla guardada seleccionada": "Saved template selected",
    "Publicar recepción": "Publish intake",
    "Desactivar recepción": "Disable intake",
    "Activar recepción": "Enable intake",
    "Editar mensaje y embed": "Edit message and embed",
    "Ver alianzas": "View alliances",
    "Canal de recepción": "Intake channel",
    "Canal de publicación": "Publishing channel",
    "Alianzas registradas": "Registered alliances",
    "Usa el canal de recepción": "Use the intake channel",
    "Categoría de tickets": "Ticket category",
    "3 · Selecciona una categoría": "3 · Choose a category",
    "🎨 Diseñar panel": "🎨 Design the panel",
    "🎟️ Diseñar ticket": "🎟️ Design the ticket",
    "Cuéntanos brevemente tu situación": "Briefly describe your situation",
    "Explica qué necesitas y añade los detalles importantes...": "Explain what you need and add any important details…",
    "Ajustar límites": "Adjust limits",
    "máximo de menciones": "maximum mentions",
    "Escribe el máximo de menciones permitido (1 a 20). Actual: ": "Enter the maximum number of mentions allowed (1–20). Current: ",
    "Escribe la ventana de detección de spam en segundos (3 a 30). Actual: ": "Enter the spam detection window in seconds (3–30). Current: ",
    "Escribe cuántas entradas activan la alerta anti-raid (3 a 30). Actual: ": "Enter the number of joins that trigger the anti-raid alert (3–30). Current: ",
    "Escribe la duración del timeout en minutos (1 a 40320).": "Enter the timeout duration in minutes (1–40,320).",
    "Escribe los días de mensajes que se borrarán (0 a 7).": "Enter the number of days of messages to delete (0–7).",
    "Escribe el nuevo apodo (máximo 32 caracteres).": "Enter the new nickname (up to 32 characters).",
    "Cambiar número inicial": "Change starting number",
    "Escribe el dato que contará: members, humans, bots, bans o role.": "Enter the data type to count: members, humans, bots, bans or role.",
    "ID de categoría": "Category ID",
    "Escribe el ID de la categoría (o «limpiar» para no usar una).": "Enter the category ID (or “clear” to use none).",
    "número inicial": "starting number",
    "Escribe el número inicial del juego de conteo (1 a 1.000.000).": "Enter the starting number for the counting game (1–1,000,000).",
    "Elegí el módulo que querés configurar": "Choose the module to configure",
    "Elegí el canal de mensajes anónimos": "Choose the anonymous messages channel",
    "Añadir regla": "Add rule",
    "Seleccioná una regla para eliminar": "Choose a rule to delete",
    "2 · Canal donde se expondrán": "2 · Channel where they will be displayed",
    "Elegí hasta 5 autoroles": "Choose up to 5 self-assignable roles",
    "Elegí hasta 5 permroles": "Choose up to 5 persistent roles",
    "Escribe el mensaje exacto que activará la respuesta automática.": "Enter the exact message that will trigger the automatic reply.",
    "Escribe la respuesta que Bixie publicará. Puedes incluir menciones.": "Enter the reply Bixie will post. Mentions are supported.",
    "Mensajes anónimos": "Anonymous messages",
    "Respuestas automáticas": "Automatic replies",
    "Canal de mensajes anónimos": "Anonymous messages channel",
    "Canal donde se publicarán los mensajes anónimos": "Channel where anonymous messages will be posted",
    "Galería superficial": "Shallow Gallery",
    "Núcleo antiguo": "Ancient Core",
    "Río de los Sauces": "Willow River",
    "1 · Cambiar sección del dashboard": "1 · Change dashboard section"
  },
  "ja-JP": {
    "General": "一般",
    "Comunidad": "コミュニティ",
    "Seguridad": "セキュリティ",
    "Experiencia y niveles": "経験値とレベル",
    "Servidor y visibilidad": "サーバーと公開設定",
    "Herramientas": "ツール",
    "Tickets y soporte": "チケットとサポート",
    "Economía": "経済",
    "Inicio y ajustes": "ホームと設定",
    "Seguridad y moderación": "セキュリティとモデレーション",
    "Funciones de comunidad": "コミュニティ機能",
    "Sistema de tickets": "チケットシステム",
    "Selecciona una categoría": "カテゴリーを選択",
    "Panel principal y accesos básicos": "メインパネルと基本メニュー",
    "Bienvenidas, formularios e invitaciones": "ウェルカム、フォーム、招待",
    "CAPTCHA, Honeypot, roles automáticos y AutoMod": "CAPTCHA、Honeypot、自動ロール、AutoMod",
    "XP, rangos y recompensas": "XP、ランク、報酬",
    "Registro, ficha pública y bumps": "登録、公開ページ、Bump",
    "Autorreacciones y utilidades": "自動リアクションとツール",
    "Atención y solicitudes de miembros": "メンバーサポートと申請",
    "Monedas, tienda y actividades": "通貨、ショップ、アクティビティ",
    "Idioma del dashboard": "ダッシュボードの言語",
    "Funciones disponibles": "利用可能な機能",
    "Abrir esta función desde el panel": "この機能を開く",
    "Administrar disponibilidad de este comando": "コマンドの利用設定",
    "Qué quieres configurar": "何を設定しますか",
    "Prefijo del servidor": "サーバープレフィックス",
    "Cambiar prefijo": "プレフィックスを変更",
    "Editar intervalo y mensaje": "間隔とメッセージを編集",
    "Selecciona qué quieres hacer": "実行する操作を選択",
    "Añadir regla por canal y tipo de mensaje": "チャンネルとメッセージタイプ別にルールを追加",
    "Eliminar regla": "ルールを削除",
    "Ver reglas": "ルールを表示",
    "Abrir Bixie Servers": "Bixie Serversを開く",
    "Configurar bump y recordatorios": "Bumpと通知を設定",
    "Editar recordatorio automático": "自動リマインダーを編集",
    "Configurar economía": "経済を設定",
    "Editar duración": "期間を編集",
    "Selecciona el rol": "ロールを選択",
    "Elegí el rol": "ロールを選択",
    "Language settings": "言語設定",
    "Idioma guardado para este servidor: **": "このサーバーの言語を保存しました：**",
    "Necesitas el permiso Gestionar servidor para cambiar el idioma.": "言語を変更するにはサーバー管理権限が必要です。",
    "El idioma seleccionado no es válido.": "選択した言語は無効です。",
    "Activado": "有効",
    "Desactivado": "無効",
    "sin configurar": "未設定",
    "Sin configurar": "未設定",
    "ninguno": "なし",
    "Pública": "公開",
    "Privada": "非公開",
    "Ambas": "両方",
    "Editar": "編集",
    "Publicar": "公開",
    "Crear": "作成",
    "Eliminar": "削除",
    "Guardar": "保存",
    "Volver": "戻る",
    "Seleccionar": "選択",
    "Canal": "チャンネル",
    "Rol": "ロール",
    "Mensaje": "メッセージ",
    "Descripción": "説明",
    "Estado": "状態",
    "Añadir": "追加",
    "Quitar": "削除",
    "Ver": "表示",
    "Activar": "有効化",
    "Desactivar": "無効化",
    "Elegí una acción": "操作を選択",
    "Seleccioná una acción": "操作を選択",
    "Crear regla": "ルールを作成",
    "Acciones manuales": "手動操作",
    "Protección automática": "自動保護",
    "Registros y expedientes": "ログとケース",
    "Selecciona un módulo": "モジュールを選択",
    "Seleccioná un módulo": "モジュールを選択",
    "Selecciona el canal": "チャンネルを選択",
    "Seleccioná el canal": "チャンネルを選択",
    "Selecciona un canal de texto": "テキストチャンネルを選択",
    "Elegí un canal": "チャンネルを選択",
    "Seleccioná qué querés hacer": "実行する操作を選択",
    "Editar mensaje": "メッセージを編集",
    "Publicar panel": "パネルを公開",
    "Guardar cambios": "変更を保存",
    "Cancelar": "キャンセル",
    "Continuar": "続行",
    "Configuración guardada": "設定を保存しました",
    "Configuración actualizada": "設定を更新しました",
    "Esta configuración está disponible dentro de un servidor.": "この設定はサーバー内でのみ利用できます。",
    "Necesitas el permiso Gestionar servidor para abrir esta sección del dashboard.": "このダッシュボードを開くにはサーバー管理権限が必要です。",
    "Este comando solo funciona dentro de un servidor.": "このコマンドはサーバー内でのみ使用できます。",
    "Configurar": "設定",
    "Titulo del embed": "埋め込みタイトル",
    "Título del embed": "埋め込みタイトル",
    "Canal donde se publicará el evento": "イベントの投稿先チャンネル",
    "Rol que se mencionará (opcional)": "メンションするロール（任意）",
    "Selecciona qué parte del mensaje quieres editar": "編集するメッセージの部分を選択",
    "Seleccionar canal donde se publicarán": "投稿先チャンネルを選択",
    "4 · Rol que recibirá el aviso": "4 · 通知を受け取るロール",
    "2 · Configurar economía": "2 · 経済を設定",
    "CAPTCHA y verificación": "CAPTCHAと認証",
    "Roles automáticos": "自動ロール",
    "Método, vigencia e intentos": "方法、有効期間、試行回数",
    "Canal de verificación": "認証チャンネル",
    "Duración del rol temporal": "一時ロールの期間",
    "Acción del Honeypot": "Honeypotのアクション",
    "Roles por reacción": "リアクションロール",
    "Centro de seguridad y moderación": "セキュリティとモデレーションセンター",
    "Selecciona qué parte quieres configurar": "設定する項目を選択",
    "Abrir centro de seguridad y moderación": "セキュリティとモデレーションセンターを開く",
    "Selecciona una acción": "操作を選択",
    "Elegí qué debe hacer el Honeypot": "Honeypotの動作を選択",
    "Elegí cómo se enviará la bienvenida": "ウェルカムメッセージの送信方法を選択",
    "Selecciona el rol que se mencionará": "メンションするロールを選択",
    "Selecciona el método CAPTCHA": "CAPTCHA方式を選択",
    "Código privado": "プライベートコード",
    "Operación matemática": "計算チャレンジ",
    "Desafío con botones": "ボタンチャレンジ",
    "Seleccioná un canal de texto": "テキストチャンネルを選択",
    "Seleccioná una regla": "ルールを選択",
    "Escribe el ID del canal donde se publicará el sorteo.": "抽選を投稿するチャンネルIDを入力",
    "duración en minutos": "分単位の期間",
    "Escribe la duración (1 a 10080 minutos).": "期間を入力（1～10,080分）",
    "Escribe el ID del mensaje del sorteo que querés finalizar.": "終了する抽選メッセージのIDを入力",
    "título del embed": "埋め込みタイトル",
    "Escribe el título del embed. Puedes usar los mismos placeholders.": "埋め込みタイトルを入力。プレースホルダーも使用できます。",
    "descripción del embed": "埋め込み説明",
    "Escribe la descripción del embed. Puedes usar los mismos placeholders.": "埋め込み説明を入力。プレースホルダーも使用できます。",
    "¿Qué mensajes deben activar la reacción?": "どのメッセージでリアクションしますか？",
    "Mensajes con imágenes": "画像付きメッセージ",
    "Seleccioná un rol": "ロールを選択",
    "Escribe el ID del mensaje al que se vinculará el emoji.": "絵文字を紐付けるメッセージIDを入力",
    "Escribe el emoji que los miembros deberán reaccionar.": "メンバーがリアクションする絵文字を入力",
    "Cantidad de mensajes válidos necesarios (1 a 50000). Actual: ": "必要な有効メッセージ数（1～50,000）。現在：",
    "ID del rol que se asignará al alcanzar el objetivo.": "目標達成時に付与するロールID",
    "ID del rol que se retirará al alcanzar el objetivo. Escribe limpiar si no quieres retirar ninguno.": "目標達成時に削除するロールID。削除しない場合はclearと入力",
    "Escribe la duración en minutos (1 a 10080).": "期間を分で入力（1～10,080）",
    "Escribe los días de historial al banear (0 a 7). Actual: ": "BAN時に削除するメッセージ履歴の日数（0～7）。現在：",
    "Escribe la duración del rol temporal en minutos (1 a 43200).": "一時ロールの期間を分で入力（1～43,200）",
    "Escribe el título del embed (o «limpiar»).": "埋め込みタイトルを入力（または「clear」）",
    "Escribe la descripción del embed (o «limpiar»).": "埋め込み説明を入力（または「clear」）",
    "Elegí una regla": "ルールを選択",
    "Escribe el ID del rol que se entregará.": "付与するロールのIDを入力",
    "Editar campo seleccionado": "選択した項目を編集",
    "Volver al Dashboard": "ダッシュボードに戻る",
    "Plantilla de embed (opcional)": "埋め込みテンプレート（任意）",
    "Plantilla guardada seleccionada": "保存済みテンプレートを選択済み",
    "Publicar recepción": "受付を公開",
    "Desactivar recepción": "受付を無効化",
    "Activar recepción": "受付を有効化",
    "Editar mensaje y embed": "メッセージと埋め込みを編集",
    "Ver alianzas": "提携を表示",
    "Canal de recepción": "受付チャンネル",
    "Canal de publicación": "公開チャンネル",
    "Alianzas registradas": "登録済みの提携",
    "Usa el canal de recepción": "受付チャンネルを使用",
    "Categoría de tickets": "チケットカテゴリー",
    "3 · Selecciona una categoría": "3 · カテゴリーを選択",
    "🎨 Diseñar panel": "🎨 パネルをデザイン",
    "🎟️ Diseñar ticket": "🎟️ チケットをデザイン",
    "Cuéntanos brevemente tu situación": "状況を簡単に説明してください",
    "Explica qué necesitas y añade los detalles importantes...": "必要なことと重要な詳細を記入してください…",
    "Ajustar límites": "制限を調整",
    "máximo de menciones": "最大メンション数",
    "Escribe el máximo de menciones permitido (1 a 20). Actual: ": "許可する最大メンション数（1～20）を入力。現在：",
    "Escribe la ventana de detección de spam en segundos (3 a 30). Actual: ": "スパム検出時間（3～30秒）を入力。現在：",
    "Escribe cuántas entradas activan la alerta anti-raid (3 a 30). Actual: ": "アンチレイド警告を発動する参加人数（3～30）を入力。現在：",
    "Escribe la duración del timeout en minutos (1 a 40320).": "タイムアウトの期間を分で入力（1～40,320）",
    "Escribe los días de mensajes que se borrarán (0 a 7).": "削除するメッセージの日数を入力（0～7）",
    "Escribe el nuevo apodo (máximo 32 caracteres).": "新しいニックネームを入力（最大32文字）",
    "Cambiar número inicial": "開始番号を変更",
    "Escribe el dato que contará: members, humans, bots, bans o role.": "カウントするデータを入力：members、humans、bots、bans、role",
    "ID de categoría": "カテゴリーID",
    "Escribe el ID de la categoría (o «limpiar» para no usar una).": "カテゴリーIDを入力（使用しない場合は「clear」）",
    "número inicial": "開始番号",
    "Escribe el número inicial del juego de conteo (1 a 1.000.000).": "カウントゲームの開始番号を入力（1～1,000,000）",
    "Elegí el módulo que querés configurar": "設定するモジュールを選択",
    "Elegí el canal de mensajes anónimos": "匿名メッセージ用チャンネルを選択",
    "Añadir regla": "ルールを追加",
    "Seleccioná una regla para eliminar": "削除するルールを選択",
    "2 · Canal donde se expondrán": "2 · 表示するチャンネル",
    "Elegí hasta 5 autoroles": "セルフロールを最大5つ選択",
    "Elegí hasta 5 permroles": "永続ロールを最大5つ選択",
    "Escribe el mensaje exacto que activará la respuesta automática.": "自動返信を起動する正確なメッセージを入力",
    "Escribe la respuesta que Bixie publicará. Puedes incluir menciones.": "Bixieが投稿する返信を入力。メンションを含められます。",
    "Mensajes anónimos": "匿名メッセージ",
    "Respuestas automáticas": "自動返信",
    "Canal de mensajes anónimos": "匿名メッセージチャンネル",
    "Canal donde se publicarán los mensajes anónimos": "匿名メッセージを投稿するチャンネル",
    "Galería superficial": "浅いギャラリー",
    "Núcleo antiguo": "古代の核",
    "Río de los Sauces": "柳の川",
    "1 · Cambiar sección del dashboard": "1 · ダッシュボードのセクションを変更"
  },
  "zh-CN": {
    "General": "常规",
    "Comunidad": "社区",
    "Seguridad": "安全",
    "Experiencia y niveles": "经验与等级",
    "Servidor y visibilidad": "服务器与展示",
    "Herramientas": "工具",
    "Tickets y soporte": "工单与支持",
    "Economía": "经济",
    "Inicio y ajustes": "主页与设置",
    "Seguridad y moderación": "安全与管理",
    "Funciones de comunidad": "社区功能",
    "Sistema de tickets": "工单系统",
    "Selecciona una categoría": "选择类别",
    "Panel principal y accesos básicos": "主面板与快捷入口",
    "Bienvenidas, formularios e invitaciones": "欢迎消息、表单和邀请",
    "CAPTCHA, Honeypot, roles automáticos y AutoMod": "CAPTCHA、Honeypot、自动身份组和 AutoMod",
    "XP, rangos y recompensas": "经验、等级和奖励",
    "Registro, ficha pública y bumps": "注册、公开页面和 bump",
    "Autorreacciones y utilidades": "自动回应和实用工具",
    "Atención y solicitudes de miembros": "成员支持与申请",
    "Monedas, tienda y actividades": "货币、商店和活动",
    "Idioma del dashboard": "控制面板语言",
    "Funciones disponibles": "可用功能",
    "Abrir esta función desde el panel": "从控制面板打开此功能",
    "Administrar disponibilidad de este comando": "管理此命令的可用性",
    "Qué quieres configurar": "要配置什么",
    "Prefijo del servidor": "服务器前缀",
    "Cambiar prefijo": "更改前缀",
    "Editar intervalo y mensaje": "编辑间隔和消息",
    "Selecciona qué quieres hacer": "选择要执行的操作",
    "Añadir regla por canal y tipo de mensaje": "按频道和消息类型添加规则",
    "Eliminar regla": "删除规则",
    "Ver reglas": "查看规则",
    "Abrir Bixie Servers": "打开 Bixie Servers",
    "Configurar bump y recordatorios": "配置 bump 和提醒",
    "Editar recordatorio automático": "编辑自动提醒",
    "Configurar economía": "配置经济功能",
    "Editar duración": "编辑时长",
    "Selecciona el rol": "选择身份组",
    "Elegí el rol": "选择身份组",
    "Language settings": "语言设置",
    "Idioma guardado para este servidor: **": "已保存此服务器的语言：**",
    "Necesitas el permiso Gestionar servidor para cambiar el idioma.": "你需要“管理服务器”权限才能更改语言。",
    "El idioma seleccionado no es válido.": "所选语言无效。",
    "Activado": "已启用",
    "Desactivado": "已停用",
    "sin configurar": "未配置",
    "Sin configurar": "未配置",
    "ninguno": "无",
    "Pública": "公开",
    "Privada": "私密",
    "Ambas": "两者",
    "Editar": "编辑",
    "Publicar": "发布",
    "Crear": "创建",
    "Eliminar": "删除",
    "Guardar": "保存",
    "Volver": "返回",
    "Seleccionar": "选择",
    "Canal": "频道",
    "Rol": "身份组",
    "Mensaje": "消息",
    "Descripción": "描述",
    "Estado": "状态",
    "Añadir": "添加",
    "Quitar": "移除",
    "Ver": "查看",
    "Activar": "启用",
    "Desactivar": "停用",
    "Elegí una acción": "选择操作",
    "Seleccioná una acción": "选择操作",
    "Crear regla": "创建规则",
    "Acciones manuales": "手动操作",
    "Protección automática": "自动防护",
    "Registros y expedientes": "日志与记录",
    "Selecciona un módulo": "选择模块",
    "Seleccioná un módulo": "选择模块",
    "Selecciona el canal": "选择频道",
    "Seleccioná el canal": "选择频道",
    "Selecciona un canal de texto": "选择文字频道",
    "Elegí un canal": "选择频道",
    "Seleccioná qué querés hacer": "选择要执行的操作",
    "Editar mensaje": "编辑消息",
    "Publicar panel": "发布面板",
    "Guardar cambios": "保存更改",
    "Cancelar": "取消",
    "Continuar": "继续",
    "Configuración guardada": "设置已保存",
    "Configuración actualizada": "设置已更新",
    "Esta configuración está disponible dentro de un servidor.": "此设置仅可在服务器内使用。",
    "Necesitas el permiso Gestionar servidor para abrir esta sección del dashboard.": "你需要“管理服务器”权限才能打开此控制面板部分。",
    "Este comando solo funciona dentro de un servidor.": "此命令只能在服务器中使用。",
    "Configurar": "配置",
    "Titulo del embed": "嵌入标题",
    "Título del embed": "嵌入标题",
    "Canal donde se publicará el evento": "活动发布频道",
    "Rol que se mencionará (opcional)": "要提及的身份组（可选）",
    "Selecciona qué parte del mensaje quieres editar": "选择要编辑的消息部分",
    "Seleccionar canal donde se publicarán": "选择发布频道",
    "4 · Rol que recibirá el aviso": "4 · 接收通知的身份组",
    "2 · Configurar economía": "2 · 配置经济功能",
    "CAPTCHA y verificación": "CAPTCHA 与验证",
    "Roles automáticos": "自动身份组",
    "Método, vigencia e intentos": "方式、有效期和尝试次数",
    "Canal de verificación": "验证频道",
    "Duración del rol temporal": "临时身份组时长",
    "Acción del Honeypot": "Honeypot 操作",
    "Roles por reacción": "反应身份组",
    "Centro de seguridad y moderación": "安全与管理中心",
    "Selecciona qué parte quieres configurar": "选择要配置的部分",
    "Abrir centro de seguridad y moderación": "打开安全与管理中心",
    "Selecciona una acción": "选择操作",
    "Elegí qué debe hacer el Honeypot": "选择 Honeypot 应执行的操作",
    "Elegí cómo se enviará la bienvenida": "选择欢迎消息的发送方式",
    "Selecciona el rol que se mencionará": "选择要提及的身份组",
    "Selecciona el método CAPTCHA": "选择 CAPTCHA 方法",
    "Código privado": "私密代码",
    "Operación matemática": "数学挑战",
    "Desafío con botones": "按钮挑战",
    "Seleccioná un canal de texto": "选择文字频道",
    "Seleccioná una regla": "选择规则",
    "Escribe el ID del canal donde se publicará el sorteo.": "输入发布抽奖的频道 ID。",
    "duración en minutos": "持续时间（分钟）",
    "Escribe la duración (1 a 10080 minutos).": "输入时长（1–10,080 分钟）。",
    "Escribe el ID del mensaje del sorteo que querés finalizar.": "输入要结束的抽奖消息 ID。",
    "título del embed": "嵌入标题",
    "Escribe el título del embed. Puedes usar los mismos placeholders.": "输入嵌入标题。可以使用相同的占位符。",
    "descripción del embed": "嵌入描述",
    "Escribe la descripción del embed. Puedes usar los mismos placeholders.": "输入嵌入描述。可以使用相同的占位符。",
    "¿Qué mensajes deben activar la reacción?": "哪些消息会触发回应？",
    "Mensajes con imágenes": "包含图片的消息",
    "Seleccioná un rol": "选择身份组",
    "Escribe el ID del mensaje al que se vinculará el emoji.": "输入要关联表情的消息 ID。",
    "Escribe el emoji que los miembros deberán reaccionar.": "输入成员需要回应的表情。",
    "Cantidad de mensajes válidos necesarios (1 a 50000). Actual: ": "所需有效消息数量（1–50,000）。当前：",
    "ID del rol que se asignará al alcanzar el objetivo.": "达到目标时分配的身份组 ID。",
    "ID del rol que se retirará al alcanzar el objetivo. Escribe limpiar si no quieres retirar ninguno.": "达到目标时移除的身份组 ID。如不移除，请输入 clear。",
    "Escribe la duración en minutos (1 a 10080).": "输入时长（分钟）（1–10,080）。",
    "Escribe los días de historial al banear (0 a 7). Actual: ": "封禁时删除的消息历史天数（0–7）。当前：",
    "Escribe la duración del rol temporal en minutos (1 a 43200).": "输入临时身份组时长（分钟）（1–43,200）。",
    "Escribe el título del embed (o «limpiar»).": "输入嵌入标题（或“clear”）。",
    "Escribe la descripción del embed (o «limpiar»).": "输入嵌入描述（或“clear”）。",
    "Elegí una regla": "选择规则",
    "Escribe el ID del rol que se entregará.": "输入要授予的身份组 ID。",
    "Editar campo seleccionado": "编辑所选字段",
    "Volver al Dashboard": "返回控制面板",
    "Plantilla de embed (opcional)": "嵌入模板（可选）",
    "Plantilla guardada seleccionada": "已选择保存的模板",
    "Publicar recepción": "发布接收面板",
    "Desactivar recepción": "停用接收",
    "Activar recepción": "启用接收",
    "Editar mensaje y embed": "编辑消息和嵌入",
    "Ver alianzas": "查看联盟",
    "Canal de recepción": "接收频道",
    "Canal de publicación": "发布频道",
    "Alianzas registradas": "已登记的联盟",
    "Usa el canal de recepción": "使用接收频道",
    "Categoría de tickets": "工单类别",
    "3 · Selecciona una categoría": "3 · 选择类别",
    "🎨 Diseñar panel": "🎨 设计面板",
    "🎟️ Diseñar ticket": "🎟️ 设计工单",
    "Cuéntanos brevemente tu situación": "请简要说明你的情况",
    "Explica qué necesitas y añade los detalles importantes...": "说明你的需求并补充重要细节…",
    "Ajustar límites": "调整限制",
    "máximo de menciones": "最大提及数量",
    "Escribe el máximo de menciones permitido (1 a 20). Actual: ": "输入允许的最大提及数量（1–20）。当前：",
    "Escribe la ventana de detección de spam en segundos (3 a 30). Actual: ": "输入垃圾消息检测时间窗口（3–30 秒）。当前：",
    "Escribe cuántas entradas activan la alerta anti-raid (3 a 30). Actual: ": "输入触发反突袭警报的加入人数（3–30）。当前：",
    "Escribe la duración del timeout en minutos (1 a 40320).": "输入超时时长（分钟）（1–40,320）。",
    "Escribe los días de mensajes que se borrarán (0 a 7).": "输入要删除消息的天数（0–7）。",
    "Escribe el nuevo apodo (máximo 32 caracteres).": "输入新昵称（最多 32 个字符）。",
    "Cambiar número inicial": "更改起始数字",
    "Escribe el dato que contará: members, humans, bots, bans o role.": "输入要统计的数据：members、humans、bots、bans 或 role。",
    "ID de categoría": "类别 ID",
    "Escribe el ID de la categoría (o «limpiar» para no usar una).": "输入类别 ID（或输入“clear”表示不使用）。",
    "número inicial": "起始数字",
    "Escribe el número inicial del juego de conteo (1 a 1.000.000).": "输入计数游戏的起始数字（1–1,000,000）。",
    "Elegí el módulo que querés configurar": "选择要配置的模块",
    "Elegí el canal de mensajes anónimos": "选择匿名消息频道",
    "Añadir regla": "添加规则",
    "Seleccioná una regla para eliminar": "选择要删除的规则",
    "2 · Canal donde se expondrán": "2 · 展示频道",
    "Elegí hasta 5 autoroles": "最多选择 5 个自助身份组",
    "Elegí hasta 5 permroles": "最多选择 5 个持久身份组",
    "Escribe el mensaje exacto que activará la respuesta automática.": "输入触发自动回复的准确消息。",
    "Escribe la respuesta que Bixie publicará. Puedes incluir menciones.": "输入 Bixie 将发布的回复。可以包含提及。",
    "Mensajes anónimos": "匿名消息",
    "Respuestas automáticas": "自动回复",
    "Canal de mensajes anónimos": "匿名消息频道",
    "Canal donde se publicarán los mensajes anónimos": "发布匿名消息的频道",
    "Galería superficial": "浅层画廊",
    "Núcleo antiguo": "远古核心",
    "Río de los Sauces": "柳树河",
    "1 · Cambiar sección del dashboard": "1 · 更改控制面板部分"
  },
  "it-IT": {
    "General": "Generale",
    "Comunidad": "Community",
    "Seguridad": "Sicurezza",
    "Experiencia y niveles": "Esperienza e livelli",
    "Servidor y visibilidad": "Server e visibilità",
    "Herramientas": "Strumenti",
    "Tickets y soporte": "Ticket e assistenza",
    "Economía": "Economia",
    "Inicio y ajustes": "Home e impostazioni",
    "Seguridad y moderación": "Sicurezza e moderazione",
    "Funciones de comunidad": "Funzioni della community",
    "Sistema de tickets": "Sistema ticket",
    "Selecciona una categoría": "Scegli una categoria",
    "Panel principal y accesos básicos": "Pannello principale e accessi rapidi",
    "Bienvenidas, formularios e invitaciones": "Messaggi di benvenuto, moduli e inviti",
    "CAPTCHA, Honeypot, roles automáticos y AutoMod": "CAPTCHA, Honeypot, ruoli automatici e AutoMod",
    "XP, rangos y recompensas": "XP, livelli e ricompense",
    "Registro, ficha pública y bumps": "Registrazione, scheda pubblica e bump",
    "Autorreacciones y utilidades": "Reazioni automatiche e utilità",
    "Atención y solicitudes de miembros": "Assistenza e richieste dei membri",
    "Monedas, tienda y actividades": "Valuta, negozio e attività",
    "Idioma del dashboard": "Lingua della dashboard",
    "Funciones disponibles": "Funzioni disponibili",
    "Abrir esta función desde el panel": "Apri questa funzione dal pannello",
    "Administrar disponibilidad de este comando": "Gestisci la disponibilità del comando",
    "Qué quieres configurar": "Che cosa vuoi configurare",
    "Prefijo del servidor": "Prefisso del server",
    "Cambiar prefijo": "Modifica prefisso",
    "Editar intervalo y mensaje": "Modifica intervallo e messaggio",
    "Selecciona qué quieres hacer": "Scegli cosa vuoi fare",
    "Añadir regla por canal y tipo de mensaje": "Aggiungi una regola per canale e tipo di messaggio",
    "Eliminar regla": "Elimina regola",
    "Ver reglas": "Visualizza regole",
    "Abrir Bixie Servers": "Apri Bixie Servers",
    "Configurar bump y recordatorios": "Configura bump e promemoria",
    "Editar recordatorio automático": "Modifica promemoria automatico",
    "Configurar economía": "Configura economia",
    "Editar duración": "Modifica durata",
    "Selecciona el rol": "Seleziona il ruolo",
    "Elegí el rol": "Scegli il ruolo",
    "Language settings": "Impostazioni lingua",
    "Idioma guardado para este servidor: **": "Lingua salvata per questo server: **",
    "Necesitas el permiso Gestionar servidor para cambiar el idioma.": "Serve il permesso Gestisci server per cambiare lingua.",
    "El idioma seleccionado no es válido.": "La lingua selezionata non è valida.",
    "Activado": "Attivato",
    "Desactivado": "Disattivato",
    "sin configurar": "non configurato",
    "Sin configurar": "Non configurato",
    "ninguno": "nessuno",
    "Pública": "Pubblica",
    "Privada": "Privata",
    "Ambas": "Entrambe",
    "Editar": "Modifica",
    "Publicar": "Pubblica",
    "Crear": "Crea",
    "Eliminar": "Elimina",
    "Guardar": "Salva",
    "Volver": "Indietro",
    "Seleccionar": "Seleziona",
    "Canal": "Canale",
    "Rol": "Ruolo",
    "Mensaje": "Messaggio",
    "Descripción": "Descrizione",
    "Estado": "Stato",
    "Añadir": "Aggiungi",
    "Quitar": "Rimuovi",
    "Ver": "Visualizza",
    "Activar": "Attiva",
    "Desactivar": "Disattiva",
    "Elegí una acción": "Scegli un'azione",
    "Seleccioná una acción": "Scegli un'azione",
    "Crear regla": "Crea regola",
    "Acciones manuales": "Azioni manuali",
    "Protección automática": "Protezione automatica",
    "Registros y expedientes": "Registri e casi",
    "Selecciona un módulo": "Scegli un modulo",
    "Seleccioná un módulo": "Scegli un modulo",
    "Selecciona el canal": "Seleziona il canale",
    "Seleccioná el canal": "Seleziona il canale",
    "Selecciona un canal de texto": "Seleziona un canale di testo",
    "Elegí un canal": "Scegli un canale",
    "Seleccioná qué querés hacer": "Scegli cosa vuoi fare",
    "Editar mensaje": "Modifica messaggio",
    "Publicar panel": "Pubblica pannello",
    "Guardar cambios": "Salva modifiche",
    "Cancelar": "Annulla",
    "Continuar": "Continua",
    "Configuración guardada": "Impostazioni salvate",
    "Configuración actualizada": "Impostazioni aggiornate",
    "Esta configuración está disponible dentro de un servidor.": "Queste impostazioni sono disponibili solo in un server.",
    "Necesitas el permiso Gestionar servidor para abrir esta sección del dashboard.": "Serve il permesso Gestisci server per aprire questa sezione della dashboard.",
    "Este comando solo funciona dentro de un servidor.": "Questo comando funziona solo in un server.",
    "Configurar": "Configura",
    "Titulo del embed": "Titolo dell'embed",
    "Título del embed": "Titolo dell'embed",
    "Canal donde se publicará el evento": "Canale in cui verrà pubblicato l'evento",
    "Rol que se mencionará (opcional)": "Ruolo da menzionare (facoltativo)",
    "Selecciona qué parte del mensaje quieres editar": "Scegli quale parte del messaggio modificare",
    "Seleccionar canal donde se publicarán": "Seleziona il canale in cui pubblicare",
    "4 · Rol que recibirá el aviso": "4 · Ruolo che riceverà l'avviso",
    "2 · Configurar economía": "2 · Configura economia",
    "CAPTCHA y verificación": "CAPTCHA e verifica",
    "Roles automáticos": "Ruoli automatici",
    "Método, vigencia e intentos": "Metodo, durata e tentativi",
    "Canal de verificación": "Canale di verifica",
    "Duración del rol temporal": "Durata del ruolo temporaneo",
    "Acción del Honeypot": "Azione Honeypot",
    "Roles por reacción": "Ruoli tramite reazioni",
    "Centro de seguridad y moderación": "Centro sicurezza e moderazione",
    "Selecciona qué parte quieres configurar": "Scegli la sezione da configurare",
    "Abrir centro de seguridad y moderación": "Apri il centro sicurezza e moderazione",
    "Selecciona una acción": "Scegli un'azione",
    "Elegí qué debe hacer el Honeypot": "Scegli cosa deve fare Honeypot",
    "Elegí cómo se enviará la bienvenida": "Scegli come verrà inviato il messaggio di benvenuto",
    "Selecciona el rol que se mencionará": "Seleziona il ruolo da menzionare",
    "Selecciona el método CAPTCHA": "Seleziona il metodo CAPTCHA",
    "Código privado": "Codice privato",
    "Operación matemática": "Sfida matematica",
    "Desafío con botones": "Sfida con pulsanti",
    "Seleccioná un canal de texto": "Scegli un canale di testo",
    "Seleccioná una regla": "Scegli una regola",
    "Escribe el ID del canal donde se publicará el sorteo.": "Inserisci l'ID del canale in cui verrà pubblicato il giveaway.",
    "duración en minutos": "durata in minuti",
    "Escribe la duración (1 a 10080 minutos).": "Inserisci la durata (1–10.080 minuti).",
    "Escribe el ID del mensaje del sorteo que querés finalizar.": "Inserisci l'ID del messaggio del giveaway da terminare.",
    "título del embed": "titolo dell'embed",
    "Escribe el título del embed. Puedes usar los mismos placeholders.": "Inserisci il titolo dell'embed. Puoi usare gli stessi segnaposto.",
    "descripción del embed": "descrizione dell'embed",
    "Escribe la descripción del embed. Puedes usar los mismos placeholders.": "Inserisci la descrizione dell'embed. Puoi usare gli stessi segnaposto.",
    "¿Qué mensajes deben activar la reacción?": "Quali messaggi devono attivare la reazione?",
    "Mensajes con imágenes": "Messaggi con immagini",
    "Seleccioná un rol": "Scegli un ruolo",
    "Escribe el ID del mensaje al que se vinculará el emoji.": "Inserisci l'ID del messaggio a cui associare l'emoji.",
    "Escribe el emoji que los miembros deberán reaccionar.": "Inserisci l'emoji a cui i membri dovranno reagire.",
    "Cantidad de mensajes válidos necesarios (1 a 50000). Actual: ": "Numero di messaggi validi richiesti (1–50.000). Attuale: ",
    "ID del rol que se asignará al alcanzar el objetivo.": "ID del ruolo da assegnare al raggiungimento dell'obiettivo.",
    "ID del rol que se retirará al alcanzar el objetivo. Escribe limpiar si no quieres retirar ninguno.": "ID del ruolo da rimuovere al raggiungimento dell'obiettivo. Scrivi clear per non rimuoverne nessuno.",
    "Escribe la duración en minutos (1 a 10080).": "Inserisci la durata in minuti (1–10.080).",
    "Escribe los días de historial al banear (0 a 7). Actual: ": "Inserisci i giorni di cronologia da eliminare al ban (0–7). Attuale: ",
    "Escribe la duración del rol temporal en minutos (1 a 43200).": "Inserisci la durata del ruolo temporaneo in minuti (1–43.200).",
    "Escribe el título del embed (o «limpiar»).": "Inserisci il titolo dell'embed (oppure “clear”).",
    "Escribe la descripción del embed (o «limpiar»).": "Inserisci la descrizione dell'embed (oppure “clear”).",
    "Elegí una regla": "Scegli una regola",
    "Escribe el ID del rol que se entregará.": "Inserisci l'ID del ruolo da assegnare.",
    "Editar campo seleccionado": "Modifica il campo selezionato",
    "Volver al Dashboard": "Torna alla dashboard",
    "Plantilla de embed (opcional)": "Modello embed (facoltativo)",
    "Plantilla guardada seleccionada": "Modello salvato selezionato",
    "Publicar recepción": "Pubblica ricezione",
    "Desactivar recepción": "Disattiva ricezione",
    "Activar recepción": "Attiva ricezione",
    "Editar mensaje y embed": "Modifica messaggio ed embed",
    "Ver alianzas": "Visualizza alleanze",
    "Canal de recepción": "Canale di ricezione",
    "Canal de publicación": "Canale di pubblicazione",
    "Alianzas registradas": "Alleanze registrate",
    "Usa el canal de recepción": "Usa il canale di ricezione",
    "Categoría de tickets": "Categoria ticket",
    "3 · Selecciona una categoría": "3 · Scegli una categoria",
    "🎨 Diseñar panel": "🎨 Progetta il pannello",
    "🎟️ Diseñar ticket": "🎟️ Progetta il ticket",
    "Cuéntanos brevemente tu situación": "Descrivi brevemente la tua situazione",
    "Explica qué necesitas y añade los detalles importantes...": "Spiega di cosa hai bisogno e aggiungi i dettagli importanti…",
    "Ajustar límites": "Regola i limiti",
    "máximo de menciones": "numero massimo di menzioni",
    "Escribe el máximo de menciones permitido (1 a 20). Actual: ": "Inserisci il numero massimo di menzioni consentite (1–20). Attuale: ",
    "Escribe la ventana de detección de spam en segundos (3 a 30). Actual: ": "Inserisci la finestra di rilevamento spam in secondi (3–30). Attuale: ",
    "Escribe cuántas entradas activan la alerta anti-raid (3 a 30). Actual: ": "Inserisci il numero di ingressi che attiva l'allerta anti-raid (3–30). Attuale: ",
    "Escribe la duración del timeout en minutos (1 a 40320).": "Inserisci la durata del timeout in minuti (1–40.320).",
    "Escribe los días de mensajes que se borrarán (0 a 7).": "Inserisci i giorni di messaggi da eliminare (0–7).",
    "Escribe el nuevo apodo (máximo 32 caracteres).": "Inserisci il nuovo soprannome (massimo 32 caratteri).",
    "Cambiar número inicial": "Modifica numero iniziale",
    "Escribe el dato que contará: members, humans, bots, bans o role.": "Inserisci il dato da contare: members, humans, bots, bans o role.",
    "ID de categoría": "ID categoria",
    "Escribe el ID de la categoría (o «limpiar» para no usar una).": "Inserisci l'ID della categoria (oppure “clear” per non usarne una).",
    "número inicial": "numero iniziale",
    "Escribe el número inicial del juego de conteo (1 a 1.000.000).": "Inserisci il numero iniziale del gioco di conteggio (1–1.000.000).",
    "Elegí el módulo que querés configurar": "Scegli il modulo da configurare",
    "Elegí el canal de mensajes anónimos": "Scegli il canale dei messaggi anonimi",
    "Añadir regla": "Aggiungi regola",
    "Seleccioná una regla para eliminar": "Scegli una regola da eliminare",
    "2 · Canal donde se expondrán": "2 · Canale in cui verranno mostrati",
    "Elegí hasta 5 autoroles": "Scegli fino a 5 ruoli autoassegnabili",
    "Elegí hasta 5 permroles": "Scegli fino a 5 ruoli permanenti",
    "Escribe el mensaje exacto que activará la respuesta automática.": "Inserisci il messaggio esatto che attiverà la risposta automatica.",
    "Escribe la respuesta que Bixie publicará. Puedes incluir menciones.": "Inserisci la risposta che Bixie pubblicherà. Puoi includere menzioni.",
    "Mensajes anónimos": "Messaggi anonimi",
    "Respuestas automáticas": "Risposte automatiche",
    "Canal de mensajes anónimos": "Canale dei messaggi anonimi",
    "Canal donde se publicarán los mensajes anónimos": "Canale in cui verranno pubblicati i messaggi anonimi",
    "Galería superficial": "Galleria superficiale",
    "Núcleo antiguo": "Nucleo antico",
    "Río de los Sauces": "Fiume dei Salici",
    "1 · Cambiar sección del dashboard": "1 · Cambia sezione della dashboard"
  }
};
const DASHBOARD_EXTRA_TRANSLATIONS={
  "Verificación de Bixie": [
    "Bixie verification",
    "Bixie認証",
    "Bixie 验证",
    "Verifica Bixie"
  ],
  "Título del embed": [
    "Embed title",
    "埋め込みタイトル",
    "嵌入标题",
    "Titolo dell'embed"
  ],
  "Descripción": [
    "Description",
    "説明",
    "描述",
    "Descrizione"
  ],
  "Canal donde se publicará el evento": [
    "Channel where the event will be posted",
    "イベントの投稿先チャンネル",
    "活动发布频道",
    "Canale in cui verrà pubblicato l'evento"
  ],
  "Rol que se mencionará (opcional)": [
    "Role to mention (optional)",
    "メンションするロール（任意）",
    "要提及的身份组（可选）",
    "Ruolo da menzionare (facoltativo)"
  ],
  "Selecciona qué parte del mensaje quieres editar": [
    "Choose which part of the message to edit",
    "編集するメッセージの部分を選択",
    "选择要编辑的消息部分",
    "Scegli quale parte del messaggio modificare"
  ],
  "Seleccionar canal donde se publicarán": [
    "Select the channel where posts will be published",
    "投稿先チャンネルを選択",
    "选择发布频道",
    "Seleziona il canale in cui pubblicare"
  ],
  "Selecciona una categoría": [
    "Choose a category",
    "カテゴリーを選択",
    "选择类别",
    "Scegli una categoria"
  ],
  "Economía": [
    "Economy",
    "経済",
    "经济",
    "Economia"
  ],
  "Español (Latinoamérica)": [
    "Spanish (Latin America)",
    "スペイン語（ラテンアメリカ）",
    "西班牙语（拉丁美洲）",
    "Spagnolo (America Latina)"
  ],
  "Qué quieres configurar": [
    "What would you like to configure?",
    "何を設定しますか？",
    "要配置什么？",
    "Che cosa vuoi configurare?"
  ],
  "4 · Rol que recibirá el aviso": [
    "4 · Role to receive the notice",
    "4 · 通知を受け取るロール",
    "4 · 接收通知的身份组",
    "4 · Ruolo che riceverà l'avviso"
  ],
  "Editar recordatorio automático": [
    "Edit automatic reminder",
    "自動リマインダーを編集",
    "编辑自动提醒",
    "Modifica promemoria automatico"
  ],
  "2 · Configurar economía": [
    "2 · Configure economy",
    "2 · 経済を設定",
    "2 · 配置经济功能",
    "2 · Configura economia"
  ],
  "CAPTCHA y verificación": [
    "CAPTCHA and verification",
    "CAPTCHAと認証",
    "CAPTCHA 与验证",
    "CAPTCHA e verifica"
  ],
  "Roles automáticos": [
    "Automatic roles",
    "自動ロール",
    "自动身份组",
    "Ruoli automatici"
  ],
  "Método, vigencia e intentos": [
    "Method, validity and attempts",
    "方法、有効期間、試行回数",
    "方式、有效期和尝试次数",
    "Metodo, validità e tentativi"
  ],
  "Canal de verificación": [
    "Verification channel",
    "認証チャンネル",
    "验证频道",
    "Canale di verifica"
  ],
  "Duración del rol temporal": [
    "Temporary role duration",
    "一時ロールの期間",
    "临时身份组时长",
    "Durata del ruolo temporaneo"
  ],
  "Acción del Honeypot": [
    "Honeypot action",
    "Honeypotのアクション",
    "Honeypot 操作",
    "Azione Honeypot"
  ],
  "Roles por reacción": [
    "Reaction roles",
    "リアクションロール",
    "反应身份组",
    "Ruoli tramite reazioni"
  ],
  "Centro de seguridad y moderación": [
    "Security and moderation centre",
    "セキュリティとモデレーションセンター",
    "安全与管理中心",
    "Centro sicurezza e moderazione"
  ],
  "Selecciona qué parte quieres configurar": [
    "Choose which section to configure",
    "設定する項目を選択",
    "选择要配置的部分",
    "Scegli la sezione da configurare"
  ],
  "Abrir centro de seguridad y moderación": [
    "Open security and moderation centre",
    "セキュリティとモデレーションセンターを開く",
    "打开安全与管理中心",
    "Apri il centro sicurezza e moderazione"
  ],
  "Selecciona una acción": [
    "Choose an action",
    "操作を選択",
    "选择操作",
    "Scegli un'azione"
  ],
  "Elegí qué debe hacer el Honeypot": [
    "Choose what the Honeypot should do",
    "Honeypotの動作を選択",
    "选择 Honeypot 应执行的操作",
    "Scegli cosa deve fare Honeypot"
  ],
  "Elegí cómo se enviará la bienvenida": [
    "Choose how the welcome message will be sent",
    "ウェルカムメッセージの送信方法を選択",
    "选择欢迎消息的发送方式",
    "Scegli come verrà inviato il messaggio di benvenuto"
  ],
  "Pública": [
    "Public",
    "公開",
    "公开",
    "Pubblica"
  ],
  "Selecciona el rol que se mencionará": [
    "Choose the role to mention",
    "メンションするロールを選択",
    "选择要提及的身份组",
    "Seleziona il ruolo da menzionare"
  ],
  "Selecciona el método CAPTCHA": [
    "Choose the CAPTCHA method",
    "CAPTCHA方式を選択",
    "选择 CAPTCHA 方法",
    "Seleziona il metodo CAPTCHA"
  ],
  "Código privado": [
    "Private code",
    "プライベートコード",
    "私密代码",
    "Codice privato"
  ],
  "Operación matemática": [
    "Math challenge",
    "計算チャレンジ",
    "数学挑战",
    "Sfida matematica"
  ],
  "Desafío con botones": [
    "Button challenge",
    "ボタンチャレンジ",
    "按钮挑战",
    "Sfida con pulsanti"
  ],
  "5 · Elegí el rol": [
    "5 · Choose the role",
    "5 · ロールを選択",
    "5 · 选择身份组",
    "5 · Scegli il ruolo"
  ],
  "Editar duración": [
    "Edit duration",
    "期間を編集",
    "编辑时长",
    "Modifica durata"
  ],
  "🛡️ AutoMod de Discord · Acción detectada": [
    "🛡️ Discord AutoMod · Action detected",
    "🛡️ Discord AutoMod · アクションを検出",
    "🛡️ Discord AutoMod · 检测到操作",
    "🛡️ Discord AutoMod · Azione rilevata"
  ],
  "🚀 ¡Bump confirmado!": [
    "🚀 Bump confirmed!",
    "🚀 Bumpを確認しました！",
    "🚀 已确认 bump！",
    "🚀 Bump confermato!"
  ],
  "🔐 Verificación de Bixie": [
    "🔐 Bixie verification",
    "🔐 Bixie認証",
    "🔐 Bixie 验证",
    "🔐 Verifica Bixie"
  ],
  "Bixie · Roles por reacción": [
    "Bixie · Roles por reacción",
    "Bixie · リアクションロール",
    "Bixie · 反应身份组",
    "Bixie · Ruoli tramite reazioni"
  ],
  "Seleccioná qué querés hacer": [
    "Choose what you want to do",
    "実行する操作を選択",
    "选择要执行的操作",
    "Scegli cosa vuoi fare"
  ],
  "Seleccioná una acción": [
    "Choose an action",
    "操作を選択",
    "选择操作",
    "Scegli un'azione"
  ],
  "Seleccioná un canal de texto": [
    "Choose a text channel",
    "テキストチャンネルを選択",
    "选择文字频道",
    "Scegli un canale di testo"
  ],
  "Seleccioná una regla": [
    "Choose a rule",
    "ルールを選択",
    "选择规则",
    "Scegli una regola"
  ],
  "Escribe el ID del canal donde se publicará el sorteo.": [
    "Enter the ID of the channel where the giveaway will be posted.",
    "抽選を投稿するチャンネルIDを入力",
    "输入发布抽奖的频道 ID。",
    "Inserisci l'ID del canale in cui verrà pubblicato il giveaway."
  ],
  "duración en minutos": [
    "duration in minutes",
    "分単位の期間",
    "持续时间（分钟）",
    "durata in minuti"
  ],
  "Escribe la duración (1 a 10080 minutos).": [
    "Enter the duration (1–10,080 minutes).",
    "期間を入力（1～10,080分）",
    "输入时长（1–10,080 分钟）。",
    "Inserisci la durata (1–10.080 minuti)."
  ],
  "Escribe el ID del mensaje del sorteo que querés finalizar.": [
    "Enter the ID of the giveaway message you want to end.",
    "終了する抽選メッセージのIDを入力",
    "输入要结束的抽奖消息 ID。",
    "Inserisci l'ID del messaggio del giveaway da terminare."
  ],
  "Escribe el mensaje que se publicará al recibir una plantilla. Placeholders: {alliance}, {allianceName}, {allianceLink}, {allianceInvite}, {allianceDescription}, {allianceWebsite}, {allianceCategory}, {allianceLanguage}, {allianceTags}, {allianceOwner}, {allianceOwnerName}, {allianceOwnerId}, {allianceMembers}, {allianceMemberCount}, {allianceRole}, {allianceSubmittedBy}, {allianceServerId}, {allianceServerName}, {allianceChannel}, {allianceStatus}, {allianceCreatedAt}, {allianceDate}.": [
    "Enter the message to post when a template is received. Placeholders: {alliance}, {allianceName}, {allianceLink}, {allianceInvite}, {allianceDescription}, {allianceWebsite}, {allianceCategory}, {allianceLanguage}, {allianceTags}, {allianceOwner}, {allianceOwnerName}, {allianceOwnerId}, {allianceMembers}, {allianceMemberCount}, {allianceRole}, {allianceSubmittedBy}, {allianceServerId}, {allianceServerName}, {allianceChannel}, {allianceStatus}, {allianceCreatedAt}, {allianceDate}.",
    "テンプレート受信時に投稿するメッセージを入力してください。プレースホルダー：{alliance}、{allianceName}、{allianceLink}、{allianceInvite}、{allianceDescription}、{allianceWebsite}、{allianceCategory}、{allianceLanguage}、{allianceTags}、{allianceOwner}、{allianceOwnerName}、{allianceOwnerId}、{allianceMembers}、{allianceMemberCount}、{allianceRole}、{allianceSubmittedBy}、{allianceServerId}、{allianceServerName}、{allianceChannel}、{allianceStatus}、{allianceCreatedAt}、{allianceDate}。",
    "Inserisci il messaggio da pubblicare quando viene ricevuto un modello. Segnaposto: {alliance}, {allianceName}, {allianceLink}, {allianceInvite}, {allianceDescription}, {allianceWebsite}, {allianceCategory}, {allianceLanguage}, {allianceTags}, {allianceOwner}, {allianceOwnerName}, {allianceOwnerId}, {allianceMembers}, {allianceMemberCount}, {allianceRole}, {allianceSubmittedBy}, {allianceServerId}, {allianceServerName}, {allianceChannel}, {allianceStatus}, {allianceCreatedAt}, {allianceDate}."
  ],
  "título del embed": [
    "embed title",
    "埋め込みタイトル",
    "嵌入标题",
    "titolo dell'embed"
  ],
  "Escribe el título del embed. Puedes usar los mismos placeholders.": [
    "Enter the embed title. The same placeholders are supported.",
    "埋め込みタイトルを入力してください。同じプレースホルダーが使えます。",
    "输入嵌入标题。支持相同的占位符。",
    "Inserisci il titolo dell'embed. Sono supportati gli stessi segnaposto."
  ],
  "descripción del embed": [
    "embed description",
    "埋め込み説明",
    "嵌入描述",
    "descrizione dell'embed"
  ],
  "Escribe la descripción del embed. Puedes usar los mismos placeholders.": [
    "Enter the embed description. The same placeholders are supported.",
    "埋め込み説明を入力してください。同じプレースホルダーが使えます。",
    "输入嵌入描述。支持相同的占位符。",
    "Inserisci la descrizione dell'embed. Sono supportati gli stessi segnaposto."
  ],
  "¿Qué mensajes deben activar la reacción?": [
    "Which messages should trigger the reaction?",
    "どのメッセージでリアクションしますか？",
    "哪些消息会触发回应？",
    "Quali messaggi devono attivare la reazione?"
  ],
  "Mensajes con imágenes": [
    "Messages with images",
    "画像付きメッセージ",
    "包含图片的消息",
    "Messaggi con immagini"
  ],
  "Seleccioná un rol": [
    "Choose a role",
    "ロールを選択",
    "选择身份组",
    "Scegli un ruolo"
  ],
  "Escribe el ID del mensaje al que se vinculará el emoji.": [
    "Enter the ID of the message to link the emoji to.",
    "絵文字を紐付けるメッセージIDを入力してください。",
    "输入要关联表情的消息 ID。",
    "Inserisci l'ID del messaggio a cui associare l'emoji."
  ],
  "Escribe el emoji que los miembros deberán reaccionar.": [
    "Enter the emoji members must react with.",
    "メンバーがリアクションする絵文字を入力してください。",
    "输入成员需要回应的表情。",
    "Inserisci l'emoji a cui i membri dovranno reagire."
  ],
  "Cantidad de mensajes válidos necesarios (1 a 50000). Actual: ": [
    "Number of valid messages required (1–50,000). Current: ",
    "必要な有効メッセージ数（1～50,000）。現在：",
    "所需有效消息数量（1–50,000）。当前：",
    "Numero di messaggi validi richiesti (1–50.000). Attuale: "
  ],
  "ID del rol que se asignará al alcanzar el objetivo.": [
    "ID of the role to assign when the goal is reached.",
    "目標達成時に付与するロールID",
    "达到目标时分配的身份组 ID。",
    "ID del ruolo da assegnare al raggiungimento dell'obiettivo."
  ],
  "ID del rol que se retirará al alcanzar el objetivo. Escribe limpiar si no quieres retirar ninguno.": [
    "ID of the role to remove when the goal is reached. Type clear to remove none.",
    "目標達成時に削除するロールID。削除しない場合はclearと入力してください。",
    "达到目标时移除的身份组 ID。如不移除，请输入 clear。",
    "ID del ruolo da rimuovere al raggiungimento dell'obiettivo. Scrivi clear per non rimuoverne nessuno."
  ],
  "duración": [
    "duration",
    "期間",
    "时长",
    "durata"
  ],
  "Escribe la duración en minutos (1 a 10080).": [
    "Enter the duration in minutes (1–10,080).",
    "期間を分で入力してください（1～10,080）。",
    "输入时长（分钟）（1–10,080）。",
    "Inserisci la durata in minuti (1–10.080)."
  ],
  "días": [
    "days",
    "日数",
    "天数",
    "giorni"
  ],
  "Escribe los días de historial al banear (0 a 7). Actual: ": [
    "Enter the number of message history days to delete when banning (0–7). Current: ",
    "BAN時に削除するメッセージ履歴の日数（0～7）。現在：",
    "封禁时删除的消息历史天数（0–7）。当前：",
    "Inserisci i giorni di cronologia da eliminare al ban (0–7). Attuale: "
  ],
  "Escribe la duración del rol temporal en minutos (1 a 43200).": [
    "Enter the temporary role duration in minutes (1–43,200).",
    "一時ロールの期間を分で入力してください（1～43,200）。",
    "输入临时身份组时长（分钟）（1–43,200）。",
    "Inserisci la durata del ruolo temporaneo in minuti (1–43.200)."
  ],
  "título": [
    "title",
    "タイトル",
    "标题",
    "titolo"
  ],
  "Escribe el título del embed (o «limpiar»).": [
    "Enter the embed title (or “clear”).",
    "埋め込みタイトルを入力してください（または「clear」）。",
    "输入嵌入标题（或“clear”）。",
    "Inserisci il titolo dell'embed (oppure “clear”)."
  ],
  "descripción": [
    "description",
    "説明",
    "描述",
    "descrizione"
  ],
  "Escribe la descripción del embed (o «limpiar»).": [
    "Enter the embed description (or “clear”).",
    "埋め込み説明を入力してください（または「clear」）。",
    "输入嵌入描述（或“clear”）。",
    "Inserisci la descrizione dell'embed (oppure “clear”)."
  ],
  "Bixie · Centro de seguridad y moderación": [
    "Bixie · Security and moderation centre",
    "Bixie · セキュリティとモデレーションセンター",
    "Bixie · 安全与管理中心",
    "Bixie · Centro sicurezza e moderazione"
  ],
  "máximo de menciones": [
    "maximum mentions",
    "最大メンション数",
    "最大提及数量",
    "numero massimo di menzioni"
  ],
  "Escribe el máximo de menciones permitido (1 a 20). Actual: ": [
    "Enter the maximum number of mentions allowed (1–20). Current: ",
    "許可する最大メンション数（1～20）を入力してください。現在：",
    "输入允许的最大提及数量（1–20）。当前：",
    "Inserisci il numero massimo di menzioni consentite (1–20). Attuale: "
  ],
  "Escribe la ventana de detección de spam en segundos (3 a 30). Actual: ": [
    "Enter the spam detection window in seconds (3–30). Current: ",
    "スパム検出時間（3～30秒）を入力してください。現在：",
    "输入垃圾消息检测时间窗口（3–30 秒）。当前：",
    "Inserisci la finestra di rilevamento spam in secondi (3–30). Attuale: "
  ],
  "Escribe cuántas entradas activan la alerta anti-raid (3 a 30). Actual: ": [
    "Enter the number of joins that trigger the anti-raid alert (3–30). Current: ",
    "アンチレイド警告を発動する参加人数（3～30）を入力してください。現在：",
    "输入触发反突袭警报的加入人数（3–30）。当前：",
    "Inserisci il numero di ingressi che attiva l'allerta anti-raid (3–30). Attuale: "
  ],
  "Escribe la duración del timeout en minutos (1 a 40320).": [
    "Enter the timeout duration in minutes (1–40,320).",
    "タイムアウトの期間を分で入力してください（1～40,320）。",
    "输入超时时长（分钟）（1–40,320）。",
    "Inserisci la durata del timeout in minuti (1–40.320)."
  ],
  "Escribe los días de mensajes que se borrarán (0 a 7).": [
    "Enter the number of days of messages to delete (0–7).",
    "削除するメッセージの日数を入力してください（0～7）。",
    "输入要删除消息的天数（0–7）。",
    "Inserisci i giorni di messaggi da eliminare (0–7)."
  ],
  "Escribe el nuevo apodo (máximo 32 caracteres).": [
    "Enter the new nickname (up to 32 characters).",
    "新しいニックネームを入力してください（最大32文字）。",
    "输入新昵称（最多 32 个字符）。",
    "Inserisci il nuovo soprannome (massimo 32 caratteri)."
  ],
  "Cambiar número inicial": [
    "Change starting number",
    "開始番号を変更",
    "更改起始数字",
    "Modifica numero iniziale"
  ],
  "Escribe el dato que contará: members, humans, bots, bans o role.": [
    "Enter the data to count: members, humans, bots, bans or role.",
    "カウントするデータを入力してください：members、humans、bots、bans、role。",
    "输入要统计的数据：members、humans、bots、bans 或 role。",
    "Inserisci il dato da contare: members, humans, bots, bans o role."
  ],
  "ID de categoría": [
    "Category ID",
    "カテゴリーID",
    "类别 ID",
    "ID categoria"
  ],
  "Escribe el ID de la categoría (o «limpiar» para no usar una).": [
    "Enter the category ID (or “clear” to use none).",
    "カテゴリーIDを入力してください（使用しない場合は「clear」）。",
    "输入类别 ID（或输入“clear”表示不使用）。",
    "Inserisci l'ID della categoria (oppure “clear” per non usarne una)."
  ],
  "número inicial": [
    "starting number",
    "開始番号",
    "起始数字",
    "numero iniziale"
  ],
  "Escribe el número inicial del juego de conteo (1 a 1.000.000).": [
    "Enter the starting number for the counting game (1–1,000,000).",
    "カウントゲームの開始番号を入力してください（1～1,000,000）。",
    "输入计数游戏的起始数字（1–1,000,000）。",
    "Inserisci il numero iniziale del gioco di conteggio (1–1.000.000)."
  ],
  "🎟️ Bixie • Configuración de tickets": [
    "🎟️ Bixie · Ticket settings",
    "🎟️ Bixie · チケット設定",
    "🎟️ Bixie · 工单设置",
    "🎟️ Bixie · Impostazioni ticket"
  ],
  "Categoría de tickets": [
    "Ticket category",
    "チケットカテゴリー",
    "工单类别",
    "Categoria ticket"
  ],
  "3 · Selecciona una categoría": [
    "3 · Choose a category",
    "3 · カテゴリーを選択",
    "3 · 选择类别",
    "3 · Scegli una categoria"
  ],
  "🎨 Diseñar panel": [
    "🎨 Design the panel",
    "🎨 パネルをデザイン",
    "🎨 设计面板",
    "🎨 Progetta il pannello"
  ],
  "🎟️ Diseñar ticket": [
    "🎟️ Design the ticket",
    "🎟️ チケットをデザイン",
    "🎟️ 设计工单",
    "🎟️ Progetta il ticket"
  ],
  "Escribe una descripción breve. Actual: ": [
    "Enter a brief description. Current: ",
    "簡単な説明を入力してください。現在：",
    "输入简短描述。当前：",
    "Inserisci una breve descrizione. Attuale: "
  ],
  "Escribe el título del embed (o «limpiar»). Actual: ": [
    "Enter the embed title (or “clear”). Current: ",
    "埋め込みタイトルを入力してください（または「clear」）。現在：",
    "输入嵌入标题（或“clear”）。当前：",
    "Inserisci il titolo dell'embed (oppure “clear”). Attuale: "
  ],
  "Escribe la descripción del embed (o «limpiar»). Actual: ": [
    "Enter the embed description (or “clear”). Current: ",
    "埋め込み説明を入力してください（または「clear」）。現在：",
    "输入嵌入描述（或“clear”）。当前：",
    "Inserisci la descrizione dell'embed (oppure “clear”). Attuale: "
  ],
  "Cuéntanos brevemente tu situación": [
    "Briefly describe your situation",
    "状況を簡単に説明してください",
    "请简要说明你的情况",
    "Descrivi brevemente la tua situazione"
  ],
  "Explica qué necesitas y añade los detalles importantes...": [
    "Explain what you need and add any important details…",
    "必要なことと重要な詳細を記入してください…",
    "说明你的需求并补充重要细节…",
    "Spiega di cosa hai bisogno e aggiungi i dettagli importanti…"
  ],
  "⭐ Valoración de ticket": [
    "⭐ Ticket rating",
    "⭐ チケット評価",
    "⭐ 工单评价",
    "⭐ Valutazione ticket"
  ],
  "Escribe el título del formulario. Actual: ": [
    "Enter the form title. Current: ",
    "フォームのタイトルを入力してください。現在：",
    "输入表单标题。当前：",
    "Inserisci il titolo del modulo. Attuale: "
  ],
  "Escribe la descripción del formulario.": [
    "Enter the form description.",
    "フォームの説明を入力してください。",
    "输入表单描述。",
    "Inserisci la descrizione del modulo."
  ],
  "Corazón del servidor": [
    "Heart of the server",
    "サーバーの中心",
    "服务器核心",
    "Cuore del server"
  ],
  "Escribe el mensaje que se publicará cuando alguien entre mediante una invitación.": [
    "Enter the message to post when someone joins through an invite.",
    "招待リンクから参加した人に投稿するメッセージを入力してください。",
    "输入有人通过邀请加入时要发布的消息。",
    "Inserisci il messaggio da pubblicare quando qualcuno entra tramite un invito."
  ],
  "Escribe el mensaje que se publicará cuando alguien salga del servidor.": [
    "Enter the message to post when someone leaves the server.",
    "サーバーから退出した人に投稿するメッセージを入力してください。",
    "输入有人离开服务器时要发布的消息。",
    "Inserisci il messaggio da pubblicare quando qualcuno lascia il server."
  ],
  "Mensajes anónimos": [
    "Anonymous messages",
    "匿名メッセージ",
    "匿名消息",
    "Messaggi anonimi"
  ],
  "Respuestas automáticas": [
    "Automatic replies",
    "自動返信",
    "自动回复",
    "Risposte automatiche"
  ],
  "Elegí el módulo que querés configurar": [
    "Choose the module to configure",
    "設定するモジュールを選択",
    "选择要配置的模块",
    "Scegli il modulo da configurare"
  ],
  "Elegí el canal de mensajes anónimos": [
    "Choose the anonymous messages channel",
    "匿名メッセージ用チャンネルを選択",
    "选择匿名消息频道",
    "Scegli il canale dei messaggi anonimi"
  ],
  "Añadir regla": [
    "Add rule",
    "ルールを追加",
    "添加规则",
    "Aggiungi regola"
  ],
  "Seleccioná una regla para eliminar": [
    "Choose a rule to delete",
    "削除するルールを選択",
    "选择要删除的规则",
    "Scegli una regola da eliminare"
  ],
  "2 · Canal donde se expondrán": [
    "2 · Channel where they will be displayed",
    "2 · 表示するチャンネル",
    "2 · 展示频道",
    "2 · Canale in cui verranno mostrati"
  ],
  "Elegí hasta 5 autoroles": [
    "Choose up to 5 self-assignable roles",
    "セルフロールを最大5つ選択",
    "最多选择 5 个自助身份组",
    "Scegli fino a 5 ruoli autoassegnabili"
  ],
  "Elegí hasta 5 permroles": [
    "Choose up to 5 persistent roles",
    "永続ロールを最大5つ選択",
    "最多选择 5 个持久身份组",
    "Scegli fino a 5 ruoli permanenti"
  ],
  "Escribe el mensaje exacto que activará la respuesta automática.": [
    "Enter the exact message that will trigger the automatic reply.",
    "自動返信を起動する正確なメッセージを入力してください。",
    "输入触发自动回复的准确消息。",
    "Inserisci il messaggio esatto che attiverà la risposta automatica."
  ],
  "Escribe la respuesta que Bixie publicará. Puedes incluir menciones.": [
    "Enter the reply Bixie will post. Mentions are supported.",
    "Bixieが投稿する返信を入力してください。メンションを含められます。",
    "输入 Bixie 将发布的回复。可以包含提及。",
    "Inserisci la risposta che Bixie pubblicherà. Puoi includere menzioni."
  ]
};
for(const [source,translations] of Object.entries(DASHBOARD_EXTRA_TRANSLATIONS)){
 DASHBOARD_LOCALE_TEXT["en-GB"][source]=translations[0];
 DASHBOARD_LOCALE_TEXT["ja-JP"][source]=translations[1];
 DASHBOARD_LOCALE_TEXT["zh-CN"][source]=translations[2];
 DASHBOARD_LOCALE_TEXT["it-IT"][source]=translations[3];
}
const DASHBOARD_EXTRA_TRANSLATIONS_2={
  "Selecciona la regla por canal y tipo de mensaje.": [
    "Choose the rule by channel and message type.",
    "Selecciona la regla por canal y tipo de mensaje.",
    "チャンネルとメッセージの種類でルールを選択します。",
    "按频道和消息类型选择规则。",
    "Seleziona la regola per canale e tipo di messaggio."
  ],
  "Configura el sistema de tickets desde este panel. Los cambios se guardan por servidor.": [
    "Configure the ticket system from this panel. Changes are saved per server.",
    "Configura el sistema de tickets desde este panel. Los cambios se guardan por servidor.",
    "このパネルからチケットシステムを設定します。変更はサーバーごとに保存されます。",
    "在此面板配置工单系统。更改会按服务器保存。",
    "Configura il sistema di ticket da questo pannello. Le modifiche vengono salvate per server."
  ],
  "Usá los botones para completar tu embed.": [
    "Use the buttons to complete your embed.",
    "Usá los botones para completar tu embed.",
    "ボタンを使って埋め込みを完成させます。",
    "使用按钮完成嵌入内容。",
    "Usa i pulsanti per completare il tuo embed."
  ],
  "Podés usar estas variables en mensajes automáticos y textos compatibles. Bixie las reemplaza al enviar el mensaje.": [
    "You can use these variables in automatic messages and supported text. Bixie replaces them when the message is sent.",
    "Podés usar estas variables en mensajes automáticos y textos compatibles. Bixie las reemplaza al enviar el mensaje.",
    "自動メッセージや対応するテキストでこれらの変数を使用できます。送信時にBixieが置き換えます。",
    "你可以在自动消息和支持的文本中使用这些变量。Bixie 会在发送消息时替换它们。",
    "Puoi usare queste variabili nei messaggi automatici e nei testi supportati. Bixie le sostituisce quando invia il messaggio."
  ]
};
for(const [source,translations] of Object.entries(DASHBOARD_EXTRA_TRANSLATIONS_2)){
 DASHBOARD_LOCALE_TEXT["en-GB"][source]=translations[0];
 DASHBOARD_LOCALE_TEXT["ja-JP"][source]=translations[1];
 DASHBOARD_LOCALE_TEXT["zh-CN"][source]=translations[2];
 DASHBOARD_LOCALE_TEXT["it-IT"][source]=translations[3];
}
const DASHBOARD_EXTRA_TRANSLATIONS_3={
  "Funciones disponibles": [
    "Available features",
    "利用可能な機能",
    "可用功能",
    "Funzioni disponibili"
  ],
  "Administrar disponibilidad de este comando": [
    "Manage this command's availability",
    "このコマンドの利用可否を管理",
    "管理此命令的可用性",
    "Gestisci la disponibilità di questo comando"
  ],
  "Abrir esta función desde el panel": [
    "Open this feature from the dashboard",
    "ダッシュボードからこの機能を開く",
    "从控制面板打开此功能",
    "Apri questa funzione dalla dashboard"
  ],
  "Desactivar anuncios de nivel": [
    "Disable rank announcements",
    "ランクアップ通知を無効化",
    "禁用等级公告",
    "Disattiva gli annunci di livello"
  ],
  "Añadir rol de recompensa": [
    "Add reward role",
    "報酬ロールを追加",
    "添加奖励身份组",
    "Aggiungi ruolo ricompensa"
  ],
  "Eliminar rol de recompensa": [
    "Remove reward role",
    "報酬ロールを削除",
    "移除奖励身份组",
    "Rimuovi ruolo ricompensa"
  ],
  "Desactivar multiplicador de XP": [
    "Disable XP multiplier",
    "XP倍率を無効化",
    "禁用 XP 倍率",
    "Disattiva moltiplicatore XP"
  ],
  "Importar niveles anteriores": [
    "Import previous levels",
    "以前のレベルをインポート",
    "导入之前的等级",
    "Importa i livelli precedenti"
  ],
  "Sistema de alianzas": [
    "Alliance system",
    "提携システム",
    "联盟系统",
    "Sistema di alleanze"
  ],
  "Autorreacciones": [
    "Auto-reactions",
    "自動リアクション",
    "自动回应",
    "Reazioni automatiche"
  ],
  "Placeholders": [
    "Placeholders",
    "プレースホルダー",
    "占位符",
    "Segnaposto"
  ]
};
for(const [source,translations] of Object.entries(DASHBOARD_EXTRA_TRANSLATIONS_3)){
 DASHBOARD_LOCALE_TEXT["en-GB"][source]=translations[0];
 DASHBOARD_LOCALE_TEXT["ja-JP"][source]=translations[1];
 DASHBOARD_LOCALE_TEXT["zh-CN"][source]=translations[2];
 DASHBOARD_LOCALE_TEXT["it-IT"][source]=translations[3];
}
const DASHBOARD_EXTRA_TRANSLATIONS_4={
  "Panel principal y accesos básicos": [
    "Main dashboard and quick access",
    "メインダッシュボードとクイックアクセス",
    "主控制面板和快捷入口",
    "Dashboard principale e accesso rapido"
  ],
  "Bienvenidas, formularios e invitaciones": [
    "Welcome messages, forms and invites",
    "ウェルカムメッセージ、フォーム、招待",
    "欢迎消息、表单和邀请",
    "Messaggi di benvenuto, moduli e inviti"
  ],
  "CAPTCHA, Honeypot, roles automáticos y AutoMod": [
    "CAPTCHA, Honeypot, automatic roles and AutoMod",
    "CAPTCHA、Honeypot、自動ロール、AutoMod",
    "CAPTCHA、Honeypot、自动身份组和 AutoMod",
    "CAPTCHA, Honeypot, ruoli automatici e AutoMod"
  ],
  "XP, rangos y recompensas": [
    "XP, ranks and rewards",
    "XP、ランク、報酬",
    "XP、等级和奖励",
    "XP, livelli e ricompense"
  ],
  "Registro, ficha pública y bumps": [
    "Listing, public profile and bumps",
    "掲載、公開プロフィール、bump",
    "登记、公开资料与 bump",
    "Registrazione, profilo pubblico e bump"
  ],
  "Autorreacciones y utilidades": [
    "Auto-reactions and utilities",
    "自動リアクションとユーティリティ",
    "自动回应和实用工具",
    "Reazioni automatiche e utilità"
  ],
  "Atención y solicitudes de miembros": [
    "Member support and applications",
    "メンバーサポートと申請",
    "成员支持与申请",
    "Assistenza e richieste dei membri"
  ],
  "Monedas, tienda y actividades": [
    "Coins, shop and activities",
    "コイン、ショップ、アクティビティ",
    "金币、商店和活动",
    "Monete, negozio e attività"
  ],
  "Selecciona una función para configurarla desde este panel. Los ajustes se guardan por servidor y las respuestas de administración son privadas.": [
    "Choose a feature to configure from this dashboard. Settings are saved per server and administrative responses are private.",
    "このダッシュボードで設定する機能を選択してください。設定はサーバーごとに保存され、管理者への応答は非公開です。",
    "选择要在此控制面板中配置的功能。设置按服务器保存，管理响应为私密内容。",
    "Scegli una funzione da configurare da questa dashboard. Le impostazioni vengono salvate per server e le risposte amministrative sono private."
  ],
  "Configura canales, roles, nombres, embeds y tipos de solicitud desde este panel.": [
    "Configure channels, roles, names, embeds and request types from this dashboard.",
    "このダッシュボードからチャンネル、ロール、名前、埋め込み、申請タイプを設定します。",
    "从此控制面板配置频道、身份组、名称、嵌入内容和请求类型。",
    "Configura canali, ruoli, nomi, embed e tipi di richiesta da questa dashboard."
  ],
  "Configura el canal de anuncios y la disponibilidad del mercado nocturno.": [
    "Configure the announcement channel and the availability of the night market.",
    "告知チャンネルとナイトマーケットの利用可否を設定します。",
    "配置公告频道和夜市的开放状态。",
    "Configura il canale degli annunci e la disponibilità del mercato notturno."
  ],
  "Funciones disponibles": [
    "Available features",
    "利用可能な機能",
    "可用功能",
    "Funzioni disponibili"
  ],
  "Todo, imágenes o archivos": [
    "All messages, images or files",
    "すべて、画像、またはファイル",
    "全部消息、图片或文件",
    "Tutti i messaggi, immagini o file"
  ],
  "Quitar una regla guardada": [
    "Remove a saved rule",
    "保存済みルールを削除",
    "移除已保存规则",
    "Rimuovi una regola salvata"
  ],
  "Consultar las reglas activas": [
    "View active rules",
    "有効なルールを表示",
    "查看启用的规则",
    "Visualizza le regole attive"
  ],
  "Vincular canal, mensaje, emoji y rol": [
    "Link a channel, message, emoji and role",
    "チャンネル、メッセージ、絵文字、ロールを紐付け",
    "关联频道、消息、表情和身份组",
    "Collega canale, messaggio, emoji e ruolo"
  ],
  "Quitar una regla existente": [
    "Remove an existing rule",
    "既存のルールを削除",
    "移除现有规则",
    "Rimuovi una regola esistente"
  ],
  "Consultar las reglas configuradas": [
    "View configured rules",
    "設定済みのルールを表示",
    "查看已配置的规则",
    "Visualizza le regole configurate"
  ],
  "Banear directamente": [
    "Ban immediately",
    "すぐにBANする",
    "立即封禁",
    "Banna immediatamente"
  ],
  "Solo eliminar el mensaje": [
    "Delete the message only",
    "メッセージのみ削除",
    "仅删除消息",
    "Elimina solo il messaggio"
  ],
  "Solo en el canal del servidor": [
    "In the server channel only",
    "サーバーチャンネルのみ",
    "仅在服务器频道中",
    "Solo nel canale del server"
  ],
  "Solo por mensaje directo": [
    "By direct message only",
    "ダイレクトメッセージのみ",
    "仅通过私信",
    "Solo tramite messaggio diretto"
  ],
  "En el canal y por mensaje directo": [
    "In the channel and by direct message",
    "チャンネルとダイレクトメッセージ",
    "频道和私信",
    "Nel canale e tramite messaggio diretto"
  ],
  "Configurar premio, canal, duración y ganadores": [
    "Configure prize, channel, duration and winners",
    "賞品、チャンネル、期間、当選者を設定",
    "配置奖品、频道、时长和获奖人数",
    "Configura premio, canale, durata e vincitori"
  ],
  "Cerrar un sorteo activo por ID de mensaje": [
    "End an active giveaway by message ID",
    "メッセージIDで開催中の抽選を終了",
    "通过消息 ID 结束进行中的抽奖",
    "Termina un giveaway attivo tramite ID del messaggio"
  ],
  "Aviso por inactividad y rol de notificación": [
    "Inactivity notice and notification role",
    "非アクティブ通知と通知ロール",
    "不活跃提醒和通知身份组",
    "Avviso di inattività e ruolo di notifica"
  ],
  "Cambiar el prefijo de los comandos de usuario": [
    "Change the user command prefix",
    "ユーザーコマンドのプレフィックスを変更",
    "更改用户命令前缀",
    "Cambia il prefisso dei comandi utente"
  ],
  "Este comando es esencial y no se puede desactivar.": [
    "This command is essential and cannot be disabled.",
    "このコマンドは必須のため無効にできません。",
    "此命令为必需命令，无法停用。",
    "Questo comando è essenziale e non può essere disattivato."
  ]
};
for(const [source,translations] of Object.entries(DASHBOARD_EXTRA_TRANSLATIONS_4)){DASHBOARD_LOCALE_TEXT["en-GB"][source]=translations[0];DASHBOARD_LOCALE_TEXT["ja-JP"][source]=translations[1];DASHBOARD_LOCALE_TEXT["zh-CN"][source]=translations[2];DASHBOARD_LOCALE_TEXT["it-IT"][source]=translations[3];}
const DASHBOARD_EXTRA_TRANSLATIONS_5={
  "Progreso": ["Progress","進捗","进度","Progressi"],
  "Administración": ["Administration","管理","管理","Amministrazione"],
  "Bienvenida · despedida · boosts · invitaciones": ["Welcome · goodbye · boosts · invites","ウェルカム · お別れ · boost · 招待","欢迎 · 告别 · boost · 邀请","Benvenuto · addio · boost · inviti"],
  "Moderación · AutoMod · CAPTCHA · Honeypot · registros": ["Moderation · AutoMod · CAPTCHA · Honeypot · logs","モデレーション · AutoMod · CAPTCHA · Honeypot · ログ","审核 · AutoMod · CAPTCHA · Honeypot · 日志","Moderazione · AutoMod · CAPTCHA · Honeypot · registri"],
  "XP · rangos · recompensas · actividad": ["XP · ranks · rewards · activity","XP · ランク · 報酬 · アクティビティ","XP · 等级 · 奖励 · 活动","XP · gradi · ricompense · attività"],
  "Tickets · embeds · contadores · economía · herramientas": ["Tickets · embeds · counters · economy · tools","チケット · 埋め込み · カウンター · 経済 · ツール","工单 · 嵌入 · 计数器 · 经济 · 工具","Ticket · embed · contatori · economia · strumenti"],
  "Bixie · Panel privado · Usa los selectores para navegar": ["Bixie · Private panel · Use the selectors to navigate","Bixie · プライベートパネル · セレクターで移動","Bixie · 私人面板 · 使用选择器进行导航","Bixie · Pannello privato · Usa i selettori per navigare"]
};
for(const [source,translations] of Object.entries(DASHBOARD_EXTRA_TRANSLATIONS_5)){DASHBOARD_LOCALE_TEXT["en-GB"][source]=translations[0];DASHBOARD_LOCALE_TEXT["ja-JP"][source]=translations[1];DASHBOARD_LOCALE_TEXT["zh-CN"][source]=translations[2];DASHBOARD_LOCALE_TEXT["it-IT"][source]=translations[3];}
const DASHBOARD_ENGLISH_TO_SPANISH=(()=>{
 const reverse=Object.create(null),ambiguous=new Set();
 for(const [source,english] of Object.entries(DASHBOARD_LOCALE_TEXT["en-GB"]||{})){
  if(typeof english!=="string"||!english||english===source)continue;
  if(Object.prototype.hasOwnProperty.call(reverse,english)){ambiguous.add(english);continue;}
  reverse[english]=source;
 }
 for(const value of ambiguous)delete reverse[value];
 return reverse;
})();
const DASHBOARD_ENGLISH_TO_LOCALE=Object.create(null);
for(const locale of ["ja-JP","zh-CN","it-IT"]){
 const reverse=Object.create(null),ambiguous=new Set(),translations=DASHBOARD_LOCALE_TEXT[locale]||{},english=DASHBOARD_LOCALE_TEXT["en-GB"]||{};
 for(const source of Object.keys(english)){
  const key=english[source],translated=translations[source];
  if(!key||!translated||key===source)continue;
  if(Object.prototype.hasOwnProperty.call(reverse,key)&&reverse[key]!==translated)ambiguous.add(key);
  else reverse[key]=translated;
 }
 for(const key of ambiguous)delete reverse[key];
 DASHBOARD_ENGLISH_TO_LOCALE[locale]=reverse;
}
function dashboardLocaleDictionary(locale){
 if(locale==="es-419")return DASHBOARD_ENGLISH_TO_SPANISH;
 const dictionary={...(DASHBOARD_LOCALE_TEXT[locale]||DASHBOARD_LOCALE_TEXT["en-GB"])};
 if(DASHBOARD_ENGLISH_TO_LOCALE[locale])Object.assign(dictionary,DASHBOARD_ENGLISH_TO_LOCALE[locale]);
 return dictionary;
}
function translateDashboardText(value,locale="en-GB"){
 const dictionary=dashboardLocaleDictionary(locale);let result=String(value??"");
 for(const [source,translated] of Object.entries(dictionary).sort((a,b)=>b[0].length-a[0].length))if(source&&translated)result=result.split(source).join(translated);
 return result;
}

function dashboardLocale(guildId){return "es-419";}
export function getDashboardLocale(guildId){return dashboardLocale(guildId);}
function translateDashboardPayload(value,locale,key="",parent=null){
 if(value&&typeof value.toJSON==="function"){try{value=value.toJSON();}catch{}}
 if(typeof value==="string"){
  if(["label","placeholder","description","title","name","text","content","value"].includes(key)){
   // Select-menu and slash-option values are identifiers, not presentation text.
   if(key==="value"&&parent&&(parent.label!==undefined||parent.type!==undefined))return value;
   return translateDashboardText(value,locale);
  }
  return value;
 }
 if(Array.isArray(value))return value.map(item=>translateDashboardPayload(item,locale,key,parent));
 if(value&&typeof value==="object"){
  const out={};
  for(const [childKey,childValue] of Object.entries(value)){
   if(["custom_id","customId","id","url","emoji","style","type"].includes(childKey)){out[childKey]=childValue;continue;}
   out[childKey]=translateDashboardPayload(childValue,locale,childKey,value);
  }
  return out;
 }
 return value;
}
export function localiseDashboardInteraction(interaction){
 const guildId=interaction?.guildId;
 if(!guildId)return;
 const locale=dashboardLocale(guildId);
 
 for(const method of ["reply","update","editReply","followUp","showModal"]){
  const original=interaction[method];
  if(typeof original!=="function"||interaction["__mollyLocalised_"+method])continue;
  const bound=original.bind(interaction);
  Object.defineProperty(interaction,"__mollyLocalised_"+method,{value:true,configurable:true});
  Object.defineProperty(interaction,method,{configurable:true,value:(payload,...args)=>bound(translateDashboardPayload(payload,locale),...args)});
 }
}

function dashboardDirectCommandSummary(guildId, commandNames = []) {
  const entries = commandNames.map(name => {
    const raw = String(name);
    const label = raw.startsWith("/") ? raw.slice(1) : raw;
    const root = label.split(" ")[0];
    const usage = getCommandUsage(guildId, root);
    return { label, count: Number(usage?.guild) || 0 };
  }).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "es"));
  if (!entries.length) return "";
  return "\n\n**Comandos individuales más utilizados**\n" + entries.slice(0, 5)
    .map(item => "/" + item.label + " · " + item.count.toLocaleString("es-CO") + " usos")
    .join(" · ");
}

function dashboardEmbed(section = "general", guildId = null) {
  const common = { color: BIXIE_COLORS.brand, footer: { text: "Bixie • Panel de administración" } };
  const pages = {
    general: ["General", "¡Hola! Este es el panel de tu servidor. Desde aquí puedes ajustar la comunidad, seguridad, roles y herramientas sin perderte entre tantos comandos.\n\n🌷 **Chat Revival:** "+(config.chatRevival.enabled?"Activado":"Desactivado")+" · "+config.chatRevival.inactiveMinutes+" min · Canal: "+(config.chatRevival.channelIds?.[guildId]?"<#"+config.chatRevival.channelIds[guildId]+">":"sin configurar")+" · Rol: "+(config.chatRevival.roleId?"<@&"+config.chatRevival.roleId+">":"sin configurar")+"\nSelecciona un ajuste para editar intervalos y mensajes."],
    revival: ["Chat Revival", `🌷 Estado: **${config.chatRevival.enabled ? "Activado" : "Desactivado"}**\n⏱️ Inactividad: **${config.chatRevival.inactiveMinutes} minutos**\n🔔 Rol: ${config.chatRevival.roleId ? "<@&"+config.chatRevival.roleId+">" : "Sin configurar"}\n📨 Canal: ${config.chatRevival.channelIds?.[guildId] ? "<#"+config.chatRevival.channelIds[guildId]+">" : "Sin configurar"}\n\nElegí un canal fijo para que Bixie publique allí los avisos.`],
    bump: ["Bump", `Estado: **${config.bump.enabled ? "Activado" : "Desactivado"}**\nRecordatorio: **${config.bump.reminderMinutes} minutos** después de un bump confirmado.\nBot verificado: <@${config.bump.botId}>`],
    server: ["Servidor y visibilidad", `**Perfil de Bixie:** cambia su apodo, avatar, banner y biografía solo en este servidor con /botprofile.\n**Ficha del directorio:** /register · Edita la descripción, invitación, etiquetas, categoría y portada desde el dashboard web.\n**Destacar servidor:** /bump\n**Recordatorio:** /bump-reminder\n**Canales:** crea canales públicos o privados desde el menú desplegable; elige tipo, categoría y quién puede acceder.\n**Salas de voz temporales:** /voice-rooms · publica el panel para que cada miembro cree su propia sala.\n\nLa identidad del bot y la ficha pública del servidor son configuraciones distintas.`],
    community: ["Comunidad", (() => { const e=guildSettings("guildEvents",guildId); return "**Bienvenida:** "+(e.welcomeChannelId?"<#"+e.welcomeChannelId+">":"sin configurar")+" · Modalidad: "+({public:"Pública",private:"Privada",both:"Ambas"}[e.welcomeMode||"public"])+"\n**Despedida:** "+(e.goodbyeChannelId?"<#"+e.goodbyeChannelId+">":"sin configurar")+"\n**Boost:** "+(e.boostChannelId?"<#"+e.boostChannelId+">":"sin configurar")+" · Rol para quien impulsa: "+(e.boostRoleId?"<@&"+e.boostRoleId+">":"sin configurar")+"\n**Registros:** "+(e.logChannelId?"<#"+e.logChannelId+">":"sin configurar")+"\n\n**Funciones de comunidad:** bienvenida pública o privada, despedida, anuncio y rol de boost, registros, alianzas, invitaciones, formularios y sorteos.\n**Comandos directos:** /apply · /invites · /alliances · /giveaway start · /giveaway end · /community test"; })()],
    xp: ["XP y rangos", (() => { const r=config.rankup?.[guildId], x=config.xpSettings?.[guildId], t=config.thoughts?.[guildId]; const active=x?.multiplierExpiresAt>Date.now(); const enabled=r?.enabled===true; return "**Sistema de niveles:** **"+(enabled?"Activado":"Desactivado")+"** · "+(enabled?"XP en curso":"No se acumula XP")+"\nPuedes activarlo o pausarlo con el control de esta sección; los niveles y recompensas guardados se conservan.\n**Canal rankup:** "+(r?.channelId?"<#"+r.channelId+">":"sin configurar")+"\n**Multiplicador:** x"+(active?(x.multiplier||1):1)+(active?" (temporal)":"")+"\n**Canal de consejos:** "+(t?.channelId?"<#"+t.channelId+">":"sin configurar"); })()],
    security: ["Seguridad y moderación", (() => { const v=config.verification?.[guildId]||{}, trap=config.security?.[guildId]||{}, autoModLog=trap.autoModLogChannelId; return "Administra CAPTCHA y los roles que forman parte de la verificación, además de Honeypot y protección automática. Los autoroles generales se administran por separado en Roles.\n\n**Centro de seguridad y moderación**\nAbre esta herramienta para gestionar medidas de protección, anti-raid, acciones de moderación y expedientes.\n\n**AutoMod nativo de Discord**\nRegistro de acciones: "+(autoModLog?"<#"+autoModLog+">":"sin configurar")+"\nBixie también puede registrar las reglas nativas configuradas en Ajustes del servidor → AutoMod.\n\n**Verificación CAPTCHA**\nEstado: **"+(v.enabled?"Activada":"Desactivada")+"** · Canal: "+(v.channelId?"<#"+v.channelId+">":"Sin configurar")+"\nMétodo: **"+({code:"Código privado",math:"Operación matemática",buttons:"Desafío con botones",web_wait:"Verificación web por espera",web_sequence:"Verificación web por secuencia",web_turnstile:"Cloudflare Turnstile"}[v.challengeStyle]||"Código privado")+"** · Vigencia: **"+(v.expiresSeconds||300)+" s** · Intentos: **"+(v.maxAttempts||5)+"**\nRol verificado: "+(v.roleId?"<@&"+v.roleId+">":"sin configurar")+" · Temporal: "+(v.temporaryRoleId?"<@&"+v.temporaryRoleId+">":"sin configurar")+" · Final: "+(v.finalRoleId?"<@&"+v.finalRoleId+">":"sin configurar")+" · Retirar al verificar: "+(v.removeOnVerifyRoleId?"<@&"+v.removeOnVerifyRoleId+">":"ninguno"); })()],
    roles: ["Roles", (() => { const tag=config.serverTagRoles?.[guildId], activity=config.activityRoleRules?.[guildId]||[], reactions=config.interactionRoles?.[guildId]||[], nicknameRules=config.roleNicknameFormats?.[guildId]||[]; return "Administra las asignaciones de roles del servidor desde una sola sección.\n\n**Autoroles:** selecciona hasta cinco roles que Bixie asigna automáticamente cuando una persona entra.\n**Roles permanentes:** Bixie guarda y restaura los roles configurados cuando el miembro regresa.\n**Rol por etiqueta:** "+(tag?"<@&"+tag+">":"sin configurar")+"\n**Reglas de actividad:** "+activity.length+" · **Roles por reacción:** "+reactions.length+"\n**Formatos de apodo:** "+nicknameRules.length+" roles configurados\n**Entregas programadas:** usa /role-schedule add para asignar un rol en una fecha a todo el servidor o a un miembro específico. DD-MM se repite cada año; YYYY-MM-DD se ejecuta una vez.\n\nTambién puedes asignar o retirar roles manualmente respetando permisos y jerarquías. CAPTCHA mantiene sus propios roles dentro de Seguridad."; })()],
    tickets: ["Tickets", "Configura el canal del panel, la categoría donde se crearán los tickets, el canal de registros, los roles de soporte, el formato de los canales, los embeds guardados, el diseño visual de los embeds del panel y del ticket, y los tipos de solicitud."],
    tools: ["Herramientas", "Accedé al creador de embeds, contadores, juego de conteo, autorreacciones y utilidades disponibles para este servidor."],
    economy: ["Economía", "Configura el mercado nocturno, su canal de anuncios y si puede aparecer."],
    entertainment: ["Entretenimiento", "Configura mensajes anónimos, respuestas automáticas, museo comunitario y sugerencias."],
    appearance: ["Apariencia", "Los paneles propios de Bixie usan tonos lavanda y emojis para que sea más fácil reconocer cada sección. Los embeds que hayas personalizado para tu servidor conservan su propio diseño."]
  };
  const locale=dashboardLocale(guildId);
  const [rawTitle,rawDescription]=pages[section]||pages.general;
  const title=translateDashboardText(rawTitle,locale);
  const commandCatalog = {
    general:["community","security","roles panel","experience","tickets","server","tools","economy"],
    community:["community panel","community test","birthday panel","giveaway start","giveaway end","invites status"],
    roles:["roles panel","roles add","roles remove","role-schedule add","role-schedule list"],
    security:["security","mod","report","purge","purgeall"],
    xp:["experience","rankup","rank","leaderboard"],
    tickets:["tickets"],
    server:["server","register","bump","bump-reminder","botprofile"],
    tools:["tools","embed","upload-file","placeholders","voice"],
    economy:["economy","work","shop","daily"]
  };
  const description=translateDashboardText(rawDescription+dashboardDirectCommandSummary(guildId,commandCatalog[section]||[]),locale);
  const cleanDashboardText = value => String(value ?? "").replace(/[ \t]{2,}/g, " ").trim();
  const sectionEmojiKeys = {
    general: "general", revival: "community", bump: "community", server: "profile",
    community: "community", xp: "experience", security: "security", roles: "roles",
    tickets: "tickets", tools: "tools", economy: "economy", entertainment: "social",
    appearance: "aesthetic"
  };
  const sectionEmoji = getBixieSystemEmoji(sectionEmojiKeys[section] || "general", "✨");
  const embed = new EmbedBuilder()
    .setAuthor({ name: "Bixie · Tu panel del servidor" })
    .setTitle(sectionEmoji + " " + cleanDashboardText(title))
    .setDescription(resolveBixieEmojiText(cleanDashboardText(description)))
    .setColor(common.color)
    .setFooter(buildBixieFooterPayload(translateDashboardText("Bixie · Usa el menú para cambiar de sección", locale), "general"))
    .setTimestamp();
  if (section === "general") {
    const translateLabel = value => translateDashboardText(value, locale);
    embed.addFields(
      { name: getBixieSystemEmoji("community", "👥") + " " + translateLabel("Comunidad"), value: translateLabel("Bienvenida · despedida · boosts · invitaciones"), inline: true },
      { name: getBixieSystemEmoji("security", "🛡️") + " " + translateLabel("Seguridad"), value: translateLabel("Moderación · AutoMod · CAPTCHA · Honeypot · registros"), inline: true },
      { name: getBixieSystemEmoji("experience", "⭐") + " " + translateLabel("Progreso"), value: translateLabel("XP · rangos · recompensas · actividad"), inline: true },
      { name: getBixieSystemEmoji("tools", "🧰") + " " + translateLabel("Administración"), value: translateLabel("Tickets · embeds · contadores · economía · herramientas"), inline: true },
      { name: getBixieSystemEmoji("social", "💬") + " " + translateLabel("Entretenimiento"), value: translateLabel("Mensajes anónimos · museo · respuestas automáticas · sugerencias"), inline: true }
    );
  }
  return embed;
}


const DASHBOARD_OPTION_DESCRIPTIONS = {
  welcome:"Configura canal, modalidad pública o privada, mensaje y embed de bienvenida.",
  goodbye:"Configura el aviso y el embed que Bixie envía cuando alguien sale del servidor.",
  boost:"Configura el canal y mensaje de boost, además del rol que Bixie asigna automáticamente a quien impulse el servidor.",
  logs:"Selecciona el canal donde se publican los registros de eventos.",
  alliances:"Configura el canal de recepción y el mensaje de publicación de alianzas.",
  apply:"Administra formularios: crear, editar, publicar, revisar respuestas o eliminar.",
  invites:"Configura el seguimiento de invitaciones y consulta las estadísticas de entradas y salidas.",
  giveaway:"Crea un sorteo con premio, duración y ganadores, o finaliza uno activo.",
  rankup:"Configura el canal, el anuncio general, los embeds exclusivos por nivel, las recompensas y la activación del sistema de niveles.",
  thoughts:"Configura el canal y los consejos que Bixie comparte con la comunidad.",
  multiplier:"Configura un multiplicador de experiencia temporal.",
  verification_roles:"Configura los roles de verificación: rol verificado, temporal, final y el que se retira al completar CAPTCHA.",
  verification:"Selecciona el rol que recibe una persona al completar CAPTCHA.",
  verification_temp:"Selecciona el rol temporal que se asigna al entrar antes de verificar.",
  verification_final:"Selecciona el rol definitivo que se entrega al completar el proceso temporal.",
  verification_remove:"Selecciona el rol que se retira cuando la persona completa CAPTCHA.",
  captcha_dashboard:"Abre los ajustes de CAPTCHA: método, canal, intentos y duración.",
  honeypot_dashboard:"Configura el canal trampa y la respuesta automática.",
  automod_dashboard:"Consulta los registros de AutoMod y abre las protecciones automáticas.",
  security_center:"Abre el centro de seguridad, moderación, anti-raid y expedientes.",
  captcha_settings:"Elige el tipo de desafío, la vigencia y el número máximo de intentos.",
  verification_channel:"Selecciona el canal donde Bixie publica el panel de verificación.",
  verification_duration:"Define cuánto dura el rol temporal antes de retirarlo y entregar el rol final, una vez verificado el miembro.",
  trap:"Selecciona el canal señuelo que Bixie vigilará.",
  trap_action:"Elige la respuesta del Honeypot cuando alguien escribe en el canal trampa.",
  trap_days:"Define cuántos días de mensajes se eliminan al aplicar el baneo del Honeypot.",
  trap_notice:"Selecciona el canal donde se publica el aviso del Honeypot.",
  automod_logs:"Selecciona dónde se registran las acciones automáticas.",
  tagrole_role:"Selecciona el rol automático para miembros con la etiqueta de este servidor.",
  tagrole_disable:"Desactiva la asignación automática por etiqueta sin eliminar otras reglas.",
  activity_roles:"Crea reglas que entregan o retiran roles al alcanzar un umbral de actividad.",
  interaction_roles:"Vincula un mensaje y un emoji con un rol que se obtiene o retira al reaccionar.",
  bulk_roles:"Consulta cómo asignar o retirar roles manualmente respetando las jerarquías.",
  self_roles:"Configura autorroles y roles permanentes que Bixie restaura al volver un miembro.",
  role_nickname:"Asocia un formato de apodo a un rol. Bixie sincroniza miembros actuales, nuevas altas y cambios de roles, siempre que Discord permita editar su apodo. El propietario no puede ser renombrado por el bot y los miembros con un rol igual o superior al de Bixie quedan bloqueados por jerarquía. Solo se muestran emojis Unicode: los emojis personalizados del servidor y los enlaces de imágenes no se representan en apodos.",
  scheduled_roles:"Programa una entrega de rol en una fecha: DD-MM para repetir cada año o YYYY-MM-DD para una sola vez. Puedes entregarlo a todo el servidor o a una persona específica.",
  market_channel:"Selecciona el canal donde se anuncian los artículos del mercado nocturno.",
  market_toggle:"Activa o pausa las publicaciones del mercado nocturno.",
  autoreact:"Configura reglas de autorreacción por canal y tipo de contenido.",
  placeholders:"Consulta las variables disponibles para mensajes y embeds personalizados.",
  "upload-file":"Guarda un archivo adjunto y devuelve un enlace de Discord.",
  voice:"Conecta o desconecta a Bixie de tu canal de voz.",
  revival:"Configura los avisos que Bixie publica cuando un canal lleva tiempo sin actividad.",
  prefix:"Cambia el prefijo de texto del servidor o restablece el valor predeterminado.",
  bump:"Configura el recordatorio automático de bump.",
  "bump-reminder":"Consulta cuándo corresponde el siguiente recordatorio de bump.",
  register:"Añade esta comunidad al directorio público Bixie Servers.",
  leaderboard:"Muestra la clasificación de experiencia de este servidor.",
  daily:"Consulta y reclama tu recompensa diaria de economía.",
  rank:"Consulta tu rango y tu experiencia en este servidor.",
  tip:"Muestra consejos y comandos útiles de Bixie.",
  balance:"Consulta tu saldo global de Bolts.",
  inventory:"Revisa los objetos que tienes en tu inventario.",
  shop:"Explora los objetos disponibles para comprar.",
  buy:"Compra un objeto de la tienda con tus Bolts.",
  sell:"Vende objetos de tu inventario.",
  bank:"Consulta tu banco y deposita o retira Bolts.",
  work:"Consulta empleos, solicita un puesto o realiza tu turno.",
  missions:"Consulta tus misiones y reclama las que hayas completado.",
  collection:"Revisa tus colecciones y objetos reunidos.",
  use:"Usa un objeto, consumible o caja de tu inventario.",
  upgrade:"Mejora tus herramientas con los materiales disponibles.",
  boost:"Activa una mejora temporal para tus actividades.",
  fish:"Inicia una sesión de pesca y recoge sus resultados.",
  mine:"Inicia una expedición minera.",
  gather:"Recoge recursos en el bosque.",
  wordgame:"Resuelve un desafío de palabras.",
  archery:"Participa en un desafío de tiro a objetivos dentro del juego.",
  race:"Participa en las carreras y consulta tu progreso.",
  "server-info":"Consulta información general y estadísticas del servidor.",
  "profile-customize":"Personaliza la presentación de tu perfil.",
  "bixie-customize":"Personaliza el nombre, la descripción y la imagen del bot en este servidor."
};
function dashboardOptionHelp(value) {
  return DASHBOARD_OPTION_DESCRIPTIONS[String(value||"").split(":").pop()] || "";
}
function dashboardOptionEmbed(section,guildId,target) {
  const embed=dashboardEmbed(section,guildId);
  const description=dashboardOptionHelp(target);
  if(description) embed.addFields({name:"Qué hace esta opción",value:description.slice(0,1024),inline:false});
  if(section==="roles"&&target==="role_nickname"){
    const roleId=String(config.roleNicknameSelection?.[guildId]||"");
    const rule=(config.roleNicknameFormats?.[guildId]||[]).find(item=>String(item.roleId)===roleId);
    embed.addFields(
      {name:"Rol seleccionado",value:roleId?"<@&"+roleId+">":"Todavía no has seleccionado un rol.",inline:true},
      {name:"Formato actual",value:rule?String(rule.template).slice(0,100):"Sin formato guardado.",inline:true},
      {name:"Fuente",value:({normal:"Normal",bold:"Negrita",italic:"Cursiva",bold_italic:"Negrita cursiva",sans_bold:"Sans serif negrita",monospace:"Monoespaciada"}[rule?.font||"normal"]||"Normal"),inline:true}
    );
  }
  return embed;
}

function honeypotEmbedEditorEmbed(guildId) {
  const settings = guildSettings("security", String(guildId));
  const color = String(settings.trapEmbedColor || "E7A1A1").replace(/^#/, "");
  const parsedColor = /^[0-9a-f]{6}$/i.test(color) ? Number.parseInt(color, 16) : 0xE7A1A1;
  const image = isBixieDefaultHoneypotImage(settings.trapEmbedImage) ? DEFAULT_HONEYPOT_BANNER_URL : settings.trapEmbedImage;
  return new EmbedBuilder().setColor(parsedColor)
    .setTitle(String(settings.trapEmbedTitle || "Editor del aviso Honeypot").slice(0, 256))
    .setDescription(String(settings.trapEmbedDescription || "Selecciona una parte del embed para modificarla. Los demás campos se conservarán.\n\n**Banner:** " + image).slice(0, 4096))
    .addFields(
      { name: "Autor", value: String(settings.trapEmbedAuthor || "Predeterminado").slice(0, 256), inline: true },
      { name: "Color", value: "#" + color, inline: true },
      { name: "Miniatura", value: settings.trapEmbedThumbnail ? "Personalizada" : "Predeterminada", inline: true },
      { name: "Banner", value: isBixieDefaultHoneypotImage(settings.trapEmbedImage) ? "Plantilla predeterminada" : "Personalizado", inline: true },
      { name: "Pie", value: String(settings.trapEmbedFooter || "Bixie • Seguridad del servidor").slice(0, 256), inline: true }
    )
    .setImage(image)
    .setFooter(buildBixieFooterPayload("Cada edición modifica solo el campo elegido.", "security"));
}

function honeypotEmbedEditorRows() {
  const fields = [
    { label: "Título", value: "title" },
    { label: "Descripción", value: "description" },
    { label: "Color", value: "color" },
    { label: "Autor", value: "author" },
    { label: "Icono del autor", value: "authorIcon" },
    { label: "Miniatura", value: "thumbnail" },
    { label: "Banner", value: "image" },
    { label: "Pie", value: "footer" }
  ];
  return [
    new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
      .setCustomId("molly_dash_honeypot_field")
      .setPlaceholder("Selecciona el campo del embed que quieres editar")
      .addOptions(fields.map(field => ({ label: field.label, value: field.value })))
    ),
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("molly_dash_honeypot_default").setLabel("Usar plantilla predeterminada").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("molly_dash_honeypot_publish").setLabel("Crear / actualizar embed").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("molly_dash_honeypot_return").setLabel("Volver a Honeypot").setStyle(ButtonStyle.Secondary)
    )
  ];
}

export async function createDashboardHoneypotEmbed(interaction) {
  if (!interaction.guild || !(interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild) || interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) || interaction.guild.ownerId === interaction.user.id)) {
    await interaction.reply({ content: "Necesitas Gestionar servidor para editar el embed de Honeypot.", ephemeral: true }).catch(() => {});
    return true;
  }
  await interaction.update({
    embeds: [honeypotEmbedEditorEmbed(interaction.guild.id)],
    components: honeypotEmbedEditorRows()
  });
  return true;
}

async function handleHoneypotEmbedField(interaction, fieldKey) {
  if (!interaction.guild || !isAdmin(interaction)) {
    await interaction.reply({ content: "Necesitas Gestionar servidor para editar el embed de Honeypot.", ephemeral: true });
    return true;
  }
  const fields = {
    title: { key: "trapEmbedTitle", label: "Título", max: 256, prompt: "Escribe el título del aviso Honeypot." },
    description: { key: "trapEmbedDescription", label: "Descripción", max: 4096, prompt: "Escribe la descripción del aviso Honeypot." },
    color: { key: "trapEmbedColor", label: "Color", max: 7, prompt: "Escribe un color hexadecimal de seis caracteres, por ejemplo E7A1A1." },
    author: { key: "trapEmbedAuthor", label: "Autor", max: 256, prompt: "Escribe el nombre del autor del embed." },
    authorIcon: { key: "trapEmbedAuthorIcon", label: "Icono del autor", max: 1000, prompt: "Pega una URL HTTPS para el icono del autor." },
    thumbnail: { key: "trapEmbedThumbnail", label: "Miniatura", max: 1000, prompt: "Pega una URL HTTPS para la miniatura." },
    image: { key: "trapEmbedImage", label: "Banner", max: 1000, prompt: "Pega una URL HTTPS para el banner del embed." },
    footer: { key: "trapEmbedFooter", label: "Pie", max: 2048, prompt: "Escribe el texto del pie del embed." }
  };
  const field = fields[fieldKey];
  if (!field) {
    await interaction.reply({ content: "Selecciona un campo válido del embed.", ephemeral: true });
    return true;
  }
  await interaction.deferUpdate().catch(() => {});
  const value = await collectDashboardText(interaction, field.prompt, field.max);
  if (value === null) {
    await interaction.editReply({ embeds: [honeypotEmbedEditorEmbed(interaction.guild.id)], components: honeypotEmbedEditorRows() }).catch(() => {});
    return true;
  }
  const normalized = String(value).trim();
  if (fieldKey === "color" && normalized && !/^#?[0-9a-f]{6}$/i.test(normalized)) {
    await interaction.followUp({ content: "El color debe tener seis caracteres hexadecimales. No se modificó ningún campo.", ephemeral: true }).catch(() => {});
    await interaction.editReply({ embeds: [honeypotEmbedEditorEmbed(interaction.guild.id)], components: honeypotEmbedEditorRows() }).catch(() => {});
    return true;
  }
  if (["authorIcon", "thumbnail", "image"].includes(fieldKey) && normalized) {
    let valid = false;
    try { valid = new URL(normalized).protocol === "https:"; } catch {}
    if (!valid) {
      await interaction.followUp({ content: "La URL debe comenzar con HTTPS. No se modificó ningún campo.", ephemeral: true }).catch(() => {});
      await interaction.editReply({ embeds: [honeypotEmbedEditorEmbed(interaction.guild.id)], components: honeypotEmbedEditorRows() }).catch(() => {});
      return true;
    }
  }
  const settings = guildSettings("security", interaction.guild.id);
  settings[field.key] = fieldKey === "color" ? normalized.replace(/^#/, "").toUpperCase() : normalized;
  saveConfig();
  await flushCommunityStorage();
  if (settings.trapChannelId) await refreshHoneypotNotice(interaction.guild, settings);
  await interaction.editReply({ embeds: [honeypotEmbedEditorEmbed(interaction.guild.id)], components: honeypotEmbedEditorRows() }).catch(() => {});
  await interaction.followUp({ content: "Se actualizó únicamente **" + field.label + "**. Los demás campos y el banner se conservaron.", ephemeral: true }).catch(() => {});
  return true;
}

async function resetHoneypotEmbedTemplate(interaction) {
  if (!interaction.guild || !isAdmin(interaction)) {
    await interaction.reply({ content: "Necesitas Gestionar servidor para restaurar la plantilla de Honeypot.", ephemeral: true });
    return true;
  }
  const settings = guildSettings("security", interaction.guild.id);
  for (const key of ["trapEmbedTitle","trapEmbedDescription","trapEmbedAuthor","trapEmbedAuthorIcon","trapEmbedThumbnail","trapEmbedFooter"]) delete settings[key];
  settings.trapEmbedColor = "E7A1A1";
  settings.trapEmbedImage = DEFAULT_HONEYPOT_BANNER_URL;
  saveConfig();
  await flushCommunityStorage();
  if (settings.trapChannelId) await refreshHoneypotNotice(interaction.guild, settings);
  await interaction.update({ embeds: [honeypotEmbedEditorEmbed(interaction.guild.id)], components: honeypotEmbedEditorRows() });
  await interaction.followUp({ content: "Plantilla predeterminada restaurada, incluido el banner original. El aviso existente se actualizó sin crear uno adicional.", ephemeral: true }).catch(() => {});
  return true;
}

async function publishHoneypotEmbed(interaction) {
  if (!interaction.guild || !isAdmin(interaction)) {
    await interaction.reply({ content: "Necesitas Gestionar servidor para crear o actualizar el embed de Honeypot.", ephemeral: true });
    return true;
  }
  await interaction.deferUpdate().catch(() => {});
  const settings = guildSettings("security", interaction.guild.id);
  if (!settings.trapChannelId) {
    await interaction.followUp({ content: "Primero configura el canal trampa en Seguridad → Honeypot.", ephemeral: true }).catch(() => {});
    return true;
  }
  try {
    await refreshHoneypotNotice(interaction.guild, settings);
    await interaction.editReply({ embeds: [honeypotEmbedEditorEmbed(interaction.guild.id)], components: honeypotEmbedEditorRows() }).catch(() => {});
    await interaction.followUp({ content: "Embed de Honeypot creado o actualizado en el canal de aviso. Se reutilizó el mensaje existente cuando estaba disponible.", ephemeral: true }).catch(() => {});
  } catch (error) {
    await interaction.followUp({ content: error.message || "No se pudo crear o actualizar el embed de Honeypot.", ephemeral: true }).catch(() => {});
  }
  return true;
}

export async function createDashboardSavedEmbed(interaction, prefix = null) {
  const guildId = interaction.guild?.id;
  const isRankupPrefix = prefix === "rankup" || new RegExp("^rankupLevel_[0-9]{1,5}$").test(String(prefix || ""));
  if (!guildId || (!["welcome", "welcomeDm", "goodbye", "goodbyeDm", "boost"].includes(prefix) && !isRankupPrefix)) {
    await interaction.reply({ content: "Selecciona un evento válido para editar su embed.", ephemeral: true }).catch(() => {});
    return null;
  }
  if (!isAdmin(interaction)) {
    await interaction.reply({ content: "Necesitas el permiso Administrar servidor para editar estos embeds.", ephemeral: true }).catch(() => {});
    return null;
  }
  await interaction.deferUpdate().catch(() => {});
  await interaction.editReply({ embeds: eventEditorEmbed(guildId, prefix), components: eventEditorRows(guildId, prefix) }).catch(() => {});
  return true;
}

async function editDashboardEventEmbedField(interaction, prefix, fieldKey) {
  const guildId = interaction.guild?.id;
  const isRankupPrefix = prefix === "rankup" || new RegExp("^rankupLevel_[0-9]{1,5}$").test(String(prefix || ""));
  const validPrefixes = ["welcome", "welcomeDm", "goodbye", "goodbyeDm", "boost"];
  const fields = {
    title: { label: "Título", prompt: "Escribe el nuevo título del embed. Escribe limpiar para quitarlo.", max: 256 },
    description: { label: "Descripción", prompt: "Escribe la nueva descripción del embed. Escribe limpiar para quitarla.", max: 4096 },
    color: { label: "Color", prompt: "Escribe un hexadecimal de seis caracteres (por ejemplo #E8A8D8) o limpiar para volver al color predeterminado.", max: 7 },
    author: { label: "Autor", prompt: "Escribe el nombre del autor o limpiar para quitarlo.", max: 256 },
    authorIcon: { label: "Icono del autor", prompt: "Pega una URL HTTPS, escribe {user} para usar el avatar del usuario o limpiar para quitarlo.", max: 500 },
    footer: { label: "Pie", prompt: "Escribe el texto del pie o limpiar para quitarlo.", max: 2048 },
    thumbnail: { label: "Miniatura", prompt: "Pega una URL HTTPS, escribe {user} para usar el avatar del usuario o limpiar para quitarla.", max: 500 },
    image: { label: "Imagen principal", prompt: "Pega una URL HTTPS para la imagen principal o escribe limpiar para quitarla.", max: 500 }
  };
  if (!guildId || (!validPrefixes.includes(prefix) && !isRankupPrefix) || !fields[fieldKey]) {
    await interaction.reply({ content: "El evento o campo seleccionado no es válido.", ephemeral: true }).catch(() => {});
    return true;
  }
  if (!isAdmin(interaction)) {
    await interaction.reply({ content: "Necesitas el permiso Administrar servidor para editar estos embeds.", ephemeral: true }).catch(() => {});
    return true;
  }
  await interaction.deferUpdate().catch(() => {});
  const field = fields[fieldKey];
  const value = await collectDashboardText(interaction, field.prompt, field.max);
  if (value === null) {
    await interaction.editReply({ embeds: eventEditorEmbed(guildId, prefix), components: eventEditorRows(guildId, prefix) }).catch(() => {});
    return true;
  }
  const normalized = String(value).trim();
  if (fieldKey === "color" && normalized && !/^#?[0-9a-f]{6}$/i.test(normalized)) {
    await interaction.followUp({ content: "El color debe tener seis caracteres hexadecimales, por ejemplo #E8A8D8. No se modificó ningún campo.", ephemeral: true }).catch(() => {});
    await interaction.editReply({ embeds: eventEditorEmbed(guildId, prefix), components: eventEditorRows(guildId, prefix) }).catch(() => {});
    return true;
  }
  if (["authorIcon", "thumbnail", "image"].includes(fieldKey) && normalized) {
    const isAvatarPlaceholder = ["authorIcon", "thumbnail"].includes(fieldKey) && /^\{user\}$/i.test(normalized);
    let validHttps = false;
    try { validHttps = new URL(normalized).protocol === "https:"; } catch {}
    if (!isAvatarPlaceholder && !validHttps) {
      await interaction.followUp({
        content: ["authorIcon", "thumbnail"].includes(fieldKey)
          ? "Usa una URL HTTPS válida o escribe {user} para mostrar el avatar del usuario. No se modificó ningún campo."
          : "La imagen principal debe usar una URL HTTPS válida. No se modificó ningún campo.",
        ephemeral: true
      }).catch(() => {});
      await interaction.editReply({ embeds: eventEditorEmbed(guildId, prefix), components: eventEditorRows(guildId, prefix) }).catch(() => {});
      return true;
    }
  }
  const settings = guildSettings("guildEvents", guildId);
  const storageKey = prefix + "Embed" + fieldKey[0].toUpperCase() + fieldKey.slice(1);
  const currentText = {
    title: settings[prefix + "EmbedTitle"] || "",
    description: settings[prefix + "EmbedDescription"] || "",
    author: settings[prefix + "EmbedAuthor"] || "",
    footer: settings[prefix + "EmbedFooter"] || ""
  };
  if (["title","description","author","footer"].includes(fieldKey)) {
    currentText[fieldKey] = normalized;
    if (getDiscordEmbedTextLength(currentText) > 6000) {
      await interaction.followUp({ content: "Discord permite hasta 6000 caracteres combinados en el texto de un embed. Reduce otro campo; no se guardó este cambio.", ephemeral: true }).catch(() => {});
      await interaction.editReply({ embeds: eventEditorEmbed(guildId, prefix), components: eventEditorRows(guildId, prefix) }).catch(() => {});
      return true;
    }
  }
  settings[storageKey] = fieldKey === "color" ? normalized.replace(/^#/, "").toUpperCase() : normalized;
  saveConfig();
  await flushCommunityStorage();
  await interaction.editReply({ embeds: eventEditorEmbed(guildId, prefix), components: eventEditorRows(guildId, prefix) }).catch(() => {});
  const eventNames = { welcome: "bienvenida", welcomeDm: "bienvenida privada", goodbye: "despedida", goodbyeDm: "despedida privada", boost: "boost", rankup: "subida de nivel" };
  await interaction.followUp({ content: "Campo **" + field.label + "** actualizado en el embed de " + (eventNames[prefix] || "nivel") + ". Los demás campos permanecen intactos.", ephemeral: true }).catch(() => {});
  return true;
}
function eventFieldDefinitions(prefix) {
  const base = prefix === "welcomeDm" ? "welcomeDm" : prefix;
  const hint = prefix === "invites"
    ? "mensaje normal con placeholders de invitación; no se envía como embed"
    : "Mensaje normal con placeholders y menciones.";
  return [{ value: "message", label: "Mensaje", key: base + "Message", max: 12000, hint: hint + " Puedes enviarlo en varios mensajes y terminar con «finalizar»." }];
}
function eventEditorEmbed(guildId, prefix) {
  const settings = guildSettings("guildEvents", String(guildId));
  const levelMatch = String(prefix).match(/^rankupLevel_(\d+)$/);
  const isRankupPrefix = prefix === "rankup" || Boolean(levelMatch);
  const names = { welcome: "Bienvenida", welcomeDm: "Bienvenida privada", goodbye: "Despedida", goodbyeDm: "Despedida privada", boost: "Boost", invites: "Invitaciones", rankup: "Subida de nivel general" };
  if (levelMatch) names[prefix] = "Subida al nivel " + levelMatch[1];
  const message = String(settings[prefix + "Message"] || (prefix === "invites" ? DEFAULT_INVITE_MESSAGE : "")).trim();
  const title = String(settings[prefix + "EmbedTitle"] || "").trim();
  const description = String(settings[prefix + "EmbedDescription"] || "").trim();
  const inviteChannelId = prefix === "invites" ? settings.invitesChannelId : isRankupPrefix ? config.rankup?.[String(guildId)]?.channelId : settings[prefix + "ChannelId"];
  const details = prefix === "invites"
    ? [
        "**Seguimiento:** " + (settings.invitesEnabled === true ? "Activado" : "Desactivado"),
        "**Formato predeterminado:** embed de Bixie con banner e información de la invitación. Un texto personalizado se conserva como mensaje normal.",
        "",
        "**Mensaje predeterminado**",
        message.slice(0, 900),
        "",
        "**Placeholders de invitación**",
        "{inviter} · {inviterName} · {inviterId} · {inviteCode} · {inviteUrl} · {inviteCount}"
      ]
    : [
        "**Mensaje**",
        message ? message.slice(0, 700) : "Sin configurar; se utilizará el mensaje predeterminado.",
        "",
        "**Embed propio del evento**",
        title || description ? [title ? "**" + title.slice(0, 180) + "**" : "", description.slice(0, 450)].filter(Boolean).join("\n") : "Todavía no has creado un embed para este evento.",
        "",
        "**Color:** #" + String(settings[prefix + "EmbedColor"] || "E8A8D8").replace(/^#/, "")
      ];
  if (isRankupPrefix) {
    details.splice(0, details.length,
      "**Canal de anuncios:** " + (inviteChannelId ? "<#" + inviteChannelId + ">" : "Sin configurar en Experiencia y niveles."),
      "",
      "**Plantilla:** " + (title || description ? "Embed personalizado guardado." : "Se usará la plantilla predeterminada o el embed general."),
      "",
      "**Variables:** {member}, {username}, {level}, {oldLevel}, {xp}, {nextLevel}, {levelsGained}",
      levelMatch ? "Esta plantilla se utiliza únicamente al alcanzar el nivel " + levelMatch[1] + "." : "Esta plantilla se utiliza cuando no existe un embed más específico para el nivel alcanzado."
    );
  }
  const embed = new EmbedBuilder().setColor(BIXIE_COLORS.brand)
    .setTitle("Configuración de " + (names[prefix] || prefix))
    .setDescription(details.join("\n"))
    .setFooter(buildBixieFooterPayload(prefix === "invites" ? "Bixie · Seguimiento de invitaciones" : "Este embed se guarda únicamente en la configuración de este evento.", "community"));
  if (!["welcomeDm", "goodbyeDm"].includes(prefix)) {
    embed.addFields({ name: "Canal de publicación", value: inviteChannelId ? "<#" + inviteChannelId + ">" : "Sin configurar", inline: true });
  }
  if (prefix === "boost") {
    embed.addFields({ name: "Rol asignado al booster", value: settings.boostRoleId ? "<@&" + settings.boostRoleId + ">" : "Sin configurar", inline: true });
  }
  return [embed];
}
function eventEditorRows(guildId, prefix) {
  const rows = [];
  const isRankupPrefix = prefix === "rankup" || new RegExp("^rankupLevel_[0-9]{1,5}$").test(String(prefix || ""));
  if (!isRankupPrefix && !["welcomeDm", "goodbyeDm"].includes(prefix)) {
    rows.push(new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder()
      .setCustomId("molly_dash_event_channel:" + prefix).setPlaceholder("Canal donde se publicará el evento").setChannelTypes(ChannelType.GuildText)));
  }
  if (prefix === "boost") {
    rows.push(new ActionRowBuilder().addComponents(new RoleSelectMenuBuilder()
      .setCustomId("molly_dash_event_editor_role:boost").setPlaceholder("Rol que Bixie asignará a quien impulse el servidor")));
    rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder()
      .setCustomId("molly_dash_event_editor_role_clear:boost").setLabel("Quitar rol de boost").setStyle(ButtonStyle.Secondary)));
  }
  if (prefix !== "invites") {
    rows.push(new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId("molly_dash_event_embed_field:" + prefix)
        .setPlaceholder("Selecciona qué parte del embed quieres editar")
        .addOptions([
          { label: "Título", value: "title", description: "Editar únicamente el título" },
          { label: "Descripción", value: "description", description: "Editar únicamente la descripción" },
          { label: "Color", value: "color", description: "Cambiar el color del embed" },
          { label: "Autor", value: "author", description: "Editar el nombre del autor" },
          { label: "Icono del autor", value: "authorIcon", description: "Cambiar o quitar el icono" },
          { label: "Pie", value: "footer", description: "Editar el texto del pie" },
          { label: "Miniatura", value: "thumbnail", description: "Cambiar o quitar la miniatura" },
          { label: "Imagen principal", value: "image", description: "Cambiar o quitar la imagen principal" }
        ])
    ));
  }
  if (prefix === "invites") {
    const enabled = guildSettings("guildEvents", String(guildId)).invitesEnabled === true;
    rows.push(new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("molly_dash_event_edit:invites:message").setLabel("Editar mensaje").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("molly_dash_toggle:invites").setLabel(enabled ? "Desactivar seguimiento" : "Activar seguimiento").setStyle(enabled ? ButtonStyle.Danger : ButtonStyle.Success),
      new ButtonBuilder().setCustomId("molly_dash_event_back:invites").setLabel("Volver a Comunidad").setStyle(ButtonStyle.Secondary)
    ));
    return rows;
  }
  if (isRankupPrefix) {
    rows.push(new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("molly_dashboard_open_event_embed:" + prefix).setLabel("Editar este embed").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("molly_dash_event_back:" + prefix).setLabel("Volver a Experiencia").setStyle(ButtonStyle.Secondary)
    ));
  } else {
    rows.push(new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("molly_dash_event_edit:" + prefix + ":message").setLabel("Editar mensaje").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("molly_dashboard_open_event_embed:" + prefix).setLabel("Editar embed").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("molly_dash_event_back:" + prefix).setLabel("Volver a Comunidad").setStyle(ButtonStyle.Secondary)
    ));
  }
  return rows;
}

function allianceDashboardEmbed(guildId){
  const a=config.alliances?.[guildId]||{};
  return new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("Bixie · Sistema de alianzas")
    .setDescription("Configura el canal donde se reciben las solicitudes y el mensaje que Bixie publicará cuando se registre una comunidad aliada.")
    .addFields(
      {name:"Estado",value:a.enabled?"Activado":"Desactivado",inline:true},
      {name:"Canal de recepción",value:a.intakeChannelId?"<#"+a.intakeChannelId+">":"Sin configurar",inline:true},
      {name:"Canal de publicación",value:a.publishChannelId?"<#"+a.publishChannelId+">":"Usa el canal de recepción",inline:true},
      {name:"Alianzas registradas",value:String(Array.isArray(a.records)?a.records.length:0),inline:true},
      {name:"Placeholders",value:"{alliance} · {allianceLink} · {allianceDescription} · {allianceOwner} · {allianceOwnerName} · {allianceMembers} · {allianceRole} · {allianceSubmittedBy} · {allianceServerId} · {allianceStatus} · {allianceCreatedAt}",inline:false}
    );
}
function allianceDashboardRows(guildId){
  const a=config.alliances?.[guildId]||{};
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("molly_dash_alliance_toggle").setLabel(a.enabled?"Desactivar recepción":"Activar recepción").setStyle(a.enabled?ButtonStyle.Danger:ButtonStyle.Success),
      new ButtonBuilder().setCustomId("molly_dash_alliance_edit").setLabel("Editar mensaje y embed").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("molly_dash_alliance_list").setLabel("Ver alianzas").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("molly_dash_alliance_back").setLabel("Volver").setStyle(ButtonStyle.Secondary)
    ),
    new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("molly_dash_alliance_intake").setPlaceholder("Seleccionar canal para recibir plantillas").setChannelTypes(ChannelType.GuildText)),
    new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("molly_dash_alliance_publish").setPlaceholder("Seleccionar canal donde se publicarán").setChannelTypes(ChannelType.GuildText))
  ];
}

function captchaVerifierSelectRow(guildId, verifierId, target) {
  const profiles = getWebVerificationProfiles(guildId);
  const options = profiles.map(profile => ({
    label: String(profile.name || "Verificador").slice(0, 100),
    description: ((profile.enabled ? "Activo" : "Desactivado") + " · " + (profile.channelId ? "Canal configurado" : "Sin canal")).slice(0, 100),
    value: profile.verifierId,
    default: profile.verifierId === verifierId
  }));
  options.push(
    {label:"＋ Crear nuevo verificador",value:"__create__",description:"Añade otro CAPTCHA independiente para este servidor"},
    {label:"Duplicar verificador seleccionado",value:"__duplicate__",description:"Copia sus ajustes, roles y paneles sin reutilizar publicaciones"},
    {label:"Eliminar verificador seleccionado",value:"__delete__",description:"Elimina este perfil y sus paneles publicados"}
  );
  return new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
    .setCustomId("molly_dash_captcha_verifier:" + verifierId + ":" + target)
    .setPlaceholder("Selecciona o administra un verificador CAPTCHA")
    .setMinValues(1).setMaxValues(1)
    .addOptions(options));
}

function captchaManagementActionRow(verifierId,current){
  return new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
    .setCustomId("molly_dash_captcha_actions:"+verifierId)
    .setPlaceholder("Acciones del verificador seleccionado")
    .addOptions([
      {label:current.enabled?"Desactivar verificador":"Activar verificador",value:"toggle",description:current.enabled?"Pausa este flujo de verificación sin borrar su configuración":"Activa este flujo cuando el canal y los roles estén listos"},
      {label:"Publicar / actualizar este panel",value:"publish",description:"Actualiza el panel principal en el canal configurado"},
      {label:"Publicar / actualizar todos",value:"publish_all",description:"Actualiza los paneles de todos los verificadores activos"}
    ]));
}

function allianceEmbedEditorRows() {
  return [
    new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
      .setCustomId("molly_dash_alliance_edit_field")
      .setPlaceholder("Selecciona el único campo que quieres cambiar")
      .addOptions([
        {label:"Mensaje",value:"messageTemplate",description:"Texto que se publica al recibir una alianza"},
        {label:"Título del embed",value:"embedTitle"},
        {label:"Descripción del embed",value:"embedDescription"},
        {label:"Pie del embed",value:"embedFooter"},
        {label:"Color del embed",value:"embedColor"}
      ])
    ),
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("molly_dash_alliance_default").setLabel("Usar plantilla predeterminada").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("molly_dash_alliance_back").setLabel("Volver").setStyle(ButtonStyle.Secondary)
    )
  ];
}

function dashboardRowsBase(guildId = null, category = "general", target = "welcome") {
  let securityGroup = null;
  let selectedCaptchaVerifierId = "default";
  if (category === "security") {
    const grouped = String(target).match(/^(captcha|honeypot|automod):(?:(default|[a-f0-9]{16}):)?(.+)$/);
    if (grouped) {
      securityGroup = grouped[1];
      if (securityGroup === "captcha") selectedCaptchaVerifierId = grouped[2] || "default";
      target = grouped[3];
    }
    else if (target === "captcha_dashboard") securityGroup = "captcha";
    else if (target === "honeypot_dashboard") securityGroup = "honeypot";
    else if (target === "automod_dashboard") securityGroup = "automod";
    else {
      const groupsByTarget = {
        captcha_settings:"captcha",captcha_messages:"captcha",verification_channel:"captcha",verification_role:"captcha",verification_roles:"captcha",
        verification_temp_role:"captcha",verification_final_role:"captcha",verification_remove_role:"captcha",verification_duration:"captcha",
        trap:"honeypot",trap_action:"honeypot",trap_days:"honeypot",trap_notice:"honeypot",
        automod_logs:"automod",security_center:"automod"
      };
      securityGroup = groupsByTarget[target] || null;
    }
  }
  const groups = {
    general: [["dashboard","/dashboard"]],
    server: [["register","/register"],["bump","/bump"],["bump-reminder","b;bump-reminder"],["voice-rooms","/voice-rooms"]],
    xp: [["rankup","/rankup status"],["rankupdisable","Desactivar sistema de niveles"],["rewards","Añadir rol de recompensa"],["rewardremove","Eliminar rol de recompensa"],["multiplier","/rankup multiplier"],["multiplierOff","Desactivar multiplicador de XP"],["recover","Importar niveles anteriores"],["leaderboard","/leaderboard"],["daily","b;daily"],["rank","b;rank"],["tip","b;tip"]],
    community: [["forms","Formularios"],["invites","/invites status"],["giveaway","/giveaway start"],["birthday","/birthday panel"]],
    security: [["security_center","Acciones administrativas y seguridad"]],
    tools: [["autoreact","Autorreacciones"],["placeholders","/placeholders"],["upload-file","/upload-file"],["voice","/voice"]],
    commands: [
      ["community","/community panel"],["security","/security"],["roles","/roles panel"],["experience","/experience"],
      ["tickets","/tickets"],["server","/server"],["tools","/tools"],["economy","/economy"],["dashboard","/dashboard"]
    ],
    commands2: [
      ["mod","/mod"],["report","/report"],["purge","/purge"],["purgeall","/purgeall"],
      ["giveaway","/giveaway start"],["invites","/invites status"],["automessage","/automessage"],
      ["anonymous","/anonymous"],["suggestion","/suggestion"],["birthday","/birthday panel"],
      ["register","/register"],["bump","/bump"],["bump-reminder","b;bump-reminder"],
      ["botprofile","/botprofile"],["server-info","/server-info"],["voice","/voice"],
      ["upload-file","/upload-file"],["placeholders","/placeholders"],["help","/help"],
      ["ping","/ping"],["invite","/invite"],["profile","/profile"],["avatar","/avatar"],
      ["social","/social"],["race","/race"],["profile-customize","/profile-customize"],
      ["bixie-customize","/bixie-customize"]
    ],
    commands3: [
      ["balance","/balance"],["inventory","/inventory"],["daily","/daily"],["shop","/shop"],["buy","/buy"],
      ["sell","/sell"],["bank","/bank"],["work","/work"],["missions","/missions"],["collection","/collection"],
      ["use","/use"],["upgrade","/upgrade"],["boost","/boost"],["wordgame","/wordgame"],["mine","/mine"],
      ["archery","/archery"],["fish","/fish"],["gather","/gather"],["coin-leaderboard","/coin-leaderboard"],
      ["craft","/craft"],["auction","/auction"],["crime","/crime"],["prank","/prank"],
      ["courier","/courier"],["vault","/vault"],["museum","/museum"]
    ]
  };
  if (["commands","commands2","commands3"].includes(category) && target === "welcome") {
    target = groups[category]?.[0]?.[0] || "profile";
  }
  // Navegación histórica por selector, visible desde cada sección del panel.
  const categorySelect = [new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder().setCustomId("molly_dash_category")
      .setPlaceholder("Ir a una sección del dashboard")
      .addOptions([
        {label:"Inicio y ajustes",value:"general",description:"Resumen y comandos más utilizados"},
        {label:"Comunidad",value:"community",description:"Bienvenida, despedida, boosts, alianzas, invitaciones y sorteos"},
        {label:"Seguridad",value:"security",description:"CAPTCHA, AutoMod, Honeypot y moderación"},
        {label:"Roles",value:"roles",description:"Autoroles, roles permanentes, actividad y reacciones"},
        {label:"Experiencia y niveles",value:"xp",description:"XP, rangos y recompensas"},
        {label:"Entretenimiento",value:"entertainment",description:"Mensajes anónimos, museo y respuestas automáticas"},
        {label:"Tickets y soporte",value:"tickets",description:"Paneles, categorías, registros y solicitudes"},
        {label:"Servidor y visibilidad",value:"server",description:"Bixie Servers, registro y bumps"},
        {label:"Herramientas",value:"tools",description:"Embeds, contadores, autorreacciones y utilidades"},
        {label:"Economía",value:"economy",description:"Mercado, Bolts y actividades"},
        {label:"Comandos frecuentes",value:"commands",description:"Activar o desactivar los comandos más utilizados"},
        {label:"Más comandos",value:"commands2",description:"Utilidades y accesos independientes"},
        {label:"Economía · comandos",value:"commands3",description:"Actividades, tienda, banco y vivienda"}
      ])
  )];

  const commandSelect = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder().setCustomId("molly_dash_commands:"+category).setPlaceholder("Funciones disponibles")
       .addOptions((groups[category] || groups.general).map(([value,label]) => {
         const commandEntries = new Set(["register","bump","bump-reminder","voice-rooms","rankup","leaderboard","daily","rank","tip","invites","giveaway","birthday","automessage"]);
         const prefixEntries = new Set(["daily","rank","tip","bump-reminder"]);
         const isCommandList = ["commands","commands2","commands3","tools"].includes(category) || commandEntries.has(value);
         const usage = getCommandUsage(guildId, value);
         const baseDescription = dashboardOptionHelp(value) ||
           (isCommandList ? "Comando disponible para esta función del servidor." : "Selecciona para consultar y configurar esta función.");
         const commandLabel = String(label || "").startsWith("/") ? label : (prefixEntries.has(value) ? "b;" + value : label);
         const description = isCommandList
           ? (baseDescription + " · Usos: " + usage.guild.toLocaleString("es-CO") + " aquí / " + usage.total.toLocaleString("es-CO") + " globales")
           : baseDescription;
         return { label: (isCommandList ? commandLabel : label).slice(0, 100), value, description: description.slice(0, 100) };
       }))
  );
  const toggles = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("molly_dash_toggle:revival").setLabel(`Chat Revival: ${config.chatRevival.enabled ? "ON" : "OFF"}`).setStyle(config.chatRevival.enabled ? ButtonStyle.Success : ButtonStyle.Danger),
      );
  if (["commands","commands2","commands3"].includes(category)) {
    const commandName = target || groups[category]?.[0]?.[0] || "profile";
    const enabled = config.commandSettings?.[guildId]?.[commandName] !== false;
    const toggle = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("molly_dash_command_toggle:" + category + ":" + commandName)
        .setLabel((enabled ? "Desactivar " : "Activar ") + "/" + commandName)
        .setStyle(enabled ? ButtonStyle.Danger : ButtonStyle.Success)
        .setDisabled(["dashboard","help","ping","invite"].includes(commandName))
    );
    return [...categorySelect, commandSelect, toggle];
  }
  if (category === "general") {
    const targetRow=new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("molly_dash_general_target")
      .setPlaceholder("Qué quieres configurar").addOptions([{label:"Chat Revival",value:"revival",description:"Aviso por inactividad y rol de notificación"},{label:"Prefijo del servidor",value:"prefix",description:"Cambiar el prefijo de los comandos de usuario"}]));
    if(target==="revival"){
      const channelRow=new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("molly_dash_revival_channel").setPlaceholder("3 · Canal fijo para revivir el chat").setChannelTypes(ChannelType.GuildText));
      const roleRow=new ActionRowBuilder().addComponents(new RoleSelectMenuBuilder().setCustomId("molly_dash_general_role:revival").setPlaceholder("4 · Rol que recibirá el aviso"));
      const editRow=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_dash_general_edit:revival").setLabel("Editar intervalo y mensaje").setStyle(ButtonStyle.Primary));
      return [...categorySelect,targetRow,channelRow,roleRow,editRow];
    }
    if(target==="prefix"){
      const editRow=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_dash_prefix_edit").setLabel("Cambiar prefijo").setStyle(ButtonStyle.Primary));
      return [...categorySelect,targetRow,editRow];
    }
    return [...categorySelect,targetRow,toggles];
  }
  if (category === "server") {
    const directoryRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setLabel("Abrir Bixie Servers").setStyle(ButtonStyle.Link).setURL("https://bixie.go.altare.global/servers")
    );
    if (target === "bump") {
      const editRow = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_dash_general_edit:bump").setLabel("Ajustar intervalo y bot").setStyle(ButtonStyle.Primary));
      const toggleRow = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_dash_toggle:bump").setLabel(`Recordatorio: ${config.bump.enabled ? "ON" : "OFF"}`).setStyle(config.bump.enabled ? ButtonStyle.Success : ButtonStyle.Danger));
      return [...categorySelect, directoryRow, editRow, toggleRow];
    }
    const serverActions = new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
      .setCustomId("molly_dash_server_action")
      .setPlaceholder("Administrar herramientas del servidor")
      .addOptions([
        {label:"Bump y recordatorios",value:"bump",description:"Configura el servicio de directorio y sus avisos"},
        {label:"Perfil de Bixie en este servidor",value:"bot_profile",description:"Cambia el nombre, descripción e imagen que Bixie usa aquí"},
        {label:"Crear canal",value:"create_channel",description:"Crea canales públicos o privados con permisos personalizados"},
        {label:"Salas de voz temporales",value:"temporary_voice",description:"Publica el panel en el chat de un canal de voz"}
      ]));
    return [...categorySelect, directoryRow, serverActions];
  }
  if (category === "economy") {
    return [...categorySelect,new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
      .setCustomId("econ_dash_target").setPlaceholder("2 · Configurar economía")
      .addOptions([{label:"Canal de anuncios del mercado",value:"market_channel"},{label:"Activar o desactivar mercado",value:"market_toggle"}]))];
  }
  if (category === "tickets") {
    // El dashboard usa el mismo editor y los mismos controles del sistema de tickets.
    return [...categorySelect, ...ticketDashboardRows(guildId, target === "welcome" ? "panel" : target, "dashboard")];
  }
  if (category === "entertainment") {
    const open = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("molly_dash_open_community_tools").setLabel("Abrir módulos de entretenimiento").setStyle(ButtonStyle.Primary)
    );
    return [...categorySelect, open];
  }
  if (category === "tools") {
    const actions = new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
      .setCustomId("molly_dashboard_tools_action")
      .setPlaceholder("Abrir una herramienta")
      .addOptions([
        {label:"Creador de embeds",value:"embed",description:"Diseña y guarda mensajes con embeds y botones"},
        {label:"Contadores",value:"counters",description:"Crea y administra canales que muestran estadísticas"},
        {label:"Juego de conteo",value:"counting",description:"Configura el canal y el número inicial del juego"}
      ]));
    return [...categorySelect, commandSelect, actions];
  }
  if (category === "community" || category === "xp" || category === "security" || category === "roles") {
    const targets = category === "community"
       ? [{label:"Bienvenida · pública / privada",value:"welcome",description:"Configura el canal, mensaje y modalidad pública o privada"},{label:"Despedida · pública / privada",value:"goodbye",description:"Configura el aviso cuando alguien sale del servidor"},{label:"Boosts",value:"boost",description:"Configura el anuncio y el rol que se asigna al impulsor"},{label:"Registros de eventos",value:"logs",description:"Elige el canal donde Bixie publica los registros"},{label:"Sistema de alianzas",value:"alliances",description:"Administra solicitudes y publicaciones de alianzas"},{label:"Postulaciones / Apply",value:"apply",description:"Crea, publica y revisa formularios"},{label:"Invitaciones",value:"invites",description:"Configura el seguimiento y las estadísticas de invitaciones"},{label:"Sorteos",value:"giveaway",description:"Crea y administra sorteos del servidor"}]
      : category === "xp"
        ? [{label:"Canal de niveles",value:"rankup"},{label:"Canal de consejos",value:"thoughts"},{label:"Multiplicador de XP",value:"multiplier"}]
        : category === "roles"
           ? [{label:"Autorroles y roles permanentes",value:"self_roles",description:"Configura varios roles que se asignan automáticamente al entrar y roles que se restauran al regresar"},{label:"Rol por etiqueta del servidor",value:"tagrole_role",description:"Asigna un rol a quienes tengan activa la etiqueta de este servidor"},{label:"Desactivar rol por etiqueta",value:"tagrole_disable",description:"Deja de asignar roles por etiqueta"},{label:"Roles por actividad",value:"activity_roles",description:"Premia a los miembros según su actividad"},{label:"Roles por reacción",value:"interaction_roles",description:"Permite obtener roles al reaccionar a un mensaje"},{label:"Asignar o quitar roles",value:"bulk_roles",description:"Gestiona roles de un miembro o de los miembros que Bixie puede administrar"},{label:"Formato de apodo por rol",value:"role_nickname",description:"Agrega palabras o emojis al apodo cuando una persona obtiene un rol"},{label:"Entregas programadas por fecha",value:"scheduled_roles",description:"Usa /role-schedule add para entregar un rol a todo el servidor o a una persona en un día concreto"}]
          : [{label:"CAPTCHA y verificación",value:"captcha_dashboard",description:"Método, canal y roles de verificación"},{label:"Honeypot",value:"honeypot_dashboard",description:"Canal trampa y acciones automáticas"},{label:"AutoMod y registros",value:"automod_dashboard",description:"Registros de protección automática"},{label:"Acciones administrativas y seguridad",value:"security_center",description:"Acciones manuales, AutoMod, anti-raid y expedientes"}];
    const targetRow = new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder().setCustomId("molly_dash_channel_target").setPlaceholder("Qué quieres configurar").addOptions(targets)
    );
    const securitySubtargets = {
      captcha: [{label:"Método, vigencia e intentos",value:"captcha_settings",description:"Elige el desafío, cuánto dura y cuántos intentos permite"},{label:"Canal de verificación",value:"verification_channel",description:"Selecciona el canal donde se publicará el panel CAPTCHA"},{label:"Roles de verificación",value:"verification_roles",description:"Selecciona uno o varios roles del servidor para cada función"},{label:"Duración del rol temporal",value:"verification_duration",description:"Define cuánto tiempo se conserva el rol temporal tras verificar"},{label:"Embed y mensajes",value:"captcha_messages",description:"Personaliza cada campo del embed y las respuestas del CAPTCHA"}],
      honeypot: [{label:"Canal trampa",value:"trap",description:"Selecciona el canal que Bixie vigilará"},{label:"Canal donde publicar el aviso",value:"trap_notice",description:"Elige dónde mostrar las reglas del canal trampa"},{label:"Acción del Honeypot",value:"trap_action",description:"Decide si elimina el mensaje o aplica el baneo configurado"},{label:"Historial eliminado al banear",value:"trap_days",description:"Ajusta cuánto historial se elimina con el baneo"}],
      automod: [{label:"Canal de registros de AutoMod",value:"automod_logs",description:"Elige dónde se registran las acciones automáticas"},{label:"Acciones administrativas y seguridad",value:"security_center",description:"Abre el panel de protección y moderación"}]
    };
    const isSecurityLanding = ["captcha_dashboard","honeypot_dashboard","automod_dashboard"].includes(target);
    const securitySubtargetRow = category === "security" && securityGroup && !isSecurityLanding
      ? new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
          .setCustomId("molly_dash_security_subtarget:" + securityGroup + (securityGroup === "captcha" ? ":" + selectedCaptchaVerifierId : ""))
          .setPlaceholder("Selecciona qué parte quieres configurar")
          .addOptions(securitySubtargets[securityGroup] || []))
      : null;
    const captchaProfileRow = category === "security" && securityGroup === "captcha"
      ? captchaVerifierSelectRow(guildId, selectedCaptchaVerifierId, target)
      : null;
    const captchaTopRows = captchaProfileRow ? [captchaProfileRow] : [];
    if(category==="security"&&securityGroup==="captcha"&&(target==="verification_roles"||String(target).startsWith("verification_roles:"))){
      const selectedRoleType=String(target).split(":")[1]||"";
      const roleTypes=[
        {label:"Rol de verificado",value:"verification",description:"Se entrega al completar el CAPTCHA"},
        {label:"Roles temporales al entrar",value:"verification_temp",description:"Uno o varios roles provisionales mientras espera"},
        {label:"Rol final",value:"verification_final",description:"Se entrega al completar la transición"},
        {label:"Roles que se retiran",value:"verification_remove",description:"Uno o varios roles se retiran al verificar"},
        {label:"Roles automáticos al entrar",value:"verification_join",description:"Roles asignados al ingresar, independientes del CAPTCHA"},
        {label:"Roles necesarios para acceder",value:"verification_required",description:"Se requieren todos los roles seleccionados"},
        {label:"Roles de recompensa",value:"verification_rewards",description:"Selecciona uno o varios roles que se entregan al verificar"}
      ];
      const roleTypeRow=new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder().setCustomId("molly_dash_verification_role_kind:" + selectedCaptchaVerifierId)
          .setPlaceholder("Selecciona qué asignación quieres configurar")
          .addOptions(roleTypes.map(item => ({...item,default:item.value===selectedRoleType})))
      );
      const rows=[...categorySelect,...captchaTopRows,...(selectedRoleType?[]:[targetRow]),...(securitySubtargetRow ? [securitySubtargetRow] : []),roleTypeRow];
      if(selectedRoleType){
        const placeholders={
          verification:"Selecciona el rol principal de verificado",
          verification_temp:"Selecciona un rol temporal",
          verification_final:"Selecciona el rol final",
          verification_remove:"Selecciona los roles que se retirarán",
          verification_join:"Selecciona los roles automáticos al entrar",
          verification_required:"Selecciona los roles requeridos",
          verification_rewards:"Selecciona todos los roles de recompensa"
        };
        const multi=["verification_remove","verification_join","verification_required","verification_rewards"].includes(selectedRoleType);
        const maxValues=selectedRoleType==="verification_join"?5:10;
        const roleRow=new ActionRowBuilder().addComponents(
          new RoleSelectMenuBuilder().setCustomId("molly_dash_role:"+selectedRoleType+":"+selectedCaptchaVerifierId)
            .setPlaceholder(placeholders[selectedRoleType]||"Selecciona roles")
            .setMinValues(0).setMaxValues(multi?maxValues:1)
        );
        rows.push(roleRow);
      }
      return rows;
    }
    if(category==="roles"&&target==="tagrole_role"){
      const row=new ActionRowBuilder().addComponents(new RoleSelectMenuBuilder().setCustomId("molly_dash_role:tagrole").setPlaceholder("Selecciona el rol que se asignará por etiqueta"));
      return [...categorySelect,targetRow,row];
    }
    if(category==="roles"&&target==="activity_roles"){
      const rule=config.activityRoleRules?.[guildId]?.[0]||{};
      const roleRows=[
        ["requiredRoleId","Rol inicial requerido (opcional)"],
        ["addRoleId","Rol que se asignará"],
        ["removeRoleId","Rol que se retirará (opcional)"]
      ].map(([key,placeholder])=>new ActionRowBuilder().addComponents(
        new RoleSelectMenuBuilder().setCustomId("molly_dash_activity_role:"+key)
          .setPlaceholder(placeholder+" · selecciona desde los roles del servidor")
          .setMinValues(0).setMaxValues(1)
      ));
      const thresholdRow=new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("molly_dash_activity_threshold").setLabel("Editar mensajes necesarios ("+(Number(rule.messageThreshold)||25)+")").setStyle(ButtonStyle.Secondary)
      );
      return [...categorySelect,...roleRows,thresholdRow];
    }
    if(category==="roles"&&target==="bulk_roles"){
      const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_dash_roles_bulk_help").setLabel("Cómo asignar y quitar roles").setStyle(ButtonStyle.Primary));
      return [...categorySelect,targetRow,row];
    }
    if(category==="roles"&&target==="self_roles"){
      const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_dash_open_role_management").setLabel("Configurar autorroles y roles permanentes").setStyle(ButtonStyle.Primary));
      return [...categorySelect,targetRow,row];
    }
    if(category==="roles"&&target==="role_nickname"){
      const roleId=String(config.roleNicknameSelection?.[guildId]||"");
      const rule=(config.roleNicknameFormats?.[guildId]||[]).find(item=>String(item.roleId)===roleId);
      const roleRow=new ActionRowBuilder().addComponents(
        new RoleSelectMenuBuilder().setCustomId("molly_dash_nickname_role").setPlaceholder("Selecciona el rol cuyo apodo quieres configurar").setMinValues(0).setMaxValues(1)
      );
      const selectedFont=String(rule?.font||"normal");
      const fontOptions=[
        ["Normal","normal"],["Negrita","bold"],["Cursiva","italic"],["Negrita cursiva","bold_italic"],
        ["Sans serif negrita","sans_bold"],["Monoespaciada","monospace"],["Sans serif cursiva","sans_italic"],
        ["Sans serif negrita cursiva","sans_bold_italic"],["Manuscrita","script"],["Manuscrita negrita","bold_script"],
        ["Comic / manuscrita (aprox.)","comic"],["Doble trazo","double_struck"],["Fraktur","fraktur"],
        ["Fraktur negrita","bold_fraktur"],["Circundada","circled"]
      ];
      const fontRow=new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder().setCustomId("molly_dash_nickname_font").setPlaceholder("Estilo Unicode para los apodos de este rol").setDisabled(!roleId)
          .addOptions(fontOptions.map(([label,value])=>({label,value,default:selectedFont===value})))
      );
      const actionRow=new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
        .setCustomId("molly_dash_nickname_action")
        .setPlaceholder(rule?"Editar o quitar el formato guardado":"Editar formato del rol")
        .setDisabled(!roleId)
        .addOptions([
          {label:"Editar formato",value:"edit",description:"Cambia el texto que acompaña al apodo"},
          {label:"Quitar formato",value:"remove",description:"Elimina la regla de este rol",default:false}
        ]));
      return [...categorySelect,targetRow,roleRow,fontRow,actionRow];
    }

    if (category === "security" && target === "welcome") {
      // La categoría Seguridad usa un único selector para entrar a cada módulo,
      // igual que el resto de las secciones del dashboard.
      return [...categorySelect, targetRow];
    }
    if (category === "security" && ["captcha_dashboard","honeypot_dashboard","automod_dashboard"].includes(target)) {
      const group = target.replace("_dashboard","");
      const row = new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
        .setCustomId("molly_dash_security_subtarget:" + group + (group === "captcha" ? ":" + selectedCaptchaVerifierId : ""))
        .setPlaceholder("Selecciona qué parte quieres configurar")
        .addOptions(securitySubtargets[group] || []));
      if (group === "honeypot") {
        const createRow = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_dashboard_open_honeypot_embed").setLabel("Crear / actualizar embed").setStyle(ButtonStyle.Primary));
        return [...categorySelect, row, createRow];
      }
      if (group === "captcha") {
        const current=getWebVerificationSettings(guildId,selectedCaptchaVerifierId);
        const actions=captchaManagementActionRow(selectedCaptchaVerifierId,current);
        return [...categorySelect,...captchaTopRows,row,actions];
      }
      return [...categorySelect, row];
    }
    if(category==="community"&&target==="alliances")return [...categorySelect,targetRow,...(securitySubtargetRow ? [securitySubtargetRow] : []),...allianceDashboardRows(guildId)];
    if(category==="community"&&target==="giveaway"){
      const menu=new StringSelectMenuBuilder().setCustomId("molly_dash_giveaway_action").setPlaceholder("Administrar sorteos")
        .addOptions([{label:"Crear sorteo",value:"start",description:"Configurar premio, canal, duración y ganadores"},{label:"Finalizar sorteo",value:"end",description:"Cerrar un sorteo activo por ID de mensaje"}]);
      return [...categorySelect,targetRow,new ActionRowBuilder().addComponents(menu)];
    }
    if (category === "security" && target === "security_center") {
      const panelRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("molly_dashboard_open_mod").setLabel("Acciones administrativas y seguridad").setEmoji("🛡️").setStyle(ButtonStyle.Primary)
      );
      return [...categorySelect, targetRow, ...(securitySubtargetRow ? [securitySubtargetRow] : []), panelRow];
    }
    if(target==="apply")return [...categorySelect,targetRow,...(securitySubtargetRow ? [securitySubtargetRow] : []),...engagementDashboardRows(guildId,target)];
    if (category === "roles" && target === "interaction_roles") {
      const menu = new StringSelectMenuBuilder().setCustomId("molly_dash_interactionrole_action").setPlaceholder("Selecciona una acción")
        .addOptions([{label:"Crear regla",value:"add",description:"Vincular canal, mensaje, emoji y rol"},{label:"Eliminar regla",value:"remove",description:"Quitar una regla existente"},{label:"Ver reglas",value:"list",description:"Consultar las reglas configuradas"}]);
      return [...categorySelect,targetRow,...(securitySubtargetRow ? [securitySubtargetRow] : []),new ActionRowBuilder().addComponents(menu)];
    }
    if(target==="trap_action"){
      const current=config.security?.[guildId]?.trapAction||"ban";
      const row=new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("molly_dash_trap_action").setPlaceholder("Elegí qué debe hacer el Honeypot")
        .addOptions([{label:"Banear directamente",value:"ban",default:current==="ban"},{label:"Solo eliminar el mensaje",value:"delete",default:current==="delete"}]));
      return [...categorySelect,targetRow,...(securitySubtargetRow ? [securitySubtargetRow] : []),row];
    }
    if (category === "community" && ["welcome", "goodbye"].includes(target)) {
      const eventSettings = guildSettings("guildEvents", guildId);
      const currentMode = target === "welcome"
        ? (["public","private","both"].includes(eventSettings.welcomeMode) ? eventSettings.welcomeMode : "public")
        : (["public","private","both"].includes(eventSettings.goodbyeMode) ? eventSettings.goodbyeMode : "public");
      const modeRow = new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder().setCustomId("molly_dash_event_mode:" + target)
          .setPlaceholder("Modalidad de envío")
          .addOptions([
            {label:"Pública",value:"public",description:"Solo en el canal del servidor",default:currentMode==="public"},
            {label:"Privada",value:"private",description:"Solo por mensaje directo",default:currentMode==="private"},
            {label:"Ambas",value:"both",description:"En el canal y por mensaje directo",default:currentMode==="both"}
          ])
      );
      const privateRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("molly_dash_event_private:" + target)
          .setLabel(target === "welcome" ? "Editar mensaje privado" : "Editar despedida privada")
          .setStyle(ButtonStyle.Secondary)
      );
      return [...categorySelect, targetRow, modeRow, ...eventEditorRows(guildId, target), privateRow];
    }
    if(target==="welcome_mode"){
      const current=guildSettings("guildEvents",guildId).welcomeMode||"public";
      const row=new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("molly_dash_welcome_mode").setPlaceholder("Elegí cómo se enviará la bienvenida").addOptions([{label:"Pública",value:"public",description:"Solo en el canal del servidor",default:current==="public"},{label:"Privada",value:"private",description:"Solo por mensaje directo",default:current==="private"},{label:"Ambas",value:"both",description:"En el canal y por mensaje directo",default:current==="both"}]));
      return [...categorySelect,targetRow,...(securitySubtargetRow ? [securitySubtargetRow] : []),row];
    }
    if(target==="welcome_dm"){
      return [...categorySelect,targetRow,...eventEditorRows(guildId,"welcomeDm")];
    }
    if (category === "community" && target === "alliances") {
      return [...categorySelect, targetRow, ...allianceDashboardRows(guildId)];
    }
    if (target === "invites") {
      return [...categorySelect, targetRow, ...eventEditorRows(guildId, "invites")];
    }
    if (target === "apply") {
      const saved = getSavedEmbeds(guildId);
      const selectedId = guildSettings("guildEvents", guildId)[target + "EmbedTemplateId"] || "";
      const options = [{label:"Quitar embed guardado",value:"none",description:"Enviar el contenido sin plantilla",default:!selectedId}];
      options.push(...saved.slice(0,24).map(item=>({label:String(item.name||"Embed guardado").slice(0,100),value:String(item.id),description:String(item.title||item.description||"Plantilla guardada").slice(0,100),default:item.id===selectedId})));
      const row = new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
        .setCustomId("molly_dash_saved_embed:"+target).setPlaceholder(selectedId ? "Embed guardado seleccionado" : (saved.length?"Vincular embed guardado":"No hay embeds guardados"))
        .addOptions(options));
      const createEmbedRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("molly_dashboard_open_event_embed:" + target).setLabel("Crear embed para esta acción").setStyle(ButtonStyle.Primary)
      );
      return [...categorySelect, targetRow, row, createEmbedRow];
    }
    const channelTarget = category==="security" && target==="verification_channel" ? target+":"+selectedCaptchaVerifierId : target;
    const channelRow = new ActionRowBuilder().addComponents(
      new ChannelSelectMenuBuilder().setCustomId("molly_dash_channel:"+channelTarget).setPlaceholder("Selecciona el canal").setChannelTypes(ChannelType.GuildText).setDisabled(!["welcome","goodbye","boost","logs","rankup","thoughts","trap","trap_notice","verification_channel","automod_logs"].includes(target))
    );
    if(category==="xp"&&target==="rankup"){
      const enabled=config.rankup?.[guildId]?.enabled===true;
      const toggleRow=new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("molly_dash_toggle:rankup")
          .setLabel(enabled?"Pausar sistema de niveles":"Activar sistema de niveles")
          .setStyle(enabled?ButtonStyle.Danger:ButtonStyle.Success)
      );
      const editRow=new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
        .setCustomId("molly_dash_rankup_action")
        .setPlaceholder("Editar mensajes y embeds de niveles")
        .addOptions([
          {label:"Editar texto de respaldo",value:"fallback_text",description:"Cambia el mensaje si no hay un embed personalizado"},
          {label:"Editar embed general",value:"general_embed",description:"Abre el editor del anuncio general de subida de nivel"},
          {label:"Crear embed para un nivel",value:"level_embed",description:"Diseña un anuncio especial para un nivel concreto"}
        ]));
      return [...categorySelect,targetRow,channelRow,toggleRow,editRow];
    }
    const canEditMessage = ["welcome","goodbye","boost","rankup","thoughts","multiplier","trap_days","captcha_settings","activity_roles"].includes(target);
    const editRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("molly_dash_edit_message:"+target).setLabel(["multiplier","thoughts","trap_days","captcha_settings","activity_roles"].includes(target)?"Editar ajustes":"Editar mensaje y embed").setStyle(ButtonStyle.Primary).setDisabled(!canEditMessage)
    );
    if (category === "security" && target === "welcome") {
      const panelRow = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_dashboard_open_mod").setLabel("Abrir centro de seguridad y moderación").setEmoji("🛡️").setStyle(ButtonStyle.Primary));
      return [...categorySelect, targetRow, ...(securitySubtargetRow ? [securitySubtargetRow] : []), panelRow];
    }
    if (category === "security") {
      if (target === "automod_logs") return [...categorySelect, targetRow, ...(securitySubtargetRow ? [securitySubtargetRow] : []), channelRow];
      if (target === "verification_channel" || target === "verification_role") {
        const current=getWebVerificationSettings(guildId,selectedCaptchaVerifierId);
        const actions=captchaManagementActionRow(selectedCaptchaVerifierId,current);
        return [...categorySelect,...captchaTopRows,...(securitySubtargetRow ? [securitySubtargetRow] : []),channelRow,actions];
      }
      if (target === "captcha_settings") {
        const current = getWebVerificationSettings(guildId,selectedCaptchaVerifierId);
        const configRow = new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder().setCustomId("molly_dash_captcha_config:"+selectedCaptchaVerifierId)
            .setPlaceholder("Método CAPTCHA o ajuste que quieres cambiar")
            .addOptions([
              {label:"Método · Código privado",value:"style:code",description:"Código de seis dígitos enviado por mensaje directo",default:current.challengeStyle==="code"},
              {label:"Método · Operación matemática",value:"style:math",description:"Resolver una operación enviada por mensaje directo",default:current.challengeStyle==="math"},
              {label:"Método · Desafío con botones",value:"style:buttons",description:"Reconstruir una palabra con botones en Discord",default:current.challengeStyle==="buttons"},
              {label:"Método · Web de espera",value:"style:web_wait",description:"Método web heredado basado en una espera",default:current.challengeStyle==="web_wait"},
              {label:"Método · Web secuencial",value:"style:web_sequence",description:"Completar una secuencia en la página de Bixie",default:current.challengeStyle==="web_sequence"},
              {label:"Método · Cloudflare Turnstile",value:"style:web_turnstile",description:"Verificación web validada por el servidor",default:current.challengeStyle==="web_turnstile"},
              {label:"Vigencia del desafío",value:"field:expiresSeconds",description:"Duración entre 60 y 1800 segundos"},
              {label:"Intentos permitidos",value:"field:maxAttempts",description:"Cantidad de intentos entre 1 y 10"},
              {label:"Espera web",value:"field:webWaitSeconds",description:"Espera entre 5 y 60 segundos"},
              {label:"Duración del rol temporal",value:"field:temporaryMinutes",description:"Duración entre 1 y 43200 minutos"}
            ])
        );
        const publishRow=captchaManagementActionRow(selectedCaptchaVerifierId,current);
        return [...categorySelect,...captchaTopRows,...(securitySubtargetRow ? [securitySubtargetRow] : []),configRow,publishRow];
      }
      if (target === "captcha_messages") {
        const current=getWebVerificationSettings(guildId,selectedCaptchaVerifierId);
        config.verificationPanelSelection ||= {};
        const selectionKey=String(guildId)+":"+selectedCaptchaVerifierId;
        const selectedPanelId=String(config.verificationPanelSelection[selectionKey]||"main");
        const selectedPanel=current.panels.find(panel=>panel.id===selectedPanelId)||current.panels[0];
        const panelSelect=new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder().setCustomId("molly_dash_captcha_panel:"+selectedCaptchaVerifierId)
            .setPlaceholder("Selecciona el embed CAPTCHA que quieres editar")
            .addOptions(current.panels.slice(0,25).map(panel=>({label:String(panel.name||"Panel").slice(0,100),value:panel.id,description:panel.id==="main"?"Panel principal · no se puede eliminar":"Embed adicional de este verificador",default:panel.id===selectedPanel.id})))
        );
        const messages = new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder().setCustomId("molly_dash_captcha_message_field:"+selectedCaptchaVerifierId).setPlaceholder("Editar un campo del embed o una respuesta")
            .addOptions([
              {label:"Título del panel",value:"verificationPanelTitle"},
              {label:"Descripción del panel",value:"verificationPanelDescription"},
              {label:"Color del panel",value:"verificationPanelColor"},
              {label:"Respuesta incorrecta",value:"verificationWrongMessage"},
              {label:"Intentos agotados",value:"verificationAttemptsExhaustedMessage"},
              {label:"Desafío vencido",value:"verificationExpiredMessage"},
              {label:"Verificación correcta",value:"verificationSuccessMessage"},
              {label:"Error al asignar roles",value:"verificationSystemErrorMessage"}
            ])
        );
        const actions=new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
          .setCustomId("molly_dash_captcha_panel_action:"+selectedCaptchaVerifierId)
          .setPlaceholder("Acciones del embed seleccionado")
          .addOptions([
            {label:"Crear otro embed CAPTCHA",value:"create",description:"Añade un diseño independiente a este verificador"},
            {label:"Eliminar embed seleccionado",value:"delete",description:"Retira el embed y su publicación; el principal está protegido"},
            {label:"Publicar / actualizar este embed",value:"publish",description:"Edita la publicación existente en vez de crear otra"},
            {label:"Publicar / actualizar todos los verificadores",value:"publish_all",description:"Actualiza las publicaciones de los perfiles activos"}
          ]));
        return [...categorySelect,...captchaTopRows,panelSelect,messages,actions];
      }
      if (target === "verification_temp_role" || target === "verification_final_role" || target === "verification_remove_role") {
        const roleTarget = target === "verification_temp_role" ? "verification_temp" : target === "verification_final_role" ? "verification_final" : "verification_remove";
        const roleRow = new ActionRowBuilder().addComponents(new RoleSelectMenuBuilder().setCustomId("molly_dash_role:"+roleTarget).setPlaceholder("5 · Elegí el rol"));
        return [...categorySelect, targetRow, ...(securitySubtargetRow ? [securitySubtargetRow] : []), roleRow];
      }
      if(target==="verification_duration"){
        const current=getWebVerificationSettings(guildId,selectedCaptchaVerifierId);
        const editRow=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_dash_edit_message:verification_duration:"+selectedCaptchaVerifierId).setLabel("Editar duración del rol temporal ("+current.temporaryMinutes+" min)").setStyle(ButtonStyle.Primary));
        return [...categorySelect,...captchaTopRows,...(securitySubtargetRow ? [securitySubtargetRow] : []),editRow];
      }
      if (target === "tagrole_role") {
        const roleRow = new ActionRowBuilder().addComponents(new RoleSelectMenuBuilder().setCustomId("molly_dash_role:tagrole").setPlaceholder("Selecciona el rol"));
        return [...categorySelect, targetRow, ...(securitySubtargetRow ? [securitySubtargetRow] : []), roleRow];
      }
     return [...categorySelect, targetRow, ...(securitySubtargetRow ? [securitySubtargetRow] : []), channelRow, editRow];
    }
    return [...categorySelect,targetRow,...(securitySubtargetRow?[securitySubtargetRow]:[]),channelRow,editRow];
  }
  return [...categorySelect, toggles];
}
function dashboardRowIds(row){
 return (row.components||[]).map(component=>String(component.data?.custom_id||component.customId||"")).join(" ");
}
function isButtonOnlyDashboardRow(row){
 const components=row?.components||[];
 return components.length>0&&components.every(component=>Number(component.data?.type??component.type)===2);
}
function fitDashboardRows(inputRows,category,target){
 const rows=[];
 for(const row of Array.isArray(inputRows)?inputRows:[]){
  const previous=rows[rows.length-1];
  if(isButtonOnlyDashboardRow(row)&&isButtonOnlyDashboardRow(previous)&&previous.components.length+(row.components||[]).length<=5){
   previous.addComponents(...row.components);
  }else rows.push(row);
 }
 // En el editor de roles CAPTCHA, el selector de tipo específico sustituye
 // al selector genérico de destino y deja sitio para el selector de rol y su botón.
 if(rows.length>5&&category==="security"&&String(target).includes("verification_roles")&&
    rows.some(row=>dashboardRowIds(row).includes("molly_dash_verification_role_kind"))){
  const redundant=rows.findIndex(row=>dashboardRowIds(row).includes("molly_dash_channel_target"));
  if(redundant>=0)rows.splice(redundant,1);
 }
 if(rows.length>5){
  const priority=row=>{
   const ids=dashboardRowIds(row);
   if(ids.includes("molly_dash_category"))return 1000;
   if(ids.includes("molly_dash_commands:"))return 980;
   if(ids.includes("molly_dash_channel_target"))return 950;
   if(ids.includes("molly_dash_security_subtarget")||ids.includes("molly_dash_verification_role_kind"))return 930;
   if(ids.includes("channel")||ids.includes("role"))return 900;
   if(isButtonOnlyDashboardRow(row))return 800;
   return 700;
  };
  const selected=new Set(rows.map((row,index)=>({row,index,priority:priority(row)}))
   .sort((a,b)=>b.priority-a.priority||a.index-b.index).slice(0,5).map(item=>item.index));
  const removed=rows.map((row,index)=>({row,index})).filter(item=>!selected.has(item.index));
  console.warn("[BIXIE][DASHBOARD] Se redujeron filas para cumplir el límite de Discord (5): "+category+"/"+target+" · "+removed.map(item=>dashboardRowIds(item.row)||"fila sin ID").join(", "));
  return rows.filter((row,index)=>selected.has(index));
 }
 return rows;
}
function dashboardRows(guildId=null,category="general",target="welcome"){
 const locale=dashboardLocale(guildId),rows=fitDashboardRows(dashboardRowsBase(guildId,category,target),category,target);
 for(const row of rows)for(const component of row.components||[]){
  const data=component.data||{};
  for(const key of ["label","placeholder","description"])if(typeof data[key]==="string")data[key]=translateDashboardText(data[key],locale);
  if(Array.isArray(data.options))for(const option of data.options){if(typeof option.label==="string")option.label=translateDashboardText(option.label,locale);if(typeof option.description==="string")option.description=translateDashboardText(option.description,locale);}
 }
 return rows;
}


export const standaloneSettingSlashCommands = [
  new SlashCommandBuilder()
    .setName("afk-embed")
    .setDescription("Editar el embed que Bixie publica cuando un miembro activa AFK.")
    .toJSON()
];


export const automationSlashCommands = [
  new SlashCommandBuilder().setName("automation").setDescription("Abre los ajustes de Chat Revival y recordatorios de bump.")
    .addSubcommand(s=>s.setName("revival").setDescription("Abre los ajustes visuales de Chat Revival."))
    .addSubcommand(s=>s.setName("bump").setDescription("Abre los ajustes visuales de recordatorios de bump."))
    .addSubcommand(s=>s.setName("status").setDescription("Consulta el estado de Chat Revival y recordatorios de bump."))
].map(command=>command.toJSON());


// ─────────────────────────────────────────────────────────────
// ROUTING · Las rutas del dashboard y comandos directos viven en commands/.
// ─────────────────────────────────────────────────────────────
const DASHBOARD_ROUTED_COMMANDS = new Set([
  // /dashboard es la entrada del panel principal, no una ruta de categoría del catálogo.
  // Debe estar aquí para que handleDashboardInteraction lo acepte y lo ejecute.
  "dashboard",
  ...CONFIGURED_DASHBOARD_ROUTED_COMMANDS,
  ...standaloneSettingSlashCommands
    .map(command => String(command.name || "").toLowerCase())
    .filter(name => name && name !== "afk-embed")
]);

// Identifica entradas de paneles que deben resolverse antes de handlers de acciones.
// Los subcomandos de ejecución (ban, enable, create, start, etc.) siguen su flujo propio.
const DASHBOARD_ENTRY_COMMANDS = new Set([
  "dashboard", "security", "experience", "tickets", "server", "tools", "economy"
]);
const DASHBOARD_ENTRY_SUBCOMMANDS = Object.freeze({
  community: ["panel"],
  roles: ["panel"]
});
export function isDashboardEntryCommand(interaction) {
  if (!interaction?.isChatInputCommand?.()) return false;
  const name = String(interaction.commandName || "").toLowerCase();
  if (DASHBOARD_ENTRY_COMMANDS.has(name)) return true;
  const allowed = DASHBOARD_ENTRY_SUBCOMMANDS[name];
  if (!allowed) return false;
  return allowed.includes(interaction.options.getSubcommand(false));
}


async function syncSlashCommandScope(rest, route, expectedCommands, scopeLabel) {
  const expectedNames = new Set(
    (expectedCommands || []).map(command => String(command?.name || "").trim().toLowerCase()).filter(Boolean)
  );
  const registeredBefore = await rest.get(route);
  const obsolete = registeredBefore.filter(command =>
    !expectedNames.has(String(command?.name || "").trim().toLowerCase())
  );

  // Discord puede conservar comandos de versiones anteriores en el alcance global
  // o en un servidor. Se eliminan explícitamente antes de publicar el catálogo actual.
  for (const command of obsolete) {
    await rest.delete(route + "/" + command.id);
  }

  await rest.put(route, { body: expectedCommands });
  const published = await rest.get(route);
  const publishedNames = new Set(published.map(command => String(command?.name || "").trim().toLowerCase()));
  const missing = [...expectedNames].filter(name => !publishedNames.has(name));
  const unexpected = [...publishedNames].filter(name => !expectedNames.has(name));
  if (missing.length || unexpected.length) {
    throw new Error(
      "[BIXIE][SLASH] Catálogo incorrecto en " + scopeLabel +
      ". Faltan: " + (missing.join(", ") || "ninguno") +
      "; sobran: " + (unexpected.join(", ") || "ninguno") + "."
    );
  }

  return { published, removed: obsolete.map(command => String(command?.name || "").toLowerCase()) };
}

function findSlashOptionOrderIssues(commands) {
  const issues = [];
  const inspectOptions = (commandName, options, path) => {
    let optionalOptionSeen = false;
    for (let index = 0; index < (options || []).length; index++) {
      const option = options[index];
      const isSubcommand = option.type === 1 || option.type === 2;
      if (!isSubcommand) {
        const required = option.required === true;
        if (!required) optionalOptionSeen = true;
        else if (optionalOptionSeen) issues.push("/" + commandName + " " + path + "[" + index + "] (" + option.name + ")");
      }
      if (Array.isArray(option.options)) {
        inspectOptions(commandName, option.options, path + "[" + index + "].options");
      }
    }
  };
  for (const command of commands || []) {
    if (Array.isArray(command.options)) inspectOptions(String(command.name || "comando"), command.options, "options");
  }
  return issues;
}

export async function registerDashboard(client, options = {}) {
  // El arranque sincroniza todos los servidores y el catálogo global. Cuando Bixie
  // entra en un servidor nuevo, solo se publica allí el catálogo administrativo.
  const connectedGuildIds = [...client.guilds.cache.keys()].map(String);
  const requestedGuildIds = Array.isArray(options.guildIds) ? options.guildIds.map(String) : null;
  const targetGuildIds = requestedGuildIds
    ? [...new Set(requestedGuildIds)].filter(id => connectedGuildIds.includes(id))
    : connectedGuildIds;
  const syncGlobalCommands = options.syncGlobal !== false;
  if (!process.env.TOKEN) {
    console.error("[BIXIE] No se sincronizaron comandos: falta TOKEN.");
    return;
  }
  try {
    const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);
    const commands = [{"name":"help","description":"Open the interactive help guide with commands, examples and setup steps."},{"name":"dashboard","description":"Open the private panel to manage Bixie in this server.","default_member_permissions":"32"},{"name":"embed","description":"Abre el creador interactivo de embeds en este canal.","default_member_permissions":"8192"},{"name":"autoreact","description":"Manage emojis Bixie applies when it detects words or phrases.","default_member_permissions":"32","options":[{"type":1,"name":"add","description":"Save a word or phrase and the emoji Bixie will add when it is detected.","options":[{"type":3,"name":"word","description":"Text to look for in the message.","required":true},{"type":3,"name":"emoji","description":"Emoji Bixie should react with.","required":true}]},{"type":1,"name":"remove","description":"Delete the auto-reaction rule for a word or phrase.","options":[{"type":3,"name":"word","description":"Text to remove.","required":true}]},{"type":1,"name":"list","description":"View the active auto-reaction rules in this server."}]},{"name":"verification","description":"Configure CAPTCHA and the roles members receive when they verify.","default_member_permissions":"268435488","options":[{"type":1,"name":"setup","description":"Choose the channel, role and CAPTCHA options for new members.","options":[{"type":7,"name":"channel","description":"Public channel where members will complete verification.","required":true,"channel_types":[0]},{"type":8,"name":"role","description":"Role given to members who complete verification.","required":true},{"type":8,"name":"temporary_role","description":"Temporary role assigned when a member joins the server.","required":false},{"type":8,"name":"final_role","description":"Role given when the temporary period ends.","required":false},{"type":8,"name":"remove_role","description":"Role removed after CAPTCHA is completed.","required":false},{"type":4,"name":"duration_minutes","description":"Temporary role duration after joining, in minutes.","required":false,"min_value":1,"max_value":43200},{"type":3,"name":"style","description":"CAPTCHA challenge type.","required":false,"choices":[{"name":"Private code","value":"code"},{"name":"Math challenge","value":"math"},{"name":"Button challenge","value":"buttons"},{"name":"Web · Button sequence","value":"web_sequence"},{"name":"Web · Cloudflare Turnstile","value":"web_turnstile"}]}]},{"type":1,"name":"disable","description":"Disable CAPTCHA without deleting its saved settings."},{"type":1,"name":"status","description":"View the verification channel, roles and current status."},{"type":1,"name":"panel","description":"Open the interactive dashboard for this feature."}]},{"name":"bump-reminder","description":"View when the next bump reminder is due."},{"name":"register","description":"List this server in the public Bixie Servers directory.","default_member_permissions":"32"},{"name":"bump","description":"Feature this server on Bixie Servers; this is not the DISBOARD reminder."},{"name":"profile","description":"View your public profile or another person's profile and statistics.","options":[{"type":6,"name":"user","description":"User to view.","required":false}]},{"name":"voice","description":"Connect Bixie to or disconnect it from your voice channel.","options":[{"type":1,"name":"join","description":"Connect Bixie to your current voice channel."},{"type":1,"name":"leave","description":"Disconnect Bixie from the server's voice channel."}]},{"name":"invite","description":"Generate an invite link with recommended or administrator permissions.","options":[{"type":3,"name":"permissions","description":"Choose the permissions included in the invite link.","required":false,"choices":[{"name":"Recommended","value":"basic"},{"name":"Administrator","value":"admin"}]}]},{"name":"leaderboard","description":"View the member leaderboard by experience and level."},{"name":"rank","description":"Consulta tu rango o el de otro miembro.","options":[{"type":6,"name":"user","description":"Miembro cuyo rango quieres consultar.","required":false}]},{"name":"ping","description":"Check Bixie's latency."},{"name":"placeholders","description":"View placeholders for custom messages and supported embeds."},{"name":"upload-file","description":"Save an attachment and get a public Discord link.","options":[{"type":11,"name":"file","description":"Image, GIF, video or document. Do not attach private files.","required":true}]},{"name":"security-config","description":"Configure Honeypot and custom anti-spab; view the overall status with /security.","default_member_permissions":"32","options":[{"type":1,"name":"configure","description":"Set the honeypot channel, action and anti-spam filter limits.","options":[{"type":7,"name":"honeypot_channel","description":"Honeypot channel that should not be used normally.","required":false,"channel_types":[0]},{"type":3,"name":"honeypot_action","description":"Action Bixie will take when activity is detected in that channel.","required":false,"choices":[{"name":"Ban immediately","value":"ban"},{"name":"Delete the message only","value":"delete"}]},{"type":4,"name":"history_days","description":"Days of messages to delete when banning (0–7).","required":false,"min_value":0,"max_value":7},{"type":5,"name":"anti_spam","description":"Enable or disable repeated-message detection.","required":false},{"type":4,"name":"max_messages","description":"Maximum messages allowed in a six-second window.","required":false,"min_value":3,"max_value":20},{"type":4,"name":"timeout_minutes","description":"Timeout duration applied by the anti-spam filter.","required":false,"min_value":1,"max_value":1440}]}]},{"name":"tag-role","description":"Configure the automatic role for members with a server tag.","default_member_permissions":"32","options":[{"type":1,"name":"set","description":"Set the role Bixie assigns when a server tag is detected.","options":[{"type":8,"name":"role","description":"Role to assign.","required":true}]},{"type":1,"name":"disable","description":"Disable automatic role assignment."}]},{"name":"rankup","description":"Activa, desactiva o consulta el sistema de niveles de este servidor.","default_member_permissions":"32","options":[{"type":1,"name":"enable","description":"Activa la obtención de XP, niveles y recompensas."},{"type":1,"name":"disable","description":"Pausa el sistema sin borrar niveles ni recompensas."},{"type":1,"name":"status","description":"Consulta el estado del sistema de niveles."}]},{"name":"interactionrole","description":"Link message reactions to roles members can obtain.","default_member_permissions":"268435456"},{"name":"giveaway","description":"Create a community giveaway with buttons and manage its end.","default_member_permissions":"32","options":[{"type":1,"name":"start","description":"Start a giveaway.","options":[{"type":7,"name":"channel","description":"Channel where the giveaway will be posted.","required":true,"channel_types":[0]},{"type":3,"name":"prize","description":"A clear description of the giveaway prize.","required":true},{"type":4,"name":"duration_minutes","description":"Giveaway duration in minutes (1–10,080).","required":true,"min_value":1,"max_value":10080},{"type":4,"name":"winners","description":"Number of winners, if specified (1–10).","required":false,"min_value":1,"max_value":10}]},{"type":1,"name":"end","description":"End an active giveaway using the published message ID.","options":[{"type":3,"name":"message_id","description":"Giveaway message ID.","required":true}]}]},{"name":"alliances","description":"Abre la configuración del sistema de alianzas.","default_member_permissions":"32"},{"name":"community","description":"Open community controls and test community events.","default_member_permissions":"32","options":[{"type":1,"name":"test","description":"Send a test of a community event.","options":[{"type":3,"name":"event","description":"Event to test.","required":true,"choices":[{"name":"Welcome","value":"welcome"},{"name":"Goodbye","value":"goodbye"},{"name":"Boost","value":"boost"},{"name":"Private welcome","value":"welcomeDm"},{"name":"Logs","value":"logs"}]}]}]},{"name":"security","description":"Open the security centre, CAPTCHA, AutoMod, Honeypot and moderation.","default_member_permissions":"32"},{"name":"experience","description":"Configure XP, levels, announcements, rewards and activity.","default_member_permissions":"32"},{"name":"server","description":"Manage server listing, visibility, bumps and server details.","default_member_permissions":"32"},{"name":"tools","description":"Open embeds, counters, auto-reactions and tools.","default_member_permissions":"32"},{"name":"economy","description":"Abre el panel de Economía para configurar el mercado del servidor.","default_member_permissions":"32"},{"name":"social","description":"Open your Social hub for profiles, connections and interactions."}];
    // Solo los comandos de acciones sociales se publican globalmente.
    // Todos los comandos administrativos, de comunidad y configuración quedan por servidor.
    const allCommands = [...commands, ...standaloneSettingSlashCommands, ...avatarSlashCommands, { name: "community-test", description: "Envía una vista previa de un evento de comunidad.", default_member_permissions: "32", options: [{ type: 3, name: "event", description: "Evento que quieres probar.", required: true, choices: [{name:"Bienvenida",value:"welcome"},{name:"Despedida",value:"goodbye"},{name:"Boost",value:"boost"},{name:"Bienvenida privada",value:"welcomeDm"},{name:"Registros",value:"logs"}] }] }, ticketsSlashCommand, ...birthdaySlashCommands, ...prefixSlashCommands, ...economySlashCommands, ...raceSlashCommands, ...serverToolSlashCommands, ...moderationSlashCommands, ...purgeSlashCommands, ...temporaryVoiceSlashCommands, ...babelTowerSlashCommands, ...scheduledRoleSlashCommands, ...interactionSlashCommands, ...engagementSlashCommands, ...automationSlashCommands, ...multiServerSlashCommands, ...communityAutomationSlashCommands, ...socialSlashCommands, ...botProfileSlashCommands];
    // Accesos directos de uso frecuente: no deben convertirse en subcomandos de /configure ni retirarse del catálogo.
    // TTS se publica por separado como comando global desde ttsSlashCommands.
    const coreStandaloneCommandNames = new Set(CORE_STANDALONE_COMMAND_NAMES);
    const retiredCommands = new Set([
      "configure","set","market","prefix","counter","counting","autoreact","automessage-panel",
      "configurar","setgoodbye","setwelcome","setbye","setboost","recordatorio","imageurl","tagrole",
      "community-setup","serverstatus","community-test","role","alliances","apply","automation",
      "economy-dashboard","security-config","tag-role","interactionrole","verification","automod","mod-panel",
      "setwelcome","setbye","setboost","welcome-settings","goodbye-settings","private-welcome-settings",
      "boost-settings","logs-settings","roles-settings","reaction-roles","activity-roles","tag-roles",
      "self-roles","security-settings","captcha-settings","honeypot-settings","automod-settings",
      "moderation-settings","levels-settings","community-settings","giveaway-settings","tools-settings",
      "tickets-settings","server-settings","economy-settings","revival-settings","bump-settings",
      "welcome","goodbye","community-test","setgoodbye","community-setup","serverstatus"
    ]);
    // Los módulos funcionales se agregan después del catálogo histórico y, por tanto,
    // su definición es la canónica cuando un nombre aparece más de una vez.
    const commandByName = new Map();
    for (const rawCommand of allCommands) {
      const command = localizeSlashCommand(rawCommand);
      const name = String(command?.name || "").toLowerCase();
      // El manifiesto JSON es la lista blanca canónica. Un módulo antiguo no puede
      // volver a publicar una raíz solo porque su definición siga en el código.
      if (name && coreStandaloneCommandNames.has(name) && !retiredCommands.has(name)) {
        commandByName.set(name, command);
      }
    }
    // Restore the complete personal interaction catalog after the legacy retirement filter.
    for (const rawCommand of [...interactionSlashCommands]) {
      const command = localizeSlashCommand(rawCommand);
      const name = String(command?.name || "").toLowerCase();
      if (name) commandByName.set(name, command);
    }
    // Las entradas del dashboard usan nombres de categoría; las acciones reales siguen en sus comandos específicos.
    const communityCommand = commandByName.get("community");
    if (communityCommand) {
      commandByName.set("community", {
        ...communityCommand,
        default_member_permissions: String(PermissionFlagsBits.ManageGuild | PermissionFlagsBits.ManageMessages | PermissionFlagsBits.ManageRoles | PermissionFlagsBits.ModerateMembers),
        options: [
          ...(Array.isArray(communityCommand.options) ? communityCommand.options.filter(option => option.name !== "test" && option.name !== "apply") : []),
          {
            type: 1, name: "test", description: "Envía una vista previa del evento que elijas.",
            options: [{
              type: 3, name: "event", description: "Evento que quieres probar.", required: true,
              choices: [
                { name: "Bienvenida", value: "welcome" },
                { name: "Despedida", value: "goodbye" },
                { name: "Impulso", value: "boost" },
                { name: "Bienvenida privada", value: "welcomeDm" },
                { name: "Registros", value: "logs" }
              ]
            }]
          },
          { type: 1, name: "panel", description: "Abre los ajustes de comunidad de este servidor." }
        ]
      });
    }
    const missingStandaloneDefinitions = [...coreStandaloneCommandNames].filter(name => !commandByName.has(name));
    if (missingStandaloneDefinitions.length) {
      throw new Error("[BIXIE][SLASH] Hay comandos marcados como independientes sin definición Slash: " + missingStandaloneDefinitions.join(", "));
    }
    const activeCommands = [...commandByName.values()];
    const activeNames = activeCommands.map(command => String(command.name).toLowerCase());
    const duplicateCommandNames = [...new Set(activeNames.filter((name,index)=>activeNames.indexOf(name)!==index))];
    if (duplicateCommandNames.length) throw new Error("No se pudo depurar el catálogo Slash: "+duplicateCommandNames.join(", "));

    // TTS y las interacciones son comandos personales globales; se mantienen también sus variantes con prefijo.
    const personalGlobalCommands = [...interactionSlashCommands, ...ttsSlashCommands];
    const globalCommandNames = new Set(personalGlobalCommands.map(command => String(command.name).toLowerCase()));
    // Discord admite como máximo 100 comandos globales y 100 por servidor.
    // Solo se publican comandos de servidor; el catálogo global personal se limpia.
    const personalCommandCatalog = [...personalGlobalCommands]
      .map(command => localizeSlashCommand(command));
    const personalNames = personalCommandCatalog.map(command => String(command.name || "").toLowerCase());
    const missingPersonalDefinitions = [...globalCommandNames].filter(name => !personalNames.includes(name));
    if (missingPersonalDefinitions.length) {
      throw new Error("Faltan definiciones del catálogo personal global: " + missingPersonalDefinitions.join(", "));
    }
    const duplicatePersonalNames = [...new Set(personalNames.filter((name, index) => personalNames.indexOf(name) !== index))];
    if (duplicatePersonalNames.length) {
      throw new Error("Hay comandos personales globales duplicados: " + duplicatePersonalNames.join(", "));
    }
    // Los nombres de comandos y subcomandos quedan en inglés; descripciones y campos visibles se localizan al español.
    const interactionCommandNames = new Set(
      interactionSlashCommands.map(command => String(command.name || "").toLowerCase())
    );
    // Las interacciones son globales y admiten instalación en servidores o por usuarios.
    // Se limitan a servidores y MD privados para mantener respuestas compatibles con el módulo.
    // TTS sigue siendo global, pero solo está disponible cuando Bixie se instala en un servidor.
    const globalCommands = personalCommandCatalog.map(command => {
      const isInteraction = interactionCommandNames.has(String(command.name || "").toLowerCase());
      return {
        ...command,
        default_member_permissions: null,
        integration_types: isInteraction ? [0, 1] : [0],
        contexts: isInteraction ? [0, 1, 2] : [0]
      };
    });
    const guildCommands = activeCommands
      .filter(command => !globalCommandNames.has(String(command.name).toLowerCase()))
      .map(command => ({
        ...localizeSlashCommand(command),
        integration_types: [0],
        contexts: [0]
      }));

    const optionOrderIssues = findSlashOptionOrderIssues([...globalCommands, ...guildCommands]);
    if (optionOrderIssues.length) {
      throw new Error("[BIXIE][SLASH] Opciones obligatorias después de opcionales: " + optionOrderIssues.join(", "));
    }
    if (globalCommands.length > 100) {
      throw new Error("El catálogo personal supera el límite global de Discord: "+globalCommands.length+"/100.");
    }
    const removedRemoteCommands = [];
    if (syncGlobalCommands) {
      const globalRoute = Routes.applicationCommands(client.user.id);
      const globalSync = await syncSlashCommandScope(rest, globalRoute, globalCommands, "el registro global");
      const publishedGlobal = globalSync.published;
      removedRemoteCommands.push(...globalSync.removed);
      const expectedGlobalNames = new Set(globalCommands.map(command => command.name));
      const publishedGlobalNames = new Set(publishedGlobal.map(command => command.name));
      const requiredInteractionNames = new Set(interactionSlashCommands.map(command => String(command.name).toLowerCase()));
      const missingInteractions = [...requiredInteractionNames].filter(name => !publishedGlobalNames.has(name));
      if (missingInteractions.length) {
        throw new Error("Faltan comandos de interacción en el registro global de Discord: " + missingInteractions.join(", "));
      }
      const publishedGlobalByName = new Map(publishedGlobal.map(command => [String(command.name).toLowerCase(), command]));
      const interactionsWithWrongScope = [...requiredInteractionNames].filter(name => {
        const command = publishedGlobalByName.get(name);
        const installations = Array.isArray(command?.integration_types) ? command.integration_types.map(Number) : [];
        const contexts = Array.isArray(command?.contexts) ? command.contexts.map(Number) : [];
        return !installations.includes(0) || !installations.includes(1) || !contexts.includes(0) || !contexts.includes(1) || !contexts.includes(2);
      });
      if (interactionsWithWrongScope.length) {
        throw new Error("Las siguientes interacciones no admiten instalación en servidor/usuario y contextos de servidor, MD con Bixie y MD privadas: " + interactionsWithWrongScope.join(", "));
      }
      const missingGlobal = [...expectedGlobalNames].filter(name => !publishedGlobalNames.has(name));
      const unexpectedGlobal = [...publishedGlobalNames].filter(name => !expectedGlobalNames.has(name));
      if (missingGlobal.length || unexpectedGlobal.length) {
        throw new Error("Verificación global incorrecta. Faltan: "+missingGlobal.join(", ")+"; sobran: "+unexpectedGlobal.join(", "));
      }
    }

    if (guildCommands.length > 100) {
      throw new Error("Los comandos personales globales quedaron publicados y verificados, pero el catálogo administrativo supera el límite por servidor de Discord: "+guildCommands.length+"/100. Se requiere depurar el catálogo administrativo antes de sincronizarlo.");
    }

    // Publica y verifica cada servidor de forma independiente: un servidor con Missing Access
    // no debe impedir la limpieza de los demás registros que sí podemos administrar.
    const synchronizedGuildIds = [];
    const guildSyncFailures = [];
    for (const guildId of targetGuildIds) {
      try {
        const guildRoute = Routes.applicationGuildCommands(client.user.id, guildId);
      const guildSync = await syncSlashCommandScope(rest, guildRoute, guildCommands, "el servidor " + guildId);
      const publishedGuild = guildSync.published;
      removedRemoteCommands.push(...guildSync.removed);
      const publishedEmbedCommand = publishedGuild.find(command => String(command.name).toLowerCase() === "embed");
      if (!publishedEmbedCommand) {
        throw new Error("No se publicó /embed en el servidor " + guildId + ".");
      }
      if (Array.isArray(publishedEmbedCommand.options) && publishedEmbedCommand.options.length > 0) {
        throw new Error("Discord conserva una definición antigua de /embed con opciones. Se esperaba un comando sin ID ni canal en el servidor " + guildId + ".");
      }
      const removedDuplicateCommands = ["setwelcome","setbye","setboost","setgoodbye","community-test","apply","alliances","automation","security-config","verification","tag-role","interactionrole","automod","counter","counting","autoreact","prefix","economy-dashboard","market","configure","set","welcome-settings","goodbye-settings","private-welcome-settings","boost-settings","logs-settings","roles-settings","reaction-roles","activity-roles","tag-roles","self-roles","security-settings","captcha-settings","honeypot-settings","automod-settings","moderation-settings","levels-settings","community-settings","giveaway-settings","tools-settings","tickets-settings","server-settings","economy-settings","revival-settings","bump-settings"];
      const stillPublishedDuplicates = removedDuplicateCommands.filter(name =>
        publishedGuild.some(command => String(command.name).toLowerCase() === name)
      );
      if (stillPublishedDuplicates.length) {
        throw new Error("Discord todavía publica atajos duplicados que deben retirarse en el servidor " + guildId + ": " + stillPublishedDuplicates.join(", "));
      }
      const expectedGuildNames = new Set(guildCommands.map(command => command.name));
      const publishedGuildNames = new Set(publishedGuild.map(command => command.name));
      const misplacedGlobalCommands = [...globalCommandNames].filter(name => publishedGuildNames.has(name));
      if (misplacedGlobalCommands.length) {
        throw new Error("Los comandos personales globales no deben duplicarse en servidores: " + misplacedGlobalCommands.join(", "));
      }
      const missingGuild = [...expectedGuildNames].filter(name => !publishedGuildNames.has(name));
      const unexpectedGuild = [...publishedGuildNames].filter(name => !expectedGuildNames.has(name));
      if (missingGuild.length || unexpectedGuild.length) {
        throw new Error("Verificación incorrecta en el servidor "+guildId+". Faltan: "+missingGuild.join(", ")+"; sobran: "+unexpectedGuild.join(", "));
      }
        synchronizedGuildIds.push(guildId);
      } catch (error) {
        const detail = "Servidor " + guildId + ": " + String(error?.message || error);
        guildSyncFailures.push(detail);
        console.error("[BIXIE][SLASH] No se pudo sincronizar este servidor; se continuará con los demás:", detail);
      }
    }
    if (guildSyncFailures.length) {
      throw new Error("No se pudieron verificar todos los catálogos por servidor. Sincronizados: " +
        synchronizedGuildIds.length + "/" + targetGuildIds.length + ". Errores: " + guildSyncFailures.join(" | "));
    }
    const removedNames = [...new Set(removedRemoteCommands)].filter(Boolean);
    console.log("[BIXIE][SLASH] "+(syncGlobalCommands ? "Verificados "+globalCommands.length+" comandos globales ("+interactionSlashCommands.length+" de interacciones y "+ttsSlashCommands.length+" de TTS) y " : "Sincronización puntual sin cambios al catálogo global; ")+guildCommands.length+" comandos administrativos en "+synchronizedGuildIds.length+"/"+targetGuildIds.length+" servidores. Comandos obsoletos retirados: "+(removedNames.join(", ") || "ninguno")+".");
  } catch (error) {
    console.error("[BIXIE] No se pudieron sincronizar los comandos slash:", error);
  }
}


function guildSettings(bucket, guildId) {
  config[bucket][guildId] ||= {};
  return config[bucket][guildId];
}
async function publishHoneypotNotice(guild, settings) {
  if (!settings?.trapChannelId) return;
  const destinationId = settings.trapNoticeDestinationId || settings.trapChannelId;
  const channel = await guild.channels.fetch(destinationId).catch(() => null);
  if (!channel?.isTextBased()) return;
  const action = settings.trapAction || "ban";
  const warning = action === "ban"
    ? "Cualquier miembro sin permisos de moderación que escriba en el canal señuelo será baneado automáticamente."
    : action === "timeout"
      ? "Cualquier miembro sin permisos de moderación que escriba en el canal señuelo recibirá una restricción temporal."
      : "Los mensajes de miembros sin permisos de moderación enviados al canal señuelo serán eliminados automáticamente.";
  const mode = settings.trapNoticeMode === "message" ? "message" : "embed";
  let payload;
  if (mode === "message") {
    payload = { content: resolveBixieEmojiText(String(settings.trapNoticeMessage || warning)).slice(0, 1900), embeds: [] };
  } else {
    const rawColor = String(settings.trapEmbedColor || "E7A1A1").replace(/^#/, "");
    const color = /^[0-9a-f]{6}$/i.test(rawColor) ? Number.parseInt(rawColor, 16) : 0xE7A1A1;
    const embed = new EmbedBuilder().setColor(color)
      .setTitle(resolveBixieEmojiText(String(settings.trapEmbedTitle || "⚠️ Canal protegido por Honeypot")).slice(0, 256))
      .setDescription(resolveBixieEmojiText(String(settings.trapEmbedDescription || warning)).slice(0, 4096))
      .addFields(
        { name: "Canal trampa", value: "<#" + settings.trapChannelId + ">", inline: true },
        { name: "Usuarios baneados", value: String(Number(getGuildState(guild.id).honeypotBans) || 0), inline: true }
      )
      .setFooter({ text: resolveBixieEmojiText(String(settings.trapEmbedFooter || "Bixie • Seguridad del servidor")).slice(0, 2048) });
    if (settings.trapEmbedAuthor) embed.setAuthor({ name: resolveBixieEmojiText(String(settings.trapEmbedAuthor)).slice(0, 256), ...(settings.trapEmbedAuthorIcon ? { iconURL: settings.trapEmbedAuthorIcon } : {}) });
    if (settings.trapEmbedThumbnail) embed.setThumbnail(settings.trapEmbedThumbnail);
    const configuredImage=String(settings.trapEmbedImage||"");
    const imageUrl=isBixieDefaultHoneypotImage(configuredImage)
      ? await resolveBixieImageAsset(guild.client,"honeypot")
      : configuredImage;
    embed.setImage(imageUrl);
    payload = { content: null, embeds: [embed] };
  }
  const previousChannelId = settings.trapNoticeChannelId || "";
  let notice = null;
  if (settings.trapNoticeMessageId && previousChannelId === channel.id) {
    notice = await channel.messages.fetch(settings.trapNoticeMessageId).catch(() => null);
  } else if (settings.trapNoticeMessageId && previousChannelId && previousChannelId !== channel.id) {
    const previousChannel = await guild.channels.fetch(previousChannelId).catch(() => null);
    const previousNotice = previousChannel?.isTextBased() ? await previousChannel.messages.fetch(settings.trapNoticeMessageId).catch(() => null) : null;
    await previousNotice?.delete().catch(() => {});
  }
  if (notice) await notice.edit(payload).catch(error => console.error("[BIXIE] No pude editar el aviso Honeypot:", error.message));
  else notice = await channel.send(payload).catch(error => { console.error("[BIXIE] No pude publicar el aviso Honeypot:", error.message); return null; });
  if (notice) {
    settings.trapNoticeChannelId = channel.id;
    settings.trapNoticeMessageId = notice.id;
    saveConfig();
  }
}
async function refreshHoneypotNotice(guild, settings) {
  await publishHoneypotNotice(guild, settings);
}
// Receive Discord-native AutoMod executions and write a concise audit entry.
// The channel is configured independently for each guild from /dashboard.
export async function handleAutoModerationAction(execution) {
  const guild = execution.guild;
  if (!guild) return;
  const settings = guildSettings("security", guild.id);
  if (!settings.autoModLogChannelId) return;
  const channel = await guild.channels.fetch(settings.autoModLogChannelId).catch(() => null);
  if (!channel?.isTextBased()) return;
  const actionType = execution.action?.type ?? "desconocida";
  const actionNames = { 1: "Bloqueo de mensaje", 2: "Envío de alerta", 3: "Timeout", 4: "Bloqueo de interacción" };
  const fields = [
    { name: "Regla", value: String(execution.ruleName || execution.ruleId || "Regla de AutoMod").slice(0, 256), inline: true },
    { name: "Acción", value: actionNames[actionType] || String(actionType), inline: true },
    { name: "Usuario", value: execution.userId ? "<@" + execution.userId + "> (`" + execution.userId + "`)" : "No disponible", inline: false },
    { name: "Canal", value: execution.channelId ? "<#" + execution.channelId + ">" : "No disponible", inline: true }
  ];
  const embed = new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("🛡️ AutoMod de Discord · Acción detectada")
    .setDescription("Discord ha ejecutado una acción de una regla nativa de AutoMod.")
    .addFields(fields).setTimestamp();
  if (execution.messageId && execution.channelId) embed.addFields({ name: "Mensaje", value: "[Abrir mensaje](https://discord.com/channels/" + guild.id + "/" + execution.channelId + "/" + execution.messageId + ")" });
  await channel.send({ embeds: [embed], allowedMentions: { parse: [] } }).catch(error => console.error("[BIXIE] No se pudo enviar el registro de AutoMod:", error.message));
}

async function sendConfiguredLog(guild, content) {
  const settings = guildSettings("guildEvents", guild.id);
  if (!settings.logChannelId) return;
  const channel = await guild.channels.fetch(settings.logChannelId).catch(() => null);
  if (channel?.isTextBased()) await channel.send({ content }).catch(() => {});
}
function fillEventThumbnail(template, guild, channel, member, roleId = null, extra = {}) {
  const avatarUrl = member?.user?.displayAvatarURL?.({ extension: "png", size: 512 }) || "";
  const source = String(template || "").replace(/\{user\}/gi, avatarUrl);
  return fillEventText(source, guild, channel, member, roleId, extra);
}
function buildManualCommunityEmbed(settings, prefix, guild, channel, member, roleId = null, extra = {}) {
  const title = settings[prefix + "EmbedTitle"] || "";
  const description = settings[prefix + "EmbedDescription"] || "";
  const footer = settings[prefix + "EmbedFooter"] || "";
  const author = settings[prefix + "EmbedAuthor"] || "";
  const authorIcon = settings[prefix + "EmbedAuthorIcon"] || "";
  const image = settings[prefix + "EmbedImage"] || "";
  const thumbnail = settings[prefix + "EmbedThumbnail"] || "";
  if (!(title || description || footer || author || authorIcon || image || thumbnail)) return null;
  const rawColor = String(settings[prefix + "EmbedColor"] || "E8A8D8").replace(/^#/, "");
  const color = /^[0-9a-f]{6}$/i.test(rawColor) ? parseInt(rawColor, 16) : BIXIE_COLORS.brand;
  const fill = value => fillEventText(value, guild, channel, member, roleId, extra);
  const renderedAuthor = author || authorIcon
    ? (author ? resolveBixieEmojiText(fill(author)).slice(0, 256) : (member?.user?.globalName || member?.user?.username || member?.username || "Usuario"))
    : "";
  const renderedTitle = title ? resolveBixieEmojiText(fill(title)).slice(0, 256) : "";
  const renderedDescription = description ? resolveBixieEmojiText(fill(description)).slice(0, 4096) : "";
  const renderedFooter = footer ? resolveBixieEmojiText(fill(footer)).slice(0, 2048) : "";
  if (getDiscordEmbedTextLength({ title:renderedTitle, description:renderedDescription, author:renderedAuthor, footer:renderedFooter }) > 6000) {
    console.warn("[BIXIE][EMBED] Se omitió un embed de evento porque los placeholders superaron el límite combinado de Discord.");
    return null;
  }
  const embed = new EmbedBuilder().setColor(color);
  if (renderedAuthor || authorIcon) {
    embed.setAuthor({ name: renderedAuthor || "Usuario", ...(authorIcon ? { iconURL: fillEventThumbnail(authorIcon, guild, channel, member, roleId, extra).slice(0, 500) } : {}) });
  }
  if (renderedTitle) embed.setTitle(renderedTitle);
  if (renderedDescription) embed.setDescription(renderedDescription);
  if (renderedFooter) embed.setFooter({ text: renderedFooter });
  if (thumbnail) embed.setThumbnail(fillEventThumbnail(thumbnail, guild, channel, member, roleId, extra));
  if (image) embed.setImage(fill(image));
  return embed;
}
function buildSavedCommunityEmbed(template, guild, channel, member, roleId = null) {
  const rawColor = String(template?.color || "E8A8D8").replace(/^#/, "");
  const color = /^[0-9a-f]{6}$/i.test(rawColor) ? Number.parseInt(rawColor, 16) : BIXIE_COLORS.brand;
  const renderedAuthor = template?.author || template?.authorIcon
    ? (template?.author
      ? resolveBixieEmojiText(fillEventText(template.author, guild, channel, member, roleId)).slice(0, 256)
      : (member?.user?.globalName || member?.user?.username || member?.username || "Usuario"))
    : "";
  const renderedTitle = template?.title ? resolveBixieEmojiText(fillEventText(template.title, guild, channel, member, roleId)).slice(0, 256) : "";
  const renderedDescription = template?.description ? resolveBixieEmojiText(fillEventText(template.description, guild, channel, member, roleId)).slice(0, 4096) : "";
  const renderedFooter = template?.footer ? resolveBixieEmojiText(fillEventText(template.footer, guild, channel, member, roleId)).slice(0, 2048) : "";
  const renderedFields = Array.isArray(template?.fields) ? template.fields.slice(0, 25).map(field => ({
    name: resolveBixieEmojiText(fillEventText(field.name || "Campo", guild, channel, member, roleId)).slice(0, 256),
    value: resolveBixieEmojiText(fillEventText(field.value || " ", guild, channel, member, roleId)).slice(0, 1024),
    inline: field.inline === true
  })) : [];
  if (getDiscordEmbedTextLength({ title:renderedTitle, description:renderedDescription, author:renderedAuthor, footer:renderedFooter, fields:renderedFields }) > 6000) return null;
  const embed = new EmbedBuilder().setColor(color);
  if (renderedAuthor) {
    embed.setAuthor({ name: renderedAuthor, ...(template?.authorIcon ? { iconURL: fillEventThumbnail(template.authorIcon, guild, channel, member, roleId).slice(0, 500) } : {}) });
  }
  if (renderedTitle) embed.setTitle(renderedTitle);
  if (renderedDescription) embed.setDescription(renderedDescription);
  if (renderedFooter) embed.setFooter({ text: renderedFooter });
  if (renderedFields.length) embed.addFields(renderedFields);
  if (template?.thumbnail) embed.setThumbnail(fillEventThumbnail(template.thumbnail, guild, channel, member, roleId));
  if (template?.image) embed.setImage(template.image);
  return embed;
}
function buildSavedEmbedButtonRows(template, guildId) {
  const buttons = Array.isArray(template?.buttons) ? template.buttons.slice(0, 5) : [];
  if (!buttons.length) return [];
  const row = new ActionRowBuilder();
  for (const [index, item] of buttons.entries()) {
    const button = new ButtonBuilder().setLabel(String(item.label || "Abrir").slice(0, 80));
    if (item.action === "url") button.setStyle(ButtonStyle.Link).setURL(item.url);
    else if (item.action === "channel") button.setStyle(ButtonStyle.Link).setURL("https://discord.com/channels/" + guildId + "/" + item.channelId);
    else {
      const style = { primary: ButtonStyle.Primary, secondary: ButtonStyle.Secondary, success: ButtonStyle.Success };
      button.setStyle(style[item.style] || ButtonStyle.Primary).setCustomId("molly:embed:" + template.id + ":" + index);
    }
    row.addComponents(button);
  }
  return [row];
}
function splitDiscordMessage(value, limit = 1900) {
  let remaining = String(value || "");
  const chunks = [];
  while (remaining.length > limit) {
    let cut = remaining.lastIndexOf("\n", limit);
    if (cut < Math.floor(limit * 0.45)) cut = remaining.lastIndexOf(" ", limit);
    if (cut < Math.floor(limit * 0.45)) cut = limit;
    chunks.push(remaining.slice(0, cut).trimEnd());
    remaining = remaining.slice(cut).trimStart();
  }
  if (remaining || !chunks.length) chunks.push(remaining);
  return chunks;
}
async function sendGuildEvent(channel, settings, prefix, fallback, guild, member, allowedUsers = []) {
  const roleId=prefix==="boost" ? settings.boostRoleId : null;
  const manualEmbed = buildManualCommunityEmbed(settings, prefix, guild, channel, member, roleId);
  const template=settings[prefix+"Message"]||fallback;
  const content=fillEventText(template,guild,channel,member,roleId);
  const chunks=splitDiscordMessage(content);
  for (let index=0; index<chunks.length; index++) {
    const payload={allowedMentions:{users:allowedUsers,roles:roleId?[roleId]:[]}};
    if(chunks[index])payload.content=chunks[index];
    if(index===0&&manualEmbed)payload.embeds=[manualEmbed];
    await channel.send(payload).catch(error=>console.warn("[BIXIE][COMMUNITY] No se pudo enviar una parte del mensaje de "+prefix+":",error.message));
  }
}
function fillEventText(template, guild, channel, member, roleId = null, extra = {}) {
  return applyPlaceholders(template, guild, channel, {
    member: member ? "<@" + member.id + ">" : "",
    user: member ? "<@" + member.id + ">" : "",
    author: member?.user?.username || member?.username || "",
    username: member?.user?.username || member?.username || "",
    userId: member?.id || "",
    memberObject: member || null,
    role: roleId ? "<@&" + roleId + ">" : "",
    ...extra
  });
}

export async function sendCommunityEventTest(client, guildId, event, userId) {
  const guild = await client.guilds.fetch(String(guildId)).catch(() => null);
  if (!guild) throw new Error("No pude acceder al servidor seleccionado.");
  const member = await guild.members.fetch(String(userId)).catch(() => null);
  if (!member) throw new Error("No pude cargar tu miembro de prueba.");
  const settings = guildSettings("guildEvents", guild.id);

  const sendPrivatePreview = async (prefix, fallback, isWelcome) => {
    const content = fillEventText(settings[prefix + "Message"] || fallback, guild, null, member);
    const chunks = splitDiscordMessage(content);
    const embed = buildManualCommunityEmbed(settings, prefix, guild, null, member);
    for (let index=0; index<chunks.length; index++) {
      const payload={content:chunks[index],allowedMentions:isWelcome?{users:[member.id]}:{parse:[]}};
      if(index===0&&embed)payload.embeds=[embed];
      await member.user.send(payload);
    }
  };

  if (event === "welcomeDm") {
    await sendPrivatePreview("welcomeDm", "¡Hola {member}! Esta es una vista previa privada.", true);
    return "Vista previa privada enviada por MD.";
  }
  if (event === "goodbyeDm") {
    await sendPrivatePreview("goodbyeDm", "Hasta luego, {member}. Esta es una vista previa de despedida privada.", false);
    return "Vista previa de despedida enviada por MD.";
  }
  if (event === "logs") {
    if (!settings.logChannelId) throw new Error("Primero configura el canal de registros.");
    const channel = await guild.channels.fetch(settings.logChannelId).catch(() => null);
    if (!channel?.isTextBased()) throw new Error("El canal de registros no está disponible.");
    await channel.send({ content: "Vista previa de registros de Bixie · " + member.user.tag + " (" + member.id + ")", allowedMentions: { parse: [] } });
    return "Vista previa de registros enviada.";
  }

  const specs = {
    welcome: { channelId: settings.welcomeChannelId, prefix: "welcome", fallback: "¡Bienvenido/a {member} a {server}! Vista previa de bienvenida." },
    goodbye: { channelId: settings.goodbyeChannelId, prefix: "goodbye", fallback: "Hasta luego, {member}. Vista previa de despedida." },
    boost: { channelId: settings.boostChannelId, prefix: "boost", fallback: "¡Gracias {member} por impulsar {server}! Vista previa de boost." }
  };
  const spec = specs[event];
  if (!spec) throw new Error("Selecciona un evento válido.");

  if (event === "welcome" || event === "goodbye") {
    const isWelcome = event === "welcome";
    const mode = isWelcome
      ? (["public", "private", "both"].includes(settings.welcomeMode) ? settings.welcomeMode : "public")
      : (["public", "private", "both"].includes(settings.goodbyeMode) ? settings.goodbyeMode : "public");
    const results = [];
    if (["public", "both"].includes(mode)) {
      if (!spec.channelId) throw new Error("Primero configura el canal público de este evento.");
      const channel = await guild.channels.fetch(spec.channelId).catch(() => null);
      if (!channel?.isTextBased() || channel.guildId !== guild.id) throw new Error("El canal configurado no está disponible en este servidor.");
      await sendGuildEvent(channel, settings, spec.prefix, spec.fallback, guild, member, isWelcome ? [member.id] : []);
      results.push("canal #" + channel.name);
    }
    if (["private", "both"].includes(mode)) {
      const dmPrefix = isWelcome ? "welcomeDm" : "goodbyeDm";
      const dmFallback = isWelcome
        ? "¡Hola {member}! Esta es una vista previa privada."
        : "Hasta luego, {member}. Esta es una vista previa de despedida privada.";
      await sendPrivatePreview(dmPrefix, dmFallback, isWelcome);
      results.push("mensaje directo");
    }
    if (!results.length) throw new Error("Selecciona una modalidad pública, privada o ambas.");
    return "Vista previa enviada: " + results.join(" y ") + ".";
  }

  if (!spec.channelId) throw new Error("Primero configura el canal de este evento.");
  const channel = await guild.channels.fetch(spec.channelId).catch(() => null);
  if (!channel?.isTextBased() || channel.guildId !== guild.id) throw new Error("El canal configurado no está disponible en este servidor.");
  await sendGuildEvent(channel, settings, spec.prefix, spec.fallback, guild, member, [member.id]);
  return "Vista previa enviada en #" + channel.name + ".";
}


function queueInviteGuildTask(guildId, task) {
  const previous = inviteGuildTaskQueues.get(String(guildId)) || Promise.resolve();
  const next = previous.catch(() => {}).then(task);
  inviteGuildTaskQueues.set(String(guildId), next);
  return next.finally(() => {
    if (inviteGuildTaskQueues.get(String(guildId)) === next) inviteGuildTaskQueues.delete(String(guildId));
  });
}
function makeInviteSnapshotRecord(invite) {
  const inviter = invite?.inviter || null;
  return {
    uses: Math.max(0, Number(invite?.uses) || 0),
    maxUses: Math.max(0, Number(invite?.maxUses) || 0),
    inviterId: String(inviter?.id || invite?.inviterId || ""),
    inviterBot: inviter ? Boolean(inviter.bot) : null,
    inviterName: String(inviter?.globalName || inviter?.username || ""),
    inviterUsername: String(inviter?.username || ""),
    inviterTag: String(inviter?.tag || ""),
    url: String(invite?.url || (invite?.code ? "https://discord.gg/" + invite.code : ""))
  };
}
function inviteSnapshotUses(value) {
  return Math.max(0, Number(typeof value === "object" && value !== null ? value.uses : value) || 0);
}
function addInviteCount(guildState, inviterId, amount = 1) {
  if (!inviterId || !Number.isFinite(amount) || amount <= 0) return;
  guildState.inviteCounts[inviterId] = Math.max(0, Number(guildState.inviteCounts[inviterId]) || 0) + amount;
}
async function syncGuildInviteSnapshot(guild, { forJoin = false } = {}) {
  const invites = await guild.invites.fetch({ cache: false });
  const guildState = getGuildState(guild.id);
  const credits = [];
  let changed = false;
  if (guildState.inviteTrackingInitialized !== true) {
    for (const invite of invites.values()) {
      if (!invite?.code) continue;
      const record = makeInviteSnapshotRecord(invite);
      guildState.inviteUseCounts[invite.code] = record;
      if (record.inviterId && record.uses > 0) addInviteCount(guildState, record.inviterId, record.uses);
    }
    guildState.inviteTrackingInitialized = true;
    saveState();
    return null;
  }
  for (const invite of invites.values()) {
    if (!invite?.code) continue;
    const record = makeInviteSnapshotRecord(invite);
    const previous = guildState.inviteUseCounts[invite.code];
    const previousUses = inviteSnapshotUses(previous);
    const delta = Math.max(0, record.uses - previousUses);
    if (delta > 0 && record.inviterId) {
      if (forJoin) credits.push({ ...record, code: invite.code, remaining: delta, expiresAt: Date.now() + 60_000 });
      else addInviteCount(guildState, record.inviterId, delta);
      changed = true;
    }
    if (!previous || previousUses !== record.uses || Number(previous?.maxUses) !== record.maxUses ||
        previous?.inviterId !== record.inviterId || previous?.url !== record.url ||
        previous?.inviterName !== record.inviterName) {
      guildState.inviteUseCounts[invite.code] = record;
      changed = true;
    }
  }
  let attribution = null;
  if (forJoin) {
    const queue = pendingInviteCredits.get(guild.id) || [];
    if (credits.length) queue.push(...credits);
    const now = Date.now();
    for (let queueIndex = queue.length - 1; queueIndex >= 0; queueIndex--) {
      if (Number(queue[queueIndex].expiresAt || 0) && Number(queue[queueIndex].expiresAt) <= now) {
        queue.splice(queueIndex, 1);
      }
    }
    const index = queue.findIndex(item => item.remaining > 0);
    if (index >= 0) {
      const selected = queue[index];
      selected.remaining -= 1;
      addInviteCount(guildState, selected.inviterId, 1);
      attribution = {
        code: selected.code,
        inviterId: selected.inviterId,
        inviterBot: typeof selected.inviterBot === "boolean" ? selected.inviterBot : null,
        inviterName: selected.inviterName,
        inviterUsername: selected.inviterUsername,
        inviterTag: selected.inviterTag,
        inviteUrl: selected.url,
        inviteCount: Math.max(0, Number(guildState.inviteCounts[selected.inviterId]) || 0)
      };
      if (selected.remaining <= 0) queue.splice(index, 1);
      changed = true;
    }
    if (queue.length) pendingInviteCredits.set(guild.id, queue);
    else pendingInviteCredits.delete(guild.id);
  }
  if (changed) saveState();
  return attribution;
}
async function resolveMemberInvite(member) {
  return queueInviteGuildTask(member.guild.id, async () => {
    try {
      return await syncGuildInviteSnapshot(member.guild, { forJoin: true });
    } catch (error) {
      if (!member.guild.__mollyInvitePermissionWarning) {
        member.guild.__mollyInvitePermissionWarning = true;
        console.warn("[BIXIE][INVITES] No se pudieron consultar invitaciones en " + member.guild.id + ". Comprueba que Bixie tenga Gestionar servidor:", error.message);
      }
      return null;
    }
  });
}
async function sendInviteJoinNotice(member, attribution) {
  if (!attribution?.inviterId) return;
  const settings = guildSettings("guildEvents", member.guild.id);
  if (settings.invitesEnabled !== true || !settings.invitesChannelId) return;
  const channel = await member.guild.channels.fetch(String(settings.invitesChannelId)).catch(() => null);
  if (!channel?.isTextBased() || channel.guildId !== member.guild.id) return;
  const inviterMention = "<@" + attribution.inviterId + ">";
  const customMessage = String(settings.invitesMessage || "").trim();
  const defaultMessage = !customMessage || customMessage === DEFAULT_INVITE_MESSAGE;
  const allowedMentions = { parse: [], users: [member.id, attribution.inviterId] };
  if (defaultMessage) {
    const fields = [
      { name: "Miembro invitado", value: "<@" + member.id + ">", inline: true },
      { name: "Invitador", value: inviterMention, inline: true },
      { name: "Invitaciones atribuidas al invitador", value: String(attribution.inviteCount), inline: true }
    ];
    if (attribution.code) fields.push({ name: "Código utilizado", value: String(attribution.code).slice(0, 80), inline: true });
    const inviteEmbed = buildBixieEmbed({
      title: "Invitación utilizada",
      description: "Se registró una nueva entrada en **" + String(member.guild.name || "esta comunidad").slice(0, 100) + "** mediante un enlace de invitación.",
      color: BIXIE_COLORS.brand,
      category: "community",
      fields,
      image: await resolveBixieImageAsset(member.client || member.guild.client, "invitationBanner"),
      footer: "Bixie · Seguimiento de invitaciones"
    });
    await channel.send({ embeds: [inviteEmbed], allowedMentions })
      .catch(error => console.warn("[BIXIE][INVITES] No se pudo publicar el aviso de entrada:", error.message));
    return;
  }

  const content = applyPlaceholders(customMessage, member.guild, channel, {
    member: "<@" + member.id + ">",
    user: "<@" + member.id + ">",
    author: member.user?.username || "",
    username: member.user?.username || "",
    userId: member.id,
    memberObject: member,
    inviter: inviterMention,
    inviterName: attribution.inviterName || inviterMention,
    inviterUsername: attribution.inviterUsername || attribution.inviterName || "",
    inviterTag: attribution.inviterTag || "",
    inviterId: attribution.inviterId,
    invite: attribution.inviteUrl || "",
    inviteCode: attribution.code || "",
    inviteUrl: attribution.inviteUrl || "",
    inviteLink: attribution.inviteUrl || "",
    inviteCount: String(attribution.inviteCount),
    invitesCount: String(attribution.inviteCount),
    inviterInviteCount: String(attribution.inviteCount),
    inviteUses: String(attribution.inviteCount)
  }).trim().slice(0, 1900);
  if (!content) return;
  await channel.send({ content, allowedMentions })
    .catch(error => console.warn("[BIXIE][INVITES] No se pudo publicar el aviso de entrada:", error.message));
}

export async function handleGuildMemberAdd(member) {

  // Cada verificador de entrada conserva sus propias transiciones temporales.
  // Las claves incluyen el ID del perfil para no sobrescribir el estado de otro CAPTCHA.
  for(const verification of getWebVerificationProfiles(member.guild.id).filter(profile=>profile.enabled&&profile.profileType!=="special")){
    if(!verification.roleId||!verification.temporaryRoleId||member.roles.cache.has(verification.roleId))continue;
    try{
      const temporaryRole=await member.guild.roles.fetch(verification.temporaryRoleId).catch(()=>null);
      const botMember=member.guild.members.me||await member.guild.members.fetchMe().catch(()=>null);
      if(!temporaryRole||temporaryRole.managed||temporaryRole.id===member.guild.id||!botMember||temporaryRole.position>=botMember.roles.highest.position){
        throw new Error("El rol temporal no existe o está por encima del rol de Bixie.");
      }
      if(!member.roles.cache.has(temporaryRole.id))await member.roles.add(temporaryRole,"Rol temporal asignado al entrar, pendiente de CAPTCHA");
      const guildState=getGuildState(member.guild.id);
      guildState.roleTransitions||={};
      const transitionKey="verification:"+member.id+":"+verification.verifierId+":join";
      guildState.roleTransitions[transitionKey]={
        memberId:member.id,
        verifierId:verification.verifierId,
        dueAt:Date.now()+Math.max(1,Number(verification.temporaryMinutes)||60)*60_000,
        removeRoleId:temporaryRole.id,
        addRoleId:verification.finalRoleId||null,
        requiresVerification:true,
        verificationRoleId:verification.roleId,
        reason:"Terminó el período temporal del verificador "+verification.name
      };
      saveState();
    }catch(error){
      console.error("[BIXIE][VERIFICATION] No pude asignar el rol temporal del verificador "+verification.verifierId+":",error.message);
    }
  }

  const primaryGuild = member.user?.primaryGuild || member.user?.primary_guild || null;
  const tagRoleId = config.serverTagRoles?.[member.guild.id];
  if (tagRoleId && primaryGuild?.identity_guild_id === member.guild.id && primaryGuild.identity_enabled === true) {
    const tagRole = await member.guild.roles.fetch(tagRoleId).catch(() => null);
    const botMember = member.guild.members.me;
    if (tagRole && botMember && tagRole.position < botMember.roles.highest.position && !member.roles.cache.has(tagRoleId)) {
      await member.roles.add(tagRole, "Ya tenía activa la etiqueta del servidor al entrar").catch(() => {});
    }
  }
  const settings = guildSettings("guildEvents", member.guild.id);
  const mode=settings.welcomeMode||"public";
  await applyRoleNicknameFormat(null, member, { force: true });
  if (["public","both"].includes(mode) && settings.welcomeChannelId) {
    const channel = await member.guild.channels.fetch(settings.welcomeChannelId).catch(() => null);
    if (channel?.isTextBased()) await sendGuildEvent(channel,settings,"welcome","¡Bienvenido/a {member} a {server}!",member.guild,member,[member.id]);
  }
  if (["private","both"].includes(mode)) {
    const replace=value=>fillEventText(value,member.guild,null,member);
    const content=replace(settings.welcomeDmMessage||"¡Hola {member}! 🌷 Bienvenido/a a {server}. Nos alegra tenerte acá.");
    const chunks=splitDiscordMessage(content);
    const manualEmbed=buildManualCommunityEmbed(settings,"welcomeDm",member.guild,null,member);
    try {
      for(let index=0;index<chunks.length;index++){
        const payload={content:chunks[index],allowedMentions:{users:[member.id]}};
        if(index===0&&manualEmbed)payload.embeds=[manualEmbed];
        try { await member.user.send(payload); }
        catch(error) {
          if(index===0&&manualEmbed){
            await member.user.send({content:chunks[index],allowedMentions:{users:[member.id]}});
          } else throw error;
        }
      }
    } catch (error) {
      console.warn(`[BIXIE] Falló una parte de la bienvenida privada para ${member.user.tag} en ${member.guild.name} (${member.guild.id}):`, error.message);
    }
  }
  try {
    const inviteAttribution = await resolveMemberInvite(member);
    if (inviteAttribution) {
      if (inviteAttribution.inviterBot === false) {
        try {
          await recordPageBuilderInvite(member, inviteAttribution.inviterId, inviteAttribution.inviterBot);
        } catch (error) {
          console.warn("[BIXIE][PAGE-BUILDER] No se pudo registrar una invitación válida:", error.message);
        }
      }
      await sendInviteJoinNotice(member, inviteAttribution);
    }
  } catch (error) {
    console.warn("[BIXIE][INVITES] No se pudo procesar la invitación de entrada de " + member.id + ":", error.message);
  }
  await sendConfiguredLog(member.guild, "📥 Entró " + member.user.tag + " (" + member.id + ").");
}
export async function handleGuildMemberRemove(member) {

  const settings = guildSettings("guildEvents", member.guild.id);
  const mode = ["public","private","both"].includes(settings.goodbyeMode) ? settings.goodbyeMode : "public";
  if (["public","both"].includes(mode) && settings.goodbyeChannelId) {
    const channel = await member.guild.channels.fetch(settings.goodbyeChannelId).catch(() => null);
    if (channel?.isTextBased()) await sendGuildEvent(channel,settings,"goodbye","Hasta luego, {member}. ¡Gracias por formar parte de {server}!",member.guild,member,[]);
  }
  if (["private","both"].includes(mode)) {
    const content = fillEventText(settings.goodbyeDmMessage || "Hasta luego, {member}. Gracias por haber formado parte de {server}.", member.guild, null, member).slice(0,1900);
    const payload = { content, allowedMentions: { parse: [] } };
    try {
      const manualEmbed = buildManualCommunityEmbed(settings, "goodbyeDm", member.guild, null, member);
      if (manualEmbed) payload.embeds = [manualEmbed];
      await member.user.send(payload);
    } catch (error) {
      console.warn("[BIXIE] No se pudo enviar la despedida privada a " + member.id + " en " + member.guild.name + ":", error.message);
    }
  }
  await sendConfiguredLog(member.guild, "📤 Salió " + member.user.tag + " (" + member.id + ").");
}
function applyDiscordNicknameFont(value, font="normal") {
  const alphabets = {
    bold: {
      upper: "𝐀𝐁𝐂𝐃𝐄𝐅𝐆𝐇𝐈𝐉𝐊𝐋𝐌𝐍𝐎𝐏𝐐𝐑𝐒𝐓𝐔𝐕𝐖𝐗𝐘𝐙",
      lower: "𝐚𝐛𝐜𝐝𝐞𝐟𝐠𝐡𝐢𝐣𝐤𝐥𝐦𝐧𝐨𝐩𝐪𝐫𝐬𝐭𝐮𝐯𝐰𝐱𝐲𝐳",
      digits: "𝟎𝟏𝟐𝟑𝟒𝟓𝟔𝟕𝟖𝟗"
    },
    italic: {
      upper: "𝐴𝐵𝐶𝐷𝐸𝐹𝐺𝐻𝐼𝐽𝐾𝐿𝑀𝑁𝑂𝑃𝑄𝑅𝑆𝑇𝑈𝑉𝑊𝑋𝑌𝑍",
      lower: "𝑎𝑏𝑐𝑑𝑒𝑓𝑔ℎ𝑖𝑗𝑘𝑙𝑚𝑛𝑜𝑝𝑞𝑟𝑠𝑡𝑢𝑣𝑤𝑥𝑦𝑧"
    },
    bold_italic: {
      upper: "𝑨𝑩𝑪𝑫𝑬𝑭𝑮𝑯𝑰𝑱𝑲𝑳𝑴𝑵𝑶𝑷𝑸𝑹𝑺𝑻𝑼𝑽𝑾𝑿𝒀𝒁",
      lower: "𝒂𝒃𝒄𝒅𝒆𝒇𝒈𝒉𝒊𝒋𝒌𝒍𝒎𝒏𝒐𝒑𝒒𝒓𝒔𝒕𝒖𝒗𝒘𝒙𝒚𝒛"
    },
    sans_bold: {
      upper: "𝗔𝗕𝗖𝗗𝗘𝗙𝗚𝗛𝗜𝗝𝗞𝗟𝗠𝗡𝗢𝗣𝗤𝗥𝗦𝗧𝗨𝗩𝗪𝗫𝗬𝗭",
      lower: "𝗮𝗯𝗰𝗱𝗲𝗳𝗴𝗵𝗶𝗷𝗸𝗹𝗺𝗻𝗼𝗽𝗾𝗿𝘀𝘁𝘂𝘃𝘄𝘅𝘆𝘇",
      digits: "𝟬𝟭𝟮𝟯𝟰𝟱𝟲𝟳𝟴𝟵"
    },
    monospace: {
      upper: "𝙰𝙱𝙲𝙳𝙴𝙵𝙶𝙷𝙸𝙹𝙺𝙻𝙼𝙽𝙾𝙿𝚀𝚁𝚂𝚃𝚄𝚅𝚆𝚇𝚈𝚉",
      lower: "𝚊𝚋𝚌𝚍𝚎𝚏𝚐𝚑𝚒𝚓𝚔𝚕𝚖𝚗𝚘𝚙𝚚𝚛𝚜𝚝𝚞𝚟𝚠𝚡𝚢𝚣",
      digits: "𝟶𝟷𝟸𝟹𝟺𝟻𝟼𝟽𝟾𝟿"
    },
    sans_italic: {
      upper: "𝘈𝘉𝘊𝘋𝘌𝘍𝘎𝘏𝘐𝘑𝘒𝘓𝘔𝘕𝘖𝘗𝘘𝘙𝘚𝘛𝘜𝘝𝘞𝘟𝘠𝘡",
      lower: "𝘢𝘣𝘤𝘥𝘦𝘧𝘨𝘩𝘪𝘫𝘬𝘭𝘮𝘯𝘰𝘱𝘲𝘳𝘴𝘵𝘶𝘷𝘸𝘹𝘺𝘻"
    },
    sans_bold_italic: {
      upper: "𝘼𝘽𝘾𝘿𝙀𝙁𝙂𝙃𝙄𝙅𝙆𝙇𝙈𝙉𝙊𝙋𝙌𝙍𝙎𝙏𝙐𝙑𝙒𝙓𝙔𝙕",
      lower: "𝙖𝙗𝙘𝙙𝙚𝙛𝙜𝙝𝙞𝙟𝙠𝙡𝙢𝙣𝙤𝙥𝙦𝙧𝙨𝙩𝙪𝙫𝙬𝙭𝙮𝙯"
    },
    script: {
      upper: "𝒜ℬ𝒞𝒟ℰℱ𝒢ℋℐ𝒥𝒦ℒℳ𝒩𝒪𝒫𝒬ℛ𝒮𝒯𝒰𝒱𝒲𝒳𝒴𝒵",
      lower: "𝒶𝒷𝒸𝒹ℯ𝒻ℊ𝒽𝒾𝒿𝓀𝓁𝓂𝓃ℴ𝓅𝓆𝓇𝓈𝓉𝓊𝓋𝓌𝓍𝓎𝓏"
    },
    bold_script: {
      upper: "𝓐𝓑𝓒𝓓𝓔𝓕𝓖𝓗𝓘𝓙𝓚𝓛𝓜𝓝𝓞𝓟𝓠𝓡𝓢𝓣𝓤𝓥𝓦𝓧𝓨𝓩",
      lower: "𝓪𝓫𝓬𝓭𝓮𝓯𝓰𝓱𝓲𝓳𝓴𝓵𝓶𝓷𝓸𝓹𝓺𝓻𝓼𝓽𝓾𝓿𝔀𝔁𝔂𝔃"
    },
    comic: {
      // No existe una fuente Comic Sans real en los nombres de Discord.
      // Este estilo usa letras Unicode de trazo manuscrito como aproximación.
      upper: "𝓐𝓑𝓒𝓓𝓔𝓕𝓖𝓗𝓘𝓙𝓚𝓛𝓜𝓝𝓞𝓟𝓠𝓡𝓢𝓣𝓤𝓥𝓦𝓧𝓨𝓩",
      lower: "𝓪𝓫𝓬𝓭𝓮𝓯𝓰𝓱𝓲𝓳𝓴𝓵𝓶𝓷𝓸𝓹𝓺𝓻𝓼𝓽𝓾𝓿𝔀𝔁𝔂𝔃"
    },
    double_struck: {
      upper: "𝔸𝔹ℂ𝔻𝔼𝔽𝔾ℍ𝕀𝕁𝕂𝕃𝕄ℕ𝕆ℙℚℝ𝕊𝕋𝕌𝕍𝕎𝕏𝕐ℤ",
      lower: "𝕒𝕓𝕔𝕕𝕖𝕗𝕘𝕙𝕚𝕛𝕜𝕝𝕞𝕟𝕠𝕡𝕢𝕣𝕤𝕥𝕦𝕧𝕨𝕩𝕪𝕫",
      digits: "𝟘𝟙𝟚𝟛𝟜𝟝𝟞𝟟𝟠𝟡"
    },
    fraktur: {
      upper: "𝔄𝔅ℭ𝔇𝔈𝔉𝔊ℌℑ𝔍𝔎𝔏𝔐𝔑𝔒𝔓𝔔ℜ𝔖𝔗𝔘𝔙𝔚𝔛𝔜ℨ",
      lower: "𝔞𝔟𝔠𝔡𝔢𝔣𝔤𝔥𝔦𝔧𝔨𝔩𝔪𝔫𝔬𝔭𝔮𝔯𝔰𝔱𝔲𝔳𝔴𝔵𝔶𝔷"
    },
    bold_fraktur: {
      upper: "𝕬𝕭𝕮𝕯𝕰𝕱𝕲𝕳𝕴𝕵𝕶𝕷𝕸𝕹𝕺𝕻𝕼𝕽𝕾𝕿𝖀𝖁𝖂𝖃𝖄𝖅",
      lower: "𝖆𝖇𝖈𝖉𝖊𝖋𝖌𝖍𝖎𝖏𝖐𝖑𝖒𝖓𝖔𝖕𝖖𝖗𝖘𝖙𝖚𝖛𝖜𝖝𝖞𝖟"
    },
    circled: {
      upper: "ⒶⒷⒸⒹⒺⒻⒼⒽⒾⒿⓀⓁⓂⓃⓄⓅⓆⓇⓈⓉⓊⓋⓌⓍⓎⓏ",
      lower: "ⓐⓑⓒⓓⓔⓕⓖⓗⓘⓙⓚⓛⓜⓝⓞⓟⓠⓡⓢⓣⓤⓥⓦⓧⓨⓩ",
      digits: "⓪①②③④⑤⑥⑦⑧⑨"
    }
  };
  const style = String(font || "normal");
  if (style === "normal") return String(value ?? "");
  const alphabet = alphabets[style];
  if (!alphabet) return String(value ?? "");
  const upper = Array.from(alphabet.upper);
  const lower = Array.from(alphabet.lower);
  const digits = alphabet.digits ? Array.from(alphabet.digits) : null;
  return Array.from(String(value ?? "")).map(character => {
    const code = character.codePointAt(0);
    if (code >= 65 && code <= 90) return upper[code - 65] || character;
    if (code >= 97 && code <= 122) return lower[code - 97] || character;
    if (digits && code >= 48 && code <= 57) return digits[code - 48] || character;
    return character;
  }).join("");
}

function fitDiscordNickname(value, maxLength = 32) {
  const normalized = String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (typeof Intl.Segmenter === "function") {
    let output = "", count = 0;
    const segmenter = new Intl.Segmenter("es", { granularity: "grapheme" });
    for (const item of segmenter.segment(normalized)) {
      if ((output + item.segment).length > maxLength) break;
      output += item.segment;
      count += item.segment.length;
    }
    return output.trim();
  }
  return Array.from(normalized).slice(0,maxLength).join("").trim();
}

export function canBotManageNicknameTarget(botMember, targetMember) {
  if (!botMember?.permissions?.has?.(PermissionFlagsBits.ManageNicknames) || !targetMember?.guild) return false;
  if (targetMember.id === targetMember.guild.ownerId) return false;
  const botHighest = botMember.roles?.highest;
  const targetHighest = targetMember.roles?.highest;
  if (!botHighest || !targetHighest) return false;
  try { return botHighest.comparePositionTo(targetHighest) > 0; }
  catch { return false; }
}
const pendingRoleNicknameWrites = new Map();
function beginPendingRoleNicknameWrite(key, expectedNickname) {
  const previous = pendingRoleNicknameWrites.get(key);
  if (previous?.timer) clearTimeout(previous.timer);
  const expected = String(expectedNickname ?? "");
  const timer = setTimeout(() => {
    if (pendingRoleNicknameWrites.get(key)?.expectedNickname === expected) {
      pendingRoleNicknameWrites.delete(key);
    }
  }, 15_000);
  timer.unref?.();
  pendingRoleNicknameWrites.set(key, { expectedNickname: expected, timer });
}
function endPendingRoleNicknameWrite(key) {
  const pending = pendingRoleNicknameWrites.get(key);
  if (pending?.timer) clearTimeout(pending.timer);
  pendingRoleNicknameWrites.delete(key);
}
async function applyRoleNicknameFormat(oldMember, newMember, { force = false, persist = true, userOverride = null } = {}) {
  if (!newMember?.guild || newMember.user?.bot || !newMember.roles?.cache) return { updated: false };
  const oldRoles = oldMember?.roles?.cache || null;
  const nicknameChanged = Boolean(oldMember) && String(oldMember.nickname ?? "") !== String(newMember.nickname ?? "");
  const displayNameChanged = Boolean(oldMember) && String(oldMember.displayName ?? "") !== String(newMember.displayName ?? "");
  const nicknameWriteKey = String(newMember.guild.id) + ":" + String(newMember.id);
  if (nicknameChanged && pendingRoleNicknameWrites.has(nicknameWriteKey)) {
    const pending = pendingRoleNicknameWrites.get(nicknameWriteKey);
    if (String(newMember.nickname ?? "") === String(pending?.expectedNickname ?? "")) {
      endPendingRoleNicknameWrite(nicknameWriteKey);
      return { updated: false, ignoredBotNicknameWrite: true };
    }
    // A different value means the member changed the name themselves while
    // a previous Bixie nickname write was still awaiting its gateway echo.
    endPendingRoleNicknameWrite(nicknameWriteKey);
  }
  const changedRoles = force || !oldRoles || nicknameChanged || displayNameChanged ||
    [...newMember.roles.cache.keys()].some(roleId => !oldRoles.has(roleId)) ||
    [...oldRoles.keys()].some(roleId => !newMember.roles.cache.has(roleId));
  if (!changedRoles) return { updated: false };
  const guildId = String(newMember.guild.id);
  const rules = Array.isArray(config.roleNicknameFormats?.[guildId]) ? config.roleNicknameFormats[guildId] : [];
  if (!rules.length) return { updated: false };
  const botMember = newMember.guild.members.me || await newMember.guild.members.fetchMe().catch(() => null);
  if (!botMember?.permissions.has(PermissionFlagsBits.ManageNicknames)) return { updated: false, skippedPermission: true };
  if (newMember.id === newMember.guild.ownerId) return { updated: false, skippedOwner: true };
  if (!canBotManageNicknameTarget(botMember, newMember)) return { updated: false, skippedHierarchy: true };
  const matched = rules
    .filter(rule => newMember.roles.cache.has(String(rule.roleId)))
    .map(rule => ({ rule, role: newMember.guild.roles.cache.get(String(rule.roleId)) }))
    .filter(item => item.role && !item.role.managed && item.role.id !== newMember.guild.id)
    .sort((a, b) => b.role.position - a.role.position);
  config.roleNicknameSources ||= {};
  config.roleNicknameSources[guildId] ||= {};
  const sources = config.roleNicknameSources[guildId];
  const saved = sources[newMember.id] || null;
  const accountNameChanged = Boolean(oldMember) && (
    String(oldMember.user?.globalName ?? "") !== String(newMember.user?.globalName ?? "") ||
    String(oldMember.user?.username ?? "") !== String(newMember.user?.username ?? "")
  );
  const guildDisplayNameChanged = Boolean(displayNameChanged && !nicknameChanged && !accountNameChanged);
  const identity = resolveRoleNicknameBaseName({
    currentNickname: newMember.nickname,
    displayName: newMember.displayName || oldMember?.displayName,
    globalName: userOverride?.globalName ?? newMember.user?.globalName,
    username: userOverride?.username ?? newMember.user?.username,
    saved,
    preferDisplayName: guildDisplayNameChanged
  });
  const { baseNickname, baseName, baseNameType } = identity;
  const baseNameChanged = Boolean(saved && String(saved.baseName ?? "") !== String(baseName ?? ""));
  const selected = matched[0];
  if (!selected) {
    if (!saved) return { updated: false };
    if (String(newMember.nickname ?? "") !== String(baseNickname ?? "")) {
      try {
        await newMember.setNickname(baseNickname, "Restaurar apodo al perder el último rol con formato");
      } catch (error) {
        console.warn("[BIXIE][ROLE-NICKNAME] No se pudo restaurar el apodo de " + newMember.id + " en " + guildId + ":", error.message);
        return { updated: false, error: true };
      }
    }
    delete sources[newMember.id];
    if (persist) saveConfig();
    return { updated: true, restored: true };
  }
  const template = String(selected.rule.template || "{user}");
  const templateCheck = inspectRoleNicknameTemplate(template);
  if (!templateCheck.valid) return { updated: false, skippedUnsupportedEmoji: true, invalidTemplateReason: templateCheck.reason };
  const rendered = template.replace(/\{user\}/gi, baseName);
  const styled = applyDiscordNicknameFont(rendered, selected.rule.font || "normal");
  const nickname = fitDiscordNickname(styled, 32);
  if (!nickname) return { updated: false };
  const changed = nickname !== newMember.nickname;
  const previousSource = saved ? { ...saved } : null;
  sources[newMember.id] = {
    baseNickname,
    baseName,
    baseNameType,
    lastAppliedNickname: nickname,
    roleId: selected.role.id,
    updatedAt: Date.now()
  };
  if (changed) {
    // Save the expected output before the REST call. Discord's gateway echo
    // can arrive just after setNickname resolves; keeping the expected value
    // lets the next member-update distinguish Bixie's write from a manual edit.
    beginPendingRoleNicknameWrite(nicknameWriteKey, nickname);
    try {
      await newMember.setNickname(nickname, "Formato automático del rol " + selected.role.name);
    } catch (error) {
      endPendingRoleNicknameWrite(nicknameWriteKey);
      if (previousSource) sources[newMember.id] = previousSource;
      else delete sources[newMember.id];
      if (persist) saveConfig();
      console.warn("[BIXIE][ROLE-NICKNAME] No se pudo aplicar el formato de " + selected.role.name + " a " + newMember.id + " en " + guildId + ":", error.message);
      return { updated: false, error: true };
    }
  }
  if (persist) saveConfig();
  return { updated: changed || !saved || baseNameChanged, changedNickname: changed, baseNameChanged };
}
async function synchronizeRoleNicknameMembers(guild, roleId) {
  const botMember = guild.members.me || await guild.members.fetchMe().catch(() => null);
  if (!botMember?.permissions.has(PermissionFlagsBits.ManageNicknames)) {
    return { matched: 0, updated: 0, skippedHierarchy: 0, skippedOwner: 0, skippedUnsupportedEmoji: 0, complete: false, permission: false };
  }
  const fetched = await guild.members.fetch().catch(() => null);
  const members = fetched || guild.members.cache;
  let matched = 0, updated = 0, skippedHierarchy = 0, skippedOwner = 0, skippedUnsupportedEmoji = 0, changedStorage = false;
  for (const member of members.values()) {
    if (!member.roles.cache.has(String(roleId))) continue;
    matched++;
    const result = await applyRoleNicknameFormat(null, member, { force: true, persist: false });
    if (result.updated) { updated++; changedStorage = true; }
    if (result.skippedOwner) skippedOwner++;
    if (result.skippedHierarchy) skippedHierarchy++;
    if (result.skippedUnsupportedEmoji) skippedUnsupportedEmoji++;
  }
  if (changedStorage) {
    saveConfig();
    await flushCommunityStorage();
  }
  return { matched, updated, skippedHierarchy, skippedOwner, skippedUnsupportedEmoji, complete: Boolean(fetched), permission: true };
}
function roleNicknameSyncNotice(sync, label = "Sincronización") {
  if (!sync.permission) return " Bixie no tiene el permiso Gestionar apodos; no pudo actualizar miembros.";
  const details = [sync.updated + "/" + sync.matched + " actualizados"];
  if (sync.skippedOwner) details.push(sync.skippedOwner + " propietario(s), bloqueados por Discord");
  if (sync.skippedHierarchy) details.push(sync.skippedHierarchy + " bloqueados por jerarquía");
  if (sync.skippedUnsupportedEmoji) details.push(sync.skippedUnsupportedEmoji + " sin actualizar: emoji personalizado o enlace no compatible");
  if (!sync.complete) details.push("solo se revisó la caché disponible");
  return " " + label + ": **" + details.join(" · ") + "**.";
}

export async function handleRoleNicknameUserUpdate(oldUser, newUser, client) {
  if (!newUser?.id || newUser.bot) return false;
  if (oldUser && oldUser.username === newUser.username && oldUser.globalName === newUser.globalName) return false;

  let changed = false;
  for (const guild of client?.guilds?.cache?.values?.() || []) {
    const saved = config.roleNicknameSources?.[String(guild.id)]?.[String(newUser.id)];
    if (!saved || saved.baseNickname != null || saved.baseNameType === "guild") continue;

    const member = await guild.members.fetch(newUser.id).catch(() => null);
    if (!member) continue;
    const result = await applyRoleNicknameFormat(null, member, {
      force: true,
      persist: false,
      userOverride: newUser
    });
    if (result.updated || result.baseNameChanged) changed = true;
  }

  if (changed) {
    saveConfig();
    await flushCommunityStorage();
  }
  return changed;
}

export async function handleGuildMemberUpdate(oldMember, newMember) {
  await applyRoleNicknameFormat(oldMember, newMember);

  const before = oldMember.user?.primaryGuild || oldMember.user?.primary_guild || null;
  const after = newMember.user?.primaryGuild || newMember.user?.primary_guild || null;
  const roleId = config.serverTagRoles?.[newMember.guild.id];
  if (roleId && (after?.identity_guild_id === newMember.guild.id || before?.identity_guild_id === newMember.guild.id)) {
    const hadTag = before?.identity_guild_id === newMember.guild.id && before?.identity_enabled === true;
    const hasTag = after?.identity_enabled === true;
    if (hadTag !== hasTag) {
      const role = await newMember.guild.roles.fetch(roleId).catch(() => null);
      const botMember = newMember.guild.members.me;
      if (role && botMember && role.position < botMember.roles.highest.position) {
        if (hasTag && !newMember.roles.cache.has(roleId)) await newMember.roles.add(role, "Activó la etiqueta del servidor").catch(() => {});
        if (!hasTag && newMember.roles.cache.has(roleId)) await newMember.roles.remove(role, "Desactivó la etiqueta del servidor").catch(() => {});
      }
    }
  }
  const settings = guildSettings("guildEvents", newMember.guild.id);
  if (!oldMember.premiumSince && newMember.premiumSince) {
    if (settings.boostRoleId) {
      const role=await newMember.guild.roles.fetch(settings.boostRoleId).catch(()=>null);
      const botMember=newMember.guild.members.me||await newMember.guild.members.fetchMe().catch(()=>null);
      if(role&&!role.managed&&role.id!==newMember.guild.id&&botMember?.permissions.has(PermissionFlagsBits.ManageRoles)&&role.position<botMember.roles.highest.position){
        if(!newMember.roles.cache.has(role.id)){
          await newMember.roles.add(role,"Rol personalizado por impulsar el servidor").catch(error=>console.warn("[BIXIE] No se pudo asignar el rol de boost "+role.id+" a "+newMember.id+":",error.message));
        }
      }else{
        console.warn("[BIXIE] El rol configurado para boost no existe o Bixie no puede asignarlo en "+newMember.guild.id+".");
      }
    }
    if (settings.boostChannelId) {
      const channel = await newMember.guild.channels.fetch(settings.boostChannelId).catch(() => null);
      if (channel?.isTextBased()) await sendGuildEvent(channel,settings,"boost","¡Gracias {member} por impulsar {server}!",newMember.guild,newMember,[newMember.id]);
    }
    await sendConfiguredLog(newMember.guild, "🚀 " + newMember.user.tag + " impulsó el servidor.");
  } else if (oldMember.premiumSince && !newMember.premiumSince) {
    await sendConfiguredLog(newMember.guild, "↘️ " + newMember.user.tag + " dejó de impulsar el servidor.");
  }
}
async function processRoleTransitions(client,guildId){
  const guildState=getGuildState(guildId);
  const transitions=guildState.roleTransitions||{};
  for(const [transitionKey,task] of Object.entries(transitions)){
    if(Date.now()<Number(task.dueAt))continue;
    const lockKey=String(guildId)+":"+String(transitionKey);
    if(roleTransitionInFlight.has(lockKey))continue;
    roleTransitionInFlight.add(lockKey);
    try{
      const guild=await client.guilds.fetch(guildId);
      const memberId=String(task.memberId||transitionKey);
      const member=await guild.members.fetch(memberId);
      // Preserve the legacy join-time flow: the temporary role remains until CAPTCHA succeeds.
      if(task.requiresVerification&&task.verificationRoleId&&!member.roles.cache.has(String(task.verificationRoleId)))continue;
      const timedRoleId=String(task.removeRoleId||"");
      const shouldTransition=Boolean(timedRoleId&&member.roles.cache.has(timedRoleId));
      if(shouldTransition){
        const botMember=guild.members.me||await guild.members.fetchMe().catch(()=>null);
        const replacementRoleId=task.addRoleId||task.replacementRoleId||null;
        if(replacementRoleId){
          const replacement=await guild.roles.fetch(String(replacementRoleId)).catch(()=>null);
          if(!replacement||replacement.managed||replacement.id===guild.id||!botMember||
            !botMember.permissions.has(PermissionFlagsBits.ManageRoles)||
            replacement.position>=botMember.roles.highest.position){
            throw new Error("El rol de reemplazo no existe o Bixie ya no puede administrarlo. Se conservará la transición para reintentar.");
          }
          if(!member.roles.cache.has(replacement.id)){
            await member.roles.add(replacement,"Rol de reemplazo tras vencer una recompensa temporal");
          }
        }
        await member.roles.remove(timedRoleId,task.reason||"Terminó el rol temporal");
      }
      delete transitions[transitionKey];
      saveState();
    }catch(error){
      const code=String(error?.code||"");
      if(["10007","10013"].includes(code)||Number(error?.status)===404){
        delete transitions[transitionKey];
        saveState();
        console.info("[BIXIE][VERIFICATION][ROLE-EXPIRY] Se retiró una transición de un miembro que ya no está disponible:",{guildId,memberId:String(task.memberId||transitionKey)});
        continue;
      }
      console.error("[BIXIE] No pude completar el cambio de rol temporal; se reintentará:",error.message);
    }finally{
      roleTransitionInFlight.delete(lockKey);
    }
  }
}
async function handleSecurityMessage(message) {
  const settings = guildSettings("security", message.guild.id);
  const authorMember = await message.guild.members.fetch(message.author.id).catch(() => null);
  if (authorMember?.permissions.has(PermissionFlagsBits.ManageMessages) || authorMember?.permissions.has(PermissionFlagsBits.Administrator)) return false;
  if (settings.trapChannelId === message.channel.id) {
    const deleteDays = Math.max(0, Math.min(7, Number(settings.banDeleteDays) || 0));
    const action = settings.trapAction || "ban";
    const deleted = await message.delete().then(() => true).catch(() => false);
    if (action === "ban") {
      const banned = await message.guild.members.ban(message.author.id, {
        deleteMessageSeconds: deleteDays * 86400,
        reason: "Honeypot: mensaje enviado en el canal reservado"
      }).then(() => true).catch(error => {
        console.error("[BIXIE] No pude aplicar el baneo del Honeypot:", error.message);
        return false;
      });
      if (banned) {
        const guildState = getGuildState(message.guild.id);
        guildState.honeypotBans = (Number(guildState.honeypotBans) || 0) + 1;
        saveState();
        await refreshHoneypotNotice(message.guild, settings);
      }
      await sendConfiguredLog(message.guild, "🚨 Honeypot: " + message.author.tag + " (" + message.author.id + ") escribió en <#" + message.channel.id + ">. Mensaje eliminado: " + (deleted ? "sí" : "no") + ". Baneo: " + (banned ? "aplicado" : "fallido") + ". Total baneados: " + (Number(getGuildState(message.guild.id).honeypotBans) || 0) + ". Historial eliminado: " + deleteDays + " días.");
    } else if (action === "timeout") {
      const timeoutMinutes = Math.max(1, Math.min(40320, Number(settings.trapTimeoutMinutes) || 60));
      const timedOut = authorMember
        ? await authorMember.timeout(timeoutMinutes * 60_000, "Honeypot: mensaje enviado en el canal reservado").then(() => true).catch(error => {
            console.error("[BIXIE] No pude aplicar el timeout del Honeypot:", error.message);
            return false;
          })
        : false;
      await sendConfiguredLog(message.guild, "🚨 Honeypot: " + message.author.tag + " (" + message.author.id + ") escribió en <#" + message.channel.id + ">. Mensaje eliminado: " + (deleted ? "sí" : "no") + ". Timeout: " + (timedOut ? "aplicado" : "fallido") + ". Duración: " + timeoutMinutes + " minutos.");
    } else {
      await sendConfiguredLog(message.guild, "🚨 Honeypot: " + message.author.tag + " (" + message.author.id + ") escribió en <#" + message.channel.id + ">. Mensaje eliminado: " + (deleted ? "sí" : "no") + ". Acción configurada: solo eliminar.");
    }
    return true;
  }
  // El filtrado de spam vive únicamente en automodFeatures.js para evitar dos motores duplicados.
  return false;
}

export function stopCommunityFeatures() {
  if (revivalInterval) clearInterval(revivalInterval);
  revivalInterval = null;
  if (inviteTrackingClient) {
    if (inviteCreateHandler) inviteTrackingClient.off("inviteCreate", inviteCreateHandler);
    if (inviteDeleteHandler) inviteTrackingClient.off("inviteDelete", inviteDeleteHandler);
    if (inviteGuildCreateHandler) inviteTrackingClient.off("guildCreate", inviteGuildCreateHandler);
  }
  inviteTrackingClient = null;
  inviteCreateHandler = null;
  inviteDeleteHandler = null;
  inviteGuildCreateHandler = null;
}

export function startCommunityFeatures(client) {
  if (revivalInterval) clearInterval(revivalInterval);
  if (inviteTrackingClient) stopCommunityFeatures();
  inviteTrackingClient = client;
  inviteCreateHandler = invite => {
    if (!invite?.guild || !invite.code) return;
    const guildState = getGuildState(invite.guild.id);
    guildState.inviteUseCounts[invite.code] = makeInviteSnapshotRecord(invite);
    saveState();
  };
  inviteDeleteHandler = invite => {
    if (!invite?.guild || !invite.code) return;
    const guildState = getGuildState(invite.guild.id);
    const previous = guildState.inviteUseCounts[invite.code] || {};
    const incoming = makeInviteSnapshotRecord(invite);
    // INVITE_DELETE gateway payloads can omit inviter, uses and maxUses.
    // Preserve the last complete snapshot when Discord sends a partial object.
    const record = {
      ...previous,
      ...incoming,
      uses: invite.uses == null ? inviteSnapshotUses(previous) : incoming.uses,
      maxUses: invite.maxUses == null ? Math.max(0, Number(previous.maxUses) || 0) : incoming.maxUses,
      inviterId: incoming.inviterId || String(previous.inviterId || ""),
      inviterName: incoming.inviterName || String(previous.inviterName || ""),
      inviterUsername: incoming.inviterUsername || String(previous.inviterUsername || ""),
      inviterTag: incoming.inviterTag || String(previous.inviterTag || ""),
      url: incoming.url || String(previous.url || "")
    };
    const previousUses = inviteSnapshotUses(previous);
    const actualDelta = Math.max(0, record.uses - previousUses);
    // A max-use invite is deleted as soon as its final use is consumed. When
    // Discord omits its updated uses, infer one credit from the last snapshot.
    const finalUseReachedLimit = Number(record.maxUses) > 0 &&
      previousUses < Number(record.maxUses) && previousUses + 1 >= Number(record.maxUses);
    const finalDelta = guildState.inviteTrackingInitialized === true
      ? Math.max(actualDelta, finalUseReachedLimit ? 1 : 0)
      : 0;
    if (finalDelta > 0 && record.inviterId) {
      const queue = pendingInviteCredits.get(invite.guild.id) || [];
      queue.push({ ...record, code: invite.code, remaining: finalDelta, expiresAt: Date.now() + 15_000 });
      pendingInviteCredits.set(invite.guild.id, queue);
    }
    // Keep metadata even after deletion so a nearby member-add event can
    // still identify a consumed invite that disappeared at its use limit.
    guildState.inviteUseCounts[invite.code] = record;
    saveState();
  };
  inviteGuildCreateHandler = guild => {
    queueInviteGuildTask(guild.id, () => syncGuildInviteSnapshot(guild, { forJoin: false }))
      .catch(error => console.warn("[BIXIE][INVITES] No se pudo inicializar el seguimiento en " + guild.id + ":", error.message));
  };
  client.on("inviteCreate", inviteCreateHandler);
  client.on("inviteDelete", inviteDeleteHandler);
  client.on("guildCreate", inviteGuildCreateHandler);
  for (const guild of client.guilds.cache.values()) {
    queueInviteGuildTask(guild.id, () => syncGuildInviteSnapshot(guild, { forJoin: false }))
      .catch(error => console.warn("[BIXIE][INVITES] No se pudo recuperar el historial de invitaciones de " + guild.id + ":", error.message));
  }
  revivalInterval = setInterval(async () => {
    for (const guildId of client.guilds.cache.keys()) {
      const guildState = getGuildState(guildId);
      if (config.chatRevival.enabled && guildState.lastActivityAt && config.chatRevival.channelIds?.[guildId]) {
        const activityAt = Number(guildState.lastActivityAt);
        const dueAt = activityAt + config.chatRevival.inactiveMinutes * 60_000;
        if (Date.now() >= dueAt && guildState.revivalSentForActivityAt !== activityAt) {
          try {
            const channel = await client.channels.fetch(config.chatRevival.channelIds[guildId]);
            if (channel?.isTextBased()) {
              const guild = channel.guild;
              const roleId = guild?.roles?.cache?.has(config.chatRevival.roleId) ? config.chatRevival.roleId : null;
              const roleMention = roleId ? `<@&${roleId}>` : "";
              await channel.send({
                content: "🌷 **¡Hora de revivir el chat!**\n" + applyPlaceholders(config.chatRevival.message, guild, channel, { role: roleMention }).trim(),
                allowedMentions: { roles: roleId ? [roleId] : [] }
              });
              guildState.revivalSentForActivityAt = activityAt;
              saveState();
            }
          } catch (error) { console.error(`[BIXIE] Error enviando Chat Revival en ${guildId}:`, error); }
        }
      }
      await checkBumpReminder(client, guildId, guildState);
      await processRoleTransitions(client, guildId);
      const thought=config.thoughts?.[guildId];
      if(thought?.enabled&&thought.channelId&&Date.now()-Number(thought.lastSentAt||0)>=Math.max(30,Number(thought.intervalMinutes)||180)*60000){
        const tips=[
          "💡 Consejo de Bixie: usa `b;afk [motivo]` para avisar que no estás disponible y `b;back` cuando regreses.",
          "💡 ¿Cómo vas de experiencia? Compruébalo con `b;rank` o mira la clasificación con `b;top`.",
          "💡 No olvides reclamar tu recompensa diaria con `b;daily`.",
          "💡 Puedes ver consejos y comandos útiles cuando quieras con `b;tip`.",
          "💡 Consejo: usa `/profile` para consultar tu perfil y tus estadísticas."
        ];
        const channel=await client.channels.fetch(thought.channelId).catch(()=>null);
        if(channel?.isTextBased()){await channel.send(tips[randomInt(tips.length)]).catch(()=>{});thought.lastSentAt=Date.now();saveConfig();}
      }
      for (const giveaway of (config.giveaways?.[guildId] || []).filter(item => !item.ended && Date.now() >= item.endsAt)) {
        const guild = client.guilds.cache.get(guildId);
        if (guild) await finishGiveaway(guild, giveaway.messageId).catch(() => {});
      }
    }
  }, 30_000);
}

async function handleAllianceSubmission(message) {
  const settings=config.alliances?.[message.guild.id];
  if(!settings?.enabled||!settings.intakeChannelId||message.channel.id!==settings.intakeChannelId)return false;

  // La publicación entrante es texto libre: solo exigimos encontrar una invitación válida.
  // No dependemos de etiquetas como Nombre:, Descripción: o Miembros:.
  const invitePattern=/https?:\/\/(?:www\.)?(?:discord\.gg\/[a-z0-9-]+|discord(?:app)?\.com\/invite\/[a-z0-9-]+)/ig;
  const inviteMatch=String(message.content||"").match(invitePattern)?.[0]||"";
  let inviteUrl, invite, preview=null;
  try {
    inviteUrl=new URL(inviteMatch);
    if(inviteUrl.protocol!=="https:")throw new Error("HTTPS requerido");
    invite=await message.client.fetchInvite(inviteUrl.toString(),{withCounts:true});
    if(!invite?.guild?.id||!invite.guild.name)throw new Error("La invitación no contiene información del servidor.");
    preview=await message.client.fetchGuildPreview(invite.guild.id).catch(()=>null);
  } catch {
    await message.reply("No pude obtener la información de la alianza. Asegúrate de incluir una invitación de Discord válida y pública.").catch(()=>{});
    return true;
  }

  const sourceText=String(message.content||"").replace(invitePattern,"").trim();
  const rows=sourceText.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  const fields={};
  for(const line of rows){
    const match=line.match(/^([^:：]{2,32})\s*[:：]\s*(.+)$/);
    if(match)fields[match[1].normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s+/g,"")]=match[2].trim();
  }
  const pick=(...keys)=>{for(const key of keys){const value=fields[key];if(value)return value;}return "";};
  const guildInfo=invite.guild;
  const name=String(guildInfo.name||preview?.name||"Servidor").slice(0,100);
  const description=String(preview?.description||guildInfo.description||pick("descripcion","sobre","presentacion")||"").slice(0,1000);
  const website=pick("web","sitio","sitiooficial","website").slice(0,500);
  const category=pick("categoria","tipo","tematica").slice(0,80);
  const language=pick("idioma","lengua").slice(0,40);
  const tags=pick("etiquetas","tags").split(/[,;]/).map(x=>x.trim()).filter(Boolean).slice(0,10);
  const memberCount=Number(invite.approximateMemberCount||guildInfo.approximateMemberCount||preview?.approximateMemberCount||0);
  const onlineCount=Number(invite.approximatePresenceCount||preview?.approximatePresenceCount||0);
  if(website){try{const webUrl=new URL(website);if(webUrl.protocol!=="https:")throw new Error();}catch{await message.reply("El sitio web indicado debe ser una dirección HTTPS válida.").catch(()=>{});return true;}}
  const roleText=pick("rol","rolamencionar","mencion").replace(/[<@&>]/g,"");
  const role=roleText&&/^\d{17,20}$/.test(roleText)?await message.guild.roles.fetch(roleText).catch(()=>null):null;
  settings.records=Array.isArray(settings.records)?settings.records:[];
  if(settings.records.some(item=>String(item.invite).toLowerCase()===inviteUrl.toString().toLowerCase()||String(item.name).toLowerCase()===name.toLowerCase())){
    await message.reply("Esa alianza ya está registrada.").catch(()=>{});return true;
  }
  const record={
    id:String(Date.now()),name,invite:invite.url||inviteUrl.toString(),description,website,category,language,tags,
    ownerId:message.author.id,ownerName:message.author.globalName||message.author.username,
    memberCount,onlineCount,roleId:role?.id||null,sourceMessage:message.content||"",
    submittedAt:new Date().toISOString(),status:"approved"
  };
  settings.records.push(record);settings.records=settings.records.slice(-100);
  config.alliances[message.guild.id]=settings;saveConfig();
  const outputId=settings.publishChannelId||settings.intakeChannelId;
  const channel=await message.guild.channels.fetch(outputId).catch(()=>null);
  if(!channel?.isTextBased()){await message.reply("La alianza quedó registrada, pero el canal de publicación ya no existe.").catch(()=>{});return true;}

  const allianceTimestamp=Math.floor(Date.now()/1000);
  const allianceRole=record.roleId?"<@&"+record.roleId+">":"Sin rol";
  const features=Array.isArray(guildInfo.features)?guildInfo.features.map(value=>String(value).replace(/_/g," ").toLowerCase()).join(", "):"";
  const icon=guildInfo.icon?"https://cdn.discordapp.com/icons/"+guildInfo.id+"/"+guildInfo.icon+".png?size=512":"";
  const extra={
    alliance:record.name,allianceName:record.name,allianceLink:record.invite,allianceInvite:record.invite,
    allianceDescription:record.description||"No disponible",allianceWebsite:record.website||"No especificado",
    allianceCategory:record.category||"No especificada",allianceLanguage:record.language||"No especificado",
    allianceTags:record.tags?.join(", ")||features||"Sin etiquetas",
    allianceOwner:"<@"+record.ownerId+">",allianceOwnerName:record.ownerName,allianceOwnerId:record.ownerId,
    allianceMembers:record.memberCount?String(record.memberCount):"No disponible",
    allianceMemberCount:record.memberCount?String(record.memberCount):"No disponible",
    allianceOnlineMembers:record.onlineCount?String(record.onlineCount):"No disponible",
    allianceRole,allianceSubmittedBy:"<@"+record.ownerId+">",
    allianceServerId:message.guild.id,allianceServerName:message.guild.name,
    allianceChannel:"#"+channel.name,allianceStatus:record.status,
    allianceCreatedAt:"<t:"+allianceTimestamp+":F>",allianceDate:new Date().toLocaleDateString("es-CO"),
    allianceIcon:icon,allianceFeatures:features,allianceSourceMessage:record.sourceMessage,role:allianceRole
  };
  const content=applyCommunityPlaceholders(settings.messageTemplate||"🤝 Nueva alianza: **{alliance}**\n{allianceDescription}\n{allianceLink}\nRepresentante: {allianceOwner}",message.guild,channel,extra);
  const title=applyCommunityPlaceholders(settings.embedTitle||"",message.guild,channel,extra).slice(0,256);
  const allianceEmbedDescription=applyCommunityPlaceholders(settings.embedDescription||"",message.guild,channel,extra).slice(0,4096);
  const footer=applyCommunityPlaceholders(settings.embedFooter||"",message.guild,channel,extra).slice(0,2048);
  if(getDiscordEmbedTextLength({title,description:allianceEmbedDescription,footer})>6000){
    await message.reply("No pude publicar el embed de alianza: los placeholders superan el límite combinado de texto que permite Discord. Reduce alguno de los campos.").catch(()=>{});
    return true;
  }
  const embed=new EmbedBuilder().setColor(parseInt(String(settings.embedColor||"E8A8D8").replace(/^#/,""),16)||BIXIE_COLORS.brand);
  if(title)embed.setTitle(title);if(allianceEmbedDescription)embed.setDescription(allianceEmbedDescription);
  if(footer)embed.setFooter({text:footer});
  if(icon)embed.setThumbnail(icon);
  const payload={allowedMentions:{users:[record.ownerId],roles:record.roleId?[record.roleId]:[]}};
  if(content)payload.content=content;if(title||allianceEmbedDescription)payload.embeds=[embed];
  try{
    await channel.send(payload);
    await message.reply("La invitación de **"+name+"** se detectó y la información pública disponible quedó registrada.").catch(()=>{});
  }catch(error){
    console.error("[BIXIE][ALLIANCE][PUBLISH]",error);
    await message.reply("La alianza se guardó, pero Bixie no pudo publicarla. Revisa los permisos del canal de destino.").catch(()=>{});
  }
  return true;
}

async function processActivityRoleRules(message) {
  const rules = config.activityRoleRules?.[message.guild.id] || [];
  if (!rules.length) return;
  const member = message.member || await message.guild.members.fetch(message.author.id).catch(() => null);
  if (!member) return;
  const guildState = getGuildState(message.guild.id);
  guildState.activityRoleProgress ||= {};
  const botMember = message.guild.members.me;
  let changed = false;
  for (const rule of rules) {
    if (rule.enabled === false || !rule.addRoleId || !member.roles.cache.has(rule.requiredRoleId) && rule.requiredRoleId) continue;
    const progressKey = String(rule.id) + ":" + member.id;
    const progress = guildState.activityRoleProgress[progressKey] || { count: 0, completed: false };
    if (progress.completed) continue;
    progress.count = Math.min(50000, (Number(progress.count) || 0) + 1);
    changed = true;
    if (progress.count < Math.max(1, Number(rule.messageThreshold) || 1)) {
      guildState.activityRoleProgress[progressKey] = progress;
      continue;
    }
    try {
      const addRole = await message.guild.roles.fetch(rule.addRoleId).catch(() => null);
      const removeRole = rule.removeRoleId ? await message.guild.roles.fetch(rule.removeRoleId).catch(() => null) : null;
      if (!botMember || !addRole || addRole.managed || addRole.id === message.guild.id || addRole.position >= botMember.roles.highest.position || (rule.removeRoleId && (!removeRole || removeRole.managed || removeRole.id === message.guild.id || removeRole.position >= botMember.roles.highest.position))) {
        console.warn("[BIXIE][ACTIVITY-ROLES] Regla omitida por rol inexistente o jerarquía inválida en " + message.guild.id);
        guildState.activityRoleProgress[progressKey] = progress;
        continue;
      }
      if (!member.roles.cache.has(addRole.id)) await member.roles.add(addRole, "Recompensa por actividad: " + progress.count + " mensajes");
      if (removeRole && member.roles.cache.has(removeRole.id)) await member.roles.remove(removeRole, "Transición de rol por actividad");
      progress.completed = true;
      progress.completedAt = Date.now();
      guildState.activityRoleProgress[progressKey] = progress;
      const notice = await message.channel.send({ content: "🎉 <@" + member.id + ">, alcanzaste el objetivo de actividad y recibiste " + addRole + ".", allowedMentions: { users: [member.id], roles: [addRole.id] } }).catch(() => null);
      if (notice) setTimeout(() => notice.delete().catch(() => {}), 10000).unref?.();
    } catch (error) {
      console.error("[BIXIE][ACTIVITY-ROLES] No se pudo completar una transición:", error.message);
      guildState.activityRoleProgress[progressKey] = progress;
    }
  }
  if (changed) saveState();
}

export async function handleCommunityMessage(message) {
  if (!message.guild) return;
  const isBotMessage = Boolean(message.author?.bot);
  // Los mensajes de bots también reciben autorreacciones; los sistemas de
  // seguridad, verificación, actividad y alianzas siguen limitados a personas.
  if (!isBotMessage) {
    if (await handleSecurityMessage(message)) return true;
    await handleVerificationMessage(message);
    await processActivityRoleRules(message);
    if (await handleAllianceSubmission(message)) return true;
  }
  const rules = config.autoReactions?.[message.guild.id] || [];
  for (const rule of rules) {
    if (rule.keyword && message.content.toLowerCase().includes(rule.keyword.toLowerCase())) {
      try { await message.react(rule.emoji); }
      catch (error) { console.error("[BIXIE] No pude aplicar autorreacción:", error.message); }
    }
  }
  const mediaRules = config.autoReactionSettings?.[message.guild.id] || [];
  const attachments=[...(message.attachments?.values?.()||[])];
  const hasImage = attachments.some(file => String(file.contentType || "").startsWith("image/") || /\.(png|jpe?g|gif|webp|avif)(\?|$)/i.test(file.url || "")) || message.embeds?.some(embed => Boolean(embed.image?.url || embed.thumbnail?.url));
  const hasFile = attachments.length>0;
  const applied=new Set();
  for (const rule of mediaRules) {
    if (rule.enabled === false || !Array.isArray(rule.channelIds) || !rule.channelIds.includes(message.channel.id)) continue;
    const matches = rule.mode === "all" || (rule.mode === "images" && hasImage) || (rule.mode === "files" && hasFile);
    if (!matches || !rule.emoji || applied.has(rule.emoji)) continue;
    applied.add(rule.emoji);
    try { await message.react(rule.emoji); }
    catch (error) { console.error("[BIXIE] No pude aplicar autorreacción por tipo de mensaje:", error.message); }
  }
  if (!isBotMessage) {
    const guildState = getGuildState(message.guild.id);
    guildState.lastActivityAt = Date.now();
    guildState.lastActivityChannelId = message.channel.id;
    guildState.revivalSentForActivityAt = null;
    saveState();
  }
}

export async function handleBumpMessage(message, registerBump = null) {
  if (!message.guild || message.author.id !== (config.bump.botIds?.[message.guild.id] || config.bump.botId)) return false;
  const text = [message.content, ...message.embeds.map(embed => [embed.title, embed.description, ...(embed.fields || []).map(field => field.value)].filter(Boolean).join(" "))].join(" ").toLowerCase();
  const confirmed = /bump done|bump successful|successfully bumped|has been bumped|bump realizado|bump completado/.test(text);
  if (!confirmed) return false;
  // Esta confirmación solo actualiza el recordatorio externo; nunca el contador de Bixie Servers.
  const guildState = getGuildState(message.guild.id);
  guildState.lastBumpAt = Date.now();
  guildState.lastBumpChannelId = message.channel.id;
  guildState.bumpReminderSentFor = null;
  const duplicate = guildState.lastBumpConfirmationMessageId === message.id;
  guildState.lastBumpConfirmationMessageId = message.id;
  saveState();
  if (!duplicate) {
    let directoryBump = null;
    if (typeof registerBump === "function") {
      directoryBump = await registerBump(message.guild.id, "", "discord").catch(() => null);
    }
    const counterLine = Number.isFinite(Number(directoryBump?.bumpCount))
      ? "\n**Bumps registrados en Bixie Servers:** "+Number(directoryBump.bumpCount).toLocaleString("es-CO")+"."
      : "";
    const sourceText = [message.content, ...message.embeds.map(embed => [embed.title, embed.description, ...(embed.fields || []).map(field => field.value)].filter(Boolean).join(" "))].join(" ");
    const actorId = String(message.interactionMetadata?.user?.id || message.interaction?.user?.id ||
      (sourceText.match(/(?:bumped by|bump(?:\s+hecho)?\s+por|realizado por)\s*<@!?(\d{17,20})>/i) || [])[1] || "");
    const thankLine = actorId
      ? "¡Gracias, <@" + actorId + ">, por hacer el bump y apoyar a la comunidad!"
      : "¡Gracias a quien hizo el bump por apoyar y dar visibilidad a la comunidad!";
    const thanksImageUrl=await resolveBixieImageAsset(message.client,"bumpThanks");
    await message.channel.send({
      embeds: [new EmbedBuilder()
        .setColor(BIXIE_COLORS.brand)
        .setTitle("💗 ¡Gracias por hacer Bixie Bump!")
        .setDescription("**" + message.guild.name + "** recibió un nuevo bump. " + thankLine + counterLine)
        .addFields({ name: "Próximo bump", value: "Podrás volver a hacer Bixie Bump dentro de aproximadamente 2 horas." })
        .setImage(thanksImageUrl)
        .setFooter(buildBixieFooterPayload("Bixie · Gracias por apoyar a la comunidad", "community"))
        .setTimestamp(new Date())],
      allowedMentions: { parse: [], users: actorId ? [actorId] : [] }
    }).catch(error => console.warn("[BIXIE][BUMP] No se pudo publicar el anuncio:", error.message));
  }
  return true;
}

async function deleteVerificationPrompt(client, challenge) {
  if (!challenge?.dmChannelId || !challenge?.dmMessageId) return;
  try {
    const dm = await client.channels.fetch(challenge.dmChannelId);
    await dm?.messages?.delete(challenge.dmMessageId);
  } catch {}
}

function makeVerificationCode(guildId) {
  const now = Date.now(), activeCodes = new Set();
  for (const [key, challenge] of verificationChallenges) {
    if (Number(challenge.expiresAt) <= now) { verificationChallenges.delete(key); continue; }
    if (String(challenge.guildId) === String(guildId) && challenge.challengeStyle === "code" && challenge.code) activeCodes.add(String(challenge.code));
  }
  let code;
  do { code = String(randomInt(100000, 1000000)); } while (activeCodes.has(code));
  return code;
}
function sendTemporaryVerificationNotice(channel, payload, delay = 8000) {
  return channel.send(payload).then(notice => {
    const timer = setTimeout(() => notice.delete().catch(() => {}), delay);
    timer.unref?.();
    return notice;
  }).catch(() => null);
}

const BUTTON_WORD_DISPLAY_MS = 4500;

function buildVerificationWordRows(nonce, choices) {
  const rows = [];
  for (let offset = 0; offset < choices.length; offset += 5) {
    rows.push(new ActionRowBuilder().addComponents(
      choices.slice(offset, offset + 5).map((letter, localIndex) =>
        new ButtonBuilder()
          .setCustomId("molly_verify_choice:" + nonce + ":" + (offset + localIndex))
          .setLabel(letter)
          .setStyle(ButtonStyle.Secondary)
      )
    ));
  }
  return rows;
}

function scheduleVerificationWordHide(message, challengeKey, nonce) {
  const timer = setTimeout(async () => {
    const current = verificationChallenges.get(challengeKey);
    if (!current || current.nonce !== nonce || Date.now() < current.readyAt ||
        Date.now() >= current.expiresAt) return;
    await message.edit({
      content: "Ahora forma la palabra pulsando las letras en el orden correcto.",
      components: buildVerificationWordRows(nonce, current.choices)
    }).catch(() => {});
  }, BUTTON_WORD_DISPLAY_MS);
  timer.unref?.();
}

async function applyVerificationRoleRewards(guild,member,settings,verifierId="default",reason="Verificación CAPTCHA completada"){
  const botMember=guild.members.me||await guild.members.fetchMe().catch(()=>null);
  if(!botMember||!botMember.permissions.has(PermissionFlagsBits.ManageRoles))throw new Error("Bixie necesita Gestionar roles para entregar las recompensas.");
  const rewards=Array.isArray(settings.rewardRoles)&&settings.rewardRoles.length
    ? settings.rewardRoles
    : (settings.roleId?[{roleId:settings.roleId,durationMinutes:0,replacementRoleId:""}]:[]);
  if(!rewards.length)throw new Error("Este verificador todavía no tiene roles de recompensa.");

  const prepared=[];
  for(const reward of rewards){
    const roleId=String(reward.roleId||"");
    const role=await guild.roles.fetch(roleId).catch(()=>null);
    if(!role||role.managed||role.id===guild.id||role.position>=botMember.roles.highest.position)throw new Error("Bixie no puede administrar uno de los roles configurados. Revisa su jerarquía.");
    const durationMinutes=Math.max(0,Math.min(43200,Number(reward.durationMinutes)||0));
    const replacementRoleId=String(reward.replacementRoleId||"");
    let replacement=null;
    if(replacementRoleId){
      replacement=await guild.roles.fetch(replacementRoleId).catch(()=>null);
      if(!replacement||replacement.managed||replacement.id===guild.id||replacement.id===role.id||replacement.position>=botMember.roles.highest.position){
        throw new Error("Bixie no puede administrar uno de los roles de reemplazo configurados.");
      }
    }
    prepared.push({role,durationMinutes,replacementRoleId:replacement?.id||null});
  }

  const removeRoleIds=Array.isArray(settings.removeOnVerifyRoleIds)&&settings.removeOnVerifyRoleIds.length
    ? [...new Set(settings.removeOnVerifyRoleIds.map(String))]
    : (settings.removeOnVerifyRoleId?[String(settings.removeOnVerifyRoleId)]:[]);
  const removeRoles=[];
  for(const roleId of removeRoleIds){
    const role=await guild.roles.fetch(roleId).catch(()=>null);
    if(!role||role.managed||role.id===guild.id||role.position>=botMember.roles.highest.position)throw new Error("Bixie no puede retirar uno de los roles configurados para quitar al verificar.");
    removeRoles.push(role);
  }
  let finalRole=null;
  if(!settings.temporaryRoleId&&settings.finalRoleId){
    finalRole=await guild.roles.fetch(settings.finalRoleId).catch(()=>null);
    if(finalRole&&(finalRole.managed||finalRole.id===guild.id||finalRole.position>=botMember.roles.highest.position))throw new Error("Bixie no puede administrar el rol final configurado.");
  }

  const guildState=getGuildState(guild.id);
  guildState.roleTransitions||={};
  const granted=[];
  const addedByThisAttempt=[];
  const removedByThisAttempt=[];
  const transitionSnapshot=structuredClone(guildState.roleTransitions);
  try{
    for(const reward of prepared){
      const role=reward.role;
      const alreadyHadRole=member.roles.cache.has(role.id);
      if(!alreadyHadRole){
        await member.roles.add(role,reason);
        addedByThisAttempt.push(role.id);
      }
      if(reward.durationMinutes>0){
        const existingAssignment=Object.entries(guildState.roleTransitions).find(([key,task])=>
          String(task.memberId||key)===String(member.id)&&String(task.removeRoleId||"")===String(role.id)
        );
        // Never schedule removal for a role the member already had independently.
        // If Bixie had already scheduled this same role, extend the existing expiry.
        if(!alreadyHadRole||existingAssignment){
          const assignmentKey=existingAssignment?.[0]||"verification:"+member.id+":"+String(verifierId||"default")+":"+role.id;
          const previousDueAt=Number(existingAssignment?.[1]?.dueAt)||0;
          guildState.roleTransitions[assignmentKey]={
            memberId:member.id,
            dueAt:Math.max(previousDueAt,Date.now()+reward.durationMinutes*60_000),
            removeRoleId:role.id,
            replacementRoleId:reward.replacementRoleId||existingAssignment?.[1]?.replacementRoleId||null,
            reason:"Terminó el período del rol temporal entregado por CAPTCHA",
            source:"verification",
            verifierId:String(verifierId||"default")
          };
        }
      }
      granted.push({roleId:role.id,name:role.name,durationMinutes:reward.durationMinutes,alreadyHadRole});
    }
    for(const removeRole of removeRoles){
      if(!granted.some(item=>item.roleId===removeRole.id)&&member.roles.cache.has(removeRole.id)){
        await member.roles.remove(removeRole,"Rol retirado al completar el CAPTCHA");
        removedByThisAttempt.push(removeRole.id);
      }
    }
    if(finalRole&&!granted.some(item=>item.roleId===finalRole.id)&&!member.roles.cache.has(finalRole.id)){
      await member.roles.add(finalRole,"Rol posterior a la verificación CAPTCHA");
      granted.push({roleId:finalRole.id,name:finalRole.name,durationMinutes:0,alreadyHadRole:false,kind:"final"});
    }
  }catch(error){
    // Restore timers and remove roles newly added by this failed attempt.
    guildState.roleTransitions=transitionSnapshot;
    for(const roleId of addedByThisAttempt){
      await member.roles.remove(roleId,"Reversión de una recompensa CAPTCHA incompleta").catch(()=>{});
    }
    for(const roleId of removedByThisAttempt){
      await member.roles.add(roleId,"Restauración de un rol tras una recompensa CAPTCHA incompleta").catch(()=>{});
    }
    saveState();
    throw error;
  }
  guildState.verificationCompletions||={};
  guildState.verificationCompletions[member.id]||={};
  guildState.verificationCompletions[member.id][String(verifierId||"default")]={completedAt:Date.now(),roleIds:granted.map(item=>item.roleId)};
  saveState();
  return granted;
}
async function handleVerificationMessage(message) {
    const submitted = message.content.trim();
  const candidates=[...verificationChallenges.entries()].filter(([,item]) =>
    String(item.guildId)===String(message.guild.id) &&
    String(item.userId)===String(message.author.id) &&
    String(item.channelId)===String(message.channel.id) &&
    item.challengeStyle!=="buttons"
  );
  const matching=candidates.find(([,item])=>String(item.code)===submitted);
  const selected=matching||(candidates.length===1?candidates[0]:null);
  if(!selected){
    if(candidates.length>1){
      await message.delete().catch(()=>{});
      await sendTemporaryVerificationNotice(message.channel,{content:"Tienes varios CAPTCHA pendientes en este canal. Para evitar mezclar intentos, responde cada verificador en su propio canal o utiliza el código correspondiente." ,allowedMentions:{parse:[]}});
    }
    return;
  }
  const [challengeKey,challenge]=selected;
  const settings=getWebVerificationSettings(message.guild.id,challenge.verifierId||"default");
  if(!settings?.enabled||message.channel.id!==settings.channelId)return;

  await message.delete().catch(() => {});
  if (Date.now() > challenge.expiresAt) {
    verificationChallenges.delete(challengeKey);
    setVerificationCooldown(message.guild.id,message.author.id,15_000,challenge.verifierId||"default");
    await deleteVerificationPrompt(message.client, challenge);
    await sendTemporaryVerificationNotice(message.channel, { content: formatVerificationMessage(settings, "verificationExpiredMessage", { mention: "<@" + message.author.id + ">", username: message.author.username, server: message.guild.name }), allowedMentions: { users: [message.author.id] } });
    return;
  }

  if (submitted !== challenge.code) {
    challenge.attemptsLeft -= 1;
    if (challenge.attemptsLeft <= 0) {
      verificationChallenges.delete(challengeKey);
      setVerificationCooldown(message.guild.id,message.author.id,60_000,challenge.verifierId||"default");
      await deleteVerificationPrompt(message.client, challenge);
      await sendTemporaryVerificationNotice(message.channel, { content: formatVerificationMessage(settings, "verificationAttemptsExhaustedMessage", { mention: "<@" + message.author.id + ">", username: message.author.username, attempts: 0, server: message.guild.name }), allowedMentions: { users: [message.author.id] } });
    } else {
      await sendTemporaryVerificationNotice(message.channel, { content: formatVerificationMessage(settings, "verificationWrongMessage", { mention: "<@" + message.author.id + ">", username: message.author.username, attempts: challenge.attemptsLeft, server: message.guild.name }), allowedMentions: { users: [message.author.id] } });
    }
    return;
  }

  verificationChallenges.delete(challengeKey);
  await deleteVerificationPrompt(message.client, challenge);
  try {
    const member=await message.guild.members.fetch(message.author.id);
    if(settings.requiredRoleIds?.length&&!settings.requiredRoleIds.every(roleId=>member.roles.cache.has(roleId)))throw new Error("El usuario ya no conserva los roles requeridos para este verificador.");
    await applyVerificationRoleRewards(message.guild,member,settings,challenge.verifierId||"default","Verificación CAPTCHA completada");
    await sendTemporaryVerificationNotice(message.channel, { content: formatVerificationMessage(settings, "verificationSuccessMessage", { mention: "<@" + message.author.id + ">", username: message.author.username, server: message.guild.name }), allowedMentions: { users: [message.author.id] } });
  } catch (error) {
    console.error("[BIXIE] Error asignando el rol de verificación:", error);
    await sendTemporaryVerificationNotice(message.channel, { content: formatVerificationMessage(settings, "verificationSystemErrorMessage", { mention: "<@" + message.author.id + ">", username: message.author.username, server: message.guild.name }), allowedMentions: { users: [message.author.id] } });
  }
}

export async function completeWebVerification(client,guildId,userId,verifierId="default"){
  const settings=getWebVerificationSettings(String(guildId),verifierId);
  if(!settings?.enabled||!["web_wait","web_sequence","web_turnstile"].includes(settings.challengeStyle))throw new Error("La verificación web no está activa en este servidor.");
  const guild=client.guilds.cache.get(String(guildId))||await client.guilds.fetch(String(guildId)).catch(()=>null);
  if(!guild)throw new Error("Bixie ya no está disponible en este servidor.");
  const member=await guild.members.fetch(String(userId)).catch(()=>null);
  if(!member)throw new Error("No encontramos tu cuenta entre los miembros del servidor.");
  if(settings.requiredRoleIds?.length&&!settings.requiredRoleIds.every(roleId=>member.roles.cache.has(roleId)))throw new Error("No cumples los roles requeridos para este verificador.");
  if(isVerifierCompleted(guild.id,member.id,verifierId))return {alreadyVerified:true,guildName:guild.name};
  if(String(verifierId||"default")==="default"&&settings.roleId&&member.roles.cache.has(settings.roleId)){
    recordVerifierCompleted(guild.id,member.id,"default",{roleIds:[settings.roleId]});
    return {alreadyVerified:true,guildName:guild.name};
  }
  const grantedRoles=await applyVerificationRoleRewards(guild,member,settings,verifierId,"Verificación web de Bixie completada");
  const successMessage=formatVerificationMessage(settings,"verificationSuccessMessage",{
    mention:member.user.globalName||member.user.username,
    username:member.user.globalName||member.user.username,
    server:guild.name
  });
  await member.send(successMessage).catch(()=>{});
  return {alreadyVerified:false,guildName:guild.name,successMessage,grantedRoles};
}

export async function handleVerificationInteraction(interaction) {
  if (interaction.isChatInputCommand() && interaction.commandName === "verification") {
    if (!interaction.guild || !isAdmin(interaction)) {
      await interaction.reply({ content: "Necesitas el permiso Gestionar servidor para configurar la verificación.", ephemeral: true });
      return true;
    }
    const action = interaction.options.getSubcommand();
    if (action === "setup") {
      const guild = interaction.guild;
      const channel = interaction.options.getChannel("channel", true);
      const role = interaction.options.getRole("role", true);
      if (!channel.isTextBased() || !channel.guild || channel.guild.id !== guild.id) {
        await interaction.reply({ content: "Selecciona un canal de texto de este servidor.", ephemeral: true });
        return true;
      }

      const canManageRoles = interaction.memberPermissions?.has(PermissionFlagsBits.ManageRoles) ||
        interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ||
        guild.ownerId === interaction.user.id;
      if (!canManageRoles) {
        await interaction.reply({ content: "Para configurar los roles de verificación también necesitas Gestionar roles.", ephemeral: true });
        return true;
      }

      await interaction.deferReply({ ephemeral: true });
      const updateSetupProgress = currentStep => interaction.editReply({
        embeds: [buildBixieProgressEmbed({
          title: "Preparando la verificación",
          description: "Estoy dejando listo el acceso al servidor. Voy revisando cada parte contigo.",
          steps: ["Revisar roles y permisos", "Guardar los ajustes", "Publicar el panel", "Confirmar la publicación"],
          currentStep
        })],
        allowedMentions: { parse: [] }
      });
      await updateSetupProgress(0);

      const botMember = guild.members.me || await guild.members.fetchMe().catch(() => null);
      const actorMember = await guild.members.fetch(interaction.user.id).catch(() => null);
      const isOwner = guild.ownerId === interaction.user.id;
      const isAdministrator = interaction.memberPermissions?.has(PermissionFlagsBits.Administrator);
      if (!botMember?.permissions.has(PermissionFlagsBits.ManageRoles)) {
        await interaction.editReply({ content: "Bixie necesita el permiso Gestionar roles para asignar los roles de verificación.", embeds: [] });
        return true;
      }

      const current = config.verification?.[guild.id] || {};
      const optionalRoleIds = ["temporary_role","final_role","remove_role"].map(name =>
        interaction.options.getRole(name)?.id || current[
          name === "temporary_role" ? "temporaryRoleId" :
          name === "final_role" ? "finalRoleId" : "removeOnVerifyRoleId"
        ] || null
      );
      const configuredRoles = [role, ...optionalRoleIds.map(id => id ? guild.roles.cache.get(id) : null).filter(Boolean)];
      const roleIds = [role.id, ...optionalRoleIds.filter(Boolean)];
      if (new Set(roleIds).size !== roleIds.length) {
        await interaction.editReply({ content: "Cada función de CAPTCHA necesita un rol distinto. Revisa el rol verificado, temporal, final y el que se retira.", embeds: [] });
        return true;
      }
      const invalidRole = configuredRoles.find(item =>
        item.managed || item.id === guild.id || item.position >= botMember.roles.highest.position ||
        (!isOwner && !isAdministrator && (!actorMember || item.position >= actorMember.roles.highest.position))
      );
      if (invalidRole || optionalRoleIds.some(id => !guild.roles.cache.has(id))) {
        await interaction.editReply({ content: "Uno de los roles no existe o no se puede gestionar por integración o jerarquía. Comprueba los roles de Bixie y los tuyos.", embeds: [] });
        return true;
      }

      if (!botMember.permissionsIn(channel).has([
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.EmbedLinks
      ])) {
        await interaction.editReply({ content: "Bixie necesita Ver canal, Enviar mensajes e Insertar enlaces en el canal de verificación.", embeds: [] });
        return true;
      }

      const style = interaction.options.getString("style") || current.challengeStyle || "code";
      const settings = {
        ...current,
        enabled: true,
        channelId: channel.id,
        roleId: role.id,
        expiresSeconds: Number(current.expiresSeconds) || 300,
        maxAttempts: Number(current.maxAttempts) || 5,
        temporaryRoleId: optionalRoleIds[0],
        finalRoleId: optionalRoleIds[1],
        removeOnVerifyRoleId: optionalRoleIds[2],
        temporaryMinutes: interaction.options.getInteger("duration_minutes") || Number(current.temporaryMinutes) || 60,
        challengeStyle: style
      };
      await updateSetupProgress(1);
      config.verification ||= {};
      config.verification[guild.id] = settings;
      saveConfig();
      await flushCommunityStorage();
      await updateSetupProgress(2);

      const webMode = ["web_wait","web_sequence","web_turnstile"].includes(style);
      const panel = buildVerificationPanelEmbed(settings);
      const row = new ActionRowBuilder().addComponents(webMode
        ? new ButtonBuilder().setLabel("Verificarme").setStyle(ButtonStyle.Link)
            .setURL((process.env.PUBLIC_BASE_URL || "https://bixie.go.altare.global").replace(/\/$/, "") + "/verify?guild=" + guild.id)
        : new ButtonBuilder().setCustomId("molly_verify_start").setLabel("Verificarme")
            .setStyle(ButtonStyle.Success).setEmoji("🔒"));

      try {
        const publishedMessage=await channel.send({ embeds: [panel], components: [row] });
        settings.panelMessageId=publishedMessage.id;
        settings.panelChannelId=channel.id;
        config.verification[guild.id]=settings;
        saveConfig();
        await updateSetupProgress(3);
        await flushCommunityStorage();
        const done = buildBixieEmbed({
          title: getBixieSystemEmoji("success", "✅") + " ¡Verificación lista!",
          description: "Ya publiqué el panel en " + channel + " y el rol de verificado será " + role + ".\n\nCuando alguien entre, podrá completar el desafío desde ese canal.",
          color: BIXIE_COLORS.success,
          category: "verification",
          footer: "Bixie · Todo preparado"
        });
        await interaction.editReply({ content: "", embeds: [done], components: [], allowedMentions: { parse: [] } });
      } catch (error) {
        console.error("[BIXIE][VERIFICATION] No se pudo publicar el panel:", error);
        const failed = buildBixieEmbed({
          title: getBixieSystemEmoji("warning", "⚠️") + " Casi está listo",
          description: "Guardé la configuración, pero no pude publicar el panel. Revisa los permisos del canal y vuelve a intentarlo desde **Dashboard → Seguridad → CAPTCHA y verificación**.",
          color: BIXIE_COLORS.warning,
          category: "verification",
          footer: "Bixie · Revisa los permisos del canal"
        });
        await interaction.editReply({ content: "", embeds: [failed], components: [], allowedMentions: { parse: [] } });
      }
      return true;
    }
    if (action === "disable") {
      if (config.verification[interaction.guild.id]) config.verification[interaction.guild.id].enabled = false;
      saveConfig();
      await interaction.reply({ content: "La verificación quedó desactivada.", ephemeral: true });
      return true;
    }
    const settings = config.verification[interaction.guild.id];
    await interaction.reply({
      content: settings?.enabled
        ? `✅ Activada\nCanal: <#${settings.channelId}>\nRol verificado: <@&${settings.roleId}>\nRol temporal al entrar: ${settings.temporaryRoleId ? "<@&"+settings.temporaryRoleId+">" : "No configurado"}\nRol final al vencer: ${settings.finalRoleId ? "<@&"+settings.finalRoleId+">" : "No configurado"}\nRol que se quita al verificar: ${settings.removeOnVerifyRoleId ? "<@&"+settings.removeOnVerifyRoleId+">" : "No configurado"}\nDuración temporal: ${settings.temporaryMinutes || 60} minutos desde la entrada\nEstilo: ${({code:"Código privado",math:"Operación matemática",buttons:"Desafío con botones",web_wait:"Verificación web por espera",web_sequence:"Verificación web por secuencia",web_turnstile:"Web · Cloudflare Turnstile"}[settings.challengeStyle]||"Código privado")}\nCaducidad CAPTCHA: ${Math.max(60,Number(settings.expiresSeconds)||300)} segundos\nIntentos: ${Math.max(1,Number(settings.maxAttempts)||5)}`
        : "La verificación no está configurada o está desactivada.",
      ephemeral: true
    });
    return true;
  }

  if (interaction.isButton() && interaction.customId.startsWith("molly_verify_choice:")) {
    const [, nonce, choiceRaw] = interaction.customId.split(":");
    const guild = interaction.guild;
    const challengeEntry=[...verificationChallenges.entries()].find(([,item]) => String(item.guildId)===String(guild?.id) && String(item.userId)===String(interaction.user.id) && item.nonce===nonce);
    const challengeKey=challengeEntry?.[0]||verificationChallengeKey(guild?.id,interaction.user.id,"default");
    if(verificationChallengeInFlight.has(challengeKey)){
      await interaction.reply({content:"Tu respuesta anterior todavía se está procesando. Espera un instante.",ephemeral:true});
      return true;
    }
    verificationChallengeInFlight.add(challengeKey);
    try {
    const challenge=verificationChallenges.get(challengeKey);
    const choice=Number(choiceRaw);
    const settings=guild&&challenge?getWebVerificationSettings(guild.id,challenge.verifierId||"default"):null;
    if (!guild || !settings?.enabled || !challenge ||
        challenge.nonce !== nonce || challenge.challengeStyle !== "buttons" ||
        !Number.isInteger(choice) || choice < 0 || choice >= challenge.choices.length) {
      await interaction.reply({ content: "Este desafío ya no está disponible. Pulsa Verificarme para generar otro.", ephemeral: true });
      return true;
    }
    if (Date.now() >= challenge.expiresAt) {
      verificationChallenges.delete(challengeKey);
      await interaction.update({
        content: formatVerificationMessage(settings, "verificationExpiredMessage", {
          mention: "<@" + interaction.user.id + ">",
          username: interaction.user.globalName || interaction.user.username,
          server: guild.name
        }),
        allowedMentions: { users: [interaction.user.id] },
        components: []
      });
      return true;
    }
    if (Date.now() < challenge.readyAt) {
      await interaction.reply({ content: "Espera a que desaparezca la palabra antes de responder.", ephemeral: true });
      return true;
    }

    const result = applyButtonWordChallengeStep(challenge, choice);
    if (result.status === "invalid") {
      await interaction.reply({ content: "Ese botón ya no forma parte del desafío activo.", ephemeral: true });
      return true;
    }

    const next = result.challenge;
    if (result.status === "wrong" || result.status === "exhausted") {
      if (result.status === "exhausted") {
        verificationChallenges.delete(challengeKey);
        setVerificationCooldown(guild.id,interaction.user.id,60_000,challenge.verifierId||"default");
        await interaction.update({
          content: formatVerificationMessage(settings, "verificationAttemptsExhaustedMessage", {
            mention: "<@" + interaction.user.id + ">",
            username: interaction.user.globalName || interaction.user.username,
            attempts: 0,
            server: guild.name
          }),
          allowedMentions: { users: [interaction.user.id] },
          components: []
        });
        return true;
      }

      next.readyAt = Date.now() + BUTTON_WORD_DISPLAY_MS;
      verificationChallenges.set(challengeKey, next);
      await interaction.update({
        content: "La secuencia no coincide. Te quedan " + next.attemptsLeft +
          " intentos. Memoriza otra vez: **" + next.word + "**",
        components: buildVerificationWordRows(nonce, next.choices)
      });
      scheduleVerificationWordHide(interaction.message, challengeKey, nonce);
      return true;
    }

    verificationChallenges.set(challengeKey, next);
    if (result.status === "progress") {
      await interaction.update({
        content: "Letras correctas: " + next.progress + "/" + next.sequence.length +
          ". Selecciona la siguiente letra.",
        components: buildVerificationWordRows(nonce, next.choices)
      });
      return true;
    }

    verificationChallenges.delete(challengeKey);
    try {
      const member=await guild.members.fetch(interaction.user.id);
      await applyVerificationRoleRewards(guild,member,settings,challenge.verifierId||"default","Verificación CAPTCHA completada mediante palabra y botones");
      await interaction.update({
        content: formatVerificationMessage(settings, "verificationSuccessMessage", {
          mention: "<@" + interaction.user.id + ">",
          username: interaction.user.globalName || interaction.user.username,
          server: guild.name
        }),
        allowedMentions: { users: [interaction.user.id] },
        embeds: [],
        components: []
      });
    } catch (error) {
      console.error("[BIXIE] Error completando CAPTCHA con palabra y botones:", error);
      await interaction.update({
        content: formatVerificationMessage(settings, "verificationSystemErrorMessage", {
          mention: "<@" + interaction.user.id + ">",
          username: interaction.user.globalName || interaction.user.username,
          server: guild.name
        }),
        allowedMentions: { users: [interaction.user.id] },
        embeds: [],
        components: []
      }).catch(() => {});
    }
    return true;
    } finally {
      verificationChallengeInFlight.delete(challengeKey);
    }
  }

  if(!interaction.isButton())return false;
  const startMatch=/^molly_verify_start(?::([a-f0-9]{16}))?$/.exec(interaction.customId);
  if(!startMatch)return false;
  const verifierId=startMatch[1]||"default";
  const guild=interaction.guild;
  const settings=guild?getWebVerificationSettings(guild.id,verifierId):null;
  if (!guild || !settings?.enabled || interaction.channelId !== settings.channelId) {
    await interaction.reply({ content: "La verificación no está activa en este canal.", ephemeral: true });
    return true;
  }
  const member = await guild.members.fetch(interaction.user.id);
  if(isVerifierCompleted(guild.id,member.id,verifierId)||(verifierId==="default"&&settings.roleId&&member.roles.cache.has(settings.roleId))){
    if(verifierId==="default"&&!isVerifierCompleted(guild.id,member.id,verifierId))recordVerifierCompleted(guild.id,member.id,verifierId,{roleIds:[settings.roleId]});
    await interaction.reply({content:"Ya completaste este verificador.",ephemeral:true});
    return true;
  }
  const challengeKey = verificationChallengeKey(guild.id,interaction.user.id,verifierId);
  const existing = verificationChallenges.get(challengeKey);
  if (existing && Date.now() < existing.expiresAt) {
    await interaction.reply({ content: existing.challengeStyle === "buttons" ? "Ya tienes un CAPTCHA de palabra abierto. Continúa en la interacción privada que ya se mostró." : "Ya tenés una verificación pendiente. Revisá tus mensajes privados y escribí la respuesta en este canal.", ephemeral: true });
    return true;
  }
  const cooldownRemaining=getVerificationCooldownRemaining(guild.id,member.id,verifierId);
  if(cooldownRemaining>0){
    await interaction.reply({content:"Espera "+Math.ceil(cooldownRemaining/1000)+" segundos antes de iniciar otro CAPTCHA.",ephemeral:true});
    return true;
  }
  const challengeStyle = ["math", "buttons"].includes(settings.challengeStyle) ? settings.challengeStyle : "code";
  if (["web_wait","web_sequence","web_turnstile"].includes(settings.challengeStyle)) {
    await interaction.reply({ content: "Este servidor utiliza la verificación web. Abre el botón **Verificarme** del panel y completa el proceso en la página de Bixie.", ephemeral: true });
    return true;
  }
  if (challengeStyle === "buttons") {
    const wordChallenge = createButtonWordChallenge();
    const nonce = randomBytes(12).toString("hex");
    const expiresSeconds = Math.max(60, Math.min(1800, Number(settings.expiresSeconds) || 300));
    const maxAttempts = Math.max(1, Math.min(10, Number(settings.maxAttempts) || 5));
    const challenge = {
      ...wordChallenge,
      guildId:guild.id,
      userId:interaction.user.id,
      verifierId,
      channelId: interaction.channelId,
      expiresAt: Date.now() + expiresSeconds * 1000,
      readyAt: Date.now() + BUTTON_WORD_DISPLAY_MS,
      attemptsLeft: maxAttempts,
      progress: 0,
      challengeStyle: "buttons",
      nonce
    };
    verificationChallenges.set(challengeKey, challenge);
    await interaction.reply({
      content: "Memoriza la palabra: **" + challenge.word +
        "**. Desaparecerá en unos segundos; después tendrás que reconstruirla letra por letra.",
      components: buildVerificationWordRows(nonce, challenge.choices),
      ephemeral: true
    });
    const promptMessage = await interaction.fetchReply().catch(() => null);
    if (promptMessage) scheduleVerificationWordHide(promptMessage, challengeKey, nonce);
    setTimeout(() => {
      const current = verificationChallenges.get(challengeKey);
      if (current?.nonce === nonce && Date.now() >= current.expiresAt) {
        verificationChallenges.delete(challengeKey);
        setVerificationCooldown(guild.id,interaction.user.id,15_000,verifierId);
        promptMessage?.edit({
          content: formatVerificationMessage(settings, "verificationExpiredMessage", {
            mention: "<@" + interaction.user.id + ">",
            username: interaction.user.globalName || interaction.user.username,
            server: guild.name
          }),
          components: []
        }).catch(() => {});
      }
    }, expiresSeconds * 1000 + 1000).unref?.();
    return true;
  }
  const left = randomInt(2, 10), right = randomInt(2, 10);
  const code = challengeStyle === "math" ? String(left + right) : makeVerificationCode(guild.id);
  const expiresSeconds = Math.max(60, Math.min(1800, Number(settings.expiresSeconds) || 300));
  const maxAttempts = Math.max(1, Math.min(10, Number(settings.maxAttempts) || 5));
  const expiresAt = Date.now() + expiresSeconds * 1000;
  let dm;
  let dmPrompt;
  try {
    dm = await interaction.user.createDM();
    const challengePrompt = challengeStyle === "math"
      ? "🔐 Resuelve esta operación para verificarte: **" + left + " + " + right + " = ?**"
      : "🔐 Tu código de verificación de Bixie es: **" + code + "**";
    dmPrompt = await dm.send(challengePrompt + "\nEs de un solo uso, sirve durante " + Math.ceil(expiresSeconds/60) + " minuto(s) y debés escribir la respuesta en el canal <#" + interaction.channelId + "> del servidor **" + guild.name + "**. Tenés " + maxAttempts + " intentos.");
  } catch (error) {
    console.warn("[BIXIE][VERIFICATION] No se pudo abrir o enviar el desafío por MD:", {
      userId: interaction.user.id,
      guildId: guild.id,
      code: error?.code || null,
      message: error?.message || String(error)
    });
    await interaction.reply({
      content: "No pude enviarte el desafío por mensaje privado. Comprueba que permites los MD de miembros del servidor y que no tienes bloqueado a Bixie; después vuelve a intentarlo.",
      ephemeral: true
    });
    return true;
  }
  verificationChallenges.set(challengeKey, {
    code,guildId:guild.id,userId:interaction.user.id,channelId:interaction.channelId,verifierId,
    dmChannelId:dm.id,dmMessageId:dmPrompt.id,expiresAt,attemptsLeft:maxAttempts,challengeStyle
  });
  await interaction.reply({ content: challengeStyle==="math"?"📩 Te mandé una operación por mensaje privado. Escribí el resultado en este canal antes de que venza el desafío.":"📩 Te mandé el código por mensaje privado. Escribí sus seis dígitos en este canal antes de que venza el desafío.", ephemeral: true });
  setTimeout(async () => {
    const current = verificationChallenges.get(challengeKey);
    if (current?.dmMessageId === dmPrompt.id && Date.now() >= current.expiresAt) {
      verificationChallenges.delete(challengeKey);
      setVerificationCooldown(guild.id,interaction.user.id,15_000,verifierId);
      await deleteVerificationPrompt(interaction.client, current);
    }
  }, expiresSeconds * 1000 + 1000).unref?.();
  return true;
}

export async function handleAutoReactInteraction(interaction) {
  if (!interaction.isChatInputCommand() || interaction.commandName !== "autoreact") return false;
  if (!interaction.guild || !isAdmin(interaction)) {
    await interaction.reply({ content: "Necesitas el permiso Gestionar servidor para configurar autorreacciones.", ephemeral: true });
    return true;
  }
  const action = interaction.options.getSubcommand();
  const guildRules = config.autoReactions[interaction.guild.id] ||= [];
  if (action === "add") {
    const keyword = interaction.options.getString("word", true).trim().toLowerCase();
    const emoji = interaction.options.getString("emoji", true).trim();
    if (!keyword || keyword.length > 80 || !emoji || emoji.length > 100) { await interaction.reply({ content: "La palabra o el emoji no son válidos.", ephemeral: true }); return true; }
    if (guildRules.some(rule => rule.keyword === keyword)) { await interaction.reply({ content: "Esa palabra ya tiene una reacción configurada.", ephemeral: true }); return true; }
    guildRules.push({ keyword, emoji });
    saveConfig();
    await interaction.reply({ content: "✅ Autorreacción añadida: cuando un mensaje incluya **" + keyword + "**, Bixie reaccionará con " + emoji + ".", ephemeral: true });
    return true;
  }
  if (action === "remove") {
    const keyword = interaction.options.getString("word", true).trim().toLowerCase();
    const before = guildRules.length;
    config.autoReactions[interaction.guild.id] = guildRules.filter(rule => rule.keyword !== keyword);
    saveConfig();
    await interaction.reply({ content: before === config.autoReactions[interaction.guild.id].length ? "No encontré esa palabra." : "🗑️ Autorreacción eliminada.", ephemeral: true });
    return true;
  }
  const description = guildRules.length ? guildRules.map(rule => "• **" + rule.keyword + "** → " + rule.emoji).join("\n") : "No hay autorreacciones configuradas.";
  await interaction.reply({ content: description, ephemeral: true });
  return true;
}

async function finishGiveaway(guild,messageId){
  const list=config.giveaways?.[guild.id]||[], giveaway=list.find(x=>x.messageId===messageId&&!x.ended);
  if(!giveaway)return null;
  giveaway.ended=true;saveConfig();
  const channel=await guild.channels.fetch(giveaway.channelId).catch(()=>null);
  const message=await channel?.messages.fetch(messageId).catch(()=>null);
  if(!message)return "El sorteo se cerró en la base de datos, pero no encontré su mensaje.";
  const entrants=[...new Set(giveaway.entrants||[])], winners=[];
  while(entrants.length&&winners.length<Math.min(giveaway.winners||1,entrants.length))winners.push(entrants.splice(randomInt(entrants.length),1)[0]);
  const embed=new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("🎉 Sorteo finalizado: "+giveaway.prize)
    .setDescription(winners.length?"Ganador(es): "+winners.map(id=>"<@"+id+">").join(", ")+"\nParticipantes: **"+giveaway.entrants.length+"**":"No hubo participantes.\nParticipantes: **0**");
  await message.edit({embeds:[embed],components:[]});
  if(winners.length)await channel.send({content:"🎊 Felicidades "+winners.map(id=>"<@"+id+">").join(", ")+" — ganaste **"+giveaway.prize+"**.",allowedMentions:{users:winners}});
  return "Sorteo finalizado. Ganadores: "+(winners.map(id=>"<@"+id+">").join(", ")||"ninguno");
}



async function fetchExistingBotMessages(channel, client, predicate, limit = 1000) {
  let before;
  let scanned = 0;
  const matches = [];
  while (scanned < limit) {
    const batch = await channel.messages.fetch({ limit: 100, ...(before ? { before } : {}) });
    if (!batch.size) break;
    scanned += batch.size;
    for (const message of batch.values()) {
      if (message.author?.id === client.user.id && predicate(message)) matches.push(message);
    }
    before = batch.last().id;
    if (batch.size < 100) break;
  }
  return matches.sort((a, b) => a.createdTimestamp - b.createdTimestamp);
}

export async function cleanupDiscordPublications(client) {
  if (!client?.user) return false;
  // La documentación y el historial de novedades viven en la web. No consultar
  // IDs de canales históricos que ya pueden no existir en los servidores.

  return true;
}

export async function handleDashboardInteraction(interaction) {
  const commandName = String(interaction.commandName || "").toLowerCase();
  const isLegacyCommunityTest = interaction.isChatInputCommand() &&
    commandName === "community" && interaction.options.getSubcommand(false) === "test";
  const isDashboardCommand = interaction.isChatInputCommand() &&
    (DASHBOARD_ROUTED_COMMANDS.has(commandName) || isLegacyCommunityTest);
  const componentId = String(interaction.customId || "");
  const isDashboardComponent =
    componentId.startsWith("molly_dash_") ||
    componentId.startsWith("molly_dashboard_") ||
    componentId.startsWith("molly:embed:") ||
    componentId.startsWith("molly_security_view:") ||
    (interaction.isButton() && componentId.startsWith("molly_giveaway_join:"));
  if (!isDashboardCommand && !isDashboardComponent) return false;

  if (interaction.isButton() && componentId.startsWith("molly_dashboard_return:")) {
    const [, categoryRaw, targetRaw] = componentId.split(":");
    const roleCategory = categoryRaw === "roles";
    if (!interaction.guild || (roleCategory ? !canManageRoleSettings(interaction) : !isAdmin(interaction))) {
      await interaction.reply({
        content: roleCategory ? "Necesitas Gestionar roles para volver a esta sección." : "Necesitas Gestionar servidor para volver a la configuración del servidor.",
        ephemeral: true
      });
      return true;
    }
    const category = ["general","community","security","roles","xp","entertainment","tickets","server","tools","economy"].includes(categoryRaw) ? categoryRaw : "general";
    const allowedTargets = {
      general:["revival","prefix"],
      community:["welcome","goodbye","boost","logs","alliances","apply","invites","giveaway"],
      security:["security_center","captcha_dashboard","honeypot_dashboard","automod_dashboard"],
      roles:["tagrole_role","self_roles","activity_roles","interaction_roles","bulk_roles"],
      xp:["rankup","thoughts","multiplier"],
      entertainment:["anonymous"],
      tickets:["panel"],
      server:["welcome","bump"],
      tools:["welcome"],
      economy:["welcome"]
    };
    const target = (allowedTargets[category] || []).includes(targetRaw) ? targetRaw : "welcome";
    if (category === "roles" && !canManageRoleSettings(interaction)) {
      await interaction.reply({ content: "Necesitas Gestionar roles para abrir esa sección.", ephemeral: true });
      return true;
    }
    await refreshCommunityConfig().catch(error => console.error("[BIXIE][DASHBOARD] No se pudo actualizar la configuración:", error.message));
    await interaction.update({ embeds: [dashboardEmbed(category, interaction.guild.id)], components: dashboardRows(interaction.guild.id, category, target) });
    return true;
  }
  if (interaction.isStringSelectMenu() && componentId.startsWith("molly_security_view:") && interaction.values?.[0] === "main_dashboard") {
    if (!interaction.guild || !isAdmin(interaction)) {
      await interaction.reply({ content: "Necesitas Gestionar servidor para volver al dashboard.", ephemeral: true });
      return true;
    }
    await interaction.update({ embeds: [dashboardEmbed("security", interaction.guild.id)], components: dashboardRows(interaction.guild.id, "security", "security_center") });
    return true;
  }

  // Los comandos agrupadores abren las mismas secciones y subpaneles del
  // dashboard principal. Las acciones explícitas (por ejemplo /mod ban o
  // /counter create) mantienen su ejecución habitual.
  if (interaction.isChatInputCommand() && commandName === "invites" && interaction.options.getSubcommand(false) === "status") {
    if (!interaction.guild) {
      await interaction.reply({ content: "Las estadísticas de invitaciones solo están disponibles dentro de un servidor.", ephemeral: true });
      return true;
    }
    if (!isAdmin(interaction)) {
      await interaction.reply({ content: "Necesitas el permiso Gestionar servidor para consultar estas estadísticas.", ephemeral: true });
      return true;
    }
    const inviteState = getGuildState(interaction.guild.id);
    const totals = Object.entries(inviteState.inviteCounts || {})
      .map(([userId, count]) => [userId, Math.max(0, Number(count) || 0)])
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1]);
    const total = totals.reduce((sum, [, count]) => sum + count, 0);
    const top = totals.slice(0, 10).map(([userId, count], index) =>
      (index + 1) + ". <@" + userId + "> — **" + count.toLocaleString("es-CO") + "**"
    ).join("\n") || "Todavía no hay invitaciones atribuidas.";
    const settings = guildSettings("guildEvents", interaction.guild.id);
    const embed = new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("Bixie · Estadísticas de invitaciones")
      .setDescription("**Entradas atribuidas:** " + total.toLocaleString("es-CO") +
        "\n**Invitadores registrados:** " + totals.length +
        "\n**Seguimiento de avisos:** " + (settings.invitesEnabled === true ? "Activado" : "Desactivado") +
        "\n**Canal:** " + (settings.invitesChannelId ? "<#" + settings.invitesChannelId + ">" : "Sin configurar"))
      .addFields({ name: "Invitadores con más entradas", value: top.slice(0, 1024), inline: false })
      .setFooter(buildBixieFooterPayload("Los contadores se conservan por servidor.", "community"));
    await interaction.reply({ embeds: [embed], ephemeral: true });
    return true;
  }

  if (interaction.isChatInputCommand()) {
    const subcommand = interaction.options.getSubcommand(false);
    const groupedRoutes = {
      security: ["security", "security_center"],
      experience: ["xp", "rankup"],
      tickets: ["tickets", "panel"],
      server: ["server", "welcome"],
      tools: ["tools", "welcome"],
      economy: ["economy", "welcome"]
    };
    let route = groupedRoutes[commandName] || null;
    if (commandName === "community" && subcommand === "panel") route = ["community", "welcome"];
    if (commandName === "roles" && subcommand === "panel") route = ["roles", "tagrole_role"];
    if (route) {
      if (!interaction.guild) {
        await interaction.reply({ content: "Este panel solo está disponible dentro de un servidor.", ephemeral: true });
        return true;
      }
      const rolePanel = commandName === "roles" && subcommand === "panel";
      const hasPanelAccess = rolePanel ? canManageRoleSettings(interaction) : isAdmin(interaction);
      if (!hasPanelAccess) {
        await interaction.reply({
          content: rolePanel ? "Necesitas Gestionar roles para abrir este panel." : "Necesitas Gestionar servidor para abrir este panel.",
          ephemeral: true
        });
        return true;
      }
      try { await refreshCommunityConfig(); }
      catch (error) { console.error("[BIXIE][DASHBOARD] No se pudo sincronizar la configuración:", error.message); }
      const [category, target] = route;
      await interaction.reply({
        embeds: [dashboardEmbed(category, interaction.guild.id)],
        components: dashboardRows(interaction.guild.id, category, target),
        ephemeral: true
      });
      return true;
    }
  }

  if (isDashboardCommand && interaction.guildId) {
    try { await refreshCommunityConfig(); }
    catch (error) { console.error("[BIXIE][DASHBOARD] No se pudo sincronizar la configuración:", error.message); }
  }

  if (interaction.isChatInputCommand() && commandName === "configure") {
    if (!interaction.guild) {
      await interaction.reply({ content: "La configuración solo está disponible dentro de un servidor.", ephemeral: true });
      return true;
    }
    if (!isAdmin(interaction)) {
      await interaction.reply({ content: "Necesitas el permiso Gestionar servidor para editar la configuración.", ephemeral: true });
      return true;
    }
    const section = interaction.options.getSubcommand(false);
    if (section === "alliances") {
      await interaction.reply({ embeds: [allianceDashboardEmbed(interaction.guild.id)], components: allianceDashboardRows(interaction.guild.id), ephemeral: true });
      return true;
    }
    const routes = {
      welcome: ["community", "welcome"],
      goodbye: ["community", "goodbye"],
      community: ["community", "welcome"],
      security: ["security", "security_center"],
      progress: ["xp", "rankup"],
      roles: ["roles", "tagrole_role"],
      support: ["tickets", "panel"],
      economy: ["economy", "welcome"],
      server: ["server", "welcome"],
      tools: ["tools", "welcome"]
    };
    const route = routes[section];
    if (!route) return false;
    const [category, target] = route;
    await interaction.reply({
      embeds: [dashboardEmbed(category, interaction.guild.id)],
      components: dashboardRows(interaction.guild.id, category, target),
      ephemeral: true
    });
    return true;
  }

  if (interaction.isChatInputCommand() && commandName === "roles" && interaction.options.getSubcommand(false) === "setup") {
    if (!interaction.guild) {
      await interaction.reply({content:"La configuración de roles solo está disponible dentro de un servidor.",ephemeral:true});
      return true;
    }
    const canManageRoles = interaction.memberPermissions?.has(PermissionFlagsBits.ManageRoles) ||
      interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ||
      interaction.guild.ownerId === interaction.user.id;
    if (!canManageRoles) {
      await interaction.reply({content:"Necesitás el permiso Gestionar roles para abrir esta sección.",ephemeral:true});
      return true;
    }
    try { await refreshCommunityConfig(); }
    catch(error) { console.error("[BIXIE][ROLES] No se pudo sincronizar la configuración:",error.message); }
    await interaction.reply({
      embeds:[dashboardEmbed("roles",interaction.guild.id)],
      components:dashboardRows(interaction.guild.id,"roles"),
      ephemeral:true
    });
    return true;
  }

  if (interaction.isChatInputCommand() && ["dashboard", "set"].includes(commandName)) {
    if (!interaction.guild) {
      await interaction.reply({ content: "El dashboard de administración solo está disponible dentro de un servidor.", ephemeral: true });
      return true;
    }
    if (!isAdmin(interaction)) {
      await interaction.reply({ content: "Necesitas el permiso Gestionar servidor para abrir el dashboard.", ephemeral: true });
      return true;
    }
    await interaction.reply({
      embeds: [dashboardEmbed("general", interaction.guild.id)],
      components: dashboardRows(interaction.guild.id, "general"),
      ephemeral: true
    });
    return true;
  }

  if (interaction.isChatInputCommand() && Object.hasOwn({
    "welcome-settings":1,"goodbye-settings":1,"private-welcome-settings":1,"boost-settings":1,"logs-settings":1,"roles-settings":1,"reaction-roles":1,"activity-roles":1,"tag-roles":1,"self-roles":1,"security-settings":1,"captcha-settings":1,"honeypot-settings":1,"automod-settings":1,"moderation-settings":1,"levels-settings":1,"community-settings":1,"giveaway-settings":1,"tools-settings":1,"tickets-settings":1,"server-settings":1,"economy-settings":1,"revival-settings":1,"bump-settings":1
  }, interaction.commandName)) {
    if (!interaction.guild) {
      await interaction.reply({content:"Estos ajustes solo están disponibles dentro de un servidor.",ephemeral:true});
      return true;
    }
    if (!isAdmin(interaction)) {
      await interaction.reply({content:"Necesitas el permiso Gestionar servidor para abrir estos ajustes.",ephemeral:true});
      return true;
    }
    const shortcut=interaction.commandName;
    const routes={
      "welcome-settings":["community","welcome"],
      "goodbye-settings":["community","goodbye"],
      "private-welcome-settings":["community","welcome_dm"],
      "boost-settings":["community","boost"],
      "logs-settings":["community","logs"],
      "giveaway-settings":["community","giveaway"],
      "roles-settings":["roles","tagrole_role"],
      "reaction-roles":["roles","interaction_roles"],
      "activity-roles":["roles","activity_roles"],
      "tag-roles":["roles","tagrole_role"],
      "self-roles":["roles","self_roles"],
      "security-settings":["security","security_center"],
      "captcha-settings":["security","captcha_dashboard"],
      "honeypot-settings":["security","honeypot_dashboard"],
      "automod-settings":["security","automod_dashboard"],
      "moderation-settings":["security","security_center"],
      "levels-settings":["xp","rankup"],
      "community-settings":["community","welcome"],
      "tools-settings":["tools","welcome"],
      "tickets-settings":["tickets","panel"],
      "server-settings":["server","welcome"],
      "economy-settings":["economy","welcome"],
      "revival-settings":["general","revival"],
      "bump-settings":["server","bump"]
    };
    const route=routes[shortcut];
    if(!route){
      await interaction.reply({content:"Ese acceso de configuración no está disponible.",ephemeral:true});
      return true;
    }
    try { await refreshCommunityConfig(); }
    catch(error) { console.error("[BIXIE][SET] No se pudo sincronizar la configuración:",error.message); }
    const [category,target]=route;
    await interaction.reply({
      embeds:[dashboardEmbed(category,interaction.guild.id)],
      components:dashboardRows(interaction.guild.id,category,target),
      ephemeral:true
    });
    return true;
  }

  // Accesos de funciones específicas que todavía tienen un flujo propio del dashboard.
  if (interaction.isChatInputCommand() && ["rankup","giveaway"].includes(interaction.commandName)) {
    if (!interaction.guild) {
      await interaction.reply({content:"Esta configuración está disponible dentro de un servidor.",ephemeral:true});
      return true;
    }
    const command = interaction.commandName;
    if (!isAdmin(interaction)) {
      await interaction.reply({content:"Necesitas el permiso Gestionar servidor para esta acción.",ephemeral:true});
      return true;
    }
    if (command === "rankup") {
      const action = interaction.options.getSubcommand(false);
      const guildId = interaction.guild.id;
      config.rankup ||= {};
      const settings = config.rankup[guildId] ||= {};
      if (action === "enable") {
        settings.enabled = true;
        saveConfig();
        await flushCommunityStorage();
        await interaction.reply({content:"Sistema de niveles activado. Bixie comenzará a acumular XP por actividad en este servidor; los datos anteriores se conservan.",ephemeral:true});
        return true;
      }
      if (action === "disable") {
        settings.enabled = false;
        saveConfig();
        await flushCommunityStorage();
        await interaction.reply({content:"Sistema de niveles desactivado. Se detiene la obtención de XP y las subidas automáticas; tus niveles, XP y recompensas guardadas no se borran.",ephemeral:true});
        return true;
      }
      const channel = settings.channelId ? "<#"+settings.channelId+">" : "sin configurar";
      const rewards = (config.rankRewards?.[guildId] || []).length;
      await interaction.reply({content:"Sistema de niveles: **"+(settings.enabled===true?"Activado":"Desactivado")+"**\nCanal de anuncios: "+channel+"\nRecompensas de rol: **"+rewards+"**\n\nUsa /rankup enable o /rankup disable para cambiar el estado.",ephemeral:true});
      return true;
    }
    if (command === "alliances") {
      await interaction.reply({
        embeds:[dashboardEmbed("community",interaction.guild.id)],
        components:dashboardRows(interaction.guild.id,"community","alliances"),
        ephemeral:true
      });
      return true;
    }
    if (command === "interactionrole") {
      await interaction.reply({embeds:[dashboardEmbed("roles",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"roles","interaction_roles"),ephemeral:true});
      return true;
    }
    if (command === "giveaway") {
      const action = interaction.options.getSubcommand(false);
      if (action === "start") {
        const guild = interaction.guild;
        const channel = interaction.options.getChannel("channel", true);
        const prize = interaction.options.getString("prize", true).trim();
        const minutes = interaction.options.getInteger("duration_minutes", true);
        const winners = interaction.options.getInteger("winners") || 1;
        if (!channel?.isTextBased() || channel.guildId !== guild.id || !prize ||
            !Number.isInteger(minutes) || minutes < 1 || minutes > 10080 ||
            !Number.isInteger(winners) || winners < 1 || winners > 10) {
          await interaction.reply({content:"Revisa el canal, el premio, la duración y la cantidad de ganadores.",ephemeral:true});
          return true;
        }
        const botMember = guild.members.me || await guild.members.fetchMe().catch(() => null);
        const channelPermissions = botMember ? channel.permissionsFor(botMember) : null;
        if (!channelPermissions?.has([
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.EmbedLinks
        ])) {
          await interaction.reply({content:"Bixie necesita Ver canal, Enviar mensajes e Insertar enlaces en el canal del sorteo.",ephemeral:true});
          return true;
        }
        await interaction.deferReply({ephemeral:true});
        const endsAt = Date.now() + minutes * 60000;
        const embed = new EmbedBuilder().setColor(BIXIE_COLORS.brand)
          .setTitle("Sorteo: " + prize)
          .setDescription("Pulsa el botón para participar.\nGanadores: **" + winners +
            "**\nFinaliza: <t:" + Math.floor(endsAt / 1000) + ":R>\nParticipantes: **0**");
        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId("molly_giveaway_join:pending")
            .setLabel("Participar (0)").setStyle(ButtonStyle.Success)
        );
        let sent = null;
        try {
          sent = await channel.send({embeds:[embed],components:[row]});
          row.components[0].setCustomId("molly_giveaway_join:" + sent.id);
          await sent.edit({components:[row]});
          config.giveaways ||= {};
          const list = config.giveaways[guild.id] ||= [];
          list.push({messageId:sent.id,channelId:channel.id,prize,endsAt,winners,entrants:[],ended:false});
          saveConfig();
          await interaction.editReply({content:"Sorteo publicado en <#" + channel.id + ">. Finaliza <t:" + Math.floor(endsAt / 1000) + ":R>."});
        } catch (error) {
          await sent?.delete().catch(() => {});
          console.error("[BIXIE][GIVEAWAY] No se pudo publicar el sorteo:", error);
          await interaction.editReply({content:"No pude publicar el sorteo. Comprueba los permisos del canal y vuelve a intentarlo."}).catch(() => {});
        }
        return true;
      }
      if (action === "end") {
        const messageId = interaction.options.getString("message_id", true).trim();
        await interaction.deferReply({ephemeral:true});
        const result = await finishGiveaway(interaction.guild, messageId);
        await interaction.editReply({content:result || "No encontré un sorteo activo con ese ID."});
        return true;
      }
      await interaction.reply({
        embeds:[new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("Bixie · Sorteos").setDescription("Administra los sorteos desde este panel. Puedes crear uno nuevo o finalizar un sorteo activo.")],
        components:[new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("molly_dash_giveaway_action").setPlaceholder("Seleccioná una acción").addOptions([
          {label:"Crear sorteo",value:"start",description:"Configurar premio, canal, duración y ganadores"},
          {label:"Finalizar sorteo",value:"end",description:"Cerrar un sorteo activo por ID de mensaje"}
        ]))],
        ephemeral:true
      });
      return true;
    }
  }

  if (interaction.isButton() && componentId.startsWith("molly_giveaway_join:")) {
    const messageId = componentId.slice("molly_giveaway_join:".length);
    if (!interaction.guild || !interaction.message || interaction.message.id !== messageId) {
      await interaction.reply({ content: "No pude validar este sorteo. Vuelve a abrir el mensaje original.", ephemeral: true });
      return true;
    }

    const giveaway = (config.giveaways?.[interaction.guild.id] || [])
      .find(item => String(item.messageId) === messageId);
    if (!giveaway || giveaway.ended) {
      await interaction.reply({ content: "Este sorteo ya no está disponible.", ephemeral: true });
      return true;
    }
    if (Number(giveaway.endsAt) <= Date.now()) {
      try { await finishGiveaway(interaction.guild, messageId); }
      catch (error) { console.error("[BIXIE][GIVEAWAY] No se pudo cerrar el sorteo vencido:", error); }
      await interaction.reply({ content: "El periodo de participación terminó. El sorteo ya está cerrándose.", ephemeral: true });
      return true;
    }

    giveaway.entrants = Array.isArray(giveaway.entrants) ? giveaway.entrants : [];
    if (giveaway.entrants.includes(interaction.user.id)) {
      await interaction.reply({ content: "Ya estás participando en este sorteo.", ephemeral: true });
      return true;
    }

    giveaway.entrants.push(interaction.user.id);
    saveConfig();

    const count = giveaway.entrants.length;
    const existingEmbed = interaction.message.embeds?.[0]
      ? EmbedBuilder.from(interaction.message.embeds[0])
      : null;
    if (existingEmbed) {
      const description = String(existingEmbed.data.description || "");
      const updatedDescription = description.replace(/Participantes:\s*\*\*\d+\*\*/i, "Participantes: **" + count + "**");
      if (updatedDescription !== description) existingEmbed.setDescription(updatedDescription);
    }
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("molly_giveaway_join:" + messageId)
        .setLabel("Participar (" + count + ")")
        .setStyle(ButtonStyle.Success)
    );
    await interaction.message.edit({
      ...(existingEmbed ? { embeds: [existingEmbed] } : {}),
      components: [row]
    }).catch(error => console.error("[BIXIE][GIVEAWAY] No se pudo actualizar el contador del botón:", error.message));
    await interaction.reply({ content: "¡Listo! Ya estás participando en **" + giveaway.prize + "**.", ephemeral: true });
    return true;
  }

  if (interaction.isStringSelectMenu() && interaction.customId === "molly_dash_interactionrole_action") {
    if (!interaction.guild || !isAdmin(interaction)) {
      await interaction.reply({content:"Necesitas Gestionar servidor.",ephemeral:true});
      return true;
    }
    const action=interaction.values[0], guildId=interaction.guild.id;
    if (action === "add") {
      await interaction.update({embeds:[new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("Bixie · Crear rol por reacción").setDescription("Primero, selecciona el canal que contiene el mensaje.")],components:[new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("molly_dash_interaction_channel").setPlaceholder("Seleccioná un canal de texto").setChannelTypes(ChannelType.GuildText)),new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_dashboard_return:roles:interaction_roles").setLabel("Volver a Roles").setStyle(ButtonStyle.Secondary))]});
      return true;
    }
    const rules=config.interactionRoles?.[guildId]||[];
    if (action === "list") {
      await interaction.reply({content:rules.length?rules.slice(0,20).map(rule=>"• <#"+rule.channelId+"> · mensaje "+rule.messageId+" · "+rule.emoji+" → <@&"+rule.roleId+">").join("\n"):"Todavía no hay reglas de roles por reacción.",components:[new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_dashboard_return:roles:interaction_roles").setLabel("Volver a Roles").setStyle(ButtonStyle.Secondary))],ephemeral:true});
      return true;
    }
    if (action === "remove") {
      const options=rules.slice(0,25).map((rule,index)=>({label:(String(rule.emoji)+" · "+String(rule.roleId)).slice(0,100),value:String(index),description:("Canal "+rule.channelId+" · mensaje "+rule.messageId).slice(0,100)}));
      if (!options.length) {
        await interaction.reply({content:"Todavía no hay reglas para eliminar.",ephemeral:true});
        return true;
      }
      await interaction.update({embeds:[new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("Bixie · Eliminar rol por reacción").setDescription("Selecciona la regla que quieres eliminar.")],components:[new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("molly_dash_pick:interactionremove").setPlaceholder("Seleccioná una regla").addOptions(options)),new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_dashboard_return:roles:interaction_roles").setLabel("Volver a Roles").setStyle(ButtonStyle.Secondary))]});
      return true;
    }
  }

  if (interaction.isStringSelectMenu() && interaction.customId === "molly_dash_giveaway_action") {
    if (!interaction.guild || !isAdmin(interaction)) {
      await interaction.reply({content:"Necesitas Gestionar servidor.",ephemeral:true});
      return true;
    }
    const action=interaction.values[0], guild=interaction.guild, guildId=guild.id;
    if (action === "start") {
      const values=await collectDashboardFields(interaction,[
        {key:"channel",label:"ID del canal",maxLength:20,prompt:"Escribe el ID del canal donde se publicará el sorteo."},
        {key:"prize",label:"premio",maxLength:200,prompt:"Describe el premio del sorteo."},
        {key:"minutes",label:"duración en minutos",maxLength:5,prompt:"Escribe la duración (1 a 10080 minutos)."},
        {key:"winners",label:"cantidad de ganadores",maxLength:2,prompt:"Escribe la cantidad de ganadores (1 a 10)."}
      ]);
      if (!values) return true;
      const channel=await guild.channels.fetch(values.channel.trim()).catch(()=>null);
      const prize=values.prize.trim(), minutes=Number(values.minutes), winners=Number(values.winners||1);
      if (!channel?.isTextBased() || !prize || !Number.isInteger(minutes) || minutes<1 || minutes>10080 || !Number.isInteger(winners) || winners<1 || winners>10) {
        await interaction.followUp({content:"Revisá el canal, el premio, la duración (1–10080) y la cantidad de ganadores (1–10).",ephemeral:true}).catch(()=>{});
        return true;
      }
      const endsAt=Date.now()+minutes*60000;
      const embed=new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("Sorteo: "+prize).setDescription("Pulsa el botón para participar.\nGanadores: **"+winners+"**\nFinaliza: <t:"+Math.floor(endsAt/1000)+":R>\nParticipantes: **0**");
      const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_giveaway_join:pending").setLabel("Participar (0)").setStyle(ButtonStyle.Success));
      const sent=await channel.send({embeds:[embed],components:[row]});
      row.components[0].setCustomId("molly_giveaway_join:"+sent.id);
      await sent.edit({components:[row]});
      config.giveaways ||= {};
      const list=config.giveaways[guildId] ||= [];
      list.push({messageId:sent.id,channelId:channel.id,prize,endsAt,winners,entrants:[],ended:false});
      saveConfig();
      await interaction.followUp({content:"Sorteo publicado en "+channel+".",ephemeral:true}).catch(()=>{});
      return true;
    }
    if (action === "end") {
      const values=await collectDashboardFields(interaction,[{key:"message",label:"ID del mensaje",maxLength:20,prompt:"Escribe el ID del mensaje del sorteo que querés finalizar."}]);
      if (!values) return true;
      const result=await finishGiveaway(guild,values.message.trim());
      await interaction.followUp({content:result||"No encontré un sorteo activo con ese ID.",ephemeral:true}).catch(()=>{});
      return true;
    }
  }

  if (interaction.isChatInputCommand() && interaction.commandName === "automation") {
    if (!interaction.guild || !isAdmin(interaction)) {
      await interaction.reply({content:"Necesitas Gestionar servidor para configurar automatizaciones.",ephemeral:true});
      return true;
    }
    const sub=interaction.options.getSubcommand();
    if(sub==="revival"){
      const active=interaction.options.getBoolean("enabled");
      const channel=interaction.options.getChannel("channel");
      const role=interaction.options.getRole("role");
      const minutes=interaction.options.getInteger("minutes");
      const message=interaction.options.getString("message");
      if(minutes!==null&&(!Number.isInteger(minutes)||minutes<15||minutes>1440)){
        await interaction.reply({content:"El intervalo debe estar entre 15 y 1440 minutos.",ephemeral:true});return true;
      }
      if(role&&(role.managed||role.id===interaction.guild.id||role.position>=interaction.guild.members.me.roles.highest.position)){
        await interaction.reply({content:"Bixie no puede asignar o mencionar ese rol por su jerarquía.",ephemeral:true});return true;
      }
      await updateWebCommunitySettings(interaction.guild.id,{chatRevival:{
        ...(active!==null?{enabled:active}:{}),
        ...(channel?{channelId:channel.id}:{}),
        ...(role?{roleId:role.id}:{}),
        ...(minutes!==null?{inactiveMinutes:minutes}:{}),
        ...(message!==null?{message}:{})
      }});
      const settings=getWebCommunitySettings(interaction.guild.id).chatRevival;
      await interaction.reply({content:"Chat Revival actualizado. Estado: "+(settings.enabled?"activo":"pausado")+". Canal: "+(settings.channelId?"<#"+settings.channelId+">":"no configurado")+". Intervalo: "+settings.inactiveMinutes+" minutos.",ephemeral:true});
      return true;
    }
    if(sub==="bump"){
      const active=interaction.options.getBoolean("enabled");
      const minutes=interaction.options.getInteger("minutes");
      const message=interaction.options.getString("message");
      const botId=interaction.options.getString("bot-id");
      if(minutes!==null&&(!Number.isInteger(minutes)||minutes<30||minutes>1440)){
        await interaction.reply({content:"El intervalo debe estar entre 30 y 1440 minutos.",ephemeral:true});return true;
      }
      if(botId!==null&&!/^\d{17,20}$/.test(botId)){
        await interaction.reply({content:"El ID del bot debe tener entre 17 y 20 dígitos.",ephemeral:true});return true;
      }
      await updateWebCommunitySettings(interaction.guild.id,{bump:{
        ...(active!==null?{enabled:active}:{}),
        ...(minutes!==null?{reminderMinutes:minutes}:{}),
        ...(message!==null?{message}:{}),
        ...(botId!==null?{botId}:{})
      }});
      const settings=getWebCommunitySettings(interaction.guild.id).bump;
      await interaction.reply({content:"Recordatorios de bump actualizados. Estado: "+(settings.enabled?"activos":"pausados")+". Intervalo: "+settings.reminderMinutes+" minutos.",ephemeral:true});
      return true;
    }
    if(sub==="status"){
      const current=getWebCommunitySettings(interaction.guild.id);
      await interaction.reply({content:"Chat Revival: "+(current.chatRevival.enabled?"activo":"pausado")+" · "+current.chatRevival.inactiveMinutes+" min.\nBump: "+(current.bump.enabled?"activo":"pausado")+" · "+current.bump.reminderMinutes+" min.\nPrefijo: "+getGuildPrefix(interaction.guild.id),ephemeral:true});
      return true;
    }
  }


  if (interaction.isChatInputCommand() && (interaction.commandName === "community-test" || (interaction.commandName === "community" && interaction.options.getSubcommand(false) === "test"))) {
    if (!interaction.guild || !isAdmin(interaction)) { await interaction.reply({content:"Necesitas Gestionar servidor para probar eventos.",ephemeral:true}); return true; }
    await interaction.deferReply({ephemeral:true});
    try {
      const result = await sendCommunityEventTest(interaction.client, interaction.guild.id, interaction.commandName === "community-test" ? interaction.options.getString("event", true) : interaction.options.getString("event", true), interaction.user.id);
      await interaction.editReply("🧪 " + result + " Se usó tu cuenta como miembro de prueba; no se modificaron roles ni membresías.");
    } catch (error) {
      await interaction.editReply("No se pudo enviar la prueba: " + String(error.message || "Error desconocido").slice(0,500));
    }
    return true;
  }

  if (interaction.isButton() && interaction.customId.startsWith("molly:embed:")) {
    const [, , templateId, rawIndex] = interaction.customId.split(":");
    const template = interaction.guildId ? getSavedEmbed(interaction.guildId, templateId) : null;
    const button = template?.buttons?.[Number(rawIndex)];
    if (!template || !button) {
      await interaction.reply({ content: "Esta acción ya no está disponible. El embed pudo haber sido actualizado.", ephemeral: true }).catch(() => {});
      return true;
    }
    if (button.action === "role") {
      const role = await interaction.guild?.roles?.fetch(button.roleId).catch(() => null);
      const member = await interaction.guild?.members?.fetch(interaction.user.id).catch(() => null);
      const botMember = interaction.guild?.members?.me;
      if (!role || !member || role.managed || role.id === interaction.guild.id || !botMember || role.position >= botMember.roles.highest.position || !botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
        await interaction.reply({ content: "No se pudo asignar el rol. Puede que ya no exista o que Bixie no tenga permisos suficientes.", ephemeral: true });
      } else if (member.roles.cache.has(role.id)) {
        await interaction.reply({ content: "Ya tienes el rol **" + role.name + "**.", ephemeral: true });
      } else {
        await member.roles.add(role, "Rol obtenido mediante un botón de embed de Bixie");
        await interaction.reply({ content: "Listo: se te asignó el rol **" + role.name + "**.", ephemeral: true });
      }
      return true;
    }
    if (button.action === "channel") {
      const target = interaction.guild?.channels?.cache?.get(button.channelId) || await interaction.guild?.channels?.fetch(button.channelId).catch(() => null);
      if (!target) await interaction.reply({ content: "No pude encontrar el canal configurado.", ephemeral: true });
      else await interaction.reply({ content: "📍 Podés ir al canal desde aquí: <#" + target.id + ">\nhttps://discord.com/channels/" + interaction.guildId + "/" + target.id, ephemeral: true });
      return true;
    }
    if (button.action === "message") {
      const content = String(button.message || "Esta acción está disponible.").slice(0, 1900);
      await interaction.reply({ content, ephemeral: true, allowedMentions: { parse: [] } });
      return true;
    }
    if (button.action === "dm") {
      const content = String(button.message || "¡Hola!").slice(0, 1900);
      try {
        await interaction.user.send({ content, allowedMentions: { parse: [] } });
        await interaction.reply({ content: "✉️ Te envié un mensaje privado.", ephemeral: true });
      } catch {
        await interaction.reply({ content: "No pude enviarte un mensaje privado. Revisá tus ajustes de privacidad.", ephemeral: true });
      }
      return true;
    }
    if (button.action === "ephemeral_embed") {
      const selected = getSavedEmbed(interaction.guildId, button.embedId);
      if (!selected) await interaction.reply({ content: "El embed privado ya no está disponible.", ephemeral: true });
      else {
        const rendered = buildSavedCommunityEmbed(selected, interaction.guild, interaction.channel, interaction.member);
        if (!rendered) await interaction.reply({ content: "Los placeholders hicieron que este embed supere los 6000 caracteres combinados permitidos por Discord.", ephemeral: true });
        else await interaction.reply({ embeds: [rendered], ephemeral: true, allowedMentions: { parse: [] } });
      }
      return true;
    }
    if (button.action === "ephemeral_embeds") {
      const selected = (button.embedIds || []).map(id => getSavedEmbed(interaction.guildId, id)).filter(Boolean).slice(0, 10);
      if (!selected.length) await interaction.reply({ content: "Los embeds privados ya no están disponibles.", ephemeral: true });
      else {
        const rendered = selected.map(item => buildSavedCommunityEmbed(item, interaction.guild, interaction.channel, interaction.member)).filter(Boolean);
        const combinedLength = rendered.reduce((total, embed) => total + getDiscordEmbedTextLength(embed.toJSON()), 0);
        if (!rendered.length) await interaction.reply({ content: "Los placeholders hicieron que los embeds superen los límites de texto permitidos por Discord.", ephemeral: true });
        else if (combinedLength > 6000) await interaction.reply({ content: "Estos embeds superan los 6000 caracteres combinados que Discord permite por mensaje. Reduce el contenido de las plantillas.", ephemeral: true });
        else await interaction.reply({ embeds: rendered, ephemeral: true, allowedMentions: { parse: [] } });
      }
      return true;
    }
    await interaction.reply({ content: "Esta acción no está configurada correctamente.", ephemeral: true });
    return true;
  }
  if (interaction.isAutocomplete() && interaction.commandName === "community") {
    if (!interaction.guildId) { await interaction.respond([]).catch(() => {}); return true; }
    const focused = interaction.options.getFocused(true);
    const supported = ["plantilla_bienvenida","plantilla_bienvenida_privada","plantilla_despedida","plantilla_boost"];
    if (!supported.includes(focused.name)) { await interaction.respond([]).catch(() => {}); return true; }
    const query = String(focused.value || "").trim().toLocaleLowerCase("es");
    const saved = getSavedEmbeds(interaction.guildId);
    const choices = saved
      .filter(item => !query || String(item.name || "").toLocaleLowerCase("es").includes(query))
      .slice(0, 24)
      .map(item => ({ name: String(item.name || "Embed guardado").slice(0, 100), value: String(item.id).slice(0, 100) }));
    if (!query || "quitar".includes(query) || "ninguno".includes(query)) choices.unshift({ name: "Quitar plantilla guardada", value: "none" });
    await interaction.respond(choices.slice(0, 25)).catch(() => {});
    return true;
  }

  if(typeof interaction.customId==="string"&&(interaction.customId.startsWith("molly_dash_alliance_")||["molly_dash_autoreact_channels","molly_dash_autoreact_mode","molly_dash_autoreact_remove_media"].includes(interaction.customId))){
    if(!interaction.guild||!isAdmin(interaction)){await interaction.reply({content:"Necesitas el permiso Gestionar servidor para administrar esta configuración.",ephemeral:true}).catch(()=>{});return true;}
  }
  if(interaction.isButton()&&interaction.customId==="molly_dash_alliance_toggle"){
    config.alliances ||= {};config.alliances[interaction.guild.id] ||= {records:[]};const a=config.alliances[interaction.guild.id];a.enabled=!a.enabled;saveConfig();
    await interaction.update({embeds:[allianceDashboardEmbed(interaction.guild.id)],components:allianceDashboardRows(interaction.guild.id)});return true;
  }
  if(interaction.isChannelSelectMenu()&&["molly_dash_alliance_intake","molly_dash_alliance_publish"].includes(interaction.customId)){
    config.alliances ||= {};config.alliances[interaction.guild.id] ||= {records:[]};const a=config.alliances[interaction.guild.id],id=interaction.values[0];
    if(interaction.customId==="molly_dash_alliance_intake")a.intakeChannelId=id;else a.publishChannelId=id;saveConfig();
    await interaction.update({embeds:[allianceDashboardEmbed(interaction.guild.id)],components:allianceDashboardRows(interaction.guild.id)});return true;
  }
  if(interaction.isButton()&&interaction.customId==="molly_dash_alliance_back"){
    await interaction.update({embeds:[dashboardEmbed("community",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"community")});return true;
  }
  if(interaction.isButton()&&interaction.customId==="molly_dash_alliance_list"){
    const list=config.alliances?.[interaction.guild.id]?.records||[];
    await interaction.reply({content:list.length?list.slice(-20).map(item=>"• **"+item.name+"** — "+item.invite+" · <@"+item.ownerId+">").join("\n"):"Todavía no hay alianzas registradas.",ephemeral:true});return true;
  }
  if(interaction.isButton()&&interaction.customId==="molly_dash_alliance_edit"){
    await interaction.update({embeds:[allianceDashboardEmbed(interaction.guild.id)],components:allianceEmbedEditorRows()});
    return true;
  }
  if(interaction.isStringSelectMenu()&&interaction.customId==="molly_dash_alliance_edit_field"){
    if(!interaction.guild||!isAdmin(interaction)){await interaction.reply({content:"Necesitas Gestionar servidor.",ephemeral:true});return true;}
    const key=interaction.values?.[0];
    const fields={
      messageTemplate:{label:"Mensaje",max:1800,prompt:"Escribe el mensaje de alianza. Placeholders: {alliance}, {allianceName}, {allianceLink}, {allianceInvite}, {allianceDescription}, {allianceWebsite}, {allianceCategory}, {allianceLanguage}, {allianceTags}, {allianceOwner}, {allianceOwnerName}, {allianceOwnerId}, {allianceMembers}, {allianceMemberCount}, {allianceRole}, {allianceSubmittedBy}, {allianceServerId}, {allianceServerName}, {allianceChannel}, {allianceStatus}, {allianceCreatedAt}, {allianceDate}."},
      embedTitle:{label:"Título del embed",max:256,prompt:"Escribe el título del embed. Puedes usar los placeholders de alianza."},
      embedDescription:{label:"Descripción del embed",max:4096,prompt:"Escribe la descripción del embed. Puedes usar los placeholders de alianza."},
      embedFooter:{label:"Pie del embed",max:2048,prompt:"Escribe el pie del embed. Puedes usar los placeholders de alianza."},
      embedColor:{label:"Color del embed",max:7,prompt:"Escribe un color hexadecimal de seis caracteres, por ejemplo E8A8D8."}
    };
    const field=fields[key];if(!field){await interaction.reply({content:"Selecciona un campo válido.",ephemeral:true});return true;}
    await interaction.deferUpdate().catch(()=>{});
    const value=await collectDashboardText(interaction,field.prompt,field.max);
    if(value!==null){
      const normalized=String(value).trim();
      if(key==="embedColor"&&!/^#?[0-9a-f]{6}$/i.test(normalized)){
        await interaction.followUp({content:"El color debe ser hexadecimal de seis caracteres. No se modificó ningún campo.",ephemeral:true}).catch(()=>{});
      }else{
        config.alliances ||= {};const current=config.alliances[interaction.guild.id]||{records:[]};
        config.alliances[interaction.guild.id]={...current,[key]:key==="embedColor"?normalized.replace(/^#/,"").toUpperCase():normalized,records:current.records||[]};
        saveConfig();await flushCommunityStorage();
        await interaction.followUp({content:"Se actualizó únicamente **"+field.label+"**. Los otros campos de la alianza permanecen intactos.",ephemeral:true}).catch(()=>{});
      }
    }
    await interaction.editReply({embeds:[allianceDashboardEmbed(interaction.guild.id)],components:allianceEmbedEditorRows()}).catch(()=>{});
    return true;
  }
  if(interaction.isButton()&&interaction.customId==="molly_dash_alliance_default"){
    if(!interaction.guild||!isAdmin(interaction)){await interaction.reply({content:"Necesitas Gestionar servidor.",ephemeral:true});return true;}
    config.alliances ||= {};const current=config.alliances[interaction.guild.id]||{records:[]};
    for(const key of ["messageTemplate","embedTitle","embedDescription","embedFooter","embedColor"])delete current[key];
    current.records ||= [];config.alliances[interaction.guild.id]=current;saveConfig();await flushCommunityStorage();
    await interaction.update({embeds:[allianceDashboardEmbed(interaction.guild.id)],components:allianceEmbedEditorRows()});
    await interaction.followUp({content:"La plantilla predeterminada de alianzas fue restaurada.",ephemeral:true}).catch(()=>{});
    return true;
  }
  if (interaction.isStringSelectMenu() && interaction.customId === "molly_dash_autoreact_action") {
    if (!interaction.guild || !isAdmin(interaction)) { await interaction.reply({content:"Necesitas Gestionar servidor.",ephemeral:true}); return true; }
    const action=interaction.values[0], rules=config.autoReactions?.[interaction.guild.id]||[],media=config.autoReactionSettings?.[interaction.guild.id]||[];
    if(action==="add"){
      await interaction.update({embeds:[new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("Bixie · Nueva autorreacción").setDescription("Primero, selecciona uno o varios canales de texto. Después podrás elegir el tipo de mensaje y el emoji.")],components:[new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("molly_dash_autoreact_channels").setPlaceholder("Selecciona los canales").setChannelTypes(ChannelType.GuildText).setMinValues(1).setMaxValues(25))]});return true;
    }
    if(action==="remove"){
      const options=media.slice(0,25).map((rule,index)=>({label:(rule.mode==="all"?"Todos los mensajes":rule.mode==="images"?"Mensajes con imágenes":"Mensajes con archivos").slice(0,100),value:String(index),description:(rule.channelIds||[]).map(id=>"#"+id).join(", ").slice(0,100)+" · "+rule.emoji}));
      if(options.length)await interaction.update({embeds:[new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("Bixie · Eliminar autorreacción").setDescription("Selecciona la regla por canal y tipo de mensaje.")],components:[new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("molly_dash_autoreact_remove_media").setPlaceholder("Selecciona una regla").addOptions(options))]});
      else await interaction.reply({content:"No hay reglas por tipo de mensaje para eliminar.",ephemeral:true});return true;
    }
    const mediaText=media.map(rule=>"• "+({all:"Todos los mensajes",images:"Mensajes con imágenes",files:"Mensajes con archivos"}[rule.mode]||rule.mode)+" · "+(rule.channelIds||[]).map(id=>"<#"+id+">").join(", ")+" → "+rule.emoji).join("\n");
    const keywordText=rules.map(rule=>"• Contiene **"+rule.keyword+"** → "+rule.emoji).join("\n");
    await interaction.reply({content:[mediaText,keywordText].filter(Boolean).join("\n")||"No hay autorreacciones configuradas.",ephemeral:true});return true;
  }
  if(interaction.isChannelSelectMenu()&&interaction.customId==="molly_dash_autoreact_channels"){
    pendingAutoReactionSetup.set(interaction.guild.id+":"+interaction.user.id,{channelIds:interaction.values});
    const menu=new StringSelectMenuBuilder().setCustomId("molly_dash_autoreact_mode").setPlaceholder("¿Qué mensajes deben activar la reacción?").addOptions([{label:"Todos los mensajes",value:"all",description:"Texto, imágenes, archivos y mensajes mixtos"},{label:"Mensajes con imágenes",value:"images",description:"Detecta imágenes aunque también tengan texto"},{label:"Mensajes con archivos",value:"files",description:"Cualquier archivo adjunto"}]);
    await interaction.update({embeds:[new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("Bixie · Tipo de mensaje").setDescription("Elige cuándo debe reaccionar Bixie.")],components:[new ActionRowBuilder().addComponents(menu)]});return true;
  }
  if(interaction.isStringSelectMenu()&&interaction.customId==="molly_dash_autoreact_mode"){
    const key=interaction.guild.id+":"+interaction.user.id,pending=pendingAutoReactionSetup.get(key);if(!pending){await interaction.reply({content:"La configuración expiró. Vuelve a iniciar la regla.",ephemeral:true});return true;}
    const mode=interaction.values[0];if(!["all","images","files"].includes(mode)){await interaction.reply({content:"Tipo de mensaje no válido.",ephemeral:true});return true;}
    await interaction.deferUpdate();
    const emoji=await collectDashboardText(interaction,"Escribe el emoji que Bixie aplicará a este tipo de mensaje.",100);
    pendingAutoReactionSetup.delete(key);if(emoji===null)return true;
    if(!emoji.trim()){await interaction.followUp({content:"Debes escribir un emoji válido.",ephemeral:true}).catch(()=>{});return true;}
    const list=config.autoReactionSettings[interaction.guild.id]||=[];list.push({id:String(randomInt(1,1e9)),channelIds:pending.channelIds,mode,emoji:emoji.trim(),enabled:true});config.autoReactionSettings[interaction.guild.id]=list;saveConfig();
    await interaction.editReply({embeds:[new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("Bixie · Autorreacciones").setDescription("Regla guardada: **"+({all:"Todos los mensajes",images:"Mensajes con imágenes",files:"Mensajes con archivos"}[mode])+"** → "+emoji.trim()+"\nCanales: "+pending.channelIds.map(id=>"<#"+id+">").join(", "))],components:[]}).catch(()=>{});return true;
  }
  if(interaction.isStringSelectMenu()&&interaction.customId==="molly_dash_autoreact_remove_media"){
    const list=config.autoReactionSettings?.[interaction.guild.id]||[],index=Number(interaction.values[0]);if(!Number.isInteger(index)||!list[index]){await interaction.reply({content:"Esa regla ya no existe.",ephemeral:true});return true;}
    const [removed]=list.splice(index,1);saveConfig();await interaction.update({content:"Regla eliminada: "+removed.emoji,embeds:[],components:[]});return true;
  }
  if (interaction.isStringSelectMenu() && interaction.customId === "molly_dash_autoreact_remove") {
    if (!interaction.guild || !isAdmin(interaction)) { await interaction.reply({content:"Necesitas Gestionar servidor.",ephemeral:true}); return true; }
    const rules=config.autoReactions[interaction.guild.id]||[], index=Number(interaction.values[0]);
    if(!Number.isInteger(index)||!rules[index]){await interaction.reply({content:"Esa regla ya no existe.",ephemeral:true});return true;}
    const [removed]=rules.splice(index,1);saveConfig();
    await interaction.update({content:"🗑️ Autorreacción eliminada: **"+removed.keyword+"**.",embeds:[],components:[]});return true;
  }

  if (interaction.isChatInputCommand() && interaction.commandName === "security") {
    if (!interaction.guild) {
      await interaction.reply({ content: "Este comando solo funciona dentro de un servidor.", ephemeral: true });
      return true;
    }
    if (!isAdmin(interaction)) {
      await interaction.reply({ content: "Necesitas el permiso Gestionar servidor para abrir Seguridad.", ephemeral: true });
      return true;
    }
    await interaction.reply({
      embeds: [dashboardEmbed("security", interaction.guild.id)],
      components: dashboardRows(interaction.guild.id, "security", "welcome"),
      ephemeral: true
    });
    return true;
  }

  if (interaction.isChannelSelectMenu() && interaction.customId === "molly_dash_interaction_channel") {
    if (!interaction.guild || !isAdmin(interaction)) {
      await interaction.reply({content:"Necesitas Gestionar servidor para configurar roles por reacción.",ephemeral:true});
      return true;
    }
    const channelId=interaction.values[0];
    const channel=await interaction.guild.channels.fetch(channelId).catch(()=>null);
    if(!channel || channel.type!==ChannelType.GuildText){
      await interaction.reply({content:"Selecciona un canal de texto válido de este servidor.",ephemeral:true});
      return true;
    }
    await interaction.update({content:"Ahora elegí el rol que se asignará con la reacción.",embeds:[],components:[new ActionRowBuilder().addComponents(new RoleSelectMenuBuilder().setCustomId("molly_dash_interaction_role:"+channelId).setPlaceholder("Seleccioná un rol"))]});
    return true;
  }
  if (interaction.isRoleSelectMenu() && interaction.customId.startsWith("molly_dash_interaction_role:")) {
    if (!interaction.guild || !isAdmin(interaction)) {
      await interaction.reply({content:"Necesitas Gestionar servidor para configurar roles por reacción.",ephemeral:true});
      return true;
    }
    const channelId=interaction.customId.split(":")[1], roleId=interaction.values[0];
    const role=await interaction.guild.roles.fetch(roleId).catch(()=>null),bot=await interaction.guild.members.fetchMe().catch(()=>null);
    if(!role||role.managed||role.id===interaction.guild.id||!bot||!bot.permissions.has(PermissionFlagsBits.ManageRoles)||role.position>=bot.roles.highest.position){
      await interaction.reply({content:"No puedo asignar ese rol. Comprueba que Bixie tenga Gestionar roles y que su rol esté por encima del rol seleccionado.",ephemeral:true});
      return true;
    }
    const values=await collectDashboardFields(interaction,[
      {key:"message",label:"ID del mensaje",maxLength:20,prompt:"Escribe el ID del mensaje al que se vinculará el emoji."},
      {key:"emoji",label:"emoji",maxLength:50,prompt:"Escribe el emoji que los miembros deberán reaccionar. Puedes usar un emoji normal o uno personalizado del servidor."}
    ]);
    if(!values)return true;
    const channel=await interaction.guild.channels.fetch(channelId).catch(()=>null),messageId=values.message.trim(),emoji=values.emoji.trim();
    if(!channel || channel.type!==ChannelType.GuildText || !/^[0-9]{17,20}$/.test(messageId) || !emoji){
      await interaction.followUp({content:"Revisá el ID del mensaje, el emoji y el canal seleccionados.",ephemeral:true}).catch(()=>{});
      return true;
    }
    const botPerms=channel.permissionsFor(bot);
    if(!botPerms?.has([PermissionFlagsBits.ViewChannel,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.AddReactions])){
      await interaction.followUp({content:"Bixie necesita Ver canal, Leer historial y Añadir reacciones en ese canal.",ephemeral:true}).catch(()=>{});
      return true;
    }
    try{
      const target=await channel.messages.fetch(messageId);
      if(target.guildId!==interaction.guild.id)throw new Error("El mensaje no pertenece a este servidor.");
      config.interactionRoles ||= {};
      const rules=config.interactionRoles[interaction.guild.id] ||= [];
      const normalizedEmoji=emoji.replace(/^<a?:[A-Za-z0-9_]+:(\d+)>$/,"$1");
      const duplicate=rules.some(rule=>rule.messageId===messageId&&rule.channelId===channelId&&String(rule.emoji).replace(/^<a?:[A-Za-z0-9_]+:(\d+)>$/,"$1")===normalizedEmoji);
      if(duplicate){
        await interaction.followUp({content:"Ya existe una regla para ese emoji en ese mensaje. Puedes verla o eliminarla desde este mismo panel.",ephemeral:true}).catch(()=>{});
        return true;
      }
      await target.react(emoji);
      rules.push({channelId,messageId,emoji,roleId});
      saveConfig();
      await interaction.followUp({content:"Rol por reacción creado correctamente en "+channel+" para "+role+".",ephemeral:true}).catch(()=>{});
    }catch(error){
      console.error("[BIXIE][REACTION-ROLES] No se pudo crear la regla:",error);
      await interaction.followUp({content:"No pude encontrar el mensaje o agregar esa reacción. Verifica el ID, el emoji y los permisos de Bixie.",ephemeral:true}).catch(()=>{});
    }
    return true;
  }
  if (interaction.isButton() && interaction.customId === "molly_dash_prefix_edit") {
    const current=getGuildPrefix(interaction.guild.id);
    const value=await collectDashboardText(interaction,"Escribe el nuevo prefijo del servidor (1 a 5 caracteres). Actual: "+current,5);
    if(value===null)return true;
    try{const result=await saveGuildPrefix(interaction.guild.id,value);await interaction.editReply({embeds:[dashboardEmbed("general",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"general","prefix")}).catch(()=>{});await interaction.followUp({content:"Prefijo actualizado a **"+result.prefix+"**.",ephemeral:true}).catch(()=>{});}
    catch(error){await interaction.followUp({content:"No pude guardar el prefijo: "+error.message,ephemeral:true}).catch(()=>{});}
    return true;
  }
  if (interaction.isButton() && interaction.customId === "molly_dash_server_bump") {
    if (!interaction.guild || !isAdmin(interaction)) {
      await interaction.reply({content:"Necesitas Gestionar servidor.",ephemeral:true});
      return true;
    }
    await interaction.update({embeds:[dashboardEmbed("server",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"server","bump")});
    return true;
  }

  if (interaction.isStringSelectMenu() && interaction.customId === "molly_dash_general_target") {
    const target=interaction.values[0];
    await interaction.update({embeds:[dashboardEmbed("general",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"general",target)});return true;
  }
  if (interaction.isChannelSelectMenu() && interaction.customId === "molly_dash_revival_channel") {
    const channel=await interaction.guild.channels.fetch(interaction.values[0]).catch(()=>null);
    if(!channel||channel.type!==ChannelType.GuildText){await interaction.reply({content:"Elige un canal de texto válido.",ephemeral:true});return true;}
    config.chatRevival.channelIds ||= {};config.chatRevival.channelIds[interaction.guild.id]=channel.id;saveConfig();
    await interaction.update({embeds:[dashboardEmbed("general",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"general","revival")});return true;
  }
  if (interaction.isRoleSelectMenu() && interaction.customId === "molly_dash_general_role:revival") {
    const role=await interaction.guild.roles.fetch(interaction.values[0]).catch(()=>null),bot=interaction.guild.members.me;
    if(!role||role.managed||role.id===interaction.guild.id||!bot||role.position>=bot.roles.highest.position){await interaction.reply({content:"Selecciona un rol válido que Bixie pueda mencionar.",ephemeral:true});return true;}
    config.chatRevival.roleId=role.id;saveConfig();
    await interaction.update({embeds:[dashboardEmbed("general",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"general","revival")});return true;
  }
  if (interaction.isButton() && interaction.customId.startsWith("molly_dash_general_edit:")) {
    const target=interaction.customId.split(":")[1];
    const fields=target==="revival"
      ? [{key:"minutes",label:"minutos de inactividad",maxLength:4,prompt:"Escribe los minutos de inactividad (15 a 1440)."},{key:"message",label:"mensaje",maxLength:1800,prompt:"Escribe el aviso de Chat Revival. Puedes usar placeholders y menciones."}]
      : target==="bump"
        ? [{key:"minutes",label:"minutos",maxLength:4,prompt:"Escribe los minutos tras el bump (30 a 1440)."},{key:"bot",label:"ID del bot",maxLength:20,prompt:"Escribe el ID del bot que publica el bump."}]
        : null;
    if(!fields){await interaction.reply({content:"Ajuste desconocido.",ephemeral:true});return true;}
    const values=await collectDashboardFields(interaction,fields);if(!values)return true;
    const minutes=Number(values.minutes);
    if(!Number.isInteger(minutes)||(target==="revival"?(minutes<15||minutes>1440):(minutes<30||minutes>1440))){await interaction.followUp({content:"Revisa el intervalo indicado.",ephemeral:true}).catch(()=>{});return true;}
    if(target==="revival"){const message=String(values.message||"").trim();if(!message){await interaction.followUp({content:"Escribe el mensaje de Chat Revival.",ephemeral:true}).catch(()=>{});return true;}config.chatRevival.inactiveMinutes=minutes;config.chatRevival.message=message.slice(0,1800);}
    else{const botId=values.bot.trim();if(!/^\d{17,20}$/.test(botId)){await interaction.followUp({content:"El ID del bot de bump debe tener entre 17 y 20 dígitos.",ephemeral:true}).catch(()=>{});return true;}config.bump.reminderMinutes=minutes;config.bump.botId=botId;}
    saveConfig();const returnCategory=target==="bump"?"server":"general";await interaction.editReply({embeds:[dashboardEmbed(returnCategory,interaction.guild.id)],components:dashboardRows(interaction.guild.id,returnCategory,target==="bump"?"bump":"revival")}).catch(()=>{});await interaction.followUp({content:"Configuración guardada.",ephemeral:true}).catch(()=>{});return true;
  }
  if (interaction.isStringSelectMenu() && interaction.customId === "molly_dash_honeypot_field") {
    await handleHoneypotEmbedField(interaction, interaction.values?.[0]);
    return true;
  }
  if (interaction.isButton() && interaction.customId === "molly_dash_honeypot_default") {
    await resetHoneypotEmbedTemplate(interaction);
    return true;
  }
  if (interaction.isButton() && interaction.customId === "molly_dash_honeypot_publish") {
    await publishHoneypotEmbed(interaction);
    return true;
  }
  if (interaction.isButton() && interaction.customId === "molly_dash_honeypot_return") {
    await interaction.update({ embeds: [dashboardEmbed("security", interaction.guild.id)], components: dashboardRows(interaction.guild.id, "security", "honeypot_dashboard") });
    return true;
  }
  if (interaction.isButton() && interaction.customId === "molly_dashboard_open_honeypot_embed") {
    await createDashboardHoneypotEmbed(interaction);
    return true;
  }
  if (interaction.isButton() && interaction.customId === "molly_dashboard_open_embed") {
    await createDashboardSavedEmbed(interaction);
    return true;
  }
  if (interaction.isButton() && interaction.customId.startsWith("molly_dashboard_open_event_embed:")) {
    const prefix = interaction.customId.split(":")[1];
    if (!["welcome", "welcomeDm", "goodbye", "goodbyeDm", "boost", "apply", "rankup"].includes(prefix) && !/^rankupLevel_\d{1,5}$/.test(prefix)) { await interaction.reply({ content: "Esta acción no admite un embed propio.", ephemeral: true }); return true; }
    await createDashboardSavedEmbed(interaction, prefix);
    return true;
  }
  if(interaction.isStringSelectMenu()&&interaction.customId==="molly_dash_rankup_action"&&interaction.values?.[0]==="general_embed"){
    if(!interaction.guild||!isAdmin(interaction)){await interaction.reply({content:"Necesitas Gestionar servidor para editar los anuncios de nivel.",ephemeral:true});return true;}
    await createDashboardSavedEmbed(interaction,"rankup");
    return true;
  }
  if ((interaction.isButton() && interaction.customId === "molly_dash_rankup_level_embed") ||
      (interaction.isStringSelectMenu() && interaction.customId === "molly_dash_rankup_action" && interaction.values?.[0] === "level_embed")) {
    if (!interaction.guild || !isAdmin(interaction)) {
      await interaction.reply({ content: "Necesitas permisos de administración para configurar embeds de nivel.", ephemeral: true });
      return true;
    }
    await interaction.deferUpdate().catch(() => {});
    const rawLevel = await collectDashboardText(interaction, "Escribe el nivel exacto que tendrá su propio embed (1 a 10000).", 5);
    const level = Number(String(rawLevel || "").trim());
    if (!Number.isInteger(level) || level < 1 || level > 10000) {
      await interaction.followUp({ content: "El nivel debe ser un número entero entre 1 y 10000.", ephemeral: true }).catch(() => {});
      await interaction.editReply({ embeds: [dashboardEmbed("xp", interaction.guild.id)], components: dashboardRows(interaction.guild.id, "xp", "rankup") }).catch(() => {});
      return true;
    }
    await createDashboardSavedEmbed(interaction, "rankupLevel_" + level);
    return true;
  }
  if ((interaction.isButton() && interaction.customId.startsWith("molly_dash_edit_message:") && !["welcome","goodbye","boost","welcome_dm"].includes(interaction.customId.split(":")[1])) ||
      (interaction.isStringSelectMenu() && interaction.customId === "molly_dash_rankup_action" && interaction.values?.[0] === "fallback_text")) {
    const editParts=interaction.isButton()?interaction.customId.split(":"):["molly_dash_edit_message","rankup"];
    const target=editParts[1];
    const verifierId=editParts[2]||"default";
    let fields=[],category="security";
    if(target==="activity_roles"){
      category="roles";const current=config.activityRoleRules?.[interaction.guild.id]?.[0]||{};
      fields=[{key:"requiredRoleId",label:"rol inicial",maxLength:20,prompt:"ID del rol que debe tener el miembro al entrar o al iniciar el conteo. Escribe limpiar para contar a cualquier miembro."},{key:"messageThreshold",label:"mensajes",maxLength:5,prompt:"Cantidad de mensajes válidos necesarios (1 a 50000). Actual: "+(current.messageThreshold||25)},{key:"addRoleId",label:"rol destino",maxLength:20,prompt:"ID del rol que se asignará al alcanzar el objetivo."},{key:"removeRoleId",label:"rol a quitar",maxLength:20,prompt:"ID del rol que se retirará al alcanzar el objetivo. Escribe limpiar si no quieres retirar ninguno."}];
    }else if(target==="multiplier"){
      category="xp";const current=config.xpSettings?.[interaction.guild.id]||{};
      fields=[{key:"value",label:"multiplicador",maxLength:2,prompt:"Escribe el multiplicador de XP (1 a 10). Actual: x"+(current.multiplier||1)},{key:"minutes",label:"duración",maxLength:5,prompt:"Escribe la duración en minutos (1 a 10080)."}];
    }else if(target==="thoughts"){
      category="xp";const current=config.thoughts?.[interaction.guild.id]||{};
      fields=[{key:"interval",label:"intervalo",maxLength:5,prompt:"Escribe el intervalo en minutos (30 a 10080). Actual: "+(current.intervalMinutes||180)},{key:"enabled",label:"estado",maxLength:5,prompt:"Escribe true para activar o false para pausar."}];
    }else if(target==="trap_days"){
      const current=config.security?.[interaction.guild.id]||{};fields=[{key:"days",label:"días",maxLength:1,prompt:"Escribe los días de historial al banear (0 a 7). Actual: "+(current.banDeleteDays??0)}];
    }else if(target==="verification_duration"){
      const current=getWebVerificationSettings(interaction.guild.id,verifierId);
      fields=[{key:"minutes",label:"duración",maxLength:5,prompt:"Escribe la duración del rol temporal en minutos (1 a 43200). Actual: "+current.temporaryMinutes}];
    }else if(target==="captcha_settings"){
      const current=config.verification?.[interaction.guild.id]||{};
      fields=[{key:"seconds",label:"vigencia",maxLength:4,prompt:"Escribe la vigencia del CAPTCHA en segundos (60 a 1800). Actual: "+(current.expiresSeconds||300)},{key:"attempts",label:"intentos",maxLength:2,prompt:"Escribe los intentos permitidos (1 a 10). Actual: "+(current.maxAttempts||5)},{key:"webWait",label:"espera web",maxLength:2,prompt:"Escribe la espera web en segundos (5 a 60). Actual: "+(current.webWaitSeconds||10)}];
    }else if(target==="captcha_messages"){
      const current=config.verification?.[interaction.guild.id]||{};
      fields=[
        {key:"panelTitle",label:"título del panel",maxLength:256,prompt:"Título del embed público de verificación. Actual: "+(current.verificationPanelTitle||"🔐 Verificación de Bixie")},
        {key:"panelDescription",label:"descripción del panel",maxLength:4096,prompt:"Descripción del embed público (hasta 4096 caracteres). Escribe limpiar para restaurar la descripción predeterminada del método CAPTCHA."},
        {key:"panelColor",label:"color del panel",maxLength:7,prompt:"Color hexadecimal de seis caracteres (por ejemplo E8A8D8). Actual: "+(current.verificationPanelColor||"E8A8D8")},
        {key:"wrongMessage",label:"respuesta incorrecta",maxLength:1800,prompt:"Mensaje cuando el miembro responde incorrectamente. Placeholders: {mention}, {username}, {attempts}, {server}."},
        {key:"exhaustedMessage",label:"intentos agotados",maxLength:1800,prompt:"Mensaje cuando se agotan los intentos. Placeholders: {mention}, {username}, {server}."},
        {key:"expiredMessage",label:"desafío vencido",maxLength:1800,prompt:"Mensaje cuando el desafío vence. Placeholders: {mention}, {username}, {server}."},
        {key:"successMessage",label:"verificación correcta",maxLength:1800,prompt:"Mensaje cuando la persona completa la verificación. Placeholders: {mention}, {username}, {server}."},
        {key:"systemErrorMessage",label:"error de asignación",maxLength:1800,prompt:"Mensaje si la respuesta fue correcta pero Bixie no pudo asignar los roles. Placeholders: {mention}, {username}, {server}."}
      ];
    }else if(target==="rankup"){
      category="xp";const current=config.rankup?.[interaction.guild.id]||{};
      fields=[{key:"message",label:"mensaje",maxLength:1800,prompt:"Escribe el mensaje de respaldo de rankup con placeholders. El título y la descripción del embed se editan por separado desde el editor de embeds."}];
    }else{await interaction.reply({content:"Esta opción todavía no está disponible.",ephemeral:true});return true;}
    const values=await collectDashboardFields(interaction,fields);if(!values)return true;const guildId=interaction.guild.id;
    if(target==="activity_roles"){
      const requiredRoleId=values.requiredRoleId.trim(),messageThreshold=Number(values.messageThreshold),addRoleId=values.addRoleId.trim(),removeRoleId=values.removeRoleId.trim();
      const validId=value=>!value||/^\d{17,20}$/.test(value);
      if(!validId(requiredRoleId)||!validId(addRoleId)||!validId(removeRoleId)||!addRoleId||!Number.isInteger(messageThreshold)||messageThreshold<1||messageThreshold>50000||removeRoleId===addRoleId){await interaction.followUp({content:"Revisa los IDs de roles y el umbral de mensajes (1 a 50000). El rol de destino es obligatorio.",ephemeral:true}).catch(()=>{});return true;}
      const bot=interaction.guild.members.me;
      for(const id of [requiredRoleId,addRoleId,removeRoleId].filter(Boolean)){const role=await interaction.guild.roles.fetch(id).catch(()=>null);if(!role||role.managed||role.id===interaction.guild.id||(id!==requiredRoleId&&(!bot||role.position>=bot.roles.highest.position))){await interaction.followUp({content:"Uno de los roles no existe o Bixie no puede administrarlo por su jerarquía.",ephemeral:true}).catch(()=>{});return true;}}
      config.activityRoleRules||={};config.activityRoleRules[guildId]=[{id:"discord-dashboard",enabled:true,requiredRoleId,messageThreshold,addRoleId,removeRoleId}];saveConfig();
      await interaction.followUp({content:"Regla guardada: al alcanzar "+messageThreshold+" mensajes, Bixie asignará <@&"+addRoleId+">"+(removeRoleId?" y retirará <@&"+removeRoleId+">":"")+".",ephemeral:true}).catch(()=>{});return true;
    }
    if(target==="multiplier"){const value=Number(values.value),minutes=Number(values.minutes);if(!Number.isInteger(value)||value<1||value>10||!Number.isInteger(minutes)||minutes<1||minutes>10080){await interaction.followUp({content:"El multiplicador debe ser 1–10 y la duración 1–10080 minutos.",ephemeral:true}).catch(()=>{});return true;}config.xpSettings||={};config.xpSettings[guildId]={multiplier:value,multiplierExpiresAt:Date.now()+minutes*60000};}
    else if(target==="thoughts"){const interval=Number(values.interval),enabled=values.enabled.trim().toLowerCase();if(!Number.isInteger(interval)||interval<30||interval>10080||!["true","false"].includes(enabled)){await interaction.followUp({content:"El intervalo debe ser 30–10080 y el estado true o false.",ephemeral:true}).catch(()=>{});return true;}config.thoughts||={};config.thoughts[guildId]||={channelId:null,lastSentAt:0};Object.assign(config.thoughts[guildId],{intervalMinutes:interval,enabled:enabled==="true"});}
    else if(target==="trap_days"){const days=Number(values.days);if(!Number.isInteger(days)||days<0||days>7){await interaction.followUp({content:"Los días deben estar entre 0 y 7.",ephemeral:true}).catch(()=>{});return true;}guildSettings("security",guildId).banDeleteDays=days;}
    else if(target==="verification_duration"){const minutes=Number(values.minutes);if(!Number.isInteger(minutes)||minutes<1||minutes>43200){await interaction.followUp({content:"La duración debe estar entre 1 y 43200 minutos.",ephemeral:true}).catch(()=>{});return true;}await updateWebVerificationSettings(guildId,{temporaryMinutes:minutes},verifierId);}
    else if(target==="captcha_settings"){const seconds=Number(values.seconds),attempts=Number(values.attempts),webWait=Number(values.webWait);if(!Number.isInteger(seconds)||seconds<60||seconds>1800||!Number.isInteger(attempts)||attempts<1||attempts>10||!Number.isInteger(webWait)||webWait<5||webWait>60){await interaction.followUp({content:"La vigencia debe ser de 60 a 1800 segundos, los intentos de 1 a 10 y la espera web de 5 a 60 segundos.",ephemeral:true}).catch(()=>{});return true;}config.verification||={};config.verification[guildId]||={enabled:false};Object.assign(config.verification[guildId],{expiresSeconds:seconds,maxAttempts:attempts,webWaitSeconds:webWait});}
    else if(target==="captcha_messages"){
      const color=String(values.panelColor||"").trim().replace(/^#/,"");
      if(color&&!/^[0-9a-f]{6}$/i.test(color)){await interaction.followUp({content:"El color del embed debe tener seis caracteres hexadecimales, por ejemplo E8A8D8.",ephemeral:true}).catch(()=>{});return true;}
      config.verification||={};config.verification[guildId]||={enabled:false};
      const current=config.verification[guildId];
      const assign=(key,value)=>{const text=String(value||"").trim();if(text)current[key]=text;else delete current[key];};
      assign("verificationPanelTitle",values.panelTitle);
      assign("verificationPanelDescription",values.panelDescription);
      assign("verificationPanelColor",color.toUpperCase());
      assign("verificationWrongMessage",values.wrongMessage);
      assign("verificationAttemptsExhaustedMessage",values.exhaustedMessage);
      assign("verificationExpiredMessage",values.expiredMessage);
      assign("verificationSuccessMessage",values.successMessage);
      assign("verificationSystemErrorMessage",values.systemErrorMessage);
    }
    else if(target==="rankup"){config.rankup||={};config.rankup[guildId]||={};config.rankup[guildId].message=values.message.trim().slice(0,1800);}
    saveConfig();const returnTarget=target==="captcha_messages"?"captcha_settings":target==="verification_duration"?"captcha:"+verifierId+":verification_duration":target;await interaction.editReply({embeds:[dashboardEmbed(category,guildId)],components:dashboardRows(guildId,category,returnTarget)}).catch(()=>{});await interaction.followUp({content:"Configuración guardada correctamente.",ephemeral:true}).catch(()=>{});return true;
  }
  if (interaction.isButton() && interaction.customId.startsWith("molly_dash_event_private:")) {
    const event = interaction.customId.split(":")[1];
    const privatePrefix = event === "welcome" ? "welcomeDm" : event === "goodbye" ? "goodbyeDm" : null;
    if (!privatePrefix) return false;
    await interaction.update({ embeds: eventEditorEmbed(interaction.guild.id, privatePrefix), components: eventEditorRows(interaction.guild.id, privatePrefix) });
    return true;
  }
  if (interaction.isButton() && interaction.customId.startsWith("molly_dash_edit_message:")) {
    const target=interaction.customId.split(":")[1];
    if(["welcome","goodbye","boost","welcome_dm"].includes(target)){
      const prefix=target==="welcome_dm"?"welcomeDm":target;
      await interaction.update({embeds:eventEditorEmbed(interaction.guild.id,prefix),components:eventEditorRows(interaction.guild.id,prefix)});
      return true;
    }
  }
  if (interaction.isChannelSelectMenu() && interaction.customId.startsWith("molly_dash_event_channel:")) {
    const prefix=interaction.customId.split(":")[1],channel=await interaction.guild.channels.fetch(interaction.values[0]).catch(()=>null);
    if(!["welcome","goodbye","boost","invites"].includes(prefix)||!channel||channel.type!==ChannelType.GuildText){await interaction.reply({content:"Selecciona un canal de texto válido para este evento.",ephemeral:true});return true;}
    guildSettings("guildEvents",interaction.guild.id)[prefix+"ChannelId"]=channel.id;saveConfig();
    await interaction.update({embeds:eventEditorEmbed(interaction.guild.id,prefix),components:eventEditorRows(interaction.guild.id,prefix)});return true;
  }
  if (interaction.isRoleSelectMenu() && interaction.customId === "molly_dash_event_editor_role:boost") {
    if (!interaction.guild || !canManageRoleSettings(interaction)) {
      await interaction.reply({content:"Necesitas Gestionar roles para configurar el rol de boost.",ephemeral:true});
      return true;
    }
    const role=await interaction.guild.roles.fetch(interaction.values[0]).catch(()=>null);
    const bot=interaction.guild.members.me||await interaction.guild.members.fetchMe().catch(()=>null);
    const actor=await interaction.guild.members.fetch(interaction.user.id).catch(()=>null);
    if(!role||role.managed||role.id===interaction.guild.id||!bot?.permissions.has(PermissionFlagsBits.ManageRoles)||role.position>=bot.roles.highest.position||(!actor?.permissions.has(PermissionFlagsBits.Administrator)&&interaction.guild.ownerId!==interaction.user.id&&role.position>=(actor?.roles.highest.position||0))){
      await interaction.reply({content:"Ese rol no se puede asignar. Comprueba los permisos y la jerarquía de Bixie y de tu cuenta.",ephemeral:true});
      return true;
    }
    guildSettings("guildEvents",interaction.guild.id).boostRoleId=role.id;
    saveConfig();
    await flushCommunityStorage();
    await interaction.update({embeds:eventEditorEmbed(interaction.guild.id,"boost"),components:eventEditorRows(interaction.guild.id,"boost")});
    await interaction.followUp({content:"El rol quedó configurado y se asignará a las personas que impulsen el servidor desde ahora.",ephemeral:true}).catch(()=>{});
    return true;
  }
  if (interaction.isButton() && interaction.customId === "molly_dash_event_editor_role_clear:boost") {
    if (!interaction.guild || !canManageRoleSettings(interaction)) {
      await interaction.reply({content:"Necesitas Gestionar roles para quitar el rol de boost.",ephemeral:true});
      return true;
    }
    const events=guildSettings("guildEvents",interaction.guild.id);
    delete events.boostRoleId;
    saveConfig();
    await flushCommunityStorage();
    await interaction.update({embeds:eventEditorEmbed(interaction.guild.id,"boost"),components:eventEditorRows(interaction.guild.id,"boost")});
    await interaction.followUp({content:"Se quitó el rol automático de boost. Los anuncios seguirán funcionando.",ephemeral:true}).catch(()=>{});
    return true;
  }

  if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_dash_event_embed_field:")) {
    const prefix = interaction.customId.split(":")[1];
    const fieldKey = interaction.values?.[0];
    await editDashboardEventEmbedField(interaction, prefix, fieldKey);
    return true;
  }
  if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_dash_event_template:")) {
    const prefix=interaction.customId.split(":")[1],value=interaction.values[0];
    if(!["welcome","welcomeDm","goodbye","goodbyeDm","boost"].includes(prefix)){await interaction.reply({content:"Evento no válido.",ephemeral:true});return true;}
    if(value!=="none"&&!getSavedEmbed(interaction.guild.id,value)){await interaction.reply({content:"Ese embed guardado ya no existe.",ephemeral:true});return true;}
    guildSettings("guildEvents",interaction.guild.id)[prefix+"EmbedTemplateId"]=value==="none"?"":value;saveConfig();
    await interaction.update({embeds:eventEditorEmbed(interaction.guild.id,prefix),components:eventEditorRows(interaction.guild.id,prefix)});return true;
  }
  if (interaction.isButton() && interaction.customId.startsWith("molly_dash_event_back:")) {
    const prefix=interaction.customId.split(":")[1];
    if (prefix === "rankup" || /^rankupLevel_\d{1,5}$/.test(prefix)) {
      await interaction.update({embeds:[dashboardEmbed("xp",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"xp","rankup")});
    } else {
      const target=prefix==="welcomeDm"?"welcome":prefix==="goodbyeDm"?"goodbye":prefix;
      await interaction.update({embeds:[dashboardEmbed("community",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"community",target)});
    }
    return true;
  }
  if (interaction.isButton() && interaction.customId.startsWith("molly_dash_event_edit:")) {
    const [,prefix,fieldName]=interaction.customId.split(":");
    const field=fieldName==="message"?eventFieldDefinitions(prefix)[0]:null;
    if(!field){await interaction.reply({content:"Ese campo no está disponible.",ephemeral:true});return true;}
    await interaction.deferUpdate();
    const value=await collectDashboardText(interaction,"Escribe el valor de **"+field.label+"** ("+field.hint+").",field.max);
    if(value===null){
      await interaction.editReply({embeds:eventEditorEmbed(interaction.guild.id,prefix),components:eventEditorRows(interaction.guild.id,prefix)}).catch(()=>{});
      return true;
    }
    const settings=guildSettings("guildEvents",interaction.guild.id);
    settings[field.key]=value.slice(0,field.max);
    saveConfig();
    await interaction.editReply({embeds:eventEditorEmbed(interaction.guild.id,prefix),components:eventEditorRows(interaction.guild.id,prefix)}).catch(()=>{});
    await interaction.followUp({content:"Mensaje actualizado correctamente.",ephemeral:true}).catch(()=>{});
    return true;
  }
  if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_dash_pick:")) {
    const action=interaction.customId.split(":")[1], value=interaction.values[0], guildId=interaction.guild.id;
    if(action==="interactionremove"){
      const rules=config.interactionRoles?.[guildId]||[],index=Number(value);
      if(!Number.isInteger(index)||!rules[index]){await interaction.reply({content:"Esa regla ya no está disponible.",ephemeral:true});return true;}
      rules.splice(index,1);saveConfig();
      await interaction.update({content:"🗑️ Interaction role eliminado.",embeds:[],components:[]});return true;
    }
  }
  if (interaction.isStringSelectMenu() && interaction.customId === "molly_dash_trap_action") {
    if (!interaction.guild || !isAdmin(interaction)) { await interaction.reply({content:"Necesitas Gestionar servidor.",ephemeral:true}); return true; }
    const settings=guildSettings("security",interaction.guild.id);
    settings.trapAction=interaction.values[0];saveConfig();
    await refreshHoneypotNotice(interaction.guild,settings);
    await interaction.update({embeds:[dashboardEmbed("security",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"security","trap_action")});return true;
  }
  if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_dash_event_mode:")) {
    const event = interaction.customId.split(":")[1], mode = interaction.values[0];
    if (!["welcome","goodbye"].includes(event) || !["public","private","both"].includes(mode)) {
      await interaction.reply({content:"Modalidad no válida.",ephemeral:true}); return true;
    }
    const eventSettings = guildSettings("guildEvents", interaction.guild.id);
    eventSettings[event === "welcome" ? "welcomeMode" : "goodbyeMode"] = mode;
    saveConfig(); await flushCommunityStorage();
    await interaction.update({embeds:[dashboardEmbed("community",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"community",event)});
    return true;
  }
  if (interaction.isStringSelectMenu() && interaction.customId === "molly_dash_welcome_mode") {
    const mode=interaction.values[0];if(!["public","private","both"].includes(mode)){await interaction.reply({content:"Modalidad no válida.",ephemeral:true});return true;}
    const settings=guildSettings("guildEvents",interaction.guild.id);settings.welcomeMode=mode;saveConfig();
    await interaction.update({embeds:[dashboardEmbed("community",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"community","welcome_mode")});return true;
  }
  if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_dash_captcha_verifier:")) {
    if (!interaction.guild || !isAdmin(interaction)) {
      await interaction.reply({content:"Necesitas Gestionar servidor para administrar los verificadores.",ephemeral:true});
      return true;
    }
    const route=interaction.customId.slice("molly_dash_captcha_verifier:".length);
    const separator=route.indexOf(":");
    const source=separator>=0?route.slice(0,separator):"default";
    const target=separator>=0?route.slice(separator+1):route;
    const selected=String(interaction.values?.[0]||"default");
    if(selected==="__create__"){
      await interaction.deferUpdate().catch(()=>{});
      const name=await collectDashboardText(interaction,"Escribe el nombre del nuevo verificador CAPTCHA (máximo 64 caracteres). Será independiente del principal: tendrá su propio canal, método, roles y mensajes.",64);
      if(name!==null){
        try{
          const created=await createWebVerificationProfile(interaction.guild.id,name);
          await interaction.followUp({content:"Verificador **"+created.name+"** creado. Configura sus canales, método y roles; permanece desactivado hasta que lo actives.",ephemeral:true}).catch(()=>{});
          await interaction.editReply({embeds:[dashboardEmbed("security",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"security","captcha:"+created.verifierId+":"+target)}).catch(()=>{});
          return true;
        }catch(error){await interaction.followUp({content:error.message||"No se pudo crear el verificador.",ephemeral:true}).catch(()=>{});}
      }
      await interaction.editReply({embeds:[dashboardEmbed("security",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"security","captcha:"+source+":"+target)}).catch(()=>{});
      return true;
    }
    if(selected==="__duplicate__"){
      await interaction.deferUpdate().catch(()=>{});
      try{
        const duplicate=await duplicateWebVerificationProfile(interaction.guild.id,source);
        await interaction.followUp({content:"Se creó **"+duplicate.name+"** como verificador independiente. Las publicaciones no se duplicaron; configúralo antes de activarlo.",ephemeral:true}).catch(()=>{});
        await interaction.editReply({embeds:[dashboardEmbed("security",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"security","captcha:"+duplicate.verifierId+":"+target)}).catch(()=>{});
      }catch(error){
        await interaction.followUp({content:error.message||"No se pudo duplicar el verificador.",ephemeral:true}).catch(()=>{});
        await interaction.editReply({embeds:[dashboardEmbed("security",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"security","captcha:"+source+":"+target)}).catch(()=>{});
      }
      return true;
    }
    if(selected==="__delete__"){
      if(source==="default"){await interaction.reply({content:"El verificador principal está protegido y no se puede eliminar.",ephemeral:true});return true;}
      await interaction.deferUpdate().catch(()=>{});
      try{
        const current=getWebVerificationProfiles(interaction.guild.id).find(profile=>profile.verifierId===source);
        if(!current)throw new Error("Ese verificador ya no existe.");
        for(const panel of current.panels||[]){
          if(!panel.messageId||!panel.messageChannelId)continue;
          const channel=await interaction.guild.channels.fetch(panel.messageChannelId).catch(()=>null);
          const message=channel?.isTextBased()?await channel.messages.fetch(panel.messageId).catch(()=>null):null;
          if(message)await message.delete().catch(()=>{});
        }
        await deleteWebVerificationProfile(interaction.guild.id,source);
        delete config.verificationPanelSelection?.[interaction.guild.id+":"+source];
        saveConfig();await flushCommunityStorage();
        await interaction.followUp({content:"El verificador **"+current.name+"** y sus publicaciones se eliminaron.",ephemeral:true}).catch(()=>{});
        await interaction.editReply({embeds:[dashboardEmbed("security",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"security","captcha:default:"+target)}).catch(()=>{});
      }catch(error){
        await interaction.followUp({content:error.message||"No se pudo eliminar el verificador.",ephemeral:true}).catch(()=>{});
        await interaction.editReply({embeds:[dashboardEmbed("security",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"security","captcha:"+source+":"+target)}).catch(()=>{});
      }
      return true;
    }
    const verifierId=selected;
    if(!getWebVerificationProfiles(interaction.guild.id).some(profile=>profile.verifierId===verifierId)){
      await interaction.reply({content:"Ese verificador ya no existe. Actualiza la lista y vuelve a seleccionarlo.",ephemeral:true});
      return true;
    }
    await interaction.update({
      embeds:[dashboardEmbed("security",interaction.guild.id)],
      components:dashboardRows(interaction.guild.id,"security","captcha:"+verifierId+":"+target)
    });
    return true;
  }

  if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_dash_captcha_config:")) {
    if(!interaction.guild||!isAdmin(interaction)){
      await interaction.reply({content:"Necesitas Gestionar servidor para editar este verificador.",ephemeral:true});
      return true;
    }
    const verifierId=interaction.customId.split(":")[1]||"default";
    const selected=String(interaction.values?.[0]||"");
    const [kind,key]=selected.split(":");
    if(kind==="style"){
      const styles=new Set(["code","math","buttons","web_wait","web_sequence","web_turnstile"]);
      if(!styles.has(key)){await interaction.reply({content:"Selecciona un método CAPTCHA válido.",ephemeral:true});return true;}
      if(key==="web_turnstile"&&!isTurnstileConfigured()){
        await interaction.reply({content:"Para usar Cloudflare Turnstile configura TURNSTILE_SITE_KEY y TURNSTILE_SECRET_KEY en Altare.",ephemeral:true});
        return true;
      }
      await updateWebVerificationSettings(interaction.guild.id,{challengeStyle:key},verifierId);
      const labels={code:"Código privado",math:"Operación matemática",buttons:"Desafío con botones",web_wait:"Verificación web · espera antigua",web_sequence:"Verificación web · secuencia",web_turnstile:"Web · Cloudflare Turnstile"};
      await interaction.update({
        embeds:[dashboardEmbed("security",interaction.guild.id)],
        components:dashboardRows(interaction.guild.id,"security","captcha:"+verifierId+":captcha_settings")
      });
      await interaction.followUp({content:"Método guardado en el verificador seleccionado: **"+labels[key]+"**.",ephemeral:true}).catch(()=>{});
      return true;
    }
    if(kind==="field"){
      const current=getWebVerificationSettings(interaction.guild.id,verifierId);
      const fields={
        expiresSeconds:{label:"Vigencia",min:60,max:1800,current:current.expiresSeconds,unit:"segundos"},
        maxAttempts:{label:"Intentos permitidos",min:1,max:10,current:current.maxAttempts,unit:"intentos"},
        webWaitSeconds:{label:"Espera web",min:5,max:60,current:current.webWaitSeconds,unit:"segundos"},
        temporaryMinutes:{label:"Duración del rol temporal",min:1,max:43200,current:current.temporaryMinutes,unit:"minutos"}
      };
      const field=fields[key];
      if(!field){await interaction.reply({content:"Selecciona un ajuste válido.",ephemeral:true});return true;}
      await interaction.deferUpdate().catch(()=>{});
      const raw=await collectDashboardText(interaction,"Escribe la nueva "+field.label.toLowerCase()+" ("+field.min+"–"+field.max+" "+field.unit+"). Valor actual: "+field.current+".",8);
      if(raw===null){
        await interaction.editReply({embeds:[dashboardEmbed("security",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"security","captcha:"+verifierId+":captcha_settings")}).catch(()=>{});
        return true;
      }
      const value=Number(String(raw).trim());
      if(!Number.isInteger(value)||value<field.min||value>field.max){
        await interaction.followUp({content:field.label+" debe estar entre "+field.min+" y "+field.max+". No se modificó ningún otro ajuste.",ephemeral:true}).catch(()=>{});
      }else{
        await updateWebVerificationSettings(interaction.guild.id,{[key]:value},verifierId);
        await interaction.followUp({content:field.label+" actualizado. Los demás ajustes permanecen intactos.",ephemeral:true}).catch(()=>{});
      }
      await interaction.editReply({embeds:[dashboardEmbed("security",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"security","captcha:"+verifierId+":captcha_settings")}).catch(()=>{});
      return true;
    }
    await interaction.reply({content:"Selecciona un método o ajuste válido.",ephemeral:true});
    return true;
  }

  if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_dash_captcha_style:")) {
    if (!interaction.guild || !isAdmin(interaction)) {
      await interaction.reply({content:"Necesitas Gestionar servidor para configurar el CAPTCHA.",ephemeral:true});
      return true;
    }
    const verifierId=interaction.customId.split(":")[1]||"default";
    const style=interaction.values[0];
    if (!["code","math","buttons","web_wait","web_sequence","web_turnstile"].includes(style)) {
      await interaction.reply({content:"Selecciona un método CAPTCHA válido.",ephemeral:true});
      return true;
    }
    if(style==="web_turnstile"&&!isTurnstileConfigured()){
      await interaction.reply({content:"Para usar Cloudflare Turnstile configura TURNSTILE_SITE_KEY y TURNSTILE_SECRET_KEY en Altare.",ephemeral:true});
      return true;
    }
    await updateWebVerificationSettings(interaction.guild.id,{challengeStyle:style},verifierId);
    const labels={code:"Código privado",math:"Operación matemática",buttons:"Desafío con botones",web_wait:"Verificación web · espera antigua",web_sequence:"Verificación web · secuencia",web_turnstile:"Web · Cloudflare Turnstile"};
    await interaction.update({
      embeds:[dashboardEmbed("security",interaction.guild.id)],
      components:dashboardRows(interaction.guild.id,"security","captcha:"+verifierId+":captcha_settings")
    });
    await interaction.followUp({content:"Método guardado en el verificador seleccionado: **"+labels[style]+"**.",ephemeral:true}).catch(()=>{});
    return true;
  }

  if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_dash_captcha_setting_field:")) {
    if (!interaction.guild || !isAdmin(interaction)) {
      await interaction.reply({content:"Necesitas Gestionar servidor para editar este verificador.",ephemeral:true});
      return true;
    }
    const verifierId=interaction.customId.split(":")[1]||"default";
    const key=interaction.values?.[0];
    const current=getWebVerificationSettings(interaction.guild.id,verifierId);
    const fields={
      expiresSeconds:{label:"Vigencia",min:60,max:1800,current:current.expiresSeconds,unit:"segundos"},
      maxAttempts:{label:"Intentos permitidos",min:1,max:10,current:current.maxAttempts,unit:"intentos"},
      webWaitSeconds:{label:"Espera web",min:5,max:60,current:current.webWaitSeconds,unit:"segundos"},
      temporaryMinutes:{label:"Duración del rol temporal",min:1,max:43200,current:current.temporaryMinutes,unit:"minutos"}
    };
    const field=fields[key];
    if(!field){await interaction.reply({content:"Selecciona un ajuste válido.",ephemeral:true});return true;}
    await interaction.deferUpdate().catch(()=>{});
    const raw=await collectDashboardText(interaction,"Escribe la nueva "+field.label.toLowerCase()+" ("+field.min+"–"+field.max+" "+field.unit+"). Valor actual: "+field.current+".",8);
    if(raw===null){await interaction.editReply({embeds:[dashboardEmbed("security",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"security","captcha:"+verifierId+":captcha_settings")}).catch(()=>{});return true;}
    const value=Number(String(raw).trim());
    if(!Number.isInteger(value)||value<field.min||value>field.max){
      await interaction.followUp({content:field.label+" debe estar entre "+field.min+" y "+field.max+". No se modificó ningún otro ajuste.",ephemeral:true}).catch(()=>{});
    }else{
      await updateWebVerificationSettings(interaction.guild.id,{[key]:value},verifierId);
      await interaction.followUp({content:field.label+" actualizado. Los demás ajustes permanecen intactos.",ephemeral:true}).catch(()=>{});
    }
    await interaction.editReply({embeds:[dashboardEmbed("security",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"security","captcha:"+verifierId+":captcha_settings")}).catch(()=>{});
    return true;
  }

  if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_dash_captcha_panel:")) {
    if(!interaction.guild||!isAdmin(interaction)){await interaction.reply({content:"Necesitas Gestionar servidor para editar los embeds CAPTCHA.",ephemeral:true});return true;}
    const verifierId=interaction.customId.split(":")[1]||"default";
    const panelId=String(interaction.values?.[0]||"main");
    const current=getWebVerificationSettings(interaction.guild.id,verifierId);
    if(!current.panels.some(panel=>panel.id===panelId)){await interaction.reply({content:"Ese embed ya no existe.",ephemeral:true});return true;}
    config.verificationPanelSelection ||= {};
    config.verificationPanelSelection[String(interaction.guild.id)+":"+verifierId]=panelId;
    saveConfig();await flushCommunityStorage();
    await interaction.update({embeds:[dashboardEmbed("security",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"security","captcha:"+verifierId+":captcha_messages")});
    return true;
  }

    if(interaction.isStringSelectMenu()&&interaction.customId.startsWith("molly_dash_captcha_panel_action:")){
    if(!interaction.guild||!isAdmin(interaction)){await interaction.reply({content:"Necesitas Gestionar servidor para administrar los embeds CAPTCHA.",ephemeral:true});return true;}
    const verifierId=interaction.customId.split(":")[1]||"default";
    const action=String(interaction.values?.[0]||"");
    const selectionKey=interaction.guild.id+":"+verifierId;
    const settings=getWebVerificationSettings(interaction.guild.id,verifierId);
    const panelId=String(config.verificationPanelSelection?.[selectionKey]||"main");
    const selectedPanel=settings.panels.find(panel=>panel.id===panelId);
    if(!selectedPanel){await interaction.reply({content:"El embed seleccionado ya no existe. Actualiza la lista.",ephemeral:true});return true;}
    if(action==="create"){
      await interaction.deferUpdate().catch(()=>{});
      const name=await collectDashboardText(interaction,"Escribe un nombre para el nuevo embed CAPTCHA (máximo 64 caracteres).",64);
      if(name!==null){
        try{
          const panel=await createWebVerificationPanel(interaction.guild.id,verifierId,name);
          config.verificationPanelSelection ||= {};
          config.verificationPanelSelection[selectionKey]=panel.id;
          saveConfig();await flushCommunityStorage();
          await interaction.followUp({content:"Embed **"+panel.name+"** creado. Personaliza su título y descripción y publícalo cuando esté listo.",ephemeral:true}).catch(()=>{});
        }catch(error){await interaction.followUp({content:error.message||"No se pudo crear el embed CAPTCHA.",ephemeral:true}).catch(()=>{});}
      }
      await interaction.editReply({embeds:[dashboardEmbed("security",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"security","captcha:"+verifierId+":captcha_messages")}).catch(()=>{});
      return true;
    }
    if(action==="delete"){
      if(selectedPanel.id==="main"){await interaction.reply({content:"El embed principal está protegido y no se puede eliminar.",ephemeral:true});return true;}
      await interaction.deferUpdate().catch(()=>{});
      try{
        if(selectedPanel.messageId&&selectedPanel.messageChannelId){
          const channel=await interaction.guild.channels.fetch(selectedPanel.messageChannelId).catch(()=>null);
          const message=channel?.isTextBased()?await channel.messages.fetch(selectedPanel.messageId).catch(()=>null):null;
          if(message)await message.delete().catch(()=>{});
        }
        await deleteWebVerificationPanel(interaction.guild.id,verifierId,panelId);
        config.verificationPanelSelection ||= {};
        config.verificationPanelSelection[selectionKey]="main";
        saveConfig();await flushCommunityStorage();
        await interaction.followUp({content:"Embed **"+selectedPanel.name+"** eliminado junto con su publicación.",ephemeral:true}).catch(()=>{});
      }catch(error){await interaction.followUp({content:error.message||"No se pudo eliminar el embed.",ephemeral:true}).catch(()=>{});}
      await interaction.editReply({embeds:[dashboardEmbed("security",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"security","captcha:"+verifierId+":captcha_messages")}).catch(()=>{});
      return true;
    }
    if(action==="publish"||action==="publish_all"){
      await interaction.deferReply({ephemeral:true});
      try{
        if(action==="publish"){
          const result=await publishWebVerificationPanel(interaction.guild,verifierId,panelId);
          await interaction.editReply({content:(result.updated?"Panel actualizado":"Panel publicado")+" en <#"+result.channelId+">. Las siguientes actualizaciones editarán esta misma publicación."});
        }else{
          const result=await publishAllWebVerificationPanels(interaction.guild);
          const lines=result.published.map(item=>"• **"+item.name+"** → <#"+item.channelId+">");
          if(result.failed.length)lines.push("","**No se pudieron publicar:**",...result.failed.map(item=>"• "+item.name+": "+item.error));
          await interaction.editReply({content:"Paneles publicados o actualizados: "+result.published.length+".\n"+lines.join("\n")});
        }
      }catch(error){await interaction.editReply({content:error.message||"No se pudieron publicar los paneles CAPTCHA."});}
      return true;
    }
    await interaction.reply({content:"Selecciona una acción válida para el embed.",ephemeral:true});
    return true;
  }

if(interaction.isButton()&&interaction.customId.startsWith("molly_dash_captcha_panel_create:")){
    if(!interaction.guild||!isAdmin(interaction)){await interaction.reply({content:"Necesitas Gestionar servidor para añadir embeds CAPTCHA.",ephemeral:true});return true;}
    const verifierId=interaction.customId.split(":")[1]||"default";
    await interaction.deferUpdate().catch(()=>{});
    const name=await collectDashboardText(interaction,"Escribe un nombre para el nuevo embed CAPTCHA (máximo 64 caracteres), por ejemplo «CAPTCHA para eventos».",64);
    if(name!==null){
      try{
        const panel=await createWebVerificationPanel(interaction.guild.id,verifierId,name);
        config.verificationPanelSelection ||= {};
        config.verificationPanelSelection[interaction.guild.id+":"+verifierId]=panel.id;
        saveConfig();await flushCommunityStorage();
        await interaction.followUp({content:"Embed **"+panel.name+"** creado. Configura su título y descripción y publícalo desde el selector.",ephemeral:true}).catch(()=>{});
      }catch(error){await interaction.followUp({content:error.message||"No se pudo crear el embed CAPTCHA.",ephemeral:true}).catch(()=>{});}
    }
    await interaction.editReply({embeds:[dashboardEmbed("security",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"security","captcha:"+verifierId+":captcha_messages")}).catch(()=>{});
    return true;
  }

  if(interaction.isButton()&&interaction.customId.startsWith("molly_dash_captcha_panel_delete:")){
    if(!interaction.guild||!isAdmin(interaction)){await interaction.reply({content:"Necesitas Gestionar servidor para eliminar embeds CAPTCHA.",ephemeral:true});return true;}
    const [,verifierId,panelId]=interaction.customId.split(":");
    const current=getWebVerificationSettings(interaction.guild.id,verifierId||"default");
    const panel=current.panels.find(item=>item.id===panelId);
    if(!panel||panel.id==="main"){await interaction.reply({content:"El panel principal no se puede eliminar.",ephemeral:true});return true;}
    await interaction.deferUpdate().catch(()=>{});
    try{
      if(panel.messageId&&panel.messageChannelId){
        const channel=await interaction.guild.channels.fetch(panel.messageChannelId).catch(()=>null);
        const message=channel?.isTextBased()?await channel.messages.fetch(panel.messageId).catch(()=>null):null;
        if(message)await message.delete().catch(()=>{});
      }
      await deleteWebVerificationPanel(interaction.guild.id,verifierId||"default",panelId);
      config.verificationPanelSelection ||= {};
      config.verificationPanelSelection[interaction.guild.id+":"+(verifierId||"default")]="main";
      saveConfig();await flushCommunityStorage();
      await interaction.followUp({content:"Embed **"+panel.name+"** eliminado y su publicación retirada.",ephemeral:true}).catch(()=>{});
    }catch(error){await interaction.followUp({content:error.message||"No se pudo eliminar el embed CAPTCHA.",ephemeral:true}).catch(()=>{});}
    await interaction.editReply({embeds:[dashboardEmbed("security",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"security","captcha:"+(verifierId||"default")+":captcha_messages")}).catch(()=>{});
    return true;
  }

  if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_dash_captcha_message_field:")) {
    if (!interaction.guild || !isAdmin(interaction)) {
      await interaction.reply({content:"Necesitas Gestionar servidor para editar este verificador.",ephemeral:true});
      return true;
    }
    const verifierId=interaction.customId.split(":")[1]||"default";
    const key=interaction.values?.[0];
    const fields={
      verificationPanelTitle:{label:"Título del panel",max:256,prompt:"Escribe el título del panel de verificación."},
      verificationPanelDescription:{label:"Descripción del panel",max:4096,prompt:"Escribe la descripción del panel de verificación."},
      verificationPanelColor:{label:"Color del panel",max:7,prompt:"Escribe un color hexadecimal de seis caracteres, por ejemplo E8A8D8."},
      verificationWrongMessage:{label:"Respuesta incorrecta",max:1900,prompt:"Escribe el mensaje para una respuesta incorrecta. Variables: {mention}, {username}, {attempts}, {server}."},
      verificationAttemptsExhaustedMessage:{label:"Intentos agotados",max:1900,prompt:"Escribe el mensaje cuando se agoten los intentos. Variables: {mention}, {username}, {server}."},
      verificationExpiredMessage:{label:"Desafío vencido",max:1900,prompt:"Escribe el mensaje cuando venza el desafío. Variables: {mention}, {username}, {server}."},
      verificationSuccessMessage:{label:"Verificación correcta",max:1900,prompt:"Escribe el mensaje al completar la verificación. Variables: {mention}, {username}, {server}."},
      verificationSystemErrorMessage:{label:"Error al asignar roles",max:1900,prompt:"Escribe el mensaje cuando Bixie no pueda asignar los roles. Variables: {mention}, {username}, {server}."}
    };
    const field=fields[key];
    if(!field){await interaction.reply({content:"Selecciona un campo válido del embed o de las respuestas.",ephemeral:true});return true;}
    await interaction.deferUpdate().catch(()=>{});
    const value=await collectDashboardText(interaction,field.prompt,field.max);
    if(value!==null){
      const normalized=String(value).trim();
      if(key==="verificationPanelColor"&&normalized&&!/^#?[0-9a-f]{6}$/i.test(normalized)){
        await interaction.followUp({content:"El color debe tener seis caracteres hexadecimales. No se modificó ningún otro campo.",ephemeral:true}).catch(()=>{});
      }else{
        const selectedPanelId=String(config.verificationPanelSelection?.[interaction.guild.id+":"+verifierId]||"main");
        const panelFieldMap={verificationPanelTitle:"panelTitle",verificationPanelDescription:"panelDescription",verificationPanelColor:"panelColor"};
        const patch=panelFieldMap[key]
          ? {panelId:selectedPanelId,[panelFieldMap[key]]:key==="verificationPanelColor"?normalized.replace(/^#/,"").toUpperCase():normalized}
          : {[key]:normalized};
        await updateWebVerificationSettings(interaction.guild.id,patch,verifierId);
        await interaction.followUp({content:"Se actualizó únicamente **"+field.label+"**. El resto del embed y de los mensajes se conservó.",ephemeral:true}).catch(()=>{});
      }
    }
    await interaction.editReply({embeds:[dashboardEmbed("security",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"security","captcha:"+verifierId+":captcha_messages")}).catch(()=>{});
    return true;
  }

  

    if (interaction.isButton() && interaction.customId.startsWith("molly_dash_open_security:")) {
    if (!interaction.guild || !isAdmin(interaction)) {
      await interaction.reply({content:"Necesitas Gestionar servidor.",ephemeral:true});
      return true;
    }
    const group = interaction.customId.split(":")[1];
    const pages = {captcha:"captcha_dashboard",honeypot:"honeypot_dashboard",automod:"automod_dashboard"};
    if(group==="roles"){
      await interaction.update({embeds:[dashboardEmbed("roles",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"roles")});
      return true;
    }
    if (!pages[group]) {
      await interaction.reply({content:"Este panel de seguridad no está disponible.",ephemeral:true});
      return true;
    }
    await interaction.update({
      embeds:[dashboardEmbed("security",interaction.guild.id)],
      components:dashboardRows(interaction.guild.id,"security",pages[group])
    });
    return true;
  }

  if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_dash_security_subtarget:")) {
    if (!interaction.guild || !isAdmin(interaction)) {
      await interaction.reply({content:"Necesitas Gestionar servidor.",ephemeral:true});
      return true;
    }
    const [,group,verifierRaw]=interaction.customId.split(":");
    const verifierId=group==="captcha"?(verifierRaw||"default"):"default";
    const selected = interaction.values[0];
    if (group === "roles" && selected === "tagrole_disable") {
      delete config.serverTagRoles[interaction.guild.id];
      saveConfig();
      await interaction.update({
        embeds:[dashboardEmbed("roles",interaction.guild.id)],
        components:dashboardRows(interaction.guild.id,"roles","roles:tagrole_role")
      });
      await interaction.followUp({content:"Asignación automática por etiqueta desactivada.",ephemeral:true}).catch(()=>{});
      return true;
    }
    const validGroups = {
      captcha: ["captcha_settings","verification_channel","verification_roles","verification_duration","captcha_messages"],
      honeypot: ["trap","trap_action","trap_days","trap_notice"],
      automod: ["automod_logs","security_center"]
    };
    if (!validGroups[group]?.includes(selected)) {
      await interaction.reply({content:"Esta opción no pertenece a este panel.",ephemeral:true});
      return true;
    }
    const destination="security";
    const selectedTarget=group==="captcha"?"captcha:"+verifierId+":"+selected:group+":"+selected;
    await interaction.update({
      embeds:[dashboardOptionEmbed(destination,interaction.guild.id,selectedTarget)],
      components:dashboardRows(interaction.guild.id,destination,selectedTarget)
    });
    return true;
  }

  if(interaction.isButton()&&interaction.customId==="molly_dash_roles_bulk_help"){
    await interaction.reply({embeds:[new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("Bixie · Asignar o quitar roles").setDescription("**Asignar un rol**\nUsa `b;roles add @rol [@usuario]`. Si omites la persona, Bixie intentará asignarlo a los miembros que puedas gestionar.\n\n**Quitar uno o varios roles**\nUsa `b;roles remove @rol1 @rol2 [@usuario]`. Puedes mencionar varios roles para retirarlos en una sola operación.\n\nEstas acciones requieren Gestionar roles. Bixie respeta las jerarquías del servidor y no modifica roles de integraciones.")],ephemeral:true});
    return true;
  }

  if (interaction.isRoleSelectMenu() && interaction.customId === "molly_dash_nickname_role") {
    if (!interaction.guild || !canManageRoleSettings(interaction)) {
      await interaction.reply({ content: "Necesitas Gestionar roles para configurar los formatos de apodo.", ephemeral: true });
      return true;
    }
    const roleId = String(interaction.values?.[0] || "");
    const bot = interaction.guild.members.me || await interaction.guild.members.fetchMe().catch(() => null);
    const actor = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
    if (!bot?.permissions.has(PermissionFlagsBits.ManageNicknames)) {
      await interaction.reply({ content: "Bixie necesita el permiso Gestionar apodos para aplicar los formatos.", ephemeral: true });
      return true;
    }
    if (roleId) {
      const role = await interaction.guild.roles.fetch(roleId).catch(() => null);
      const actorCanManageRole = Boolean(role && actor && (
        interaction.guild.ownerId === actor.id ||
        actor.permissions.has(PermissionFlagsBits.Administrator) ||
        actor.roles.highest.comparePositionTo(role) > 0
      ));
      if (!role || role.managed || role.id === interaction.guild.id || !actorCanManageRole) {
        await interaction.reply({ content: "Selecciona un rol normal que esté por debajo de tu jerarquía.", ephemeral: true });
        return true;
      }
      config.roleNicknameSelection ||= {};
      config.roleNicknameSelection[interaction.guild.id] = role.id;
    } else {
      delete config.roleNicknameSelection?.[interaction.guild.id];
    }
    saveConfig();
    await flushCommunityStorage();
    await interaction.update({
      embeds: [dashboardOptionEmbed("roles", interaction.guild.id, "role_nickname")],
      components: dashboardRows(interaction.guild.id, "roles", "role_nickname")
    });
    return true;
  }

  if(interaction.isStringSelectMenu()&&interaction.customId==="molly_dash_nickname_font"){
    if(!interaction.guild||!canManageRoleSettings(interaction)){await interaction.reply({content:"Necesitas Gestionar roles para configurar la fuente de los apodos.",ephemeral:true});return true;}
    const guildId=interaction.guild.id;
    const roleId=String(config.roleNicknameSelection?.[guildId]||"");
    const font=String(interaction.values?.[0]||"normal");
    const allowedFonts=new Set(["normal","bold","italic","bold_italic","sans_bold","monospace","sans_italic","sans_bold_italic","script","bold_script","comic","double_struck","fraktur","bold_fraktur","circled"]);
    if(!roleId||!allowedFonts.has(font)){await interaction.reply({content:"Selecciona un rol y un estilo de fuente válido.",ephemeral:true});return true;}
    const role=await interaction.guild.roles.fetch(roleId).catch(()=>null);
    const actor=await interaction.guild.members.fetch(interaction.user.id).catch(()=>null);
    const bot=interaction.guild.members.me||await interaction.guild.members.fetchMe().catch(()=>null);
    const actorCanManage=Boolean(role&&actor&&(interaction.guild.ownerId===actor.id||actor.permissions.has(PermissionFlagsBits.Administrator)||actor.roles.highest.comparePositionTo(role)>0));
    if(!role||role.managed||role.id===interaction.guild.id||!actorCanManage||!bot?.permissions.has(PermissionFlagsBits.ManageNicknames)){
      await interaction.reply({content:"El rol ya no es válido o Bixie no tiene Gestionar apodos. Puedes guardar reglas para roles superiores; Discord aplicará el formato solo a miembros que estén por debajo del rol más alto de Bixie.",ephemeral:true});return true;
    }
    config.roleNicknameFormats||={};
    const rules=Array.isArray(config.roleNicknameFormats[guildId])?config.roleNicknameFormats[guildId]:[];
    const existing=rules.find(item=>String(item.roleId)===roleId);
    if(!existing&&rules.length>=25){await interaction.reply({content:"Puedes configurar hasta 25 roles por servidor.",ephemeral:true});return true;}
    config.roleNicknameFormats[guildId]=existing
      ?rules.map(item=>String(item.roleId)===roleId?{...item,font,updatedAt:Date.now()}:item)
      :[...rules,{roleId,template:"{user}",font,updatedAt:Date.now()}];
    saveConfig();await flushCommunityStorage();
    await interaction.update({embeds:[dashboardOptionEmbed("roles",guildId,"role_nickname")],components:dashboardRows(guildId,"roles","role_nickname")});
    const fontLabels={normal:"Normal",bold:"Negrita",italic:"Cursiva",bold_italic:"Negrita cursiva",sans_bold:"Sans serif negrita",monospace:"Monoespaciada",sans_italic:"Sans serif cursiva",sans_bold_italic:"Sans serif negrita cursiva",script:"Manuscrita",bold_script:"Manuscrita negrita",comic:"Comic / manuscrita (aproximada)",double_struck:"Doble trazo",fraktur:"Fraktur",bold_fraktur:"Fraktur negrita",circled:"Circundada"};
    const sync=await synchronizeRoleNicknameMembers(interaction.guild,roleId);
    const syncNotice=roleNicknameSyncNotice(sync);
    await interaction.followUp({content:"Estilo **"+fontLabels[font]+"** guardado para "+role.name+"."+syncNotice+" Los administradores también se incluyen cuando su rol más alto está por debajo del de Bixie. Los estilos son sustituciones Unicode; Comic es una aproximación.",ephemeral:true}).catch(()=>{});
    return true;
  }

  if ((interaction.isButton() && ["molly_dash_nickname_edit", "molly_dash_nickname_remove"].includes(interaction.customId)) ||
      (interaction.isStringSelectMenu() && interaction.customId === "molly_dash_nickname_action")) {
    const nicknameAction=interaction.isStringSelectMenu()
      ? String(interaction.values?.[0]||"")
      : interaction.customId==="molly_dash_nickname_remove"?"remove":"edit";
    if(!["edit","remove"].includes(nicknameAction)){await interaction.reply({content:"Selecciona una acción válida para el formato de apodo.",ephemeral:true});return true;}
    if (!interaction.guild || !canManageRoleSettings(interaction)) {
      await interaction.reply({ content: "Necesitas Gestionar roles para configurar los formatos de apodo.", ephemeral: true });
      return true;
    }
    const guildId = interaction.guild.id;
    const roleId = String(config.roleNicknameSelection?.[guildId] || "");
    if (!roleId) {
      await interaction.reply({ content: "Primero selecciona un rol en el editor de formatos de apodo.", ephemeral: true });
      return true;
    }
    const role = await interaction.guild.roles.fetch(roleId).catch(() => null);
    const bot = interaction.guild.members.me || await interaction.guild.members.fetchMe().catch(() => null);
    if (!role || role.managed || role.id === interaction.guild.id) {
      await interaction.reply({ content: "El rol seleccionado ya no está disponible. Selecciona otro.", ephemeral: true });
      return true;
    }
    if (!bot?.permissions.has(PermissionFlagsBits.ManageNicknames)) {
      await interaction.reply({ content: "Bixie necesita el permiso Gestionar apodos para aplicar los formatos.", ephemeral: true });
      return true;
    }
    config.roleNicknameFormats ||= {};
    const rules = Array.isArray(config.roleNicknameFormats[guildId]) ? config.roleNicknameFormats[guildId] : [];
    const existing = rules.find(item => String(item.roleId) === roleId);
    if (nicknameAction === "remove") {
      if (!existing) {
        await interaction.reply({ content: "Ese rol todavía no tiene un formato guardado.", ephemeral: true });
        return true;
      }
      config.roleNicknameFormats[guildId] = rules.filter(item => String(item.roleId) !== roleId);
      saveConfig();
      await flushCommunityStorage();
      await interaction.update({
        embeds: [dashboardOptionEmbed("roles", guildId, "role_nickname")],
        components: dashboardRows(guildId, "roles", "role_nickname")
      });
      await interaction.followUp({ content: "Se quitó el formato de apodo de " + role.name + ". Los apodos actuales no se modificaron.", ephemeral: true }).catch(() => {});
      return true;
    }
    await interaction.deferUpdate().catch(() => {});
    const raw = await collectDashboardText(
      interaction,
      "Escribe el formato para **" + role.name + "** (máximo 100 caracteres). Usa {user} donde quieras conservar el nombre visible actual de este servidor. Ejemplos: ✨ {user} · VIP  |  VIP · {user}  |  ({user}) palabra. Usa emojis Unicode normales. Discord no muestra emojis personalizados del servidor ni enlaces de imágenes dentro de los apodos. El nombre final se ajusta al máximo de 32 caracteres. El propietario y los miembros con un rol igual o superior al de Bixie no pueden ser modificados por el bot.",
      100
    );
    if (raw !== null) {
      const template = String(raw).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
      const templateCheck = inspectRoleNicknameTemplate(template);
      if (!template || template.length > 100) {
        await interaction.followUp({ content: "El formato no puede estar vacío y debe tener hasta 100 caracteres. No se guardó el cambio.", ephemeral: true }).catch(() => {});
      } else if (!templateCheck.valid) {
        await interaction.followUp({ content: roleNicknameTemplateError(templateCheck.reason), ephemeral: true }).catch(() => {});
      } else if (!existing && rules.length >= 25) {
        await interaction.followUp({ content: "Puedes configurar formatos para un máximo de 25 roles por servidor.", ephemeral: true }).catch(() => {});
      } else {
        const updated = existing
          ? rules.map(item => String(item.roleId) === roleId ? { ...item, template, updatedAt: Date.now() } : item)
          : [...rules, { roleId, template, updatedAt: Date.now() }];
        config.roleNicknameFormats[guildId] = updated;
        saveConfig();
        await flushCommunityStorage();
        const sync=await synchronizeRoleNicknameMembers(interaction.guild,roleId);
        const syncNotice=roleNicknameSyncNotice(sync, "Miembros sincronizados");
        await interaction.followUp({
          content: "Formato guardado para " + role.name + ". {user} conserva el nombre original de este servidor."+syncNotice+" También se aplicará a futuras altas y cambios de roles. Los límites de jerarquía de Discord siguen vigentes.",
          ephemeral: true
        }).catch(() => {});
      }
    }
    await interaction.editReply({
      embeds: [dashboardOptionEmbed("roles", guildId, "role_nickname")],
      components: dashboardRows(guildId, "roles", "role_nickname")
    }).catch(() => {});
    return true;
  }

  if (interaction.isStringSelectMenu() && interaction.customId === "molly_dash_channel_target") {
    const target = interaction.values[0];
    if (target === "tagrole_disable") {
      delete config.serverTagRoles[interaction.guild.id]; saveConfig();
      await interaction.update({embeds:[dashboardOptionEmbed("roles",interaction.guild.id,"tagrole_role")],components:dashboardRows(interaction.guild.id,"roles","tagrole_role")});
      await interaction.followUp({content:"La asignación automática por etiqueta quedó desactivada.",ephemeral:true}).catch(()=>{});
      return true;
    }
    const category = ["welcome","welcome_mode","welcome_dm","goodbye","boost","logs","giveaway","alliances","apply","invites"].includes(target) ? "community" : ["rankup","thoughts","multiplier"].includes(target) ? "xp" : ["tagrole_role","tagrole_disable","activity_roles","interaction_roles","bulk_roles","self_roles","role_nickname"].includes(target) ? "roles" : "security";
    if(category==="roles"&&!canManageRoleSettings(interaction)){
      await interaction.reply({content:"Necesitas Gestionar roles para abrir esta sección.",ephemeral:true});
      return true;
    }
    await interaction.update({embeds:[dashboardOptionEmbed(category,interaction.guild.id,target)],components:dashboardRows(interaction.guild.id,category,target)});
    return true;
  }
  if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_dash_saved_embed:")) {
    const target=interaction.customId.split(":")[1], value=interaction.values[0];
    const prefix=target;
    if (value !== "none" && !getSavedEmbed(interaction.guild.id, value)) {
      await interaction.reply({content:"Ese embed ya no está en la biblioteca. Volvé a abrir el selector y elegí uno guardado.",ephemeral:true});
      return true;
    }
    const settings=guildSettings("guildEvents",interaction.guild.id);
    settings[prefix+"EmbedTemplateId"]=value==="none"?"":value;
    saveConfig();
    await interaction.update({embeds:[dashboardEmbed("community",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"community",target)});
    return true;
  }
  if (interaction.isChannelSelectMenu() && interaction.customId.startsWith("molly_dash_channel:")) {
    const channelParts=interaction.customId.slice("molly_dash_channel:".length).split(":");
    const target=channelParts[0],verifierId=channelParts[1]||"default",channelId=interaction.values[0];
    const channel = await interaction.guild.channels.fetch(channelId).catch(()=>null);
    if (!channel || channel.type !== ChannelType.GuildText) {
      await interaction.reply({ content: "Selecciona un canal de texto del servidor.", ephemeral: true });
      return true;
    }
    if (["welcome","goodbye","boost","logs"].includes(target)) {
      const settings = guildSettings("guildEvents", interaction.guild.id);
      const key = {welcome:"welcomeChannelId",goodbye:"goodbyeChannelId",boost:"boostChannelId",logs:"logChannelId"}[target];
      settings[key] = channelId;
    } else if (target === "rankup") {
      config.rankup ||= {}; config.rankup[interaction.guild.id] ||= {};
      config.rankup[interaction.guild.id].channelId = channelId;
    } else if (target === "thoughts") {
      config.thoughts ||= {}; config.thoughts[interaction.guild.id] ||= {intervalMinutes:180,enabled:true,lastSentAt:0};
      config.thoughts[interaction.guild.id].channelId = channelId;
    } else if (target === "trap") {
      const settings = guildSettings("security", interaction.guild.id);
      settings.trapChannelId = channelId;
      if (!settings.trapNoticeDestinationId) settings.trapNoticeDestinationId = channelId;
      await publishHoneypotNotice(interaction.guild, settings);
    } else if (target === "trap_notice") {
      const settings = guildSettings("security", interaction.guild.id);
      settings.trapNoticeDestinationId = channelId;
      await publishHoneypotNotice(interaction.guild, settings);
    } else if (target === "automod_logs") {
      const settings = guildSettings("security", interaction.guild.id);
      settings.autoModLogChannelId = channelId;
    } else if (target === "verification_channel") {
      await updateWebVerificationSettings(interaction.guild.id,{channelId},verifierId);
    } else {
      await interaction.reply({content:"Ese selector no corresponde a un canal.",ephemeral:true}); return true;
    }
    saveConfig();
    const category = ["welcome","goodbye","boost","logs"].includes(target) ? "community" : ["rankup","thoughts","multiplier"].includes(target) ? "xp" : "security";
    const nextTarget=target==="verification_channel"?"captcha:"+verifierId+":verification_channel":target;
    await interaction.update({embeds:[dashboardEmbed(category,interaction.guild.id)],components:dashboardRows(interaction.guild.id,category,nextTarget)});
    return true;
  }
  if (interaction.isButton() && interaction.customId.startsWith("molly_dash_role_clear:")) {
    if(!interaction.guild||!canManageRoleSettings(interaction)){
      await interaction.reply({content:"Necesitas Gestionar roles para limpiar esta asignación.",ephemeral:true});
      return true;
    }
    const target=interaction.customId.slice("molly_dash_role_clear:".length);
    config.verification ||= {};
    config.verification[interaction.guild.id] ||= {enabled:false,expiresSeconds:300,maxAttempts:5};
    const settings=config.verification[interaction.guild.id];
    const roleFields={
      verification:"roleId",
      verification_temp:"temporaryRoleId",
      verification_final:"finalRoleId",
      verification_remove:"removeOnVerifyRoleId"
    };
    if(Object.hasOwn(roleFields,target)) {
      delete settings[roleFields[target]];
      if(target==="verification") settings.enabled=false;
    }
    else {
      await interaction.reply({content:"Esta asignación no existe.",ephemeral:true});
      return true;
    }
    saveConfig();
    await flushCommunityStorage();
    await interaction.update({
      embeds:[dashboardOptionEmbed("security",interaction.guild.id,"captcha:verification_roles")],
      components:dashboardRows(interaction.guild.id,"security","captcha:verification_roles:"+target)
    });
    await interaction.followUp({content:"La asignación se limpió correctamente.",ephemeral:true}).catch(()=>{});
    return true;
  }
  if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_dash_verification_role_kind:")) {
    if(!interaction.guild||!canManageRoleSettings(interaction)){
      await interaction.reply({content:"Necesitas Gestionar roles para configurar los roles de CAPTCHA.",ephemeral:true});
      return true;
    }
    const verifierId=interaction.customId.split(":")[1]||"default";
    const selected=interaction.values[0];
    const allowed=new Set(["verification","verification_temp","verification_final","verification_remove"]);
    if(!allowed.has(selected)){
      await interaction.reply({content:"Selecciona un tipo de asignación válido.",ephemeral:true});
      return true;
    }
    await interaction.update({
      embeds:[dashboardOptionEmbed("security",interaction.guild.id,"captcha:verification_roles")],
      components:dashboardRows(interaction.guild.id,"security","captcha:"+verifierId+":verification_roles:"+selected)
    });
    return true;
  }
  if (interaction.isRoleSelectMenu() && interaction.customId.startsWith("molly_dash_activity_role:")) {
    if(!interaction.guild||!canManageRoleSettings(interaction)){
      await interaction.reply({content:"Necesitas Gestionar roles para editar las reglas de actividad.",ephemeral:true});
      return true;
    }
    const key=interaction.customId.slice("molly_dash_activity_role:".length);
    if(!["requiredRoleId","addRoleId","removeRoleId"].includes(key)){
      await interaction.reply({content:"Ese campo de rol no es válido.",ephemeral:true});return true;
    }
    const roleId=interaction.values?.[0]||"";
    if(roleId){
      const role=await interaction.guild.roles.fetch(roleId).catch(()=>null);
      const bot=interaction.guild.members.me||await interaction.guild.members.fetchMe().catch(()=>null);
      const actor=await interaction.guild.members.fetch(interaction.user.id).catch(()=>null);
      if(!role||role.managed||role.id===interaction.guild.id||!bot?.permissions.has(PermissionFlagsBits.ManageRoles)||role.position>=bot.roles.highest.position||
        (!actor?.permissions.has(PermissionFlagsBits.Administrator)&&interaction.guild.ownerId!==interaction.user.id&&role.position>=actor.roles.highest.position)){
        await interaction.reply({content:"Ese rol no existe o no se puede administrar por permisos o jerarquía.",ephemeral:true});return true;
      }
    }
    config.activityRoleRules ||= {};
    const current=config.activityRoleRules[interaction.guild.id]?.[0]||{id:"discord-dashboard",enabled:true,requiredRoleId:"",messageThreshold:25,addRoleId:"",removeRoleId:""};
    const updated={...current,[key]:roleId};
    if(key==="addRoleId"&&!roleId)updated.enabled=false;
    else if(key==="addRoleId"&&roleId)updated.enabled=true;
    config.activityRoleRules[interaction.guild.id]=[updated];
    saveConfig();await flushCommunityStorage();
    await interaction.update({embeds:[dashboardOptionEmbed("roles",interaction.guild.id,"activity_roles")],components:dashboardRows(interaction.guild.id,"roles","activity_roles")});
    await interaction.followUp({content:"Se actualizó el rol seleccionado. Los otros roles y el umbral de actividad no cambiaron.",ephemeral:true}).catch(()=>{});
    return true;
  }
  if(interaction.isButton()&&interaction.customId==="molly_dash_activity_threshold"){
    if(!interaction.guild||!canManageRoleSettings(interaction)){
      await interaction.reply({content:"Necesitas Gestionar roles para editar el umbral.",ephemeral:true});return true;
    }
    await interaction.deferUpdate().catch(()=>{});
    const current=config.activityRoleRules?.[interaction.guild.id]?.[0]||{id:"discord-dashboard",enabled:true,requiredRoleId:"",messageThreshold:25,addRoleId:"",removeRoleId:""};
    const raw=await collectDashboardText(interaction,"Escribe la cantidad de mensajes válidos necesaria (1 a 50000). Actual: "+(Number(current.messageThreshold)||25)+".",5);
    if(raw!==null){
      const value=Number(String(raw).trim());
      if(!Number.isInteger(value)||value<1||value>50000){
        await interaction.followUp({content:"El umbral debe ser un número entero entre 1 y 50000. No se modificaron los roles.",ephemeral:true}).catch(()=>{});
      }else{
        config.activityRoleRules ||= {};
        config.activityRoleRules[interaction.guild.id]=[{...current,messageThreshold:value}];
        saveConfig();await flushCommunityStorage();
        await interaction.followUp({content:"Umbral actualizado. Los roles asignados permanecen intactos.",ephemeral:true}).catch(()=>{});
      }
    }
    await interaction.editReply({embeds:[dashboardOptionEmbed("roles",interaction.guild.id,"activity_roles")],components:dashboardRows(interaction.guild.id,"roles","activity_roles")}).catch(()=>{});
    return true;
  }

  if (interaction.isRoleSelectMenu() && interaction.customId.startsWith("molly_dash_role:")) {
    if (!interaction.guild || !canManageRoleSettings(interaction)) {
      await interaction.reply({content:"Necesitas Gestionar roles para editar estas asignaciones.",ephemeral:true});
      return true;
    }
    const roleParts=interaction.customId.slice("molly_dash_role:".length).split(":");
    const target=roleParts[0],verifierId=roleParts[1]||"default";
    const roleIds=[...new Set((interaction.values||[]).map(String))];
    const bot=interaction.guild.members.me||await interaction.guild.members.fetchMe().catch(()=>null);
    const actor=await interaction.guild.members.fetch(interaction.user.id).catch(()=>null);
    if(!bot?.permissions.has(PermissionFlagsBits.ManageRoles)){
      await interaction.reply({content:"Bixie necesita el permiso Gestionar roles para configurar estas asignaciones.",ephemeral:true});
      return true;
    }
    if(!actor||(!actor.permissions.has(PermissionFlagsBits.Administrator)&&interaction.guild.ownerId!==interaction.user.id&&!actor.permissions.has(PermissionFlagsBits.ManageRoles))){
      await interaction.reply({content:"También necesitas Gestionar roles para cambiar estas asignaciones.",ephemeral:true});
      return true;
    }
    const selectedRoles=[];
    for(const roleId of roleIds){
      const role=await interaction.guild.roles.fetch(roleId).catch(()=>null);
      if(!role||role.managed||role.id===interaction.guild.id||role.position>=bot.roles.highest.position||
        (!actor.permissions.has(PermissionFlagsBits.Administrator)&&interaction.guild.ownerId!==interaction.user.id&&role.position>=actor.roles.highest.position)){
        await interaction.reply({content:"Uno de los roles no se puede gestionar por permisos, integración o jerarquía. No se guardaron los cambios.",ephemeral:true});
        return true;
      }
      selectedRoles.push(role);
    }
    if(target==="tagrole"){
      config.serverTagRoles ||= {};
      if(selectedRoles[0]) config.serverTagRoles[interaction.guild.id]=selectedRoles[0].id;
      else delete config.serverTagRoles[interaction.guild.id];
      saveConfig();
      await flushCommunityStorage();
      await interaction.update({embeds:[dashboardEmbed("roles",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"roles","tagrole_role")});
      await interaction.followUp({content:"Rol por etiqueta actualizado.",ephemeral:true}).catch(()=>{});
      return true;
    }
    const current=getWebVerificationSettings(interaction.guild.id,verifierId);
    const ids=selectedRoles.map(role=>role.id);
    const patch={};
    const roleFields={verification:"roleId",verification_temp:"temporaryRoleId",verification_final:"finalRoleId"};
    if(Object.hasOwn(roleFields,target)){
      const selectedId=ids[0]||"";
      if(selectedId&&[current.roleId,current.temporaryRoleId,current.finalRoleId,current.removeOnVerifyRoleId].filter(Boolean).some(existing=>existing===selectedId&&!(target==="verification"&&existing===current.roleId))){
        await interaction.reply({content:"Cada función necesita un rol distinto. Elige otro para evitar asignaciones contradictorias.",ephemeral:true});
        return true;
      }
      patch[roleFields[target]]=selectedId;
      if(target==="verification"){
        const rewards=[...(current.rewardRoles||[])];
        if(selectedId){
          if(rewards.length)rewards[0]={...rewards[0],roleId:selectedId};
          else rewards.push({roleId:selectedId,durationMinutes:0,replacementRoleId:""});
        }else if(rewards.length)rewards.shift();
        patch.rewardRoles=rewards;
      }
    }else if(target==="verification_remove"){
      patch.removeOnVerifyRoleIds=ids;
    }else if(target==="verification_join"){
      if(ids.length>5){await interaction.reply({content:"Puedes seleccionar hasta cinco roles automáticos al entrar.",ephemeral:true});return true;}
      patch.joinRoleIds=ids;
    }else if(target==="verification_required"){
      if(ids.length>10){await interaction.reply({content:"Puedes seleccionar hasta diez roles requeridos.",ephemeral:true});return true;}
      patch.requiredRoleIds=ids;
    }else if(target==="verification_rewards"){
      if(ids.length>10){await interaction.reply({content:"Puedes seleccionar hasta diez roles de recompensa.",ephemeral:true});return true;}
      patch.rewardRoles=ids.map(roleId=>{
        const previous=(current.rewardRoles||[]).find(item=>item.roleId===roleId);
        return previous?{...previous,roleId}:{roleId,durationMinutes:0,replacementRoleId:""};
      });
      patch.roleId=ids[0]||"";
    }else{
      await interaction.reply({content:"Esta asignación de rol no existe.",ephemeral:true});
      return true;
    }
    try{
      await updateWebVerificationSettings(interaction.guild.id,patch,verifierId);
    }catch(error){
      await interaction.reply({content:error.message||"No se pudieron guardar los roles del verificador.",ephemeral:true});
      return true;
    }
    const targetView="captcha:"+verifierId+":verification_roles:"+target;
    await interaction.update({
      embeds:[dashboardOptionEmbed("security",interaction.guild.id,"captcha:verification_roles")],
      components:dashboardRows(interaction.guild.id,"security",targetView)
    });
    await interaction.followUp({content:"Roles guardados en el verificador seleccionado. Bixie conservará esta selección y podrá actualizarla desde el mismo menú.",ephemeral:true}).catch(()=>{});
    return true;
  }
  if(interaction.isStringSelectMenu()&&interaction.customId.startsWith("molly_dash_captcha_actions:")){
    if(!interaction.guild||!isAdmin(interaction)){await interaction.reply({content:"Necesitas Gestionar servidor para administrar el verificador.",ephemeral:true});return true;}
    const verifierId=interaction.customId.split(":")[1]||"default";
    const action=String(interaction.values?.[0]||"");
    const current=getWebVerificationSettings(interaction.guild.id,verifierId);
    if(!getWebVerificationProfiles(interaction.guild.id).some(profile=>profile.verifierId===verifierId)){
      await interaction.reply({content:"Ese verificador ya no existe. Actualiza el panel y vuelve a seleccionarlo.",ephemeral:true});return true;
    }
    if(action==="toggle"){
      const enabled=!current.enabled;
      if(enabled){
        const missing=[];
        const channel=current.channelId?await interaction.guild.channels.fetch(String(current.channelId)).catch(()=>null):null;
        if(!channel||channel.type!==ChannelType.GuildText||channel.guildId!==interaction.guild.id)missing.push("un canal de texto válido");
        const roleIds=[...new Set((current.rewardRoles||[]).map(item=>String(item.roleId||"")).filter(Boolean).concat(current.roleId?[String(current.roleId)]:[]))];
        if(!roleIds.length)missing.push("al menos un rol de verificación");
        const bot=interaction.guild.members.me||await interaction.guild.members.fetchMe().catch(()=>null);
        if(!bot?.permissions.has(PermissionFlagsBits.ManageRoles))missing.push("el permiso Gestionar roles de Bixie");
        if(channel&&bot&&!channel.permissionsFor(bot)?.has([PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.EmbedLinks]))missing.push("permisos para ver, enviar mensajes e insertar enlaces en el canal");
        for(const roleId of roleIds){
          const role=await interaction.guild.roles.fetch(roleId).catch(()=>null);
          if(!role||role.managed||role.id===interaction.guild.id||!bot||role.position>=bot.roles.highest.position){
            missing.push("un rol de verificación administrable por Bixie");
            break;
          }
        }
        if(missing.length){
          await interaction.reply({content:"No se puede activar **"+current.name+"** todavía. Revisa: "+[...new Set(missing)].join("; ")+".",ephemeral:true});
          return true;
        }
      }
      await updateWebVerificationSettings(interaction.guild.id,{enabled},verifierId);
      await flushCommunityStorage();
      await interaction.update({
        embeds:[dashboardEmbed("security",interaction.guild.id)],
        components:dashboardRows(interaction.guild.id,"security","captcha:"+verifierId+":verification_channel")
      });
      await interaction.followUp({content:"El verificador **"+current.name+"** quedó "+(enabled?"activado":"desactivado")+". Los demás verificadores no se modificaron.",ephemeral:true}).catch(()=>{});
      return true;
    }
    if(action==="publish"||action==="publish_all"){
      await interaction.deferReply({ephemeral:true});
      try{
        if(action==="publish"){
          const result=await publishWebVerificationPanel(interaction.guild,verifierId,"main");
          await interaction.editReply({content:"Panel **"+result.panelName+"** del verificador **"+current.name+"** "+(result.updated?"actualizado":"publicado")+" en <#"+result.channelId+">."});
        }else{
          const result=await publishAllWebVerificationPanels(interaction.guild);
          const lines=result.published.map(item=>"• **"+item.name+"** → <#"+item.channelId+">");
          if(result.failed.length)lines.push("","**No se pudieron publicar:**",...result.failed.map(item=>"• "+item.name+": "+item.error));
          await interaction.editReply({content:"Paneles publicados o actualizados: "+result.published.length+".\n"+lines.join("\n")});
        }
      }catch(error){await interaction.editReply({content:error.message||"No se pudieron publicar los paneles CAPTCHA."});}
      return true;
    }
    await interaction.reply({content:"Selecciona una acción válida para el verificador.",ephemeral:true});
    return true;
  }

  if (interaction.isButton() && interaction.customId === "molly_dash_publish_verification_all") {
    if (!interaction.guild || !isAdmin(interaction)) {
      await interaction.reply({ content: "Necesitas Gestionar servidor para publicar los paneles CAPTCHA.", ephemeral: true });
      return true;
    }
    await interaction.deferReply({ ephemeral: true });
    try {
      const result = await publishAllWebVerificationPanels(interaction.guild);
      const lines = result.published.map(item => "• **" + item.name + "** → <#" + item.channelId + ">");
      if (result.failed.length) lines.push("", "**No se pudieron publicar:**", ...result.failed.map(item => "• " + item.name + ": " + item.error));
      await interaction.editReply({ content: "Paneles CAPTCHA publicados: " + result.published.length + ".\n" + lines.join("\n") });
    } catch (error) {
      await interaction.editReply({ content: error.message || "No se pudieron publicar los paneles CAPTCHA." });
    }
    return true;
  }
  if (interaction.isButton() && (interaction.customId === "molly_dash_publish_verification" || interaction.customId.startsWith("molly_dash_publish_verification:"))) {
    if (!interaction.guild || !isAdmin(interaction)) {
      await interaction.reply({ content: "Necesitas Gestionar servidor para publicar este panel CAPTCHA.", ephemeral: true });
      return true;
    }
    const [,verifierIdRaw,panelIdRaw]=interaction.customId.split(":");
    const verifierId=verifierIdRaw||"default";
    const panelId=panelIdRaw||String(config.verificationPanelSelection?.[interaction.guild.id+":"+verifierId]||"main");
    await interaction.deferReply({ephemeral:true});
    try{
      const result=await publishWebVerificationPanel(interaction.guild,verifierId,panelId);
      await interaction.editReply({content:"Embed **"+result.panelName+"** del CAPTCHA **"+getWebVerificationSettings(interaction.guild.id,verifierId).name+"** "+(result.updated?"actualizado":"creado")+" en <#"+result.channelId+">."});
    }catch(error){
      await interaction.editReply({content:error.message||"No se pudo crear o actualizar el panel CAPTCHA."});
    }
    return true;
  }
  /* legacy manual publishing path removed; all profiles use publishWebVerificationPanel. */
    if (interaction.isButton() && interaction.customId === "molly_dash_home") {
    await interaction.update({
      embeds: [dashboardEmbed("general", interaction.guild.id)],
      components: dashboardRows(interaction.guild.id, "general")
    });
    return true;
  }
  if (interaction.isButton() && interaction.customId.startsWith("molly_dash_open_section:")) {
    const category = interaction.customId.split(":")[1];
    const allowed = new Set(["community","security","roles","xp","entertainment","tickets","server","tools","economy"]);
    if (!allowed.has(category)) return false;
    const allowedToOpen = category === "roles" ? canManageRoleSettings(interaction) : isAdmin(interaction);
    if (!interaction.guild || !allowedToOpen) {
      await interaction.reply({content:category === "roles" ? "Necesitas Gestionar roles para administrar esta sección." : "Necesitas Gestionar servidor para abrir este panel.",ephemeral:true});
      return true;
    }
    await interaction.update({
      embeds:[dashboardEmbed(category,interaction.guild.id)],
      components:dashboardRows(interaction.guild.id,category)
    });
    return true;
  }
  if(interaction.isStringSelectMenu()&&interaction.customId==="molly_dash_server_action"&&interaction.values?.[0]==="bump"){
    if(!interaction.guild||!isAdmin(interaction)){await interaction.reply({content:"Necesitas Gestionar servidor para configurar Bixie Servers.",ephemeral:true});return true;}
    await interaction.update({embeds:[dashboardEmbed("server",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"server","bump")});
    return true;
  }

  if (interaction.isStringSelectMenu() && interaction.customId === "molly_dash_category") {
    if (!interaction.guild) {
      await interaction.reply({content:"El dashboard solo funciona dentro de un servidor.",ephemeral:true});
      return true;
    }
    const category=interaction.values[0];
    const allowed=new Set(["general","community","security","roles","xp","entertainment","tickets","server","tools","economy","commands","commands2","commands3"]);
    if(!allowed.has(category)){
      await interaction.reply({content:"Selecciona una sección válida del dashboard.",ephemeral:true});
      return true;
    }
    const allowedToOpen=category==="roles" ? canManageRoleSettings(interaction) : isAdmin(interaction);
    if(!allowedToOpen){
      await interaction.reply({content:category==="roles"?"Necesitas Gestionar roles para abrir esta sección.":"Necesitas Gestionar servidor para abrir esta sección.",ephemeral:true});
      return true;
    }
    await interaction.update({embeds:[dashboardEmbed(category,interaction.guild.id)],components:dashboardRows(interaction.guild.id,category)});
    return true;
  }

  if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_dash_commands:")) {
    const command=interaction.values[0], category=interaction.customId.split(":")[1];
    if (["commands","commands2","commands3"].includes(category)) {
      const enabled = config.commandSettings?.[interaction.guild.id]?.[command] !== false;
       const usage = getCommandUsage(interaction.guild.id, command);
      const label = ["dashboard","help","ping","invite"].includes(command)
        ? "Este comando es esencial y no se puede desactivar."
        : "Estado actual: **" + (enabled ? "activado" : "desactivado") + "**. El cambio se aplica solo a este servidor.";
      await interaction.update({
        embeds:[new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("⚙️ Bixie • /" + command).setDescription(label + "\n\n**Ejecuciones registradas**\nEn este servidor: **" + usage.guild.toLocaleString("es-CO") + "** · Globales: **" + usage.total.toLocaleString("es-CO") + "**\nSlash: " + usage.guildSlash.toLocaleString("es-CO") + " · Prefijo: " + usage.guildPrefix.toLocaleString("es-CO") + (usage.guildLastUsedAt ? "\nÚltima ejecución aquí: <t:" + Math.floor(usage.guildLastUsedAt / 1000) + ":R>." : "\nTodavía no se ejecutó en este servidor."))],
        components:dashboardRows(interaction.guild.id,category,command)
      });
      return true;
    }
    if (command === "autoreact") {
      const menu=new StringSelectMenuBuilder().setCustomId("molly_dash_autoreact_action").setPlaceholder("Selecciona qué quieres configurar")
        .addOptions([{label:"Añadir regla",value:"add",description:"Elige canal y tipo de mensaje"},{label:"Eliminar regla",value:"remove",description:"Quita una regla guardada"},{label:"Ver reglas",value:"list",description:"Consulta las reglas activas"}]);
      const toolsRows=dashboardRows(interaction.guild.id,"tools","welcome");
      await interaction.update({
        embeds:[dashboardEmbed("tools",interaction.guild.id)],
        components:[toolsRows[0],new ActionRowBuilder().addComponents(menu)]
      });
      return true;
    }
    if(command==="alliances"){
      await interaction.update({embeds:[allianceDashboardEmbed(interaction.guild.id)],components:allianceDashboardRows(interaction.guild.id)});return true;
    }
    if (command === "interactionadd") {
      await interaction.update({embeds:[new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("🌷 Bixie • Crear interaction role").setDescription("Primero, selecciona el canal donde está el mensaje.")],components:[new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("molly_dash_interaction_channel").setPlaceholder("Seleccioná un canal de texto").setChannelTypes(ChannelType.GuildText))]});
      return true;
    }
    if (command === "interactionremove") {
      const guildId=interaction.guild.id, options=(config.interactionRoles?.[guildId]||[]).slice(0,25).map((item,index)=>({label:(item.emoji+" · "+item.roleId).slice(0,100),value:String(index),description:"Canal "+item.channelId+" · mensaje "+item.messageId}));
      if(!options.length){await interaction.reply({content:"Todavía no hay elementos guardados para seleccionar.",ephemeral:true});return true;}
      const menu=new StringSelectMenuBuilder().setCustomId("molly_dash_pick:interactionremove").setPlaceholder("Elegí una regla").addOptions(options);
      await interaction.update({embeds:[new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("🌷 Bixie • Eliminar interaction role").setDescription("Selecciona una regla.")],components:[new ActionRowBuilder().addComponents(menu)]});return true;
    }
    const actionForms={
      rewards:[{key:"level",label:"nivel requerido",maxLength:5,prompt:"Escribe el nivel requerido (1 a 10000)."},{key:"role",label:"ID del rol",maxLength:20,prompt:"Escribe el ID del rol que se entregará."}],
      rewardremove:[{key:"level",label:"nivel",maxLength:5,prompt:"Escribe el nivel cuya recompensa quieres quitar."}],
      recover:[{key:"channel",label:"canal antiguo",maxLength:20,prompt:"Escribe el ID del canal donde el bot anterior publicaba los niveles."}],
      giveawaystart:[{key:"channel",label:"canal",maxLength:20,prompt:"Escribe el ID del canal donde se publicará el sorteo."},{key:"prize",label:"premio",maxLength:200,prompt:"Describe el premio del sorteo."},{key:"minutes",label:"duración",maxLength:6,prompt:"Escribe la duración en minutos (1 a 10080)."},{key:"winners",label:"ganadores",maxLength:2,prompt:"Escribe la cantidad de ganadores (1 a 10)."}],
      giveawayend:[{key:"message",label:"ID del mensaje",maxLength:20,prompt:"Escribe el ID del mensaje del sorteo que quieres finalizar."}]
    };
    const instantActions={rankupdisable:"rankupDisable",multiplierOff:"multiplierOff",interactionlist:"interactionList"};
    if(instantActions[command]){
      const action=instantActions[command],guildId=interaction.guild.id;
      if(action==="rankupDisable"){config.rankup ||= {};config.rankup[guildId] ||= {};config.rankup[guildId].enabled=false;saveConfig();await flushCommunityStorage();await interaction.reply({content:"Sistema de niveles desactivado. Se conservan el canal, las recompensas, los niveles y la experiencia guardada.",ephemeral:true});return true;}
      if(action==="multiplierOff"){config.xpSettings ||= {};config.xpSettings[guildId]={multiplier:1,multiplierExpiresAt:0};saveConfig();await interaction.reply({content:"Multiplicador desactivado; XP vuelve a x1.",ephemeral:true});return true;}
      const rules=config.interactionRoles?.[guildId]||[];await interaction.reply({content:rules.length?rules.map(x=>"<#"+x.channelId+"> · "+x.messageId+" · "+x.emoji+" → <@&"+x.roleId+">").join("\n"):"No hay interaction roles configurados.",ephemeral:true});return true;
    }
    const form=actionForms[command];
    if(form){
      const values=await collectDashboardFields(interaction,form);
      if(!values)return true;
      const guild=interaction.guild,guildId=guild.id,bot=guild.members.me;
      if(command==="rewards"||command==="rewardremove"){
        const level=Number(values.level);
        if(!Number.isInteger(level)||level<1||level>10000){await interaction.followUp({content:"El nivel debe ser un número entero entre 1 y 10000.",ephemeral:true}).catch(()=>{});return true;}
        config.rankRewards ||= {};const rewards=config.rankRewards[guildId] ||= [];
        if(command==="rewardremove"){config.rankRewards[guildId]=rewards.filter(x=>Number(x.level)!==level);saveConfig();await interaction.followUp({content:"Recompensa del nivel "+level+" eliminada si existía.",ephemeral:true}).catch(()=>{});return true;}
        const role=await guild.roles.fetch(values.role.trim()).catch(()=>null);
        if(!role||role.managed||role.id===guildId||!bot||role.position>=bot.roles.highest.position){await interaction.followUp({content:"No puedo asignar ese rol. Comprueba el ID y la jerarquía de Bixie.",ephemeral:true}).catch(()=>{});return true;}
        const existing=rewards.find(x=>Number(x.level)===level);if(existing)existing.roleId=role.id;else rewards.push({level,roleId:role.id});
        rewards.sort((a,b)=>a.level-b.level);saveConfig();await interaction.followUp({content:"Recompensa guardada: nivel "+level+" → "+role,ephemeral:true}).catch(()=>{});return true;
      }
      if(command==="recover"){
        const channel=await guild.channels.fetch(values.channel.trim()).catch(()=>null);
        if(!channel?.messages){await interaction.followUp({content:"No encontré un canal válido con ese ID.",ephemeral:true}).catch(()=>{});return true;}
        const messages=await channel.messages.fetch({limit:100}).catch(()=>null);
        if(!messages){await interaction.followUp({content:"No pude leer ese canal. Revisa permisos.",ephemeral:true}).catch(()=>{});return true;}
        const imports=new Map();
        for(const oldMessage of messages.values()){
          if(!oldMessage.author.bot)continue;
          const body=[oldMessage.content,...oldMessage.embeds.map(e=>[e.title,e.description,...(e.fields||[]).map(x=>x.value)].join(" "))].join(" ");
          const match=body.match(/(?:level|nivel|rank|rango)\s*[:#-]?\s*(\d{1,5})/i);if(!match)continue;
          let user=oldMessage.mentions.users.first();
          if(!user&&oldMessage.reference?.messageId){const replied=await oldMessage.channel.messages.fetch(oldMessage.reference.messageId).catch(()=>null);user=replied?.author?.bot?null:replied?.author||null;}
          if(!user){const id=body.match(/<@!?(\d{17,20})>|\b(\d{17,20})\b/),uid=id?.[1]||id?.[2];if(uid)user=await interaction.client.users.fetch(uid).catch(()=>null);}
          if(user&&!user.bot)imports.set(user.id,Math.max(imports.get(user.id)||0,Number(match[1])));
        }
        let imported=0;
        for(const [userId,level] of imports){
          setGuildLevel(guildId,userId,level);imported++;
          const member=await guild.members.fetch(userId).catch(()=>null);
          if(member&&bot)for(const reward of (config.rankRewards?.[guildId]||[]).filter(x=>Number(x.level)<=level)){
            const role=await guild.roles.fetch(reward.roleId).catch(()=>null);
            if(role&&!role.managed&&role.position<bot.roles.highest.position&&!member.roles.cache.has(role.id))await member.roles.add(role,"Recompensa por nivel importado").catch(()=>{});
          }
        }
        config.rankupRecovery ||= {};config.rankupRecovery[guildId]={channelId:channel.id,lastImportedAt:Date.now()};saveConfig();
        await interaction.followUp({content:"Importación terminada: "+imported+" usuarios actualizados.",ephemeral:true}).catch(()=>{});return true;
      }
      if(command==="giveawaystart"){
        const channel=await guild.channels.fetch(values.channel.trim()).catch(()=>null),prize=values.prize.trim(),minutes=Number(values.minutes),winners=Number(values.winners||1);
        if(!channel?.isTextBased()||!prize||!Number.isInteger(minutes)||minutes<1||minutes>10080||!Number.isInteger(winners)||winners<1||winners>10){await interaction.followUp({content:"Revisa el canal, premio, duración (1–10080) y ganadores (1–10).",ephemeral:true}).catch(()=>{});return true;}
        const endsAt=Date.now()+minutes*60000;
        const embed=new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("Sorteo: "+prize).setDescription("Pulsa el botón para participar.\nGanadores: **"+winners+"**\nFinaliza: <t:"+Math.floor(endsAt/1000)+":R>\nParticipantes: **0**");
        const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_giveaway_join:pending").setLabel("Participar (0)").setStyle(ButtonStyle.Success));
        const sent=await channel.send({embeds:[embed],components:[row]});
        row.components[0].setCustomId("molly_giveaway_join:"+sent.id);await sent.edit({components:[row]});
        config.giveaways ||= {};const list=config.giveaways[guildId] ||= [];list.push({messageId:sent.id,channelId:channel.id,prize,endsAt,winners,entrants:[],ended:false});saveConfig();
        await interaction.followUp({content:"Sorteo publicado en "+channel+".",ephemeral:true}).catch(()=>{});return true;
      }
      if(command==="giveawayend"){
        const result=await finishGiveaway(guild,values.message.trim());
        await interaction.followUp({content:result||"No encontré ese sorteo activo.",ephemeral:true}).catch(()=>{});return true;
      }
    }
    const descriptions={
      help:"Muestra la ayuda de Bixie.",profile:"Consulta tu perfil o el de otro usuario.",ping:"Comprueba la latencia.",invite:"Obtiene el enlace de invitación.",
      rankup:"Configura anuncios, recompensas de rol, multiplicadores temporales y recuperación de niveles.",rewards:"Abre el formulario para añadir una recompensa de nivel.",rewardremove:"Abre el formulario para eliminar una recompensa.",multiplier:"Activa XP x1 a x10 durante un tiempo.",recover:"Importa niveles desde mensajes del bot anterior.",leaderboard:"Muestra el top de XP.",daily:"b;daily — reclama XP diaria.",rank:"b;rank — consulta el nivel.",afk:"b;afk [motivo] — activa AFK; b;back lo desactiva.",tip:"b;tip — muestra un consejo con comandos útiles.",
      community:"Configura bienvenida, despedida, boosts y logs.",interactionrole:"Asigna roles mediante reacciones a un mensaje indicado por ID.",interactionadd:"Vincula un emoji y un rol a un mensaje.",interactionremove:"Elimina una regla por ID de mensaje y emoji.",giveaway:"Crea y finaliza sorteos con botones.",giveawaystart:"Crea un sorteo con canal, premio, duración y ganadores.",giveawayend:"Finaliza un sorteo usando el ID del mensaje.",
      security_center:"Abre el centro unificado con vistas de acciones manuales, protección automática y registros.",verification:"Configura CAPTCHA.", "security-config":"Configura anti-spam y canal trampa.",tagrole:"Configura rol por etiqueta.",ban:"Banea un miembro.",unban:"Retira un baneo.",
      embed:"Crea y edita embeds.",autoreact:"Configura autorreacciones.",placeholders:"Lista los placeholders.",dashboard:"Abre este panel."
    };
    const text=descriptions[command]||dashboardOptionHelp(command)||"Función de Bixie. Selecciona esta opción para conocer su uso.";
    const detailEmbed=dashboardOptionEmbed(category,interaction.guild.id,command)
      .setTitle("Bixie • /"+command)
      .setDescription(text+"\n\nPuedes ejecutar el comando directamente en Discord.");
    const trackedCommands=new Set(["register","bump","rankup","leaderboard","daily","rank","tip","apply","invites","balance","inventory","shop","buy","sell","bank","work","missions","collection","use","upgrade","boost","fish","mine","gather","wordgame","archery","race","profile","social","voice"]);
    if(trackedCommands.has(command)){
      const usage=getCommandUsage(interaction.guild.id,command);
      detailEmbed.addFields({name:"Uso registrado",value:"Este servidor: **"+usage.guild.toLocaleString("es-CO")+"** · Global: **"+usage.total.toLocaleString("es-CO")+"**",inline:false});
    }
    await interaction.update({embeds:[detailEmbed],components:dashboardRows(interaction.guild.id,category)});
    return true;
  }
  if (interaction.isButton() && interaction.customId.startsWith("molly_dash_command_toggle:")) {
    const [, category, commandName] = interaction.customId.split(":");
    if (["dashboard","help","ping","invite"].includes(commandName)) {
      await interaction.reply({content:"Este comando es esencial y no se puede desactivar desde el panel.",ephemeral:true});
      return true;
    }
    config.commandSettings ||= {};
    config.commandSettings[interaction.guild.id] ||= {};
    const nextEnabled = config.commandSettings[interaction.guild.id][commandName] === false;
    config.commandSettings[interaction.guild.id][commandName] = nextEnabled;
    saveConfig();
    await interaction.update({
      embeds:[new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("⚙️ Bixie • /" + commandName)
        .setDescription("Estado actual: **" + (nextEnabled ? "activado" : "desactivado") + "**. El cambio se aplica solo a este servidor.")],
      components:dashboardRows(interaction.guild.id,category,commandName)
    });
    return true;
  }
  if (typeof interaction.customId === "string" && interaction.customId.startsWith("molly_dash_page:")) {
    const page = interaction.customId.split(":")[1];
    await interaction.update({ embeds: [dashboardEmbed(page, interaction.guild.id)], components: dashboardRows(interaction.guild.id) });
    return true;
  }
  if (typeof interaction.customId === "string" && interaction.customId.startsWith("molly_dash_toggle:")) {
    const toggleParts=interaction.customId.split(":");
    const feature = toggleParts[1];
    const verifierId=toggleParts[2]||"default";
    if (feature === "revival") config.chatRevival.enabled = !config.chatRevival.enabled;
    if (feature === "bump") config.bump.enabled = !config.bump.enabled;
    if (feature === "rankup") {
      config.rankup ||= {};
      config.rankup[interaction.guild.id] ||= {};
      config.rankup[interaction.guild.id].enabled = config.rankup[interaction.guild.id].enabled !== true;
    }
    if (feature === "invites") {
      const settings = guildSettings("guildEvents", interaction.guild.id);
      const enableNext = settings.invitesEnabled !== true;
      if (enableNext) {
        const channel = settings.invitesChannelId ? await interaction.guild.channels.fetch(String(settings.invitesChannelId)).catch(() => null) : null;
        const bot = interaction.guild.members.me || await interaction.guild.members.fetchMe().catch(() => null);
        const missing = [];
        if (!channel || channel.type !== ChannelType.GuildText || channel.guildId !== interaction.guild.id) missing.push("selecciona un canal de texto");
        if (!bot?.permissions.has(PermissionFlagsBits.ManageGuild)) missing.push("concede a Bixie el permiso Gestionar servidor para consultar invitaciones");
        const channelPermissions = bot ? channel?.permissionsFor?.(bot) : null;
        if (!channelPermissions?.has(PermissionFlagsBits.ViewChannel) || !channelPermissions?.has(PermissionFlagsBits.SendMessages)) {
          missing.push("concede a Bixie Ver canal y Enviar mensajes en el canal elegido");
        }
        if (missing.length) {
          await interaction.reply({ content: "No se puede activar el seguimiento todavía: " + missing.join("; ") + ".", ephemeral: true });
          return true;
        }
        try {
          await queueInviteGuildTask(interaction.guild.id, () =>
            syncGuildInviteSnapshot(interaction.guild, { forJoin: false })
          );
        } catch (error) {
          console.warn("[BIXIE][INVITES] No se pudo inicializar el contador en " + interaction.guild.id + ":", error.message);
          await interaction.reply({
            content: "No pude consultar las invitaciones de este servidor. Comprueba el permiso Gestionar servidor de Bixie y vuelve a intentarlo.",
            ephemeral: true
          });
          return true;
        }
      }
      settings.invitesEnabled = enableNext;
      saveConfig();
      await interaction.update({
        embeds: eventEditorEmbed(interaction.guild.id, "invites"),
        components: eventEditorRows(interaction.guild.id, "invites")
      });
      await interaction.followUp({ content: "Seguimiento de invitaciones " + (enableNext ? "activado" : "desactivado") + ".", ephemeral: true }).catch(() => {});
      return true;
    }
    if (feature === "tagroleDisable") {
      delete config.serverTagRoles[interaction.guild.id];
      saveConfig();
      await interaction.update({embeds:[dashboardEmbed("security",interaction.guild.id)],components:dashboardRows(interaction.guild.id,"security","tagrole_role")});
      return true;
    }
    if (feature === "verification") {
      const settings=getWebVerificationSettings(interaction.guild.id,verifierId);
      const missing=[];
      const channel=settings.channelId?await interaction.guild.channels.fetch(String(settings.channelId)).catch(()=>null):null;
      const rewardRoles=(settings.rewardRoles||[]).map(item=>item.roleId).filter(Boolean);
      const primaryRole=rewardRoles[0]||settings.roleId;
      const role=primaryRole?await interaction.guild.roles.fetch(String(primaryRole)).catch(()=>null):null;
      if(!channel||channel.type!==ChannelType.GuildText||channel.guildId!==interaction.guild.id)missing.push("canal de verificación");
      if(!role||role.managed||role.id===interaction.guild.id)missing.push("al menos un rol de recompensa válido");
      const bot=interaction.guild.members.me||await interaction.guild.members.fetchMe().catch(()=>null);
      if(role&&bot&&role.position>=bot.roles.highest.position)missing.push("jerarquía: el rol de Bixie debe estar por encima del rol de recompensa");
      if(missing.length){
        await interaction.reply({content:"No se puede activar todavía. Revisa: "+missing.join("; ")+". Los demás verificadores no se modificaron.",ephemeral:true});
        return true;
      }
      await updateWebVerificationSettings(interaction.guild.id,{enabled:!settings.enabled},verifierId);
    }
    saveConfig();
    if (feature === "verification") await flushCommunityStorage();
    const activeCategory = feature === "verification" ? "security" : feature === "bump" ? "server" : feature === "rankup" ? "xp" : "general";
    const target = feature === "verification" ? "captcha:"+verifierId+":verification_channel" : feature === "bump" ? "bump" : feature === "rankup" ? "rankup" : "welcome";
    await interaction.update({ embeds: [dashboardEmbed(activeCategory, interaction.guild.id)], components: dashboardRows(interaction.guild.id, activeCategory, target) });
    return true;
  }
  return false;
}

export function getBumpReminderStatus(guildId) {
  const guildState = getGuildState(String(guildId));
  const lastBumpAt = Number(guildState.lastBumpAt) || 0;
  const reminderMinutes = Math.max(1, Number(config.bump?.reminderMinutes) || 120);
  const dueAt = lastBumpAt ? lastBumpAt + reminderMinutes * 60_000 : null;
  return { enabled: config.bump?.enabled !== false, lastBumpAt: lastBumpAt || null, reminderMinutes, dueAt, remainingMs: dueAt ? Math.max(0, dueAt - Date.now()) : null };
}

export async function checkBumpReminder(client, guildId, guildState = getGuildState(guildId)) {
  if (config.bump?.enabled === false || !guildState.lastBumpAt || !guildState.lastBumpChannelId) return;
  const reminderMinutes = Math.max(1, Number(config.bump?.reminderMinutes) || 120);
  const bumpAt = guildState.lastBumpAt;
  const dueAt = Number(bumpAt) + reminderMinutes * 60_000;
  if (!Number.isFinite(dueAt) || Date.now() < dueAt || guildState.bumpReminderSentFor === bumpAt) return;

  const markAsHandled = () => {
    guildState.bumpReminderSentFor = bumpAt;
    saveState();
  };
  const guild = client.guilds.cache.get(String(guildId));
  if (!guild) return;

  try {
    // Consultar el canal desde el servidor propietario evita intentar enviar
    // recordatorios a IDs obsoletos o pertenecientes a otra comunidad.
    const channel = await guild.channels.fetch(String(guildState.lastBumpChannelId));
    if (!channel?.isTextBased()) {
      markAsHandled();

      return;
    }
const reminderImageUrl=await resolveBixieImageAsset(client,"bumpReminder");
    const reminderEmbed = new EmbedBuilder()
      .setColor(BIXIE_COLORS.brand)
      .setTitle("🌷 ¡Es hora de hacer Bixie Bump!")
      .setDescription("¡Ya puedes volver a hacer bump! Dale un empujoncito a **" + guild.name + "** para que más personas descubran esta comunidad.\n\nCuando estés listo, abre DISBOARD y pulsa el botón de bump.")
      .addFields({ name: "¡Vamos por otro bump!", value: "Tu apoyo ayuda a que la comunidad siga creciendo." })
      .setImage(reminderImageUrl)
      .setFooter(buildBixieFooterPayload("Bixie · Recordatorio automático de bump", "community"))
      .setTimestamp(new Date());
    const bumpLink = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setLabel("Hacer Bixie Bump").setStyle(ButtonStyle.Link).setURL("https://disboard.org/server/" + guild.id)
    );
    await channel.send({ embeds: [reminderEmbed], components: [bumpLink], allowedMentions: { parse: [] } });
    markAsHandled();
  } catch (error) {
    const permanentChannelError =
      ["10003", "50001", "50013"].includes(String(error?.code || "")) ||
      [403, 404].includes(Number(error?.status));

    if (permanentChannelError) {
      // No repetir el mismo error cada 30 segundos. El siguiente bump genera
      // una marca nueva y permite volver a intentar con el canal actualizado.
      markAsHandled();

      return;
    }
    console.error(`[BIXIE] Error temporal enviando recordatorio de bump en ${guildId}:`, error);
  }
}

export function isSlashCommandEnabled(guildId, commandName) {
  if (!guildId || !commandName || commandName === "dashboard") return true;
  return config.commandSettings?.[guildId]?.[commandName] !== false;
}
export function getCommunityConfig() { return structuredClone(config); }
export function isRankupEnabled(guildId) { return config.rankup?.[String(guildId)]?.enabled === true; }




export async function sendRankupMessage(guild, member, xpResult) {
  if (!xpResult?.leveledUp || !isRankupEnabled(guild.id)) return;
  const oldLevel = Number(xpResult.oldLevel ?? (xpResult.level - xpResult.levelsGained)) || 0;
  const settings = config.rankup?.[guild.id] || {};
  const channel = settings.channelId ? await guild.channels.fetch(settings.channelId).catch(() => null) : null;
  const eventSettings = guildSettings("guildEvents", String(guild.id));
  for (let level = oldLevel + 1; level <= Number(xpResult.level); level++) {
    for (const reward of (config.rankRewards?.[guild.id] || []).filter(item => Number(item.level) === level)) {
      const role = await guild.roles.fetch(reward.roleId).catch(() => null), bot = guild.members.me;
      if (role && !role.managed && bot && role.position < bot.roles.highest.position && !member.roles.cache.has(role.id)) {
        await member.roles.add(role, "Recompensa por alcanzar nivel " + level).catch(() => {});
      }
    }
    if (!channel?.isTextBased()) continue;
    const extra = {
      mention: "<@" + member.id + ">",
      member: "<@" + member.id + ">",
      user: "<@" + member.id + ">",
      username: member.user.globalName || member.user.username,
      userId: member.id,
      oldLevel: String(level - 1),
      level: String(level),
      levelsGained: String(Math.max(1, Number(xpResult.levelsGained) || 1)),
      xp: String(xpResult.xp),
      nextLevel: String(xpResult.next)
    };
    const specificPrefix = "rankupLevel_" + level;
    const specific = buildManualCommunityEmbed(eventSettings, specificPrefix, guild, channel, member, null, extra);
    const general = specific || buildManualCommunityEmbed(eventSettings, "rankup", guild, channel, member, null, extra);
    const payload = { allowedMentions: { parse: [], users: [member.id] } };
    if (general) {
      payload.embeds = [general];
    } else if (settings.embedTitle || settings.embedDescription) {
      const legacy = new EmbedBuilder().setColor(BIXIE_COLORS.brand);
      if (settings.embedTitle) legacy.setTitle(applyPlaceholders(settings.embedTitle, guild, channel, extra).slice(0, 256));
      if (settings.embedDescription) legacy.setDescription(applyPlaceholders(settings.embedDescription, guild, channel, extra).slice(0, 4096));
      payload.embeds = [legacy];
    } else if (settings.message) {
      payload.content = applyPlaceholders(settings.message, guild, channel, extra).slice(0, 1900);
    } else {
      const defaultEmbed = new EmbedBuilder().setColor(BIXIE_COLORS.brand)
        .setTitle("¡Nuevo nivel desbloqueado!")
        .setDescription(applyPlaceholders("{member} llegó al nivel **{level}** en **{server}**. ¡Sigue así!", guild, channel, extra) + " ✨")
        .setFooter(buildBixieFooterPayload("Bixie · Experiencia del servidor", "experience"));
      payload.embeds = [defaultEmbed];
    }
    await channel.send(payload).catch(() => {});
  }
}
export async function handleInteractionRoleReaction(reaction,user,add) {
  if(!user || user.bot) return false;
  if(reaction.partial) {
    const fetched=await reaction.fetch().catch(error=>{
      console.warn("[BIXIE][REACTION-ROLES] No se pudo recuperar una reacción parcial:",error.message);
      return null;
    });
    if(!fetched) return false;
  }
  const message=reaction.message;
  if(!message?.guild || !message.id || !message.channelId) return false;
  const rules=config.interactionRoles?.[message.guild.id]||[];
  if(!rules.length) return false;
  const emojiId=reaction.emoji?.id||null;
  const emojiName=reaction.emoji?.name||null;
  const emojiText=reaction.emoji?.toString?.()||"";
  const normalize=value=>String(value||"").trim().replace(/^<a?:[A-Za-z0-9_]+:(\d+)>$/,"$1");
  const candidates=new Set([normalize(emojiId),normalize(emojiName),normalize(emojiText)].filter(Boolean));
  const rule=rules.find(item=>
    item.messageId===message.id &&
    item.channelId===message.channelId &&
    candidates.has(normalize(item.emoji))
  );
  if(!rule) return false;
  const [member,role,botMember]=await Promise.all([
    message.guild.members.fetch(user.id).catch(()=>null),
    message.guild.roles.fetch(rule.roleId).catch(()=>null),
    message.guild.members.fetchMe().catch(()=>null)
  ]);
  if(!member || !role || role.managed || role.id===message.guild.id || !botMember ||
     !botMember.permissions.has(PermissionFlagsBits.ManageRoles) ||
     role.position>=botMember.roles.highest.position) {
    console.warn("[BIXIE][REACTION-ROLES] Regla omitida por miembro, rol, permisos o jerarquía inválidos.",{guildId:message.guild.id,messageId:message.id,roleId:rule.roleId});
    return false;
  }
  try {
    if(add) {
      if(!member.roles.cache.has(role.id)) await member.roles.add(role,"Rol asignado por reacción de Bixie");
    } else if(member.roles.cache.has(role.id)) {
      await member.roles.remove(role,"Rol retirado por reacción de Bixie");
    }
    return true;
  } catch(error) {
    console.error("[BIXIE][REACTION-ROLES] Discord rechazó el cambio de rol:",error);
    return false;
  }
}
