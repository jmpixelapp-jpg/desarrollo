/**
 * RUNTIME-30 morphology layer: reviewed exact-form lookup plus bounded,
 * one-step derivation from exact-variant approved affix or root-template rules.
 *
 * Prefix, suffix, circumfix and explicit root-pattern operations are executed
 * only when declared by a verified package. Unknown forms remain unknown and
 * homographs retain every distinct approved analysis; roots and templates are
 * never inferred from text.
 */
import { resolveLanguageTag } from "./language-catalog.js";
import { validateLanguageDataPackageManifest, verifyLanguageDataPackageAssets, MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES } from "./language-data-package.js";
import { normalizeUnicodeCanonical } from "./unicode-canonical-normalization.js";
import { segmentExtendedGraphemes } from "./unicode-grapheme-segmentation.js";
import { foldUnicodeCase } from "./unicode-case-fold.js";
import type { UnicodeCaseFoldMode } from "./unicode-case-fold.js";
import type { LanguageMorphologyParadigmRule } from "./language-morphology-paradigms.js";
import { isVerifiedLanguageMorphologyParadigmRuleCollection } from "./language-morphology-paradigms.js";

export const LANGUAGE_MORPHOLOGY_SCHEMA_VERSION = "1.1.0" as const;
export const LANGUAGE_MORPHOLOGY_ENGINE_VERSION = "0.9.0" as const;
export const MAX_LANGUAGE_MORPHOLOGY_ENTRIES = 250_000;
export const MAX_LANGUAGE_MORPHOLOGY_TOKENS = 100_000;
export const MAX_LANGUAGE_MORPHOLOGY_TEXT_UNITS = 1_048_576;
export const MAX_LANGUAGE_MORPHOLOGY_SURFACE_GRAPHEMES = 2_048;
export const MAX_LANGUAGE_MORPHOLOGY_PACKAGE_RESOURCE_BYTES = 16 * 1024 * 1024;
export const MAX_LANGUAGE_MORPHOLOGY_PACKAGE_TOTAL_BYTES = 32 * 1024 * 1024;
export const MAX_LANGUAGE_MORPHOLOGY_GENERATED_FORMS = 250_000;
export const MAX_LANGUAGE_MORPHOLOGY_RULES_PER_LEXEME = 32;
export const MAX_LANGUAGE_MORPHOLOGY_DICTIONARY_SCAN_STEPS = 10_000_000;

const UPOS = new Set([
  "ADJ", "ADP", "ADV", "AUX", "CCONJ", "DET", "INTJ", "NOUN", "NUM",
  "PART", "PRON", "PROPN", "PUNCT", "SCONJ", "SYM", "VERB", "X"
]);
const FEATURE_NAME = /^[A-Z][A-Za-z0-9]*$/u;
const FEATURE_VALUE = /^[A-Za-z0-9][A-Za-z0-9,_-]*$/u;
const RESOURCE_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u;
const SHA256 = /^[a-f0-9]{64}$/u;
const UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u;
const DICTIONARY_SEGMENTATION_LANGUAGES = new Set(["zh", "ja", "th", "vi"]);

export interface LanguageMorphologyEntry {
  readonly schemaVersion: typeof LANGUAGE_MORPHOLOGY_SCHEMA_VERSION;
  readonly entryId: string;
  readonly languageTag: string;
  readonly variantTag: string;
  readonly surfaceForm: string;
  readonly lemma: string;
  readonly upos: string;
  /** CoNLL-U FEATS notation, e.g. Case=Nom|Number=Sing; use "_" for no features. */
  readonly featureBundle: string;
  readonly resourceId: string;
  readonly resourceSha256: string;
  readonly sourceType: "project-original" | "licensed-external";
  readonly sourceReference: string;
  readonly license: string;
  readonly licenseUrl: string;
  readonly allowedOperations: readonly string[];
  readonly rightsStatus: "approved";
  readonly rightsEvidenceReference: string;
  readonly underlyingTextRightsStatus: "approved";
  readonly underlyingTextRightsReference: string;
  readonly reviewStatus: "approved";
  readonly reviewerReferences: readonly string[];
  readonly reviewEvidenceReference: string;
  readonly reviewedAt: string;
}

export interface LanguageMorphologyTokenInput {
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
}

export interface LanguageMorphologyCandidate {
  readonly lemma: string;
  readonly upos: string;
  readonly featureBundle: string;
  readonly features: Readonly<Record<string, readonly string[]>>;
  readonly entryIds: readonly string[];
  readonly resourceIds: readonly string[];
  readonly provenance: readonly {
    readonly sourceType: "project-original" | "licensed-external";
    readonly sourceReference: string;
    readonly license: string;
    readonly licenseUrl: string;
    readonly rightsEvidenceReference: string;
    readonly underlyingTextRightsReference: string;
    readonly resourceSha256: string;
  }[];
  readonly derivations?: readonly {
    readonly ruleId: string;
    readonly baseEntryId: string;
    readonly ruleResourceId: string;
    readonly ruleResourceSha256: string;
    readonly sourceReference: string;
    readonly rightsGrantReference: string;
    readonly reviewEvidenceReference: string;
    readonly reviewerReferences: readonly string[];
    readonly reviewedAt: string;
    readonly sourceFeatureBundle: string;
    readonly targetFeatureBundle: string;
    readonly removePrefix: string;
    readonly appendPrefix: string;
    readonly removeSuffix: string;
    readonly appendSuffix: string;
    readonly sourceLemma?: string;
    readonly replaceStem?: string;
    readonly radicalTemplate?: string;
  }[];
}

export interface LanguageMorphologyTokenResult {
  readonly index: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly surfaceForm: string;
  readonly status: "analyzed" | "ambiguous" | "unmatched";
  readonly candidates: readonly LanguageMorphologyCandidate[];
}

export interface LanguageMorphologySuccess {
  readonly schemaVersion: typeof LANGUAGE_MORPHOLOGY_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_MORPHOLOGY_ENGINE_VERSION;
  readonly operation: "analyze-language-morphology";
  readonly status: "complete" | "partial";
  readonly language: {
    readonly tag: string;
    readonly baseLanguage: string;
    readonly resolution: "exact-variant";
  };
  readonly source: {
    readonly startUtf16: number;
    readonly endUtf16: number;
    readonly textLengthUtf16: number;
  };
  readonly method:
    | "reviewed-exact-form-lookup-with-unicode-full-case-fold"
    | "reviewed-exact-form-lookup-with-unicode-full-case-fold-and-approved-paradigm-rules"
    | "reviewed-exact-form-lookup-with-unicode-full-case-fold-and-automatic-tokenization"
    | "reviewed-exact-form-lookup-with-unicode-full-case-fold-and-approved-paradigm-rules-and-automatic-tokenization";
  readonly coverage: {
    readonly lexicalUnitCount: number;
    readonly analyzedTokenCount: number;
    readonly ambiguousTokenCount: number;
    readonly ambiguousSegmentationCount: number;
    readonly unmatchedTokenCount: number;
    readonly complete: boolean;
  };
  readonly tokens: readonly LanguageMorphologyTokenResult[];
  readonly warnings: readonly string[];
  readonly limitations: readonly string[];
}

