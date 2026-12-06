/**
 * RUNTIME-30 syntax layer.
 *
 * Conservative reviewed-sentence dependency-template lookup with Unicode
 * full case folding. Unseen structures remain unmatched; no dependencies are inferred.
 */
import {
  validateLanguageDataPackageManifest,
  verifyLanguageDataPackageAssets,
  MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES
} from "./language-data-package.js";
import { resolveLanguageTag } from "./language-catalog.js";
import { foldUnicodeCase } from "./unicode-case-fold.js";
import type { UnicodeCaseFoldMode } from "./unicode-case-fold.js";
import { segmentExtendedGraphemes } from "./unicode-grapheme-segmentation.js";
import type { LanguageMorphologySuccess } from "./language-morphology.js";

export const LANGUAGE_SYNTAX_SCHEMA_VERSION = "1.1.0" as const;
export const LANGUAGE_SYNTAX_ENGINE_VERSION = "0.4.0" as const;
const LEGACY_LANGUAGE_SYNTAX_SCHEMA_VERSION = "1.0.0" as const;
export const MAX_LANGUAGE_SYNTAX_ENTRIES = 50_000;
export const MAX_LANGUAGE_SYNTAX_TOKENS_PER_SENTENCE = 512;
export const MAX_LANGUAGE_SYNTAX_SENTENCE_UNITS = 16_384;
export const MAX_LANGUAGE_SYNTAX_RESOURCE_BYTES = 8 * 1024 * 1024;
export const MAX_LANGUAGE_SYNTAX_PACKAGE_BYTES = 16 * 1024 * 1024;

const UPOS = new Set([
  "ADJ", "ADP", "ADV", "AUX", "CCONJ", "DET", "INTJ", "NOUN", "NUM",
  "PART", "PRON", "PROPN", "PUNCT", "SCONJ", "SYM", "VERB", "X"
]);
const RELATION = /^[a-z][a-z0-9:_-]{0,63}$/u;
const SHA256 = /^[a-f0-9]{64}$/u;
const UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u;
const VERIFIED_SYNTAX_ENTRY_COLLECTIONS = new WeakSet<object>();
const VERIFIED_SYNTAX_FOLDED_INDEX = new WeakMap<object, ReadonlyMap<string, readonly LanguageSyntaxEntry[]>>();

interface FoldedSentenceBoundaries {
  readonly foldedText: string;
  readonly originalToFoldedBoundary: ReadonlyMap<number, number>;
  readonly foldedToOriginalBoundary: ReadonlyMap<number, number>;
}

function foldSentenceWithBoundaries(
  value: string,
  mode: UnicodeCaseFoldMode
): FoldedSentenceBoundaries | null {
  const segmented = segmentExtendedGraphemes(value, MAX_LANGUAGE_SYNTAX_SENTENCE_UNITS);
  if (segmented === null) return null;
  let foldedText = "";
  const originalToFoldedBoundary = new Map<number, number>([[0, 0]]);
  const foldedToOriginalBoundary = new Map<number, number>([[0, 0]]);
  const boundaries = segmented.boundariesUtf16;
  for (let index = 0; index + 1 < boundaries.length; index++) {
    const originalStart = boundaries[index]!;
    const originalEnd = boundaries[index + 1]!;
    const sourceGrapheme = value.slice(originalStart, originalEnd);
    // Tabs, non-breaking spaces and line-break graphemes use the same
    // separator key as an ordinary space; the boundary maps retain source offsets.
    const foldedGrapheme = /^\p{White_Space}+$/u.test(sourceGrapheme)
      ? " "
      : foldUnicodeCase(sourceGrapheme, mode) || sourceGrapheme;
    foldedText += foldedGrapheme;
    originalToFoldedBoundary.set(originalEnd, foldedText.length);
    foldedToOriginalBoundary.set(foldedText.length, originalEnd);
  }
  return Object.freeze({
    foldedText,
    originalToFoldedBoundary,
    foldedToOriginalBoundary
  });
}

function mapSyntaxSourceSpan(
  span: { readonly startUtf16: number; readonly endUtf16: number },
  entryBoundaries: ReadonlyMap<number, number>,
  sourceBoundaries: ReadonlyMap<number, number>,
  sourceText: string,
  absoluteStart: number
): { readonly startUtf16: number; readonly endUtf16: number; readonly localStart: number; readonly localEnd: number } | null {
  const foldedStart = entryBoundaries.get(span.startUtf16);
  const foldedEnd = entryBoundaries.get(span.endUtf16);
  if (foldedStart === undefined || foldedEnd === undefined || foldedEnd <= foldedStart) return null;
  const localStart = sourceBoundaries.get(foldedStart);
  const localEnd = sourceBoundaries.get(foldedEnd);
  if (localStart === undefined || localEnd === undefined || localEnd <= localStart) return null;
  return Object.freeze({
    startUtf16: absoluteStart + localStart,
    endUtf16: absoluteStart + localEnd,
    localStart,
    localEnd
  });
}

export interface LanguageSyntaxToken {
  readonly id: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
  readonly lemma: string;
  readonly upos: string;
}

export interface LanguageSyntaxDependency {
  /** One-based token ID. */
  readonly dependentId: number;
  /** Zero identifies the artificial root; otherwise one-based token ID. */
  readonly headId: number;
  readonly relation: string;
}

export interface LanguageSyntaxSpan {
  readonly text: string;
  readonly role: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
}

export type LanguageSyntaxAnnotationKind =
  | "dependency-tree"
  | "constituent-spans"
  | "clause-relations"
  | "hybrid";

export interface LanguageSyntaxEntry {
  readonly schemaVersion: typeof LANGUAGE_SYNTAX_SCHEMA_VERSION | typeof LEGACY_LANGUAGE_SYNTAX_SCHEMA_VERSION;
  readonly entryId: string;
  readonly languageTag: string;
  readonly variantTag: string;
  readonly sentence: string;
  readonly annotationKind: LanguageSyntaxAnnotationKind;
  readonly tokens: readonly LanguageSyntaxToken[];
  readonly dependencies: readonly LanguageSyntaxDependency[];
  readonly constituents: readonly LanguageSyntaxSpan[];
  readonly clauses: readonly LanguageSyntaxSpan[];
  readonly connector?: LanguageSyntaxSpan;
  readonly relation?: string;
  readonly construction?: string;
  /** Opt-in approved pattern reuse; never inferred from an exact-only annotation. */
  readonly generalizationMode?: "same-lemma-upos-sequence";
  readonly resourceId: string;
  readonly resourceSha256: string;
  readonly sourceReference: string;
  readonly reviewEvidenceReference: string;
  readonly reviewerReferences: readonly string[];
  readonly reviewedAt: string;
}

