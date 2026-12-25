import fs from "node:fs";
import path from "node:path";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  SlashCommandBuilder
} from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";

const STORAGE_KEY = "babel-tower.json";
const LOCAL_FILE = path.resolve("./.molly-data/babel-tower.json");
const GLOBAL_COOLDOWN_MS = 60 * 60 * 1000;
const MAX_STORED_BLOCKS = 10000;
const DEFAULT_STATUS_BLOCKS = 80;
let clientRef = null;
let initialized = false;
let writeQueue = Promise.resolve();
const updateListeners = new Set();

function normalizeSnowflake(value) {
  const id = String(value || "");
  return /^[0-9]{17,20}$/.test(id) ? id : "";
}

export function sortBabelTowerBlocks(blocks, newestFirst = false, limit = MAX_STORED_BLOCKS) {
  const safeLimit = Math.max(1, Math.min(MAX_STORED_BLOCKS, Math.floor(Number(limit) || MAX_STORED_BLOCKS)));
  const ordered = (Array.isArray(blocks) ? blocks : [])
    .slice()
    .sort((left, right) =>
      (Number(left?.number) || 0) - (Number(right?.number) || 0) ||
      (Number(left?.createdAt) || 0) - (Number(right?.createdAt) || 0)
    );
  const bounded = ordered.slice(-safeLimit);
  return newestFirst ? bounded.reverse() : bounded;
}

export function removeBabelTestBlock(blocks, blockNumber = 1) {
  const source = Array.isArray(blocks) ? blocks : [];
  const target = Number(blockNumber);
  const remaining = source.filter(block => Number(block?.number) !== target);
  return { blocks: remaining, removedCount: source.length - remaining.length };
}

function normalizeState(value = {}) {
  const normalizedBlocks = Array.isArray(value.blocks)
    ? value.blocks.filter(item => item && Number.isSafeInteger(Number(item.number)) &&
        normalizeSnowflake(item.userId) && typeof item.message === "string")
      .map(item => ({
        number: Number(item.number),
        userId: normalizeSnowflake(item.userId),
        username: String(item.username || "Usuario").slice(0, 80),
        message: String(item.message).slice(0, 180),
        createdAt: Number(item.createdAt) || Date.now()
      }))
    : [];
  const blocks = sortBabelTowerBlocks(normalizedBlocks);
  const cooldowns = {};
  if (value.cooldowns && typeof value.cooldowns === "object" && !Array.isArray(value.cooldowns)) {
    for (const [userId, timestamp] of Object.entries(value.cooldowns)) {
      const id = normalizeSnowflake(userId);
      const time = Number(timestamp);
      if (id && Number.isFinite(time) && time > 0) cooldowns[id] = time;
    }
  }
  const panels = {};
  if (value.panels && typeof value.panels === "object" && !Array.isArray(value.panels)) {
    for (const [guildId, panel] of Object.entries(value.panels)) {
      const guild = normalizeSnowflake(guildId);
      const channelId = normalizeSnowflake(panel?.channelId);
      const messageId = normalizeSnowflake(panel?.messageId);
      if (guild && channelId && messageId) panels[guild] = { channelId, messageId };
    }
  }
  const highestBlock = blocks.reduce((highest, item) => Math.max(highest, item.number), 0);
  return {
    totalBlocks: Math.max(highestBlock, Number(value.totalBlocks) || 0),
    nextNumber: Math.max(highestBlock + 1, Number(value.nextNumber) || 1),
    blocks,
    cooldowns,
    panels
  };
}

function readLocalState() {
  try {
    return normalizeState(JSON.parse(fs.readFileSync(LOCAL_FILE, "utf8")));
  } catch {
    return normalizeState();
  }
}

let state = readLocalState();

async function saveState() {
  const snapshot = structuredClone(state);
  const databaseReady = isDatabaseReady();
  if (databaseReady) await setStoredJson(STORAGE_KEY, snapshot);
  try {
    fs.mkdirSync(path.dirname(LOCAL_FILE), { recursive: true });
    const temporary = LOCAL_FILE + ".tmp";
    fs.writeFileSync(temporary, JSON.stringify(snapshot, null, 2));
    fs.renameSync(temporary, LOCAL_FILE);
  } catch (error) {
    if (!databaseReady) throw error;
    console.warn("[BIXIE][BABEL] No se pudo actualizar la copia local; el documento global quedó guardado:", error.message);
  }
}

