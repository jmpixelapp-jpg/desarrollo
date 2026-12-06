/**
 * RUNTIME-30 contextual meaning layer.
 *
 * Scores reviewed, project-authored sense candidates against cues in the target
 * sentence or an explicitly supplied paragraph window. It never manufactures a meaning: candidates come only from a
 * verified first-party package, evidence spans point to source text, and
 * unresolved readings remain explicit.
 */
import {
  validateLanguageDataPackageManifest,
  verifyLanguageDataPackageAssets,
  MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES
} from "./language-data-package.js";
import { resolveLanguageTag } from "./language-catalog.js";
import { normalizeUnicodeCanonical } from "./unicode-canonical-normalization.js";
import { foldUnicodeCase } from "./unicode-case-fold.js";
import { segmentExtendedGraphemes } from "./unicode-grapheme-segmentation.js";
import { isUnicodeLetterMarkNumberCodePoint } from "./unicode-text-properties.js";

export const LANGUAGE_SEMANTIC_CONTEXT_SCHEMA_VERSION = "1.1.0" as const;
export const LANGUAGE_SEMANTIC_CONTEXT_ENGINE_VERSION = "0.4.0" as const;
export const MAX_LANGUAGE_SEMANTIC_CONTEXT_ENTRIES = 100_000;
export const MAX_LANGUAGE_SEMANTIC_CONTEXT_TEXT_UNITS = 16_384;
export const MAX_LANGUAGE_SEMANTIC_CONTEXT_WINDOW_UNITS = 65_536;
export const MAX_LANGUAGE_SEMANTIC_CONTEXT_RESOURCE_BYTES = 16 * 1024 * 1024;
export const MAX_LANGUAGE_SEMANTIC_CONTEXT_PACKAGE_BYTES = 32 * 1024 * 1024;
export const MAX_LANGUAGE_SEMANTIC_CONTEXT_CUES_PER_ENTRY = 24;

const UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u;
const NO_SPACE_BOUNDARY_LANGUAGES = new Set(["zh", "ja", "th"]);
const VERIFIED_COLLECTIONS = new WeakSet<object>();

export interface LanguageSemanticContextEntry {
  readonly schemaVersion: typeof LANGUAGE_SEMANTIC_CONTEXT_SCHEMA_VERSION;
  readonly entryId: string;
  readonly languageTag: string;
  readonly variantTag: string;
  readonly surfaceForm: string;
  readonly senseId: string;
  readonly senseLabel: string;
  readonly semanticDomain: string;
  readonly contextCues: readonly string[];
  readonly counterCues: readonly string[];
  readonly minimumEvidenceHits: number;
  /** Minimum lead over the next candidate score required for a resolved sense. Defaults to 1. */
  readonly minimumScoreMargin?: number;
  /** Optional maximum gap from the target occurrence to a cue, in source UTF-16 units. */
  readonly maxCueDistanceUtf16?: number;
  readonly resourceId: string;
  readonly resourceSha256: string;
  readonly sourceReference: string;
  readonly reviewEvidenceReference: string;
  readonly reviewerReferences: readonly string[];
  readonly reviewedAt: string;
}

export interface LanguageSemanticContextCueEvidence {
  readonly cue: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
}

export interface LanguageSemanticContextCandidate {
  readonly entryId: string;
  readonly senseId: string;
  readonly senseLabel: string;
  readonly semanticDomain: string;
  readonly score: number;
  readonly positiveCueHits: number;
  readonly counterCueHits: number;
  readonly positiveEvidence: readonly LanguageSemanticContextCueEvidence[];
  readonly counterEvidence: readonly LanguageSemanticContextCueEvidence[];
  readonly minimumEvidenceHits: number;
  readonly minimumScoreMargin: number;
  readonly maxCueDistanceUtf16?: number;
  readonly provenance: {
    readonly resourceId: string;
    readonly resourceSha256: string;
    readonly sourceReference: string;
    readonly reviewEvidenceReference: string;
    readonly reviewerReferences: readonly string[];
    readonly reviewedAt: string;
  };
}

export interface LanguageSemanticContextOccurrence {
  readonly surfaceForm: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly decision: "resolved" | "ambiguous" | "abstained";
  readonly selectedSenseId: string | null;
  readonly candidates: readonly LanguageSemanticContextCandidate[];
  readonly reason:
    | "context-evidence-selects-one-sense"
    | "competing-senses-have-equal-evidence"
    | "competing-senses-do-not-meet-required-score-margin"
    | "insufficient-context-evidence";
}

export interface LanguageSemanticContextSuccess {
  readonly schemaVersion: typeof LANGUAGE_SEMANTIC_CONTEXT_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_SEMANTIC_CONTEXT_ENGINE_VERSION;
  readonly operation: "analyze-language-semantic-context";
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
  readonly contextWindow: {
    readonly startUtf16: number;
    readonly endUtf16: number;
    readonly textLengthUtf16: number;
    readonly scope: "target-sentence" | "provided-context-window";
  };
  readonly method: "reviewed-context-cue-score-with-explicit-abstention-and-score-margin";
  readonly coverage: {
    readonly occurrenceCount: number;
    readonly resolvedCount: number;
    readonly ambiguousCount: number;
    readonly abstainedCount: number;
    readonly complete: boolean;
  };
  readonly occurrences: readonly LanguageSemanticContextOccurrence[];
  readonly warnings: readonly string[];
  readonly limitations: readonly string[];
}

