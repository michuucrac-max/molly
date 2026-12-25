import { EmbedBuilder } from "discord.js";
import { getBixieSystemEmoji, resolveBixieEmojiText } from "./emojiLibrary.js";

export const BIXIE_COLORS = Object.freeze({
  brand: 0x8962D4,
  loading: 0xA58BE8,
  success: 0x69C6A2,
  warning: 0xE9BD68,
  error: 0xE47F99,
  info: 0x7FA9EA
});

const FOOTER_EMOJI_KEYS = Object.freeze({
  loading: "loading", success: "success", warning: "warning", error: "error",
  info: "info", security: "security", moderation: "moderation", tools: "tools",
  economy: "economy", community: "community", tickets: "tickets", support: "support",
  experience: "experience", roles: "roles", social: "social", profile: "profile",
  avatar: "avatar", race: "collectibles", collectibles: "collectibles", media: "media",
  birthday: "birthday", general: "general"
});
const CUSTOM_EMOJI_TAG = /<(a?):([a-z0-9_]{2,32}):(\d{17,20})>/i;
const CUSTOM_EMOJI_TAG_GLOBAL = /<a?:[a-z0-9_]{2,32}:\d{17,20}>/gi;

/**
 * Discord does not render custom emoji markup reliably in embed footers.
 * Use the same emoji as the footer's image icon and keep only readable text.
 */
