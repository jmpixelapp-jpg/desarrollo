import type { NarrativeLanguageCode, NarrativeSourceSnapshot } from "./source-surface-observations.js";

export type SourceStructureKind = "line" | "paragraph" | "sentence-candidate" | "separator" | "section-boundary";
export type SentenceBoundaryKind = "terminal-punctuation" | "unterminated-tail";

export interface SourceStructureSpan {
  readonly kind: SourceStructureKind;
  readonly start: number;
  readonly end: number;
  readonly surface: string;
  readonly ordinal: number;
}

export interface SourceSentenceCandidate extends SourceStructureSpan {
  readonly kind: "sentence-candidate";
  readonly boundaryKind: SentenceBoundaryKind;
  readonly terminalPunctuation: string | null;
}

export type SourceSectionBoundaryType = "long-section-end" | "chapter-or-document-end";

export interface SourceSectionBoundary extends SourceStructureSpan {
  readonly kind: "section-boundary";
  readonly boundaryType: SourceSectionBoundaryType;
}

export interface SourceStructureObservationOptions {
  readonly maxTextUnits?: number;
  readonly maxItems?: number;
}

export interface SourceStructureObservationResult {
  readonly extractor: "narrative-intelligence/source-structure-observations";
  readonly version: "0.2.3";
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly declaredLanguage: NarrativeLanguageCode;
  readonly status: "complete" | "partial";
  readonly processedTextUnits: number;
  readonly lines: readonly SourceStructureSpan[];
  readonly paragraphs: readonly SourceStructureSpan[];
  readonly sentenceCandidates: readonly SourceSentenceCandidate[];
  readonly sectionBoundaries: readonly SourceSectionBoundary[];
  readonly lineBreaks: readonly SourceStructureSpan[];
  readonly blankLines: readonly SourceStructureSpan[];
  readonly whitespaceGaps: readonly SourceStructureSpan[];
  readonly counts: {
    readonly lines: number;
    readonly paragraphs: number;
    readonly sentenceCandidates: number;
    readonly sectionBoundaries: number;
    readonly terminalPunctuationCandidates: number;
    readonly unterminatedTailCandidates: number;
    readonly lineBreaks: number;
    readonly blankLines: number;
    readonly whitespaceGaps: number;
  };
  readonly unprocessedRange: { readonly start: number; readonly end: number } | null;
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}

interface LineRecord {
  readonly start: number;
  readonly end: number;
  readonly breakEnd: number;
  readonly surface: string;
  readonly breakSurface: string;
  readonly blank: boolean;
}

const LANGUAGE_CODES: readonly NarrativeLanguageCode[] = Object.freeze([
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar", "ko", "nl",
  "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id", "vi", "el", "he", "uk",
  "ro", "cs", "th", "da", "no", "ta"
]);

export const SOURCE_STRUCTURE_OBSERVATIONS_VERSION = "0.2.3" as const;
export const DEFAULT_MAX_SOURCE_STRUCTURE_TEXT_UNITS = 2_000_000;
export const MAX_SOURCE_STRUCTURE_TEXT_UNITS = 2_000_000;
export const DEFAULT_MAX_SOURCE_STRUCTURE_ITEMS = 100_000;
export const MAX_SOURCE_STRUCTURE_ITEMS = 250_000;

const TERMINAL_CODE_POINTS: ReadonlySet<number> = new Set([
  0x002e, // .
  0x003f, // ?
  0x0021, // !
  0x0589, // Armenian full stop
  0x061f, // Arabic question mark
  0x06d4, // Arabic full stop
  0x0964, // Devanagari danda
  0x0965, // double danda
  0x104a, 0x104b, // Myanmar punctuation
  0x1362, // Ethiopic full stop
  0x166e, // Canadian syllabics full stop
  0x1803, 0x1809, // Mongolian full stop / colon-like full stop
  0x3002, // ideographic full stop
  0xff01, // fullwidth !
  0xff1f, // fullwidth ?
  0xfe52, // small full stop
  0x2026, // ellipsis
  0x05c3 // Hebrew sof pasuq
]);