function enqueueWrite(operation) {
  const task = writeQueue.then(operation, operation);
  writeQueue = task.catch(() => {});
  return task;
}

function publicBlock(block) {
  return {
    number: Number(block.number) || 0,
    username: String(block.username || "Usuario"),
    message: String(block.message || ""),
    createdAt: Number(block.createdAt) || 0
  };
}

function publishUpdate(block) {
  const payload = {
    totalBlocks: state.totalBlocks,
    block: publicBlock(block)
  };
  for (const listener of updateListeners) {
    try {
      listener(payload);
    } catch (error) {
      console.warn("[BIXIE][BABEL] Un suscriptor web no pudo recibir la actualización:", error.message);
    }
  }
}

export const babelTowerSlashCommands = [
  new SlashCommandBuilder()
    .setName("babel")
    .setDescription("Abre la Torre de Babel o añade un bloque con tu mensaje.")
    .addStringOption(option => option
      .setName("message")
      .setDescription("Mensaje personalizado para añadir como bloque (máximo 180 caracteres).")
      .setMaxLength(180)
      .setRequired(false))
    .toJSON()
];

export function getBabelTowerCooldownRemaining(lastAt, now = Date.now()) {
  const timestamp = Number(lastAt) || 0;
  return timestamp > 0 ? Math.max(0, GLOBAL_COOLDOWN_MS - (now - timestamp)) : 0;
}

export function getBabelTowerCooldownForUser(userId, now = Date.now()) {
  const id = normalizeSnowflake(userId);
  return id ? getBabelTowerCooldownRemaining(state.cooldowns[id], now) : 0;
}

