import { randomUUID, createHash, randomBytes, scryptSync, createCipheriv, createDecipheriv } from "node:crypto";
import { gzipSync, gunzipSync } from "node:zlib";
import { PermissionFlagsBits, ChannelType } from "discord.js";
import { sanitizePageExtensions, buildPageExtensionRuntime } from "./pageBuilderExtensions.js";

const STORAGE_TOPIC_PREFIX = "BIXIE_PAGE_BUILDER_STORAGE_V1|";
const STORAGE_MARKER = "BIXIE_PAGE_BUILDER_V1";
const MAX_PROJECTS_PER_USER = 5;
const MAX_PROJECT_BYTES_PER_USER = 1_200_000;
const MAX_PROJECT_BYTES = 500_000;
const MAX_SITE_PAGES = 30;
const MAX_SITE_CATEGORIES = 20;
const MAX_HISTORY_PAGES = 100;
const VALID_BLOCK_TYPES = new Set([
  "hero", "heading", "text", "image", "button", "cards", "divider", "spacer",
  "footer", "video", "quote", "list", "faq", "notice", "pageLink", "gallery",
  "columns", "accordion", "cta", "stat"
]);
const VALID_FONT_FAMILIES = new Set([
  "Inter, ui-sans-serif, system-ui, sans-serif",
  "system-ui, sans-serif",
  "Georgia, serif",
  "Arial, sans-serif",
  "ui-monospace, SFMono-Regular, Consolas, monospace"
]);
const BLOCK_TEXT_KEYS = [
  "title", "subtitle", "text", "label", "url", "src", "alt", "caption",
  "buttonText", "buttonUrl", "eyebrow", "level", "align", "theme", "author",
  "poster", "variant", "pageId", "category", "value"
];
let discordClient = null;
const projectCache = new Map();
const projectLoads = new Map();
const projectQueues = new Map();
const channelCache = new Map();
const channelLoads = new Map();
const recordsIndexes = new Map();
const recordsIndexLoads = new Map();

const validSnowflake = value => /^[0-9]{17,20}$/.test(String(value || ""));
const clone = value => structuredClone(value);
const plainText = (value, max = 4000) => String(value ?? "")
  .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "")
  .trim()
  .slice(0, max);
const sha256 = value => createHash("sha256").update(value).digest("hex");
const storageKey = (guildId, userId) => String(guildId) + ":" + String(userId);

export function configurePageBuilder(discord) {
  discordClient = discord;
  projectCache.clear();
  projectLoads.clear();
  projectQueues.clear();
  channelCache.clear();
  channelLoads.clear();
  recordsIndexes.clear();
  recordsIndexLoads.clear();
}

function encryptionSecret() {
  const secret = String(process.env.BIXIE_STORAGE_SECRET || "");
  if (secret.length < 32) {
    throw new Error("Falta BIXIE_STORAGE_SECRET (mínimo 32 caracteres) para proteger los proyectos almacenados en Discord.");
  }
  return secret;
}

function encryptProjects(guildId, userId, projects) {
  const plain = Buffer.from(JSON.stringify(projects), "utf8");
  const compressed = gzipSync(plain, { level: 9 });
  const salt = randomBytes(16);
  const nonce = randomBytes(12);
  const key = scryptSync(encryptionSecret(), salt, 32);
  const aad = Buffer.from(STORAGE_MARKER + "|" + guildId + "|" + userId, "utf8");
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(aad);
  const encrypted = Buffer.concat([cipher.update(compressed), cipher.final()]);
  return Buffer.from(JSON.stringify({
    version: 1,
    salt: salt.toString("base64"),
    nonce: nonce.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    digest: sha256(plain),
    data: encrypted.toString("base64")
  }), "utf8");
}

function decryptProjects(guildId, userId, bytes) {
  const envelope = JSON.parse(bytes.toString("utf8"));
  if (envelope?.version !== 1 || !envelope.salt || !envelope.nonce || !envelope.tag || !envelope.digest || !envelope.data) {
    throw new Error("El archivo de proyectos de Discord no tiene un formato válido.");
  }
  const salt = Buffer.from(envelope.salt, "base64");
  const nonce = Buffer.from(envelope.nonce, "base64");
  const tag = Buffer.from(envelope.tag, "base64");
  if (salt.length !== 16 || nonce.length !== 12 || tag.length !== 16) {
    throw new Error("Los metadatos de cifrado de los proyectos son inválidos.");
  }
  const key = scryptSync(encryptionSecret(), salt, 32);
  const decipher = createDecipheriv("aes-256-gcm", key, nonce);
  decipher.setAAD(Buffer.from(STORAGE_MARKER + "|" + guildId + "|" + userId, "utf8"));
  decipher.setAuthTag(tag);
  const compressed = Buffer.concat([decipher.update(Buffer.from(envelope.data, "base64")), decipher.final()]);
  const plain = gunzipSync(compressed);
  if (sha256(plain) !== envelope.digest) throw new Error("La integridad del archivo de proyectos no coincide.");
  return JSON.parse(plain.toString("utf8"));
}

async function authorizePageBuilderGuild(userId, guildId) {
  const ownerId = String(userId || "");
  const id = String(guildId || "");
  if (!validSnowflake(ownerId) || !validSnowflake(id)) {
    throw Object.assign(new Error("Selecciona un servidor de Discord válido."), { status: 400 });
  }
  if (!discordClient?.isReady?.()) {
    throw Object.assign(new Error("Bixie todavía se está conectando a Discord. Vuelve a intentarlo en unos segundos."), { status: 503 });
  }
  const guild = discordClient.guilds.cache.get(id) || await discordClient.guilds.fetch(id).catch(() => null);
  if (!guild) {
    throw Object.assign(new Error("Bixie no está instalada en ese servidor. Añádela y vuelve a seleccionarlo."), { status: 403 });
  }
  const member = await guild.members.fetch({ user: ownerId, force: true }).catch(() => null);
  if (!member) {
    throw Object.assign(new Error("Tu cuenta ya no pertenece a ese servidor."), { status: 403 });
  }
  const botMember = await guild.members.fetchMe().catch(() => null);
  if (!botMember?.permissions.has(PermissionFlagsBits.ManageChannels)) {
    throw Object.assign(new Error("Bixie necesita el permiso Gestionar canales para crear su espacio privado de almacenamiento en este servidor."), { status: 403 });
  }
  return { guild, member, botMember };
}

