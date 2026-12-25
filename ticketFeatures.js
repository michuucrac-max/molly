import { BIXIE_COLORS, buildBixieFooterPayload } from "./bixiePresentation.js";
// ─────────────────────────────────────────────────────────────
// MÓDULO · Tickets, paneles y canales privados de soporte.
// ─────────────────────────────────────────────────────────────
import fs from "node:fs";
import path from "node:path";
import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, EmbedBuilder, ChannelSelectMenuBuilder, RoleSelectMenuBuilder, UserSelectMenuBuilder,
  ModalBuilder, PermissionFlagsBits, StringSelectMenuBuilder, TextInputBuilder, TextInputStyle, SlashCommandBuilder, AttachmentBuilder
} from "discord.js";
import { getSavedEmbed, getSavedEmbeds } from "./embedStorage.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { collectDashboardFields } from "./dashboardInput.js";
import { resolveBixieEmojiText, getBixieSystemEmoji } from "./emojiLibrary.js";

const FILE = path.resolve("./tickets-state.json");
const DEFAULT_TYPES = {
  afiliaciones: { label: "Afiliaciones", description: "Consultas sobre afiliaciones", emoji: "🔗" },
  reportes: { label: "Reportes", description: "Reportar un usuario o una situación", emoji: "🛡️" },
  otro: { label: "Otro", description: "Cualquier otra solicitud", emoji: "📨" },
  pedir_rol: { label: "Pedir rol", description: "Solicitar un rol del servidor", emoji: "🏷️" },
  reclamar_recompensa: { label: "Reclamar recompensa", description: "Reclamar una recompensa pendiente", emoji: "🎁" }
};
const NAME_FORMATS = [
  { name: "ticket 001", value: "number" },
  { name: "(username)", value: "username" },
  { name: "ticket 001 (username)", value: "number_username" },
  { name: "ticket de (username)", value: "ticket_de_username" }
];
function loadLocalTickets() {
  try {
    const stored = JSON.parse(fs.readFileSync(FILE, "utf8"));
    return { guilds: stored?.guilds && typeof stored.guilds === "object" ? stored.guilds : {} };
  } catch { return { guilds: {} }; }
}
// Local JSON is a startup fallback. The Discord-primary document is reloaded
// explicitly after the Discord client becomes ready.
let data = isDatabaseReady()
  ? (await getStoredJson("tickets-state.json", null) ?? loadLocalTickets())
  : loadLocalTickets();
data.guilds ||= {};
const opening = new Set();

export async function initializeTicketStorage() {
  if (!isDatabaseReady()) return false;
  const stored = await getStoredJson("tickets-state.json", null);
  if (stored && typeof stored === "object" && !Array.isArray(stored) && stored.guilds) {
    data = stored;
    data.guilds ||= {};
  } else {
    await save();
  }
  return true;
}

export const ticketsSlashCommand = new SlashCommandBuilder()
  .setName("tickets")
  .setDescription("Abre el panel para configurar los tickets, sus categorías, permisos y equipo de soporte.")
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .toJSON();

