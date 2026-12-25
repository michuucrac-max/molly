import fs from "node:fs";
import path from "node:path";
import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelSelectMenuBuilder,
  ChannelType, EmbedBuilder, ModalBuilder, PermissionFlagsBits,
  SlashCommandBuilder, TextInputBuilder, TextInputStyle
} from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { BIXIE_COLORS, buildBixieFooterPayload } from "./bixiePresentation.js";

const STORAGE_KEY = "temporary-voice-rooms.json";
const LOCAL_FILE = path.resolve("./temporary-voice-rooms.json");
const DEFAULT_CONFIG = Object.freeze({
  enabled: false, creatorChannelId: "", nameTemplate: "Sala de {user}", userLimit: 0, rooms: []
});

function readLocalStore() {
  try {
    const parsed = JSON.parse(fs.readFileSync(LOCAL_FILE, "utf8"));
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
  } catch {}
  return { guilds: {} };
}

const store = (isDatabaseReady()
  ? await getStoredJson(STORAGE_KEY, null).catch(() => null)
  : null) || readLocalStore();
store.guilds ||= {};
let storageInitialized = false;
const pendingRoomCreations = new Map();
const pendingRoomCleanups = new Map();

export const temporaryVoiceSlashCommands = [
  new SlashCommandBuilder()
    .setName("voice-rooms")
    .setDescription("Abre el dashboard para configurar un canal generador y administrar salas de voz temporales.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .toJSON()
];

function clampUserLimit(value) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) return 0;
  return Math.max(0, Math.min(99, parsed));
}

function normalizeRoomRecord(value) {
  if (!value || typeof value !== "object") return null;
  const channelId = String(value.channelId || "");
  const ownerId = String(value.ownerId || "");
  const creatorChannelId = String(value.creatorChannelId || "");
  if (!/^[0-9]{17,20}$/.test(channelId) ||
      !/^[0-9]{17,20}$/.test(ownerId) ||
      !/^[0-9]{17,20}$/.test(creatorChannelId)) return null;
  return { channelId, ownerId, creatorChannelId, createdAt: Number(value.createdAt) || Date.now() };
}

function normalizeConfig(value = {}) {
  const rooms = Array.isArray(value.rooms)
    ? value.rooms.map(normalizeRoomRecord).filter(Boolean).slice(-500)
    : [];
  return {
    enabled: value.enabled === true,
    creatorChannelId: /^[0-9]{17,20}$/.test(String(value.creatorChannelId || "")) ? String(value.creatorChannelId) : "",
    nameTemplate: String(value.nameTemplate || DEFAULT_CONFIG.nameTemplate).trim().slice(0, 100) || DEFAULT_CONFIG.nameTemplate,
    userLimit: clampUserLimit(value.userLimit),
    rooms
  };
}

function guildConfig(guildId) {
  const id = String(guildId);
  store.guilds[id] ||= { ...DEFAULT_CONFIG };
  store.guilds[id] = normalizeConfig(store.guilds[id]);
  return store.guilds[id];
}

async function ensureStorage() {
  if (storageInitialized) return;
  if (isDatabaseReady()) {
    const persisted = await getStoredJson(STORAGE_KEY, null).catch(error => {
      console.warn("[BIXIE][TEMP-VOICE] No se pudo leer la configuración principal:", error.message);
      return null;
    });
    if (persisted && typeof persisted === "object" && !Array.isArray(persisted) &&
        persisted.guilds && typeof persisted.guilds === "object") {
      store.guilds = { ...store.guilds, ...structuredClone(persisted.guilds) };
    }
  }
  store.guilds ||= {};
  storageInitialized = true;
}

async function saveStorage() {
  const snapshot = structuredClone(store);
  const temporaryFile = LOCAL_FILE + ".tmp";
  fs.writeFileSync(temporaryFile, JSON.stringify(snapshot, null, 2));
  fs.renameSync(temporaryFile, LOCAL_FILE);
  if (isDatabaseReady()) await setStoredJson(STORAGE_KEY, snapshot);
}

