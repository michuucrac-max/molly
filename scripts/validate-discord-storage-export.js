import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import {
  createHash,
  scryptSync,
  createDecipheriv
} from "node:crypto";
import { inflateRawSync } from "node:zlib";

const ROOT = process.cwd();
const EXPORT_PREFIX = "discord-storage-export-";

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

function safeRecordId(value) {
  return String(value)
    .normalize("NFKD")
    .replace(/[\\u0300-\\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90) || "record";
}

function safeRelativePath(value) {
  if (typeof value !== "string" || !value || path.isAbsolute(value)) return false;
  const normalized = value.split("/").join(path.sep);
  const resolved = path.resolve(ROOT, normalized);
  return resolved.startsWith(ROOT + path.sep);
}

async function exists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function findLatestExport() {
  const base = path.join(ROOT, ".molly-data");
  const entries = await fs.readdir(base, { withFileTypes: true });
  const candidates = entries
    .filter(entry => entry.isDirectory() && entry.name.startsWith(EXPORT_PREFIX))
    .map(entry => entry.name)
    .sort()
    .reverse();
  if (!candidates.length) {
    throw new Error("No se encontró ninguna exportación. Ejecuta npm run storage:export primero.");
  }
  return path.join(base, candidates[0]);
}

function parsePart(content, fileLabel) {
  const separator = content.indexOf("\n\n");
  if (separator < 0) throw new Error("Cabecera BXF incompleta: " + fileLabel);
  const headerText = content.slice(0, separator);
  const body = content.slice(separator + 2).trim();
  const headers = {};
  for (const line of headerText.split("\n")) {
    if (line === "BXF:02") {
      headers.format = "BXF:02";
      continue;
    }
    const index = line.indexOf(":");
    if (index <= 0) throw new Error("Campo de cabecera inválido en " + fileLabel);
    const key = line.slice(0, index);
    const value = line.slice(index + 1);
    if (Object.prototype.hasOwnProperty.call(headers, key)) {
      throw new Error("Campo duplicado " + key + " en " + fileLabel);
    }
    headers[key] = value;
  }

  if (headers.format !== "BXF:02") throw new Error("Formato BXF no compatible en " + fileLabel);
  for (const required of ["TYPE", "RECORD", "SHA256", "PART", "ENCODING"]) {
    if (!headers[required]) throw new Error("Falta " + required + " en " + fileLabel);
  }
  const match = headers.PART.match(/^(\d+)\/(\d+)$/);
  if (!match) throw new Error("Numeración PART inválida en " + fileLabel);
  const part = Number(match[1]);
  const total = Number(match[2]);
  if (!Number.isSafeInteger(part) || !Number.isSafeInteger(total) || part < 1 || total < 1 || part > total) {
    throw new Error("Numeración PART fuera de rango en " + fileLabel);
  }
  if (!/^[a-f0-9]{64}$/.test(headers.SHA256)) throw new Error("SHA256 inválido en " + fileLabel);
  if (!body || !/^[A-Za-z0-9+/]*={0,2}$/.test(body)) throw new Error("Cuerpo Base64 inválido en " + fileLabel);
  return { headers, body, part, total, fileLabel, content };
}

function decryptPayload(buffer, headers, secret, recordLabel) {
  if (!secret || secret.length < 32) {
    throw new Error("El archivo " + recordLabel + " requiere BIXIE_STORAGE_SECRET (mínimo 32 caracteres). No se muestra ningún dato sensible.");
  }
  const salt = Buffer.from(headers.SALT || "", "base64");
  const nonce = Buffer.from(headers.NONCE || "", "base64");
  const tag = Buffer.from(headers.TAG || "", "base64");
  const aad = Buffer.from(headers.AAD || "", "base64");
  if (salt.length !== 16 || nonce.length !== 12 || tag.length !== 16 || !aad.length) {
    throw new Error("Metadatos criptográficos incompletos en " + recordLabel);
  }
  const key = scryptSync(secret, salt, 32);
  const decipher = createDecipheriv("aes-256-gcm", key, nonce);
  decipher.setAAD(aad);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(buffer), decipher.final()]);
}

