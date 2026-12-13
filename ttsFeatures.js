import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { EdgeTTS } from "node-edge-tts";
import {
  EmbedBuilder,
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType
} from "discord.js";
import {
  joinVoiceChannel,
  getVoiceConnection,
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  VoiceConnectionStatus,
  StreamType,
  entersState
} from "@discordjs/voice";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";

const KEY = "tts-config.json";
const FILE = path.resolve("./tts-config.json");
const store = (isDatabaseReady()
  ? await getStoredJson(KEY, null).catch(() => null)
  : null) || (() => {
    try { return JSON.parse(fs.readFileSync(FILE, "utf8")); }
    catch { return { users: {} }; }
  })();

store.users ||= {};
// Older builds stored server-wide channel settings in guilds. They remain legacy data.
// The new voice preferences are keyed by Discord user ID.
const queues = new Map();
const sessions = new Map();

const languages = [
  { name: "Español (Colombia)", value: "es-CO" },
  { name: "Español (Argentina)", value: "es-AR" },
  { name: "English (US)", value: "en-US" },
  { name: "日本語", value: "ja-JP" },
  { name: "Português (Brasil)", value: "pt-BR" },
  { name: "Français", value: "fr-FR" },
  { name: "Deutsch", value: "de-DE" }
];


const ttsCommand = new SlashCommandBuilder()
  .setName("tts")
  .setDescription("Configura tu lector de voz personal de Molly.")
  .setIntegrationTypes(0)
  .setContexts(0)
  .addSubcommand(command => command.setName("enable").setDescription("Activa tu TTS personal."))
  .addSubcommand(command => command.setName("disable").setDescription("Desactiva tu TTS personal."))
  .addSubcommand(command => command.setName("language").setDescription("Elige el idioma de tu voz.")
    .addStringOption(option => option.setName("idioma").setDescription("Idioma que utilizará Molly.").setRequired(true)
      .addChoices(...languages.map(language => ({ name: language.name, value: language.value })))))
  .addSubcommand(command => command.setName("voice").setDescription("Elige el tipo de voz.")
    .addStringOption(option => option.setName("voz").setDescription("Tipo de voz que utilizará Molly.").setRequired(true)
      .addChoices({ name: "Femenina", value: "female" }, { name: "Masculina", value: "male" }, { name: "Grave", value: "deep" })))
  .addSubcommand(command => command.setName("status").setDescription("Consulta tu configuración de TTS."))
  .addSubcommand(command => command.setName("test").setDescription("Reproduce una prueba en tu canal de voz."));

export const ttsSlashCommands = [ttsCommand.toJSON()];

const voiceTypes = [
  { name: "Femenina", value: "female" },
  { name: "Masculina", value: "male" },
  { name: "Grave", value: "deep" }
];

const VOICES = {
  "es-CO": { female: "es-CO-SalomeNeural", male: "es-CO-GonzaloNeural" },
  "es-AR": { female: "es-AR-ElenaNeural", male: "es-AR-TomasNeural" },
  "en-US": { female: "en-US-AriaNeural", male: "en-US-GuyNeural" },
  "ja-JP": { female: "ja-JP-NanamiNeural", male: "ja-JP-KeitaNeural" },
  "pt-BR": { female: "pt-BR-FranciscaNeural", male: "pt-BR-AntonioNeural" },
  "fr-FR": { female: "fr-FR-YvetteNeural", male: "fr-FR-MauriceNeural" },
  "de-DE": { female: "de-DE-KatjaNeural", male: "de-DE-ConradNeural" }
};

function settings(userId) {
  const id = String(userId);
  store.users[id] ||= { enabled: false, language: "es-CO", voice: "female" };
  const prefs = store.users[id];
  if (!languages.some(option => option.value === prefs.language)) prefs.language = "es-CO";
  if (!["female", "male", "deep"].includes(prefs.voice)) prefs.voice = "female";
  prefs.enabled = Boolean(prefs.enabled);
  return prefs;
}