export interface LanguageSyntaxCandidateToken extends LanguageSyntaxToken {
  readonly startUtf16: number;
  readonly endUtf16: number;
  /** Single compatible analysis; omitted when several morphology readings fit the syntax pattern. */
  readonly morphologyEvidence?: {
    readonly entryIds: readonly string[];
    readonly resourceIds: readonly string[];
    readonly resourceSha256: readonly string[];
    readonly featureBundle: string;
    readonly features: Readonly<Record<string, readonly string[]>>;
  };
  /** All morphology readings remain visible, including those incompatible with this syntax pattern. */
  readonly morphologyAlternatives?: readonly {
    readonly lemma: string;
    readonly upos: string;
    readonly featureBundle: string;
    readonly features: Readonly<Record<string, readonly string[]>>;
    readonly syntaxCompatibility: "compatible" | "incompatible";
    readonly entryIds: readonly string[];
    readonly resourceIds: readonly string[];
    readonly resourceSha256: readonly string[];
  }[];
}

export interface LanguageSyntaxCandidate {
  readonly entryId: string;
  readonly annotationKind: LanguageSyntaxAnnotationKind;
  readonly matchMode: "exact-sentence" | "morphology-lemma-upos-sequence";
  readonly tokens: readonly LanguageSyntaxCandidateToken[];
  readonly dependencies: readonly LanguageSyntaxDependency[];
  readonly constituents: readonly (LanguageSyntaxSpan & { readonly startUtf16: number; readonly endUtf16: number })[];
  readonly clauses: readonly (LanguageSyntaxSpan & { readonly startUtf16: number; readonly endUtf16: number })[];
  readonly connector?: LanguageSyntaxSpan & { readonly startUtf16: number; readonly endUtf16: number };
  readonly relation?: string;
  readonly construction?: string;
  readonly resourceId: string;
  readonly provenance: {
    readonly sourceReference: string;
    readonly reviewEvidenceReference: string;
    readonly reviewerReferences: readonly string[];
    readonly reviewedAt: string;
    readonly resourceSha256: string;
  };
}

export interface LanguageSyntaxSentenceResult {
  readonly index: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
  readonly status: "analyzed" | "ambiguous" | "unmatched";
  readonly candidates: readonly LanguageSyntaxCandidate[];
}

export interface LanguageSyntaxSuccess {
  readonly schemaVersion: typeof LANGUAGE_SYNTAX_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_SYNTAX_ENGINE_VERSION;
  readonly operation: "analyze-language-syntax";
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
    | "reviewed-exact-sentence-dependency-template-with-unicode-full-case-fold-and-whitespace-normalization"
    | "reviewed-exact-sentence-constituent-or-clause-template-with-unicode-full-case-fold-and-whitespace-normalization"
    | "reviewed-morphology-anchored-same-lemma-upos-sequence"
    | "unmatched-no-reviewed-template";
  readonly coverage: {
    readonly sentenceCount: number;
    readonly analyzedSentenceCount: number;
    readonly ambiguousSentenceCount: number;
    readonly unmatchedSentenceCount: number;
    readonly complete: boolean;
  };
  readonly sentences: readonly LanguageSyntaxSentenceResult[];
  readonly warnings: readonly string[];
  readonly limitations: readonly string[];
}

export interface LanguageSyntaxUnavailable {
  readonly schemaVersion: typeof LANGUAGE_SYNTAX_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_SYNTAX_ENGINE_VERSION;
  readonly operation: "analyze-language-syntax";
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
  readonly sentences: readonly [];
  readonly warning: "no-approved-syntax-resource-for-exact-variant";
  readonly limitations: readonly string[];
}

export interface LanguageSyntaxFailure {
  readonly schemaVersion: typeof LANGUAGE_SYNTAX_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_SYNTAX_ENGINE_VERSION;
  readonly operation: "analyze-language-syntax";
  readonly status: "rejected";
  readonly language: null;
  readonly source: null;
  readonly sentences: readonly [];
  readonly error: { readonly code: string; readonly message: string; readonly sentenceIndex?: number };
}

export type LanguageSyntaxResult =
  | LanguageSyntaxSuccess
  | LanguageSyntaxUnavailable
  | LanguageSyntaxFailure;

export interface LanguageSyntaxPackageAssetInput {
  readonly resourceId: string;
  readonly bytes: Uint8Array;
}

export interface LoadApprovedLanguageSyntaxPackageInput {
  readonly languageTag: string;
  readonly manifest: unknown;
  readonly assets: readonly LanguageSyntaxPackageAssetInput[];
}

export interface LanguageSyntaxPackageLoaded {
  readonly status: "loaded";
  readonly packageId: string;
  readonly languageTag: string;
  readonly entryCount: number;
  readonly resourceIntegrity: readonly {
    readonly resourceId: string;
    readonly sha256: string;
    readonly byteLength: number;
  }[];
  readonly entries: readonly LanguageSyntaxEntry[];
}

export interface LanguageSyntaxPackageBlocked {
  readonly status: "pending" | "unavailable" | "rejected";
  readonly packageId?: string;
  readonly languageTag: string;
  readonly entries: readonly [];
  readonly error: { readonly code: string; readonly message: string };
}

export type LanguageSyntaxPackageLoadResult =
  | LanguageSyntaxPackageLoaded
  | LanguageSyntaxPackageBlocked;

const LIMITATIONS = Object.freeze([
  "La ruta primaria compara oraciones completas con case folding Unicode y normalización de separadores White_Space equivalentes sobre recursos propios verificados.",
  "Solo las entradas que declaran explícitamente same-lemma-upos-sequence en un recurso revisado pueden reutilizar un árbol en otra flexión del mismo lema y la misma secuencia UPOS; requieren morfología única y alineada, al menos tres tokens léxicos y puntuación en las mismas fronteras.",
  "La generalización morfológica no sustituye un parser productivo: no acepta lemas diferentes, reordenamiento, tokenización distinta ni lecturas morfológicas ambiguas; conserva alternativas y se abstiene cuando no puede alinear spans o dependencias.",
  "Las relaciones son las anotaciones explícitas del recurso; una forma ambigua conserva todos los análisis y no se decide por contexto no disponible.",
  "La revisión del manifiesto y sus dos referencias de revisores son requisitos de admisión del recurso, pero no sustituyen la adjudicación lingüística ni certifican que las anotaciones sean correctas.",
  "Los spans relativos del paquete se proyectan a offsets UTF-16 absolutos mediante límites de grafema; si una expansión Unicode no permite proyectar un límite exacto, la anotación no se aplica."
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function onlyKeys(value: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(value).every(key => allowed.includes(key));
}

function validLabel(value: unknown, maximum = 512): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > maximum ||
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

function syntaxBlocked(
  status: LanguageSyntaxPackageBlocked["status"],
  languageTag: string,
  code: string,
  message: string,
  packageId?: string
): LanguageSyntaxPackageBlocked {
  return Object.freeze({
    status,
    ...(packageId === undefined ? {} : { packageId }),
    languageTag,
    entries: Object.freeze([]) as readonly [],
    error: Object.freeze({ code, message })
  });
}

function syntaxFailure(code: string, message: string, sentenceIndex?: number): LanguageSyntaxFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_SYNTAX_SCHEMA_VERSION,
    engineVersion: LANGUAGE_SYNTAX_ENGINE_VERSION,
    operation: "analyze-language-syntax",
    status: "rejected",
    language: null,
    source: null,
    sentences: Object.freeze([]) as readonly [],
    error: Object.freeze({ code, message, ...(sentenceIndex === undefined ? {} : { sentenceIndex }) })
  });
}

