/**
 * RUNTIME-30 syntax layer.
 *
 * Conservative exact-sentence dependency-template lookup. It exposes reviewed
 * project-owned parses without pretending to infer syntax for unseen sentences.
 */
import {
  validateLanguageDataPackageManifest,
  verifyLanguageDataPackageAssets,
  MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES
} from "./language-data-package.js";
import { resolveLanguageTag } from "./language-catalog.js";

export const LANGUAGE_SYNTAX_SCHEMA_VERSION = "1.0.0" as const;
export const LANGUAGE_SYNTAX_ENGINE_VERSION = "0.1.0" as const;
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

export interface LanguageSyntaxEntry {
  readonly schemaVersion: typeof LANGUAGE_SYNTAX_SCHEMA_VERSION;
  readonly entryId: string;
  readonly languageTag: string;
  readonly variantTag: string;
  readonly sentence: string;
  readonly tokens: readonly LanguageSyntaxToken[];
  readonly dependencies: readonly LanguageSyntaxDependency[];
  readonly resourceId: string;
  readonly resourceSha256: string;
  readonly sourceReference: string;
  readonly reviewEvidenceReference: string;
  readonly reviewerReferences: readonly string[];
  readonly reviewedAt: string;
}

export interface LanguageSyntaxCandidate {
  readonly entryId: string;
  readonly tokens: readonly (LanguageSyntaxToken & {
    readonly startUtf16: number;
    readonly endUtf16: number;
  })[];
  readonly dependencies: readonly LanguageSyntaxDependency[];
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
  readonly method: "reviewed-exact-sentence-dependency-template";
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
  "La sintaxis se consulta por coincidencia exacta de oración completa en un recurso propio cargado desde manifiesto verificado.",
  "No se generaliza la estructura a oraciones no presentes en el recurso, no se infieren dependencias nuevas ni se ejecuta un parser estadístico o neuronal.",
  "Las relaciones son las anotaciones explícitas del recurso; una forma ambigua conserva todos los análisis y no se decide por contexto no disponible.",
  "La revisión del manifiesto y sus dos referencias de revisores son requisitos de admisión del recurso, pero no sustituyen la adjudicación lingüística ni certifican que las anotaciones sean correctas.",
  "Los spans de token son relativos a la oración en el paquete y se convierten a offsets UTF-16 absolutos al analizar el documento."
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
    "schemaVersion", "entryId", "variantTag", "sentence", "tokens", "dependencies"
  ]) || raw.schemaVersion !== LANGUAGE_SYNTAX_SCHEMA_VERSION ||
      !validLabel(raw.entryId, 128) || raw.variantTag !== variantTag ||
      !validLabel(raw.sentence, MAX_LANGUAGE_SYNTAX_SENTENCE_UNITS) ||
      !Array.isArray(raw.tokens) || raw.tokens.length === 0 ||
      raw.tokens.length > MAX_LANGUAGE_SYNTAX_TOKENS_PER_SENTENCE ||
      !Array.isArray(raw.dependencies)) return null;

  const tokens: LanguageSyntaxToken[] = [];
  let previousEnd = 0;
  for (let index = 0; index < raw.tokens.length; index++) {
    const token = raw.tokens[index];
    if (!isRecord(token) || !onlyKeys(token, [
      "id", "startUtf16", "endUtf16", "text", "lemma", "upos"
    ]) || token.id !== index + 1 ||
        !Number.isSafeInteger(token.startUtf16) || !Number.isSafeInteger(token.endUtf16) ||
        (token.startUtf16 as number) < previousEnd || (token.startUtf16 as number) < 0 ||
        (token.endUtf16 as number) <= (token.startUtf16 as number) ||
        (token.endUtf16 as number) > raw.sentence.length ||
        typeof token.text !== "string" ||
        (token.endUtf16 as number) - (token.startUtf16 as number) !== token.text.length ||
        raw.sentence.slice(token.startUtf16 as number, token.endUtf16 as number) !== token.text ||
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
  for (const arc of raw.dependencies) {
    if (!isRecord(arc) || !onlyKeys(arc, ["dependentId", "headId", "relation"]) ||
        !Number.isSafeInteger(arc.dependentId) || !Number.isSafeInteger(arc.headId) ||
        typeof arc.relation !== "string") return null;
    dependencies.push(Object.freeze({
      dependentId: arc.dependentId as number,
      headId: arc.headId as number,
      relation: arc.relation
    }));
  }
  if (!validateDependencyTree(tokens, dependencies)) return null;

  return Object.freeze({
    schemaVersion: LANGUAGE_SYNTAX_SCHEMA_VERSION,
    entryId: raw.entryId,
    languageTag: resource.languageTag,
    variantTag,
    sentence: raw.sentence,
    tokens: Object.freeze(tokens),
    dependencies: Object.freeze(dependencies),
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
    VERIFIED_SYNTAX_ENTRY_COLLECTIONS.add(frozen);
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

export function analyzeLanguageSyntax(input: unknown): LanguageSyntaxResult {
  if (!isRecord(input) || !onlyKeys(input, ["languageTag", "startUtf16", "text", "entries"]) ||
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
  const matching = localeEntries.filter(entry => entry.sentence === text);
  const candidates = matching.map(entry => Object.freeze({
    entryId: entry.entryId,
    tokens: Object.freeze(entry.tokens.map(token => Object.freeze({
      ...token,
      startUtf16: startUtf16 + token.startUtf16,
      endUtf16: startUtf16 + token.endUtf16
    }))),
    dependencies: entry.dependencies,
    resourceId: entry.resourceId,
    provenance: Object.freeze({
      sourceReference: entry.sourceReference,
      reviewEvidenceReference: entry.reviewEvidenceReference,
      reviewerReferences: entry.reviewerReferences,
      reviewedAt: entry.reviewedAt,
      resourceSha256: entry.resourceSha256
    })
  }));
  const status = matching.length === 0 ? "unmatched" : candidates.length === 1 ? "analyzed" : "ambiguous";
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
    method: "reviewed-exact-sentence-dependency-template",
    coverage: Object.freeze({
      sentenceCount: 1,
      analyzedSentenceCount: status === "analyzed" ? 1 : 0,
      ambiguousSentenceCount: status === "ambiguous" ? 1 : 0,
      unmatchedSentenceCount: status === "unmatched" ? 1 : 0,
      complete
    }),
    sentences: Object.freeze([sentence]),
    warnings: Object.freeze([
      ...(status === "ambiguous" ? ["multiple-reviewed-dependency-templates-match-the-same-sentence"] : []),
      ...(status === "unmatched" ? ["sentence-not-covered-by-approved-syntax-template"] : [])
    ]),
    limitations: LIMITATIONS
  });
}
