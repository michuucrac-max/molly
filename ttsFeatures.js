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
    .addSubcommand(s => s.setName("speak").setDescription("Speak a text message in the configured voice channel.")
      .addStringOption(o => o.setName("text").setDescription("Text Molly should say.").setMaxLength(300).setRequired(true)))
    .toJSON()
];
async function connect(client, guildId, cfg = settings(guildId)) {
  const guild = client.guilds.cache.get(guildId);
  if (!guild) throw new Error("Molly no está en ese servidor.");
  const [text, voice] = await Promise.all([
    guild.channels.fetch(cfg.textChannelId).catch(() => null),
    guild.channels.fetch(cfg.voiceChannelId).catch(() => null)
  ]);
  if (!text || text.type !== ChannelType.GuildText || !voice || voice.type !== ChannelType.GuildVoice) {
    throw new Error("Los canales configurados ya no son válidos.");
  }
  const me = guild.members.me || await guild.members.fetchMe();
  const p = voice.permissionsFor(me);
  if (!p?.has(PermissionFlagsBits.ViewChannel) || !p?.has(PermissionFlagsBits.Connect) || !p?.has(PermissionFlagsBits.Speak)) {
    throw new Error("Faltan permisos Ver canal, Conectar o Hablar.");
  }

  const current = sessions.get(guildId);
  if (current?.voiceId === voice.id && current.connection.state.status !== VoiceConnectionStatus.Destroyed) {
    try {
      await entersState(current.connection, VoiceConnectionStatus.Ready, 10000);
      return current;
    } catch {
      current.connection.destroy();
      sessions.delete(guildId);
    }
  }

  const existing = getVoiceConnection(guildId);
  let connection = existing;
  if (!connection || connection.joinConfig.channelId !== voice.id) {
    if (connection) connection.destroy();
    connection = joinVoiceChannel({
      channelId: voice.id,
      guildId,
      adapterCreator: guild.voiceAdapterCreator,
      selfDeaf: false,
      selfMute: false
    });
  }
  await entersState(connection, VoiceConnectionStatus.Ready, 20000);

  const player = createAudioPlayer();
  connection.subscribe(player);
  const session = { connection, player, voiceId: voice.id };
  sessions.set(guildId, session);
  connection.once(VoiceConnectionStatus.Destroyed, () => {
    if (sessions.get(guildId) === session) sessions.delete(guildId);
  });
  return session;
}
function cleanText(content) {
  return String(content || "").replace(/<@!?[0-9]+>/g, " mención ").replace(/<@&[0-9]+>/g, " rol ")
    .replace(/<#[0-9]+>/g, " canal ").replace(/https?:[^ ]+/gi, " enlace ")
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
    let settled = false;
    const cleanup = () => {
      clearTimeout(timer);
      player.off(AudioPlayerStatus.Idle, idle);
      player.off("error", failed);
    };
    const done = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    };
    const failed = error => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };
    const idle = () => done();
    const timer = setTimeout(() => failed(new Error("La reproducción de audio superó el tiempo esperado.")), 35000);
    timer.unref?.();
    player.once(AudioPlayerStatus.Idle, idle);
    player.once("error", failed);
    try { player.play(resource); } catch (error) { failed(error); }
  });
}

async function speakText(client, guildId, text) {
  const cfg = settings(guildId);
  const session = await connect(client, guildId, cfg);
  const parts = chunks(cleanText(text));
  if (!parts.length) throw new Error("No hay texto para reproducir.");
  for (const part of parts) {
    const audio = await getAudio(part, cfg);
    const resource = createAudioResource(Readable.from([audio]), {
      inputType: StreamType.Arbitrary,
      inlineVolume: true
    });
    resource.volume?.setVolume(cfg.volume / 100);
    await play(session.player, resource);
  }
}

