import fs from "node:fs";
import path from "node:path";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelSelectMenuBuilder,
  ChannelType,
  EmbedBuilder,
  ModalBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle,
  UserSelectMenuBuilder
} from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { BIXIE_COLORS, buildBixieFooterPayload } from "./bixiePresentation.js";

const STORAGE_KEY = "temporary-voice-rooms.json";
const LOCAL_FILE = path.resolve("./temporary-voice-rooms.json");
const DEFAULT_CONFIG = Object.freeze({
  panelChannelId: "",
  panelMessageId: "",
  categoryId: "",
  rooms: []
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
const pendingRoomSetups = new Map();
const ROOM_SETUP_TTL_MS = 10 * 60 * 1000;

export const temporaryVoiceSlashCommands = [
  new SlashCommandBuilder()
    .setName("voice-rooms")
    .setDescription("Publica un panel en un canal de voz para crear salas temporales.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption(option => option
      .setName("channel")
      .setDescription("Canal de voz cuyo chat mostrará el panel público.")
      .addChannelTypes(ChannelType.GuildVoice)
      .setRequired(true))
    .addChannelOption(option => option
      .setName("category")
      .setDescription("Categoría opcional donde aparecerán las salas creadas por los miembros.")
      .addChannelTypes(ChannelType.GuildCategory)
      .setRequired(false))
    .toJSON()
];

function normalizeSnowflake(value) {
  const id = String(value || "");
  return /^[0-9]{17,20}$/.test(id) ? id : "";
}

export function isTemporaryVoicePanelChannel(channel) {
  return Boolean(channel?.type === ChannelType.GuildVoice);
}

export function normalizeTemporaryRoomLimit(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 99) return null;
  return parsed;
}

export function formatTemporaryVoiceChannelName(value) {
  const cleaned = String(value || "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/[\/\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/@everyone/gi, "everyone")
    .replace(/@here/gi, "here")
    .trim();
  return Array.from(cleaned).slice(0, 100).join("");
}

function normalizeRoomRecord(value) {
  if (!value || typeof value !== "object") return null;
  const channelId = normalizeSnowflake(value.channelId);
  const ownerId = normalizeSnowflake(value.ownerId);
  if (!channelId || !ownerId) return null;
  return {
    channelId,
    ownerId,
    createdAt: Number(value.createdAt) || Date.now(),
    visibility: value.visibility === "private" ? "private" : "public",
    allowedUserIds: Array.isArray(value.allowedUserIds)
      ? [...new Set(value.allowedUserIds.map(normalizeSnowflake).filter(id => id && id !== ownerId))].slice(0, 25)
      : []
  };
}

function normalizeConfig(value = {}) {
  return {
    panelChannelId: normalizeSnowflake(value.panelChannelId),
    panelMessageId: normalizeSnowflake(value.panelMessageId),
    categoryId: normalizeSnowflake(value.categoryId),
    rooms: Array.isArray(value.rooms)
      ? value.rooms.map(normalizeRoomRecord).filter(Boolean).slice(-500)
      : []
  };
}

function guildConfig(guildId) {
  const id = String(guildId);
  store.guilds[id] ||= { ...DEFAULT_CONFIG, rooms: [] };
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

function roomRecordFor(guildId, channelId) {
  const config = guildConfig(guildId);
  const record = config.rooms.find(item => item.channelId === String(channelId));
  return record ? { config, record } : null;
}

export function isManagedTemporaryVoiceChannel(channel, knownRoomIds = []) {
  return Boolean(channel?.type === ChannelType.GuildVoice &&
    new Set([...knownRoomIds].map(String)).has(String(channel.id)));
}

function canManageGuild(interaction) {
  return Boolean(interaction.guild &&
    (interaction.guild.ownerId === interaction.user?.id ||
      interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ||
      interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)));
}

function publicPanelEmbed(guild, config) {
  const category = config.categoryId ? guild.channels.cache.get(config.categoryId) : null;
  return new EmbedBuilder()
    .setColor(BIXIE_COLORS.brand)
    .setTitle("Bixie · Crea tu sala de voz")
    .setDescription([
      "Pulsa el botón para crear tu propia sala temporal.",
      "",
      "**Personalízala al crearla:**",
      "• Escribe el nombre que quieres que aparezca.",
      "• Define cuántas personas pueden entrar (0 significa sin límite).",
      "• Elige si será pública o privada; en una privada podrás seleccionar hasta 25 miembros.",
      "",
      "**¿Qué ocurre después?**",
      "Bixie crea tu canal y, si ya estás conectado a voz, te mueve automáticamente. Si no estás conectado, podrás entrar desde el canal que aparece en la confirmación.",
      "Las salas públicas están disponibles para el servidor. Las privadas solo son visibles para ti y para los miembros que selecciones. Ambas se eliminan cuando quedan vacías. Cada miembro puede tener una sala activa a la vez.",
      "",
      "**Categoría:** " + (category ? category.name : "Canales sin categoría")
    ].join("\n"))
    .setFooter(buildBixieFooterPayload("Bixie · Salas temporales de la comunidad", "server"));
}

function publicPanelComponents() {
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("bixie_tempvoice:create")
        .setLabel("Crear mi sala")
        .setEmoji("🔊")
        .setStyle(ButtonStyle.Primary)
    )
  ];
}

