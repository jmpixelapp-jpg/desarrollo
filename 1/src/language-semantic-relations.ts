/**
 * RUNTIME-30 conservative semantic-role layer.
 *
 * Maps only reviewed first-party semantic frames onto explicit syntactic
 * dependencies. The layer does not invent dependencies or causal links:
 * it retains all competing frames and marks morphology agreement or conflict.
 */
import {
  validateLanguageDataPackageManifest,
  verifyLanguageDataPackageAssets,
  MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES
} from "./language-data-package.js";
import { resolveLanguageTag } from "./language-catalog.js";
import { foldUnicodeCase } from "./unicode-case-fold.js";
import type { LanguageSyntaxSentenceResult, LanguageSyntaxCandidate } from "./language-syntax.js";
import type { LanguageMorphologyResult } from "./language-morphology.js";

export const LANGUAGE_SEMANTIC_RELATIONS_ENTRY_SCHEMA_VERSION = "1.0.0" as const;
export const LANGUAGE_SEMANTIC_RELATIONS_SCHEMA_VERSION = "1.1.0" as const;
export const LANGUAGE_SEMANTIC_RELATIONS_ENGINE_VERSION = "0.3.0" as const;
export const MAX_LANGUAGE_SEMANTIC_RELATIONS_ENTRIES = 100_000;
export const MAX_LANGUAGE_SEMANTIC_RELATIONS_RESOURCE_BYTES = 16 * 1024 * 1024;
export const MAX_LANGUAGE_SEMANTIC_RELATIONS_PACKAGE_BYTES = 32 * 1024 * 1024;
export const MAX_LANGUAGE_SEMANTIC_RELATIONS_ARGUMENT_MAPPINGS = 32;

const UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u;
const UPOS = new Set([
  "ADJ", "ADP", "ADV", "AUX", "CCONJ", "DET", "INTJ", "NOUN", "NUM",
  "PART", "PRON", "PROPN", "PUNCT", "SCONJ", "SYM", "VERB", "X"
]);
const RELATION = /^[a-z][a-z0-9:_-]{0,63}$/u;
const ROLE = /^[a-z][a-z0-9_-]{0,63}$/u;
const VERIFIED_COLLECTIONS = new WeakSet<object>();

export interface LanguageSemanticRoleMapping {
  readonly dependencyRelation: string;
  readonly semanticRole: string;
  readonly expectedArgumentUpos: readonly string[];
}

export interface LanguageSemanticRelationEntry {
  readonly schemaVersion: typeof LANGUAGE_SEMANTIC_RELATIONS_SCHEMA_VERSION;
  readonly entryId: string;
  readonly languageTag: string;
  readonly variantTag: string;
  readonly predicateLemma: string;
  readonly frameId: string;
  readonly frameLabel: string;
  readonly mappings: readonly LanguageSemanticRoleMapping[];
  readonly resourceId: string;
  readonly resourceSha256: string;
  readonly sourceReference: string;
  readonly reviewEvidenceReference: string;
  readonly reviewerReferences: readonly string[];
  readonly reviewedAt: string;
}

export interface LanguageSemanticRelationPackageAssetInput {
  readonly resourceId: string;
  readonly bytes: Uint8Array;
}

export interface LanguageSemanticRelationPackageLoaded {
  readonly status: "loaded";
  readonly packageId: string;
  readonly languageTag: string;
  readonly entryCount: number;
  readonly resourceIntegrity: readonly {
    readonly resourceId: string;
    readonly sha256: string;
    readonly byteLength: number;
  }[];
  readonly entries: readonly LanguageSemanticRelationEntry[];
}

export interface LanguageSemanticRelationPackageBlocked {
  readonly status: "pending" | "unavailable" | "rejected";
  readonly packageId?: string;
  readonly languageTag: string;
  readonly entries: readonly [];
  readonly error: { readonly code: string; readonly message: string };
}

export type LanguageSemanticRelationPackageLoadResult =
  | LanguageSemanticRelationPackageLoaded
  | LanguageSemanticRelationPackageBlocked;

export type LanguageSemanticRelationEvidenceStatus =
  | "syntax-supported"
  | "morphology-confirmed"
  | "morphology-ambiguous"
  | "morphology-conflict"
  | "morphology-unmatched"
  | "mapping-ambiguous"
  | "syntax-conflict";