export function buildBixieFooterPayload(value, emojiKey = "general") {
  const source = String(value ?? "").trim();
  const safeKey = String(emojiKey || "general").toLowerCase().replace(/[^a-z0-9_]/g, "_");
  const hasEmoji = /\{emoji:[a-z0-9_]{2,32}\}|<a?:[a-z0-9_]{2,32}:\d{17,20}>|\p{Extended_Pictographic}/u.test(source);
  const prepared = source && !hasEmoji ? `{emoji:${safeKey}} ${source}` : (source || `{emoji:${safeKey}} Bixie`);
  const resolved = resolveBixieEmojiText(prepared);
  const match = resolved.match(CUSTOM_EMOJI_TAG);
  if (!match) return { text: resolved.slice(0, 2048) || "Bixie" };

  const [, animation, , emojiId] = match;
  const extension = animation === "a" ? "gif" : "png";
  const iconURL = `https://cdn.discordapp.com/emojis/${emojiId}.${extension}?size=64&quality=lossless`;
  const text = resolved.replace(CUSTOM_EMOJI_TAG_GLOBAL, " ")
    .replace(/^[\s·•|—–:]+/, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
  return { text: (text || "Bixie").slice(0, 2048), iconURL };
}

export function setBixieFooter(embed, value, emojiKey = "general") {
  if (!embed || typeof embed.setFooter !== "function") return embed;
  embed.setFooter(buildBixieFooterPayload(value, emojiKey));
  return embed;
}

const PROCESS_LABELS = Object.freeze({
  "verification setup": "Preparando la verificación",
  "verification disable": "Actualizando la verificación",
  "verification status": "Consultando la verificación",
  "verification": "Revisando la verificación",
  "mod": "Preparando la moderación",
  "voice": "Preparando la conexión de voz",
  "birthday": "Preparando los cumpleaños",
  "giveaway": "Preparando el sorteo",
  "avatar": "Preparando tu avatar",
  "profile": "Abriendo tu perfil",
  "rank": "Consultando tu rango",
  "leaderboard": "Preparando la clasificación",
  "social": "Abriendo el espacio social",
  "experience": "Preparando la experiencia",
  "prefix": "Actualizando el prefijo",
  "automod": "Revisando la protección automática",
  "mod purge": "Ordenando el canal",
  "mod purgeall": "Ordenando el canal",
  "embed": "Abriendo tu editor de mensajes",
  "dashboard": "Abriendo tu panel",
  "economy": "Preparando la economía",
  "tts": "Preparando el lector de voz",
  "tickets": "Preparando el espacio de soporte",
  "race": "Consultando tus razas",
  "roles": "Actualizando los roles",
  "community": "Preparando las herramientas de comunidad",
  "security": "Revisando la seguridad del servidor",
  "server": "Consultando la información del servidor",
  "register": "Añadiendo tu servidor"
});

function getInteractionPath(interaction) {
  if (interaction?.isChatInputCommand?.()) {
    const parts = [String(interaction.commandName || "").toLowerCase()];
    try {
      const group = interaction.options?.getSubcommandGroup?.(false);
      const subcommand = interaction.options?.getSubcommand?.(false);
      if (group) parts.push(String(group).toLowerCase());
      if (subcommand) parts.push(String(subcommand).toLowerCase());
    } catch {}
    return parts.join(" ");
  }
  return String(interaction?.customId || "").toLowerCase();
}

function getProcessTitle(interaction) {
  const path = getInteractionPath(interaction);
  if (path.startsWith("molly_verify_")) return "Preparando tu verificación";
  if (path.startsWith("molly_dash_") || path.startsWith("molly_dashboard_")) return "Actualizando tu panel";
  if (path.startsWith("molly:embed:")) return "Actualizando tu embed";
  if (PROCESS_LABELS[path]) return PROCESS_LABELS[path];
  const root = path.split(" ")[0];
  return PROCESS_LABELS[root] || "Bixie está en ello";
}

/** Creates a friendly, consistent embed for Bixie's own messages. */
export function buildBixieEmbed({
  title = "",
  description = "",
  color = BIXIE_COLORS.brand,
  category = "general",
  footer = "Bixie · Hecho con cariño",
  fields = [],
  thumbnail = null,
  image = null
} = {}) {
  const embed = new EmbedBuilder().setColor(color);
  const emojiKey = FOOTER_EMOJI_KEYS[String(category || "general").toLowerCase()] || "general";
  const resolvedTitle = resolveBixieEmojiText(String(title || ""));
  const resolvedDescription = resolveBixieEmojiText(String(description || ""));
  const titleStartsWithEmoji = /^(?:\s*<a?:[a-z0-9_]{2,32}:\d{17,20}>|\s*\p{Extended_Pictographic})/u.test(resolvedTitle);
  if (resolvedTitle) embed.setTitle(titleStartsWithEmoji ? resolvedTitle : getBixieSystemEmoji(emojiKey, "✨") + " " + resolvedTitle);
  if (resolvedDescription) embed.setDescription(resolvedDescription);
  if (Array.isArray(fields) && fields.length) {
    embed.addFields(fields.map(field => ({
      ...field,
      name: resolveBixieEmojiText(String(field.name || "")),
      value: resolveBixieEmojiText(String(field.value || ""))
    })));
  }
  if (thumbnail) embed.setThumbnail(thumbnail);
  if (image) embed.setImage(image);
  if (footer) setBixieFooter(embed, footer, emojiKey);
  return embed;
}

/** Shows real stages without inventing percentages or pretending work is complete. */
export function buildBixieProgressEmbed({
  title = "Bixie está en ello",
  description = "Estoy haciendo unas comprobaciones para que todo salga bien.",
  steps = [],
  currentStep = 0,
  color = BIXIE_COLORS.loading,
  footer = "Puedes dejar que Bixie termine; no hace falta repetir el comando."
} = {}) {
  const lines = steps.slice(0, 6).map((rawStep, index) => {
    const step = typeof rawStep === "string" ? { label: rawStep } : rawStep || {};
    const status = step.status || (index < currentStep ? "done" : index === currentStep ? "active" : "pending");
    const icon = status === "done"
      ? getBixieSystemEmoji("success", "✅")
      : status === "active"
        ? getBixieSystemEmoji("loading", "⏳")
        : getBixieSystemEmoji("general", "▫️");
    const suffix = status === "active" ? " · ahora" : "";
    return icon + " **" + String(step.label || "Preparando").slice(0, 100) + "**" + suffix;
  });
  const body = [description, lines.length ? lines.join("\n") : ""].filter(Boolean).join("\n\n");
  return buildBixieEmbed({
    title: getBixieSystemEmoji("loading", "⏳") + " " + title,
    description: body,
    color,
    category: "loading",
    footer
  });
}

/** Initial feedback shown whenever a command defers its Discord interaction. */
export function buildBixieLoadingEmbed(interaction) {
  const title = getProcessTitle(interaction);
  return buildBixieEmbed({
    title: getBixieSystemEmoji("loading", "⏳") + " " + title,
    description:
      getBixieSystemEmoji("general", "✨") +
      " Ya recibí tu solicitud. Estoy preparando lo necesario y comprobando que todo esté en orden.\n\n" +
      "En cuanto termine, te dejaré el resultado aquí mismo.",
    color: BIXIE_COLORS.loading,
    category: "loading",
    footer: "Un momentito · No necesitas repetir el comando"
  });
}

/**
 * Adds a friendly loading card after deferReply. The handler's own editReply
 * replaces it with the real result (or with a more detailed progress view).
 */
export function installBixieDeferredReplyFeedback(interaction) {
  if (!interaction || typeof interaction.deferReply !== "function" ||
      typeof interaction.editReply !== "function" || interaction.__bixieLoadingFeedbackInstalled) {
    return false;
  }

  const originalDeferReply = interaction.deferReply.bind(interaction);
  const originalEditReply = interaction.editReply.bind(interaction);
  const clearObsoleteLoadingEmbed = payload => {
    if (typeof payload === "string") return { content: payload, embeds: [] };
    if (payload && typeof payload === "object" &&
        Object.prototype.hasOwnProperty.call(payload, "content") &&
        !Object.prototype.hasOwnProperty.call(payload, "embeds")) {
      return { ...payload, embeds: [] };
    }
    return payload;
  };
  try {
    Object.defineProperty(interaction, "__bixieLoadingFeedbackInstalled", {
      value: true,
      configurable: false,
      enumerable: false
    });
    Object.defineProperty(interaction, "__bixieLoadingFeedbackShown", {
      value: false,
      writable: true,
      configurable: false,
      enumerable: false
    });
    interaction.editReply = async payload => originalEditReply(clearObsoleteLoadingEmbed(payload));
    interaction.deferReply = async (...args) => {
      const result = await originalDeferReply(...args);
      try {
        await originalEditReply({
          embeds: [buildBixieLoadingEmbed(interaction)],
          allowedMentions: { parse: [] }
        });
        interaction.__bixieLoadingFeedbackShown = true;
      } catch {}
      return result;
    };
    return true;
  } catch {
    return false;
  }
}
