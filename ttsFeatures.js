import { BIXIE_COLORS } from "./bixiePresentation.js";
import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { EdgeTTS } from "node-edge-tts";
import {
  EmbedBuilder,
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  PermissionFlagsBits,
  ChannelType,
  AttachmentBuilder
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
import { TTS_LANGUAGES as languages, TTS_VOICES as VOICES } from "./ttsLanguages.js";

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
const lastSpokenUserByChannel = new Map();
const sessions = new Map();
const monitoredConnections = new WeakSet();




const ttsCommand = new SlashCommandBuilder()
  .setName("tts")
  .setDescription("Abre tu panel personal para configurar la lectura en voz alta.")
  .setIntegrationTypes(0)
  .setContexts(0);

export const ttsSlashCommands = [ttsCommand.toJSON()];

const voiceTypes = [
  { name: "Femenina", value: "female" },
  { name: "Masculina", value: "male" },
  { name: "Grave", value: "deep" },
  { name: "Tono juvenil masculino", value: "young_male" },
  { name: "Tono juvenil femenino", value: "young_female" }
];

function clampProsody(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(-50, Math.min(50, Math.round(parsed)));
}

function settings(userId) {
  const id = String(userId);
  store.users[id] ||= { enabled: false, language: "es-CO", voice: "female", rate: 0, pitch: 0, volume: 0 };
  const prefs = store.users[id];
  if (!languages.some(option => option.value === prefs.language)) prefs.language = "es-CO";
  if (!["female", "male", "deep", "young_male", "young_female"].includes(prefs.voice)) prefs.voice = "female";
  prefs.enabled = Boolean(prefs.enabled);
  prefs.rate = clampProsody(prefs.rate);
  prefs.pitch = clampProsody(prefs.pitch);
  prefs.volume = clampProsody(prefs.volume);
  return prefs;
}

async function save() {
  const snapshot = structuredClone(store);
  const tmp = FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(snapshot, null, 2));
  fs.renameSync(tmp, FILE);

  if (!isDatabaseReady()) {
    throw new Error("El almacenamiento principal de Discord todavía no está disponible; la copia local quedó conservada.");
  }
  await setStoredJson(KEY, snapshot);
}

const embed = (title, description) => new EmbedBuilder()
  .setColor(BIXIE_COLORS.brand)
  .setTitle(title)
  .setDescription(description)
  .setFooter({ text: "Bixie · TTS personal" });

