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
 * Resolve the actual name behind a role-formatted nickname.
 * If the member has no server nickname, keep using their latest Discord
 * global display name/username rather than the value captured when the rule
 * was first applied. A manually changed server nickname remains authoritative.
 */
export function resolveRoleNicknameBaseName({ currentNickname, displayName, globalName, username, saved } = {}) {
  const nickname = currentNickname == null || String(currentNickname) === "" ? null : String(currentNickname);
  const accountName = String(globalName || username || displayName || "Usuario");

  if (saved) {
    const manuallyChanged = String(nickname ?? "") !== String(saved.lastAppliedNickname ?? "");
    if (manuallyChanged) {
      return {
        baseNickname: nickname,
        baseName: nickname || accountName,
        baseNameType: nickname ? "guild" : "user",
        manualChange: true
      };
    }

    const baseNickname = saved.baseNickname ?? null;
    const baseNameType = saved.baseNameType || (baseNickname ? "guild" : "user");
    if (baseNameType === "guild" || baseNickname) {
      return {
        baseNickname,
        baseName: String(saved.baseName || displayName || accountName),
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

  return {
    baseNickname: nickname,
    baseName: nickname || accountName,
    baseNameType: nickname ? "guild" : "user",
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
