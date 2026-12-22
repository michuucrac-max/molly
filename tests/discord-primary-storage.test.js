import test from "node:test";
import assert from "node:assert/strict";
import { PermissionFlagsBits, ChannelType } from "discord.js";

process.env.BIXIE_STORAGE_BACKEND = "discord";
process.env.BIXIE_STORAGE_SECRET = "test-secret-with-at-least-thirty-two-characters";
process.env.BIXIE_STORAGE_GUILD_ID = "123456789012345678";
delete process.env.DATABASE_URL;

const {
  configureDiscordJsonStorage,
  readDiscordStoredJson,
  flushDiscordJsonStorage
} = await import("../discordJsonStorage.js");
const {
  getStoredJson,
  setStoredJson,
  isDatabaseReady,
  isPostgresReady
} = await import("../database.js");

test("Discord is the primary database and edits existing encrypted documents", async () => {
  const botId = "999999999999999999";
  const guildId = process.env.BIXIE_STORAGE_GUILD_ID;
  const storedMessages = new Map();
  const files = new Map();
  let sequence = 0;
  let deletedMessages = 0;
  let historyFetches = 0;

  const makeMessage = (id, payload) => {
    const bytes = Buffer.from(payload.files[0].attachment);
    const url = "https://discord.test/" + id + "-" + sequence;
    files.set(url, bytes);
    const message = {
      id,
      content: payload.content,
      author: { id: botId },
      createdTimestamp: sequence,
      attachments: { first: () => ({ url, size: bytes.length, name: payload.files[0].name }) },
      edit: async nextPayload => {
        message.content = nextPayload.content;
        const nextBytes = Buffer.from(nextPayload.files[0].attachment);
        const nextUrl = "https://discord.test/" + id + "-edit-" + (++sequence);
        files.set(nextUrl, nextBytes);
        message.attachments = {
          first: () => ({ url: nextUrl, size: nextBytes.length, name: nextPayload.files[0].name })
        };
        return message;
      },
      delete: async () => {
        deletedMessages++;
        storedMessages.delete(id);
      }
    };
    return message;
  };

  const channel = {
    id: "777777777777777777",
    name: "storage-backups",
    type: ChannelType.GuildText,
    topic: "BIXIE_STORAGE_V1|backups|private storage",
    permissionOverwrites: {
      cache: new Map([[guildId, {
        deny: { has: permission => permission === PermissionFlagsBits.ViewChannel }
      }]])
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
      const message = makeMessage(id, payload);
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
        channels: {
          fetch: async () => {},
          cache: { find: predicate => [channel].find(predicate) }
        }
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
    assert.equal(isDatabaseReady(), false, "Discord remains unavailable until the protected channel is verified");
    assert.equal(isPostgresReady(), false);

    const emptyProbe = await readDiscordStoredJson("primary-test.json");
    assert.equal(emptyProbe.found, false);
    assert.equal(isDatabaseReady(), true, "the protected Discord channel is now verified");

    const firstWrite = setStoredJson("primary-test.json", { count: 1 });
    await flushDiscordJsonStorage();
    await firstWrite;
    assert.equal(storedMessages.size, 1);
    assert.deepEqual(await getStoredJson("primary-test.json", null), { count: 1 });

    const secondWrite = setStoredJson("primary-test.json", { count: 2 });
    await flushDiscordJsonStorage();
    await secondWrite;
    assert.equal(storedMessages.size, 1, "updating a key edits its existing Discord message");
    assert.deepEqual(await getStoredJson("primary-test.json", null), { count: 2 });
    assert.equal(deletedMessages, 0, "the primary migration never deletes storage messages");
    assert.equal(historyFetches, 1, "document lookup reuses the channel history index");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
