import fs from "node:fs";
import path from "node:path";
import {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  ChannelType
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
  description: "Hoy celebramos a {mention}. Que tu día venga con buenos momentos, sorpresas bonitas y mucha torta. 🎂\n\n{birthday_date}{age_line}",
  color: "E8A8D8",
  author: "Molly · Celebraciones",
  footer: "Molly · Haz que cada cumpleaños cuente 🎉",
  image: "",
  thumbnail: ""
});

export const birthdaySlashCommands = [
  new SlashCommandBuilder()
    .setName("birthday")
    .setDescription("Registra tu cumpleaños y configura las celebraciones del servidor.")
    .addSubcommand(sub => sub.setName("set").setDescription("Guarda tu fecha de nacimiento de forma privada.")
      .addIntegerOption(option => option.setName("day").setDescription("Día de nacimiento.").setMinValue(1).setMaxValue(31).setRequired(true))
      .addIntegerOption(option => option.setName("month").setDescription("Mes de nacimiento (1–12).").setMinValue(1).setMaxValue(12).setRequired(true))
      .addIntegerOption(option => option.setName("year").setDescription("Año de nacimiento.").setMinValue(1900).setMaxValue(new Date().getFullYear()).setRequired(true))
      .addBooleanOption(option => option.setName("share_age").setDescription("Permitir que el anuncio público muestre tu edad. Por defecto: no."))
      .addBooleanOption(option => option.setName("share_birth_year").setDescription("Permitir que el anuncio muestre tu año de nacimiento. Por defecto: no.")))
    .addSubcommand(sub => sub.setName("show").setDescription("Consulta tu fecha guardada en una respuesta privada."))
    .addSubcommand(sub => sub.setName("remove").setDescription("Elimina tu fecha de nacimiento guardada."))
    .addSubcommand(sub => sub.setName("configure").setDescription("Configura el canal y la zona horaria de cumpleaños.")
      .addChannelOption(option => option.setName("channel").setDescription("Canal donde se publicarán las felicitaciones.").addChannelTypes(ChannelType.GuildText).setRequired(true))
      .addStringOption(option => option.setName("timezone").setDescription("Zona IANA, por ejemplo America/Bogota.").setMaxLength(80)))
    .addSubcommand(sub => sub.setName("template").setDescription("Personaliza el embed de cumpleaños de este servidor.")
      .addStringOption(option => option.setName("title").setDescription("Título del embed; escribe limpiar para usar el predeterminado.").setMaxLength(256))
      .addStringOption(option => option.setName("description").setDescription("Descripción del embed.").setMaxLength(3500))
      .addStringOption(option => option.setName("color").setDescription("Color hexadecimal, por ejemplo E8A8D8.").setMaxLength(7))
      .addStringOption(option => option.setName("author").setDescription("Texto del autor.").setMaxLength(256))
      .addStringOption(option => option.setName("footer").setDescription("Texto del pie.").setMaxLength(2048))
      .addStringOption(option => option.setName("image").setDescription("URL HTTPS de la imagen; limpiar para quitarla.").setMaxLength(500))
      .addStringOption(option => option.setName("thumbnail").setDescription("URL HTTPS de la miniatura; limpiar para quitarla.").setMaxLength(500)))
    .addSubcommand(sub => sub.setName("test").setDescription("Envía una vista previa al canal configurado."))
    .addSubcommand(sub => sub.setName("status").setDescription("Consulta la configuración de cumpleaños del servidor."))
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
  const ageAllowed = record?.shareAge === true;
  const age = ageAllowed ? ageFor(record, date.year) : "";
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
    age: ageAllowed ? String(age) : "",
    age_line: ageAllowed ? "Hoy cumple " + age + " años. 🎈" : "",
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

export async function handleBirthdaySlash(interaction) {
  if (!interaction.isChatInputCommand?.() || interaction.commandName !== "birthday") return false;
  const sub = interaction.options.getSubcommand();
  const userId = String(interaction.user.id);
  if (sub === "set") {
    const day = interaction.options.getInteger("day");
    const month = interaction.options.getInteger("month");
    const year = interaction.options.getInteger("year");
    if (!isValidDate(day, month, year)) {
      await replyPrivate(interaction, "Esa fecha no existe o está fuera del intervalo admitido. Revisa el día, mes y año.");
      return true;
    }
    const old = data.users[userId];
    const shareAgeOption = interaction.options.getBoolean("share_age");
    const shareYearOption = interaction.options.getBoolean("share_birth_year");
    data.users[userId] = {
      day, month, year,
      shareAge: shareAgeOption === null ? Boolean(old?.shareAge) : shareAgeOption,
      shareBirthYear: shareYearOption === null ? Boolean(old?.shareBirthYear) : shareYearOption,
      updatedAt: Date.now()
    };
    await save();
    await replyPrivate(interaction, "Tu fecha de nacimiento quedó guardada de forma privada. El año no se muestra por defecto en las felicitaciones. " +
      (data.users[userId].shareAge ? "También autorizaste mostrar tu edad en los anuncios." : "La edad permanecerá oculta en los anuncios.") + " " +
      (data.users[userId].shareBirthYear ? "También autorizaste mostrar el año de nacimiento." : "El año de nacimiento permanecerá oculto."));
    return true;
  }
  if (sub === "show") {
    const record = data.users[userId];
    if (!record) await replyPrivate(interaction, "Todavía no has registrado tu fecha de nacimiento. Usa /birthday set.");
    else {
      const formatted = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
        .format(new Date(Date.UTC(record.year, record.month - 1, record.day)));
      await replyPrivate(interaction, "Tu fecha guardada es **" + formatted + "**. " +
        (record.shareAge ? "Has permitido mostrar tu edad en los anuncios." : "La edad está oculta en los anuncios.") + " " +
        (record.shareBirthYear ? "Has permitido mostrar el año de nacimiento." : "El año de nacimiento está oculto."));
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
  if (!interaction.guild) {
    await replyPrivate(interaction, "La configuración de cumpleaños necesita un servidor.");
    return true;
  }
  if (!isAdmin(interaction)) {
    await replyPrivate(interaction, "Necesitas el permiso **Gestionar servidor** para configurar las celebraciones.");
    return true;
  }
  const guildId = String(interaction.guild.id);
  data.guilds[guildId] ||= { channelId: "", timeZone: "UTC", template: {} };
  const config = data.guilds[guildId];
  if (sub === "configure") {
    const channel = interaction.options.getChannel("channel");
    const timeZone = interaction.options.getString("timezone") || config.timeZone || "UTC";
    if (!channel || channel.type !== ChannelType.GuildText || channel.guildId !== guildId) {
      await replyPrivate(interaction, "Selecciona un canal de texto de este servidor.");
      return true;
    }
    if (!validTimezone(timeZone)) {
      await replyPrivate(interaction, "La zona horaria no es válida. Usa una zona IANA, por ejemplo **America/Bogota**.");
      return true;
    }
    config.channelId = channel.id;
    config.timeZone = timeZone;
    await save();
    await replyPrivate(interaction, "Celebraciones configuradas en " + channel + ". Zona horaria: **" + timeZone + "**. La publicación se realiza una vez al día.");
    return true;
  }
  if (sub === "template") {
    const fields = ["title", "description", "color", "author", "footer", "image", "thumbnail"];
    let changed = false;
    for (const key of fields) {
      const value = interaction.options.getString(key);
      if (value === null) continue;
      changed = true;
      const clean = value.trim();
      if (key === "color" && clean && clean.toLowerCase() !== "limpiar" && !/^(#)?[0-9a-f]{6}$/i.test(clean)) {
        await replyPrivate(interaction, "El color debe ser hexadecimal de seis caracteres, por ejemplo **#E8A8D8**.");
        return true;
      }
      if (["image", "thumbnail"].includes(key) && clean && clean.toLowerCase() !== "limpiar" && !validHttps(clean)) {
        await replyPrivate(interaction, "Las imágenes deben usar enlaces HTTPS válidos.");
        return true;
      }
      config.template ||= {};
      if (!clean || clean.toLowerCase() === "limpiar") {
        if (key === "color") config.template[key] = DEFAULT_TEMPLATE.color;
        else delete config.template[key];
      } else {
        config.template[key] = key === "color" ? clean.replace(/^#/, "").toUpperCase() : clean;
      }
    }
    if (!changed) {
      await replyPrivate(interaction, "Indica al menos un campo para cambiar la plantilla. Usa /birthday template con el campo que quieras editar.");
      return true;
    }
    await save();
    await replyPrivate(interaction, "La plantilla de cumpleaños se guardó para este servidor. Los campos vacíos vuelven a su valor predeterminado.");
    return true;
  }
  if (sub === "status") {
    const channel = config.channelId ? "<#" + config.channelId + ">" : "Sin configurar";
    const template = templateFor(config);
    await replyPrivate(interaction, "**Celebraciones:** " + (config.channelId ? "activadas" : "sin canal") +
      "\n**Canal:** " + channel + "\n**Zona horaria:** " + (config.timeZone || "UTC") +
      "\n**Plantilla:** " + (template.title || "Sin título") +
      "\n**Privacidad:** el año y la edad solo aparecen si cada persona lo autoriza.");
    return true;
  }
  if (sub === "test") {
    if (!config.channelId) {
      await replyPrivate(interaction, "Primero configura el canal con /birthday configure.");
      return true;
    }
    const channel = await interaction.guild.channels.fetch(config.channelId).catch(() => null);
    if (!channel?.isTextBased()) {
      await replyPrivate(interaction, "El canal configurado ya no está disponible.");
      return true;
    }
    const now = localParts(new Date(), config.timeZone || "UTC");
    const sample = { day: Number(now.day), month: Number(now.month), year: Number(now.year), shareAge: false };
    const embed = buildBirthdayEmbed(interaction.guild, channel, interaction.member, sample, now, templateFor(config));
    await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
    await replyPrivate(interaction, "Vista previa publicada en " + channel + ". No registra ni anuncia tu fecha real.");
    return true;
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
