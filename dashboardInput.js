import { PermissionFlagsBits } from "discord.js";

/**
 * Collect one administrator-supplied value in the same server channel as the
 * dashboard. The submitted message and Bixie's prompt are deleted after use.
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
    await interaction.followUp({ content: "Para editar por chat, Bixie necesita Ver canal, Enviar mensajes, Leer historial y Gestionar mensajes. Así podrá borrar tu respuesta después de guardarla.", ephemeral: true }).catch(() => {});
    return null;
  }
  const longInput = Number(maxLength) > 1900;
  const promptText = "<@" + interaction.user.id + "> " + prompt + "\n" +
    (longInput
      ? "Envía el texto en varios mensajes de hasta 2000 caracteres. Escribe **finalizar** cuando termines, **cancelar** para salir o **limpiar** para vaciar el campo."
      : "Envía tu respuesta en este canal. Escribe **cancelar** para salir o **limpiar** para vaciar el campo.");
  const promptMessage = await channel.send({
    content: promptText,
    allowedMentions: { users: [interaction.user.id] }
  }).catch(() => null);
  if (!promptMessage) {
    await interaction.followUp({ content: "No pude publicar la solicitud de texto en este canal.", ephemeral: true }).catch(() => {});
    return null;
  }
  if (longInput) {
    const parts = [];
    const userMessages = [];
    let cancelled = false;
    let cleared = false;
    let tooLong = false;
    const collector = channel.createMessageCollector({
      filter: message => message.author.id === interaction.user.id && !message.author.bot,
      time: 120000,
      idle: 20000,
      max: 11
    });
    collector.on("collect", message => {
      userMessages.push(message);
      const value = String(message.content || "").trim();
      const command = value.toLocaleLowerCase("es");
      if (command === "cancelar") { cancelled = true; collector.stop("cancelled"); return; }
      if (command === "finalizar") { collector.stop("finished"); return; }
      if (command === "limpiar" && parts.length === 0) { cleared = true; collector.stop("cleared"); return; }
      const nextLength = parts.join("\n").length + (parts.length ? 1 : 0) + value.length;
      if (nextLength > maxLength) { tooLong = true; collector.stop("limit"); return; }
      parts.push(value);
    });
    await new Promise(resolve => collector.once("end", resolve));
    await Promise.all(userMessages.map(message => message.delete().catch(() => {})));
    await promptMessage.delete().catch(() => {});
    if (cancelled) {
      await interaction.followUp({ content: "Edición cancelada. No se modificó la configuración.", ephemeral: true }).catch(() => {});
      return null;
    }
    if (tooLong) {
      await interaction.followUp({ content: "El texto supera el límite de " + maxLength + " caracteres. No se guardaron cambios.", ephemeral: true }).catch(() => {});
      return null;
    }
    if (cleared) return "";
    if (!parts.length) {
      await interaction.followUp({ content: "No recibí texto. No se modificó la configuración.", ephemeral: true }).catch(() => {});
      return null;
    }
    return parts.join("\n");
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