function decodeRecord(parts, secret) {
  const ordered = [...parts].sort((a, b) => a.part - b.part);
  const first = ordered[0];
  if (ordered.length !== first.total) throw new Error("Faltan partes del registro " + first.headers.RECORD);
  for (let index = 0; index < ordered.length; index++) {
    const current = ordered[index];
    if (current.part !== index + 1 || current.total !== first.total) {
      throw new Error("Secuencia PART incompleta o inconsistente en " + first.headers.RECORD);
    }
    for (const key of ["TYPE", "RECORD", "SHA256", "ENCODING", "SALT", "NONCE", "TAG", "AAD", "CIPHER", "KDF"]) {
      if ((current.headers[key] || "") !== (first.headers[key] || "")) {
        throw new Error("Cabeceras inconsistentes entre partes de " + first.headers.RECORD);
      }
    }
  }

  const encoded = ordered.map(part => part.body).join("");
  let packed = Buffer.from(encoded, "base64");
  let plain;
  if (first.headers.TYPE === "ENCRYPTED") {
    if (first.headers.CIPHER !== "AES-256-GCM" || first.headers.KDF !== "scrypt" ||
        first.headers.ENCODING !== "DEFLATE+AES-256-GCM+BASE64") {
      throw new Error("Esquema de cifrado no compatible en " + first.headers.RECORD);
    }
    packed = decryptPayload(packed, first.headers, secret, first.headers.RECORD);
  } else if (first.headers.TYPE !== "OBFUSCATED" ||
             first.headers.ENCODING !== "DEFLATE+BASE64") {
    throw new Error("Tipo/codificación no compatible en " + first.headers.RECORD);
  }

  try {
    plain = inflateRawSync(packed);
  } catch {
    throw new Error("No se pudo descomprimir el registro " + first.headers.RECORD);
  }
  if (sha256(plain) !== first.headers.SHA256) {
    throw new Error("El hash del contenido reconstruido no coincide en " + first.headers.RECORD);
  }

  let parsed;
  try {
    parsed = JSON.parse(plain.toString("utf8"));
  } catch {
    throw new Error("El contenido reconstruido no es JSON válido en " + first.headers.RECORD);
  }
  if (parsed?.format !== "BXF" || parsed?.formatVersion !== 2) {
    throw new Error("El registro no declara BXF versión 2: " + first.headers.RECORD);
  }
  return { parsed, sha256: first.headers.SHA256, parts: ordered.length, encrypted: first.headers.TYPE === "ENCRYPTED" };
}

async function readBxfGroup(filePaths, secret, label) {
  const parts = [];
  for (const filePath of filePaths) {
    const content = await fs.readFile(filePath, "utf8");
    parts.push(parsePart(content, path.relative(ROOT, filePath)));
  }
  const result = decodeRecord(parts, secret);
  return { ...result, label };
}

async function listBxfFiles(directory) {
  const output = [];
  async function walk(current) {
    const entries = await fs.readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      const target = path.join(current, entry.name);
      if (entry.isDirectory()) await walk(target);
      else if (entry.isFile() && entry.name.endsWith(".txt") && entry.name !== "EXPORT-SUMMARY.txt") output.push(target);
    }
  }
  await walk(directory);
  return output;
}

