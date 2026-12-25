import test from "node:test";
import assert from "node:assert/strict";
import {
  BIXIE_COLORS,
  buildBixieLoadingEmbed,
  buildBixieProgressEmbed,
  installBixieDeferredReplyFeedback
} from "../bixiePresentation.js";

test("progress embed shows only the real current stage", () => {
  const embed = buildBixieProgressEmbed({
    title: "Preparando la verificación",
    description: "Estoy revisando los ajustes.",
    steps: [
      { label: "Revisar permisos", status: "done" },
      { label: "Guardar ajustes", status: "active" },
      { label: "Publicar el panel", status: "pending" }
    ]
  }).toJSON();

  assert.match(embed.title, /Preparando la verificación/);
  assert.match(embed.description, /Revisar permisos/);
  assert.match(embed.description, /Guardar ajustes/);
  assert.match(embed.description, /Publicar el panel/);
  assert.equal(embed.color, BIXIE_COLORS.loading);
  assert.doesNotMatch(embed.description, /100%|\d+%/);
});

test("loading embed uses a friendly title for verification setup", () => {
  const interaction = {
    commandName: "verification",
    isChatInputCommand: () => true,
    options: {
      getSubcommandGroup: () => null,
      getSubcommand: () => "setup"
    }
  };
  const embed = buildBixieLoadingEmbed(interaction).toJSON();
  assert.match(embed.title, /Preparando la verificación/);
  assert.match(embed.description, /Ya recibí tu solicitud/);
});

test("deferred interactions receive one loading card and can replace it", async () => {
  const calls = [];
  const interaction = {
    commandName: "embed",
    isChatInputCommand: () => true,
    options: { getSubcommandGroup: () => null, getSubcommand: () => null },
    deferReply: async options => { calls.push(["defer", options]); return "deferred"; },
    editReply: async payload => { calls.push(["edit", payload]); return payload; }
  };

  assert.equal(installBixieDeferredReplyFeedback(interaction), true);
  assert.equal(await interaction.deferReply({ ephemeral: true }), "deferred");
  assert.equal(interaction.__bixieLoadingFeedbackShown, true);
  assert.equal(calls.length, 2);
  assert.equal(calls[0][0], "defer");
  assert.equal(calls[1][0], "edit");
  assert.match(calls[1][1].embeds[0].toJSON().title, /editor de mensajes/i);

  await interaction.editReply({ content: "Terminado", embeds: [] });
  assert.equal(calls.length, 3);
});
