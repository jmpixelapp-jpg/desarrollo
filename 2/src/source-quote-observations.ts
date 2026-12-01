export type SourceQuoteLanguageCode =
  | "en" | "zh" | "es" | "fr" | "de" | "ru" | "ja" | "pt" | "it" | "ar"
  | "ko" | "nl" | "hi" | "bn" | "ur" | "tr" | "pl" | "sv" | "fa" | "id"
  | "vi" | "el" | "he" | "uk" | "ro" | "cs" | "th" | "da" | "no" | "ta";

export type SourceQuoteStyle =
  | "ascii-double"
  | "fullwidth-double"
  | "curly-double"
  | "low-high-double"
  | "curly-single"
  | "guillemets"
  | "single-guillemets"
  | "reversed-guillemets"
  | "japanese-corner"
  | "japanese-white-corner"
  | "double-prime";

export interface SourceQuoteObservationOptions {
  readonly maxTextUnits?: number;
  readonly maxCodePoints?: number;
  readonly maxQuoteMarks?: number;
}

export interface SourceQuotedSpan {
  readonly id: string;
  readonly style: SourceQuoteStyle;
  readonly start: number;
  readonly end: number;
  readonly contentStart: number;
  readonly contentEnd: number;
  readonly surface: string;
  readonly content: string;
  readonly openingDelimiter: string;
  readonly closingDelimiter: string;
  readonly depth: number;
  readonly ordinal: number;
}

export interface SourceQuoteOpenCandidate {
  readonly id: string;
  readonly style: SourceQuoteStyle;
  readonly start: number;
  readonly openingEnd: number;
  readonly contentStart: number;
  readonly observedEnd: number;
  readonly observedSurface: string;
  readonly observedContent: string;
  readonly openingDelimiter: string;
  readonly depth: number;
  readonly status: "unclosed-at-end" | "open-at-budget";
}

export interface SourceQuoteDelimiterObservation {
  readonly role: "opening" | "closing" | "unmatched-closing";
  readonly style: SourceQuoteStyle;
  readonly start: number;
  readonly end: number;
  readonly surface: string;
  readonly pairId: string | null;
  readonly depth: number;
  readonly ordinal: number;
}

export interface SourceQuoteObservationResult {
  readonly extractor: "narrative-intelligence/source-quote-observations";
  readonly version: "0.1.0";
  readonly algorithm: "project-quote-boundary-stack-2026-11";
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly declaredLanguage: SourceQuoteLanguageCode;
  readonly status: "complete" | "partial";
  readonly processedTextUnits: number;
  readonly processedCodePointCount: number;
  readonly quotedSpans: readonly SourceQuotedSpan[];
  readonly openCandidates: readonly SourceQuoteOpenCandidate[];
  readonly delimiters: readonly SourceQuoteDelimiterObservation[];
  readonly unmatchedClosingCount: number;
  readonly maximumNestingDepth: number;
  readonly unprocessedRange: { readonly start: number; readonly end: number } | null;
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}

interface QuoteRule {
  readonly open: string;
  readonly closes: readonly string[];
  readonly style: SourceQuoteStyle;
  readonly symmetric?: boolean;
  readonly ambiguousSingle?: boolean;
}

interface OpenFrame {
  readonly id: string;
  readonly rule: QuoteRule;
  readonly start: number;
  readonly openingEnd: number;
  readonly contentStart: number;
  readonly depth: number;
}

interface QuoteDelimiterInternal {
  readonly role: SourceQuoteDelimiterObservation["role"];
  readonly style: SourceQuoteStyle;
  readonly start: number;
  readonly end: number;
  readonly surface: string;
  readonly pairId: string | null;
  readonly depth: number;
}

const LANGUAGE_CODES: readonly SourceQuoteLanguageCode[] = Object.freeze([
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar", "ko", "nl",
  "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id", "vi", "el", "he", "uk",
  "ro", "cs", "th", "da", "no", "ta"
]);

export const SOURCE_QUOTE_OBSERVATIONS_VERSION = "0.1.0" as const;
export const DEFAULT_MAX_SOURCE_QUOTE_TEXT_UNITS = 2_000_000;
export const MAX_SOURCE_QUOTE_TEXT_UNITS = 2_000_000;
export const DEFAULT_MAX_SOURCE_QUOTE_CODE_POINTS = 500_000;
export const MAX_SOURCE_QUOTE_CODE_POINTS = 500_000;
export const DEFAULT_MAX_SOURCE_QUOTE_MARKS = 100_000;
export const MAX_SOURCE_QUOTE_MARKS = 250_000;

