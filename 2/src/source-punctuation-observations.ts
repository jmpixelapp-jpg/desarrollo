import { DOCUMENT_LANGUAGE_CODES } from "./contracts.js";
import type { SourceDocumentSnapshot } from "./contracts.js";

export type NarrativePunctuationLanguageCode = typeof DOCUMENT_LANGUAGE_CODES[number];
export type NarrativePunctuationSnapshot = SourceDocumentSnapshot;

export type SourcePunctuationRole =
  | "sentence-terminal"
  | "section-boundary"
  | "interrogative"
  | "separator"
  | "quotation-open"
  | "quotation-close"
  | "quotation-ambiguous"
  | "bracket-open"
  | "bracket-close"
  | "dash"
  | "ellipsis"
  | "slash"
  | "other-mark";

export interface SourcePunctuationMark {
  /** Inicio inclusivo en unidades UTF-16 del texto original. */
  readonly start: number;
  /** Final exclusivo en unidades UTF-16 del texto original. */
  readonly end: number;
  /** Signo literal, sin normalización ni sustitución. */
  readonly surface: string;
  readonly codePoint: number;
  readonly role: SourcePunctuationRole;
}

export interface SourcePunctuationObservationOptions {
  readonly maxTextUnits?: number;
  readonly maxCodePoints?: number;
  readonly maxMarks?: number;
}

export interface SourcePunctuationObservationResult {
  readonly extractor: "narrative-intelligence/source-punctuation-observations";
  readonly version: "0.1.1";
  readonly algorithm: "project-explicit-punctuation-map-2026-12";
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly declaredLanguage: NarrativePunctuationLanguageCode;
  readonly status: "complete" | "partial";
  readonly processedTextUnits: number;
  readonly processedCodePointCount: number;
  readonly malformedSurrogateCount: number;
  readonly marks: readonly SourcePunctuationMark[];
  readonly markCount: number;
  readonly uniqueMarkCount: number;
  readonly countsByRole: Readonly<Record<SourcePunctuationRole, number>>;
  readonly countsByCodePoint: Readonly<Record<string, number>>;
  readonly unprocessedRange: { readonly start: number; readonly end: number } | null;
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}

interface PunctuationRule {
  readonly codePoint: number;
  readonly role: SourcePunctuationRole;
}

/**
 * Inventario tipográfico interno y explícito. Es un conjunto práctico de
 * signos observados por el proyecto, no una reproducción de Unicode General
 * Category=P* ni una norma editorial completa para los 30 idiomas.
 */
