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
const monitoredConnections = new WeakSet();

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
  .addSubcommand(command => command.setName("info").setDescription("Consulta la guía de comandos y voces del observatorio."))
  .addSubcommand(command => command.setName("enable").setDescription("Activa tu TTS personal."))
  .addSubcommand(command => command.setName("disable").setDescription("Desactiva tu TTS personal."))
  .addSubcommand(command => command.setName("language").setDescription("Elige el idioma de tu voz.")
    .addStringOption(option => option.setName("idioma").setDescription("Idioma que utilizará Molly.").setRequired(true)
      .addChoices(...languages.map(language => ({ name: language.name, value: language.value })))))
  .addSubcommand(command => command.setName("voice").setDescription("Elige el tipo de voz.")
    .addStringOption(option => option.setName("voz").setDescription("Tipo de voz que utilizará Molly.").setRequired(true)
      .addChoices(
        { name: "Femenina", value: "female" },
        { name: "Masculina", value: "male" },
        { name: "Grave", value: "deep" },
        { name: "Niño · tono juvenil", value: "young_male" },
        { name: "Niña · tono juvenil", value: "young_female" }
      )))
  .addSubcommand(command => command.setName("status").setDescription("Consulta tu configuración de TTS."))
  .addSubcommand(command => command.setName("test").setDescription("Reproduce una prueba en tu canal de voz."));

export const ttsSlashCommands = [ttsCommand.toJSON()];

const voiceTypes = [
  { name: "Femenina", value: "female" },
  { name: "Masculina", value: "male" },
  { name: "Grave", value: "deep" },
  { name: "Niño · tono juvenil", value: "young_male" },
  { name: "Niña · tono juvenil", value: "young_female" }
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
  if (!["female", "male", "deep", "young_male", "young_female"].includes(prefs.voice)) prefs.voice = "female";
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
  .setFooter({ text: "Molly · Observatorio kitsune · TTS personal" });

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



function describeTtsError(error) {
  const parts = [];
  let current = error;
  let depth = 0;
  while (current && depth < 3) {
    const message = String(current.message || current);
    const name = current.name && current.name !== "Error" ? current.name + ": " : "";
    const code = current.code ? " [" + current.code + "]" : "";
    parts.push(name + message + code);
    current = current.cause;
    depth += 1;
  }
  return parts.join(" <- ") || "Error desconocido.";
}

const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

function monitorVoiceConnection(connection, guildId) {
  if (monitoredConnections.has(connection)) return;
  monitoredConnections.add(connection);

  connection.on("error", error => {
    console.warn("[MOLLY][TTS][VOICE] Error de conexión:", describeTtsError(error));
  });

  connection.on("stateChange", (oldState, newState) => {
    if (oldState.status === newState.status) return;
    const visibleStates = [
      VoiceConnectionStatus.Connecting,
      VoiceConnectionStatus.Ready,
      VoiceConnectionStatus.Disconnected,
      VoiceConnectionStatus.Destroyed
    ];
    if (visibleStates.includes(newState.status)) {
      console.info("[MOLLY][TTS][VOICE] Estado:", oldState.status, "->", newState.status);
    }
  });

  connection.once(VoiceConnectionStatus.Destroyed, () => {
    const active = sessions.get(String(guildId));
    if (active?.connection === connection) sessions.delete(String(guildId));
  });
}

async function connect(client, guildId, voiceChannelId) {
  const id = String(guildId);
  const guild = client.guilds.cache.get(id);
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

  const current = sessions.get(id);
  if (current?.voiceId === voice.id &&
      current.connection.state.status !== VoiceConnectionStatus.Destroyed) {
    try {
      await entersState(current.connection, VoiceConnectionStatus.Ready, 15000);
      return current;
    } catch (error) {
      console.warn("[MOLLY][TTS][VOICE] La sesión existente dejó de estar lista; se renovará:", describeTtsError(error));
      try { current.connection.destroy(); } catch {}
      if (sessions.get(id) === current) sessions.delete(id);
    }
  }

  let lastError = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    let connection = null;
    try {
      connection = getVoiceConnection(id);
      if (connection &&
          (connection.state.status === VoiceConnectionStatus.Destroyed ||
           connection.joinConfig.channelId !== voice.id)) {
        try { connection.destroy(); } catch {}
        connection = null;
      }

      if (!connection) {
        connection = joinVoiceChannel({
          channelId: voice.id,
          guildId: id,
          adapterCreator: guild.voiceAdapterCreator,
          selfDeaf: false,
          selfMute: false
        });
      }

      monitorVoiceConnection(connection, id);
      await entersState(connection, VoiceConnectionStatus.Ready, 25000);

      const player = createAudioPlayer();
      connection.subscribe(player);
      const session = { connection, player, voiceId: voice.id };
      sessions.set(id, session);
      console.info("[MOLLY][TTS][VOICE] Conectada al canal de voz.");
      return session;
    } catch (error) {
      lastError = error;
      console.warn(
        "[MOLLY][TTS][VOICE] Intento de conexión " + attempt + "/2 fallido:",
        describeTtsError(error)
      );
      if (connection) {
        try { connection.destroy(); } catch {}
        const active = sessions.get(id);
        if (active?.connection === connection) sessions.delete(id);
      }
      if (attempt < 2) await delay(1200);
    }
  }

  throw new Error(
    "Discord no pudo establecer la conexión de voz después de dos intentos: " + describeTtsError(lastError),
    { cause: lastError }
  );
}

