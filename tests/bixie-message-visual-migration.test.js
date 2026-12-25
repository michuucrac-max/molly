import test from "node:test";
import assert from "node:assert/strict";
import { BIXIE_COLORS } from "../bixiePresentation.js";
import {
  migrateBixieManagedEmbed,
  migrateBixieMessageContent
} from "../bixieMessageVisualMigration.js";

test("visual migration ignores embeds without the Bixie footer signature", () => {
  assert.equal(migrateBixieManagedEmbed({
    title: "Panel personalizado",
    description: "Texto configurado por una persona administradora.",
    color: 0x123456,
    footer: { text: "Mi comunidad · Avisos" }
  }), null);
});

test("visual migration refreshes Bixie emoji, footer icon and legacy brand colour", () => {
  const result = migrateBixieManagedEmbed({
    title: "Aviso de comunidad",
    description: "Contenido que debe conservarse.",
    color: 0xD9B5F5,
    footer: { text: "Bixie · Comunidad" },
    fields: [{ name: "Invitaciones", value: "12" }]
  });
  assert.ok(result);
  assert.match(result.title, /^(?:<a?:[a-z0-9_]{2,32}:\d{17,20}>|\p{Extended_Pictographic})/u);
  assert.equal(result.description, "Contenido que debe conservarse.");
  assert.equal(result.color, BIXIE_COLORS.brand);
  assert.match(result.footer.text, /^(?:\p{Extended_Pictographic}\s*)?Bixie · Comunidad$/u);
  assert.ok(result.footer.icon_url || result.footer.iconURL || /^\p{Extended_Pictographic}/u.test(result.footer.text));
  assert.equal(result.fields[0].name, "Invitaciones");
  assert.equal(result.fields[0].value, "12");
});

test("visual migration preserves custom colours on Bixie-labelled embeds", () => {
  const result = migrateBixieManagedEmbed({
    title: "Panel especial",
    description: "Texto",
    color: 0x123456,
    footer: { text: "Bixie · Aviso personalizado" }
  });
  assert.ok(result);
  assert.equal(result.color, 0x123456);
});

test("plain Bixie messages are edited only when they contain resolvable emoji tokens", () => {
  assert.equal(migrateBixieMessageContent("Texto normal sin tokens."), null);
  const resolved = migrateBixieMessageContent("Estado: {emoji:success} listo.");
  assert.ok(resolved);
  assert.doesNotMatch(resolved, /\{emoji:success\}/);
});