function roomRecordFor(channelId) {
  const target = String(channelId || "");
  for (const guildId of Object.keys(store.guilds)) {
    const config = guildConfig(guildId);
    const record = config.rooms.find(item => item.channelId === target);
    if (record) return { guildId, config, record };
  }
  return null;
}

export function isManagedTemporaryVoiceChannel(channel, knownRoomIds = []) {
  return Boolean(channel?.type === ChannelType.GuildVoice &&
    new Set([...knownRoomIds].map(String)).has(String(channel.id)));
}

export function formatTemporaryVoiceChannelName(template, displayName) {
  const safeUser = String(displayName || "Miembro")
    .replaceAll(String.fromCharCode(10), " ")
    .replaceAll(String.fromCharCode(13), " ")
    .replaceAll(String.fromCharCode(9), " ")
    .split(/\s+/).filter(Boolean).join(" ").slice(0, 80) || "Miembro";
  const rendered = String(template || DEFAULT_CONFIG.nameTemplate)
    .replace(/\{user\}/gi, safeUser)
    .replaceAll("/", " ")
    .replaceAll("\\", " ")
    .replaceAll("#", " ")
    .replaceAll("@", " ")
    .replaceAll(":", " ")
    .replaceAll(String.fromCharCode(10), " ")
    .replaceAll(String.fromCharCode(13), " ")
    .split(/\s+/).filter(Boolean).join(" ")
    .slice(0, 100);
  return rendered || "Sala temporal";
}

function canManageGuild(interaction) {
  return Boolean(interaction.guild &&
    (interaction.guild.ownerId === interaction.user?.id ||
      interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ||
      interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)));
}

function panelEmbed(guild) {
  const config = guildConfig(guild.id);
  const creator = config.creatorChannelId ? guild.channels.cache.get(config.creatorChannelId) : null;
  const enabled = config.enabled && Boolean(creator);
  return new EmbedBuilder()
    .setColor(BIXIE_COLORS.brand)
    .setTitle("Bixie · Salas de voz temporales")
    .setDescription([
      "Configura un canal generador. Cuando un miembro entre, Bixie creará una sala nueva en la misma categoría y lo moverá allí.",
      "La sala se eliminará automáticamente cuando se quede sin miembros; si alguien más permanece dentro, seguirá disponible hasta que salga la última persona.",
      "",
      "**Estado:** " + (enabled ? "Activado" : "Desactivado"),
      "**Canal generador:** " + (creator ? "<#" + creator.id + ">" : "Sin configurar"),
      "**Formato del nombre:** " + config.nameTemplate,
      "**Límite de usuarios:** " + (config.userLimit ? String(config.userLimit) : "Sin límite"),
      "**Salas temporales registradas:** " + config.rooms.length,
      "",
      "Coloca el canal generador dentro de la categoría donde quieras que aparezcan las salas. Bixie copiará sus permisos de acceso para las salas nuevas."
    ].join("\n"))
    .setFooter(buildBixieFooterPayload("Bixie · Dashboard de servidor", "server"));
}

function panelRows(userId, config) {
  const creatorRow = new ActionRowBuilder().addComponents(
    new ChannelSelectMenuBuilder()
      .setCustomId("bixie_tempvoice:" + userId + ":creator")
      .setPlaceholder("Selecciona el canal generador")
      .setChannelTypes(ChannelType.GuildVoice)
  );
  const actionRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("bixie_tempvoice:" + userId + ":toggle")
      .setLabel(config.enabled ? "Desactivar creador" : "Activar creador")
      .setStyle(config.enabled ? ButtonStyle.Danger : ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId("bixie_tempvoice:" + userId + ":settings")
      .setLabel("Nombre y límite")
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId("bixie_tempvoice:" + userId + ":clear")
      .setLabel("Quitar canal")
      .setStyle(ButtonStyle.Secondary)
  );
  return [creatorRow, actionRow];
}

function panelPayload(guild, userId) {
  return { embeds: [panelEmbed(guild)], components: panelRows(userId, guildConfig(guild.id)) };
}

