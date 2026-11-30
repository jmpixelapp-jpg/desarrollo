/**
 * Locale-aware segmentation of canonical text. Language is supplied by the caller,
 * never detected here. All output ranges are absolute UTF-16 source offsets.
 */
import { resolveLanguageTag } from "./language-catalog.js";
import { auditGraphemeBoundaries } from "./unicode-grapheme-audit.js";

export const LANGUAGE_SEGMENTATION_SCHEMA_VERSION = "1.0.0" as const;
export const LANGUAGE_SEGMENTATION_ENGINE_VERSION = "0.1.0" as const;
export const DEFAULT_LANGUAGE_SEGMENTATION_TEXT_UNITS = 256 * 1024;
export const MAX_LANGUAGE_SEGMENTATION_TEXT_UNITS = 1024 * 1024;
export const DEFAULT_LANGUAGE_SEGMENTATION_SEGMENTS = 50_000;
export const MAX_LANGUAGE_SEGMENTATION_SEGMENTS = 100_000;
export const DEFAULT_LANGUAGE_SEGMENTATION_SCOPES = 64;
export const MAX_LANGUAGE_SEGMENTATION_SCOPES = 512;

export type LanguageSegmentationGranularity = "grapheme" | "word" | "sentence";
export type LanguageSegmentKind = "grapheme" | "word" | "number" | "whitespace" | "punctuation" | "symbol" | "other" | "sentence";
export interface LanguageSegmentationSpan { readonly startUtf16: number; readonly endUtf16: number; readonly languageTag: string }
export interface LanguageSegmentationLimits { readonly maxTextUnits?: number; readonly maxSegments?: number; readonly maxScopes?: number }
export interface LanguageSegmentationInput {
  readonly projectId: string; readonly documentId: string; readonly revision: number; readonly blockId: string;
  readonly startUtf16: number; readonly documentTextLengthUtf16?: number; readonly text: string;
  readonly granularity: LanguageSegmentationGranularity; readonly languageTag?: string;
  readonly languageSpans?: readonly LanguageSegmentationSpan[]; readonly limits?: LanguageSegmentationLimits;
}
export interface LanguageSegmentationPiece {
  readonly index: number; readonly startUtf16: number; readonly endUtf16: number; readonly text: string;
  readonly kind: LanguageSegmentKind; readonly languageTag: string; readonly isWordLike?: boolean;
}
export interface LanguageSegmentationLocale {
  readonly requestedTag: string; readonly resolvedTag: string; readonly resolution: "exact" | "runtime-fallback";
}
export interface LanguageSegmentationOmission { readonly startUtf16: number; readonly endUtf16: number; readonly reason: "segment-budget-exceeded" }
export interface LanguageSegmentationComplete {
  readonly schemaVersion: typeof LANGUAGE_SEGMENTATION_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_SEGMENTATION_ENGINE_VERSION;
  readonly status: "complete" | "partial";
  readonly source: {
    readonly projectId: string; readonly documentId: string; readonly revision: number; readonly blockId: string;
    readonly startUtf16: number; readonly endUtf16: number; readonly textLengthUtf16: number;
    readonly documentTextLengthUtf16?: number;
  };
  readonly granularity: LanguageSegmentationGranularity; readonly languageTag: string;
  readonly languageScope: "language-neutral" | "single-locale" | "multiple-locales";
  readonly segmenter: "ECMAScript Intl.Segmenter";
  readonly locales: readonly LanguageSegmentationLocale[]; readonly segments: readonly LanguageSegmentationPiece[];
  readonly omissions: readonly LanguageSegmentationOmission[]; readonly nextStartUtf16: number | null;
  readonly warnings: readonly string[]; readonly limitations: readonly string[];
}
export interface LanguageSegmentationFailure {
  readonly schemaVersion: typeof LANGUAGE_SEGMENTATION_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_SEGMENTATION_ENGINE_VERSION;
  readonly status: "rejected" | "unavailable"; readonly source: null;
  readonly granularity: LanguageSegmentationGranularity | null; readonly languageTag: string;
  readonly segments: readonly [];
  readonly error: { readonly code: string; readonly message: string; readonly offsetUtf16?: number };
}
export type LanguageSegmentationResult = LanguageSegmentationComplete | LanguageSegmentationFailure;