const PUNCTUATION_RULES: readonly PunctuationRule[] = Object.freeze([
  { codePoint: 0x0021, role: "sentence-terminal" },
  { codePoint: 0x002e, role: "sentence-terminal" },
  { codePoint: 0x003f, role: "interrogative" },
  { codePoint: 0x00a1, role: "interrogative" },
  { codePoint: 0x00bf, role: "interrogative" },
  { codePoint: 0x060c, role: "separator" },
  { codePoint: 0x061b, role: "separator" },
  { codePoint: 0x061f, role: "interrogative" },
  { codePoint: 0x06d4, role: "sentence-terminal" },
  { codePoint: 0x0964, role: "sentence-terminal" },
  { codePoint: 0x0965, role: "sentence-terminal" },
  { codePoint: 0x1362, role: "sentence-terminal" },
  { codePoint: 0x3002, role: "sentence-terminal" },
  { codePoint: 0xff01, role: "sentence-terminal" },
  { codePoint: 0xff0e, role: "sentence-terminal" },
  { codePoint: 0xff1f, role: "interrogative" },
  { codePoint: 0x002c, role: "separator" },
  { codePoint: 0x003b, role: "separator" },
  { codePoint: 0x003a, role: "separator" },
  { codePoint: 0x00b7, role: "separator" },
  { codePoint: 0x037e, role: "interrogative" },
  { codePoint: 0x0387, role: "separator" },
  { codePoint: 0x055d, role: "separator" },
  { codePoint: 0x0589, role: "sentence-terminal" },
  { codePoint: 0x058a, role: "dash" },
  { codePoint: 0x05be, role: "dash" },
  { codePoint: 0x05c3, role: "sentence-terminal" },
  { codePoint: 0x05c6, role: "sentence-terminal" },
  { codePoint: 0x066a, role: "other-mark" },
  { codePoint: 0x066b, role: "separator" },
  { codePoint: 0x066c, role: "separator" },
  { codePoint: 0x0700, role: "sentence-terminal" },
  { codePoint: 0x0701, role: "sentence-terminal" },
  { codePoint: 0x0702, role: "sentence-terminal" },
  { codePoint: 0x0703, role: "separator" },
  { codePoint: 0x0704, role: "separator" },
  { codePoint: 0x0705, role: "interrogative" },
  { codePoint: 0x0706, role: "interrogative" },
  { codePoint: 0x07f8, role: "separator" },
  { codePoint: 0x07f9, role: "separator" },
  { codePoint: 0x0964, role: "sentence-terminal" },
  { codePoint: 0x0e4f, role: "other-mark" },
  { codePoint: 0x0e5a, role: "section-boundary" },
  { codePoint: 0x0e5b, role: "section-boundary" },
  { codePoint: 0x0f0d, role: "sentence-terminal" },
  { codePoint: 0x0f0e, role: "sentence-terminal" },
  { codePoint: 0x0f0f, role: "sentence-terminal" },
  { codePoint: 0x104a, role: "separator" },
  { codePoint: 0x104b, role: "sentence-terminal" },
  { codePoint: 0x1361, role: "separator" },
  { codePoint: 0x1362, role: "sentence-terminal" },
  { codePoint: 0x166e, role: "sentence-terminal" },
  { codePoint: 0x1802, role: "separator" },
  { codePoint: 0x1803, role: "sentence-terminal" },
  { codePoint: 0x1804, role: "separator" },
  { codePoint: 0x1805, role: "sentence-terminal" },
  { codePoint: 0x1c3b, role: "separator" },
  { codePoint: 0x1c3c, role: "separator" },
  { codePoint: 0x1c3d, role: "sentence-terminal" },
  { codePoint: 0x1c3e, role: "sentence-terminal" },
  { codePoint: 0x1c3f, role: "sentence-terminal" },
  { codePoint: 0x2010, role: "dash" },
  { codePoint: 0x2011, role: "dash" },
  { codePoint: 0x2012, role: "dash" },
  { codePoint: 0x2013, role: "dash" },
  { codePoint: 0x2014, role: "dash" },
  { codePoint: 0x2015, role: "dash" },
  { codePoint: 0x2025, role: "ellipsis" },
  { codePoint: 0x2026, role: "ellipsis" },
  { codePoint: 0x2030, role: "other-mark" },
  { codePoint: 0x2031, role: "other-mark" },
  { codePoint: 0x2032, role: "other-mark" },
  { codePoint: 0x2033, role: "other-mark" },
  { codePoint: 0x2034, role: "other-mark" },
  { codePoint: 0x2035, role: "other-mark" },
  { codePoint: 0x2036, role: "other-mark" },
  { codePoint: 0x2037, role: "other-mark" },
  { codePoint: 0x2044, role: "slash" },
  { codePoint: 0x2047, role: "interrogative" },
  { codePoint: 0x2048, role: "interrogative" },
  { codePoint: 0x2049, role: "interrogative" },
  { codePoint: 0x2215, role: "slash" },
  { codePoint: 0x22ef, role: "ellipsis" },
  { codePoint: 0x2e2e, role: "sentence-terminal" },
  { codePoint: 0x2e3a, role: "dash" },
  { codePoint: 0x2e3b, role: "dash" },
  { codePoint: 0x3001, role: "separator" },
  { codePoint: 0x3003, role: "quotation-ambiguous" },
  { codePoint: 0x3008, role: "bracket-open" },
  { codePoint: 0x3009, role: "bracket-close" },
  { codePoint: 0x300a, role: "quotation-open" },
  { codePoint: 0x300b, role: "quotation-close" },
  { codePoint: 0x300c, role: "quotation-open" },
  { codePoint: 0x300d, role: "quotation-close" },
  { codePoint: 0x300e, role: "quotation-open" },
  { codePoint: 0x300f, role: "quotation-close" },
  { codePoint: 0x3010, role: "bracket-open" },
  { codePoint: 0x3011, role: "bracket-close" },
  { codePoint: 0x3014, role: "bracket-open" },
  { codePoint: 0x3015, role: "bracket-close" },
  { codePoint: 0x3016, role: "bracket-open" },
  { codePoint: 0x3017, role: "bracket-close" },
  { codePoint: 0x3018, role: "bracket-open" },
  { codePoint: 0x3019, role: "bracket-close" },
  { codePoint: 0x301a, role: "bracket-open" },
  { codePoint: 0x301b, role: "bracket-close" },
  { codePoint: 0x301c, role: "dash" },
  { codePoint: 0x3030, role: "dash" },
  { codePoint: 0x30fb, role: "separator" },
  { codePoint: 0xfe10, role: "separator" },
  { codePoint: 0xfe11, role: "separator" },
  { codePoint: 0xfe12, role: "sentence-terminal" },
  { codePoint: 0xfe13, role: "separator" },
  { codePoint: 0xfe14, role: "separator" },
  { codePoint: 0xfe15, role: "sentence-terminal" },
  { codePoint: 0xfe16, role: "interrogative" },
  { codePoint: 0xfe17, role: "bracket-open" },
  { codePoint: 0xfe18, role: "bracket-close" },
  { codePoint: 0xfe19, role: "ellipsis" },
  { codePoint: 0xfe30, role: "sentence-terminal" },
  { codePoint: 0xfe31, role: "dash" },
  { codePoint: 0xfe32, role: "dash" },
  { codePoint: 0xfe33, role: "other-mark" },
  { codePoint: 0xfe34, role: "other-mark" },
  { codePoint: 0xfe35, role: "bracket-open" },
  { codePoint: 0xfe36, role: "bracket-close" },
  { codePoint: 0xfe37, role: "bracket-open" },
  { codePoint: 0xfe38, role: "bracket-close" },
  { codePoint: 0xfe39, role: "bracket-open" },
  { codePoint: 0xfe3a, role: "bracket-close" },
  { codePoint: 0xfe3b, role: "bracket-open" },
  { codePoint: 0xfe3c, role: "bracket-close" },
  { codePoint: 0xfe3d, role: "bracket-open" },
  { codePoint: 0xfe3e, role: "bracket-close" },
  { codePoint: 0xfe3f, role: "bracket-open" },
  { codePoint: 0xfe40, role: "bracket-close" },
  { codePoint: 0xfe41, role: "bracket-open" },
  { codePoint: 0xfe42, role: "bracket-close" },
  { codePoint: 0xfe43, role: "bracket-open" },
  { codePoint: 0xfe44, role: "bracket-close" },
  { codePoint: 0xfe50, role: "separator" },
  { codePoint: 0xfe51, role: "separator" },
  { codePoint: 0xfe52, role: "sentence-terminal" },
  { codePoint: 0xfe54, role: "separator" },
  { codePoint: 0xfe55, role: "separator" },
  { codePoint: 0xfe56, role: "interrogative" },
  { codePoint: 0xfe57, role: "sentence-terminal" },
  { codePoint: 0xfe58, role: "dash" },
  { codePoint: 0xfe59, role: "bracket-open" },
  { codePoint: 0xfe5a, role: "bracket-close" },
  { codePoint: 0xfe5b, role: "bracket-open" },
  { codePoint: 0xfe5c, role: "bracket-close" },
  { codePoint: 0xfe5d, role: "bracket-open" },
  { codePoint: 0xfe5e, role: "bracket-close" },
  { codePoint: 0xfe63, role: "dash" },
  { codePoint: 0xfe68, role: "slash" },
  { codePoint: 0xff01, role: "sentence-terminal" },
  { codePoint: 0xff02, role: "quotation-ambiguous" },
  { codePoint: 0xff07, role: "quotation-ambiguous" },
  { codePoint: 0xff08, role: "bracket-open" },
  { codePoint: 0xff09, role: "bracket-close" },
  { codePoint: 0xff0c, role: "separator" },
  { codePoint: 0xff0e, role: "sentence-terminal" },
  { codePoint: 0xff0f, role: "slash" },
  { codePoint: 0xff1a, role: "separator" },
  { codePoint: 0xff1b, role: "separator" },
  { codePoint: 0xff1f, role: "interrogative" },
  { codePoint: 0xff3b, role: "bracket-open" },
  { codePoint: 0xff3d, role: "bracket-close" },
  { codePoint: 0xff3f, role: "dash" },
  { codePoint: 0xff5b, role: "bracket-open" },
  { codePoint: 0xff5d, role: "bracket-close" },
  { codePoint: 0xff0d, role: "dash" },
  { codePoint: 0x0022, role: "quotation-ambiguous" },
  { codePoint: 0x0027, role: "quotation-ambiguous" },
  { codePoint: 0x00ab, role: "quotation-open" },
  { codePoint: 0x00bb, role: "quotation-close" },
  { codePoint: 0x2018, role: "quotation-open" },
  { codePoint: 0x2019, role: "quotation-close" },
  { codePoint: 0x201a, role: "quotation-open" },
  { codePoint: 0x201b, role: "quotation-ambiguous" },
  { codePoint: 0x201c, role: "quotation-open" },
  { codePoint: 0x201d, role: "quotation-close" },
  { codePoint: 0x201e, role: "quotation-open" },
  { codePoint: 0x201f, role: "quotation-ambiguous" },
  { codePoint: 0x2039, role: "quotation-open" },
  { codePoint: 0x203a, role: "quotation-close" },
  { codePoint: 0x2045, role: "bracket-open" },
  { codePoint: 0x2046, role: "bracket-close" },
  { codePoint: 0x2212, role: "dash" },
  { codePoint: 0x0028, role: "bracket-open" },
  { codePoint: 0x0029, role: "bracket-close" },
  { codePoint: 0x005b, role: "bracket-open" },
  { codePoint: 0x005d, role: "bracket-close" },
  { codePoint: 0x007b, role: "bracket-open" },
  { codePoint: 0x007d, role: "bracket-close" },
  { codePoint: 0x002f, role: "slash" }
]);

