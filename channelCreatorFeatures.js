import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelSelectMenuBuilder,
  ChannelType,
  EmbedBuilder,
  ModalBuilder,
  PermissionFlagsBits,
  RoleSelectMenuBuilder,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle,
  UserSelectMenuBuilder
} from "discord.js";
import { BIXIE_COLORS, buildBixieFooterPayload } from "./bixiePresentation.js";

const SESSION_TTL_MS = 10 * 60 * 1000;
const sessions = new Map();
const CHANNEL_TYPES = Object.freeze({
  text: { type: ChannelType.GuildText, label: "Texto", description: "Canal de conversación normal." },
  voice: { type: ChannelType.GuildVoice, label: "Voz", description: "Sala de voz para el servidor." },
  announcement: { type: ChannelType.GuildAnnouncement, label: "Anuncios", description: "Canal de anuncios; requiere Comunidad." },
  forum: { type: ChannelType.GuildForum, label: "Foro", description: "Canal organizado por publicaciones; requiere Comunidad." }
});

export function normalizeChannelCreatorName(value, type = "text") {
  const source = String(value || "").normalize("NFKC")
    .replace(/[\/\\\\]/g, " ")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/@(?:everyone|here)/gi, "")
    .replace(/[^\p{L}\p{N}_ -]/gu, " ")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  const name = type === "voice" ? source : source.toLowerCase();
  return Array.from(name).slice(0, 95).join("") || "";
}

export function channelCreatorPermissions(guildId, botId, options = {}) {
  const type = String(options.type || "text");
  const isVoice = type === "voice";
  const base = isVoice
    ? [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak]
    : type === "forum"
      ? [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.SendMessagesInThreads, PermissionFlagsBits.CreatePublicThreads]
      : [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks];
  const everyone = String(guildId);
  const bot = String(botId);
  const privateChannel = options.visibility === "private";
  const overwrites = privateChannel
    ? [{ id: everyone, deny: [PermissionFlagsBits.ViewChannel, ...(isVoice ? [PermissionFlagsBits.Connect] : [])] }]
    : [{ id: everyone, allow: base }];
  const ownerId = String(options.ownerId || "");
  if (ownerId) overwrites.push({ id: ownerId, allow: base });
  const allowedRoles = [...new Set((options.allowedRoleIds || []).map(String))]
    .filter(id => id && id !== everyone && id !== bot);
  const allowedUsers = [...new Set((options.allowedUserIds || []).map(String))]
    .filter(id => id && id !== everyone && id !== bot && id !== ownerId);
  for (const id of allowedRoles) overwrites.push({ id, allow: base });
  for (const id of allowedUsers) overwrites.push({ id, allow: base });
  overwrites.push({
    id: bot,
    allow: [...base, PermissionFlagsBits.ManageChannels]
  });
  return overwrites;
}

function isManager(interaction) {
  return Boolean(interaction.guild &&
    (interaction.guild.ownerId === interaction.user?.id ||
      interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ||
      interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels)));
}

function makeEmbed(title, description, color = BIXIE_COLORS.brand) {
  return new EmbedBuilder().setColor(color).setTitle(title).setDescription(description)
    .setFooter(buildBixieFooterPayload("Bixie · Gestor de canales", "tools"));
}

function typeMenu() {
  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId("bixie_channel_creator:type")
      .setPlaceholder("1 · Selecciona el tipo de canal")
      .addOptions(Object.entries(CHANNEL_TYPES).map(([value, item]) => ({
        label: item.label, value, description: item.description
      })))
  );
}

function nameModal(type) {
  return new ModalBuilder()
    .setCustomId("bixie_channel_creator:name:" + type)
    .setTitle("Crear canal · " + CHANNEL_TYPES[type].label)
    .addComponents(new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId("name").setLabel("Nombre del canal")
        .setStyle(TextInputStyle.Short).setMinLength(2).setMaxLength(95)
        .setRequired(true).setPlaceholder("Ejemplo: anuncios, equipo, sala-de-juegos")
    ));
}

function getSession(interaction, token) {
  const session = sessions.get(String(token));
  if (!session || session.guildId !== interaction.guild?.id ||
      session.userId !== interaction.user?.id || session.expiresAt <= Date.now()) {
    if (session) sessions.delete(String(token));
    return null;
  }
  return session;
}