function voicePanelChannelPickerComponents() {
  return [
    new ActionRowBuilder().addComponents(
      new ChannelSelectMenuBuilder()
        .setCustomId("bixie_tempvoice:publish_channel")
        .setPlaceholder("Selecciona el canal de voz")
        .setMinValues(1)
        .setMaxValues(1)
        .addChannelTypes(ChannelType.GuildVoice)
    )
  ];
}

async function showVoiceChannelPicker(interaction) {
  if (!interaction.guild || !canManageGuild(interaction)) {
    await interaction.reply({
      content: "Necesitas Gestionar servidor para publicar el panel de salas temporales.",
      ephemeral: true
    });
    return true;
  }
  await interaction.reply({
    content: "Selecciona el canal de voz donde se publicará el panel. Aparecerá en el chat integrado del canal.",
    components: voicePanelChannelPickerComponents(),
    ephemeral: true
  });
  return true;
}

function createRoomModal(panelMessageId) {
  const modal = new ModalBuilder()
    .setCustomId("bixie_tempvoice:create_modal:" + panelMessageId)
    .setTitle("Crear mi sala temporal");
  modal.addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder()
        .setCustomId("room_name")
        .setLabel("Nombre de tu sala")
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMinLength(1)
        .setMaxLength(100)
        .setPlaceholder("Ejemplo: Sala de juegos")
    ),
    new ActionRowBuilder().addComponents(
      new TextInputBuilder()
        .setCustomId("user_limit")
        .setLabel("Límite de miembros (0 = sin límite)")
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMinLength(1)
        .setMaxLength(2)
        .setValue("0")
        .setPlaceholder("0")
    )
  );
  return modal;
}

export function roomPrivacyComponents(token) {
  return [
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId("bixie_tempvoice:privacy:" + token)
        .setPlaceholder("Elige la privacidad de tu sala")
        .setMinValues(1)
        .setMaxValues(1)
        .addOptions([
          { label: "Pública", description: "Cualquier miembro del servidor podrá verla y entrar.", value: "public" },
          { label: "Privada", description: "Solo tú y los miembros que selecciones podrán verla y entrar.", value: "private" }
        ])
    )
  ];
}

export function roomMemberSelectorComponents(token) {
  return [
    new ActionRowBuilder().addComponents(
      new UserSelectMenuBuilder()
        .setCustomId("bixie_tempvoice:members:" + token)
        .setPlaceholder("Selecciona de 1 a 25 miembros")
        .setMinValues(1)
        .setMaxValues(25)
    )
  ];
}

function clearPendingRoomSetup(token) {
  const setup = pendingRoomSetups.get(token);
  if (!setup) return;
  clearTimeout(setup.timer);
  pendingRoomSetups.delete(token);
  if (pendingRoomCreations.get(setup.lockKey) === token) {
    pendingRoomCreations.delete(setup.lockKey);
  }
}

