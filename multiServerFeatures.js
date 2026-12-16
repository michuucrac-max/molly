// =============================================================
// 🐾 MOLLY • MULTI-SERVER COMMUNITY FEATURES
// Each guild has an independent configuration and independent data.
// This module contains anonymous messages, exact-match auto replies,
// the community museum, automatic roles, persistent roles and suggestions.
// =============================================================

import fs from "node:fs";
import path from "node:path";
import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelSelectMenuBuilder,
  RoleSelectMenuBuilder, StringSelectMenuBuilder,
  EmbedBuilder, SlashCommandBuilder,
  ChannelType, PermissionFlagsBits
} from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { collectDashboardText, collectDashboardFields } from "./dashboardInput.js";

// =============================================================
// 🔧 GLOBAL SETTINGS
// =============================================================

// These are the project maintainers who receive suggestions by DM.
const PROGRAMMER_IDS = ["1427297946151551148", "1508212371439751261"];

// All settings are stored by guild ID. No channel, role or message is shared
// between servers. The file is created automatically on first use.
const DATA_PATH = path.resolve("./multi-server-community.json");
const DEFAULT_GUILD_CONFIG = {
  anonymous: { enabled: false, channelId: null, title: "🕊️ Mensaje anónimo", footer: "Molly · Mensajes anónimos", cooldownSeconds: 30 },
  autoReplies: [],
  museum: { enabled: false, sourceChannelId: null, outputChannelId: null, emoji: "⭐", posts: {} },
  roles: { autoRoleIds: [], persistentRoleIds: [], persistentEnabled: false },
  suggestions: { enabled: true, cooldownSeconds: 300 },
  persistentMembers: {}
};

function loadLocalStore() {
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_PATH, "utf8"));
    return parsed && typeof parsed === "object" ? parsed : { guilds: {} };
  } catch {
    return { guilds: {} };
  }
}
// Load the PostgreSQL snapshot before registering handlers. The local JSON file
// remains a rollback copy and a development fallback.
const store = isDatabaseReady()
  ? (await getStoredJson("multi-server-community.json", null) ?? loadLocalStore())
  : loadLocalStore();
store.guilds ||= {};

// =============================================================
// 💾 DATABASE HELPERS
// =============================================================

// Atomic writes prevent a partial JSON file if the process stops mid-save.
async function saveStore() {
  // PostgreSQL is authoritative when connected. Preserve an atomic local mirror.
  if (isDatabaseReady()) await setStoredJson("multi-server-community.json", store);
  const temporaryPath = DATA_PATH + ".tmp";
  try {
    fs.writeFileSync(temporaryPath, JSON.stringify(store, null, 2), "utf8");
    fs.renameSync(temporaryPath, DATA_PATH);
  } catch (error) {
    try { if (fs.existsSync(temporaryPath)) fs.unlinkSync(temporaryPath); } catch {}
    console.error("[MOLLY] No se pudo guardar multi-server-community.json:", error);
    throw error;
  }
}

// Get or create the settings belonging to one specific Discord server.
function guildConfig(guildId) {
  store.guilds ||= {};
  store.guilds[guildId] ||= structuredClone(DEFAULT_GUILD_CONFIG);
  const data = store.guilds[guildId];
  data.anonymous ||= structuredClone(DEFAULT_GUILD_CONFIG.anonymous);
  if (typeof data.anonymous.enabled !== "boolean") data.anonymous.enabled = false;
  data.anonymous.title = clip(data.anonymous.title || DEFAULT_GUILD_CONFIG.anonymous.title, 100);
  data.anonymous.footer = clip(data.anonymous.footer || DEFAULT_GUILD_CONFIG.anonymous.footer, 150);
  data.anonymous.cooldownSeconds = Math.min(600, Math.max(10, Number(data.anonymous.cooldownSeconds) || 30));
  data.autoReplies ||= [];
  data.suggestions ||= structuredClone(DEFAULT_GUILD_CONFIG.suggestions);
  if (typeof data.suggestions.enabled !== "boolean") data.suggestions.enabled = true;
  data.suggestions.cooldownSeconds = Math.min(3600, Math.max(60, Number(data.suggestions.cooldownSeconds) || 300));
  data.museum ||= { enabled: false, sourceChannelId: null, outputChannelId: null, emoji: "⭐", posts: {} };
  data.museum.posts ||= {};
  data.roles ||= { autoRoleIds: [], persistentRoleIds: [] };
  data.roles.autoRoleIds ||= [];
  data.roles.persistentRoleIds ||= [];
  if (typeof data.roles.persistentEnabled !== "boolean") data.roles.persistentEnabled = data.roles.persistentRoleIds.length > 0;
  data.persistentMembers ||= {};
  return data;
}

export function getWebMultiServerSettings(guildId) {
  const data = guildConfig(String(guildId));
  return {
    anonymous: {
      enabled: data.anonymous.enabled === true,
      channelId: data.anonymous.channelId || "",
      title: data.anonymous.title || DEFAULT_GUILD_CONFIG.anonymous.title,
      footer: data.anonymous.footer || DEFAULT_GUILD_CONFIG.anonymous.footer,
      cooldownSeconds: Number(data.anonymous.cooldownSeconds) || 30
    },
    autoReplies: data.autoReplies.map(rule => ({
      trigger: clip(rule.trigger, 100),
      response: clip(rule.response, 1800)
    })),
    museum: {
      enabled: data.museum.enabled === true,
      sourceChannelId: data.museum.sourceChannelId || "",
      outputChannelId: data.museum.outputChannelId || "",
      emoji: data.museum.emoji || "⭐"
    },
    suggestions: {
      enabled: data.suggestions.enabled !== false,
      cooldownSeconds: Number(data.suggestions.cooldownSeconds) || 300
    }
  };
}

export async function updateWebMultiServerSettings(guildId, patch = {}) {
  const data = guildConfig(String(guildId));
  if (patch.anonymous && typeof patch.anonymous === "object") {
    const value = patch.anonymous;
    if (value.enabled !== undefined) data.anonymous.enabled = value.enabled === true;
    if (value.channelId !== undefined) data.anonymous.channelId = String(value.channelId || "");
    if (value.title !== undefined) data.anonymous.title = clip(String(value.title || "").trim() || DEFAULT_GUILD_CONFIG.anonymous.title, 100);
    if (value.footer !== undefined) data.anonymous.footer = clip(String(value.footer || "").trim() || DEFAULT_GUILD_CONFIG.anonymous.footer, 150);
    if (value.cooldownSeconds !== undefined) {
      const seconds = Number(value.cooldownSeconds);
      if (!Number.isInteger(seconds) || seconds < 10 || seconds > 600) throw new Error("La pausa anónima debe estar entre 10 y 600 segundos.");
      data.anonymous.cooldownSeconds = seconds;
    }
  }
  if (patch.autoReplies !== undefined) {
    if (!Array.isArray(patch.autoReplies) || patch.autoReplies.length > 25) throw new Error("Puedes guardar hasta 25 respuestas automáticas.");
    const next = [];
    const seen = new Set();
    for (const rule of patch.autoReplies) {
      const trigger = clip(String(rule?.trigger || "").trim(), 100);
      const response = clip(String(rule?.response || "").trim(), 1800);
      const normalized = normalizeTrigger(trigger);
      if (!normalized || !response) throw new Error("Cada respuesta automática necesita un disparador y una respuesta.");
      if (seen.has(normalized)) throw new Error("No puede haber dos respuestas con el mismo disparador.");
      seen.add(normalized);
      next.push({ trigger, response, updatedAt: Date.now() });
    }
    data.autoReplies = next;
  }
  if (patch.museum && typeof patch.museum === "object") {
    const value = patch.museum;
    if (value.enabled !== undefined) data.museum.enabled = value.enabled === true;
    if (value.sourceChannelId !== undefined) data.museum.sourceChannelId = String(value.sourceChannelId || "");
    if (value.outputChannelId !== undefined) data.museum.outputChannelId = String(value.outputChannelId || "");
    if (value.emoji !== undefined) {
      const emoji = String(value.emoji || "").trim();
      if (!emoji || emoji.length > 100) throw new Error("El emoji del museo no es válido.");
      data.museum.emoji = emoji;
    }
    if (data.museum.enabled && (!data.museum.sourceChannelId || !data.museum.outputChannelId)) {
      throw new Error("Configura ambos canales del museo antes de activarlo.");
    }
  }
  if (patch.suggestions && typeof patch.suggestions === "object") {
    const value = patch.suggestions;
    if (value.enabled !== undefined) data.suggestions.enabled = value.enabled === true;
    if (value.cooldownSeconds !== undefined) {
      const seconds = Number(value.cooldownSeconds);
      if (!Number.isInteger(seconds) || seconds < 60 || seconds > 3600) throw new Error("La pausa de sugerencias debe estar entre 60 y 3600 segundos.");
      data.suggestions.cooldownSeconds = seconds;
    }
  }
  await saveStore();
  return getWebMultiServerSettings(guildId);
}