function sessionEmbed(session) {
  const type = CHANNEL_TYPES[session.type];
  const category = session.categoryId ? "<#" + session.categoryId + ">" : "Sin categoría";
  return makeEmbed("Configurar canal", [
    "Revisa la configuración antes de crearlo.",
    "",
    "**Nombre:** " + session.name,
    "**Tipo:** " + type.label,
    "**Visibilidad:** " + (session.visibility === "private" ? "Privado" : "Público"),
    "**Categoría:** " + category,
    "**Roles autorizados:** " + (session.allowedRoleIds.length ? session.allowedRoleIds.map(id => "<@&" + id + ">").join(", ") : "Ninguno"),
    "**Miembros autorizados:** " + (session.allowedUserIds.length ? session.allowedUserIds.map(id => "<@" + id + ">").join(", ") : "Ninguno"),
    "",
    session.visibility === "private"
      ? "En modo privado, @everyone no podrá ver el canal. Solo el creador, Bixie y los roles o miembros elegidos tendrán acceso."
      : "En modo público, todos los miembros podrán ver el canal."
  ].join("\n"));
}

function sessionComponents(token, session) {
  return [
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder().setCustomId("bixie_channel_creator:visibility:" + token)
        .setPlaceholder("2 · Visibilidad")
        .addOptions([
          { label: "Público", value: "public", description: "Visible para todos los miembros.", default: session.visibility === "public" },
          { label: "Privado", value: "private", description: "Solo el creador y las personas autorizadas.", default: session.visibility === "private" }
        ])
    ),
    new ActionRowBuilder().addComponents(
      new ChannelSelectMenuBuilder().setCustomId("bixie_channel_creator:category:" + token)
        .setPlaceholder("3 · Categoría (opcional)").setMinValues(0).setMaxValues(1)
        .addChannelTypes(ChannelType.GuildCategory)
    ),
    new ActionRowBuilder().addComponents(
      new RoleSelectMenuBuilder().setCustomId("bixie_channel_creator:roles:" + token)
        .setPlaceholder("4 · Roles autorizados (hasta 5)").setMinValues(0).setMaxValues(5)
    ),
    new ActionRowBuilder().addComponents(
      new UserSelectMenuBuilder().setCustomId("bixie_channel_creator:users:" + token)
        .setPlaceholder("5 · Miembros autorizados (hasta 25)").setMinValues(0).setMaxValues(25)
    ),
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("bixie_channel_creator:create:" + token)
        .setLabel("Crear canal").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("bixie_channel_creator:cancel:" + token)
        .setLabel("Cancelar").setStyle(ButtonStyle.Secondary)
    )
  ];
}

async function replyExpired(interaction) {
  await interaction.reply({
    content: "Esta configuración ya caducó. Vuelve al dashboard y abre «Crear canal» para iniciar otra.",
    ephemeral: true
  }).catch(() => {});
  return true;
}