export interface LanguageSemanticContextUnavailable {
  readonly schemaVersion: typeof LANGUAGE_SEMANTIC_CONTEXT_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_SEMANTIC_CONTEXT_ENGINE_VERSION;
  readonly operation: "analyze-language-semantic-context";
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
  readonly coverage: {
    readonly occurrenceCount: 0;
    readonly resolvedCount: 0;
    readonly ambiguousCount: 0;
    readonly abstainedCount: 0;
    readonly complete: false;
  };
  readonly occurrences: readonly [];
  readonly warning: "no-approved-semantic-context-resource-for-exact-variant";
  readonly limitations: readonly string[];
}

export interface LanguageSemanticContextFailure {
  readonly schemaVersion: typeof LANGUAGE_SEMANTIC_CONTEXT_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_SEMANTIC_CONTEXT_ENGINE_VERSION;
  readonly operation: "analyze-language-semantic-context";
  readonly status: "rejected";
  readonly language: null;
  readonly source: null;
  readonly coverage: {
    readonly occurrenceCount: 0;
    readonly resolvedCount: 0;
    readonly ambiguousCount: 0;
    readonly abstainedCount: 0;
    readonly complete: false;
  };
  readonly occurrences: readonly [];
  readonly error: { readonly code: string; readonly message: string };
}

export type LanguageSemanticContextResult =
  | LanguageSemanticContextSuccess
  | LanguageSemanticContextUnavailable
  | LanguageSemanticContextFailure;

export interface LanguageSemanticContextPackageAssetInput {
  readonly resourceId: string;
  readonly bytes: Uint8Array;
}

export interface LanguageSemanticContextPackageLoaded {
  readonly status: "loaded";
  readonly packageId: string;
  readonly languageTag: string;
  readonly entryCount: number;
  readonly resourceIntegrity: readonly {
    readonly resourceId: string;
    readonly sha256: string;
    readonly byteLength: number;
  }[];
  readonly entries: readonly LanguageSemanticContextEntry[];
}

export interface LanguageSemanticContextPackageBlocked {
  readonly status: "pending" | "unavailable" | "rejected";
  readonly packageId?: string;
  readonly languageTag: string;
  readonly entries: readonly [];
  readonly error: { readonly code: string; readonly message: string };
}

export type LanguageSemanticContextPackageLoadResult =
  | LanguageSemanticContextPackageLoaded
  | LanguageSemanticContextPackageBlocked;

const LIMITATIONS = Object.freeze([
  "El motor solo compara sentidos incluidos en un paquete propio, aprobado y verificado para el tag BCP-47 exacto.",
  "La evidencia se limita a pistas positivas y contradictorias declaradas para cada sentido dentro de la misma oración; las entradas pueden limitar la distancia máxima de cada pista al término objetivo.",
  "No se deducen relaciones entre oraciones si el recurso no las representa explícitamente; no es comprensión semántica abierta ni un modelo neuronal.",
  "Las formas y pistas se comparan con NFC y Unicode Full Case Folding, conservando offsets UTF-16 del original. No se aplica stemming, traducción ni lematización.",
  "Una diferencia de puntuación insuficiente entre el primer y el segundo sentido no se resuelve automáticamente: cada entrada puede exigir un margen mínimo de evidencia.",
  "Un empate, falta de evidencia o contexto insuficiente produce abstención; el motor no fuerza una interpretación.",
  "La calidad depende de la cobertura y corrección del recurso. La admisión técnica del paquete no sustituye revisión lingüística independiente ni aceptación gold."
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

function validPhrase(value: unknown, maximum = 256): value is string {
  return validLabel(value, maximum) && normalizeUnicodeCanonical(value, "NFC") === value &&
    /[\p{Letter}\p{Number}]/u.test(value);
}

function blocked(
  status: LanguageSemanticContextPackageBlocked["status"],
  languageTag: string,
  code: string,
  message: string,
  packageId?: string
): LanguageSemanticContextPackageBlocked {
  return Object.freeze({
    status,
    ...(packageId === undefined ? {} : { packageId }),
    languageTag,
    entries: Object.freeze([]) as readonly [],
    error: Object.freeze({ code, message })
  });
}

function failure(code: string, message: string): LanguageSemanticContextFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_SEMANTIC_CONTEXT_SCHEMA_VERSION,
    engineVersion: LANGUAGE_SEMANTIC_CONTEXT_ENGINE_VERSION,
    operation: "analyze-language-semantic-context",
    status: "rejected",
    language: null,
    source: null,
    coverage: Object.freeze({
      occurrenceCount: 0, resolvedCount: 0, ambiguousCount: 0, abstainedCount: 0, complete: false
    }),
    occurrences: Object.freeze([]) as readonly [],
    error: Object.freeze({ code, message })
  });
}

function unavailable(
  language: { readonly canonicalTag: string; readonly baseLanguage: string },
  startUtf16: number,
  text: string
): LanguageSemanticContextUnavailable {
  return Object.freeze({
    schemaVersion: LANGUAGE_SEMANTIC_CONTEXT_SCHEMA_VERSION,
    engineVersion: LANGUAGE_SEMANTIC_CONTEXT_ENGINE_VERSION,
    operation: "analyze-language-semantic-context",
    status: "unavailable",
    language: Object.freeze({
      tag: language.canonicalTag,
      baseLanguage: language.baseLanguage,
      resolution: "exact-variant"
    }),
    source: Object.freeze({
      startUtf16,
      endUtf16: startUtf16 + text.length,
      textLengthUtf16: text.length
    }),
    coverage: Object.freeze({
      occurrenceCount: 0, resolvedCount: 0, ambiguousCount: 0, abstainedCount: 0, complete: false
    }),
    occurrences: Object.freeze([]) as readonly [],
    warning: "no-approved-semantic-context-resource-for-exact-variant",
    limitations: LIMITATIONS
  });
}