async function save() {
  const snapshot = structuredClone(data);
  try {
    const temp = FILE + ".tmp";
    fs.writeFileSync(temp, JSON.stringify(snapshot, null, 2));
    fs.renameSync(temp, FILE);
  } catch (error) {
    console.error("[BIXIE] No se pudo escribir el respaldo local de tickets:", error);
    return false;
  }
  try {
    if (isDatabaseReady()) await setStoredJson("tickets-state.json", snapshot);
    return true;
  } catch (error) {
    console.error("[BIXIE] El estado de tickets quedó en el respaldo local; la réplica de Discord se reintentará:", error);
    return false;
  }
}
export async function flushTicketStorage() { await save(); }
function cfgFor(id) {
  data.guilds[id] ||= { open: {}, records: {}, types: structuredClone(DEFAULT_TYPES), ticketCounter: 0, supportRoleIds: [] };
  const cfg = data.guilds[id];
  cfg.open ||= {}; cfg.records ||= {}; cfg.types ||= structuredClone(DEFAULT_TYPES); delete cfg.types.alianzas;
  cfg.types = { ...structuredClone(DEFAULT_TYPES), ...(cfg.types || {}) };
  cfg.supportRoleIds = Array.isArray(cfg.supportRoleIds) ? cfg.supportRoleIds.map(String) : (cfg.supportRoleId ? [String(cfg.supportRoleId)] : []);
  cfg.ticketCounter = Number(cfg.ticketCounter) || 0;
  cfg.nameFormat ||= "number_username";
  return cfg;
}
function slug(s) {
  return String(s || "usuario").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "usuario";
}
function channelName(cfg, username, n) {
  const num = String(n).padStart(3, "0"), user = slug(username);
  if (cfg.nameFormat === "number") return "ticket-" + num;
  if (cfg.nameFormat === "username") return user;
  if (cfg.nameFormat === "ticket_de_username") return "ticket-de-" + user;
  return ("ticket-" + num + "-" + user).slice(0, 90);
}
function template(guildId, key) {
  if (!key) return null;
  return getSavedEmbed(guildId, key) || getSavedEmbeds(guildId).find(e => e.name.toLowerCase() === String(key).toLowerCase()) || null;
}
function applyTicketPlaceholders(value, guild, channel = null, user = null, extra = {}) {
  const now = new Date();
  const values = {
    server: guild?.name || "",
    memberCount: String(guild?.memberCount ?? 0),
    channel: channel?.name ? "#" + channel.name : "",
    member: user ? "<@" + user.id + ">" : "",
    user: user ? "<@" + user.id + ">" : "",
    username: user?.username || "",
    userId: user?.id || "",
    date: now.toLocaleDateString("es-CO"),
    time: now.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" }),
    role: "",
    ticketNumber: "",
    ticketType: "",
    ticketDescription: "",
    ...extra
  };
  const lookup = Object.fromEntries(Object.entries(values).map(([key, item]) => [key.toLowerCase(), item]));
  return String(value ?? "").replace(/\{([a-z][a-z0-9_]*)\}/gi,
    (match, key) => lookup[key.toLowerCase()] ?? match);
}
function makeEmbed(saved, title, description) {
  const embed = new EmbedBuilder()
    .setColor(Number.parseInt(String(saved?.color || "D9B5F5").replace(/^#/, ""), 16) || BIXIE_COLORS.brand)
    .setTitle(String(saved?.title || title).slice(0, 256))
    .setDescription(String(saved?.description || description).slice(0, 4096));
  return embed;
}
function panelEmbed(guildId, cfg, guild = null) {
  const saved = cfg.panelCustomEmbed || template(guildId, cfg.panelEmbedKey);
  const embed = makeEmbed(saved, "🎟️ Centro de tickets", "Selecciona el tipo de solicitud. Después tendrás que describir brevemente tu situación para crear el ticket.");
  if (saved?.title) embed.setTitle(resolveBixieEmojiText(applyTicketPlaceholders(saved.title, guild)).slice(0,256));
  if (saved?.description) embed.setDescription(resolveBixieEmojiText(applyTicketPlaceholders(saved.description, guild)).slice(0,4096));
  return embed.setFooter(buildBixieFooterPayload(saved ? "Bixie • " + saved.name : "Bixie • Sistema de tickets", "tickets"));
}
export function getTicketDashboardSettings(guildId) {
  const cfg = cfgFor(String(guildId));
  return {
    panelChannelId: cfg.panelChannelId || "",
    categoryId: cfg.categoryId || "",
    logsChannelId: cfg.logsChannelId || "",
    supportRoleIds: rolesOf(cfg),
    nameFormat: cfg.nameFormat || "number_username",
    panelEmbedKey: cfg.panelEmbedKey || "",
    ticketEmbedKey: cfg.ticketEmbedKey || "",
    types: Object.fromEntries(Object.entries(cfg.types).map(([key, value]) => [key, { label: value.label, description: value.description, enabled: value.enabled !== false }]))
  };
}

export async function updateTicketDashboardSettings(guildId, patch = {}) {
  const cfg = cfgFor(String(guildId));
  for (const key of ["panelChannelId", "categoryId", "logsChannelId"]) if (patch[key] !== undefined) cfg[key] = patch[key] || null;
  if (patch.supportRoleIds !== undefined) cfg.supportRoleIds = [...new Set(patch.supportRoleIds.map(String))].slice(0, 5);
  if (patch.nameFormat !== undefined) cfg.nameFormat = patch.nameFormat;
  if (patch.panelEmbedKey !== undefined) cfg.panelEmbedKey = patch.panelEmbedKey || null;
  if (patch.ticketEmbedKey !== undefined) cfg.ticketEmbedKey = patch.ticketEmbedKey || null;
  if (patch.types && typeof patch.types === "object") {
    for (const [key, value] of Object.entries(patch.types)) {
      if (!cfg.types[key] || !value || typeof value !== "object") continue;
      if (value.label !== undefined) cfg.types[key].label = String(value.label).slice(0, 80);
      if (value.description !== undefined) cfg.types[key].description = String(value.description).slice(0, 100);
      if (value.enabled !== undefined) cfg.types[key].enabled = Boolean(value.enabled);
    }
  }
  if (!await save()) throw new Error("No se pudo guardar la configuración de tickets.");
  return getTicketDashboardSettings(guildId);
}

export async function publishTicketDashboardPanel(guild) {
  const cfg = cfgFor(String(guild.id));
  if (!cfg.panelChannelId) throw new Error("Primero elegí el canal donde se publicará el panel.");
  const channel = await guild.channels.fetch(cfg.panelChannelId).catch(() => null);
  if (!channel?.isTextBased() || channel.type === ChannelType.GuildVoice) throw new Error("El canal del panel no es válido.");
  const bot = await guild.members.fetchMe();
  if (!channel.permissionsFor(bot)?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) throw new Error("Bixie necesita ver el canal, enviar mensajes e insertar enlaces.");
  const payload = { embeds: [panelEmbed(guild.id, cfg, guild)], components: [panelRow(cfg)] };
  let message = cfg.panelMessageId ? await channel.messages.fetch(cfg.panelMessageId).catch(() => null) : null;
  if (message) await message.edit(payload);
  else { message = await channel.send(payload); cfg.panelMessageId = message.id; }
  if (!await save()) throw new Error("El panel se publicó, pero no pude guardar su referencia.");
  return { channelId: channel.id, messageId: message.id };
}
function panelRow(cfg) {
  const options = Object.entries(cfg.types).filter(([, v]) => v?.enabled !== false).slice(0, 25).map(([key, v]) => ({
    label: String(v.label || key).slice(0, 100), value: key,
    description: String(v.description || "Abrir un ticket").slice(0, 100), emoji: v.emoji || "🎟️"
  }));
  return new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
    .setCustomId("molly_ticket_open").setPlaceholder("Selecciona el motivo del ticket")
    .addOptions(options.length ? options : [{ label: "Otro", value: "otro", description: "Otra solicitud" }]));
}
function rolesOf(cfg) { return [...new Set(cfg.supportRoleIds || [])].slice(0, 5); }
async function log(guild, cfg, embed, files = []) {
  if (!cfg.logsChannelId) return;
  if (!embed?.data?.footer && typeof embed?.setFooter === "function") {
    embed.setFooter(buildBixieFooterPayload("Bixie · Registro de tickets", "tickets"));
  }
  const ch = await guild.channels.fetch(cfg.logsChannelId).catch(() => null);
  if (!ch?.isTextBased()) return;
  try {
    await ch.send({ embeds: [embed], ...(files.length ? { files } : {}) });
  } catch (error) {
    if (files.length) {
      console.warn("[BIXIE][TICKETS] No se pudo adjuntar el transcript; se enviará solo el registro:", error.message);
      await ch.send({ embeds: [embed] }).catch(e => console.error("[BIXIE] Error enviando log:", e));
    } else {
      console.error("[BIXIE] Error enviando log:", error);
    }
  }
}
function ticketEmbed(guildId, cfg, key, user, description, number, date, guild) {
  const saved = cfg.ticketCustomEmbed || template(guildId, cfg.ticketEmbedKey), type = cfg.types[key] || DEFAULT_TYPES.otro;
  const embed = makeEmbed(saved, "🎟️ " + type.label, "Tu solicitud fue recibida. El equipo correspondiente te atenderá aquí.");
  const context = { ticketNumber: String(number).padStart(3, "0"), ticketType: type.label, ticketDescription: String(description || "") };
  if (saved?.title) embed.setTitle(resolveBixieEmojiText(applyTicketPlaceholders(saved.title, guild, null, user, context)).slice(0,256));
  if (saved?.description) embed.setDescription(resolveBixieEmojiText(applyTicketPlaceholders(saved.description, guild, null, user, context)).slice(0,4096));
  embed.addFields(
    { name: "Número", value: String(number).padStart(3, "0"), inline: true },
    { name: "Abierto por", value: "<@" + user.id + ">", inline: true },
    { name: "Tipo", value: String(type.label).slice(0, 256), inline: true },
    { name: "Información proporcionada", value: String(description || "Sin descripción").slice(0, 1024) }
  ).setTimestamp(new Date(date));
  if (saved) embed.setFooter(buildBixieFooterPayload("Bixie • " + saved.name, "tickets"));
  return embed;
}
async function openTicket(interaction, key, description) {
  const guild = interaction.guild, cfg = cfgFor(guild.id), type = cfg.types[key];
  if (!type || type.enabled === false) { await interaction.reply({ content: "Ese tipo de ticket ya no está disponible.", ephemeral: true }); return; }
  const lock = guild.id + ":" + interaction.user.id;
  if (opening.has(lock)) { await interaction.reply({ content: "Estoy preparando tu ticket. Espera un momento.", ephemeral: true }); return; }
  opening.add(lock);
  try {
    await interaction.deferReply({ ephemeral: true });
    const existingId = cfg.open[interaction.user.id];
    if (existingId) {
      const existing = await guild.channels.fetch(existingId).catch(() => null);
      if (existing) { await interaction.editReply("Ya tienes un ticket abierto: " + existing); return; }
      delete cfg.open[interaction.user.id]; await save();
    }
    const bot = await guild.members.fetchMe();
    if (!bot.permissions.has(PermissionFlagsBits.ManageChannels)) { await interaction.editReply("Bixie necesita el permiso Gestionar canales."); return; }
    let parent = null;
    if (cfg.categoryId) {
      const candidate = await guild.channels.fetch(cfg.categoryId).catch(() => null);
      if (candidate?.type === ChannelType.GuildCategory) parent = candidate;
      else { cfg.categoryId = null; await save(); }
    }
    const overwrites = [
      { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
      { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks] },
      { id: bot.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageChannels] }
    ];
    const validRoles = [];
    for (const id of rolesOf(cfg)) {
      const role = await guild.roles.fetch(id).catch(() => null);
      if (!role || role.managed) continue;
      validRoles.push(role.id);
      overwrites.push({ id: role.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] });
    }
    if (validRoles.length !== rolesOf(cfg).length) { cfg.supportRoleIds = validRoles; await save(); }

    cfg.ticketCounter++;
    const number = cfg.ticketCounter, openedAt = Date.now();
    const channel = await guild.channels.create({
      name: channelName(cfg, interaction.user.username, number), type: ChannelType.GuildText, parent: parent?.id,
      topic: "Ticket #" + String(number).padStart(3, "0") + " · " + interaction.user.tag + " (" + interaction.user.id + ") · " + type.label,
      permissionOverwrites: overwrites, reason: "Ticket abierto por " + interaction.user.tag
    });
    const closeRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("molly_ticket_claim:" + channel.id).setLabel("Tomar ticket").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("molly_ticket_add_member:" + channel.id).setLabel("Añadir participante").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("molly_ticket_close:" + channel.id).setLabel("Cerrar ticket").setStyle(ButtonStyle.Danger)
    );
    const mentions = validRoles.map(id => "<@&" + id + ">").join(" ");
    try {
      await channel.send({
        content: "<@" + interaction.user.id + ">" + (mentions ? " " + mentions : ""),
        embeds: [ticketEmbed(guild.id, cfg, key, interaction.user, description, number, openedAt, guild)],
        components: [closeRow], allowedMentions: { users: [interaction.user.id], roles: validRoles }
      });
    } catch (e) { await channel.delete("No se pudo inicializar el ticket").catch(() => {}); throw e; }

    cfg.open[interaction.user.id] = channel.id;
    cfg.records[channel.id] = { userId: interaction.user.id, category: key, categoryLabel: type.label, description, number, openedAt, status: "open", roleIds: validRoles, participantIds: [] };
    await save();
    await interaction.editReply("✅ Tu ticket está listo: " + channel);
    await log(guild, cfg, new EmbedBuilder().setColor(BIXIE_COLORS.success).setTitle("🎟️ Ticket abierto")
      .setDescription("Canal: " + channel + "\nUsuario: <@" + interaction.user.id + ">\nTipo: " + type.label)
      .addFields({ name: "Información", value: String(description).slice(0, 1024) }).setTimestamp(new Date(openedAt)));
  } catch (e) {
    console.error("[BIXIE] Error creando ticket:", e);
    await interaction.editReply("No pude crear tu ticket. Comprueba los permisos de Bixie.").catch(() => {});
  } finally { opening.delete(lock); }
}
async function buildTicketTranscript(channel, record) {
  const messages = [];
  let before;
  for (let page = 0; page < 10; page++) {
    const batch = await channel.messages.fetch({ limit: 100, ...(before ? { before } : {}) });
    if (!batch.size) break;
    const current = [...batch.values()];
    messages.push(...current);
    before = current.reduce((oldest, item) =>
      !oldest || BigInt(item.id) < BigInt(oldest.id) ? item : oldest, null)?.id;
    if (batch.size < 100 || !before) break;
  }
  messages.sort((a, b) => a.createdTimestamp - b.createdTimestamp);
  const lines = [
    "Bixie · Transcript de ticket",
    "Canal: #" + channel.name + " (" + channel.id + ")",
    "Número: " + String(record.number || "—"),
    "Usuario: " + String(record.userId || "—"),
    "Tipo: " + String(record.categoryLabel || record.category || "—"),
    "Motivo de cierre: " + String(record.closureReason || "No indicado"),
    "Participantes autorizados: " + (Array.isArray(record.participantIds) ? record.participantIds.join(", ") : "Ninguno"),
    "Mensajes incluidos: " + messages.length,
    ""
  ];
  let length = lines.join("\n").length;
  for (const message of messages) {
    const stamp = new Date(message.createdTimestamp || Date.now()).toISOString();
    const author = message.author
      ? (message.author.tag || message.author.username || "Usuario") + " (" + message.author.id + ")"
      : "Usuario desconocido";
    const parts = [stamp + " · " + author];
    if (message.content) parts.push(String(message.content));
    for (const attachment of message.attachments.values()) {
      parts.push("Adjunto: " + String(attachment.name || "archivo") + " · " + attachment.url);
    }
    for (const item of message.embeds || []) {
      const summary = [item.title, item.description].filter(Boolean).join(" — ");
      if (summary) parts.push("Embed: " + summary);
    }
    const block = parts.join("\n") + "\n\n";
    if (length + block.length > 1_500_000) {
      lines.push("[Transcript recortado por alcanzar el límite de tamaño.]");
      break;
    }
    lines.push(block);
    length += block.length;
  }
  return new AttachmentBuilder(Buffer.from(lines.join("\n"), "utf8"), {
    name: "ticket-" + String(record.number || channel.id) + "-transcript.txt",
    description: "Transcript del ticket de Bixie"
  });
}