async function save() {
  const snapshot = structuredClone(store);
  if (isDatabaseReady()) {
    await setStoredJson(KEY, snapshot).catch(error => {
      console.error("[MOLLY][TTS] No se pudo guardar la configuración en PostgreSQL:", error.message);
    });
  }
  const tmp = FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(snapshot, null, 2));
  fs.renameSync(tmp, FILE);
}

const embed = (title, description) => new EmbedBuilder()
  .setColor(0xE8A8D8)
  .setTitle(title)
  .setDescription(description)
  .setFooter({ text: "Molly • TTS personal" });

function cleanText(content) {
  return String(content || "")
    .replace(/<@!?[0-9]+>/g, " mención ")
    .replace(/<@&[0-9]+>/g, " rol ")
    .replace(/<#[0-9]+>/g, " canal ")
    .replace(/https?:[^ ]+/gi, " enlace ")
    .replace(/[*_~|>#]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 280);
}


async function connect(client, guildId, voiceChannelId) {
  const guild = client.guilds.cache.get(String(guildId));
  if (!guild) throw new Error("Molly no está disponible en este servidor.");

  const voice = await guild.channels.fetch(String(voiceChannelId)).catch(() => null);
  if (!voice || voice.type !== ChannelType.GuildVoice) {
    throw new Error("No encuentro el canal de voz al que estás conectado.");
  }

  const me = guild.members.me || await guild.members.fetchMe();
  const permissions = voice.permissionsFor(me);
  if (!permissions?.has(PermissionFlagsBits.ViewChannel) ||
      !permissions?.has(PermissionFlagsBits.Connect) ||
      !permissions?.has(PermissionFlagsBits.Speak)) {
    throw new Error("Molly necesita permisos para ver, conectar y hablar en ese canal.");
  }

  const current = sessions.get(String(guildId));
  if (current?.voiceId === voice.id &&
      current.connection.state.status !== VoiceConnectionStatus.Destroyed) {
    try {
      await entersState(current.connection, VoiceConnectionStatus.Ready, 10000);
      return current;
    } catch {
      current.connection.destroy();
      sessions.delete(String(guildId));
    }
  }

  const existing = getVoiceConnection(String(guildId));
  let connection = existing;
  if (!connection || connection.joinConfig.channelId !== voice.id) {
    if (connection) connection.destroy();
    connection = joinVoiceChannel({
      channelId: voice.id,
      guildId: String(guildId),
      adapterCreator: guild.voiceAdapterCreator,
      selfDeaf: false,
      selfMute: false
    });
  }

  await entersState(connection, VoiceConnectionStatus.Ready, 20000);
  const player = createAudioPlayer();
  connection.subscribe(player);

  const session = { connection, player, voiceId: voice.id };
  sessions.set(String(guildId), session);
  connection.once(VoiceConnectionStatus.Destroyed, () => {
    if (sessions.get(String(guildId)) === session) sessions.delete(String(guildId));
  });
  return session;
}

async function getAudio(text, prefs) {
  const voiceType = prefs.voice === "deep" ? "male" : prefs.voice;
  const voice = VOICES[prefs.language]?.[voiceType] || VOICES["es-CO"].female;
  let lastError;

  // El proveedor puede cortar la conexión durante la síntesis. Reintentar
  // con una instancia nueva evita reutilizar un stream abortado.
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const engine = new EdgeTTS({
        voice,
        lang: prefs.language,
        outputFormat: "audio-24khz-48kbitrate-mono-mp3",
        pitch: prefs.voice === "deep" ? "-18%" : "default",
        rate: "default",
        volume: "default",
        timeout: 60000
      });
      const chunks = [];
      for await (const part of engine.streamAudio(text)) {
        if (Buffer.isBuffer(part)) chunks.push(part);
      }
      const audio = Buffer.concat(chunks);
      if (audio.length < 100) throw new Error("El servicio de voz devolvió audio vacío.");
      return audio;
    } catch (error) {
      lastError = error;
      const aborted = error?.name === "AbortError" ||
        error?.code === "ABORT_ERR" ||
        /operation was aborted|aborted|timeout/i.test(String(error?.message || ""));
      if (!aborted || attempt === 2) break;
      await new Promise(resolve => setTimeout(resolve, 700));
    }
  }

  if (lastError?.name === "AbortError" || lastError?.code === "ABORT_ERR" ||
      /operation was aborted|aborted/i.test(String(lastError?.message || ""))) {
    throw new Error("El servicio de voz interrumpió la generación después de dos intentos.");
  }
  throw lastError || new Error("No se pudo generar el audio.");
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
    const timer = setTimeout(() => failed(new Error("La reproducción de voz superó el tiempo esperado.")), 45000);
    timer.unref?.();
    player.once(AudioPlayerStatus.Idle, idle);
    player.once("error", failed);
    try { player.play(resource); } catch (error) { failed(error); }
  });
}

