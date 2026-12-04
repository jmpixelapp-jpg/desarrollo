import { normalizeUnicodeCanonical } from "./unicode-canonical-normalization.js";
/**
 * Locale-aware segmentation of canonical text. Language is supplied by the caller,
 * never detected here. All output ranges are absolute UTF-16 source offsets.
 */
import { LANGUAGE_CATALOG, resolveLanguageTag } from "./language-catalog.js";
import { auditGraphemeBoundaries } from "./unicode-grapheme-audit.js";
import { segmentExtendedGraphemes } from "./unicode-grapheme-segmentation.js";
import { foldUnicodeCase } from "./unicode-case-fold.js";
import { isUnicodeDecimalDigitSequence } from "./unicode-decimal-digit.js";
import { isUnicodeCurrencySymbolSequence, isUnicodeLetterMarkCluster, isUnicodeLetterMarkCodePoint, isUnicodeLetterMarkSequence, isUnicodePunctuationSequence, isUnicodeSymbolSequence, isUnicodeWhiteSpaceSequence, isUnicodeClosingPunctuationCodePoint } from "./unicode-text-properties.js";
import type { LanguageLexiconJsonlEntry } from "./language-lexicon-jsonl.js";
import {
  analyzeLanguagePunctuation,
  LANGUAGE_PUNCTUATION_POLICIES,
  LANGUAGE_PUNCTUATION_VARIANT_POLICIES,
  MAX_LANGUAGE_PUNCTUATION_TEXT_UNITS,
  SENTENCE_BOUNDARY_QUOTE_CLOSERS
} from "./language-punctuation-policy.js";

export const LANGUAGE_SEGMENTATION_SCHEMA_VERSION = "1.1.0" as const;
export const LANGUAGE_SEGMENTATION_ENGINE_VERSION = "0.4.12" as const;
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
  /** Optional first-party lexicon; every entry must have two native-speaker approvals and provenance. */
  readonly approvedLexiconEntries?: readonly LanguageLexiconJsonlEntry[];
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
  readonly segmenter: "project-owned";
  readonly locales: readonly LanguageSegmentationLocale[]; readonly segments: readonly LanguageSegmentationPiece[];
  readonly omissions: readonly LanguageSegmentationOmission[]; readonly nextStartUtf16: number | null;
  readonly lexicalCoverage: LanguageLexicalCoverage;
  readonly warnings: readonly string[]; readonly limitations: readonly string[];
}
export type LanguageLexicalCoverageStrategy =
  | "orthographic-candidate"
  | "approved-first-party-lexicon"
  | "no-approved-lexicon";
export type LanguageLexicalCoverageStatus =
  | "not-applicable"
  | "no-lexical-content"
  | "candidate-only"
  | "covered"
  | "partial"
  | "unclassified"
  | "mixed";
