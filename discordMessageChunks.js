export const DISCORD_MESSAGE_CONTENT_LIMIT = 1900;
export const MAX_CONFIGURED_EVENT_MESSAGE_LENGTH = 12000;

/**
 * Splits long Discord message content without dropping any characters.
 * Paragraph and line boundaries are preferred, then ordinary spaces.
 */
export function splitDiscordMessageContent(content, maxLength = DISCORD_MESSAGE_CONTENT_LIMIT) {
  const source = String(content ?? "");
  const limit = Math.max(1, Math.min(2000, Math.floor(Number(maxLength) || DISCORD_MESSAGE_CONTENT_LIMIT)));
  if (!source) return [];

  const chunks = [];
  let remaining = source;
  while (remaining.length > limit) {
    const window = remaining.slice(0, limit + 1);
    const paragraph = window.lastIndexOf("\n\n");
    const newline = window.lastIndexOf("\n");
    const space = window.lastIndexOf(" ");
    let cut = paragraph >= Math.floor(limit * 0.35)
      ? paragraph + 2
      : newline >= Math.floor(limit * 0.35)
        ? newline + 1
        : space >= Math.floor(limit * 0.35)
          ? space + 1
          : limit;

    // Never split a UTF-16 surrogate pair in the middle.
    if (cut > 0 && cut < remaining.length) {
      const previous = remaining.charCodeAt(cut - 1);
      const next = remaining.charCodeAt(cut);
      if (previous >= 0xD800 && previous <= 0xDBFF && next >= 0xDC00 && next <= 0xDFFF) cut -= 1;
    }
    if (cut <= 0) cut = limit;
    chunks.push(remaining.slice(0, cut));
    remaining = remaining.slice(cut);
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}

/**
 * Sends a long message as ordered Discord messages.
 * Embeds, components and files are attached only to the first part.
 */
export async function sendDiscordMessageChunks(destination, content, options = {}) {
  if (!destination || typeof destination.send !== "function") {
    throw new TypeError("El destino no permite enviar mensajes de Discord.");
  }
  const parts = splitDiscordMessageContent(content);
  if (!parts.length) {
    return [await destination.send({ ...options, content: "" })];
  }

  const { embeds, components, files, stickers, ...shared } = options;
  const sent = [];
  for (let index = 0; index < parts.length; index++) {
    const payload = { ...shared, content: parts[index] };
    if (index === 0) {
      if (embeds?.length) payload.embeds = embeds;
      if (components?.length) payload.components = components;
      if (files?.length) payload.files = files;
      if (stickers?.length) payload.stickers = stickers;
    }
    sent.push(await destination.send(payload));
  }
  return sent;
}
