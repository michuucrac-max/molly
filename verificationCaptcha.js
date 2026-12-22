import { randomInt as secureRandomInt } from "node:crypto";

const WORDS = Object.freeze([
  "BOSQUE", "CAMINO", "LUCERO", "MUSICA", "PLANETA",
  "GIRASOL", "NARANJA", "VENTANA", "MARIPOSA", "ESTRELLA"
]);
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const CHOICE_COUNT = 8;

function pick(randomIndex, maximum) {
  const value = Number(randomIndex(maximum));
  return Number.isInteger(value) && value >= 0 && value < maximum
    ? value
    : secureRandomInt(maximum);
}

/**
 * Creates a short Spanish word challenge with eight unique letter buttons.
 * randomIndex is injectable so the generator can be tested deterministically.
 */
export function createButtonWordChallenge(randomIndex = secureRandomInt) {
  const word = WORDS[pick(randomIndex, WORDS.length)];
  const sequence = [...word];
  const choices = [...new Set(sequence)];
  const decoys = ALPHABET.filter(letter => !choices.includes(letter));

  while (choices.length < CHOICE_COUNT) {
    choices.push(decoys.splice(pick(randomIndex, decoys.length), 1)[0]);
  }

  for (let index = choices.length - 1; index > 0; index--) {
    const swap = pick(randomIndex, index + 1);
    [choices[index], choices[swap]] = [choices[swap], choices[index]];
  }

  return { word, sequence, choices };
}

/**
 * Applies one button press without mutating the original challenge.
 * A wrong letter consumes one attempt and resets the sequence progress.
 */
export function applyButtonWordChallengeStep(challenge, choiceIndex) {
  const sequence = Array.isArray(challenge?.sequence) ? challenge.sequence : [];
  const choices = Array.isArray(challenge?.choices) ? challenge.choices : [];
  const progress = Number.isInteger(challenge?.progress) ? challenge.progress : 0;
  const attempts = Number.isInteger(challenge?.attemptsLeft) ? challenge.attemptsLeft : 0;

  if (!sequence.length || progress < 0 || progress >= sequence.length ||
      !Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex >= choices.length) {
    return { status: "invalid", challenge };
  }

  if (choices[choiceIndex] !== sequence[progress]) {
    const attemptsLeft = Math.max(0, attempts - 1);
    const nextChallenge = { ...challenge, progress: 0, attemptsLeft };
    return {
      status: attemptsLeft === 0 ? "exhausted" : "wrong",
      challenge: nextChallenge
    };
  }

  const nextProgress = progress + 1;
  const nextChallenge = { ...challenge, progress: nextProgress };
  return {
    status: nextProgress >= sequence.length ? "complete" : "progress",
    challenge: nextChallenge
  };
}
