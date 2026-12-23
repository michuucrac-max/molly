import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeEmojiLibraryName,
  normalizeEmojiLibraryImageUrl,
  twemojiImageUrl,
  replaceBixieEmojiTokens,
  EMOJI_LIBRARY_CATEGORIES,
  EMOJI_LIBRARY_DEFAULT_ITEMS,
  BIXIE_SYSTEM_EMOJI_FALLBACKS
} from "../emojiLibrary.js";

test("emoji names are normalized for URL-backed resources", () => {
  assert.equal(normalizeEmojiLibraryName("  Café Dance! "), "cafe_dance");
  assert.equal(normalizeEmojiLibraryName("Soft__Smile"), "soft_smile");
  assert.throws(() => normalizeEmojiLibraryName("x"), /2 y 32 caracteres/i);
  assert.throws(() => normalizeEmojiLibraryName("a".repeat(33)), /2 y 32 caracteres/i);
});

test("external image URLs must be public HTTPS direct image links", () => {
  const url = "https://cdn.example.com/emojis/sparkle.png?size=72";
  assert.equal(normalizeEmojiLibraryImageUrl(url), url);
  assert.throws(() => normalizeEmojiLibraryImageUrl("http://cdn.example.com/sparkle.png"), /HTTPS/i);
  assert.throws(() => normalizeEmojiLibraryImageUrl("https://cdn.example.com/page"), /enlace directo/i);
  assert.throws(() => normalizeEmojiLibraryImageUrl("https://localhost/sparkle.png"), /HTTPS/i);
  assert.throws(() => normalizeEmojiLibraryImageUrl("https://user:pass@cdn.example.com/sparkle.png"), /HTTPS/i);
});

test("Twemoji image URLs are generated from Unicode codepoints", () => {
  assert.equal(twemojiImageUrl("2764"), "https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/72x72/2764.png");
  assert.equal(twemojiImageUrl("1f604"), "https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/72x72/1f604.png");
  assert.throws(() => twemojiImageUrl("../secret"), /Código Unicode/i);
});

test("shared emoji tokens become Unicode symbols while unknown tokens remain intact", () => {
  const items = { wave: { unicode: "👋" } };
  assert.equal(replaceBixieEmojiTokens("Hola {emoji:WAVE} · {emoji:missing}", items), "Hola 👋 · {emoji:missing}");
  assert.equal(replaceBixieEmojiTokens(null, items), "");
});

test("the default external library covers every requested category", () => {
  for (const category of ["cute", "dances", "verification", "security", "honeypot", "events", "general"]) {
    assert.ok(EMOJI_LIBRARY_CATEGORIES.some(item => item.value === category));
  }
  assert.ok(EMOJI_LIBRARY_DEFAULT_ITEMS.length >= 20);
  assert.ok(EMOJI_LIBRARY_DEFAULT_ITEMS.every(item => item.url.startsWith("https://cdn.jsdelivr.net/") && item.unicode));
  assert.equal(BIXIE_SYSTEM_EMOJI_FALLBACKS.events, "🎉");
  assert.equal(BIXIE_SYSTEM_EMOJI_FALLBACKS.shop, "🛍️");
  assert.equal(BIXIE_SYSTEM_EMOJI_FALLBACKS.help, "ℹ️");
});
