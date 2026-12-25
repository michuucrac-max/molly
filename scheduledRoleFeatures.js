import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import {
  PermissionFlagsBits,
  SlashCommandBuilder
} from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";

const STORAGE_KEY = "scheduled-roles.json";
const LOCAL_FILE = path.resolve("./.molly-data/scheduled-roles.json");
const CHECK_INTERVAL_MS = 60 * 1000;
let clientRef = null;
let timer = null;
let initialized = false;
let processing = false;

function normalizeSnowflake(value) {
  const id = String(value || "");
  return /^[0-9]{17,20}$/.test(id) ? id : "";
}

function normalizeSchedule(value) {
  if (!value || typeof value !== "object") return null;
  const id = String(value.id || "").trim();
  const roleId = normalizeSnowflake(value.roleId);
  const date = String(value.date || "").trim();
  if (!id || !roleId || !date) return null;
  const parsed = parseScheduledRoleDate(date);
  if (!parsed) return null;
  return {
    id: id.slice(0, 40),
    roleId,
    date: parsed.date,
    repeatYearly: parsed.repeatYearly,
    targetUserId: normalizeSnowflake(value.targetUserId) || null,
    createdBy: normalizeSnowflake(value.createdBy),
    createdAt: Number(value.createdAt) || Date.now(),
    lastRunDate: /^\d{4}-\d{2}-\d{2}$/.test(String(value.lastRunDate || "")) ? value.lastRunDate : null,
    completedAt: Number(value.completedAt) || null
  };
}

function normalizeStore(value = {}) {
  const guilds = {};
  if (value.guilds && typeof value.guilds === "object" && !Array.isArray(value.guilds)) {
    for (const [guildId, entry] of Object.entries(value.guilds)) {
      const id = normalizeSnowflake(guildId);
      if (!id) continue;
      const schedules = Array.isArray(entry?.schedules)
        ? entry.schedules.map(normalizeSchedule).filter(Boolean).slice(-500)
        : [];
      guilds[id] = { schedules };
    }
  }
  return { guilds };
}

function readLocalStore() {
  try {
    return normalizeStore(JSON.parse(fs.readFileSync(LOCAL_FILE, "utf8")));
  } catch {
    return normalizeStore();
  }
}

let store = readLocalStore();

function bogotaDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return values.year + "-" + values.month + "-" + values.day;
}

export function parseScheduledRoleDate(input) {
  const value = String(input || "").trim();
  let match = value.match(/^(\d{1,2})-(\d{1,2})$/);
  if (match) {
    const day = Number(match[1]);
    const month = Number(match[2]);
    if (!Number.isInteger(day) || !Number.isInteger(month) || month < 1 || month > 12) return null;
    const daysInMonth = new Date(Date.UTC(2024, month, 0)).getUTCDate();
    if (day < 1 || day > daysInMonth) return null;
    return {
      date: String(day).padStart(2, "0") + "-" + String(month).padStart(2, "0"),
      repeatYearly: true,
      day,
      month
    };
  }

  match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() !== month - 1 ||
      parsed.getUTCDate() !== day) return null;
  return { date: value, repeatYearly: false, day, month, year };
}

export function isScheduledRoleDue(schedule, today) {
  if (!schedule || !/^\d{4}-\d{2}-\d{2}$/.test(String(today || ""))) return false;
  if (schedule.repeatYearly) {
    const parsed = parseScheduledRoleDate(schedule.date);
    if (!parsed) return false;
    const year = Number(today.slice(0, 4));
    const target = String(parsed.month).padStart(2, "0") + "-" + String(parsed.day).padStart(2, "0");
    const current = today.slice(5);
    const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    if (parsed.month === 2 && parsed.day === 29 && !isLeapYear) return false;
    const lastRunYear = String(schedule.lastRunDate || "").slice(0, 4);
    return target <= current && lastRunYear !== String(year);
  }
  return !schedule.completedAt &&
    /^\d{4}-\d{2}-\d{2}$/.test(String(schedule.date || "")) &&
    schedule.date <= today;
}

