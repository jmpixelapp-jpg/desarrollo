/**
 * Segmentación determinista propia para los 30 idiomas objetivo.
 * Los offsets son UTF-16 y apuntan al texto original sin normalizar.
 * En zh/ja/th se abstiene de inventar límites léxicos: devuelve unidades
 * de oración/párrafo y declara word segmentation no implementada.
 */
export const MULTILINGUAL_SEGMENTATION_VERSION = "0.1.0";
export const MAX_SEGMENTATION_UNITS = 2_000_000;

export type SegmentationLanguage =
  | "en" | "zh" | "es" | "fr" | "de" | "ru" | "ja" | "pt" | "it" | "ar"
  | "ko" | "nl" | "hi" | "bn" | "ur" | "tr" | "pl" | "sv" | "fa" | "id"
  | "vi" | "el" | "he" | "uk" | "ro" | "cs" | "th" | "da" | "no" | "ta";

export interface TextSpan {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

export interface MultilingualSegmentationInput {
  readonly language: SegmentationLanguage;
  readonly text: string;
  readonly maxUnits?: number;
}

export interface MultilingualSegmentationResult {
  readonly language: SegmentationLanguage;
  readonly paragraphs: readonly TextSpan[];
  readonly sentences: readonly TextSpan[];
  readonly tokens: readonly TextSpan[];
  readonly tokenization: "whitespace-baseline" | "word-segmentation-unavailable";
  readonly warnings: readonly string[];
}

const NO_SPACE_WORD_BOUNDARIES = new Set<SegmentationLanguage>(["zh", "ja", "th"]);
const TERMINATORS: Readonly<Record<SegmentationLanguage, ReadonlySet<string>>> = Object.freeze({
  en: new Set([".", "!", "?", "…"]), zh: new Set(["。", "！", "？", "!", "?", "…"]),
  es: new Set([".", "!", "?", "…"]), fr: new Set([".", "!", "?", "…"]),
  de: new Set([".", "!", "?", "…"]), ru: new Set([".", "!", "?", "…"]),
  ja: new Set(["。", "！", "？", "!", "?", "…"]), pt: new Set([".", "!", "?", "…"]),
  it: new Set([".", "!", "?", "…"]), ar: new Set([".", "!", "؟", "…"]),
  ko: new Set([".", "!", "?", "。", "！", "？", "…"]), nl: new Set([".", "!", "?", "…"]),
  hi: new Set(["।", "॥", ".", "!", "?"]), bn: new Set(["।", "॥", ".", "!", "?"]),
  ur: new Set([".", "!", "؟", "…"]), tr: new Set([".", "!", "?", "…"]),
  pl: new Set([".", "!", "?", "…"]), sv: new Set([".", "!", "?", "…"]),
  fa: new Set([".", "!", "؟", "…"]), id: new Set([".", "!", "?", "…"]),
  vi: new Set([".", "!", "?", "…"]), el: new Set([".", "!", "?", "…"]),
  he: new Set([".", "!", "?", "…"]), uk: new Set([".", "!", "?", "…"]),
  ro: new Set([".", "!", "?", "…"]), cs: new Set([".", "!", "?", "…"]),
  th: new Set([".", "!", "?", "ฯ", "…"]), da: new Set([".", "!", "?", "…"]),
  no: new Set([".", "!", "?", "…"]), ta: new Set([".", "!", "?", "…"])
});
const CLOSERS = new Set(['"', "'", "”", "’", "»", "›", ")", "]", "}", "」", "』", "】", "）"]);
const isWhitespace = (value: string): boolean => /\s/u.test(value);

function span(text: string, start: number, end: number): TextSpan {
  return Object.freeze({ start, end, text: text.slice(start, end) });
}

function trimSpan(text: string, start: number, end: number): TextSpan | undefined {
  while (start < end && isWhitespace(text[start] ?? "")) start++;
  while (end > start && isWhitespace(text[end - 1] ?? "")) end--;
  return end > start ? span(text, start, end) : undefined;
}

function splitParagraphs(text: string): TextSpan[] {
  const result: TextSpan[] = [];
  const pattern = /[^\r\n]+(?:\r\n|\r|\n|$)/gu;
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    const item = trimSpan(text, start, end);
    if (item) result.push(item);
  }
  return result;
}

function splitSentences(text: string, language: SegmentationLanguage): TextSpan[] {
  const result: TextSpan[] = [];
  const endings = TERMINATORS[language];
  let start = 0;
  let cursor = 0;
  while (cursor < text.length) {
    const point = String.fromCodePoint(text.codePointAt(cursor) ?? 0);
    const next = cursor + point.length;
    if (endings.has(point)) {
      let end = next;
      while (end < text.length) {
        const following = String.fromCodePoint(text.codePointAt(end) ?? 0);
        if (!CLOSERS.has(following)) break;
        end += following.length;
      }
      const item = trimSpan(text, start, end);
      if (item) result.push(item);
      start = end;
      cursor = end;
    } else {
      cursor = next;
    }
  }
  const tail = trimSpan(text, start, text.length);
  if (tail) result.push(tail);
  return result;
}

function splitWhitespaceTokens(text: string): TextSpan[] {
  const result: TextSpan[] = [];
  const pattern = /\S+/gu;
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    result.push(span(text, start, start + match[0].length));
  }
  return result;
}

/**
 * No realiza detección de idioma ni análisis sintáctico. La segmentación
 * por espacios es una base explícita, no un tokenizador lingüístico completo.
 */
export function segmentMultilingualText(input: MultilingualSegmentationInput): MultilingualSegmentationResult {
  if (!input || typeof input !== "object") throw new TypeError("La entrada es obligatoria.");
  if (typeof input.text !== "string") throw new TypeError("text debe ser una cadena.");
  if (!Object.hasOwn(TERMINATORS, input.language)) throw new TypeError("language no pertenece a los 30 idiomas objetivo.");
  const limit = input.maxUnits ?? MAX_SEGMENTATION_UNITS;
  if (!Number.isSafeInteger(limit) || limit < 0) throw new RangeError("maxUnits debe ser un entero no negativo.");
  if (input.text.length > limit) throw new RangeError("El texto supera el límite de unidades UTF-16.");
  const noWordBoundaries = NO_SPACE_WORD_BOUNDARIES.has(input.language);
  return Object.freeze({
    language: input.language,
    paragraphs: Object.freeze(splitParagraphs(input.text)),
    sentences: Object.freeze(splitSentences(input.text, input.language)),
    tokens: Object.freeze(noWordBoundaries ? [] : splitWhitespaceTokens(input.text)),
    tokenization: noWordBoundaries ? "word-segmentation-unavailable" : "whitespace-baseline",
    warnings: Object.freeze([
      "Los límites de oración son heurísticos: abreviaturas, decimales, citas y puntuación literaria requieren revisión contextual.",
      ...(noWordBoundaries
        ? ["No se generan tokens de palabra para este idioma porque el límite por espacios no es válido; hace falta un segmentador léxico propio."]
        : ["Los tokens son unidades separadas por espacios, no análisis morfológico ni validación léxica."]),
      "Los offsets son índices UTF-16 sobre el texto original; no se normaliza ni modifica la entrada."
    ])
  });
}
