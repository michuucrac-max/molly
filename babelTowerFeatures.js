import fs from "node:fs";
import path from "node:path";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  EmbedBuilder,
  ModalBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
  TextInputBuilder,
  TextInputStyle
} from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { BIXIE_COLORS, buildBixieFooterPayload } from "./bixiePresentation.js";

const STORAGE_KEY = "babel-tower.json";
const LOCAL_FILE = path.resolve("./.molly-data/babel-tower.json");
const GLOBAL_COOLDOWN_MS = 60 * 60 * 1000;
const MAX_STORED_BLOCKS = 10000;
const VISIBLE_BLOCKS = 9;
let clientRef = null;
let initialized = false;
let writeQueue = Promise.resolve();

function normalizeSnowflake(value) {
  const id = String(value || "");
  return /^[0-9]{17,20}$/.test(id) ? id : "";
}

function normalizeState(value = {}) {
  const blocks = Array.isArray(value.blocks)
    ? value.blocks.filter(item => item && Number.isSafeInteger(Number(item.number)) &&
        normalizeSnowflake(item.userId) && typeof item.message === "string")
      .slice(-MAX_STORED_BLOCKS)
      .map(item => ({
        number: Number(item.number),
        userId: normalizeSnowflake(item.userId),
        username: String(item.username || "Usuario").slice(0, 80),
        message: String(item.message).slice(0, 180),
        createdAt: Number(item.createdAt) || Date.now()
      }))
    : [];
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
    console.warn("[BIXIE][BABEL] No se pudo actualizar la copia local; el documento global quedó guardado en PostgreSQL:", error.message);
  }
}

function enqueueWrite(operation) {
  const task = writeQueue.then(operation, operation);
  writeQueue = task.catch(() => {});
  return task;
}

export const babelTowerSlashCommands = [
  new SlashCommandBuilder()
    .setName("babel")
    .setDescription("Publica la Torre de Babel global para que todos aporten bloques.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .toJSON()
];

function towerEmbed({ pendingBlock = null, animationStep = 0 } = {}) {
  const visibleBlocks = pendingBlock ? state.blocks.slice(0, -1) : state.blocks;
  const latest = visibleBlocks.slice(-VISIBLE_BLOCKS);
  const lines = [];
  if (!latest.length) {
    lines.push("                 🧱");
    lines.push("              ╭───────╮");
    lines.push("              │  Tu   │");
    lines.push("              │ primer│");
    lines.push("              │ bloque│");
    lines.push("              ╰───────╯");
    lines.push("");
    lines.push("La torre está esperando su primer mensaje.");
  } else {
    for (const block of [...latest].reverse()) {
      lines.push("╭─ 🧱 #" + block.number + " · " + block.username + " ─╮");
      lines.push("│ " + block.message.replace(/\s+/g, " ").slice(0, 180));
      lines.push("╰────────────────────────╯");
    }
  }
  if (pendingBlock) {
    const animation = animationStep === 0
      ? ["              ✨", "              ⬇️", "              🧱"]
      : ["              ✨", "          ╭───────╮", "          │  🧱  │", "          ╰───────╯"];
    lines.unshift(
      "╭────────── Un bloque está llegando ──────────╮",
      "│ " + pendingBlock.message.slice(0, 140),
      "╰─────────────────────────────────────────────╯",
      ...animation
    );
  }
  const shownFrom = latest.length ? latest[0].number : 0;
  const summary = [
    "**Altura global:** " + state.totalBlocks.toLocaleString("es-CO") + " bloques",
    "**Aportaciones recientes:** " + latest.length + (state.totalBlocks > latest.length ? " de " + state.totalBlocks.toLocaleString("es-CO") : ""),
    "",
    "```text",
    lines.join("\n").slice(0, 3000),
    "```",
    "",
    pendingBlock
      ? "✨ Un nuevo bloque está encajando en la torre..."
      : "Cada mensaje suma un bloque. La torre crece con las palabras de toda la comunidad.",
    "⏳ Cada persona puede añadir un bloque cada hora, en toda Bixie."
  ].join("\n");
  return new EmbedBuilder()
    .setColor(BIXIE_COLORS.brand)
    .setTitle("🗼 Torre de Babel")
    .setDescription(summary.slice(0, 4096))
    .setFooter(buildBixieFooterPayload(
      "Bixie · Construcción global · Bloques " + (shownFrom ? "#" + shownFrom + "–#" + state.totalBlocks : "0"),
      "community"
    ));
}

function panelComponents() {
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("bixie_babel:add")
        .setLabel("Añadir mi bloque")
        .setEmoji("🧱")
        .setStyle(ButtonStyle.Primary)
    )
  ];
}

function createBlockModal(messageId) {
  const modal = new ModalBuilder()
    .setCustomId("bixie_babel:submit:" + messageId)
    .setTitle("Añadir un bloque a la torre");
  modal.addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder()
        .setCustomId("block_message")
        .setLabel("¿Qué mensaje dejarás en la torre?")
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true)
        .setMinLength(1)
        .setMaxLength(180)
        .setPlaceholder("Escribe algo que quieras compartir con la comunidad...")
    )
  );
  return modal;
}

