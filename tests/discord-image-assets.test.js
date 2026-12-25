import test from "node:test";
import assert from "node:assert/strict";
import { createDiscordAttachmentAssetResolver, BIXIE_IMAGE_ASSETS, BIXIE_IMAGE_CHANNEL_ID } from "../discordImageAssets.js";

test("Bixie bump and honeypot image assets use the newly supplied attachments", () => {
  assert.equal(BIXIE_IMAGE_CHANNEL_ID, "1578097808995782769");
  assert.equal(BIXIE_IMAGE_ASSETS.bumpReminder.attachmentId, "1585747731933307062");
  assert.equal(BIXIE_IMAGE_ASSETS.bumpThanks.attachmentId, "1585747732310659153");
  assert.equal(BIXIE_IMAGE_ASSETS.honeypot.attachmentId, "1585747732692467753");
  assert.ok(BIXIE_IMAGE_ASSETS.bumpReminder.fallbackUrl.includes("/1578097808995782769/1585747731933307062/"));
  assert.ok(BIXIE_IMAGE_ASSETS.bumpThanks.fallbackUrl.includes("/1578097808995782769/1585747732310659153/"));
  assert.ok(BIXIE_IMAGE_ASSETS.honeypot.fallbackUrl.includes("/1578097808995782769/1585747732692467753/"));
  assert.deepEqual(BIXIE_IMAGE_ASSETS.honeypot.legacyAttachmentIds, ["1585645749721505974", "1585057676994412644"]);
  assert.equal(BIXIE_IMAGE_ASSETS.invitationBanner.attachmentId, "1586004263509958656");
  assert.equal(BIXIE_IMAGE_ASSETS.shopBanner.attachmentId, "1586004660932837476");
  assert.equal(BIXIE_IMAGE_ASSETS.workBanner.attachmentId, "1586006190423539764");
});

test("Discord image asset resolver refreshes signed links from the source channel", async () => {
  const channelId = "1567006532531658794";
  const assets = {
    reminder: { attachmentId: "1000000000000000001", fallbackUrl: "https://fallback.invalid/reminder.png" },
    thanks: { attachmentId: "1000000000000000002", fallbackUrl: "https://fallback.invalid/thanks.png" }
  };
  const attachments = new Map([
    ["1000000000000000001", { id: "1000000000000000001", url: "https://cdn.discordapp.com/fresh/reminder.png?ex=fresh" }],
    ["1000000000000000002", { id: "1000000000000000002", url: "https://cdn.discordapp.com/fresh/thanks.png?ex=fresh" }]
  ]);
  let fetchCalls = 0;
  const channel = { messages: { fetch: async () => {
    fetchCalls++;
    return new Map([["message-1", { id: "message-1", attachments }]]);
  } } };
  const client = { channels: { cache: new Map([[channelId, channel]]), fetch: async () => channel } };
  const resolve = createDiscordAttachmentAssetResolver({ channelId, assets, cacheTtlMs: 60_000, maxPages: 1 });

  assert.equal(await resolve(client, "reminder"), "https://cdn.discordapp.com/fresh/reminder.png?ex=fresh");
  assert.equal(await resolve(client, "thanks"), "https://cdn.discordapp.com/fresh/thanks.png?ex=fresh");
  assert.equal(fetchCalls, 1, "assets in the same channel share one refreshed lookup");
});

test("Discord image asset resolver falls back safely when an attachment is unavailable", async () => {
  const assets = { honey: { attachmentId: "1000000000000000003", fallbackUrl: "https://fallback.invalid/honey.png" } };
  const channel = { messages: { fetch: async () => new Map() } };
  const client = { channels: { cache: new Map([["channel", channel]]) } };
  const resolve = createDiscordAttachmentAssetResolver({ channelId: "channel", assets, cacheTtlMs: 60_000, maxPages: 1 });
  assert.equal(await resolve(client, "honey"), "https://fallback.invalid/honey.png");
});

test("Discord image asset resolver preserves a fallback if the source channel is inaccessible", async () => {
  const assets = { honey: { attachmentId: "1000000000000000004", fallbackUrl: "https://fallback.invalid/honey.png" } };
  const client = { channels: { cache: new Map(), fetch: async () => { throw new Error("Missing Access"); } } };
  const resolve = createDiscordAttachmentAssetResolver({ channelId: "channel", assets, cacheTtlMs: 60_000, maxPages: 1 });
  assert.equal(await resolve(client, "honey"), "https://fallback.invalid/honey.png");
});