// Extensiones ortográficas que no se comparten entre idiomas. La puntuación
// común y la de otras escrituras sigue reconociéndose para admitir texto mixto.
const NO_LANGUAGE_SPECIFIC_TERMINALS: ReadonlySet<number> = new Set();
const LANGUAGE_SPECIFIC_TERMINALS: Readonly<Record<NarrativeLanguageCode, ReadonlySet<number>>> = Object.freeze({
  en: NO_LANGUAGE_SPECIFIC_TERMINALS,
  zh: NO_LANGUAGE_SPECIFIC_TERMINALS,
  es: NO_LANGUAGE_SPECIFIC_TERMINALS,
  fr: NO_LANGUAGE_SPECIFIC_TERMINALS,
  de: NO_LANGUAGE_SPECIFIC_TERMINALS,
  ru: NO_LANGUAGE_SPECIFIC_TERMINALS,
  ja: NO_LANGUAGE_SPECIFIC_TERMINALS,
  pt: NO_LANGUAGE_SPECIFIC_TERMINALS,
  it: NO_LANGUAGE_SPECIFIC_TERMINALS,
  ar: NO_LANGUAGE_SPECIFIC_TERMINALS,
  ko: NO_LANGUAGE_SPECIFIC_TERMINALS,
  nl: NO_LANGUAGE_SPECIFIC_TERMINALS,
  hi: NO_LANGUAGE_SPECIFIC_TERMINALS,
  bn: NO_LANGUAGE_SPECIFIC_TERMINALS,
  ur: NO_LANGUAGE_SPECIFIC_TERMINALS,
  tr: NO_LANGUAGE_SPECIFIC_TERMINALS,
  pl: NO_LANGUAGE_SPECIFIC_TERMINALS,
  sv: NO_LANGUAGE_SPECIFIC_TERMINALS,
  fa: NO_LANGUAGE_SPECIFIC_TERMINALS,
  id: NO_LANGUAGE_SPECIFIC_TERMINALS,
  vi: NO_LANGUAGE_SPECIFIC_TERMINALS,
  el: new Set([0x003b, 0x037e]), // Greek question mark: ; / ;
  he: NO_LANGUAGE_SPECIFIC_TERMINALS,
  uk: NO_LANGUAGE_SPECIFIC_TERMINALS,
  ro: NO_LANGUAGE_SPECIFIC_TERMINALS,
  cs: NO_LANGUAGE_SPECIFIC_TERMINALS,
  th: NO_LANGUAGE_SPECIFIC_TERMINALS, // U+0E5A/U+0E5B are section/chapter markers, not sentence endings.
  da: NO_LANGUAGE_SPECIFIC_TERMINALS,
  no: NO_LANGUAGE_SPECIFIC_TERMINALS,
  ta: NO_LANGUAGE_SPECIFIC_TERMINALS // U+0BE4/U+0BE5 están reservados; los dandas genéricos U+0964/U+0965 ya se reconocen en la tabla común.
});

const OPENING_OR_CLOSING_QUOTES = new Set<number>([
  0x0022, 0x0027, 0x0028, 0x0029, 0x005b, 0x005d, 0x007b, 0x007d,
  0x00ab, 0x00bb, 0x2018, 0x2019, 0x201c, 0x201d, 0x2039, 0x203a,
  0x3008, 0x3009, 0x300a, 0x300b, 0x300c, 0x300d, 0x300e, 0x300f,
  0x3010, 0x3011, 0x3014, 0x3015, 0x3016, 0x3017, 0x3018, 0x3019,
  0x301a, 0x301b, 0xff02, 0xff07, 0xff08, 0xff09, 0xff3b, 0xff3d
]);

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

function validateSnapshot(value: unknown): asserts value is NarrativeSourceSnapshot {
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
  if (typeof language !== "string" || !LANGUAGE_CODES.includes(language as NarrativeLanguageCode)) {
    throw new TypeError("El código de idioma declarado no pertenece al catálogo de 30 idiomas.");
  }
  if (typeof text !== "string" || text.length > MAX_SOURCE_STRUCTURE_TEXT_UNITS) {
    throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16 o no es una cadena.");
  }
}

