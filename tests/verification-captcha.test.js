import test from "node:test";
import assert from "node:assert/strict";
import {
  createButtonWordChallenge,
  createWebButtonWordChallenge,
  applyButtonWordChallengeStep
} from "../verificationCaptcha.js";

function deterministicRandom() {
  let count = 0;
  return maximum => {
    const result = (count * 7 + 3) % maximum;
    count += 1;
    return result;
  };
}

test("word challenge contains every answer letter and ten or more unique choices", () => {
  const challenge = createButtonWordChallenge(deterministicRandom());
  assert.ok(challenge.sequence.length >= 6);
  assert.equal(challenge.word, challenge.sequence.join(""));
  assert.ok(challenge.choices.length >= 10);
  assert.equal(new Set(challenge.choices).size, challenge.choices.length);
  for (const letter of challenge.sequence) {
    assert.ok(challenge.choices.includes(letter));
  }
});

test("repeated letters must be selected again in the correct order", () => {
  const challenge = {
    sequence: ["N", "A", "R", "A", "N", "J", "A"],
    choices: ["N", "A", "R", "J", "B", "C", "D", "E"],
    progress: 0,
    attemptsLeft: 3
  };
  let current = challenge;
  for (const letter of challenge.sequence) {
    const result = applyButtonWordChallengeStep(current, current.choices.indexOf(letter));
    current = result.challenge;
  }
  assert.equal(current.progress, challenge.sequence.length);
  assert.equal(current.attemptsLeft, 3);
  assert.equal(applyButtonWordChallengeStep(current, 0).status, "invalid");
});

test("wrong selection consumes an attempt and resets progress", () => {
  const challenge = {
    sequence: ["C", "A", "M", "I", "N", "O"],
    choices: ["C", "A", "M", "I", "N", "O", "X", "Z"],
    progress: 2,
    attemptsLeft: 3
  };
  const wrongIndex = challenge.choices.indexOf("X");
  const result = applyButtonWordChallengeStep(challenge, wrongIndex);
  assert.equal(result.status, "wrong");
  assert.equal(result.challenge.attemptsLeft, 2);
  assert.equal(result.challenge.progress, 0);
  assert.equal(challenge.attemptsLeft, 3);
  assert.equal(challenge.progress, 2);
});

test("the last failed attempt exhausts the challenge", () => {
  const challenge = {
    sequence: ["B", "O", "S", "Q", "U", "E"],
    choices: ["B", "O", "S", "Q", "U", "E", "X", "Z"],
    progress: 0,
    attemptsLeft: 1
  };
  const result = applyButtonWordChallengeStep(challenge, challenge.choices.indexOf("X"));
  assert.equal(result.status, "exhausted");
  assert.equal(result.challenge.attemptsLeft, 0);
});

test("invalid button indexes never consume attempts", () => {
  const challenge = {
    sequence: ["L", "U", "C", "E", "R", "O"],
    choices: ["L", "U", "C", "E", "R", "O", "X", "Z"],
    progress: 0,
    attemptsLeft: 4
  };
  const result = applyButtonWordChallengeStep(challenge, 99);
  assert.equal(result.status, "invalid");
  assert.equal(result.challenge.attemptsLeft, 4);
});

test("web challenge returns an image and keeps its answer out of plaintext markup", () => {
  const challenge = createWebButtonWordChallenge(deterministicRandom());
  assert.ok(challenge.sequenceLength >= 6);
  assert.equal(challenge.sequenceLength, challenge.sequence.length);
  assert.ok(challenge.imageData.startsWith("data:image/svg+xml;base64,"));
  assert.ok(challenge.choices.length >= 10);
  const svg = Buffer.from(challenge.imageData.split(",")[1], "base64").toString("utf8");
  assert.ok(svg.startsWith("<svg"));
  assert.ok(!svg.includes("<text"));
  assert.ok(!svg.includes(challenge.word), "the answer must not be embedded as plaintext");
});

test("web challenge image contains rendered glyph shapes", () => {
  const challenge = createWebButtonWordChallenge(deterministicRandom());
  const svg = Buffer.from(challenge.imageData.split(",")[1], "base64").toString("utf8");
  assert.match(svg, /<rect/);
  assert.doesNotMatch(svg, /undefined|null/);
});