function validateDependencyTree(
  tokens: readonly LanguageSyntaxToken[],
  dependencies: readonly LanguageSyntaxDependency[]
): boolean {
  if (tokens.length === 0 || dependencies.length !== tokens.length) return false;
  const tokenIds = new Set(tokens.map(token => token.id));
  if (tokenIds.size !== tokens.length ||
      tokens.some((token, index) => token.id !== index + 1)) return false;
  const dependents = new Set<number>();
  const heads = new Map<number, number>();
  let roots = 0;
  for (const arc of dependencies) {
    if (!Number.isSafeInteger(arc.dependentId) || !tokenIds.has(arc.dependentId) ||
        !Number.isSafeInteger(arc.headId) || arc.headId < 0 ||
        (arc.headId !== 0 && !tokenIds.has(arc.headId)) ||
        arc.headId === arc.dependentId || !RELATION.test(arc.relation) ||
        dependents.has(arc.dependentId)) return false;
    dependents.add(arc.dependentId);
    heads.set(arc.dependentId, arc.headId);
    if (arc.headId === 0) roots++;
  }
  if (dependents.size !== tokens.length || roots !== 1) return false;
  for (const token of tokens) {
    const visited = new Set<number>();
    let cursor = token.id;
    while (cursor !== 0) {
      if (visited.has(cursor)) return false;
      visited.add(cursor);
      const parent = heads.get(cursor);
      if (parent === undefined) return false;
      cursor = parent;
    }
  }
  return true;
}

function validateSyntaxSpans(
  raw: unknown,
  sentence: string,
  options: { readonly allowOverlap: boolean; readonly maximum: number }
): readonly LanguageSyntaxSpan[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > options.maximum) return null;
  const spans: LanguageSyntaxSpan[] = [];
  let previousEnd = -1;
  for (const value of raw) {
    if (!isRecord(value) || !onlyKeys(value, ["text", "role", "startUtf16", "endUtf16"]) ||
        !validLabel(value.text, 4_096) || !validLabel(value.role, 128) ||
        !Number.isSafeInteger(value.startUtf16) || !Number.isSafeInteger(value.endUtf16) ||
        (value.startUtf16 as number) < 0 ||
        (value.endUtf16 as number) <= (value.startUtf16 as number) ||
        (value.endUtf16 as number) > sentence.length ||
        sentence.slice(value.startUtf16 as number, value.endUtf16 as number) !== value.text) return null;
    spans.push(Object.freeze({
      text: value.text,
      role: value.role,
      startUtf16: value.startUtf16 as number,
      endUtf16: value.endUtf16 as number
    }));
  }
  spans.sort((left, right) => left.startUtf16 - right.startUtf16 || right.endUtf16 - left.endUtf16);
  for (const span of spans) {
    // Fully nested spans are valid constituent/clause structure; crossing spans are not.
    if (!options.allowOverlap && span.startUtf16 < previousEnd && span.endUtf16 > previousEnd) return null;
    previousEnd = Math.max(previousEnd, span.endUtf16);
  }
  return Object.freeze(spans);
}

function validateSyntaxRow(
  raw: unknown,
  resource: {
    readonly resourceId: string;
    readonly sha256: string;
    readonly sourceReference: string;
    readonly reviewEvidenceReference: string;
    readonly reviewerReferences: readonly string[];
    readonly reviewedAt: string;
    readonly languageTag: string;
  },
  variantTag: string
): LanguageSyntaxEntry | null {
  if (!isRecord(raw) || !onlyKeys(raw, [
    "schemaVersion", "entryId", "variantTag", "sentence", "tokens", "dependencies",
    "constituents", "clauses", "connector", "relation", "construction", "generalizationMode"
  ]) || (raw.schemaVersion !== LANGUAGE_SYNTAX_SCHEMA_VERSION &&
    raw.schemaVersion !== LEGACY_LANGUAGE_SYNTAX_SCHEMA_VERSION) ||
      (raw.generalizationMode !== undefined &&
        (raw.schemaVersion !== LANGUAGE_SYNTAX_SCHEMA_VERSION ||
          raw.generalizationMode !== "same-lemma-upos-sequence")) ||
      !validLabel(raw.entryId, 128) || raw.variantTag !== variantTag ||
      !validLabel(raw.sentence, MAX_LANGUAGE_SYNTAX_SENTENCE_UNITS) ||
      (raw.tokens !== undefined && !Array.isArray(raw.tokens)) ||
      (raw.dependencies !== undefined && !Array.isArray(raw.dependencies))) return null;

  const sentence = raw.sentence;
  const tokenRows = (raw.tokens ?? []) as unknown[];
  const dependencyRows = (raw.dependencies ?? []) as unknown[];
  if (tokenRows.length > MAX_LANGUAGE_SYNTAX_TOKENS_PER_SENTENCE ||
      (tokenRows.length === 0 && dependencyRows.length > 0) ||
      (tokenRows.length > 0 && dependencyRows.length === 0)) return null;

  const tokens: LanguageSyntaxToken[] = [];
  let previousEnd = 0;
  for (let index = 0; index < tokenRows.length; index++) {
    const token = tokenRows[index];
    if (!isRecord(token) || !onlyKeys(token, [
      "id", "startUtf16", "endUtf16", "text", "lemma", "upos"
    ]) || token.id !== index + 1 ||
        !Number.isSafeInteger(token.startUtf16) || !Number.isSafeInteger(token.endUtf16) ||
        (token.startUtf16 as number) < previousEnd || (token.startUtf16 as number) < 0 ||
        (token.endUtf16 as number) <= (token.startUtf16 as number) ||
        (token.endUtf16 as number) > sentence.length ||
        typeof token.text !== "string" ||
        (token.endUtf16 as number) - (token.startUtf16 as number) !== token.text.length ||
        sentence.slice(token.startUtf16 as number, token.endUtf16 as number) !== token.text ||
        /\p{White_Space}/u.test(token.text) ||
        !validLabel(token.lemma, 512) ||
        typeof token.upos !== "string" || !UPOS.has(token.upos)) return null;
    previousEnd = token.endUtf16 as number;
    tokens.push(Object.freeze({
      id: token.id,
      startUtf16: token.startUtf16 as number,
      endUtf16: token.endUtf16 as number,
      text: token.text,
      lemma: token.lemma,
      upos: token.upos
    }));
  }

  const dependencies: LanguageSyntaxDependency[] = [];
  for (const arc of dependencyRows) {
    if (!isRecord(arc) || !onlyKeys(arc, ["dependentId", "headId", "relation"]) ||
        !Number.isSafeInteger(arc.dependentId) || !Number.isSafeInteger(arc.headId) ||
        typeof arc.relation !== "string") return null;
    dependencies.push(Object.freeze({
      dependentId: arc.dependentId as number,
      headId: arc.headId as number,
      relation: arc.relation
    }));
  }
  if (tokens.length > 0 && !validateDependencyTree(tokens, dependencies)) return null;

  const constituents = raw.constituents === undefined ? Object.freeze([]) :
    validateSyntaxSpans(raw.constituents, sentence, { allowOverlap: false, maximum: 128 });
  const clauses = raw.clauses === undefined ? Object.freeze([]) :
    validateSyntaxSpans(raw.clauses, sentence, { allowOverlap: false, maximum: 32 });
  if (constituents === null || clauses === null) return null;

  let connector: LanguageSyntaxSpan | undefined;
  if (raw.connector !== undefined) {
    const checkedConnector = validateSyntaxSpans([raw.connector], sentence, { allowOverlap: true, maximum: 1 });
    if (checkedConnector === null) return null;
    connector = checkedConnector[0];
  }
  if (raw.relation !== undefined &&
      (typeof raw.relation !== "string" || !RELATION.test(raw.relation))) return null;
  if (raw.construction !== undefined && !validLabel(raw.construction, 128)) return null;

  const hasDependencyTree = tokens.length > 0;
  const hasConstituents = constituents.length > 0;
  const hasClauseRelations = clauses.length > 0 && raw.relation !== undefined;
  if (!hasDependencyTree && !hasConstituents && !hasClauseRelations) return null;
  if (raw.connector !== undefined && !hasClauseRelations) return null;
  if (raw.generalizationMode !== undefined &&
      (!hasDependencyTree || tokens.filter(token => token.upos !== "PUNCT" && token.upos !== "SYM").length < 3)) {
    return null;
  }

  const annotationKind: LanguageSyntaxAnnotationKind =
    hasDependencyTree && (hasConstituents || hasClauseRelations) ? "hybrid" :
    hasDependencyTree ? "dependency-tree" :
    hasConstituents ? "constituent-spans" : "clause-relations";

  return Object.freeze({
    schemaVersion: raw.schemaVersion as LanguageSyntaxEntry["schemaVersion"],
    entryId: raw.entryId,
    languageTag: resource.languageTag,
    variantTag,
    sentence,
    annotationKind,
    tokens: Object.freeze(tokens),
    dependencies: Object.freeze(dependencies),
    constituents,
    clauses,
    ...(connector === undefined ? {} : { connector }),
    ...(raw.relation === undefined ? {} : { relation: raw.relation }),
    ...(raw.construction === undefined ? {} : { construction: raw.construction }),
    ...(raw.generalizationMode === undefined ? {} : {
      generalizationMode: "same-lemma-upos-sequence" as const
    }),
    resourceId: resource.resourceId,
    resourceSha256: resource.sha256,
    sourceReference: resource.sourceReference,
    reviewEvidenceReference: resource.reviewEvidenceReference,
    reviewerReferences: resource.reviewerReferences,
    reviewedAt: resource.reviewedAt
  });
}