export interface LanguageLexicalCoverageLocale {
  readonly languageTag: string;
  readonly strategy: LanguageLexicalCoverageStrategy;
  readonly status: Exclude<LanguageLexicalCoverageStatus, "not-applicable" | "mixed">;
  readonly wordCandidateCount: number;
  readonly unclassifiedLexicalRunCount: number;
  readonly approvedLexiconEntryCount: number;
}
export interface LanguageLexicalCoverage {
  readonly strategy: LanguageLexicalCoverageStrategy | "mixed" | "not-applicable";
  readonly status: LanguageLexicalCoverageStatus;
  readonly wordCandidateCount: number;
  readonly unclassifiedLexicalRunCount: number;
  readonly approvedLexiconEntryCount: number;
  readonly byLocale: readonly LanguageLexicalCoverageLocale[];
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
  readonly approvedLexiconEntries?: readonly LanguageLexiconJsonlEntry[];
  readonly approvedLexiconVariants?: ReadonlySet<string>;
}
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const isInt = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v);
const validId = (v: unknown, max = 512): v is string => typeof v === "string" && v.trim().length > 0 && v.length <= max;
const onlyKeys = (v: Obj, allowed: readonly string[]): boolean => Object.keys(v).every((key) => allowed.includes(key));
const LIMITATIONS = Object.freeze([
  "Las fronteras de grafema usan UAX #29 propio con tablas Unicode 18.0.0. Para palabras zh, ja y th y para palabras léxicas vietnamitas se exige un léxico propio íntegramente aprobado; sin él, el motor conserva las secuencias como other y devuelve partial, sin delegar en ICU/CLDR ni inventar límites léxicos.",
  "El léxico propio usa coincidencia máxima de entradas revisadas; para vietnamita admite términos multisilábicos con espacios internos. Las secuencias no cubiertas se conservan como other, sin inventar fronteras léxicas.",
  "En vietnamita, los espacios delimitan sílabas ortográficas y no garantizan palabras léxicas compuestas. Sin un léxico aprobado el motor se abstiene y devuelve partial; con él, reconoce únicamente términos revisados. No realiza análisis morfológico, lematización ni separación general de clíticos/compuestos.",
  "Las oraciones usan candidatos internos de puntuación; las políticas son candidatas y requieren revisión competente por idioma y variante.",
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

const MAX_APPROVED_LEXICON_SEGMENTER_ENTRIES = 50_000;
const APPROVED_LEXICON_VALIDATION_CACHE = new WeakMap<object, Map<string, readonly LanguageLexiconJsonlEntry[]>>();
const IMMUTABLE_LEXICON_INPUTS = new WeakSet<object>();
const APPROVED_LEXICON_VARIANTS_CACHE = new WeakMap<readonly LanguageLexiconJsonlEntry[], ReadonlySet<string>>();
const APPROVED_LEXICON_AUTHORS = new Set([
  "assistant-generated-original-draft",
  "project-original-ai-assisted-draft",
  "project-original-human-authored",
  "project-commissioned-human-authored"
]);
const APPROVED_LEXICON_CONNECTORS = new Set(["-", "'", "’", "ʼ", "\u200c", "\u2010", "\u2011", "\u2012", "\u2013", "\u2014", "\u2015"]);
const APPROVED_LEXICON_WORD_BASES = new Set(LANGUAGE_CATALOG.map(entry => entry.tag));
const APPROVED_LEXICON_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u;

function validLexiconLabel(value: unknown, maximum: number): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= maximum &&
    value.trim() === value && invalidUtf16(value) === null &&
    !/[\u0000-\u001f\u007f]/u.test(value);
}
function consumeApprovedLetterMarkRun(value: string, start: number): number {
  let cursor = start;
  while (cursor < value.length) {
    const point = value.codePointAt(cursor);
    if (point === undefined || !isUnicodeLetterMarkCodePoint(point)) break;
    cursor += point > 0xffff ? 2 : 1;
  }
  return cursor;
}
function isApprovedLexiconLemma(value: string, baseLanguage: unknown): boolean {
  if (baseLanguage === "vi" && value.includes(" ")) {
    const parts = value.split(" ");
    return parts.length >= 2 && parts.every(isUnicodeLetterMarkSequence);
  }
  let cursor = consumeApprovedLetterMarkRun(value, 0);
  if (cursor === 0) return false;
  while (cursor < value.length) {
    const point = value.codePointAt(cursor);
    if (point === undefined) return false;
    const connector = String.fromCodePoint(point);
    if (!APPROVED_LEXICON_CONNECTORS.has(connector)) return false;
    cursor += connector.length;
    const next = consumeApprovedLetterMarkRun(value, cursor);
    if (next === cursor) return false;
    cursor = next;
  }
  return true;
}

/**
 * Unicode 18 full case folding for lexical keys, with the official Turkic
 * overrides for Turkish. Only matching keys are folded; source spelling,
 * grapheme boundaries and UTF-16 offsets remain attached to the original text.
 */
function normalizeApprovedLexiconMatch(value: string, baseLanguage: string): string {
  return foldUnicodeCase(value, baseLanguage === "tr" ? "turkic" : "default");
}

/**
 * Runtime word splitting only accepts lexical rows with a complete native-review
 * receipt. Draft rows remain useful for authoring, but can never drive production
 * segmentation.
 */
function isDeeplyFrozenLexiconInput(value: readonly unknown[]): boolean {
  if (IMMUTABLE_LEXICON_INPUTS.has(value as object)) return true;
  const deeplyFrozen = Object.isFrozen(value) && value.every(raw =>
    isObj(raw) && Object.isFrozen(raw) &&
    (raw.reviewerReferences === undefined ||
      (Array.isArray(raw.reviewerReferences) && Object.isFrozen(raw.reviewerReferences)))
  );
  if (deeplyFrozen) IMMUTABLE_LEXICON_INPUTS.add(value as object);
  return deeplyFrozen;
}

function parseApprovedLexiconEntries(
  value: unknown,
  scopes: readonly Scope[],
  granularity: LanguageSegmentationGranularity
): readonly LanguageLexiconJsonlEntry[] | LanguageSegmentationFailure | undefined {
  if (value === undefined) return undefined;
  if (granularity !== "word") {
    return fail("rejected", "approved-lexicon-requires-word-granularity",
      "approvedLexiconEntries solo se admite para granularidad word.", granularity);
  }
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_APPROVED_LEXICON_SEGMENTER_ENTRIES) {
    return fail("rejected", "invalid-approved-lexicon",
      "El léxico debe ser una lista no vacía dentro del máximo de entradas.", granularity);
  }

  const scopeKey = [...new Set(scopes.map(scope => scope.languageTag))].sort().join("\u0000");
  const canReuseCachedValidation = isDeeplyFrozenLexiconInput(value as readonly unknown[]);
  if (canReuseCachedValidation) {
    const cached = APPROVED_LEXICON_VALIDATION_CACHE.get(value as object)?.get(scopeKey);
    if (cached !== undefined) return cached;
  }

  const scopeBases = new Map<string, string>();
  for (const scope of scopes) {
    const resolution = resolveLanguageTag(scope.languageTag);
    if (resolution.status === "catalogued") scopeBases.set(scope.languageTag, resolution.baseLanguage);
  }

  const allowedFields = [
    "schemaVersion", "entryId", "conceptId", "languageTag", "variantTag", "lemma",
    "partOfSpeech", "glossEs", "definitionEs", "semanticScopeEs", "authorship",
    "sourcePolicy", "reviewStatus", "reviewerReferences", "reviewEvidenceReference", "reviewedAt"
  ] as const;
  const entryIds = new Set<string>();
  const concepts = new Set<string>();
  const lemmas = new Set<string>();
  const entries: LanguageLexiconJsonlEntry[] = [];

  for (const raw of value as readonly unknown[]) {
    if (!isObj(raw) || !onlyKeys(raw, allowedFields) ||
        raw.schemaVersion !== "1.0.0" ||
        !validLexiconLabel(raw.entryId, 128) || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u.test(raw.entryId) ||
        !validLexiconLabel(raw.conceptId, 64) || !/^[A-Z][A-Z0-9_]{0,63}$/u.test(raw.conceptId) ||
        !validLexiconLabel(raw.languageTag, 128) ||
        !validLexiconLabel(raw.variantTag, 128) ||
        !validLexiconLabel(raw.lemma, 256) || !isApprovedLexiconLemma(raw.lemma, raw.languageTag) ||
        !validLexiconLabel(raw.partOfSpeech, 64) ||
        !validLexiconLabel(raw.glossEs, 512) ||
        !validLexiconLabel(raw.definitionEs, 4096) ||
        (raw.semanticScopeEs !== undefined && !validLexiconLabel(raw.semanticScopeEs, 4096)) ||
        typeof raw.authorship !== "string" || !APPROVED_LEXICON_AUTHORS.has(raw.authorship) ||
        raw.sourcePolicy !== "no-third-party-dataset-used" ||
        raw.reviewStatus !== "approved-native-speaker-review") {
      return fail("rejected", "invalid-approved-lexicon-entry",
        "Cada entrada léxica debe ser propia, válida y estar aprobada por hablantes nativos.", granularity);
    }

    const expectedBaseLanguage = scopeBases.get(raw.variantTag);
    if (expectedBaseLanguage === undefined || raw.languageTag !== expectedBaseLanguage) {
      return fail("rejected", "approved-lexicon-language-mismatch",
        "El idioma y la variante de cada entrada deben coincidir exactamente con una franja declarada.", granularity);
    }

    const reviewers = raw.reviewerReferences;
    if (!Array.isArray(reviewers) || reviewers.length < 2 ||
        !reviewers.every((reviewer) => validLexiconLabel(reviewer, 128)) ||
        new Set(reviewers).size !== reviewers.length ||
        !validLexiconLabel(raw.reviewEvidenceReference, 256) ||
        !validLexiconLabel(raw.reviewedAt, 32) ||
        !APPROVED_LEXICON_UTC.test(raw.reviewedAt)) {
      return fail("rejected", "approved-lexicon-review-evidence-incomplete",
        "La aprobación requiere dos revisores distintos, evidencia y fecha UTC válida.", granularity);
    }
    const reviewedAt = Date.parse(raw.reviewedAt);
    if (!Number.isFinite(reviewedAt) || new Date(reviewedAt).toISOString() !== raw.reviewedAt) {
      return fail("rejected", "approved-lexicon-review-date-invalid",
        "La fecha de revisión no es una fecha UTC canónica.", granularity);
    }

    const lemmaKey = raw.variantTag + "\u0000" + normalizeApprovedLexiconMatch(raw.lemma, expectedBaseLanguage);
    const conceptKey = raw.variantTag + "\u0000" + raw.conceptId;
    if (entryIds.has(raw.entryId) || concepts.has(conceptKey) || lemmas.has(lemmaKey)) {
      return fail("rejected", "approved-lexicon-duplicate-entry",
        "El léxico contiene IDs, conceptos o lemas duplicados para la misma variante.", granularity);
    }
    const lemmaGraphemes = segmentExtendedGraphemes(normalizeUnicodeCanonical(raw.lemma, "NFC"), 512);
    if (lemmaGraphemes === null || lemmaGraphemes.graphemeCount === 0) {
      return fail("rejected", "approved-lexicon-lemma-invalid",
        "El lema no pudo validarse con el segmentador propio de grafemas.", granularity);
    }

    entryIds.add(raw.entryId);
    concepts.add(conceptKey);
    lemmas.add(lemmaKey);
    entries.push(Object.freeze({
      schemaVersion: "1.0.0",
      entryId: raw.entryId,
      conceptId: raw.conceptId,
      languageTag: raw.languageTag,
      variantTag: raw.variantTag,
      lemma: raw.lemma,
      partOfSpeech: raw.partOfSpeech,
      glossEs: raw.glossEs,
      definitionEs: raw.definitionEs,
      ...(raw.semanticScopeEs === undefined ? {} : { semanticScopeEs: raw.semanticScopeEs }),
      authorship: raw.authorship,
      sourcePolicy: "no-third-party-dataset-used",
      reviewStatus: "approved-native-speaker-review",
      reviewerReferences: Object.freeze([...reviewers]),
      reviewEvidenceReference: raw.reviewEvidenceReference,
      reviewedAt: raw.reviewedAt
    }));
  }
  const frozenEntries = Object.freeze(entries);
  if (canReuseCachedValidation) {
    const variants = APPROVED_LEXICON_VALIDATION_CACHE.get(value as object) ?? new Map<string, readonly LanguageLexiconJsonlEntry[]>();
    variants.set(scopeKey, frozenEntries);
    APPROVED_LEXICON_VALIDATION_CACHE.set(value as object, variants);
  }
  return frozenEntries;
}