function cleanText(content) {
  return String(content || "")
    .replace(/<@!?[0-9]+>/g, " mención ")
    .replace(/<@&[0-9]+>/g, " rol ")
    .replace(/<#[0-9]+>/g, " canal ")
    .replace(/https?:[^ ]+/gi, " enlace ")
    .replace(/[*_~|>#]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanTtsMessageText(content) {
  const tags = [];
  const protectedText = String(content || "").replace(
    /\[(feliz|triste|enojado|susurro|emocionado|calmado|normal|neutral|risa|risa_moderada|risa_exagerada|llanto|llanto_suave)\]/giu,
    tag => {
      const marker = "BIXIETTSEmotion" + tags.length + "End";
      tags.push(tag);
      return marker;
    }
  );
  return cleanText(protectedText).replace(
    /BIXIETTSEmotion([0-9]+)End/g,
    (_, index) => tags[Number(index)] || ""
  );
}

export function shouldAnnounceTtsSpeaker(previousUserId, currentUserId) {
  const current = String(currentUserId || "").trim();
  if (!current) return false;
  return String(previousUserId || "") !== current;
}

export function formatTtsSpeakerText(displayName, content, includeSpeaker = true) {
  const speaker = includeSpeaker ? cleanText(displayName).slice(0, 80) : "";
  const message = cleanTtsMessageText(content);
  if (!message) return "";
  return speaker ? speaker + " dice: " + message : message;
}

const TTS_EMOTION_PRESETS = Object.freeze({
  normal: { rate: 0, pitch: 0, volume: 0 },
  feliz: { rate: 10, pitch: 8, volume: 2 },
  triste: { rate: -16, pitch: -6, volume: -8 },
  enojado: { rate: 7, pitch: 4, volume: 8 },
  susurro: { rate: -10, pitch: -8, volume: -30 },
  emocionado: { rate: 20, pitch: 14, volume: 7 },
  calmado: { rate: -10, pitch: -2, volume: -4 },
  risa_moderada: { rate: 14, pitch: 12, volume: 5 },
  risa_exagerada: { rate: 24, pitch: 20, volume: 10 },
  llanto: { rate: -20, pitch: -6, volume: -15 },
  llanto_suave: { rate: -13, pitch: -4, volume: -24 }
});

const TTS_EMOTION_REACTIONS = Object.freeze({
  risa_moderada: "ja, ja, ja",
  risa_exagerada: "¡JA, JA, JA, JA!",
  llanto: "snif... snif...",
  llanto_suave: "snif..."
});

export function getTtsEmotionPreferences(prefs = {}, emotion = "normal") {
  const preset = TTS_EMOTION_PRESETS[emotion] || TTS_EMOTION_PRESETS.normal;
  return {
    ...prefs,
    rate: clampProsody(clampProsody(prefs.rate) + preset.rate),
    pitch: clampProsody(clampProsody(prefs.pitch) + preset.pitch),
    volume: clampProsody(clampProsody(prefs.volume) + preset.volume)
  };
}

// Los marcadores de emoción duran hasta que aparece otro marcador.
// Las etiquetas de risa/llanto añaden una reacción hablada y mantienen ese tono.
export function parseTtsEmotionSegments(value) {
  const source = String(value || "");
  const tagPattern = /\[(feliz|triste|enojado|susurro|emocionado|calmado|normal|neutral|risa|risa_moderada|risa_exagerada|llanto|llanto_suave)\]/giu;
  const segments = [];
  let activeEmotion = "normal";
  let cursor = 0;

  const append = (text, emotion = activeEmotion) => {
    const cleaned = cleanText(text);
    if (!cleaned) return;
    const previous = segments[segments.length - 1];
    if (previous?.emotion === emotion) previous.text += " " + cleaned;
    else segments.push({ text: cleaned, emotion });
  };

  for (const match of source.matchAll(tagPattern)) {
    append(source.slice(cursor, match.index));
    const tag = match[1].toLocaleLowerCase("es");
    if (tag === "neutral" || tag === "normal") {
      activeEmotion = "normal";
    } else if (tag === "risa" || tag === "risa_moderada") {
      activeEmotion = "risa_moderada";
      append(TTS_EMOTION_REACTIONS.risa_moderada);
    } else if (Object.hasOwn(TTS_EMOTION_REACTIONS, tag)) {
      activeEmotion = tag;
      append(TTS_EMOTION_REACTIONS[tag]);
    } else {
      activeEmotion = tag;
    }
    cursor = match.index + match[0].length;
  }
  append(source.slice(cursor));
  return segments;
}

// Edge TTS funciona de forma más fiable con fragmentos moderados. Cada parte
// se sintetiza y reproduce en secuencia, así el mensaje completo nunca se corta.
export function splitTtsText(value, maxLength = 1200) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  const limit = Math.max(200, Math.min(1200, Number(maxLength) || 1200));
  if (!text) return [];
  const chunks = [];
  let remaining = text;
  while (remaining.length > limit) {
    let cut = -1;
    const sentenceBoundary = Math.max(
      remaining.lastIndexOf(". ", limit - 1),
      remaining.lastIndexOf("! ", limit - 1),
      remaining.lastIndexOf("? ", limit - 1),
      remaining.lastIndexOf("; ", limit - 1)
    );
    if (sentenceBoundary >= Math.floor(limit * 0.55)) {
      cut = Math.min(limit, sentenceBoundary + 1);
    }
    if (cut < 0) {
      const wordBoundary = remaining.lastIndexOf(" ", limit - 1);
      cut = wordBoundary >= Math.floor(limit * 0.5) ? wordBoundary : limit;
    }
    cut = Math.max(1, Math.min(limit, cut));
    chunks.push(remaining.slice(0, cut).trim());
    remaining = remaining.slice(cut).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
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
    console.warn("[BIXIE][TTS][VOICE] Error de conexión:", describeTtsError(error));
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
      console.info("[BIXIE][TTS][VOICE] Estado:", oldState.status, "->", newState.status);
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
  if (!guild) throw new Error("Bixie no está disponible en este servidor.");

  const voice = await guild.channels.fetch(String(voiceChannelId)).catch(() => null);
  if (!voice || voice.type !== ChannelType.GuildVoice) {
    throw new Error("No encuentro el canal de voz al que estás conectado.");
  }

  const me = guild.members.me || await guild.members.fetchMe();
  const permissions = voice.permissionsFor(me);
  if (!permissions?.has(PermissionFlagsBits.ViewChannel) ||
      !permissions?.has(PermissionFlagsBits.Connect) ||
      !permissions?.has(PermissionFlagsBits.Speak)) {
    throw new Error("Bixie necesita permisos para ver, conectar y hablar en ese canal.");
  }

  const current = sessions.get(id);
  if (current?.voiceId === voice.id &&
      current.connection.state.status !== VoiceConnectionStatus.Destroyed) {
    try {
      await entersState(current.connection, VoiceConnectionStatus.Ready, 15000);
      return current;
    } catch (error) {
      console.warn("[BIXIE][TTS][VOICE] La sesión existente dejó de estar lista; se renovará:", describeTtsError(error));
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
      console.info("[BIXIE][TTS][VOICE] Conectada al canal de voz.");
      return session;
    } catch (error) {
      lastError = error;
      console.warn(
        "[BIXIE][TTS][VOICE] Intento de conexión " + attempt + "/2 fallido:",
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
  const basePitch = prefs.voice === "deep" ? -18 :
    prefs.voice === "young_male" ? 20 :
    prefs.voice === "young_female" ? 18 : 0;
  const rateValue = Math.max(-50, Math.min(50, clampProsody(prefs.rate) + (prefs.voice === "young_male" || prefs.voice === "young_female" ? 3 : 0)));
  const pitchValue = Math.max(-50, Math.min(50, basePitch + clampProsody(prefs.pitch)));
  const asPercent = value => value === 0 ? "default" : (value > 0 ? "+" : "") + value + "%";
  const rate = asPercent(rateValue);
  const pitch = asPercent(pitchValue);
  const volume = asPercent(clampProsody(prefs.volume));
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
        rate,
        volume,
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
        "[BIXIE][TTS][SYNTH] Audio generado en memoria:",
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
        "[BIXIE][TTS][SYNTH] Intento " + attempt + "/3 fallido:",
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

export async function buildTtsAudioBuffer(value, prefs, synthesize = getAudio) {
  const text = cleanText(value);
  if (!text) throw new Error("Escribe un texto para generar el audio.");
  if (text.length > 3500) throw new Error("El texto debe tener como máximo 3500 caracteres para crear el archivo.");
  // Un único flujo MP3 evita concatenar cabeceras/fragmentos de varios archivos independientes.
  const audio = await synthesize(text, prefs);
  if (!Buffer.isBuffer(audio) || audio.length < 100) throw new Error("El servicio no generó un archivo de audio válido.");
  return { audio, chunks: 1 };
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
      console.info("[BIXIE][TTS][PLAYBACK] La reproducción comenzó en el canal de voz.");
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
  const segments = parseTtsEmotionSegments(text);
  if (!segments.length) return false;

  let session = null;
  let spoken = false;
  for (const segment of segments) {
    const parts = splitTtsText(segment.text);
    const segmentPrefs = getTtsEmotionPreferences(prefs, segment.emotion);
    for (let index = 0; index < parts.length; index++) {
      if (userId && !settings(userId).enabled) return spoken;

      // Cada segmento usa el mismo motor y voz; solo cambian sus parámetros de prosodia.
      const audio = await getAudio(parts[index], segmentPrefs);
      if (userId && !settings(userId).enabled) return spoken;

      session ||= await connect(client, guildId, voiceChannelId);
      if (userId && !settings(userId).enabled) return spoken;

      const resource = createAudioResource(Readable.from([audio]), {
        inputType: StreamType.Arbitrary,
        inlineVolume: true
      });
      resource.volume?.setVolume(0.85);

      try {
        await play(session.player, resource);
        spoken = true;
      } catch (error) {
        // Evita que un player o una conexión en estado incompleto bloquee la cola.
        try { session.player.stop(true); } catch {}
        try { session.connection.destroy(); } catch {}
        if (sessions.get(String(guildId)) === session) sessions.delete(String(guildId));
        throw new Error("Falló la reproducción del fragmento " + (index + 1) + "/" + parts.length + ": " + describeTtsError(error), {
          cause: error
        });
      }
    }
  }
  return spoken;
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
        let didSpeak = false;
        const speakerKey = String(guildId) + ":" + String(job.voiceChannelId || "");
        const previousSpeakerId = lastSpokenUserByChannel.get(speakerKey) || null;
        const textToSpeak = formatTtsSpeakerText(
          job.displayName,
          job.text,
          shouldAnnounceTtsSpeaker(previousSpeakerId, job.userId)
        );
        for (let attempt = 1; attempt <= 2; attempt++) {
          try {
            didSpeak = await speakText(client, guildId, job.voiceChannelId, textToSpeak, job.prefs, job.userId);
            lastError = null;
            break;
          } catch (error) {
            lastError = error;
            if (attempt >= 2 || !shouldRetrySpeech(error)) break;
            console.warn("[BIXIE][TTS] Se reintentará el mismo mensaje (" + attempt + "/2):", describeTtsError(error));
            await delay(900);
          }
        }
        if (lastError) throw lastError;
        if (didSpeak) lastSpokenUserByChannel.set(speakerKey, String(job.userId));
        job.resolve?.();
      } catch (error) {
        console.warn("[BIXIE][TTS] Mensaje no reproducido:", {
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
    if (queue.items.length >= 100) {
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
  for (const [key, lastUserId] of lastSpokenUserByChannel) {
    if (lastUserId === target) lastSpokenUserByChannel.delete(key);
  }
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

const lastFailureNoticeAt = new Map();

function notifyTtsFailure(message, error) {
  const userId = String(message?.author?.id || "");
  const now = Date.now();
  if (!userId || now - (lastFailureNoticeAt.get(userId) || 0) < 15000) return;
  lastFailureNoticeAt.set(userId, now);
  // Los detalles técnicos quedan en los registros; el canal solo recibe un aviso claro.
  message.reply("No pude leer este mensaje después de varios intentos. Podés reenviarlo en un momento; la próxima lectura volverá a intentarlo automáticamente.").catch(() => {});
}

export async function handleTtsMessage(message, prefix = "b;") {
  if (!message?.guild || message.author?.bot || message.webhookId || message.system) return false;

  const rawText = String(message.content || "").trim();
  if (!rawText) return false;

  // Los comandos siguen siendo comandos: nunca se leen como mensajes normales.
  const activePrefix = String(prefix || "b;").toLowerCase();
  if (activePrefix && rawText.toLowerCase().startsWith(activePrefix)) return false;

  const prefs = settings(message.author.id);
  if (!prefs.enabled) return false;

  const text = cleanTtsMessageText(rawText);
  if (!text) return false;

  const member = message.member || await message.guild.members.fetch(message.author.id).catch(() => null);
  const voiceChannelId = member?.voice?.channelId;
  // TTS solo debe leer el chat de texto del mismo canal de voz al que está conectado el autor.
  // Estar conectado a voz no habilita la lectura de mensajes escritos en otros canales del servidor.
  if (!voiceChannelId || String(message.channelId || message.channel?.id || "") !== String(voiceChannelId)) return false;

  void enqueueSpeech(message.client, message.guild.id, {
    userId: message.author.id,
    voiceChannelId,
    displayName: member?.displayName || message.author.globalName || message.author.username,
    text,
    messageId: message.id,
    onFailure: error => notifyTtsFailure(message, error),
    prefs: { ...prefs }
  }).catch(error => {
    console.warn("[BIXIE][TTS] No se pudo leer el mensaje en voz:", describeTtsError(error));
  });
  return true;
}


function ttsPanelEmbed(prefs) {
  const asSetting = value => (value > 0 ? "+" : "") + value + "%";
  return embed("Panel personal de TTS", [
    "**Lectura:** " + (prefs.enabled ? "Activada" : "Desactivada"),
    "**Idioma:** " + languageLabel(prefs.language) + " (`" + prefs.language + "`)",
    "**Voz:** " + voiceLabel(prefs.voice),
    "",
    "**Velocidad:** " + asSetting(prefs.rate),
    "**Tono personalizado:** " + asSetting(prefs.pitch),
    "**Volumen:** " + asSetting(prefs.volume),
    "",
    "**Emociones:** `[feliz]`, `[triste]`, `[enojado]`, `[susurro]`, `[emocionado]`, `[calmado]`.",
    "**Reacciones:** `[risa]` / `[risa_moderada]`, `[risa_exagerada]`, `[llanto]`, `[llanto_suave]`.",
    "Cada etiqueta se mantiene hasta la siguiente; `[normal]` restaura el tono habitual.",
    "",
    "Selecciona tus preferencias con los menús. Los cambios se guardan en tu cuenta y se aplican en todos los servidores.",
    "La prueba utiliza el canal de voz al que estás conectado."
  ].join("\n"));
}

function ttsPanelPayload(userId, prefs, languageGroup = "es", guildId = null) {
  const group = languageGroup === "other" ? "other" : "es";
  const panelId = action => "bixie:tts:" + userId + ":" + (guildId || "none") + ":" + action;
  const options = languages
    .filter(language => group === "es" ? language.value.startsWith("es-") : !language.value.startsWith("es-"))
    .map(language => ({
      label: language.name.slice(0, 100),
      value: language.value,
      description: language.value,
      default: language.value === prefs.language
    }));

  const rowState = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(panelId("toggle"))
      .setLabel(prefs.enabled ? "Desactivar lectura" : "Activar lectura")
      .setStyle(prefs.enabled ? ButtonStyle.Secondary : ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(panelId("test"))
      .setLabel("Probar voz")
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId(panelId("file"))
      .setLabel("Crear archivo de audio")
      .setStyle(ButtonStyle.Secondary)
  );
  const rowGroup = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(panelId("category"))
      .setPlaceholder("Categoría de idiomas")
      .addOptions(
        { label: "Variantes de español", value: "es", default: group === "es" },
        { label: "Otros idiomas", value: "other", default: group === "other" }
      )
  );
  const rowLanguage = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(panelId("language:" + group))
      .setPlaceholder(group === "es" ? "Selecciona una variante de español" : "Selecciona otro idioma")
      .addOptions(options)
  );
  const rowVoice = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(panelId("voice"))
      .setPlaceholder("Tipo de voz")
      .addOptions(voiceTypes.map(option => ({
        label: option.name,
        value: option.value,
        default: prefs.voice === option.value
      })))
  );
  const rowAdvanced = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(panelId("advanced"))
      .setLabel("Ajustes avanzados")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId(panelId("reset"))
      .setLabel("Restablecer")
      .setStyle(ButtonStyle.Danger)
  );

  return {
    embeds: [ttsPanelEmbed(prefs)],
    components: [rowState, rowGroup, rowLanguage, rowVoice, rowAdvanced]
  };
}

function ttsAdvancedModal(userId, prefs, guildId = null) {
  const modal = new ModalBuilder()
    .setCustomId("bixie:tts:" + userId + ":" + (guildId || "none") + ":advanced")
    .setTitle("Ajustes avanzados de voz");
  const fields = [
    ["speed", "Velocidad (-50 a +50)", prefs.rate],
    ["pitch", "Tono (-50 a +50)", prefs.pitch],
    ["volume", "Volumen (-50 a +50)", prefs.volume]
  ];
  for (const [id, label, value] of fields) {
    modal.addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId(id)
          .setLabel(label)
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
          .setMinLength(1)
          .setMaxLength(4)
          .setValue(String(value))
          .setPlaceholder("0")
      )
    );
  }
  return modal;
}

function ttsFileModal(userId, guildId = null) {
  const modal = new ModalBuilder()
    .setCustomId("bixie:tts:" + userId + ":" + (guildId || "none") + ":file_modal")
    .setTitle("Crear archivo de audio");
  modal.addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder()
        .setCustomId("text")
        .setLabel("Texto que se convertirá en audio")
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true)
        .setMinLength(1)
        .setMaxLength(3500)
        .setPlaceholder("Escribe aquí el texto que quieres escuchar.")
    )
  );
  return modal;
}

function parseProsodyField(interaction, key) {
  const raw = String(interaction.fields.getTextInputValue(key) || "").trim();
  if (!/^[+-]?\d{1,2}$/.test(raw)) {
    throw new Error("Los ajustes avanzados deben ser números enteros entre -50 y +50.");
  }
  const value = Number(raw);
  if (value < -50 || value > 50) {
    throw new Error("Cada ajuste debe estar entre -50 y +50.");
  }
  return value;
}

export async function handleTtsSlash(interaction) {
  if (!interaction?.isChatInputCommand?.() || interaction.commandName !== "tts") return false;
  const prefs = settings(interaction.user.id);
  await interaction.reply({
    ...ttsPanelPayload(interaction.user.id, prefs, prefs.language.startsWith("es-") ? "es" : "other", interaction.guildId || interaction.guild?.id || null),
    ephemeral: true
  });
  return true;
}

export async function handleTtsPrefix(message, command, args = []) {
  const name = String(command || "").toLowerCase();
  const voiceJoinCommands = new Set(["join", "voice", "voz", "unirse", "entrar"]);
  const voiceLeaveCommands = new Set(["leave", "salir", "desconectar"]);
  const isTts = name === "tts";
  if (!isTts && !voiceJoinCommands.has(name) && !voiceLeaveCommands.has(name)) return false;

  if (voiceJoinCommands.has(name) || voiceLeaveCommands.has(name)) {
    if (!message.guild) {
      await message.reply("Este comando solo funciona dentro de un servidor.");
      return true;
    }
    if (voiceLeaveCommands.has(name)) {
      const session = sessions.get(message.guild.id);
      const connection = session?.connection || getVoiceConnection(message.guild.id);
      if (!connection) {
        await message.reply("Bixie no está conectada a ningún canal de voz en este servidor.");
        return true;
      }
      const member = message.member || await message.guild.members.fetch(message.author.id).catch(() => null);
      const activeVoiceId = session?.voiceId || connection.joinConfig.channelId;
      const canManageVoice = member?.permissions?.has(PermissionFlagsBits.ManageGuild);
      if (member?.voice?.channelId !== activeVoiceId && !canManageVoice) {
        await message.reply("Solo alguien conectado al mismo canal de voz o con permiso de Gestionar servidor puede desconectar a Bixie.");
        return true;
      }
      try { session?.player?.stop(true); } catch {}
      try { connection.destroy(); } catch {}
      sessions.delete(message.guild.id);
      await message.reply("Me desconecté del canal de voz.");
      return true;
    }

    const member = message.member || await message.guild.members.fetch(message.author.id).catch(() => null);
    const voiceChannelId = member?.voice?.channelId;
    if (!voiceChannelId) {
      await message.reply("Primero entra al canal de voz al que quieres invitar a Bixie.");
      return true;
    }
    const session = await connect(message.client, message.guild.id, voiceChannelId);
    await message.reply("Ya estoy en <#" + session.connection.joinConfig.channelId + ">. Puedes usar TTS aquí o hablar normalmente.");
    return true;
  }

  const prefs = settings(message.author.id);
  const subcommand = String(args?.[0] || "").toLowerCase();
  if (subcommand === "generate" || subcommand === "generar") {
    const text = cleanText((args || []).slice(1).join(" "));
    if (!text) {
      await message.reply("Escribe el texto que quieres convertir. Ejemplo: b;tts generate Hola, mundo.");
      return true;
    }
    if (text.length > 1200) {
      await message.reply("Para generar un archivo de audio, el texto debe tener como máximo 1200 caracteres. Para leer mensajes largos en voz, usa el TTS habitual del canal.");
      return true;
    }
    await message.reply("Estoy generando el audio TTS…");
    try {
      const audio = await getAudio(text, { ...prefs });
      const attachment = new AttachmentBuilder(audio, { name: "bixie-tts.mp3", description: "Audio TTS temporal generado por Bixie" });
      await message.reply({
        content: "Audio generado. Bixie no guarda una copia en archivos ni en su base de datos; el audio queda adjunto a este mensaje de Discord.",
        files: [attachment],
        allowedMentions: { parse: [] }
      });
    } catch (error) {
      console.warn("[BIXIE][TTS][GENERATE] No se pudo generar el archivo:", describeTtsError(error));
      await message.reply("No pude generar el audio esta vez. Inténtalo nuevamente.");
    }
    return true;
  }

  const payload = ttsPanelPayload(message.author.id, prefs, prefs.language.startsWith("es-") ? "es" : "other", message.guild?.id || null);
  if (!message.guild) {
    await message.reply(payload);
    return true;
  }

  try {
    await message.author.send(payload);
    await message.reply("Te envié tu panel privado de TTS por mensaje directo. Desde allí puedes editar tus preferencias.");
  } catch {
    await message.reply("No pude enviarte el panel por mensaje directo. Abre **/tts** para configurarlo de forma privada dentro del servidor.");
  }
  return true;
}

export async function handleTtsInteraction(interaction) {
  if (!(interaction?.isButton?.() || interaction?.isStringSelectMenu?.() || interaction?.isModalSubmit?.())) return false;
  const customId = String(interaction.customId || "");
  if (!customId.startsWith("bixie:tts:")) return false;

  const parts = customId.split(":");
  const ownerId = parts[2];
  const guildId = parts[3] === "none" ? null : parts[3];
  const action = parts[4];
  const actionGroup = parts[5] === "other" ? "other" : "es";
  if (interaction.user.id !== ownerId) {
    await interaction.reply({ content: "Este panel solo puede editarlo la persona que lo abrió.", ephemeral: true });
    return true;
  }

  const prefs = settings(ownerId);
  const languageGroup = prefs.language.startsWith("es-") ? "es" : "other";
  const updatePanel = async (group = languageGroup) => {
    await interaction.update(ttsPanelPayload(ownerId, prefs, group, guildId));
  };

  if (interaction.isModalSubmit() && action === "file_modal") {
    const text = interaction.fields.getTextInputValue("text");
    await interaction.deferReply({ ephemeral: true });
    try {
      const result = await buildTtsAudioBuffer(text, { ...prefs });
      const attachment = new AttachmentBuilder(result.audio, {
        name: "bixie-tts.mp3",
        description: "Audio generado temporalmente con las preferencias de TTS de Bixie."
      });
      await interaction.editReply({
        content: "Archivo generado con tu configuración actual. Bixie lo procesa en memoria y no lo conserva en sus archivos ni en su base de datos. El adjunto queda en este mensaje privado de Discord.",
        files: [attachment]
      });
    } catch (error) {
      console.warn("[BIXIE][TTS] No se pudo crear el archivo:", describeTtsError(error));
      await interaction.editReply({ content: "No pude crear el archivo de audio: " + String(error?.message || "error desconocido").slice(0, 1200) }).catch(() => {});
    }
    return true;
  }

  if (interaction.isModalSubmit() && action === "advanced") {
    const rate = parseProsodyField(interaction, "speed");
    const pitch = parseProsodyField(interaction, "pitch");
    const volume = parseProsodyField(interaction, "volume");
    prefs.rate = rate;
    prefs.pitch = pitch;
    prefs.volume = volume;
    await save();
    await updatePanel();
    return true;
  }

  if (action === "category") {
    await updatePanel(interaction.values?.[0] === "other" ? "other" : "es");
    return true;
  }

  if (action === "language") {
    const selected = languages.find(language => language.value === interaction.values?.[0]);
    if (!selected) {
      await interaction.reply({ content: "Ese idioma no está disponible en el catálogo.", ephemeral: true });
      return true;
    }
    prefs.language = selected.value;
    await save();
    await updatePanel(actionGroup);
    return true;
  }

  if (action === "voice") {
    const selected = voiceTypes.find(option => option.value === interaction.values?.[0]);
    if (!selected) {
      await interaction.reply({ content: "Ese tipo de voz no está disponible.", ephemeral: true });
      return true;
    }
    prefs.voice = selected.value;
    await save();
    await updatePanel();
    return true;
  }

  if (action === "toggle") {
    prefs.enabled = !prefs.enabled;
    if (!prefs.enabled) removeQueuedForUser(ownerId);
    await save();
    await updatePanel();
    return true;
  }

  if (action === "test") {
    const guild = guildId
      ? await interaction.client.guilds.fetch(guildId).catch(() => null)
      : interaction.guild;
    if (!guild) {
      await interaction.reply({
        content: "Abre el panel desde un servidor para poder probar el audio en un canal de voz.",
        ephemeral: true
      });
      return true;
    }
    const member = await guild.members.fetch(ownerId).catch(() => null);
    const voiceChannelId = member?.voice?.channelId;
    if (!voiceChannelId) {
      await interaction.reply({ content: "Entra a un canal de voz antes de probar la configuración.", ephemeral: true });
      return true;
    }
    await interaction.reply({
      content: "Reproduciendo una prueba con tus ajustes actuales en <#" + voiceChannelId + ">.",
      ephemeral: true
    });
    void enqueueSpeech(interaction.client, guild.id, {
      userId: ownerId,
      voiceChannelId,
      text: "Esta es una prueba de voz con tu configuración actual de Bixie.",
      prefs: { ...prefs }
    }).catch(error => {
      console.warn("[BIXIE][TTS] Falló la prueba de voz:", describeTtsError(error));
      interaction.followUp({ content: "No pude reproducir la prueba: " + error.message, ephemeral: true }).catch(() => {});
    });
    return true;
  }

  if (action === "file" && interaction.isButton()) {
    await interaction.showModal(ttsFileModal(ownerId, guildId));
    return true;
  }

  if (action === "advanced" && interaction.isButton()) {
    await interaction.showModal(ttsAdvancedModal(ownerId, prefs, guildId));
    return true;
  }

  if (action === "reset") {
    prefs.enabled = false;
    prefs.language = "es-CO";
    prefs.voice = "female";
    prefs.rate = 0;
    prefs.pitch = 0;
    prefs.volume = 0;
    removeQueuedForUser(ownerId);
    await save();
    await updatePanel("es");
    return true;
  }

  return true;
}

export async function initializeTts() {
  // Reload after Discord is ready so the primary encrypted document overrides
  // any local or PostgreSQL compatibility snapshot.
  if (isDatabaseReady()) {
    const persisted = await getStoredJson(KEY, null).catch(error => {
      console.warn("[BIXIE][TTS] No se pudieron cargar las preferencias desde Discord:", error.message);
      return null;
    });
    if (persisted && typeof persisted === "object" && persisted.users && typeof persisted.users === "object") {
      store.users = structuredClone(persisted.users);
      console.info("[BIXIE][TTS] Preferencias personales cargadas:", Object.keys(store.users).length);
    } else {
      console.info("[BIXIE][TTS] No había preferencias en Discord; se conserva la copia local existente.");
    }
  }
  store.users ||= {};
  return true;
}

export function stopTts() {
  for (const queue of queues.values()) {
    for (const job of queue.items) job.reject?.(new Error("Bixie se está reiniciando."));
    queue.items.length = 0;
  }
  queues.clear();
  for (const session of sessions.values()) {
    try { session.player.stop(true); session.connection.destroy(); } catch {}
  }
  sessions.clear();
}