function isLineBreakAt(text: string, index: number): number {
  const codePoint = text.codePointAt(index);
  if (codePoint === undefined) return 0;
  if (codePoint === 0x000d) return text.codePointAt(index + 1) === 0x000a ? 2 : 1;
  if (codePoint === 0x000a || codePoint === 0x2028 || codePoint === 0x2029) return 1;
  return 0;
}

function isWhitespaceCodePoint(codePoint: number): boolean {
  return codePoint === 0x0009 || codePoint === 0x000a || codePoint === 0x000b ||
    codePoint === 0x000c || codePoint === 0x000d || codePoint === 0x0020 ||
    codePoint === 0x2028 || codePoint === 0x2029 || codePoint === 0x0085 || codePoint === 0x00a0 ||
    codePoint === 0x1680 || (codePoint >= 0x2000 && codePoint <= 0x200a) ||
    codePoint === 0x202f || codePoint === 0x205f || codePoint === 0x3000;
}

function isBlankLine(text: string): boolean {
  for (let offset = 0; offset < text.length;) {
    const codePoint = text.codePointAt(offset);
    if (codePoint === undefined) break;
    if (!isWhitespaceCodePoint(codePoint)) return false;
    offset += codePoint > 0xffff ? 2 : 1;
  }
  return true;
}

function makeSpan(
  text: string,
  kind: SourceStructureKind,
  start: number,
  end: number,
  ordinal: number
): SourceStructureSpan {
  return Object.freeze({ kind, start, end, surface: text.slice(start, end), ordinal });
}

function scanLines(text: string, maxTextUnits: number, maxItems: number): {
  readonly lines: readonly LineRecord[];
  readonly lineBreaks: readonly SourceStructureSpan[];
  readonly scannedEnd: number;
  readonly partial: boolean;
  readonly unprocessedStart: number | null;
} {
  const lines: LineRecord[] = [];
  const lineBreaks: SourceStructureSpan[] = [];
  let lineStart = 0;
  let offset = 0;
  let partial = false;
  let unprocessedStart: number | null = null;

  while (offset < text.length) {
    if (offset >= maxTextUnits || lines.length >= maxItems) {
      partial = true;
      unprocessedStart = lineStart;
      break;
    }
    const breakLength = isLineBreakAt(text, offset);
    if (breakLength > 0) {
      // CRLF es un separador indivisible: no puede cruzar el presupuesto UTF-16.
      if (offset + breakLength > maxTextUnits) {
        partial = true;
        unprocessedStart = lineStart;
        break;
      }
      const surface = text.slice(lineStart, offset);
      const breakEnd = offset + breakLength;
      lines.push(Object.freeze({
        start: lineStart,
        end: offset,
        breakEnd,
        surface,
        breakSurface: text.slice(offset, breakEnd),
        blank: isBlankLine(surface)
      }));
      lineBreaks.push(makeSpan(text, "separator", offset, breakEnd, lineBreaks.length));
      offset = breakEnd;
      lineStart = offset;
    } else {
      const codePoint = text.codePointAt(offset);
      if (codePoint === undefined) break;
      const width = codePoint > 0xffff ? 2 : 1;
      // No dividir pares sustitutos: la cola pendiente empieza en el inicio
      // de la línea y nunca expone una unidad UTF-16 aislada como contenido.
      if (offset + width > maxTextUnits) {
        partial = true;
        unprocessedStart = lineStart;
        break;
      }
      offset += width;
    }
  }

  if (!partial) {
    if (lines.length >= maxItems && lineStart < text.length) {
      partial = true;
      unprocessedStart = lineStart;
    } else if (lines.length < maxItems || lineStart === text.length && lines.length === 0) {
      lines.push(Object.freeze({
        start: lineStart,
        end: text.length,
        breakEnd: text.length,
        surface: text.slice(lineStart),
        breakSurface: "",
        blank: isBlankLine(text.slice(lineStart))
      }));
      offset = text.length;
    }
  }

  return Object.freeze({
    lines: Object.freeze(lines),
    lineBreaks: Object.freeze(lineBreaks),
    scannedEnd: partial ? (unprocessedStart ?? offset) : text.length,
    partial,
    unprocessedStart
  });
}

