const MIME_BY_FORMAT = Object.freeze({
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif"
});

function detectImageFormat(bytes) {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes.length >= 6 && ["GIF87a", "GIF89a"].includes(bytes.subarray(0, 6).toString("ascii"))) return "gif";
  if (bytes.length >= 12 && bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP") return "webp";
  if (bytes.length >= 12 && bytes.subarray(4, 8).toString("ascii") === "ftyp" && ["avif", "avis"].includes(bytes.subarray(8, 12).toString("ascii"))) return "avif";
  return null;
}

/**
 * Return an explicit Discord image data URI.
 *
 * discord.js 14's resolveImage() labels raw Buffer values as image/jpg.
 * Passing a data URI prevents that default MIME type from replacing the
 * real file type, which is required for GIF uploads to become animated emojis.
 */
export function toDiscordEmojiImageData(asset) {
  const bytes = Buffer.isBuffer(asset) ? asset : asset?.bytes;
  if (!Buffer.isBuffer(bytes) || bytes.length === 0) {
    throw new TypeError("El archivo del emoji debe ser un Buffer no vacío.");
  }

  const detected = detectImageFormat(bytes);
  if (!detected) throw new Error("No pude identificar el formato real del archivo del emoji.");

  const declared = String(asset?.format || "").toLowerCase();
  const normalizedDeclared = declared === "jpeg" ? "jpg" : declared;
  if (normalizedDeclared && normalizedDeclared !== detected) {
    throw new Error("El formato declarado del emoji no coincide con su contenido.");
  }

  const mime = MIME_BY_FORMAT[detected];
  return "data:" + mime + ";base64," + bytes.toString("base64");
}
