import { randomUUID } from "node:crypto";
import { getStoredJson, setStoredJson } from "./database.js";

const ACCESS_KEY_PREFIX = "bixie-page-builder-access:";
const PROJECT_KEY_PREFIX = "bixie-page-builder-user:";
const REQUIRED_INVITES = 10;
const MAX_PROJECTS_PER_USER = 5;
const MAX_PROJECT_BYTES_PER_USER = 420_000;
const MAX_PROJECT_BYTES = 200_000;
const OFFICIAL_GUILD_ID = String(process.env.BIXIE_HOME_GUILD_ID || "1578155596480249927");
const VALID_BLOCK_TYPES = new Set(["hero", "heading", "text", "image", "button", "cards", "divider", "spacer", "footer"]);
const BLOCK_TEXT_KEYS = ["title", "subtitle", "text", "label", "url", "src", "alt", "caption", "buttonText", "buttonUrl", "eyebrow", "level", "align", "theme"];
const accessCache = new Map();
const accessLoads = new Map();
const inviteMutationQueues = new Map();
const projectCache = new Map();
const projectLoads = new Map();
const writeQueues = new Map();

const validSnowflake = value => /^[0-9]{17,20}$/.test(String(value || ""));
const clone = value => structuredClone(value);
const plainText = (value, max = 4000) => String(value ?? "")
  .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "")
  .trim()
  .slice(0, max);