function validateRow(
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
  exactTag: string
): LanguageSemanticContextEntry | null {
  if (!isRecord(raw) || !onlyKeys(raw, [
    "schemaVersion", "entryId", "variantTag", "surfaceForm", "senseId", "senseLabel",
    "semanticDomain", "contextCues", "counterCues", "minimumEvidenceHits",
    "minimumScoreMargin", "maxCueDistanceUtf16"
  ]) || raw.schemaVersion !== LANGUAGE_SEMANTIC_CONTEXT_SCHEMA_VERSION ||
      !validLabel(raw.entryId, 256) || raw.variantTag !== exactTag ||
      !validPhrase(raw.surfaceForm) || !validLabel(raw.senseId, 128) ||
      !validLabel(raw.senseLabel, 256) || !validLabel(raw.semanticDomain, 128) ||
      !Array.isArray(raw.contextCues) || !Array.isArray(raw.counterCues) ||
      !Number.isSafeInteger(raw.minimumEvidenceHits) ||
      (raw.minimumEvidenceHits as number) < 1 || (raw.minimumEvidenceHits as number) > 4 ||
      (raw.minimumScoreMargin !== undefined &&
        (!Number.isSafeInteger(raw.minimumScoreMargin) ||
         (raw.minimumScoreMargin as number) < 1 || (raw.minimumScoreMargin as number) > 8)) ||
      (raw.maxCueDistanceUtf16 !== undefined &&
        (!Number.isSafeInteger(raw.maxCueDistanceUtf16) ||
         (raw.maxCueDistanceUtf16 as number) < 1 || (raw.maxCueDistanceUtf16 as number) > 4096))) {
    return null;
  }

  if (raw.contextCues.length === 0 || raw.contextCues.length > MAX_LANGUAGE_SEMANTIC_CONTEXT_CUES_PER_ENTRY ||
      raw.counterCues.length > MAX_LANGUAGE_SEMANTIC_CONTEXT_CUES_PER_ENTRY) return null;

  const contextCues: string[] = [];
  const counterCues: string[] = [];
  const caseFoldMode = exactTag.startsWith("tr") ? "turkic" as const : "default" as const;
  const normalizedSurfaceKey = foldUnicodeCase(raw.surfaceForm, caseFoldMode);
  for (const cue of raw.contextCues) {
    if (!validPhrase(cue) || foldUnicodeCase(cue, caseFoldMode) === normalizedSurfaceKey ||
        contextCues.some(existing => foldUnicodeCase(existing, caseFoldMode) === foldUnicodeCase(cue, caseFoldMode))) return null;
    contextCues.push(cue);
  }
  for (const cue of raw.counterCues) {
    if (!validPhrase(cue) || foldUnicodeCase(cue, caseFoldMode) === normalizedSurfaceKey ||
        counterCues.some(existing => foldUnicodeCase(existing, caseFoldMode) === foldUnicodeCase(cue, caseFoldMode)) ||
        contextCues.some(existing => foldUnicodeCase(existing, caseFoldMode) === foldUnicodeCase(cue, caseFoldMode))) return null;
    counterCues.push(cue);
  }

  return Object.freeze({
    schemaVersion: LANGUAGE_SEMANTIC_CONTEXT_SCHEMA_VERSION,
    entryId: raw.entryId,
    languageTag: resource.languageTag,
    variantTag: exactTag,
    surfaceForm: raw.surfaceForm,
    senseId: raw.senseId,
    senseLabel: raw.senseLabel,
    semanticDomain: raw.semanticDomain,
    contextCues: Object.freeze(contextCues),
    counterCues: Object.freeze(counterCues),
    minimumEvidenceHits: raw.minimumEvidenceHits as number,
    minimumScoreMargin: (raw.minimumScoreMargin as number | undefined) ?? 1,
    ...(raw.maxCueDistanceUtf16 === undefined ? {} : {
      maxCueDistanceUtf16: raw.maxCueDistanceUtf16 as number
    }),
    resourceId: resource.resourceId,
    resourceSha256: resource.sha256,
    sourceReference: resource.sourceReference,
    reviewEvidenceReference: resource.reviewEvidenceReference,
    reviewerReferences: Object.freeze([...resource.reviewerReferences]),
    reviewedAt: resource.reviewedAt
  });
}

async function* byteChunks(bytes: Uint8Array): AsyncIterable<Uint8Array> {
  for (let offset = 0; offset < bytes.length; offset += MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES) {
    yield bytes.slice(offset, offset + MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES);
  }
}