async function* byteChunks(bytes: Uint8Array): AsyncIterable<Uint8Array> {
  for (let offset = 0; offset < bytes.length; offset += MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES) {
    yield bytes.slice(offset, offset + MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES);
  }
}

/** Loads project-authored syntax JSONL only after independent review and byte-integrity verification. */
export async function loadApprovedLanguageSyntaxFromPackage(
  input: unknown
): Promise<LanguageSyntaxPackageLoadResult> {
  try {
    if (!isRecord(input) || !onlyKeys(input, ["languageTag", "manifest", "assets"]) ||
        !validLabel(input.languageTag, 128) || !Array.isArray(input.assets)) {
      return syntaxBlocked("rejected", "und", "invalid-syntax-package-input", "Invalid syntax package input.");
    }
    const locale = resolveLanguageTag(input.languageTag);
    if (locale.status !== "catalogued") {
      return syntaxBlocked("rejected", input.languageTag, "unsupported-syntax-locale", "Unsupported exact locale.");
    }
    const checked = validateLanguageDataPackageManifest(input.manifest);
    if (checked.status !== "valid") {
      return syntaxBlocked("rejected", locale.canonicalTag,
        "invalid-language-data-package-" + checked.error.code, checked.error.message);
    }
    const manifest = checked.manifest;
    if (manifest.baseLanguage !== locale.baseLanguage ||
        !manifest.targetVariantTags.includes(locale.canonicalTag)) {
      return syntaxBlocked("rejected", locale.canonicalTag, "syntax-package-locale-mismatch",
        "Package does not declare the requested exact locale.", manifest.packageId);
    }
    if (manifest.resources.length === 0 || manifest.resources.some(resource =>
      resource.family !== "syntax" || resource.format !== "jsonl" ||
      resource.origin !== "project-authored")) {
      return syntaxBlocked("rejected", locale.canonicalTag, "syntax-package-family-or-origin-invalid",
        "This loader accepts only project-authored syntax JSONL resources.", manifest.packageId);
    }
    const resources = manifest.resources.filter(resource => resource.variantTags.includes(locale.canonicalTag));
    if (resources.length === 0) {
      return syntaxBlocked("unavailable", locale.canonicalTag, "syntax-resource-not-declared-for-variant",
        "No syntax resource is declared for the exact locale.", manifest.packageId);
    }
    if (resources.some(resource => resource.review.status === "rejected")) {
      return syntaxBlocked("rejected", locale.canonicalTag, "syntax-review-rejected",
        "A syntax resource review was rejected.", manifest.packageId);
    }
    if (resources.some(resource => resource.review.status !== "approved")) {
      return syntaxBlocked("pending", locale.canonicalTag, "syntax-review-pending",
        "Syntax resources still await independent review.", manifest.packageId);
    }

    const bytesById = new Map<string, Uint8Array>();
    let totalBytes = 0;
    for (const raw of input.assets as unknown[]) {
      if (!isRecord(raw) || !onlyKeys(raw, ["resourceId", "bytes"]) ||
          !validLabel(raw.resourceId, 128) || !(raw.bytes instanceof Uint8Array) ||
          bytesById.has(raw.resourceId)) {
        return syntaxBlocked("rejected", locale.canonicalTag, "syntax-asset-invalid",
          "Assets require unique resource IDs and Uint8Array bytes.", manifest.packageId);
      }
      const bytes = new Uint8Array(raw.bytes);
      if (bytes.byteLength === 0 || bytes.byteLength > MAX_LANGUAGE_SYNTAX_RESOURCE_BYTES) {
        return syntaxBlocked("rejected", locale.canonicalTag, "syntax-resource-byte-budget-exceeded",
          "A syntax resource is empty or exceeds the byte budget.", manifest.packageId);
      }
      totalBytes += bytes.byteLength;
      if (totalBytes > MAX_LANGUAGE_SYNTAX_PACKAGE_BYTES) {
        return syntaxBlocked("rejected", locale.canonicalTag, "syntax-package-byte-budget-exceeded",
          "The syntax package exceeds the total byte budget.", manifest.packageId);
      }
      bytesById.set(raw.resourceId, bytes);
    }

    const streams = [...bytesById].map(([resourceId, bytes]) =>
      Object.freeze({ resourceId, chunks: byteChunks(bytes) }));
    const integrity = await verifyLanguageDataPackageAssets({
      manifest,
      assets: Object.freeze(streams),
      limits: {
        maxResourceBytes: MAX_LANGUAGE_SYNTAX_RESOURCE_BYTES,
        maxTotalBytes: MAX_LANGUAGE_SYNTAX_PACKAGE_BYTES,
        maxChunks: Math.ceil(MAX_LANGUAGE_SYNTAX_RESOURCE_BYTES / MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES),
        maxChunkBytes: MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES
      }
    });
    if (integrity.status !== "verified") {
      return syntaxBlocked(integrity.status === "unavailable" ? "unavailable" : "rejected",
        locale.canonicalTag,
        integrity.status === "mismatch" ? "syntax-resource-integrity-mismatch" : integrity.error.code,
        integrity.status === "mismatch" ? "Actual syntax bytes do not match manifest size/SHA-256." : integrity.error.message,
        manifest.packageId);
    }

    const entries: LanguageSyntaxEntry[] = [];
    const entryIds = new Set<string>();
    for (const resource of resources) {
      const bytes = bytesById.get(resource.resourceId);
      if (bytes === undefined) {
        return syntaxBlocked("unavailable", locale.canonicalTag, "syntax-resource-asset-missing",
          "A declared syntax resource has no verified bytes.", manifest.packageId);
      }
      let jsonl: string;
      try { jsonl = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes); }
      catch {
        return syntaxBlocked("rejected", locale.canonicalTag, "syntax-resource-invalid-utf8",
          "Syntax JSONL is not valid UTF-8.", manifest.packageId);
      }
      if (jsonl.startsWith("\uFEFF") || !jsonl.endsWith("\n")) {
        return syntaxBlocked("rejected", locale.canonicalTag, "syntax-jsonl-encoding-invalid",
          "Syntax JSONL must not have a BOM and must end in LF.", manifest.packageId);
      }
      const lines = jsonl.slice(0, -1).split("\n");
      if (lines.length > MAX_LANGUAGE_SYNTAX_ENTRIES) {
        return syntaxBlocked("rejected", locale.canonicalTag, "syntax-entry-limit-exceeded",
          "Syntax JSONL has too many entries.", manifest.packageId);
      }
      for (const line of lines) {
        if (line.length === 0) {
          return syntaxBlocked("rejected", locale.canonicalTag, "syntax-jsonl-blank-line",
            "Blank syntax JSONL lines are not allowed.", manifest.packageId);
        }
        let row: unknown;
        try { row = JSON.parse(line) as unknown; }
        catch {
          return syntaxBlocked("rejected", locale.canonicalTag, "syntax-jsonl-invalid-line",
            "A syntax JSONL row is not valid JSON.", manifest.packageId);
        }
        const entry = validateSyntaxRow(row, {
          resourceId: resource.resourceId,
          sha256: resource.sha256,
          sourceReference: resource.sourceReference,
          reviewEvidenceReference: resource.review.evidenceReference,
          reviewerReferences: resource.review.reviewerReferences,
          reviewedAt: resource.review.reviewedAt!,
          languageTag: manifest.baseLanguage
        }, locale.canonicalTag);
        if (entry === null) {
          return syntaxBlocked("rejected", locale.canonicalTag, "syntax-entry-invalid",
            "A syntax entry has invalid tokens, spans, dependencies or tree structure.", manifest.packageId);
        }
        if (entryIds.has(entry.entryId)) {
          return syntaxBlocked("rejected", locale.canonicalTag, "syntax-entry-id-duplicate",
            "Duplicate syntax entry ID.", manifest.packageId);
        }
        entryIds.add(entry.entryId);
        entries.push(entry);
      }
    }
    if (entries.length === 0) {
      return syntaxBlocked("unavailable", locale.canonicalTag, "syntax-variant-has-no-entries",
        "No sentence templates exist for the exact locale.", manifest.packageId);
    }
    const frozen = Object.freeze(entries);
    const caseFoldMode: UnicodeCaseFoldMode = locale.baseLanguage === "tr" ? "turkic" : "default";
    const foldedIndexMutable = new Map<string, LanguageSyntaxEntry[]>();
    for (const entry of frozen) {
      const key = entry.variantTag + "\u0000" + foldUnicodeCase(entry.sentence, caseFoldMode);
      const group = foldedIndexMutable.get(key);
      if (group === undefined) foldedIndexMutable.set(key, [entry]);
      else group.push(entry);
    }
    const foldedIndex = new Map<string, readonly LanguageSyntaxEntry[]>(
      [...foldedIndexMutable].map(([key, group]) => [key, Object.freeze([...group])])
    );
    VERIFIED_SYNTAX_ENTRY_COLLECTIONS.add(frozen);
    VERIFIED_SYNTAX_FOLDED_INDEX.set(frozen, foldedIndex);
    return Object.freeze({
      status: "loaded",
      packageId: manifest.packageId,
      languageTag: locale.canonicalTag,
      entryCount: frozen.length,
      resourceIntegrity: Object.freeze(integrity.resources.filter(item =>
        resources.some(resource => resource.resourceId === item.resourceId)
      ).map(item => Object.freeze({
        resourceId: item.resourceId,
        sha256: item.actualSha256,
        byteLength: item.actualByteLength
      }))),
      entries: frozen
    });
  } catch {
    const tag = isRecord(input) && typeof input.languageTag === "string" ? input.languageTag : "und";
    return syntaxBlocked("rejected", tag, "syntax-package-processing-failed",
      "Syntax package could not be validated safely.");
  }
}