function queueWrite(key, value) {
  const previous = writeQueues.get(key) || Promise.resolve();
  const next = previous.catch(() => {}).then(() => setStoredJson(key, clone(value)));
  writeQueues.set(key, next);
  return next.finally(() => {
    if (writeQueues.get(key) === next) writeQueues.delete(key);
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

export function addUniquePageBuilderInvite(progress, inviteeId, timestamp = Date.now()) {
  const next = progress && typeof progress === "object" && !Array.isArray(progress) ? clone(progress) : {};
  next.invitedUserIds = Array.isArray(next.invitedUserIds)
    ? [...new Set(next.invitedUserIds.filter(validSnowflake))].slice(0, REQUIRED_INVITES)
    : [];
  next.unlockedAt = Number(next.unlockedAt) > 0 ? Number(next.unlockedAt) : null;
  if (next.unlockedAt || !validSnowflake(inviteeId) || next.invitedUserIds.includes(String(inviteeId))) {
    return { progress: next, changed: false };
  }
  next.invitedUserIds.push(String(inviteeId));
  if (next.invitedUserIds.length >= REQUIRED_INVITES) next.unlockedAt = Number(timestamp) || Date.now();
  return { progress: next, changed: true };
}

async function loadAccess(userId) {
  const id = String(userId);
  if (accessCache.has(id)) return accessCache.get(id);
  if (accessLoads.has(id)) return accessLoads.get(id);
  const loading = (async () => {
    const stored = await getStoredJson(ACCESS_KEY_PREFIX + id, null);
    const profile = stored && typeof stored === "object" && !Array.isArray(stored)
      ? stored
      : { invitedUserIds: [], unlockedAt: null };
    profile.invitedUserIds = Array.isArray(profile.invitedUserIds)
      ? [...new Set(profile.invitedUserIds.filter(validSnowflake))].slice(0, REQUIRED_INVITES)
      : [];
    profile.unlockedAt = Number(profile.unlockedAt) > 0 ? Number(profile.unlockedAt) : null;
    accessCache.set(id, profile);
    return profile;
  })();
  accessLoads.set(id, loading);
  try { return await loading; }
  finally { if (accessLoads.get(id) === loading) accessLoads.delete(id); }
}

export async function recordPageBuilderInvite(member, inviterId, inviterBot = false) {
  const guildId = String(member?.guild?.id || "");
  const inviteeId = String(member?.id || member?.user?.id || "");
  const inviter = String(inviterId || "");
  if (guildId !== OFFICIAL_GUILD_ID || member?.user?.bot || inviterBot !== false ||
      !validSnowflake(inviteeId) || !validSnowflake(inviter) || inviter === inviteeId) {
    return { recorded: false, reason: "not_eligible" };
  }

  const previous = inviteMutationQueues.get(inviter) || Promise.resolve();
  const task = previous.catch(() => {}).then(async () => {
    const profile = await loadAccess(inviter);
    const result = addUniquePageBuilderInvite(profile, inviteeId);
    if (!result.changed) {
      return {
        recorded: false,
        reason: "duplicate_or_unlocked",
        invitedCount: profile.invitedUserIds.length,
        unlocked: Boolean(profile.unlockedAt)
      };
    }
    accessCache.set(inviter, result.progress);
    await queueWrite(ACCESS_KEY_PREFIX + inviter, result.progress);
    return {
      recorded: true,
      invitedCount: result.progress.invitedUserIds.length,
      unlocked: Boolean(result.progress.unlockedAt),
      unlockedAt: result.progress.unlockedAt
    };
  });
  inviteMutationQueues.set(inviter, task);
  try { return await task; }
  finally { if (inviteMutationQueues.get(inviter) === task) inviteMutationQueues.delete(inviter); }
}

export async function getPageBuilderAccess(userId) {
  const id = String(userId || "");
  if (!validSnowflake(id)) {
    return { unlocked: false, invitedCount: 0, requiredInvites: REQUIRED_INVITES, unlockedAt: null };
  }
  const profile = await loadAccess(id);
  const invitedCount = Math.min(REQUIRED_INVITES, profile.invitedUserIds.length);
  if (!profile.unlockedAt && invitedCount >= REQUIRED_INVITES) {
    profile.unlockedAt = Date.now();
    accessCache.set(id, profile);
    await queueWrite(ACCESS_KEY_PREFIX + id, profile);
  }
  return {
    unlocked: Boolean(profile.unlockedAt),
    invitedCount,
    requiredInvites: REQUIRED_INVITES,
    unlockedAt: profile.unlockedAt
  };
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

function sanitizeBlock(value) {
  if (!value || typeof value !== "object" || !VALID_BLOCK_TYPES.has(String(value.type))) return null;
  const block = { id: plainText(value.id, 80) || randomUUID(), type: String(value.type) };
  for (const key of BLOCK_TEXT_KEYS) {
    if (value[key] !== undefined) {
      const cleaned = plainText(value[key], key === "text" ? 5000 : 1000);
      block[key] = ["url", "src", "buttonUrl"].includes(key) ? safeHttpUrl(cleaned) : cleaned;
    }
  }
  if (Array.isArray(value.items)) {
    block.items = value.items.slice(0, 6).map(item => ({
      title: plainText(item?.title, 100),
      text: plainText(item?.text, 500),
      url: safeHttpUrl(item?.url)
    }));
  }
  return block;
}

export function sanitizePageBuilderProject(input = {}) {
  const title = plainText(input.title, 70);
  if (!title) throw new Error("Escribe un nombre para tu página.");
  const slug = normalizePageSlug(input.slug || title);
  if (!slug) throw new Error("El enlace debe contener al menos una letra o un número.");
  const mode = input.mode === "blocks" ? "blocks" : "html";
  const html = plainText(input.html, 120_000);
  const css = plainText(input.css, 40_000);
  const js = plainText(input.js, 40_000);
  const blocks = Array.isArray(input.blocks) ? input.blocks.map(sanitizeBlock).filter(Boolean).slice(0, 80) : [];
  if (mode === "blocks" && !blocks.length) throw new Error("Añade al menos un bloque para construir la página.");
  const project = { title, slug, mode, html, css, js, blocks };
  if (Buffer.byteLength(JSON.stringify(project), "utf8") > MAX_PROJECT_BYTES) {
    throw new Error("El proyecto supera el tamaño máximo permitido. Reduce el código o los bloques.");
  }
  return project;
}

async function loadUserProjects(userId) {
  const id = String(userId);
  if (projectCache.has(id)) return projectCache.get(id);
  if (projectLoads.has(id)) return projectLoads.get(id);
  const loading = (async () => {
    const stored = await getStoredJson(PROJECT_KEY_PREFIX + id, { projects: [] });
    const state = stored && typeof stored === "object" && Array.isArray(stored.projects)
      ? stored
      : { projects: [] };
    state.projects = state.projects.filter(item => item && typeof item === "object" && item.ownerId === id);
    projectCache.set(id, state);
    return state;
  })();
  projectLoads.set(id, loading);
  try { return await loading; }
  finally { if (projectLoads.get(id) === loading) projectLoads.delete(id); }
}

async function requireUnlocked(userId) {
  const access = await getPageBuilderAccess(userId);
  if (!access.unlocked) throw Object.assign(
    new Error("El creador web se desbloquea al invitar a 10 personas distintas al servidor oficial de Bixie."),
    { access }
  );
  return access;
}

export async function getPageBuilderProjects(userId) {
  const id = String(userId || "");
  await requireUnlocked(id);
  const state = await loadUserProjects(id);
  return clone(state.projects).sort((a, b) => Number(b.updatedAt) - Number(a.updatedAt));
}

export async function savePageBuilderProject(userId, input, projectId = "") {
  const ownerId = String(userId || "");
  await requireUnlocked(ownerId);
  if (!validSnowflake(ownerId)) throw new Error("La cuenta de Discord no es válida.");
  const next = sanitizePageBuilderProject(input);
  const state = await loadUserProjects(ownerId);
  const currentIndex = projectId
    ? state.projects.findIndex(item => item.id === String(projectId) && item.ownerId === ownerId)
    : -1;
  if (projectId && currentIndex < 0) throw new Error("No se encontró ese proyecto.");
  if (currentIndex < 0 && state.projects.length >= MAX_PROJECTS_PER_USER) {
    throw new Error("Puedes guardar hasta " + MAX_PROJECTS_PER_USER + " proyectos. Elimina uno antes de crear otro.");
  }
  const duplicate = state.projects.find(item => item.slug === next.slug &&
    item.id !== (currentIndex >= 0 ? state.projects[currentIndex].id : ""));
  if (duplicate) throw new Error("Ya tienes una página con ese enlace. Elige otra dirección.");
  const now = Date.now();
  const previous = currentIndex >= 0 ? state.projects[currentIndex] : null;
  const project = {
    id: previous?.id || randomUUID(),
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
    throw new Error("Tus proyectos superan el espacio asignado. Reduce el tamaño o elimina páginas antiguas.");
  }
  const previousProjects = state.projects;
  state.projects = updatedProjects;
  try {
    await queueWrite(PROJECT_KEY_PREFIX + ownerId, state);
  } catch (error) {
    state.projects = previousProjects;
    throw error;
  }
  return clone(project);
}

export async function deletePageBuilderProject(userId, projectId) {
  const ownerId = String(userId || "");
  await requireUnlocked(ownerId);
  const state = await loadUserProjects(ownerId);
  const previous = state.projects;
  state.projects = previous.filter(item => item.id !== String(projectId) || item.ownerId !== ownerId);
  if (state.projects.length === previous.length) throw new Error("No se encontró ese proyecto.");
  try {
    await queueWrite(PROJECT_KEY_PREFIX + ownerId, state);
  } catch (error) {
    state.projects = previous;
    throw error;
  }
  return true;
}

export async function setPageBuilderProjectPublished(userId, projectId, published) {
  const ownerId = String(userId || "");
  await requireUnlocked(ownerId);
  const state = await loadUserProjects(ownerId);
  const project = state.projects.find(item => item.id === String(projectId) && item.ownerId === ownerId);
  if (!project) throw new Error("No se encontró ese proyecto.");
  const previous = { published: project.published, publishedAt: project.publishedAt, updatedAt: project.updatedAt };
  project.published = Boolean(published);
  project.publishedAt = published ? (project.publishedAt || Date.now()) : null;
  project.updatedAt = Date.now();
  try {
    await queueWrite(PROJECT_KEY_PREFIX + ownerId, state);
  } catch (error) {
    Object.assign(project, previous);
    throw error;
  }
  return clone(project);
}

export async function getPublishedPage(ownerId, slug) {
  if (!validSnowflake(ownerId)) return null;
  const normalizedSlug = normalizePageSlug(slug);
  if (!normalizedSlug) return null;
  const state = await loadUserProjects(ownerId);
  const project = state.projects.find(item => item.published === true && item.slug === normalizedSlug);
  return project ? clone(project) : null;
}

export function buildBlockPage(blocks = []) {
  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const link = value => {
    const safe = safeHttpUrl(value);
    return safe ? esc(safe) : "#";
  };
  const markup = blocks.map(block => {
    const value = sanitizeBlock(block);
    if (!value) return "";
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
      case "button":
        return '<div class="builder-action"><a class="builder-button" href="' + link(value.url) + '">' +
          esc(value.label || "Abrir enlace") + '</a></div>';
      case "cards": {
        const cards = (value.items || []).map(item =>
          '<article><h3>' + esc(item.title || "Tarjeta") + '</h3><p>' + esc(item.text || "") + '</p>' +
          (item.url ? '<a href="' + link(item.url) + '">Ver más ↗</a>' : "") + '</article>'
        ).join("");
        return '<section class="builder-section"><h2>' + esc(value.title || "Descubre más") +
          '</h2><div class="builder-cards">' + cards + '</div></section>';
      }
      case "divider": return '<hr class="builder-divider">';
      case "spacer": return '<div class="builder-spacer" aria-hidden="true"></div>';
      case "footer": return '<footer class="builder-footer">' + esc(value.text || "Hecho con Bixie") + '</footer>';
      default: return "";
    }
  }).join("\n");
  const css = [
    ":root{color-scheme:dark;font-family:Inter,system-ui,sans-serif;background:#100d18;color:#f5f1fb}",
    "*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 18% 0,#38254e 0,transparent 42%),#100d18;color:#f5f1fb}",
    "a{color:#e5b7ff}main{width:min(1080px,calc(100% - 36px));margin:auto}",
    ".builder-hero{min-height:340px;padding:clamp(44px,9vw,110px) 0;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:15px}",
    ".builder-eyebrow{color:#d8b7ef;font-size:.75rem;letter-spacing:.18em;font-weight:800}.builder-hero h1{font-size:clamp(2.6rem,7vw,5.8rem);line-height:.98;letter-spacing:-.06em;margin:0;max-width:900px}.builder-hero p{color:#c8bbd5;font-size:1.12rem;line-height:1.7;max-width:680px}",
    ".builder-button{display:inline-flex;padding:13px 19px;border:1px solid #c79be9;border-radius:999px;color:#fff;text-decoration:none;font-weight:800;background:#7e4ca0}.builder-section{padding:22px 0 30px;line-height:1.7}.builder-section h2{font-size:clamp(1.5rem,4vw,2.5rem);letter-spacing:-.04em}.builder-section p{color:#d0c5da;max-width:760px}",
    ".builder-image{margin:34px 0}.builder-image img{max-width:100%;height:auto;max-height:620px;object-fit:cover;border-radius:18px}.builder-image figcaption{color:#b9aac8;margin-top:8px}",
    ".builder-action{padding:18px 0}.builder-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px}.builder-cards article{padding:22px;border:1px solid #ffffff20;border-radius:16px;background:#ffffff08}.builder-cards p{color:#c8bbd5}.builder-divider{border:0;border-top:1px solid #ffffff28;margin:28px 0}.builder-spacer{height:64px}.builder-footer{padding:28px 0 44px;border-top:1px solid #ffffff25;color:#bcaec9}",
    "a:focus-visible{outline:2px solid #e5b7ff;outline-offset:4px}@media(max-width:600px){main{width:min(100% - 26px,1080px)}.builder-hero{min-height:280px}}"
  ].join("\n");
  return { html: "<main>" + markup + "</main>", css, js: "" };
}

export function buildPageDocument(project) {
  const generated = project?.mode === "blocks"
    ? buildBlockPage(project.blocks)
    : { html: String(project?.html || ""), css: String(project?.css || ""), js: String(project?.js || "") };
  let source = generated.html || "<main><h1>Mi página</h1></main>";
  if (!/<html[\s>]/i.test(source)) {
    source = "<!doctype html><html lang=\"es\"><head></head><body>" + source + "</body></html>";
  }
  const policy = "default-src 'none'; img-src https: data: blob:; media-src https: data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src https: data:; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'";
  const headContent = '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta http-equiv="Content-Security-Policy" content="' + policy + '"><style>' +
    generated.css.replace(/<\/style/gi, "<\\/style") + '</style>';
  if (/<head[\s>]/i.test(source)) {
    source = source.replace(/<head[^>]*>/i, match => match + headContent);
  } else {
    source = source.replace(/<html[^>]*>/i, match => match + "<head>" + headContent + "</head>");
  }
  const script = generated.js ? "<script>" + generated.js.replace(/<\/script/gi, "<\\/script") + "</script>" : "";
  if (/<\/body>/i.test(source)) source = source.replace(/<\/body>/i, script + "</body>");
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
  const documentSource = escapeAttribute(buildPageDocument(project));
  return '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="robots" content="index,follow"><title>' + title + '</title><style>' +
    '*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:#09070e;color:#f5f1fb;font-family:system-ui,sans-serif}' +
    'body{min-height:100vh}iframe{display:block;width:100%;height:100vh;min-height:100vh;border:0;background:#100d18}' +
    '</style></head><body><iframe title="' + title + '" sandbox="allow-scripts allow-forms allow-popups" ' +
    'referrerpolicy="no-referrer" srcdoc="' + documentSource + '"></iframe></body></html>';
}

export function getPageBuilderPublicUrl(ownerId, slug) {
  const base = String(process.env.PUBLIC_BASE_URL || "https://bixie.go.altare.global").replace(/\/+$/, "");
  return base + "/p/" + encodeURIComponent(String(ownerId)) + "/" + encodeURIComponent(normalizePageSlug(slug));
}