export interface LanguageMorphologyUnavailable {
  readonly schemaVersion: typeof LANGUAGE_MORPHOLOGY_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_MORPHOLOGY_ENGINE_VERSION;
  readonly operation: "analyze-language-morphology";
  readonly status: "unavailable";
  readonly language: {
    readonly tag: string;
    readonly baseLanguage: string;
    readonly resolution: "exact-variant";
  };
  readonly source: {
    readonly startUtf16: number;
    readonly endUtf16: number;
    readonly textLengthUtf16: number;
  };
  readonly tokens: readonly [];
  readonly warning: "no-approved-resource-for-exact-variant";
  readonly limitations: readonly string[];
}

export interface LanguageMorphologyFailure {
  readonly schemaVersion: typeof LANGUAGE_MORPHOLOGY_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_MORPHOLOGY_ENGINE_VERSION;
  readonly operation: "analyze-language-morphology";
  readonly status: "rejected";
  readonly language: null;
  readonly source: null;
  readonly tokens: readonly [];
  readonly error: { readonly code: string; readonly message: string; readonly tokenIndex?: number };
}

export type LanguageMorphologyResult =
  | LanguageMorphologySuccess
  | LanguageMorphologyUnavailable
  | LanguageMorphologyFailure;

export interface LanguageMorphologyEntriesCombined {
  readonly status: "combined";
  readonly localeCount: number;
  readonly entryCount: number;
  readonly entries: readonly LanguageMorphologyEntry[];
}

export interface LanguageMorphologyEntriesCombineFailure {
  readonly status: "rejected";
  readonly entries: readonly [];
  readonly error: { readonly code: string; readonly message: string };
}

export type LanguageMorphologyEntriesCombineResult =
  | LanguageMorphologyEntriesCombined
  | LanguageMorphologyEntriesCombineFailure;


const VERIFIED_MORPHOLOGY_ENTRY_COLLECTIONS = new WeakSet<object>();

interface PreparedEntry {
  readonly entry: LanguageMorphologyEntry;
  readonly normalizedSurface: string;
  readonly features: Readonly<Record<string, readonly string[]>>;
  readonly derivation?: {
    readonly ruleId: string;
    readonly baseEntryId: string;
    readonly ruleResourceId: string;
    readonly ruleResourceSha256: string;
    readonly sourceReference: string;
    readonly rightsGrantReference: string;
    readonly reviewEvidenceReference: string;
    readonly reviewerReferences: readonly string[];
    readonly reviewedAt: string;
    readonly sourceFeatureBundle: string;
    readonly targetFeatureBundle: string;
    readonly removePrefix: string;
    readonly appendPrefix: string;
    readonly removeSuffix: string;
    readonly appendSuffix: string;
    readonly sourceLemma?: string;
    readonly replaceStem?: string;
    readonly radicalTemplate?: string;
  };
}

interface TrieNode {
  readonly children: Map<string, TrieNode>;
  readonly entries: PreparedEntry[];
}

interface RawToken {
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
}

const LIMITATIONS = Object.freeze([
  "La capa solo analiza formas de superficie presentes en recursos aprobados para el tag BCP 47 exacto; las claves se comparan con Unicode Full Case Folding, sin sustituir el texto original.",
  "Solo genera formas a partir de paradigmas explícitos y revisados para la variante exacta: afijos declarados, sustituciones irregulares con lema exacto o plantillas de raíz de 2 a 5 grafemas. No extrae raíces ni infiere patrones, no deduce reglas nuevas ni encadena formas generadas.",
  "Las formas desconocidas permanecen sin analizar; las homografías conservan análisis alternativos y no se elige uno sin contexto/evidencia.",
  "La calidad depende de la cobertura, licencia, procedencia y doble revisión humana del recurso suministrado.",
  "Las relaciones sintácticas entre palabras, cláusulas y dependencias no se infieren en esta capa."
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function onlyKeys(value: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(value).every(key => allowed.includes(key));
}

function validLabel(value: unknown, maxUnits = 512): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > maxUnits ||
      value.trim() !== value) return false;
  for (let index = 0; index < value.length; index++) {
    const unit = value.charCodeAt(index);
    if (unit < 0x20 || unit === 0x7f) return false;
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = value.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return false;
      index++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) return false;
  }
  return true;
}

function validTimestamp(value: unknown): value is string {
  if (typeof value !== "string" || !UTC.test(value)) return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === value;
}

function parseFeatureBundle(value: unknown): Readonly<Record<string, readonly string[]>> | null {
  if (value === "_") return Object.freeze({});
  if (!validLabel(value, 2_048)) return null;
  const output: Record<string, readonly string[]> = {};
  for (const part of value.split("|")) {
    const equals = part.indexOf("=");
    if (equals <= 0 || equals === part.length - 1) return null;
    const name = part.slice(0, equals);
    const rawValues = part.slice(equals + 1);
    if (!FEATURE_NAME.test(name) || !FEATURE_VALUE.test(rawValues) ||
        Object.prototype.hasOwnProperty.call(output, name)) return null;
    const values = rawValues.split(",");
    if (values.length === 0 || new Set(values).size !== values.length) return null;
    output[name] = Object.freeze(values);
  }
  return Object.freeze(output);
}

function reject(code: string, message: string, tokenIndex?: number): LanguageMorphologyFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_MORPHOLOGY_SCHEMA_VERSION,
    engineVersion: LANGUAGE_MORPHOLOGY_ENGINE_VERSION,
    operation: "analyze-language-morphology",
    status: "rejected",
    language: null,
    source: null,
    tokens: Object.freeze([]) as readonly [],
    error: Object.freeze({ code, message, ...(tokenIndex === undefined ? {} : { tokenIndex }) })
  });
}