async function speakText(client, guildId, voiceChannelId, text, prefs) {
  const session = await connect(client, guildId, voiceChannelId);
  const audio = await getAudio(cleanText(text), prefs);
  const resource = createAudioResource(Readable.from([audio]), {
    inputType: StreamType.Arbitrary,
    inlineVolume: true
  });
  resource.volume?.setVolume(0.85);
  await play(session.player, resource);
}

async function processQueue(client, guildId, queue) {
  if (queue.busy) return;
  queue.busy = true;
  try {
    while (queue.items.length) {
      const job = queue.items.shift();
      if (!settings(job.userId).enabled) {
        job.reject?.(new Error("TTS está desactivado para este usuario."));
        continue;
      }
      try {
        await speakText(client, guildId, job.voiceChannelId, job.text, job.prefs);
        job.resolve?.();
      } catch (error) {
        job.reject?.(error);
        console.warn("[MOLLY][TTS]", error.message);
      }
    }
  } finally {
    queue.busy = false;
    if (!queue.items.length) queues.delete(String(guildId));
  }
}

function enqueueSpeech(client, guildId, job) {
  return new Promise((resolve, reject) => {
    const id = String(guildId);
    const queue = queues.get(id) || { items: [], busy: false };
    if (queue.items.length >= 20) {
      const dropped = queue.items.shift();
      dropped?.reject?.(new Error("La cola de TTS alcanzó su límite."));
    }
    queue.items.push({ ...job, resolve, reject });
    queues.set(id, queue);
    void processQueue(client, id, queue);
  });
}

function voiceLabel(type) {
  return ({ female: "Femenina", male: "Masculina", deep: "Grave" })[type] || "Femenina";
}

function languageLabel(value) {
  return languages.find(option => option.value === value)?.name || "Español (Colombia)";
}

function statusText(prefs) {
  return "**Estado:** " + (prefs.enabled ? "Activado" : "Desactivado") +
    "\n**Idioma:** " + languageLabel(prefs.language) +
    "\n**Voz:** " + voiceLabel(prefs.voice) +
    "\n\nTus preferencias se guardan en tu cuenta y se aplican en todos los servidores.";
}

export async function handleTtsMessage(message, prefix = "m;") {
  if (!message?.guild || message.author?.bot || message.webhookId || message.system) return false;

  const rawText = String(message.content || "").trim();
  if (!rawText) return false;

  // Los comandos siguen siendo comandos: nunca se leen como mensajes normales.
  const activePrefix = String(prefix || "m;").toLowerCase();
  if (activePrefix && rawText.toLowerCase().startsWith(activePrefix)) return false;

  const prefs = settings(message.author.id);
  if (!prefs.enabled) return false;

  const text = cleanText(rawText);
  if (!text) return false;

  const member = message.member || await message.guild.members.fetch(message.author.id).catch(() => null);
  const voiceChannelId = member?.voice?.channelId;
  // Solo se leen los mensajes de usuarios que estén conectados a voz.
  if (!voiceChannelId) return false;

  void enqueueSpeech(message.client, message.guild.id, {
    userId: message.author.id,
    voiceChannelId,
    text,
    prefs: { ...prefs }
  }).catch(error => {
    console.warn("[MOLLY][TTS] No se pudo reproducir el mensaje:", error.message);
  });
  return true;
}


