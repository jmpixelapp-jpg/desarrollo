/**
 * PROPIO-01 / LNG-011B — manifiesto de recursos lingüísticos creados para el proyecto.
 * No admite datos externos en paquetes funcionales; el material externo de evaluación
 * se gestiona por separado en language-corpus-manifest.ts.
 */
import { resolveLanguageTag } from "./language-catalog.js";
import type { CataloguedLanguageCode } from "./language-catalog.js";
import { Sha256 } from "./sha256.js";
import type { TextDirectionFlow, UnicodeScriptCode } from "./unicode-script-profile.js";

export const LANGUAGE_DATA_PACKAGE_SCHEMA_VERSION = "1.0.0" as const;
export const LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES = Object.freeze([
  "orthography-unicode", "grapheme-segmentation", "word-segmentation",
  "sentence-segmentation", "lexicon", "morphology", "syntax",
  "punctuation-typography", "names-transliteration", "regional-variation",
  "literary-corpus", "dialogue-corpus", "gold-evaluation", "ocr-reference"
] as const);
export const LANGUAGE_DATA_PACKAGE_OPTIONAL_FAMILIES = Object.freeze([
  "morphology-paradigms"
] as const);
export const LANGUAGE_DATA_PACKAGE_SUPPORTED_FAMILIES = Object.freeze([
  ...LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES,
  ...LANGUAGE_DATA_PACKAGE_OPTIONAL_FAMILIES
] as const);
export const MAX_LANGUAGE_DATA_PACKAGE_RESOURCES = 10_000;
export const MAX_LANGUAGE_DATA_PACKAGE_VARIANTS = 64;
export const MAX_LANGUAGE_DATA_PACKAGE_RESOURCE_BYTES = 512 * 1024 * 1024;
export const MAX_LANGUAGE_DATA_PACKAGE_TOTAL_BYTES = 4 * 1024 * 1024 * 1024;
export const MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNKS = 65_536;
export const MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES = 1024 * 1024;

export type LanguageDataResourceFamily = typeof LANGUAGE_DATA_PACKAGE_SUPPORTED_FAMILIES[number];
export type LanguageDataResourceFormat =
  | "txt" | "markdown" | "jsonl" | "csv" | "tsv" | "conllu" | "xml"
  | "yaml" | "pdf" | "epub" | "docx" | "image-set" | "other";
export type LanguageDataResourceReviewStatus = "pending" | "approved" | "rejected";