function validateEntry(value: unknown): PreparedEntry | LanguageMorphologyFailure {
  if (!isRecord(value) || !onlyKeys(value, [
    "schemaVersion", "entryId", "languageTag", "variantTag", "surfaceForm", "lemma", "upos",
    "featureBundle", "resourceId", "resourceSha256", "sourceType", "sourceReference", "license",
    "licenseUrl", "allowedOperations", "rightsStatus", "rightsEvidenceReference",
    "underlyingTextRightsStatus", "underlyingTextRightsReference", "reviewStatus",
    "reviewerReferences", "reviewEvidenceReference", "reviewedAt"
  ])) return reject("invalid-morphology-entry-shape", "La entrada morfológica contiene campos no admitidos.");

  if (value.schemaVersion !== LANGUAGE_MORPHOLOGY_SCHEMA_VERSION ||
      !validLabel(value.entryId, 128) || !validLabel(value.languageTag, 128) ||
      !validLabel(value.variantTag, 128) || !validLabel(value.surfaceForm, 512) ||
      !validLabel(value.lemma, 512) || typeof value.upos !== "string" || !UPOS.has(value.upos) ||
      !validLabel(value.resourceId, 128) || !RESOURCE_ID.test(value.resourceId) ||
      typeof value.resourceSha256 !== "string" || !SHA256.test(value.resourceSha256)) {
    return reject("invalid-morphology-entry-identity", "La identidad, forma, lema, UPOS o huella del recurso no es válida.");
  }

  const locale = resolveLanguageTag(value.variantTag);
  if (locale.status !== "catalogued" || locale.canonicalTag !== value.variantTag ||
      locale.baseLanguage !== value.languageTag) {
    return reject("morphology-entry-locale-mismatch",
      "Cada entrada debe declarar el idioma base y la variante exacta incluidos en el catálogo.");
  }

  const features = parseFeatureBundle(value.featureBundle);
  if (features === null) {
    return reject("invalid-morphology-feature-bundle", "El conjunto de rasgos no cumple la sintaxis UD FEATS.");
  }

  if (value.sourceType !== "project-original" && value.sourceType !== "licensed-external") {
    return reject("invalid-morphology-source-type", "La procedencia debe ser original del proyecto o externa licenciada.");
  }
  if (!validLabel(value.sourceReference) || !validLabel(value.license, 256) ||
      !validLabel(value.licenseUrl, 2_048) || !validLabel(value.rightsEvidenceReference) ||
      !validLabel(value.underlyingTextRightsReference) ||
      value.rightsStatus !== "approved" || value.underlyingTextRightsStatus !== "approved" ||
      !Array.isArray(value.allowedOperations) ||
      !value.allowedOperations.includes("runtime-analysis") ||
      !value.allowedOperations.every(item =>
        item === "runtime-analysis" || item === "training" || item === "evaluation" || item === "redistribution") ||
      new Set(value.allowedOperations).size !== value.allowedOperations.length) {
    return reject("morphology-rights-not-approved",
      "La fuente necesita derechos aprobados y permiso explícito para runtime-analysis.");
  }
  if (value.sourceType === "project-original") {
    if (value.license !== "project-owned" || value.licenseUrl !== "urn:motor-literario:project-owned") {
      return reject("invalid-project-original-license", "La procedencia propia debe usar el identificador de licencia del proyecto.");
    }
  } else if (!/^https:\/\/[^\s]+$/u.test(value.licenseUrl)) {
    return reject("external-morphology-license-url-required", "La fuente externa requiere URL HTTPS de licencia verificable.");
  }

  if (value.reviewStatus !== "approved" || !Array.isArray(value.reviewerReferences) ||
      value.reviewerReferences.length !== 2 ||
      !value.reviewerReferences.every(item => validLabel(item, 128)) ||
      new Set(value.reviewerReferences).size !== 2 ||
      !validLabel(value.reviewEvidenceReference, 512) || !validTimestamp(value.reviewedAt)) {
    return reject("morphology-double-review-required",
      "Cada forma requiere dos revisiones independientes, evidencia y fecha UTC.");
  }

  return Object.freeze({
    entry: value as unknown as LanguageMorphologyEntry,
    normalizedSurface: normalizeUnicodeCanonical(value.surfaceForm, "NFC"),
    features
  });
}

function analysisSignature(entry: LanguageMorphologyEntry): string {
  return entry.lemma + "\u0000" + entry.upos + "\u0000" + entry.featureBundle;
}

function groupCandidates(entries: readonly PreparedEntry[]): readonly LanguageMorphologyCandidate[] {
  const groups = new Map<string, PreparedEntry[]>();
  for (const prepared of entries) {
    const signature = analysisSignature(prepared.entry);
    const group = groups.get(signature);
    if (group === undefined) groups.set(signature, [prepared]);
    else group.push(prepared);
  }
  return Object.freeze([...groups.values()].map(group => {
    const first = group[0]!;
    const resources = new Map<string, LanguageMorphologyCandidate["provenance"][number]>();
    const derivations = new Map<string, NonNullable<PreparedEntry["derivation"]>>();
    for (const item of group) {
      const entry = item.entry;
      resources.set(entry.resourceId, Object.freeze({
        sourceType: entry.sourceType,
        sourceReference: entry.sourceReference,
        license: entry.license,
        licenseUrl: entry.licenseUrl,
        rightsEvidenceReference: entry.rightsEvidenceReference,
        underlyingTextRightsReference: entry.underlyingTextRightsReference,
        resourceSha256: entry.resourceSha256
      }));
      if (item.derivation !== undefined) {
        const derived = item.derivation;
        derivations.set(derived.ruleResourceId + "\u0000" + derived.ruleId, derived);
      }
    }
    return Object.freeze({
      lemma: first.entry.lemma,
      upos: first.entry.upos,
      featureBundle: first.entry.featureBundle,
      features: first.features,
      entryIds: Object.freeze([...new Set(group.map(item => item.entry.entryId))].sort()),
      resourceIds: Object.freeze([...resources.keys()].sort()),
      provenance: Object.freeze([...resources.values()]),
      ...(derivations.size === 0 ? {} : { derivations: Object.freeze([...derivations.values()]) })
    });
  }));
}

function makeTokenResult(
  index: number,
  startUtf16: number,
  endUtf16: number,
  surfaceForm: string,
  entries: readonly PreparedEntry[]
): LanguageMorphologyTokenResult {
  const candidates = groupCandidates(entries);
  return Object.freeze({
    index,
    startUtf16,
    endUtf16,
    surfaceForm,
    status: candidates.length === 0 ? "unmatched" : candidates.length === 1 ? "analyzed" : "ambiguous",
    candidates
  });
}

