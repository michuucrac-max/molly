import test from "node:test";
import assert from "node:assert/strict";
import {
  ttsSlashCommands,
  handleTtsSlash,
  handleTtsPrefix,
  handleTtsInteraction,
  splitTtsText,
  formatTtsSpeakerText,
  shouldAnnounceTtsSpeaker,
  parseTtsEmotionSegments,
  getTtsEmotionPreferences,
  buildTtsAudioBuffer
} from "../ttsFeatures.js";

const USER_ID = "111111111111111111";
const GUILD_ID = "222222222222222222";

function componentJson(payload) {
  return payload.components.map(row => row.toJSON());
}

test("/tts is a single command that opens a private five-row panel", async () => {
  assert.equal(ttsSlashCommands.length, 1);
  assert.equal(ttsSlashCommands[0].name, "tts");
  assert.equal(ttsSlashCommands[0].options.length, 0);

  let response;
  const handled = await handleTtsSlash({
    isChatInputCommand: () => true,
    commandName: "tts",
    user: { id: USER_ID },
    guildId: GUILD_ID,
    reply: async payload => { response = payload; }
  });

  assert.equal(handled, true);
  assert.equal(response.ephemeral, true);
  const rows = componentJson(response);
  assert.equal(rows.length, 5);
  assert.equal(rows[0].components.length, 3);
  assert.ok(rows[0].components.some(component => component.custom_id.endsWith(":file")));
  assert.equal(rows[1].components.length, 1);
  assert.equal(rows[2].components[0].options.length, 22);
  assert.ok(rows[2].components[0].options.some(option => option.value === "es-CO"));
  assert.ok(rows[2].components[0].options.some(option => option.value === "es-MX"));
  assert.equal(rows[3].components[0].options.length, 5);
  assert.ok(rows.every(row => row.components.every(component =>
    component.custom_id.includes(USER_ID) && component.custom_id.includes(GUILD_ID)
  )));
});

test("b;tts sends the same guild-linked panel by DM", async () => {
  let dmPayload;
  const replies = [];
  const message = {
    author: {
      id: USER_ID,
      send: async payload => { dmPayload = payload; }
    },
    guild: { id: GUILD_ID },
    reply: async value => { replies.push(value); }
  };

  const handled = await handleTtsPrefix(message, "tts");
  assert.equal(handled, true);
  assert.equal(componentJson(dmPayload).length, 5);
  assert.ok(componentJson(dmPayload).flatMap(row => row.components)
    .every(component => component.custom_id.includes(GUILD_ID)));
  assert.match(replies[0], /panel privado/i);
});

test("another user cannot edit somebody else's TTS panel", async () => {
  let response;
  const handled = await handleTtsInteraction({
    isButton: () => true,
    isStringSelectMenu: () => false,
    isModalSubmit: () => false,
    customId: "bixie:tts:" + USER_ID + ":" + GUILD_ID + ":toggle",
    user: { id: "333333333333333333" },
    reply: async payload => { response = payload; }
  });

  assert.equal(handled, true);
  assert.match(response.content, /solo puede editarlo/i);
  assert.equal(response.ephemeral, true);
});


test("long TTS text is split into ordered chunks without losing content", () => {
  const source = ("Primera oración para probar el sistema. Segunda oración para mantener el contexto. ").repeat(70).trim();
  const chunks = splitTtsText(source);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every(chunk => chunk.length <= 1200));
  assert.equal(chunks.join(" "), source);
});

test("TTS chunking handles long words and empty messages safely", () => {
  const source = "x".repeat(3000);
  const chunks = splitTtsText(source);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every(chunk => chunk.length <= 1200));
  assert.equal(chunks.join(""), source);
  assert.deepEqual(splitTtsText("   "), []);
});


test("TTS chunks never exceed the configured limit at exact boundaries", () => {
  for (const length of [1199, 1200, 1201, 2400, 3601]) {
    const source = ("a".repeat(1198) + ". ").repeat(Math.ceil(length / 1200)).slice(0, length);
    const chunks = splitTtsText(source);
    assert.ok(chunks.every(chunk => chunk.length <= 1200));
    assert.equal(chunks.join(" "), source.trim());
  }
});