async function saveStore() {
  const snapshot = structuredClone(store);
  const databaseReady = isDatabaseReady();
  if (databaseReady) await setStoredJson(STORAGE_KEY, snapshot);
  try {
    fs.mkdirSync(path.dirname(LOCAL_FILE), { recursive: true });
    const temporary = LOCAL_FILE + ".tmp";
    fs.writeFileSync(temporary, JSON.stringify(snapshot, null, 2));
    fs.renameSync(temporary, LOCAL_FILE);
  } catch (error) {
    if (!databaseReady) throw error;
    console.warn("[BIXIE][ROLE-SCHEDULE] No se pudo actualizar la copia local; los cambios quedaron guardados en PostgreSQL:", error.message);
  }
}

function guildSchedules(guildId) {
  const id = String(guildId);
  store.guilds[id] ||= { schedules: [] };
  return store.guilds[id].schedules;
}

function canManageRoles(interaction) {
  return Boolean(interaction.guild &&
    (interaction.guild.ownerId === interaction.user?.id ||
      interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ||
      interaction.memberPermissions?.has(PermissionFlagsBits.ManageRoles)));
}

export const scheduledRoleSlashCommands = [
  new SlashCommandBuilder()
    .setName("role-schedule")
    .setDescription("Programa un rol para una fecha concreta, para todo el servidor o una persona.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand(sub => sub
      .setName("add")
      .setDescription("Programa la entrega de un rol en una fecha.")
      .addRoleOption(option => option
        .setName("role")
        .setDescription("Rol que se entregará.")
        .setRequired(true))
      .addStringOption(option => option
        .setName("date")
        .setDescription("DD-MM para repetir cada año o YYYY-MM-DD para una sola vez.")
        .setRequired(true)
        .setMaxLength(10))
      .addUserOption(option => option
        .setName("member")
        .setDescription("Miembro concreto; déjalo vacío para todo el servidor.")
        .setRequired(false)))
    .addSubcommand(sub => sub
      .setName("list")
      .setDescription("Muestra las entregas programadas en este servidor."))
    .addSubcommand(sub => sub
      .setName("remove")
      .setDescription("Elimina una entrega programada.")
      .addStringOption(option => option
        .setName("id")
        .setDescription("ID de la programación que quieres eliminar.")
        .setRequired(true)
        .setMaxLength(40)))
    .toJSON()
];

function formatSchedule(schedule) {
  const date = schedule.repeatYearly
    ? schedule.date + " (cada año)"
    : schedule.date + " (una sola vez)";
  const target = schedule.targetUserId ? "<@" + schedule.targetUserId + ">" : "todos los miembros";
  const status = schedule.completedAt ? " · completada" : schedule.lastRunDate ? " · ejecutada este año" : "";
  return "• **" + schedule.id + "** · <@&" + schedule.roleId + "> · " + date + " · " + target + status;
}

async function fetchAndValidateRole(guild, roleId) {
  const [role, bot] = await Promise.all([
    guild.roles.fetch(roleId).catch(() => null),
    guild.members.me || guild.members.fetchMe().catch(() => null)
  ]);
  if (!role || role.id === guild.id || role.managed) {
    return { ok: false, message: "Ese rol no existe, es administrado por una integración o es @everyone." };
  }
  if (!bot?.permissions.has(PermissionFlagsBits.ManageRoles) ||
      role.position >= bot.roles.highest.position) {
    return { ok: false, message: "Bixie necesita Gestionar roles y tener su rol por encima del rol que quieres entregar." };
  }
  return { ok: true, role, bot };
}

async function fetchAllGuildMembers(guild) {
  const members = new Map();
  let after;
  while (true) {
    const batch = await guild.members.fetch({ limit: 1000, ...(after ? { after } : {}) });
    const values = [...batch.values()];
    for (const member of values) members.set(member.id, member);
    if (values.length < 1000) break;
    const nextAfter = values[values.length - 1]?.id;
    if (!nextAfter || nextAfter === after) break;
    after = nextAfter;
  }
  return [...members.values()].filter(member => !member.user.bot);
}

