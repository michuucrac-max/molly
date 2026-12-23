import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeDiscordEmojiUrl,
  detectEmojiFormat,
  cleanEmojiName,
  MAX_EMOJI_BYTES
} from "../serverToolsFeatures.js";

const DIRECT = "https://cdn.discordapp.com/emojis/1499063655558287540.webp?size=60&animated=true";
const PROXY = "https://images-ext-1.discordapp.net/external/4FWFQutYRn6n-0eV26Dl71JpaHRjncguCCyRZz7Xnko/%3Fsize%3D60%26animated%3Dtrue/https/cdn.discordapp.com/emojis/1499063655558287540.webp?animated=true";

test("Discord CDN emoji links are retained as canonical URLs", () => {
  assert.equal(normalizeDiscordEmojiUrl(DIRECT).href, DIRECT);
});

test("Discord images-ext proxy links are unwrapped to their original CDN URL", () => {
  assert.equal(normalizeDiscordEmojiUrl(PROXY).href, DIRECT);
});

test("emoji URL normalizer rejects arbitrary hosts and unsupported paths", () => {
  assert.throws(() => normalizeDiscordEmojiUrl("https://example.com/emojis/123.webp"), /solo se admiten/i);
  assert.throws(() => normalizeDiscordEmojiUrl("https://cdn.discordapp.com/attachments/123.webp"), /archivo directo/i);
});

test("emoji image signatures identify PNG, JPEG, GIF, WebP and AVIF", () => {
  assert.equal(detectEmojiFormat(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])), "png");
  assert.equal(detectEmojiFormat(Buffer.from([0xff,0xd8,0xff,0x00])), "jpg");
  assert.equal(detectEmojiFormat(Buffer.from("GIF89a")), "gif");
  assert.equal(detectEmojiFormat(Buffer.from("RIFF0000WEBP")), "webp");
  assert.equal(detectEmojiFormat(Buffer.from("0000ftypavif")), "avif");
  assert.equal(detectEmojiFormat(Buffer.from("not an image")), null);
});

test("emoji names are normalized and limited to Discord's 32-character field", () => {
  assert.equal(cleanEmojiName("Café Sunset"), "Cafe_Sunset");
  assert.equal(cleanEmojiName("!"), "bixie_emoji");
  assert.equal(cleanEmojiName("a".repeat(40)).length, 32);
  assert.equal(MAX_EMOJI_BYTES, 256 * 1024);
});
