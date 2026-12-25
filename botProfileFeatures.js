import { BIXIE_COLORS } from "./bixiePresentation.js";
import fs from "node:fs";
import path from "node:path";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  ModalBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
  TextInputBuilder,
  TextInputStyle
} from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { resolveBixieEmojiText } from "./emojiLibrary.js";

const STORAGE_KEY = "bot-profile-settings.json";
const STORAGE_PATH = path.resolve("./bot-profile-settings.json");
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const WEB_IMAGE_BYTES = 7 * 1024 * 1024;
let profileStore = null;
let storeLoad = null;

function emptyStore() {
  return { guilds: {} };
}

function readLocalStore() {
  try {
    const parsed = JSON.parse(fs.readFileSync(STORAGE_PATH, "utf8"));
    return parsed && typeof parsed === "object" ? parsed : emptyStore();
  } catch {
    return emptyStore();
  }
}

async function getStore() {
  if (profileStore) return profileStore;
  if (storeLoad) return storeLoad;
  storeLoad = (async () => {
    const stored = isDatabaseReady() ? await getStoredJson(STORAGE_KEY, null).catch(() => null) : null;
    profileStore = stored && typeof stored === "object" ? stored : readLocalStore();
    profileStore.guilds ||= {};
    return profileStore;
  })();
  return storeLoad;
}

async function saveStore() {
  const store = await getStore();
  if (isDatabaseReady()) await setStoredJson(STORAGE_KEY, store);
  const temporaryPath = STORAGE_PATH + ".tmp";
  try {
    fs.writeFileSync(temporaryPath, JSON.stringify(store, null, 2), "utf8");
    fs.renameSync(temporaryPath, STORAGE_PATH);
  } catch (error) {
    try { if (fs.existsSync(temporaryPath)) fs.unlinkSync(temporaryPath); } catch {}
    console.error("[BIXIE][BOT-PROFILE] No se pudo guardar la copia local:", error.message);
    if (!isDatabaseReady()) throw error;
  }
}

function guildRecord(store, guildId) {
  const id = String(guildId);
  store.guilds[id] ||= { bio: "", updatedAt: null };
  const record = store.guilds[id];
  record.bio = String(record.bio || "").slice(0, 190);
  return record;
}