type Obj = Record<string, unknown>;
interface Scope { readonly startUtf16: number; readonly endUtf16: number; readonly localStart: number; readonly localEnd: number; readonly languageTag: string }
interface Parsed {
  readonly projectId: string; readonly documentId: string; readonly revision: number; readonly blockId: string;
  readonly startUtf16: number; readonly endUtf16: number; readonly documentTextLengthUtf16?: number;
  readonly text: string; readonly granularity: LanguageSegmentationGranularity; readonly languageTag: string;
  readonly scopes: readonly Scope[]; readonly maxSegments: number;
}
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const isInt = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v);
const validId = (v: unknown, max = 512): v is string => typeof v === "string" && v.trim().length > 0 && v.length <= max;
const onlyKeys = (v: Obj, allowed: readonly string[]): boolean => Object.keys(v).every((key) => allowed.includes(key));
const LIMITATIONS = Object.freeze([
  "La segmentación depende de ICU/CLDR y de la versión del runtime anfitrión; puede variar entre dispositivos.",
  "Intl.Segmenter no realiza análisis morfológico, sintáctico, de cláusulas ni de diálogo.",
  "El locale lo declara el llamador; este módulo no detecta idiomas ni variantes.",
  "Segmentar no demuestra calidad lingüística validada ni cobertura operativa."
]);

