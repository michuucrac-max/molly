import { BIXIE_COLORS, buildBixieFooterPayload } from "./bixiePresentation.js";
import fs from "node:fs";
import path from "node:path";
import {
  SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChannelType,
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelSelectMenuBuilder,
  ModalBuilder, TextInputBuilder, TextInputStyle
} from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { parseBirthdayDate } from "./birthdayDateParser.js";
import { resolveBixieEmojiText } from "./emojiLibrary.js";

const DATA_FILE = path.resolve("./.molly-data/birthday-data.json");
const DEFAULT_DATA = { users: {}, guilds: {}, sent: {} };
let data = structuredClone(DEFAULT_DATA);
let saveQueue = Promise.resolve();
let birthdayTimer = null;
let checking = false;

const DEFAULT_TEMPLATE = Object.freeze({
  title: "¡Feliz cumpleaños, {username}!",
  description: "Hoy celebramos a {mention}. Que tu día venga con buenos momentos, sorpresas bonitas y mucha torta. {emoji:birthday}\n\n¡Hoy cumples **{age} años**! {emoji:birthday}\n\n{birthday_date}",
  color: "E8A8D8",
  author: "Bixie · Celebraciones",
  footer: "Bixie · Haz que cada cumpleaños cuente {emoji:birthday}",
  image: "",
  thumbnail: ""
});

export const birthdaySlashCommands = [
  new SlashCommandBuilder()
    .setName("birthday")
    .setDescription("Registra tu cumpleaños o configura las celebraciones del servidor.")
    .addSubcommand(sub => sub.setName("set").setDescription("Escribe tu fecha de nacimiento para anunciar cuántos años cumples.")
      .addStringOption(option => option.setName("date").setDescription("Ej.: 25/12/2008, 2008/12/25 o veinticinco de diciembre de dos mil ocho.").setMaxLength(100).setRequired(true)))
    .addSubcommand(sub => sub.setName("show").setDescription("Consulta tu fecha guardada de forma privada."))
    .addSubcommand(sub => sub.setName("remove").setDescription("Elimina tu fecha de nacimiento guardada."))
    .addSubcommand(sub => sub.setName("panel").setDescription("Abre el panel administrativo de celebraciones de cumpleaños."))
].map(command => command.toJSON());

