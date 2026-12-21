import fs from "node:fs";
import assert from "node:assert/strict";
import {
  COMMAND_SECTIONS,
  DASHBOARD_ROUTED_COMMANDS,
  CORE_STANDALONE_COMMAND_NAMES,
  PERSONAL_COMMAND_MODULES
} from "../commands/registry.js";

const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const requiredSections = ["community","security","roles","xp","tickets","server","tools","economy","social","personal"];
assert.deepEqual(COMMAND_SECTIONS.map(section => section.id), requiredSections, "El manifiesto debe conservar el orden de secciones definido.");
assert.ok(DASHBOARD_ROUTED_COMMANDS.has("dashboard") && DASHBOARD_ROUTED_COMMANDS.has("security"), "El catálogo debe incluir las rutas base del dashboard.");
assert.ok(DASHBOARD_ROUTED_COMMANDS.has("community") && DASHBOARD_ROUTED_COMMANDS.has("economy-dashboard"), "El catálogo debe incluir las categorías principales.");
for (const command of ["setwelcome","setbye","setboost"]) {
  assert.ok(DASHBOARD_ROUTED_COMMANDS.has(command), "Debe existir una ruta de dashboard para /" + command + ".");
  assert.ok(CORE_STANDALONE_COMMAND_NAMES.has(command), "Debe existir el comando independiente /" + command + ".");
}
for (const command of ["help","embed","roles","report","rankup","work","shop","avatar","setwelcome","setbye","setboost","community","giveaway","automessage","verification","security-config","tag-role","experience","tickets","server","bump-reminder","botprofile","tools","prefix","autoreact","economy-dashboard","auction","house","birthday"]) {
  assert.ok(CORE_STANDALONE_COMMAND_NAMES.has(command), "Debe conservarse el comando directo " + command);
}
assert.ok(!CORE_STANDALONE_COMMAND_NAMES.has("set") && !DASHBOARD_ROUTED_COMMANDS.has("set"), "El comando retirado /set no debe figurar en los catálogos activos.");
assert.ok(CORE_STANDALONE_COMMAND_NAMES.has("birthday"), "Birthday must remain a standalone command.");
assert.ok(COMMAND_SECTIONS.find(section => section.id === "community")?.controllers.includes("birthdayFeatures.js"), "Birthday feature controller must be in the community manifest.");
assert.ok(PERSONAL_COMMAND_MODULES.includes("tts") && PERSONAL_COMMAND_MODULES.includes("interactions"), "Las funciones personales deben seguir registradas.");
for (const section of COMMAND_SECTIONS) {
  assert.ok(section.title && section.description, "Cada sección debe incluir información legible.");
  assert.ok(section.controllers.length > 0, "Cada sección debe tener al menos un controlador.");
  for (const controller of section.controllers) assert.ok(fs.existsSync(controller), "No existe el controlador " + controller);
}
assert.ok(fs.existsSync("web/portal.js") && fs.existsSync("web/public/index.html"), "El portal debe estar aislado dentro de web/.");
assert.ok(!fs.existsSync("webPortal.js") && !fs.existsSync("public"), "No deben quedar las ubicaciones antiguas del portal.");
assert.match(pkg.version, /^\d+\.\d+\.\d+$/, "La versión actual debe seguir el formato semántico de tres partes.");
const router = fs.readFileSync("index.js", "utf8");
assert.ok(router.includes("function resolveMollyPrefix(message)"), "Debe existir el resolver de prefijos de Molly.");
assert.ok(router.includes('raw.match(/^molly(?:\\s+|$)/i)'), "Debe aceptar «molly <comando>» con un límite de palabra.");
assert.ok(router.indexOf("const literal = raw.match") < router.indexOf("const configured = message.guild ? getGuildPrefix"), "El alias molly debe tener prioridad sobre los prefijos configurados que pueden solaparse.");
assert.ok(router.includes('"afk", "back", "backafk", "volver"'), "AFK y volver deben excluirse del botón automático Salir.");
assert.ok(router.includes('"interactions", "interaction", "interacciones"'), "Las estadísticas de interacción deben excluirse del botón automático Salir.");
console.log("Catálogo JSON, controladores de sección y aislamiento del portal web validados para Molly " + pkg.version);
