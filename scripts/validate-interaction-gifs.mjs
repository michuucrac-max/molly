import assert from "node:assert/strict";
import { pickNonRepeatingGif, resetGifSelectionHistory } from "../interactionGifPicker.js";

const three = [
  "https://cdn.example.test/hug/a.gif",
  "https://cdn.example.test/hug/b.gif",
  "https://cdn.example.test/hug/c.gif"
];
resetGifSelectionHistory();
const sequence = Array.from({length: 12}, () => pickNonRepeatingGif("hug", three));
assert.ok(sequence.every(url => three.includes(url)), "La selección debe devolver una URL de la categoría.");
for (let i = 2; i < sequence.length; i++) {
  assert.notEqual(sequence[i], sequence[i - 1], "No debe repetir el GIF inmediatamente anterior.");
  assert.notEqual(sequence[i], sequence[i - 2], "No debe repetir los dos GIF anteriores si hay tres opciones.");
}

resetGifSelectionHistory();
const two = ["https://cdn.example.test/pat/a.gif", "https://cdn.example.test/pat/b.gif"];
const alternating = Array.from({length: 8}, () => pickNonRepeatingGif("pat", two));
for (let i = 1; i < alternating.length; i++) {
  assert.notEqual(alternating[i], alternating[i - 1], "Con dos GIF debe alternar entre ambas opciones.");
}

resetGifSelectionHistory();
const onlyOne = ["https://cdn.example.test/cry/only.gif"];
assert.equal(pickNonRepeatingGif("cry", onlyOne), onlyOne[0]);
assert.equal(pickNonRepeatingGif("cry", onlyOne), onlyOne[0], "Una única opción se puede repetir.");

resetGifSelectionHistory();
const duplicateVariants = [
  "https://cdn.example.test/wave/reused.gif?size=small",
  "https://cdn.example.test/wave/reused.gif?size=large"
];
assert.equal(pickNonRepeatingGif("wave", duplicateVariants), duplicateVariants[0]);
assert.equal(pickNonRepeatingGif("wave", duplicateVariants), duplicateVariants[0], "Las variantes de consulta de la misma ruta cuentan como un solo GIF.");

console.log("Selección anti-repetición de GIF validada.");