function persistSnapshot() {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  const temp = DATA_FILE + ".tmp";
  fs.writeFileSync(temp, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(temp, DATA_FILE);
}
function save() {
  const snapshot = structuredClone(data);
  saveQueue = saveQueue.then(async () => {
    persistSnapshot();
    if (isDatabaseReady()) await setStoredJson("birthday-data.json", snapshot);
  }).catch(error => console.error("[BIXIE][BIRTHDAY] No se pudieron guardar los datos:", error.message));
  return saveQueue;
}
export async function initializeBirthdayStorage() {
  let stored = null;
  if (isDatabaseReady()) stored = await getStoredJson("birthday-data.json", null).catch(() => null);
  if (stored && typeof stored === "object" && !Array.isArray(stored)) data = { ...structuredClone(DEFAULT_DATA), ...stored };
  else {
    try {
      const local = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
      if (local && typeof local === "object" && !Array.isArray(local)) data = { ...structuredClone(DEFAULT_DATA), ...local };
    } catch {}
  }
  data.users ||= {};
  data.guilds ||= {};
  data.sent ||= {};
  if (isDatabaseReady() && !stored) await save();
  return true;
}
export async function flushBirthdayStorage() { await saveQueue; }

function validTimezone(zone) {
  try { new Intl.DateTimeFormat("es-CO", { timeZone: zone }).format(new Date()); return true; }
  catch { return false; }
}
function localParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  }).formatToParts(date);
  return Object.fromEntries(parts.filter(part => part.type !== "literal").map(part => [part.type, part.value]));
}
function isLeapYear(year) { return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0); }
function dateLabel(day, month) {
  return new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", timeZone: "UTC" })
    .format(new Date(Date.UTC(2020, month - 1, day)));
}
function replaceVariables(value, values) {
  return String(value ?? "").replace(/\{([a-z][a-z0-9_]*)\}/gi, (match, key) => {
    const found = values[String(key).toLowerCase()];
    return found === undefined || found === null ? match : String(found);
  });
}
function templateFor(guildConfig) {
  return { ...DEFAULT_TEMPLATE, ...(guildConfig?.template || {}) };
}
function ageFor(record, year) {
  return Math.max(0, year - Number(record.year));
}
function buildBirthdayEmbed(guild, channel, member, record, date, template) {
  const age = ageFor(record, date.year);
  const monthName = new Intl.DateTimeFormat("es-CO", { month: "long", timeZone: "UTC" })
    .format(new Date(Date.UTC(2020, Number(record?.month || date.month) - 1, 1)));
  const values = {
    mention: member ? "<@" + member.id + ">" : "",
    member: member ? "<@" + member.id + ">" : "",
    user: member ? "<@" + member.id + ">" : "",
    username: member?.user?.globalName || member?.user?.username || member?.displayName || "Invitado",
    userid: member?.id || "",
    server: guild?.name || "",
    servername: guild?.name || "",
    serverid: guild?.id || "",
    channel: channel?.name ? "#" + channel.name : "",
    date: new Date().toLocaleDateString("es-CO"),
    day: String(record?.day ?? date.day),
    month: String(record?.month ?? date.month),
    month_name: monthName,
    birthday_date: dateLabel(Number(record?.day ?? date.day), Number(record?.month ?? date.month)),
    age: String(age),
    age_line: "Hoy cumple " + age + " años. {emoji:birthday}",
    birth_year: "",
    birth_date: ""
  };
  const colorText = String(template.color || DEFAULT_TEMPLATE.color).replace(/^#/, "");
  const color = /^[0-9a-f]{6}$/i.test(colorText) ? Number.parseInt(colorText, 16) : BIXIE_COLORS.brand;
  const embed = new EmbedBuilder().setColor(color);
  const title = resolveBixieEmojiText(replaceVariables(template.title, values)).slice(0, 256);
  const description = resolveBixieEmojiText(replaceVariables(template.description, values)).slice(0, 4096);
  const author = resolveBixieEmojiText(replaceVariables(template.author, values)).slice(0, 256);
  const footer = resolveBixieEmojiText(replaceVariables(template.footer, values)).slice(0, 2048);
  if (title) embed.setTitle(title);
  if (description) embed.setDescription(description);
  if (author) embed.setAuthor({ name: author });
  if (footer) embed.setFooter({ text: footer });
  if (template.thumbnail) {
    const avatarUrl = member?.user?.displayAvatarURL?.({ extension: "png", size: 512 }) || "";
    const thumbnailUrl = String(template.thumbnail).replace(/\{user\}/gi, avatarUrl);
    if (thumbnailUrl) embed.setThumbnail(thumbnailUrl);
  }
  if (template.image) embed.setImage(template.image);
  return embed;
}
function isAdmin(interaction) {
  return Boolean(interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild) ||
    interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ||
    interaction.guild?.ownerId === interaction.user.id);
}
function validHttps(value) {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}
async function replyPrivate(interaction, content) {
  if (interaction.deferred || interaction.replied) await interaction.followUp({ content, ephemeral: true }).catch(() => {});
  else await interaction.reply({ content, ephemeral: true }).catch(() => {});
}

