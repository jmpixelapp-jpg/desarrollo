import type { EngineLanguage } from "./contracts.js";

export const MULTILINGUAL_CORPUS_READINESS_VERSION = "0.1.0";
export const MULTILINGUAL_CORPUS_MIN_DOCUMENTS = 3;
export const MULTILINGUAL_CORPUS_MIN_SOURCES = 2;
export const MULTILINGUAL_CORPUS_MIN_GENRES = 2;

export const TARGET_CORPUS_LANGUAGES = Object.freeze([
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
] as const satisfies readonly Exclude<EngineLanguage, "und">[]);

export type CorpusLanguage = typeof TARGET_CORPUS_LANGUAGES[number];
export type CorpusPartition = "development" | "validation" | "test";
export type CorpusReadinessStatus = "candidate-ready" | "partial" | "blocked";

export interface MultilingualCorpusRecordEvidence {
  readonly recordId: string;
  readonly sourceDocumentId: string;
  readonly sourceOwnerId: string;
  readonly sourceReference: string;
  readonly language: CorpusLanguage;
  readonly variantTag: string;
  readonly scripts: readonly string[];
  readonly genre: string;
  readonly partition: CorpusPartition;
  readonly sourceOrigin: "original" | "translated" | "unknown";
  readonly sourceAvailable: boolean;
  readonly sourceSha256: string;
  readonly sourceByteLength: number;
  readonly canonicalTextSha256: string;
  readonly canonicalTextUtf8ByteLength: number;
  readonly canonicalTextLengthUtf16: number;
  readonly rightsStatus: "approved" | "pending" | "rejected";
  readonly rightsReviewReference: string;
  readonly privacyStatus: "approved" | "pending" | "rejected";
  readonly privacyReviewReference: string;
  readonly goldReviewStatus: "approved" | "pending" | "rejected";
  readonly goldReviewReference: string;
  readonly goldReviewerReferences: readonly string[];
  readonly goldAdjudicated: boolean;
  readonly sourceDigestStatus: "verified" | "mismatch" | "not-checked";
  readonly canonicalDigestStatus: "verified" | "mismatch" | "not-checked";
  readonly extractionStatus: "complete" | "partial" | "failed";
  readonly snapshotReference: string;
}

export interface CorpusLanguageReadiness {
  readonly language: CorpusLanguage;
  readonly status: CorpusReadinessStatus;
  readonly acceptedDocumentCount: number;
  readonly distinctSourceCount: number;
  readonly distinctGenreCount: number;
  readonly partitions: readonly CorpusPartition[];
  readonly acceptedRecordIds: readonly string[];
  readonly rejectedRecords: readonly { readonly recordId: string; readonly reasons: readonly string[] }[];
  readonly blockers: readonly string[];
}

export interface MultilingualCorpusReadinessReport {
  readonly version: string;
  readonly status: "candidate-ready-30" | "partial" | "blocked";
  readonly languageCount: 30;
  readonly candidateReadyLanguageCount: number;
  readonly partialLanguageCount: number;
  readonly blockedLanguageCount: number;
  readonly languages: readonly CorpusLanguageReadiness[];
  readonly limitations: readonly string[];
}

const HASH_PATTERN = /^[a-f0-9]{64}$/u;
const PARTITIONS: readonly CorpusPartition[] = ["development", "validation", "test"];

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.trim() === value && !/[\u0000-\u001f\u007f]/u.test(value);
}

function validLength(value: unknown, minimum = 1): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= minimum;
}

function unique(values: readonly string[]): string[] {
  return [...new Set(values)].sort();
}