function settingsModal(userId, config) {
  const modal = new ModalBuilder()
    .setCustomId("bixie_tempvoice:" + userId + ":settings_modal")
    .setTitle("Ajustes de salas temporales");
  modal.addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder()
        .setCustomId("name_template")
        .setLabel("Nombre de la sala; usa {user}")
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMaxLength(100)
        .setValue(config.nameTemplate)
        .setPlaceholder("Sala de {user}")
    ),
    new ActionRowBuilder().addComponents(
      new TextInputBuilder()
        .setCustomId("user_limit")
        .setLabel("Límite de usuarios (0 = sin límite)")
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMinLength(1)
        .setMaxLength(2)
        .setValue(String(config.userLimit))
        .setPlaceholder("0")
    )
  );
  return modal;
}

async function validateCreatorChannel(guild, channelId) {
  const creator = await guild.channels.fetch(String(channelId)).catch(() => null);
  if (!creator || creator.guildId !== guild.id || creator.type !== ChannelType.GuildVoice) {
    return { ok: false, message: "Selecciona un canal de voz válido del servidor." };
  }
  const bot = guild.members.me || await guild.members.fetchMe().catch(() => null);
  if (!bot?.permissions.has(PermissionFlagsBits.ManageChannels) ||
      !bot.permissions.has(PermissionFlagsBits.MoveMembers)) {
    return { ok: false, message: "Bixie necesita los permisos Gestionar canales y Mover miembros para crear y asignar salas temporales." };
  }
  const permissions = creator.permissionsFor(bot);
  if (!permissions?.has(PermissionFlagsBits.ViewChannel) ||
      !permissions?.has(PermissionFlagsBits.Connect)) {
    return { ok: false, message: "Bixie necesita Ver canal y Conectar en el canal generador." };
  }
  return { ok: true, creator };
}

async function deleteTemporaryRoomIfEmpty(channel) {
  const found = roomRecordFor(channel?.id);
  if (!found || channel.type !== ChannelType.GuildVoice) return false;
  const channelId = String(channel.id);
  if (pendingRoomCleanups.has(channelId)) return pendingRoomCleanups.get(channelId);
  const cleanup = (async () => {
    await new Promise(resolve => setTimeout(resolve, 900));
    const fresh = await channel.guild.channels.fetch(channelId).catch(() => null);
    if (!fresh) {
      found.config.rooms = found.config.rooms.filter(item => item.channelId !== channelId);
      await saveStorage();
      return true;
    }
    if (fresh.type !== ChannelType.GuildVoice || fresh.members.size > 0) return false;
    try {
      await fresh.delete("Bixie: sala temporal vacía");
    } catch (error) {
      if (error?.code !== 10003) {
        console.warn("[BIXIE][TEMP-VOICE] No se pudo eliminar una sala vacía:", error.message);
        return false;
      }
    }
    found.config.rooms = found.config.rooms.filter(item => item.channelId !== channelId);
    await saveStorage();
    return true;
  })().finally(() => pendingRoomCleanups.delete(channelId));
  pendingRoomCleanups.set(channelId, cleanup);
  return cleanup;
}