export async function getPageBuilderAccess(userId, guildId) {
  const { guild } = await authorizePageBuilderGuild(userId, guildId);
  return {
    unlocked: true,
    canUse: true,
    guildId: String(guild.id),
    guildName: String(guild.name || "Servidor de Discord"),
    storage: "discord-guild",
    invitedCount: 0,
    requiredInvites: 0
  };
}

async function resolveStorageChannel(guild, createIfMissing = true) {
  const id = String(guild.id);
  if (channelCache.has(id)) return channelCache.get(id);
  if (channelLoads.has(id)) return channelLoads.get(id);
  const loading = (async () => {
    const channels = await guild.channels.fetch();
    let channel = [...channels.values()].find(item =>
      item?.type === ChannelType.GuildText &&
      String(item.topic || "").startsWith(STORAGE_TOPIC_PREFIX + id)
    ) || null;
    if (!channel && !createIfMissing) return null;
    if (!channel) {
      const botMember = await guild.members.fetchMe();
      const required = [PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles];
      if (required.some(permission => !botMember.permissions.has(permission))) {
        throw new Error("Bixie necesita Gestionar canales, Ver canales, Enviar mensajes, Leer historial y Adjuntar archivos para crear su almacenamiento privado.");
      }
      channel = await guild.channels.create({
        name: "bixie-pages-data",
        type: ChannelType.GuildText,
        topic: STORAGE_TOPIC_PREFIX + id + "|No eliminar: almacenamiento cifrado de Bixie Studio.",
        permissionOverwrites: [
          { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
          { id: discordClient.user.id, allow: [
            PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.ManageMessages
          ] }
        ],
        reason: "Crear almacenamiento privado de proyectos para Bixie Studio"
      });
    }
    const everyone = channel.permissionOverwrites.cache.get(guild.id);
    if (!everyone?.deny.has(PermissionFlagsBits.ViewChannel)) {
      throw new Error("El canal de datos de Bixie no es privado. Se detuvo la operación para no exponer proyectos.");
    }
    const resolvedBotMember = await guild.members.fetchMe().catch(() => null);
    const permissions = resolvedBotMember ? channel.permissionsFor(resolvedBotMember) : null;
    const required = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages,
      PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles];
    if (required.some(permission => !permissions?.has(permission))) {
      throw new Error("Faltan permisos de Bixie en #bixie-pages-data.");
    }
    channelCache.set(id, channel);
    return channel;
  })();
  channelLoads.set(id, loading);
  try { return await loading; }
  finally { if (channelLoads.get(id) === loading) channelLoads.delete(id); }
}

function parseProjectMarker(message) {
  const parts = String(message.content || "").trim().split("|");
  if (parts.length !== 3 || parts[0] !== STORAGE_MARKER || !validSnowflake(parts[1]) || !/^[a-f0-9]{64}$/.test(parts[2])) return null;
  return { userId: parts[1], digest: parts[2] };
}

async function buildRecordsIndex(guild, channel) {
  const guildId = String(guild.id);
  if (recordsIndexes.has(guildId)) return recordsIndexes.get(guildId);
  if (recordsIndexLoads.has(guildId)) return recordsIndexLoads.get(guildId);
  const loading = (async () => {
    const index = new Map();
    let before = null;
    for (let page = 0; page < MAX_HISTORY_PAGES; page++) {
      const batch = await channel.messages.fetch({ limit: 100, ...(before ? { before } : {}) });
      if (!batch.size) break;
      for (const message of batch.values()) {
        if (message.author?.id !== discordClient.user.id) continue;
        const marker = parseProjectMarker(message);
        if (marker && !index.has(marker.userId)) index.set(marker.userId, { message, marker });
      }
      if (batch.size < 100) break;
      before = [...batch.values()].reduce((oldest, item) =>
        !oldest || BigInt(item.id) < BigInt(oldest.id) ? item : oldest, null)?.id;
      if (!before) break;
    }
    recordsIndexes.set(guildId, index);
    return index;
  })();
  recordsIndexLoads.set(guildId, loading);
  try { return await loading; }
  finally { if (recordsIndexLoads.get(guildId) === loading) recordsIndexLoads.delete(guildId); }
}

