/**
 * LNG-003D: rights, privacy, provenance and gold-label corpus manifest.
 * This module records metadata only; it never stores corpus text or fetches sources.
 */
import { resolveLanguageTag, LANGUAGE_CATALOG } from "./language-catalog.js";
import type { CataloguedLanguageCode } from "./language-catalog.js";
import type { LanguageCandidateDocumentFormat } from "./language-candidate-evaluation.js";
import { Sha256 } from "./sha256.js";
import type { UnicodeScriptCode, TextDirectionFlow } from "./unicode-script-profile.js";

export const LANGUAGE_CORPUS_MANIFEST_SCHEMA_VERSION = "1.1.0" as const;
export const MAX_LANGUAGE_CORPUS_MANIFEST_RECORDS = 1_000;
export const MAX_LANGUAGE_CORPUS_MANIFEST_TEXT_UNITS = 16 * 1024 * 1024;
export const MAX_LANGUAGE_CORPUS_RECORD_TEXT_UNITS = 2 * 1024 * 1024;
export const MAX_LANGUAGE_CORPUS_CANONICAL_TEXT_UTF8_BYTES = 6 * 1024 * 1024;
export const MAX_LANGUAGE_CORPUS_RECORD_BYTES = 256 * 1024 * 1024;
export const MAX_LANGUAGE_CORPUS_DIGEST_BYTES = 256 * 1024 * 1024;
export const MAX_LANGUAGE_CORPUS_DIGEST_CHUNKS = 8_192;
export const MAX_LANGUAGE_CORPUS_DIGEST_CHUNK_BYTES = 1024 * 1024;

export type LanguageCorpusRightsBasis =
  | "author-owned"
  | "public-domain"
  | "open-license"
  | "direct-permission"
  | "synthetic";

export type LanguageCorpusDataClassification =
  | "synthetic"
  | "owned-nonpersonal"
  | "public-nonpersonal"
  | "deidentified";

export type LanguageCorpusPiiDisposition = "none-identified" | "redacted";
export type LanguageCorpusRecordKind = "single-language" | "mixed-language" | "unknown";
export type LanguageCorpusPartition = "development" | "validation" | "test";

export interface LanguageCorpusProvenance {
  readonly sourceName: string;
  readonly sourceReference: string;
  readonly collectedAt: string;
}

export interface LanguageCorpusRightsReview {
  readonly status: "approved";
  readonly usageScope: "evaluation-only";
  readonly reviewerReference: string;
  readonly reviewReference: string;
  readonly evidenceReference: string;
  readonly reviewedAt: string;
}

export interface LanguageCorpusPrivacyReview {
  readonly status: "approved";
  readonly reviewerReference: string;
  readonly reviewReference: string;
  readonly evidenceReference: string;
  readonly retentionPolicyReference: string;
  readonly reviewedAt: string;
}

export interface LanguageCorpusGoldReview {
  readonly status: "approved";
  readonly reviewReference: string;
  readonly reviewerReferences: readonly string[];
  readonly reviewedAt: string;
  readonly adjudicationNote?: string;
}

export interface LanguageCorpusManifestRecord {
  readonly recordId: string;
  readonly sourceDocumentReference: string;
  readonly sourceRevision: number;
  /** Absolute start offset in the canonical source document, UTF-16 inclusive. */
  readonly sourceStartUtf16: number;
  readonly partition: LanguageCorpusPartition;
  /** Digest and byte length of the original source file. */
  readonly contentSha256: string;
  readonly byteLength: number;
  /** Digest and UTF-8 byte length of the exact extracted canonical text. */
  readonly canonicalTextSha256: string;
  readonly canonicalTextUtf8ByteLength: number;
  readonly textLengthUtf16: number;
  readonly format: LanguageCandidateDocumentFormat;
  readonly genre?: string;
  readonly kind: LanguageCorpusRecordKind;
  readonly goldBaseLanguages: readonly CataloguedLanguageCode[];
  readonly goldVariantTags: readonly string[];
  readonly observedScripts: readonly UnicodeScriptCode[];
  readonly direction: TextDirectionFlow;
  readonly rightsBasis: LanguageCorpusRightsBasis;
  readonly rightsHolderReference: string;
  readonly licenseIdentifier: string;
  readonly attributionText: string;
  readonly rightsEvidenceReference: string;
  readonly dataClassification: LanguageCorpusDataClassification;
  readonly piiDisposition: LanguageCorpusPiiDisposition;
  readonly goldReview: LanguageCorpusGoldReview;
}

export interface LanguageCorpusManifest {
  readonly schemaVersion: typeof LANGUAGE_CORPUS_MANIFEST_SCHEMA_VERSION;
  readonly manifestId: string;
  readonly datasetId: string;
  readonly datasetVersion: string;
  readonly title: string;
  readonly provenance: LanguageCorpusProvenance;
  readonly rightsReview: LanguageCorpusRightsReview;
  readonly privacyReview: LanguageCorpusPrivacyReview;
  readonly records: readonly LanguageCorpusManifestRecord[];
}