async function getAudio(text, prefs) {
  const voiceType = ["male", "deep", "young_male"].includes(prefs.voice) ? "male" : "female";
  const voice = VOICES[prefs.language]?.[voiceType] || VOICES["es-CO"].female;
  const pitch = prefs.voice === "deep" ? "-18%" :
    prefs.voice === "young_male" ? "+20%" :
    prefs.voice === "young_female" ? "+18%" : "default";
  let lastError = null;

  // Edge TTS a veces finaliza el WebSocket sin entregar audio: el mismo texto
  // puede funcionar al segundo intento. Reintentar explícitamente ese caso.
  for (let attempt = 1; attempt <= 3; attempt++) {
    const startedAt = Date.now();
    let chunkCount = 0;
    try {
      const engine = new EdgeTTS({
        voice,
        lang: prefs.language,
        outputFormat: "audio-24khz-48kbitrate-mono-mp3",
        pitch,
        rate: prefs.voice === "young_male" || prefs.voice === "young_female" ? "+3%" : "default",
        volume: "default",
        timeout: 35000
      });

      const chunks = [];
      for await (const part of engine.streamAudio(text)) {
        if (Buffer.isBuffer(part) && part.length) {
          chunks.push(part);
          chunkCount += 1;
        }
      }

      const audio = Buffer.concat(chunks);
      if (audio.length < 100) throw new Error("El servicio de voz devolvió audio vacío.");

      console.info(
        "[MOLLY][TTS][SYNTH] Audio generado en memoria:",
        chunkCount + " fragmentos,",
        audio.length + " bytes,",
        (Date.now() - startedAt) + " ms."
      );
      return audio;
    } catch (error) {
      lastError = error;
      const details = describeTtsError(error);
      const errorCode = String(error?.code || "").toUpperCase();
      const retryable =
        error?.name === "AbortError" ||
        errorCode === "ABORT_ERR" ||
        errorCode === "NO_AUDIO" ||
        /audio vacío|audio vac[ií]o|no audio|no se recibi[oó] audio|connectionclosedbeforeaudio|closed before audio|aborted|timed out|timeout|websocket|econnreset|etimedout|socket hang up|network|429|502|503|temporar/i.test(details);

      console.warn(
        "[MOLLY][TTS][SYNTH] Intento " + attempt + "/3 fallido:",
        details
      );

      if (!retryable || attempt === 3) break;
      await delay(attempt === 1 ? 900 : 1800);
    }
  }

  throw new Error("No se pudo generar la voz con Edge TTS: " + describeTtsError(lastError), {
    cause: lastError
  });
}

function play(player, resource) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let started = false;
    let startTimer = null;
    let playbackTimer = null;

    const cleanup = () => {
      if (startTimer) clearTimeout(startTimer);
      if (playbackTimer) clearTimeout(playbackTimer);
      player.off(AudioPlayerStatus.Playing, onPlaying);
      player.off(AudioPlayerStatus.Idle, onIdle);
      player.off("error", onError);
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    };

    const fail = error => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };

    const onPlaying = () => {
      started = true;
      if (startTimer) clearTimeout(startTimer);
      console.info("[MOLLY][TTS][PLAYBACK] La reproducción comenzó en el canal de voz.");
    };

    const onIdle = () => {
      if (started) finish();
      else fail(new Error("El reproductor terminó antes de iniciar el audio."));
    };

    const onError = error => fail(error);

    player.once(AudioPlayerStatus.Playing, onPlaying);
    player.once(AudioPlayerStatus.Idle, onIdle);
    player.once("error", onError);

    startTimer = setTimeout(() => {
      if (!started) fail(new Error("El reproductor no inició el audio en 15 segundos."));
    }, 15000);

    playbackTimer = setTimeout(() => {
      fail(new Error("La reproducción de voz superó el límite de 90 segundos."));
    }, 90000);

    try {
      player.play(resource);
    } catch (error) {
      fail(error);
    }
  });
}

