import fs from "node:fs";
import path from "node:path";
import { EmbedBuilder } from "discord.js";
import { BIXIE_COLORS, buildBixieFooterPayload } from "./bixiePresentation.js";
import { getBixieSystemEmoji, resolveBixieEmojiText } from "./emojiLibrary.js";

export const BIXIE_MESSAGE_VISUAL_MIGRATION_VERSION = "2026-12-25-bixie-visual-v1";
const DEFAULT_STORAGE_GUILD_ID = "1567006531738804224";
const STORAGE_CHANNEL_NAMES = new Set(["user-storage", "server-storage", "storage-backups"]);
const STORAGE_TOPIC_PREFIX = "BIXIE_STORAGE_V1|";
const MIGRATION_FILE = path.resolve("./.molly-data/bixie-message-visual-migration.json");
const LEGACY_BIXIE_COLORS = new Set([0xE8A8D8, 0xD9B5F5]);

function isBixieStorageChannel(channel) {
  if (!channel) return false;
  const name = String(channel.name || "").toLowerCase();
  const topic = String(channel.topic || "");
  return STORAGE_CHANNEL_NAMES.has(name) && topic.startsWith(STORAGE_TOPIC_PREFIX);
}

function startsWithEmoji(value) {
  return /^(?:<a?:[a-z0-9_]{2,32}:\d{17,20}>|\p{Extended_Pictographic})/u.test(String(value || "").trim());
}

/**
 * Only Bixie-owned embeds with the standard Bixie footer are eligible.
 * Admin-created embeds and unrelated bot messages are deliberately untouched.
 */
export function migrateBixieManagedEmbed(rawEmbed) {
  if (!rawEmbed || typeof rawEmbed !== "object") return null;
  const footerText = String(rawEmbed.footer?.text || "").trim();
  if (!/^Bixie(?:\s*[·—|:]|$)/i.test(footerText)) return null;

  const migrated = EmbedBuilder.from(rawEmbed);
  const original = migrated.toJSON();
  if (original.title) {
    const resolvedTitle = resolveBixieEmojiText(String(original.title));
    migrated.setTitle(startsWithEmoji(resolvedTitle)
      ? resolvedTitle.slice(0, 256)
      : (getBixieSystemEmoji("general", "✨") + " " + resolvedTitle).slice(0, 256));
  }
  if (original.description) migrated.setDescription(resolveBixieEmojiText(String(original.description)).slice(0, 4096));
  if (Array.isArray(original.fields) && original.fields.length) {
    migrated.setFields(original.fields.map(field => ({
      ...field,
      name: resolveBixieEmojiText(String(field.name || "")).slice(0, 256),
      value: resolveBixieEmojiText(String(field.value || "")).slice(0, 1024)
    })));
  }
  if (original.author?.name) {
    migrated.setAuthor({
      name: resolveBixieEmojiText(String(original.author.name)).slice(0, 256),
      ...(original.author.icon_url ? { iconURL: original.author.icon_url } : {}),
      ...(original.author.url ? { url: original.author.url } : {})
    });
  }
  if (LEGACY_BIXIE_COLORS.has(Number(original.color))) migrated.setColor(BIXIE_COLORS.brand);
  migrated.setFooter(buildBixieFooterPayload(footerText, "general"));

  const result = migrated.toJSON();
  return JSON.stringify(result) === JSON.stringify(original) ? null : result;
}

export function migrateBixieMessageContent(content) {
  const original = String(content ?? "");
  const resolved = resolveBixieEmojiText(original);
  return resolved === original ? null : resolved;
}