function recordReasons(record: MultilingualCorpusRecordEvidence): string[] {
  const reasons: string[] = [];
  if (!nonEmpty(record.recordId)) reasons.push("record-id-invalid");
  if (!nonEmpty(record.sourceDocumentId)) reasons.push("source-document-id-missing");
  if (!nonEmpty(record.sourceOwnerId)) reasons.push("source-owner-id-missing");
  if (!nonEmpty(record.sourceReference)) reasons.push("source-reference-missing");
  if (!nonEmpty(record.variantTag) || !record.variantTag.toLowerCase().startsWith(record.language.toLowerCase() + "-") &&
      record.variantTag.toLowerCase() !== record.language.toLowerCase()) reasons.push("gold-variant-tag-invalid");
  if (!Array.isArray(record.scripts) || record.scripts.length === 0 ||
      record.scripts.some((script) => !nonEmpty(script))) reasons.push("gold-script-missing");
  if (!nonEmpty(record.genre)) reasons.push("genre-missing");
  if (record.sourceOrigin !== "original") reasons.push("source-is-not-confirmed-original-language");
  if (record.sourceAvailable !== true) reasons.push("original-source-not-retrievable");
  if (!HASH_PATTERN.test(record.sourceSha256)) reasons.push("source-sha256-invalid");
  if (!validLength(record.sourceByteLength)) reasons.push("source-byte-length-invalid");
  if (!HASH_PATTERN.test(record.canonicalTextSha256)) reasons.push("canonical-sha256-invalid");
  if (!validLength(record.canonicalTextUtf8ByteLength)) reasons.push("canonical-utf8-byte-length-invalid");
  if (!validLength(record.canonicalTextLengthUtf16)) reasons.push("canonical-utf16-length-invalid");
  if (record.rightsStatus !== "approved" || !nonEmpty(record.rightsReviewReference)) reasons.push("rights-not-approved-or-not-traceable");
  if (record.privacyStatus !== "approved" || !nonEmpty(record.privacyReviewReference)) reasons.push("privacy-not-approved-or-not-traceable");
  if (record.goldReviewStatus !== "approved" || !nonEmpty(record.goldReviewReference)) reasons.push("gold-review-not-approved-or-not-traceable");
  if (!Array.isArray(record.goldReviewerReferences) ||
      unique(record.goldReviewerReferences.filter((value): value is string => typeof value === "string" && nonEmpty(value))).length < 2) {
    reasons.push("two-independent-gold-reviewers-required");
  }
  if (record.goldAdjudicated !== true) reasons.push("gold-review-not-adjudicated");
  if (record.sourceDigestStatus !== "verified") reasons.push("source-digest-not-verified");
  if (record.canonicalDigestStatus !== "verified") reasons.push("canonical-digest-not-verified");
  if (record.extractionStatus !== "complete") reasons.push("extraction-not-complete");
  if (!nonEmpty(record.snapshotReference)) reasons.push("canonical-snapshot-reference-missing");
  if (!PARTITIONS.includes(record.partition)) reasons.push("partition-invalid");
  return reasons;
}

/**
 * Assesses whether producer-supplied evidence is structurally ready for independent
 * review. It does not open source files, verify hashes, certify rights or authenticate
 * reviewers. A candidate-ready result is not VALIDATED-ACQUISITION.
 */
