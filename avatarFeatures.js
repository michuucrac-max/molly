import { BIXIE_COLORS, buildBixieFooterPayload } from "./bixiePresentation.js";
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, SlashCommandBuilder } from "discord.js";

export const avatarSlashCommands = [
  new SlashCommandBuilder()
    .setName("avatar")
    .setDescription("Muestra el avatar de tu cuenta o el de otra persona.")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("Usuario cuyo avatar quieres consultar.")
        .setRequired(false)
    )
    .toJSON()
];

function avatarPayload(target) {
  const animated = typeof target.avatar === "string" && target.avatar.startsWith("a_");
  const url = target.displayAvatarURL({
    extension: animated ? "gif" : "png",
    size: 4096
  });
  const name = String(target.globalName || target.username || "Usuario").slice(0, 80);
  const embed = new EmbedBuilder()
    .setColor(BIXIE_COLORS.brand)
    .setTitle("Avatar de " + name)
    .setDescription("Imagen de perfil de Discord en tamaño completo.")
    .setImage(url)
    .setFooter(buildBixieFooterPayload(animated ? "Bixie · Avatar animado" : "Bixie · Avatar", "avatar"));
  const link = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setLabel("Abrir avatar original")
      .setStyle(ButtonStyle.Link)
      .setURL(url)
  );
  return { embeds: [embed], components: [link], allowedMentions: { parse: [] } };
}

export async function handleAvatarCommand(interaction) {
  if (!interaction.isChatInputCommand?.() || interaction.commandName !== "avatar") return false;
  const target = interaction.options.getUser("user") || interaction.user;
  await interaction.reply(avatarPayload(target));
  return true;
}

export async function handleAvatarPrefix(message, commandName, args = []) {
  if (!["avatar", "pfp"].includes(String(commandName || "").toLowerCase())) return false;
  let target = message.mentions?.users?.first?.() || null;
  const raw = Array.isArray(args) ? args.join(" ").trim() : String(args || "").trim();
  if (!target && raw) {
    const match = raw.match(/^(?:<@!?(\d{17,20})>|(\d{17,20}))$/);
    const userId = match?.[1] || match?.[2];
    if (!userId) {
      await message.reply("Indica una mención o un ID de usuario válido. Usa b;avatar sin argumentos para ver tu propio avatar.");
      return true;
    }
    target = await message.client.users.fetch(userId).catch(() => null);
    if (!target) {
      await message.reply("No encontré esa cuenta de Discord. Comprueba la mención o el ID.");
      return true;
    }
  }
  target ||= message.author;
  await message.reply(avatarPayload(target));
  return true;
}