async function readUserDocument(guild, channel, userId) {
  const index = await buildRecordsIndex(guild, channel);
  const record = index.get(String(userId));
  if (!record) return { projects: [] };
  const attachment = record.message.attachments.first();
  if (!attachment) throw new Error("El registro de Bixie Studio no contiene su archivo de datos.");
  const response = await fetch(attachment.url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error("No se pudo descargar el archivo de Bixie Studio desde Discord (HTTP " + response.status + ").");
  const bytes = Buffer.from(await response.arrayBuffer());
  if (sha256(bytes) !== record.marker.digest) throw new Error("El archivo almacenado en Discord no coincide con su marcador de integridad.");
  const stored = decryptProjects(String(guild.id), String(userId), bytes);
  const projects = Array.isArray(stored?.projects) ? stored.projects : [];
  return { projects: projects.filter(project =>
    project && typeof project === "object" &&
    String(project.ownerId) === String(userId) &&
    String(project.guildId) === String(guild.id)
  ) };
}

async function persistUserDocument(guild, channel, userId, state) {
  const bytes = encryptProjects(String(guild.id), String(userId), state);
  const digest = sha256(bytes);
  const payload = {
    content: STORAGE_MARKER + "|" + String(userId) + "|" + digest,
    files: [{ attachment: bytes, name: "bixie-studio-" + String(userId) + ".bjson" }],
    attachments: [],
    allowedMentions: { parse: [] }
  };
  const index = await buildRecordsIndex(guild, channel);
  const previous = index.get(String(userId));
  const saved = previous
    ? await previous.message.edit(payload)
    : await channel.send(payload);
  if (!saved.attachments.first()) throw new Error("Discord no confirmó el archivo de proyectos de Bixie Studio.");
  index.set(String(userId), { message: saved, marker: { userId: String(userId), digest } });
}

async function loadUserProjects(guildId, userId) {
  const key = storageKey(guildId, userId);
  if (projectCache.has(key)) return projectCache.get(key);
  if (projectLoads.has(key)) return projectLoads.get(key);
  const loading = (async () => {
    const { guild } = await authorizePageBuilderGuild(userId, guildId);
    const channel = await resolveStorageChannel(guild);
    const state = await readUserDocument(guild, channel, userId);
    projectCache.set(key, state);
    return state;
  })();
  projectLoads.set(key, loading);
  try { return await loading; }
  finally { if (projectLoads.get(key) === loading) projectLoads.delete(key); }
}

function queueProjectWrite(key, work) {
  const previous = projectQueues.get(key) || Promise.resolve();
  const next = previous.catch(() => {}).then(work);
  projectQueues.set(key, next);
  return next.finally(() => {
    if (projectQueues.get(key) === next) projectQueues.delete(key);
  });
}

export function normalizePageSlug(value) {
  return plainText(value, 100)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
}

function safeHttpUrl(value) {
  const raw = plainText(value, 2000);
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" ? parsed.href : "";
  } catch {
    return "";
  }
}

function normalizeHexColor(value, fallback) {
  const color = plainText(value, 12);
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color) ? color.toLowerCase() : fallback;
}

function sanitizeTheme(input = {}) {
  const backgroundType = ["solid", "gradient", "image"].includes(input.backgroundType)
    ? input.backgroundType : "gradient";
  const fontFamily = VALID_FONT_FAMILIES.has(String(input.fontFamily || ""))
    ? String(input.fontFamily) : "Inter, ui-sans-serif, system-ui, sans-serif";
  const contentWidth = ["narrow", "standard", "wide"].includes(input.contentWidth)
    ? input.contentWidth : "standard";
  const rawOverlay = Number(input.overlayOpacity);
  const rawRadius = Number(input.radius);
  return {
    backgroundType,
    backgroundColor: normalizeHexColor(input.backgroundColor, "#11132e"),
    backgroundSecondary: normalizeHexColor(input.backgroundSecondary, "#2b1947"),
    backgroundImage: safeHttpUrl(input.backgroundImage),
    overlayOpacity: Number.isFinite(rawOverlay) ? Math.max(0, Math.min(90, Math.round(rawOverlay))) : 35,
    textColor: normalizeHexColor(input.textColor, "#f5f4ff"),
    mutedColor: normalizeHexColor(input.mutedColor, "#c0c3e4"),
    accentColor: normalizeHexColor(input.accentColor, "#a99af3"),
    surfaceColor: normalizeHexColor(input.surfaceColor, "#20264b"),
    fontFamily,
    contentWidth,
    radius: Number.isFinite(rawRadius) ? Math.max(0, Math.min(32, Math.round(rawRadius))) : 16
  };
}

function sanitizeBlock(value) {
  if (!value || typeof value !== "object" || !VALID_BLOCK_TYPES.has(String(value.type))) return null;
  const block = { id: plainText(value.id, 80) || randomUUID(), type: String(value.type) };
  for (const key of BLOCK_TEXT_KEYS) {
    if (value[key] !== undefined) {
      const cleaned = plainText(value[key], key === "text" ? 5000 : 1000);
      block[key] = ["url", "src", "buttonUrl", "poster"].includes(key) ? safeHttpUrl(cleaned) : cleaned;
    }
  }
  if (Array.isArray(value.items)) {
    block.items = value.items.slice(0, 16).map(item => ({
      title: plainText(item?.title, 120),
      text: plainText(item?.text, 800),
      url: safeHttpUrl(item?.url),
      src: safeHttpUrl(item?.src),
      alt: plainText(item?.alt, 180),
      pageId: plainText(item?.pageId, 80),
      value: plainText(item?.value, 80)
    }));
  }
  return block;
}

function sanitizeCategories(input) {
  const result = [];
  const seenIds = new Set();
  const seenNames = new Set();
  for (const item of (Array.isArray(input) ? input : []).slice(0, MAX_SITE_CATEGORIES)) {
    const name = plainText(item?.name, 42);
    const id = plainText(item?.id, 80) || randomUUID();
    const key = name.toLocaleLowerCase("es");
    if (!name || seenIds.has(id) || seenNames.has(key)) continue;
    seenIds.add(id);
    seenNames.add(key);
    result.push({ id, name, slug: normalizePageSlug(item?.slug || name) || "categoria" });
  }
  if (!result.length) result.push({ id: "general", name: "General", slug: "general" });
  return result;
}

function sanitizePageRecord(input, categories, index) {
  const title = plainText(input?.title, 70) || ("Página " + (index + 2));
  const id = plainText(input?.id, 80) || randomUUID();
  const mode = input?.mode === "blocks" ? "blocks" : "html";
  const categoryId = categories.some(item => item.id === String(input?.categoryId))
    ? String(input.categoryId) : categories[0].id;
  const blocks = Array.isArray(input?.blocks) ? input.blocks.map(sanitizeBlock).filter(Boolean).slice(0, 80) : [];
  return {
    id,
    title,
    slug: normalizePageSlug(input?.slug || title) || ("pagina-" + (index + 2)),
    categoryId,
    mode,
    html: plainText(input?.html, 120_000),
    css: plainText(input?.css, 40_000),
    js: plainText(input?.js, 40_000),
    blocks,
    extensions: sanitizePageExtensions(input?.extensions)
  };
}