function buildParagraphs(text: string, lines: readonly LineRecord[]): {
  readonly paragraphs: readonly SourceStructureSpan[];
  readonly blankLines: readonly SourceStructureSpan[];
} {
  const paragraphs: SourceStructureSpan[] = [];
  const blankLines: SourceStructureSpan[] = [];
  let paragraphStart: number | null = null;
  let paragraphEnd = 0;

  for (const line of lines) {
    if (line.blank) {
      if (paragraphStart !== null) {
        paragraphs.push(makeSpan(text, "paragraph", paragraphStart, paragraphEnd, paragraphs.length));
        paragraphStart = null;
      }
      blankLines.push(makeSpan(text, "separator", line.start, line.breakEnd, blankLines.length));
    } else {
      if (paragraphStart === null) paragraphStart = line.start;
      paragraphEnd = line.end;
    }
  }
  if (paragraphStart !== null) {
    paragraphs.push(makeSpan(text, "paragraph", paragraphStart, paragraphEnd, paragraphs.length));
  }
  return Object.freeze({
    paragraphs: Object.freeze(paragraphs),
    blankLines: Object.freeze(blankLines)
  });
}

function scanSectionBoundaries(
  text: string,
  maxEnd: number,
  maxItems: number
): {
  readonly boundaries: readonly SourceSectionBoundary[];
  readonly partial: boolean;
  readonly unprocessedStart: number | null;
} {
  const boundaries: SourceSectionBoundary[] = [];
  let scan = 0;
  let partial = false;
  let unprocessedStart: number | null = null;
  while (scan < maxEnd) {
    const codePoint = text.codePointAt(scan);
    if (codePoint === undefined) break;
    const width = codePoint > 0xffff ? 2 : 1;
    if (codePoint === 0x0e5a || codePoint === 0x0e5b) {
      if (boundaries.length >= maxItems) {
        partial = true;
        unprocessedStart = scan;
        break;
      }
      boundaries.push(Object.freeze({
        kind: "section-boundary",
        start: scan,
        end: scan + width,
        surface: text.slice(scan, scan + width),
        ordinal: boundaries.length,
        boundaryType: codePoint === 0x0e5a ? "long-section-end" : "chapter-or-document-end"
      }));
    }
    scan += width;
  }
  if (maxEnd < text.length) {
    partial = true;
    unprocessedStart = unprocessedStart === null ? maxEnd : Math.min(unprocessedStart, maxEnd);
  }
  return Object.freeze({
    boundaries: Object.freeze(boundaries),
    partial,
    unprocessedStart
  });
}

function isTerminal(language: NarrativeLanguageCode, codePoint: number): boolean {
  return TERMINAL_CODE_POINTS.has(codePoint) ||
    LANGUAGE_SPECIFIC_TERMINALS[language].has(codePoint);
}

