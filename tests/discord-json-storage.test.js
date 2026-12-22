import test from "node:test";
import assert from "node:assert/strict";
import { PermissionFlagsBits, ChannelType } from "discord.js";

process.env.BIXIE_STORAGE_SECRET = "test-secret-with-at-least-thirty-two-characters";
process.env.BIXIE_STORAGE_GUILD_ID = "123456789012345678";
process.env.BIXIE_DISCORD_STORAGE_MODE = "shadow";

const { configureDiscordJsonStorage, mirrorDiscordStoredJson, readDiscordStoredJson, flushDiscordJsonStorage } =
  await import("../discordJsonStorage.js");

test("Discord JSON runtime mirror encrypts, writes, reads and verifies a document", async () => {
  const botId = "999999999999999999";
  const guildId = process.env.BIXIE_STORAGE_GUILD_ID;
  const storedMessages = new Map();
  const files = new Map();
  let sequence = 0;
  let deletedMessages = 0;
  let historyFetches = 0;

  const channel = {
    id: "777777777777777777",
    name: "storage-backups",
    type: ChannelType.GuildText,
    topic: "BIXIE_STORAGE_V1|backups|private storage",
    permissionOverwrites: {
      cache: new Map([[guildId, { deny: { has: permission => permission === PermissionFlagsBits.ViewChannel } }]])
    },
    permissionsFor: () => ({ has: () => true }),
    messages: {
      fetch: async ({ limit = 100 } = {}) => {
        historyFetches++;
        return new Map([...storedMessages].slice(-limit).reverse());
      }
    },
    send: async payload => {
      const id = String(++sequence).padStart(18, "0");
      const bytes = Buffer.from(payload.files[0].attachment);
      const url = "https://discord.test/" + id;
      files.set(url, bytes);
      const message = {
        id,
        content: payload.content,
        author: { id: botId },
        createdTimestamp: sequence,
        attachments: { first: () => ({ url, size: bytes.length, name: payload.files[0].name }) },
        edit: async payload => {
          message.content = payload.content;
          const editedBytes = Buffer.from(payload.files[0].attachment);
          const editedUrl = "https://discord.test/" + id + "-edit-" + sequence;
          files.set(editedUrl, editedBytes);
          message.attachments = { first: () => ({ url: editedUrl, size: editedBytes.length, name: payload.files[0].name }) };
          return message;
        },
        delete: async () => { deletedMessages++; storedMessages.delete(id); }
      };
      storedMessages.set(id, message);
      return message;
    }
  };

  const client = {
    user: { id: botId },
    isReady: () => true,
    guilds: {
      fetch: async () => ({
        roles: { everyone: { id: guildId } },
        channels: { fetch: async () => {}, cache: { find: predicate => [channel].find(predicate) } }
      })
    }
  };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => ({
    ok: files.has(url),
    status: files.has(url) ? 200 : 404,
    arrayBuffer: async () => {
      const bytes = files.get(url);
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    }
  });

  try {
    configureDiscordJsonStorage(client);
    const intermediate = mirrorDiscordStoredJson("test-document.json", { count: 6 });
    const expected = { guilds: { "123456789012345678": { enabled: true } }, count: 7 };
    const initial = mirrorDiscordStoredJson("test-document.json", expected);
    await flushDiscordJsonStorage();
    await Promise.all([intermediate, initial]);
    assert.equal(storedMessages.size, 1);
    const restored = await readDiscordStoredJson("test-document.json");
    assert.equal(restored.found, true);
    assert.deepEqual(restored.value, expected);
    assert.match([...storedMessages.values()][0].content, /^BIXIE_RUNTIME_JSON_V1\|/);
    const updated = { guilds: { "123456789012345678": { enabled: false } }, count: 8 };
    const updateOne = mirrorDiscordStoredJson("test-document.json", { count: 7.5 });
    const secondary = mirrorDiscordStoredJson("second-document.json", { grouped: true });
    const updateLatest = mirrorDiscordStoredJson("test-document.json", updated);
    await flushDiscordJsonStorage();
    await Promise.all([updateOne, secondary, updateLatest]);
    assert.equal(storedMessages.size, 2, "one grouped flush stores each document once");
    assert.equal(deletedMessages, 0, "Bixie never deletes its own storage messages");
    assert.equal(historyFetches, 1, "the storage index avoids rescanning channel history for each document");
    const latest = await readDiscordStoredJson("test-document.json");
    assert.deepEqual(latest.value, updated);
    const second = await readDiscordStoredJson("second-document.json");
    assert.deepEqual(second.value, { grouped: true });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