export function getBabelTowerCooldownRemaining(lastAt, now = Date.now()) {
  const timestamp = Number(lastAt) || 0;
  return timestamp > 0 ? Math.max(0, GLOBAL_COOLDOWN_MS - (now - timestamp)) : 0;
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

async function retirePanel(guild, panel) {
  const channel = await guild.channels.fetch(panel.channelId).catch(() => null);
  const message = await channel?.messages?.fetch(panel.messageId).catch(() => null);
  if (!message) return;
  const retired = new EmbedBuilder()
    .setColor(BIXIE_COLORS.brand)
    .setTitle("🗼 Torre de Babel · Panel reemplazado")
    .setDescription("Este panel dejó de estar activo. Usa el panel más reciente de este servidor para aportar a la torre global.");
  await message.edit({ embeds: [retired], components: [] }).catch(() => {});
}

async function publishTowerPanel(interaction) {
  if (!interaction.guild ||
      !(interaction.guild.ownerId === interaction.user.id ||
        interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild) ||
        interaction.memberPermissions?.has(PermissionFlagsBits.Administrator))) {
    await interaction.reply({
      content: "Necesitas Gestionar servidor para publicar la Torre de Babel.",
      ephemeral: true
    });
    return true;
  }
  const channel = interaction.channel;
  if (!channel || ![ChannelType.GuildText, ChannelType.GuildAnnouncement].includes(channel.type)) {
    await interaction.reply({ content: "Publica la Torre de Babel desde un canal de texto.", ephemeral: true });
    return true;
  }
  const bot = interaction.guild.members.me || await interaction.guild.members.fetchMe().catch(() => null);
  const permissions = bot ? channel.permissionsFor(bot) : null;
  if (!permissions?.has(PermissionFlagsBits.ViewChannel) ||
      !permissions?.has(PermissionFlagsBits.SendMessages) ||
      !permissions?.has(PermissionFlagsBits.EmbedLinks)) {
    await interaction.reply({
      content: "Bixie necesita Ver canal, Enviar mensajes e Insertar enlaces en el canal elegido.",
      ephemeral: true
    });
    return true;
  }

  await interaction.deferReply({ ephemeral: true });
  const previous = state.panels[interaction.guild.id];
  if (previous) await retirePanel(interaction.guild, previous);
  let message;
  try {
    message = await channel.send({
      embeds: [towerEmbed()],
      components: panelComponents(),
      allowedMentions: { parse: [] }
    });
  } catch (error) {
    console.error("[BIXIE][BABEL] No se pudo publicar el panel:", error);
    await interaction.editReply("No pude publicar la torre. Revisa los permisos de Bixie en ese canal.");
    return true;
  }
  state.panels[interaction.guild.id] = { channelId: channel.id, messageId: message.id };
  try {
    await saveState();
  } catch (error) {
    delete state.panels[interaction.guild.id];
    await message.edit({ components: [] }).catch(() => {});
    console.error("[BIXIE][BABEL] No se pudo guardar el panel:", error);
    await interaction.editReply("El panel se publicó, pero no pude guardar su registro. Vuelve a intentarlo.");
    return true;
  }
  await interaction.editReply(
    "La Torre de Babel ya está publicada en " + channel + ". Los miembros podrán aportar desde el botón; cada bloque se comparte con los paneles activos de todos los servidores."
  );
  return true;
}

async function updateRegisteredPanels(pendingBlock = null) {
  if (!clientRef) return { updated: 0, failed: 0 };
  const entries = Object.entries(state.panels);
  let updated = 0;
  let failed = 0;
  let pruned = false;

  const updateFrame = async payload => {
    await Promise.all(entries.map(async ([guildId, panel]) => {
      let guild = clientRef.guilds.cache.get(guildId);
      if (!guild) guild = await clientRef.guilds.fetch(guildId).catch(() => null);
      const channel = await guild?.channels.fetch(panel.channelId).catch(() => null);
      const message = await channel?.messages?.fetch(panel.messageId).catch(() => null);
      if (!message) {
        delete state.panels[guildId];
        pruned = true;
        return;
      }
      try {
        await message.edit({
          embeds: [towerEmbed(payload)],
          components: panelComponents(),
          allowedMentions: { parse: [] }
        });
        updated++;
      } catch (error) {
        failed++;
        console.warn("[BIXIE][BABEL] No se pudo actualizar el panel " + guildId + ":", error.message);
      }
    }));
  };

  if (pendingBlock) {
    await updateFrame({ pendingBlock, animationStep: 0 });
    await new Promise(resolve => setTimeout(resolve, 280));
    await updateFrame({ pendingBlock, animationStep: 1 });
    await new Promise(resolve => setTimeout(resolve, 280));
  }
  await updateFrame();
  if (pruned) await saveState().catch(error =>
    console.warn("[BIXIE][BABEL] No se pudieron limpiar paneles antiguos:", error.message)
  );
  return { updated, failed };
}

