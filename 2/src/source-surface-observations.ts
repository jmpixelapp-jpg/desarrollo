import { DOCUMENT_LANGUAGE_CODES } from "./contracts.js";
import type { SourceDocumentSnapshot, SourceFormat } from "./contracts.js";
import { segmentNarrativeGraphemes } from "./grapheme-segmentation.js";
import { observeNarrativeSourceStructure } from "./source-structure-observations.js";
import { observeNarrativeTextUnits } from "./source-text-units.js";
import { observeNarrativeQuoteBoundaries } from "./source-quote-observations.js";
import { observeNarrativeNumericSequences, DEFAULT_MAX_SOURCE_NUMERIC_CANDIDATES,
  MAX_SOURCE_NUMERIC_CANDIDATES } from "./source-numeric-observations.js";
import { observeNarrativePunctuation, DEFAULT_MAX_SOURCE_PUNCTUATION_MARKS,
  MAX_SOURCE_PUNCTUATION_MARKS } from "./source-punctuation-observations.js";
import { assessDeclaredSourceLanguageFit, SOURCE_LANGUAGE_ACQUISITION_PROFILES_VERSION, type SourceLanguageFitResult } from "./source-language-acquisition-profiles.js";
import { assessDeclaredSourceLanguageOrthographicEvidence } from "./source-language-orthographic-evidence.js";
import { observeNarrativeRtlOrthographicMarks } from "./source-rtl-orthographic-marks.js";
import { observeNarrativeIndicOrthographicMarks } from "./source-indic-orthographic-marks.js";

/** Language labels supplied by the source; this module does not detect language. */
export type NarrativeLanguageCode = typeof DOCUMENT_LANGUAGE_CODES[number];

export type NarrativeSourceSnapshot = SourceDocumentSnapshot;

export type SourceSurfaceScript =
  | "latin" | "greek" | "cyrillic" | "han" | "hiragana" | "katakana"
  | "hangul" | "arabic" | "hebrew" | "devanagari" | "bengali" | "thai"
  | "tamil" | "common" | "inherited" | "other";

export type SourceScalarCategory =
  | "letter" | "combining-mark" | "number" | "whitespace"
  | "punctuation" | "symbol" | "control" | "other";

export type SourceStrongDirection = "ltr" | "rtl" | "neutral";

export interface SourceScalarObservation {
  /** Inicio inclusivo en unidades UTF-16 del texto original. */
  readonly start: number;
  /** Final exclusivo en unidades UTF-16 del texto original. */
  readonly end: number;
  /** Un único punto de código tal como aparece en el texto original. */
  readonly surface: string;
  readonly codePoint: number;
  readonly wellFormedUnicodeScalar: boolean;
  readonly script: SourceSurfaceScript;
  readonly category: SourceScalarCategory;
  /** Señal direccional aproximada por escritura; no implementa UAX #9. */
  readonly strongDirection: SourceStrongDirection;
}

export interface SourceScriptRun {
  readonly script: SourceSurfaceScript;
  readonly start: number;
  readonly end: number;
  readonly codePointCount: number;
  /** Slice literal del texto original, no una forma normalizada. */
  readonly excerpt: string;
}

export interface SourceMixedScriptUnitObservation {
  /** Ordinal de la unidad ortográfica en la secuencia original. */
  readonly unitOrdinal: number;
  readonly unitKind: import("./source-text-units.js").SourceTextUnitKind;
  readonly start: number;
  readonly end: number;
  /** Slice literal del snapshot original, sin normalización. */
  readonly excerpt: string;
  /** Escrituras con letras dentro de la misma unidad, en orden de aparición. */
  readonly scripts: readonly SourceSurfaceScript[];
  readonly scriptCodePointCounts: Readonly<Partial<Record<SourceSurfaceScript, number>>>;
  readonly letterCodePointCount: number;
  readonly scriptTransitionCount: number;
}

export interface SourceSurfaceCounts {
  readonly codePoints: number;
  readonly utf16Units: number;
  readonly malformedSurrogates: number;
  readonly scripts: Readonly<Record<SourceSurfaceScript, number>>;
  readonly categories: Readonly<Record<SourceScalarCategory, number>>;
  readonly strongDirections: Readonly<Record<SourceStrongDirection, number>>;
}

export interface SourceSurfaceOrthographicEvidence {
  /** La evaluación usa solamente el prefijo que completaron todas las capas del observador. */
  readonly processingStatus: "complete" | "partial";
  readonly processedTextUnits: number;
  /** Señal ortográfica candidata; no detecta idioma ni certifica dialecto. */
  readonly assessment: ReturnType<typeof assessDeclaredSourceLanguageOrthographicEvidence>;
}