const isAdmin = interaction => Boolean(
  interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ||
  interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)
);
const makeEmbed = (title, description) => new EmbedBuilder()
  .setColor(0xE8A8D8).setTitle(title).setDescription(description)
  .setThumbnail("https://molly.go.altare.global/assets/molly-avatar.webp")
  .setFooter({ text: "Molly • Comunidad multi-servidor" });
const clip = (value, max = 1800) => String(value || "").slice(0, max);

// =============================================================
// 🧭 INTERACTIVE CONFIGURATION PANEL
// Administrators configure each module from this ephemeral panel.
// =============================================================

function panelPayload(guildId, page = "anonymous") {
  const data = guildConfig(guildId);
  const pageOptions = [
    { label: "Mensajes anónimos", value: "anonymous", emoji: "🕊️" },
    { label: "Respuestas automáticas", value: "autoreply", emoji: "💬" },
    { label: "Museo comunitario", value: "museum", emoji: "🏛️" },
    { label: "Autoroles y permroles", value: "roles", emoji: "🎭" },
    { label: "Sugerencias a programadores", value: "suggestions", emoji: "💡" }
  ];
  const selector = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder().setCustomId("molly_tools_page")
      .setPlaceholder("Elegí el módulo que querés configurar")
      .addOptions(pageOptions.map(option => ({ ...option, default: option.value === page })))
  );
  const rows = [selector];
  let description = "";

  if (page === "anonymous") {
    description = "**Mensajes anónimos**\nCanal: " + (data.anonymous.channelId ? "<#" + data.anonymous.channelId + ">" : "Sin configurar") +
      "\nEstado: **" + (data.anonymous.enabled ? "Activado" : "Desactivado") + "**" +
      "\nTítulo: **" + clip(data.anonymous.title, 100) + "**" +
      "\nPie: **" + clip(data.anonymous.footer, 150) + "**" +
      "\nPausa por persona: **" + data.anonymous.cooldownSeconds + " segundos**\n\nUsa /anonymous para publicar sin mostrar tu identidad. Desde aquí puedes cambiar el canal, la presentación y el tiempo entre envíos.";
    rows.push(new ActionRowBuilder().addComponents(
      new ChannelSelectMenuBuilder().setCustomId("molly_tools_anonymous_channel")
        .setPlaceholder("Elegí el canal de mensajes anónimos").setChannelTypes(ChannelType.GuildText)
    ));
    rows.push(new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("molly_tools_toggle:anonymous")
        .setLabel(data.anonymous.enabled ? "Desactivar mensajes anónimos" : "Activar mensajes anónimos")
        .setEmoji(data.anonymous.enabled ? "🔕" : "🕊️")
        .setStyle(data.anonymous.enabled ? ButtonStyle.Danger : ButtonStyle.Success),
      new ButtonBuilder().setCustomId("molly_tools_anonymous_design").setLabel("Editar presentación").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("molly_tools_anonymous_cooldown").setLabel("Cambiar pausa").setStyle(ButtonStyle.Secondary)
    ));
  } else if (page === "autoreply") {
    description = "**Respuestas automáticas exactas**\nReglas configuradas: **" + data.autoReplies.length + "**\n\nUna regla solo responde si el mensaje completo coincide con el disparador. No responde si la palabra aparece dentro de otra frase.\n\nEjemplo: `Que` → `so` ✓ · `Que pasa con los leopardos` → sin respuesta · `Queremos` → sin respuesta.";
    rows.push(new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("molly_tools_autoreply_add").setLabel("Añadir regla").setEmoji("➕").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("molly_tools_autoreply_list").setLabel("Ver reglas").setEmoji("📋").setStyle(ButtonStyle.Secondary)
    ));
    if (data.autoReplies.length) {
      const ruleOptions = data.autoReplies.slice(0, 25).map((rule, index) => ({
        label: clip(rule.trigger, 90), value: String(index),
        description: "Respuesta: " + clip(rule.response, 80)
      }));
      rows.push(new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder().setCustomId("molly_tools_autoreply_edit")
          .setPlaceholder("Seleccioná una regla para editar").addOptions(ruleOptions)
      ));
      rows.push(new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder().setCustomId("molly_tools_autoreply_remove")
          .setPlaceholder("Seleccioná una regla para eliminar").addOptions(ruleOptions)
      ));
    }
  } else if (page === "museum") {
    const museum = data.museum;
    description = "**Museo comunitario**\nCanal observado: " + (museum.sourceChannelId ? "<#" + museum.sourceChannelId + ">" : "Sin configurar") +
      "\nCanal de exposición: " + (museum.outputChannelId ? "<#" + museum.outputChannelId + ">" : "Sin configurar") +
      "\nReacción: " + museum.emoji + "\nEstado: **" + (museum.enabled ? "Activado" : "Desactivado") +
      "**\n\nCuando una publicación recibe la reacción elegida, Molly crea una ficha en el museo y actualiza el contador de estrellas.";
    rows.push(new ActionRowBuilder().addComponents(
      new ChannelSelectMenuBuilder().setCustomId("molly_tools_museum_source")
        .setPlaceholder("1 · Canal donde se publican los mensajes").setChannelTypes(ChannelType.GuildText)
    ));
    rows.push(new ActionRowBuilder().addComponents(
      new ChannelSelectMenuBuilder().setCustomId("molly_tools_museum_output")
        .setPlaceholder("2 · Canal donde se expondrán").setChannelTypes(ChannelType.GuildText)
    ));
    rows.push(new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("molly_tools_museum_emoji").setLabel("Cambiar emoji").setEmoji("⭐").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("molly_tools_toggle:museum")
        .setLabel(museum.enabled ? "Desactivar museo" : "Activar museo")
        .setStyle(museum.enabled ? ButtonStyle.Danger : ButtonStyle.Success)
    ));
  } else if (page === "roles") {
    description = "**Autoroles y roles permanentes**\nAutoroles asignados al entrar: " + data.roles.autoRoleIds.length +
      "\nRoles permanentes: " + data.roles.persistentRoleIds.length +
      "\nRestauración automática: **" + (data.roles.persistentEnabled ? "Activada" : "Desactivada") + "**" +
      "\n\nLos autoroles se asignan automáticamente cuando una persona entra al servidor (puedes elegir varios, hasta cinco). Los roles permanentes se guardan al salir y se restauran al volver a entrar. Para asignaciones manuales también puedes usar m;roles add o m;roles remove.";
    rows.push(new ActionRowBuilder().addComponents(
      new RoleSelectMenuBuilder().setCustomId("molly_tools_roles_auto")
        .setPlaceholder("Elegí hasta 5 autoroles").setMinValues(0).setMaxValues(5)
    ));
    rows.push(new ActionRowBuilder().addComponents(
      new RoleSelectMenuBuilder().setCustomId("molly_tools_roles_persistent")
        .setPlaceholder("Elegí hasta 5 roles permanentes").setMinValues(0).setMaxValues(5)
    ));
    rows.push(new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("molly_tools_toggle:persistent")
        .setLabel(data.roles.persistentEnabled ? "Desactivar roles permanentes" : "Activar roles permanentes")
        .setStyle(data.roles.persistentEnabled ? ButtonStyle.Danger : ButtonStyle.Success)
    ));
  } else if (page === "suggestions") {
    description = "**Sugerencias para el equipo de Molly**\nEstado: **" + (data.suggestions.enabled ? "Activado" : "Desactivado") +
      "**\nPausa por persona: **" + data.suggestions.cooldownSeconds + " segundos**" +
      "\nDestino: mensajes privados del equipo de Molly.\n\nLas sugerencias no se publican en el servidor. Puedes pausar su recepción o cambiar el tiempo mínimo entre envíos.";
    rows.push(new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("molly_tools_toggle:suggestions")
        .setLabel(data.suggestions.enabled ? "Desactivar sugerencias" : "Activar sugerencias")
        .setStyle(data.suggestions.enabled ? ButtonStyle.Danger : ButtonStyle.Success),
      new ButtonBuilder().setCustomId("molly_tools_suggestions_cooldown")
        .setLabel("Cambiar pausa").setStyle(ButtonStyle.Secondary)
    ));
  } else {
    description = "**Configuración de comunidad**\nSelecciona un módulo en el menú para editar los ajustes disponibles.";
  }

  return { embeds: [makeEmbed("🐾 Molly • Configuración de comunidad", description)], components: rows };
}


