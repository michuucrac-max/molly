import { randomInt as secureRandomInt } from "node:crypto";

const WORDS = Object.freeze([
  "BOSQUE", "CAMINO", "LUCERO", "MUSICA", "PLANETA", "GIRASOL",
  "NARANJA", "VENTANA", "MARIPOSA", "ESTRELLA", "LIBELULA",
  "MONTANA", "COCODRILO", "CARACOLA", "VOLCANES", "GALAXIAS",
  "CEREZAS", "PANTALON", "CUADERNO", "TECLADO", "PRIMAVERA",
  "MARINERO", "ESPEJOS", "CASCADA", "LINTERNA", "BRUJULA",
  "TORMENTA", "CAMPANA", "MISTERIO", "RELAMPAGO", "COMETAS",
  "CANGREJO", "MONEDAS", "CARAMELO", "ANIMALES", "JARDINES",
  "ORQUIDEA", "PLANETAS", "PINGUINO", "BIBLIOTECA"
]);
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const CHOICE_COUNT = 10;
const GLYPHS = Object.freeze({
  A:["01110","10001","10001","11111","10001","10001","10001"],
  B:["11110","10001","10001","11110","10001","10001","11110"],
  C:["01111","10000","10000","10000","10000","10000","01111"],
  D:["11110","10001","10001","10001","10001","10001","11110"],
  E:["11111","10000","10000","11110","10000","10000","11111"],
  F:["11111","10000","10000","11110","10000","10000","10000"],
  G:["01111","10000","10000","10111","10001","10001","01111"],
  H:["10001","10001","10001","11111","10001","10001","10001"],
  I:["11111","00100","00100","00100","00100","00100","11111"],
  J:["00111","00010","00010","00010","10010","10010","01100"],
  K:["10001","10010","10100","11000","10100","10010","10001"],
  L:["10000","10000","10000","10000","10000","10000","11111"],
  M:["10001","11011","10101","10101","10001","10001","10001"],
  N:["10001","11001","10101","10011","10001","10001","10001"],
  O:["01110","10001","10001","10001","10001","10001","01110"],
  P:["11110","10001","10001","11110","10000","10000","10000"],
  Q:["01110","10001","10001","10001","10101","10010","01101"],
  R:["11110","10001","10001","11110","10100","10010","10001"],
  S:["01111","10000","10000","01110","00001","00001","11110"],
  T:["11111","00100","00100","00100","00100","00100","00100"],
  U:["10001","10001","10001","10001","10001","10001","01110"],
  V:["10001","10001","10001","10001","10001","01010","00100"],
  W:["10001","10001","10001","10101","10101","10101","01010"],
  X:["10001","10001","01010","00100","01010","10001","10001"],
  Y:["10001","10001","01010","00100","00100","00100","00100"],
  Z:["11111","00001","00010","00100","01000","10000","11111"]
});

function pick(randomIndex, maximum) {
  if (!Number.isInteger(maximum) || maximum <= 0) return 0;
  const value = Number(randomIndex(maximum));
  return Number.isInteger(value) && value >= 0 && value < maximum
    ? value
    : secureRandomInt(maximum);
}

/** Creates a word challenge with ten or more unique letter buttons. */
export function createButtonWordChallenge(randomIndex = secureRandomInt) {
  const word = WORDS[pick(randomIndex, WORDS.length)];
  const sequence = [...word];
  const choices = [...new Set(sequence)];
  const decoys = ALPHABET.filter(letter => !choices.includes(letter));
  const targetChoiceCount = Math.min(ALPHABET.length, Math.max(CHOICE_COUNT, choices.length + 3));
  while (choices.length < targetChoiceCount && decoys.length) {
    choices.push(decoys.splice(pick(randomIndex, decoys.length), 1)[0]);
  }
  for (let index = choices.length - 1; index > 0; index--) {
    const swap = pick(randomIndex, index + 1);
    [choices[index], choices[swap]] = [choices[swap], choices[index]];
  }
  return { word, sequence, choices };
}

/** Draws the answer as bitmap-like SVG shapes; the sequence remains server-side. */
function renderWordImage(sequence, randomIndex = secureRandomInt) {
  const cell = 8, glyphWidth = 40, glyphHeight = 56, gap = 10, side = 20;
  const height = 112;
  const width = side * 2 + sequence.length * glyphWidth + Math.max(0, sequence.length - 1) * gap;
  const top = Math.round((height - glyphHeight) / 2);
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">`,
    `<rect width="${width}" height="${height}" rx="14" fill="#241a30"/>`
  ];
  for (let index = 0; index < 5; index++) {
    const x1=pick(randomIndex,width), y1=pick(randomIndex,height);
    const x2=pick(randomIndex,width), y2=pick(randomIndex,height);
    parts.push(`<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#a88bb5" stroke-width="1.2" opacity=".16"/>`);
  }
  for (let index = 0; index < 30; index++) {
    const x=pick(randomIndex,width), y=pick(randomIndex,height), radius=1+pick(randomIndex,3);
    parts.push(`<circle cx="${x}" cy="${y}" r="${radius}" fill="#c9a6d5" opacity=".20"/>`);
  }
  sequence.forEach((letter,index)=>{
    const rows=GLYPHS[letter];
    if(!rows)throw new Error("El generador CAPTCHA recibió una letra no compatible.");
    const x=side+index*(glyphWidth+gap), cx=x+glyphWidth/2, cy=top+glyphHeight/2;
    const rotation=pick(randomIndex,11)-5;
    const rectangles=[];
    for(let row=0;row<rows.length;row++)for(let column=0;column<rows[row].length;column++){
      if(rows[row][column]==="1")rectangles.push(`<rect x="${x+column*cell}" y="${top+row*cell}" width="6.8" height="6.8" rx="1.5"/>`);
    }
    parts.push(`<g fill="#ffe5f2" transform="rotate(${rotation} ${cx} ${cy})">${rectangles.join("")}</g>`);
  });
  parts.push("</svg>");
  return "data:image/svg+xml;base64,"+Buffer.from(parts.join(""),"utf8").toString("base64");
}

/** Web challenge payload. The answer itself is intentionally kept private. */
export function createWebButtonWordChallenge(randomIndex = secureRandomInt) {
  const challenge=createButtonWordChallenge(randomIndex);
  return {...challenge,sequenceLength:challenge.sequence.length,imageData:renderWordImage(challenge.sequence,randomIndex)};
}

/** Applies one button press without mutating the original Discord challenge. */
export function applyButtonWordChallengeStep(challenge, choiceIndex) {
  const sequence=Array.isArray(challenge?.sequence)?challenge.sequence:[];
  const choices=Array.isArray(challenge?.choices)?challenge.choices:[];
  const progress=Number.isInteger(challenge?.progress)?challenge.progress:0;
  const attempts=Number.isInteger(challenge?.attemptsLeft)?challenge.attemptsLeft:0;
  if(!sequence.length||progress<0||progress>=sequence.length||
    !Number.isInteger(choiceIndex)||choiceIndex<0||choiceIndex>=choices.length){
    return {status:"invalid",challenge};
  }
  if(choices[choiceIndex]!==sequence[progress]){
    const attemptsLeft=Math.max(0,attempts-1);
    const nextChallenge={...challenge,progress:0,attemptsLeft};
    return {status:attemptsLeft===0?"exhausted":"wrong",challenge:nextChallenge};
  }
  const nextProgress=progress+1;
  const nextChallenge={...challenge,progress:nextProgress};
  return {status:nextProgress>=sequence.length?"complete":"progress",challenge:nextChallenge};
}
