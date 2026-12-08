import { PermissionFlagsBits } from "discord.js";

/**
 * Collect one administrator-supplied value in the same server channel as the
 * dashboard. The submitted message and Molly's prompt are deleted after use.
 * Returns null on cancel/timeout/error and an empty string when the field is cleared.
 */
export async function collectDashboardText(interaction, prompt, maxLength = 1900) {
  if (!interaction.deferred && !interaction.replied) {
    await interaction.deferUpdate().catch(() => {});
  }
  const channel = interaction.channel;
  if (!interaction.guild || !channel?.isTextBased?.() || !channel.messages?.fetch || !channel.awaitMessages) {
    await interaction.followUp({ content: "No puedo recibir texto en este canal. Abre el Dashboard desde un canal de texto del servidor.", ephemeral: true }).catch(() => {});
    return null;
  }
  const botMember = interaction.guild.members.me || await interaction.guild.members.fetchMe().catch(() => null);
  const permissions = botMember ? channel.permissionsFor(botMember) : null;
  const required = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageMessages];
  if (!permissions?.has(required)) {
    await interaction.followUp({ content: "Para editar por chat, Molly necesita Ver canal, Enviar mensajes, Leer historial y Gestionar mensajes. Así podrá borrar tu respuesta después de guardarla.", ephemeral: true }).catch(() => {});
    return null;
  }
  const promptMessage = await channel.send({
    content: "<@" + interaction.user.id + "> " + prompt + "\nEnvía tu respuesta en este canal. Escribe **cancelar** para salir o **limpiar** para vaciar el campo.",
    allowedMentions: { users: [interaction.user.id] }
  }).catch(() => null);
  if (!promptMessage) {
    await interaction.followUp({ content: "No pude publicar la solicitud de texto en este canal.", ephemeral: true }).catch(() => {});
    return null;
  }
  try {
    const collected = await channel.awaitMessages({
      filter: message => message.author.id === interaction.user.id && !message.author.bot,
      max: 1,
      time: 120000,
      errors: ["time"]
    });
    const answer = collected.first();
    const value = String(answer?.content || "").trim();
    await answer?.delete().catch(() => {});
    await promptMessage.delete().catch(() => {});
    if (!value || value.toLocaleLowerCase("es") === "cancelar") {
      await interaction.followUp({ content: "Edición cancelada. No se modificó la configuración.", ephemeral: true }).catch(() => {});
      return null;
    }
    if (value.toLocaleLowerCase("es") === "limpiar") return "";
    if (value.length > maxLength) {
      await interaction.followUp({ content: "El texto supera el límite de " + maxLength + " caracteres. No se guardaron cambios.", ephemeral: true }).catch(() => {});
      return null;
    }
    return value;
  } catch {
    await promptMessage.delete().catch(() => {});
    await interaction.followUp({ content: "Se agotó el tiempo para responder. No se modificó la configuración.", ephemeral: true }).catch(() => {});
    return null;
  }
}

export async function collectDashboardFields(interaction, fields = []) {
  const values = {};
  for (const field of fields) {
    const value = await collectDashboardText(interaction, field.prompt || ("Escribe " + field.label + "."), field.maxLength || 1900);
    if (value === null) return null;
    values[field.key] = value;
  }
  return values;
}