function readMigrationMarker() {
  try {
    const value = JSON.parse(fs.readFileSync(MIGRATION_FILE, "utf8"));
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

function writeMigrationMarker(stats) {
  fs.mkdirSync(path.dirname(MIGRATION_FILE), { recursive: true });
  const temporary = MIGRATION_FILE + ".tmp";
  fs.writeFileSync(temporary, JSON.stringify({
    version: BIXIE_MESSAGE_VISUAL_MIGRATION_VERSION,
    completedAt: new Date().toISOString(),
    stats
  }, null, 2), "utf8");
  fs.renameSync(temporary, MIGRATION_FILE);
}

function collectTextChannels(channels) {
  const result = new Map();
  for (const channel of channels.values()) {
    if (!channel?.messages?.fetch || !channel.isTextBased?.() || isBixieStorageChannel(channel)) continue;
    result.set(String(channel.id), channel);
  }
  return result;
}

export async function runBixieMessageVisualMigration(client, { force = false } = {}) {
  if (!client?.user?.id) return { skipped: true, reason: "client-not-ready" };
  const marker = readMigrationMarker();
  if (!force && marker.version === BIXIE_MESSAGE_VISUAL_MIGRATION_VERSION) {
    return { skipped: true, reason: "already-completed", stats: marker.stats || null };
  }

  const stats = { guilds: 0, channels: 0, scanned: 0, edited: 0, unchanged: 0, ignored: 0, failed: 0, skippedStorageGuilds: 0 };
  const storageGuildId = String(process.env.BIXIE_STORAGE_GUILD_ID || DEFAULT_STORAGE_GUILD_ID);
  for (const cachedGuild of client.guilds.cache.values()) {
    if (String(cachedGuild.id) === storageGuildId) {
      stats.skippedStorageGuilds++;
      continue;
    }
    const guild = await client.guilds.fetch(cachedGuild.id).catch(() => cachedGuild);
    if (!guild?.channels?.fetch) continue;
    const fetchedChannels = await guild.channels.fetch().catch(error => {
      stats.failed++;
      console.warn("[BIXIE][VISUAL-MIGRATION] No se pudo listar canales de " + guild.id + ":", error.message);
      return null;
    });
    if (!fetchedChannels) continue;

    const channels = collectTextChannels(fetchedChannels);
    for (const thread of guild.channels.cache.values()) {
      if (thread?.isThread?.() && thread.messages?.fetch && !isBixieStorageChannel(thread.parent)) {
        channels.set(String(thread.id), thread);
      }
    }
    try {
      const activeThreads = await guild.channels.fetchActiveThreads();
      for (const thread of activeThreads.threads.values()) {
        if (thread.messages?.fetch && !isBixieStorageChannel(thread.parent)) channels.set(String(thread.id), thread);
      }
    } catch {}

    stats.guilds++;
    for (const channel of channels.values()) {
      stats.channels++;
      let before;
      while (true) {
        let batch;
        try {
          batch = await channel.messages.fetch({ limit: 100, ...(before ? { before } : {}) });
        } catch (error) {
          stats.failed++;
          console.warn("[BIXIE][VISUAL-MIGRATION] No se pudo leer #" + (channel.name || channel.id) + " en " + guild.id + ":", error.message);
          break;
        }
        if (!batch.size) break;
        for (const message of batch.values()) {
          stats.scanned++;
          if (message.author?.id !== client.user.id || message.webhookId) {
            stats.ignored++;
            continue;
          }

          const nextContent = migrateBixieMessageContent(message.content);
          const originalEmbeds = message.embeds?.map(embed => embed.toJSON()) || [];
          const nextEmbeds = originalEmbeds.map(embed => migrateBixieManagedEmbed(embed) || embed);
          const embedsChanged = JSON.stringify(nextEmbeds) !== JSON.stringify(originalEmbeds);
          if (!nextContent && !embedsChanged) {
            stats.unchanged++;
            continue;
          }

          try {
            await message.edit({
              ...(nextContent !== null ? { content: nextContent } : {}),
              ...(embedsChanged ? { embeds: nextEmbeds } : {})
            });
            stats.edited++;
          } catch (error) {
            stats.failed++;
            console.warn("[BIXIE][VISUAL-MIGRATION] No se pudo actualizar el mensaje " + message.id + ":", error.message);
          }
        }
        const oldest = [...batch.values()].at(-1);
        if (!oldest?.id || oldest.id === before || batch.size < 100) break;
        before = oldest.id;
      }
    }
  }

  // This marker is local runtime metadata, not a database document.
  writeMigrationMarker(stats);
  console.info("[BIXIE][VISUAL-MIGRATION] Revisión terminada:", stats);
  return { skipped: false, stats };
}
