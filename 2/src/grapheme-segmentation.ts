import type { NarrativeLanguageCode, NarrativeSourceSnapshot } from "./source-surface-observations.js";

export type GraphemeBreakClass =
  | "CR" | "LF" | "Control" | "Extend" | "ZWJ" | "Regional_Indicator"
  | "Prepend" | "SpacingMark" | "L" | "V" | "T" | "LV" | "LVT"
  | "Extended_Pictographic" | "Other";

export interface NarrativeGrapheme {
  readonly start: number;
  readonly end: number;
  readonly surface: string;
  readonly codePointCount: number;
  readonly malformedSurrogateCount: number;
}

export interface GraphemeSegmentationOptions {
  readonly maxGraphemes?: number;
  readonly maxCodePoints?: number;
}

export interface GraphemeSegmentationResult {
  readonly extractor: "narrative-intelligence/grapheme-segmentation";
  readonly version: "0.1.0";
  readonly algorithm: "project-uax29-subset-2026-11";
  readonly algorithmCoverage: "limited-internal-ranges";
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly declaredLanguage: NarrativeLanguageCode;
  readonly status: "complete" | "partial";
  readonly clusters: readonly NarrativeGrapheme[];
  readonly graphemeCount: number;
  readonly processedTextUnits: number;
  readonly processedCodePointCount: number;
  readonly scannedCodePointCount: number;
  readonly malformedSurrogateCount: number;
  readonly unprocessedRange: { readonly start: number; readonly end: number } | null;
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}

interface CodePointRange {
  readonly start: number;
  readonly end: number;
}

interface Scalar {
  readonly start: number;
  readonly end: number;
  readonly codePoint: number;
  readonly property: GraphemeBreakClass;
  readonly malformedSurrogate: boolean;
}

const LANGUAGE_CODES: readonly NarrativeLanguageCode[] = Object.freeze([
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar", "ko", "nl",
  "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id", "vi", "el", "he", "uk",
  "ro", "cs", "th", "da", "no", "ta"
]);

export const GRAPHEME_SEGMENTATION_VERSION = "0.1.0" as const;
export const DEFAULT_MAX_GRAPHEMES = 100_000;
export const MAX_GRAPHEMES = 250_000;
export const DEFAULT_MAX_GRAPHEME_CODE_POINTS = 250_000;
export const MAX_GRAPHEME_CODE_POINTS = 500_000;
export const MAX_GRAPHEME_TEXT_UTF16_UNITS = 2_000_000;

const EXTEND_RANGES: readonly CodePointRange[] = Object.freeze([
  { start: 0x0300, end: 0x036f }, { start: 0x0483, end: 0x0489 },
  // Hiragana/Katakana voiced and semi-voiced combining marks.
  { start: 0x3099, end: 0x309a }, { start: 0xff9e, end: 0xff9f },
  { start: 0x0591, end: 0x05bd }, { start: 0x05bf, end: 0x05bf },
  { start: 0x05c1, end: 0x05c2 }, { start: 0x05c4, end: 0x05c5 },
  { start: 0x05c7, end: 0x05c7 },
  { start: 0x0610, end: 0x061a }, { start: 0x064b, end: 0x065f },
  { start: 0x0670, end: 0x0670 },
  { start: 0x06d6, end: 0x06dc }, { start: 0x06df, end: 0x06e4 },
  { start: 0x06e7, end: 0x06e8 }, { start: 0x06ea, end: 0x06ed },
  { start: 0x08d3, end: 0x08e1 }, { start: 0x08e3, end: 0x0902 },
  { start: 0x093a, end: 0x093c }, { start: 0x0941, end: 0x0948 },
  { start: 0x094d, end: 0x094d }, { start: 0x0951, end: 0x0957 },
  { start: 0x0962, end: 0x0963 },
  { start: 0x09bc, end: 0x09bc }, { start: 0x09c1, end: 0x09c4 },
  { start: 0x09cd, end: 0x09cd }, { start: 0x09e2, end: 0x09e3 },
  { start: 0x0a3c, end: 0x0a3c }, { start: 0x0a41, end: 0x0a42 },
  { start: 0x0a47, end: 0x0a48 }, { start: 0x0a4b, end: 0x0a4d },
  { start: 0x0abc, end: 0x0abc }, { start: 0x0ac1, end: 0x0ac8 },
  { start: 0x0acd, end: 0x0acd },
  { start: 0x0b3c, end: 0x0b3c }, { start: 0x0b41, end: 0x0b44 },
  { start: 0x0b4d, end: 0x0b4d },
  { start: 0x0bcd, end: 0x0bcd }, { start: 0x0c3e, end: 0x0c40 },
  { start: 0x0c46, end: 0x0c48 }, { start: 0x0c4a, end: 0x0c4d },
  { start: 0x0d41, end: 0x0d44 }, { start: 0x0d4d, end: 0x0d4d },
  { start: 0x0e31, end: 0x0e31 }, { start: 0x0e34, end: 0x0e3a },
  { start: 0x0e47, end: 0x0e4e },
  { start: 0x0f71, end: 0x0f84 }, { start: 0x1037, end: 0x103a },
  { start: 0x135d, end: 0x135f },
  { start: 0x1712, end: 0x1714 }, { start: 0x1732, end: 0x1734 },
  { start: 0x17b4, end: 0x17d3 }, { start: 0x1ab0, end: 0x1aff },
  { start: 0x1dc0, end: 0x1dff }, { start: 0x20d0, end: 0x20ff },
  { start: 0x2cef, end: 0x2cf1 }, { start: 0x2d7f, end: 0x2d7f },
  { start: 0xa66f, end: 0xa672 }, { start: 0xa674, end: 0xa67d },
  { start: 0xa69e, end: 0xa69f }, { start: 0xa6f0, end: 0xa6f1 },
  { start: 0xa8e0, end: 0xa8f1 }, { start: 0xfe00, end: 0xfe0f },
  { start: 0xfe20, end: 0xfe2f }, { start: 0xfeff, end: 0xfeff },
  { start: 0x1f3fb, end: 0x1f3ff },
  { start: 0xe0020, end: 0xe007f }, { start: 0xe0100, end: 0xe01ef }
]);