function guildBirthdayConfig(guildId) {
  data.guilds[guildId] ||= { channelId: "", timeZone: "UTC", template: {} };
  const config = data.guilds[guildId];
  config.template ||= {};
  config.timeZone ||= "UTC";
  return config;
}
function birthdayPanelEmbed(guild, config) {
  const template = templateFor(config);
  return new EmbedBuilder()
    .setColor(BIXIE_COLORS.brand)
    .setTitle("Cumpleaños · Panel de administración")
    .setDescription("Configura dónde y cómo Bixie celebrará los cumpleaños. Cada persona registra su propia fecha mediante **/birthday set**; el panel no permite consultar ni modificar fechas personales.")
    .addFields(
      { name: "Canal de anuncios", value: config.channelId ? "<#" + config.channelId + ">" : "Sin configurar", inline: true },
      { name: "Zona horaria", value: config.timeZone || "UTC", inline: true },
      { name: "Plantilla", value: template.title || "Sin título", inline: false },
      { name: "Edad", value: "Se calcula automáticamente y se muestra mediante {age}.", inline: false },
      { name: "Año de nacimiento", value: "Siempre permanece privado y no se incluye en el anuncio.", inline: false }
    )
    .setFooter(buildBixieFooterPayload(guild.name + " · Solo el equipo administrador puede usar este panel", "birthday"));
}
function birthdayPanelPayload(guild, userId, config) {
  const channel = new ChannelSelectMenuBuilder()
    .setCustomId("molly_birthday:channel:" + guild.id + ":" + userId)
    .setChannelTypes(ChannelType.GuildText)
    .setMinValues(1)
    .setMaxValues(1)
    .setPlaceholder(config.channelId ? "Cambiar canal de cumpleaños" : "Seleccionar canal de cumpleaños");
  const channelRow = new ActionRowBuilder().addComponents(channel);
  const buttons = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("molly_birthday:timezone:" + guild.id + ":" + userId).setLabel("Zona horaria").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("molly_birthday:template:" + guild.id + ":" + userId).setLabel("Editar plantilla").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("molly_birthday:images:" + guild.id + ":" + userId).setLabel("Imágenes").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("molly_birthday:test:" + guild.id + ":" + userId).setLabel("Publicar prueba").setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId("molly_birthday:refresh:" + guild.id + ":" + userId).setLabel("Actualizar").setStyle(ButtonStyle.Secondary)
  );
  return { embeds: [birthdayPanelEmbed(guild, config)], components: [channelRow, buttons] };
}
function birthdayModal(customId, title, fields) {
  const modal = new ModalBuilder().setCustomId(customId).setTitle(title);
  modal.addComponents(...fields.map(field => {
    const input = new TextInputBuilder()
      .setCustomId(field.id)
      .setLabel(field.label)
      .setStyle(field.paragraph ? TextInputStyle.Paragraph : TextInputStyle.Short)
      .setRequired(field.required === true)
      .setMaxLength(field.max || 100)
      .setPlaceholder(field.placeholder || "");
    if (field.value) input.setValue(String(field.value).slice(0, field.max || 100));
    return new ActionRowBuilder().addComponents(input);
  }));
  return modal;
}
async function replyBirthdayPanelError(interaction, message) {
  if (interaction.deferred || interaction.replied) await interaction.followUp({ content: message, ephemeral: true }).catch(() => {});
  else await interaction.reply({ content: message, ephemeral: true }).catch(() => {});
}
async function refreshBirthdayPanel(interaction, userId, config) {
  await interaction.update(birthdayPanelPayload(interaction.guild, userId, config));
}
async function publishBirthdayPreview(interaction, config) {
  if (!config.channelId) {
    await replyBirthdayPanelError(interaction, "Primero selecciona el canal donde se publicarán los cumpleaños.");
    return;
  }
  const channel = await interaction.guild.channels.fetch(config.channelId).catch(() => null);
  if (!channel?.isTextBased()) {
    await replyBirthdayPanelError(interaction, "El canal configurado ya no está disponible. Selecciona otro desde el panel.");
    return;
  }
  const now = localParts(new Date(), config.timeZone || "UTC");
  const sample = { day: Number(now.day), month: Number(now.month), year: Number(now.year) - 18 };
  const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => interaction.member);
  const embed = buildBirthdayEmbed(interaction.guild, channel, member, sample, now, templateFor(config));
  const sent = await channel.send({ embeds: [embed], allowedMentions: { parse: [] } }).catch(() => null);
  if (!sent) {
    await replyBirthdayPanelError(interaction, "No pude publicar la vista previa. Comprueba que Bixie pueda ver el canal, enviar mensajes e insertar enlaces.");
    return;
  }
  await replyBirthdayPanelError(interaction, "La vista previa se publicó en " + channel + ". No modifica ni anuncia tu fecha real.");
}

export async function handleBirthdaySlash(interaction) {
  if (!interaction.isChatInputCommand?.() || interaction.commandName !== "birthday") return false;
  const sub = interaction.options.getSubcommand();
  const userId = String(interaction.user.id);
  if (sub === "set") {
    const rawDate = interaction.options.getString("date", true);
    const parsed = parseBirthdayDate(rawDate);
    if (!parsed) {
      await replyPrivate(interaction, "No pude reconocer esa fecha. Prueba con **25/12/2008**, **2008/12/25**, **25 de diciembre de 2008** o **veinticinco de diciembre de dos mil ocho**. También puedes escribir el día, mes y año con palabras.");
      return true;
    }
    data.users[userId] = {
      ...data.users[userId],
      ...parsed,
      shareBirthYear: false,
      updatedAt: Date.now()
    };
    await save();
    const formatted = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
      .format(new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)));
    await replyPrivate(interaction, "Tu fecha **" + formatted + "** quedó guardada de forma privada. Cuando llegue tu cumpleaños, Bixie anunciará públicamente cuántos años cumples en los servidores que tengan las celebraciones activadas. El año de nacimiento no se mostrará.");
    return true;
  }
  if (sub === "show") {
    const record = data.users[userId];
    if (!record) await replyPrivate(interaction, "Todavía no has registrado tu fecha de nacimiento. Usa /birthday set.");
    else {
      const formatted = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
        .format(new Date(Date.UTC(record.year, record.month - 1, record.day)));
      await replyPrivate(interaction, "Tu fecha guardada es **" + formatted + "**. Tu edad se calculará automáticamente y se mostrará en la felicitación pública.");
    }
    return true;
  }
  if (sub === "remove") {
    if (!data.users[userId]) {
      await replyPrivate(interaction, "No tienes una fecha de nacimiento guardada.");
      return true;
    }
    delete data.users[userId];
    await save();
    await replyPrivate(interaction, "Tu fecha de nacimiento se eliminó. Ya no se publicarán felicitaciones basadas en ese registro.");
    return true;
  }
  if (sub === "panel") {
    if (!interaction.guild) {
      await replyPrivate(interaction, "El panel de cumpleaños solo está disponible dentro de un servidor.");
      return true;
    }
    if (!isAdmin(interaction)) {
      await replyPrivate(interaction, "Necesitas el permiso **Gestionar servidor** para abrir este panel.");
      return true;
    }
    const config = guildBirthdayConfig(String(interaction.guild.id));
    await interaction.reply({ ...birthdayPanelPayload(interaction.guild, userId, config), ephemeral: true });
    return true;
  }
  return false;
}