export interface SourceSurfaceObservationResult {
  readonly extractor: "narrative-intelligence/source-surface-observations";
  readonly version: "0.10.0";
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  /** Idioma declarado por la fuente; nunca inferido por este extractor. */
  readonly declaredLanguage: NarrativeLanguageCode;
  readonly declaredDirection: "ltr" | "rtl";
  readonly languageProfileVersion: typeof SOURCE_LANGUAGE_ACQUISITION_PROFILES_VERSION;
  readonly languageFit: SourceLanguageFitResult;
  readonly orthographicEvidence: SourceSurfaceOrthographicEvidence;
  readonly rtlOrthographicMarks: ReturnType<typeof observeNarrativeRtlOrthographicMarks>;
  readonly indicOrthographicMarks: ReturnType<typeof observeNarrativeIndicOrthographicMarks>;
  readonly status: "complete" | "partial";
  readonly processedTextUnits: number;
  readonly observations: readonly SourceScalarObservation[];
  readonly scriptRuns: readonly SourceScriptRun[];
  readonly mixedScriptUnits: readonly SourceMixedScriptUnitObservation[];
  readonly graphemeSegmentation: import("./grapheme-segmentation.js").GraphemeSegmentationResult;
  readonly sourceStructure: import("./source-structure-observations.js").SourceStructureObservationResult;
  readonly textUnits: import("./source-text-units.js").SourceTextUnitResult;
  readonly quoteBoundaries: import("./source-quote-observations.js").SourceQuoteObservationResult;
  readonly numericSequences: import("./source-numeric-observations.js").SourceNumericObservationResult;
  readonly punctuation: import("./source-punctuation-observations.js").SourcePunctuationObservationResult;
  readonly counts: SourceSurfaceCounts;
  readonly unprocessedRange: { readonly start: number; readonly end: number } | null;
  /** Privacy-safe warning counts by internal observation layer; warning text is never copied here. */
  readonly warningLayerCounts: Readonly<{
    sourceSurface: number;
    graphemeSegmentation: number;
    sourceStructure: number;
    textUnits: number;
    quoteBoundaries: number;
    numericSequences: number;
    punctuation: number;
    rtlOrthographicMarks: number;
    indicOrthographicMarks: number;
  }>;
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}

export interface SourceSurfaceObservationOptions {
  /** Máximo de puntos de código emitidos; el exceso se declara como parcial. */
  readonly maxCodePoints?: number;
  /** Máximo de secuencias numéricas candidatas conservadas. */
  readonly maxNumericCandidates?: number;
  /** Máximo de signos conservados antes de declarar un rango pendiente. */
  readonly maxPunctuationMarks?: number;
}

export const SOURCE_SURFACE_OBSERVATIONS_VERSION = "0.10.0" as const;
export const DEFAULT_MAX_SOURCE_SURFACE_CODE_POINTS = 100_000;
export const MAX_SOURCE_SURFACE_CODE_POINTS = 250_000;
export const MAX_SOURCE_SURFACE_TEXT_UNITS = 2_000_000;

const LANGUAGE_CODES: readonly NarrativeLanguageCode[] = DOCUMENT_LANGUAGE_CODES;

const RTL_LANGUAGES: ReadonlySet<NarrativeLanguageCode> = new Set(["ar", "ur", "fa", "he"]);

interface CodePointRange {
  readonly start: number;
  readonly end: number;
}

interface ScriptRange extends CodePointRange {
  readonly script: SourceSurfaceScript;
}

/**
 * Rango explícitos de esta versión. Son un clasificador de señal inicial, no
 * una implementación completa del Unicode Character Database ni ISO 15924.
 */