export function sanitizePageBuilderProject(input = {}) {
  const title = plainText(input.title, 70);
  if (!title) throw new Error("Escribe un nombre para tu sitio.");
  const slug = normalizePageSlug(input.slug || title);
  if (!slug) throw new Error("El enlace debe contener al menos una letra o un número.");
  const mode = input.mode === "blocks" ? "blocks" : "html";
  const html = plainText(input.html, 120_000);
  const css = plainText(input.css, 40_000);
  const js = plainText(input.js, 40_000);
  const description = plainText(input.description, 180);
  const faviconUrl = safeHttpUrl(input.faviconUrl);
  const blocks = Array.isArray(input.blocks) ? input.blocks.map(sanitizeBlock).filter(Boolean).slice(0, 80) : [];
  if (mode === "blocks" && !blocks.length) throw new Error("Añade al menos un bloque para construir la página.");
  const categories = sanitizeCategories(input.categories);
  const pageIds = new Set();
  const pageSlugs = new Set([slug]);
  const pages = [];
  for (const [index, item] of (Array.isArray(input.pages) ? input.pages : []).slice(0, MAX_SITE_PAGES - 1).entries()) {
    const page = sanitizePageRecord(item, categories, index);
    if (pageIds.has(page.id)) page.id = randomUUID();
    let candidate = page.slug;
    let suffix = 2;
    while (pageSlugs.has(candidate)) candidate = page.slug + "-" + suffix++;
    page.slug = candidate;
    pageIds.add(page.id);
    pageSlugs.add(candidate);
    pages.push(page);
  }
  const project = {
    title, slug, description, faviconUrl, mode, html, css, js, blocks,
    extensions: sanitizePageExtensions(input.extensions),
    homePageTitle: plainText(input.homePageTitle, 70) || "Inicio",
    pages, categories,
    theme: sanitizeTheme(input.theme)
  };
  if (Buffer.byteLength(JSON.stringify(project), "utf8") > MAX_PROJECT_BYTES) {
    throw new Error("El sitio supera el tamaño máximo permitido. Reduce imágenes incrustadas, código o páginas.");
  }
  return project;
}

export async function getPageBuilderProjects(userId, guildId) {
  await authorizePageBuilderGuild(userId, guildId);
  const state = await loadUserProjects(guildId, userId);
  return clone(state.projects).sort((a, b) => Number(b.updatedAt) - Number(a.updatedAt));
}

export async function savePageBuilderProject(userId, guildId, input, projectId = "") {
  const ownerId = String(userId || "");
  const serverId = String(guildId || "");
  const { guild } = await authorizePageBuilderGuild(ownerId, serverId);
  if (!validSnowflake(ownerId)) throw new Error("La cuenta de Discord no es válida.");
  const next = sanitizePageBuilderProject(input);
  const state = await loadUserProjects(serverId, ownerId);
  const currentIndex = projectId
    ? state.projects.findIndex(item => item.id === String(projectId) && item.ownerId === ownerId && item.guildId === serverId)
    : -1;
  if (projectId && currentIndex < 0) throw new Error("No se encontró ese proyecto en este servidor.");
  if (currentIndex < 0 && state.projects.length >= MAX_PROJECTS_PER_USER) {
    throw new Error("Puedes guardar hasta " + MAX_PROJECTS_PER_USER + " proyectos por servidor. Elimina uno antes de crear otro.");
  }
  const duplicate = state.projects.find(item => item.slug === next.slug &&
    item.id !== (currentIndex >= 0 ? state.projects[currentIndex].id : ""));
  if (duplicate) throw new Error("Ya tienes una página con ese enlace en este servidor. Elige otra dirección.");
  const now = Date.now();
  const previous = currentIndex >= 0 ? state.projects[currentIndex] : null;
  const project = {
    id: previous?.id || randomUUID(),
    guildId: serverId,
    ownerId,
    ...next,
    createdAt: previous?.createdAt || now,
    updatedAt: now,
    publishedAt: previous?.publishedAt || null,
    published: Boolean(previous?.published)
  };
  const updatedProjects = [...state.projects];
  if (currentIndex >= 0) updatedProjects[currentIndex] = project;
  else updatedProjects.push(project);
  if (Buffer.byteLength(JSON.stringify(updatedProjects), "utf8") > MAX_PROJECT_BYTES_PER_USER) {
    throw new Error("Tus proyectos superan el espacio asignado en este servidor. Reduce el tamaño o elimina páginas antiguas.");
  }
  const key = storageKey(serverId, ownerId);
  await queueProjectWrite(key, async () => {
    const latest = await loadUserProjects(serverId, ownerId);
    const oldProjects = latest.projects;
    latest.projects = updatedProjects;
    try {
      const channel = await resolveStorageChannel(guild);
      await persistUserDocument(guild, channel, ownerId, latest);
      projectCache.set(key, latest);
    } catch (error) {
      latest.projects = oldProjects;
      projectCache.set(key, latest);
      throw error;
    }
  });
  return clone(project);
}

export async function deletePageBuilderProject(userId, guildId, projectId) {
  const ownerId = String(userId || "");
  const serverId = String(guildId || "");
  const { guild } = await authorizePageBuilderGuild(ownerId, serverId);
  const state = await loadUserProjects(serverId, ownerId);
  const previous = state.projects;
  state.projects = previous.filter(item => item.id !== String(projectId) || item.ownerId !== ownerId);
  if (state.projects.length === previous.length) throw new Error("No se encontró ese proyecto.");
  const key = storageKey(serverId, ownerId);
  try {
    const channel = await resolveStorageChannel(guild);
    await queueProjectWrite(key, async () => persistUserDocument(guild, channel, ownerId, state));
    projectCache.set(key, state);
  } catch (error) {
    state.projects = previous;
    throw error;
  }
  return true;
}