async function main() {
  const requested = process.argv[2];
  const exportDir = requested
    ? path.resolve(ROOT, requested)
    : await findLatestExport();
  const globalDir = path.join(exportDir, "global-storage");
  const manifestPath = path.join(globalDir, "manifest.txt");
  if (!(await exists(manifestPath))) throw new Error("No se encontró global-storage/manifest.txt.");

  const secret = process.env.BIXIE_STORAGE_SECRET || "";
  const manifestResult = await readBxfGroup([manifestPath], secret, "manifest");
  const manifest = manifestResult.parsed;
  if (manifest.format !== "BXF" || manifest.formatVersion !== 2 || !Array.isArray(manifest.files)) {
    throw new Error("El manifiesto no tiene la estructura BXF:02 esperada.");
  }

  const expectedFiles = manifest.files;
  if (manifest.totals?.outputParts !== expectedFiles.length) {
    throw new Error("El total de partes del manifiesto no coincide con su lista de archivos.");
  }

  const listedPaths = new Set();
  const grouped = new Map();
  for (const item of expectedFiles) {
    if (!safeRelativePath(item.path)) throw new Error("Ruta insegura en manifiesto.");
    if (listedPaths.has(item.path)) throw new Error("Ruta duplicada en manifiesto: " + item.path);
    listedPaths.add(item.path);

    const absolute = path.resolve(ROOT, item.path);
    if (!absolute.startsWith(exportDir + path.sep)) throw new Error("Archivo fuera de la carpeta de exportación.");
    const content = await fs.readFile(absolute, "utf8").catch(() => null);
    if (content === null) throw new Error("Falta una parte exportada: " + item.path);
    const bytes = Buffer.byteLength(content, "utf8");
    if (bytes !== item.bytes) throw new Error("Tamaño incorrecto en " + item.path);
    if (sha256(content) !== item.sha256) throw new Error("Hash de parte incorrecto en " + item.path);

    const parsed = parsePart(content, item.path);
    if (parsed.part !== item.part || parsed.total !== item.totalParts) {
      throw new Error("Índice de parte no coincide con el manifiesto: " + item.path);
    }
    const key = parsed.headers.RECORD;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push({ ...parsed, absolute });
  }

  const actualFiles = await listBxfFiles(exportDir);
  const actualRelative = new Set(actualFiles.map(file => path.relative(ROOT, file).split(path.sep).join("/")));
  for (const item of listedPaths) {
    if (!actualRelative.has(item)) throw new Error("Una parte listada no está dentro de la exportación: " + item);
  }
  for (const item of actualRelative) {
    if (!listedPaths.has(item) && !item.endsWith("/global-storage/manifest.txt")) {
      throw new Error("Hay un archivo BXF no registrado en el manifiesto: " + item);
    }
  }

  let decodedRecords = 0;
  let encryptedRecords = 0;
  const decodedByRecord = new Map();
  for (const [recordId, parts] of grouped) {
    const result = decodeRecord(parts, secret);
    decodedByRecord.set(recordId, result.parsed);
    decodedRecords++;
    if (result.encrypted) encryptedRecords++;
  }

  const documentKeys = new Set((manifest.documents || []).map(item => item.key));
  const archivedDocumentKeys = new Set();
  for (const [recordId, parsed] of decodedByRecord) {
    if (parsed.recordType === "source-document") archivedDocumentKeys.add(parsed.storeKey);
  }
  for (const key of documentKeys) {
    if (!archivedDocumentKeys.has(key)) throw new Error("No se encontró el documento original archivado: " + key);
  }
  if (archivedDocumentKeys.size !== documentKeys.size) {
    throw new Error("La cantidad de documentos originales no coincide con el manifiesto.");
  }
  for (const document of manifest.documents || []) {
    const recordId = safeRecordId("document:" + document.key);
    const record = decodedByRecord.get(recordId);
    if (!record) throw new Error("Falta el archivo original de " + document.key);
    const encrypted = grouped.get(recordId)?.[0]?.headers.TYPE === "ENCRYPTED";
    if (encrypted !== (document.sensitive === true)) {
      throw new Error("El estado de cifrado del documento no coincide con el manifiesto: " + document.key);
    }
  }

  const userIds = new Set((manifest.users || []).map(item => item.id));
  const serverIds = new Set((manifest.servers || []).map(item => item.id));
  const archivedUsers = new Set();
  const archivedServers = new Set();
  for (const parsed of decodedByRecord.values()) {
    if (parsed.recordType === "user") archivedUsers.add(parsed.userId);
    if (parsed.recordType === "server") archivedServers.add(parsed.serverId);
  }
  if (userIds.size !== archivedUsers.size || [...userIds].some(id => !archivedUsers.has(id))) {
    throw new Error("Los archivos de usuario no coinciden con el manifiesto.");
  }
  if (serverIds.size !== archivedServers.size || [...serverIds].some(id => !archivedServers.has(id))) {
    throw new Error("Los archivos de servidor no coinciden con el manifiesto.");
  }

  const encryptedUserFiles = [...decodedByRecord.values()].filter(item => item.recordType === "user" &&
    grouped.get(safeRecordId("user:" + item.userId))?.[0]?.headers.TYPE === "ENCRYPTED").length;
  const expectedEncryptedUsers = (manifest.users || []).filter(item => item.encrypted).length;
  if (encryptedUserFiles !== expectedEncryptedUsers) {
    throw new Error("La cantidad de archivos de usuario cifrados no coincide con el manifiesto.");
  }

  const summary = {
    exportDirectory: path.relative(ROOT, exportDir).split(path.sep).join("/"),
    manifestParts: manifestResult.parts,
    listedParts: expectedFiles.length,
    decodedRecords,
    sourceDocuments: archivedDocumentKeys.size,
    users: archivedUsers.size,
    servers: archivedServers.size,
    encryptedRecords,
    encryptedUserFiles,
    localSnapshots: (manifest.localSnapshots || []).length,
    integrity: "OK",
    databaseModified: false,
    discordUploadPerformed: false
  };
  console.log("[BIXIE][STORAGE-VALIDATE] Validación completada:");
  console.log(JSON.stringify(summary, null, 2));
  console.log("[BIXIE][STORAGE-VALIDATE] No se modificó PostgreSQL ni se realizó ninguna subida a Discord.");
}

main().catch(error => {
  console.error("[BIXIE][STORAGE-VALIDATE] " + error.message);
  process.exitCode = 1;
});
