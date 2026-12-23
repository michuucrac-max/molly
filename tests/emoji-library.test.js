import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeEmojiLibraryName,
  normalizeEmojiLibraryVaultIds,
  getEmojiLibraryStickerLimit,
  buildApplicationEmojiTag,
  replaceBixieEmojiTokens,
  inspectStickerAsset,
  EMOJI_LIBRARY_DEFAULT_VAULT_IDS,
  EMOJI_LIBRARY_CATEGORIES,
  BIXIE_SYSTEM_EMOJI_FALLBACKS,
  EMOJI_LIBRARY_IMPORT_CATEGORY_BY_NAME,
  EMOJI_LIBRARY_MAX_BYTES,
  EMOJI_LIBRARY_TARGET_VAULTS
} from "../emojiLibrary.js";

function png(width = 320, height = 320, animated = false) {
  const bytes = Buffer.alloc(animated ? 32 : 24);
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(bytes, 0);
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  if (animated) Buffer.from("acTL").copy(bytes, 24);
  return bytes;
}

function gif(frameCount = 1) {
  const header = Buffer.from("GIF89a");
  const logicalScreen = Buffer.alloc(7);
  logicalScreen.writeUInt16LE(320, 0);
  logicalScreen.writeUInt16LE(320, 2);
  const frames = [];
  for (let i = 0; i < frameCount; i++) {
    frames.push(Buffer.from([
      0x2c, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0x02, 0x01, 0x00, 0x00
    ]));
  }
  return Buffer.concat([header, logicalScreen, ...frames, Buffer.from([0x3b])]);
}

test("emoji library names are normalized and share the 30-character emoji/sticker limit", () => {
  assert.equal(normalizeEmojiLibraryName("  Café Dance! "), "cafe_dance");
  assert.equal(normalizeEmojiLibraryName("Soft__Smile"), "soft_smile");
  assert.throws(() => normalizeEmojiLibraryName("x"), /2 y 30 caracteres/i);
  assert.throws(() => normalizeEmojiLibraryName("a".repeat(31)), /2 y 30 caracteres/i);
});

test("gallery IDs include defaults, deduplicate valid IDs and stop at ten", () => {
  const custom = "1590000000000000001";
  const ids = normalizeEmojiLibraryVaultIds([custom, custom, "invalid", "123", ...EMOJI_LIBRARY_DEFAULT_VAULT_IDS]);
  assert.equal(ids.length, EMOJI_LIBRARY_TARGET_VAULTS);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.includes(custom));
  assert.ok(EMOJI_LIBRARY_DEFAULT_VAULT_IDS.every(id => ids.includes(id)));
});

test("sticker capacity follows the configured Discord boost tier", () => {
  assert.deepEqual([0, 1, 2, 3].map(getEmojiLibraryStickerLimit), [5, 15, 30, 60]);
  assert.equal(getEmojiLibraryStickerLimit({ premiumTier: 2 }), 30);
  assert.equal(getEmojiLibraryStickerLimit(99), 60);
});

test("application emoji tags validate names and snowflake IDs", () => {
  assert.equal(buildApplicationEmojiTag("happy_face", "1590000000000000001"), "<:happy_face:1590000000000000001>");
  assert.equal(buildApplicationEmojiTag("happy_face", "1590000000000000001", true), "<a:happy_face:1590000000000000001>");
  assert.equal(buildApplicationEmojiTag("happy_face", "123"), "");
  assert.throws(() => buildApplicationEmojiTag("x", "1590000000000000001"), /2 y 30 caracteres/i);
});

test("shared emoji tokens replace known names and preserve unknown tokens", () => {
  const items = { wave: { emojiTag: "<:wave:1590000000000000001>" } };
  assert.equal(
    replaceBixieEmojiTokens("Hola {emoji:WAVE} · {emoji:missing}", items),
    "Hola <:wave:1590000000000000001> · {emoji:missing}"
  );
  assert.equal(replaceBixieEmojiTokens(null, items), "");
});

test("PNG and APNG assets are inspected and bounded to 320 by 320", () => {
  assert.deepEqual(inspectStickerAsset(png()), { format: "png", width: 320, height: 320, animated: false });
  assert.deepEqual(inspectStickerAsset(png(320, 320, true)), { format: "png", width: 320, height: 320, animated: true });
  assert.throws(() => inspectStickerAsset(png(321, 320)), /320 × 320/i);
  assert.throws(() => inspectStickerAsset(Buffer.from("not an image")), /PNG\/APNG o GIF/i);
  assert.throws(() => inspectStickerAsset(Buffer.alloc(EMOJI_LIBRARY_MAX_BYTES + 1)), /256 KiB/i);
});

test("GIF animation detection requires more than one image frame", () => {
  assert.deepEqual(inspectStickerAsset(gif(1)), { format: "gif", width: 320, height: 320, animated: false });
  assert.deepEqual(inspectStickerAsset(gif(2)), { format: "gif", width: 320, height: 320, animated: true });
});

test("the shared emoji library includes event resources and system-banner fallbacks", () => {
  assert.ok(EMOJI_LIBRARY_CATEGORIES.some(item => item.value === "events" && item.name === "Eventos"));
  assert.equal(BIXIE_SYSTEM_EMOJI_FALLBACKS.events, "🎉");
  assert.equal(BIXIE_SYSTEM_EMOJI_FALLBACKS.shop, "🛍️");
  assert.equal(BIXIE_SYSTEM_EMOJI_FALLBACKS.help, "ℹ️");
});

test("the generated starter pack filenames map to the intended emoji categories", () => {
  assert.equal(EMOJI_LIBRARY_IMPORT_CATEGORY_BY_NAME.success, "verification");
  assert.equal(EMOJI_LIBRARY_IMPORT_CATEGORY_BY_NAME.security, "security");
  assert.equal(EMOJI_LIBRARY_IMPORT_CATEGORY_BY_NAME.honeypot, "honeypot");
  assert.equal(EMOJI_LIBRARY_IMPORT_CATEGORY_BY_NAME.birthday, "events");
  assert.equal(EMOJI_LIBRARY_IMPORT_CATEGORY_BY_NAME.shop, "general");
});