export async function setPageBuilderProjectPublished(userId, guildId, projectId, published) {
  const ownerId = String(userId || "");
  const serverId = String(guildId || "");
  const { guild } = await authorizePageBuilderGuild(ownerId, serverId);
  const state = await loadUserProjects(serverId, ownerId);
  const project = state.projects.find(item => item.id === String(projectId) && item.ownerId === ownerId && item.guildId === serverId);
  if (!project) throw new Error("No se encontró ese proyecto.");
  const previous = { published: project.published, publishedAt: project.publishedAt, updatedAt: project.updatedAt };
  project.published = Boolean(published);
  project.publishedAt = published ? (project.publishedAt || Date.now()) : null;
  project.updatedAt = Date.now();
  const channel = await resolveStorageChannel(guild);
  try {
    await queueProjectWrite(storageKey(serverId, ownerId), async () => persistUserDocument(guild, channel, ownerId, state));
    projectCache.set(storageKey(serverId, ownerId), state);
  } catch (error) {
    Object.assign(project, previous);
    throw error;
  }
  return clone(project);
}

export async function getPublishedPage(guildId, ownerId, slug, pageSlug = "") {
  if (!validSnowflake(guildId) || !validSnowflake(ownerId)) return null;
  const normalizedSlug = normalizePageSlug(slug);
  if (!normalizedSlug || !discordClient?.isReady?.()) return null;
  const guild = discordClient.guilds.cache.get(String(guildId)) || await discordClient.guilds.fetch(String(guildId)).catch(() => null);
  if (!guild) return null;
  const channel = await resolveStorageChannel(guild, false);
  if (!channel) return null;
  const state = await readUserDocument(guild, channel, String(ownerId));
  const project = state.projects.find(item => item.published === true && item.slug === normalizedSlug);
  if (!project) return null;
  if (!pageSlug) return { ...clone(project), activePageId: "home" };
  const normalizedPageSlug = normalizePageSlug(pageSlug);
  const page = (project.pages || []).find(item => item.slug === normalizedPageSlug);
  return page ? { ...clone(project), activePageId: page.id } : null;
}