export interface LanguageDataCorpusStats {
  readonly documentCount: number;
  readonly independentSourceCount: number;
  readonly genreCount: number;
  readonly testDocumentCount: number;
}
export interface LanguageDataResourceReview {
  readonly status: LanguageDataResourceReviewStatus;
  readonly reviewerReferences: readonly string[];
  readonly evidenceReference: string;
  readonly reviewedAt?: string;
  readonly adjudicationReference?: string;
}
export interface LanguageDataPackageResource {
  readonly resourceId: string;
  readonly family: LanguageDataResourceFamily;
  readonly relativePath: string;
  readonly format: LanguageDataResourceFormat;
  readonly byteLength: number;
  readonly sha256: string;
  readonly languageTag: string;
  readonly variantTags: readonly string[];
  readonly observedScripts: readonly UnicodeScriptCode[];
  readonly direction: TextDirectionFlow;
  readonly origin: "project-authored" | "project-commissioned";
  readonly rightsHolderReference: "project";
  readonly rightsGrantReference: string;
  readonly creatorReference: string;
  readonly sourceReference: string;
  readonly createdAt: string;
  readonly privacyStatus: "non-personal" | "deidentified";
  readonly review: LanguageDataResourceReview;
  readonly corpusStats?: LanguageDataCorpusStats;
}
export interface LanguageDataPackageManifest {
  readonly schemaVersion: typeof LANGUAGE_DATA_PACKAGE_SCHEMA_VERSION;
  readonly packageId: string;
  readonly packageVersion: string;
  readonly baseLanguage: CataloguedLanguageCode;
  readonly displayName: string;
  readonly targetVariantTags: readonly string[];
  readonly createdAt: string;
  readonly ownerReference: "project";
  readonly resources: readonly LanguageDataPackageResource[];
}
export interface LanguageDataPackageCompleteness {
  readonly resourceCount: number;
  readonly requiredFamilyCount: number;
  readonly coveredFamilyCount: number;
  readonly targetVariantCount: number;
  readonly coveredFamilyVariantCount: number;
  readonly requiredFamilyVariantCount: number;
  readonly missingFamilies: readonly LanguageDataResourceFamily[];
  readonly missingFamilyVariantPairs: readonly string[];
  readonly pendingReviewResourceIds: readonly string[];
  readonly rejectedReviewResourceIds: readonly string[];
  readonly structurallyComplete: boolean;
  readonly status: "pending" | "partial" | "ready-for-integrity-check";
}
export interface LanguageDataPackageSuccess {
  readonly schemaVersion: typeof LANGUAGE_DATA_PACKAGE_SCHEMA_VERSION;
  readonly status: "valid";
  readonly manifest: LanguageDataPackageManifest;
  readonly completeness: LanguageDataPackageCompleteness;
}
export interface LanguageDataPackageFailure {
  readonly schemaVersion: typeof LANGUAGE_DATA_PACKAGE_SCHEMA_VERSION;
  readonly status: "rejected";
  readonly error: { readonly code: string; readonly message: string; readonly resourceId?: string };
}
export type LanguageDataPackageResult = LanguageDataPackageSuccess | LanguageDataPackageFailure;
export interface LanguageDataPackageAssetStream {
  readonly resourceId: string;
  readonly chunks: AsyncIterable<Uint8Array>;
}
export interface LanguageDataPackageIntegritySuccess {
  readonly schemaVersion: typeof LANGUAGE_DATA_PACKAGE_SCHEMA_VERSION;
  readonly status: "verified";
  readonly readinessStatus: "ready-offline" | "incomplete";
  readonly packageId: string;
  readonly verifiedResourceCount: number;
  readonly totalByteLength: number;
  readonly resources: readonly {
    readonly resourceId: string;
    readonly expectedSha256: string;
    readonly actualSha256: string;
    readonly expectedByteLength: number;
    readonly actualByteLength: number;
  }[];
}
export interface LanguageDataPackageIntegrityMismatch {
  readonly schemaVersion: typeof LANGUAGE_DATA_PACKAGE_SCHEMA_VERSION;
  readonly status: "mismatch";
  readonly packageId: string;
  readonly resourceId: string;
  readonly reason: "sha256-mismatch" | "byte-length-mismatch";
  readonly expectedSha256: string;
  readonly actualSha256: string;
  readonly expectedByteLength: number;
  readonly actualByteLength: number;
}
export interface LanguageDataPackageIntegrityFailure {
  readonly schemaVersion: typeof LANGUAGE_DATA_PACKAGE_SCHEMA_VERSION;
  readonly status: "rejected" | "unavailable";
  readonly packageId?: string;
  readonly error: { readonly code: string; readonly message: string };
}
export type LanguageDataPackageIntegrityResult =
  | LanguageDataPackageIntegritySuccess
  | LanguageDataPackageIntegrityMismatch
  | LanguageDataPackageIntegrityFailure;
export interface LanguageDataPackageDigestLimits {
  readonly maxResourceBytes?: number;
  readonly maxTotalBytes?: number;
  readonly maxChunks?: number;
  readonly maxChunkBytes?: number;
}
export interface VerifyLanguageDataPackageAssetsInput {
  readonly manifest: unknown;
  readonly assets: readonly LanguageDataPackageAssetStream[];
  readonly limits?: LanguageDataPackageDigestLimits;
}

type RecordValue = Record<string, unknown>;
const HASH_PATTERN = /^[a-f0-9]{64}$/u;
const SEMVER_PATTERN = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/u;
const UTC_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u;
const SCRIPT_CODES = new Set(["Latn", "Cyrl", "Grek", "Arab", "Hebr", "Hani", "Hira", "Kana", "Hang", "Deva", "Beng", "Thai", "Taml"]);
const FORMAT_CODES = new Set(["txt", "markdown", "jsonl", "csv", "tsv", "conllu", "xml", "yaml", "pdf", "epub", "docx", "image-set", "other"]);
const DIRECTIONS = new Set(["ltr", "rtl", "mixed", "neutral", "partially-determined", "unclassified"]);
const REVIEW_CODES = new Set(["pending", "approved", "rejected"]);
const CORPUS_FAMILIES = new Set(["literary-corpus", "dialogue-corpus", "gold-evaluation"]);