async function requestTicketClose(interaction, channelId) {
  const channel = interaction.channel;
  if (!interaction.guild || !channel || channel.id !== channelId) {
    await interaction.reply({ content: "Este botón no corresponde a un ticket.", ephemeral: true });
    return;
  }
  const cfg = cfgFor(interaction.guild.id), record = cfg.records[channel.id];
  if (!record || record.status !== "open") {
    await interaction.reply({ content: "Este ticket ya está cerrado o no tiene un registro válido.", ephemeral: true });
    return;
  }
  const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
  const allowed = record.userId === interaction.user.id || rolesOf(cfg).some(id => member?.roles.cache.has(id)) ||
    interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels);
  if (!allowed) {
    await interaction.reply({ content: "Solo quien abrió el ticket o el equipo autorizado puede cerrarlo.", ephemeral: true });
    return;
  }
  const modal = new ModalBuilder().setCustomId("molly_ticket_close_reason:" + channelId)
    .setTitle("Cerrar ticket")
    .addComponents(new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId("reason").setLabel("Motivo del cierre")
        .setStyle(TextInputStyle.Paragraph).setMinLength(5).setMaxLength(500)
        .setPlaceholder("Resume la solución o el motivo por el que se cierra esta solicitud.")
        .setRequired(true)
    ));
  await interaction.showModal(modal);
}

async function closeTicket(interaction, channelId, closureReason = "") {
  const channel = interaction.channel;
  if (!interaction.guild || !channel || channel.id !== channelId) { await interaction.reply({ content: "Este botón no corresponde a un ticket.", ephemeral: true }); return; }
  const cfg = cfgFor(interaction.guild.id), record = cfg.records[channel.id];
  if (!record || record.status !== "open") { await interaction.reply({ content: "Este ticket ya está cerrado o no tiene un registro válido.", ephemeral: true }); return; }
  const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
  const allowed = record.userId === interaction.user.id || rolesOf(cfg).some(id => member?.roles.cache.has(id)) || interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels);
  if (!allowed) { await interaction.reply({ content: "Solo quien abrió el ticket o el equipo autorizado puede cerrarlo.", ephemeral: true }); return; }
  await interaction.deferReply({ ephemeral: true });
  try {
    let transcript = null;
    try { transcript = await buildTicketTranscript(channel, record); }
    catch (error) { console.warn("[BIXIE][TICKETS] No se pudo generar el transcript:", error.message); }
    await channel.permissionOverwrites.edit(record.userId, { ViewChannel: false, SendMessages: false });
    for (const participantId of Array.isArray(record.participantIds) ? record.participantIds : []) {
      await channel.permissionOverwrites.edit(participantId, { ViewChannel: false, SendMessages: false }).catch(error =>
        console.warn("[BIXIE][TICKETS] No se pudo retirar el acceso al participante " + participantId + ":", error.message)
      );
    }
    record.status = "closed"; record.closedAt = Date.now(); record.closedBy = interaction.user.id;
    record.closureReason = String(closureReason || "").trim().slice(0, 500);
    if (cfg.open[record.userId] === channel.id) delete cfg.open[record.userId];
    await save();
    await channel.setName(("cerrado-" + channel.name).slice(0, 100), "Ticket cerrado").catch(() => {});
    await interaction.editReply("🔒 Ticket cerrado. El canal se conservará como registro.");
    const reopenRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("molly_ticket_reopen:" + channel.id).setLabel("Reabrir ticket").setStyle(ButtonStyle.Secondary)
    );
    if (interaction.message) await interaction.message.edit({ components: [reopenRow] }).catch(() => {});
    await log(interaction.guild, cfg, new EmbedBuilder().setColor(BIXIE_COLORS.error).setTitle("🔒 Ticket cerrado")
      .setDescription("Canal: <#" + channel.id + ">\nAbierto por: <@" + record.userId + ">\nCerrado por: <@" + interaction.user.id + ">\n\n**Motivo:** " + String(record.closureReason || "No indicado"))
      .addFields({ name: "Tipo", value: String(record.categoryLabel || record.category || "—"), inline: true },
        { name: "Duración", value: Math.max(1, Math.round((record.closedAt - record.openedAt) / 60000)) + " min", inline: true })
      .setTimestamp(new Date(record.closedAt)), transcript ? [transcript] : []);
    const ratingRow = new ActionRowBuilder().addComponents([1,2,3,4,5].map(score =>
      new ButtonBuilder().setCustomId("molly_ticket_rating:" + channel.id + ":" + score).setLabel(["⭐","⭐⭐","⭐⭐⭐","⭐⭐⭐⭐","⭐⭐⭐⭐⭐"][score-1] + " " + score).setStyle(score >= 4 ? ButtonStyle.Success : ButtonStyle.Secondary)
    ));
    const requester = await interaction.client.users.fetch(record.userId).catch(() => null);
    await requester?.send({content:"¡Gracias por usar el sistema de tickets de Bixie! ¿Cómo fue la atención que recibiste? Elegí una puntuación del 1 al 5.",components:[ratingRow]}).catch(() => {});
  } catch (e) { console.error("[BIXIE] Error cerrando ticket:", e); await interaction.editReply("No pude cerrar el ticket. Revisa los permisos y vuelve a intentarlo.").catch(() => {}); }
}