export async function handleBirthdayInteraction(interaction) {
  const customId = String(interaction.customId || "");
  const isPanel = customId.startsWith("molly_birthday:");
  const isModal = customId.startsWith("molly_birthday_modal:");
  if (!isPanel && !isModal) return false;
  const parts = customId.split(":");
  const action = parts[1] || "";
  const guildId = parts[2] || "";
  const ownerId = parts[3] || "";
  if (!interaction.guild || String(interaction.guild.id) !== guildId) {
    await replyBirthdayPanelError(interaction, "Este panel solo funciona en el servidor donde se abrió.");
    return true;
  }
  if (interaction.user.id !== ownerId) {
    await replyBirthdayPanelError(interaction, "Solo la persona que abrió el panel puede utilizar sus controles.");
    return true;
  }
  if (!isAdmin(interaction)) {
    await replyBirthdayPanelError(interaction, "Necesitas el permiso **Gestionar servidor** para modificar las celebraciones.");
    return true;
  }
  const config = guildBirthdayConfig(guildId);

  if (isModal && interaction.isModalSubmit?.()) {
    if (action === "timezone") {
      const zone = interaction.fields.getTextInputValue("timezone").trim();
      if (!validTimezone(zone)) {
        await replyBirthdayPanelError(interaction, "La zona horaria no es válida. Usa un identificador IANA, como **America/Bogota**.");
        return true;
      }
      config.timeZone = zone;
    } else if (action === "template" || action === "images") {
      const fields = action === "template"
        ? ["title","description","color","author","footer"]
        : ["image","thumbnail"];
      for (const key of fields) {
        const value = interaction.fields.getTextInputValue(key).trim();
        if (!value) continue;
        const clean = value;
        if (key === "color" && clean.toLowerCase() !== "limpiar" && !/^(#)?[0-9a-f]{6}$/i.test(clean)) {
          await replyBirthdayPanelError(interaction, "El color debe ser hexadecimal de seis caracteres, por ejemplo **#E8A8D8**.");
          return true;
        }
        if (key === "image" && clean.toLowerCase() !== "limpiar" && !validHttps(clean)) {
          await replyBirthdayPanelError(interaction, "La imagen principal debe usar un enlace HTTPS válido. Escribe **limpiar** para quitarla.");
          return true;
        }
        config.template ||= {};
        if (clean.toLowerCase() === "limpiar") {
          if (key === "color") config.template.color = DEFAULT_TEMPLATE.color;
          else delete config.template[key];
        } else {
          config.template[key] = key === "color" ? clean.replace(/^#/,"").toUpperCase() : clean;
        }
      }
    } else {
      await replyBirthdayPanelError(interaction, "La acción del panel no es válida.");
      return true;
    }
    await save();
    await interaction.update(birthdayPanelPayload(interaction.guild, ownerId, config));
    return true;
  }

  if (interaction.isChannelSelectMenu?.() && action === "channel") {
    const channelId = interaction.values?.[0];
    const channel = channelId ? await interaction.guild.channels.fetch(channelId).catch(() => null) : null;
    if (!channel || channel.type !== ChannelType.GuildText || channel.guildId !== guildId) {
      await replyBirthdayPanelError(interaction, "Selecciona un canal de texto de este servidor.");
      return true;
    }
    config.channelId = channel.id;
    await save();
    await refreshBirthdayPanel(interaction, ownerId, config);
    return true;
  }

  if (interaction.isButton?.()) {
    if (action === "timezone") {
      await interaction.showModal(birthdayModal("molly_birthday_modal:timezone:" + guildId + ":" + ownerId, "Zona horaria", [
        { id: "timezone", label: "Zona horaria IANA", value: config.timeZone || "UTC", max: 80, required: true, placeholder: "America/Bogota" }
      ]));
      return true;
    }
    if (action === "template") {
      const template = templateFor(config);
      await interaction.showModal(birthdayModal("molly_birthday_modal:template:" + guildId + ":" + ownerId, "Editar plantilla", [
        { id: "title", label: "Título", value: template.title, max: 256 },
        { id: "description", label: "Descripción", value: template.description, max: 3500, paragraph: true },
        { id: "color", label: "Color hexadecimal", value: template.color, max: 7 },
        { id: "author", label: "Autor", value: template.author, max: 256 },
        { id: "footer", label: "Pie del embed", value: template.footer, max: 2048 }
      ]));
      return true;
    }
    if (action === "images") {
      const template = templateFor(config);
      await interaction.showModal(birthdayModal("molly_birthday_modal:images:" + guildId + ":" + ownerId, "Imágenes de cumpleaños", [
        { id: "image", label: "Imagen principal (HTTPS)", value: template.image, max: 500, placeholder: "https://... o limpiar" },
        { id: "thumbnail", label: "Miniatura (HTTPS o {user})", value: template.thumbnail, max: 500, placeholder: "https://..., {user} o limpiar" }
      ]));
      return true;
    }
    if (action === "test") {
      await publishBirthdayPreview(interaction, config);
      return true;
    }
    if (action === "refresh") {
      await interaction.update(birthdayPanelPayload(interaction.guild, ownerId, config));
      return true;
    }
  }
  return false;
}

async function checkBirthdays(client) {
  if (checking) return;
  checking = true;
  try {
    const now = new Date();
    for (const [guildId, config] of Object.entries(data.guilds || {})) {
      if (!config?.channelId) continue;
      const parts = localParts(now, config.timeZone || "UTC");
      if (Number(parts.hour) < 9) continue;
      const year = Number(parts.year), month = Number(parts.month);
      const today = Number(parts.day);
      for (const [userId, record] of Object.entries(data.users || {})) {
        if (!record || Number(record.month) !== month) continue;
        const birthdayDay = Number(record.day);
        const observedDay = month === 2 && birthdayDay === 29 && !isLeapYear(year) ? 28 : birthdayDay;
        if (observedDay !== today) continue;
        const sentKey = guildId + ":" + userId + ":" + year;
        if (data.sent[sentKey]) continue;
        const guild = await client.guilds.fetch(guildId).catch(() => null);
        if (!guild) continue;
        const member = await guild.members.fetch(userId).catch(() => null);
        if (!member || member.user.bot) {
          data.sent[sentKey] = Date.now();
          await save();
          continue;
        }
        const channel = await guild.channels.fetch(config.channelId).catch(() => null);
        if (!channel?.isTextBased()) continue;
        const embed = buildBirthdayEmbed(guild, channel, member, record, parts, templateFor(config));
        const sent = await channel.send({ embeds: [embed], allowedMentions: { parse: [], users: [userId] } }).catch(error => {
          console.warn("[BIXIE][BIRTHDAY] No se pudo publicar una felicitación en " + guildId + ":", error.message);
          return null;
        });
        if (sent) {
          data.sent[sentKey] = Date.now();
          await save();
        }
      }
    }
    const cutoff = Date.now() - 400 * 24 * 60 * 60 * 1000;
    for (const [key, timestamp] of Object.entries(data.sent || {})) {
      if (Number(timestamp) < cutoff) delete data.sent[key];
    }
  } finally {
    checking = false;
  }
}
export function startBirthdayEvents(client) {
  if (birthdayTimer) clearInterval(birthdayTimer);
  checkBirthdays(client).catch(error => console.error("[BIXIE][BIRTHDAY] Error revisando fechas:", error));
  birthdayTimer = setInterval(() => {
    checkBirthdays(client).catch(error => console.error("[BIXIE][BIRTHDAY] Error revisando fechas:", error));
  }, 60_000);
  birthdayTimer.unref?.();
}
export function stopBirthdayEvents() {
  if (birthdayTimer) clearInterval(birthdayTimer);
  birthdayTimer = null;
}