/** Loads first-party semantic-context JSONL only after independent review and SHA-256 verification. */
export async function loadApprovedLanguageSemanticContextFromPackage(
  input: unknown
): Promise<LanguageSemanticContextPackageLoadResult> {
  try {
    if (!isRecord(input) || !onlyKeys(input, ["languageTag", "manifest", "assets"]) ||
        !validLabel(input.languageTag, 128) || !Array.isArray(input.assets)) {
      return blocked("rejected", "und", "invalid-semantic-context-package-input",
        "Invalid semantic-context package input.");
    }
    const locale = resolveLanguageTag(input.languageTag);
    if (locale.status !== "catalogued") {
      return blocked("rejected", input.languageTag, "unsupported-semantic-context-locale",
        "Unsupported exact locale.");
    }
    const checked = validateLanguageDataPackageManifest(input.manifest);
    if (checked.status !== "valid") {
      return blocked("rejected", locale.canonicalTag,
        "invalid-language-data-package-" + checked.error.code, checked.error.message);
    }
    const manifest = checked.manifest;
    if (manifest.baseLanguage !== locale.baseLanguage ||
        !manifest.targetVariantTags.includes(locale.canonicalTag)) {
      return blocked("rejected", locale.canonicalTag, "semantic-context-package-locale-mismatch",
        "Package does not declare the requested exact locale.", manifest.packageId);
    }
    if (manifest.resources.length === 0 || manifest.resources.some(resource =>
      resource.family !== "lexicon" || resource.format !== "jsonl" ||
      resource.origin !== "project-authored")) {
      return blocked("rejected", locale.canonicalTag, "semantic-context-package-family-or-origin-invalid",
        "This loader accepts only project-authored lexicon JSONL resources.", manifest.packageId);
    }
    const resources = manifest.resources.filter(resource => resource.variantTags.includes(locale.canonicalTag));
    if (resources.length === 0) {
      return blocked("unavailable", locale.canonicalTag, "semantic-context-resource-not-declared-for-variant",
        "No semantic-context resource is declared for the exact locale.", manifest.packageId);
    }
    if (resources.some(resource => resource.review.status === "rejected")) {
      return blocked("rejected", locale.canonicalTag, "semantic-context-review-rejected",
        "A semantic-context resource review was rejected.", manifest.packageId);
    }
    if (resources.some(resource => resource.review.status !== "approved")) {
      return blocked("pending", locale.canonicalTag, "semantic-context-review-pending",
        "Semantic-context resources still await independent review.", manifest.packageId);
    }

    const bytesById = new Map<string, Uint8Array>();
    let totalBytes = 0;
    for (const raw of input.assets as unknown[]) {
      if (!isRecord(raw) || !onlyKeys(raw, ["resourceId", "bytes"]) ||
          !validLabel(raw.resourceId, 128) || !(raw.bytes instanceof Uint8Array) ||
          bytesById.has(raw.resourceId)) {
        return blocked("rejected", locale.canonicalTag, "semantic-context-asset-invalid",
          "Assets require unique resource IDs and Uint8Array bytes.", manifest.packageId);
      }
      const bytes = new Uint8Array(raw.bytes);
      if (bytes.byteLength === 0 || bytes.byteLength > MAX_LANGUAGE_SEMANTIC_CONTEXT_RESOURCE_BYTES) {
        return blocked("rejected", locale.canonicalTag, "semantic-context-resource-byte-budget-exceeded",
          "A semantic-context resource is empty or exceeds the byte budget.", manifest.packageId);
      }
      totalBytes += bytes.byteLength;
      if (totalBytes > MAX_LANGUAGE_SEMANTIC_CONTEXT_PACKAGE_BYTES) {
        return blocked("rejected", locale.canonicalTag, "semantic-context-package-byte-budget-exceeded",
          "The semantic-context package exceeds the total byte budget.", manifest.packageId);
      }
      bytesById.set(raw.resourceId, bytes);
    }

    const streams = [...bytesById].map(([resourceId, bytes]) =>
      Object.freeze({ resourceId, chunks: byteChunks(bytes) }));
    const integrity = await verifyLanguageDataPackageAssets({
      manifest,
      assets: Object.freeze(streams),
      limits: {
        maxResourceBytes: MAX_LANGUAGE_SEMANTIC_CONTEXT_RESOURCE_BYTES,
        maxTotalBytes: MAX_LANGUAGE_SEMANTIC_CONTEXT_PACKAGE_BYTES,
        maxChunks: Math.ceil(MAX_LANGUAGE_SEMANTIC_CONTEXT_RESOURCE_BYTES / MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES),
        maxChunkBytes: MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES
      }
    });
    if (integrity.status !== "verified") {
      return blocked(integrity.status === "unavailable" ? "unavailable" : "rejected",
        locale.canonicalTag,
        integrity.status === "mismatch" ? "semantic-context-resource-integrity-mismatch" : integrity.error.code,
        integrity.status === "mismatch"
          ? "Actual semantic-context bytes do not match manifest size/SHA-256."
          : integrity.error.message,
        manifest.packageId);
    }

    const entries: LanguageSemanticContextEntry[] = [];
    const entryIds = new Set<string>();
    for (const resource of resources) {
      const bytes = bytesById.get(resource.resourceId);
      if (bytes === undefined) {
        return blocked("unavailable", locale.canonicalTag, "semantic-context-resource-asset-missing",
          "A declared semantic-context resource has no verified bytes.", manifest.packageId);
      }
      let jsonl: string;
      try { jsonl = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes); }
      catch {
        return blocked("rejected", locale.canonicalTag, "semantic-context-resource-invalid-utf8",
          "Semantic-context JSONL is not valid UTF-8.", manifest.packageId);
      }
      if (jsonl.startsWith("\uFEFF") || !jsonl.endsWith("\n")) {
        return blocked("rejected", locale.canonicalTag, "semantic-context-jsonl-encoding-invalid",
          "Semantic-context JSONL must not have a BOM and must end in LF.", manifest.packageId);
      }
      const lines = jsonl.slice(0, -1).split("\n");
      if (lines.length > MAX_LANGUAGE_SEMANTIC_CONTEXT_ENTRIES) {
        return blocked("rejected", locale.canonicalTag, "semantic-context-entry-limit-exceeded",
          "Semantic-context JSONL has too many entries.", manifest.packageId);
      }
      for (const line of lines) {
        if (line.length === 0) {
          return blocked("rejected", locale.canonicalTag, "semantic-context-jsonl-blank-line",
            "Blank semantic-context JSONL lines are not allowed.", manifest.packageId);
        }
        let row: unknown;
        try { row = JSON.parse(line) as unknown; }
        catch {
          return blocked("rejected", locale.canonicalTag, "semantic-context-jsonl-invalid-line",
            "A semantic-context JSONL row is not valid JSON.", manifest.packageId);
        }
        const entry = validateRow(row, {
          resourceId: resource.resourceId,
          sha256: resource.sha256,
          sourceReference: resource.sourceReference,
          reviewEvidenceReference: resource.review.evidenceReference,
          reviewerReferences: resource.review.reviewerReferences,
          reviewedAt: resource.review.reviewedAt!,
          languageTag: manifest.baseLanguage
        }, locale.canonicalTag);
        if (entry === null) {
          return blocked("rejected", locale.canonicalTag, "semantic-context-entry-invalid",
            "A semantic-context entry has invalid locale, sense, surface form or cues.", manifest.packageId);
        }
        if (entryIds.has(entry.entryId)) {
          return blocked("rejected", locale.canonicalTag, "semantic-context-entry-id-duplicate",
            "Duplicate semantic-context entry ID.", manifest.packageId);
        }
        entryIds.add(entry.entryId);
        entries.push(entry);
      }
    }
    if (entries.length === 0) {
      return blocked("unavailable", locale.canonicalTag, "semantic-context-variant-has-no-entries",
        "No semantic-context entries exist for the exact locale.", manifest.packageId);
    }
    const frozen = Object.freeze(entries);
    VERIFIED_COLLECTIONS.add(frozen);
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
    return blocked("rejected", tag, "semantic-context-package-processing-failed",
      "Semantic-context package could not be validated safely.");
  }
}

