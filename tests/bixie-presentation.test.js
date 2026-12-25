import test from "node:test";
import assert from "node:assert/strict";
import {
  BIXIE_COLORS,
  buildBixieLoadingEmbed,
  buildBixieProgressEmbed,
  buildBixieFooterPayload,
  installBixieDeferredReplyFeedback
} from "../bixiePresentation.js";
import { buildEmbedFromTemplate } from "../embedStorage.js";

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
  await interaction.editReply({ content: "Respuesta normal del comando" });
  assert.equal(calls.length, 4);
  assert.deepEqual(calls[3][1].embeds, []);
  assert.equal(calls[3][1].content, "Respuesta normal del comando");
});


test("custom emoji in Bixie footers becomes a real Discord footer icon", () => {
  const staticFooter = buildBixieFooterPayload(
    "<:bixie_star:1590000000000000001> Bixie · Hecho con cariño",
    "general"
  );
  assert.equal(staticFooter.text, "Bixie · Hecho con cariño");
  assert.equal(
    staticFooter.iconURL,
    "https://cdn.discordapp.com/emojis/1590000000000000001.png?size=64&quality=lossless"
  );

  const animatedFooter = buildBixieFooterPayload(
    "<a:bixie_wave:1590000000000000002> Bixie · Comunidad",
    "community"
  );
  assert.equal(animatedFooter.text, "Bixie · Comunidad");
  assert.equal(
    animatedFooter.iconURL,
    "https://cdn.discordapp.com/emojis/1590000000000000002.gif?size=64&quality=lossless"
  );
});

test("Bixie footers include a readable fallback when a custom emoji is unavailable", () => {
  const footer = buildBixieFooterPayload("Bixie · Herramientas", "tools");
  assert.match(footer.text, /^🧰 Bixie · Herramientas$/u);
  assert.equal(footer.iconURL, undefined);
});


test("custom emoji in a saved embed footer is rendered as the actual Discord footer icon", () => {
  const embed = buildEmbedFromTemplate({
    title: "Aviso",
    footer: "<a:bixie_wave:1590000000000000002> Bixie · Comunidad"
  }).toJSON();
  assert.equal(embed.footer.text, "Bixie · Comunidad");
  assert.equal(embed.footer.icon_url, "https://cdn.discordapp.com/emojis/1590000000000000002.gif?size=64&quality=lossless");
});

test("custom footer icon takes precedence and emoji markup is removed from footer text", () => {
  const embed = buildEmbedFromTemplate({
    footer: "<:bixie_star:1590000000000000001> Bixie · Soporte",
    footerIcon: "https://cdn.example.com/custom-footer.png"
  }).toJSON();
  assert.equal(embed.footer.text, "Bixie · Soporte");
  assert.equal(embed.footer.icon_url, "https://cdn.example.com/custom-footer.png");
});


test("embed templates preserve object footers and their configured icon", () => {
  const embed = buildEmbedFromTemplate({
    footer: { text: "<:bixie_star:1590000000000000001> Bixie · Plantilla", iconURL: "https://cdn.example.com/saved-footer.png" }
  }).toJSON();
  assert.equal(embed.footer.text, "Bixie · Plantilla");
  assert.equal(embed.footer.icon_url, "https://cdn.example.com/saved-footer.png");
});