const SPACING_MARK_RANGES: readonly CodePointRange[] = Object.freeze([
  { start: 0x0903, end: 0x0903 }, { start: 0x093b, end: 0x093b },
  { start: 0x093e, end: 0x0940 }, { start: 0x0949, end: 0x094c },
  { start: 0x094e, end: 0x094f },
  { start: 0x0982, end: 0x0983 }, { start: 0x09be, end: 0x09c0 },
  { start: 0x09c7, end: 0x09c8 }, { start: 0x09cb, end: 0x09cc },
  { start: 0x0a03, end: 0x0a03 }, { start: 0x0a3e, end: 0x0a40 },
  { start: 0x0abe, end: 0x0ac0 }, { start: 0x0ac9, end: 0x0ac9 },
  { start: 0x0acb, end: 0x0acc },
  { start: 0x0b02, end: 0x0b03 }, { start: 0x0b3e, end: 0x0b3e },
  { start: 0x0b40, end: 0x0b40 }, { start: 0x0b47, end: 0x0b48 },
  { start: 0x0b4b, end: 0x0b4c },
  { start: 0x0bbe, end: 0x0bc2 }, { start: 0x0bc6, end: 0x0bc8 },
  { start: 0x0bca, end: 0x0bcc },
  { start: 0x0c01, end: 0x0c03 }, { start: 0x0c41, end: 0x0c44 },
  { start: 0x0d02, end: 0x0d03 }, { start: 0x0d3e, end: 0x0d40 },
  { start: 0x0d46, end: 0x0d48 }, { start: 0x0d4a, end: 0x0d4c },
  { start: 0x0e33, end: 0x0e33 }, { start: 0x0eb3, end: 0x0eb3 }
]);

const PREPEND_RANGES: readonly CodePointRange[] = Object.freeze([
  { start: 0x0600, end: 0x0605 }, { start: 0x06dd, end: 0x06dd },
  { start: 0x070f, end: 0x070f }, { start: 0x0890, end: 0x0891 },
  { start: 0x08e2, end: 0x08e2 }, { start: 0x0d4e, end: 0x0d4e },
  { start: 0x110bd, end: 0x110bd }, { start: 0x110cd, end: 0x110cd },
  { start: 0x111c2, end: 0x111c3 }, { start: 0x1193f, end: 0x1193f },
  { start: 0x11941, end: 0x11941 }, { start: 0x11a3a, end: 0x11a3a },
  { start: 0x11a84, end: 0x11a89 }, { start: 0x11d46, end: 0x11d46 }
]);

