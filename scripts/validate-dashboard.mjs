import fs from "node:fs";
import assert from "node:assert/strict";

const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const releases = JSON.parse(fs.readFileSync("release-notes.json", "utf8"));
const portal = fs.readFileSync("web/portal.js", "utf8");
const index = fs.readFileSync("index.js", "utf8");
const dashboard = fs.readFileSync("web/public/dashboard.html", "utf8");
const builder = fs.readFileSync("web/public/builder.html", "utf8");
const builderJs = fs.readFileSync("web/public/builder.js", "utf8");
const builderCss = fs.readFileSync("web/public/builder.css", "utf8");
const pageBuilder = fs.readFileSync("pageBuilderFeatures.js", "utf8");
const help = fs.readFileSync("web/public/help.html", "utf8");
const nav = fs.readFileSync("web/public/global-nav.js", "utf8");
const home = fs.readFileSync("web/public/index.html", "utf8");
const seasonalCss = fs.readFileSync("web/public/seasonal.css", "utf8");
const seasonalJs = fs.readFileSync("web/public/seasonal.js", "utf8");
const serversPage = fs.readFileSync("web/public/servers.html", "utf8");
const botsPage = fs.readFileSync("web/public/bots.html", "utf8");
const publicHtmlFiles = fs.readdirSync("web/public").filter(name => name.endsWith(".html"));
for (const filename of publicHtmlFiles) {
  const html = fs.readFileSync("web/public/" + filename, "utf8");
  const assetVersions = [...html.matchAll(/(?:src|href)="[^"]+\.(?:css|js)\?v=([^"]+)"/g)].map(match => match[1]);
  assert.ok(assetVersions.every(version => /^[A-Za-z0-9._-]+$/.test(version)), filename + " debe usar etiquetas de caché válidas para sus recursos.");
}
for (const [pageName, page] of [["Bixie Servers", serversPage], ["Bixie Bots", botsPage]]) {
  const pageVersions = [...page.matchAll(/(?:src|href)="[^"]+\.(?:css|js)\?v=([^"]+)"/g)].map(match => match[1]);
  assert.ok(pageVersions.length > 0, pageName + " debe declarar recursos versionados.");
  assert.equal(new Set(pageVersions).size, 1, pageName + " no debe mezclar cachés de CSS y JavaScript de versiones distintas.");
  const assetVersion = pageVersions[0];
  for (const asset of ["seasonal.css", "site-effects.js", "seasonal.js", "global-nav.js"]) {
    const marker = "/" + asset + "?v=";
    assert.equal(page.split(marker).length - 1, 1, pageName + " debe declarar una sola referencia para " + asset + ".");
    const versionStart = page.indexOf(marker) + marker.length;
    const versionEnd = page.indexOf('"', versionStart);
    assert.equal(page.slice(versionStart, versionEnd), assetVersion, pageName + " debe mantener todos sus recursos sincronizados.");
  }
}
assert.ok(index.includes("build: BUILD_MARKER") && index.includes('version: JSON.parse(fs.readFileSync(path.join(__dirname, "package.json"), "utf8")).version') && index.includes("databaseReady: isDatabaseReady()"), "El estado público debe mostrar compilación, versión y disponibilidad de PostgreSQL.");
assert.ok(portal.includes("WEB_PUBLIC_DIR"), "El servidor debe servir los recursos desde web/public.");
assert.ok(!fs.existsSync("public"), "La carpeta public/ antigua no debe permanecer en la raíz.");
assert.ok(portal.includes('app.get("/builder"') && portal.includes('sendFile("builder.html"'), "Bixie Studio debe tener una ruta web.");
for (const route of [
  'app.get("/api/page-builder/access"',
  'app.get("/api/page-builder/projects"',
  'app.post("/api/page-builder/preview"',
  'app.post("/api/page-builder/projects"',
  'app.put("/api/page-builder/projects/:projectId"',
  'app.delete("/api/page-builder/projects/:projectId"',
  'app.post("/api/page-builder/projects/:projectId/publish"',
  'app.post("/api/page-builder/projects/:projectId/unpublish"',
  'app.get("/p/:guildId/:userId/:slug"',
  'app.get("/p/:guildId/:userId/:slug/:pageSlug"'
]) assert.ok(portal.includes(route), "Falta una ruta de Bixie Studio: " + route);
assert.ok(nav.includes('href="/builder"') && nav.includes('data-section="builder"'), "La navegación global debe enlazar al creador web.");
assert.ok(builder.includes("/builder.js?v=0.52.0") && builder.includes("/builder.css?v=0.52.0") && builder.includes("/builder-extensions.js?v=0.52.0"), "Bixie Studio debe cargar sus recursos versionados y el catálogo local de extensiones.");
assert.ok(builder.includes('id="page-add"') && builder.includes('id="active-page-category"') && builder.includes('id="theme-background-type"') && builder.includes('id="import-html"'), "El estudio debe ofrecer páginas, categorías, personalización del tema e importación HTML.");
assert.ok(builder.includes('id="code-html"') && builder.includes('id="code-css"') && builder.includes('id="code-js"') && builder.includes('id="blocks-editor"'), "El editor debe ofrecer HTML, CSS, JavaScript y bloques visuales.");
assert.ok(builder.includes("canvas-layout") && builder.includes('id="block-properties"') && builder.includes('id="page-preview"') && builder.includes('id="canvas-home"'), "El creador debe tener panel de elementos, lienzo, propiedades y acceso a Inicio.");
assert.ok(builder.includes("/site-minimal.css?v=0.52.0"), "Bixie Studio debe cargar el sistema visual minimalista compartido.");
assert.ok(builder.includes('id="server-gate"') && builder.includes('id="server-select"') && builder.includes('id="add-bixie"') && !builder.includes("invite-progress") && !builder.includes("10 personas distintas"), "Bixie Studio debe seleccionar un servidor e instalar Bixie sin cuotas de invitaciones.");
assert.ok(builderJs.includes("/api/page-builder/preview") && builderJs.includes("/api/page-builder/projects") && builderJs.includes("function addPage") && builderJs.includes("function createBotDemoPage") && builderJs.includes("async function importHtmlFile") && builderJs.includes("publishProject"), "El editor debe soportar sitios multipágina, demo simulada, importación HTML y publicación.");
assert.ok(builderJs.includes("bixie-canvas-select") && builderJs.includes("bixie-preview-navigate") && builderJs.includes("row.draggable=true"), "El lienzo debe seleccionar bloques, resolver rutas internas y permitir arrastrar el orden.");
assert.ok(pageBuilder.includes("STORAGE_TOPIC_PREFIX") && pageBuilder.includes("BIXIE_PAGE_BUILDER_V1") && pageBuilder.includes("aes-256-gcm") && pageBuilder.includes("PermissionFlagsBits.ManageChannels") && pageBuilder.includes("MAX_SITE_PAGES") && pageBuilder.includes("sanitizeTheme") && pageBuilder.includes("buildSiteNavigation") && pageBuilder.includes("bixie-preview-navigate") && !pageBuilder.includes("getStoredJson") && !pageBuilder.includes("setStoredJson"), "Bixie Studio debe cifrar proyectos multipágina y mantener la navegación del lienzo aislada en la vista previa.");
assert.ok(pageBuilder.includes("createIfMissing = true") && pageBuilder.includes("resolveStorageChannel(guild, false)") && pageBuilder.includes("if (!channel) return null"), "Las páginas públicas no deben crear canales de almacenamiento al recibir visitas anónimas.");
assert.ok(pageBuilder.includes('sandbox="allow-scripts allow-forms allow-popups"') && !pageBuilder.includes("allow-same-origin"), "Las páginas publicadas deben usar un iframe aislado sin acceso same-origin.");
assert.ok(builderCss.includes(".editor-layout") && builderCss.includes(".block-row") && builderCss.includes(".preview-panel"), "El estudio debe incluir estilos para el editor de bloques y la vista previa.");


assert.ok(releases[pkg.version], "La versión del paquete debe tener una entrada de novedades.");
for (const suffix of ["overview","moderation","settings","embeds","tickets","community","entertainment","verification","honeypot","activity-roles","roles","channels","autoreactions","alliances","forms","bot-profile"]) {
  assert.ok(portal.includes("/api/dashboard/:guildId/" + suffix), "Falta la ruta web de dashboard: " + suffix);
}
for (const name of ["community/test","verification/publish","moderation/actions","embeds/:embedId/send","embeds/publish","bot-profile/reset"]) {
  assert.ok(portal.includes("/api/dashboard/:guildId/" + name), "Falta la acción web: " + name);
}
assert.ok(dashboard.includes('headers["x-csrf-token"]'), "El cliente web debe enviar el token CSRF.");
assert.ok(dashboard.includes("d.error||friendly"), "La interfaz debe conservar el error devuelto por la API.");
assert.ok(portal.includes("guild.members.fetch({ user: userId, force: true })"), "El acceso del dashboard debe revalidar el miembro.");
assert.ok(portal.includes('app.get("/api/auth/status"') && portal.includes("missingVariables: oauthMissingVariables") && portal.includes("redirectMatchesPublicBase") && portal.includes("databaseReady: isDatabaseReady()"), "OAuth debe exponer un diagnóstico público que no revele secretos.");
assert.ok(dashboard.includes("database_session_save") && dashboard.includes("token_exchange") && dashboard.includes("state_error"), "El dashboard debe explicar los fallos de inicio de sesión por etapa.");
assert.ok(portal.includes('scope: "identify guilds guilds.join"'), "OAuth debe permitir consultar los servidores del usuario.");
assert.ok(portal.includes("guilds: guilds.map(g =>"), "La sesión debe conservar todos los servidores del usuario.");
assert.ok(portal.includes("userCanInviteGuild(item)"), "La API debe distinguir permisos para invitar bots.");
assert.ok(portal.includes("canManage,") && portal.includes("canInvite,"), "La API debe exponer ambos estados de permiso.");
assert.ok(portal.includes('["servers","bots","dashboard","builder"].includes(requestedNext)') && portal.includes('["/servers","/bots","/dashboard","/babel","/builder"].includes(savedNext)'), "OAuth debe permitir volver a todas las secciones autenticadas, incluido Bixie Studio.");
for (const id of ["guilds-installed","guilds-missing","guild-search","guild-filter","guild-sort"]) assert.ok(dashboard.includes(id), "Falta control del selector: "+id);
assert.ok(dashboard.includes("Actualizar lista desde Discord"), "El usuario debe poder renovar los permisos de Discord.");
assert.ok(dashboard.includes("dashboard-tool-search") && dashboard.includes("recent-dashboard-tools"), "Falta el buscador global o accesos recientes.");
assert.ok(dashboard.includes('id="bot-profile"') && dashboard.includes('id="bot-profile-avatar"') && dashboard.includes('id="bot-profile-banner"') && dashboard.includes('id="bot-profile-save"'), "El dashboard web debe exponer el editor de identidad de Bixie por servidor.");
assert.ok(dashboard.includes('data-view="bot-profile"') && dashboard.includes('get("view")==="bot-profile"'), "La categoría Servidor y el enlace directo deben abrir el editor de perfil local.");
assert.ok(portal.includes('app.post("/api/dashboard/:guildId/embeds/publish"'), "The web dashboard must expose non-persistent direct embed publishing.");
assert.ok(dashboard.includes("Publicar sin guardar") && dashboard.includes('/embeds/publish'), "The web embed editor must clearly separate publishing from template saving.");
assert.ok(dashboard.includes('id="captcha-panel-title"') && dashboard.includes('id="captcha-panel-description"') && dashboard.includes('id="captcha-panel-color"'), "The CAPTCHA web editor must expose panel embed title, description and color.");
for (const id of ["captcha-wrong-message","captcha-exhausted-message","captcha-expired-message","captcha-success-message","captcha-system-error-message"]) assert.ok(dashboard.includes('id="' + id + '"'), "The CAPTCHA web editor must expose " + id);
assert.ok(dashboard.includes("verificationPanelTitle") && dashboard.includes("verificationSystemErrorMessage"), "The CAPTCHA form must load and save custom panel and result messages.");
assert.ok(help.includes("Publicar no guarda una copia adicional") && help.includes("mensajes de respuesta incorrecta") && help.includes("{attempts}"), "The web help must explain explicit embed saves and CAPTCHA message placeholders.");
assert.ok(portal.includes("decodeBotProfileImageData") && portal.includes("resetGuildBotProfile"), "La API de perfil debe validar imágenes y permitir restablecer la identidad local.");
assert.ok(portal.includes('app.put("/api/dashboard/:guildId/bot-profile"') && portal.includes('app.post("/api/dashboard/:guildId/bot-profile/reset"'), "La API debe exponer operaciones protegidas para guardar y restablecer el perfil.");
assert.ok(dashboard.includes("molly_recent_guilds_v1"), "El selector debe recordar los servidores recientes.");
assert.ok(!dashboard.includes("guilds-restricted") && !dashboard.includes("guild-group-restricted"), "El selector no debe mostrar servidores sin permisos de administración.");
assert.ok(dashboard.includes('visibleGuilds=(d.guilds||[]).filter(g=>g?.canManage===true)'), "El cliente debe filtrar cualquier servidor no administrable recibido por API.");
assert.ok(dashboard.includes('Todos los que administras') && dashboard.includes('Puedes administrar este servidor'), "El selector debe describir solo servidores que el usuario puede administrar.");
const styleOpenCount = dashboard.split("<style").length - 1;
const styleCloseCount = dashboard.split("</style>").length - 1;
assert.equal(styleOpenCount, styleCloseCount, "Los bloques CSS del dashboard deben estar correctamente cerrados.");
assert.equal((dashboard.match(/<style id="molly-server-picker-refresh">/g) || []).length, 1, "El selector debe tener un solo bloque de estilos.");
assert.ok(dashboard.includes(".server-row{") && !dashboard.includes(".server-card"), "El CSS del selector debe usar las filas reales sin reglas antiguas.");
const guildPermissionHelper = portal.slice(portal.indexOf("function userCanManageGuild("), portal.indexOf("function userCanInviteGuild("));
assert.ok(guildPermissionHelper.includes("guildInfo.owner === true") && guildPermissionHelper.includes("0x8n") && guildPermissionHelper.includes("0x20n"), "Solo propietario, Administrador o Gestionar servidor deben aparecer en la lista.");
assert.ok(!guildPermissionHelper.includes("0x2000n") && !guildPermissionHelper.includes("0x10000000n") && !guildPermissionHelper.includes("0x10000000000n"), "Permisos parciales no deben dar acceso al selector del dashboard.");
assert.ok(portal.includes("snowflake(String(item.id)) && userCanManageGuild(item)") && !portal.includes("legacyAccess"), "La API debe filtrar permisos parciales también en sesiones antiguas.");
const guildDiscoveryRoute = portal.slice(portal.indexOf('app.get("/api/dashboard/guilds"'), portal.indexOf('app.get("/api/dashboard/:guildId/overview"'));
assert.ok(guildDiscoveryRoute.includes("guild.members.fetch({ user: userId, force: true })") && guildDiscoveryRoute.includes("currentManageable.push(...batch.filter(Boolean))"), "Los servidores instalados deben revalidar en Discord los permisos actuales del usuario.");
assert.ok(help.includes('href="/dashboard"'), "La documentación debe enlazar a la ruta web existente.");
assert.ok(!help.includes('href="/panel"'), "La documentación no debe usar la antigua ruta /panel.");
assert.ok(seasonalCss.includes("linear-gradient(132deg,#10132c 0%,#17284b 52%,#2b1947 100%)"), "Las páginas deben usar un fondo fijo de tonos violetas, azules y morados.");
assert.ok(seasonalCss.includes("body:not(.babel-page)") && seasonalCss.includes("body::before,body::after") && seasonalCss.includes("display:none!important"), "El fondo global debe evitar imágenes y partículas y excluir la Torre de Babel.");
assert.ok(seasonalJs.includes('root.dataset.animation = "none"') && seasonalJs.includes('root.dataset.particles = "none"') && seasonalJs.includes('root.dataset.oceanEvents = "false"'), "Las páginas generales deben desactivar los fondos estacionales y partículas sin retirar el código del sistema.");
assert.ok(seasonalJs.includes('const isBabelPage = document.body?.classList.contains("babel-page") === true;') && seasonalJs.includes("if (!isBabelPage)"), "La Torre de Babel debe conservar sus atributos de escena originales.");
assert.ok(seasonalCss.includes("body:not(.babel-page)") && seasonalCss.includes("display:none!important"), "El fondo y los efectos decorativos deben limitarse a las páginas normales, sin alterar la Torre de Babel.");
assert.ok(seasonalJs.includes("scheduleOceanEvent") && seasonalJs.includes('const kinds = ["whale", "school", "deep-ray", "dolphins", "turtle"]'), "El catálogo original de eventos estacionales debe permanecer disponible aunque esté desactivado visualmente.");
assert.ok(seasonalCss.includes(".molly-underwater-jellyfish") && seasonalCss.includes(".molly-ocean-event"), "Los estilos anteriores deben permanecer disponibles, ocultos en páginas normales.");
assert.ok(home.includes('rel="stylesheet" href="/seasonal.css'), "La portada debe conservar la hoja global de fondo.");
assert.ok(home.includes('src="/seasonal.js'), "La portada debe cargar el controlador minimalista de fondo.");
assert.ok(!nav.includes("molly-minimal.css") && !nav.includes("cosmic-sky.js"), "La navegación no debe imponer el tema cósmico minimalista.");
assert.ok(!nav.includes("recordDiarySecretClick") && !nav.includes("molly_diary"), "La navegación no debe conservar los secretos del diario.");
assert.ok(!home.includes("molly-diary") && !home.includes("mollyDiary") && !home.includes("mollyMemoryFragments"), "La portada no debe incluir el diario ni sus fragmentos.");
assert.ok(serversPage.includes("guild.installed&&guild.canManage"), "El directorio público debe registrar solo servidores administrables con Bixie instalada.");
assert.ok(dashboard.includes('loginButton.hidden=true;login.classList.add("hidden")') && dashboard.includes('app.classList.remove("hidden")'), "Al terminar OAuth el dashboard debe ocultar el login y mostrar el selector.");
assert.ok(dashboard.includes('location.href="/auth/discord?next=dashboard"') && dashboard.includes('reconnect.href="/auth/discord?next=dashboard"'), "El login y el estado vacío deben volver al dashboard después de autorizar Discord.");
assert.ok(dashboard.includes('className="guild-empty-state"') && dashboard.includes("guild-empty-action") && dashboard.includes("window.scrollTo(0,0)"), "El estado vacío del dashboard debe mostrar su acción dentro del panel y regresar arriba tras OAuth.");
assert.ok(serversPage.includes("#server-modal-card::-webkit-scrollbar") && serversPage.includes("scrollbar-width:thin") && serversPage.includes("overflow-y:auto") && serversPage.includes("max-height:calc(100dvh - 32px)"), "El modal de Bixie Servers debe limitar su altura y mostrar desplazamiento vertical.");
assert.ok(serversPage.includes('aria-hidden="true"') && serversPage.includes('modal.setAttribute("aria-hidden","false")') && serversPage.includes("serverModalPreviousOverflow"), "El modal de Bixie Servers debe gestionar su estado accesible y restaurar el scroll.");
assert.ok(botsPage.includes('id="bot-modal"') && botsPage.includes('id="bot-modal-description"') && botsPage.includes("Ver detalles"), "Bixie Bots debe exponer un modal para leer las descripciones completas.");
assert.ok(botsPage.includes("#bot-modal-card::-webkit-scrollbar") && botsPage.includes("scrollbar-width:thin") && botsPage.includes("overflow-y:auto") && botsPage.includes("max-height:calc(100dvh - 32px)"), "El modal de Bixie Bots debe limitar su altura y mostrar desplazamiento vertical.");
assert.ok(botsPage.includes('modal.setAttribute("aria-hidden","false")') && botsPage.includes("botModalPreviousOverflow"), "El modal de Bixie Bots debe gestionar su estado accesible y restaurar el scroll.");
assert.ok(botsPage.includes("const video=/\\.(mp4|webm|mov|m4v)$/i"), "El modal de bots debe reconocer las extensiones de vídeo de los banners.");
console.log("Dashboard, OAuth guild discovery, seasonal theme and diary removal checks passed for Bixie " + pkg.version);

const publicHtmlPages = fs.readdirSync("web/public").filter(name => name.endsWith(".html"));
for (const name of publicHtmlPages) {
  const html = fs.readFileSync("web/public/" + name, "utf8");
  assert.ok(html.includes("/site-minimal.css?v=0.51.0") || html.includes("/site-minimal.css?v=0.52.0"), "La página pública " + name + " debe cargar el estilo minimalista global.");
}