interface MorphologyAnchoredSyntaxAnalysis {
  readonly lemma: string;
  readonly upos: string;
  readonly morphologyEvidence: NonNullable<LanguageSyntaxCandidateToken["morphologyEvidence"]>;
}

interface MorphologyAnchoredSyntaxToken {
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
  readonly analyses: readonly MorphologyAnchoredSyntaxAnalysis[];
}

function hasLexicalCharacters(value: string): boolean {
  return /[\p{Letter}\p{Mark}\p{Number}]/u.test(value);
}

function punctuationSignature(value: string): string {
  return [...value.matchAll(/[\p{P}\p{S}]/gu)].map(match => match[0]).join("");
}

/**
 * Accepts only a successful morphology result from the same exact locale and
 * source window. Every lexical character in the sentence must be covered by
 * one unique, non-overlapping morphological token.
 */
function getMorphologyAnchoredTokens(
  value: unknown,
  text: string,
  startUtf16: number,
  languageTag: string,
  baseLanguage: string
): readonly MorphologyAnchoredSyntaxToken[] | null {
  if (!isRecord(value) ||
      (value.status !== "complete" && value.status !== "partial") ||
      !isRecord(value.language) || value.language.tag !== languageTag ||
      value.language.baseLanguage !== baseLanguage ||
      !isRecord(value.source) || !Array.isArray(value.tokens)) {
    return null;
  }
  const sourceStart = value.source.startUtf16;
  const sourceEnd = value.source.endUtf16;
  const sourceLength = value.source.textLengthUtf16;
  if (typeof sourceStart !== "number" || !Number.isSafeInteger(sourceStart) ||
      typeof sourceEnd !== "number" || !Number.isSafeInteger(sourceEnd) ||
      typeof sourceLength !== "number" || !Number.isSafeInteger(sourceLength) ||
      sourceStart < 0 || sourceEnd !== sourceStart + sourceLength ||
      sourceStart > startUtf16 || sourceEnd < startUtf16 + text.length) return null;

  const morphology = value as unknown as LanguageMorphologySuccess;
  const endUtf16 = startUtf16 + text.length;
  const sourceTokens: Array<{
    readonly startLocal: number;
    readonly endLocal: number;
    readonly lexical?: MorphologyAnchoredSyntaxToken;
  }> = [];
  let previousEnd = startUtf16;

  for (const token of morphology.tokens) {
    if (!Number.isSafeInteger(token.startUtf16) || !Number.isSafeInteger(token.endUtf16) ||
        token.startUtf16 < morphology.source.startUtf16 ||
        token.endUtf16 <= token.startUtf16 || token.endUtf16 > morphology.source.endUtf16 ||
        typeof token.surfaceForm !== "string" ||
        token.endUtf16 - token.startUtf16 !== token.surfaceForm.length) return null;

    const intersectsSentence = token.startUtf16 < endUtf16 && token.endUtf16 > startUtf16;
    if (!intersectsSentence) continue;
    if (token.startUtf16 < startUtf16 || token.endUtf16 > endUtf16 ||
        token.startUtf16 < previousEnd) return null;

    const startLocal = token.startUtf16 - startUtf16;
    const endLocal = token.endUtf16 - startUtf16;
    if (text.slice(startLocal, endLocal) !== token.surfaceForm) return null;
    previousEnd = token.endUtf16;

    if (!hasLexicalCharacters(token.surfaceForm)) {
      sourceTokens.push({ startLocal, endLocal });
      continue;
    }
    if ((token.status !== "analyzed" && token.status !== "ambiguous") ||
        token.candidates.length === 0) return null;
    const analyses: MorphologyAnchoredSyntaxAnalysis[] = [];
    for (const analysis of token.candidates) {
      if (!UPOS.has(analysis.upos) || analysis.upos === "PUNCT" || analysis.upos === "SYM" ||
          typeof analysis.lemma !== "string" || analysis.lemma.length === 0 ||
          !Array.isArray(analysis.entryIds) || !Array.isArray(analysis.resourceIds) ||
          !Array.isArray(analysis.provenance) || typeof analysis.featureBundle !== "string" ||
          !isRecord(analysis.features)) return null;
      analyses.push(Object.freeze({
        lemma: analysis.lemma,
        upos: analysis.upos,
        morphologyEvidence: Object.freeze({
          entryIds: Object.freeze([...analysis.entryIds]),
          resourceIds: Object.freeze([...analysis.resourceIds]),
          resourceSha256: Object.freeze([...new Set(analysis.provenance.map(item => item.resourceSha256))]),
          featureBundle: analysis.featureBundle,
          features: analysis.features
        })
      }));
    }
    sourceTokens.push({
      startLocal,
      endLocal,
      lexical: Object.freeze({
        startUtf16: token.startUtf16,
        endUtf16: token.endUtf16,
        text: token.surfaceForm,
        analyses: Object.freeze(analyses)
      })
    });
  }

  // A missing or unknown word must not be silently skipped while reusing a tree.
  let coveredEndLocal = 0;
  for (const token of sourceTokens) {
    if (hasLexicalCharacters(text.slice(coveredEndLocal, token.startLocal))) return null;
    coveredEndLocal = token.endLocal;
  }
  if (hasLexicalCharacters(text.slice(coveredEndLocal))) return null;

  const lexicalTokens = sourceTokens
    .filter(token => token.lexical !== undefined)
    .map(token => token.lexical!);
  return lexicalTokens.length >= 3 ? Object.freeze(lexicalTokens) : null;
}