async function createOrReuseTemporaryRoom(member, creator) {
  const guild = member.guild;
  const config = guildConfig(guild.id);
  const lockKey = guild.id + ":" + member.id;
  if (pendingRoomCreations.has(lockKey)) return pendingRoomCreations.get(lockKey);
  const creation = (async () => {
    if (!config.enabled || config.creatorChannelId !== creator.id ||
        member.voice?.channelId !== creator.id) return false;

    const ownedRecord = config.rooms.find(item => item.ownerId === member.id);
    const ownedRoom = ownedRecord
      ? await guild.channels.fetch(ownedRecord.channelId).catch(() => null)
      : null;
    if (ownedRoom?.type === ChannelType.GuildVoice && ownedRoom.members.size > 0) {
      await member.voice.setChannel(ownedRoom, "Reutilizar la sala temporal activa del miembro");
      return true;
    }
    if (ownedRecord) {
      config.rooms = config.rooms.filter(item => item.channelId !== ownedRecord.channelId);
      await saveStorage();
    }

    const permissionCheck = await validateCreatorChannel(guild, creator.id);
    if (!permissionCheck.ok) {
      console.warn("[BIXIE][TEMP-VOICE] No se pudo crear una sala en " + guild.id + ": " + permissionCheck.message);
      return false;
    }

    const name = formatTemporaryVoiceChannelName(config.nameTemplate, member.displayName || member.user.username);
    const permissionOverwrites = creator.permissionOverwrites.cache.map(overwrite => ({
      id: overwrite.id,
      allow: overwrite.allow.bitfield,
      deny: overwrite.deny.bitfield,
      type: overwrite.type
    }));
    const room = await guild.channels.create({
      name,
      type: ChannelType.GuildVoice,
      parent: creator.parentId || undefined,
      userLimit: config.userLimit,
      permissionOverwrites,
      reason: "Bixie: sala temporal creada al entrar al canal generador"
    });

    try {
      if (member.voice?.channelId !== creator.id) {
        await room.delete("Bixie: el miembro salió del canal generador antes de ser movido").catch(() => {});
        return false;
      }
      config.rooms.push({
        channelId: room.id,
        ownerId: member.id,
        creatorChannelId: creator.id,
        createdAt: Date.now()
      });
      await saveStorage();
      await member.voice.setChannel(room, "Bixie: asignar sala de voz temporal");
      return true;
    } catch (error) {
      config.rooms = config.rooms.filter(item => item.channelId !== room.id);
      await saveStorage().catch(() => {});
      await room.delete("Bixie: no se pudo completar la creación de la sala temporal").catch(() => {});
      throw error;
    }
  })().catch(error => {
    console.error("[BIXIE][TEMP-VOICE] Error creando una sala temporal:", {
      guildId: guild.id,
      memberId: member.id,
      error: error?.message || String(error)
    });
    return false;
  }).finally(() => pendingRoomCreations.delete(lockKey));
  pendingRoomCreations.set(lockKey, creation);
  return creation;
}

export async function handleTemporaryVoiceStateUpdate(oldState, newState) {
  const previous = oldState?.channel;
  const current = newState?.channel;
  if (previous?.id && previous.id !== current?.id && roomRecordFor(previous.id)) {
    void deleteTemporaryRoomIfEmpty(previous).catch(error =>
      console.warn("[BIXIE][TEMP-VOICE] Error revisando una sala vacía:", error.message)
    );
  }
  if (!current || current.id === previous?.id || newState.member?.user?.bot) return false;
  await ensureStorage();
  const config = guildConfig(current.guild.id);
  if (!config.enabled || config.creatorChannelId !== current.id) return false;
  const member = newState.member || await newState.guild.members.fetch(newState.id).catch(() => null);
  if (!member) return false;
  return createOrReuseTemporaryRoom(member, current);
}

async function cleanupEmptyTemporaryRooms(client) {
  for (const guild of client.guilds.cache.values()) {
    const config = guildConfig(guild.id);
    const retained = [];
    for (const record of config.rooms) {
      const channel = await guild.channels.fetch(record.channelId).catch(() => null);
      if (!channel || channel.type !== ChannelType.GuildVoice) continue;
      if (channel.members.size === 0) {
        try {
          await channel.delete("Bixie: limpieza de sala temporal vacía al iniciar");
        } catch (error) {
          if (error?.code !== 10003) {
            console.warn("[BIXIE][TEMP-VOICE] No se pudo limpiar una sala al iniciar:", error.message);
            retained.push(record);
          }
        }
      } else {
        retained.push(record);
      }
    }
    config.rooms = retained;
  }
  await saveStorage();
}

export async function initializeTemporaryVoiceStorage(client = null) {
  await ensureStorage();
  for (const guildId of Object.keys(store.guilds)) guildConfig(guildId);
  if (client) await cleanupEmptyTemporaryRooms(client);
  return true;
}