export function normalizeBabelBlockMessage(value) {
  return String(value || "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/\r?\n/g, " ")
    .replace(/\s+/g, " ")
    .replace(/@everyone/gi, "everyone")
    .replace(/@here/gi, "here")
    .replace(/<@!?\d{17,20}>/g, "[usuario]")
    .replace(/<@&\d{17,20}>/g, "[rol]")
    .replace(/<#\d{17,20}>/g, "[canal]")
    .trim()
    .slice(0, 180);
}

export function getBabelTowerStatus(limit = DEFAULT_STATUS_BLOCKS) {
  const safeLimit = Math.max(1, Math.min(200, Math.floor(Number(limit) || DEFAULT_STATUS_BLOCKS)));
  return {
    totalBlocks: state.totalBlocks,
    latest: sortBabelTowerBlocks(state.blocks, true, safeLimit).map(publicBlock)
  };
}

export function subscribeBabelTowerUpdates(listener) {
  if (typeof listener !== "function") return () => {};
  updateListeners.add(listener);
  return () => updateListeners.delete(listener);
}

export async function addBabelTowerBlock({ userId, username, message, now = Date.now() } = {}) {
  return enqueueWrite(async () => {
    const id = normalizeSnowflake(userId);
    const cleanMessage = normalizeBabelBlockMessage(message);
    if (!id) return { ok: false, error: "invalid_user" };
    if (!cleanMessage) return { ok: false, error: "empty_message" };

    const timestamp = Number.isFinite(Number(now)) ? Number(now) : Date.now();
    const remainingMs = getBabelTowerCooldownForUser(id, timestamp);
    if (remainingMs > 0) return { ok: false, error: "cooldown", remainingMs };

    const previousState = structuredClone(state);
    const block = {
      number: state.nextNumber,
      userId: id,
      username: String(username || "Usuario")
        .replace(/[\u0000-\u001f\u007f]/g, " ")
        .replace(/\s+/g, " ")
        .replace(/@everyone/gi, "everyone")
        .replace(/@here/gi, "here")
        .trim()
        .slice(0, 80) || "Usuario",
      message: cleanMessage,
      createdAt: timestamp
    };
    state.totalBlocks++;
    state.nextNumber++;
    state.blocks.push(block);
    if (state.blocks.length > MAX_STORED_BLOCKS) state.blocks.splice(0, state.blocks.length - MAX_STORED_BLOCKS);
    state.cooldowns[id] = timestamp;
    for (const [oldId, lastAt] of Object.entries(state.cooldowns)) {
      if (timestamp - Number(lastAt) > 30 * 24 * 60 * 60 * 1000) delete state.cooldowns[oldId];
    }

    try {
      await saveState();
    } catch (error) {
      state = previousState;
      throw error;
    }

    publishUpdate(block);
    return { ok: true, block: publicBlock(block), totalBlocks: state.totalBlocks };
  });
}

async function retireLegacyPanels() {
  const panels = Object.entries(state.panels || {});
  if (!panels.length || !clientRef) return false;
  const baseUrl = String(process.env.PUBLIC_BASE_URL || "https://bixie.go.altare.global").replace(/\/+$/, "");
  for (const [guildId, panel] of panels) {
    const guild = clientRef.guilds.cache.get(guildId) || await clientRef.guilds.fetch(guildId).catch(() => null);
    const channel = await guild?.channels.fetch(panel.channelId).catch(() => null);
    const message = await channel?.messages?.fetch(panel.messageId).catch(() => null);
    if (!message) continue;
    await message.edit({
      content: "🗼 La Torre de Babel ahora vive en la web: " + baseUrl + "/babel",
      embeds: [],
      components: [],
      allowedMentions: { parse: [] }
    }).catch(error => console.warn("[BIXIE][BABEL] No se pudo retirar un panel antiguo:", error.message));
  }
  state.panels = {};
  await saveState();
  return true;
}

export async function initializeBabelTowerStorage(client = null) {
  clientRef = client || clientRef;
  if (initialized) return true;
  if (isDatabaseReady()) {
    const stored = await getStoredJson(STORAGE_KEY, null).catch(error => {
      console.warn("[BIXIE][BABEL] No se pudo leer el documento global:", error.message);
      return null;
    });
    if (stored && typeof stored === "object" && !Array.isArray(stored)) state = normalizeState(stored);
  }
  const testCleanup = removeBabelTestBlock(state.blocks, 1);
  if (testCleanup.removedCount > 0) {
    state.blocks = testCleanup.blocks;
    await saveState();
    console.info("[BIXIE][BABEL] Se retiró el bloque de prueba #1 sin alterar la numeración ni el contador global.");
  }
  initialized = true;
  await retireLegacyPanels().catch(error => {
    console.warn("[BIXIE][BABEL] No se pudieron retirar todos los paneles antiguos:", error.message);
  });
  return true;
}

export async function handleBabelTowerSlash(interaction) {
  if (!interaction.isChatInputCommand?.() || interaction.commandName !== "babel") return false;
  const baseUrl = String(process.env.PUBLIC_BASE_URL || "https://bixie.go.altare.global").replace(/\/+$/, "");
  const pageUrl = baseUrl + "/babel";
  const message = interaction.options.getString("message");

  if (!message) {
    await interaction.reply({
      content: "🗼 **La Torre de Babel** es una construcción global que crece con los mensajes de toda la comunidad. Puedes verla y añadir bloques desde la web, o usar /babel mensaje para aportar directamente desde Discord.",
      components: [new ActionRowBuilder().addComponents(
        new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel("Abrir la Torre de Babel").setEmoji("🗼").setURL(pageUrl)
      )],
      ephemeral: true
    });
    return true;
  }

  if (interaction.user?.bot) {
    await interaction.reply({ content: "Las cuentas de bot no pueden añadir bloques a la torre.", ephemeral: true });
    return true;
  }
  await interaction.deferReply({ ephemeral: true });
  try {
    const result = await addBabelTowerBlock({
      userId: interaction.user.id,
      username: interaction.member?.displayName || interaction.user.globalName || interaction.user.username,
      message
    });
    if (!result.ok && result.error === "cooldown") {
      await interaction.editReply("Ya aportaste un bloque. Podrás añadir otro <t:" +
        Math.ceil((Date.now() + result.remainingMs) / 1000) + ":R>.");
      return true;
    }
    if (!result.ok) {
      await interaction.editReply("No pude añadir ese bloque. Comprueba que el mensaje no esté vacío y tenga hasta 180 caracteres.");
      return true;
    }
    await interaction.editReply("✨ Tu bloque **#" + result.block.number +
      "** ya está en la Torre de Babel. La torre global se actualizó: " + pageUrl);
    console.info("[BIXIE][BABEL] Bloque global añadido desde Discord:", result.block.number);
  } catch (error) {
    console.error("[BIXIE][BABEL] No se pudo añadir el bloque desde Discord:", error);
    await interaction.editReply("No pude guardar tu bloque. No se ha añadido a la torre; inténtalo de nuevo.").catch(() => {});
  }
  return true;
}

export async function handleBabelTowerInteraction() {
  return false;
}