async function reopenTicket(interaction, channelId) {
  const channel = interaction.channel;
  if (!interaction.guild || !channel || channel.id !== channelId) {
    await interaction.reply({ content: "Este botón no corresponde a un ticket.", ephemeral: true });
    return;
  }
  const cfg = cfgFor(interaction.guild.id), record = cfg.records[channel.id];
  if (!record || record.status !== "closed") {
    await interaction.reply({ content: "Este ticket no está cerrado o no tiene un registro válido.", ephemeral: true });
    return;
  }
  const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
  const allowed = rolesOf(cfg).some(id => member?.roles.cache.has(id)) ||
    interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels);
  if (!allowed) {
    await interaction.reply({ content: "Solo el equipo de soporte puede reabrir este ticket.", ephemeral: true });
    return;
  }
  const existingId = cfg.open[record.userId];
  if (existingId && existingId !== channel.id) {
    const existing = await interaction.guild.channels.fetch(existingId).catch(() => null);
    if (existing) {
      await interaction.reply({ content: "La persona ya tiene otro ticket abierto: " + existing, ephemeral: true });
      return;
    }
    delete cfg.open[record.userId];
  }
  try {
    await channel.permissionOverwrites.edit(record.userId, {
      ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true, EmbedLinks: true
    });
    record.status = "open";
    record.reopenedAt = Date.now();
    record.reopenedBy = interaction.user.id;
    cfg.open[record.userId] = channel.id;
    await save();
    await channel.setName(channel.name.replace(/^cerrado-/, "").slice(0, 100), "Ticket reabierto").catch(() => {});
    for (const participantId of Array.isArray(record.participantIds) ? record.participantIds : []) {
      await channel.permissionOverwrites.edit(participantId, {
        ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true, EmbedLinks: true
      }).catch(error => console.warn("[BIXIE][TICKETS] No se pudo restaurar el acceso al participante " + participantId + ":", error.message));
    }
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("molly_ticket_claim:" + channel.id).setLabel("Tomar ticket").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("molly_ticket_add_member:" + channel.id).setLabel("Añadir participante").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("molly_ticket_close:" + channel.id).setLabel("Cerrar ticket").setStyle(ButtonStyle.Danger)
    );
    await interaction.update({ content: "🔓 Ticket reabierto por <@" + interaction.user.id + ">.", components: [row] });
    await log(interaction.guild, cfg, new EmbedBuilder().setColor(BIXIE_COLORS.success).setTitle("🔓 Ticket reabierto")
      .setDescription("Canal: <#" + channel.id + ">\nReabierto por: <@" + interaction.user.id + ">\nUsuario: <@" + record.userId + ">")
      .setTimestamp(new Date(record.reopenedAt)));
  } catch (error) {
    console.error("[BIXIE] Error reabriendo ticket:", error);
    await interaction.reply({ content: "No pude reabrir el ticket. Comprueba los permisos de Bixie.", ephemeral: true }).catch(() => {});
  }
}

const setupOptions = [
  { type: 7, name: "canal_panel", description: "Canal donde se publicará el panel", required: true, channel_types: [0] },
  { type: 7, name: "categoria", description: "Categoría donde se crearán los tickets", required: false, channel_types: [4] },
  { type: 7, name: "canal_logs", description: "Canal donde se registrarán aperturas y cierres", required: false, channel_types: [0] },
  ...[1,2,3,4,5].map(n => ({ type: 8, name: "rol_" + n, description: "Rol de atención " + n, required: false })),
  { type: 3, name: "formato_nombre", description: "Formato del nombre del canal", required: false, choices: NAME_FORMATS },
  { type: 3, name: "embed_panel", description: "Nombre o ID del embed guardado para el panel", required: false },
  { type: 3, name: "embed_ticket", description: "Nombre o ID del embed guardado dentro del ticket", required: false }
];
const typeFields = Object.entries(DEFAULT_TYPES).flatMap(([key, value]) => [
  { type: 3, name: key, description: "Nombre visible: " + value.label, required: false },
  { type: 3, name: "desc_" + key, description: "Descripción: " + value.label, required: false }
]);
async function setup(interaction) {
  const guild = interaction.guild, panel = interaction.options.getChannel("canal_panel", true);
  const category = interaction.options.getChannel("categoria"), logs = interaction.options.getChannel("canal_logs");
  const roles = [1,2,3,4,5].map(n => interaction.options.getRole("rol_" + n)).filter(Boolean);
  const format = interaction.options.getString("formato_nombre");
  const panelKey = interaction.options.getString("embed_panel"), ticketKey = interaction.options.getString("embed_ticket");
  if (!panel.isTextBased() || panel.guildId !== guild.id) { await interaction.editReply("Selecciona un canal de texto de este servidor."); return; }
  if (category && (category.type !== ChannelType.GuildCategory || category.guildId !== guild.id)) { await interaction.editReply("La categoría debe pertenecer a este servidor."); return; }
  if (logs && (!logs.isTextBased() || logs.guildId !== guild.id)) { await interaction.editReply("El canal de registros debe ser de este servidor."); return; }
  if (roles.some(r => r.guild.id !== guild.id || r.managed) || new Set(roles.map(r => r.id)).size !== roles.length) { await interaction.editReply("Comprueba que los roles sean válidos y no estén repetidos."); return; }
  const cfg = cfgFor(guild.id), bot = await guild.members.fetchMe();
  if (!panel.permissionsFor(bot)?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) { await interaction.editReply("Necesito permisos para ver el canal, enviar mensajes e insertar enlaces."); return; }
  const savedPanel = panelKey ? template(guild.id, panelKey) : null, savedTicket = ticketKey ? template(guild.id, ticketKey) : null;
  if ((panelKey && !savedPanel) || (ticketKey && !savedTicket)) { await interaction.editReply("No encontré uno de los embeds guardados. Usa el nombre o ID exacto."); return; }
  cfg.categoryId = category?.id || null; cfg.logsChannelId = logs?.id || null;
  cfg.supportRoleIds = roles.map(r => r.id); cfg.supportRoleId = cfg.supportRoleIds[0] || null;
  if (format) cfg.nameFormat = format;
  cfg.panelEmbedKey = savedPanel?.id || null; cfg.ticketEmbedKey = savedTicket?.id || null; cfg.panelChannelId = panel.id;
  const msg = await panel.send({ embeds: [panelEmbed(guild.id, cfg, guild)], components: [panelRow(cfg)] });
  cfg.panelMessageId = msg.id; await save();
  await interaction.editReply("✅ Panel publicado en " + panel + ". Categoría: " + (category?.name || "ninguna") +
    " · Roles: " + (roles.length ? roles.map(r => r.toString()).join(", ") : "ninguno") +
    " · Nombre: " + (NAME_FORMATS.find(x => x.value === cfg.nameFormat)?.name || cfg.nameFormat) +
    " · Embed panel: " + (savedPanel?.name || "predeterminado") + " · Embed ticket: " + (savedTicket?.name || "predeterminado") + ".");
}
async function editTypes(interaction) {
  const cfg = cfgFor(interaction.guild.id); let changed = 0;
  for (const key of Object.keys(DEFAULT_TYPES)) {
    const label = interaction.options.getString(key), desc = interaction.options.getString("desc_" + key);
    if (label?.trim()) { cfg.types[key].label = label.trim().slice(0, 80); changed++; }
    if (desc?.trim()) { cfg.types[key].description = desc.trim().slice(0, 100); changed++; }
  }
  if (!changed) { await interaction.editReply("Indica al menos un nombre o descripción para modificar."); return; }
  await save();
  await interaction.editReply("✅ Se actualizaron " + changed + " ajustes. Ejecuta de nuevo /tickets setup para publicar el panel actualizado.");
}