export function buildBlockPage(blocks = [], context = {}) {
  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const link = value => {
    const safe = safeHttpUrl(value);
    return safe ? esc(safe) : "#";
  };
  const pageUrl = pageId => context.pages?.find(page => page.id === String(pageId))?.url || "";
  const markup = blocks.map((block, index) => {
    const value = sanitizeBlock(block);
    if (!value) return "";
    const rendered = (() => {
      switch (value.type) {
      case "hero":
        return '<header class="builder-hero"><span class="builder-eyebrow">' + esc(value.eyebrow || "TU SITIO") +
          '</span><h1>' + esc(value.title || "Tu nueva página") + '</h1><p>' +
          esc(value.text || "Una presentación para tu proyecto.") + '</p>' +
          (value.buttonText ? '<a class="builder-button" href="' + link(value.buttonUrl) + '">' + esc(value.buttonText) + '</a>' : "") +
          '</header>';
      case "heading": {
        const level = /^h[1-6]$/.test(value.level || "") ? value.level : "h2";
        return '<section class="builder-section"><' + level + '>' + esc(value.title || "Título") + '</' + level + '></section>';
      }
      case "text":
        return '<section class="builder-section">' + (value.title ? '<h2>' + esc(value.title) + '</h2>' : "") +
          '<p>' + esc(value.text || "Escribe aquí el contenido de tu página.") + '</p></section>';
      case "image": {
        const src = safeHttpUrl(value.src);
        return src ? '<figure class="builder-image"><img loading="lazy" src="' + esc(src) + '" alt="' +
          esc(value.alt || "") + '">' + (value.caption ? '<figcaption>' + esc(value.caption) + '</figcaption>' : "") + '</figure>' : "";
      }
      case "video": {
        const src = safeHttpUrl(value.src);
        return src ? '<figure class="builder-video"><video controls preload="metadata" poster="' + esc(safeHttpUrl(value.poster)) +
          '"><source src="' + esc(src) + '"></video>' + (value.caption ? '<figcaption>' + esc(value.caption) + '</figcaption>' : "") + '</figure>' : "";
      }
      case "button":
        return '<div class="builder-action"><a class="builder-button" href="' + link(value.url) + '">' + esc(value.label || "Abrir enlace") + '</a></div>';
      case "cards": {
        const cards = (value.items || []).map(item =>
          '<article><h3>' + esc(item.title || "Tarjeta") + '</h3><p>' + esc(item.text || "") + '</p>' +
          (item.url ? '<a href="' + link(item.url) + '">' + esc("Ver más") + ' ↗</a>' : "") + '</article>'
        ).join("");
        return '<section class="builder-section"><h2>' + esc(value.title || "Descubre más") + '</h2><div class="builder-cards">' + cards + '</div></section>';
      }
      case "quote":
        return '<blockquote class="builder-quote"><p>' + esc(value.text || "Escribe una cita.") +
          '</p>' + (value.author ? '<cite>' + esc(value.author) + '</cite>' : "") + '</blockquote>';
      case "list": {
        const items = (value.items || []).map(item => '<li>' + esc(item.text || item.title) + '</li>').join("");
        return '<section class="builder-section">' + (value.title ? '<h2>' + esc(value.title) + '</h2>' : "") +
          '<ul class="builder-list">' + items + '</ul></section>';
      }
      case "faq":
      case "accordion": {
        const items = (value.items || []).map(item =>
          '<details class="builder-faq-item"><summary>' + esc(item.title || "Pregunta") + '</summary><p>' + esc(item.text || "") + '</p></details>'
        ).join("");
        return '<section class="builder-section"><h2>' + esc(value.title || "Preguntas frecuentes") +
          '</h2><div class="builder-faq">' + items + '</div></section>';
      }
      case "notice":
        return '<aside class="builder-notice"><strong>' + esc(value.title || "Información") + '</strong><p>' + esc(value.text || "") + '</p></aside>';
      case "gallery": {
        const images = (value.items || []).filter(item => item.src).map(item =>
          '<figure><img loading="lazy" src="' + esc(item.src) + '" alt="' + esc(item.alt || item.title || "") +
          '">' + (item.title ? '<figcaption>' + esc(item.title) + '</figcaption>' : "") + '</figure>'
        ).join("");
        return images ? '<section class="builder-section"><h2>' + esc(value.title || "Galería") +
          '</h2><div class="builder-gallery">' + images + '</div></section>' : "";
      }
      case "columns": {
        const cols = (value.items || []).map(item =>
          '<article><h3>' + esc(item.title || "Columna") + '</h3><p>' + esc(item.text || "") + '</p></article>'
        ).join("");
        return '<section class="builder-section"><div class="builder-columns">' + cols + '</div></section>';
      }
      case "pageLink": {
        const target = pageUrl(value.pageId);
        return target ? '<div class="builder-page-link"><a href="' + esc(target) + '">' +
          esc(value.label || value.title || "Abrir página") + ' ↗</a></div>' : "";
      }
      case "cta":
        return '<section class="builder-cta"><div><h2>' + esc(value.title || "¿Empezamos?") + '</h2><p>' +
          esc(value.text || "") + '</p></div>' + (value.buttonText ? '<a class="builder-button" href="' + link(value.buttonUrl) +
          '">' + esc(value.buttonText) + '</a>' : "") + '</section>';
      case "stat":
        return '<div class="builder-stat"><strong>' + esc(value.value || "0") + '</strong><span>' + esc(value.label || "Dato destacado") + '</span></div>';
      case "divider": return '<hr class="builder-divider">';
      case "spacer": return '<div class="builder-spacer" aria-hidden="true"></div>';
      case "footer": return '<footer class="builder-footer">' + esc(value.text || "Hecho con Bixie") + '</footer>';
      default: return "";
      }
    })();
    return rendered ? '<div class="bixie-canvas-block" data-bixie-block="' + index + '">' + rendered + '</div>' : "";
  }).join("\n");
  const css = [
    ":root{color-scheme:dark;font-family:Inter,system-ui,sans-serif;background:#111026;color:#f5f1fb}",
    "*{box-sizing:border-box}body{margin:0;min-height:100vh;background:linear-gradient(135deg,#111026 0%,#172344 52%,#24143a 100%);color:#f5f1fb}",
    "a{color:#c6b6ff}main{width:min(1080px,calc(100% - 36px));margin:auto}",
    ".builder-hero{min-height:340px;padding:clamp(44px,9vw,110px) 0;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:15px}",
    ".builder-eyebrow{color:#b8adff;font-size:.75rem;letter-spacing:.18em;font-weight:800}.builder-hero h1{font-size:clamp(2.6rem,7vw,5.8rem);line-height:.98;letter-spacing:-.06em;margin:0;max-width:900px}.builder-hero p{color:#c8c8e3;font-size:1.12rem;line-height:1.7;max-width:680px}",
    ".builder-button{display:inline-flex;padding:13px 19px;border:1px solid #9f9cff;border-radius:999px;color:#fff;text-decoration:none;font-weight:800;background:linear-gradient(115deg,#536ec2,#7650ad)}.builder-section{padding:22px 0 30px;line-height:1.7}.builder-section h2{font-size:clamp(1.5rem,4vw,2.5rem);letter-spacing:-.04em}.builder-section p{color:#d0cfea;max-width:760px}",
    ".builder-image,.builder-video{margin:34px 0}.builder-image img,.builder-video video{max-width:100%;width:auto;height:auto;max-height:620px;object-fit:cover;border-radius:18px}.builder-image figcaption,.builder-video figcaption{color:#b9b7d7;margin-top:8px}",
    ".builder-action{padding:18px 0}.builder-cards,.builder-columns{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px}.builder-cards article,.builder-columns article{padding:22px;border:1px solid #ffffff20;border-radius:16px;background:#24234b80}.builder-cards p,.builder-columns p{color:#c8c8e3}.builder-gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}.builder-gallery img{width:100%;height:190px;object-fit:cover;border-radius:12px}.builder-gallery figcaption{color:#b9b7d7}",
    ".builder-divider{border:0;border-top:1px solid #ffffff28;margin:28px 0}.builder-spacer{height:64px}.builder-footer{padding:28px 0 44px;border-top:1px solid #ffffff25;color:#bcaec9}",
    ".builder-quote,.builder-notice{margin:26px 0;padding:22px 25px;border-left:3px solid #9d9bff;background:#25244c88;border-radius:0 14px 14px 0}.builder-quote p{font-size:1.2rem}.builder-quote cite{color:#c7c4e7}.builder-list{padding-left:1.4rem;color:#d8d6f0}.builder-faq{display:grid;gap:9px}.builder-faq-item{padding:14px 17px;border:1px solid #ffffff22;border-radius:12px;background:#24234b80}.builder-faq-item summary{cursor:pointer;font-weight:800}.builder-faq-item p{margin-bottom:0}",
    ".builder-page-link{padding:14px 0}.builder-page-link a{font-weight:800}.builder-cta{display:flex;justify-content:space-between;align-items:center;gap:24px;margin:24px 0;padding:24px;border:1px solid #ffffff24;border-radius:16px;background:#24234b80}.builder-stat{display:grid;gap:5px;padding:18px;border:1px solid #ffffff24;border-radius:14px;background:#24234b80}.builder-stat strong{font-size:2.5rem}.builder-stat span{color:#c8c8e3}",
    "a:focus-visible{outline:2px solid #c6b6ff;outline-offset:4px}@media(max-width:600px){main{width:min(100% - 26px,1080px)}.builder-hero{min-height:280px}.builder-cta{align-items:flex-start;flex-direction:column}}"
  ].join("\n");
  return { html: "<main>" + markup + "</main>", css, js: "" };
}