function parseInput(value: unknown): Parsed | LanguageSegmentationFailure {
  if (!isObj(value) || !onlyKeys(value, [
    "projectId", "documentId", "revision", "blockId", "startUtf16", "documentTextLengthUtf16",
    "text", "granularity", "languageTag", "languageSpans", "limits", "approvedLexiconEntries"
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
  const approvedLexiconEntries = parseApprovedLexiconEntries(value.approvedLexiconEntries, scopes, granularity);
  if (approvedLexiconEntries !== undefined && "status" in approvedLexiconEntries) return approvedLexiconEntries;
  let approvedLexiconVariants: ReadonlySet<string> | undefined;
  if (approvedLexiconEntries !== undefined) {
    approvedLexiconVariants = APPROVED_LEXICON_VARIANTS_CACHE.get(approvedLexiconEntries);
    if (approvedLexiconVariants === undefined) {
      approvedLexiconVariants = new Set(approvedLexiconEntries.map(entry => entry.variantTag));
      APPROVED_LEXICON_VARIANTS_CACHE.set(approvedLexiconEntries, approvedLexiconVariants);
    }
  }
  return {
    projectId, documentId, revision, blockId, startUtf16, endUtf16,
    ...(docLength === undefined ? {} : { documentTextLengthUtf16: docLength }),
    text, granularity, languageTag, scopes: Object.freeze(scopes), maxSegments,
    ...(approvedLexiconEntries === undefined || approvedLexiconVariants === undefined
      ? {} : { approvedLexiconEntries, approvedLexiconVariants })
  };
}
interface LocalSegmentCandidate {
  readonly start: number;
  readonly end: number;
  readonly kind: LanguageSegmentKind;
  readonly isWordLike?: boolean;
}

type GraphemeClass = "letter" | "number" | "whitespace" | "punctuation" | "symbol" | "other";
// Text categories are pinned to project Unicode 18.0.0 property tables.
// Numeric tokens accept Unicode Nd only; Nl/No stay visible but unclassified.
const WORD_CONNECTORS = new Set(["'", "’", "ʼ", "-", "‐", "‑", "\u200c"]);
const HEBREW_ABBREVIATION_MARKS = new Set(["׳", "״"]);
const HEBREW_ABBREVIATION_FORMS = new Set(
  LANGUAGE_PUNCTUATION_POLICIES.find((policy) => policy.baseLanguage === "he")?.abbreviations
    .map((value) => foldUnicodeCase(value)) ?? []
);
const DICTIONARY_REQUIRED_WORD_BASES = new Set(["zh", "ja", "th", "vi"]);

function graphemeClass(value: string): GraphemeClass {
  if (isUnicodeWhiteSpaceSequence(value)) return "whitespace";
  if (isUnicodeDecimalDigitSequence(value)) return "number";
  if (isUnicodeLetterMarkCluster(value)) return "letter";
  if (isUnicodePunctuationSequence(value)) return "punctuation";
  if (isUnicodeSymbolSequence(value)) return "symbol";
  return "other";
}

function isWordConnectorBetween(clusters: readonly string[], index: number): boolean {
  return WORD_CONNECTORS.has(clusters[index] ?? "") &&
    graphemeClass(clusters[index - 1] ?? "") === "letter" &&
    graphemeClass(clusters[index + 1] ?? "") === "letter";
}

/**
 * Joins geresh/gershayim only when the source prefix matches a declared Hebrew
 * abbreviation. This preserves internal and trailing marks without absorbing
 * punctuation after arbitrary Hebrew words.
 */
function isDeclaredHebrewAbbreviationConnector(
  clusters: readonly string[],
  index: number,
  wordStart: number
): boolean {
  if (!HEBREW_ABBREVIATION_MARKS.has(clusters[index] ?? "") ||
      graphemeClass(clusters[index - 1] ?? "") !== "letter") return false;

  const candidate = foldUnicodeCase(clusters.slice(wordStart, index + 1).join(""));
  const next = clusters[index + 1];
  const nextIsLetter = next !== undefined && graphemeClass(next) === "letter";

  for (const abbreviation of HEBREW_ABBREVIATION_FORMS) {
    if (!abbreviation.startsWith(candidate)) continue;
    if (nextIsLetter ? abbreviation.length > candidate.length : abbreviation === candidate) return true;
  }
  return false;
}

function isNumericConnectorBetween(
  clusters: readonly string[],
  index: number,
  numericSeparators: ReadonlySet<string>
): boolean {
  return numericSeparators.has(clusters[index] ?? "") &&
    graphemeClass(clusters[index - 1] ?? "") === "number" &&
    graphemeClass(clusters[index + 1] ?? "") === "number";
}

const NUMERIC_SIGN_PREFIXES = new Set(["+", "-", "−", "＋", "－"]);
const NUMERIC_PERCENT_SUFFIXES = new Set(["%", "٪", "‰", "؉"]);
const CURRENCY_SPACING_SEPARATORS = new Set([" ", " ", " "]);
function isNumericSuffix(cluster: string): boolean {
  return NUMERIC_PERCENT_SUFFIXES.has(cluster) || isUnicodeCurrencySymbolSequence(cluster);
}


function isNumericTokenBoundaryBefore(clusters: readonly string[], index: number): boolean {
  if (index === 0) return true;
  const previous = graphemeClass(clusters[index - 1] ?? "");
  return previous === "whitespace" || previous === "punctuation" ||
    previous === "symbol" || previous === "other";
}

/** Finds a locale-aware number with at most one sign and one currency prefix. */
function findNumericTokenStart(
  clusters: readonly string[],
  index: number
): { readonly start: number; readonly digitsStart: number } | null {
  if (graphemeClass(clusters[index] ?? "") === "number") {
    return { start: index, digitsStart: index };
  }
  if (!isNumericTokenBoundaryBefore(clusters, index)) return null;

  let cursor = index;
  let hasSign = false;
  let hasCurrency = false;
  let hasPrefixSpacing = false;
  while (cursor < clusters.length) {
    const cluster = clusters[cursor] ?? "";
    if (NUMERIC_SIGN_PREFIXES.has(cluster) && !hasSign) {
      hasSign = true;
      cursor++;
      continue;
    }
    if (isUnicodeCurrencySymbolSequence(cluster) && !hasCurrency) {
      hasCurrency = true;
      cursor++;
      continue;
    }
    if (hasCurrency && !hasPrefixSpacing && CURRENCY_SPACING_SEPARATORS.has(cluster)) {
      // Some locales separate a leading currency symbol from its amount.
      // Consume exactly one supported spacing grapheme and preserve it in the token.
      hasPrefixSpacing = true;
      cursor++;
      continue;
    }
    break;
  }
  if (cursor === index || graphemeClass(clusters[cursor] ?? "") !== "number") return null;
  return { start: index, digitsStart: cursor };
}

/**
 * Conservative first-party orthographic tokenization for languages whose
 * writing convention separates lexical units with whitespace. It deliberately
 * does not claim morpheme, clitic or compound analysis.
 */
function projectWhitespaceWordCandidates(
  text: string,
  graphemeBoundaries: readonly number[],
  numericSeparators: ReadonlySet<string>
): readonly LocalSegmentCandidate[] {
  const clusters: string[] = [];
  for (let index = 0; index + 1 < graphemeBoundaries.length; index++) {
    clusters.push(text.slice(graphemeBoundaries[index]!, graphemeBoundaries[index + 1]!));
  }

  const output: LocalSegmentCandidate[] = [];
  const push = (first: number, after: number, kind: LanguageSegmentKind, isWordLike: boolean): void => {
    const start = graphemeBoundaries[first]!;
    const end = graphemeBoundaries[after]!;
    if (end > start) output.push(Object.freeze({ start, end, kind, isWordLike }));
  };

  let cursor = 0;
  while (cursor < clusters.length) {
    const current = graphemeClass(clusters[cursor] ?? "");
    const first = cursor;
    if (current === "letter") {
      cursor++;
      while (cursor < clusters.length) {
        if (graphemeClass(clusters[cursor] ?? "") === "letter") {
          cursor++;
          continue;
        }
        if (isWordConnectorBetween(clusters, cursor)) {
          cursor += 2;
          continue;
        }
        if (isDeclaredHebrewAbbreviationConnector(clusters, cursor, first)) {
          cursor++;
          continue;
        }
        break;
      }
      push(first, cursor, "word", true);
      continue;
    }
    const numericStart = findNumericTokenStart(clusters, cursor);
    if (numericStart) {
      cursor = numericStart.digitsStart + 1;
      while (cursor < clusters.length) {
        if (graphemeClass(clusters[cursor] ?? "") === "number") {
          cursor++;
          continue;
        }
        if (isNumericConnectorBetween(clusters, cursor, numericSeparators)) {
          cursor += 2;
          while (cursor < clusters.length && graphemeClass(clusters[cursor] ?? "") === "number") cursor++;
          continue;
        }
        break;
      }
      const suffix = clusters[cursor] ?? "";
      if (isNumericSuffix(suffix)) {
        cursor++;
      } else if (CURRENCY_SPACING_SEPARATORS.has(suffix) && isNumericSuffix(clusters[cursor + 1] ?? "")) {
        // Preserve the original spacing before a trailing currency or percent sign.
        cursor += 2;
      }
      push(numericStart.start, cursor, "number", true);
      continue;
    }
    if (current === "whitespace" || current === "punctuation" || current === "symbol" || current === "other") {
      cursor++;
      while (cursor < clusters.length && graphemeClass(clusters[cursor] ?? "") === current) cursor++;
      const kind: LanguageSegmentKind = current === "whitespace" ? "whitespace" :
        current === "punctuation" ? "punctuation" :
        current === "symbol" ? "symbol" : "other";
      push(first, cursor, kind, false);
      continue;
    }
  }
  return Object.freeze(output);
}


interface ApprovedWordTrieNode {
  readonly children: Map<string, ApprovedWordTrieNode>;
  terminal: boolean;
}

const APPROVED_WORD_TRIE_CACHE = new WeakMap<readonly LanguageLexiconJsonlEntry[], Map<string, ApprovedWordTrieNode>>();

/**
 * Greedy longest-match segmentation over approved lemmas. Unknown letter runs
 * are emitted as "other" rather than guessed as words; source UTF-16 offsets
 * always point back into the untouched original text.
 */
function projectApprovedLexiconWordCandidates(
  text: string,
  graphemeBoundaries: readonly number[],
  numericSeparators: ReadonlySet<string>,
  entries: readonly LanguageLexiconJsonlEntry[],
  variantTag: string,
  baseLanguage: string
): { readonly candidates: readonly LocalSegmentCandidate[]; readonly hasUnclassifiedLexicalRuns: boolean; readonly unclassifiedLexicalRunCount: number } {
  const clusters: string[] = [];
  for (let index = 0; index + 1 < graphemeBoundaries.length; index++) {
    clusters.push(text.slice(graphemeBoundaries[index]!, graphemeBoundaries[index + 1]!));
  }

  const triesByVariant = APPROVED_WORD_TRIE_CACHE.get(entries) ?? new Map<string, ApprovedWordTrieNode>();
  let root = triesByVariant.get(variantTag);
  if (root === undefined) {
    root = { children: new Map(), terminal: false };
    for (const entry of entries) {
      if (entry.variantTag !== variantTag) continue;
      // Fold the whole lemma before grapheme segmentation: full folding can
      // expand one source grapheme (for example ß) into multiple letters.
      const normalized = normalizeApprovedLexiconMatch(entry.lemma, baseLanguage);
      const segmentation = segmentExtendedGraphemes(normalized, 512);
      if (segmentation === null) continue;
      const lemmaClusters: string[] = [];
      for (let index = 0; index + 1 < segmentation.boundariesUtf16.length; index++) {
        lemmaClusters.push(normalized.slice(
          segmentation.boundariesUtf16[index]!, segmentation.boundariesUtf16[index + 1]!
        ));
      }
      let node = root;
      for (const key of lemmaClusters) {
        let next = node.children.get(key);
        if (next === undefined) {
          next = { children: new Map(), terminal: false };
          node.children.set(key, next);
        }
        node = next;
      }
      node.terminal = true;
    }
    triesByVariant.set(variantTag, root);
    APPROVED_WORD_TRIE_CACHE.set(entries, triesByVariant);
  }

  // A source grapheme may expand to several folded graphemes. Keep those
  // folded keys grouped by source grapheme and only accept trie terminals at
  // source-grapheme boundaries, so offsets always refer to untouched text.
  const normalizedClusters = clusters.map(cluster => {
    const folded = normalizeApprovedLexiconMatch(cluster, baseLanguage);
    if (folded.length === 0) return Object.freeze([]);
    const firstCodePoint = folded.codePointAt(0)!;
    const firstCodePointLength = firstCodePoint > 0xffff ? 2 : 1;
    if (firstCodePointLength === folded.length) return Object.freeze([folded]);
    const foldedSegmentation = segmentExtendedGraphemes(folded, 512);
    if (foldedSegmentation === null) return Object.freeze([folded]);
    const keys: string[] = [];
    for (let index = 0; index + 1 < foldedSegmentation.boundariesUtf16.length; index++) {
      keys.push(folded.slice(
        foldedSegmentation.boundariesUtf16[index]!, foldedSegmentation.boundariesUtf16[index + 1]!
      ));
    }
    return Object.freeze(keys);
  });
  const findLongestMatch = (start: number, end: number): number => {
    let node = root;
    let best = -1;
    for (let cursor = start; cursor < end; cursor++) {
      for (const key of normalizedClusters[cursor]!) {
        const next = node.children.get(key);
        if (next === undefined) return best;
        node = next;
      }
      if (node.terminal) best = cursor + 1;
    }
    return best;
  };

  const baseCandidates = projectWhitespaceWordCandidates(text, graphemeBoundaries, numericSeparators);
  const boundaryIndices = new Map<number, number>();
  graphemeBoundaries.forEach((offset, index) => boundaryIndices.set(offset, index));
  const candidateByStart = new Map<number, { readonly candidate: LocalSegmentCandidate; readonly after: number }>();
  const wordCandidateEnds = new Set<number>();
  for (const candidate of baseCandidates) {
    const first = boundaryIndices.get(candidate.start);
    const after = boundaryIndices.get(candidate.end);
    if (first !== undefined && after !== undefined) {
      candidateByStart.set(first, { candidate, after });
      if (candidate.kind === "word") wordCandidateEnds.add(after);
    }
  }

  const cjkSubwordMode = baseLanguage === "zh" || baseLanguage === "ja" || baseLanguage === "th";
  const vietnamesePhraseMode = baseLanguage === "vi";
  const output: LocalSegmentCandidate[] = [];
  let hasUnclassifiedLexicalRuns = false;
  let unclassifiedLexicalRunCount = 0;
  let cursor = 0;
  while (cursor < clusters.length) {
    const currentClass = graphemeClass(clusters[cursor] ?? "");
    const located = candidateByStart.get(cursor);
    if (currentClass !== "letter") {
      if (located !== undefined) {
        output.push(located.candidate);
        cursor = located.after;
      } else {
        const kind: LanguageSegmentKind = currentClass === "whitespace" ? "whitespace" :
          currentClass === "number" ? "number" :
          currentClass === "punctuation" ? "punctuation" :
          currentClass === "symbol" ? "symbol" : "other";
        output.push(Object.freeze({
          start: graphemeBoundaries[cursor]!,
          end: graphemeBoundaries[cursor + 1]!,
          kind,
          isWordLike: false
        }));
        cursor++;
      }
      continue;
    }

    // CJK has no obligatory spaces, so greedy matching starts at each grapheme.
    // Other scripts accept only complete orthographic tokens, not substrings.
    const searchEnd = cjkSubwordMode || vietnamesePhraseMode
      ? clusters.length
      : located?.after ?? cursor + 1;
    const matchEnd = findLongestMatch(cursor, searchEnd);
    const validMatchEnd = cjkSubwordMode ||
      (matchEnd > cursor && wordCandidateEnds.has(matchEnd));
    if (matchEnd > cursor && validMatchEnd) {
      output.push(Object.freeze({
        start: graphemeBoundaries[cursor]!,
        end: graphemeBoundaries[matchEnd]!,
        kind: "word",
        isWordLike: true
      }));
      cursor = matchEnd;
      continue;
    }

    if (!cjkSubwordMode) {
      if (located !== undefined && located.candidate.kind === "word") {
        output.push(Object.freeze({
          start: located.candidate.start,
          end: located.candidate.end,
          kind: "other",
          isWordLike: false
        }));
        cursor = located.after;
      } else {
        output.push(Object.freeze({
          start: graphemeBoundaries[cursor]!,
          end: graphemeBoundaries[cursor + 1]!,
          kind: "other",
          isWordLike: false
        }));
        cursor++;
      }
      hasUnclassifiedLexicalRuns = true;

      unclassifiedLexicalRunCount++;
      continue;
    }

    const unknownStart = cursor;
    cursor++;
    while (cursor < clusters.length &&
      graphemeClass(clusters[cursor] ?? "") === "letter" &&
      findLongestMatch(cursor, clusters.length) <= cursor) {
      cursor++;
    }
    output.push(Object.freeze({
      start: graphemeBoundaries[unknownStart]!,
      end: graphemeBoundaries[cursor]!,
      kind: "other",
      isWordLike: false
    }));
    hasUnclassifiedLexicalRuns = true;

    unclassifiedLexicalRunCount++;
  }
  return Object.freeze({
    candidates: Object.freeze(output),
    hasUnclassifiedLexicalRuns,
    unclassifiedLexicalRunCount
  });
}

function codePointAtOffset(text: string, offset: number): string {
  const point = text.codePointAt(offset);
  return point === undefined ? "" : String.fromCodePoint(point);
}

/** Uses this project's per-language punctuation candidates to split sentences. */
function projectSentenceCandidates(input: {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly blockId: string;
  readonly startUtf16: number;
  readonly text: string;
  readonly languageTag: string;
}): readonly LocalSegmentCandidate[] | LanguageSegmentationFailure {
  if (input.text.length > MAX_LANGUAGE_PUNCTUATION_TEXT_UNITS) {
    return fail("unavailable", "project-sentence-text-budget-exceeded",
      "El motor propio de oraciones admite hasta 256 Ki unidades UTF-16 por bloque.", "sentence", input.languageTag,
      input.startUtf16 + MAX_LANGUAGE_PUNCTUATION_TEXT_UNITS);
  }
  const analysis = analyzeLanguagePunctuation({
    projectId: input.projectId,
    documentId: input.documentId,
    revision: input.revision,
    blockId: input.blockId.slice(0, 512),
    startUtf16: input.startUtf16,
    text: input.text,
    languageTag: input.languageTag
  });
  if (analysis.status !== "complete") {
    return fail("unavailable", "project-punctuation-analysis-unavailable",
      analysis.error.message, "sentence", input.languageTag, analysis.error.offsetUtf16);
  }

  const output: LocalSegmentCandidate[] = [];
  const signals = analysis.signals;
  let cursor = 0;
  for (let index = 0; index < signals.length; index++) {
    const signal = signals[index]!;
    const isSentenceTerminal = signal.kind === "sentence-terminal" ||
      signal.kind === "question-mark" || signal.kind === "exclamation-mark";
    if (!signal.sentenceBoundaryCandidate || !isSentenceTerminal) continue;

    let end = signal.endUtf16 - input.startUtf16;

    // Keep adjacent terminal marks (for example, ？！ or …… in CJK text)
    // inside the same sentence. The punctuation analyzer intentionally emits
    // one exact signal per code point; sentence segmentation groups the run.
    while (index + 1 < signals.length) {
      const nextSignal = signals[index + 1]!;
      const nextStart = nextSignal.startUtf16 - input.startUtf16;
      const nextIsSentenceTerminal = nextSignal.kind === "sentence-terminal" ||
        nextSignal.kind === "question-mark" || nextSignal.kind === "exclamation-mark";
      if (nextStart !== end || !nextSignal.sentenceBoundaryCandidate || !nextIsSentenceTerminal) break;
      end = nextSignal.endUtf16 - input.startUtf16;
      index++;
    }

    // First consume punctuation closers and straight quotes only when directly
    // attached to the terminal. A quote after whitespace opens the next sentence.
    while (end < input.text.length) {
      const next = codePointAtOffset(input.text, end);
      if (isUnicodeClosingPunctuationCodePoint(next.codePointAt(0) ?? -1) || SENTENCE_BOUNDARY_QUOTE_CLOSERS.includes(next)) {
        end += next.length;
        continue;
      }
      break;
    }
    while (end < input.text.length) {
      const next = codePointAtOffset(input.text, end);
      if (isUnicodeWhiteSpaceSequence(next)) {
        end += next.length;
        continue;
      }
      break;
    }
    if (end <= cursor) continue;
    output.push(Object.freeze({ start: cursor, end, kind: "sentence" }));
    cursor = end;
  }
  if (cursor < input.text.length) {
    output.push(Object.freeze({ start: cursor, end: input.text.length, kind: "sentence" }));
  }
  return Object.freeze(output);
}

/** Segmenta un bloque canónico sin modificar su contenido ni sus offsets. */
function segmentLanguageTextUnchecked(input: unknown): LanguageSegmentationResult {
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
  const pieces: LanguageSegmentationPiece[] = [];
  const localeMap = new Map<string, LanguageSegmentationLocale>();
  const warnings: string[] = [];
  const omissions: LanguageSegmentationOmission[] = [];
  const lexicalCoverageByLocale: LanguageLexicalCoverageLocale[] = [];
  let partial = false;
  let nextStartUtf16: number | null = null;
  let stop = false;

  for (const scope of parsed.scopes) {
    const slice = parsed.text.slice(scope.localStart, scope.localEnd);
    const resolution = parsed.granularity === "grapheme" ? null : resolveLanguageTag(scope.languageTag);
    if (parsed.granularity !== "grapheme" && resolution?.status !== "catalogued") {
      return fail("rejected", "unsupported-language-tag", "El locale dejó de resolver dentro del catálogo.", parsed.granularity, scope.languageTag);
    }
    const resolvedBaseLanguage = resolution?.status === "catalogued" ? resolution.baseLanguage : null;
    const hasApprovedLexiconForScope = parsed.approvedLexiconVariants?.has(scope.languageTag) ?? false;
    const usesProjectGraphemeEngine = parsed.granularity === "grapheme";
    const usesProjectLexiconWordEngine = parsed.granularity === "word" &&
      resolvedBaseLanguage !== null && APPROVED_LEXICON_WORD_BASES.has(resolvedBaseLanguage) &&
      hasApprovedLexiconForScope;
    const usesProjectWhitespaceWordEngine = parsed.granularity === "word" &&
      resolvedBaseLanguage !== null && !DICTIONARY_REQUIRED_WORD_BASES.has(resolvedBaseLanguage);
    // CJK, Thai and Vietnamese lexical boundaries require an approved first-party dictionary. Do not label Vietnamese syllables as words.
    // Never delegate to host ICU/CLDR: its version and tokenization differ by platform.
    // Until a reviewed dictionary is supplied, preserve unknown lexical runs as other
    // and report partial rather than guessing word boundaries.
    const usesProjectUnclassifiedDictionaryWordEngine = parsed.granularity === "word" &&
      resolvedBaseLanguage !== null && DICTIONARY_REQUIRED_WORD_BASES.has(resolvedBaseLanguage) &&
      !hasApprovedLexiconForScope;
    const usesProjectWordEngine = usesProjectLexiconWordEngine ||
      usesProjectWhitespaceWordEngine || usesProjectUnclassifiedDictionaryWordEngine;
    const usesProjectSentenceEngine = parsed.granularity === "sentence";
    const usesProjectEngine = usesProjectGraphemeEngine || usesProjectWordEngine || usesProjectSentenceEngine;

    if (usesProjectEngine) {
      if (!usesProjectGraphemeEngine) {
        localeMap.set(scope.languageTag, Object.freeze({
          requestedTag: scope.languageTag,
          resolvedTag: scope.languageTag,
          resolution: "exact"
        }));
      }
      if (usesProjectGraphemeEngine) {
        warnings.push("grapheme: motor propio UAX #29 con datos Unicode 18.0.0; independiente de ICU/CLDR.");
      } else if (usesProjectLexiconWordEngine) {
        warnings.push("word:" + scope.languageTag + ": coincidencia máxima con léxico propio aprobado, comparación de mayúsculas/minúsculas según el idioma; las secuencias fuera del inventario se marcan other y no se adivinan como palabras.");
      } else if (usesProjectUnclassifiedDictionaryWordEngine) {
        // Emit the warning only if a lexical run is actually left unclassified below.
      } else if (usesProjectWordEngine) {
        warnings.push("word:" + scope.languageTag + ": límites ortográficos propios por espacios y signos; sin análisis morfológico, de clíticos ni compuestos.");
      } else {
        warnings.push("sentence:" + scope.languageTag + ": límites propios mediante candidatos de puntuación; reglas candidatas pendientes de revisión competente.");
      }
      let candidates: readonly LocalSegmentCandidate[] | LanguageSegmentationFailure;
      let lexicalStrategy: LanguageLexicalCoverageStrategy | null = null;
      let unclassifiedLexicalRunCount = 0;
      let approvedLexiconEntryCount = 0;
      if (usesProjectGraphemeEngine) {
        const localGraphemeBoundaries = audit.boundariesUtf16
          .filter((boundary) => boundary >= scope.localStart && boundary <= scope.localEnd)
          .map((boundary) => boundary - scope.localStart);
        candidates = Object.freeze(localGraphemeBoundaries.slice(0, -1).map((start, index) => ({
          start, end: localGraphemeBoundaries[index + 1]!, kind: "grapheme" as const
        })));
      } else if (usesProjectWordEngine) {
        if (resolvedBaseLanguage === null) {
          return fail("unavailable", "language-policy-unavailable",
            "No se pudo resolver la política del locale declarado.", parsed.granularity, scope.languageTag);
        }
        const punctuationPolicy = LANGUAGE_PUNCTUATION_VARIANT_POLICIES.find(
          (item) => item.variantTag?.toLowerCase() === scope.languageTag.toLowerCase()
        ) ?? LANGUAGE_PUNCTUATION_POLICIES.find(
          (item) => item.baseLanguage === resolvedBaseLanguage
        );
        if (!punctuationPolicy) {
          return fail("unavailable", "missing-language-punctuation-policy",
            "No existe una política numérica para el idioma base.", parsed.granularity, scope.languageTag);
        }
        const numericSeparators = new Set([
          ...punctuationPolicy.decimalSeparators,
          ...punctuationPolicy.groupingSeparators
        ]);
        const localGraphemeBoundaries = audit.boundariesUtf16
          .filter((boundary) => boundary >= scope.localStart && boundary <= scope.localEnd)
          .map((boundary) => boundary - scope.localStart);
        if (usesProjectLexiconWordEngine || usesProjectUnclassifiedDictionaryWordEngine) {
          const scopeLexiconEntries = (parsed.approvedLexiconEntries ?? [])
            .filter(entry => entry.variantTag === scope.languageTag);
          approvedLexiconEntryCount = scopeLexiconEntries.length;
          lexicalStrategy = usesProjectLexiconWordEngine
            ? "approved-first-party-lexicon"
            : "no-approved-lexicon";
          const dictionaryResult = projectApprovedLexiconWordCandidates(
            slice, localGraphemeBoundaries, numericSeparators,
            parsed.approvedLexiconEntries ?? [], scope.languageTag, resolvedBaseLanguage
          );
          candidates = dictionaryResult.candidates;
          unclassifiedLexicalRunCount = dictionaryResult.unclassifiedLexicalRunCount;
          if (dictionaryResult.hasUnclassifiedLexicalRuns) {
            if (usesProjectUnclassifiedDictionaryWordEngine) {
              partial = true;
              warnings.push("word:" + scope.languageTag + ": no hay léxico propio aprobado; se conservan las secuencias sin clasificar como other y no se infieren fronteras de palabra.");
            } else {
              warnings.push("word:" + scope.languageTag + ": hay secuencias léxicas no cubiertas por el inventario aprobado; se conservaron sin clasificarlas como palabras.");
            }
          }
        } else {
          lexicalStrategy = "orthographic-candidate";
          candidates = projectWhitespaceWordCandidates(slice, localGraphemeBoundaries, numericSeparators);
        }
      } else {
        candidates = projectSentenceCandidates({
          projectId: parsed.projectId,
          documentId: parsed.documentId,
          revision: parsed.revision,
          blockId: parsed.blockId,
          startUtf16: scope.startUtf16,
          text: slice,
          languageTag: scope.languageTag
        });
      }
      if (!Array.isArray(candidates)) {
        const error = candidates as LanguageSegmentationFailure;
        return error;
      }
      if (parsed.granularity === "word" && lexicalStrategy !== null) {
        const wordCandidateCount = candidates.filter(candidate => candidate.kind === "word").length;
        const status: Exclude<LanguageLexicalCoverageStatus, "not-applicable" | "mixed"> =
          wordCandidateCount === 0 && unclassifiedLexicalRunCount === 0
            ? "no-lexical-content"
            : lexicalStrategy === "orthographic-candidate"
              ? "candidate-only"
              : lexicalStrategy === "no-approved-lexicon"
                ? "unclassified"
                : unclassifiedLexicalRunCount > 0 ? "partial" : "covered";
        lexicalCoverageByLocale.push(Object.freeze({
          languageTag: scope.languageTag,
          strategy: lexicalStrategy,
          status,
          wordCandidateCount,
          unclassifiedLexicalRunCount,
          approvedLexiconEntryCount
        }));
      }
      for (const candidate of candidates) {
        const absoluteStart = scope.startUtf16 + candidate.start;
        const absoluteEnd = scope.startUtf16 + candidate.end;
        if (pieces.length >= parsed.maxSegments) {
          omissions.push(Object.freeze({
            startUtf16: absoluteStart,
            endUtf16: parsed.endUtf16,
            reason: "segment-budget-exceeded"
          }));
          nextStartUtf16 = absoluteStart;
          partial = true;
          stop = true;
          break;
        }
        pieces.push(Object.freeze({
          index: pieces.length,
          startUtf16: absoluteStart,
          endUtf16: absoluteEnd,
          text: slice.slice(candidate.start, candidate.end),
          kind: candidate.kind,
          languageTag: scope.languageTag,
          ...(candidate.isWordLike === undefined ? {} : { isWordLike: candidate.isWordLike })
        }));
      }
      if (stop) break;
      continue;
    }

    return fail(
      "unavailable",
      "project-owned-segmentation-unavailable",
      "No existe un motor de segmentación propio para esta granularidad e idioma; no se delegará en ICU/CLDR.",
      parsed.granularity,
      scope.languageTag
    );
  }
  const uniqueLexicalStrategies = new Set(lexicalCoverageByLocale.map(item => item.strategy));
  const uniqueLexicalStatuses = new Set(lexicalCoverageByLocale.map(item => item.status));
  const lexicalCoverage: LanguageLexicalCoverage = Object.freeze({
    strategy: lexicalCoverageByLocale.length === 0 ? "not-applicable" :
      uniqueLexicalStrategies.size === 1 ? lexicalCoverageByLocale[0]!.strategy : "mixed",
    status: lexicalCoverageByLocale.length === 0 ? "not-applicable" :
      uniqueLexicalStatuses.size === 1 ? lexicalCoverageByLocale[0]!.status : "mixed",
    wordCandidateCount: lexicalCoverageByLocale.reduce((total, item) => total + item.wordCandidateCount, 0),
    unclassifiedLexicalRunCount: lexicalCoverageByLocale.reduce((total, item) => total + item.unclassifiedLexicalRunCount, 0),
    approvedLexiconEntryCount: lexicalCoverageByLocale.reduce((total, item) => total + item.approvedLexiconEntryCount, 0),
    byLocale: Object.freeze(lexicalCoverageByLocale)
  });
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
    segmenter: "project-owned",
    locales: Object.freeze([...localeMap.values()]), segments: Object.freeze(pieces),
    omissions: Object.freeze(omissions), nextStartUtf16,
    lexicalCoverage,
    warnings: Object.freeze(warnings), limitations: LIMITATIONS
  });
}


/** Public boundary: untrusted accessors and proxies return a typed failure. */
export function segmentLanguageText(input: unknown): LanguageSegmentationResult {
  try {
    return segmentLanguageTextUnchecked(input);
  } catch {
    return fail(
      "rejected",
      "invalid-input",
      "La solicitud de segmentación no pudo inspeccionarse de forma segura."
    );
  }
}