export interface LanguageSemanticRelationMorphologyAnalysis {
  readonly lemma: string;
  readonly upos: string;
  readonly featureBundle: string;
  readonly features: Readonly<Record<string, readonly string[]>>;
  readonly entryIds: readonly string[];
  readonly resourceIds: readonly string[];
}

export interface LanguageSemanticRelationArgumentEvidence {
  readonly tokenId: number;
  readonly text: string;
  readonly lemma: string;
  readonly upos: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly morphologyStatus: "confirmed" | "ambiguous" | "conflict" | "unmatched" | "not-supplied";
  /** Preserve all readings, including homographs and conflicting candidates. */
  readonly morphologyAnalyses: readonly LanguageSemanticRelationMorphologyAnalysis[];
}

export interface LanguageSemanticRelationEvidence {
  readonly dependencyRelation: string;
  readonly semanticRole: string;
  readonly predicate: {
    readonly tokenId: number;
    readonly text: string;
    readonly lemma: string;
    readonly upos: string;
    readonly startUtf16: number;
    readonly endUtf16: number;
  };
  readonly argument: LanguageSemanticRelationArgumentEvidence;
  readonly expectedArgumentUpos: readonly string[];
  readonly status: LanguageSemanticRelationEvidenceStatus;
  readonly supported: boolean;
}

export interface LanguageSemanticRelationFrameCandidate {
  readonly entryId: string;
  readonly frameId: string;
  readonly frameLabel: string;
  readonly predicateLemma: string;
  readonly syntaxEntryId: string;
  readonly annotationKind: string;
  readonly relations: readonly LanguageSemanticRelationEvidence[];
  readonly provenance: {
    readonly resourceId: string;
    readonly resourceSha256: string;
    readonly sourceReference: string;
    readonly reviewEvidenceReference: string;
    readonly reviewerReferences: readonly string[];
    readonly reviewedAt: string;
  };
}

export interface LanguageSemanticRelationsSuccess {
  readonly schemaVersion: typeof LANGUAGE_SEMANTIC_RELATIONS_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_SEMANTIC_RELATIONS_ENGINE_VERSION;
  readonly operation: "analyze-language-semantic-relations";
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
  readonly method: "reviewed-semantic-frame-to-explicit-dependency-mapping";
  readonly coverage: {
    readonly syntaxCandidateCount: number;
    readonly matchedFrameCount: number;
    readonly relationCount: number;
    readonly supportedRelationCount: number;
    readonly ambiguousRelationCount: number;
    readonly conflictCount: number;
    readonly complete: boolean;
  };
  readonly candidates: readonly LanguageSemanticRelationFrameCandidate[];
  readonly warnings: readonly string[];
  readonly limitations: readonly string[];
}

export interface LanguageSemanticRelationsUnavailable {
  readonly schemaVersion: typeof LANGUAGE_SEMANTIC_RELATIONS_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_SEMANTIC_RELATIONS_ENGINE_VERSION;
  readonly operation: "analyze-language-semantic-relations";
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
    readonly syntaxCandidateCount: 0;
    readonly matchedFrameCount: 0;
    readonly relationCount: 0;
    readonly supportedRelationCount: 0;
    readonly ambiguousRelationCount: 0;
    readonly conflictCount: 0;
    readonly complete: false;
  };
  readonly candidates: readonly [];
  readonly warning: "no-approved-semantic-frame-for-exact-variant";
  readonly limitations: readonly string[];
}

export interface LanguageSemanticRelationsFailure {
  readonly schemaVersion: typeof LANGUAGE_SEMANTIC_RELATIONS_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_SEMANTIC_RELATIONS_ENGINE_VERSION;
  readonly operation: "analyze-language-semantic-relations";
  readonly status: "rejected";
  readonly language: null;
  readonly source: null;
  readonly coverage: {
    readonly syntaxCandidateCount: 0;
    readonly matchedFrameCount: 0;
    readonly relationCount: 0;
    readonly supportedRelationCount: 0;
    readonly ambiguousRelationCount: 0;
    readonly conflictCount: 0;
    readonly complete: false;
  };
  readonly candidates: readonly [];
  readonly error: { readonly code: string; readonly message: string };
}