function buildSiteNavigation(project, activePageId = "home") {
  const esc = escapeAttribute;
  const pages = Array.isArray(project?.pages) ? project.pages : [];
  if (!pages.length) return "";
  const base = getPageBuilderPublicUrl(project.guildId, project.ownerId, project.slug);
  const groups = (project.categories || []).map(category => {
    const entries = pages.filter(page => page.categoryId === category.id);
    if (!entries.length) return "";
    return '<div class="bixie-site-category"><span>' + esc(category.name) + '</span>' +
      entries.map(page => '<a href="' + esc(base + "/" + encodeURIComponent(page.slug)) + '"' +
        (page.id === activePageId ? ' aria-current="page"' : "") + '>' + esc(page.title) + '</a>').join("") +
      '</div>';
  }).join("");
  const homeActive = activePageId === "home" ? ' aria-current="page"' : "";
  return '<nav class="bixie-site-nav" aria-label="Navegación del sitio"><a class="bixie-site-home" href="' +
    esc(base) + '"' + homeActive + '>' + esc(project.homePageTitle || "Inicio") + '</a>' + groups + '</nav>';
}

function themeCss(themeInput) {
  const theme = sanitizeTheme(themeInput);
  const width = theme.contentWidth === "narrow" ? "780px" : theme.contentWidth === "wide" ? "1440px" : "1080px";
  const imageLayer = theme.backgroundType === "image" && theme.backgroundImage
    ? 'linear-gradient(rgba(8,10,25,' + (theme.overlayOpacity / 100) + '),rgba(8,10,25,' + (theme.overlayOpacity / 100) + ')),url(' + JSON.stringify(theme.backgroundImage) + ')'
    : "";
  const background = theme.backgroundType === "solid" ? theme.backgroundColor
    : imageLayer || ('linear-gradient(132deg,' + theme.backgroundColor + ',' + theme.backgroundSecondary + ')');
  return ':root{--bixie-bg:' + theme.backgroundColor + ';--bixie-text:' + theme.textColor +
    ';--bixie-muted:' + theme.mutedColor + ';--bixie-accent:' + theme.accentColor +
    ';--bixie-surface:' + theme.surfaceColor + ';--bixie-radius:' + theme.radius + 'px}' +
    'html,body{background:' + background + '!important;background-size:cover!important;background-position:center!important;background-attachment:fixed!important;color:' +
    theme.textColor + '!important;font-family:' + theme.fontFamily + '!important}' +
    'main{width:min(' + width + ',calc(100% - 36px))!important;margin-inline:auto!important}' +
    'p,figcaption,.builder-list{color:' + theme.mutedColor + '!important}' +
    'a{color:' + theme.accentColor + '!important}' +
    '.builder-cards article,.builder-columns article,.builder-faq-item,.builder-notice,.builder-quote,.builder-cta,.builder-stat{background:' +
    theme.surfaceColor + 'bb!important;border-color:' + theme.accentColor + '35!important;border-radius:' + theme.radius + 'px!important}' +
    '.builder-button{background:' + theme.accentColor + '!important;border-color:' + theme.accentColor + '!important;color:#fff!important;border-radius:' +
    Math.min(theme.radius + 8, 40) + 'px!important}' +
    '.bixie-site-nav{display:flex;align-items:center;flex-wrap:wrap;gap:10px;max-width:' + width +
    ';margin:0 auto;padding:18px 0;border-bottom:1px solid ' + theme.accentColor + '40;font:600 .88rem system-ui}' +
    '.bixie-site-nav a{display:inline-flex;padding:7px 10px;border-radius:8px;text-decoration:none}' +
    '.bixie-site-nav a[aria-current=page]{background:' + theme.surfaceColor + ';color:' + theme.textColor + '!important}' +
    '.bixie-site-category{display:flex;align-items:center;gap:4px;padding-left:10px;border-left:1px solid ' + theme.accentColor + '50}' +
    '.bixie-site-category>span{font-size:.68rem;opacity:.7;margin-right:3px}';
}

