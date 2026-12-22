import test from "node:test";
import assert from "node:assert/strict";
import {
  DISCORD_MESSAGE_CONTENT_LIMIT,
  MAX_CONFIGURED_EVENT_MESSAGE_LENGTH,
  sendDiscordMessageChunks,
  splitDiscordMessageContent
} from "../discordMessageChunks.js";

test("long welcome text is divided into Discord-safe ordered messages", () => {
  const source = Array.from({ length: 28 }, (_, index) =>
    "Sección " + (index + 1) + "\n\nEste texto de bienvenida conserva su contenido completo y debe llegar en el orden original."
  ).join("\n\n");

  const parts = splitDiscordMessageContent(source);
  assert.ok(parts.length > 1);
  assert.ok(parts.every(part => part.length <= DISCORD_MESSAGE_CONTENT_LIMIT));
  assert.equal(parts.join(""), source);
});

test("paragraph boundaries are preferred over arbitrary cuts", () => {
  const first = "A".repeat(900);
  const second = "B".repeat(900);
  const source = first + "\n\n" + second;
  const parts = splitDiscordMessageContent(source, 1000);

  assert.equal(parts.length, 2);
  assert.equal(parts[0], first + "\n\n");
  assert.equal(parts.join(""), source);
});

test("Unicode surrogate pairs and emoji are never damaged", () => {
  const source = ("Texto largo 🌌🦊 con caracteres Unicode. ").repeat(140);
  const parts = splitDiscordMessageContent(source, 100);

  assert.ok(parts.every(part => part.length <= 100));
  assert.equal(parts.join(""), source);
  assert.ok(!parts.some(part => /[\uD800-\uDBFF]$/.test(part)));
});

test("the configured welcome message limit allows multi-part content", () => {
  assert.ok(MAX_CONFIGURED_EVENT_MESSAGE_LENGTH > DISCORD_MESSAGE_CONTENT_LIMIT);
  assert.equal(splitDiscordMessageContent("x".repeat(8000)).join(""), "x".repeat(8000));
});

test("multi-part sending preserves embeds on the first message only", async () => {
  const sent = [];
  const destination = {
    async send(payload) {
      sent.push(payload);
      return { id: String(sent.length) };
    }
  };
  const embeds = [{ title: "Bienvenida" }];
  const result = await sendDiscordMessageChunks(destination, "x".repeat(2500), {
    embeds,
    allowedMentions: { parse: [] }
  });

  assert.equal(result.length, 2);
  assert.equal(sent[0].embeds, embeds);
  assert.equal(sent[1].embeds, undefined);
  assert.ok(sent.every(payload => payload.content.length <= DISCORD_MESSAGE_CONTENT_LIMIT));
  assert.equal(sent.map(payload => payload.content).join(""), "x".repeat(2500));
});