const RULE_BY_CODE_POINT: ReadonlyMap<number, SourcePunctuationRole> = new Map(
  PUNCTUATION_RULES.map(rule => [rule.codePoint, rule.role])
);

const ROLE_NAMES: readonly SourcePunctuationRole[] = Object.freeze([
  "sentence-terminal", "section-boundary", "interrogative", "separator", "quotation-open",
  "quotation-close", "quotation-ambiguous", "bracket-open", "bracket-close",
  "dash", "ellipsis", "slash", "other-mark"
]);

export const SOURCE_PUNCTUATION_OBSERVATIONS_VERSION = "0.1.1" as const;
export const DEFAULT_MAX_SOURCE_PUNCTUATION_TEXT_UNITS = 2_000_000;
export const MAX_SOURCE_PUNCTUATION_TEXT_UNITS = 2_000_000;
export const DEFAULT_MAX_SOURCE_PUNCTUATION_CODE_POINTS = 500_000;
export const MAX_SOURCE_PUNCTUATION_CODE_POINTS = 500_000;
export const DEFAULT_MAX_SOURCE_PUNCTUATION_MARKS = 100_000;
export const MAX_SOURCE_PUNCTUATION_MARKS = 250_000;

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
  try { descriptor = Object.getOwnPropertyDescriptor(record, key); }
  catch { throw new TypeError("La instantánea contiene propiedades inaccesibles."); }
  if (!descriptor || !Object.hasOwn(descriptor, "value")) {
    throw new TypeError("La instantánea contiene una propiedad ausente o ejecutable: " + key + ".");
  }
  return descriptor.value;
}