function isRecord(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function onlyKeys(value: RecordValue, allowed: readonly string[]): boolean {
  const set = new Set(allowed);
  return Object.keys(value).every((key) => set.has(key));
}
function label(value: unknown, max = 256): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > max || value.trim() !== value) return false;
  for (let i = 0; i < value.length; i++) {
    const n = value.charCodeAt(i);
    if (n < 0x20 || n === 0x7f) return false;
  }
  return true;
}
function timestamp(value: unknown): value is string {
  if (typeof value !== "string" || !UTC_PATTERN.test(value)) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString() === value;
}
function relativePath(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > 512) return false;
  if (value.startsWith("/") || value.includes("\\") || value.includes(":")) return false;
  return value.split("/").every((part) =>
    part.length > 0 && part !== "." && part !== ".." && /^[A-Za-z0-9._-]+$/u.test(part)
  );
}
function unique(values: readonly string[]): boolean {
  return new Set(values).size === values.length;
}
function baseLanguage(tag: unknown): CataloguedLanguageCode | null {
  const result = resolveLanguageTag(tag);
  return result.status === "catalogued" ? result.baseLanguage : null;
}
function reject(code: string, message: string, resourceId?: string): LanguageDataPackageFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_DATA_PACKAGE_SCHEMA_VERSION,
    status: "rejected",
    error: Object.freeze({ code, message, ...(resourceId === undefined ? {} : { resourceId }) })
  });
}
function rejectIntegrity(
  status: "rejected" | "unavailable",
  code: string,
  message: string,
  packageId?: string
): LanguageDataPackageIntegrityFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_DATA_PACKAGE_SCHEMA_VERSION,
    status,
    error: Object.freeze({ code, message }),
    ...(packageId === undefined ? {} : { packageId })
  });
}

function validateCorpusStats(value: unknown, resourceId: string): LanguageDataCorpusStats | LanguageDataPackageFailure {
  if (!isRecord(value) ||
      !onlyKeys(value, ["documentCount", "independentSourceCount", "genreCount", "testDocumentCount"]) ||
      !Number.isSafeInteger(value.documentCount) ||
      !Number.isSafeInteger(value.independentSourceCount) ||
      !Number.isSafeInteger(value.genreCount) ||
      !Number.isSafeInteger(value.testDocumentCount) ||
      (value.documentCount as number) < 3 ||
      (value.independentSourceCount as number) < 2 ||
      (value.genreCount as number) < 2 ||
      (value.testDocumentCount as number) < 1 ||
      (value.testDocumentCount as number) >= (value.documentCount as number)) {
    return reject("corpus-evidence-below-minimum",
      "El corpus requiere 3 documentos, 2 fuentes independientes, 2 géneros y un documento de test separado.", resourceId);
  }
  return Object.freeze({
    documentCount: value.documentCount as number,
    independentSourceCount: value.independentSourceCount as number,
    genreCount: value.genreCount as number,
    testDocumentCount: value.testDocumentCount as number
  });
}

function completeness(
  variants: readonly string[],
  resources: readonly LanguageDataPackageResource[]
): LanguageDataPackageCompleteness {
  const requiredPairs: string[] = [];
  const coveredPairs = new Set<string>();
  const families = new Set<LanguageDataResourceFamily>();
  const pending: string[] = [];
  const rejected: string[] = [];
  for (const family of LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES) {
    for (const variant of variants) requiredPairs.push(`${family}@${variant}`);
  }
  for (const item of resources) {
    families.add(item.family);
    for (const variant of item.variantTags) coveredPairs.add(`${item.family}@${variant}`);
    if (item.review.status === "pending") pending.push(item.resourceId);
    if (item.review.status === "rejected") rejected.push(item.resourceId);
  }
  const missing = requiredPairs.filter((pair) => !coveredPairs.has(pair));
  const missingFamilies = LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES.filter((family) => !families.has(family));
  const structurallyComplete = resources.length > 0 && missing.length === 0 &&
    pending.length === 0 && rejected.length === 0 &&
    resources.every((item) => item.review.status === "approved");
  return Object.freeze({
    resourceCount: resources.length,
    requiredFamilyCount: LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES.length,
    coveredFamilyCount: families.size,
    targetVariantCount: variants.length,
    coveredFamilyVariantCount: coveredPairs.size,
    requiredFamilyVariantCount: requiredPairs.length,
    missingFamilies: Object.freeze([...missingFamilies]),
    missingFamilyVariantPairs: Object.freeze(missing),
    pendingReviewResourceIds: Object.freeze(pending),
    rejectedReviewResourceIds: Object.freeze(rejected),
    structurallyComplete,
    status: resources.length === 0 ? "pending" : structurallyComplete ? "ready-for-integrity-check" : "partial"
  });
}