// =============================================================
// 🧾 SLASH COMMANDS
// The setup command is for administrators; anonymous posts and
// suggestions are available to regular members in their server.
// =============================================================

export const multiServerSlashCommands = [
  new SlashCommandBuilder().setName("configure")
    .setDescription("Abre los ajustes agrupados de Molly para este servidor.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(s=>s.setName("welcome").setDescription("Configura la bienvenida pública, privada o ambas."))
    .addSubcommand(s=>s.setName("goodbye").setDescription("Configura la despedida pública, privada o ambas."))
    .addSubcommand(s=>s.setName("community").setDescription("Abre mensajes de comunidad, invitaciones, alianzas y formularios."))
    .addSubcommand(s=>s.setName("security").setDescription("Abre seguridad, verificación y moderación."))
    .addSubcommand(s=>s.setName("progress").setDescription("Configura experiencia, rangos y recompensas del servidor."))
    .addSubcommand(s=>s.setName("roles").setDescription("Abre todos los ajustes de roles y asignaciones."))
    .addSubcommand(s=>s.setName("support").setDescription("Configura tickets, solicitudes y formularios de soporte."))
    .addSubcommand(s=>s.setName("economy").setDescription("Abre la configuración del mercado y la economía."))
    .addSubcommand(s=>s.setName("server").setDescription("Configura la ficha pública, los registros y los bumps."))
    .addSubcommand(s=>s.setName("tools").setDescription("Abre embeds, contadores, conteo y utilidades."))
    .addSubcommand(s=>s.setName("entertainment").setDescription("Configura mensajes anónimos, respuestas automáticas y el museo.")),
  new SlashCommandBuilder().setName("roles")
    .setDescription("Administra los roles del servidor o abre su panel de configuración.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand(sub => sub.setName("add").setDescription("Asigna un rol a una persona o a los miembros que puedas gestionar.")
      .addRoleOption(o => o.setName("role").setDescription("Rol que se asignará.").setRequired(true))
      .addUserOption(o => o.setName("user").setDescription("Persona destinataria; déjalo vacío para aplicarlo a los miembros que puedas gestionar.").setRequired(false)))
    .addSubcommand(sub => sub.setName("remove").setDescription("Elige uno o varios roles para retirarlos.")
      .addUserOption(o => o.setName("user").setDescription("Persona destinataria; déjalo vacío para aplicarlo a los miembros que puedas gestionar.").setRequired(false)))
    .addSubcommand(sub => sub.setName("setup").setDescription("Abre la sección Roles del dashboard principal.")),
  new SlashCommandBuilder().setName("anonymous")
    .setDescription("Publica un mensaje anónimo en el canal configurado de este servidor.")
    .addStringOption(option => option.setName("message").setDescription("Texto que se publicará sin mostrar tu identidad.").setMaxLength(1800).setRequired(true)),
  new SlashCommandBuilder().setName("suggestion")
    .setDescription("Envía una idea privada al equipo de Molly; no se publica en tu servidor.")
    .addStringOption(option => option.setName("idea").setDescription("Describe la mejora o el problema que quieres compartir con el equipo.").setMaxLength(1800).setRequired(true))
].map(command => command.toJSON());

// =============================================================
// 🕊️ ANONYMOUS MESSAGES
// The sender is not included in the public message and is not saved.
// =============================================================

const MAX_BULK_ROLE_TARGETS = 1000;

async function fetchRoleTargets(guild, targetUserId = null) {
  if (targetUserId) {
    const member = await guild.members.fetch(targetUserId).catch(() => null);
    return member
      ? { members: [member], error: null }
      : { members: null, error: "No encontré a esa persona en este servidor." };
  }

  const fetched = await guild.members.fetch().catch(() => null);
  if (!fetched) {
    return {
      members: null,
      error: "No pude obtener la lista de miembros. Molly necesita acceso a la lista de miembros del servidor."
    };
  }

  const members = [...fetched.values()].filter(member => !member.user.bot);
  if (members.length > MAX_BULK_ROLE_TARGETS) {
    return {
      members: null,
      error: "La operación masiva supera el límite de " + MAX_BULK_ROLE_TARGETS.toLocaleString("es-CO") +
        " miembros por ejecución. Indica una persona concreta para limitar el cambio."
    };
  }
  return { members, error: null };
}

async function handleRoleManagementCommand(interaction) {
  if (!interaction.guild) {
    await interaction.reply({ content: "Este comando solo funciona dentro de un servidor.", ephemeral: true });
    return;
  }

  const guild = interaction.guild;
  const canManage = interaction.memberPermissions?.has(PermissionFlagsBits.ManageRoles) ||
    interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ||
    guild.ownerId === interaction.user.id;
  if (!canManage) {
    await interaction.reply({ content: "Necesitas el permiso Gestionar roles para usar este comando.", ephemeral: true });
    return;
  }

  const action = interaction.options.getSubcommand();
  const targetUser = interaction.options.getUser("user");
  if (targetUser?.bot) {
    await interaction.reply({ content: "Selecciona a una persona, no a una aplicación o bot.", ephemeral: true });
    return;
  }

  const targetId = targetUser?.id || "all";
  const targetLabel = targetUser ? "<@" + targetUser.id + ">" : "los miembros que puedes administrar";

  if (action === "remove") {
    const selector = new RoleSelectMenuBuilder()
      .setCustomId("molly_roles_remove:" + targetId)
      .setPlaceholder("Selecciona uno o varios roles para quitar")
      .setMinValues(1)
      .setMaxValues(25);
    await interaction.reply({
      content: "Selecciona los roles que quieres quitar. Puedes elegir hasta 25 en una sola operación.\nDestino: " + targetLabel + ".",
      components: [new ActionRowBuilder().addComponents(selector)],
      ephemeral: true
    });
    return;
  }

  const role = interaction.options.getRole("role", true);
  const botMember = guild.members.me || await guild.members.fetchMe().catch(() => null);
  const actorMember = await guild.members.fetch(interaction.user.id).catch(() => null);
  const isOwner = guild.ownerId === interaction.user.id;
  const isAdminUser = interaction.memberPermissions?.has(PermissionFlagsBits.Administrator);

  if (!botMember?.permissions.has(PermissionFlagsBits.ManageRoles) ||
      role.managed || role.id === guild.id || role.position >= botMember.roles.highest.position) {
    await interaction.reply({
      content: "No puedo gestionar ese rol. Comprueba que Molly tenga Gestionar roles y que el rol esté por debajo de su rol más alto.",
      ephemeral: true
    });
    return;
  }
  if (!isOwner && !isAdminUser &&
      (!actorMember || role.position >= actorMember.roles.highest.position)) {
    await interaction.reply({
      content: "No puedes gestionar un rol que esté al mismo nivel o por encima de tu rol más alto.",
      ephemeral: true
    });
    return;
  }

  await interaction.deferReply({ ephemeral: true });
  const resolved = await fetchRoleTargets(guild, targetUser?.id || null);
  if (resolved.error) {
    await interaction.editReply(resolved.error);
    return;
  }

  let changed = 0, unchanged = 0, skipped = 0, failed = 0;
  for (const member of resolved.members) {
    if (!isOwner && !isAdminUser && member.id !== interaction.user.id &&
        member.roles.highest.position >= (actorMember?.roles.highest.position ?? 0)) {
      skipped++;
      continue;
    }
    if (member.roles.cache.has(role.id)) {
      unchanged++;
      continue;
    }
    try {
      await member.roles.add(role, "Gestión de roles mediante Molly");
      changed++;
    } catch (error) {
      failed++;
      console.warn("[MOLLY] No se pudo asignar el rol " + role.id + " a " + member.id + " en " + guild.id + ":", error.message);
    }
  }

  await interaction.editReply(
    "**Asignación de roles completada**\nRol: <@&" + role.id + ">\nDestino: " + targetLabel +
    "\nModificados: **" + changed + "** · Sin cambios: **" + unchanged +
    "** · Omitidos por jerarquía: **" + skipped + "** · Errores: **" + failed + "**"
  );
}

const anonymousCooldowns = new Map();
async function publishAnonymous(interaction) {
  const cooldownKey = interaction.guild.id + ":" + interaction.user.id;
  const lastSent = anonymousCooldowns.get(cooldownKey) || 0;
  const data = guildConfig(interaction.guild.id);
  const cooldownMs = Math.min(600, Math.max(10, Number(data.anonymous.cooldownSeconds) || 30)) * 1000;
  const remainingMs = cooldownMs - (Date.now() - lastSent);
  if (remainingMs > 0) {
    await interaction.reply({ content: "Esperá " + Math.ceil(remainingMs / 1000) + " segundos antes de enviar otro mensaje anónimo.", ephemeral: true });
    return;
  }
  if (!data.anonymous.enabled || !data.anonymous.channelId) {
    await interaction.reply({ content: "Los mensajes anónimos todavía no están configurados en este servidor.", ephemeral: true });
    return;
  }
  const channel = await interaction.guild.channels.fetch(data.anonymous.channelId).catch(() => null);
  if (!channel?.isTextBased()) {
    await interaction.reply({ content: "El canal de mensajes anónimos ya no existe. Avisale a un administrador.", ephemeral: true });
    return;
  }
  const body = clip(interaction.options.getString("message", true).trim(), 1800);
  if (!body) {
    await interaction.reply({ content: "Escribí un mensaje antes de enviarlo.", ephemeral: true });
    return;
  }
  const embed = makeEmbed(data.anonymous.title || "🕊️ Mensaje anónimo", body)
    .setFooter({ text: data.anonymous.footer || "Molly · Mensajes anónimos" });
  await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
  anonymousCooldowns.set(cooldownKey, Date.now());
  await interaction.reply({ content: "✅ Tu mensaje anónimo fue publicado.", ephemeral: true });
}

// =============================================================
// 💡 SUGGESTIONS TO THE PROGRAMMERS
// Suggestions are sent privately to the configured maintainer IDs.
// The sender is identified to maintainers so they can ask follow-up questions.
// =============================================================

const suggestionCooldowns = new Map();
async function sendSuggestion(interaction) {
  const key = interaction.guild.id + ":" + interaction.user.id;
  const settings = guildConfig(interaction.guild.id).suggestions;
  if (!settings.enabled) {
    await interaction.reply({ content: "El envío de sugerencias está pausado en este servidor.", ephemeral: true });
    return;
  }
  const lastSent = suggestionCooldowns.get(key) || 0;
  const cooldownMs = Math.min(3600, Math.max(60, Number(settings.cooldownSeconds) || 300)) * 1000;
  const remainingMs = cooldownMs - (Date.now() - lastSent);
  if (remainingMs > 0) {
    await interaction.reply({ content: "Podés enviar otra sugerencia dentro de " + Math.ceil(remainingMs / 60_000) + " minutos.", ephemeral: true });
    return;
  }
  const idea = clip(interaction.options.getString("idea", true).trim(), 1800);
  if (!idea) {
    await interaction.reply({ content: "Escribí tu idea antes de enviarla.", ephemeral: true });
    return;
  }
  const embed = makeEmbed("💡 Nueva sugerencia para Molly", idea)
    .addFields(
      { name: "Servidor", value: clip(interaction.guild.name, 100), inline: true },
      { name: "Propuesta por", value: interaction.user.tag + " (" + interaction.user.id + ")", inline: false }
    )
    .setTimestamp();
  let delivered = 0;
  for (const programmerId of PROGRAMMER_IDS) {
    const programmer = await interaction.client.users.fetch(programmerId).catch(() => null);
    if (programmer && await programmer.send({ embeds: [embed] }).then(() => true).catch(() => false)) delivered++;
  }
  if (!delivered) {
    await interaction.reply({ content: "No pude entregar la sugerencia al equipo en este momento. Intentá nuevamente más tarde.", ephemeral: true });
    return;
  }
  suggestionCooldowns.set(key, Date.now());
  await interaction.reply({ content: "✅ Tu sugerencia fue enviada al equipo de Molly. ¡Gracias por ayudar a mejorar el bot!", ephemeral: true });
}

// =============================================================
// 💬 EXACT-MATCH AUTO REPLIES
// Normalize case and outer whitespace, then compare the entire message.
// This deliberately does not match substrings or words inside sentences.
// =============================================================

function normalizeTrigger(value) {
  return String(value || "").normalize("NFKC").trim().toLocaleLowerCase("es");
}

export async function handleMultiServerPrefix(message, commandName, args = []) {
  const name=String(commandName||"").toLowerCase();
  if(name==="roles") return handleRolePrefix(message,args);
  if(!["anonymous","suggestion"].includes(name))return false;
  if(!message.guild){
    await message.reply("This command needs to be used inside a server.").catch(()=>{});
    return true;
  }
  const guild=message.guild,user=message.author;
  if(name==="anonymous"){
    const cooldownKey=guild.id+":"+user.id;
    const lastSent=anonymousCooldowns.get(cooldownKey)||0;
    if(Date.now()-lastSent<30_000){
      await message.reply("Wait 30 seconds before sending another anonymous message.").catch(()=>{});
      return true;
    }
    const data=guildConfig(guild.id);
    if(!data.anonymous.enabled||!data.anonymous.channelId){
      await message.reply("Anonymous messages are not configured in this server yet.").catch(()=>{});
      return true;
    }
    const channel=await guild.channels.fetch(data.anonymous.channelId).catch(()=>null);
    if(!channel?.isTextBased()){
      await message.reply("The anonymous message channel no longer exists. Please notify a server administrator.").catch(()=>{});
      return true;
    }
    const body=clip(args.join(" ").trim(),1800);
    if(!body){
      await message.reply("Write a message after m;anonimo before sending it.").catch(()=>{});
      return true;
    }
    await channel.send({embeds:[makeEmbed("🕊️ Anonymous message",body)],allowedMentions:{parse:[]}});
    anonymousCooldowns.set(cooldownKey,Date.now());
    await message.reply("Your anonymous message has been published.").catch(()=>{});
    return true;
  }
  const key=guild.id+":"+user.id;
  const lastSent=suggestionCooldowns.get(key)||0;
  if(Date.now()-lastSent<5*60_000){
    await message.reply("You can send another suggestion in a few minutes. Thanks for your patience!").catch(()=>{});
    return true;
  }
  const idea=clip(args.join(" ").trim(),1800);
  if(!idea){
    await message.reply("Write your idea after m;sugerencia before sending it.").catch(()=>{});
    return true;
  }
  const embed=makeEmbed("💡 New suggestion for Molly",idea)
    .addFields(
      {name:"Server",value:clip(guild.name,100),inline:true},
      {name:"Suggested by",value:user.tag+" ("+user.id+")",inline:false}
    ).setTimestamp();
  let delivered=0;
  for(const programmerId of PROGRAMMER_IDS){
    const programmer=await message.client.users.fetch(programmerId).catch(()=>null);
    if(programmer&&await programmer.send({embeds:[embed]}).then(()=>true).catch(()=>false))delivered++;
  }
  if(!delivered){
    await message.reply("I couldn't deliver your suggestion to Molly's team. Please try again later.").catch(()=>{});
    return true;
  }
  suggestionCooldowns.set(key,Date.now());
  await message.reply("Your suggestion was sent to Molly's team. Thanks for helping improve the bot!").catch(()=>{});
  return true;
}

export async function handleMultiServerMessage(message) {
  if (!message.guild || message.author.bot || !message.content?.trim()) return false;
  const data = guildConfig(message.guild.id);
  const normalizedMessage = normalizeTrigger(message.content);
  const rule = data.autoReplies.find(item => normalizeTrigger(item.trigger) === normalizedMessage);
  if (!rule) return false;
  await message.reply({
    content: clip(rule.response, 1800),
    allowedMentions: { parse: [] }
  }).catch(error => console.error("[MOLLY] No se pudo enviar una respuesta automática:", error.message));
  // Continue the normal message pipeline so XP, AFK and other modules still run.
  return false;
}

// =============================================================
// 🏛️ COMMUNITY MUSEUM
// Track one selected reaction per source post and update one summary
// message in the museum channel instead of creating duplicate entries.
// =============================================================

function reactionMatches(reaction, configuredEmoji) {
  const wanted = String(configuredEmoji || "⭐").trim();
  const actual = reaction.emoji.toString();
  if (actual === wanted) return true;
  if (reaction.emoji.name === wanted) return true;
  const custom = wanted.match(/^<a?:[^:]+:(\d+)>$/);
  return Boolean(custom && reaction.emoji.id === custom[1]);
}

async function updateMuseumPost(reaction) {
  const message = reaction.message;
  const guild = message.guild;
  if (!guild || message.author?.bot) return;
  const data = guildConfig(guild.id);
  const museum = data.museum;
  if (!museum.enabled || !museum.sourceChannelId || !museum.outputChannelId) return;
  if (message.channelId !== museum.sourceChannelId || !reactionMatches(reaction, museum.emoji)) return;

  const count = reaction.count || 0;
  const existing = museum.posts[message.id];
  const output = await guild.channels.fetch(museum.outputChannelId).catch(() => null);
  if (!output?.isTextBased()) return;

  // Remove the museum card if the selected reaction count returns to zero.
  if (count < 1) {
    if (existing?.messageId) await output.messages.delete(existing.messageId).catch(() => {});
    delete museum.posts[message.id];
    await saveStore();
    return;
  }

  const author = message.author;
  const description = clip(message.content || "[Publicación sin texto]", 3000);
  const card = new EmbedBuilder().setColor(0xE8A8D8).setTitle("🏛️ Museo comunitario")
    .setDescription(description)
    .addFields(
      { name: "Publicado por", value: clip(author?.tag || "Usuario", 100), inline: true },
      { name: "Reconocimientos", value: museum.emoji + " **" + count + "**", inline: true },
      { name: "Publicación original", value: "[Ver mensaje](" + message.url + ")" }
    )
    .setFooter({ text: guild.name + " • Museo de la comunidad" });

  let museumMessage = existing?.messageId ? await output.messages.fetch(existing.messageId).catch(() => null) : null;
  if (museumMessage) {
    await museumMessage.edit({ embeds: [card], allowedMentions: { parse: [] } }).catch(() => {});
  } else {
    museumMessage = await output.send({ embeds: [card], allowedMentions: { parse: [] } }).catch(() => null);
    if (museumMessage) museum.posts[message.id] = { messageId: museumMessage.id, channelId: output.id };
  }
  await saveStore();
}

export async function handleMuseumReactionAdd(reaction, user) {
  if (user?.bot) return;
  if (reaction.partial) reaction = await reaction.fetch().catch(() => null);
  if (!reaction?.message) return;
  if (reaction.message.partial) await reaction.message.fetch().catch(() => null);
  if (!reaction.message?.guild) return;
  await updateMuseumPost(reaction);
}
export async function handleMuseumReactionRemove(reaction, user) {
  if (user?.bot) return;
  if (reaction.partial) reaction = await reaction.fetch().catch(() => null);
  if (!reaction?.message) return;
  if (reaction.message.partial) await reaction.message.fetch().catch(() => null);
  if (!reaction.message?.guild) return;
  await updateMuseumPost(reaction);
}

// =============================================================
// 🎭 AUTOMATIC AND PERSISTENT ROLES
// Auto roles are assigned on every join. Persistent roles are stored
// before a member leaves and restored when that member rejoins.
// =============================================================

async function addConfiguredRoles(member, roleIds, reason) {
  const botMember = member.guild.members.me;
  if (!botMember?.permissions.has(PermissionFlagsBits.ManageRoles)) return;
  for (const roleId of [...new Set(roleIds || [])]) {
    const role = await member.guild.roles.fetch(roleId).catch(() => null);
    if (!role || role.managed || role.id === member.guild.id || role.position >= botMember.roles.highest.position) continue;
    if (!member.roles.cache.has(role.id)) await member.roles.add(role, reason).catch(error =>
      console.warn("[MOLLY] No se pudo asignar el rol " + role.id + " en " + member.guild.id + ":", error.message)
    );
  }
}

export async function handleMultiServerMemberAdd(member) {
  const data = guildConfig(member.guild.id);
  const savedRoles = data.roles.persistentEnabled ? (data.persistentMembers[member.id] || []) : [];
  await addConfiguredRoles(member, [...data.roles.autoRoleIds, ...savedRoles], "Autoroles y permroles de Molly");
  // Keep the persistent role record after a rejoin, so another departure is safe.
  if (savedRoles.length) await saveStore();
}

export async function handleMultiServerMemberRemove(member) {
  const data = guildConfig(member.guild.id);
  if (!data.roles.persistentEnabled) return;
  const persistentSet = new Set(data.roles.persistentRoleIds);
  const rolesToRestore = member.roles.cache.filter(role => persistentSet.has(role.id)).map(role => role.id);
  if (rolesToRestore.length) data.persistentMembers[member.id] = rolesToRestore;
  else if (!data.persistentMembers[member.id]) data.persistentMembers[member.id] = [];
  await saveStore();
}

// =============================================================
// 🧩 INTERACTION ROUTER
// Every configuration action checks Manage Server permission and
// always reads/writes settings using the interaction's guild ID.
// =============================================================

async function handleRoleRemovalSelection(interaction) {
  if (!interaction.guild) return false;

  const canManage = interaction.memberPermissions?.has(PermissionFlagsBits.ManageRoles) ||
    interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ||
    interaction.guild.ownerId === interaction.user.id;
  if (!canManage) {
    await interaction.reply({ content: "Necesitas el permiso Gestionar roles para quitar roles.", ephemeral: true });
    return true;
  }

  const targetId = interaction.customId.slice("molly_roles_remove:".length);
  if (targetId !== "all" && !/^\d{17,20}$/.test(targetId)) {
    await interaction.reply({ content: "Esta selección no tiene un destino válido. Vuelve a ejecutar /roles remove.", ephemeral: true });
    return true;
  }

  const botMember = interaction.guild.members.me || await interaction.guild.members.fetchMe().catch(() => null);
  const actorMember = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
  const isOwner = interaction.guild.ownerId === interaction.user.id;
  const isAdminUser = interaction.memberPermissions?.has(PermissionFlagsBits.Administrator);

  if (!botMember?.permissions.has(PermissionFlagsBits.ManageRoles)) {
    await interaction.reply({ content: "Molly necesita el permiso Gestionar roles.", ephemeral: true });
    return true;
  }

  const roles = [];
  for (const roleId of interaction.values) {
    const role = await interaction.guild.roles.fetch(roleId).catch(() => null);
    if (!role || role.managed || role.id === interaction.guild.id || role.position >= botMember.roles.highest.position) continue;
    if (!isOwner && !isAdminUser && (!actorMember || role.position >= actorMember.roles.highest.position)) continue;
    roles.push(role);
  }

  if (!roles.length) {
    await interaction.update({
      content: "No hay roles seleccionados que Molly y tú puedan gestionar según la jerarquía del servidor.",
      components: []
    });
    return true;
  }

  await interaction.deferUpdate();
  const resolved = await fetchRoleTargets(interaction.guild, targetId === "all" ? null : targetId);
  if (resolved.error) {
    await interaction.editReply({ content: resolved.error, components: [] });
    return true;
  }

  let changed = 0, unchanged = 0, skipped = 0, failed = 0;
  for (const member of resolved.members) {
    if (!isOwner && !isAdminUser && member.id !== interaction.user.id &&
        member.roles.highest.position >= (actorMember?.roles.highest.position ?? 0)) {
      skipped++;
      continue;
    }
    const removable = roles.filter(role => member.roles.cache.has(role.id));
    if (!removable.length) {
      unchanged += roles.length;
      continue;
    }
    try {
      await member.roles.remove(removable, "Gestión múltiple de roles mediante Molly");
      changed += removable.length;
      unchanged += roles.length - removable.length;
    } catch (error) {
      failed += removable.length;
      console.warn("[MOLLY] No se pudieron quitar varios roles a " + member.id + " en " + interaction.guild.id + ":", error.message);
    }
  }

  await interaction.editReply({
    content: "**Retirada de roles completada**\nRoles seleccionados: **" + roles.length +
      "**\nDestino: " + (targetId === "all" ? "los miembros que puedes administrar" : "<@" + targetId + ">") +
      "\nRetirados: **" + changed + "** · Sin cambios: **" + unchanged +
      "** · Omitidos por jerarquía: **" + skipped + "** · Errores: **" + failed + "**",
    components: []
  });
  return true;
}

export async function handleRolePrefix(message, args = []) {
  if (!message.guild) {
    await message.reply("Este comando solo funciona dentro de un servidor.");
    return true;
  }

  const actorPermissions = message.member?.permissions;
  const canManage = actorPermissions?.has(PermissionFlagsBits.ManageRoles) ||
    actorPermissions?.has(PermissionFlagsBits.Administrator) ||
    message.guild.ownerId === message.author.id;
  if (!canManage) {
    await message.reply("Necesitas el permiso **Gestionar roles** para usar este comando.");
    return true;
  }

  const actionRaw = String(args[0] || "").toLowerCase();
  const action = ["add","añadir","agregar","give","dar"].includes(actionRaw) ? "add" :
    ["remove","quitar","retirar","take"].includes(actionRaw) ? "remove" : null;
  if (!action) {
    await message.reply("Uso: **m;roles add @rol [@usuario]** o **m;roles remove @rol1 @rol2 [@usuario]**. Si omites la persona, se aplica a los miembros que puedes administrar.");
    return true;
  }

  const targetUser = message.mentions.users.first() || null;
  if (targetUser?.bot) {
    await message.reply("Selecciona a una persona, no a una aplicación o bot.");
    return true;
  }

  const roles = [...message.mentions.roles.values()];
  if (!roles.length) {
    await message.reply("Menciona al menos un rol. Ejemplo: **m;roles add @Miembro**.");
    return true;
  }
  if (action === "add" && roles.length > 1) {
    await message.reply("Para asignar un rol por comando, menciona solo uno. Para retirar puedes mencionar varios.");
    return true;
  }

  const guild = message.guild;
  const botMember = guild.members.me || await guild.members.fetchMe().catch(() => null);
  const actorMember = message.member || await guild.members.fetch(message.author.id).catch(() => null);
  const isOwner = guild.ownerId === message.author.id;
  const isAdminUser = actorMember?.permissions?.has(PermissionFlagsBits.Administrator);

  if (!botMember?.permissions.has(PermissionFlagsBits.ManageRoles)) {
    await message.reply("Molly necesita el permiso **Gestionar roles**.");
    return true;
  }

  const manageableRoles = roles.filter(role =>
    !role.managed && role.id !== guild.id &&
    role.position < botMember.roles.highest.position &&
    (isOwner || isAdminUser || role.position < (actorMember?.roles.highest.position || 0))
  );
  if (manageableRoles.length !== roles.length) {
    await message.reply("Hay roles que Molly no puede gestionar por permisos, integración o jerarquía. No se realizó ningún cambio.");
    return true;
  }

  const resolved = await fetchRoleTargets(guild, targetUser?.id || null);
  if (resolved.error) {
    await message.reply(resolved.error);
    return true;
  }

  let changed = 0, unchanged = 0, skipped = 0, failed = 0;
  for (const member of resolved.members) {
    if (!isOwner && !isAdminUser && member.id !== message.author.id &&
        member.roles.highest.position >= (actorMember?.roles.highest.position || 0)) {
      skipped++;
      continue;
    }
    for (const role of manageableRoles) {
      const hasRole = member.roles.cache.has(role.id);
      if ((action === "add" && hasRole) || (action === "remove" && !hasRole)) {
        unchanged++;
        continue;
      }
      try {
        if (action === "add") await member.roles.add(role, "Gestión de roles mediante comando con prefijo");
        else await member.roles.remove(role, "Gestión de roles mediante comando con prefijo");
        changed++;
      } catch (error) {
        failed++;
        console.warn("[MOLLY][PREFIX ROLES] No se pudo modificar " + role.id + " en " + member.id + ":", error.message);
      }
    }
  }

  const targetLabel = targetUser ? "<@" + targetUser.id + ">" : "los miembros que puedes administrar";
  await message.reply(
    "**Gestión de roles completada**\nAcción: " + (action === "add" ? "asignar" : "quitar") +
    "\nRoles: " + manageableRoles.map(role => "<@&" + role.id + ">").join(", ") +
    "\nDestino: " + targetLabel +
    "\nModificados: **" + changed + "** · Sin cambios: **" + unchanged +
    "** · Omitidos por jerarquía: **" + skipped + "** · Errores: **" + failed + "**",
    { allowedMentions: { parse: [] } }
  );
  return true;
}

export async function handleMultiServerInteraction(interaction) {
  if (interaction.isChatInputCommand() && interaction.commandName === "roles") {
    const action=interaction.options.getSubcommand();
    if (action==="add" || action==="remove") {
      await handleRoleManagementCommand(interaction);
      return true;
    }
    // /roles setup is routed by the main dashboard controller below.
    if (action==="setup") return false;
  }
  if (interaction.isChatInputCommand() && interaction.commandName === "configure") {
    const section = interaction.options.getSubcommand();
    if (section === "entertainment") {
      if (!interaction.guild || !isAdmin(interaction)) {
        await interaction.reply({ content: "Necesitás el permiso Administrar servidor para editar estos módulos.", ephemeral: true });
        return true;
      }
      await interaction.reply({ ...panelPayload(interaction.guild.id, "anonymous"), ephemeral: true });
      return true;
    }
  }
  if (interaction.isChatInputCommand()) {
    if (["social-config","community-setup"].includes(interaction.commandName)) {
      if (!interaction.guild || !isAdmin(interaction)) {
        await interaction.reply({ content: "Necesitás el permiso Gestionar servidor para configurar estos módulos.", ephemeral: true });
        return true;
      }
      await interaction.reply({ ...panelPayload(interaction.guild.id), ephemeral: true });
      return true;
    }
    if (interaction.commandName === "anonymous") {
      if (!interaction.guild) {
        await interaction.reply({ content: "Este comando solo funciona dentro de un servidor.", ephemeral: true });
        return true;
      }
      await publishAnonymous(interaction);
      return true;
    }
    if (interaction.commandName === "suggestion") {
      if (!interaction.guild) {
        await interaction.reply({ content: "Este comando solo funciona dentro de un servidor.", ephemeral: true });
        return true;
      }
      await sendSuggestion(interaction);
      return true;
    }
  }

  // Main dashboard shortcut: open this module's own interactive sub-panel.
  if (interaction.isButton() && ["molly_dash_open_community_tools","molly_dash_open_role_management"].includes(interaction.customId)) {
    const rolePanel=interaction.customId==="molly_dash_open_role_management";
    const canManageRoles=interaction.memberPermissions?.has(PermissionFlagsBits.ManageRoles) ||
      interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ||
      interaction.guild?.ownerId===interaction.user.id;
    if (!interaction.guild || (rolePanel ? !canManageRoles : !isAdmin(interaction))) {
      await interaction.reply({ content: rolePanel
        ? "Necesitás Gestionar roles para abrir esta configuración."
        : "Necesitás Gestionar servidor para abrir esta configuración.", ephemeral: true });
      return true;
    }
    const page = rolePanel ? "roles" : "anonymous";
    await interaction.reply({ ...panelPayload(interaction.guild.id, page), ephemeral: true });
    return true;
  }

  if (interaction.isRoleSelectMenu() && interaction.customId.startsWith("molly_roles_remove:")) {
    return handleRoleRemovalSelection(interaction);
  }
  if (!interaction.isButton() && !interaction.isStringSelectMenu() &&
      !interaction.isChannelSelectMenu() && !interaction.isRoleSelectMenu()) return false;
  if (!interaction.customId.startsWith("molly_tools_")) return false;

  const rolePanelControl = String(interaction.customId || "").startsWith("molly_tools_roles_") ||
    interaction.customId === "molly_tools_toggle:persistent";
  const canManageRolePanel = rolePanelControl && (
    interaction.memberPermissions?.has(PermissionFlagsBits.ManageRoles) ||
    interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ||
    interaction.guild?.ownerId === interaction.user.id
  );
  if (!interaction.guild || (!isAdmin(interaction) && !canManageRolePanel)) {
    await interaction.reply({ content: rolePanelControl
      ? "Necesitás Gestionar roles para modificar esta configuración."
      : "Necesitás Gestionar servidor para modificar esta configuración.", ephemeral: true });
    return true;
  }
  const data = guildConfig(interaction.guild.id);

  if (interaction.isStringSelectMenu() && interaction.customId === "molly_tools_page") {
    await interaction.update(panelPayload(interaction.guild.id, interaction.values[0]));
    return true;
  }

  if (interaction.isChannelSelectMenu()) {
    const channelId = interaction.values[0];
    if (interaction.customId === "molly_tools_anonymous_channel") data.anonymous.channelId = channelId;
    else if (interaction.customId === "molly_tools_museum_source") data.museum.sourceChannelId = channelId;
    else if (interaction.customId === "molly_tools_museum_output") data.museum.outputChannelId = channelId;
    else return false;
    await saveStore();
    const page = interaction.customId.includes("museum") ? "museum" : "anonymous";
    await interaction.update(panelPayload(interaction.guild.id, page));
    return true;
  }

  if (interaction.isRoleSelectMenu()) {
    const roleIds = interaction.values;
    if (interaction.customId === "molly_tools_roles_auto") data.roles.autoRoleIds = roleIds;
    else if (interaction.customId === "molly_tools_roles_persistent") { data.roles.persistentRoleIds = roleIds; if (roleIds.length) data.roles.persistentEnabled = true; }
    else return false;
    await saveStore();
    await interaction.update(panelPayload(interaction.guild.id, "roles"));
    return true;
  }

  if (interaction.isButton() && interaction.customId.startsWith("molly_tools_toggle:")) {
    const feature = interaction.customId.split(":")[1];
    if (feature === "anonymous") data.anonymous.enabled = !data.anonymous.enabled;
    else if (feature === "suggestions") data.suggestions.enabled = !data.suggestions.enabled;
    else if (feature === "persistent") data.roles.persistentEnabled = !data.roles.persistentEnabled;
    else if (feature === "museum") {
      if (!data.museum.sourceChannelId || !data.museum.outputChannelId) {
        await interaction.reply({ content: "Configurá primero el canal observado y el canal del museo.", ephemeral: true });
        return true;
      }
      data.museum.enabled = !data.museum.enabled;
    } else return false;
    await saveStore();
    await interaction.update(panelPayload(interaction.guild.id, feature === "persistent" ? "roles" : feature));
    return true;
  }

  if (interaction.isButton() && interaction.customId === "molly_tools_anonymous_design") {
    const values = await collectDashboardFields(interaction, [
      { key: "title", label: "título del embed", maxLength: 100, prompt: "Escribe el título que aparecerá en los mensajes anónimos. Usa «limpiar» para restaurar el título predeterminado." },
      { key: "footer", label: "pie del embed", maxLength: 150, prompt: "Escribe el texto del pie del embed anónimo. Usa «limpiar» para restaurar el texto predeterminado." }
    ]);
    if (!values) return true;
    data.anonymous.title = values.title.trim() || "🕊️ Mensaje anónimo";
    data.anonymous.footer = values.footer.trim() || "Molly · Mensajes anónimos";
    await saveStore();
    await interaction.editReply(panelPayload(interaction.guild.id, "anonymous")).catch(() => {});
    await interaction.followUp({ content: "Presentación de los mensajes anónimos actualizada.", ephemeral: true }).catch(() => {});
    return true;
  }

  if (interaction.isButton() && interaction.customId === "molly_tools_anonymous_cooldown") {
    const value = await collectDashboardText(interaction, "Indica la pausa entre mensajes anónimos, en segundos (10–600).", 4);
    if (value === null) return true;
    const seconds = Number(value);
    if (!Number.isInteger(seconds) || seconds < 10 || seconds > 600) {
      await interaction.followUp({ content: "La pausa debe ser un número entero entre 10 y 600 segundos.", ephemeral: true }).catch(() => {});
      return true;
    }
    data.anonymous.cooldownSeconds = seconds;
    await saveStore();
    await interaction.editReply(panelPayload(interaction.guild.id, "anonymous")).catch(() => {});
    await interaction.followUp({ content: "Pausa de mensajes anónimos actualizada a " + seconds + " segundos.", ephemeral: true }).catch(() => {});
    return true;
  }

  if (interaction.isButton() && interaction.customId === "molly_tools_suggestions_cooldown") {
    const value = await collectDashboardText(interaction, "Indica la pausa entre sugerencias de una misma persona, en segundos (60–3600).", 4);
    if (value === null) return true;
    const seconds = Number(value);
    if (!Number.isInteger(seconds) || seconds < 60 || seconds > 3600) {
      await interaction.followUp({ content: "La pausa debe ser un número entero entre 60 y 3600 segundos.", ephemeral: true }).catch(() => {});
      return true;
    }
    data.suggestions.cooldownSeconds = seconds;
    await saveStore();
    await interaction.editReply(panelPayload(interaction.guild.id, "suggestions")).catch(() => {});
    await interaction.followUp({ content: "Pausa de sugerencias actualizada a " + seconds + " segundos.", ephemeral: true }).catch(() => {});
    return true;
  }

  if (interaction.isStringSelectMenu() && interaction.customId === "molly_tools_autoreply_edit") {
    const index = Number(interaction.values[0]);
    const existing = data.autoReplies[index];
    if (!Number.isInteger(index) || !existing) {
      await interaction.reply({ content: "Esa regla ya no existe. Actualiza el panel e inténtalo nuevamente.", ephemeral: true });
      return true;
    }
    const values = await collectDashboardFields(interaction, [
      { key: "trigger", label: "disparador", maxLength: 100, prompt: "Escribe la nueva palabra o frase exacta que activará la respuesta." },
      { key: "response", label: "respuesta", maxLength: 1800, prompt: "Escribe el nuevo mensaje que Molly publicará al detectar la frase." }
    ]);
    if (!values) return true;
    const trigger = clip(values.trigger.trim(), 100);
    const response = clip(values.response.trim(), 1800);
    const normalized = normalizeTrigger(trigger);
    if (!normalized || !response || data.autoReplies.some((rule, ruleIndex) => ruleIndex !== index && normalizeTrigger(rule.trigger) === normalized)) {
      await interaction.followUp({ content: "La frase no puede estar vacía, la respuesta debe tener texto y no puede existir otra regla con el mismo disparador.", ephemeral: true }).catch(() => {});
      return true;
    }
    existing.trigger = trigger;
    existing.response = response;
    existing.updatedAt = Date.now();
    await saveStore();
    await interaction.editReply(panelPayload(interaction.guild.id, "autoreply")).catch(() => {});
    await interaction.followUp({ content: "Regla actualizada: **" + trigger + "**.", ephemeral: true }).catch(() => {});
    return true;
  }

  if (interaction.isButton() && interaction.customId === "molly_tools_autoreply_add") {
    const values=await collectDashboardFields(interaction,[
      {key:"trigger",label:"disparador",maxLength:100,prompt:"Escribe el mensaje exacto que activará la respuesta automática."},
      {key:"response",label:"respuesta",maxLength:1800,prompt:"Escribe la respuesta que Molly publicará. Puedes incluir menciones."}
    ]);
    if(!values)return true;
    const trigger=clip(values.trigger.trim(),100),response=clip(values.response.trim(),1800),normalized=normalizeTrigger(trigger);
    if(!normalized||!response||data.autoReplies.some(rule=>normalizeTrigger(rule.trigger)===normalized)){
      await interaction.followUp({content:"El disparador está vacío, la respuesta está vacía o esa regla ya existe.",ephemeral:true}).catch(()=>{});return true;
    }
    data.autoReplies.push({trigger,response,createdAt:Date.now()});await saveStore();
    await interaction.editReply(panelPayload(interaction.guild.id,"autoreply")).catch(()=>{});
    await interaction.followUp({content:"Regla añadida. Molly solo responderá cuando el mensaje completo sea **"+trigger+"**.",ephemeral:true}).catch(()=>{});
    return true;
  }

  if (interaction.isButton() && interaction.customId === "molly_tools_autoreply_list") {
    const list = data.autoReplies.map((rule, index) => (index + 1) + ". **" + clip(rule.trigger, 100) + "** → " + clip(rule.response, 180)).join("\n");
    await interaction.reply({ content: list || "Todavía no hay reglas configuradas.", ephemeral: true });
    return true;
  }

  if (interaction.isStringSelectMenu() && interaction.customId === "molly_tools_autoreply_remove") {
    const index = Number(interaction.values[0]);
    if (!Number.isInteger(index) || !data.autoReplies[index]) {
      await interaction.reply({ content: "Esa regla ya no existe.", ephemeral: true });
      return true;
    }
    const [removed] = data.autoReplies.splice(index, 1);
    await saveStore();
    await interaction.update({ ...panelPayload(interaction.guild.id, "autoreply"), content: "🗑️ Regla eliminada: " + removed.trigger });
    return true;
  }

  if (interaction.isButton() && interaction.customId === "molly_tools_museum_emoji") {
    const emoji=await collectDashboardText(interaction,"Escribe el emoji que se usará para reconocer las publicaciones del museo.",100);
    if(emoji===null)return true;
    if(!emoji||emoji.length>100){await interaction.followUp({content:"Ingresa un emoji válido.",ephemeral:true}).catch(()=>{});return true;}
    data.museum.emoji=emoji;await saveStore();
    await interaction.editReply(panelPayload(interaction.guild.id,"museum")).catch(()=>{});
    await interaction.followUp({content:"Emoji del museo actualizado a "+emoji+".",ephemeral:true}).catch(()=>{});
    return true;
  }

  return false;
}