export async function handleChannelCreatorInteraction(interaction) {
  const customId = String(interaction.customId || "");

  if (interaction.isStringSelectMenu?.() &&
      customId === "molly_dash_server_action" &&
      interaction.values?.[0] === "create_channel") {
    if (!isManager(interaction)) {
      await interaction.reply({ content: "Necesitas Gestionar canales para crear canales nuevos.", ephemeral: true });
      return true;
    }
    await interaction.update({
      embeds: [makeEmbed("Crear canal", "Elige primero el tipo de canal. Después podrás definir la privacidad, la categoría y quién tendrá acceso.")],
      components: [typeMenu()]
    });
    return true;
  }

  if (interaction.isStringSelectMenu?.() && customId === "bixie_channel_creator:type") {
    if (!isManager(interaction)) {
      await interaction.reply({ content: "Necesitas Gestionar canales para crear canales nuevos.", ephemeral: true });
      return true;
    }
    const type = String(interaction.values?.[0] || "");
    if (!CHANNEL_TYPES[type]) {
      await interaction.reply({ content: "Selecciona un tipo de canal válido.", ephemeral: true });
      return true;
    }
    await interaction.showModal(nameModal(type));
    return true;
  }

  const nameMatch = customId.match(/^bixie_channel_creator:name:(text|voice|announcement|forum)$/);
  if (interaction.isModalSubmit?.() && nameMatch) {
    if (!isManager(interaction)) {
      await interaction.reply({ content: "Necesitas Gestionar canales para crear canales nuevos.", ephemeral: true });
      return true;
    }
    const type = nameMatch[1];
    const name = normalizeChannelCreatorName(interaction.fields.getTextInputValue("name"), type);
    if (name.length < 2) {
      await interaction.reply({ content: "Escribe un nombre de al menos dos caracteres.", ephemeral: true });
      return true;
    }
    const token = String(interaction.id);
    const session = {
      token, guildId: interaction.guild.id, userId: interaction.user.id,
      type, name, visibility: "public", categoryId: null,
      allowedRoleIds: [], allowedUserIds: [], expiresAt: Date.now() + SESSION_TTL_MS
    };
    const timer = setTimeout(() => sessions.delete(token), SESSION_TTL_MS);
    timer.unref?.();
    session.timer = timer;
    sessions.set(token, session);
    await interaction.reply({ embeds: [sessionEmbed(session)], components: sessionComponents(token, session), ephemeral: true });
    return true;
  }

  const match = customId.match(/^bixie_channel_creator:(visibility|category|roles|users|create|cancel):([0-9]{17,20})$/);
  if (!match) return false;
  if (!isManager(interaction)) {
    await interaction.reply({ content: "Necesitas Gestionar canales para modificar esta configuración.", ephemeral: true });
    return true;
  }
  const [, action, token] = match;
  const session = getSession(interaction, token);
  if (!session) return replyExpired(interaction);

  if (action === "visibility") session.visibility = interaction.values?.[0] === "private" ? "private" : "public";
  else if (action === "category") {
    const value = interaction.values?.[0] || "";
    const category = value ? await interaction.guild.channels.fetch(value).catch(() => null) : null;
    if (value && category?.type !== ChannelType.GuildCategory) {
      await interaction.reply({ content: "La categoría seleccionada ya no existe o no es válida.", ephemeral: true });
      return true;
    }
    session.categoryId = category?.id || null;
  } else if (action === "roles") {
    const roles = await Promise.all((interaction.values || []).map(id => interaction.guild.roles.fetch(id).catch(() => null)));
    session.allowedRoleIds = roles.filter(role => role && !role.managed && role.id !== interaction.guild.id)
      .map(role => role.id).slice(0, 5);
  } else if (action === "users") {
    const members = await Promise.all((interaction.values || []).map(id => interaction.guild.members.fetch(id).catch(() => null)));
    session.allowedUserIds = members.filter(member => member && !member.user.bot && member.id !== session.userId)
      .map(member => member.id).slice(0, 25);
  } else if (action === "cancel") {
    clearTimeout(session.timer);
    sessions.delete(token);
    await interaction.update({ embeds: [makeEmbed("Creación cancelada", "No se creó ningún canal.")], components: [] });
    return true;
  } else if (action === "create") {
    await interaction.deferUpdate();
    try {
      const type = CHANNEL_TYPES[session.type];
      if ([ChannelType.GuildAnnouncement, ChannelType.GuildForum].includes(type.type) &&
          !interaction.guild.features.includes("COMMUNITY")) {
        throw new Error("Los canales de anuncios y foros requieren que el servidor tenga activada la función Comunidad.");
      }
      const bot = interaction.guild.members.me || await interaction.guild.members.fetchMe().catch(() => null);
      if (!bot?.permissions.has(PermissionFlagsBits.ManageChannels)) {
        throw new Error("Bixie necesita el permiso Gestionar canales.");
      }
      let parent = null;
      if (session.categoryId) {
        parent = await interaction.guild.channels.fetch(session.categoryId).catch(() => null);
        if (parent?.type !== ChannelType.GuildCategory) throw new Error("La categoría seleccionada ya no existe.");
        if (!parent.permissionsFor(bot)?.has(PermissionFlagsBits.ManageChannels)) {
          throw new Error("Bixie no tiene permiso Gestionar canales en esa categoría.");
        }
      }
      const permissionOverwrites = channelCreatorPermissions(interaction.guild.id, bot.id, {
        type: session.type,
        visibility: session.visibility,
        ownerId: session.userId,
        allowedRoleIds: session.allowedRoleIds,
        allowedUserIds: session.allowedUserIds
      });
      const channel = await interaction.guild.channels.create({
        name: session.name,
        type: type.type,
        parent: parent?.id,
        permissionOverwrites,
        reason: "Canal creado desde el dashboard de Bixie por " + interaction.user.username
      });
      clearTimeout(session.timer);
      sessions.delete(token);
      const success = makeEmbed("Canal creado", [
        "El canal se creó correctamente.",
        "",
        "**Canal:** " + channel,
        "**Tipo:** " + type.label,
        "**Visibilidad:** " + (session.visibility === "private" ? "Privado" : "Público"),
        "**Categoría:** " + (parent ? parent.name : "Sin categoría"),
        session.visibility === "private" ? "El acceso está limitado al creador, Bixie y las personas o roles autorizados." : "El canal está visible para todos los miembros."
      ].join("\n"), BIXIE_COLORS.success);
      await interaction.editReply({ embeds: [success], components: [], allowedMentions: { parse: [] } }).catch(() => {});
      return true;
    } catch (error) {
      console.error("[BIXIE][CHANNEL-CREATOR] No se pudo crear el canal:", error);
      await interaction.editReply({
        embeds: [makeEmbed("No se pudo crear el canal", String(error?.message || "Comprueba los permisos y vuelve a intentarlo."), BIXIE_COLORS.error)],
        components: sessionComponents(token, session)
      }).catch(() => {});
      return true;
    }
  }

  await interaction.update({ embeds: [sessionEmbed(session)], components: sessionComponents(token, session) });
  return true;
}