export interface LanguageCorpusManifestSuccess {
  readonly schemaVersion: typeof LANGUAGE_CORPUS_MANIFEST_SCHEMA_VERSION;
  readonly status: "valid";
  readonly manifest: LanguageCorpusManifest;
  readonly manifestSha256: string;
  readonly summary: {
    readonly recordCount: number;
    readonly totalTextLengthUtf16: number;
    readonly uniqueSourceDocumentCount: number;
    readonly variantAnnotatedRecordCount: number;
    readonly developmentRecordCount: number;
    readonly validationRecordCount: number;
    readonly testRecordCount: number;
  };
  readonly warnings: readonly string[];
}

export interface LanguageCorpusManifestFailure {
  readonly schemaVersion: typeof LANGUAGE_CORPUS_MANIFEST_SCHEMA_VERSION;
  readonly status: "rejected";
  readonly manifest: null;
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly recordId?: string;
  };
}

export type LanguageCorpusManifestResult =
  | LanguageCorpusManifestSuccess
  | LanguageCorpusManifestFailure;

export interface LanguageCorpusDigestLimits {
  readonly maxBytes?: number;
  readonly maxChunks?: number;
  readonly maxChunkBytes?: number;
}

export interface LanguageCorpusDigestVerificationInput {
  readonly expectedSha256: string;
  readonly expectedByteLength: number;
  readonly chunks: AsyncIterable<Uint8Array>;
  readonly limits?: LanguageCorpusDigestLimits;
}

export interface LanguageCorpusDigestVerificationSuccess {
  readonly schemaVersion: typeof LANGUAGE_CORPUS_MANIFEST_SCHEMA_VERSION;
  readonly status: "verified";
  readonly expectedSha256: string;
  readonly actualSha256: string;
  readonly expectedByteLength: number;
  readonly actualByteLength: number;
}

export interface LanguageCorpusDigestVerificationMismatch {
  readonly schemaVersion: typeof LANGUAGE_CORPUS_MANIFEST_SCHEMA_VERSION;
  readonly status: "mismatch";
  readonly reason: "sha256-mismatch" | "byte-length-mismatch";
  readonly expectedSha256: string;
  readonly actualSha256: string;
  readonly expectedByteLength: number;
  readonly actualByteLength: number;
}

export interface LanguageCorpusDigestVerificationFailure {
  readonly schemaVersion: typeof LANGUAGE_CORPUS_MANIFEST_SCHEMA_VERSION;
  readonly status: "rejected" | "unavailable";
  readonly error: { readonly code: string; readonly message: string };
}

export type LanguageCorpusDigestVerificationResult =
  | LanguageCorpusDigestVerificationSuccess
  | LanguageCorpusDigestVerificationMismatch
  | LanguageCorpusDigestVerificationFailure;

type RecordValue = Record<string, unknown>;

const LANGUAGE_CODES = new Set<string>(LANGUAGE_CATALOG.map((entry) => entry.tag));
const SCRIPT_CODES = new Set<string>([
  "Latn", "Cyrl", "Grek", "Arab", "Hebr", "Hani", "Hira", "Kana",
  "Hang", "Deva", "Beng", "Thai", "Taml"
]);
const FORMATS = new Set<string>(["txt", "markdown", "epub", "pdf", "docx", "other"]);
const RIGHTS_BASES = new Set<string>([
  "author-owned", "public-domain", "open-license", "direct-permission", "synthetic"
]);
const DATA_CLASSES = new Set<string>([
  "synthetic", "owned-nonpersonal", "public-nonpersonal", "deidentified"
]);
const PII_DISPOSITIONS = new Set<string>(["none-identified", "redacted"]);
const RECORD_KINDS = new Set<string>(["single-language", "mixed-language", "unknown"]);
const PARTITIONS = new Set<string>(["development", "validation", "test"]);
const DIRECTIONS = new Set<string>([
  "ltr", "rtl", "mixed", "neutral", "partially-determined", "unclassified"
]);
const HASH_PATTERN = /^[a-f0-9]{64}$/u;
const SEMVER_PATTERN = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/u;
const UTC_TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u;

const isRecord = (value: unknown): value is RecordValue =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function hasControlCharacters(value: string): boolean {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index);
    if (code < 0x20 || (code >= 0x7f && code <= 0x9f)) return true;
  }
  return false;
}

function validLabel(value: unknown, maxUnits: number): value is string {
  return typeof value === "string" &&
    value.length > 0 &&
    value.length <= maxUnits &&
    value.trim() === value &&
    !hasControlCharacters(value);
}

function validTimestamp(value: unknown): value is string {
  if (typeof value !== "string" || !UTC_TIMESTAMP_PATTERN.test(value)) return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === value;
}

function onlyKeys(value: RecordValue, allowed: readonly string[]): boolean {
  const keys = new Set(allowed);
  return Object.keys(value).every((key) => keys.has(key));
}