function getPendingRoomSetup(interaction, token) {
  const setup = pendingRoomSetups.get(token);
  if (!setup || setup.userId !== interaction.user?.id ||
      setup.guildId !== interaction.guild?.id) return null;
  return setup;
}

async function completePendingRoomSetup(interaction, setup, visibility, allowedUserIds = []) {
  await interaction.deferUpdate();
  try {
    const config = guildConfig(setup.guildId);
    await createMemberRoom(interaction, config, setup.name, setup.userLimit, {
      visibility,
      allowedUserIds
    });
  } catch (error) {
    console.error("[BIXIE][TEMP-VOICE] Error completando la configuración de la sala:", error);
    await interaction.editReply("No pude completar la creación de tu sala. Inténtalo otra vez y revisa que Bixie tenga los permisos necesarios.").catch(() => {});
  } finally {
    clearPendingRoomSetup(setup.token);
  }
}

async function retirePreviousPanel(guild, config) {
  if (!config.panelChannelId || !config.panelMessageId) return;
  const channel = await guild.channels.fetch(config.panelChannelId).catch(() => null);
  const message = await channel?.messages?.fetch(config.panelMessageId).catch(() => null);
  if (!message) return;
  const retired = new EmbedBuilder()
    .setColor(BIXIE_COLORS.brand)
    .setTitle("Bixie · Panel reemplazado")
    .setDescription("Este panel ya no está activo. Usa el panel más reciente publicado por la administración.");
  await message.edit({ embeds: [retired], components: [] }).catch(() => {});
}

async function publishPublicPanel(interaction, targetChannelOverride = null) {
  if (!interaction.guild || !canManageGuild(interaction)) {
    await interaction.reply({
      content: "Necesitas Gestionar servidor para publicar el panel público de salas temporales.",
      ephemeral: true
    });
    return true;
  }

  const channel = targetChannelOverride ||
    (interaction.isChatInputCommand?.() ? interaction.options.getChannel("channel") : null);
  if (!isTemporaryVoicePanelChannel(channel)) {
    await interaction.reply({
      content: "Selecciona un canal de voz válido. El panel se publicará en su chat integrado, no en un canal de texto.",
      ephemeral: true
    });
    return true;
  }

  await ensureStorage();
  const config = guildConfig(interaction.guild.id);
  const selectedCategory = interaction.isChatInputCommand?.()
    ? interaction.options.getChannel("category")
    : null;
  if (selectedCategory && selectedCategory.type !== ChannelType.GuildCategory) {
    await interaction.reply({ content: "Selecciona una categoría válida.", ephemeral: true });
    return true;
  }

  const bot = interaction.guild.members.me || await interaction.guild.members.fetchMe().catch(() => null);
  if (!bot) {
    await interaction.reply({ content: "No pude verificar los permisos de Bixie en este servidor.", ephemeral: true });
    return true;
  }
  if (!bot.permissions.has(PermissionFlagsBits.ManageChannels) ||
      !bot.permissions.has(PermissionFlagsBits.MoveMembers)) {
    await interaction.reply({
      content: "Bixie necesita Gestionar canales y Mover miembros para crear y asignar las salas.",
      ephemeral: true
    });
    return true;
  }

  const permissions = channel.permissionsFor(bot);
  if (!permissions?.has(PermissionFlagsBits.ViewChannel) ||
      !permissions?.has(PermissionFlagsBits.SendMessages) ||
      !permissions?.has(PermissionFlagsBits.EmbedLinks)) {
    await interaction.reply({
      content: "Bixie necesita Ver canal, Enviar mensajes e Insertar enlaces en el canal de voz seleccionado para publicar el panel.",
      ephemeral: true
    });
    return true;
  }

  if (selectedCategory) config.categoryId = selectedCategory.id;
  else if (interaction.isChatInputCommand?.()) config.categoryId = "";

  if (targetChannelOverride && interaction.isChannelSelectMenu?.()) {
    await interaction.update({
      content: "Publicando el panel en el chat del canal de voz seleccionado...",
      components: []
    });
  } else {
    await interaction.deferReply({ ephemeral: true });
  }
  await retirePreviousPanel(interaction.guild, config);

  let published;
  try {
    published = await channel.send({
      embeds: [publicPanelEmbed(interaction.guild, config)],
      components: publicPanelComponents()
    });
  } catch (error) {
    console.error("[BIXIE][TEMP-VOICE] No se pudo publicar el panel en el canal de voz:", error);
    await interaction.editReply("No pude publicar el panel en ese canal de voz. Comprueba que Bixie pueda ver el canal, enviar mensajes e insertar enlaces en su chat.");
    return true;
  }

  config.panelChannelId = channel.id;
  config.panelMessageId = published.id;
  try {
    await saveStorage();
  } catch (error) {
    await published.edit({ components: [] }).catch(() => {});
    console.error("[BIXIE][TEMP-VOICE] No se pudo guardar el panel publicado:", error);
    await interaction.editReply("El panel se publicó, pero no pude guardar su registro. No lo uses hasta volver a publicarlo con /voice-rooms.");
    return true;
  }
  await interaction.editReply({
    content: "Panel público publicado en el chat del canal de voz <#" + channel.id + ">. Todos los miembros pueden abrir ese chat y usar **Crear mi sala**."
  }).catch(() => {});
  return true;
}