function generateReviewedParadigmEntries(
  baseEntries: readonly PreparedEntry[],
  rules: readonly LanguageMorphologyParadigmRule[],
  languageTag: string,
  variantTag: string
): { readonly entries: readonly PreparedEntry[]; readonly generatedCount: number } | null {
  const rulesBySource = new Map<string, LanguageMorphologyParadigmRule[]>();
  for (const rule of rules) {
    if (rule.languageTag !== languageTag || rule.variantTag !== variantTag) continue;
    const key = rule.upos + "\u0000" + rule.sourceFeatureBundle;
    const group = rulesBySource.get(key);
    if (group === undefined) rulesBySource.set(key, [rule]);
    else group.push(rule);
  }
  const generated: PreparedEntry[] = [];
  const seen = new Set<string>();
  for (const base of baseEntries) {
    const baseEntry = base.entry;
    const matchingRules = rulesBySource.get(baseEntry.upos + "\u0000" + baseEntry.featureBundle) ?? [];
    if (matchingRules.length > MAX_LANGUAGE_MORPHOLOGY_RULES_PER_LEXEME) return null;
    for (const rule of matchingRules) {
      if (rule.variantTag !== baseEntry.variantTag) continue;
      const lemma = normalizeUnicodeCanonical(baseEntry.lemma, "NFC");
      // Irregular stem replacement is lexeme-scoped. Never apply a replacement
      // to another lemma merely because UPOS and source features happen to match.
      if (rule.sourceLemma !== undefined && lemma !== rule.sourceLemma) continue;
      const removePrefix = rule.removePrefix;
      const appendPrefix = rule.appendPrefix;
      const removeSuffix = rule.removeSuffix;
      if (!lemma.startsWith(removePrefix) || !lemma.endsWith(removeSuffix) ||
          removePrefix.length + removeSuffix.length > lemma.length) continue;
      const baseStem = rule.replaceStem ?? lemma.slice(
        removePrefix.length,
        lemma.length - removeSuffix.length
      );
      let stem = baseStem;
      if (rule.radicalTemplate !== undefined) {
        const root = segmentExtendedGraphemes(
          baseStem, MAX_LANGUAGE_MORPHOLOGY_SURFACE_GRAPHEMES
        );
        if (root === null) return null;
        const markers = [...rule.radicalTemplate.matchAll(/\{([1-5])\}/gu)];
        if (markers.length < 2) return null;
        const radicalCount = markers.reduce(
          (maximum, marker) => Math.max(maximum, Number(marker[1])), 0
        );
        // A template applies only to roots with exactly the declared number of
        // grapheme clusters. It never slices a combining-mark sequence or
        // silently drops extra radicals from a quadriliteral root.
        if (root.graphemeCount !== radicalCount) continue;
        let renderedStem = "";
        let templateCursor = 0;
        for (const marker of markers) {
          const markerStart = marker.index;
          const radicalIndex = Number(marker[1]) - 1;
          const radicalStart = root.boundariesUtf16[radicalIndex];
          const radicalEnd = root.boundariesUtf16[radicalIndex + 1];
          if (markerStart === undefined || radicalStart === undefined || radicalEnd === undefined) return null;
          renderedStem += rule.radicalTemplate.slice(templateCursor, markerStart) +
            baseStem.slice(radicalStart, radicalEnd);
          templateCursor = markerStart + marker[0].length;
        }
        renderedStem += rule.radicalTemplate.slice(templateCursor);
        stem = renderedStem;
      }
      const generatedSurface = normalizeUnicodeCanonical(
        appendPrefix + stem + rule.appendSuffix, "NFC"
      );
      if (generatedSurface.length === 0 ||
          generatedSurface.length > MAX_LANGUAGE_MORPHOLOGY_TEXT_UNITS ||
          generatedSurface === base.normalizedSurface &&
            rule.targetFeatureBundle === baseEntry.featureBundle) continue;
      const graphemes = segmentExtendedGraphemes(
        generatedSurface, MAX_LANGUAGE_MORPHOLOGY_SURFACE_GRAPHEMES
      );
      if (graphemes === null || graphemes.graphemeCount === 0) return null;
      const identity = rule.resourceId + "\u0000" + rule.ruleId + "\u0000" +
        baseEntry.entryId + "\u0000" + generatedSurface;
      if (seen.has(identity)) continue;
      seen.add(identity);
      if (generated.length >= MAX_LANGUAGE_MORPHOLOGY_GENERATED_FORMS) return null;
      const virtualEntry = Object.freeze({
        ...baseEntry,
        surfaceForm: generatedSurface,
        featureBundle: rule.targetFeatureBundle
      });
      generated.push(Object.freeze({
        entry: virtualEntry,
        normalizedSurface: generatedSurface,
        features: parseFeatureBundle(rule.targetFeatureBundle)!,
        derivation: Object.freeze({
          ruleId: rule.ruleId,
          baseEntryId: baseEntry.entryId,
          ruleResourceId: rule.resourceId,
          ruleResourceSha256: rule.resourceSha256,
          sourceReference: rule.sourceReference,
          rightsGrantReference: rule.rightsGrantReference,
          reviewEvidenceReference: rule.reviewEvidenceReference,
          reviewerReferences: rule.reviewerReferences,
          reviewedAt: rule.reviewedAt,
          sourceFeatureBundle: rule.sourceFeatureBundle,
          targetFeatureBundle: rule.targetFeatureBundle,
          removePrefix: rule.removePrefix,
          appendPrefix: rule.appendPrefix,
          removeSuffix: rule.removeSuffix,
          appendSuffix: rule.appendSuffix,
          ...(rule.sourceLemma === undefined ? {} : { sourceLemma: rule.sourceLemma }),
          ...(rule.replaceStem === undefined ? {} : { replaceStem: rule.replaceStem }),
          ...(rule.radicalTemplate === undefined ? {} : { radicalTemplate: rule.radicalTemplate })
        })
      }));
    }
  }
  return Object.freeze({
    entries: Object.freeze(generated),
    generatedCount: generated.length
  });
}

function isLetterOrMark(value: string): boolean {
  return /[\p{Letter}\p{Mark}]/u.test(value);
}

function isMorphologyWordCluster(value: string): boolean {
  return /[\p{Letter}\p{Mark}\p{Number}]/u.test(value);
}

const MORPHOLOGY_INTERNAL_JOINERS = new Set(["'", "’", "ʼ", "-", "‐", "‑"]);

function tokenizeMorphologyText(
  text: string,
  blockStartUtf16: number
): readonly RawToken[] | null {
  const segmented = segmentExtendedGraphemes(text, MAX_LANGUAGE_MORPHOLOGY_TEXT_UNITS);
  if (segmented === null) return null;
  const boundaries = segmented.boundariesUtf16;
  const clusters = boundaries.slice(0, -1).map((start, index) =>
    text.slice(start, boundaries[index + 1]!)
  );
  const tokens: RawToken[] = [];
  let cursor = 0;
  while (cursor < clusters.length) {
    if (!isMorphologyWordCluster(clusters[cursor]!)) {
      cursor++;
      continue;
    }
    const tokenStart = cursor;
    cursor++;
    while (cursor < clusters.length) {
      if (isMorphologyWordCluster(clusters[cursor]!)) {
        cursor++;
        continue;
      }
      const next = clusters[cursor + 1];
      if (MORPHOLOGY_INTERNAL_JOINERS.has(clusters[cursor]!) &&
          next !== undefined && isMorphologyWordCluster(next)) {
        cursor += 2;
        continue;
      }
      break;
    }
    const localStart = boundaries[tokenStart]!;
    const localEnd = boundaries[cursor]!;
    tokens.push(Object.freeze({
      startUtf16: blockStartUtf16 + localStart,
      endUtf16: blockStartUtf16 + localEnd,
      text: text.slice(localStart, localEnd)
    }));
    if (tokens.length > MAX_LANGUAGE_MORPHOLOGY_TOKENS) return null;
  }
  return Object.freeze(tokens);
}

function isSeparator(value: string): boolean {
  return /^[\p{White_Space}\p{Punctuation}\p{Symbol}]+$/u.test(value);
}

interface DictionaryScanResult {
  readonly tokens: readonly Omit<LanguageMorphologyTokenResult, "index">[];
  /** Number of source positions with multiple equally optimal token-boundary paths. */
  readonly ambiguousSegmentationCount: number;
}