function readLimit(
  value: unknown,
  fallback: number,
  maximum: number,
  label: string
): number {
  if (value === undefined) return fallback;
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1 || value > maximum) {
    throw new RangeError(label + " debe estar entre 1 y " + maximum + ".");
  }
  return value;
}

function emptyRoleCounts(): Record<SourcePunctuationRole, number> {
  return {
    "sentence-terminal": 0,
    "section-boundary": 0,
    interrogative: 0,
    separator: 0,
    "quotation-open": 0,
    "quotation-close": 0,
    "quotation-ambiguous": 0,
    "bracket-open": 0,
    "bracket-close": 0,
    dash: 0,
    ellipsis: 0,
    slash: 0,
    "other-mark": 0
  };
}

function codePointLabel(codePoint: number): string {
  return "U+" + codePoint.toString(16).toUpperCase().padStart(4, "0");
}

/**
 * Observa signos tipográficos de una tabla finita del proyecto. No decide si
 * un signo es correcto, normativo, diálogo, énfasis ni estructura narrativa.
 */
export function observeNarrativePunctuation(
  snapshotValue: unknown,
  optionsValue: SourcePunctuationObservationOptions = {}
): SourcePunctuationObservationResult {
  if (!isPlainRecord(snapshotValue)) throw new TypeError("snapshot debe ser un objeto plano.");
  const projectId = readDataProperty(snapshotValue, "projectId");
  const documentId = readDataProperty(snapshotValue, "documentId");
  const revision = readDataProperty(snapshotValue, "revision");
  const language = readDataProperty(snapshotValue, "language");
  const text = readDataProperty(snapshotValue, "text");
  if (typeof projectId !== "string" || !projectId.trim() || projectId.length > 256 ||
      typeof documentId !== "string" || !documentId.trim() || documentId.length > 256) {
    throw new TypeError("projectId o documentId no es válido.");
  }
  if (typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 0) {
    throw new TypeError("revision debe ser un entero seguro no negativo.");
  }
  if (typeof language !== "string" ||
      !DOCUMENT_LANGUAGE_CODES.includes(language as NarrativePunctuationLanguageCode)) {
    throw new TypeError("language no pertenece al catálogo de 30 idiomas.");
  }
  if (typeof text !== "string" || text.length > MAX_SOURCE_PUNCTUATION_TEXT_UNITS) {
    throw new RangeError("text debe ser una cadena de hasta 2.000.000 unidades UTF-16.");
  }
  if (!isPlainRecord(optionsValue)) throw new TypeError("options debe ser un objeto plano.");
  const optionKeys = Reflect.ownKeys(optionsValue);
  if (optionKeys.some(key => typeof key !== "string" ||
      !["maxTextUnits", "maxCodePoints", "maxMarks"].includes(key))) {
    throw new TypeError("options contiene una clave no admitida.");
  }
  for (const key of optionKeys as string[]) {
    const descriptor = Object.getOwnPropertyDescriptor(optionsValue, key);
    if (!descriptor || !Object.hasOwn(descriptor, "value")) {
      throw new TypeError("options no admite getters ni setters.");
    }
  }
  const options = optionsValue as Record<string, unknown>;
  const maxTextUnits = readLimit(
    options.maxTextUnits, DEFAULT_MAX_SOURCE_PUNCTUATION_TEXT_UNITS,
    MAX_SOURCE_PUNCTUATION_TEXT_UNITS, "maxTextUnits"
  );
  const maxCodePoints = readLimit(
    options.maxCodePoints, DEFAULT_MAX_SOURCE_PUNCTUATION_CODE_POINTS,
    MAX_SOURCE_PUNCTUATION_CODE_POINTS, "maxCodePoints"
  );
  const maxMarks = readLimit(
    options.maxMarks, DEFAULT_MAX_SOURCE_PUNCTUATION_MARKS,
    MAX_SOURCE_PUNCTUATION_MARKS, "maxMarks"
  );

  let textLimit = Math.min(text.length, maxTextUnits);
  if (textLimit > 0 && textLimit < text.length) {
    const before = text.charCodeAt(textLimit - 1);
    const after = text.charCodeAt(textLimit);
    if (before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff) {
      textLimit -= 1;
    }
  }

  const marks: SourcePunctuationMark[] = [];
  const countsByRole = emptyRoleCounts();
  const countsByCodePoint: Record<string, number> = Object.create(null) as Record<string, number>;
  let offset = 0;
  let processedCodePointCount = 0;
  let malformedSurrogateCount = 0;

  while (offset < textLimit) {
    if (processedCodePointCount >= maxCodePoints) break;
    const codePoint = text.codePointAt(offset);
    if (codePoint === undefined) break;
    const width = codePoint > 0xffff ? 2 : 1;
    const role = RULE_BY_CODE_POINT.get(codePoint);
    if (role !== undefined && marks.length >= maxMarks) break;

    if (codePoint >= 0xd800 && codePoint <= 0xdfff) {
      malformedSurrogateCount += 1;
    }
    if (role !== undefined) {
      const end = offset + width;
      marks.push(Object.freeze({
        start: offset,
        end,
        surface: text.slice(offset, end),
        codePoint,
        role
      }));
      countsByRole[role] += 1;
      const label = codePointLabel(codePoint);
      countsByCodePoint[label] = (countsByCodePoint[label] ?? 0) + 1;
    }
    offset += width;
    processedCodePointCount += 1;
  }

  const partial = offset < text.length;
  const unprocessedRange = partial
    ? Object.freeze({ start: offset, end: text.length })
    : null;
  const sortedCodePointCounts = Object.fromEntries(
    Object.entries(countsByCodePoint).sort((left, right) => {
      const a = Number.parseInt(left[0].slice(2), 16);
      const b = Number.parseInt(right[0].slice(2), 16);
      return a - b;
    })
  );
  const warnings = [
    "El inventario de signos es una tabla interna explícita y parcial; no representa toda la categoría Unicode de puntuación.",
    "Las funciones de los signos son clases tipográficas candidatas; no acreditan normas editoriales, significado, diálogo ni estructura narrativa.",
    "Los fragmentos y offsets conservan el texto UTF-16 original; no se normaliza ni se corrige la puntuación."
  ];
  if (malformedSurrogateCount > 0) {
    warnings.push("Se preservaron unidades sustitutas UTF-16 aisladas y se contabilizaron como mal formadas.");
  }
  return Object.freeze({
    extractor: "narrative-intelligence/source-punctuation-observations",
    version: SOURCE_PUNCTUATION_OBSERVATIONS_VERSION,
    algorithm: "project-explicit-punctuation-map-2026-12",
    projectId,
    documentId,
    revision,
    declaredLanguage: language as NarrativePunctuationLanguageCode,
    status: partial ? "partial" : "complete",
    processedTextUnits: offset,
    processedCodePointCount,
    malformedSurrogateCount,
    marks: Object.freeze(marks),
    markCount: marks.length,
    uniqueMarkCount: Object.keys(sortedCodePointCounts).length,
    countsByRole: Object.freeze({ ...countsByRole }),
    countsByCodePoint: Object.freeze(sortedCodePointCounts),
    unprocessedRange,
    warnings: Object.freeze(warnings),
    omissions: Object.freeze(partial
      ? ["El texto posterior al offset UTF-16 " + String(offset) + " no se procesó por un presupuesto; consulte unprocessedRange."]
      : [])
  });
}