export function assessMultilingualCorpusReadiness(
  input: unknown
): MultilingualCorpusReadinessReport {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("La entrada de readiness debe ser un objeto.");
  }
  const candidate = input as { readonly records?: unknown };
  if (!Array.isArray(candidate.records) || candidate.records.length > 30_000) {
    throw new TypeError("records debe ser una lista de hasta 30.000 evidencias.");
  }

  const records = candidate.records as MultilingualCorpusRecordEvidence[];
  const ids = new Set<string>();
  for (const record of records) {
    if (!record || typeof record !== "object" || Array.isArray(record)) {
      throw new TypeError("Cada evidencia debe ser un objeto.");
    }
    if (typeof record.recordId === "string" && record.recordId.length > 0) {
      if (ids.has(record.recordId)) throw new TypeError("recordId duplicado: " + record.recordId);
      ids.add(record.recordId);
    }
    if (!TARGET_CORPUS_LANGUAGES.includes(record.language)) {
      throw new TypeError("Idioma fuera del objetivo de 30 idiomas: " + String(record.language));
    }
  }

  const languages = TARGET_CORPUS_LANGUAGES.map((language): CorpusLanguageReadiness => {
    const languageRecords = records.filter((record) => record.language === language);
    const sourcePartitions = new Map<string, CorpusPartition>();
    const validRecords: MultilingualCorpusRecordEvidence[] = [];
    const rejectedRecords: { readonly recordId: string; readonly reasons: readonly string[] }[] = [];

    for (const record of languageRecords) {
      const reasons = recordReasons(record);
      const previousPartition = sourcePartitions.get(record.sourceDocumentId);
      if (previousPartition && previousPartition !== record.partition) reasons.push("document-leaks-across-partitions");
      else if (nonEmpty(record.sourceDocumentId)) sourcePartitions.set(record.sourceDocumentId, record.partition);
      if (reasons.length > 0) {
        rejectedRecords.push(Object.freeze({ recordId: record.recordId, reasons: Object.freeze(unique(reasons)) }));
      } else {
        validRecords.push(record);
      }
    }

    // Only one canonical record per source document contributes to the independent
    // document threshold. Multiple excerpts from one work do not inflate coverage.
    const documents = new Map<string, MultilingualCorpusRecordEvidence>();
    for (const record of validRecords) {
      const previous = documents.get(record.sourceDocumentId);
      if (!previous) documents.set(record.sourceDocumentId, record);
      else if (previous.partition !== record.partition) {
        rejectedRecords.push(Object.freeze({
          recordId: record.recordId,
          reasons: Object.freeze(["document-leaks-across-partitions"])
        }));
        documents.delete(record.sourceDocumentId);
      }
    }
    const independentDocuments = [...documents.values()];
    const sourceCount = unique(independentDocuments.map((record) => record.sourceOwnerId)).length;
    const genreCount = unique(independentDocuments.map((record) => record.genre.toLowerCase())).length;
    const partitions = PARTITIONS.filter((partition) => independentDocuments.some((record) => record.partition === partition));
    const blockers: string[] = [];
    if (independentDocuments.length < MULTILINGUAL_CORPUS_MIN_DOCUMENTS) blockers.push("requires-at-least-3-independent-original-documents");
    if (sourceCount < MULTILINGUAL_CORPUS_MIN_SOURCES) blockers.push("requires-at-least-2-independent-source-owners");
    if (genreCount < MULTILINGUAL_CORPUS_MIN_GENRES) blockers.push("requires-at-least-2-genres-or-records");
    for (const partition of PARTITIONS) if (!partitions.includes(partition)) blockers.push("missing-partition-" + partition);
    if (rejectedRecords.length > 0) blockers.push("one-or-more-records-rejected");

    const status: CorpusReadinessStatus = blockers.length === 0
      ? "candidate-ready"
      : independentDocuments.length === 0 ? "blocked" : "partial";

    return Object.freeze({
      language,
      status,
      acceptedDocumentCount: independentDocuments.length,
      distinctSourceCount: sourceCount,
      distinctGenreCount: genreCount,
      partitions: Object.freeze(partitions),
      acceptedRecordIds: Object.freeze(independentDocuments.map((record) => record.recordId).sort()),
      rejectedRecords: Object.freeze(rejectedRecords.map((item) => Object.freeze({
        recordId: item.recordId, reasons: Object.freeze(item.reasons)
      }))),
      blockers: Object.freeze(blockers)
    });
  });

  const candidateReadyLanguageCount = languages.filter((item) => item.status === "candidate-ready").length;
  const partialLanguageCount = languages.filter((item) => item.status === "partial").length;
  const blockedLanguageCount = languages.filter((item) => item.status === "blocked").length;
  const status = candidateReadyLanguageCount === 30
    ? "candidate-ready-30" as const
    : candidateReadyLanguageCount + partialLanguageCount === 0
      ? "blocked" as const
      : "partial" as const;

  return Object.freeze({
    version: MULTILINGUAL_CORPUS_READINESS_VERSION,
    status,
    languageCount: 30 as const,
    candidateReadyLanguageCount,
    partialLanguageCount,
    blockedLanguageCount,
    languages: Object.freeze(languages),
    limitations: Object.freeze([
      "El resultado es una comprobación estructural de evidencias declaradas por el productor, no una certificación independiente de adquisición.",
      "No abre archivos ni vuelve a calcular SHA-256; exige estados de verificación y referencias trazables del productor.",
      "No certifica licencias, permisos, privacidad, identidad de revisores, originalidad del texto ni calidad de etiquetas gold.",
      "candidate-ready significa listo para revisión independiente; nunca equivale a VALIDATED-ACQUISITION ni a cobertura lingüística validada.",
      "Los recuentos exigen documentos distintos, fuentes independientes, géneros y las tres particiones; los extractos de una misma obra no inflan el umbral."
    ])
  });
}