const SCRIPT_RANGES: readonly ScriptRange[] = Object.freeze([
  { script: "hebrew", start: 0x0590, end: 0x05ff },
  { script: "arabic", start: 0x0600, end: 0x06ff },
  { script: "arabic", start: 0x0750, end: 0x077f },
  { script: "arabic", start: 0x08a0, end: 0x08ff },
  { script: "devanagari", start: 0x0900, end: 0x097f },
  { script: "bengali", start: 0x0980, end: 0x09ff },
  { script: "tamil", start: 0x0b80, end: 0x0bff },
  { script: "thai", start: 0x0e00, end: 0x0e7f },
  { script: "greek", start: 0x0370, end: 0x03ff },
  { script: "cyrillic", start: 0x0400, end: 0x052f },
  { script: "hebrew", start: 0xfb1d, end: 0xfb4f },
  { script: "arabic", start: 0xfb50, end: 0xfdff },
  { script: "arabic", start: 0xfe70, end: 0xfeff },
  { script: "devanagari", start: 0xa8e0, end: 0xa8ff },
  { script: "cyrillic", start: 0x1c80, end: 0x1c8f },
  { script: "cyrillic", start: 0x2de0, end: 0x2dff },
  { script: "cyrillic", start: 0xa640, end: 0xa69f },
  { script: "greek", start: 0x1f00, end: 0x1fff },
  { script: "latin", start: 0x0041, end: 0x005a },
  { script: "latin", start: 0x0061, end: 0x007a },
  { script: "latin", start: 0x00c0, end: 0x00d6 },
  { script: "latin", start: 0x00d8, end: 0x00f6 },
  { script: "latin", start: 0x00f8, end: 0x024f },
  { script: "latin", start: 0x1e00, end: 0x1eff },
  { script: "latin", start: 0x2c60, end: 0x2c7f },
  { script: "latin", start: 0xa720, end: 0xa7ff },
  { script: "latin", start: 0xab30, end: 0xab6f },
  { script: "han", start: 0x3400, end: 0x4dbf },
  { script: "han", start: 0x4e00, end: 0x9fff },
  { script: "hangul", start: 0x1100, end: 0x11ff },
  { script: "hiragana", start: 0x3041, end: 0x309f },
  { script: "katakana", start: 0x30a1, end: 0x30ff },
  { script: "hangul", start: 0x3131, end: 0x318e },
  { script: "hangul", start: 0xa960, end: 0xa97f },
  { script: "hangul", start: 0xac00, end: 0xd7a3 },
  { script: "hangul", start: 0xd7b0, end: 0xd7ff },
  { script: "katakana", start: 0x31f0, end: 0x31ff },
  { script: "katakana", start: 0xff66, end: 0xff9d },
  { script: "latin", start: 0xff21, end: 0xff3a },
  { script: "latin", start: 0xff41, end: 0xff5a },
  { script: "arabic", start: 0x10ec0, end: 0x10eff },
  { script: "arabic", start: 0x1ee00, end: 0x1eeff },
  { script: "han", start: 0xf900, end: 0xfaff },
  { script: "han", start: 0x20000, end: 0x2a6df },
  { script: "han", start: 0x2a700, end: 0x2b73f },
  { script: "han", start: 0x2b740, end: 0x2b81f },
  { script: "han", start: 0x2b820, end: 0x2ceaf },
  { script: "han", start: 0x2ceb0, end: 0x2ebef },
  { script: "han", start: 0x30000, end: 0x3134f }
]);

const COMBINING_RANGES: readonly CodePointRange[] = Object.freeze([
  { start: 0x0300, end: 0x036f }, { start: 0x0483, end: 0x0489 },
  { start: 0x3099, end: 0x309a }, { start: 0xff9e, end: 0xff9f },
  { start: 0x0591, end: 0x05bd }, { start: 0x05bf, end: 0x05bf },
  { start: 0x05c1, end: 0x05c2 }, { start: 0x05c4, end: 0x05c5 },
  { start: 0x0610, end: 0x061a }, { start: 0x064b, end: 0x065f },
  { start: 0x0670, end: 0x0670 },
  { start: 0x06d6, end: 0x06dc }, { start: 0x06df, end: 0x06e4 },
  { start: 0x06e7, end: 0x06e8 }, { start: 0x06ea, end: 0x06ed },
  { start: 0x0900, end: 0x0903 }, { start: 0x093a, end: 0x094f },
  { start: 0x0981, end: 0x0983 }, { start: 0x09bc, end: 0x09cd },
  { start: 0x0bbe, end: 0x0bcd },
  { start: 0x0e31, end: 0x0e31 }, { start: 0x0e34, end: 0x0e3a },
  { start: 0x0e47, end: 0x0e4e },
  { start: 0x1ab0, end: 0x1aff }, { start: 0x1dc0, end: 0x1dff },
  { start: 0x20d0, end: 0x20ff }, { start: 0xfe20, end: 0xfe2f }
]);

const WHITESPACE_RANGES: readonly CodePointRange[] = Object.freeze([
  { start: 0x0009, end: 0x000d }, { start: 0x0020, end: 0x0020 },
  { start: 0x0085, end: 0x0085 }, { start: 0x00a0, end: 0x00a0 },
  { start: 0x1680, end: 0x1680 }, { start: 0x2000, end: 0x200a },
  { start: 0x2028, end: 0x2029 }, { start: 0x202f, end: 0x202f },
  { start: 0x205f, end: 0x205f }, { start: 0x3000, end: 0x3000 }
]);

const DIGIT_RANGES: readonly CodePointRange[] = Object.freeze([
  { start: 0x0030, end: 0x0039 }, { start: 0x0660, end: 0x0669 },
  { start: 0x06f0, end: 0x06f9 }, { start: 0x0966, end: 0x096f },
  { start: 0x09e6, end: 0x09ef }, { start: 0x0be6, end: 0x0bef },
  { start: 0x0e50, end: 0x0e59 }, { start: 0x0ff10, end: 0x0ff19 }
]);

