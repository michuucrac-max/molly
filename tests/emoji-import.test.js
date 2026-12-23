import test from "node:test";
import assert from "node:assert/strict";
import { canBotManageNicknameTarget } from "../communityFeatures.js";
import {
  normalizeDiscordEmojiUrl,
  detectEmojiFormat,
  cleanEmojiName,
  getEmojiSlotLimits,
  getEmojiSlotCounts,
  getEmojiSlotAvailability,
  parseEmojiEditTemplate,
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

test("emoji slot limits follow the server boost tier independently for static and animated", () => {
  assert.deepEqual(getEmojiSlotLimits({ premiumTier: 0, features: [] }), { static: 50, animated: 50 });
  assert.deepEqual(getEmojiSlotLimits({ premiumTier: 1, features: [] }), { static: 100, animated: 100 });
  assert.deepEqual(getEmojiSlotLimits({ premiumTier: 2, features: [] }), { static: 150, animated: 150 });
  assert.deepEqual(getEmojiSlotLimits({ premiumTier: 3, features: [] }), { static: 250, animated: 250 });
  assert.deepEqual(getEmojiSlotLimits({ premiumTier: 0, features: ["MORE_EMOJI"] }), { static: 50, animated: 50 });
});

test("emoji counts and remaining capacity are separated by animation type", () => {
  const guild = {
    premiumTier: 1,
    features: [],
    emojis: { cache: new Map([
      ["one", { animated: false }],
      ["two", { animated: false }],
      ["three", { animated: true }]
    ]) }
  };
  assert.deepEqual(getEmojiSlotCounts(guild), { static: 2, animated: 1, total: 3 });
  assert.deepEqual(getEmojiSlotAvailability(guild), {
    limits: { static: 100, animated: 100 },
    counts: { static: 2, animated: 1, total: 3 },
    remaining: { static: 98, animated: 99 }
  });
});


test("emoji edit templates accept an ID, final name and optional replacement CDN URL", () => {
  assert.deepEqual(parseEmojiEditTemplate("EMOJI|1499063655558287540|nuevo_nombre|-"), [
    { id: "1499063655558287540", name: "nuevo_nombre", url: null }
  ]);
  assert.deepEqual(parseEmojiEditTemplate("EMOJI|1499063655558287540|nuevo_nombre|https://cdn.discordapp.com/emojis/1499063655558287540.png"), [
    { id: "1499063655558287540", name: "nuevo_nombre", url: "https://cdn.discordapp.com/emojis/1499063655558287540.png" }
  ]);
  assert.throws(() => parseEmojiEditTemplate("EMOJI|123|a| -"), /ID de emoji/i);
  assert.throws(() => parseEmojiEditTemplate("EMOJI|1499063655558287540|nombre"), /Formato incorrecto/i);
  assert.throws(() => parseEmojiEditTemplate("EMOJI|1499063655558287540|nombre|-\\nEMOJI|1499063655558287540|otro|-"), /No repitas/i);
});

test("nickname hierarchy permits administrators below Bixie's top role but blocks equal, higher and owner", () => {
  const botRole = { position: 10, comparePositionTo(other) { return this.position - other.position; } };
  const makeTarget = (id, position) => ({
    id,
    guild: { ownerId: "server-owner" },
    permissions: { has: () => true },
    roles: { highest: { position } }
  });
  const bot = { permissions: { has: () => true }, roles: { highest: botRole } };
  assert.equal(canBotManageNicknameTarget(bot, makeTarget("admin-member", 5)), true);
  assert.equal(canBotManageNicknameTarget(bot, makeTarget("same-level", 10)), false);
  assert.equal(canBotManageNicknameTarget(bot, makeTarget("higher-role", 12)), false);
  assert.equal(canBotManageNicknameTarget(bot, makeTarget("server-owner", 0)), false);
});