/**
 * Formas de cita incluidas en el clasificador propio inicial. Son reglas de
 * delimitación, no una tabla exhaustiva de convenciones regionales.
 */
const QUOTE_RULES: readonly QuoteRule[] = Object.freeze([
  { open: '"', closes: Object.freeze(['"']), style: "ascii-double", symmetric: true },
  { open: "＂", closes: Object.freeze(["＂"]), style: "fullwidth-double", symmetric: true },
  { open: "“", closes: Object.freeze(["”"]), style: "curly-double" },
  { open: "„", closes: Object.freeze(["“", "”"]), style: "low-high-double" },
  { open: "‘", closes: Object.freeze(["’"]), style: "curly-single", ambiguousSingle: true },
  { open: "«", closes: Object.freeze(["»"]), style: "guillemets" },
  { open: "‹", closes: Object.freeze(["›"]), style: "single-guillemets" },
  { open: "「", closes: Object.freeze(["」"]), style: "japanese-corner" },
  { open: "『", closes: Object.freeze(["』"]), style: "japanese-white-corner" },
  { open: "〝", closes: Object.freeze(["〞"]), style: "double-prime" }
]);

const OPEN_RULES = new Map<string, QuoteRule[]>(QUOTE_RULES.reduce((entries, rule) => {
  const list = entries.get(rule.open) ?? [];
  list.push(rule);
  entries.set(rule.open, list);
  return entries;
}, new Map<string, QuoteRule[]>()));

const CLOSING_MARKS = new Set(QUOTE_RULES.flatMap(rule => [...rule.closes]));
const DANISH_REVERSED_GUILLEMETS: QuoteRule = Object.freeze({
  open: "»", closes: Object.freeze(["«"]), style: "reversed-guillemets"
});

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

function readDataProperty(record: Record<string, unknown>, key: string): unknown {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(record, key);
  } catch {
    throw new TypeError("La entrada contiene propiedades inaccesibles.");
  }
  if (!descriptor || !Object.hasOwn(descriptor, "value")) {
    throw new TypeError("La entrada contiene una propiedad ausente o ejecutable: " + key + ".");
  }
  return descriptor.value;
}

function validateSnapshot(value: unknown): asserts value is {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: SourceQuoteLanguageCode;
  readonly text: string;
} {
  if (!isPlainRecord(value)) throw new TypeError("La instantánea debe ser un objeto plano.");
  const projectId = readDataProperty(value, "projectId");
  const documentId = readDataProperty(value, "documentId");
  const revision = readDataProperty(value, "revision");
  const language = readDataProperty(value, "language");
  const text = readDataProperty(value, "text");
  if (typeof projectId !== "string" || !projectId.trim() || projectId.length > 256 ||
      typeof documentId !== "string" || !documentId.trim() || documentId.length > 256) {
    throw new TypeError("projectId o documentId no es válido.");
  }
  if (typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 0) {
    throw new TypeError("revision debe ser un entero seguro no negativo.");
  }
  if (typeof language !== "string" || !LANGUAGE_CODES.includes(language as SourceQuoteLanguageCode)) {
    throw new TypeError("El código de idioma declarado no pertenece al catálogo de 30 idiomas.");
  }
  if (typeof text !== "string" || text.length > MAX_SOURCE_QUOTE_TEXT_UNITS) {
    throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16 o no es una cadena.");
  }
}

function readOption(
  options: Record<string, unknown>,
  key: keyof SourceQuoteObservationOptions,
  fallback: number
): number {
  const value = Object.hasOwn(options, key) ? readDataProperty(options, key) : fallback;
  const upper = key === "maxTextUnits" ? MAX_SOURCE_QUOTE_TEXT_UNITS
    : key === "maxCodePoints" ? MAX_SOURCE_QUOTE_CODE_POINTS : MAX_SOURCE_QUOTE_MARKS;
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1 || value > upper) {
    throw new RangeError(key + " debe estar entre 1 y " + upper + ".");
  }
  return value;
}

function codePointBefore(text: string, offset: number): number | null {
  if (offset <= 0) return null;
  const last = text.charCodeAt(offset - 1);
  if (last >= 0xdc00 && last <= 0xdfff && offset >= 2) {
    const first = text.charCodeAt(offset - 2);
    if (first >= 0xd800 && first <= 0xdbff) return ((first - 0xd800) * 0x400) + (last - 0xdc00) + 0x10000;
  }
  return last;
}