async function speakText(client, guildId, voiceChannelId, text, prefs, userId) {
  const safeText = cleanText(text);
  if (!safeText) return;

  // Sintetizar antes de conectar evita abrir una sesión de voz si el proveedor falla.
  const audio = await getAudio(safeText, prefs);
  if (userId && !settings(userId).enabled) return;

  const session = await connect(client, guildId, voiceChannelId);
  if (userId && !settings(userId).enabled) return;

  const resource = createAudioResource(Readable.from([audio]), {
    inputType: StreamType.Arbitrary,
    inlineVolume: true
  });
  resource.volume?.setVolume(0.85);

  try {
    await play(session.player, resource);
  } catch (error) {
    // Evita que un player o una conexión en estado incompleto bloquee la cola.
    try { session.player.stop(true); } catch {}
    try { session.connection.destroy(); } catch {}
    if (sessions.get(String(guildId)) === session) sessions.delete(String(guildId));
    throw new Error("Falló la reproducción en el canal de voz: " + describeTtsError(error), {
      cause: error
    });
  }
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
        let lastError = null;
        for (let attempt = 1; attempt <= 2; attempt++) {
          try {
            await speakText(client, guildId, job.voiceChannelId, job.text, job.prefs, job.userId);
            lastError = null;
            break;
          } catch (error) {
            lastError = error;
            if (attempt >= 2 || !shouldRetrySpeech(error)) break;
            console.warn("[MOLLY][TTS] Se reintentará el mismo mensaje (" + attempt + "/2):", describeTtsError(error));
            await delay(900);
          }
        }
        if (lastError) throw lastError;
        job.resolve?.();
      } catch (error) {
        console.warn("[MOLLY][TTS] Mensaje no reproducido:", {
          guildId, channelId: job.voiceChannelId, userId: job.userId,
          messageId: job.messageId || null, error: describeTtsError(error)
        });
        try { job.onFailure?.(error); } catch {}
        job.reject?.(error);
      }
    }
  } finally {
    queue.busy = false;
    if (!queue.items.length) queues.delete(String(guildId));
  }
}

function shouldRetrySpeech(error) {
  const details = describeTtsError(error);
  const code = String(error?.code || error?.cause?.code || "").toUpperCase();
  if (["NO_AUDIO", "ABORT_ERR", "ETIMEDOUT", "ECONNRESET", "ECONNREFUSED"].includes(code)) return true;
  return /audio vacío|no audio|connectionclosedbeforeaudio|closed before audio|aborted|timed out|timeout|websocket|econnreset|econnrefused|etimedout|socket hang up|network|player.*inici|reproducci[oó]n.*voz|voice.*disconnect|connection.*closed|429|502|503|temporar/i.test(details);
}

function enqueueSpeech(client, guildId, job) {
  return new Promise((resolve, reject) => {
    const id = String(guildId);
    const queue = queues.get(id) || { items: [], busy: false };
    if (queue.items.length >= 20) {
      const dropped = queue.items.shift();
      const overflowError = new Error("La cola de TTS estaba completa y este mensaje quedó fuera. Envíalo nuevamente cuando termine la lectura actual.");
      try { dropped?.onFailure?.(overflowError); } catch {}
      dropped?.reject?.(overflowError);
    }
    queue.items.push({ ...job, resolve, reject });
    queues.set(id, queue);
    void processQueue(client, id, queue);
  });
}

function removeQueuedForUser(userId) {
  const target = String(userId);
  for (const [guildId, queue] of queues) {
    const kept = [];
    for (const job of queue.items) {
      if (String(job.userId) === target) {
        job.reject?.(new Error("TTS se desactivó antes de reproducir este mensaje."));
      } else {
        kept.push(job);
      }
    }
    queue.items = kept;
    if (!queue.busy && !queue.items.length) queues.delete(guildId);
  }
}