export function ticketDashboardEmbed(guildId) {
  const cfg = cfgFor(guildId);
  const channel = id => id ? "<#" + id + ">" : "Sin configurar";
  const roles = rolesOf(cfg);
  const format = NAME_FORMATS.find(x => x.value === cfg.nameFormat)?.name || cfg.nameFormat;
  return new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle(getBixieSystemEmoji("tickets", "🎟️") + " Bixie · Tickets del servidor")
    .setDescription("¡Vamos a dejar los tickets a punto! Desde aquí puedes elegir dónde se publican, quién atiende las solicitudes y cómo se verán los mensajes.")
    .addFields(
      { name: "Panel", value: channel(cfg.panelChannelId), inline: true },
      { name: "Categoría", value: channel(cfg.categoryId), inline: true },
      { name: "Registros", value: channel(cfg.logsChannelId), inline: true },
      { name: "Roles de soporte", value: roles.length ? roles.map(id => "<@&" + id + ">").join(", ") : "Ninguno", inline: false },
      { name: "Formato de canal", value: format, inline: true },
      { name: "Tipos activos", value: String(Object.values(cfg.types).filter(x => x?.enabled !== false).length), inline: true },
      { name: "Embeds", value: "Panel: " + (cfg.panelCustomEmbed?"Personalizado":template(guildId, cfg.panelEmbedKey)?.name || "Predeterminado") + "\nTicket: " + (cfg.ticketCustomEmbed?"Personalizado":template(guildId, cfg.ticketEmbedKey)?.name || "Predeterminado"), inline: false },
      { name: "Tickets abiertos", value: String(Object.values(cfg.records).filter(x=>x?.status==="open").length), inline: true },
      { name: "Tickets cerrados", value: String(Object.values(cfg.records).filter(x=>x?.status==="closed").length), inline: true },
      { name: "Valoración media", value: (()=>{const ratings=Object.values(cfg.records).map(x=>Number(x?.rating)).filter(x=>x>=1&&x<=5);return ratings.length?(ratings.reduce((a,b)=>a+b,0)/ratings.length).toFixed(1)+"/5 ("+ratings.length+")":"Sin valoraciones todavía";})(), inline: true },
    ).setFooter(buildBixieFooterPayload("Bixie · Tu espacio de soporte, bien organizado", "tickets"));
}
function ticketCustomEmbedEditorRows(target, mode = "dashboard") {
  const options=[
    {label:"Título",value:"title",description:"Editar únicamente el título"},
    {label:"Descripción",value:"description",description:"Editar únicamente la descripción"},
    {label:"Color",value:"color",description:"Cambiar únicamente el color"}
  ];
  return [
    new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
      .setCustomId("molly_ticket_dash_embed_field:"+target+":"+mode)
      .setPlaceholder("Selecciona el campo del embed que quieres editar")
      .addOptions(options)
    ),
    new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
      .setCustomId("molly_ticket_dash_embed_action:"+target+":"+mode)
      .setPlaceholder("Acciones de este embed")
      .addOptions([
        {label:"Restaurar plantilla predeterminada",value:"default",description:"Quita el diseño personalizado y vuelve al embed predeterminado"},
        {label:"Volver a configuración de tickets",value:"back",description:"Regresa al resumen de canales, roles y tipos"}
      ]))
  ];
}
export function ticketDashboardRows(guildId, target = "panel", mode = "dashboard") {
  const cfg = cfgFor(guildId);
  const targets = [
    { label: "Canal del panel", value: "panel" },
    { label: "Categoría de tickets", value: "category" },
    { label: "Canal de registros", value: "logs" },
    ...[1,2,3,4,5].map(n => ({ label: "Rol de soporte " + n, value: "role_" + n })),
    { label: "Formato del nombre", value: "format" },
    { label: "Embed del panel", value: "panel_embed" },
    { label: "Embed dentro del ticket", value: "ticket_embed" },
    { label: "Editar tipos de ticket", value: "types" }
  ];
  const rows = [];
  rows.push(
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId(mode === "direct" ? "molly_ticket_prefix_target" : "molly_ticket_dash_target")
        .setPlaceholder("Qué quieres configurar")
        .addOptions(targets.map(x => ({ ...x, default: x.value === target })))
    )
  );
  if (["panel","logs"].includes(target)) {
    rows.push(new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder()
      .setCustomId("molly_ticket_dash_channel:" + target).setPlaceholder("3 · Selecciona un canal de texto").setChannelTypes(ChannelType.GuildText)));
  } else if (target === "category") {
    rows.push(new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder()
      .setCustomId("molly_ticket_dash_channel:category").setPlaceholder("3 · Selecciona una categoría").setChannelTypes(ChannelType.GuildCategory)));
  } else if (target.startsWith("role_")) {
    rows.push(new ActionRowBuilder().addComponents(new RoleSelectMenuBuilder()
      .setCustomId("molly_ticket_dash_role:" + target).setPlaceholder("3 · Selecciona un rol de soporte")));
  } else if (target === "format") {
    rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("molly_ticket_dash_format")
      .setPlaceholder("3 · Formato del nombre").addOptions(NAME_FORMATS.map(x => ({ label: x.name, value: x.value, default: cfg.nameFormat === x.value })))));
  } else if (target === "panel_embed" || target === "ticket_embed") {
    const saved = getSavedEmbeds(guildId);
    const current = target === "panel_embed" ? cfg.panelEmbedKey : cfg.ticketEmbedKey;
    const options = [{ label: "Usar embed predeterminado", value: "none" }, ...saved.slice(0,24).map(x => ({ label: x.name.slice(0,100), value: x.id, description: (x.title || x.description || "Embed guardado").slice(0,100) }))];
    rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("molly_ticket_dash_embed:" + target)
      .setPlaceholder(saved.length ? "3 · Selecciona un embed guardado" : "No hay embeds guardados")
      .addOptions(options.map(x => ({ ...x, default: x.value === (current || "none") })))));
  } else if (target === "types") {
    rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("molly_ticket_dash_type")
      .setPlaceholder("3 · Selecciona el tipo que quieres editar")
      .addOptions(Object.entries(cfg.types).map(([key, x]) => ({ label: String(x.label || key).slice(0,100), value: key, description: String(x.description || "Tipo de ticket").slice(0,100) })))));
  }
  rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
    .setCustomId("molly_ticket_dash_action")
    .setPlaceholder("Acciones del sistema de tickets")
    .addOptions([
      {label:"Publicar / actualizar panel",value:"publish",description:"Publica el panel en el canal configurado o actualiza el existente"},
      {label:"Actualizar vista de configuración",value:"refresh",description:"Vuelve a cargar el resumen y los ajustes actuales"},
      {label:"Diseñar el embed del panel",value:"design_panel",description:"Edita el título, descripción y color del mensaje para abrir tickets"},
      {label:"Diseñar el embed del ticket",value:"design_ticket",description:"Personaliza el embed que aparece dentro de cada ticket"}
    ])));
  rows.push(new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("molly_dashboard_return:tickets:panel").setLabel("Volver al dashboard").setStyle(ButtonStyle.Secondary)
  ));
  return rows;
}
async function publishTicketPanel(interaction) {
  const cfg = cfgFor(interaction.guild.id);
  if (!cfg.panelChannelId) { await interaction.reply({ content: "Primero selecciona el canal del panel.", ephemeral: true }); return; }
  const panel = await interaction.guild.channels.fetch(cfg.panelChannelId).catch(() => null);
  const bot = await interaction.guild.members.fetchMe();
  if (!panel?.isTextBased() || !panel.permissionsFor(bot)?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) {
    await interaction.reply({ content: "No encuentro el canal o Bixie no tiene permisos para publicar allí.", ephemeral: true }); return;
  }
  const previous = cfg.panelMessageId ? await panel.messages.fetch(cfg.panelMessageId).catch(() => null) : null;
  const payload = { embeds: [panelEmbed(interaction.guild.id, cfg, interaction.guild)], components: [panelRow(cfg)] };
  if (previous) await previous.edit(payload);
  else { const sent = await panel.send(payload); cfg.panelMessageId = sent.id; }
  await save();
  await interaction.reply({ content: "✅ Panel de tickets " + (previous ? "actualizado" : "publicado") + " en " + panel + ".", ephemeral: true });
}



