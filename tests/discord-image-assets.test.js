import test from "node:test";
import assert from "node:assert/strict";
import { createDiscordAttachmentAssetResolver } from "../discordImageAssets.js";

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