async function assignRoleInBatches(members, role, reason, botHighestRole) {
  let assigned = 0;
  let skipped = 0;
  let failed = 0;
  for (let index = 0; index < members.length; index += 8) {
    const batch = members.slice(index, index + 8);
    await Promise.all(batch.map(async member => {
      if (member.roles.cache.has(role.id)) return;
      if (member.roles.highest.position >= botHighestRole.position) {
        skipped++;
        return;
      }
      try {
        await member.roles.add(role, reason);
        assigned++;
      } catch (error) {
        failed++;
        console.warn("[BIXIE][ROLE-SCHEDULE] No se pudo entregar el rol a " + member.id + ":", error.message);
      }
    }));
  }
  return { assigned, skipped, failed };
}

async function executeSchedule(guild, schedule, today) {
  const validated = await fetchAndValidateRole(guild, schedule.roleId);
  if (!validated.ok) {
    console.warn("[BIXIE][ROLE-SCHEDULE] Programación " + schedule.id + " pausada: " + validated.message);
    return false;
  }

  let members;
  if (schedule.targetUserId) {
    const member = await guild.members.fetch(schedule.targetUserId).catch(() => null);
    if (!member || member.user.bot) {
      console.warn("[BIXIE][ROLE-SCHEDULE] Miembro de destino no disponible para " + schedule.id + ".");
      return false;
    }
    members = [member];
    if (!member.roles.cache.has(validated.role.id) &&
        member.roles.highest.position >= validated.bot.roles.highest.position) {
      console.warn("[BIXIE][ROLE-SCHEDULE] La jerarquía de roles cambió y Bixie no puede modificar a " + member.id + "; la programación seguirá pendiente.");
      return false;
    }
  } else {
    try {
      members = await fetchAllGuildMembers(guild);
    } catch (error) {
      console.warn("[BIXIE][ROLE-SCHEDULE] No se pudo obtener la lista completa de miembros:", error.message);
      return false;
    }
  }

  const result = await assignRoleInBatches(
    members,
    validated.role,
    "Bixie · Entrega programada de rol (" + schedule.id + ")",
    validated.bot.roles.highest
  );
  if (result.failed > 0) {
    console.warn("[BIXIE][ROLE-SCHEDULE] La entrega " + schedule.id + " quedó pendiente; fallaron " + result.failed + " miembros.");
    return false;
  }

  schedule.lastRunDate = today;
  if (!schedule.repeatYearly) schedule.completedAt = Date.now();
  await saveStore();
  console.info("[BIXIE][ROLE-SCHEDULE] Programación " + schedule.id + " completada: " + result.assigned + " miembros asignados, " + result.skipped + " omitidos por jerarquía.");
  return true;
}

async function processDueSchedules() {
  if (!clientRef || processing) return;
  processing = true;
  try {
    const today = bogotaDate();
    for (const [guildId, entry] of Object.entries(store.guilds)) {
      const guild = clientRef.guilds.cache.get(guildId) ||
        await clientRef.guilds.fetch(guildId).catch(() => null);
      if (!guild) continue;
      for (const schedule of entry.schedules) {
        if (!isScheduledRoleDue(schedule, today)) continue;
        await executeSchedule(guild, schedule, today).catch(error =>
          console.error("[BIXIE][ROLE-SCHEDULE] Error ejecutando " + schedule.id + ":", error)
        );
      }
    }
  } finally {
    processing = false;
  }
}

export async function initializeScheduledRoleStorage(client) {
  if (client) clientRef = client;
  if (initialized) return true;
  if (isDatabaseReady()) {
    const stored = await getStoredJson(STORAGE_KEY, null).catch(error => {
      console.warn("[BIXIE][ROLE-SCHEDULE] No se pudo leer el documento guardado:", error.message);
      return null;
    });
    if (stored && typeof stored === "object" && !Array.isArray(stored)) {
      store = normalizeStore(stored);
    }
  }
  initialized = true;
  await processDueSchedules();
  if (timer) clearInterval(timer);
  timer = setInterval(() => {
    void processDueSchedules();
  }, CHECK_INTERVAL_MS);
  timer.unref?.();
  return true;
}

export function stopScheduledRoleEvents() {
  if (timer) clearInterval(timer);
  timer = null;
}