export function temporaryRoomPermissions(guildId, botId, options = {}) {
  const permissions = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak];
  if (options.visibility !== "private") {
    return [
      { id: guildId, allow: permissions },
      { id: botId, allow: permissions }
    ];
  }

  const ownerId = normalizeSnowflake(options.ownerId);
  const invitedIds = [...new Set((Array.isArray(options.allowedUserIds) ? options.allowedUserIds : [])
    .map(normalizeSnowflake)
    .filter(id => id && id !== guildId && id !== botId && id !== ownerId))];
  const overwrites = [
    { id: guildId, deny: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.Connect] }
  ];
  if (ownerId) overwrites.push({ id: ownerId, allow: permissions });
  for (const userId of invitedIds.slice(0, 25)) {
    overwrites.push({ id: userId, allow: permissions });
  }
  overwrites.push({ id: botId, allow: permissions });
  return overwrites;
}

async function deleteTemporaryRoomIfEmpty(guild, channelId) {
  const found = roomRecordFor(guild.id, channelId);
  if (!found) return false;
  if (pendingRoomCleanups.has(channelId)) return pendingRoomCleanups.get(channelId);
  const cleanup = (async () => {
    await new Promise(resolve => setTimeout(resolve, 900));
    const channel = await guild.channels.fetch(channelId).catch(() => null);
    if (!channel) {
      found.config.rooms = found.config.rooms.filter(item => item.channelId !== channelId);
      await saveStorage();
      return true;
    }
    if (channel.type !== ChannelType.GuildVoice || channel.members.size > 0) return false;
    try {
      await channel.delete("Bixie: sala temporal vacía");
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

function scheduleEmptyRoomCleanup(guild, channelId) {
  const timer = setTimeout(() => {
    void deleteTemporaryRoomIfEmpty(guild, channelId).catch(error =>
      console.warn("[BIXIE][TEMP-VOICE] Error limpiando una sala temporal sin uso:", error.message)
    );
  }, 5 * 60 * 1000);
  timer.unref?.();
}

async function createMemberRoom(interaction, config, name, userLimit, roomOptions = {}) {
  const guild = interaction.guild;
  const member = await guild.members.fetch(interaction.user.id).catch(() => null);
  if (!member || member.user.bot) {
    await interaction.editReply("No pude localizar tu cuenta como miembro del servidor.");
    return;
  }

  const previousRecord = config.rooms.find(item => item.ownerId === member.id);
  if (previousRecord) {
    const previousRoom = await guild.channels.fetch(previousRecord.channelId).catch(() => null);
    if (previousRoom?.type === ChannelType.GuildVoice && previousRoom.members.size > 0) {
      await interaction.editReply({
        content: "Ya tienes una sala temporal activa: <#" + previousRoom.id + ">. Cuando quede vacía podrás crear otra."
      });
      return;
    }
    if (previousRoom?.type === ChannelType.GuildVoice) {
      await previousRoom.delete("Bixie: reemplazar sala temporal vacía").catch(() => {});
    }
    config.rooms = config.rooms.filter(item => item.channelId !== previousRecord.channelId);
    await saveStorage();
  }

  const bot = guild.members.me || await guild.members.fetchMe().catch(() => null);
  if (!bot?.permissions.has(PermissionFlagsBits.ManageChannels) ||
      !bot.permissions.has(PermissionFlagsBits.MoveMembers)) {
    await interaction.editReply("Bixie necesita Gestionar canales y Mover miembros para crear tu sala.");
    return;
  }

  let parent = null;
  if (config.categoryId) {
    parent = await guild.channels.fetch(config.categoryId).catch(() => null);
    if (!parent || parent.type !== ChannelType.GuildCategory) {
      config.categoryId = "";
      await saveStorage();
      parent = null;
    } else {
      const parentPermissions = parent.permissionsFor(bot);
      if (!parentPermissions?.has(PermissionFlagsBits.ManageChannels)) {
        await interaction.editReply("Bixie no tiene Gestionar canales en la categoría seleccionada. Pide a la administración que revise sus permisos o publique el panel en otra categoría.");
        return;
      }
    }
  }

  const roomName = formatTemporaryVoiceChannelName(name);
  if (!roomName) {
    await interaction.editReply("Escribe un nombre válido para tu sala.");
    return;
  }

  let room;
  try {
    room = await guild.channels.create({
      name: roomName,
      type: ChannelType.GuildVoice,
      parent: parent?.id || undefined,
      userLimit,
      permissionOverwrites: temporaryRoomPermissions(guild.id, bot.id, {
        visibility: roomOptions.visibility,
        ownerId: member.id,
        allowedUserIds: roomOptions.allowedUserIds
      }),
      reason: "Bixie: sala temporal solicitada por " + member.user.tag
    });
  } catch (error) {
    console.error("[BIXIE][TEMP-VOICE] No se pudo crear la sala:", error);
    await interaction.editReply("No pude crear tu sala. Revisa los permisos y el espacio disponible en la categoría configurada.");
    return;
  }

  const visibility = roomOptions.visibility === "private" ? "private" : "public";
  const allowedUserIds = visibility === "private"
    ? [...new Set((roomOptions.allowedUserIds || []).map(normalizeSnowflake).filter(id => id && id !== member.id))].slice(0, 25)
    : [];
  config.rooms.push({
    channelId: room.id,
    ownerId: member.id,
    createdAt: Date.now(),
    visibility,
    allowedUserIds
  });
  try {
    await saveStorage();
  } catch (error) {
    console.error("[BIXIE][TEMP-VOICE] No se pudo guardar el registro de la sala:", error);
    await room.delete("Bixie: no se pudo registrar la sala temporal").catch(() => {});
    config.rooms = config.rooms.filter(item => item.channelId !== room.id);
    await interaction.editReply("No pude guardar tu sala de forma segura. No se ha dejado el canal creado.");
    return;
  }

  let moved = false;
  if (member.voice?.channelId) {
    try {
      await member.voice.setChannel(room, "Bixie: mover al miembro a su sala temporal");
      moved = true;
    } catch (error) {
      console.warn("[BIXIE][TEMP-VOICE] La sala se creó, pero no se pudo mover al miembro:", error.message);
    }
  }

  if (!moved) scheduleEmptyRoomCleanup(guild, room.id);
  await interaction.editReply({
    content: "Tu sala está lista: <#" + room.id + ">.\n" +
      (visibility === "private"
        ? "Es privada: solo tú y los miembros que seleccionaste pueden verla y entrar. "
        : "Es pública para los miembros del servidor. ") +
      (moved
        ? "Ya estás dentro. Se eliminará cuando salga la última persona."
        : "Entra desde el canal indicado para comenzar a usarla. Si permanece vacía durante cinco minutos, se eliminará automáticamente.")
  });
}

export async function handleTemporaryVoiceStateUpdate(oldState, newState) {
  const previous = oldState?.channel;
  const current = newState?.channel;
  if (previous?.id && previous.id !== current?.id &&
      roomRecordFor(previous.guild.id, previous.id)) {
    void deleteTemporaryRoomIfEmpty(previous.guild, previous.id).catch(error =>
      console.warn("[BIXIE][TEMP-VOICE] Error revisando una sala vacía:", error.message)
    );
  }
  return false;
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

export async function openTemporaryVoiceDashboard(interaction) {
  return showVoiceChannelPicker(interaction);
}

export async function handleTemporaryVoiceSlash(interaction) {
  if (!interaction.isChatInputCommand?.() || interaction.commandName !== "voice-rooms") return false;
  return publishPublicPanel(interaction);
}

export async function handleTemporaryVoiceInteraction(interaction) {
  const customId = String(interaction.customId || "");

  const privacyMatch = customId.match(/^bixie_tempvoice:privacy:([0-9]{17,20})$/);
  if (interaction.isStringSelectMenu?.() && privacyMatch) {
    const setup = getPendingRoomSetup(interaction, privacyMatch[1]);
    if (!setup) {
      await interaction.reply({ content: "Esta configuración ya no está activa. Vuelve al panel y crea tu sala otra vez.", ephemeral: true });
      return true;
    }
    if (guildConfig(setup.guildId).panelMessageId !== setup.panelMessageId) {
      clearPendingRoomSetup(setup.token);
      await interaction.reply({ content: "El panel fue reemplazado. Abre el panel más reciente para crear tu sala.", ephemeral: true });
      return true;
    }
    const visibility = interaction.values?.[0];
    if (visibility === "public") {
      await completePendingRoomSetup(interaction, setup, "public");
      return true;
    }
    if (visibility === "private") {
      await interaction.update({
        content: "Selecciona los miembros que podrán ver y entrar en tu sala privada. Tú siempre tendrás acceso. Puedes elegir hasta 25 personas.",
        components: roomMemberSelectorComponents(setup.token)
      });
      return true;
    }
    await interaction.reply({ content: "Selecciona una opción de privacidad válida.", ephemeral: true });
    return true;
  }

  const membersMatch = customId.match(/^bixie_tempvoice:members:([0-9]{17,20})$/);
  if (interaction.isUserSelectMenu?.() && membersMatch) {
    const setup = getPendingRoomSetup(interaction, membersMatch[1]);
    if (!setup) {
      await interaction.reply({ content: "Esta configuración ya no está activa. Vuelve al panel y crea tu sala otra vez.", ephemeral: true });
      return true;
    }
    if (guildConfig(setup.guildId).panelMessageId !== setup.panelMessageId) {
      clearPendingRoomSetup(setup.token);
      await interaction.reply({ content: "El panel fue reemplazado. Abre el panel más reciente para crear tu sala.", ephemeral: true });
      return true;
    }
    const selectedIds = [...new Set((interaction.values || []).map(normalizeSnowflake).filter(Boolean))];
    const selectedMembers = await Promise.all(selectedIds.map(id =>
      interaction.guild.members.fetch(id).catch(() => null)
    ));
    const allowedUserIds = selectedMembers
      .filter(member => member && !member.user.bot && member.id !== setup.userId)
      .map(member => member.id);
    if (allowedUserIds.length !== selectedIds.length || allowedUserIds.length === 0) {
      await interaction.update({
        content: "Selecciona al menos a otra persona del servidor. No puedes invitar bots ni seleccionarte a ti mismo.",
        components: roomMemberSelectorComponents(setup.token)
      });
      return true;
    }
    await completePendingRoomSetup(interaction, setup, "private", allowedUserIds);
    return true;
  }

  if (interaction.isStringSelectMenu?.() &&
      customId === "molly_dash_server_action" &&
      interaction.values?.[0] === "temporary_voice") {
    return showVoiceChannelPicker(interaction);
  }

  if (interaction.isChannelSelectMenu?.() && customId === "bixie_tempvoice:publish_channel") {
    if (!interaction.guild || !canManageGuild(interaction)) {
      await interaction.reply({ content: "Necesitas Gestionar servidor para publicar el panel de salas temporales.", ephemeral: true });
      return true;
    }
    const selectedId = interaction.values?.[0];
    const channel = selectedId
      ? await interaction.guild.channels.fetch(selectedId).catch(() => null)
      : null;
    if (!isTemporaryVoicePanelChannel(channel)) {
      await interaction.reply({ content: "Selecciona un canal de voz válido.", ephemeral: true });
      return true;
    }
    return publishPublicPanel(interaction, channel);
  }

  if (interaction.isButton?.() && customId === "bixie_tempvoice:create") {
    if (!interaction.guild || interaction.user?.bot) {
      await interaction.reply({ content: "Este botón solo está disponible para miembros del servidor.", ephemeral: true });
      return true;
    }
    await ensureStorage();
    const config = guildConfig(interaction.guild.id);
    if (String(interaction.message?.id || "") !== config.panelMessageId ||
        String(interaction.channelId || "") !== config.panelChannelId) {
      await interaction.reply({ content: "Este panel ya no está activo. Pide a la administración que publique uno nuevo.", ephemeral: true });
      return true;
    }
    await interaction.showModal(createRoomModal(config.panelMessageId));
    return true;
  }

  const modalMatch = customId.match(/^bixie_tempvoice:create_modal:([0-9]{17,20})$/);
  if (!interaction.isModalSubmit?.() || !modalMatch) return false;
  if (!interaction.guild || interaction.user?.bot) {
    await interaction.reply({ content: "Solo los miembros del servidor pueden crear salas temporales.", ephemeral: true });
    return true;
  }

  await ensureStorage();
  const config = guildConfig(interaction.guild.id);
  if (modalMatch[1] !== config.panelMessageId) {
    await interaction.reply({ content: "El panel desde el que empezaste ya no está activo. Abre el panel actual y vuelve a intentarlo.", ephemeral: true });
    return true;
  }

  const name = interaction.fields.getTextInputValue("room_name");
  const rawLimit = interaction.fields.getTextInputValue("user_limit");
  const sanitizedName = formatTemporaryVoiceChannelName(name);
  const userLimit = normalizeTemporaryRoomLimit(rawLimit);
  if (!sanitizedName) {
    await interaction.reply({ content: "Escribe un nombre válido para tu sala.", ephemeral: true });
    return true;
  }
  if (userLimit === null) {
    await interaction.reply({ content: "El límite debe ser un número entero entre 0 y 99. Usa 0 para no limitar la sala.", ephemeral: true });
    return true;
  }

  const lockKey = interaction.guild.id + ":" + interaction.user.id;
  if (pendingRoomCreations.has(lockKey)) {
    await interaction.reply({ content: "Ya tienes una configuración de sala en curso. Termínala antes de comenzar otra.", ephemeral: true });
    return true;
  }

  const token = String(interaction.id);
  const timer = setTimeout(() => clearPendingRoomSetup(token), ROOM_SETUP_TTL_MS);
  timer.unref?.();
  pendingRoomSetups.set(token, {
    token,
    guildId: interaction.guild.id,
    userId: interaction.user.id,
    panelMessageId: modalMatch[1],
    lockKey,
    name: sanitizedName,
    userLimit,
    timer
  });
  pendingRoomCreations.set(lockKey, token);
  try {
    await interaction.reply({
      content: "Tu nombre y límite están listos. Ahora elige si la sala será pública o privada. Esta selección caduca en 10 minutos.",
      components: roomPrivacyComponents(token),
      ephemeral: true
    });
  } catch (error) {
    clearPendingRoomSetup(token);
    throw error;
  }
  return true;
}