export type LanguageSemanticRelationsResult =
  | LanguageSemanticRelationsSuccess
  | LanguageSemanticRelationsUnavailable
  | LanguageSemanticRelationsFailure;

const LIMITATIONS = Object.freeze([
  "Solo se aplican marcos semánticos propios aprobados para el tag BCP-47 exacto; no hay herencia regional silenciosa.",
  "Los roles se asocian exclusivamente con dependencias sintácticas explícitas del recurso revisado; esta capa no crea sujeto, agente, paciente, causa ni otras aristas ausentes.",
  "La cobertura sintáctica actual depende de plantillas exactas de oración, por lo que no generaliza a oraciones no anotadas.",
  "La concordancia morfológica confirma o contradice rasgos UPOS cuando existe evidencia; la ausencia de morfología se informa y nunca se convierte en confirmación.",
  "La existencia de dos referencias de revisión y la admisión técnica del paquete no sustituyen la adjudicación lingüística independiente."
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

function blocked(
  status: LanguageSemanticRelationPackageBlocked["status"],
  languageTag: string,
  code: string,
  message: string,
  packageId?: string
): LanguageSemanticRelationPackageBlocked {
  return Object.freeze({
    status,
    ...(packageId === undefined ? {} : { packageId }),
    languageTag,
    entries: Object.freeze([]) as readonly [],
    error: Object.freeze({ code, message })
  });
}

function failure(code: string, message: string): LanguageSemanticRelationsFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_SEMANTIC_RELATIONS_SCHEMA_VERSION,
    engineVersion: LANGUAGE_SEMANTIC_RELATIONS_ENGINE_VERSION,
    operation: "analyze-language-semantic-relations",
    status: "rejected",
    language: null,
    source: null,
    coverage: Object.freeze({
      syntaxCandidateCount: 0, matchedFrameCount: 0, relationCount: 0,
      supportedRelationCount: 0, ambiguousRelationCount: 0, conflictCount: 0, complete: false
    }),
    candidates: Object.freeze([]) as readonly [],
    error: Object.freeze({ code, message })
  });
}