function projectPatternSpan(
  span: LanguageSyntaxSpan,
  templateTokens: readonly LanguageSyntaxToken[],
  sourceTokens: readonly MorphologyAnchoredSyntaxToken[],
  sourceText: string,
  sourceStartUtf16: number
): (LanguageSyntaxSpan & { readonly startUtf16: number; readonly endUtf16: number }) | null {
  const selected: number[] = [];
  for (let index = 0; index < templateTokens.length; index++) {
    const token = templateTokens[index]!;
    const overlaps = token.startUtf16 < span.endUtf16 && token.endUtf16 > span.startUtf16;
    if (!overlaps) continue;
    if (token.startUtf16 < span.startUtf16 || token.endUtf16 > span.endUtf16) return null;
    selected.push(index);
  }
  if (selected.length === 0) return null;
  const first = selected[0]!;
  const last = selected[selected.length - 1]!;
  if (selected.length !== last - first + 1) return null;
  const sourceStart = sourceTokens[first]!.startUtf16;
  const sourceEnd = sourceTokens[last]!.endUtf16;
  return Object.freeze({
    ...span,
    text: sourceText.slice(sourceStart - sourceStartUtf16, sourceEnd - sourceStartUtf16),
    startUtf16: sourceStart,
    endUtf16: sourceEnd
  });
}