/** Combines only immutable collections returned by the verified package loader. */
export function combineApprovedLanguageSemanticContextEntries(
  collections: readonly (readonly LanguageSemanticContextEntry[])[]
): readonly LanguageSemanticContextEntry[] | null {
  if (!Array.isArray(collections) || collections.length === 0 ||
      collections.some(collection => !Array.isArray(collection) || !VERIFIED_COLLECTIONS.has(collection as object))) {
    return null;
  }
  const combined = collections.flatMap(collection => [...collection]);
  if (combined.length === 0 || combined.length > MAX_LANGUAGE_SEMANTIC_CONTEXT_ENTRIES) return null;
  const ids = new Set<string>();
  for (const entry of combined) {
    if (ids.has(entry.entryId)) return null;
    ids.add(entry.entryId);
  }
  const frozen = Object.freeze(combined);
  VERIFIED_COLLECTIONS.add(frozen);
  return frozen;
}

interface FoldedSource {
  readonly text: string;
  readonly sourceStarts: readonly number[];
  readonly sourceEnds: readonly number[];
  readonly caseFoldMode: "default" | "turkic";
}

/**
 * Builds a full-case-folded matching view while mapping every folded UTF-16
 * unit back to the complete source grapheme that produced it. The source text
 * is never mutated and all public spans remain offsets into the original.
 */
function foldSourceText(text: string, baseLanguage: string): FoldedSource | null {
  const caseFoldMode = baseLanguage === "tr" ? "turkic" as const : "default" as const;
  if (text.length === 0) return Object.freeze({
    text: "", sourceStarts: Object.freeze([]), sourceEnds: Object.freeze([]), caseFoldMode
  });
  const segmentation = segmentExtendedGraphemes(text, text.length);
  if (segmentation === null) return null;
  let foldedText = "";
  const sourceStarts: number[] = [];
  const sourceEnds: number[] = [];
  for (let index = 0; index < segmentation.boundariesUtf16.length - 1; index++) {
    const start = segmentation.boundariesUtf16[index]!;
    const end = segmentation.boundariesUtf16[index + 1]!;
    const folded = foldUnicodeCase(text.slice(start, end), caseFoldMode);
    foldedText += folded;
    for (let unit = 0; unit < folded.length; unit++) {
      sourceStarts.push(start);
      sourceEnds.push(end);
    }
  }
  return Object.freeze({
    text: foldedText,
    sourceStarts: Object.freeze(sourceStarts),
    sourceEnds: Object.freeze(sourceEnds),
    caseFoldMode
  });
}

function foldedSourceRange(
  folded: FoldedSource,
  start: number,
  end: number
): { readonly startUtf16: number; readonly endUtf16: number } | null {
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
      start < 0 || end <= start || end > folded.sourceStarts.length) return null;

  // A match must cover whole source graphemes. Unicode full case folding can
  // expand one grapheme (for example ß) to multiple UTF-16 units (ss); a
  // substring that starts or ends inside that expansion is not a valid match.
  if (start > 0 && folded.sourceStarts[start] === folded.sourceStarts[start - 1]) return null;
  if (end < folded.sourceEnds.length && folded.sourceEnds[end - 1] === folded.sourceEnds[end]) return null;

  return Object.freeze({
    startUtf16: folded.sourceStarts[start]!,
    endUtf16: folded.sourceEnds[end - 1]!
  });
}

