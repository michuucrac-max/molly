import test from "node:test";
import assert from "node:assert/strict";
import { TTS_LANGUAGES, TTS_VOICES, searchTtsLanguages } from "../ttsLanguages.js";

test("includes all 22 Spanish locales listed by Microsoft Speech", () => {
  const expected = [
    "es-AR", "es-BO", "es-CL", "es-CO", "es-CR", "es-CU", "es-DO",
    "es-EC", "es-ES", "es-GQ", "es-GT", "es-HN", "es-MX", "es-NI",
    "es-PA", "es-PE", "es-PR", "es-PY", "es-SV", "es-US", "es-UY", "es-VE"
  ];
  const actual = TTS_LANGUAGES.filter(language => language.value.startsWith("es-")).map(language => language.value);
  assert.deepEqual(actual, expected);
});

test("every advertised language has female and male voice IDs for its locale", () => {
  for (const { value } of TTS_LANGUAGES) {
    assert.ok(TTS_VOICES[value]?.female, value + " is missing a female voice");
    assert.ok(TTS_VOICES[value]?.male, value + " is missing a male voice");
    assert.ok(TTS_VOICES[value].female.startsWith(value + "-"), value + " female voice has a mismatched locale");
    assert.ok(TTS_VOICES[value].male.startsWith(value + "-"), value + " male voice has a mismatched locale");
  }
});

test("uses currently listed standard Mandarin neural voice IDs", () => {
  assert.equal(TTS_VOICES["zh-CN"]?.female, "zh-CN-XiaoyanNeural");
  assert.equal(TTS_VOICES["zh-CN"]?.male, "zh-CN-YunfengNeural");
});

test("language search supports regional codes and accent-insensitive names", () => {
  assert.equal(searchTtsLanguages("es-MX")[0]?.value, "es-MX");
  assert.equal(searchTtsLanguages("Mexico")[0]?.value, "es-MX");
  assert.equal(searchTtsLanguages("espanol (mexico)")[0]?.value, "es-MX");
  assert.equal(searchTtsLanguages("English (United Kingdom)")[0]?.value, "en-GB");
});

test("autocomplete result count never exceeds Discord's 25-choice limit", () => {
  assert.ok(searchTtsLanguages("", 100).length <= 25);
  assert.ok(searchTtsLanguages("es", 100).length <= 25);
});
