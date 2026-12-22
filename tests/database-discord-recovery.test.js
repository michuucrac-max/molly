import test from "node:test";
import assert from "node:assert/strict";

process.env.BIXIE_DISCORD_STORAGE_MODE = "shadow";
const { recoverDiscordStoredJson } = await import("../discordStorageRecovery.js");

test("recovers a missing JSON document from Discord and persists the recovered value", async () => {
  const expected = { source: "discord-mirror", enabled: true };
  const calls = [];
  const value = await recoverDiscordStoredJson("isolated-recovery-probe.json", null, {
    read: async key => {
      calls.push(["read", key]);
      return { found: true, value: expected, messageId: "synthetic-message" };
    },
    persist: async recovered => calls.push(["persist", recovered])
  });

  assert.deepEqual(value, expected);
  assert.deepEqual(calls, [
    ["read", "isolated-recovery-probe.json"],
    ["persist", expected]
  ]);
});

test("retries a document read deferred until the Discord client is ready", async () => {
  const fallback = { safe: "startup-fallback" };
  const deferredKeys = [];
  let persistCalls = 0;
  const value = await recoverDiscordStoredJson("deferred-probe.json", fallback, {
    read: async () => ({ found: false, value: null, deferred: true }),
    onDeferred: key => deferredKeys.push(key),
    persist: async () => { persistCalls++; }
  });

  assert.equal(value, fallback);
  assert.deepEqual(deferredKeys, ["deferred-probe.json"]);
  assert.equal(persistCalls, 0);
});

test("reports a real missing Discord document separately from a deferred read", async () => {
  const missingKeys = [];
  const value = await recoverDiscordStoredJson("missing-probe.json", { fallback: true }, {
    read: async () => ({ found: false, value: null }),
    onMissing: key => missingKeys.push(key)
  });

  assert.deepEqual(value, { fallback: true });
  assert.deepEqual(missingKeys, ["missing-probe.json"]);
});

test("does not persist or replace the fallback when Discord has no matching document", async () => {
  const fallback = { safe: "fallback" };
  let persistCalls = 0;
  const value = await recoverDiscordStoredJson("missing-probe.json", fallback, {
    read: async () => ({ found: false, value: null }),
    persist: async () => { persistCalls++; }
  });

  assert.equal(value, fallback);
  assert.equal(persistCalls, 0);
});

test("queues a successfully read Discord document when PostgreSQL is unavailable", async () => {
  const remoteValue = { restored: true, revision: 12 };
  const queued = [];
  const value = await recoverDiscordStoredJson("offline-postgres-probe.json", null, {
    read: async () => ({ found: true, value: remoteValue }),
    onFound: (key, recovered) => queued.push([key, recovered])
  });

  assert.deepEqual(value, remoteValue);
  assert.deepEqual(queued, [["offline-postgres-probe.json", remoteValue]]);
});

test("returns the fallback if Discord cannot be read", async () => {
  const fallback = { safe: true };
  const value = await recoverDiscordStoredJson("offline-probe.json", fallback, {
    read: async () => { throw new Error("synthetic Discord read failure"); }
  });

  assert.equal(value, fallback);
});

test("returns the fallback if persistence fails instead of claiming recovery", async () => {
  const fallback = { safe: "not-restored" };
  const value = await recoverDiscordStoredJson("write-failure-probe.json", fallback, {
    read: async () => ({ found: true, value: { recovered: true } }),
    persist: async () => { throw new Error("synthetic PostgreSQL write failure"); }
  });

  assert.equal(value, fallback);
});