function isLetterMarkNumber(value: string): boolean {
  if (value.length === 0) return false;
  for (const scalar of value) {
    const point = scalar.codePointAt(0);
    if (point === undefined || !isUnicodeLetterMarkNumberCodePoint(point)) return false;
  }
  return true;
}

function previousScalar(text: string, offset: number): string {
  if (offset <= 0) return "";
  let start = offset - 1;
  const last = text.charCodeAt(start);
  if (last >= 0xdc00 && last <= 0xdfff && start > 0) {
    const previous = text.charCodeAt(start - 1);
    if (previous >= 0xd800 && previous <= 0xdbff) start--;
  }
  return text.slice(start, offset);
}

function nextScalar(text: string, offset: number): string {
  if (offset >= text.length) return "";
  const point = text.codePointAt(offset)!;
  return text.slice(offset, offset + (point > 0xffff ? 2 : 1));
}

function hasWordBoundaries(text: string, start: number, end: number, baseLanguage: string): boolean {
  if (NO_SPACE_BOUNDARY_LANGUAGES.has(baseLanguage)) return true;
  return !isLetterMarkNumber(previousScalar(text, start)) &&
    !isLetterMarkNumber(nextScalar(text, end));
}

function findOccurrences(
  text: string,
  startUtf16: number,
  folded: FoldedSource,
  entries: readonly LanguageSemanticContextEntry[],
  baseLanguage: string
): Array<{
  surfaceForm: string;
  startUtf16: number;
  endUtf16: number;
  entries: readonly LanguageSemanticContextEntry[];
}> {
  const grouped = new Map<string, LanguageSemanticContextEntry[]>();
  for (const entry of entries) {
    const key = foldUnicodeCase(entry.surfaceForm, folded.caseFoldMode);
    const group = grouped.get(key) ?? [];
    group.push(entry);
    grouped.set(key, group);
  }
  const surfaces = [...grouped.entries()].sort((left, right) => right[0].length - left[0].length);
  const found: Array<{
    surfaceForm: string;
    startUtf16: number;
    endUtf16: number;
    entries: readonly LanguageSemanticContextEntry[];
  }> = [];
  // Accepted matches are non-overlapping. A source-unit bitmap avoids
  // rescanning every previously accepted occurrence for each new candidate.
  const occupiedSourceUnits = new Uint8Array(text.length);
  for (const [foldedSurface, surfaceEntries] of surfaces) {
    let from = 0;
    while (from < folded.text.length) {
      const at = folded.text.indexOf(foldedSurface, from);
      if (at < 0) break;
      const end = at + foldedSurface.length;
      from = Math.max(end, at + 1);
      const sourceRange = foldedSourceRange(folded, at, end);
      if (sourceRange === null) continue;
      const localStart = sourceRange.startUtf16;
      const localEnd = sourceRange.endUtf16;
      if (!hasWordBoundaries(text, localStart, localEnd, baseLanguage)) continue;
      let overlapsAcceptedOccurrence = false;
      for (let sourceUnit = localStart; sourceUnit < localEnd; sourceUnit += 1) {
        if (occupiedSourceUnits[sourceUnit] !== 0) {
          overlapsAcceptedOccurrence = true;
          break;
        }
      }
      if (overlapsAcceptedOccurrence) continue;
      occupiedSourceUnits.fill(1, localStart, localEnd);
      found.push({
        surfaceForm: surfaceEntries[0]!.surfaceForm,
        startUtf16: startUtf16 + localStart,
        endUtf16: startUtf16 + localEnd,
        entries: Object.freeze([...surfaceEntries])
      });
    }
  }
  return found.sort((left, right) =>
    left.startUtf16 - right.startUtf16 || right.endUtf16 - left.endUtf16
  );
}

function cueEvidence(
  text: string,
  folded: FoldedSource,
  cue: string,
  targetStart: number,
  targetEnd: number,
  baseOffset: number,
  baseLanguage: string,
  maxCueDistanceUtf16?: number
): LanguageSemanticContextCueEvidence | null {
  const foldedCue = foldUnicodeCase(cue, folded.caseFoldMode);
  let from = 0;
  let best: { readonly startUtf16: number; readonly endUtf16: number; readonly distance: number } | null = null;
  while (from < folded.text.length) {
    const at = folded.text.indexOf(foldedCue, from);
    if (at < 0) break;
    const end = at + foldedCue.length;
    from = Math.max(end, at + 1);
    const sourceRange = foldedSourceRange(folded, at, end);
    if (sourceRange === null) continue;
    if (sourceRange.endUtf16 <= targetStart || sourceRange.startUtf16 >= targetEnd) {
      if (!hasWordBoundaries(text, sourceRange.startUtf16, sourceRange.endUtf16, baseLanguage)) continue;
      const distance = sourceRange.endUtf16 <= targetStart
        ? targetStart - sourceRange.endUtf16
        : sourceRange.startUtf16 - targetEnd;
      if (maxCueDistanceUtf16 !== undefined && distance > maxCueDistanceUtf16) continue;
      if (best === null || distance < best.distance) best = { ...sourceRange, distance };
    }
  }
  return best === null ? null : Object.freeze({
    cue,
    startUtf16: baseOffset + best.startUtf16,
    endUtf16: baseOffset + best.endUtf16
  });
}