export async function handleScheduledRoleSlash(interaction) {
  if (!interaction.isChatInputCommand?.() || interaction.commandName !== "role-schedule") return false;
  if (!interaction.guild || !canManageRoles(interaction)) {
    await interaction.reply({ content: "Necesitas Gestionar roles para programar entregas.", ephemeral: true });
    return true;
  }
  await interaction.deferReply({ ephemeral: true });
  const schedules = guildSchedules(interaction.guild.id);
  const subcommand = interaction.options.getSubcommand();

  if (subcommand === "list") {
    const active = schedules.filter(schedule => !schedule.completedAt);
    await interaction.editReply(active.length
      ? "**Entregas programadas:**\n" + active.slice(0, 25).map(formatSchedule).join("\n")
      : "No hay entregas de roles programadas en este servidor.");
    return true;
  }

  if (subcommand === "remove") {
    const id = interaction.options.getString("id", true).trim();
    const index = schedules.findIndex(schedule => schedule.id === id);
    if (index < 0) {
      await interaction.editReply("No encontré una programación con ese ID.");
      return true;
    }
    schedules.splice(index, 1);
    await saveStore();
    await interaction.editReply("Se eliminó la programación **" + id + "**.");
    return true;
  }

  if (subcommand === "add") {
    const role = interaction.options.getRole("role", true);
    const inputDate = interaction.options.getString("date", true);
    const target = interaction.options.getUser("member");
    const parsed = parseScheduledRoleDate(inputDate);
    if (!parsed) {
      await interaction.editReply("Fecha no válida. Usa **DD-MM** para repetir cada año o **YYYY-MM-DD** para una sola entrega.");
      return true;
    }
    if (!parsed.repeatYearly && parsed.date < bogotaDate()) {
      await interaction.editReply("La fecha de una entrega única no puede estar en el pasado. Usa DD-MM si quieres repetirla anualmente.");
      return true;
    }
    if (target?.bot) {
      await interaction.editReply("Elige una cuenta de miembro, no un bot.");
      return true;
    }
    if (target) {
      const targetMember = await interaction.guild.members.fetch(target.id).catch(() => null);
      if (!targetMember) {
        await interaction.editReply("Ese usuario no pertenece actualmente a este servidor.");
        return true;
      }
    }

    const validated = await fetchAndValidateRole(interaction.guild, role.id);
    if (!validated.ok) {
      await interaction.editReply(validated.message);
      return true;
    }
    if (target) {
      const targetMember = await interaction.guild.members.fetch(target.id).catch(() => null);
      if (!targetMember || targetMember.roles.highest.position >= validated.bot.roles.highest.position) {
        await interaction.editReply("Bixie no puede modificar los roles de ese miembro porque su rol más alto está al mismo nivel o por encima del de Bixie.");
        return true;
      }
    }

    const record = {
      id: (() => {
        let id;
        do { id = randomUUID().slice(0, 8); } while (schedules.some(existing => existing.id === id));
        return id;
      })(),
      roleId: role.id,
      date: parsed.date,
      repeatYearly: parsed.repeatYearly,
      targetUserId: target?.id || null,
      createdBy: interaction.user.id,
      createdAt: Date.now(),
      lastRunDate: null,
      completedAt: null
    };
    schedules.push(record);
    try {
      await saveStore();
    } catch (error) {
      schedules.splice(schedules.indexOf(record), 1);
      throw error;
    }

    const when = parsed.repeatYearly ? parsed.date.slice(5) + " de cada año" : parsed.date;
    const who = target ? "a <@" + target.id + ">" : "a todos los miembros";
    const today = bogotaDate();
    const annualToday = parsed.repeatYearly &&
      parsed.date === today.slice(8, 10) + "-" + today.slice(5, 7);
    if ((!parsed.repeatYearly && parsed.date === today) || annualToday) {
      await processDueSchedules();
    }
    await interaction.editReply(
      "Programación guardada (**" + record.id + "**): entregaré <@&" + role.id + "> " + who +
      " el **" + when + "**. " +
      (parsed.repeatYearly ? "Se repetirá cada año." : "Se ejecutará una sola vez.")
    );
    return true;
  }

  await interaction.editReply("Usa /role-schedule add, /role-schedule list o /role-schedule remove.");
  return true;
}
