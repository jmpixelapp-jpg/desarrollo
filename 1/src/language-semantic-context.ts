/**
 * RUNTIME-30 contextual meaning layer.
 *
 * Scores reviewed, project-authored sense candidates against cues in the same
 * sentence. It never manufactures a meaning: candidates come only from a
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

export const LANGUAGE_SEMANTIC_CONTEXT_SCHEMA_VERSION = "1.0.0" as const;
export const LANGUAGE_SEMANTIC_CONTEXT_ENGINE_VERSION = "0.1.0" as const;
export const MAX_LANGUAGE_SEMANTIC_CONTEXT_ENTRIES = 100_000;
export const MAX_LANGUAGE_SEMANTIC_CONTEXT_TEXT_UNITS = 16_384;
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
  readonly method: "reviewed-context-cue-score-with-explicit-abstention";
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
  "La evidencia se limita a pistas positivas y contradictorias declaradas para cada sentido dentro de la misma oración; no es comprensión semántica abierta ni un modelo neuronal.",
  "Las coincidencias son literales y conservan offsets UTF-16. No se aplica stemming, traducción, lematización ni normalización con pérdida de offsets.",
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
    "semanticDomain", "contextCues", "counterCues", "minimumEvidenceHits"
  ]) || raw.schemaVersion !== LANGUAGE_SEMANTIC_CONTEXT_SCHEMA_VERSION ||
      !validLabel(raw.entryId, 256) || raw.variantTag !== exactTag ||
      !validPhrase(raw.surfaceForm) || !validLabel(raw.senseId, 128) ||
      !validLabel(raw.senseLabel, 256) || !validLabel(raw.semanticDomain, 128) ||
      !Array.isArray(raw.contextCues) || !Array.isArray(raw.counterCues) ||
      !Number.isSafeInteger(raw.minimumEvidenceHits) ||
      (raw.minimumEvidenceHits as number) < 1 || (raw.minimumEvidenceHits as number) > 4) {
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

function isLetterOrNumber(value: string): boolean {
  return value.length > 0 && /[\p{Letter}\p{Mark}\p{Number}]/u.test(value);
}

function hasWordBoundaries(text: string, start: number, end: number): boolean {
  const before = text.slice(0, start).match(/.$/us)?.[0] ?? "";
  const after = text.slice(end).match(/^./us)?.[0] ?? "";
  return !isLetterOrNumber(before) && !isLetterOrNumber(after);
}

function escapeRegex(value: string): string {
  const special = new Set([".", "*", "+", "?", "^", "$", "{", "}", "(", ")", "|", "[", "]", "\\"]);
  return [...value].map(character => special.has(character) ? "\\" + character : character).join("");
}

function cueEvidence(
  text: string,
  cue: string,
  targetStart: number,
  targetEnd: number,
  baseOffset: number
): LanguageSemanticContextCueEvidence | null {
  const expression = new RegExp(escapeRegex(cue), "giu");
  let match: RegExpExecArray | null;
  while ((match = expression.exec(text)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    if (end <= targetStart || start >= targetEnd) {
      return Object.freeze({
        cue,
        startUtf16: baseOffset + start,
        endUtf16: baseOffset + end
      });
    }
    if (match[0].length === 0) expression.lastIndex++;
  }
  return null;
}

function findOccurrences(
  text: string,
  startUtf16: number,
  entries: readonly LanguageSemanticContextEntry[],
  baseLanguage: string
): Array<{ surfaceForm: string; startUtf16: number; endUtf16: number; entries: readonly LanguageSemanticContextEntry[] }> {
  const grouped = new Map<string, LanguageSemanticContextEntry[]>();
  for (const entry of entries) {
    const group = grouped.get(entry.surfaceForm) ?? [];
    group.push(entry);
    grouped.set(entry.surfaceForm, group);
  }
  const surfaces = [...grouped.entries()].sort((left, right) => right[0].length - left[0].length);
  const found: Array<{
    surfaceForm: string;
    startUtf16: number;
    endUtf16: number;
    entries: readonly LanguageSemanticContextEntry[];
  }> = [];
  for (const [surfaceForm, surfaceEntries] of surfaces) {
    let from = 0;
    while (from < text.length) {
      const at = text.indexOf(surfaceForm, from);
      if (at < 0) break;
      const end = at + surfaceForm.length;
      from = Math.max(end, at + 1);
      if (!NO_SPACE_BOUNDARY_LANGUAGES.has(baseLanguage) && !hasWordBoundaries(text, at, end)) continue;
      if (found.some(item => at < item.endUtf16 - startUtf16 && end > item.startUtf16 - startUtf16)) continue;
      found.push({
        surfaceForm,
        startUtf16: startUtf16 + at,
        endUtf16: startUtf16 + end,
        entries: Object.freeze([...surfaceEntries])
      });
    }
  }
  return found.sort((left, right) => left.startUtf16 - right.startUtf16 || right.endUtf16 - left.endUtf16);
}

function scoreCandidate(
  entry: LanguageSemanticContextEntry,
  text: string,
  targetStart: number,
  targetEnd: number,
  baseOffset: number
): LanguageSemanticContextCandidate {
  const positiveEvidence = entry.contextCues
    .map(cue => cueEvidence(text, cue, targetStart, targetEnd, baseOffset))
    .filter((item): item is LanguageSemanticContextCueEvidence => item !== null);
  const counterEvidence = entry.counterCues
    .map(cue => cueEvidence(text, cue, targetStart, targetEnd, baseOffset))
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
  sentence: string,
  sentenceStartUtf16: number
): LanguageSemanticContextOccurrence {
  const localStart = occurrence.startUtf16 - sentenceStartUtf16;
  const localEnd = occurrence.endUtf16 - sentenceStartUtf16;
  const candidates = occurrence.entries
    .map(entry => scoreCandidate(entry, sentence, localStart, localEnd, sentenceStartUtf16))
    .sort((left, right) => right.score - left.score ||
      right.positiveCueHits - left.positiveCueHits || left.entryId.localeCompare(right.entryId));
  const eligible = candidates.filter(candidate =>
    candidate.positiveCueHits >= candidate.minimumEvidenceHits && candidate.score > 0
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
  if (tied.length > 1) {
    return Object.freeze({
      surfaceForm: occurrence.surfaceForm,
      startUtf16: occurrence.startUtf16,
      endUtf16: occurrence.endUtf16,
      decision: "ambiguous",
      selectedSenseId: null,
      candidates: Object.freeze(candidates),
      reason: "competing-senses-have-equal-evidence"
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
  if (!isRecord(input) || !onlyKeys(input, ["languageTag", "startUtf16", "text", "entries"]) ||
      typeof input.languageTag !== "string" || !Number.isSafeInteger(input.startUtf16) ||
      (input.startUtf16 as number) < 0 || typeof input.text !== "string" ||
      input.text.length > MAX_LANGUAGE_SEMANTIC_CONTEXT_TEXT_UNITS ||
      !Array.isArray(input.entries) || input.entries.length === 0 ||
      input.entries.length > MAX_LANGUAGE_SEMANTIC_CONTEXT_ENTRIES ||
      !VERIFIED_COLLECTIONS.has(input.entries as object)) {
    return failure("invalid-semantic-context-input",
      "Semantic-context analysis requires an exact locale, sentence span and entries from a verified first-party package.");
  }
  const locale = resolveLanguageTag(input.languageTag);
  if (locale.status !== "catalogued") {
    return failure("unsupported-semantic-context-locale", "The semantic-context locale is not catalogued.");
  }
  const text = input.text;
  const startUtf16 = input.startUtf16 as number;
  const endUtf16 = startUtf16 + text.length;
  const localeEntries = (input.entries as readonly LanguageSemanticContextEntry[]).filter(entry =>
    entry.languageTag === locale.baseLanguage && entry.variantTag === locale.canonicalTag
  );
  if (localeEntries.length === 0) return unavailable(locale, startUtf16, text);

  const occurrences = findOccurrences(text, startUtf16, localeEntries, locale.baseLanguage)
    .map(item => decideOccurrence(item, text, startUtf16));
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
    method: "reviewed-context-cue-score-with-explicit-abstention",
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