const CONTROL_RANGES: readonly CodePointRange[] = Object.freeze([
  { start: 0x0000, end: 0x001f }, { start: 0x007f, end: 0x009f },
  { start: 0x00ad, end: 0x00ad }, { start: 0x061c, end: 0x061c },
  { start: 0x180e, end: 0x180e }, { start: 0x200b, end: 0x200b },
  { start: 0x200e, end: 0x200f }, { start: 0x2028, end: 0x202e },
  { start: 0x2060, end: 0x206f }, { start: 0xfeff, end: 0xfeff },
  { start: 0xfff0, end: 0xfff8 }, { start: 0x1bca0, end: 0x1bca3 },
  { start: 0x1d173, end: 0x1d17a }, { start: 0xe0000, end: 0xe001f }
]);

const INDIC_LINKERS: ReadonlySet<number> = new Set([
  0x094d, 0x09cd, 0x0a4d, 0x0acd, 0x0b4d, 0x0bcd,
  0x0c4d, 0x0ccd, 0x0d4d
]);

function inRanges(codePoint: number, ranges: readonly CodePointRange[]): boolean {
  for (const range of ranges) {
    if (codePoint >= range.start && codePoint <= range.end) return true;
  }
  return false;
}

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
    throw new TypeError("La instantánea contiene propiedades inaccesibles.");
  }
  if (!descriptor || !Object.hasOwn(descriptor, "value")) {
    throw new TypeError("La instantánea contiene una propiedad ausente o ejecutable: " + key + ".");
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
  if (typeof text !== "string" || text.length > MAX_GRAPHEME_TEXT_UTF16_UNITS) {
    throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16 o no es una cadena.");
  }
}

function isIndicConsonant(codePoint: number): boolean {
  return (codePoint >= 0x0915 && codePoint <= 0x0939) ||
    (codePoint >= 0x0958 && codePoint <= 0x095f) ||
    (codePoint >= 0x0995 && codePoint <= 0x09b9) ||
    (codePoint >= 0x09dc && codePoint <= 0x09df) ||
    (codePoint >= 0x0b95 && codePoint <= 0x0bb9);
}

function isExtendedPictographic(codePoint: number): boolean {
  return (codePoint >= 0x1f000 && codePoint <= 0x1faff) ||
    (codePoint >= 0x2600 && codePoint <= 0x27bf) ||
    codePoint === 0x00a9 || codePoint === 0x00ae ||
    codePoint === 0x203c || codePoint === 0x2049 ||
    codePoint === 0x2122 || codePoint === 0x2139 ||
    codePoint === 0x3030 || codePoint === 0x303d ||
    codePoint === 0x3297 || codePoint === 0x3299;
}

function getBreakClass(codePoint: number, malformedSurrogate: boolean): GraphemeBreakClass {
  if (malformedSurrogate) return "Control";
  if (codePoint === 0x000d) return "CR";
  if (codePoint === 0x000a) return "LF";
  if (codePoint === 0x200d) return "ZWJ";
  if (codePoint >= 0x1f1e6 && codePoint <= 0x1f1ff) return "Regional_Indicator";
  if (inRanges(codePoint, PREPEND_RANGES)) return "Prepend";
  if (inRanges(codePoint, SPACING_MARK_RANGES)) return "SpacingMark";
  if (inRanges(codePoint, EXTEND_RANGES) || codePoint === 0x200c || codePoint === 0x20e3) return "Extend";
  if (inRanges(codePoint, CONTROL_RANGES)) return "Control";

  if ((codePoint >= 0x1100 && codePoint <= 0x115f) ||
      (codePoint >= 0xa960 && codePoint <= 0xa97c)) return "L";
  if ((codePoint >= 0x1160 && codePoint <= 0x11a7) ||
      (codePoint >= 0xd7b0 && codePoint <= 0xd7c6)) return "V";
  if ((codePoint >= 0x11a8 && codePoint <= 0x11ff) ||
      (codePoint >= 0xd7cb && codePoint <= 0xd7fb)) return "T";
  if (codePoint >= 0xac00 && codePoint <= 0xd7a3) {
    return (codePoint - 0xac00) % 28 === 0 ? "LV" : "LVT";
  }
  if (isExtendedPictographic(codePoint)) return "Extended_Pictographic";
  return "Other";
}

