import fs from "node:fs";
import assert from "node:assert/strict";

const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const releases = JSON.parse(fs.readFileSync("release-notes.json", "utf8"));
const portal = fs.readFileSync("web/portal.js", "utf8");
const dashboard = fs.readFileSync("web/public/dashboard.html", "utf8");
const help = fs.readFileSync("web/public/help.html", "utf8");
const nav = fs.readFileSync("web/public/global-nav.js", "utf8");
const home = fs.readFileSync("web/public/index.html", "utf8");
const seasonalCss = fs.readFileSync("web/public/seasonal.css", "utf8");
const seasonalJs = fs.readFileSync("web/public/seasonal.js", "utf8");
const serversPage = fs.readFileSync("web/public/servers.html", "utf8");
assert.ok(portal.includes("WEB_PUBLIC_DIR"), "El servidor debe servir los recursos desde web/public.");
assert.ok(!fs.existsSync("public"), "La carpeta public/ antigua no debe permanecer en la raíz.");

assert.ok(releases[pkg.version], "La versión del paquete debe tener una entrada de novedades.");
for (const suffix of ["overview","moderation","settings","embeds","tickets","community","entertainment","verification","honeypot","activity-roles","roles","channels","autoreactions","alliances","forms"]) {
  assert.ok(portal.includes("/api/dashboard/:guildId/" + suffix), "Falta la ruta web de dashboard: " + suffix);
}
for (const name of ["community/test","verification/publish","moderation/actions","embeds/:embedId/send"]) {
  assert.ok(portal.includes("/api/dashboard/:guildId/" + name), "Falta la acción web: " + name);
}
assert.ok(dashboard.includes('headers["x-csrf-token"]'), "El cliente web debe enviar el token CSRF.");
assert.ok(dashboard.includes("d.error||friendly"), "La interfaz debe conservar el error devuelto por la API.");
assert.ok(portal.includes("guild.members.fetch({ user: userId, force: true })"), "El acceso del dashboard debe revalidar el miembro.");
assert.ok(portal.includes('scope: "identify guilds guilds.join"'), "OAuth debe permitir consultar los servidores del usuario.");
assert.ok(portal.includes("guilds: guilds.map(g =>"), "La sesión debe conservar todos los servidores del usuario.");
assert.ok(portal.includes("userCanInviteGuild(item)"), "La API debe distinguir permisos para invitar bots.");
assert.ok(portal.includes("canManage,") && portal.includes("canInvite,"), "La API debe exponer ambos estados de permiso.");
assert.ok(portal.includes('["servers","bots","dashboard"].includes(requestedNext)'), "OAuth debe permitir volver al dashboard.");
for (const id of ["guilds-installed","guilds-missing","guilds-restricted","guild-search","guild-filter","guild-sort"]) assert.ok(dashboard.includes(id), "Falta control del selector: "+id);
assert.ok(dashboard.includes("Actualizar lista desde Discord"), "El usuario debe poder renovar los permisos de Discord.");
assert.ok(dashboard.includes("dashboard-tool-search") && dashboard.includes("recent-dashboard-tools"), "Falta el buscador global o accesos recientes.");
assert.ok(dashboard.includes("molly_recent_guilds_v1"), "El selector debe recordar los servidores recientes.");
assert.ok(dashboard.includes('group.key==="restricted"?group.items.filter(g=>!g.installed):group.items'), "El filtro «Sin Molly» no debe mezclar servidores donde el bot ya está instalado.");
assert.ok(help.includes('href="/dashboard"'), "La documentación debe enlazar a la ruta web existente.");
assert.ok(!help.includes('href="/panel"'), "La documentación no debe usar la antigua ruta /panel.");
assert.ok(seasonalCss.includes("--molly-season-image"), "Debe existir la imagen de fondo estacional.");
assert.ok(seasonalCss.includes("#molly-season-particles"), "Debe existir el contenedor de partículas estacionales.");
for (const season of ["winter","spring","summer","autumn"]) assert.ok(seasonalJs.includes(season), "Falta la estación "+season+".");
assert.ok(home.includes('rel="stylesheet" href="/seasonal.css'), "La portada debe conservar el fondo estacional.");
assert.ok(home.includes('src="/seasonal.js'), "La portada debe conservar las partículas.");
assert.ok(!nav.includes("molly-minimal.css") && !nav.includes("cosmic-sky.js"), "La navegación no debe imponer el tema cósmico minimalista.");
assert.ok(!nav.includes("recordDiarySecretClick") && !nav.includes("molly_diary"), "La navegación no debe conservar los secretos del diario.");
assert.ok(!home.includes("molly-diary") && !home.includes("mollyDiary") && !home.includes("mollyMemoryFragments"), "La portada no debe incluir el diario ni sus fragmentos.");
assert.ok(serversPage.includes("guild.installed&&guild.canManage"), "El directorio público debe registrar solo servidores administrables con Molly instalada.");
console.log("Dashboard, OAuth guild discovery, seasonal theme and diary removal checks passed for Molly " + pkg.version);