function scoreCandidate(
  entry: LanguageSemanticContextEntry,
  text: string,
  folded: FoldedSource,
  targetStart: number,
  targetEnd: number,
  baseOffset: number,
  baseLanguage: string
): LanguageSemanticContextCandidate {
  const positiveEvidence = entry.contextCues
    .map(cue => cueEvidence(text, folded, cue, targetStart, targetEnd, baseOffset, baseLanguage,
      entry.maxCueDistanceUtf16))
    .filter((item): item is LanguageSemanticContextCueEvidence => item !== null);
  const counterEvidence = entry.counterCues
    .map(cue => cueEvidence(text, folded, cue, targetStart, targetEnd, baseOffset, baseLanguage,
      entry.maxCueDistanceUtf16))
    .filter((item): item is LanguageSemanticContextCueEvidence => item !== null);
  return Object.freeze({
    entryId: entry.entryId,
    senseId: entry.senseId,
    senseLabel: entry.senseLabel,
    semanticDomain: entry.semanticDomain,
    score: positiveEvidence.length - counterEvidence.length,
    positiveCueHits: positiveEvidence.length,
    counterCueHits: counterEvidence.length,
    positiveEvidence: Object.freeze(positiveEvidence),
    counterEvidence: Object.freeze(counterEvidence),
    minimumEvidenceHits: entry.minimumEvidenceHits,
    minimumScoreMargin: entry.minimumScoreMargin ?? 1,
    ...(entry.maxCueDistanceUtf16 === undefined ? {} : {
      maxCueDistanceUtf16: entry.maxCueDistanceUtf16
    }),
    provenance: Object.freeze({
      resourceId: entry.resourceId,
      resourceSha256: entry.resourceSha256,
      sourceReference: entry.sourceReference,
      reviewEvidenceReference: entry.reviewEvidenceReference,
      reviewerReferences: entry.reviewerReferences,
      reviewedAt: entry.reviewedAt
    })
  });
}

function decideOccurrence(
  occurrence: {
    readonly surfaceForm: string;
    readonly startUtf16: number;
    readonly endUtf16: number;
    readonly entries: readonly LanguageSemanticContextEntry[];
  },
  contextText: string,
  contextFolded: FoldedSource,
  targetStartInContextUtf16: number,
  targetEndInContextUtf16: number,
  contextStartUtf16: number,
  baseLanguage: string
): LanguageSemanticContextOccurrence {
  const candidates = occurrence.entries
    .map(entry => scoreCandidate(entry, contextText, contextFolded,
      targetStartInContextUtf16, targetEndInContextUtf16, contextStartUtf16, baseLanguage))
    .sort((left, right) => right.score - left.score ||
      right.positiveCueHits - left.positiveCueHits || (left.entryId < right.entryId ? -1 : left.entryId > right.entryId ? 1 : 0));
  // Counter-evidence lowers a candidate's score but does not erase the fact
  // that it met its minimum positive-evidence threshold. Keep it in margin
  // comparisons; exclude only readings that fail their own evidence minimum.
  const eligible = candidates.filter(candidate =>
    candidate.positiveCueHits >= candidate.minimumEvidenceHits
  );
  if (eligible.length === 0) {
    return Object.freeze({
      surfaceForm: occurrence.surfaceForm,
      startUtf16: occurrence.startUtf16,
      endUtf16: occurrence.endUtf16,
      decision: "abstained",
      selectedSenseId: null,
      candidates: Object.freeze(candidates),
      reason: "insufficient-context-evidence"
    });
  }
  const top = eligible[0]!;
  const tied = eligible.filter(candidate =>
    candidate.score === top.score && candidate.positiveCueHits === top.positiveCueHits
  );
  // Only a candidate that independently meets its evidence threshold can
  // compete with the selected sense. An ineligible reading must not veto a
  // supported interpretation merely because its configured margin is high.
  const runnerUp = eligible.find(candidate => candidate.entryId !== top.entryId);
  const requiredMargin = Math.max(
    top.minimumScoreMargin,
    runnerUp?.minimumScoreMargin ?? top.minimumScoreMargin
  );
  const scoreMargin = runnerUp === undefined ? Number.POSITIVE_INFINITY : top.score - runnerUp.score;
  if (tied.length > 1 || scoreMargin < requiredMargin) {
    return Object.freeze({
      surfaceForm: occurrence.surfaceForm,
      startUtf16: occurrence.startUtf16,
      endUtf16: occurrence.endUtf16,
      decision: "ambiguous",
      selectedSenseId: null,
      candidates: Object.freeze(candidates),
      reason: tied.length > 1
        ? "competing-senses-have-equal-evidence"
        : "competing-senses-do-not-meet-required-score-margin"
    });
  }
  return Object.freeze({
    surfaceForm: occurrence.surfaceForm,
    startUtf16: occurrence.startUtf16,
    endUtf16: occurrence.endUtf16,
    decision: "resolved",
    selectedSenseId: top.senseId,
    candidates: Object.freeze(candidates),
    reason: "context-evidence-selects-one-sense"
  });
}