function unavailable(
  locale: { readonly canonicalTag: string; readonly baseLanguage: string },
  sentence: LanguageSyntaxSentenceResult
): LanguageSemanticRelationsUnavailable {
  return Object.freeze({
    schemaVersion: LANGUAGE_SEMANTIC_RELATIONS_SCHEMA_VERSION,
    engineVersion: LANGUAGE_SEMANTIC_RELATIONS_ENGINE_VERSION,
    operation: "analyze-language-semantic-relations",
    status: "unavailable",
    language: Object.freeze({
      tag: locale.canonicalTag,
      baseLanguage: locale.baseLanguage,
      resolution: "exact-variant"
    }),
    source: Object.freeze({
      startUtf16: sentence.startUtf16,
      endUtf16: sentence.endUtf16,
      textLengthUtf16: sentence.text.length
    }),
    coverage: Object.freeze({
      syntaxCandidateCount: 0, matchedFrameCount: 0, relationCount: 0,
      supportedRelationCount: 0, ambiguousRelationCount: 0, conflictCount: 0, complete: false
    }),
    candidates: Object.freeze([]) as readonly [],
    warning: "no-approved-semantic-frame-for-exact-variant",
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
): LanguageSemanticRelationEntry | null {
  if (!isRecord(raw) || !onlyKeys(raw, [
    "schemaVersion", "entryId", "variantTag", "predicateLemma",
    "frameId", "frameLabel", "mappings"
  ]) || raw.schemaVersion !== LANGUAGE_SEMANTIC_RELATIONS_ENTRY_SCHEMA_VERSION ||
      !validLabel(raw.entryId, 256) || raw.variantTag !== exactTag ||
      !validLabel(raw.predicateLemma, 256) || !validLabel(raw.frameId, 128) ||
      !validLabel(raw.frameLabel, 256) || !Array.isArray(raw.mappings) ||
      raw.mappings.length === 0 ||
      raw.mappings.length > MAX_LANGUAGE_SEMANTIC_RELATIONS_ARGUMENT_MAPPINGS) return null;

  const mappingKeys = new Set<string>();
  const mappings: LanguageSemanticRoleMapping[] = [];
  for (const rawMapping of raw.mappings) {
    if (!isRecord(rawMapping) || !onlyKeys(rawMapping, [
      "dependencyRelation", "semanticRole", "expectedArgumentUpos"
    ]) || typeof rawMapping.dependencyRelation !== "string" ||
        !RELATION.test(rawMapping.dependencyRelation) ||
        typeof rawMapping.semanticRole !== "string" || !ROLE.test(rawMapping.semanticRole) ||
        !Array.isArray(rawMapping.expectedArgumentUpos) ||
        rawMapping.expectedArgumentUpos.length === 0 ||
        rawMapping.expectedArgumentUpos.length > UPOS.size ||
        rawMapping.expectedArgumentUpos.some(value => typeof value !== "string" || !UPOS.has(value)) ||
        new Set(rawMapping.expectedArgumentUpos as string[]).size !== rawMapping.expectedArgumentUpos.length) {
      return null;
    }
    const key = rawMapping.dependencyRelation + ":" + rawMapping.semanticRole;
    if (mappingKeys.has(key)) return null;
    mappingKeys.add(key);
    mappings.push(Object.freeze({
      dependencyRelation: rawMapping.dependencyRelation,
      semanticRole: rawMapping.semanticRole,
      expectedArgumentUpos: Object.freeze([...(rawMapping.expectedArgumentUpos as string[])])
    }));
  }
  return Object.freeze({
    schemaVersion: LANGUAGE_SEMANTIC_RELATIONS_SCHEMA_VERSION,
    entryId: raw.entryId,
    languageTag: resource.languageTag,
    variantTag: exactTag,
    predicateLemma: raw.predicateLemma,
    frameId: raw.frameId,
    frameLabel: raw.frameLabel,
    mappings: Object.freeze(mappings),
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

/** Loads first-party semantic-frame JSONL only after review and SHA-256 verification. */
export async function loadApprovedLanguageSemanticRelationsFromPackage(
  input: unknown
): Promise<LanguageSemanticRelationPackageLoadResult> {
  try {
    if (!isRecord(input) || !onlyKeys(input, ["languageTag", "manifest", "assets"]) ||
        !validLabel(input.languageTag, 128) || !Array.isArray(input.assets)) {
      return blocked("rejected", "und", "invalid-semantic-relations-package-input",
        "Invalid semantic-relations package input.");
    }
    const locale = resolveLanguageTag(input.languageTag);
    if (locale.status !== "catalogued") {
      return blocked("rejected", input.languageTag, "unsupported-semantic-relations-locale",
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
      return blocked("rejected", locale.canonicalTag, "semantic-relations-package-locale-mismatch",
        "Package does not declare the requested exact locale.", manifest.packageId);
    }
    if (manifest.resources.length === 0 || manifest.resources.some(resource =>
      resource.family !== "lexicon" || resource.format !== "jsonl" ||
      resource.origin !== "project-authored")) {
      return blocked("rejected", locale.canonicalTag, "semantic-relations-package-family-or-origin-invalid",
        "This loader accepts only project-authored lexicon-family JSONL resources.", manifest.packageId);
    }
    const resources = manifest.resources.filter(resource => resource.variantTags.includes(locale.canonicalTag));
    if (resources.length === 0) {
      return blocked("unavailable", locale.canonicalTag, "semantic-relations-resource-not-declared-for-variant",
        "No semantic-relations resource is declared for the exact locale.", manifest.packageId);
    }
    if (resources.some(resource => resource.review.status === "rejected")) {
      return blocked("rejected", locale.canonicalTag, "semantic-relations-review-rejected",
        "A semantic-relations resource review was rejected.", manifest.packageId);
    }
    if (resources.some(resource => resource.review.status !== "approved")) {
      return blocked("pending", locale.canonicalTag, "semantic-relations-review-pending",
        "Semantic-relations resources still await independent review.", manifest.packageId);
    }

    const bytesById = new Map<string, Uint8Array>();
    let totalBytes = 0;
    for (const raw of input.assets as unknown[]) {
      if (!isRecord(raw) || !onlyKeys(raw, ["resourceId", "bytes"]) ||
          !validLabel(raw.resourceId, 128) || !(raw.bytes instanceof Uint8Array) ||
          bytesById.has(raw.resourceId)) {
        return blocked("rejected", locale.canonicalTag, "semantic-relations-asset-invalid",
          "Assets require unique resource IDs and Uint8Array bytes.", manifest.packageId);
      }
      const bytes = new Uint8Array(raw.bytes);
      if (bytes.byteLength === 0 || bytes.byteLength > MAX_LANGUAGE_SEMANTIC_RELATIONS_RESOURCE_BYTES) {
        return blocked("rejected", locale.canonicalTag, "semantic-relations-resource-byte-budget-exceeded",
          "A semantic-relations resource is empty or exceeds the byte budget.", manifest.packageId);
      }
      totalBytes += bytes.byteLength;
      if (totalBytes > MAX_LANGUAGE_SEMANTIC_RELATIONS_PACKAGE_BYTES) {
        return blocked("rejected", locale.canonicalTag, "semantic-relations-package-byte-budget-exceeded",
          "The semantic-relations package exceeds the total byte budget.", manifest.packageId);
      }
      bytesById.set(raw.resourceId, bytes);
    }

    const integrity = await verifyLanguageDataPackageAssets({
      manifest,
      assets: Object.freeze([...bytesById].map(([resourceId, bytes]) =>
        Object.freeze({ resourceId, chunks: byteChunks(bytes) }))),
      limits: {
        maxResourceBytes: MAX_LANGUAGE_SEMANTIC_RELATIONS_RESOURCE_BYTES,
        maxTotalBytes: MAX_LANGUAGE_SEMANTIC_RELATIONS_PACKAGE_BYTES,
        maxChunks: Math.ceil(MAX_LANGUAGE_SEMANTIC_RELATIONS_RESOURCE_BYTES / MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES),
        maxChunkBytes: MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES
      }
    });
    if (integrity.status !== "verified") {
      return blocked(integrity.status === "unavailable" ? "unavailable" : "rejected",
        locale.canonicalTag,
        integrity.status === "mismatch" ? "semantic-relations-resource-integrity-mismatch" : integrity.error.code,
        integrity.status === "mismatch"
          ? "Actual semantic-relations bytes do not match manifest size/SHA-256."
          : integrity.error.message,
        manifest.packageId);
    }

    const entries: LanguageSemanticRelationEntry[] = [];
    const entryIds = new Set<string>();
    for (const resource of resources) {
      const bytes = bytesById.get(resource.resourceId);
      if (bytes === undefined) {
        return blocked("unavailable", locale.canonicalTag, "semantic-relations-resource-asset-missing",
          "A declared semantic-relations resource has no verified bytes.", manifest.packageId);
      }
      let jsonl: string;
      try { jsonl = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes); }
      catch {
        return blocked("rejected", locale.canonicalTag, "semantic-relations-resource-invalid-utf8",
          "Semantic-relations JSONL is not valid UTF-8.", manifest.packageId);
      }
      if (jsonl.startsWith("\uFEFF") || !jsonl.endsWith("\n")) {
        return blocked("rejected", locale.canonicalTag, "semantic-relations-jsonl-encoding-invalid",
          "Semantic-relations JSONL must not have a BOM and must end in LF.", manifest.packageId);
      }
      const lines = jsonl.slice(0, -1).split("\n");
      if (lines.length > MAX_LANGUAGE_SEMANTIC_RELATIONS_ENTRIES) {
        return blocked("rejected", locale.canonicalTag, "semantic-relations-entry-limit-exceeded",
          "Semantic-relations JSONL has too many entries.", manifest.packageId);
      }
      for (const line of lines) {
        if (line.length === 0) {
          return blocked("rejected", locale.canonicalTag, "semantic-relations-jsonl-blank-line",
            "Blank semantic-relations JSONL lines are not allowed.", manifest.packageId);
        }
        let row: unknown;
        try { row = JSON.parse(line) as unknown; }
        catch {
          return blocked("rejected", locale.canonicalTag, "semantic-relations-jsonl-invalid-line",
            "A semantic-relations JSONL row is not valid JSON.", manifest.packageId);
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
          return blocked("rejected", locale.canonicalTag, "semantic-relations-entry-invalid",
            "A semantic frame has invalid locale, predicate or argument mappings.", manifest.packageId);
        }
        if (entryIds.has(entry.entryId)) {
          return blocked("rejected", locale.canonicalTag, "semantic-relations-entry-id-duplicate",
            "Duplicate semantic-relations entry ID.", manifest.packageId);
        }
        entryIds.add(entry.entryId);
        entries.push(entry);
      }
    }
    if (entries.length === 0) {
      return blocked("unavailable", locale.canonicalTag, "semantic-relations-variant-has-no-entries",
        "No semantic frames exist for the exact locale.", manifest.packageId);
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
    return blocked("rejected", tag, "semantic-relations-package-processing-failed",
      "Semantic-relations package could not be validated safely.");
  }
}

/** Combines immutable first-party collections returned by the verified loader. */
export function combineApprovedLanguageSemanticRelationEntries(
  collections: readonly (readonly LanguageSemanticRelationEntry[])[]
): readonly LanguageSemanticRelationEntry[] | null {
  if (!Array.isArray(collections) || collections.length === 0 ||
      collections.some(collection => !Array.isArray(collection) || !VERIFIED_COLLECTIONS.has(collection as object))) {
    return null;
  }
  const combined = collections.flatMap(collection => [...collection]);
  if (combined.length === 0 || combined.length > MAX_LANGUAGE_SEMANTIC_RELATIONS_ENTRIES) return null;
  const ids = new Set<string>();
  for (const entry of combined) {
    if (ids.has(entry.entryId)) return null;
    ids.add(entry.entryId);
  }
  const frozen = Object.freeze(combined);
  VERIFIED_COLLECTIONS.add(frozen);
  return frozen;
}

function morphologyStatus(
  morphology: LanguageMorphologyResult | undefined,
  token: LanguageSyntaxCandidate["tokens"][number],
  expectedUpos: readonly string[]
): {
  readonly status: LanguageSemanticRelationArgumentEvidence["morphologyStatus"];
  readonly relationStatus: LanguageSemanticRelationEvidenceStatus;
  readonly analyses: readonly LanguageSemanticRelationMorphologyAnalysis[];
} {
  if (morphology === undefined || (morphology.status !== "complete" && morphology.status !== "partial")) {
    return { status: "not-supplied", relationStatus: "syntax-supported", analyses: Object.freeze([]) };
  }
  const match = morphology.tokens.find(item =>
    item.startUtf16 === token.startUtf16 && item.endUtf16 === token.endUtf16 &&
    item.surfaceForm === token.text
  );
  if (match === undefined || match.status === "unmatched") {
    return { status: "unmatched", relationStatus: "morphology-unmatched", analyses: Object.freeze([]) };
  }
  const candidates = match.candidates;
  const analyses = Object.freeze(candidates.map(candidate => {
    const features: Record<string, readonly string[]> = {};
    for (const [name, values] of Object.entries(candidate.features).sort(([a], [b]) => a.localeCompare(b))) {
      features[name] = Object.freeze([...values]);
    }
    return Object.freeze({
      lemma: candidate.lemma,
      upos: candidate.upos,
      featureBundle: candidate.featureBundle,
      features: Object.freeze(features),
      entryIds: Object.freeze([...candidate.entryIds]),
      resourceIds: Object.freeze([...candidate.resourceIds])
    });
  }));
  const compatible = candidates.filter(candidate =>
    candidate.upos === token.upos && expectedUpos.includes(candidate.upos)
  );
  if (compatible.length === 0) {
    return { status: match.status === "ambiguous" ? "ambiguous" : "conflict",
      relationStatus: "morphology-conflict", analyses };
  }
  if (match.status === "ambiguous" || compatible.length < candidates.length) {
    return { status: "ambiguous", relationStatus: "morphology-ambiguous", analyses };
  }
  return { status: "confirmed", relationStatus: "morphology-confirmed", analyses };
}

function analyzeFrameCandidate(
  entry: LanguageSemanticRelationEntry,
  syntaxCandidate: LanguageSyntaxCandidate,
  morphology: LanguageMorphologyResult | undefined,
  baseLanguage: string
): LanguageSemanticRelationFrameCandidate | null {
  const caseFoldMode = baseLanguage === "tr" ? "turkic" as const : "default" as const;
  const predicateLemmaKey = foldUnicodeCase(entry.predicateLemma, caseFoldMode);
  const predicateTokens = syntaxCandidate.tokens.filter(token =>
    foldUnicodeCase(token.lemma, caseFoldMode) === predicateLemmaKey
  );
  if (predicateTokens.length === 0) return null;
  const relations: LanguageSemanticRelationEvidence[] = [];
  for (const predicate of predicateTokens) {
    for (const dependency of syntaxCandidate.dependencies) {
      if (dependency.headId !== predicate.id) continue;
      const dependent = syntaxCandidate.tokens.find(token => token.id === dependency.dependentId);
      if (dependent === undefined) continue;
      const matchingMappings = entry.mappings.filter(item =>
        item.dependencyRelation === dependency.relation
      );
      if (matchingMappings.length === 0) continue;
      const compatibleMappings = matchingMappings.filter(mapping =>
        mapping.expectedArgumentUpos.includes(dependent.upos)
      );
      // Keep every compatible role mapping. A dependency such as "obl" may
      // have more than one reviewed interpretation; choosing the first would
      // silently erase semantic ambiguity.
      const mappingsToReport = compatibleMappings.length > 0 ? compatibleMappings : matchingMappings;
      const mappingAmbiguous = compatibleMappings.length > 1;
      for (const mapping of mappingsToReport) {
        const syntaxCompatible = mapping.expectedArgumentUpos.includes(dependent.upos);
        const morphologyEvidence = morphologyStatus(morphology, dependent, mapping.expectedArgumentUpos);
        const status: LanguageSemanticRelationEvidenceStatus = mappingAmbiguous
          ? "mapping-ambiguous"
          : syntaxCompatible ? morphologyEvidence.relationStatus : "syntax-conflict";
        relations.push(Object.freeze({
          dependencyRelation: dependency.relation,
          semanticRole: mapping.semanticRole,
          predicate: Object.freeze({
            tokenId: predicate.id,
            text: predicate.text,
            lemma: predicate.lemma,
            upos: predicate.upos,
            startUtf16: predicate.startUtf16,
            endUtf16: predicate.endUtf16
          }),
          argument: Object.freeze({
            tokenId: dependent.id,
            text: dependent.text,
            lemma: dependent.lemma,
            upos: dependent.upos,
            startUtf16: dependent.startUtf16,
            endUtf16: dependent.endUtf16,
            morphologyStatus: morphologyEvidence.status,
            morphologyAnalyses: morphologyEvidence.analyses
          }),
          expectedArgumentUpos: mapping.expectedArgumentUpos,
          status,
          supported: !mappingAmbiguous && (status === "syntax-supported" ||
            status === "morphology-confirmed" || status === "morphology-ambiguous" ||
            status === "morphology-unmatched")
        }));
      }
    }
  }
  if (relations.length === 0) return null;
  return Object.freeze({
    entryId: entry.entryId,
    frameId: entry.frameId,
    frameLabel: entry.frameLabel,
    predicateLemma: entry.predicateLemma,
    syntaxEntryId: syntaxCandidate.entryId,
    annotationKind: syntaxCandidate.annotationKind,
    relations: Object.freeze(relations),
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

export function analyzeLanguageSemanticRelations(input: unknown): LanguageSemanticRelationsResult {
  if (!isRecord(input) || !onlyKeys(input, ["languageTag", "sentence", "entries", "morphology"]) ||
      typeof input.languageTag !== "string" || !isRecord(input.sentence) ||
      typeof input.sentence.text !== "string" ||
      typeof input.sentence.startUtf16 !== "number" ||
      typeof input.sentence.endUtf16 !== "number" ||
      !Number.isSafeInteger(input.sentence.startUtf16) ||
      !Number.isSafeInteger(input.sentence.endUtf16) ||
      (input.sentence.startUtf16 as number) < 0 ||
      (input.sentence.endUtf16 as number) < (input.sentence.startUtf16 as number) ||
      input.sentence.endUtf16 - input.sentence.startUtf16 !== input.sentence.text.length ||
      !Array.isArray(input.sentence.candidates) ||
      !Array.isArray(input.entries) || input.entries.length === 0 ||
      input.entries.length > MAX_LANGUAGE_SEMANTIC_RELATIONS_ENTRIES ||
      !VERIFIED_COLLECTIONS.has(input.entries as object)) {
    return failure("invalid-semantic-relations-input",
      "Semantic-role analysis requires an exact locale, a syntax sentence and entries from a verified first-party package.");
  }
  const locale = resolveLanguageTag(input.languageTag);
  if (locale.status !== "catalogued") {
    return failure("unsupported-semantic-relations-locale", "The semantic-relations locale is not catalogued.");
  }
  const sentence = input.sentence as unknown as LanguageSyntaxSentenceResult;
  const localeEntries = (input.entries as readonly LanguageSemanticRelationEntry[]).filter(entry =>
    entry.languageTag === locale.baseLanguage && entry.variantTag === locale.canonicalTag
  );
  if (localeEntries.length === 0) return unavailable(locale, sentence);

  const morphology = input.morphology as LanguageMorphologyResult | undefined;
  if (morphology !== undefined &&
      (morphology.status === "rejected" ||
       (morphology.status !== "unavailable" &&
        (morphology.language.tag !== locale.canonicalTag ||
         morphology.source.startUtf16 > sentence.startUtf16 ||
         morphology.source.endUtf16 < sentence.endUtf16)))) {
    return failure("semantic-relations-morphology-locale-or-span-mismatch",
      "Morphology evidence must describe the exact sentence locale and cover its source span.");
  }

  const candidates: LanguageSemanticRelationFrameCandidate[] = [];
  for (const syntaxCandidate of sentence.candidates as readonly LanguageSyntaxCandidate[]) {
    if (!isRecord(syntaxCandidate) || !Array.isArray(syntaxCandidate.tokens) ||
        !Array.isArray(syntaxCandidate.dependencies)) continue;
    for (const entry of localeEntries) {
      const matched = analyzeFrameCandidate(entry, syntaxCandidate, morphology, locale.baseLanguage);
      if (matched !== null) candidates.push(matched);
    }
  }
  const relations = candidates.flatMap(candidate => candidate.relations);
  const supportedRelationCount = relations.filter(item => item.supported).length;
  const ambiguousRelationCount = relations.filter(item =>
    item.status === "mapping-ambiguous" || item.status === "morphology-ambiguous"
  ).length;
  const conflictCount = relations.filter(item =>
    item.status === "syntax-conflict" || item.status === "morphology-conflict"
  ).length;
  const complete = candidates.length > 0 && supportedRelationCount === relations.length &&
    ambiguousRelationCount === 0 && sentence.status === "analyzed" && candidates.length === 1 &&
    candidates.every(candidate => candidate.relations.length > 0);
  return Object.freeze({
    schemaVersion: LANGUAGE_SEMANTIC_RELATIONS_SCHEMA_VERSION,
    engineVersion: LANGUAGE_SEMANTIC_RELATIONS_ENGINE_VERSION,
    operation: "analyze-language-semantic-relations",
    status: complete ? "complete" : "partial",
    language: Object.freeze({
      tag: locale.canonicalTag,
      baseLanguage: locale.baseLanguage,
      resolution: "exact-variant"
    }),
    source: Object.freeze({
      startUtf16: sentence.startUtf16,
      endUtf16: sentence.endUtf16,
      textLengthUtf16: sentence.text.length
    }),
    method: "reviewed-semantic-frame-to-explicit-dependency-mapping",
    coverage: Object.freeze({
      syntaxCandidateCount: sentence.candidates.length,
      matchedFrameCount: candidates.length,
      relationCount: relations.length,
      supportedRelationCount,
      ambiguousRelationCount,
      conflictCount,
      complete
    }),
    candidates: Object.freeze(candidates),
    warnings: Object.freeze([
      ...(candidates.length === 0 ? ["no-reviewed-semantic-frame-matched-the-syntax-candidate"] : []),
      ...(sentence.status === "ambiguous" ? ["syntax-annotation-remains-ambiguous"] : []),
      ...(conflictCount > 0 ? ["semantic-role-mapping-conflicts-with-explicit-syntax-or-morphology"] : [])
    ]),
    limitations: LIMITATIONS
  });
}