function morphologyAnchoredCandidate(
  entry: LanguageSyntaxEntry,
  text: string,
  startUtf16: number,
  sourceTokens: readonly MorphologyAnchoredSyntaxToken[]
): LanguageSyntaxCandidate | null {
  if (entry.generalizationMode !== "same-lemma-upos-sequence" ||
      entry.dependencies.length === 0) return null;
  const templateTokens = entry.tokens.filter(token =>
    token.upos !== "PUNCT" && token.upos !== "SYM"
  );
  if (templateTokens.length < 3 || templateTokens.length !== sourceTokens.length) return null;

  const caseFoldMode: UnicodeCaseFoldMode = entry.languageTag === "tr" ? "turkic" : "default";
  const compatibleAnalyses: readonly MorphologyAnchoredSyntaxAnalysis[][] = templateTokens.map((template, index) => {
    const source = sourceTokens[index]!;
    return source.analyses.filter(analysis =>
      template.upos === analysis.upos &&
      foldUnicodeCase(template.lemma, caseFoldMode) === foldUnicodeCase(analysis.lemma, caseFoldMode)
    );
  });
  if (compatibleAnalyses.some(analyses => analyses.length === 0)) return null;

  // The punctuation sequence must remain attached to the same lexical boundaries.
  const templatePunctuation = punctuationSignatureForTokens(entry.sentence, templateTokens);
  const sourcePunctuation = punctuationSignatureForTokens(text, sourceTokens.map(token => ({
    startUtf16: token.startUtf16 - startUtf16,
    endUtf16: token.endUtf16 - startUtf16
  })));
  if (templatePunctuation !== sourcePunctuation) return null;

  const candidateTokens: LanguageSyntaxCandidateToken[] = sourceTokens.map((token, index) => {
    const template = templateTokens[index]!;
    const compatible = compatibleAnalyses[index]!;
    const evidenceAlternatives = token.analyses.map(analysis => Object.freeze({
      lemma: analysis.lemma,
      upos: analysis.upos,
      ...analysis.morphologyEvidence,
      syntaxCompatibility: compatible.includes(analysis) ? "compatible" as const : "incompatible" as const
    }));
    return Object.freeze({
      id: index + 1,
      startUtf16: token.startUtf16,
      endUtf16: token.endUtf16,
      text: token.text,
      lemma: template.lemma,
      upos: template.upos,
      ...(compatible.length === 1 ? {
        morphologyEvidence: compatible[0]!.morphologyEvidence
      } : {}),
      ...(evidenceAlternatives.length > 1 ? {
        morphologyAlternatives: Object.freeze(evidenceAlternatives)
      } : {})
    });
  });

  const lexicalTokenIds = new Map<number, number>(
    templateTokens.map((token, index) => [token.id, index + 1])
  );
  const dependencyByDependent = new Map<number, LanguageSyntaxDependency>(
    entry.dependencies.map(arc => [arc.dependentId, arc])
  );
  const dependencies: LanguageSyntaxDependency[] = [];
  for (const token of templateTokens) {
    const original = dependencyByDependent.get(token.id);
    if (original === undefined) return null;
    let headId = original.headId;
    let hops = 0;
    while (headId !== 0 && !lexicalTokenIds.has(headId)) {
      const parent = dependencyByDependent.get(headId);
      if (parent === undefined || ++hops > entry.tokens.length) return null;
      headId = parent.headId;
    }
    dependencies.push(Object.freeze({
      dependentId: lexicalTokenIds.get(token.id)!,
      headId: headId === 0 ? 0 : lexicalTokenIds.get(headId)!,
      relation: original.relation
    }));
  }
  if (!validateDependencyTree(candidateTokens, dependencies)) return null;

  const mapSpan = (span: LanguageSyntaxSpan) =>
    projectPatternSpan(span, templateTokens, sourceTokens, text, startUtf16);
  const constituents = entry.constituents.map(mapSpan);
  const clauses = entry.clauses.map(mapSpan);
  const connector = entry.connector === undefined ? undefined : mapSpan(entry.connector);
  if (constituents.some(item => item === null) || clauses.some(item => item === null) ||
      (entry.connector !== undefined && connector === null)) return null;

  return Object.freeze({
    entryId: entry.entryId,
    annotationKind: entry.annotationKind,
    matchMode: "morphology-lemma-upos-sequence",
    tokens: Object.freeze(candidateTokens),
    dependencies: Object.freeze(dependencies),
    constituents: Object.freeze(constituents as (LanguageSyntaxSpan & {
      readonly startUtf16: number; readonly endUtf16: number
    })[]),
    clauses: Object.freeze(clauses as (LanguageSyntaxSpan & {
      readonly startUtf16: number; readonly endUtf16: number
    })[]),
    ...(connector === undefined || connector === null ? {} : { connector }),
    ...(entry.relation === undefined ? {} : { relation: entry.relation }),
    ...(entry.construction === undefined ? {} : { construction: entry.construction }),
    resourceId: entry.resourceId,
    provenance: Object.freeze({
      sourceReference: entry.sourceReference,
      reviewEvidenceReference: entry.reviewEvidenceReference,
      reviewerReferences: entry.reviewerReferences,
      reviewedAt: entry.reviewedAt,
      resourceSha256: entry.resourceSha256
    })
  });
}

function punctuationSignatureForTokens(
  text: string,
  tokens: readonly { readonly startUtf16: number; readonly endUtf16: number }[]
): string {
  const signatures: string[] = [];
  let previousEnd = 0;
  for (const token of tokens) {
    if (token.startUtf16 < previousEnd || token.endUtf16 <= token.startUtf16 ||
        token.endUtf16 > text.length) return "\u0000invalid";
    signatures.push(punctuationSignature(text.slice(previousEnd, token.startUtf16)));
    signatures.push(punctuationSignature(text.slice(token.startUtf16, token.endUtf16)));
    previousEnd = token.endUtf16;
  }
  signatures.push(punctuationSignature(text.slice(previousEnd)));
  return signatures.join("\u0000");
}