/**
 * Structural validation only. An empty template is valid but remains pending.
 * Every resource in this package must be project-authored or commissioned with
 * rights granted to the project; external evaluation data belongs elsewhere.
 */
export function validateLanguageDataPackageManifest(input: unknown): LanguageDataPackageResult {
  if (!isRecord(input)) return reject("invalid-package", "El paquete debe ser un objeto.");
  if (!onlyKeys(input, [
    "schemaVersion", "packageId", "packageVersion", "baseLanguage", "displayName",
    "targetVariantTags", "createdAt", "ownerReference", "resources"
  ])) return reject("unexpected-package-field", "El manifiesto contiene campos no admitidos.");
  if (input.schemaVersion !== LANGUAGE_DATA_PACKAGE_SCHEMA_VERSION) {
    return reject("unsupported-package-version", "Versión de paquete no soportada.");
  }
  if (!label(input.packageId, 128) ||
      typeof input.packageVersion !== "string" || !SEMVER_PATTERN.test(input.packageVersion) ||
      !label(input.displayName, 160) || !timestamp(input.createdAt) ||
      input.ownerReference !== "project") {
    return reject("invalid-package-identity", "Identidad, versión, fecha o propiedad del paquete inválidas.");
  }
  if (typeof input.baseLanguage !== "string" || baseLanguage(input.baseLanguage) !== input.baseLanguage) {
    return reject("unsupported-base-language", "El idioma base debe pertenecer al catálogo de los 30 idiomas.");
  }
  const code = input.baseLanguage as CataloguedLanguageCode;

  if (!Array.isArray(input.targetVariantTags) || input.targetVariantTags.length === 0 ||
      input.targetVariantTags.length > MAX_LANGUAGE_DATA_PACKAGE_VARIANTS ||
      !input.targetVariantTags.every((item) => label(item, 128)) ||
      !unique(input.targetVariantTags as string[]) ||
      !(input.targetVariantTags as string[]).includes(code)) {
    return reject("invalid-target-variants", "Las variantes objetivo deben ser únicas e incluir el idioma base.");
  }
  const variants = input.targetVariantTags as string[];
  for (const tag of variants) {
    if (baseLanguage(tag) !== code) {
      return reject("variant-language-mismatch", `La etiqueta ${tag} no pertenece a ${code} o no está catalogada.`);
    }
  }
  if (!Array.isArray(input.resources) || input.resources.length > MAX_LANGUAGE_DATA_PACKAGE_RESOURCES) {
    return reject("invalid-resource-list", "resources debe ser una lista de hasta 10.000 recursos.");
  }

  const ids = new Set<string>();
  const paths = new Set<string>();
  const resources: LanguageDataPackageResource[] = [];
  for (const raw of input.resources as readonly unknown[]) {
    if (!isRecord(raw)) return reject("invalid-resource", "Cada recurso debe ser un objeto.");
    if (!label(raw.resourceId, 128)) return reject("invalid-resource-id", "resourceId inválido.");
    const id = raw.resourceId;
    if (ids.has(id)) return reject("duplicate-resource-id", "resourceId duplicado.", id);
    if (!onlyKeys(raw, [
      "resourceId", "family", "relativePath", "format", "byteLength", "sha256",
      "languageTag", "variantTags", "observedScripts", "direction", "origin",
      "rightsHolderReference", "rightsGrantReference", "creatorReference",
      "sourceReference", "createdAt", "privacyStatus", "review", "corpusStats"
    ])) return reject("unexpected-resource-field", "El recurso contiene campos no admitidos.", id);

    if (typeof raw.family !== "string" ||
        !(LANGUAGE_DATA_PACKAGE_SUPPORTED_FAMILIES as readonly string[]).includes(raw.family) ||
        !relativePath(raw.relativePath) ||
        typeof raw.format !== "string" || !FORMAT_CODES.has(raw.format) ||
        !Number.isSafeInteger(raw.byteLength) || (raw.byteLength as number) <= 0 ||
        (raw.byteLength as number) > MAX_LANGUAGE_DATA_PACKAGE_RESOURCE_BYTES ||
        typeof raw.sha256 !== "string" || !HASH_PATTERN.test(raw.sha256)) {
      return reject("invalid-resource-integrity-metadata", "Familia, ruta, formato, tamaño o SHA-256 inválidos.", id);
    }
    if (paths.has(raw.relativePath)) return reject("duplicate-resource-path", "La ruta del recurso está duplicada.", id);
    if (typeof raw.languageTag !== "string" || baseLanguage(raw.languageTag) !== code) {
      return reject("resource-language-mismatch", "La etiqueta del recurso no corresponde al paquete.", id);
    }
    if (!Array.isArray(raw.variantTags) || raw.variantTags.length === 0 ||
        !raw.variantTags.every((tag) => typeof tag === "string" && variants.includes(tag)) ||
        !unique(raw.variantTags as string[]) || !(raw.variantTags as string[]).includes(raw.languageTag)) {
      return reject("invalid-resource-variants", "El recurso debe enumerar variantes objetivo e incluir languageTag.", id);
    }
    if (!Array.isArray(raw.observedScripts) || raw.observedScripts.length === 0 ||
        !raw.observedScripts.every((script) => typeof script === "string" && SCRIPT_CODES.has(script)) ||
        !unique(raw.observedScripts as string[]) || typeof raw.direction !== "string" || !DIRECTIONS.has(raw.direction)) {
      return reject("invalid-resource-script", "Scripts o dirección del recurso inválidos.", id);
    }
    if (typeof raw.origin !== "string" ||
        !["project-authored", "project-commissioned"].includes(raw.origin) ||
        raw.rightsHolderReference !== "project" ||
        !label(raw.rightsGrantReference, 192) ||
        !label(raw.creatorReference, 128) ||
        !label(raw.sourceReference, 256) ||
        !timestamp(raw.createdAt) ||
        typeof raw.privacyStatus !== "string" || !["non-personal", "deidentified"].includes(raw.privacyStatus)) {
      return reject("resource-rights-or-privacy-incomplete",
        "El recurso debe ser propio o encargado, tener derechos del proyecto y privacidad aprobada.", id);
    }
    if (!isRecord(raw.review) ||
        !onlyKeys(raw.review, ["status", "reviewerReferences", "evidenceReference", "reviewedAt", "adjudicationReference"]) ||
        typeof raw.review.status !== "string" || !REVIEW_CODES.has(raw.review.status) ||
        !Array.isArray(raw.review.reviewerReferences) ||
        !raw.review.reviewerReferences.every((reviewer) => label(reviewer, 128)) ||
        !unique(raw.review.reviewerReferences as string[]) ||
        !label(raw.review.evidenceReference, 256)) {
      return reject("invalid-resource-review", "La revisión está incompleta o contiene campos no admitidos.", id);
    }
    if (raw.review.status === "approved" &&
        ((raw.review.reviewerReferences as string[]).length < 2 || !timestamp(raw.review.reviewedAt))) {
      return reject("review-requires-two-reviewers", "La aprobación requiere dos revisores y fecha UTC.", id);
    }
    if (raw.review.status === "rejected" && (raw.review.reviewerReferences as string[]).length === 0) {
      return reject("rejected-review-missing-reviewer", "El rechazo debe identificar al menos un revisor.", id);
    }

    const isCorpus = CORPUS_FAMILIES.has(raw.family);
    let stats: LanguageDataCorpusStats | undefined;
    if (isCorpus) {
      const checked = validateCorpusStats(raw.corpusStats, id);
      if ("status" in checked) return checked;
      stats = checked;
      if (raw.family === "gold-evaluation" &&
          (raw.review.status !== "approved" || !label(raw.review.adjudicationReference, 256))) {
        return reject("gold-review-incomplete", "Gold exige dos revisores, aprobación y referencia de adjudicación.", id);
      }
    } else if (raw.corpusStats !== undefined) {
      return reject("unexpected-corpus-stats", "corpusStats solo se admite en familias de corpus/gold.", id);
    }

    const review: LanguageDataResourceReview = Object.freeze({
      status: raw.review.status as LanguageDataResourceReviewStatus,
      reviewerReferences: Object.freeze([...(raw.review.reviewerReferences as string[])]),
      evidenceReference: raw.review.evidenceReference,
      ...(typeof raw.review.reviewedAt === "string" ? { reviewedAt: raw.review.reviewedAt } : {}),
      ...(typeof raw.review.adjudicationReference === "string"
        ? { adjudicationReference: raw.review.adjudicationReference }
        : {})
    });
    resources.push(Object.freeze({
      resourceId: id,
      family: raw.family as LanguageDataResourceFamily,
      relativePath: raw.relativePath,
      format: raw.format as LanguageDataResourceFormat,
      byteLength: raw.byteLength as number,
      sha256: raw.sha256,
      languageTag: raw.languageTag,
      variantTags: Object.freeze([...(raw.variantTags as string[])]),
      observedScripts: Object.freeze([...(raw.observedScripts as UnicodeScriptCode[])]),
      direction: raw.direction as TextDirectionFlow,
      origin: raw.origin as "project-authored" | "project-commissioned",
      rightsHolderReference: "project",
      rightsGrantReference: raw.rightsGrantReference,
      creatorReference: raw.creatorReference,
      sourceReference: raw.sourceReference,
      createdAt: raw.createdAt,
      privacyStatus: raw.privacyStatus as "non-personal" | "deidentified",
      review,
      ...(stats === undefined ? {} : { corpusStats: stats })
    }));
    ids.add(id);
    paths.add(raw.relativePath);
  }

  const normalized: LanguageDataPackageManifest = Object.freeze({
    schemaVersion: LANGUAGE_DATA_PACKAGE_SCHEMA_VERSION,
    packageId: input.packageId,
    packageVersion: input.packageVersion,
    baseLanguage: code,
    displayName: input.displayName,
    targetVariantTags: Object.freeze([...variants]),
    createdAt: input.createdAt,
    ownerReference: "project",
    resources: Object.freeze(resources)
  });
  return Object.freeze({
    schemaVersion: LANGUAGE_DATA_PACKAGE_SCHEMA_VERSION,
    status: "valid",
    manifest: normalized,
    completeness: completeness(normalized.targetVariantTags, normalized.resources)
  });
}

