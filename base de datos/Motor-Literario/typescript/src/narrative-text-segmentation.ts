/**
 * Segmentación conservadora y compartida de oraciones para auditorías narrativas.
 * Conserva offsets UTF-16 y evita cortes en decimales, abreviaturas e iniciales.
 * No intenta resolver límites semánticos ambiguos: una segmentación es evidencia técnica,
 * no una afirmación sobre la estructura literaria definitiva.
 */
export interface NarrativeSentenceSpan {
  readonly start: number;
  readonly end: number;
}

const ABBREVIATIONS = new Set([
  "sr", "sra", "srta", "dr", "dra", "prof", "profa", "p ej", "p.ej",
  "etc", "núm", "num", "n.º", "nº", "vol", "pág", "pag", "cap",
  "art", "aprox", "av", "ud", "uds", "d", "dña", "ee", "uu",
  "mr", "mrs", "ms", "drs", "prof", "st", "vs", "e.g", "i.e",
  "fig", "no", "inc", "jr", "sr"
]);

const CLOSING_PUNCTUATION = new Set(["»", "”", "’", "\"", "'", ")", "]", "}"]);

function isAbbreviationPeriod(text: string, index: number): boolean {
  const before = text.slice(0, index);
  const match = before.match(/([\p{L}\p{M}]+)$/u);
  if (!match) return false;
  const token = match[1]!.toLocaleLowerCase();
  if (ABBREVIATIONS.has(token)) return true;
  // Iniciales personales (p. ej., «J. R. Tolkien»).
  return Array.from(token).length === 1 && index + 1 < text.length &&
    /\s/u.test(text[index + 1]!);
}

function isDecimalPoint(text: string, index: number): boolean {
  return index > 0 && index + 1 < text.length &&
    /\p{N}/u.test(text[index - 1]!) && /\p{N}/u.test(text[index + 1]!);
}

/** Devuelve segmentos no vacíos, sin recortar sus offsets originales. */
export function segmentNarrativeSentences(
  text: string,
  maxSentences = 100_000
): readonly NarrativeSentenceSpan[] {
  if (typeof text !== "string" || !Number.isSafeInteger(maxSentences) || maxSentences < 1) {
    throw new Error("Entrada inválida para segmentar oraciones narrativas.");
  }
  const spans: NarrativeSentenceSpan[] = [];
  let start = 0;
  const append = (rawEnd: number): boolean => {
    let a = start;
    let b = rawEnd;
    while (a < b && /\s/u.test(text[a]!)) a += 1;
    while (b > a && /\s/u.test(text[b - 1]!)) b -= 1;
    if (b > a && /[\p{L}\p{N}]/u.test(text.slice(a, b))) spans.push({ start: a, end: b });
    start = rawEnd;
    return spans.length >= maxSentences;
  };

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]!;
    if (character === "\r" || character === "\n") {
      let firstBreakEnd = index + 1;
      if (character === "\r" && text[firstBreakEnd] === "\n") firstBreakEnd += 1;

      // Un solo salto suele ser ajuste de línea dentro del mismo párrafo.
      // Solo un salto en blanco (dos separadores con espacios opcionales) cierra el segmento.
      let secondBreakStart = firstBreakEnd;
      while (text[secondBreakStart] === " " || text[secondBreakStart] === "\t") {
        secondBreakStart += 1;
      }
      const hasParagraphBreak = text[secondBreakStart] === "\r" || text[secondBreakStart] === "\n";
      if (hasParagraphBreak) {
        if (append(index)) return spans;
        let paragraphEnd = secondBreakStart + 1;
        if (text[secondBreakStart] === "\r" && text[paragraphEnd] === "\n") paragraphEnd += 1;
        while (paragraphEnd < text.length) {
          let nextBreak = paragraphEnd;
          while (text[nextBreak] === " " || text[nextBreak] === "\t") nextBreak += 1;
          if (text[nextBreak] !== "\r" && text[nextBreak] !== "\n") break;
          paragraphEnd = nextBreak + 1;
          if (text[nextBreak] === "\r" && text[paragraphEnd] === "\n") paragraphEnd += 1;
        }
        start = paragraphEnd;
        index = paragraphEnd - 1;
      } else {
        index = firstBreakEnd - 1;
      }
      continue;
    }
    if (character !== "." && character !== "!" && character !== "?") continue;
    if (character === "." && (isDecimalPoint(text, index) || isAbbreviationPeriod(text, index))) continue;

    let end = index + 1;
    while (end < text.length && /[.!?]/u.test(text[end]!)) end += 1;
    // Las comillas y cierres pertenecen a la oración que termina.
    while (end < text.length && CLOSING_PUNCTUATION.has(text[end]!)) end += 1;
    const next = text[end];
    if (next !== undefined && !/\s/u.test(next)) continue;
    if (append(end)) return spans;
    index = end - 1;
  }
  append(text.length);
  return spans;
}
