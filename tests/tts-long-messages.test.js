import test from "node:test";
import assert from "node:assert/strict";
import {
  cleanText,
  MAX_TTS_SEGMENT_LENGTH,
  splitTtsText
} from "../ttsFeatures.js";

test("TTS no longer truncates messages at 280 characters", () => {
  const source = Array.from({ length: 18 }, (_, index) =>
    `Párrafo ${index + 1}: Bixie conserva el contenido completo de este mensaje largo y lo prepara para leerlo en voz alta.`
  ).join(" ");

  const cleaned = cleanText(source);
  assert.ok(cleaned.length > 280);
  assert.equal(cleaned, source);
});

test("long messages are split into ordered segments within the synthesis limit", () => {
  const source = Array.from({ length: 32 }, (_, index) =>
    `Esta es la oración número ${index + 1} y debe conservarse completa durante la lectura.`
  ).join(" ");

  const cleaned = cleanText(source);
  const chunks = splitTtsText(cleaned);

  assert.ok(chunks.length > 1);
  assert.ok(chunks.every(chunk => chunk.length <= MAX_TTS_SEGMENT_LENGTH));
  assert.equal(chunks.join(" "), cleaned);
});

test("sentence boundaries are preferred when text is divided", () => {
  const source = Array.from({ length: 12 }, (_, index) =>
    `La oración ${index + 1} termina aquí.`
  ).join(" ");

  const chunks = splitTtsText(source, 100);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every(chunk => chunk.length <= 100));
  assert.ok(chunks.slice(0, -1).every(chunk => /[.!?…]$/.test(chunk)));
  assert.equal(chunks.join(" "), source);
});

test("a single oversized word is safely divided without losing characters", () => {
  const source = "á".repeat(1800);
  const chunks = splitTtsText(source);

  assert.ok(chunks.length > 1);
  assert.ok(chunks.every(chunk => chunk.length <= MAX_TTS_SEGMENT_LENGTH));
  assert.equal(chunks.join(""), source);
});

test("empty content produces no TTS segments", () => {
  assert.deepEqual(splitTtsText("   "), []);
});