test("TTS announces the speaker only at the start of consecutive messages", () => {
  assert.equal(formatTtsSpeakerText("BixieUser", "Hola a todos"), "BixieUser dice: Hola a todos");
  assert.equal(formatTtsSpeakerText("BixieUser", "Sigo aquí", false), "Sigo aquí");
  assert.equal(formatTtsSpeakerText("  ", "Hola"), "Hola");
  assert.equal(formatTtsSpeakerText("Usuario", "   "), "");
  assert.equal(formatTtsSpeakerText("Usuario", "[risa_exagerada]Hola"), "Usuario dice: [risa_exagerada]Hola");
});

test("TTS identifies a new speaker only when the previous spoken message was from someone else", () => {
  assert.equal(shouldAnnounceTtsSpeaker(null, "user-a"), true);
  assert.equal(shouldAnnounceTtsSpeaker("user-a", "user-a"), false);
  assert.equal(shouldAnnounceTtsSpeaker("user-a", "user-b"), true);
  assert.equal(shouldAnnounceTtsSpeaker("user-b", "user-a"), true);
  assert.equal(shouldAnnounceTtsSpeaker("user-a", ""), false);
});

test("TTS emotion placeholders create ordered speech segments and never become spoken text", () => {
  assert.deepEqual(
    parseTtsEmotionSegments("Hola [feliz]Qué alegría [risa]verte [llanto]no puedo [normal]ya"),
    [
      { text: "Hola", emotion: "normal" },
      { text: "Qué alegría", emotion: "feliz" },
      { text: "ja, ja, ja verte", emotion: "risa_moderada" },
      { text: "snif... snif... no puedo", emotion: "llanto" },
      { text: "ya", emotion: "normal" }
    ]
  );
});

test("TTS supports exaggerated laughter and soft crying reactions, including tag aliases", () => {
  assert.deepEqual(parseTtsEmotionSegments("[risa_exagerada]¡Qué bueno! [llanto_suave]Estoy bien."), [
    { text: "¡JA, JA, JA, JA! ¡Qué bueno!", emotion: "risa_exagerada" },
    { text: "snif... Estoy bien.", emotion: "llanto_suave" }
  ]);
  assert.deepEqual(parseTtsEmotionSegments("[FELIZ]Hola [neutral]adiós"), [
    { text: "Hola", emotion: "feliz" },
    { text: "adiós", emotion: "normal" }
  ]);
});

test("TTS emotion prosody layers on top of user preferences and stays within supported limits", () => {
  const base = { language: "es-CO", voice: "female", rate: 35, pitch: 45, volume: 48 };
  const laughing = getTtsEmotionPreferences(base, "risa_exagerada");
  assert.deepEqual({ rate: laughing.rate, pitch: laughing.pitch, volume: laughing.volume }, {
    rate: 50, pitch: 50, volume: 50
  });
  const neutral = getTtsEmotionPreferences(base, "normal");
  assert.deepEqual({ rate: neutral.rate, pitch: neutral.pitch, volume: neutral.volume }, {
    rate: 35, pitch: 45, volume: 48
  });
  assert.equal(laughing.voice, "female");
  assert.equal(laughing.language, "es-CO");
});


test("TTS creates one in-memory MP3 buffer using the selected voice settings", async () => {
  const source = "Texto de prueba para el archivo descargable.";
  let synthesizedText = "";
  let usedPrefs = null;
  const expected = Buffer.alloc(120, 0x41);
  const result = await buildTtsAudioBuffer(source, { language: "es-CO", voice: "female" }, async (text, prefs) => {
    synthesizedText = text;
    usedPrefs = prefs;
    return expected;
  });
  assert.equal(synthesizedText, source);
  assert.equal(usedPrefs.language, "es-CO");
  assert.equal(result.audio.toString(), expected.toString());
});

test("TTS audio file generation rejects empty text and overlong requests", async () => {
  await assert.rejects(() => buildTtsAudioBuffer("   ", {}, async () => Buffer.from("audio")), /texto/i);
  await assert.rejects(() => buildTtsAudioBuffer("x".repeat(3501), {}, async () => Buffer.from("audio")), /3500/i);
});