export function buildPageDocument(project, pageId = "home", options = {}) {
  const selectedPage = pageId && pageId !== "home"
    ? (project?.pages || []).find(page => page.id === String(pageId)) : null;
  const active = selectedPage || project || {};
  const extensionRuntime = buildPageExtensionRuntime(active.extensions);
  const generated = active.mode === "blocks"
    ? buildBlockPage(active.blocks, {
      pages: (project?.pages || []).map(page => ({
        id: page.id,
        url: getPageBuilderPublicUrl(project.guildId, project.ownerId, project.slug) + "/" + encodeURIComponent(page.slug)
      }))
    })
    : { html: String(active.html || ""), css: String(active.css || ""), js: String(active.js || "") };
  let source = generated.html || "<main><h1>Mi página</h1></main>";
  if (!/<html[\s>]/i.test(source)) source = "<!doctype html><html lang=\"es\"><head></head><body>" + source + "</body></html>";
  const title = plainText(active.title || project?.title, 70) || "Mi página";
  const description = plainText(project?.description, 180);
  const favicon = safeHttpUrl(project?.faviconUrl);
  const policy = "default-src 'none'; img-src https: data: blob:; media-src https: data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src https: data:; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri https:; object-src 'none'";
  const publicBase = project?.guildId && project?.ownerId
    ? getPageBuilderPublicUrl(project.guildId, project.ownerId, project.slug) + "/"
    : "";
  const headContent = '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    (publicBase ? '<base href="' + escapeAttribute(publicBase) + '">' : "") +
    '<meta name="description" content="' + escapeAttribute(description) + '">' +
    '<meta name="theme-color" content="' + escapeAttribute(sanitizeTheme(project?.theme).backgroundColor) + '">' +
    (favicon ? '<link rel="icon" href="' + escapeAttribute(favicon) + '">' : "") +
    '<meta http-equiv="Content-Security-Policy" content="' + policy + '"><style>' +
    generated.css.replace(/<\/style/gi, "<\\/style") + "\n" + extensionRuntime.css + "\n" + themeCss(project?.theme) + "</style>";
  if (/<head[\s>]/i.test(source)) {
    source = source.replace(/<head[^>]*>/i, match => match + "<title>" + escapeAttribute(title) + "</title>" + headContent);
  } else {
    source = source.replace(/<html[^>]*>/i, match => match + "<head><title>" + escapeAttribute(title) + "</title>" + headContent + "</head>");
  }
  const navigation = buildSiteNavigation(project, selectedPage?.id || "home");
  if (navigation && /<body[^>]*>/i.test(source)) source = source.replace(/<body[^>]*>/i, match => match + navigation);
  const canvasPreviewScript = options.preview ? String.raw`(() => {
    const parentWindow = window.parent;
    const notify = data => parentWindow.postMessage(data, "*");
    const style = document.createElement("style");
    style.textContent = ".bixie-canvas-block{min-height:1px;cursor:pointer}.bixie-canvas-block:hover{outline:1px dashed #a7b2ff88;outline-offset:3px}.bixie-canvas-picked{outline:2px solid #9baeff!important;outline-offset:4px!important;border-radius:3px}";
    document.head.append(style);
    const highlight = index => {
      document.querySelectorAll(".bixie-canvas-picked").forEach(node => node.classList.remove("bixie-canvas-picked"));
      const selected = document.querySelector('[data-bixie-block="' + Number(index) + '"]');
      if (selected) selected.classList.add("bixie-canvas-picked");
    };
    const selectorPath = node => {
      if (!node || node === document.body) return "body";
      const parts = [];
      let current = node;
      while (current && current !== document.body && parts.length < 7) {
        let part = current.tagName.toLowerCase();
        const parent = current.parentElement;
        if (parent) {
          const siblings = [...parent.children].filter(item => item.tagName === current.tagName);
          if (siblings.length > 1) part += ":nth-of-type(" + (siblings.indexOf(current) + 1) + ")";
        }
        parts.unshift(part);
        current = parent;
      }
      return "body" + (parts.length ? " > " + parts.join(" > ") : "");
    };
    document.addEventListener("click", event => {
      const clicked = event.target instanceof Element ? event.target : null;
      if (!clicked || clicked.closest("[data-bixie-extension]")) return;
      const block = clicked.closest("[data-bixie-block]");
      const selected = block || clicked.closest("h1,h2,h3,h4,section,article,header,footer,p,button,a,figure,main,div") || clicked;
      const label = (selected.innerText || selected.getAttribute("aria-label") || selected.tagName.toLowerCase()).trim().replace(/\s+/g, " ").slice(0, 90);
      notify({ type: "bixie-canvas-target", selector: selectorPath(selected), label: label || selected.tagName.toLowerCase() });
      if (block) notify({ type: "bixie-canvas-select", blockIndex: Number(block.dataset.bixieBlock) });
    }, true);
    document.addEventListener("click", event => {
      const anchor = event.target.closest("a[href]");
      if (!anchor) return;
      const rawHref = anchor.getAttribute("href") || "";
      if (!rawHref || rawHref.startsWith("#") || /^(mailto:|tel:|javascript:)/i.test(rawHref)) return;
      let destination;
      try { destination = new URL(rawHref, document.baseURI); } catch { event.preventDefault(); return; }
      const base = new URL(document.querySelector("base")?.href || document.baseURI);
      if (destination.origin !== base.origin) {
        event.preventDefault();
        notify({ type: "bixie-preview-external", href: destination.href });
        return;
      }
      event.preventDefault();
      notify({ type: "bixie-preview-navigate", href: destination.href, base: base.href });
    }, true);
    window.addEventListener("message", event => {
      if (event.source !== parentWindow || event.data?.type !== "bixie-canvas-focus") return;
      highlight(event.data.blockIndex);
    });
  })();` : "";
  const scripts = [generated.js, canvasPreviewScript, extensionRuntime.script].filter(Boolean).map(code =>
    "<script>" + code.replace(/<\/script/gi, "<\\/script") + "</script>"
  ).join("");
  if (/<\/body>/i.test(source)) source = source.replace(/<\/body>/i, scripts + "</body>");
  else source += script;
  return source;
}

function escapeAttribute(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

export function renderPublishedPageWrapper(project) {
  const title = escapeAttribute(plainText(project?.title, 70) || "Página creada con Bixie");
  const documentSource = escapeAttribute(buildPageDocument(project, project?.activePageId || "home"));
  return '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="robots" content="index,follow"><title>' + title + '</title><style>' +
    '*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:#111026;color:#f5f1fb;font-family:system-ui,sans-serif}' +
    'body{min-height:100vh;background:linear-gradient(135deg,#111026 0%,#172344 52%,#24143a 100%)}iframe{display:block;width:100%;height:100vh;min-height:100vh;border:0;background:transparent}' +
    '</style></head><body><iframe title="' + title + '" sandbox="allow-scripts allow-forms allow-popups" ' +
    'referrerpolicy="no-referrer" srcdoc="' + documentSource + '"></iframe></body></html>';
}

export function getPageBuilderPublicUrl(guildId, ownerId, slug) {
  const base = String(process.env.PUBLIC_BASE_URL || "https://bixie.go.altare.global").replace(/\/+$/, "");
  return base + "/p/" + encodeURIComponent(String(guildId)) + "/" +
    encodeURIComponent(String(ownerId)) + "/" + encodeURIComponent(normalizePageSlug(slug));
}
