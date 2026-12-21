function isValidDate(day, month, year) {
  if (!Number.isInteger(day) || !Number.isInteger(month) || !Number.isInteger(year)) return false;
  if (year < 1900 || year > new Date().getFullYear()) return false;
  const value = new Date(Date.UTC(year, month - 1, day));
  const today = new Date();
  const endOfToday = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return value.getUTCFullYear() === year && value.getUTCMonth() === month - 1 &&
    value.getUTCDate() === day && value.getTime() <= endOfToday;
}
const SPANISH_MONTHS = new Map([
  ["enero",1],["ene",1],["febrero",2],["feb",2],["marzo",3],["mar",3],
  ["abril",4],["abr",4],["mayo",5],["may",5],["junio",6],["jun",6],
  ["julio",7],["jul",7],["agosto",8],["ago",8],["septiembre",9],["setiembre",9],["sep",9],
  ["octubre",10],["oct",10],["noviembre",11],["nov",11],["diciembre",12],["dic",12]
]);
const SPANISH_NUMBERS = new Map([
  ["cero",0],["un",1],["uno",1],["una",1],["dos",2],["tres",3],["cuatro",4],
  ["cinco",5],["seis",6],["siete",7],["ocho",8],["nueve",9],["diez",10],
  ["once",11],["doce",12],["trece",13],["catorce",14],["quince",15],
  ["dieciseis",16],["diecisiete",17],["dieciocho",18],["diecinueve",19],
  ["veinte",20],["veinti",20],["veintiuno",21],["veintiun",21],["veintiuna",21],
  ["veintidos",22],["veintitres",23],["veinticuatro",24],["veinticinco",25],
  ["veintiseis",26],["veintisiete",27],["veintiocho",28],["veintinueve",29],
  ["treinta",30],["cuarenta",40],["cincuenta",50],["sesenta",60],
  ["setenta",70],["ochenta",80],["noventa",90],["cien",100],["ciento",100],
  ["doscientos",200],["doscientas",200],["trescientos",300],["trescientas",300],
  ["cuatrocientos",400],["cuatrocientas",400],["quinientos",500],["quinientas",500],
  ["seiscientos",600],["seiscientas",600],["setecientos",700],["setecientas",700],
  ["ochocientos",800],["ochocientas",800],["novecientos",900],["novecientas",900]
]);
function normalizeDateWords(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es").replace(/[,;]+/g, " ").replace(/[^a-z0-9/.-]+/g, " ")
    .replace(/\s+/g, " ").trim();
}
function parseSpanishNumber(tokens, asYear = false) {
  const words = tokens.filter(Boolean).filter(word => !["de","del","el","la","dia","mes","ano","nacimiento","y"].includes(word));
  if (!words.length) return null;
  if (words.length === 1 && /^\d{1,4}$/.test(words[0])) return Number(words[0]);
  if (asYear && words.length >= 2 && ["diecinueve","veinte"].includes(words[0])) {
    const tail = parseSpanishNumber(words.slice(1), false);
    if (Number.isInteger(tail) && tail >= 0 && tail <= 99) return (words[0] === "diecinueve" ? 1900 : 2000) + tail;
  }
  let total = 0, current = 0;
  for (const word of words) {
    if (word === "mil") {
      total += (current || 1) * 1000;
      current = 0;
      continue;
    }
    if (!SPANISH_NUMBERS.has(word)) return null;
    current += SPANISH_NUMBERS.get(word);
  }
  return total + current;
}
function validParsedBirthday(day, month, year) {
  return isValidDate(day, month, year) ? { day, month, year } : null;
}
export function parseBirthdayDate(input) {
  const raw = normalizeDateWords(input);
  if (!raw) return null;
  const currentYear = new Date().getFullYear();
  const numeric = raw.match(/^(\d{1,4})\s*([/.-])\s*(\d{1,2})\s*\2\s*(\d{1,4})$/);
  if (numeric) {
    const a = Number(numeric[1]), b = Number(numeric[3]), d = Number(numeric[4]);
    return numeric[1].length === 4
      ? validParsedBirthday(d, b, a)
      : validParsedBirthday(a, b, d);
  }

  const tokens = raw.replace(/[/.()-]/g, " ").split(/\s+/).filter(Boolean);
  const monthIndex = tokens.findIndex(token => SPANISH_MONTHS.has(token));
  if (monthIndex >= 0) {
    const month = SPANISH_MONTHS.get(tokens[monthIndex]);
    const before = tokens.slice(0, monthIndex);
    const after = tokens.slice(monthIndex + 1);
    const clean = list => list.filter(word => !["de","del","el","la","dia","mes","ano","nacimiento","y"].includes(word));
    const left = clean(before), right = clean(after);
    // First try the complete day/year phrases around the written month.
    // Partial splits are only fallbacks, otherwise "dos mil ocho" could be
    // misread as day 8 of year 2000.
    if (left.length && right.length) {
      const direct = validParsedBirthday(parseSpanishNumber(left, false), month, parseSpanishNumber(right, true));
      if (direct) return direct;
      const reversed = validParsedBirthday(parseSpanishNumber(right, false), month, parseSpanishNumber(left, true));
      if (reversed) return reversed;
    }
    const candidates = [];
    for (let split = 1; split < left.length; split++) {
      candidates.push([parseSpanishNumber(left.slice(0, split), false), parseSpanishNumber(left.slice(split), true)]);
    }
    for (let split = 1; split < right.length; split++) {
      candidates.push([parseSpanishNumber(right.slice(0, split), false), parseSpanishNumber(right.slice(split), true)]);
      candidates.push([parseSpanishNumber(right.slice(split), false), parseSpanishNumber(right.slice(0, split), true)]);
    }
    for (const [day, year] of candidates) {
      const result = validParsedBirthday(day, month, year);
      if (result) return result;
    }
    return null;
  }

  const clean = tokens.filter(word => !["de","del","el","la","dia","mes","ano","nacimiento","y"].includes(word));
  // Primero admite día-mes-año, con números o palabras, en ese orden.
  for (let yearStart = 1; yearStart < clean.length; yearStart++) {
    const year = parseSpanishNumber(clean.slice(yearStart), true);
    if (!Number.isInteger(year) || year < 1900 || year > currentYear) continue;
    const prefix = clean.slice(0, yearStart);
    for (let split = 1; split < prefix.length; split++) {
      const day = parseSpanishNumber(prefix.slice(0, split));
      const month = parseSpanishNumber(prefix.slice(split));
      const result = validParsedBirthday(day, month, year);
      if (result) return result;
    }
  }
  // También permite año-mes-día.
  for (let yearEnd = 1; yearEnd < clean.length; yearEnd++) {
    const year = parseSpanishNumber(clean.slice(0, yearEnd), true);
    if (!Number.isInteger(year) || year < 1900 || year > currentYear) continue;
    const suffix = clean.slice(yearEnd);
    for (let split = 1; split < suffix.length; split++) {
      const month = parseSpanishNumber(suffix.slice(0, split));
      const day = parseSpanishNumber(suffix.slice(split));
      const result = validParsedBirthday(day, month, year);
      if (result) return result;
    }
  }
  return null;
}