export async function openTemporaryVoiceDashboard(interaction, update = false) {
  if (!interaction.guild || !canManageGuild(interaction)) {
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({ content: "Necesitas Gestionar servidor para configurar las salas de voz temporales.", ephemeral: true });
    }
    return false;
  }
  await ensureStorage();
  const payload = panelPayload(interaction.guild, interaction.user.id);
  if (update) await interaction.update(payload);
  else await interaction.reply({ ...payload, ephemeral: true });
  return true;
}

export async function handleTemporaryVoiceSlash(interaction) {
  if (!interaction.isChatInputCommand?.() || interaction.commandName !== "voice-rooms") return false;
  if (!interaction.guild) {
    await interaction.reply({ content: "Este dashboard solo está disponible dentro de un servidor.", ephemeral: true });
    return true;
  }
  await openTemporaryVoiceDashboard(interaction);
  return true;
}

export async function handleTemporaryVoiceInteraction(interaction) {
  const componentId = String(interaction.customId || "");
  if (interaction.isStringSelectMenu?.() &&
      componentId === "molly_dash_server_action" &&
      interaction.values?.[0] === "temporary_voice") {
    await openTemporaryVoiceDashboard(interaction, true);
    return true;
  }
  if (!componentId.startsWith("bixie_tempvoice:")) return false;
  const [, ownerId, action] = componentId.split(":");
  if (!interaction.guild || !canManageGuild(interaction)) {
    await interaction.reply({ content: "Necesitas Gestionar servidor para configurar las salas temporales.", ephemeral: true });
    return true;
  }
  if (String(interaction.user.id) !== String(ownerId)) {
    await interaction.reply({ content: "Solo quien abrió este dashboard puede modificarlo.", ephemeral: true });
    return true;
  }
  await ensureStorage();
  const config = guildConfig(interaction.guild.id);

  if (interaction.isChannelSelectMenu?.() && action === "creator") {
    const channelId = interaction.values?.[0];
    const checked = await validateCreatorChannel(interaction.guild, channelId);
    if (!checked.ok) {
      await interaction.reply({ content: checked.message, ephemeral: true });
      return true;
    }
    config.creatorChannelId = checked.creator.id;
    await saveStorage();
    await interaction.update(panelPayload(interaction.guild, interaction.user.id));
    return true;
  }

  if (interaction.isButton?.() && action === "toggle") {
    if (!config.enabled) {
      if (!config.creatorChannelId) {
        await interaction.reply({ content: "Primero selecciona el canal generador.", ephemeral: true });
        return true;
      }
      const checked = await validateCreatorChannel(interaction.guild, config.creatorChannelId);
      if (!checked.ok) {
        await interaction.reply({ content: checked.message, ephemeral: true });
        return true;
      }
    }
    config.enabled = !config.enabled;
    await saveStorage();
    await interaction.update(panelPayload(interaction.guild, interaction.user.id));
    return true;
  }

  if (interaction.isButton?.() && action === "settings") {
    await interaction.showModal(settingsModal(interaction.user.id, config));
    return true;
  }

  if (interaction.isButton?.() && action === "clear") {
    config.enabled = false;
    config.creatorChannelId = "";
    await saveStorage();
    await interaction.update(panelPayload(interaction.guild, interaction.user.id));
    await interaction.followUp({
      content: "Canal generador retirado. Las salas que ya existen se eliminarán cuando queden vacías.",
      ephemeral: true
    }).catch(() => {});
    return true;
  }

  if (interaction.isModalSubmit?.() && action === "settings_modal") {
    const template = String(interaction.fields.getTextInputValue("name_template") || "").trim();
    const rawLimit = String(interaction.fields.getTextInputValue("user_limit") || "").trim();
    const limit = Number(rawLimit);
    if (!template || template.length > 100 || !Number.isInteger(limit) || limit < 0 || limit > 99) {
      await interaction.reply({ content: "El nombre debe tener hasta 100 caracteres y el límite debe ser un entero entre 0 y 99. Usa 0 para no limitar la sala.", ephemeral: true });
      return true;
    }
    config.nameTemplate = template;
    config.userLimit = limit;
    await saveStorage();
    await interaction.update(panelPayload(interaction.guild, interaction.user.id));
    return true;
  }
  return false;
}
