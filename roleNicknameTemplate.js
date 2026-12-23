const CUSTOM_EMOJI_MARKUP = /<a?:[A-Za-z0-9_]{2,32}:\d{1,20}>?/i;
const CUSTOM_EMOJI_CDN = /(?:cdn\.discordapp\.com\/emojis\/\d{1,20}\.(?:png|gif|webp|avif)|images-ext-\d+\.discordapp\.net[^\s<>]*?\/https\/cdn\.discordapp\.com\/emojis\/\d{1,20}\.(?:png|gif|webp|avif))/i;

/**
 * Discord nickname fields are plain text: custom emoji markup and image URLs
 * are not rendered there. Detect them before saving so they are not truncated
 * into broken fragments such as "<:emoji:123...>".
 */
export function inspectRoleNicknameTemplate(value) {
  const text = String(value ?? "");
  if (CUSTOM_EMOJI_MARKUP.test(text)) {
    return { valid: false, reason: "custom-emoji-markup" };
  }

  const urls = text.match(/https?:\/\/[^\s<>]+/gi) || [];
  for (const url of urls) {
    let decoded = url;
    try { decoded = decodeURIComponent(url); } catch {}
    if (CUSTOM_EMOJI_CDN.test(url) || CUSTOM_EMOJI_CDN.test(decoded)) {
      return { valid: false, reason: "custom-emoji-link" };
    }
    return { valid: false, reason: "link" };
  }

  return { valid: true, value: text };
}

/**
 * Resolve {user} using the identity visible in this guild.
 *
 * A pre-existing server nickname/display name wins over the global account
 * name. Once Bixie has formatted a nickname, the saved unformatted base is
 * used instead of the generated displayName. Global names are only a fallback
 * when the member did not have a separate guild name before formatting.
 */
export function resolveRoleNicknameBaseName({ currentNickname, displayName, globalName, username, saved, preferDisplayName = false } = {}) {
  const nickname = currentNickname == null || String(currentNickname) === "" ? null : String(currentNickname);
  const serverDisplayName = String(displayName || "");
  const accountName = String(globalName || username || serverDisplayName || "Usuario");
  const separateGuildDisplayName = !nickname && serverDisplayName && serverDisplayName !== accountName
    ? serverDisplayName
    : "";

  if (saved) {
    const manuallyChanged = String(nickname ?? "") !== String(saved.lastAppliedNickname ?? "");

    // Some Discord server-profile edits arrive as a displayName change even
    // while the nickname field still contains the value Bixie last applied.
    // Prefer that new guild-scoped value only when the account identity itself
    // did not change, and never mistake a late Bixie echo for a manual edit.
    const displayNameWasManuallyChanged = Boolean(
      preferDisplayName &&
      serverDisplayName &&
      serverDisplayName !== String(saved.lastAppliedNickname ?? "")
    );
    if (displayNameWasManuallyChanged) {
      return {
        baseNickname: saved.baseNickname ?? null,
        baseName: serverDisplayName,
        baseNameType: "guild",
        manualChange: true
      };
    }

    if (manuallyChanged) {
      const guildBase = nickname || separateGuildDisplayName;
      return {
        baseNickname: nickname,
        baseName: guildBase || accountName,
        baseNameType: guildBase ? "guild" : "user",
        manualChange: true
      };
    }

    const baseNickname = saved.baseNickname ?? null;
    const baseNameType = saved.baseNameType || (baseNickname ? "guild" : "user");
    if (baseNameType === "guild" || baseNickname) {
      return {
        baseNickname,
        baseName: String(saved.baseName || baseNickname || separateGuildDisplayName || accountName),
        baseNameType: "guild",
        manualChange: false
      };
    }

    return {
      baseNickname: null,
      baseName: accountName,
      baseNameType: "user",
      manualChange: false
    };
  }

  const guildBase = nickname || separateGuildDisplayName;
  return {
    baseNickname: nickname,
    baseName: guildBase || serverDisplayName || accountName,
    baseNameType: guildBase ? "guild" : "user",
    manualChange: false
  };
}

export function roleNicknameTemplateError(reason) {
  if (reason === "custom-emoji-markup" || reason === "custom-emoji-link") {
    return "Discord no representa emojis personalizados dentro de apodos. La sintaxis <:nombre:id> y los enlaces CDN se muestran como texto y pueden quedar cortados al límite de 32 caracteres. Usa un emoji Unicode (por ejemplo, ✨ o 🐾). No se guardó el cambio.";
  }
  if (reason === "link") {
    return "Discord no convierte enlaces en imágenes dentro de los apodos; se mostrarían como texto. Usa un emoji Unicode o texto normal. No se guardó el cambio.";
  }
  return "El formato contiene un valor no compatible con los apodos de Discord. No se guardó el cambio.";
}