function imageKind(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "jpeg";
  if (buffer.toString("ascii", 0, 4) === "GIF8") return "gif";
  if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

function validateImageBuffer(value, label = "imagen", maxBytes = MAX_IMAGE_BYTES) {
  const buffer = Buffer.isBuffer(value) ? value : Buffer.from(value || []);
  if (!buffer.length) throw new Error("El archivo de " + label + " está vacío.");
  if (buffer.length > maxBytes) throw new Error("La imagen de " + label + " supera el límite permitido (" + Math.floor(maxBytes / 1024 / 1024) + " MB).");
  if (!imageKind(buffer)) throw new Error("El archivo de " + label + " debe ser PNG, JPG, GIF o WebP.");
  return buffer;
}

export function decodeBotProfileImageData(value, label = "imagen") {
  const raw = String(value || "");
  const match = raw.match(/^data:image\/(png|jpeg|gif|webp);base64,([A-Za-z0-9+/]+={0,2})$/i);
  if (!match) throw new Error("Selecciona una imagen PNG, JPG, GIF o WebP válida para " + label + ".");
  return validateImageBuffer(Buffer.from(match[2], "base64"), label, WEB_IMAGE_BYTES);
}

async function attachmentBuffer(attachment, label) {
  if (!attachment) return null;
  if (Number(attachment.size) > MAX_IMAGE_BYTES) throw new Error("La imagen de " + label + " supera el límite de 8 MB.");
  const url = new URL(String(attachment.url || ""));
  if (url.protocol !== "https:" || !["cdn.discordapp.com", "media.discordapp.net"].includes(url.hostname)) {
    throw new Error("Discord no proporcionó un enlace válido para la imagen de " + label + ".");
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error("No se pudo descargar la imagen adjunta de " + label + ".");
  const buffer = validateImageBuffer(Buffer.from(await response.arrayBuffer()), label);
  return buffer;
}

export async function getGuildBotProfile(guild) {
  if (!guild?.id) throw new Error("Esta función solo está disponible dentro de un servidor.");
  const [member, store] = await Promise.all([guild.members.fetchMe(), getStore()]);
  const record = guildRecord(store, guild.id);
  return {
    guildId: String(guild.id),
    guildName: String(guild.name || "Servidor"),
    botUsername: String(guild.client?.user?.globalName || guild.client?.user?.username || "Bixie"),
    nickname: String(member.nickname || ""),
    bio: record.bio,
    avatarUrl: member.displayAvatarURL({ extension: "png", size: 512 }),
    avatarIsCustom: Boolean(member.avatar),
    bannerUrl: member.displayBannerURL({ extension: "png", size: 1024 }) || "",
    bannerIsCustom: Boolean(member.banner),
    updatedAt: record.updatedAt
  };
}

export async function updateGuildBotProfile(guild, patch = {}) {
  if (!guild?.id) throw new Error("Esta función solo está disponible dentro de un servidor.");
  const options = {};
  let nextBio;
  if (Object.hasOwn(patch, "nickname")) {
    const nickname = String(patch.nickname ?? "").replace(/[\u0000-\u001f\u007f]/g, "").trim();
    if (nickname.length > 32) throw new Error("El apodo no puede superar los 32 caracteres.");
    options.nick = nickname || null;
  }
  if (Object.hasOwn(patch, "bio")) {
    const bio = String(patch.bio ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim();
    if (bio.length > 190) throw new Error("La biografía no puede superar los 190 caracteres.");
    options.bio = bio || null;
    nextBio = bio;
  }
  for (const key of ["avatar", "banner"]) {
    if (!Object.hasOwn(patch, key)) continue;
    options[key] = patch[key] === null ? null : validateImageBuffer(patch[key], key === "avatar" ? "avatar" : "banner");
  }
  if (!Object.keys(options).length) throw new Error("No hay cambios para aplicar.");
  options.reason = "Perfil de Bixie personalizado para este servidor";
  const member = await guild.members.editMe(options);
  if (nextBio !== undefined) {
    const store = await getStore();
    const record = guildRecord(store, guild.id);
    record.bio = nextBio;
    record.updatedAt = Date.now();
    await saveStore();
  } else if (Object.hasOwn(patch, "nickname") || Object.hasOwn(patch, "avatar") || Object.hasOwn(patch, "banner")) {
    const store = await getStore();
    const record = guildRecord(store, guild.id);
    record.updatedAt = Date.now();
    await saveStore();
  }
  return member;
}

export async function resetGuildBotProfile(guild) {
  return updateGuildBotProfile(guild, { nickname: null, bio: null, avatar: null, banner: null });
}

function canManageProfile(interaction) {
  const permissions = interaction.memberPermissions || interaction.member?.permissions;
  return Boolean(
    permissions?.has?.(PermissionFlagsBits.Administrator) ||
    permissions?.has?.(PermissionFlagsBits.ManageGuild)
  );
}

function requireGuild(interaction) {
  if (!interaction.guild || !interaction.guildId) throw new Error("Usa este comando dentro de un servidor.");
  if (!canManageProfile(interaction)) throw new Error("Necesitas el permiso Gestionar servidor para cambiar el perfil de Bixie.");
}

function errorText(error) {
  const message = String(error?.message || "");
  if (/50013|Missing Permissions|Missing Access/i.test(message)) {
    return "Discord rechazó el cambio. Comprueba que Bixie tenga permiso para cambiar su apodo y que el archivo sea válido.";
  }
  return message.slice(0, 500) || "No se pudo actualizar el perfil de Bixie.";
}

async function panelPayload(guild) {
  const profile = await getGuildBotProfile(guild);
  const embed = new EmbedBuilder()
    .setColor(BIXIE_COLORS.brand)
    .setTitle("Perfil de Bixie · " + profile.guildName)
    .setDescription("Esta identidad solo se muestra en este servidor. El perfil global de Bixie no cambia.")
    .setThumbnail(profile.avatarUrl)
    .addFields(
      { name: "Apodo", value: profile.nickname || "Nombre original de Bixie", inline: true },
      { name: "Avatar", value: profile.avatarIsCustom ? "Personalizado en este servidor" : "Avatar global", inline: true },
      { name: "Biografía", value: resolveBixieEmojiText(profile.bio || "Sin biografía personalizada"), inline: false },
      { name: "Banner", value: profile.bannerIsCustom ? "Personalizado en este servidor" : "Sin banner específico", inline: true }
    );
  if (profile.bannerUrl) embed.setImage(profile.bannerUrl);
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("molly_botprofile:edit:" + guild.id).setLabel("Editar nombre y biografía").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("molly_botprofile:reset:" + guild.id).setLabel("Restablecer perfil").setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setLabel("Abrir dashboard web").setStyle(ButtonStyle.Link).setURL("https://bixie.go.altare.global/dashboard?server=" + guild.id + "&view=bot-profile")
  );
  return { embeds: [embed], components: [row] };
}

async function showEditModal(interaction) {
  const profile = await getGuildBotProfile(interaction.guild);
  const nickname = new TextInputBuilder()
    .setCustomId("nickname")
    .setLabel("Apodo de Bixie en este servidor")
    .setStyle(TextInputStyle.Short)
    .setMaxLength(32)
    .setRequired(false)
    .setPlaceholder("Vacío para usar el nombre original");
  if (profile.nickname) nickname.setValue(profile.nickname);
  const bio = new TextInputBuilder()
    .setCustomId("bio")
    .setLabel("Biografía de Bixie · máximo 190 caracteres")
    .setStyle(TextInputStyle.Paragraph)
    .setMaxLength(190)
    .setRequired(false)
    .setPlaceholder("Vacío para borrar la biografía");
  if (profile.bio) bio.setValue(profile.bio);
  const modal = new ModalBuilder()
    .setCustomId("molly_botprofile:save:" + interaction.guild.id)
    .setTitle("Editar perfil de Bixie")
    .addComponents(
      new ActionRowBuilder().addComponents(nickname),
      new ActionRowBuilder().addComponents(bio)
    );
  await interaction.showModal(modal);
}

export const botProfileSlashCommands = [
  {
    name: "botprofile",
    description: "Personaliza cómo aparece Bixie dentro de este servidor.",
    default_member_permissions: String(PermissionFlagsBits.ManageGuild),
    options: [
      {
        type: 1,
        name: "panel",
        description: "Abre el editor del perfil de Bixie."
      },
      {
        type: 1,
        name: "edit",
        description: "Cambia el apodo, la biografía, el avatar o el banner de Bixie.",
        options: [
          { type: 3, name: "nickname", description: "Apodo de Bixie en este servidor (máximo 32 caracteres).", required: false, max_length: 32 },
          { type: 3, name: "bio", description: "Biografía visible en este servidor (máximo 190 caracteres).", required: false, max_length: 190 },
          { type: 11, name: "avatar", description: "Imagen PNG, JPG, GIF o WebP para el avatar de Bixie.", required: false },
          { type: 11, name: "banner", description: "Imagen PNG, JPG, GIF o WebP para el banner de Bixie.", required: false }
        ]
      },
      {
        type: 1,
        name: "reset",
        description: "Restablece el apodo, biografía, avatar y banner de Bixie."
      }
    ]
  }
];

export async function handleBotProfileSlash(interaction) {
  if (!interaction?.isChatInputCommand?.() || interaction.commandName !== "botprofile") return false;
  try {
    requireGuild(interaction);
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === "panel") {
      await interaction.reply({ ...(await panelPayload(interaction.guild)), ephemeral: true });
      return true;
    }
    if (subcommand === "reset") {
      await interaction.deferReply({ ephemeral: true });
      await resetGuildBotProfile(interaction.guild);
      await interaction.editReply({ content: "Perfil de Bixie restablecido en este servidor." });
      return true;
    }
    if (subcommand === "edit") {
      const patch = {};
      const nickname = interaction.options.getString("nickname");
      const bio = interaction.options.getString("bio");
      const avatar = interaction.options.getAttachment("avatar");
      const banner = interaction.options.getAttachment("banner");
      if (nickname !== null) patch.nickname = nickname;
      if (bio !== null) patch.bio = bio;
      if (avatar) patch.avatar = await attachmentBuffer(avatar, "avatar");
      if (banner) patch.banner = await attachmentBuffer(banner, "banner");
      if (!Object.keys(patch).length) {
        await interaction.reply({ content: "Indica al menos un campo. Para editar visualmente el perfil, usa /botprofile panel.", ephemeral: true });
        return true;
      }
      await interaction.deferReply({ ephemeral: true });
      await updateGuildBotProfile(interaction.guild, patch);
      await interaction.editReply({ content: "Perfil de Bixie actualizado en este servidor. Usa /botprofile panel para revisar los cambios." });
      return true;
    }
    await interaction.reply({ content: "Subcomando no reconocido.", ephemeral: true });
    return true;
  } catch (error) {
    const message = errorText(error);
    if (interaction.deferred || interaction.replied) await interaction.editReply({ content: message }).catch(() => {});
    else await interaction.reply({ content: message, ephemeral: true }).catch(() => {});
    return true;
  }
}

export async function handleBotProfileInteraction(interaction) {
  const customId = String(interaction?.customId || "");
  const dashboardOpen = (interaction?.isButton?.() && customId === "molly_dash_open_bot_profile") ||
    (interaction?.isStringSelectMenu?.() && customId === "molly_dash_server_action" && interaction.values?.[0] === "bot_profile");
  const isOwnButton = interaction?.isButton?.() && customId.startsWith("molly_botprofile:");
  const isOwnModal = interaction?.isModalSubmit?.() && customId.startsWith("molly_botprofile:save:");
  if (!dashboardOpen && !isOwnButton && !isOwnModal) return false;
  try {
    requireGuild(interaction);
    if (dashboardOpen) {
      await interaction.update(await panelPayload(interaction.guild));
      return true;
    }
    const [namespace, action, guildId] = customId.split(":");
    if (String(guildId || interaction.guild.id) !== String(interaction.guild.id)) throw new Error("Este panel pertenece a otro servidor.");
    if (interaction.isButton() && action === "edit") {
      await showEditModal(interaction);
      return true;
    }
    if (interaction.isButton() && action === "reset") {
      await interaction.deferUpdate();
      await resetGuildBotProfile(interaction.guild);
      await interaction.editReply(await panelPayload(interaction.guild));
      return true;
    }
    if (interaction.isModalSubmit() && action === "save") {
      await interaction.deferReply({ ephemeral: true });
      const nickname = interaction.fields.getTextInputValue("nickname").trim();
      const bio = interaction.fields.getTextInputValue("bio").trim();
      await updateGuildBotProfile(interaction.guild, { nickname, bio });
      await interaction.editReply({ content: "Nombre y biografía actualizados. También puedes cargar un avatar o banner con /botprofile edit o desde el dashboard web." });
      return true;
    }
    await interaction.reply({ content: "Acción de perfil no reconocida.", ephemeral: true });
    return true;
  } catch (error) {
    const message = errorText(error);
    if (interaction.deferred || interaction.replied) await interaction.editReply({ content: message }).catch(() => {});
    else await interaction.reply({ content: message, ephemeral: true }).catch(() => {});
    return true;
  }
}