export async function handleTicketsInteraction(interaction) {
  if (interaction.isChatInputCommand() && (
    interaction.commandName === "tickets" ||
    (interaction.commandName === "configure" && interaction.options.getSubcommand(false) === "tickets")
  )) {
    if (!interaction.guild) { await interaction.reply({ content: "Este comando solo funciona dentro de un servidor.", ephemeral: true }); return true; }
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) { await interaction.reply({ content: "Necesitas el permiso Gestionar servidor.", ephemeral: true }); return true; }
    const payload = { embeds: [ticketDashboardEmbed(interaction.guild.id)], components: ticketDashboardRows(interaction.guild.id, "panel", "direct") };
    await interaction.reply({ content: "🎟️ **Bixie · Editor de tickets**\nEsta configuración es privada y solo tú puedes interactuar con ella.", ...payload, ephemeral: true });
    return true;
  }
  const messageCustomIds=(interaction.message?.components||[]).flatMap(row=>row.components||[]).map(component=>String(component.customId||""));
  const embedEditorContext=messageCustomIds.find(id=>/^molly_ticket_dash_embed_(?:field|action):(panel|ticket):(dashboard|direct)$/.test(id));
  const dashboardContext = messageCustomIds.includes("molly_dash_category");
  const mode = embedEditorContext?.endsWith(":dashboard") ? "dashboard" : embedEditorContext?.endsWith(":direct") ? "direct" : dashboardContext ? "dashboard" : "direct";
  if (interaction.guild && (interaction.customId?.startsWith("molly_ticket_dash_") || interaction.customId === "molly_ticket_prefix_target")) {
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
      await interaction.reply({ content: "Necesitas el permiso Gestionar servidor.", ephemeral: true }); return true;
    }
    if (interaction.isStringSelectMenu() && (interaction.customId === "molly_ticket_dash_target" || interaction.customId === "molly_ticket_prefix_target")) {
      const target = interaction.values[0];
      await interaction.update({ embeds: [ticketDashboardEmbed(interaction.guild.id)], components: ticketDashboardRows(interaction.guild.id, target, mode) }); return true;
    }
    if (interaction.isChannelSelectMenu() && interaction.customId.startsWith("molly_ticket_dash_channel:")) {
      const target = interaction.customId.split(":")[1], channel = await interaction.guild.channels.fetch(interaction.values[0]).catch(() => null);
      const cfg = cfgFor(interaction.guild.id);
      if (!channel || (target === "category" ? channel.type !== ChannelType.GuildCategory : !channel.isTextBased())) {
        await interaction.reply({ content: "Selecciona el tipo de canal indicado.", ephemeral: true }); return true;
      }
      if (target === "panel") cfg.panelChannelId = channel.id;
      else if (target === "category") cfg.categoryId = channel.id;
      else if (target === "logs") cfg.logsChannelId = channel.id;
      await save();
      await interaction.update({ embeds: [ticketDashboardEmbed(interaction.guild.id)], components: ticketDashboardRows(interaction.guild.id, target, mode) }); return true;
    }
    if (interaction.isRoleSelectMenu() && interaction.customId.startsWith("molly_ticket_dash_role:")) {
      const target = interaction.customId.split(":")[1], roleId = interaction.values[0], role = await interaction.guild.roles.fetch(roleId).catch(() => null);
      if (!role || role.managed || role.id === interaction.guild.id) { await interaction.reply({ content: "Selecciona un rol válido.", ephemeral: true }); return true; }
      const cfg = cfgFor(interaction.guild.id), index = Number(target.split("_")[1]) - 1;
      const roles = rolesOf(cfg);
      while (roles.length <= index) roles.push(null);
      roles[index] = role.id;
      cfg.supportRoleIds = roles.filter(Boolean).slice(0,5);
      cfg.supportRoleId = cfg.supportRoleIds[0] || null;
      await save();
      await interaction.update({ embeds: [ticketDashboardEmbed(interaction.guild.id)], components: ticketDashboardRows(interaction.guild.id, target, mode) }); return true;
    }
    if (interaction.isStringSelectMenu() && interaction.customId === "molly_ticket_dash_format") {
      const cfg = cfgFor(interaction.guild.id); cfg.nameFormat = interaction.values[0]; await save();
      await interaction.update({ embeds: [ticketDashboardEmbed(interaction.guild.id)], components: ticketDashboardRows(interaction.guild.id, "format", mode) }); return true;
    }
    if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_ticket_dash_embed:")) {
      const target = interaction.customId.split(":")[1], value = interaction.values[0], cfg = cfgFor(interaction.guild.id);
      const key = target === "panel_embed" ? "panelEmbedKey" : "ticketEmbedKey";
      if (value !== "none" && !getSavedEmbed(interaction.guild.id, value)) { await interaction.reply({ content: "Ese embed guardado ya no existe.", ephemeral: true }); return true; }
      cfg[key] = value === "none" ? null : value; if(target==="panel_embed")delete cfg.panelCustomEmbed;else delete cfg.ticketCustomEmbed; await save();
      await interaction.update({ embeds: [ticketDashboardEmbed(interaction.guild.id)], components: ticketDashboardRows(interaction.guild.id, target, mode) }); return true;
    }
    if (interaction.isStringSelectMenu() && interaction.customId === "molly_ticket_dash_type") {
      const key = interaction.values[0], cfg = cfgFor(interaction.guild.id), item = cfg.types[key];
      if (!item) { await interaction.reply({ content: "Tipo de ticket desconocido.", ephemeral: true }); return true; }
      const values = await collectDashboardFields(interaction, [
        { key: "label", label: "nombre visible", maxLength: 80, prompt: "Escribe el nombre visible del tipo de ticket. Actual: " + item.label },
        { key: "description", label: "descripción", maxLength: 100, prompt: "Escribe una descripción breve. Actual: " + item.description },
        { key: "emoji", label: "emoji", maxLength: 20, prompt: "Escribe el emoji del tipo de ticket. Actual: " + (item.emoji || "🎟️") }
      ]);
      if (!values) { await interaction.editReply({ embeds: [ticketDashboardEmbed(interaction.guild.id)], components: ticketDashboardRows(interaction.guild.id, "types", mode) }).catch(() => {}); return true; }
      cfg.types[key] = { ...item, label: values.label.trim(), description: values.description.trim(), emoji: values.emoji.trim() || "🎟️" };
      await save();
      await interaction.editReply({ embeds: [ticketDashboardEmbed(interaction.guild.id)], components: ticketDashboardRows(interaction.guild.id, "types", mode) }).catch(() => {});
      await interaction.followUp({ content: "Tipo de ticket actualizado. Pulsa Publicar / actualizar panel para reflejar los cambios.", ephemeral: true }).catch(() => {});
      return true;
    }
    if(interaction.isStringSelectMenu()&&interaction.customId==="molly_ticket_dash_action"){
      const action=String(interaction.values?.[0]||"");
      if(action==="publish"){await publishTicketPanel(interaction);return true;}
      if(action==="refresh"){
        await interaction.update({embeds:[ticketDashboardEmbed(interaction.guild.id)],components:ticketDashboardRows(interaction.guild.id,"panel",mode)});
        return true;
      }
      const target=action==="design_panel"?"panel":action==="design_ticket"?"ticket":"";
      if(target){
        await interaction.update({embeds:[ticketDashboardEmbed(interaction.guild.id)],components:ticketCustomEmbedEditorRows(target,mode)});
        return true;
      }
      await interaction.reply({content:"Selecciona una acción válida para el sistema de tickets.",ephemeral:true});
      return true;
    }
    if (interaction.isButton() && interaction.customId.startsWith("molly_ticket_dash_builder:")) {
      const target=interaction.customId.split(":")[1];
      if(!["panel","ticket"].includes(target)){await interaction.reply({content:"Selecciona un embed válido para editar.",ephemeral:true});return true;}
      await interaction.update({embeds:[ticketDashboardEmbed(interaction.guild.id)],components:ticketCustomEmbedEditorRows(target,mode)});
      return true;
    }
    if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_ticket_dash_embed_field:")) {
      const target=interaction.customId.split(":")[1],field=interaction.values?.[0];
      if(!["panel","ticket"].includes(target)||!["title","description","color"].includes(field)){
        await interaction.reply({content:"Ese campo de embed no es válido.",ephemeral:true});return true;
      }
      const cfg=cfgFor(interaction.guild.id),key=target==="panel"?"panelCustomEmbed":"ticketCustomEmbed";
      const current=cfg[key]&&typeof cfg[key]==="object"?cfg[key]:{title:"",description:"",color:"E8A8D8"};
      const limits={title:256,description:4096,color:7};
      const labels={title:"título",description:"descripción",color:"color"};
      await interaction.deferUpdate().catch(()=>{});
      const value=await collectDashboardText(interaction,"Escribe el nuevo "+labels[field]+". Este cambio no afectará los otros campos.",limits[field]);
      if(value!==null){
        const normalized=String(value).trim();
        if(field==="color"&&!/^#?[0-9a-f]{6}$/i.test(normalized)){
          await interaction.followUp({content:"El color debe ser hexadecimal de seis caracteres. No se guardó ningún cambio.",ephemeral:true}).catch(()=>{});
        }else{
          cfg[key]={...current,[field]:field==="color"?normalized.replace(/^#/,"").toUpperCase():normalized};
          await save();
          await interaction.followUp({content:"Se actualizó únicamente el "+labels[field]+" del embed. Los otros campos quedaron intactos.",ephemeral:true}).catch(()=>{});
        }
      }
      await interaction.editReply({embeds:[ticketDashboardEmbed(interaction.guild.id)],components:ticketCustomEmbedEditorRows(target,mode)}).catch(()=>{});
      return true;
    }
    if(interaction.isStringSelectMenu()&&interaction.customId.startsWith("molly_ticket_dash_embed_action:")){
      const target=interaction.customId.split(":")[1],action=String(interaction.values?.[0]||"");
      if(!["panel","ticket"].includes(target)){await interaction.reply({content:"Embed no válido.",ephemeral:true});return true;}
      if(action==="back"){
        await interaction.update({embeds:[ticketDashboardEmbed(interaction.guild.id)],components:ticketDashboardRows(interaction.guild.id,"panel",mode)});
        return true;
      }
      if(action==="default"){
        const cfg=cfgFor(interaction.guild.id);
        if(target==="panel"){delete cfg.panelCustomEmbed;cfg.panelEmbedKey=null;}
        else{delete cfg.ticketCustomEmbed;cfg.ticketEmbedKey=null;}
        await save();
        await interaction.update({embeds:[ticketDashboardEmbed(interaction.guild.id)],components:ticketCustomEmbedEditorRows(target,mode)});
        await interaction.followUp({content:"Plantilla predeterminada restaurada para este embed.",ephemeral:true}).catch(()=>{});
        return true;
      }
      await interaction.reply({content:"Selecciona una acción válida para el embed.",ephemeral:true});
      return true;
    }
    if (interaction.isButton() && interaction.customId.startsWith("molly_ticket_dash_embed_default:")) {
      const target=interaction.customId.split(":")[1],cfg=cfgFor(interaction.guild.id);
      if(!["panel","ticket"].includes(target)){await interaction.reply({content:"Embed no válido.",ephemeral:true});return true;}
      if(target==="panel"){delete cfg.panelCustomEmbed;cfg.panelEmbedKey=null;}
      else{delete cfg.ticketCustomEmbed;cfg.ticketEmbedKey=null;}
      await save();
      await interaction.update({embeds:[ticketDashboardEmbed(interaction.guild.id)],components:ticketCustomEmbedEditorRows(target,mode)});
      await interaction.followUp({content:"Plantilla predeterminada restaurada para este embed.",ephemeral:true}).catch(()=>{});
      return true;
    }
    if (interaction.isButton() && interaction.customId === "molly_ticket_dash_embed_back") {
      await interaction.update({embeds:[ticketDashboardEmbed(interaction.guild.id)],components:ticketDashboardRows(interaction.guild.id,"panel",mode)});
      return true;
    }
    if (interaction.isButton() && interaction.customId === "molly_ticket_dash_publish") { await publishTicketPanel(interaction); return true; }
    if (interaction.isButton() && interaction.customId === "molly_ticket_dash_refresh") {
      await interaction.update({ embeds: [ticketDashboardEmbed(interaction.guild.id)], components: ticketDashboardRows(interaction.guild.id, "panel", mode) }); return true;
    }
  }

  if (interaction.isStringSelectMenu() && interaction.customId === "molly_ticket_open") {
    if (!interaction.guild) { await interaction.reply({ content: "Este panel solo funciona en un servidor.", ephemeral: true }); return true; }
    const cfg = cfgFor(interaction.guild.id), key = interaction.values[0], item = cfg.types[key];
    if (!item || item.enabled === false) { await interaction.reply({ content: "Ese tipo de ticket no está disponible.", ephemeral: true }); return true; }
    const modal = new ModalBuilder().setCustomId("molly_ticket_description:" + key).setTitle(("Ticket: " + item.label).slice(0, 45))
      .addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("description")
        .setLabel("Cuéntanos brevemente tu situación").setStyle(TextInputStyle.Paragraph)
        .setPlaceholder("Explica qué necesitas y añade los detalles importantes...").setMinLength(5).setMaxLength(1000).setRequired(true)));
    await interaction.showModal(modal); return true;
  }
  if (interaction.isModalSubmit() && interaction.customId.startsWith("molly_ticket_description:")) {
    if (!interaction.guild) { await interaction.reply({ content: "Este formulario solo funciona en un servidor.", ephemeral: true }); return true; }
    const key = interaction.customId.split(":")[1], description = interaction.fields.getTextInputValue("description").trim();
    if (description.length < 5) { await interaction.reply({ content: "Escribe un poco más sobre tu solicitud.", ephemeral: true }); return true; }
    await openTicket(interaction, key, description); return true;
  }
  if (interaction.isButton() && interaction.customId.startsWith("molly_ticket_claim:")) {
    const channelId=interaction.customId.split(":")[1],cfg=cfgFor(interaction.guild?.id),record=cfg.records[channelId];
    if(!interaction.guild||interaction.channelId!==channelId||!record||record.status!=="open"){await interaction.reply({content:"Este ticket ya no está disponible para asignar.",ephemeral:true});return true;}
    const member=await interaction.guild.members.fetch(interaction.user.id).catch(()=>null);
    const allowed=rolesOf(cfg).some(id=>member?.roles.cache.has(id))||interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels);
    if(!allowed){await interaction.reply({content:"Solo el equipo de soporte puede tomar este ticket.",ephemeral:true});return true;}
    if(record.claimedBy&&record.claimedBy!==interaction.user.id){await interaction.reply({content:"Este ticket ya está asignado a <@"+record.claimedBy+">.",ephemeral:true});return true;}
    record.claimedBy=interaction.user.id;record.claimedAt=Date.now();await save();
    const row=new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("molly_ticket_claim:"+channelId).setLabel("Asignado a "+interaction.user.username.slice(0,65)).setStyle(ButtonStyle.Success).setDisabled(true),
      new ButtonBuilder().setCustomId("molly_ticket_add_member:"+channelId).setLabel("Añadir participante").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("molly_ticket_close:"+channelId).setLabel("Cerrar ticket").setStyle(ButtonStyle.Danger)
    );
    await interaction.update({components:[row]});
    await log(interaction.guild,cfg,new EmbedBuilder().setColor(BIXIE_COLORS.info).setTitle("🙋 Ticket asignado").setDescription("Canal: <#"+channelId+">\nResponsable: <@"+interaction.user.id+">"));
    return true;
  }
  if (interaction.isButton() && interaction.customId.startsWith("molly_ticket_rating:")) {
    const [,channelId,rawScore]=interaction.customId.split(":"),score=Number(rawScore);
    if(![1,2,3,4,5].includes(score)){await interaction.reply({content:"La puntuación no es válida.",ephemeral:true});return true;}
    const guild=interaction.client.guilds.cache.find(g=>cfgFor(g.id).records[channelId]);
    if(!guild){await interaction.reply({content:"No pude encontrar el registro de este ticket.",ephemeral:true});return true;}
    const cfg=cfgFor(guild.id),record=cfg.records[channelId];
    if(!record||record.userId!==interaction.user.id||record.status!=="closed"){await interaction.reply({content:"Esta encuesta no corresponde a tu ticket.",ephemeral:true});return true;}
    if(record.rating){await interaction.reply({content:"Ya registramos tu valoración. ¡Gracias!",ephemeral:true});return true;}
    record.rating=score;record.ratedAt=Date.now();await save();
    await log(guild,cfg,new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("⭐ Valoración de ticket").setDescription("Canal: <#"+channelId+">\nUsuario: <@"+interaction.user.id+">\nPuntuación: **"+score+"/5**"));
    await interaction.update({content:"¡Gracias por valorar la atención! Tu respuesta quedó registrada.",components:[]});
    return true;
  }
  if (interaction.isButton() && interaction.customId.startsWith("molly_ticket_add_member:")) {
    const channelId = interaction.customId.split(":")[1], channel = interaction.channel;
    const cfg = cfgFor(interaction.guild?.id), record = cfg.records[channelId];
    if (!interaction.guild || channel?.id !== channelId || !record || record.status !== "open") {
      await interaction.reply({ content: "Este ticket no está abierto o no corresponde a este canal.", ephemeral: true }); return true;
    }
    const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
    const allowed = record.userId === interaction.user.id || rolesOf(cfg).some(id => member?.roles.cache.has(id)) ||
      interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels);
    if (!allowed) { await interaction.reply({ content: "Solo quien abrió el ticket o el equipo de soporte puede invitar participantes.", ephemeral: true }); return true; }
    const selector = new UserSelectMenuBuilder().setCustomId("molly_ticket_add_member_select:" + channelId)
      .setPlaceholder("Selecciona hasta 10 participantes").setMinValues(1).setMaxValues(10);
    await interaction.reply({ content: "Selecciona las personas que podrán ver y participar en este ticket.", components: [new ActionRowBuilder().addComponents(selector)], ephemeral: true });
    return true;
  }
  if (interaction.isUserSelectMenu() && interaction.customId.startsWith("molly_ticket_add_member_select:")) {
    const channelId = interaction.customId.split(":")[1], channel = interaction.channel;
    const cfg = cfgFor(interaction.guild?.id), record = cfg.records[channelId];
    if (!interaction.guild || channel?.id !== channelId || !record || record.status !== "open") {
      await interaction.reply({ content: "Este ticket ya no está abierto.", ephemeral: true }); return true;
    }
    const actor = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
    const allowed = record.userId === interaction.user.id || rolesOf(cfg).some(id => actor?.roles.cache.has(id)) ||
      interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels);
    if (!allowed) { await interaction.reply({ content: "No tienes permiso para invitar participantes a este ticket.", ephemeral: true }); return true; }
    await interaction.deferReply({ ephemeral: true });
    const participantIds = new Set(Array.isArray(record.participantIds) ? record.participantIds : []);
    const added = [], skipped = [];
    for (const id of interaction.values || []) {
      const member = await interaction.guild.members.fetch(id).catch(() => null);
      if (!member || member.user.bot || member.id === record.userId || participantIds.has(member.id)) { skipped.push(id); continue; }
      try {
        await channel.permissionOverwrites.edit(member.id, {
          ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true, EmbedLinks: true
        });
        participantIds.add(member.id);
        added.push(member.id);
      } catch (error) {
        console.warn("[BIXIE][TICKETS] No se pudo añadir participante:", error.message);
        skipped.push(member.id);
      }
    }
    record.participantIds = [...participantIds];
    await save();
    if (added.length) {
      await channel.send({
        content: "Se ha autorizado a " + added.map(id => "<@" + id + ">").join(", ") + " para participar en este ticket.",
        allowedMentions: { users: added }
      }).catch(() => {});
      await log(interaction.guild, cfg, new EmbedBuilder().setColor(BIXIE_COLORS.info).setTitle("Participantes añadidos al ticket")
        .setDescription("Canal: <#" + channelId + ">\nInvitados por: <@" + interaction.user.id + ">\nParticipantes: " + added.map(id => "<@" + id + ">").join(", ")));
    }
    await interaction.editReply(added.length
      ? "Participantes añadidos: **" + added.length + "**." + (skipped.length ? " Omitidos: **" + skipped.length + "**." : "")
      : "No se añadieron participantes. Comprueba que sigan en el servidor y que no estén ya autorizados.");
    return true;
  }
  if (interaction.isModalSubmit() && interaction.customId.startsWith("molly_ticket_close_reason:")) {
    const channelId = interaction.customId.split(":")[1];
    const reason = interaction.fields.getTextInputValue("reason").trim();
    if (reason.length < 5) {
      await interaction.reply({ content: "El motivo debe contener al menos cinco caracteres.", ephemeral: true });
      return true;
    }
    await closeTicket(interaction, channelId, reason);
    return true;
  }
  if (interaction.isButton() && interaction.customId.startsWith("molly_ticket_reopen:")) {
    await reopenTicket(interaction, interaction.customId.split(":")[1]); return true;
  }
  if (interaction.isButton() && interaction.customId.startsWith("molly_ticket_close:")) {
    await requestTicketClose(interaction, interaction.customId.split(":")[1]); return true;
  }
  return false;
}