function isAsyncIterable(value: unknown): value is AsyncIterable<Uint8Array> {
  return typeof value === "object" && value !== null &&
    Symbol.asyncIterator in value &&
    typeof (value as { [Symbol.asyncIterator]?: unknown })[Symbol.asyncIterator] === "function";
}

/** Verifies all package files in bounded streaming mode without buffering them in memory. */
export async function verifyLanguageDataPackageAssets(
  input: VerifyLanguageDataPackageAssetsInput
): Promise<LanguageDataPackageIntegrityResult> {
  const checked = validateLanguageDataPackageManifest(input.manifest);
  if (checked.status !== "valid") {
    return rejectIntegrity("rejected", checked.error.code, checked.error.message);
  }
  const manifest = checked.manifest;
  if (manifest.resources.length === 0) {
    return rejectIntegrity("unavailable", "package-has-no-resources",
      "El paquete no contiene recursos reales.", manifest.packageId);
  }
  if (!Array.isArray(input.assets)) {
    return rejectIntegrity("rejected", "invalid-assets", "assets debe ser una lista.", manifest.packageId);
  }

  const resourceById = new Map(manifest.resources.map((item) => [item.resourceId, item]));
  const assetById = new Map<string, LanguageDataPackageAssetStream>();
  for (const asset of input.assets) {
    if (!isRecord(asset) || !label(asset.resourceId, 128) ||
        !isAsyncIterable(asset.chunks) || !resourceById.has(asset.resourceId) ||
        assetById.has(asset.resourceId)) {
      return rejectIntegrity("rejected", "invalid-or-duplicate-asset",
        "Asset desconocido, duplicado o con flujo inválido.", manifest.packageId);
    }
    assetById.set(asset.resourceId, {
      resourceId: asset.resourceId,
      chunks: asset.chunks
    });
  }
  if (assetById.size !== resourceById.size) {
    return rejectIntegrity("unavailable", "missing-assets",
      "Falta un flujo de bytes para cada recurso del manifiesto.", manifest.packageId);
  }

  const limits = input.limits ?? {};
  const maxResourceBytes = limits.maxResourceBytes ?? MAX_LANGUAGE_DATA_PACKAGE_RESOURCE_BYTES;
  const maxTotalBytes = limits.maxTotalBytes ?? MAX_LANGUAGE_DATA_PACKAGE_TOTAL_BYTES;
  const maxChunks = limits.maxChunks ?? MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNKS;
  const maxChunkBytes = limits.maxChunkBytes ?? MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES;
  if (![maxResourceBytes, maxTotalBytes, maxChunks, maxChunkBytes].every(
    (value) => Number.isSafeInteger(value) && value > 0
  )) {
    return rejectIntegrity("rejected", "invalid-digest-limits", "Los límites deben ser enteros positivos.", manifest.packageId);
  }

  let totalByteLength = 0;
  const verified: Array<{
    resourceId: string;
    expectedSha256: string;
    actualSha256: string;
    expectedByteLength: number;
    actualByteLength: number;
  }> = [];

  for (const resource of manifest.resources) {
    if (resource.byteLength > maxResourceBytes) {
      return rejectIntegrity("rejected", "resource-exceeds-limit",
        "Un recurso supera el límite configurado.", manifest.packageId);
    }
    const asset = assetById.get(resource.resourceId);
    if (asset === undefined) {
      return rejectIntegrity("unavailable", "missing-asset-stream",
        "Falta el flujo de bytes de un recurso.", manifest.packageId);
    }
    const hasher = new Sha256();
    let actualByteLength = 0;
    let chunkCount = 0;
    try {
      for await (const chunk of asset.chunks) {
        if (!(chunk instanceof Uint8Array)) {
          return rejectIntegrity("rejected", "invalid-asset-chunk",
            "Cada fragmento debe ser Uint8Array.", manifest.packageId);
        }
        if (chunk.byteLength > maxChunkBytes) {
          return rejectIntegrity("rejected", "asset-chunk-exceeds-limit",
            "Un fragmento supera el límite configurado.", manifest.packageId);
        }
        if (++chunkCount > maxChunks) {
          return rejectIntegrity("rejected", "too-many-asset-chunks",
            "El recurso supera el máximo de fragmentos.", manifest.packageId);
        }
        actualByteLength += chunk.byteLength;
        totalByteLength += chunk.byteLength;
        if (actualByteLength > maxResourceBytes || totalByteLength > maxTotalBytes) {
          return rejectIntegrity("rejected", "asset-byte-limit-exceeded",
            "El paquete supera el presupuesto de bytes.", manifest.packageId);
        }
        hasher.update(chunk);
      }
    } catch (error) {
      return rejectIntegrity("unavailable", "asset-stream-failed",
        error instanceof Error ? error.message : "No se pudo leer el flujo.", manifest.packageId);
    }

    const actualSha256 = hasher.digestHex();
    if (actualByteLength !== resource.byteLength) {
      return Object.freeze({
        schemaVersion: LANGUAGE_DATA_PACKAGE_SCHEMA_VERSION,
        status: "mismatch",
        packageId: manifest.packageId,
        resourceId: resource.resourceId,
        reason: "byte-length-mismatch",
        expectedSha256: resource.sha256,
        actualSha256,
        expectedByteLength: resource.byteLength,
        actualByteLength
      });
    }
    if (actualSha256 !== resource.sha256) {
      return Object.freeze({
        schemaVersion: LANGUAGE_DATA_PACKAGE_SCHEMA_VERSION,
        status: "mismatch",
        packageId: manifest.packageId,
        resourceId: resource.resourceId,
        reason: "sha256-mismatch",
        expectedSha256: resource.sha256,
        actualSha256,
        expectedByteLength: resource.byteLength,
        actualByteLength
      });
    }
    verified.push(Object.freeze({
      resourceId: resource.resourceId,
      expectedSha256: resource.sha256,
      actualSha256,
      expectedByteLength: resource.byteLength,
      actualByteLength
    }));
  }

  return Object.freeze({
    schemaVersion: LANGUAGE_DATA_PACKAGE_SCHEMA_VERSION,
    status: "verified",
    readinessStatus: checked.completeness.structurallyComplete ? "ready-offline" : "incomplete",
    packageId: manifest.packageId,
    verifiedResourceCount: verified.length,
    totalByteLength,
    resources: Object.freeze(verified)
  });
}