function fail(status: "rejected" | "unavailable", code: string, message: string,
  granularity: LanguageSegmentationGranularity | null = null, languageTag = "und", offsetUtf16?: number
): LanguageSegmentationFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_SEGMENTATION_SCHEMA_VERSION, engineVersion: LANGUAGE_SEGMENTATION_ENGINE_VERSION,
    status, source: null, granularity, languageTag, segments: Object.freeze([]) as readonly [],
    error: Object.freeze({ code, message, ...(offsetUtf16 === undefined ? {} : { offsetUtf16 }) })
  });
}
function invalidUtf16(text: string): number | null {
  for (let i = 0; i < text.length; i++) {
    const u = text.charCodeAt(i);
    if (u >= 0xd800 && u <= 0xdbff) { const n = text.charCodeAt(i + 1); if (!(n >= 0xdc00 && n <= 0xdfff)) return i; i++; }
    else if (u >= 0xdc00 && u <= 0xdfff) return i;
  }
  return null;
}
function resolveLocale(value: unknown): string | LanguageSegmentationFailure {
  const resolution = resolveLanguageTag(value);
  if (resolution.status === "catalogued") return resolution.canonicalTag;

  let message: string;
  switch (resolution.status) {
    case "undetermined":
    case "multiple-languages":
      message = "La granularidad word/sentence requiere un locale catalogado y explícito.";
      break;
    case "private-use-only":
      message = "Una etiqueta exclusivamente privada no identifica un locale catalogado.";
      break;
    case "unsupported-grandfathered-tag":
      message = "La etiqueta grandfathered requiere un mapeo explícito del proyecto antes de segmentar.";
      break;
    case "unsupported-language":
    case "unsupported-variant":
    case "unsupported-tag-shape":
    case "rejected":
      message = resolution.error.message;
      break;
  }

  return fail("rejected", "unsupported-language-tag", message,
    null, typeof value === "string" ? value : "und");
}
function parseInput(value: unknown): Parsed | LanguageSegmentationFailure {
  if (!isObj(value) || !onlyKeys(value, [
    "projectId", "documentId", "revision", "blockId", "startUtf16", "documentTextLengthUtf16",
    "text", "granularity", "languageTag", "languageSpans", "limits"
  ])) return fail("rejected", "invalid-input", "La entrada contiene campos ausentes o no admitidos.");
  const { projectId, documentId, revision, blockId, startUtf16, text, granularity } = value;
  if (!validId(projectId) || !validId(documentId) || !validId(blockId, 2_048) ||
      !isInt(revision) || revision < 0 || !isInt(startUtf16) || startUtf16 < 0 ||
      typeof text !== "string" ||
      (granularity !== "grapheme" && granularity !== "word" && granularity !== "sentence")) {
    return fail("rejected", "invalid-source-or-granularity", "Proyecto, documento, revisión, bloque, offset, texto o granularidad inválidos.");
  }
  const endUtf16 = startUtf16 + text.length;
  if (!Number.isSafeInteger(endUtf16)) return fail("rejected", "source-range-overflow", "El rango UTF-16 excede el entero seguro.", granularity);
  const docLength = value.documentTextLengthUtf16;
  if (docLength !== undefined && (!isInt(docLength) || docLength < endUtf16)) {
    return fail("rejected", "invalid-document-text-length", "La longitud total del documento no cubre el rango del bloque.", granularity);
  }
  if (value.limits !== undefined && !isObj(value.limits)) return fail("rejected", "invalid-limits", "limits debe ser un objeto.", granularity);
  const limits = isObj(value.limits) ? value.limits : {};
  if (!onlyKeys(limits, ["maxTextUnits", "maxSegments", "maxScopes"])) return fail("rejected", "invalid-limits", "limits contiene opciones no admitidas.", granularity);
  const maxText = limits.maxTextUnits ?? DEFAULT_LANGUAGE_SEGMENTATION_TEXT_UNITS;
  const maxSegments = limits.maxSegments ?? DEFAULT_LANGUAGE_SEGMENTATION_SEGMENTS;
  const maxScopes = limits.maxScopes ?? DEFAULT_LANGUAGE_SEGMENTATION_SCOPES;
  if (!isInt(maxText) || maxText < 1 || maxText > MAX_LANGUAGE_SEGMENTATION_TEXT_UNITS || text.length > maxText ||
      !isInt(maxSegments) || maxSegments < 1 || maxSegments > MAX_LANGUAGE_SEGMENTATION_SEGMENTS ||
      !isInt(maxScopes) || maxScopes < 1 || maxScopes > MAX_LANGUAGE_SEGMENTATION_SCOPES) {
    return fail("rejected", "invalid-limits", "Los límites deben ser enteros positivos dentro de los máximos.", granularity);
  }
  const ill = invalidUtf16(text);
  if (ill !== null) return fail("rejected", "ill-formed-utf16", "El texto contiene una unidad sustituta aislada.", granularity, "und", startUtf16 + ill);

  const hasTag = value.languageTag !== undefined;
  const hasSpans = value.languageSpans !== undefined;
  let languageTag = "und";
  const scopes: Scope[] = [];
  if (hasSpans) {
    if (!Array.isArray(value.languageSpans) || value.languageSpans.length === 0 || value.languageSpans.length > maxScopes) {
      return fail("rejected", "invalid-language-spans", "languageSpans debe ser una lista no vacía dentro del límite.", granularity);
    }
    if (hasTag && value.languageTag !== "mul") return fail("rejected", "conflicting-language-scope", "Con franjas, languageTag solo puede ser mul.", granularity);
    let expected = startUtf16;
    const tags = new Set<string>();
    for (const raw of value.languageSpans as readonly unknown[]) {
      if (!isObj(raw) || !onlyKeys(raw, ["startUtf16", "endUtf16", "languageTag"]) ||
          !isInt(raw.startUtf16) || !isInt(raw.endUtf16) || raw.startUtf16 !== expected ||
          raw.endUtf16 <= raw.startUtf16 || raw.endUtf16 > endUtf16) {
        return fail("rejected", "invalid-language-span-range", "Las franjas deben ser contiguas, ordenadas y no solaparse.", granularity, "mul", expected);
      }
      const tag = resolveLocale(raw.languageTag);
      if (typeof tag !== "string") return tag;
      tags.add(tag);
      scopes.push(Object.freeze({ startUtf16: raw.startUtf16, endUtf16: raw.endUtf16,
        localStart: raw.startUtf16 - startUtf16, localEnd: raw.endUtf16 - startUtf16, languageTag: tag }));
      expected = raw.endUtf16;
    }
    if (expected !== endUtf16) return fail("rejected", "incomplete-language-span-coverage", "Las franjas deben cubrir el bloque completo.", granularity, "mul", expected);
    if (hasTag && value.languageTag === "mul" && tags.size < 2) return fail("rejected", "declared-mixed-language-without-mix", "mul requiere al menos dos locales distintos.", granularity, "mul");
    languageTag = tags.size > 1 ? "mul" : [...tags][0] ?? "und";
  } else if (hasTag) {
    const r = resolveLanguageTag(value.languageTag);
    if (r.status === "catalogued") {
      languageTag = r.canonicalTag;
      scopes.push(Object.freeze({ startUtf16, endUtf16, localStart: 0, localEnd: text.length, languageTag }));
    } else if (granularity === "grapheme" && (r.status === "undetermined" || r.status === "multiple-languages")) {
      languageTag = r.canonicalTag;
      scopes.push(Object.freeze({ startUtf16, endUtf16, localStart: 0, localEnd: text.length, languageTag }));
    } else {
      const locale = resolveLocale(value.languageTag);
      if (typeof locale !== "string") {
        return fail(
          locale.status,
          locale.error.code,
          locale.error.message,
          granularity,
          typeof value.languageTag === "string" ? value.languageTag : "und"
        );
      }
      languageTag = locale;
      scopes.push(Object.freeze({
        startUtf16,
        endUtf16,
        localStart: 0,
        localEnd: text.length,
        languageTag
      }));
    }
  } else if (granularity === "grapheme") {
    scopes.push(Object.freeze({ startUtf16, endUtf16, localStart: 0, localEnd: text.length, languageTag: "und" }));
  } else return fail("rejected", "language-scope-required", "Word/sentence requiere languageTag catalogado o languageSpans explícitos.", granularity);

  if (granularity !== "grapheme" && scopes.some((s) => s.languageTag === "und" || s.languageTag === "mul")) {
    return fail("rejected", "locale-must-be-explicit", "Cada franja word/sentence necesita locale catalogado.", granularity, languageTag);
  }
  return {
    projectId, documentId, revision, blockId, startUtf16, endUtf16,
    ...(docLength === undefined ? {} : { documentTextLengthUtf16: docLength }),
    text, granularity, languageTag, scopes: Object.freeze(scopes), maxSegments
  };
}
function kindOf(text: string, wordLike: boolean | undefined, granularity: LanguageSegmentationGranularity): LanguageSegmentKind {
  if (granularity === "grapheme") return "grapheme";
  if (granularity === "sentence") return "sentence";
  if (wordLike === true) {
    if (/\p{Letter}|\p{Mark}/u.test(text)) return "word";
    if (/\p{Number}/u.test(text)) return "number";
    return "other";
  }
  if (/^\p{White_Space}+$/u.test(text)) return "whitespace";
  if (/^\p{Punctuation}+$/u.test(text)) return "punctuation";
  if (/^\p{Symbol}+$/u.test(text)) return "symbol";
  return "other";
}