function isApproximateWordScalar(codePoint: number | null): boolean {
  if (codePoint === null) return false;
  return (codePoint >= 0x0030 && codePoint <= 0x0039) ||
    (codePoint >= 0x0041 && codePoint <= 0x005a) ||
    (codePoint >= 0x0061 && codePoint <= 0x007a) ||
    (codePoint >= 0x00c0 && codePoint <= 0x02af) ||
    (codePoint >= 0x0370 && codePoint <= 0x052f) ||
    (codePoint >= 0x0590 && codePoint <= 0x0dff) ||
    (codePoint >= 0x0e00 && codePoint <= 0x0eff) ||
    (codePoint >= 0x3040 && codePoint <= 0x30ff) ||
    (codePoint >= 0x3400 && codePoint <= 0x9fff) ||
    (codePoint >= 0xac00 && codePoint <= 0xd7af) ||
    (codePoint >= 0xf900 && codePoint <= 0xfaff);
}

function isInternalCurlyApostrophe(text: string, offset: number): boolean {
  if (text.charAt(offset) !== "‘") return false;
  const next = text.codePointAt(offset + 1) ?? null;
  return isApproximateWordScalar(codePointBefore(text, offset)) &&
    isApproximateWordScalar(next);
}

function freezeDelimiter(item: QuoteDelimiterInternal, ordinal: number): SourceQuoteDelimiterObservation {
  return Object.freeze({ ...item, ordinal });
}

/**
 * Recupera spans delimitados por signos de cita visibles. No determina si son
 * diálogo, pensamiento, título o cita editorial y nunca atribuye hablantes.
 */