export function analyzeLanguageSyntax(input: unknown): LanguageSyntaxResult {
  if (!isRecord(input) || !onlyKeys(input, ["languageTag", "startUtf16", "text", "entries", "morphology"]) ||
      (input.morphology !== undefined && !isRecord(input.morphology)) ||
      typeof input.languageTag !== "string" || !Number.isSafeInteger(input.startUtf16) ||
      (input.startUtf16 as number) < 0 || typeof input.text !== "string" ||
      input.text.length > MAX_LANGUAGE_SYNTAX_SENTENCE_UNITS ||
      !Array.isArray(input.entries) || input.entries.length === 0 ||
      input.entries.length > MAX_LANGUAGE_SYNTAX_ENTRIES ||
      !VERIFIED_SYNTAX_ENTRY_COLLECTIONS.has(input.entries as object)) {
    return syntaxFailure("invalid-syntax-input",
      "Syntax analysis requires an exact locale, a sentence span and entries from a verified syntax package.");
  }
  const locale = resolveLanguageTag(input.languageTag);
  if (locale.status !== "catalogued") {
    return syntaxFailure("unsupported-syntax-locale", "The syntax locale is not catalogued.");
  }
  const text = input.text;
  const startUtf16 = input.startUtf16 as number;
  const endUtf16 = startUtf16 + text.length;
  const localeEntries = (input.entries as readonly LanguageSyntaxEntry[]).filter(entry =>
    entry.languageTag === locale.baseLanguage && entry.variantTag === locale.canonicalTag
  );
  if (localeEntries.length === 0) {
    const source = Object.freeze({ startUtf16, endUtf16, textLengthUtf16: text.length });
    return Object.freeze({
      schemaVersion: LANGUAGE_SYNTAX_SCHEMA_VERSION,
      engineVersion: LANGUAGE_SYNTAX_ENGINE_VERSION,
      operation: "analyze-language-syntax",
      status: "unavailable",
      language: Object.freeze({ tag: locale.canonicalTag, baseLanguage: locale.baseLanguage, resolution: "exact-variant" }),
      source,
      sentences: Object.freeze([]) as readonly [],
      warning: "no-approved-syntax-resource-for-exact-variant",
      limitations: LIMITATIONS
    });
  }
  const caseFoldMode: UnicodeCaseFoldMode = locale.baseLanguage === "tr" ? "turkic" : "default";
  const sourceFolded = foldSentenceWithBoundaries(text, caseFoldMode);
  if (sourceFolded === null) {
    return syntaxFailure("syntax-grapheme-boundary-map-unavailable",
      "The source sentence could not be segmented into safe grapheme boundaries.");
  }
  const foldedIndex = VERIFIED_SYNTAX_FOLDED_INDEX.get(input.entries as object);
  if (foldedIndex === undefined) {
    return syntaxFailure("syntax-folded-index-unavailable",
      "The verified syntax package is missing its Unicode lookup index.");
  }
  const matching = foldedIndex.get(locale.canonicalTag + "\u0000" + sourceFolded.foldedText) ?? [];
  const candidates: LanguageSyntaxCandidate[] = [];
  for (const entry of matching) {
    const entryFolded = foldSentenceWithBoundaries(entry.sentence, caseFoldMode);
    if (entryFolded === null || entryFolded.foldedText !== sourceFolded.foldedText) continue;
    const mapSpan = (span: LanguageSyntaxSpan) => {
      const mapped = mapSyntaxSourceSpan(
        span, entryFolded.originalToFoldedBoundary, sourceFolded.foldedToOriginalBoundary, text, startUtf16
      );
      if (mapped === null) return null;
      return Object.freeze({
        ...span,
        text: text.slice(mapped.localStart, mapped.localEnd),
        startUtf16: mapped.startUtf16,
        endUtf16: mapped.endUtf16
      });
    };
    const mappedTokens = entry.tokens.map(token => {
      const mapped = mapSyntaxSourceSpan(
        token, entryFolded.originalToFoldedBoundary, sourceFolded.foldedToOriginalBoundary, text, startUtf16
      );
      if (mapped === null) return null;
      return Object.freeze({
        ...token,
        text: text.slice(mapped.localStart, mapped.localEnd),
        startUtf16: mapped.startUtf16,
        endUtf16: mapped.endUtf16
      });
    });
    const mappedConstituents = entry.constituents.map(mapSpan);
    const mappedClauses = entry.clauses.map(mapSpan);
    const mappedConnector = entry.connector === undefined ? undefined : mapSpan(entry.connector);
    if (mappedTokens.some(item => item === null) ||
        mappedConstituents.some(item => item === null) ||
        mappedClauses.some(item => item === null) ||
        (entry.connector !== undefined && mappedConnector === null)) continue;
    candidates.push(Object.freeze({
      entryId: entry.entryId,
      annotationKind: entry.annotationKind,
      tokens: Object.freeze(mappedTokens as NonNullable<(typeof mappedTokens)[number]>[]),
      dependencies: entry.dependencies,
      constituents: Object.freeze(mappedConstituents as NonNullable<(typeof mappedConstituents)[number]>[]),
      clauses: Object.freeze(mappedClauses as NonNullable<(typeof mappedClauses)[number]>[]),
      ...(mappedConnector === undefined || mappedConnector === null ? {} : { connector: mappedConnector }),
      ...(entry.relation === undefined ? {} : { relation: entry.relation }),
      ...(entry.construction === undefined ? {} : { construction: entry.construction }),
      resourceId: entry.resourceId,
      matchMode: "exact-sentence",
      provenance: Object.freeze({
        sourceReference: entry.sourceReference,
        reviewEvidenceReference: entry.reviewEvidenceReference,
        reviewerReferences: entry.reviewerReferences,
        reviewedAt: entry.reviewedAt,
        resourceSha256: entry.resourceSha256
      })
    }));
  }

  if (candidates.length === 0 && input.morphology !== undefined &&
      localeEntries.some(entry => entry.generalizationMode === "same-lemma-upos-sequence")) {
    const morphologyTokens = getMorphologyAnchoredTokens(
      input.morphology, text, startUtf16, locale.canonicalTag, locale.baseLanguage
    );
    if (morphologyTokens !== null) {
      for (const entry of localeEntries) {
        const candidate = morphologyAnchoredCandidate(entry, text, startUtf16, morphologyTokens);
        if (candidate !== null) candidates.push(candidate);
      }
    }
  }

  const morphologyAmbiguous = candidates.some(candidate =>
    candidate.tokens.some(token => (token.morphologyAlternatives?.length ?? 0) > 1)
  );
  const status = candidates.length === 0 ? "unmatched" :
    candidates.length === 1 && !morphologyAmbiguous ? "analyzed" : "ambiguous";
  const sentence = Object.freeze({
    index: 0,
    startUtf16,
    endUtf16,
    text,
    status,
    candidates: Object.freeze(candidates)
  });
  const complete = status === "analyzed";
  return Object.freeze({
    schemaVersion: LANGUAGE_SYNTAX_SCHEMA_VERSION,
    engineVersion: LANGUAGE_SYNTAX_ENGINE_VERSION,
    operation: "analyze-language-syntax",
    status: complete ? "complete" : "partial",
    language: Object.freeze({ tag: locale.canonicalTag, baseLanguage: locale.baseLanguage, resolution: "exact-variant" }),
    source: Object.freeze({ startUtf16, endUtf16, textLengthUtf16: text.length }),
    method: candidates.length === 0
      ? "unmatched-no-reviewed-template"
      : candidates.every(candidate => candidate.matchMode === "morphology-lemma-upos-sequence")
        ? "reviewed-morphology-anchored-same-lemma-upos-sequence"
        : candidates.every(candidate => candidate.annotationKind === "dependency-tree")
          ? "reviewed-exact-sentence-dependency-template-with-unicode-full-case-fold-and-whitespace-normalization"
          : "reviewed-exact-sentence-constituent-or-clause-template-with-unicode-full-case-fold-and-whitespace-normalization",
    coverage: Object.freeze({
      sentenceCount: 1,
      analyzedSentenceCount: status === "analyzed" ? 1 : 0,
      ambiguousSentenceCount: status === "ambiguous" ? 1 : 0,
      unmatchedSentenceCount: status === "unmatched" ? 1 : 0,
      complete
    }),
    sentences: Object.freeze([sentence]),
    warnings: Object.freeze([
      ...(candidates.length > 1 ? ["multiple-reviewed-syntax-annotations-match-the-same-sentence"] : []),
      ...(morphologyAmbiguous ? ["syntax-preserves-multiple-morphology-readings"] : []),
      ...(status === "unmatched" ? ["sentence-not-covered-by-approved-syntax-template"] : []),
      ...(status === "unmatched" && input.morphology !== undefined &&
        localeEntries.some(entry => entry.generalizationMode === "same-lemma-upos-sequence")
        ? ["morphology-evidence-insufficient-for-reviewed-syntax-generalization"] : [])
    ]),
    limitations: LIMITATIONS
  });
}