function dictionaryScan(
  text: string,
  blockStartUtf16: number,
  entries: readonly PreparedEntry[],
  caseFoldMode: UnicodeCaseFoldMode
): DictionaryScanResult | null {
  const segmented = segmentExtendedGraphemes(text, MAX_LANGUAGE_MORPHOLOGY_TEXT_UNITS);
  if (segmented === null) return null;
  const boundaries = segmented.boundariesUtf16;
  const sourceClusters: string[] = [];
  const foldedClusters: string[] = [];
  const sourceFoldedBoundaries: number[] = [0];
  for (let index = 0; index + 1 < boundaries.length; index++) {
    const sourceCluster = normalizeUnicodeCanonical(text.slice(boundaries[index]!, boundaries[index + 1]!), "NFC");
    sourceClusters.push(sourceCluster);
    const folded = foldUnicodeCase(sourceCluster, caseFoldMode) || sourceCluster;
    const foldedSegmentation = segmentExtendedGraphemes(folded, MAX_LANGUAGE_MORPHOLOGY_SURFACE_GRAPHEMES);
    if (foldedSegmentation === null || foldedSegmentation.graphemeCount === 0) return null;
    for (let foldedIndex = 0; foldedIndex + 1 < foldedSegmentation.boundariesUtf16.length; foldedIndex++) {
      foldedClusters.push(folded.slice(
        foldedSegmentation.boundariesUtf16[foldedIndex]!,
        foldedSegmentation.boundariesUtf16[foldedIndex + 1]!
      ));
    }
    sourceFoldedBoundaries.push(foldedClusters.length);
  }
  const sourceBoundaryByFoldedIndex = new Map<number, number>();
  for (let sourceBoundary = 0; sourceBoundary < sourceFoldedBoundaries.length; sourceBoundary++) {
    sourceBoundaryByFoldedIndex.set(sourceFoldedBoundaries[sourceBoundary]!, sourceBoundary);
  }

  const root: TrieNode = { children: new Map(), entries: [] };
  for (const prepared of entries) {
    const foldedSurface = foldUnicodeCase(prepared.normalizedSurface, caseFoldMode);
    const surface = segmentExtendedGraphemes(foldedSurface, MAX_LANGUAGE_MORPHOLOGY_SURFACE_GRAPHEMES);
    if (surface === null || surface.graphemeCount === 0) continue;
    let node = root;
    for (let index = 0; index + 1 < surface.boundariesUtf16.length; index++) {
      const cluster = foldedSurface.slice(
        surface.boundariesUtf16[index]!, surface.boundariesUtf16[index + 1]!
      );
      let next = node.children.get(cluster);
      if (next === undefined) {
        next = { children: new Map(), entries: [] };
        node.children.set(cluster, next);
      }
      node = next;
    }
    node.entries.push(prepared);
  }

  const clusterCount = sourceClusters.length;
  const bestKnownUnits = new Uint32Array(clusterCount + 1);
  const bestKnownTokenCount = new Uint32Array(clusterCount + 1);
  const nextBoundary = new Uint32Array(clusterCount + 1);
  const ambiguousPaths = new Uint32Array(clusterCount + 1);
  const selectedEntries: Array<readonly PreparedEntry[] | null> = new Array(clusterCount + 1).fill(null);
  nextBoundary[clusterCount] = clusterCount;

  let scanSteps = 0;
  for (let start = clusterCount - 1; start >= 0; start--) {
    // Skips and unknown letters begin with a one-grapheme fallback path.
    let bestEnd = start + 1;
    let bestEntries: readonly PreparedEntry[] | null = null;
    let bestUnits = bestKnownUnits[bestEnd]!;
    let bestTokenCount = bestKnownTokenCount[bestEnd]!;
    let bestAmbiguous = ambiguousPaths[bestEnd]!;

    if (isLetterOrMark(sourceClusters[start]!)) {
      let node = root;
      let foldedCursor = sourceFoldedBoundaries[start]!;
      while (foldedCursor < foldedClusters.length) {
        scanSteps++;
        if (scanSteps > MAX_LANGUAGE_MORPHOLOGY_DICTIONARY_SCAN_STEPS) return null;
        const next = node.children.get(foldedClusters[foldedCursor]!);
        if (next === undefined) break;
        node = next;
        const sourceEnd = sourceBoundaryByFoldedIndex.get(foldedCursor + 1);
        if (node.entries.length > 0 && sourceEnd !== undefined && sourceEnd > start) {
          const candidateUnits = (sourceEnd - start) + bestKnownUnits[sourceEnd]!;
          const candidateTokenCount = 1 + bestKnownTokenCount[sourceEnd]!;
          const candidateAmbiguous = ambiguousPaths[sourceEnd]!;
          const better = candidateUnits > bestUnits ||
            (candidateUnits === bestUnits && candidateTokenCount < bestTokenCount);
          const tiedWithDifferentBoundary = candidateUnits === bestUnits &&
            candidateTokenCount === bestTokenCount && sourceEnd !== bestEnd;
          if (better) {
            bestUnits = candidateUnits;
            bestTokenCount = candidateTokenCount;
            bestEnd = sourceEnd;
            bestEntries = node.entries;
            bestAmbiguous = candidateAmbiguous;
          } else if (tiedWithDifferentBoundary) {
            bestAmbiguous = Math.min(
              clusterCount,
              Math.max(bestAmbiguous, candidateAmbiguous) + 1
            );
            // Deterministic tie-break only selects a stable representation;
            // the ambiguity counter prevents the result from claiming complete.
            if (sourceEnd > bestEnd) {
              bestEnd = sourceEnd;
              bestEntries = node.entries;
            }
          } else if (candidateUnits === bestUnits && candidateTokenCount === bestTokenCount) {
            bestAmbiguous = Math.max(bestAmbiguous, candidateAmbiguous);
          }
        }
        foldedCursor++;
      }
    }

    bestKnownUnits[start] = bestUnits;
    bestKnownTokenCount[start] = bestTokenCount;
    nextBoundary[start] = bestEnd;
    selectedEntries[start] = bestEntries;
    ambiguousPaths[start] = bestAmbiguous;
  }

  const output: Omit<LanguageMorphologyTokenResult, "index">[] = [];
  let cursor = 0;
  while (cursor < clusterCount) {
    if (!isLetterOrMark(sourceClusters[cursor]!)) {
      cursor++;
      continue;
    }
    const end = nextBoundary[cursor]!;
    const matchedEntries = selectedEntries[cursor];
    if (matchedEntries !== null && matchedEntries !== undefined) {
      const startUtf16 = boundaries[cursor]!;
      const endUtf16 = boundaries[end]!;
      output.push(makeTokenResult(
        output.length,
        blockStartUtf16 + startUtf16,
        blockStartUtf16 + endUtf16,
        text.slice(startUtf16, endUtf16),
        matchedEntries
      ));
      cursor = end;
      continue;
    }

    const unmatchedStart = cursor;
    cursor = end;
    while (cursor < clusterCount && isLetterOrMark(sourceClusters[cursor]!) &&
        selectedEntries[cursor] == null) {
      cursor = nextBoundary[cursor]!;
    }
    const startUtf16 = boundaries[unmatchedStart]!;
    const endUtf16 = boundaries[cursor]!;
    output.push(makeTokenResult(
      output.length,
      blockStartUtf16 + startUtf16,
      blockStartUtf16 + endUtf16,
      text.slice(startUtf16, endUtf16),
      []
    ));
  }
  return Object.freeze({
    tokens: Object.freeze(output),
    ambiguousSegmentationCount: ambiguousPaths[0]!
  });
}