function voiceLabel(type) {
  return ({ female: "Femenina", male: "Masculina", deep: "Grave", young_male: "Niño · tono juvenil", young_female: "Niña · tono juvenil" })[type] || "Femenina";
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


function buildTtsHelpEmbed(prefix = "m;") {
  const p = String(prefix || "m;");
  const description = [
    "Los kitsunes del observatorio leen el cielo y también pueden dar voz a tus mensajes cuando estás en un canal de voz.",
    "",
    "**Comandos Slash**",
    "`/tts enable` — Activar la lectura personal.",
    "`/tts disable` — Desactivar la lectura.",
    "`/tts language` — Elegir el idioma.",
    "`/tts voice` — Elegir la voz.",
    "`/tts status` — Consultar tu configuración.",
    "`/tts test` — Escuchar una prueba.",
    "`/tts info` — Mostrar esta guía.",
    "",
    "**Comandos con prefijo**",
    "`" + p + "tts enable` · `" + p + "tts disable`",
    "`" + p + "tts idioma es-CO` · `" + p + "tts voz femenina`",
    "`" + p + "tts voz masculina` · `" + p + "tts voz grave`",
    "`" + p + "tts voz niño` · `" + p + "tts voz niña`",
    "`" + p + "tts estado` · `" + p + "tts probar` · `" + p + "tts ayuda`",
    "",
    "**Cómo funciona**",
    "Activa TTS, entra a un canal de voz y escribe normalmente. Molly leerá tus mensajes en ese canal. Los comandos no se leen y no se envían archivos de audio al chat.",
    "",
    "**Sobre las voces juveniles**",
    "Niño y niña son presets de tono más agudo y ritmo ligeramente más rápido sobre las voces neuronales disponibles; no son modelos de voz infantil independientes."
  ].join("\n");
  return embed("Guía del observatorio · TTS", description);
}

const lastFailureNoticeAt = new Map();

function notifyTtsFailure(message, error) {
  const userId = String(message?.author?.id || "");
  const now = Date.now();
  if (!userId || now - (lastFailureNoticeAt.get(userId) || 0) < 15000) return;
  lastFailureNoticeAt.set(userId, now);
  // Los detalles técnicos quedan en los registros; el canal solo recibe un aviso claro.
  message.reply("No pude leer este mensaje después de varios intentos. Podés reenviarlo en un momento; la próxima lectura volverá a intentarlo automáticamente.").catch(() => {});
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
    messageId: message.id,
    onFailure: error => notifyTtsFailure(message, error),
    prefs: { ...prefs }
  }).catch(error => {
    console.warn("[MOLLY][TTS] No se pudo leer el mensaje en voz:", describeTtsError(error));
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
  if (action === "info") {
    await interaction.reply({ embeds: [buildTtsHelpEmbed()], ephemeral: true });
    return true;
  }
  if (action === "enable") {
    prefs.enabled = true;
    await save();
    await interaction.reply({ content: "Tu TTS personal está activado. Entra a un canal de voz y Molly leerá tus mensajes directamente por voz, sin enviar archivos de audio a canales de texto.", ephemeral: true });
    return true;
  }
  if (action === "disable") {
    prefs.enabled = false;
    removeQueuedForUser(interaction.user.id);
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
    await interaction.reply({ content: "Reproduciendo una prueba directamente en tu canal de voz: <#" + voiceChannelId + ">.", ephemeral: true });
    void enqueueSpeech(interaction.client, interaction.guild.id, {
      userId: interaction.user.id, voiceChannelId,
      text: "Esta es una prueba de voz desde el observatorio kitsune de Molly.", prefs: { ...prefs }
    }).catch(error => {
      console.warn("[MOLLY][TTS] Falló la prueba de voz:", describeTtsError(error));
      interaction.followUp({ content: "No pude reproducir la prueba: " + error.message, ephemeral: true }).catch(() => {});
    });
    return true;
  }
  return false;
}

export async function handleTtsPrefix(message, command, args = []) {
  if (String(command||"").toLowerCase() !== "tts") return false;
  const normalize=value=>String(value||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  const action=normalize(args[0]||"info");
  const rawContent=String(message.content||"");
  const ttsPosition=rawContent.toLowerCase().lastIndexOf("tts");
  const activePrefix=ttsPosition>=0?rawContent.slice(0,ttsPosition):"m;";
  const prefs=settings(message.author.id);
  if(["info","help","ayuda"].includes(action)){
    await message.reply({embeds:[buildTtsHelpEmbed(activePrefix)]});
    return true;
  }
  if(["enable","activar","on"].includes(action)){
    prefs.enabled=true;await save();
    await message.reply("Tu TTS personal está activado. Entra a un canal de voz y Molly leerá tus mensajes directamente por voz, sin enviar archivos de audio a canales de texto.");
    return true;
  }
  if(["disable","desactivar","off"].includes(action)){
    prefs.enabled=false;
    removeQueuedForUser(message.author.id);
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
      requested==="deep"||requested==="grave"?"deep":
      ["nino","boy","young-male","child-boy"].includes(requested)?"young_male":
      ["nina","girl","young-female","child-girl"].includes(requested)?"young_female":null;
    if(!voice){await message.reply("Usa **m;tts voz femenina**, **masculina**, **grave**, **niño** o **niña**.");return true;}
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
    await message.reply("Reproduciendo una prueba directamente en tu canal de voz: <#"+voiceChannelId+">.");
    void enqueueSpeech(message.client,message.guild.id,{
      userId:message.author.id,voiceChannelId,text:"Esta es una prueba de voz desde el observatorio kitsune de Molly.",prefs:{...prefs}
    }).catch(error=>{
      console.warn("[MOLLY][TTS] Falló la prueba de voz:",describeTtsError(error));
      message.reply("No pude reproducir la prueba: "+error.message).catch(()=>{});
    });
    return true;
  }
  await message.reply({embeds:[buildTtsHelpEmbed(activePrefix)]});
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