function scanSentenceCandidates(
  text: string,
  language: NarrativeLanguageCode,
  maxEnd: number,
  maxItems: number
): {
  readonly candidates: readonly SourceSentenceCandidate[];
  readonly gaps: readonly SourceStructureSpan[];
  readonly partial: boolean;
  readonly unprocessedStart: number | null;
} {
  const candidates: SourceSentenceCandidate[] = [];
  const gaps: SourceStructureSpan[] = [];
  let cursor = 0;
  let scan = 0;
  let partial = false;
  let unprocessedStart: number | null = null;

  while (scan < maxEnd) {
    if (candidates.length >= maxItems) {
      partial = true;
      unprocessedStart = cursor;
      break;
    }
    const codePoint = text.codePointAt(scan);
    if (codePoint === undefined) break;
    const width = codePoint > 0xffff ? 2 : 1;
    if (!isTerminal(language, codePoint)) {
      scan += width;
      continue;
    }

    const punctuationStart = scan;
    scan += width;
    while (scan < maxEnd) {
      const next = text.codePointAt(scan);
      if (next === undefined || !isTerminal(language, next)) break;
      scan += next > 0xffff ? 2 : 1;
    }

    let sentenceEnd = scan;
    while (sentenceEnd < maxEnd) {
      const next = text.codePointAt(sentenceEnd);
      if (next === undefined || !OPENING_OR_CLOSING_QUOTES.has(next)) break;
      sentenceEnd += next > 0xffff ? 2 : 1;
    }
    if (sentenceEnd <= cursor) {
      scan = Math.max(scan, cursor + 1);
      continue;
    }
    const surface = text.slice(cursor, sentenceEnd);
    if (surface.trim().length > 0) {
      candidates.push(Object.freeze({
        kind: "sentence-candidate",
        start: cursor,
        end: sentenceEnd,
        surface,
        ordinal: candidates.length,
        boundaryKind: "terminal-punctuation",
        terminalPunctuation: text.slice(punctuationStart, scan)
      }));
    }
    cursor = sentenceEnd;
    scan = sentenceEnd;
    while (scan < maxEnd) {
      const next = text.codePointAt(scan);
      if (next === undefined || !isWhitespaceCodePoint(next)) break;
      scan += next > 0xffff ? 2 : 1;
    }
    if (scan > cursor) gaps.push(makeSpan(text, "separator", cursor, scan, gaps.length));
    cursor = scan;
  }

  if (!partial && cursor < maxEnd && text.slice(cursor, maxEnd).trim().length > 0) {
    if (candidates.length >= maxItems) {
      partial = true;
      unprocessedStart = cursor;
    } else {
      candidates.push(Object.freeze({
        kind: "sentence-candidate",
        start: cursor,
        end: maxEnd,
        surface: text.slice(cursor, maxEnd),
        ordinal: candidates.length,
        boundaryKind: "unterminated-tail",
        terminalPunctuation: null
      }));
    }
  }

  if (maxEnd < text.length) {
    partial = true;
    unprocessedStart = unprocessedStart === null ? maxEnd : Math.min(unprocessedStart, maxEnd);
  }

  return Object.freeze({
    candidates: Object.freeze(candidates),
    gaps: Object.freeze(gaps),
    partial,
    unprocessedStart
  });
}

/**
 * Obtiene líneas, párrafos, separadores y segmentos terminados en puntuación.
 * Los segmentos de oración son candidatos basados en puntuación, no análisis
 * sintáctico ni oraciones lingüísticas confirmadas. El texto fuente no cambia.
 */
