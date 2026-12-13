import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder } from "discord.js";
import { joinVoiceChannel, getVoiceConnection, createAudioPlayer, createAudioResource, AudioPlayerStatus, VoiceConnectionStatus, StreamType, entersState } from "@discordjs/voice";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";

const KEY = "tts-config.json";
const FILE = path.resolve("./tts-config.json");
const store = (isDatabaseReady() ? await getStoredJson(KEY, null).catch(() => null) : null) || (() => {
  try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { return { guilds: {} }; }
})();
store.guilds ||= {};
const queues = new Map();
const sessions = new Map();
const languages = [
  { name: "Spanish", value: "es" }, { name: "English", value: "en" },
  { name: "Japanese", value: "ja" }, { name: "Portuguese", value: "pt" },
  { name: "French", value: "fr" }, { name: "German", value: "de" }
];
function settings(id) {
  store.guilds[id] ||= { enabled: false, textChannelId: "", voiceChannelId: "", language: "es", speed: 1, volume: 80 };
  const s = store.guilds[id];
  s.language = languages.some(x => x.value === s.language) ? s.language : "es";
  s.speed = Math.max(.7, Math.min(1.3, Number(s.speed) || 1));
  s.volume = Math.max(10, Math.min(100, Number(s.volume) || 80));
  return s;
}
async function save() {
  const snapshot = structuredClone(store);
  if (isDatabaseReady()) await setStoredJson(KEY, snapshot).catch(e => console.error("[TTS] PostgreSQL:", e.message));
  const tmp = FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(snapshot, null, 2));
  fs.renameSync(tmp, FILE);
}
const embed = (title, description) => new EmbedBuilder().setColor(0xE8A8D8).setTitle(title).setDescription(description).setFooter({ text: "Molly • TTS" });
export const ttsSlashCommands = [
  new SlashCommandBuilder().setName("tts").setDescription("Read a selected text channel in a voice channel.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(s => s.setName("setup").setDescription("Choose the text and voice channels.")
      .addChannelOption(o => o.setName("text_channel").setDescription("Channel to read.").addChannelTypes(ChannelType.GuildText).setRequired(true))
      .addChannelOption(o => o.setName("voice_channel").setDescription("Channel where Molly speaks.").addChannelTypes(ChannelType.GuildVoice).setRequired(true))
      .addStringOption(o => o.setName("language").setDescription("Voice language.").addChoices(...languages).setRequired(false)))
    .addSubcommand(s => s.setName("start").setDescription("Start reading the configured channel."))
    .addSubcommand(s => s.setName("stop").setDescription("Stop TTS and disconnect Molly."))
    .addSubcommand(s => s.setName("settings").setDescription("Change TTS language, speed and volume.")
      .addStringOption(o => o.setName("language").setDescription("Voice language.").addChoices(...languages).setRequired(false))
      .addNumberOption(o => o.setName("speed").setDescription("Speech speed (0.7–1.3).").setMinValue(.7).setMaxValue(1.3).setRequired(false))
      .addIntegerOption(o => o.setName("volume").setDescription("Volume (10–100%).").setMinValue(10).setMaxValue(100).setRequired(false)))
    .addSubcommand(s => s.setName("status").setDescription("View the TTS configuration."))
    .toJSON()
];
async function connect(client, guildId, cfg = settings(guildId)) {
  const guild = client.guilds.cache.get(guildId);
  if (!guild) throw new Error("Molly no está en ese servidor.");
  const [text, voice] = await Promise.all([
    guild.channels.fetch(cfg.textChannelId).catch(() => null),
    guild.channels.fetch(cfg.voiceChannelId).catch(() => null)
  ]);
  if (!text || text.type !== ChannelType.GuildText || !voice || voice.type !== ChannelType.GuildVoice) throw new Error("Los canales configurados ya no son válidos.");
  const me = guild.members.me || await guild.members.fetchMe();
  const p = voice.permissionsFor(me);
  if (!p?.has(PermissionFlagsBits.ViewChannel) || !p?.has(PermissionFlagsBits.Connect) || !p?.has(PermissionFlagsBits.Speak)) throw new Error("Faltan permisos Ver canal, Conectar o Hablar.");
  const current = sessions.get(guildId);
  if (current?.voiceId === voice.id && current.connection.state.status !== VoiceConnectionStatus.Destroyed) return current;
  const existing = getVoiceConnection(guildId);
  if (existing && existing.joinConfig.channelId !== voice.id) existing.destroy();
  const connection = existing?.joinConfig.channelId === voice.id ? existing : joinVoiceChannel({ channelId: voice.id, guildId, adapterCreator: guild.voiceAdapterCreator, selfDeaf: false, selfMute: false });
  await entersState(connection, VoiceConnectionStatus.Ready, 20000);
  const player = createAudioPlayer();
  connection.subscribe(player);
  const session = { connection, player, voiceId: voice.id };
  sessions.set(guildId, session);
  connection.once(VoiceConnectionStatus.Destroyed, () => { if (sessions.get(guildId) === session) sessions.delete(guildId); });
  return session;
}
function cleanText(content) {
  return String(content || "").replace(/<@!?[0-9]+>/g, " mención ").replace(/<@&[0-9]+>/g, " rol ")
    .replace(/<# [0-9]+>/g, " canal ").replace(/https?:[^ ]+/gi, " enlace ")
    .replace(/[*_~|>#]/g, " ").replace(/\s+/g, " ").trim().slice(0, 300);
}
function chunks(text) {
  const out = []; let part = "";
  for (const word of text.split(/\s+/)) {
    if (part && (part + " " + word).length > 180) { out.push(part); part = word; }
    else part = part ? part + " " + word : word;
  }
  if (part) out.push(part);
  return out.slice(0, 2);
}
async function getAudio(text, cfg) {
  const url = new URL("https://translate.google.com/translate_tts");
  url.searchParams.set("ie", "UTF-8"); url.searchParams.set("client", "tw-ob");
  url.searchParams.set("tl", cfg.language); url.searchParams.set("ttsspeed", String(cfg.speed)); url.searchParams.set("q", text);
  const response = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0", "Referer": "https://translate.google.com/" }, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Servicio de voz HTTP " + response.status);
  const data = Buffer.from(await response.arrayBuffer());
  if (data.length < 100) throw new Error("Audio vacío.");
  return data;
}
function play(player, resource) {
  return new Promise((resolve, reject) => {
    const done = () => { player.off(AudioPlayerStatus.Idle, idle); player.off("error", failed); resolve(); };
    const failed = error => { player.off(AudioPlayerStatus.Idle, idle); player.off("error", failed); reject(error); };
    const idle = () => done();
    player.once(AudioPlayerStatus.Idle, idle); player.once("error", failed); player.play(resource);
  });
}
async function processQueue(client, guildId, queue) {
  if (queue.busy) return;
  queue.busy = true;
  try {
    while (queue.items.length && settings(guildId).enabled) {
      const text = queue.items.shift(), cfg = settings(guildId);
      try {
        const session = await connect(client, guildId, cfg);
        for (const part of chunks(text)) {
          const audio = await getAudio(part, cfg);
          const resource = createAudioResource(Readable.from([audio]), { inputType: StreamType.Arbitrary, inlineVolume: true });
          resource.volume?.setVolume(cfg.volume / 100);
          await play(session.player, resource);
        }
      } catch (error) { console.warn("[MOLLY][TTS]", error.message); }
    }
  } finally {
    queue.busy = false;
    if (!queue.items.length) queues.delete(guildId);
  }
}
export async function handleTtsMessage(message) {
  if (!message?.guild || message.author?.bot || message.webhookId || !message.content?.trim()) return false;
  const cfg = settings(message.guild.id);
  if (!cfg.enabled || message.channelId !== cfg.textChannelId || /^\s*(?:m;|\/)/i.test(message.content)) return false;
  const text = cleanText(message.content);
  if (!text) return false;
  const queue = queues.get(message.guild.id) || { items: [], busy: false };
  if (queue.items.length >= 8) queue.items.shift();
  queue.items.push(text); queues.set(message.guild.id, queue);
  void processQueue(message.client, message.guild.id, queue);
  return true;
}
export async function handleTtsSlash(i) {
  if (!i.isChatInputCommand() || i.commandName !== "tts") return false;
  if (!i.guild) { await i.reply({ content: "TTS solo funciona dentro de un servidor.", ephemeral: true }); return true; }
  if (!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild) && !i.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
    await i.reply({ content: "Necesitas Gestionar servidor para administrar TTS.", ephemeral: true }); return true;
  }
  const cfg = settings(i.guild.id), action = i.options.getSubcommand();
  if (action === "setup") {
    cfg.textChannelId = i.options.getChannel("text_channel").id;
    cfg.voiceChannelId = i.options.getChannel("voice_channel").id;
    cfg.language = i.options.getString("language") || "es"; cfg.enabled = true;
    await save();
    try {
      await connect(i.client, i.guild.id, cfg);
      await i.reply({ embeds: [embed("TTS configurado", "Molly leerá <#" + cfg.textChannelId + "> en <#" + cfg.voiceChannelId + ">.\nIdioma: " + cfg.language + " · Velocidad: " + cfg.speed + "x · Volumen: " + cfg.volume + "%")], ephemeral: true });
    } catch (error) { cfg.enabled = false; await save(); await i.reply({ content: "No pude iniciar TTS: " + error.message, ephemeral: true }); }
    return true;
  }
  if (action === "start") {
    if (!cfg.textChannelId || !cfg.voiceChannelId) { await i.reply({ content: "Primero configura TTS con /tts setup.", ephemeral: true }); return true; }
    cfg.enabled = true; await save();
    try { await connect(i.client, i.guild.id, cfg); await i.reply({ content: "TTS activado. Molly leerá <#" + cfg.textChannelId + ">.", ephemeral: true }); }
    catch (error) { cfg.enabled = false; await save(); await i.reply({ content: "No pude iniciar TTS: " + error.message, ephemeral: true }); }
    return true;
  }
  if (action === "stop") {
    cfg.enabled = false; await save();
    const queue = queues.get(i.guild.id); if (queue) { queue.items.length = 0; queues.delete(i.guild.id); }
    const session = sessions.get(i.guild.id);
    if (session) { session.player.stop(true); session.connection.destroy(); sessions.delete(i.guild.id); }
    else getVoiceConnection(i.guild.id)?.destroy();
    await i.reply({ content: "TTS detenido. La configuración se conserva.", ephemeral: true }); return true;
  }
  if (action === "settings") {
    const language = i.options.getString("language"), speed = i.options.getNumber("speed"), volume = i.options.getInteger("volume");
    if (language) cfg.language = language;
    if (speed !== null) cfg.speed = speed;
    if (volume !== null) cfg.volume = volume;
    await save();
  }
  const label = ({ es: "Español", en: "English", ja: "日本語", pt: "Português", fr: "Français", de: "Deutsch" })[cfg.language] || cfg.language;
  await i.reply({ embeds: [embed("Configuración de TTS", "**Estado:** " + (cfg.enabled ? "Activado" : "Detenido") + "\n**Canal de texto:** " + (cfg.textChannelId ? "<#" + cfg.textChannelId + ">" : "Sin configurar") + "\n**Canal de voz:** " + (cfg.voiceChannelId ? "<#" + cfg.voiceChannelId + ">" : "Sin configurar") + "\n**Idioma:** " + label + "\n**Velocidad:** " + cfg.speed + "x\n**Volumen:** " + cfg.volume + "%")], ephemeral: true });
  return true;
}
export async function initializeTts(client) {
  for (const [guildId, cfg] of Object.entries(store.guilds)) if (cfg.enabled && cfg.textChannelId && cfg.voiceChannelId) {
    try { await connect(client, guildId, settings(guildId)); }
    catch (error) { console.warn("[MOLLY][TTS] No se pudo reconectar en " + guildId + ":", error.message); }
  }
}
export function stopTts() {
  for (const queue of queues.values()) queue.items.length = 0;
  queues.clear();
  for (const session of sessions.values()) { try { session.player.stop(true); session.connection.destroy(); } catch {} }
  sessions.clear();
}