export function analyzeLanguageSemanticContext(input: unknown): LanguageSemanticContextResult {
  if (!isRecord(input) ||
      !onlyKeys(input, ["languageTag", "startUtf16", "text", "entries", "contextText", "contextStartUtf16"]) ||
      typeof input.languageTag !== "string" || !Number.isSafeInteger(input.startUtf16) ||
      (input.startUtf16 as number) < 0 || typeof input.text !== "string" ||
      input.text.length > MAX_LANGUAGE_SEMANTIC_CONTEXT_TEXT_UNITS ||
      !Array.isArray(input.entries) || input.entries.length === 0 ||
      input.entries.length > MAX_LANGUAGE_SEMANTIC_CONTEXT_ENTRIES ||
      !VERIFIED_COLLECTIONS.has(input.entries as object) ||
      ((input.contextText === undefined) !== (input.contextStartUtf16 === undefined)) ||
      (input.contextText !== undefined && (typeof input.contextText !== "string" ||
        input.contextText.length > MAX_LANGUAGE_SEMANTIC_CONTEXT_WINDOW_UNITS)) ||
      (input.contextStartUtf16 !== undefined && (!Number.isSafeInteger(input.contextStartUtf16) ||
        (input.contextStartUtf16 as number) < 0))) {
    return failure("invalid-semantic-context-input",
      "Semantic-context analysis requires an exact locale, sentence span, bounded optional context window and entries from a verified first-party package.");
  }
  const locale = resolveLanguageTag(input.languageTag);
  if (locale.status !== "catalogued") {
    return failure("unsupported-semantic-context-locale", "The semantic-context locale is not catalogued.");
  }
  const text = input.text;
  const startUtf16 = input.startUtf16 as number;
  const endUtf16 = startUtf16 + text.length;
  const contextText = input.contextText === undefined ? text : input.contextText as string;
  const contextStartUtf16 = input.contextStartUtf16 === undefined ? startUtf16 : input.contextStartUtf16 as number;
  const contextEndUtf16 = contextStartUtf16 + contextText.length;
  const localTargetStart = startUtf16 - contextStartUtf16;
  const localTargetEnd = endUtf16 - contextStartUtf16;
  if (!Number.isSafeInteger(contextEndUtf16) || contextStartUtf16 > startUtf16 ||
      contextEndUtf16 < endUtf16 || localTargetStart < 0 || localTargetEnd > contextText.length ||
      contextText.slice(localTargetStart, localTargetEnd) !== text) {
    return failure("semantic-context-window-does-not-contain-target",
      "The supplied context window must contain the exact target sentence at its declared UTF-16 offset.");
  }
  const localeEntries = (input.entries as readonly LanguageSemanticContextEntry[]).filter(entry =>
    entry.languageTag === locale.baseLanguage && entry.variantTag === locale.canonicalTag
  );
  if (localeEntries.length === 0) return unavailable(locale, startUtf16, text);

  const folded = foldSourceText(text, locale.baseLanguage);
  if (folded === null) return failure("semantic-context-grapheme-segmentation-unavailable",
    "The project-owned grapheme segmenter could not build a source-preserving case-fold map.");
  const contextFolded = contextText === text && contextStartUtf16 === startUtf16
    ? folded : foldSourceText(contextText, locale.baseLanguage);
  if (contextFolded === null) return failure("semantic-context-window-segmentation-unavailable",
    "The project-owned grapheme segmenter could not map the supplied context window safely.");

  const occurrences = findOccurrences(text, startUtf16, folded, localeEntries, locale.baseLanguage)
    .map(item => decideOccurrence(item, contextText, contextFolded,
      item.startUtf16 - contextStartUtf16, item.endUtf16 - contextStartUtf16,
      contextStartUtf16, locale.baseLanguage));
  const resolvedCount = occurrences.filter(item => item.decision === "resolved").length;
  const ambiguousCount = occurrences.filter(item => item.decision === "ambiguous").length;
  const abstainedCount = occurrences.filter(item => item.decision === "abstained").length;
  const complete = ambiguousCount === 0 && abstainedCount === 0;
  return Object.freeze({
    schemaVersion: LANGUAGE_SEMANTIC_CONTEXT_SCHEMA_VERSION,
    engineVersion: LANGUAGE_SEMANTIC_CONTEXT_ENGINE_VERSION,
    operation: "analyze-language-semantic-context",
    status: complete ? "complete" : "partial",
    language: Object.freeze({
      tag: locale.canonicalTag,
      baseLanguage: locale.baseLanguage,
      resolution: "exact-variant"
    }),
    source: Object.freeze({ startUtf16, endUtf16, textLengthUtf16: text.length }),
    contextWindow: Object.freeze({
      startUtf16: contextStartUtf16,
      endUtf16: contextEndUtf16,
      textLengthUtf16: contextText.length,
      scope: contextText === text && contextStartUtf16 === startUtf16
        ? "target-sentence" : "provided-context-window"
    }),
    method: "reviewed-context-cue-score-with-explicit-abstention-and-score-margin",
    coverage: Object.freeze({
      occurrenceCount: occurrences.length,
      resolvedCount,
      ambiguousCount,
      abstainedCount,
      complete
    }),
    occurrences: Object.freeze(occurrences),
    warnings: Object.freeze([
      ...(ambiguousCount > 0 ? ["contextual-sense-remains-ambiguous"] : []),
      ...(abstainedCount > 0 ? ["contextual-sense-abstained-for-insufficient-evidence"] : [])
    ]),
    limitations: LIMITATIONS
  });
}