export async function loadApprovedLanguageMorphologyFromPackage(input: unknown): Promise<{
  readonly status: "loaded" | "pending" | "unavailable" | "rejected";
  readonly entries: readonly LanguageMorphologyEntry[];
  readonly packageId?: string;
  readonly languageTag: string;
  readonly resourceIntegrity?: readonly { readonly resourceId: string; readonly sha256: string; readonly byteLength: number }[];
  readonly error?: { readonly code: string; readonly message: string };
}> {
  const blocked = (status: "pending" | "unavailable" | "rejected", languageTag: string, code: string, message: string, packageId?: string) =>
    Object.freeze({ status, entries: Object.freeze([]) as readonly LanguageMorphologyEntry[], languageTag,
      ...(packageId === undefined ? {} : { packageId }), error: Object.freeze({ code, message }) });
  try {
    if (!isRecord(input) || !onlyKeys(input, ["languageTag", "manifest", "assets"]) ||
        !validLabel(input.languageTag, 128) || !Array.isArray(input.assets)) {
      return blocked("rejected", "und", "invalid-morphology-package-input", "Invalid morphology package input.");
    }
    const locale = resolveLanguageTag(input.languageTag);
    if (locale.status !== "catalogued") return blocked("rejected", input.languageTag, "unsupported-morphology-locale", "Unsupported locale.");
    const checked = validateLanguageDataPackageManifest(input.manifest);
    if (checked.status !== "valid") return blocked("rejected", locale.canonicalTag,
      "invalid-package-" + checked.error.code, checked.error.message);
    const manifest = checked.manifest;
    if (manifest.baseLanguage !== locale.baseLanguage || !manifest.targetVariantTags.includes(locale.canonicalTag))
      return blocked("rejected", locale.canonicalTag, "morphology-package-locale-mismatch", "Package locale mismatch.", manifest.packageId);
    if (manifest.resources.length === 0 || manifest.resources.some(r =>
      r.family !== "morphology" || r.format !== "jsonl" || r.origin !== "project-authored"))
      return blocked("rejected", locale.canonicalTag, "morphology-package-resource-type-invalid", "Only project-authored morphology JSONL is supported.", manifest.packageId);
    const resources = manifest.resources.filter(r => r.variantTags.includes(locale.canonicalTag));
    if (resources.length === 0) return blocked("unavailable", locale.canonicalTag, "morphology-resource-missing", "No resource for exact locale.", manifest.packageId);
    if (resources.some(r => r.review.status === "rejected")) return blocked("rejected", locale.canonicalTag, "morphology-review-rejected", "A resource review was rejected.", manifest.packageId);
    if (resources.some(r => r.review.status !== "approved")) return blocked("pending", locale.canonicalTag, "morphology-review-pending", "Resource review is pending.", manifest.packageId);

    const bytesById = new Map<string, Uint8Array>();
    let totalBytes = 0;
    for (const raw of input.assets as unknown[]) {
      if (!isRecord(raw) || !onlyKeys(raw, ["resourceId", "bytes"]) ||
          !validLabel(raw.resourceId, 128) || !(raw.bytes instanceof Uint8Array) || bytesById.has(raw.resourceId))
        return blocked("rejected", locale.canonicalTag, "morphology-asset-invalid", "Invalid or duplicate resource asset.", manifest.packageId);
      const bytes = new Uint8Array(raw.bytes);
      if (!bytes.length || bytes.length > MAX_LANGUAGE_MORPHOLOGY_PACKAGE_RESOURCE_BYTES)
        return blocked("rejected", locale.canonicalTag, "morphology-resource-too-large", "Resource byte limit exceeded.", manifest.packageId);
      totalBytes += bytes.length;
      if (totalBytes > MAX_LANGUAGE_MORPHOLOGY_PACKAGE_TOTAL_BYTES)
        return blocked("rejected", locale.canonicalTag, "morphology-package-too-large", "Package byte limit exceeded.", manifest.packageId);
      bytesById.set(raw.resourceId, bytes);
    }
    const streams = [...bytesById].map(([resourceId, bytes]) => ({
      resourceId,
      chunks: (async function* () {
        for (let offset=0; offset<bytes.length; offset+=MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES)
          yield bytes.slice(offset, offset+MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES);
      })()
    }));
    const integrity = await verifyLanguageDataPackageAssets({
      manifest, assets: streams,
      limits: {
        maxResourceBytes: MAX_LANGUAGE_MORPHOLOGY_PACKAGE_RESOURCE_BYTES,
        maxTotalBytes: MAX_LANGUAGE_MORPHOLOGY_PACKAGE_TOTAL_BYTES,
        maxChunks: Math.ceil(MAX_LANGUAGE_MORPHOLOGY_PACKAGE_RESOURCE_BYTES/MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES),
        maxChunkBytes: MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES
      }
    });
    if (integrity.status !== "verified") return blocked(
      integrity.status === "unavailable" ? "unavailable" : "rejected",
      locale.canonicalTag,
      integrity.status === "mismatch" ? "morphology-resource-integrity-mismatch" : integrity.error.code,
      integrity.status === "mismatch" ? "Actual bytes do not match manifest length/SHA-256." : integrity.error.message,
      manifest.packageId
    );

    const entries: LanguageMorphologyEntry[] = [];
    const ids = new Set<string>();
    for (const resource of resources) {
      const bytes = bytesById.get(resource.resourceId);
      if (!bytes) return blocked("unavailable", locale.canonicalTag, "morphology-asset-missing", "Missing asset bytes.", manifest.packageId);
      let jsonl: string;
      try { jsonl = new TextDecoder("utf-8", { fatal:true, ignoreBOM:true }).decode(bytes); }
      catch { return blocked("rejected", locale.canonicalTag, "morphology-invalid-utf8", "Resource is not valid UTF-8.", manifest.packageId); }
      if (jsonl.startsWith("\uFEFF") || !jsonl.endsWith("\n"))
        return blocked("rejected", locale.canonicalTag, "morphology-jsonl-encoding", "JSONL needs no BOM and final LF.", manifest.packageId);
      const rows = jsonl.slice(0,-1).split("\n");
      if (rows.length > MAX_LANGUAGE_MORPHOLOGY_ENTRIES)
        return blocked("rejected", locale.canonicalTag, "morphology-entry-limit", "Too many morphology rows.", manifest.packageId);
      for (const line of rows) {
        if (!line) return blocked("rejected", locale.canonicalTag, "morphology-jsonl-blank", "Blank row.", manifest.packageId);
        let row: unknown;
        try { row=JSON.parse(line) as unknown; }
        catch { return blocked("rejected", locale.canonicalTag, "morphology-jsonl-invalid", "Invalid JSON row.", manifest.packageId); }
        if (!isRecord(row) || !onlyKeys(row, ["schemaVersion","entryId","variantTag","surfaceForm","lemma","upos","featureBundle"]) ||
            row.schemaVersion !== LANGUAGE_MORPHOLOGY_SCHEMA_VERSION || !validLabel(row.entryId,128) ||
            !validLabel(row.variantTag,128) || !resource.variantTags.includes(row.variantTag) ||
            !validLabel(row.surfaceForm,512) || !validLabel(row.lemma,512) ||
            typeof row.upos !== "string" || !UPOS.has(row.upos) || typeof row.featureBundle !== "string")
          return blocked("rejected", locale.canonicalTag, "morphology-row-invalid", "Invalid row schema or variant.", manifest.packageId);
        if (row.variantTag !== locale.canonicalTag) continue;
        if (ids.has(row.entryId)) return blocked("rejected", locale.canonicalTag, "morphology-entry-duplicate", "Duplicate entry ID.", manifest.packageId);
        ids.add(row.entryId);
        const candidate: LanguageMorphologyEntry = Object.freeze({
          schemaVersion: LANGUAGE_MORPHOLOGY_SCHEMA_VERSION, entryId: row.entryId,
          languageTag: manifest.baseLanguage, variantTag: row.variantTag,
          surfaceForm: row.surfaceForm, lemma: row.lemma, upos: row.upos, featureBundle: row.featureBundle,
          resourceId: resource.resourceId, resourceSha256: resource.sha256,
          sourceType: "project-original", sourceReference: resource.sourceReference,
          license: "project-owned", licenseUrl: "urn:motor-literario:project-owned",
          allowedOperations: Object.freeze(["runtime-analysis"]),
          rightsStatus: "approved", rightsEvidenceReference: resource.rightsGrantReference,
          underlyingTextRightsStatus: "approved", underlyingTextRightsReference: resource.rightsGrantReference,
          reviewStatus: "approved", reviewerReferences: Object.freeze([...resource.review.reviewerReferences].slice(0,2)),
          reviewEvidenceReference: resource.review.evidenceReference, reviewedAt: resource.review.reviewedAt!
        });
        const valid = validateEntry(candidate);
        if ("status" in valid) return blocked("rejected", locale.canonicalTag, valid.error.code, valid.error.message, manifest.packageId);
        entries.push(valid.entry);
      }
    }
    if (!entries.length) return blocked("unavailable", locale.canonicalTag, "morphology-no-variant-rows", "No rows for exact variant.", manifest.packageId);
    const frozen = Object.freeze(entries);
    VERIFIED_MORPHOLOGY_ENTRY_COLLECTIONS.add(frozen);
    return Object.freeze({
      status: "loaded", packageId: manifest.packageId, languageTag: locale.canonicalTag,
      entryCount: frozen.length,
      resourceIntegrity: Object.freeze(integrity.resources.filter(item => resources.some(r=>r.resourceId===item.resourceId))
        .map(item=>Object.freeze({resourceId:item.resourceId,sha256:item.actualSha256,byteLength:item.actualByteLength}))),
      entries: frozen
    });
  } catch {
    const tag=isRecord(input)&&typeof input.languageTag==="string"?input.languageTag:"und";
    return blocked("rejected",tag,"morphology-package-error","Could not validate morphology package safely.");
  }
}

