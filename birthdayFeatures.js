import fs from "node:fs";
import path from "node:path";
import {
  SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChannelType,
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelSelectMenuBuilder,
  ModalBuilder, TextInputBuilder, TextInputStyle
} from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";

const DATA_FILE = path.resolve("./.molly-data/birthday-data.json");
const DEFAULT_DATA = { users: {}, guilds: {}, sent: {} };
let data = structuredClone(DEFAULT_DATA);
let saveQueue = Promise.resolve();
let birthdayTimer = null;
let checking = false;

const DEFAULT_TEMPLATE = Object.freeze({
  title: "¡Feliz cumpleaños, {username}!",
  description: "Hoy celebramos a {mention}. Que tu día venga con buenos momentos, sorpresas bonitas y mucha torta. 🎂\n\n¡Hoy cumples **{age} años**! 🎈\n\n{birthday_date}",
  color: "E8A8D8",
  author: "Molly · Celebraciones",
  footer: "Molly · Haz que cada cumpleaños cuente 🎉",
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
];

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
  }).catch(error => console.error("[MOLLY][BIRTHDAY] No se pudieron guardar los datos:", error.message));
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

function isValidDate(day, month, year) {
  if (!Number.isInteger(day) || !Number.isInteger(month) || !Number.isInteger(year)) return false;
  if (year < 1900 || year > new Date().getFullYear()) return false;
  const value = new Date(Date.UTC(year, month - 1, day));
  const today = new Date();
  const endOfToday = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return value.getUTCFullYear() === year && value.getUTCMonth() === month - 1 &&
    value.getUTCDate() === day && value.getTime() <= endOfToday;
}
const SPANISH_MONTHS = new Map([
  ["enero",1],["ene",1],["febrero",2],["feb",2],["marzo",3],["mar",3],
  ["abril",4],["abr",4],["mayo",5],["may",5],["junio",6],["jun",6],
  ["julio",7],["jul",7],["agosto",8],["ago",8],["septiembre",9],["setiembre",9],["sep",9],
  ["octubre",10],["oct",10],["noviembre",11],["nov",11],["diciembre",12],["dic",12]
]);
const SPANISH_NUMBERS = new Map([
  ["cero",0],["un",1],["uno",1],["una",1],["dos",2],["tres",3],["cuatro",4],
  ["cinco",5],["seis",6],["siete",7],["ocho",8],["nueve",9],["diez",10],
  ["once",11],["doce",12],["trece",13],["catorce",14],["quince",15],
  ["dieciseis",16],["diecisiete",17],["dieciocho",18],["diecinueve",19],
  ["veinte",20],["veinti",20],["veintiuno",21],["veintiun",21],["veintiuna",21],
  ["veintidos",22],["veintitres",23],["veinticuatro",24],["veinticinco",25],
  ["veintiseis",26],["veintisiete",27],["veintiocho",28],["veintinueve",29],
  ["treinta",30],["cuarenta",40],["cincuenta",50],["sesenta",60],
  ["setenta",70],["ochenta",80],["noventa",90],["cien",100],["ciento",100],
  ["doscientos",200],["doscientas",200],["trescientos",300],["trescientas",300],
  ["cuatrocientos",400],["cuatrocientas",400],["quinientos",500],["quinientas",500],
  ["seiscientos",600],["seiscientas",600],["setecientos",700],["setecientas",700],
  ["ochocientos",800],["ochocientas",800],["novecientos",900],["novecientas",900]
]);
function normalizeDateWords(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es").replace(/[,;]+/g, " ").replace(/[^a-z0-9/.-]+/g, " ")
    .replace(/\s+/g, " ").trim();
}
function parseSpanishNumber(tokens, asYear = false) {
  const words = tokens.filter(Boolean).filter(word => !["de","del","el","la","dia","mes","ano","nacimiento","y"].includes(word));
  if (!words.length) return null;
  if (words.length === 1 && /^\d{1,4}$/.test(words[0])) return Number(words[0]);
  if (asYear && words.length === 2 && ["diecinueve","veinte"].includes(words[0])) {
    const tail = parseSpanishNumber([words[1]], false);
    if (Number.isInteger(tail) && tail >= 0 && tail <= 99) return (words[0] === "diecinueve" ? 1900 : 2000) + tail;
  }
  let total = 0, current = 0;
  for (const word of words) {
    if (word === "mil") {
      total += (current || 1) * 1000;
      current = 0;
      continue;
    }
    if (!SPANISH_NUMBERS.has(word)) return null;
    current += SPANISH_NUMBERS.get(word);
  }
  return total + current;
}
function validParsedBirthday(day, month, year) {
  return isValidDate(day, month, year) ? { day, month, year } : null;
}
export function parseBirthdayDate(input) {
  const raw = normalizeDateWords(input);
  if (!raw) return null;
  const currentYear = new Date().getFullYear();
  const numeric = raw.match(/^(\d{1,4})\s*([/.-])\s*(\d{1,2})\s*\2\s*(\d{1,4})$/);
  if (numeric) {
    const a = Number(numeric[1]), b = Number(numeric[3]), d = Number(numeric[4]);
    return numeric[1].length === 4
      ? validParsedBirthday(d, b, a)
      : validParsedBirthday(a, b, d);
  }

  const tokens = raw.replace(/[/.()-]/g, " ").split(/\s+/).filter(Boolean);
  const monthIndex = tokens.findIndex(token => SPANISH_MONTHS.has(token));
  if (monthIndex >= 0) {
    const month = SPANISH_MONTHS.get(tokens[monthIndex]);
    const before = tokens.slice(0, monthIndex);
    const after = tokens.slice(monthIndex + 1);
    const clean = list => list.filter(word => !["de","del","el","la","dia","mes","ano","nacimiento","y"].includes(word));
    const left = clean(before), right = clean(after);
    const candidates = [];
    for (let split = 1; split < left.length; split++) {
      candidates.push([parseSpanishNumber(left.slice(split), true), parseSpanishNumber(left.slice(0, split), false)]);
    }
    for (let split = 1; split < right.length; split++) {
      candidates.push([parseSpanishNumber(right.slice(0, split), false), parseSpanishNumber(right.slice(split), true)]);
      candidates.push([parseSpanishNumber(right.slice(split), false), parseSpanishNumber(right.slice(0, split), true)]);
    }
    if (left.length && right.length) {
      candidates.push([parseSpanishNumber(left, false), parseSpanishNumber(right, true)]);
      candidates.push([parseSpanishNumber(right, false), parseSpanishNumber(left, true)]);
    }
    for (const [day, year] of candidates) {
      const result = validParsedBirthday(day, month, year);
      if (result) return result;
    }
    return null;
  }

  const clean = tokens.filter(word => !["de","del","el","la","dia","mes","ano","nacimiento","y"].includes(word));
  // Primero admite día-mes-año, con números o palabras, en ese orden.
  for (let yearStart = 1; yearStart < clean.length; yearStart++) {
    const year = parseSpanishNumber(clean.slice(yearStart), true);
    if (!Number.isInteger(year) || year < 1900 || year > currentYear) continue;
    const prefix = clean.slice(0, yearStart);
    for (let split = 1; split < prefix.length; split++) {
      const day = parseSpanishNumber(prefix.slice(0, split));
      const month = parseSpanishNumber(prefix.slice(split));
      const result = validParsedBirthday(day, month, year);
      if (result) return result;
    }
  }
  // También permite año-mes-día.
  for (let yearEnd = 1; yearEnd < clean.length; yearEnd++) {
    const year = parseSpanishNumber(clean.slice(0, yearEnd), true);
    if (!Number.isInteger(year) || year < 1900 || year > currentYear) continue;
    const suffix = clean.slice(yearEnd);
    for (let split = 1; split < suffix.length; split++) {
      const month = parseSpanishNumber(suffix.slice(0, split));
      const day = parseSpanishNumber(suffix.slice(split));
      const result = validParsedBirthday(day, month, year);
      if (result) return result;
    }
  }
  return null;
}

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
    age_line: "Hoy cumple " + age + " años. 🎈",
    birth_year: record?.shareBirthYear === true ? String(record.year) : "",
    birth_date: record?.shareBirthYear === true
      ? new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
          .format(new Date(Date.UTC(Number(record.year), Number(record.month) - 1, Number(record.day))))
      : ""
  };
  const colorText = String(template.color || DEFAULT_TEMPLATE.color).replace(/^#/, "");
  const color = /^[0-9a-f]{6}$/i.test(colorText) ? Number.parseInt(colorText, 16) : 0xE8A8D8;
  const embed = new EmbedBuilder().setColor(color);
  const title = replaceVariables(template.title, values).slice(0, 256);
  const description = replaceVariables(template.description, values).slice(0, 4096);
  const author = replaceVariables(template.author, values).slice(0, 256);
  const footer = replaceVariables(template.footer, values).slice(0, 2048);
  if (title) embed.setTitle(title);
  if (description) embed.setDescription(description);
  if (author) embed.setAuthor({ name: author });
  if (footer) embed.setFooter({ text: footer });
  if (template.thumbnail) embed.setThumbnail(template.thumbnail);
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
    .setColor(0xE8A8D8)
    .setTitle("Cumpleaños · Panel de administración")
    .setDescription("Configura dónde y cómo Molly celebrará los cumpleaños. Cada persona registra su propia fecha mediante **/birthday set**; el panel no permite consultar ni modificar fechas personales.")
    .addFields(
      { name: "Canal de anuncios", value: config.channelId ? "<#" + config.channelId + ">" : "Sin configurar", inline: true },
      { name: "Zona horaria", value: config.timeZone || "UTC", inline: true },
      { name: "Plantilla", value: template.title || "Sin título", inline: false },
      { name: "Edad", value: "Se calcula automáticamente y se muestra mediante {age}.", inline: false },
      { name: "Año de nacimiento", value: "Permanece privado; no se publica en el anuncio predeterminado.", inline: false }
    )
    .setFooter({ text: guild.name + " · Solo el equipo administrador puede usar este panel" });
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
  return { embeds: [birthdayPanelEmbed(guild, config)], components: [channelRow, buttons], ephemeral: true };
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
    await replyBirthdayPanelError(interaction, "No pude publicar la vista previa. Comprueba que Molly pueda ver el canal, enviar mensajes e insertar enlaces.");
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
      shareBirthYear: data.users[userId]?.shareBirthYear === true,
      updatedAt: Date.now()
    };
    await save();
    const formatted = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
      .format(new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)));
    await replyPrivate(interaction, "Tu fecha **" + formatted + "** quedó guardada de forma privada. Cuando llegue tu cumpleaños, Molly anunciará públicamente cuántos años cumples en los servidores que tengan las celebraciones activadas. El año de nacimiento no se mostrará.");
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
    await interaction.reply(birthdayPanelPayload(interaction.guild, userId, config));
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
        if (["image","thumbnail"].includes(key) && clean.toLowerCase() !== "limpiar" && !validHttps(clean)) {
          await replyBirthdayPanelError(interaction, "Las imágenes deben usar enlaces HTTPS válidos. Escribe **limpiar** para quitar una imagen.");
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
        { id: "thumbnail", label: "Miniatura (HTTPS)", value: template.thumbnail, max: 500, placeholder: "https://... o limpiar" }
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
          console.warn("[MOLLY][BIRTHDAY] No se pudo publicar una felicitación en " + guildId + ":", error.message);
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
  checkBirthdays(client).catch(error => console.error("[MOLLY][BIRTHDAY] Error revisando fechas:", error));
  birthdayTimer = setInterval(() => {
    checkBirthdays(client).catch(error => console.error("[MOLLY][BIRTHDAY] Error revisando fechas:", error));
  }, 60_000);
  birthdayTimer.unref?.();
}
export function stopBirthdayEvents() {
  if (birthdayTimer) clearInterval(birthdayTimer);
  birthdayTimer = null;
}