const PUNCTUATION_RANGES: readonly CodePointRange[] = Object.freeze([
  { start: 0x0021, end: 0x002f }, { start: 0x003a, end: 0x0040 },
  { start: 0x005b, end: 0x0060 }, { start: 0x007b, end: 0x007e },
  { start: 0x00a1, end: 0x00a1 }, { start: 0x00ab, end: 0x00ab },
  { start: 0x00b7, end: 0x00b7 }, { start: 0x00bb, end: 0x00bb },
  { start: 0x00bf, end: 0x00bf }, { start: 0x037e, end: 0x037e },
  { start: 0x055a, end: 0x055f }, { start: 0x060c, end: 0x060c },
  { start: 0x061b, end: 0x061b }, { start: 0x061f, end: 0x061f },
  { start: 0x06d4, end: 0x06d4 }, { start: 0x05be, end: 0x05be },
  { start: 0x05c0, end: 0x05c0 }, { start: 0x05c3, end: 0x05c3 },
  { start: 0x05c6, end: 0x05c6 }, { start: 0x0964, end: 0x0965 },
  { start: 0x0e4f, end: 0x0e4f },
  { start: 0x2000, end: 0x206f }, { start: 0x2e00, end: 0x2e7f },
  { start: 0x3001, end: 0x303f }, { start: 0xfe10, end: 0xfe1f },
  { start: 0xfe30, end: 0xfe4f }, { start: 0xff01, end: 0xff0f },
  { start: 0xff1a, end: 0xff20 }, { start: 0xff3b, end: 0xff40 },
  { start: 0xff5b, end: 0xff65 }
]);

const CONTROL_RANGES: readonly CodePointRange[] = Object.freeze([
  { start: 0x0000, end: 0x001f }, { start: 0x007f, end: 0x009f },
  { start: 0x200b, end: 0x200f }, { start: 0x202a, end: 0x202e },
  { start: 0x2066, end: 0x2069 }, { start: 0xfeff, end: 0xfeff }
]);