function uniqueStrings(values: readonly string[]): boolean {
  return new Set(values).size === values.length;
}

function failure(code: string, message: string, recordId?: string): LanguageCorpusManifestFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_CORPUS_MANIFEST_SCHEMA_VERSION,
    status: "rejected",
    manifest: null,
    error: Object.freeze({ code, message, ...(recordId === undefined ? {} : { recordId }) })
  });
}

function digestFailure(
  status: "rejected" | "unavailable",
  code: string,
  message: string
): LanguageCorpusDigestVerificationFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_CORPUS_MANIFEST_SCHEMA_VERSION,
    status,
    error: Object.freeze({ code, message })
  });
}

function normalizeGenre(value: string): string {
  return value.normalize("NFC").trim().replace(/\s+/gu, " ").toLowerCase();
}

function cmp(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

/**
 * Validates a metadata-only manifest. It does not fetch files or independently
 * certify a license, privacy assessment, reviewer identity or gold annotation.
 */
export function validateLanguageCorpusManifest(input: unknown): LanguageCorpusManifestResult {
  if (!isRecord(input)) return failure("invalid-manifest", "El manifiesto debe ser un objeto.");
  if (!onlyKeys(input, [
    "schemaVersion", "manifestId", "datasetId", "datasetVersion", "title",
    "provenance", "rightsReview", "privacyReview", "records"
  ])) {
    return failure("unexpected-manifest-field", "El manifiesto contiene campos no admitidos; el texto fuente no se almacena aquí.");
  }
  if (input.schemaVersion !== LANGUAGE_CORPUS_MANIFEST_SCHEMA_VERSION) {
    return failure("unsupported-manifest-version", "La versión del manifiesto no está soportada.");
  }
  if (!validLabel(input.manifestId, 128) ||
      !validLabel(input.datasetId, 128) ||
      typeof input.datasetVersion !== "string" ||
      !SEMVER_PATTERN.test(input.datasetVersion) ||
      !validLabel(input.title, 160)) {
    return failure("invalid-manifest-identity", "Identidad, versión semántica o título del manifiesto inválidos.");
  }

  const rawProvenance = input.provenance;
  if (!isRecord(rawProvenance) ||
      !onlyKeys(rawProvenance, ["sourceName", "sourceReference", "collectedAt"]) ||
      !validLabel(rawProvenance.sourceName, 160) ||
      !validLabel(rawProvenance.sourceReference, 256) ||
      !validTimestamp(rawProvenance.collectedAt)) {
    return failure("invalid-provenance", "La procedencia requiere nombre, referencia opaca y fecha UTC válida.");
  }

  const rawRights = input.rightsReview;
  if (!isRecord(rawRights) ||
      !onlyKeys(rawRights, [
        "status", "usageScope", "reviewerReference", "reviewReference",
        "evidenceReference", "reviewedAt"
      ]) ||
      rawRights.status !== "approved" ||
      rawRights.usageScope !== "evaluation-only" ||
      !validLabel(rawRights.reviewerReference, 128) ||
      !validLabel(rawRights.reviewReference, 160) ||
      !validLabel(rawRights.evidenceReference, 256) ||
      !validTimestamp(rawRights.reviewedAt)) {
    return failure("rights-review-incomplete", "Se requiere revisión de derechos aprobada, evidencia trazable y alcance evaluation-only.");
  }

  const rawPrivacy = input.privacyReview;
  if (!isRecord(rawPrivacy) ||
      !onlyKeys(rawPrivacy, [
        "status", "reviewerReference", "reviewReference", "evidenceReference",
        "retentionPolicyReference", "reviewedAt"
      ]) ||
      rawPrivacy.status !== "approved" ||
      !validLabel(rawPrivacy.reviewerReference, 128) ||
      !validLabel(rawPrivacy.reviewReference, 160) ||
      !validLabel(rawPrivacy.evidenceReference, 256) ||
      !validLabel(rawPrivacy.retentionPolicyReference, 160) ||
      !validTimestamp(rawPrivacy.reviewedAt)) {
    return failure("privacy-review-incomplete", "Se requiere revisión de privacidad aprobada, evidencia y política de retención.");
  }

  if (!Array.isArray(input.records) ||
      input.records.length === 0 ||
      input.records.length > MAX_LANGUAGE_CORPUS_MANIFEST_RECORDS) {
    return failure("invalid-record-count", "El manifiesto debe contener entre 1 y 1.000 registros.");
  }

  const recordIds = new Set<string>();
  const digests = new Map<string, { sourceDocumentReference: string; sourceRevision: number; partition: string; byteLength: number }>();
  const sourcePartitions = new Map<string, string>();
  const sourceRanges = new Map<string, Array<{ start: number; end: number }>>();
  const records: LanguageCorpusManifestRecord[] = [];
  let totalTextLengthUtf16 = 0;
  let variantAnnotatedRecordCount = 0;
  let developmentRecordCount = 0;
  let validationRecordCount = 0;
  let testRecordCount = 0;

  for (const rawRecord of input.records as readonly unknown[]) {
    if (!isRecord(rawRecord)) return failure("invalid-record", "Cada registro debe ser un objeto.");
    const recordId = rawRecord.recordId;
    if (!validLabel(recordId, 128)) return failure("invalid-record-id", "recordId inválido.");
    if (!onlyKeys(rawRecord, [
      "recordId", "sourceDocumentReference", "sourceRevision", "sourceStartUtf16", "partition",
      "contentSha256", "byteLength", "canonicalTextSha256", "canonicalTextUtf8ByteLength",
      "textLengthUtf16", "format", "genre", "kind",
      "goldBaseLanguages", "goldVariantTags", "observedScripts", "direction",
      "rightsBasis", "rightsHolderReference", "licenseIdentifier", "attributionText",
      "rightsEvidenceReference", "dataClassification", "piiDisposition", "goldReview"
    ])) {
      return failure("unexpected-record-field", "El registro contiene campos no admitidos; no debe incluir texto, cuerpo ni extractos.", recordId);
    }
    if (recordIds.has(recordId)) return failure("duplicate-record-id", "recordId duplicado.", recordId);
    recordIds.add(recordId);

    const sourceDocumentReference = rawRecord.sourceDocumentReference;
    if (!validLabel(sourceDocumentReference, 256)) {
      return failure("invalid-source-document-reference", "La referencia al documento fuente es obligatoria.", recordId);
    }
    if (typeof rawRecord.sourceRevision !== "number" ||
        !Number.isSafeInteger(rawRecord.sourceRevision) ||
        rawRecord.sourceRevision < 0) {
      return failure("invalid-source-revision", "sourceRevision debe ser un entero seguro no negativo.", recordId);
    }
    if (typeof rawRecord.sourceStartUtf16 !== "number" ||
        !Number.isSafeInteger(rawRecord.sourceStartUtf16) ||
        rawRecord.sourceStartUtf16 < 0) {
      return failure("invalid-source-start-offset", "sourceStartUtf16 debe ser un offset absoluto UTF-16 válido.", recordId);
    }
    if (typeof rawRecord.partition !== "string" || !PARTITIONS.has(rawRecord.partition)) {
      return failure("invalid-partition", "partition debe ser development, validation o test.", recordId);
    }
    const existingPartition = sourcePartitions.get(sourceDocumentReference);
    if (existingPartition !== undefined && existingPartition !== rawRecord.partition) {
      return failure("document-partition-leakage", "Un mismo documento fuente no puede distribuirse entre varias particiones.", recordId);
    }
    sourcePartitions.set(sourceDocumentReference, rawRecord.partition);

    if (typeof rawRecord.contentSha256 !== "string" || !HASH_PATTERN.test(rawRecord.contentSha256)) {
      return failure("invalid-content-digest", "contentSha256 debe ser SHA-256 hexadecimal minúsculo de 64 caracteres.", recordId);
    }
    if (typeof rawRecord.canonicalTextSha256 !== "string" ||
        !HASH_PATTERN.test(rawRecord.canonicalTextSha256)) {
      return failure("invalid-canonical-text-digest", "canonicalTextSha256 debe ser SHA-256 hexadecimal minúsculo de 64 caracteres.", recordId);
    }
    if (typeof rawRecord.canonicalTextUtf8ByteLength !== "number" ||
        !Number.isSafeInteger(rawRecord.canonicalTextUtf8ByteLength) ||
        rawRecord.canonicalTextUtf8ByteLength < 1 ||
        rawRecord.canonicalTextUtf8ByteLength > MAX_LANGUAGE_CORPUS_CANONICAL_TEXT_UTF8_BYTES) {
      return failure("invalid-canonical-text-byte-length", "canonicalTextUtf8ByteLength debe ser positivo y no superar 6 MiB.", recordId);
    }

    if (typeof rawRecord.byteLength !== "number" ||
        !Number.isSafeInteger(rawRecord.byteLength) ||
        rawRecord.byteLength < 1 ||
        rawRecord.byteLength > MAX_LANGUAGE_CORPUS_RECORD_BYTES) {
      return failure("invalid-record-byte-length", "byteLength debe ser positivo y no superar 256 MiB.", recordId);
    }

    // One original file may produce several non-overlapping canonical records.
    // Reuse its raw-file digest only within the same document revision/partition.
    const previousDigest = digests.get(rawRecord.contentSha256);
    if (previousDigest !== undefined &&
        (previousDigest.sourceDocumentReference !== sourceDocumentReference ||
         previousDigest.sourceRevision !== rawRecord.sourceRevision ||
         previousDigest.partition !== rawRecord.partition ||
         previousDigest.byteLength !== rawRecord.byteLength)) {
      return failure("duplicate-content-digest", "El mismo archivo fuente no puede reutilizarse entre documentos, revisiones o particiones.", recordId);
    }
    if (previousDigest === undefined) {
      digests.set(rawRecord.contentSha256, {
        sourceDocumentReference,
        sourceRevision: rawRecord.sourceRevision,
        partition: rawRecord.partition,
        byteLength: rawRecord.byteLength
      });
    }
    if (typeof rawRecord.textLengthUtf16 !== "number" ||
        !Number.isSafeInteger(rawRecord.textLengthUtf16) ||
        rawRecord.textLengthUtf16 < 1 ||
        rawRecord.textLengthUtf16 > MAX_LANGUAGE_CORPUS_RECORD_TEXT_UNITS ||
        !Number.isSafeInteger(rawRecord.sourceStartUtf16 + rawRecord.textLengthUtf16)) {
      return failure("invalid-record-text-length", "textLengthUtf16 debe ser positivo y su rango UTF-16 absoluto debe ser seguro.", recordId);
    }
    const rangeKey = sourceDocumentReference + "\u0000" + rawRecord.sourceRevision;
    const rangeStart = rawRecord.sourceStartUtf16 as number;
    const rangeLength = rawRecord.textLengthUtf16 as number;
    const rangeEnd = rangeStart + rangeLength;
    const existingRanges = sourceRanges.get(rangeKey) ?? [];
    if (existingRanges.some(range =>
      rangeStart < range.end && range.start < rangeEnd
    )) {
      return failure("overlapping-source-ranges", "Los segmentos de una misma revisión de documento fuente no pueden solaparse.", recordId);
    }
    existingRanges.push({ start: rawRecord.sourceStartUtf16, end: rangeEnd });
    sourceRanges.set(rangeKey, existingRanges);
    totalTextLengthUtf16 += rawRecord.textLengthUtf16;
    if (!Number.isSafeInteger(totalTextLengthUtf16) ||
        totalTextLengthUtf16 > MAX_LANGUAGE_CORPUS_MANIFEST_TEXT_UNITS) {
      return failure("manifest-text-budget-exceeded", "El total declarado del manifiesto excede 16 Mi unidades UTF-16.", recordId);
    }

    if (typeof rawRecord.format !== "string" || !FORMATS.has(rawRecord.format)) {
      return failure("invalid-record-format", "format debe ser txt, markdown, epub, pdf, docx u other.", recordId);
    }
    let genre: string | undefined;
    if (rawRecord.genre !== undefined) {
      if (!validLabel(rawRecord.genre, 64)) return failure("invalid-record-genre", "genre debe ser una etiqueta de hasta 64 unidades.", recordId);
      genre = normalizeGenre(rawRecord.genre);
      if (genre.length === 0) return failure("invalid-record-genre", "genre no puede quedar vacío tras normalizarse.", recordId);
    }

    if (typeof rawRecord.kind !== "string" || !RECORD_KINDS.has(rawRecord.kind)) {
      return failure("invalid-record-kind", "kind debe ser single-language, mixed-language o unknown.", recordId);
    }
    if (!Array.isArray(rawRecord.goldBaseLanguages) ||
        rawRecord.goldBaseLanguages.some((code) => typeof code !== "string" || !LANGUAGE_CODES.has(code)) ||
        !uniqueStrings(rawRecord.goldBaseLanguages as string[])) {
      return failure("invalid-gold-languages", "goldBaseLanguages debe ser una lista única del catálogo de 30 idiomas.", recordId);
    }
    const goldBaseLanguages = Object.freeze([...(rawRecord.goldBaseLanguages as string[])].sort() as CataloguedLanguageCode[]);
    if ((rawRecord.kind === "single-language" && goldBaseLanguages.length !== 1) ||
        (rawRecord.kind === "mixed-language" && goldBaseLanguages.length < 2) ||
        (rawRecord.kind === "unknown" && goldBaseLanguages.length !== 0)) {
      return failure("gold-kind-mismatch", "La cantidad de idiomas gold no coincide con el tipo de registro.", recordId);
    }

    const rawVariantTags = rawRecord.goldVariantTags === undefined ? [] : rawRecord.goldVariantTags;
    if (!Array.isArray(rawVariantTags) || rawVariantTags.length > goldBaseLanguages.length) {
      return failure("invalid-gold-variants", "goldVariantTags debe ser una lista válida y no superar los idiomas gold.", recordId);
    }
    const canonicalVariants: string[] = [];
    for (const rawTag of rawVariantTags as readonly unknown[]) {
      if (typeof rawTag !== "string") return failure("invalid-gold-variant-tag", "Cada variante gold debe ser texto.", recordId);
      const resolution = resolveLanguageTag(rawTag);
      if (resolution.status !== "catalogued" ||
          !resolution.isVariant ||
          !goldBaseLanguages.includes(resolution.baseLanguage)) {
        return failure("invalid-gold-variant-tag", "La variante debe estar catalogada y pertenecer a un idioma gold del registro.", recordId);
      }
      canonicalVariants.push(resolution.canonicalTag);
    }
    if (!uniqueStrings(canonicalVariants)) return failure("duplicate-gold-variant", "Hay variantes gold duplicadas.", recordId);
    if (rawRecord.kind === "unknown" && canonicalVariants.length > 0) {
      return failure("unknown-record-has-variant", "Un registro unknown no puede declarar variantes gold.", recordId);
    }

    if (!Array.isArray(rawRecord.observedScripts) ||
        rawRecord.observedScripts.some((code) => typeof code !== "string" || !SCRIPT_CODES.has(code)) ||
        !uniqueStrings(rawRecord.observedScripts as string[])) {
      return failure("invalid-observed-scripts", "observedScripts debe contener códigos Unicode script únicos y conocidos.", recordId);
    }
    const observedScripts = Object.freeze([...(rawRecord.observedScripts as string[])].sort() as UnicodeScriptCode[]);
    if (typeof rawRecord.direction !== "string" || !DIRECTIONS.has(rawRecord.direction)) {
      return failure("invalid-direction", "direction debe ser un flujo direccional válido del perfil Unicode.", recordId);
    }

    if (typeof rawRecord.rightsBasis !== "string" || !RIGHTS_BASES.has(rawRecord.rightsBasis) ||
        !validLabel(rawRecord.rightsHolderReference, 128) ||
        !validLabel(rawRecord.licenseIdentifier, 128) ||
        !validLabel(rawRecord.attributionText, 512) ||
        !validLabel(rawRecord.rightsEvidenceReference, 256)) {
      return failure("record-rights-incomplete", "Cada registro requiere base de derechos, titular, licencia, atribución y evidencia.", recordId);
    }
    if (typeof rawRecord.dataClassification !== "string" || !DATA_CLASSES.has(rawRecord.dataClassification) ||
        typeof rawRecord.piiDisposition !== "string" || !PII_DISPOSITIONS.has(rawRecord.piiDisposition)) {
      return failure("record-privacy-incomplete", "Cada registro requiere clasificación de datos y disposición PII revisada.", recordId);
    }
    if ((rawRecord.rightsBasis === "synthetic") !== (rawRecord.dataClassification === "synthetic")) {
      return failure("synthetic-rights-classification-mismatch", "Los registros synthetic deben declarar simultáneamente base de derechos y clasificación synthetic.", recordId);
    }
    if (rawRecord.dataClassification === "owned-nonpersonal" &&
        rawRecord.rightsBasis !== "author-owned" &&
        rawRecord.rightsBasis !== "direct-permission") {
      return failure("owned-data-rights-mismatch", "owned-nonpersonal requiere author-owned o direct-permission.", recordId);
    }
    if (rawRecord.dataClassification === "public-nonpersonal" &&
        rawRecord.rightsBasis !== "public-domain" &&
        rawRecord.rightsBasis !== "open-license") {
      return failure("public-data-rights-mismatch", "public-nonpersonal requiere public-domain u open-license.", recordId);
    }
    if (rawRecord.dataClassification === "deidentified" && rawRecord.piiDisposition !== "redacted") {
      return failure("deidentification-not-documented", "deidentified requiere piiDisposition redacted.", recordId);
    }

    const rawGoldReview = rawRecord.goldReview;
    if (!isRecord(rawGoldReview) ||
        !onlyKeys(rawGoldReview, [
          "status", "reviewReference", "reviewerReferences", "reviewedAt", "adjudicationNote"
        ]) ||
        rawGoldReview.status !== "approved" ||
        !validLabel(rawGoldReview.reviewReference, 160) ||
        !validTimestamp(rawGoldReview.reviewedAt) ||
        !Array.isArray(rawGoldReview.reviewerReferences) ||
        rawGoldReview.reviewerReferences.some((reviewer) => !validLabel(reviewer, 128)) ||
        !uniqueStrings(rawGoldReview.reviewerReferences as string[]) ||
        (rawGoldReview.adjudicationNote !== undefined &&
          !validLabel(rawGoldReview.adjudicationNote, 512))) {
      return failure("gold-review-incomplete", "Cada registro necesita adjudicación aprobada, revisores por referencia y fecha UTC.", recordId);
    }
    const reviewerCount = (rawGoldReview.reviewerReferences as string[]).length;
    if (reviewerCount < 2) {
      return failure("gold-reviewer-count-invalid", "Se requieren al menos dos revisores independientes por registro gold.", recordId);
    }

    const normalizedRecord: LanguageCorpusManifestRecord = Object.freeze({
      recordId,
      sourceDocumentReference,
      sourceRevision: rawRecord.sourceRevision,
      sourceStartUtf16: rawRecord.sourceStartUtf16,
      partition: rawRecord.partition as LanguageCorpusPartition,
      contentSha256: rawRecord.contentSha256,
      byteLength: rawRecord.byteLength,
      canonicalTextSha256: rawRecord.canonicalTextSha256,
      canonicalTextUtf8ByteLength: rawRecord.canonicalTextUtf8ByteLength,
      textLengthUtf16: rawRecord.textLengthUtf16,
      format: rawRecord.format as LanguageCandidateDocumentFormat,
      ...(genre === undefined ? {} : { genre }),
      kind: rawRecord.kind as LanguageCorpusRecordKind,
      goldBaseLanguages,
      goldVariantTags: Object.freeze(canonicalVariants.sort(cmp)),
      observedScripts,
      direction: rawRecord.direction as TextDirectionFlow,
      rightsBasis: rawRecord.rightsBasis as LanguageCorpusRightsBasis,
      rightsHolderReference: rawRecord.rightsHolderReference,
      licenseIdentifier: rawRecord.licenseIdentifier,
      attributionText: rawRecord.attributionText,
      rightsEvidenceReference: rawRecord.rightsEvidenceReference,
      dataClassification: rawRecord.dataClassification as LanguageCorpusDataClassification,
      piiDisposition: rawRecord.piiDisposition as LanguageCorpusPiiDisposition,
      goldReview: Object.freeze({
        status: "approved",
        reviewReference: rawGoldReview.reviewReference,
        reviewerReferences: Object.freeze([...(rawGoldReview.reviewerReferences as string[])].sort(cmp)),
        reviewedAt: rawGoldReview.reviewedAt,
        ...(typeof rawGoldReview.adjudicationNote === "string"
          ? { adjudicationNote: rawGoldReview.adjudicationNote.normalize("NFC").trim() }
          : {})
      })
    });
    records.push(normalizedRecord);
    if (canonicalVariants.length > 0) variantAnnotatedRecordCount++;
    if (rawRecord.partition === "development") developmentRecordCount++;
    if (rawRecord.partition === "validation") validationRecordCount++;
    if (rawRecord.partition === "test") testRecordCount++;
  }

  const manifest: LanguageCorpusManifest = Object.freeze({
    schemaVersion: LANGUAGE_CORPUS_MANIFEST_SCHEMA_VERSION,
    manifestId: input.manifestId,
    datasetId: input.datasetId,
    datasetVersion: input.datasetVersion,
    title: input.title,
    provenance: Object.freeze({
      sourceName: rawProvenance.sourceName,
      sourceReference: rawProvenance.sourceReference,
      collectedAt: rawProvenance.collectedAt
    }),
    rightsReview: Object.freeze({
      status: "approved",
      usageScope: "evaluation-only",
      reviewerReference: rawRights.reviewerReference,
      reviewReference: rawRights.reviewReference,
      evidenceReference: rawRights.evidenceReference,
      reviewedAt: rawRights.reviewedAt
    }),
    privacyReview: Object.freeze({
      status: "approved",
      reviewerReference: rawPrivacy.reviewerReference,
      reviewReference: rawPrivacy.reviewReference,
      evidenceReference: rawPrivacy.evidenceReference,
      retentionPolicyReference: rawPrivacy.retentionPolicyReference,
      reviewedAt: rawPrivacy.reviewedAt
    }),
    records: Object.freeze([...records].sort((a, b) => cmp(a.recordId, b.recordId)))
  });

  const manifestJson = JSON.stringify(manifest);
  const manifestSha256 = new Sha256()
    .update(new TextEncoder().encode(manifestJson))
    .digestHex();
  const warnings: string[] = [];
  if (testRecordCount === 0) {
    warnings.push("El manifiesto no contiene partición test; no debe usarse para reportar rendimiento final.");
  }
  if (validationRecordCount === 0) {
    warnings.push("El manifiesto no contiene partición validation; la selección de umbrales no puede evaluarse por separado.");
  }
  if (variantAnnotatedRecordCount === 0) {
    warnings.push("Ninguna variante gold está anotada; no se puede medir cobertura por variante.");
  }

  return Object.freeze({
    schemaVersion: LANGUAGE_CORPUS_MANIFEST_SCHEMA_VERSION,
    status: "valid",
    manifest,
    manifestSha256,
    summary: Object.freeze({
      recordCount: records.length,
      totalTextLengthUtf16,
      uniqueSourceDocumentCount: sourcePartitions.size,
      variantAnnotatedRecordCount,
      developmentRecordCount,
      validationRecordCount,
      testRecordCount
    }),
    warnings: Object.freeze(warnings)
  });
}

/**
 * Incrementally verifies bytes against manifest metadata. Chunks are consumed
 * once and never concatenated or retained. The caller owns opening the local source.
 */
export async function verifyLanguageCorpusDigest(
  input: unknown
): Promise<LanguageCorpusDigestVerificationResult> {
  if (!isRecord(input)) {
    return digestFailure("rejected", "invalid-digest-input", "La verificación requiere un objeto.");
  }
  if (!onlyKeys(input, ["expectedSha256", "expectedByteLength", "chunks", "limits"])) {
    return digestFailure("rejected", "unexpected-digest-field", "La verificación solo admite hash, longitud, stream y límites; no debe recibir texto fuente.");
  }
  if (typeof input.expectedSha256 !== "string" || !HASH_PATTERN.test(input.expectedSha256)) {
    return digestFailure("rejected", "invalid-expected-digest", "expectedSha256 debe ser SHA-256 hexadecimal minúsculo.");
  }
  if (typeof input.expectedByteLength !== "number" ||
      !Number.isSafeInteger(input.expectedByteLength) ||
      input.expectedByteLength < 1 ||
      input.expectedByteLength > MAX_LANGUAGE_CORPUS_DIGEST_BYTES) {
    return digestFailure("rejected", "invalid-expected-byte-length", "expectedByteLength debe ser positivo y no superar 256 MiB.");
  }
  let iterable: AsyncIterable<Uint8Array>;
  try {
    const candidate = input.chunks as AsyncIterable<Uint8Array> | undefined;
    if (!candidate || typeof candidate[Symbol.asyncIterator] !== "function") {
      return digestFailure("rejected", "invalid-chunk-stream", "chunks debe ser un AsyncIterable de Uint8Array.");
    }
    iterable = candidate;
  } catch {
    return digestFailure("rejected", "invalid-chunk-stream", "No se pudo acceder al iterador de chunks.");
  }

  const rawLimits = input.limits;
  if (rawLimits !== undefined && !isRecord(rawLimits)) {
    return digestFailure("rejected", "invalid-digest-limits", "limits debe ser un objeto.");
  }
  const limits = isRecord(rawLimits) ? rawLimits : {};
  if (!onlyKeys(limits, ["maxBytes", "maxChunks", "maxChunkBytes"])) {
    return digestFailure("rejected", "invalid-digest-limits", "limits contiene opciones no admitidas.");
  }
  const maxBytes = limits.maxBytes ?? MAX_LANGUAGE_CORPUS_DIGEST_BYTES;
  const maxChunks = limits.maxChunks ?? MAX_LANGUAGE_CORPUS_DIGEST_CHUNKS;
  const maxChunkBytes = limits.maxChunkBytes ?? MAX_LANGUAGE_CORPUS_DIGEST_CHUNK_BYTES;
  if (typeof maxBytes !== "number" || !Number.isSafeInteger(maxBytes) ||
      maxBytes < 1 || maxBytes > MAX_LANGUAGE_CORPUS_DIGEST_BYTES ||
      typeof maxChunks !== "number" || !Number.isSafeInteger(maxChunks) ||
      maxChunks < 1 || maxChunks > MAX_LANGUAGE_CORPUS_DIGEST_CHUNKS ||
      typeof maxChunkBytes !== "number" || !Number.isSafeInteger(maxChunkBytes) ||
      maxChunkBytes < 1 || maxChunkBytes > MAX_LANGUAGE_CORPUS_DIGEST_CHUNK_BYTES ||
      input.expectedByteLength > maxBytes) {
    return digestFailure("rejected", "invalid-digest-limits", "Los límites de bytes, chunks o tamaño de chunk son inválidos.");
  }

  const hash = new Sha256();
  let actualByteLength = 0;
  let chunkCount = 0;
  try {
    for await (const chunk of iterable) {
      chunkCount++;
      if (chunkCount > maxChunks) {
        return digestFailure("rejected", "digest-chunk-budget-exceeded", "La fuente excede el máximo de chunks.");
      }
      if (!(chunk instanceof Uint8Array)) {
        return digestFailure("rejected", "invalid-digest-chunk", "Cada chunk debe ser Uint8Array.");
      }
      if (chunk.byteLength > maxChunkBytes) {
        return digestFailure("rejected", "digest-chunk-size-exceeded", "Un chunk excede el tamaño máximo permitido.");
      }
      actualByteLength += chunk.byteLength;
      if (!Number.isSafeInteger(actualByteLength) || actualByteLength > maxBytes) {
        return digestFailure("rejected", "digest-byte-budget-exceeded", "La fuente excede el presupuesto de bytes.");
      }
      hash.update(chunk);
    }
  } catch {
    return digestFailure("unavailable", "digest-stream-failed", "La lectura de la fuente falló antes de completar la verificación.");
  }

  const actualSha256 = hash.digestHex();
  const common = {
    schemaVersion: LANGUAGE_CORPUS_MANIFEST_SCHEMA_VERSION,
    expectedSha256: input.expectedSha256,
    actualSha256,
    expectedByteLength: input.expectedByteLength,
    actualByteLength
  } as const;
  if (actualByteLength !== input.expectedByteLength) {
    return Object.freeze({ ...common, status: "mismatch", reason: "byte-length-mismatch" });
  }
  if (actualSha256 !== input.expectedSha256) {
    return Object.freeze({ ...common, status: "mismatch", reason: "sha256-mismatch" });
  }
  return Object.freeze({ ...common, status: "verified" });
}