export function observeNarrativeSourceStructure(
  snapshotValue: unknown,
  options: SourceStructureObservationOptions = {}
): SourceStructureObservationResult {
  validateSnapshot(snapshotValue);
  if (!isPlainRecord(options)) throw new TypeError("Las opciones deben ser un objeto plano.");
  const requestedTextUnits = Object.hasOwn(options, "maxTextUnits")
    ? readDataProperty(options as Record<string, unknown>, "maxTextUnits")
    : DEFAULT_MAX_SOURCE_STRUCTURE_TEXT_UNITS;
  const requestedItems = Object.hasOwn(options, "maxItems")
    ? readDataProperty(options as Record<string, unknown>, "maxItems")
    : DEFAULT_MAX_SOURCE_STRUCTURE_ITEMS;
  if (typeof requestedTextUnits !== "number" || !Number.isSafeInteger(requestedTextUnits) ||
      requestedTextUnits < 1 || requestedTextUnits > MAX_SOURCE_STRUCTURE_TEXT_UNITS) {
    throw new RangeError("maxTextUnits debe estar entre 1 y " + MAX_SOURCE_STRUCTURE_TEXT_UNITS + ".");
  }
  if (typeof requestedItems !== "number" || !Number.isSafeInteger(requestedItems) ||
      requestedItems < 1 || requestedItems > MAX_SOURCE_STRUCTURE_ITEMS) {
    throw new RangeError("maxItems debe estar entre 1 y " + MAX_SOURCE_STRUCTURE_ITEMS + ".");
  }

  const snapshot = snapshotValue;
  const maxEnd = Math.min(snapshot.text.length, requestedTextUnits);
  const lineResult = scanLines(snapshot.text, maxEnd, requestedItems);
  const paragraphResult = buildParagraphs(snapshot.text, lineResult.lines);
  const sentenceResult = scanSentenceCandidates(
    snapshot.text,
    snapshot.language,
    lineResult.scannedEnd,
    requestedItems
  );
  const sectionResult = scanSectionBoundaries(
    snapshot.text,
    lineResult.scannedEnd,
    requestedItems
  );
  const unprocessedCandidates = [
    lineResult.unprocessedStart,
    sentenceResult.unprocessedStart,
    sectionResult.unprocessedStart
  ].filter((value): value is number => value !== null);
  const unprocessedStart = unprocessedCandidates.length > 0
    ? Math.min(...unprocessedCandidates)
    : null;
  const partial = lineResult.partial || sentenceResult.partial || sectionResult.partial || unprocessedStart !== null;
  const safeProcessedEnd = partial ? (unprocessedStart ?? lineResult.scannedEnd) : snapshot.text.length;
  const lines = lineResult.lines
    .filter(item => item.end <= safeProcessedEnd)
    .map((item, index) => makeSpan(snapshot.text, "line", item.start, item.end, index));
  const paragraphs = paragraphResult.paragraphs
    .filter(item => item.end <= safeProcessedEnd);
  const sentenceCandidates = sentenceResult.candidates
    .filter(item => item.end <= safeProcessedEnd);
  const sectionBoundaries = sectionResult.boundaries
    .filter(item => item.end <= safeProcessedEnd);
  const lineBreaks = lineResult.lineBreaks.filter(item => item.end <= safeProcessedEnd);
  const blankLines = paragraphResult.blankLines.filter(item => item.end <= safeProcessedEnd);
  const whitespaceGaps = sentenceResult.gaps.filter(item => item.end <= safeProcessedEnd);

  const unprocessedRange = partial && unprocessedStart !== null
    ? Object.freeze({ start: unprocessedStart, end: snapshot.text.length })
    : null;
  const terminalCount = sentenceCandidates.filter(item => item.boundaryKind === "terminal-punctuation").length;
  const tailCount = sentenceCandidates.filter(item => item.boundaryKind === "unterminated-tail").length;
  const warnings = [
    "Los límites de línea y párrafo se basan en separadores visibles; no reconstruyen la maquetación ni el orden de lectura de formatos complejos.",
    "Los segmentos de oración son candidatos por puntuación y separadores; no reconocen abreviaturas, elipsis, diálogo ni sintaxis.",
    "U+0E5A y U+0E5B se registran como límites de sección/capítulo separados y no dividen candidatos de oración.",
    "Las convenciones de puntuación pueden variar por idioma, variante y género; esta versión no calibra reglas por variante."
  ];
  const omissions = partial
    ? ["El texto restante no fue analizado por alcanzar maxTextUnits o maxItems; se indica el rango UTF-16 exacto."]
    : [];

  return Object.freeze({
    extractor: "narrative-intelligence/source-structure-observations",
    version: SOURCE_STRUCTURE_OBSERVATIONS_VERSION,
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    declaredLanguage: snapshot.language,
    status: partial ? "partial" : "complete",
    processedTextUnits: safeProcessedEnd,
    lines: Object.freeze(lines),
    paragraphs: Object.freeze(paragraphs),
    sentenceCandidates: Object.freeze(sentenceCandidates),
    sectionBoundaries: Object.freeze(sectionBoundaries),
    lineBreaks: Object.freeze(lineBreaks),
    blankLines: Object.freeze(blankLines),
    whitespaceGaps: Object.freeze(whitespaceGaps),
    counts: Object.freeze({
      lines: lines.length,
      paragraphs: paragraphs.length,
      sentenceCandidates: sentenceCandidates.length,
      sectionBoundaries: sectionBoundaries.length,
      terminalPunctuationCandidates: terminalCount,
      unterminatedTailCandidates: tailCount,
      lineBreaks: lineBreaks.length,
      blankLines: blankLines.length,
      whitespaceGaps: whitespaceGaps.length
    }),
    unprocessedRange,
    warnings: Object.freeze(warnings),
    omissions: Object.freeze(omissions)
  });
}