/** Combines separately verified exact-variant lexicons for mixed-language documents. */
export function combineApprovedLanguageMorphologyEntryCollections(
  input: unknown
): LanguageMorphologyEntriesCombineResult {
  const rejected = (code: string, message: string): LanguageMorphologyEntriesCombineFailure =>
    Object.freeze({
      status: "rejected",
      entries: Object.freeze([]) as readonly [],
      error: Object.freeze({ code, message })
    });
  if (!Array.isArray(input) || input.length === 0 || input.length > 128 ||
      !input.every(item => Array.isArray(item) && VERIFIED_MORPHOLOGY_ENTRY_COLLECTIONS.has(item))) {
    return rejected("morphology-collections-not-verified",
      "Se requieren colecciones no vacías procedentes de cargadores morfológicos verificados.");
  }
  const combined: LanguageMorphologyEntry[] = [];
  const identities = new Set<string>();
  const resourceHashes = new Map<string, string>();
  const variants = new Set<string>();
  for (const collection of input as readonly (readonly LanguageMorphologyEntry[])[]) {
    for (const entry of collection) {
      if (combined.length >= MAX_LANGUAGE_MORPHOLOGY_ENTRIES) {
        return rejected("morphology-combined-entry-limit",
          "La combinación supera el máximo global de entradas morfológicas.");
      }
      const locale = resolveLanguageTag(entry.variantTag);
      if (locale.status !== "catalogued" || locale.canonicalTag !== entry.variantTag ||
          locale.baseLanguage !== entry.languageTag) {
        return rejected("morphology-combined-locale-mismatch",
          "Una entrada combinada no corresponde a su variante BCP 47 exacta.");
      }
      const identity = entry.variantTag + "\u0000" + entry.entryId;
      if (identities.has(identity)) {
        return rejected("morphology-combined-entry-duplicate",
          "La combinación contiene entryId duplicado dentro de una variante exacta.");
      }
      identities.add(identity);
      const resourceKey = entry.variantTag + "\u0000" + entry.resourceId;
      const priorHash = resourceHashes.get(resourceKey);
      if (priorHash !== undefined && priorHash !== entry.resourceSha256) {
        return rejected("morphology-combined-resource-hash-conflict",
          "Un resourceId combinado declara varias huellas SHA-256 para la misma variante.");
      }
      resourceHashes.set(resourceKey, entry.resourceSha256);
      variants.add(entry.variantTag);
      combined.push(entry);
    }
  }
  if (combined.length === 0) {
    return rejected("morphology-combined-empty",
      "La combinación no contiene entradas morfológicas.");
  }
  const frozen = Object.freeze(combined);
  VERIFIED_MORPHOLOGY_ENTRY_COLLECTIONS.add(frozen);
  return Object.freeze({
    status: "combined",
    localeCount: variants.size,
    entryCount: frozen.length,
    entries: frozen
  });
}