export function observeNarrativeQuoteBoundaries(
  snapshotValue: unknown,
  optionsValue: SourceQuoteObservationOptions = {}
): SourceQuoteObservationResult {
  validateSnapshot(snapshotValue);
  if (!isPlainRecord(optionsValue)) throw new TypeError("Las opciones deben ser un objeto plano.");
  const maxTextUnits = readOption(optionsValue as Record<string, unknown>, "maxTextUnits", DEFAULT_MAX_SOURCE_QUOTE_TEXT_UNITS);
  const maxCodePoints = readOption(optionsValue as Record<string, unknown>, "maxCodePoints", DEFAULT_MAX_SOURCE_QUOTE_CODE_POINTS);
  const maxQuoteMarks = readOption(optionsValue as Record<string, unknown>, "maxQuoteMarks", DEFAULT_MAX_SOURCE_QUOTE_MARKS);
  const snapshot = snapshotValue;
  let textLimit = Math.min(snapshot.text.length, maxTextUnits);
  if (textLimit > 0 && textLimit < snapshot.text.length) {
    const before = snapshot.text.charCodeAt(textLimit - 1);
    const after = snapshot.text.charCodeAt(textLimit);
    if (before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff) textLimit -= 1;
  }

  const stack: OpenFrame[] = [];
  const quotedSpans: SourceQuotedSpan[] = [];
  const delimiterEvents: QuoteDelimiterInternal[] = [];
  let nextPairNumber = 1;
  let processedEnd = 0;
  let processedCodePointCount = 0;
  let maximumNestingDepth = 0;

  while (processedEnd < textLimit) {
    if (processedCodePointCount >= maxCodePoints) break;
    const codePoint = snapshot.text.codePointAt(processedEnd);
    if (codePoint === undefined) break;
    const width = codePoint > 0xffff ? 2 : 1;
    const character = snapshot.text.slice(processedEnd, processedEnd + width);
    const markerStart = processedEnd;
    processedEnd += width;
    processedCodePointCount += 1;

    const top = stack[stack.length - 1];
    const languageOpenRules = snapshot.language === "da" && character === "»"
      ? [DANISH_REVERSED_GUILLEMETS]
      : OPEN_RULES.get(character);
    const hasPotentialDelimiter = Boolean(languageOpenRules) || CLOSING_MARKS.has(character);
    if (hasPotentialDelimiter && delimiterEvents.length >= maxQuoteMarks) {
      processedEnd = markerStart;
      processedCodePointCount -= 1;
      break;
    }
    if (top && top.rule.symmetric && character === top.rule.open) {
      const frame = stack.pop()!;
      const closingEnd = processedEnd;
      quotedSpans.push(Object.freeze({
        id: frame.id,
        style: frame.rule.style,
        start: frame.start,
        end: closingEnd,
        contentStart: frame.contentStart,
        contentEnd: markerStart,
        surface: snapshot.text.slice(frame.start, closingEnd),
        content: snapshot.text.slice(frame.contentStart, markerStart),
        openingDelimiter: frame.rule.open,
        closingDelimiter: character,
        depth: frame.depth,
        ordinal: quotedSpans.length
      }));
      delimiterEvents.push({
        role: "closing", style: frame.rule.style, start: markerStart, end: closingEnd,
        surface: character, pairId: frame.id, depth: frame.depth
      });
      continue;
    }

    if (top && !top.rule.symmetric && top.rule.closes.includes(character)) {
      const frame = stack.pop()!;
      const closingEnd = processedEnd;
      quotedSpans.push(Object.freeze({
        id: frame.id,
        style: frame.rule.style,
        start: frame.start,
        end: closingEnd,
        contentStart: frame.contentStart,
        contentEnd: markerStart,
        surface: snapshot.text.slice(frame.start, closingEnd),
        content: snapshot.text.slice(frame.contentStart, markerStart),
        openingDelimiter: frame.rule.open,
        closingDelimiter: character,
        depth: frame.depth,
        ordinal: quotedSpans.length
      }));
      delimiterEvents.push({
        role: "closing", style: frame.rule.style, start: markerStart, end: closingEnd,
        surface: character, pairId: frame.id, depth: frame.depth
      });
      continue;
    }

    const openRules = languageOpenRules;
    if (openRules && !isInternalCurlyApostrophe(snapshot.text, markerStart)) {
      const rule = openRules[0]!;
      const id = "quote-" + String(nextPairNumber++).padStart(6, "0");
      const depth = stack.length;
      const frame: OpenFrame = Object.freeze({
        id, rule, start: markerStart, openingEnd: processedEnd,
        contentStart: processedEnd, depth
      });
      stack.push(frame);
      maximumNestingDepth = Math.max(maximumNestingDepth, stack.length);
      delimiterEvents.push({
        role: "opening", style: rule.style, start: markerStart, end: processedEnd,
        surface: character, pairId: id, depth
      });
      continue;
    }

    if (CLOSING_MARKS.has(character)) {
      const ambiguousSingleClose = character === "’";
      if (!ambiguousSingleClose) {
        delimiterEvents.push({
          role: "unmatched-closing",
          style: QUOTE_RULES.find(rule => rule.closes.includes(character))?.style ?? "ascii-double",
          start: markerStart, end: processedEnd, surface: character, pairId: null,
          depth: stack.length
        });
      }
    }
  }

  const partial = processedEnd < snapshot.text.length;
  const openStatus: SourceQuoteOpenCandidate["status"] = partial ? "open-at-budget" : "unclosed-at-end";
  const openCandidates = stack.map(frame => Object.freeze({
    id: frame.id,
    style: frame.rule.style,
    start: frame.start,
    openingEnd: frame.openingEnd,
    contentStart: frame.contentStart,
    observedEnd: processedEnd,
    observedSurface: snapshot.text.slice(frame.start, processedEnd),
    observedContent: snapshot.text.slice(frame.contentStart, processedEnd),
    openingDelimiter: frame.rule.open,
    depth: frame.depth,
    status: openStatus
  }));
  const unprocessedRange = partial
    ? Object.freeze({ start: processedEnd, end: snapshot.text.length })
    : null;
  const warnings = Object.freeze([
    "Los signos de cita son límites tipográficos candidatos; no prueban que el tramo sea diálogo, pensamiento o discurso de un personaje.",
    "No se atribuyen hablantes, destinatarios, turnos ni verbos de habla; esa información requiere extractores y evidencia adicionales.",
    "El catálogo de delimitadores es propio y parcial; las convenciones editoriales y regionales pueden variar dentro de un mismo idioma.",
    "La comilla simple curva de cierre sin pareja se omite como ambigua para no confundir apóstrofos con cierres de cita."
  ]);
  const omissions = partial
    ? Object.freeze(["El texto posterior al límite de texto, puntos de código o marcas de cita no se procesó; consulte unprocessedRange."])
    : Object.freeze([]);

  quotedSpans.sort((left, right) => left.start - right.start || right.end - left.end);
  const orderedSpans = Object.freeze(quotedSpans.map((span, ordinal) => Object.freeze({ ...span, ordinal })));
  const delimiters = Object.freeze(delimiterEvents.map(freezeDelimiter));
  return Object.freeze({
    extractor: "narrative-intelligence/source-quote-observations",
    version: SOURCE_QUOTE_OBSERVATIONS_VERSION,
    algorithm: "project-quote-boundary-stack-2026-11",
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    declaredLanguage: snapshot.language,
    status: partial ? "partial" : "complete",
    processedTextUnits: processedEnd,
    processedCodePointCount,
    quotedSpans: orderedSpans,
    openCandidates: Object.freeze(openCandidates),
    delimiters,
    unmatchedClosingCount: delimiters.filter(item => item.role === "unmatched-closing").length,
    maximumNestingDepth,
    unprocessedRange,
    warnings,
    omissions
  });
}
