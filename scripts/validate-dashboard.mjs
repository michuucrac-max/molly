import fs from "node:fs";
import assert from "node:assert/strict";

const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const releases = JSON.parse(fs.readFileSync("release-notes.json", "utf8"));
const portal = fs.readFileSync("webPortal.js", "utf8");
const dashboard = fs.readFileSync("public/dashboard.html", "utf8");
const help = fs.readFileSync("public/help.html", "utf8");
const nav = fs.readFileSync("public/global-nav.js", "utf8");
const theme = fs.readFileSync("public/molly-minimal.css", "utf8");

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
assert.ok(nav.includes("/molly-minimal.css?v="), "La navegación global debe cargar el tema minimalista.");
assert.ok(nav.includes("/cosmic-sky.js?v="), "La navegación global debe cargar el cielo de constelaciones.");
assert.ok(theme.includes("#molly-cosmic-sky"), "El tema debe conservar la capa de constelaciones.");
assert.ok(help.includes('href="/dashboard"'), "La documentación debe enlazar a la ruta web existente.");
assert.ok(!help.includes('href="/panel"'), "La documentación no debe usar la antigua ruta /panel.");
console.log("Dashboard/portal checks passed for Molly " + pkg.version);