async function processQueue(client, guildId, queue) {
  if (queue.busy) return;
  queue.busy = true;
  try {
    while (queue.items.length && settings(guildId).enabled) {
      const job = queue.items.shift();
      const text = typeof job === "string" ? job : job.text;
      try {
        await speakText(client, guildId, text);
        job?.resolve?.();
      } catch (error) {
        job?.reject?.(error);
        console.warn("[MOLLY][TTS]", error.message);
      }
    }
  } finally {
    queue.busy = false;
    if (!queue.items.length) queues.delete(guildId);
  }
}

function enqueueSpeech(client, guildId, text) {
  return new Promise((resolve, reject) => {
    const queue = queues.get(guildId) || { items: [], busy: false };
    if (queue.items.length >= 8) {
      const dropped = queue.items.shift();
      dropped?.reject?.(new Error("La cola de TTS está llena; se descartó el mensaje más antiguo."));
    }
    queue.items.push({ text, resolve, reject });
    queues.set(guildId, queue);
    void processQueue(client, guildId, queue);
  });
}

export async function handleTtsMessage(message) {
  if (!message?.guild || message.author?.bot || message.webhookId || !message.content?.trim()) return false;
  const cfg = settings(message.guild.id);
  if (!cfg.enabled || message.channelId !== cfg.textChannelId || /^\s*(?:m;|\/)/i.test(message.content)) return false;
  const text = cleanText(message.content);
  if (!text) return false;
  void enqueueSpeech(message.client, message.guild.id, text).catch(error => {
    console.warn("[MOLLY][TTS] No se pudo leer un mensaje:", error.message);
  });
  return true;
}
export async function handleTtsSlash(i) {
  if (!i.isChatInputCommand() || i.commandName !== "tts") return false;
  if (!i.guild) {
    await i.reply({ content: "TTS solo funciona dentro de un servidor.", ephemeral: true });
    return true;
  }

  const guildId = i.guild.id;
  const cfg = settings(guildId);
  const action = i.options.getSubcommand();

  if (action === "speak") {
    if (!cfg.enabled || !cfg.voiceChannelId) {
      await i.reply({ content: "TTS no está activo. Pide a un administrador que lo configure con /tts setup.", ephemeral: true });
      return true;
    }
    const member = await i.guild.members.fetch(i.user.id).catch(() => null);
    if (!member?.voice?.channelId || member.voice.channelId !== cfg.voiceChannelId) {
      await i.reply({ content: "Entra al canal de voz configurado para TTS antes de usar esta opción.", ephemeral: true });
      return true;
    }
    const text = cleanText(i.options.getString("text", true));
    if (!text) {
      await i.reply({ content: "Escribe un texto válido para reproducir.", ephemeral: true });
      return true;
    }
    await i.deferReply({ ephemeral: true });
    try {
      await enqueueSpeech(i.client, guildId, text);
      await i.editReply("TTS reprodujo el texto en <#" + cfg.voiceChannelId + ">.");
    } catch (error) {
      await i.editReply("No pude reproducir el audio: " + error.message);
    }
    return true;
  }

  if (!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild) &&
      !i.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
    await i.reply({ content: "Necesitas Gestionar servidor para administrar TTS.", ephemeral: true });
    return true;
  }

  if (action === "setup") {
    cfg.textChannelId = i.options.getChannel("text_channel").id;
    cfg.voiceChannelId = i.options.getChannel("voice_channel").id;
    cfg.language = i.options.getString("language") || "es";
    cfg.enabled = true;
    await save();
    await i.deferReply({ ephemeral: true });
    try {
      await connect(i.client, guildId, cfg);
    } catch (error) {
      cfg.enabled = false;
      await save();
      await i.editReply("No pude conectar TTS: " + error.message);
      return true;
    }
    try {
      await enqueueSpeech(i.client, guildId, "TTS configurado correctamente. Molly ya puede leer este canal.");
      await i.editReply("TTS configurado y probado. Molly leerá <#" + cfg.textChannelId + "> en <#" + cfg.voiceChannelId + ">.\nIdioma: " + cfg.language + " · Velocidad: " + cfg.speed + "x · Volumen: " + cfg.volume + "%");
    } catch (error) {
      await i.editReply("Molly se conectó a <#" + cfg.voiceChannelId + ">, pero la prueba de voz falló: " + error.message + ". Revisa los registros de TTS.");
    }
    return true;
  }

  if (action === "start") {
    if (!cfg.textChannelId || !cfg.voiceChannelId) {
      await i.reply({ content: "Primero configura TTS con /tts setup.", ephemeral: true });
      return true;
    }
    cfg.enabled = true;
    await save();
    await i.deferReply({ ephemeral: true });
    try {
      await connect(i.client, guildId, cfg);
    } catch (error) {
      cfg.enabled = false;
      await save();
      await i.editReply("No pude conectar TTS: " + error.message);
      return true;
    }
    try {
      await enqueueSpeech(i.client, guildId, "TTS activado. Ya puedo leer los mensajes del canal configurado.");
      await i.editReply("TTS activado y probado. Estoy leyendo <#" + cfg.textChannelId + "> en <#" + cfg.voiceChannelId + ">.");
    } catch (error) {
      await i.editReply("Molly se conectó, pero no pudo reproducir la prueba de voz: " + error.message);
    }
    return true;
  }

  if (action === "stop") {
    cfg.enabled = false;
    await save();
    const queue = queues.get(guildId);
    if (queue) {
      for (const job of queue.items) job?.reject?.(new Error("TTS fue detenido."));
      queue.items.length = 0;
      queues.delete(guildId);
    }
    const session = sessions.get(guildId);
    if (session) {
      session.player.stop(true);
      session.connection.destroy();
      sessions.delete(guildId);
    } else {
      getVoiceConnection(guildId)?.destroy();
    }
    await i.reply({ content: "TTS detenido. La configuración se conserva.", ephemeral: true });
    return true;
  }

  if (action === "settings") {
    const language = i.options.getString("language");
    const speed = i.options.getNumber("speed");
    const volume = i.options.getInteger("volume");
    if (language) cfg.language = language;
    if (speed !== null) cfg.speed = speed;
    if (volume !== null) cfg.volume = volume;
    await save();
  }

  const label = ({ es: "Español", en: "English", ja: "日本語", pt: "Português", fr: "Français", de: "Deutsch" })[cfg.language] || cfg.language;
  await i.reply({
    embeds: [embed("Configuración de TTS",
      "**Estado:** " + (cfg.enabled ? "Activado" : "Detenido") +
      "\n**Canal de texto:** " + (cfg.textChannelId ? "<#" + cfg.textChannelId + ">" : "Sin configurar") +
      "\n**Canal de voz:** " + (cfg.voiceChannelId ? "<#" + cfg.voiceChannelId + ">" : "Sin configurar") +
      "\n**Idioma:** " + label + "\n**Velocidad:** " + cfg.speed + "x\n**Volumen:** " + cfg.volume + "%")]
    , ephemeral: true
  });
  return true;
}
export async function initializeTts(client) {
  for (const [guildId, cfg] of Object.entries(store.guilds)) if (cfg.enabled && cfg.textChannelId && cfg.voiceChannelId) {
    try {
      await connect(client, guildId, settings(guildId));
      void enqueueSpeech(client, guildId, "TTS reactivado. Molly está lista para leer mensajes.")
        .catch(error => console.warn("[MOLLY][TTS] Falló la prueba al reconectar en " + guildId + ":", error.message));
    } catch (error) {
      console.warn("[MOLLY][TTS] No se pudo reconectar en " + guildId + ":", error.message);
    }
  }
}
export function stopTts() {
  for (const queue of queues.values()) queue.items.length = 0;
  queues.clear();
  for (const session of sessions.values()) { try { session.player.stop(true); session.connection.destroy(); } catch {} }
  sessions.clear();
}
