// ─────────────────────────────────────────────────────────────
// MOLLY · CATÁLOGO DE COMANDOS
// Carga y valida las secciones JSON al iniciar el proceso.
// ─────────────────────────────────────────────────────────────

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const COMMANDS_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(COMMANDS_DIR, "..");

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

const manifest = readJson(path.join(COMMANDS_DIR, "manifest.json"));
if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.sections)) {
  throw new Error("[MOLLY][COMMANDS] commands/manifest.json no tiene un esquema compatible.");
}

export const COMMAND_SECTIONS = Object.freeze(manifest.sections.map(entry => {
  const filePath = path.join(COMMANDS_DIR, "sections", entry.file);
  if (!fs.existsSync(filePath)) {
    throw new Error("[MOLLY][COMMANDS] Falta el archivo de sección: " + entry.file);
  }
  const section = readJson(filePath);
  if (section.schemaVersion !== 1 || section.id !== entry.id) {
    throw new Error("[MOLLY][COMMANDS] La sección " + entry.id + " no coincide con su manifiesto.");
  }
  if (!section.commands || !Array.isArray(section.commands.dashboardRoutes) ||
      !Array.isArray(section.commands.standalone) || !Array.isArray(section.commands.personalModules) ||
      !Array.isArray(section.controllers)) {
    throw new Error("[MOLLY][COMMANDS] Estructura incompleta en " + entry.file);
  }
  for (const controller of section.controllers) {
    const controllerPath = path.resolve(PROJECT_ROOT, controller);
    if (!controllerPath.startsWith(PROJECT_ROOT + path.sep) || !fs.existsSync(controllerPath)) {
      throw new Error("[MOLLY][COMMANDS] Controlador no encontrado para " + entry.id + ": " + controller);
    }
  }
  return Object.freeze(section);
}));

function makeUniqueSet(values, label) {
  const clean = values.map(value => String(value || "").trim().toLowerCase());
  if (clean.some(value => !value)) throw new Error("[MOLLY][COMMANDS] Hay un nombre vacío en " + label + ".");
  const duplicates = clean.filter((value,index) => clean.indexOf(value) !== index);
  if (duplicates.length) throw new Error("[MOLLY][COMMANDS] Nombres duplicados en " + label + ": " + [...new Set(duplicates)].join(", "));
  return new Set(clean);
}

export const DASHBOARD_ROUTED_COMMANDS = makeUniqueSet(
  COMMAND_SECTIONS.flatMap(section => section.commands.dashboardRoutes),
  "dashboardRoutes"
);

export const CORE_STANDALONE_COMMAND_NAMES = makeUniqueSet(
  COMMAND_SECTIONS.flatMap(section => section.commands.standalone),
  "standalone"
);

export const PERSONAL_COMMAND_MODULES = Object.freeze(
  [...new Set(COMMAND_SECTIONS.flatMap(section => section.commands.personalModules))]
);