export async function handleTtsSlash(interaction) {
  if (!interaction?.isChatInputCommand?.() || interaction.commandName !== "tts") return false;
  if (!interaction.guild) {
    await interaction.reply({ content: "El TTS funciona dentro de un servidor y utiliza el canal de voz al que estás conectado.", ephemeral: true });
    return true;
  }
  const prefs = settings(interaction.user.id);
  const action = interaction.options.getSubcommand();
  if (action === "enable") {
    prefs.enabled = true;
    await save();
    await interaction.reply({ content: "Tu TTS personal está activado. Entra a un canal de voz y Molly leerá automáticamente tus mensajes de texto.", ephemeral: true });
    return true;
  }
  if (action === "disable") {
    prefs.enabled = false;
    for (const queue of queues.values()) queue.items = queue.items.filter(job => job.userId !== interaction.user.id);
    await save();
    await interaction.reply({ content: "Tu TTS personal está desactivado. Tus preferencias de idioma y voz se conservaron.", ephemeral: true });
    return true;
  }
  if (action === "language") {
    prefs.language = interaction.options.getString("idioma", true);
    await save();
    await interaction.reply({ content: "El idioma de tu TTS se guardó correctamente: **" + languageLabel(prefs.language) + "**.", ephemeral: true });
    return true;
  }
  if (action === "voice") {
    prefs.voice = interaction.options.getString("voz", true);
    await save();
    await interaction.reply({ content: "La voz de tu TTS se guardó correctamente: **" + voiceLabel(prefs.voice) + "**.", ephemeral: true });
    return true;
  }
  if (action === "status") {
    await interaction.reply({ embeds: [embed("Tu configuración de TTS", statusText(prefs))], ephemeral: true });
    return true;
  }
  if (action === "test") {
    if (!prefs.enabled) {
      await interaction.reply({ content: "Primero activa tu TTS con **/tts enable**.", ephemeral: true });
      return true;
    }
    const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
    const voiceChannelId = member?.voice?.channelId;
    if (!voiceChannelId) {
      await interaction.reply({ content: "Entra a un canal de voz antes de probar el TTS.", ephemeral: true });
      return true;
    }
    await interaction.reply({ content: "Enviando una prueba de voz a <#" + voiceChannelId + ">.", ephemeral: true });
    void enqueueSpeech(interaction.client, interaction.guild.id, {
      userId: interaction.user.id, voiceChannelId,
      text: "Esta es una prueba de tu voz de Molly.", prefs: { ...prefs }
    }).catch(error => {
      console.warn("[MOLLY][TTS] Slash test failed:", error.message);
      interaction.followUp({ content: "No pude reproducir la prueba: " + error.message, ephemeral: true }).catch(() => {});
    });
    return true;
  }
  return false;
}