export function analyzeLanguageMorphology(input: unknown): LanguageMorphologyResult {
  if (!isRecord(input) || !onlyKeys(input, [
    "languageTag", "startUtf16", "text", "tokens", "entries", "paradigmRules"
  ]) || typeof input.languageTag !== "string" || !Number.isSafeInteger(input.startUtf16) ||
      (input.startUtf16 as number) < 0 || typeof input.text !== "string" ||
      input.text.length > MAX_LANGUAGE_MORPHOLOGY_TEXT_UNITS ||
      !Array.isArray(input.entries) || input.entries.length === 0 ||
      input.entries.length > MAX_LANGUAGE_MORPHOLOGY_ENTRIES ||
      !VERIFIED_MORPHOLOGY_ENTRY_COLLECTIONS.has(input.entries as object) ||
      (input.tokens !== undefined && !Array.isArray(input.tokens)) ||
      (input.paradigmRules !== undefined &&
        !isVerifiedLanguageMorphologyParadigmRuleCollection(input.paradigmRules))) {
    return reject("invalid-morphology-input", "Se requieren locale, bloque, offsets y un array de entradas cargado desde un paquete verificado.");
  }

  const language = resolveLanguageTag(input.languageTag);
  if (language.status !== "catalogued") {
    return reject("unsupported-morphology-locale", "El tag lingüístico no está aprobado en el catálogo RUNTIME-30.");
  }
  const text = input.text;
  const startUtf16 = input.startUtf16 as number;
  const endUtf16 = startUtf16 + text.length;
  const entries: PreparedEntry[] = [];
  const entryIds = new Set<string>();
  const resourceHashes = new Map<string, string>();

  for (let index = 0; index < input.entries.length; index++) {
    const prepared = validateEntry(input.entries[index]);
    if ("status" in prepared) return reject(prepared.error.code, prepared.error.message);
    const entry = prepared.entry;
    const entryLocale = resolveLanguageTag(entry.variantTag);
    if (entryLocale.status !== "catalogued" || entryLocale.canonicalTag !== entry.variantTag ||
        entryLocale.baseLanguage !== entry.languageTag) {
      return reject("morphology-entry-language-mismatch",
        "La entrada no corresponde a su idioma y variante BCP 47 exactos.");
    }
    const entryIdentity = entry.variantTag + "\u0000" + entry.entryId;
    if (entryIds.has(entryIdentity)) {
      return reject("duplicate-morphology-entry-id", "entryId morfológico duplicado dentro de una variante.");
    }
    entryIds.add(entryIdentity);
    const resourceKey = entry.variantTag + "\u0000" + entry.resourceId;
    const priorHash = resourceHashes.get(resourceKey);
    if (priorHash !== undefined && priorHash !== entry.resourceSha256) {
      return reject("morphology-resource-hash-conflict", "Un resourceId declara varias huellas SHA-256 para su variante.");
    }
    resourceHashes.set(resourceKey, entry.resourceSha256);
    if (entry.variantTag === language.canonicalTag) entries.push(prepared);
  }

  const paradigmRules = input.paradigmRules as readonly LanguageMorphologyParadigmRule[] | undefined;
  if (paradigmRules !== undefined) {
    const ruleIds = new Set<string>();
    for (const rule of paradigmRules) {
      const ruleLocale = resolveLanguageTag(rule.variantTag);
      if (ruleLocale.status !== "catalogued" || ruleLocale.canonicalTag !== rule.variantTag ||
          ruleLocale.baseLanguage !== rule.languageTag) {
        return reject("morphology-paradigm-language-mismatch",
          "Una regla de paradigma no corresponde a su idioma y variante exactos.");
      }
      const ruleIdentity = rule.variantTag + "\u0000" + rule.ruleId;
      if (ruleIds.has(ruleIdentity)) {
        return reject("duplicate-morphology-paradigm-rule",
          "ruleId de paradigma duplicado dentro de una variante.");
      }
      ruleIds.add(ruleIdentity);
    }
  }

  if (entries.length === 0) {
    return Object.freeze({
      schemaVersion: LANGUAGE_MORPHOLOGY_SCHEMA_VERSION,
      engineVersion: LANGUAGE_MORPHOLOGY_ENGINE_VERSION,
      operation: "analyze-language-morphology",
      status: "unavailable",
      language: Object.freeze({
        tag: language.canonicalTag,
        baseLanguage: language.baseLanguage,
        resolution: "exact-variant"
      }),
      source: Object.freeze({ startUtf16, endUtf16, textLengthUtf16: text.length }),
      tokens: Object.freeze([]) as readonly [],
      warning: "no-approved-resource-for-exact-variant",
      limitations: LIMITATIONS
    });
  }

  let generatedCount = 0;
  let lookupEntries = entries;
  if (paradigmRules !== undefined) {
    const generated = generateReviewedParadigmEntries(entries, paradigmRules, language.baseLanguage, language.canonicalTag);
    if (generated === null) {
      return reject("morphology-paradigm-generation-budget-exceeded",
        "Los paradigmas exceden el máximo de reglas por lexema o de formas generadas.");
    }
    generatedCount = generated.generatedCount;
    lookupEntries = [...entries, ...generated.entries];
  }

  const dictionaryMode = DICTIONARY_SEGMENTATION_LANGUAGES.has(language.baseLanguage);
  const automaticTokenization = !dictionaryMode && input.tokens === undefined;
  let output: readonly Omit<LanguageMorphologyTokenResult, "index">[];
  let ambiguousSegmentationCount = 0;
  if (dictionaryMode) {
    const caseFoldMode: UnicodeCaseFoldMode = language.baseLanguage === "tr" ? "turkic" : "default";
    const scanned = dictionaryScan(text, startUtf16, lookupEntries, caseFoldMode);
    if (scanned === null) return reject("morphology-grapheme-budget-exceeded", "El bloque excede el presupuesto de grafemas o pasos de diccionario.");
    output = scanned.tokens;
    ambiguousSegmentationCount = scanned.ambiguousSegmentationCount;
  } else {
    const automaticTokens = automaticTokenization ? tokenizeMorphologyText(text, startUtf16) : null;
    if (automaticTokenization && automaticTokens === null) {
      return reject("morphology-tokenization-budget-exceeded",
        "El bloque excede el presupuesto de segmentación morfológica automática.");
    }
    const rawTokens = (input.tokens ?? automaticTokens ?? []) as unknown[];
    if (rawTokens.length > MAX_LANGUAGE_MORPHOLOGY_TOKENS) {
      return reject("morphology-token-budget-exceeded", "El bloque supera el máximo de tokens morfológicos.");
    }
    const tokenResults: Omit<LanguageMorphologyTokenResult, "index">[] = [];
    let previousEnd = startUtf16;
    const caseFoldMode: UnicodeCaseFoldMode = language.baseLanguage === "tr" ? "turkic" : "default";
    const entriesBySurface = new Map<string, PreparedEntry[]>();
    for (const prepared of lookupEntries) {
      const lookupKey = foldUnicodeCase(prepared.normalizedSurface, caseFoldMode);
      const group = entriesBySurface.get(lookupKey);
      if (group === undefined) entriesBySurface.set(lookupKey, [prepared]);
      else group.push(prepared);
    }
    for (let index = 0; index < rawTokens.length; index++) {
      const token = rawTokens[index];
      if (!isRecord(token) || !onlyKeys(token, ["startUtf16", "endUtf16", "text"]) ||
          !Number.isSafeInteger(token.startUtf16) || !Number.isSafeInteger(token.endUtf16) ||
          typeof token.text !== "string" || token.text.length === 0 ||
          (token.startUtf16 as number) < startUtf16 || (token.endUtf16 as number) > endUtf16 ||
          (token.endUtf16 as number) <= (token.startUtf16 as number) ||
          (token.endUtf16 as number) - (token.startUtf16 as number) !== token.text.length ||
          (token.startUtf16 as number) < previousEnd) {
        return reject("invalid-morphology-token-span", "Los tokens deben tener spans UTF-16 absolutos, ordenados y contiguos a su texto.", index);
      }
      const localStart = (token.startUtf16 as number) - startUtf16;
      const localEnd = (token.endUtf16 as number) - startUtf16;
      if (text.slice(localStart, localEnd) !== token.text) {
        return reject("morphology-token-source-mismatch", "El span del token no coincide con el texto fuente.", index);
      }
      previousEnd = token.endUtf16 as number;
      const surface = normalizeUnicodeCanonical(token.text, "NFC");
      const matched = entriesBySurface.get(foldUnicodeCase(surface, caseFoldMode)) ?? [];
      tokenResults.push(makeTokenResult(
        index, token.startUtf16 as number, token.endUtf16 as number, token.text, matched
      ));
    }
    output = Object.freeze(tokenResults);
  }

  const tokens = Object.freeze(output.map((token, index) => Object.freeze({ ...token, index })));
  const analyzedTokenCount = tokens.filter(token => token.status === "analyzed").length;
  const ambiguousTokenCount = tokens.filter(token => token.status === "ambiguous").length;
  const unmatchedTokenCount = tokens.filter(token => token.status === "unmatched").length;
  const hasLetters = /[\p{Letter}\p{Mark}]/u.test(text);
  const complete = ambiguousTokenCount === 0 && ambiguousSegmentationCount === 0 &&
    unmatchedTokenCount === 0 && (tokens.length > 0 || !hasLetters);

  return Object.freeze({
    schemaVersion: LANGUAGE_MORPHOLOGY_SCHEMA_VERSION,
    engineVersion: LANGUAGE_MORPHOLOGY_ENGINE_VERSION,
    operation: "analyze-language-morphology",
    status: complete ? "complete" : "partial",
    language: Object.freeze({
      tag: language.canonicalTag,
      baseLanguage: language.baseLanguage,
      resolution: "exact-variant"
    }),
    source: Object.freeze({ startUtf16, endUtf16, textLengthUtf16: text.length }),
    method: automaticTokenization
      ? paradigmRules === undefined
        ? "reviewed-exact-form-lookup-with-unicode-full-case-fold-and-automatic-tokenization"
        : "reviewed-exact-form-lookup-with-unicode-full-case-fold-and-approved-paradigm-rules-and-automatic-tokenization"
      : paradigmRules === undefined
        ? "reviewed-exact-form-lookup-with-unicode-full-case-fold"
        : "reviewed-exact-form-lookup-with-unicode-full-case-fold-and-approved-paradigm-rules",
    coverage: Object.freeze({
      lexicalUnitCount: tokens.length,
      analyzedTokenCount,
      ambiguousTokenCount,
      ambiguousSegmentationCount,
      unmatchedTokenCount,
      complete
    }),
    tokens,
    warnings: Object.freeze([
      ...(ambiguousTokenCount > 0 ? ["ambiguous-surface-forms-retain-all-approved-analyses"] : []),
      ...(ambiguousSegmentationCount > 0 ? ["dictionary-segmentation-has-equally-optimal-boundary-paths"] : []),
      ...(unmatchedTokenCount > 0 ? ["unknown-surface-forms-left-unanalysed"] : []),
      ...(generatedCount > 0 ? ["reviewed-paradigm-rules-generated-" + generatedCount + "-candidate-forms"] : []),
      ...(tokens.length === 0 && hasLetters ? ["no-lexical-units-could-be-segmented-from-approved-entries"] : [])
    ]),
    limitations: LIMITATIONS
  });
}