const SYMBOL_RANGES: readonly CodePointRange[] = Object.freeze([
  { start: 0x00d7, end: 0x00d7 }, { start: 0x00f7, end: 0x00f7 },
  { start: 0x0bf3, end: 0x0bfa }, // Signos tamil de día/mes/año, contabilidad y número.
  { start: 0x20a0, end: 0x20cf }, { start: 0x2100, end: 0x27ff },
  { start: 0x1f000, end: 0x1faff }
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

function validateSourceSnapshot(value: unknown): asserts value is NarrativeSourceSnapshot {
  if (!isPlainRecord(value)) {
    throw new TypeError("La instantánea de origen debe ser un objeto plano.");
  }
  const projectId = readDataProperty(value, "projectId");
  const documentId = readDataProperty(value, "documentId");
  const revision = readDataProperty(value, "revision");
  const language = readDataProperty(value, "language");
  const text = readDataProperty(value, "text");
  const sourceFormat = readDataProperty(value, "sourceFormat");
  const title = Object.hasOwn(value, "title") ? readDataProperty(value, "title") : undefined;

  if (typeof projectId !== "string" || !projectId.trim() || projectId.length > 256 ||
      typeof documentId !== "string" || !documentId.trim() || documentId.length > 256) {
    throw new TypeError("projectId o documentId no es válido.");
  }
  if (typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 0) {
    throw new TypeError("La revisión debe ser un entero seguro no negativo.");
  }
  if (typeof language !== "string" || !LANGUAGE_CODES.includes(language as NarrativeLanguageCode)) {
    throw new TypeError("El código de idioma declarado no pertenece al catálogo de 30 idiomas.");
  }
  if (typeof text !== "string" || text.length > MAX_SOURCE_SURFACE_TEXT_UNITS) {
    throw new RangeError("El texto fuente supera el límite de 2.000.000 unidades UTF-16 o no es una cadena.");
  }
  const sourceFormats: readonly SourceFormat[] = ["txt", "md", "epub", "pdf", "docx", "html", "unknown"];
  if (typeof sourceFormat !== "string" || !sourceFormats.includes(sourceFormat as SourceFormat)) {
    throw new TypeError("El formato de origen no es válido.");
  }
  if (title !== undefined && (typeof title !== "string" || title.length > 500)) {
    throw new TypeError("El título de origen no es válido.");
  }
}

function detectScript(codePoint: number, wellFormed: boolean): SourceSurfaceScript {
  if (!wellFormed) return "other";
  if (inRanges(codePoint, COMBINING_RANGES)) return "inherited";
  for (const range of SCRIPT_RANGES) {
    if (codePoint >= range.start && codePoint <= range.end) return range.script;
  }
  return "common";
}

function classifyCategory(
  codePoint: number,
  script: SourceSurfaceScript,
  wellFormed: boolean
): SourceScalarCategory {
  if (!wellFormed) return "other";
  if (inRanges(codePoint, CONTROL_RANGES)) return "control";
  if (inRanges(codePoint, WHITESPACE_RANGES)) return "whitespace";
  if (inRanges(codePoint, COMBINING_RANGES)) return "combining-mark";
  if (inRanges(codePoint, DIGIT_RANGES)) return "number";
  if (inRanges(codePoint, PUNCTUATION_RANGES)) return "punctuation";
  if (inRanges(codePoint, SYMBOL_RANGES)) return "symbol";
  if (script !== "common" && script !== "other" && script !== "inherited") return "letter";
  return "other";
}

function getStrongDirection(
  script: SourceSurfaceScript,
  category: SourceScalarCategory
): SourceStrongDirection {
  if (category !== "letter") return "neutral";
  if (script === "arabic" || script === "hebrew") return "rtl";
  if (script === "common" || script === "inherited" || script === "other") return "neutral";
  return "ltr";
}

function createEmptyScriptCounts(): Record<SourceSurfaceScript, number> {
  return {
    latin: 0, greek: 0, cyrillic: 0, han: 0, hiragana: 0, katakana: 0,
    hangul: 0, arabic: 0, hebrew: 0, devanagari: 0, bengali: 0, thai: 0,
    tamil: 0, common: 0, inherited: 0, other: 0
  };
}

function createEmptyCategoryCounts(): Record<SourceScalarCategory, number> {
  return {
    letter: 0, "combining-mark": 0, number: 0, whitespace: 0,
    punctuation: 0, symbol: 0, control: 0, other: 0
  };
}

function createEmptyDirectionCounts(): Record<SourceStrongDirection, number> {
  return { ltr: 0, rtl: 0, neutral: 0 };
}

function createScriptRun(
  text: string,
  script: SourceSurfaceScript,
  start: number,
  end: number,
  count: number
): SourceScriptRun {
  return Object.freeze({ script, start, end, codePointCount: count, excerpt: text.slice(start, end) });
}

const MIXED_SCRIPT_LETTER_SCRIPTS: ReadonlySet<SourceSurfaceScript> = new Set([
  "latin", "greek", "cyrillic", "han", "hiragana", "katakana", "hangul",
  "arabic", "hebrew", "devanagari", "bengali", "thai", "tamil"
]);

function observeMixedScriptUnits(
  text: string,
  observations: readonly SourceScalarObservation[],
  units: readonly import("./source-text-units.js").SourceTextUnit[]
): readonly SourceMixedScriptUnitObservation[] {
  const mixed: SourceMixedScriptUnitObservation[] = [];
  let observationCursor = 0;

  for (const unit of units) {
    if (unit.kind === "whitespace" || unit.kind === "punctuation") continue;
    while (observationCursor < observations.length &&
        observations[observationCursor]!.end <= unit.start) {
      observationCursor += 1;
    }

    const scripts: SourceSurfaceScript[] = [];
    const scriptCodePointCounts: Partial<Record<SourceSurfaceScript, number>> = {};
    let letterCodePointCount = 0;
    let scriptTransitionCount = 0;
    let previousScript: SourceSurfaceScript | null = null;
    let cursor = observationCursor;

    while (cursor < observations.length && observations[cursor]!.start < unit.end) {
      const observation = observations[cursor]!;
      if (observation.start >= unit.start && observation.end <= unit.end &&
          observation.category === "letter" &&
          MIXED_SCRIPT_LETTER_SCRIPTS.has(observation.script)) {
        scripts.includes(observation.script) || scripts.push(observation.script);
        scriptCodePointCounts[observation.script] =
          (scriptCodePointCounts[observation.script] ?? 0) + 1;
        letterCodePointCount += 1;
        if (previousScript !== null && previousScript !== observation.script) {
          scriptTransitionCount += 1;
        }
        previousScript = observation.script;
      }
      cursor += 1;
    }
    observationCursor = cursor;

    if (scripts.length > 1) {
      mixed.push(Object.freeze({
        unitOrdinal: unit.ordinal,
        unitKind: unit.kind,
        start: unit.start,
        end: unit.end,
        excerpt: text.slice(unit.start, unit.end),
        scripts: Object.freeze([...scripts]),
        scriptCodePointCounts: Object.freeze({ ...scriptCodePointCounts }),
        letterCodePointCount,
        scriptTransitionCount
      }));
    }
  }

  return Object.freeze(mixed);
}

/**
 * Captura puntos de código y spans de escritura/categoría directamente del
 * texto fuente. No normaliza, segmenta en palabras/grafemas, detecta idioma ni
 * interpreta contenido. Todas las coordenadas son UTF-16 absolutas.
 */
export function observeNarrativeSourceSurface(
  snapshotValue: unknown,
  options: SourceSurfaceObservationOptions = {}
): SourceSurfaceObservationResult {
  validateSourceSnapshot(snapshotValue);
  if (!isPlainRecord(options)) throw new TypeError("Las opciones deben ser un objeto plano.");
  const requestedMax = Object.hasOwn(options, "maxCodePoints")
    ? readDataProperty(options as Record<string, unknown>, "maxCodePoints")
    : DEFAULT_MAX_SOURCE_SURFACE_CODE_POINTS;
  if (typeof requestedMax !== "number" || !Number.isSafeInteger(requestedMax) ||
      requestedMax < 1 || requestedMax > MAX_SOURCE_SURFACE_CODE_POINTS) {
    throw new RangeError("maxCodePoints debe estar entre 1 y " + MAX_SOURCE_SURFACE_CODE_POINTS + ".");
  }

  const requestedNumericMax=Object.hasOwn(options,"maxNumericCandidates")
    ?readDataProperty(options as Record<string,unknown>,"maxNumericCandidates")
    :DEFAULT_MAX_SOURCE_NUMERIC_CANDIDATES;
  if(typeof requestedNumericMax!=="number"||!Number.isSafeInteger(requestedNumericMax)||
     requestedNumericMax<1||requestedNumericMax>MAX_SOURCE_NUMERIC_CANDIDATES)
    throw new RangeError("maxNumericCandidates debe estar entre 1 y "+MAX_SOURCE_NUMERIC_CANDIDATES+".");

  const requestedPunctuationMax = Object.hasOwn(options, "maxPunctuationMarks")
    ? readDataProperty(options as Record<string, unknown>, "maxPunctuationMarks")
    : DEFAULT_MAX_SOURCE_PUNCTUATION_MARKS;
  if (typeof requestedPunctuationMax !== "number" || !Number.isSafeInteger(requestedPunctuationMax) ||
      requestedPunctuationMax < 1 || requestedPunctuationMax > MAX_SOURCE_PUNCTUATION_MARKS) {
    throw new RangeError("maxPunctuationMarks debe estar entre 1 y " + MAX_SOURCE_PUNCTUATION_MARKS + ".");
  }

  const snapshot = snapshotValue;
  const observations: SourceScalarObservation[] = [];
  const scriptRuns: SourceScriptRun[] = [];
  const scriptCounts = createEmptyScriptCounts();
  const categoryCounts = createEmptyCategoryCounts();
  const directionCounts = createEmptyDirectionCounts();
  let malformedSurrogates = 0;
  let offset = 0;
  let activeScript: SourceSurfaceScript | null = null;
  let activeRunStart = 0;
  let activeRunEnd = 0;
  let activeRunCount = 0;

  while (offset < snapshot.text.length && observations.length < requestedMax) {
    const start = offset;
    const codePoint = snapshot.text.codePointAt(start);
    if (codePoint === undefined) break;
    const width = codePoint > 0xffff ? 2 : 1;
    const end = start + width;
    const surface = snapshot.text.slice(start, end);
    const wellFormedUnicodeScalar = !(codePoint >= 0xd800 && codePoint <= 0xdfff);
    const script = detectScript(codePoint, wellFormedUnicodeScalar);
    const category = classifyCategory(codePoint, script, wellFormedUnicodeScalar);
    const strongDirection = getStrongDirection(script, category);

    observations.push(Object.freeze({
      start, end, surface, codePoint, wellFormedUnicodeScalar, script, category, strongDirection
    }));
    scriptCounts[script] += 1;
    categoryCounts[category] += 1;
    directionCounts[strongDirection] += 1;
    if (!wellFormedUnicodeScalar) malformedSurrogates += 1;

    if (activeScript === null) {
      activeScript = script;
      activeRunStart = start;
      activeRunEnd = end;
      activeRunCount = 1;
    } else if (activeScript === script) {
      activeRunEnd = end;
      activeRunCount += 1;
    } else {
      scriptRuns.push(createScriptRun(snapshot.text, activeScript, activeRunStart, activeRunEnd, activeRunCount));
      activeScript = script;
      activeRunStart = start;
      activeRunEnd = end;
      activeRunCount = 1;
    }
    offset = end;
  }

  if (activeScript !== null) {
    scriptRuns.push(createScriptRun(snapshot.text, activeScript, activeRunStart, activeRunEnd, activeRunCount));
  }

  const graphemeSegmentation = segmentNarrativeGraphemes(snapshot, {
    maxGraphemes: requestedMax,
    maxCodePoints: requestedMax
  });
  const rtlOrthographicMarks = observeNarrativeRtlOrthographicMarks(
    snapshot.language, snapshot.text, graphemeSegmentation
  );
  const indicOrthographicMarks = observeNarrativeIndicOrthographicMarks(
    snapshot.language, snapshot.text, graphemeSegmentation
  );
  const sourceStructure = observeNarrativeSourceStructure(snapshot, {
    maxTextUnits: MAX_SOURCE_SURFACE_TEXT_UNITS,
    maxItems: requestedMax
  });
  const textUnits = observeNarrativeTextUnits(snapshot, {
    maxUnits: requestedMax,
    maxCodePoints: requestedMax,
    maxTextUnits: MAX_SOURCE_SURFACE_TEXT_UNITS
  });
  const mixedScriptUnits = observeMixedScriptUnits(snapshot.text, observations, textUnits.units);
  const quoteBoundaries = observeNarrativeQuoteBoundaries(snapshot, {
    maxTextUnits: MAX_SOURCE_SURFACE_TEXT_UNITS,
    maxCodePoints: requestedMax
  });
  const numericSequences=observeNarrativeNumericSequences(snapshot,{maxCandidates:requestedNumericMax});
  const punctuation = observeNarrativePunctuation(snapshot, {
    maxTextUnits: MAX_SOURCE_SURFACE_TEXT_UNITS,
    maxCodePoints: requestedMax,
    maxMarks: requestedPunctuationMax
  });
  const graphemePartial = graphemeSegmentation.status === "partial";
  const structurePartial = sourceStructure.status === "partial";
  const textUnitsPartial = textUnits.status === "partial";
  const quoteBoundariesPartial = quoteBoundaries.status === "partial";
  const numericSequencesPartial=numericSequences.status==="partial";
  const punctuationPartial = punctuation.status === "partial";
  const partial = offset < snapshot.text.length || graphemePartial || structurePartial ||
    textUnitsPartial || quoteBoundariesPartial || numericSequencesPartial || punctuationPartial;
  const candidateUnprocessedStarts = [
    offset < snapshot.text.length ? offset : null,
    graphemeSegmentation.unprocessedRange?.start ?? null,
    sourceStructure.unprocessedRange?.start ?? null,
    textUnits.unprocessedRange?.start ?? null,
    quoteBoundaries.unprocessedRange?.start ?? null,
    numericSequences.unprocessedRange?.start ?? null,
    punctuation.unprocessedRange?.start ?? null
  ].filter((value): value is number => value !== null);
  const unprocessedStart = candidateUnprocessedStarts.length > 0
    ? Math.min(...candidateUnprocessedStarts)
    : null;
  const unprocessedRange = partial && unprocessedStart !== null
    ? Object.freeze({ start: unprocessedStart, end: snapshot.text.length })
    : null;
  const fullyProcessedUnits = unprocessedStart ?? snapshot.text.length;
  const orthographicEvidence: SourceSurfaceOrthographicEvidence = Object.freeze({
    processingStatus: partial ? "partial" : "complete",
    processedTextUnits: fullyProcessedUnits,
    assessment: assessDeclaredSourceLanguageOrthographicEvidence(
      snapshot.language,
      snapshot.text.slice(0, fullyProcessedUnits)
    )
  });
  const languageFit = assessDeclaredSourceLanguageFit(snapshot.language, observations, offset >= snapshot.text.length);
  const warnings: string[] = [
    "La escritura se clasifica mediante rangos internos versionados; no equivale a detección de idioma ni de variante.",
    "Cada observación es un punto de código; las unidades de texto se obtienen en una capa separada y no equivalen automáticamente a palabras validadas ni a análisis gramatical.",
    "La dirección fuerte es una señal aproximada por escritura; no implementa el algoritmo bidireccional Unicode completo.",
    "El ajuste de escritura contrasta el idioma declarado con las escrituras observadas; no detecta idioma ni valida dialecto."
  ];
  if (indicOrthographicMarks.markCount > 0) {
    warnings.push("Se observaron " + indicOrthographicMarks.markCount +
      " marcas ortográficas índicas candidatas en " + indicOrthographicMarks.clusterCount +
      " grafemas; consulte la capa especializada sin inferir lemas ni morfología.");
  }
  if (indicOrthographicMarks.unattachedMarkCount > 0) {
    warnings.push("Hay marcas índicas sin letra base identificable; se preservaron como spans independientes.");
  }
  if (rtlOrthographicMarks.markCount > 0) {
    warnings.push("Se observaron " + rtlOrthographicMarks.markCount +
      " marcas ortográficas candidatas RTL en " + rtlOrthographicMarks.clusterCount +
      " grafemas; consulte la capa especializada sin inferir pronunciación ni morfología.");
  }
  if (rtlOrthographicMarks.unattachedMarkCount > 0) {
    warnings.push("Hay marcas ortográficas RTL sin letra base identificable; se preservaron como spans independientes.");
  }
  if (mixedScriptUnits.length > 0) {
    warnings.push("Se detectaron " + mixedScriptUnits.length +
      " unidades ortográficas con letras de varias escrituras; la señal no decide si son préstamos, transliteraciones, citas o cambios de idioma.");
  }
  if (orthographicEvidence.processingStatus === "partial") {
    warnings.push("La evidencia ortográfica solo cubre el prefijo procesado; la ausencia de marcadores en ese prefijo no debe interpretarse como evidencia negativa para el documento completo.");
  }
  if (orthographicEvidence.assessment.evidenceMode === "project-authored-grapheme-candidate-set" &&
      orthographicEvidence.assessment.status === "no-marker-observed") {
    warnings.push("No se observaron marcadores ortográficos candidatos en el texto procesado; esto no demuestra incompatibilidad ni descarta el idioma declarado.");
  }
    if (languageFit.status === "mismatch") warnings.push("La escritura o dirección observada no coincide con el perfil del idioma declarado; revisar etiqueta, mezcla de idiomas o transliteración.");
  else if (languageFit.status === "mixed") warnings.push("Se observan escrituras o direcciones mixtas; se conserva el texto y no se decide si corresponde a préstamo, cita o cambio de idioma.");
  else if (languageFit.status === "unverifiable") warnings.push("El texto no contiene letras suficientes para contrastar el perfil de escritura declarado.");
  else if (languageFit.status === "partial") warnings.push("El perfil de escritura no pudo contrastarse con toda la entrada porque la lectura alcanzó un límite.");
  if (malformedSurrogates > 0) {
    warnings.push("Se encontraron unidades sustitutas UTF-16 aisladas; se preservaron literalmente y se marcaron como Unicode mal formado.");
  }
  if (scriptCounts.other > 0) {
    warnings.push("Hay puntos de código fuera de los rangos de escritura incluidos en esta versión.");
  }
  const omissions = partial
    ? ["Una o más capas de adquisición alcanzaron su presupuesto; la cola no procesada queda indicada en unprocessedRange."]
    : [];

  return Object.freeze({
    extractor: "narrative-intelligence/source-surface-observations",
    version: SOURCE_SURFACE_OBSERVATIONS_VERSION,
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    declaredLanguage: snapshot.language,
    declaredDirection: RTL_LANGUAGES.has(snapshot.language) ? "rtl" : "ltr",
    languageProfileVersion: SOURCE_LANGUAGE_ACQUISITION_PROFILES_VERSION,
    languageFit,
    orthographicEvidence,
    rtlOrthographicMarks,
    indicOrthographicMarks,
    status: partial ? "partial" : "complete",
    processedTextUnits: fullyProcessedUnits,
    observations: Object.freeze(observations),
    scriptRuns: Object.freeze(scriptRuns),
    mixedScriptUnits,
    graphemeSegmentation,
    sourceStructure,
    textUnits,
    quoteBoundaries,
    numericSequences,
    punctuation,
    counts: Object.freeze({
      codePoints: observations.length,
      utf16Units: offset,
      malformedSurrogates,
      scripts: Object.freeze({ ...scriptCounts }),
      categories: Object.freeze({ ...categoryCounts }),
      strongDirections: Object.freeze({ ...directionCounts })
    }),
    unprocessedRange,
    warningLayerCounts: Object.freeze({
      sourceSurface: warnings.length,
      graphemeSegmentation: graphemeSegmentation.warnings.length,
      sourceStructure: sourceStructure.warnings.length,
      textUnits: textUnits.warnings.length,
      quoteBoundaries: quoteBoundaries.warnings.length,
      numericSequences: numericSequences.warnings.length,
      punctuation: punctuation.warnings.length,
      rtlOrthographicMarks: rtlOrthographicMarks.warnings.length,
      indicOrthographicMarks: indicOrthographicMarks.warnings.length
    }),
    warnings: Object.freeze([...warnings, ...graphemeSegmentation.warnings, ...sourceStructure.warnings,
      ...textUnits.warnings, ...quoteBoundaries.warnings, ...numericSequences.warnings,
      ...punctuation.warnings, ...rtlOrthographicMarks.warnings, ...indicOrthographicMarks.warnings]),
    omissions: Object.freeze(partial
      ? ["El procesamiento conjunto no completó el texto desde el offset UTF-16 " +
          String(unprocessedStart) + "; consulte las omisiones específicas de cada capa."]
      : [])
  });
}

/** Alias explícito del contrato de adquisición; separado del snapshot legacy. */
export type CanonicalNarrativeSourceShape = SourceDocumentSnapshot;