/** Segmenta un bloque canónico sin modificar su contenido ni sus offsets. */
export function segmentLanguageText(input: unknown): LanguageSegmentationResult {
  const parsed = parseInput(input);
  if ("status" in parsed) return parsed;
  const audit = auditGraphemeBoundaries({
    projectId: parsed.projectId, documentId: parsed.documentId, revision: parsed.revision, text: parsed.text
  });
  if (audit.status !== "complete") return fail("unavailable", "grapheme-boundary-audit-unavailable", "No se pudieron validar los límites de grafema.", parsed.granularity, parsed.languageTag);
  const boundaries = new Set(audit.boundariesUtf16);
  for (const scope of parsed.scopes) {
    if (!boundaries.has(scope.localStart) || !boundaries.has(scope.localEnd)) {
      return fail("rejected", "language-span-splits-grapheme", "Una franja corta un grafema, marca combinante o secuencia emoji.",
        parsed.granularity, parsed.languageTag, !boundaries.has(scope.localStart) ? scope.startUtf16 : scope.endUtf16);
    }
  }
  if (typeof Intl.Segmenter !== "function") return fail("unavailable", "intl-segmenter-unavailable", "El runtime no proporciona Intl.Segmenter.", parsed.granularity, parsed.languageTag);

  const pieces: LanguageSegmentationPiece[] = [];
  const localeMap = new Map<string, LanguageSegmentationLocale>();
  const warnings = [
    "El locale fue declarado por el llamador; este módulo no detecta idioma.",
    "Intl.Segmenter depende de ICU/CLDR y de la versión del runtime anfitrión."
  ];
  const omissions: LanguageSegmentationOmission[] = [];
  let partial = false;
  let nextStartUtf16: number | null = null;
  let stop = false;

  for (const scope of parsed.scopes) {
    const slice = parsed.text.slice(scope.localStart, scope.localEnd);
    if (parsed.granularity !== "grapheme" &&
        Intl.Segmenter.supportedLocalesOf([scope.languageTag], { localeMatcher: "lookup" }).length === 0) {
      return fail("unavailable", "locale-not-supported-by-runtime", "El runtime no soporta el locale; no se aplicará sustitución silenciosa.", parsed.granularity, scope.languageTag);
    }
    let segmenter: Intl.Segmenter;
    try {
      segmenter = new Intl.Segmenter(parsed.granularity === "grapheme" ? "und" : scope.languageTag, { granularity: parsed.granularity });
    } catch {
      return fail("unavailable", "segmenter-construction-failed", "No se pudo crear Intl.Segmenter para el locale y granularidad.", parsed.granularity, scope.languageTag);
    }
    const resolvedTag = parsed.granularity === "grapheme" ? "und" : segmenter.resolvedOptions().locale;
    const resolution = parsed.granularity === "grapheme" || resolvedTag.toLowerCase() === scope.languageTag.toLowerCase() ? "exact" : "runtime-fallback";
    if (parsed.granularity !== "grapheme") {
      localeMap.set(scope.languageTag, Object.freeze({ requestedTag: scope.languageTag, resolvedTag, resolution }));
      if (resolution === "runtime-fallback") {
        partial = true;
        warnings.push("El runtime resolvió " + scope.languageTag + " como " + resolvedTag + "; no garantiza la variante solicitada.");
      }
    }
    let expected = 0;
    try {
      for (const part of segmenter.segment(slice)) {
        if (part.index !== expected || part.segment.length === 0) return fail("unavailable", "non-contiguous-segmentation", "El runtime devolvió rangos vacíos o no contiguos.", parsed.granularity, scope.languageTag);
        const absoluteStart = scope.startUtf16 + part.index;
        const absoluteEnd = absoluteStart + part.segment.length;
        if (pieces.length >= parsed.maxSegments) {
          omissions.push(Object.freeze({ startUtf16: absoluteStart, endUtf16: parsed.endUtf16, reason: "segment-budget-exceeded" }));
          nextStartUtf16 = absoluteStart;
          partial = true;
          stop = true;
          break;
        }
        const wordLike = parsed.granularity === "word" ? part.isWordLike : undefined;
        pieces.push(Object.freeze({
          index: pieces.length, startUtf16: absoluteStart, endUtf16: absoluteEnd, text: part.segment,
          kind: kindOf(part.segment, wordLike, parsed.granularity), languageTag: scope.languageTag,
          ...(wordLike === undefined ? {} : { isWordLike: wordLike })
        }));
        expected = part.index + part.segment.length;
      }
    } catch {
      return fail("unavailable", "segmentation-runtime-failed", "El runtime falló al recorrer el texto.", parsed.granularity, scope.languageTag);
    }
    if (stop) break;
    if (expected !== slice.length) return fail("unavailable", "incomplete-segmentation", "El runtime no cubrió toda la franja.", parsed.granularity, scope.languageTag);
  }
  const uniqueTags = new Set(parsed.scopes.map((s) => s.languageTag));
  const languageScope = uniqueTags.size > 1 ? "multiple-locales" :
    parsed.granularity === "grapheme" && parsed.languageTag === "und" ? "language-neutral" : "single-locale";
  return Object.freeze({
    schemaVersion: LANGUAGE_SEGMENTATION_SCHEMA_VERSION,
    engineVersion: LANGUAGE_SEGMENTATION_ENGINE_VERSION,
    status: partial ? "partial" : "complete",
    source: Object.freeze({
      projectId: parsed.projectId, documentId: parsed.documentId, revision: parsed.revision, blockId: parsed.blockId,
      startUtf16: parsed.startUtf16, endUtf16: parsed.endUtf16, textLengthUtf16: parsed.text.length,
      ...(parsed.documentTextLengthUtf16 === undefined ? {} : { documentTextLengthUtf16: parsed.documentTextLengthUtf16 })
    }),
    granularity: parsed.granularity, languageTag: parsed.languageTag, languageScope,
    segmenter: "ECMAScript Intl.Segmenter",
    locales: Object.freeze([...localeMap.values()]), segments: Object.freeze(pieces),
    omissions: Object.freeze(omissions), nextStartUtf16,
    warnings: Object.freeze(warnings), limitations: LIMITATIONS
  });
}