function shouldBreak(
  scalars: readonly Scalar[],
  regionalIndicatorRunLengths: readonly number[],
  index: number
): boolean {
  const previous = scalars[index - 1]!;
  const current = scalars[index]!;
  const left = previous.property;
  const right = current.property;

  // GB3
  if (left === "CR" && right === "LF") return false;
  // GB4 / GB5
  if (left === "CR" || left === "LF" || left === "Control") return true;
  if (right === "CR" || right === "LF" || right === "Control") return true;

  // GB6
  if (left === "L" && (right === "L" || right === "V" || right === "LV" || right === "LVT")) return false;
  // GB7
  if ((left === "LV" || left === "V") && (right === "V" || right === "T")) return false;
  // GB8
  if ((left === "LVT" || left === "T") && right === "T") return false;

  // GB9 / GB9a / GB9b
  if (right === "Extend" || right === "ZWJ" || right === "SpacingMark") return false;
  if (left === "Prepend") return false;

  // Subset of GB9c: common Devanagari, Bengali and Tamil virama conjuncts.
  if (isIndicConsonant(current.codePoint)) {
    let cursor = index - 1;
    let foundLinker = false;
    while (cursor >= 0) {
      const item = scalars[cursor]!;
      if (INDIC_LINKERS.has(item.codePoint)) foundLinker = true;
      if (item.property !== "Extend" && item.property !== "ZWJ") break;
      cursor -= 1;
    }
    if (foundLinker && cursor >= 0 && isIndicConsonant(scalars[cursor]!.codePoint)) return false;
  }

  // GB11: Extended_Pictographic Extend* ZWJ × Extended_Pictographic.
  if (right === "Extended_Pictographic" && left === "ZWJ") {
    let cursor = index - 2;
    while (cursor >= 0 && scalars[cursor]!.property === "Extend") cursor -= 1;
    if (cursor >= 0 && scalars[cursor]!.property === "Extended_Pictographic") return false;
  }

  // GB12 / GB13: pair regional indicators from the start of each RI run.
  if (left === "Regional_Indicator" && right === "Regional_Indicator" &&
      regionalIndicatorRunLengths[index - 1]! % 2 === 1) return false;

  return true;
}

function scanScalars(text: string, maxCodePoints: number): {
  readonly scalars: readonly Scalar[];
  readonly scannedEnd: number;
  readonly truncated: boolean;
} {
  const scalars: Scalar[] = [];
  let offset = 0;
  while (offset < text.length && scalars.length < maxCodePoints) {
    const codePoint = text.codePointAt(offset);
    if (codePoint === undefined) break;
    const width = codePoint > 0xffff ? 2 : 1;
    const malformedSurrogate = codePoint >= 0xd800 && codePoint <= 0xdfff;
    scalars.push(Object.freeze({
      start: offset,
      end: offset + width,
      codePoint,
      property: getBreakClass(codePoint, malformedSurrogate),
      malformedSurrogate
    }));
    offset += width;
  }
  return {
    scalars: Object.freeze(scalars),
    scannedEnd: offset,
    truncated: offset < text.length
  };
}

/**
 * Segmentador interno de grafemas para las escrituras objetivo.
 *
 * Aplica reglas seleccionadas de UAX #29 sobre tablas de propiedades internas.
 * No llama a Intl.Segmenter, no consulta ICU/CLDR, no normaliza el texto y no
 * cambia las coordenadas del documento. La cobertura Unicode es explícitamente
 * parcial; los idiomas/script sin tabla completa deben quedar en evaluación.
 */