async function addGlobalBlock(interaction, message) {
  return enqueueWrite(async () => {
    const userId = interaction.user.id;
    const now = Date.now();
    const lastAt = Number(state.cooldowns[userId]) || 0;
    const remaining = getBabelTowerCooldownRemaining(lastAt, now);
    if (remaining > 0) {
      return { ok: false, remainingMs: remaining };
    }

    const previousState = structuredClone(state);
    const block = {
      number: state.nextNumber,
      userId,
      username: String(interaction.member?.displayName || interaction.user.globalName || interaction.user.username || "Usuario")
        .replace(/\s+/g, " ").replace(/@everyone/gi, "everyone").replace(/@here/gi, "here").slice(0, 80),
      message,
      createdAt: now
    };
    state.totalBlocks++;
    state.nextNumber++;
    state.blocks.push(block);
    if (state.blocks.length > MAX_STORED_BLOCKS) state.blocks.splice(0, state.blocks.length - MAX_STORED_BLOCKS);
    state.cooldowns[userId] = now;
    for (const [id, timestamp] of Object.entries(state.cooldowns)) {
      if (now - Number(timestamp) > 30 * 24 * 60 * 60 * 1000) delete state.cooldowns[id];
    }
    try {
      await saveState();
    } catch (error) {
      state = previousState;
      throw error;
    }
    const sync = await updateRegisteredPanels(block);
    return { ok: true, block, sync };
  });
}

export async function initializeBabelTowerStorage(client = null) {
  clientRef = client || clientRef;
  if (initialized) return true;
  if (isDatabaseReady()) {
    const stored = await getStoredJson(STORAGE_KEY, null).catch(error => {
      console.warn("[BIXIE][BABEL] No se pudo leer el documento global:", error.message);
      return null;
    });
    if (stored && typeof stored === "object" && !Array.isArray(stored)) {
      state = normalizeState(stored);
    }
  }
  initialized = true;
  return true;
}

export async function handleBabelTowerSlash(interaction) {
  if (!interaction.isChatInputCommand?.() || interaction.commandName !== "babel") return false;
  return publishTowerPanel(interaction);
}

export async function handleBabelTowerInteraction(interaction) {
  const customId = String(interaction.customId || "");
  if (interaction.isButton?.() && customId === "bixie_babel:add") {
    if (!interaction.guild || interaction.user?.bot) {
      await interaction.reply({ content: "Solo los miembros pueden aportar bloques a la torre.", ephemeral: true });
      return true;
    }
    const panel = state.panels[interaction.guild.id];
    if (!panel || String(interaction.message?.id || "") !== panel.messageId ||
        String(interaction.channelId || "") !== panel.channelId) {
      await interaction.reply({ content: "Este panel ya no está activo. Pide a la administración que publique la torre de nuevo.", ephemeral: true });
      return true;
    }
    await interaction.showModal(createBlockModal(panel.messageId));
    return true;
  }

  const match = customId.match(/^bixie_babel:submit:([0-9]{17,20})$/);
  if (!interaction.isModalSubmit?.() || !match) return false;
  if (!interaction.guild || interaction.user?.bot) {
    await interaction.reply({ content: "Solo los miembros de un servidor pueden aportar a la torre.", ephemeral: true });
    return true;
  }
  const panel = state.panels[interaction.guild.id];
  if (!panel || match[1] !== panel.messageId) {
    await interaction.reply({ content: "El panel desde el que empezaste ya no está activo. Abre el panel actual y vuelve a intentarlo.", ephemeral: true });
    return true;
  }
  const message = normalizeBabelBlockMessage(interaction.fields.getTextInputValue("block_message"));
  if (!message) {
    await interaction.reply({ content: "El mensaje del bloque no puede estar vacío.", ephemeral: true });
    return true;
  }
  await interaction.deferReply({ ephemeral: true });
  try {
    const result = await addGlobalBlock(interaction, message);
    if (!result.ok) {
      await interaction.editReply(
        "Ya aportaste un bloque recientemente. Podrás añadir otro <t:" +
        Math.ceil((Date.now() + result.remainingMs) / 1000) + ":R>."
      );
      return true;
    }
    await interaction.editReply(
      "Tu bloque **#" + result.block.number + "** ya forma parte de la Torre de Babel. Los paneles activos de todos los servidores ya muestran el crecimiento."
    );
    console.info("[BIXIE][BABEL] Bloque global añadido:", result.block.number, "paneles actualizados:", result.sync.updated, "fallos:", result.sync.failed);
  } catch (error) {
    console.error("[BIXIE][BABEL] No se pudo añadir el bloque:", error);
    await interaction.editReply("No pude guardar tu bloque. No se ha añadido a la torre; inténtalo de nuevo.").catch(() => {});
  }
  return true;
}

export function getBabelTowerStatus() {
  return {
    totalBlocks: state.totalBlocks,
    latest: state.blocks.slice(-VISIBLE_BLOCKS).reverse().map(block => ({ ...block }))
  };
}