export async function handleTtsPrefix(message, command, args = []) {
  if (String(command||"").toLowerCase() !== "tts") return false;
  const normalize=value=>String(value||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  const action=normalize(args[0]||"status");
  const prefs=settings(message.author.id);
  if(["enable","activar","on"].includes(action)){
    prefs.enabled=true;await save();
    await message.reply("Tu TTS personal está activado. Entra a un canal de voz y Molly leerá automáticamente tus mensajes de texto.");
    return true;
  }
  if(["disable","desactivar","off"].includes(action)){
    prefs.enabled=false;
    for(const queue of queues.values())queue.items=queue.items.filter(job=>job.userId!==message.author.id);
    await save();
    await message.reply("Tu TTS personal está desactivado. Conservamos tus preferencias de idioma y voz.");
    return true;
  }
  if(["language","idioma"].includes(action)){
    const requested=normalize(args[1]||"");
    const selected=languages.find(option=>normalize(option.value)===requested||normalize(option.name)===requested||
      (requested==="es"&&option.value.startsWith("es-"))||
      (requested==="en"&&option.value==="en-US")||
      (requested==="ja"&&option.value==="ja-JP")||
      (requested==="pt"&&option.value==="pt-BR")||
      (requested==="fr"&&option.value==="fr-FR")||
      (requested==="de"&&option.value==="de-DE")||
      (requested==="colombia"&&option.value==="es-CO")||
      (requested==="argentina"&&option.value==="es-AR"));
    if(!selected){await message.reply("Usa **m;tts idioma** seguido de un código: es-CO, es-AR, en-US, ja-JP, pt-BR, fr-FR o de-DE.");return true;}
    prefs.language=selected.value;await save();
    await message.reply("El idioma de tu TTS se guardó correctamente: **"+languageLabel(prefs.language)+"**.");
    return true;
  }
  if(["voice","voz"].includes(action)){
    const requested=normalize(args[1]||"");
    const voice=requested==="female"||requested==="femenina"||requested==="femenino"?"female":
      requested==="male"||requested==="masculina"||requested==="masculino"?"male":
      requested==="deep"||requested==="grave"?"deep":null;
    if(!voice){await message.reply("Usa **m;tts voz femenina**, **m;tts voz masculina** o **m;tts voz grave**.");return true;}
    prefs.voice=voice;await save();
    await message.reply("La voz de tu TTS se guardó correctamente: **"+voiceLabel(prefs.voice)+"**.");
    return true;
  }
  if(["status","estado"].includes(action)){
    await message.reply({embeds:[embed("Tu configuración de TTS",statusText(prefs))]});
    return true;
  }
  if(["test","probar"].includes(action)){
    if(!message.guild){await message.reply("Para probar el audio, usa Molly dentro de un servidor y entra a un canal de voz.");return true;}
    if(!prefs.enabled){await message.reply("Primero activa tu TTS con **/tts enable**.");return true;}
    const member=message.member||await message.guild.members.fetch(message.author.id).catch(()=>null);
    const voiceChannelId=member?.voice?.channelId;
    if(!voiceChannelId){await message.reply("Entra a un canal de voz antes de probar el TTS.");return true;}
    await message.reply("Enviando una prueba de voz a <#"+voiceChannelId+">.");
    void enqueueSpeech(message.client,message.guild.id,{
      userId:message.author.id,voiceChannelId,text:"Esta es una prueba de tu voz de Molly.",prefs:{...prefs}
    }).catch(error=>{
      console.warn("[MOLLY][TTS] Prefix test failed:",error.message);
      message.reply("No pude reproducir la prueba: "+error.message).catch(()=>{});
    });
    return true;
  }
  await message.reply("Comandos Slash de TTS: /tts enable · /tts disable · /tts language · /tts voice · /tts status · /tts test. También se conservan los alias m;tts.");
  return true;
}

export async function initializeTts() {
  // Cargar las preferencias tras inicializar PostgreSQL: este módulo se importa
  // antes de que la conexión esté lista y no debe quedarse solo con el respaldo local.
  if (isDatabaseReady()) {
    const persisted = await getStoredJson(KEY, null).catch(error => {
      console.warn("[MOLLY][TTS] No se pudieron cargar las preferencias de PostgreSQL:", error.message);
      return null;
    });
    if (persisted && typeof persisted === "object" && persisted.users && typeof persisted.users === "object") {
      store.users = { ...(store.users || {}), ...persisted.users };
      console.info("[MOLLY][TTS] Preferencias personales cargadas:", Object.keys(store.users).length);
    } else {
      console.info("[MOLLY][TTS] No había preferencias en PostgreSQL; se conserva el respaldo local.");
    }
  }
  store.users ||= {};
  return true;
}

export function stopTts() {
  for (const queue of queues.values()) {
    for (const job of queue.items) job.reject?.(new Error("Molly se está reiniciando."));
    queue.items.length = 0;
  }
  queues.clear();
  for (const session of sessions.values()) {
    try { session.player.stop(true); session.connection.destroy(); } catch {}
  }
  sessions.clear();
}