export function segmentNarrativeGraphemes(
  snapshotValue: unknown,
  options: GraphemeSegmentationOptions = {}
): GraphemeSegmentationResult {
  validateSnapshot(snapshotValue);
  if (!isPlainRecord(options)) throw new TypeError("Las opciones deben ser un objeto plano.");
  const maxGraphemesValue = Object.hasOwn(options, "maxGraphemes")
    ? readDataProperty(options as Record<string, unknown>, "maxGraphemes")
    : DEFAULT_MAX_GRAPHEMES;
  const maxCodePointsValue = Object.hasOwn(options, "maxCodePoints")
    ? readDataProperty(options as Record<string, unknown>, "maxCodePoints")
    : DEFAULT_MAX_GRAPHEME_CODE_POINTS;
  if (typeof maxGraphemesValue !== "number" || !Number.isSafeInteger(maxGraphemesValue) ||
      maxGraphemesValue < 1 || maxGraphemesValue > MAX_GRAPHEMES) {
    throw new RangeError("maxGraphemes debe estar entre 1 y " + MAX_GRAPHEMES + ".");
  }
  if (typeof maxCodePointsValue !== "number" || !Number.isSafeInteger(maxCodePointsValue) ||
      maxCodePointsValue < 1 || maxCodePointsValue > MAX_GRAPHEME_CODE_POINTS) {
    throw new RangeError("maxCodePoints debe estar entre 1 y " + MAX_GRAPHEME_CODE_POINTS + ".");
  }

  const snapshot = snapshotValue;
  const text = snapshot.text;
  const scan = scanScalars(text, maxCodePointsValue);
  const scalars = scan.scalars;
  const starts: number[] = [];
  const regionalIndicatorRunLengths: number[] = new Array(scalars.length).fill(0);
  for (let index = 0; index < scalars.length; index += 1) {
    if (scalars[index]!.property === "Regional_Indicator") {
      regionalIndicatorRunLengths[index] = index > 0 &&
        scalars[index - 1]!.property === "Regional_Indicator"
        ? regionalIndicatorRunLengths[index - 1]! + 1
        : 1;
    }
  }
  if (scalars.length > 0) {
    starts.push(scalars[0]!.start);
    for (let index = 1; index < scalars.length; index += 1) {
      if (shouldBreak(scalars, regionalIndicatorRunLengths, index)) {
        starts.push(scalars[index]!.start);
      }
    }
  }

  const candidateRanges: { start: number; end: number }[] = [];
  for (let index = 0; index + 1 < starts.length; index += 1) {
    candidateRanges.push({ start: starts[index]!, end: starts[index + 1]! });
  }
  if (!scan.truncated && starts.length > 0) {
    candidateRanges.push({ start: starts[starts.length - 1]!, end: text.length });
  }

  const selectedRanges = candidateRanges.slice(0, maxGraphemesValue);
  const clusters: NarrativeGrapheme[] = [];
  let processedCodePointCount = 0;
  let malformedSurrogateCount = 0;
  let scalarCursor = 0;
  for (const range of selectedRanges) {
    while (scalarCursor < scalars.length && scalars[scalarCursor]!.start < range.start) {
      scalarCursor += 1;
    }
    let codePointCount = 0;
    let malformedCount = 0;
    while (scalarCursor < scalars.length && scalars[scalarCursor]!.start < range.end) {
      if (scalars[scalarCursor]!.malformedSurrogate) malformedCount += 1;
      codePointCount += 1;
      scalarCursor += 1;
    }
    processedCodePointCount += codePointCount;
    malformedSurrogateCount += malformedCount;
    clusters.push(Object.freeze({
      start: range.start,
      end: range.end,
      surface: text.slice(range.start, range.end),
      codePointCount,
      malformedSurrogateCount: malformedCount
    }));
  }

  let unprocessedStart: number | null = null;
  if (candidateRanges.length > selectedRanges.length) {
    unprocessedStart = candidateRanges[selectedRanges.length]!.start;
  } else if (scan.truncated) {
    unprocessedStart = starts.length > 0 ? starts[starts.length - 1]! : 0;
  }
  const partial = unprocessedStart !== null;
  const processedTextUnits = selectedRanges.length > 0
    ? selectedRanges[selectedRanges.length - 1]!.end
    : 0;
  const unprocessedRange = partial
    ? Object.freeze({ start: unprocessedStart!, end: text.length })
    : null;

  const warnings = [
    "El algoritmo usa tablas internas parciales y reglas seleccionadas de UAX #29; no equivale a una implementación Unicode completa.",
    "Las secuencias Indic se unen mediante una regla limitada a consonantes/enlaces Devanagari, Bengali y Tamil presentes en las tablas.",
    "La agrupación Extended_Pictographic es una aproximación por rangos internos; los emojis y símbolos fuera de esos rangos pueden dividirse de forma distinta."
  ];
  if (malformedSurrogateCount > 0) {
    warnings.push("Se preservaron unidades sustitutas UTF-16 aisladas y se marcaron como malformadas.");
  }
  const omissions = partial
    ? ["La cola no se segmentó por alcanzar maxGraphemes o maxCodePoints; se informa el inicio exacto del rango omitido."]
    : [];

  return Object.freeze({
    extractor: "narrative-intelligence/grapheme-segmentation",
    version: GRAPHEME_SEGMENTATION_VERSION,
    algorithm: "project-uax29-subset-2026-11",
    algorithmCoverage: "limited-internal-ranges",
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    declaredLanguage: snapshot.language,
    status: partial ? "partial" : "complete",
    clusters: Object.freeze(clusters),
    graphemeCount: clusters.length,
    processedTextUnits,
    processedCodePointCount,
    scannedCodePointCount: scalars.length,
    malformedSurrogateCount,
    unprocessedRange,
    warnings: Object.freeze(warnings),
    omissions: Object.freeze(omissions)
  });
}
