import type { EngineLanguage } from "./contracts.js";

export const MULTILINGUAL_CORPUS_READINESS_VERSION = "0.5.1";
export const MULTILINGUAL_CORPUS_MIN_DOCUMENTS = 3;
export const MULTILINGUAL_CORPUS_MIN_SOURCES = 2;
export const MULTILINGUAL_CORPUS_MIN_GENRES = 2;
export const MULTILINGUAL_CORPUS_MIN_DOCUMENTS_PER_VARIANT = 3;
export const MULTILINGUAL_CORPUS_MIN_SOURCES_PER_VARIANT = 3;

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
  readonly recordKind: "single-language" | "mixed-language" | "unknown";
  readonly goldBaseLanguages: readonly CorpusLanguage[];
  readonly rightsBasis: "author-owned" | "public-domain" | "open-license" | "direct-permission" | "synthetic";
  readonly dataClassification: "synthetic" | "owned-nonpersonal" | "public-nonpersonal" | "deidentified";
  readonly piiDisposition: "none-identified" | "redacted";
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
  readonly goldReviewReference?: string;
  readonly goldReviewerReferences: readonly string[];
  readonly goldAdjudicated: boolean;
  readonly sourceDigestStatus: "verified" | "mismatch" | "not-checked";
  readonly canonicalDigestStatus: "verified" | "mismatch" | "not-checked";
  readonly extractionStatus: "complete" | "partial" | "failed";
  readonly snapshotReference: string;
  /** Optional manifest paths consumed by the byte auditor; relative to the manifest directory. */
  readonly sourceFile?: string;
  readonly canonicalTextFile?: string;
}

export interface CorpusVariantReadiness {
  readonly variantTag: string;
  readonly acceptedDocumentCount: number;
  readonly distinctSourceCount: number;
  readonly distinctSourceOwnerCount: number;
  readonly distinctGenreCount: number;
  readonly partitions: readonly CorpusPartition[];
  readonly blockers: readonly string[];
}

export interface CorpusLanguageReadiness {
  readonly language: CorpusLanguage;
  readonly variantCoverage: {
    readonly status: "not-scoped" | "partial" | "complete";
    readonly targetVariantTags: readonly string[];
    readonly coveredVariantTags: readonly string[];
    readonly missingVariantTags: readonly string[];
    readonly variants: readonly CorpusVariantReadiness[];
  };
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

function validHash(value: unknown): value is string {
  return typeof value === "string" && HASH_PATTERN.test(value);
}

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.trim() === value && !/[\u0000-\u001f\u007f]/u.test(value);
}

function validLength(value: unknown, minimum = 1): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= minimum;
}

function unique(values: readonly string[]): string[] {
  // Runtime manifests are untrusted: malformed non-string values must not make
  // default Array#sort throw while validation is collecting rejection reasons.
  return [...new Set(values)].filter((value): value is string => typeof value === "string").sort();
}

// Genre labels are compared after Unicode canonical normalization and
// locale-independent case folding. This collapses spelling-form/case variants,
// but does not pretend to resolve semantic synonyms across languages.
function canonicalGenreKey(value: string): string {
  return value.normalize("NFC").toLowerCase().normalize("NFC");
}

function isValidBcp47Tag(value: unknown, language: CorpusLanguage): boolean {
  if (!nonEmpty(value) || value.length > 255) return false;
  const parts = value.split("-");
  const at = (position: number): string => parts[position] ?? "";
  const primary = at(0).toLowerCase();
  // The Norwegian package is keyed by "no" but scopes Bokmal ("nb")
  // and Nynorsk ("nn") as distinct target variants.
  const primaryMatchesLanguage = primary === language ||
    (language === "no" && (primary === "nb" || primary === "nn"));
  if (parts.some((part) => !/^[A-Za-z0-9]{1,8}$/u.test(part)) ||
      !primaryMatchesLanguage) return false;

  let index = 1;
  let extlangCount = 0;
  while (index < parts.length && extlangCount < 3 && /^[A-Za-z]{3}$/u.test(at(index))) {
    extlangCount++;
    index++;
  }
  if (index < parts.length && /^[A-Za-z]{4}$/u.test(at(index))) index++;
  if (index < parts.length &&
      (/^[A-Za-z]{2}$/u.test(at(index)) || /^[0-9]{3}$/u.test(at(index)))) index++;

  const variants = new Set<string>();
  while (index < parts.length &&
      (/^[A-Za-z0-9]{5,8}$/u.test(at(index)) || /^[0-9][A-Za-z0-9]{3}$/u.test(at(index)))) {
    const variant = at(index).toLowerCase();
    if (variants.has(variant)) return false;
    variants.add(variant);
    index++;
  }

  const singletons = new Set<string>();
  while (index < parts.length && /^[0-9A-WY-Za-wy-z]$/u.test(at(index))) {
    const singleton = at(index).toLowerCase();
    if (singletons.has(singleton)) return false;
    singletons.add(singleton);
    index++;
    const extensionStart = index;
    while (index < parts.length && /^[A-Za-z0-9]{2,8}$/u.test(at(index))) index++;
    if (index === extensionStart) return false;
  }

  if (index < parts.length && at(index).toLowerCase() === "x") {
    index++;
    const privateUseStart = index;
    while (index < parts.length && /^[A-Za-z0-9]{1,8}$/u.test(at(index))) index++;
    if (index === privateUseStart) return false;
  }
  return index === parts.length;
}

function explicitScriptFromBcp47(value: string): string | undefined {
  const parts = value.split("-");
  let index = 1;
  let extlangCount = 0;
  while (index < parts.length && extlangCount < 3 && /^[A-Za-z]{3}$/u.test(parts[index] ?? "")) {
    extlangCount++;
    index++;
  }
  if (index < parts.length && /^[A-Za-z]{4}$/u.test(parts[index] ?? "")) {
    const script = parts[index] ?? "";
    return script.charAt(0).toUpperCase() + script.slice(1).toLowerCase();
  }
  return undefined;
}

function isIso15924Code(value: unknown): boolean {
  return typeof value === "string" && /^[A-Z][a-z]{3}$/u.test(value);
}

function recordReasons(record: MultilingualCorpusRecordEvidence): string[] {
  const reasons: string[] = [];
  if (!nonEmpty(record.recordId)) reasons.push("record-id-invalid");
  if (!nonEmpty(record.sourceDocumentId)) reasons.push("source-document-id-missing");
  if (!nonEmpty(record.sourceOwnerId)) reasons.push("source-owner-id-missing");
  if (!nonEmpty(record.sourceReference)) reasons.push("source-reference-missing");
  if (!isValidBcp47Tag(record.variantTag, record.language)) reasons.push("gold-variant-tag-invalid");
  else {
    const explicitScript = explicitScriptFromBcp47(record.variantTag);
    if (explicitScript && Array.isArray(record.scripts) && !record.scripts.includes(explicitScript)) {
      reasons.push("gold-script-does-not-match-variant-tag");
    }
  }
  if (!Array.isArray(record.scripts) || record.scripts.length === 0 ||
      record.scripts.some((script) => !nonEmpty(script))) {
    reasons.push("gold-script-missing");
  } else {
    if (record.scripts.some((script) => !isIso15924Code(script))) reasons.push("gold-script-invalid");
    if (unique(record.scripts).length !== record.scripts.length) reasons.push("gold-script-duplicate");
  }
  if (record.recordKind !== "single-language") reasons.push("record-is-not-single-language");
  if (!Array.isArray(record.goldBaseLanguages) ||
      record.goldBaseLanguages.length !== 1 ||
      record.goldBaseLanguages[0] !== record.language) {
    reasons.push("gold-base-language-does-not-match-record-language");
  }
  if (record.rightsBasis === "synthetic" || record.dataClassification === "synthetic") {
    reasons.push("synthetic-record-not-admissible");
  }
  if (!["author-owned", "public-domain", "open-license", "direct-permission"].includes(record.rightsBasis)) {
    reasons.push("rights-basis-invalid-or-synthetic");
  }
  if (!["owned-nonpersonal", "public-nonpersonal", "deidentified"].includes(record.dataClassification)) {
    reasons.push("data-classification-invalid-or-synthetic");
  }
  if (record.dataClassification === "owned-nonpersonal" &&
      record.rightsBasis !== "author-owned" && record.rightsBasis !== "direct-permission") {
    reasons.push("rights-basis-data-classification-mismatch");
  }
  if (record.dataClassification === "public-nonpersonal" &&
      record.rightsBasis !== "public-domain" && record.rightsBasis !== "open-license") {
    reasons.push("rights-basis-data-classification-mismatch");
  }
  if (record.dataClassification === "deidentified" && record.piiDisposition !== "redacted") {
    reasons.push("deidentified-data-must-be-redacted");
  }
  if (record.piiDisposition !== "none-identified" && record.piiDisposition !== "redacted") {
    reasons.push("pii-disposition-invalid");
  }
  if (!nonEmpty(record.genre)) reasons.push("genre-missing");
  if (record.sourceOrigin !== "original") reasons.push("source-is-not-confirmed-original-language");
  if (record.sourceAvailable !== true) reasons.push("original-source-not-retrievable");
  if (!validHash(record.sourceSha256)) reasons.push("source-sha256-invalid");
  if (!validLength(record.sourceByteLength)) reasons.push("source-byte-length-invalid");
  if (!validHash(record.canonicalTextSha256)) reasons.push("canonical-sha256-invalid");
  if (!validLength(record.canonicalTextUtf8ByteLength)) reasons.push("canonical-utf8-byte-length-invalid");
  if (!validLength(record.canonicalTextLengthUtf16)) reasons.push("canonical-utf16-length-invalid");
  if (record.rightsStatus !== "approved" || !nonEmpty(record.rightsReviewReference)) reasons.push("rights-not-approved-or-not-traceable");
  if (record.privacyStatus !== "approved" || !nonEmpty(record.privacyReviewReference)) reasons.push("privacy-not-approved-or-not-traceable");
  if (record.goldReviewStatus !== "approved" || !nonEmpty(record.goldReviewReference)) reasons.push("gold-review-not-approved-or-not-traceable");
  if (!Array.isArray(record.goldReviewerReferences) ||
      record.goldReviewerReferences.some((value: unknown) => !nonEmpty(value)) ||
      new Set(record.goldReviewerReferences).size !== record.goldReviewerReferences.length ||
      new Set(record.goldReviewerReferences).size < 2) {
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
  const candidate = input as {
    readonly records?: unknown;
    readonly targetVariantTagsByLanguage?: unknown;
  };
  if (!Array.isArray(candidate.records) || candidate.records.length > 30_000) {
    throw new TypeError("records debe ser una lista de hasta 30.000 evidencias.");
  }

  const records = candidate.records as MultilingualCorpusRecordEvidence[];
  const targetVariantTagsByLanguage = new Map<CorpusLanguage, readonly string[]>();
  if (candidate.targetVariantTagsByLanguage !== undefined) {
    if (!candidate.targetVariantTagsByLanguage || typeof candidate.targetVariantTagsByLanguage !== "object" ||
        Array.isArray(candidate.targetVariantTagsByLanguage)) {
      throw new TypeError("targetVariantTagsByLanguage debe ser un objeto por idioma.");
    }
    for (const [rawLanguage, rawTags] of Object.entries(candidate.targetVariantTagsByLanguage)) {
      if (!TARGET_CORPUS_LANGUAGES.includes(rawLanguage as CorpusLanguage)) {
        throw new TypeError("Idioma fuera del alcance de variantes: " + rawLanguage);
      }
      if (!Array.isArray(rawTags) || rawTags.length === 0 || rawTags.length > 128 ||
          rawTags.some(tag => !isValidBcp47Tag(tag, rawLanguage as CorpusLanguage))) {
        throw new TypeError("Lista de variantes objetivo inválida para " + rawLanguage);
      }
      const tags = rawTags as string[];
      if (unique(tags).length !== tags.length) {
        throw new TypeError("Variantes objetivo duplicadas para " + rawLanguage);
      }
      targetVariantTagsByLanguage.set(rawLanguage as CorpusLanguage, Object.freeze([...tags].sort()));
    }
  }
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

  // Exact byte/text duplicates must also be detected across base languages.
  // A per-language-only check could otherwise admit one copied document under
  // several language identities and inflate multilingual coverage.
  const sourceOwnerIds = new Set(records
    .map(record => record.sourceOwnerId)
    .filter((value): value is string => nonEmpty(value)));
  const crossLanguageReasons = new Map<string, string[]>();
  // A source owner cannot act as an independent gold reviewer for any record.
  // IDs are only a deterministic consistency check; they do not authenticate people.
  for (const record of records) {
    if (!Array.isArray(record.goldReviewerReferences)) continue;
    if (record.goldReviewerReferences.some(reviewer => nonEmpty(reviewer) && sourceOwnerIds.has(reviewer))) {
      crossLanguageReasons.set(record.recordId, [
        ...(crossLanguageReasons.get(record.recordId) ?? []),
        "gold-reviewer-is-source-owner"
      ]);
    }
  }
  const markCrossLanguageDuplicates = (
    digestField: "sourceSha256" | "canonicalTextSha256",
    reason: string
  ): void => {
    const digestLanguages = new Map<string, Set<CorpusLanguage>>();
    for (const record of records) {
      const digest = record[digestField];
      if (!validHash(digest)) continue;
      const languagesForDigest = digestLanguages.get(digest) ?? new Set<CorpusLanguage>();
      languagesForDigest.add(record.language);
      digestLanguages.set(digest, languagesForDigest);
    }
    const duplicated = new Set(
      [...digestLanguages.entries()]
        .filter(([, languagesForDigest]) => languagesForDigest.size > 1)
        .map(([digest]) => digest)
    );
    for (const record of records) {
      if (!duplicated.has(record[digestField])) continue;
      const reasons = crossLanguageReasons.get(record.recordId) ?? [];
      reasons.push(reason);
      crossLanguageReasons.set(record.recordId, reasons);
    }
  };
  markCrossLanguageDuplicates("sourceSha256", "duplicate-source-content-across-languages");
  markCrossLanguageDuplicates("canonicalTextSha256", "duplicate-canonical-content-across-languages");

  // Identical bytes or canonical text cannot be counted as distinct documents
  // even when both rows claim the same language. Repeated evidence rows for
  // the same source document remain allowed.
  const markDuplicateDocuments = (
    digestField: "sourceSha256" | "canonicalTextSha256",
    reason: string
  ): void => {
    const documentsByDigest = new Map<string, Set<string>>();
    for (const record of records) {
      const digest = record[digestField];
      if (!validHash(digest) || !nonEmpty(record.sourceDocumentId)) continue;
      const documentKey = record.language + ":" + record.sourceDocumentId;
      const documents = documentsByDigest.get(digest) ?? new Set<string>();
      documents.add(documentKey);
      documentsByDigest.set(digest, documents);
    }
    const duplicated = new Set(
      [...documentsByDigest.entries()]
        .filter(([, documents]) => documents.size > 1)
        .map(([digest]) => digest)
    );
    for (const record of records) {
      if (!duplicated.has(record[digestField])) continue;
      const reasons = crossLanguageReasons.get(record.recordId) ?? [];
      reasons.push(reason);
      crossLanguageReasons.set(record.recordId, reasons);
    }
  };
  markDuplicateDocuments("sourceSha256", "duplicate-source-content-across-documents");
  markDuplicateDocuments("canonicalTextSha256", "duplicate-canonical-content-across-documents");
  const markCrossLanguagePartitionLeakage = (
    keySelector: (record: MultilingualCorpusRecordEvidence) => string,
    reason: string
  ): void => {
    const groups = new Map<string, MultilingualCorpusRecordEvidence[]>();
    for (const record of records) {
      const key = keySelector(record);
      if (!nonEmpty(key)) continue;
      const group = groups.get(key) ?? [];
      group.push(record);
      groups.set(key, group);
    }
    for (const group of groups.values()) {
      if (unique(group.map(record => record.partition)).length < 2) continue;
      for (const record of group) {
        const reasons = crossLanguageReasons.get(record.recordId) ?? [];
        reasons.push(reason);
        crossLanguageReasons.set(record.recordId, reasons);
      }
    }
  };
  markCrossLanguagePartitionLeakage(record => record.sourceOwnerId, "source-owner-leaks-across-partitions");
  markCrossLanguagePartitionLeakage(record => record.sourceReference, "source-reference-leaks-across-partitions");

  // A provenance reference must resolve to one stable owner globally. Otherwise
  // the same source can be counted as independent evidence under multiple owners.
  const ownersBySourceReference = new Map<string, Set<string>>();
  for (const record of records) {
    if (!nonEmpty(record.sourceReference) || !nonEmpty(record.sourceOwnerId)) continue;
    const owners = ownersBySourceReference.get(record.sourceReference) ?? new Set<string>();
    owners.add(record.sourceOwnerId);
    ownersBySourceReference.set(record.sourceReference, owners);
  }
  const inconsistentSourceReferences = new Set(
    [...ownersBySourceReference.entries()]
      .filter(([, owners]) => owners.size > 1)
      .map(([sourceReference]) => sourceReference)
  );
  for (const record of records) {
    if (!inconsistentSourceReferences.has(record.sourceReference)) continue;
    const reasons = crossLanguageReasons.get(record.recordId) ?? [];
    reasons.push("source-reference-owner-inconsistent");
    crossLanguageReasons.set(record.recordId, reasons);
  }

  // A snapshot reference identifies one canonical document snapshot globally.
  // Reusing it for distinct source-document identities can collapse provenance.
  const documentsBySnapshotReference = new Map<string, Set<string>>();
  for (const record of records) {
    if (!nonEmpty(record.snapshotReference) || !nonEmpty(record.sourceDocumentId)) continue;
    const documentIds = documentsBySnapshotReference.get(record.snapshotReference) ?? new Set<string>();
    documentIds.add(record.language + ":" + record.sourceDocumentId);
    documentsBySnapshotReference.set(record.snapshotReference, documentIds);
  }
  const reusedSnapshotReferences = new Set(
    [...documentsBySnapshotReference.entries()]
      .filter(([, documentIds]) => documentIds.size > 1)
      .map(([snapshotReference]) => snapshotReference)
  );
  for (const record of records) {
    if (!reusedSnapshotReferences.has(record.snapshotReference)) continue;
    const reasons = crossLanguageReasons.get(record.recordId) ?? [];
    reasons.push("snapshot-reference-reused-across-documents");
    crossLanguageReasons.set(record.recordId, reasons);
  }

  const languages = TARGET_CORPUS_LANGUAGES.map((language): CorpusLanguageReadiness => {
    const languageRecords = records.filter((record) => record.language === language);
    const targetVariants = targetVariantTagsByLanguage.get(language);
    const validRecords: MultilingualCorpusRecordEvidence[] = [];
    const rejectedRecords: { readonly recordId: string; readonly reasons: readonly string[] }[] = [];
    const crossRecordReasons = new Map<string, string[]>();
    const sourceGroups = new Map<string, MultilingualCorpusRecordEvidence[]>();
    for (const record of languageRecords) {
      if (!nonEmpty(record.sourceDocumentId)) continue;
      const group = sourceGroups.get(record.sourceDocumentId) ?? [];
      group.push(record);
      sourceGroups.set(record.sourceDocumentId, group);
    }
    const markGroup = (group: readonly MultilingualCorpusRecordEvidence[], reason: string): void => {
      for (const record of group) {
        const reasons = crossRecordReasons.get(record.recordId) ?? [];
        reasons.push(reason);
        crossRecordReasons.set(record.recordId, reasons);
      }
    };
    // Keep every source owner and every source reference in a single evaluation
    // partition. Otherwise material from the same provenance cluster can leak
    // between development, validation and test even when document IDs differ.
    const markPartitionLeakage = (keySelector: (record: MultilingualCorpusRecordEvidence) => string, reason: string): void => {
      const groups = new Map<string, MultilingualCorpusRecordEvidence[]>();
      for (const record of languageRecords) {
        const key = keySelector(record);
        if (!nonEmpty(key)) continue;
        const group = groups.get(key) ?? [];
        group.push(record);
        groups.set(key, group);
      }
      for (const group of groups.values()) {
        if (unique(group.map(record => record.partition)).length > 1) markGroup(group, reason);
      }
    };
    markPartitionLeakage(record => record.sourceOwnerId, "source-owner-leaks-across-partitions");
    markPartitionLeakage(record => record.sourceReference, "source-reference-leaks-across-partitions");
    for (const group of sourceGroups.values()) {
      const partitionsInGroup = unique(group.map(record => record.partition));
      if (partitionsInGroup.length > 1) markGroup(group, "document-leaks-across-partitions");
      const ownerIds = unique(group.map(record => record.sourceOwnerId));
      const sourceReferences = unique(group.map(record => record.sourceReference));
      const sourceDigests = unique(group.map(record => record.sourceSha256));
      const canonicalDigests = unique(group.map(record => record.canonicalTextSha256));
      const variantTags = unique(group.map(record => record.variantTag));
      const snapshotReferences = unique(group.map(record => record.snapshotReference));
      if (ownerIds.length > 1 || sourceReferences.length > 1 ||
          sourceDigests.length > 1 || canonicalDigests.length > 1 ||
          variantTags.length > 1 || snapshotReferences.length > 1) {
        markGroup(group, "source-document-metadata-inconsistent");
      }
    }
    const sourceDigestOwners = new Map<string, Set<string>>();
    const canonicalDigestOwners = new Map<string, Set<string>>();
    for (const [documentId, group] of sourceGroups) {
      const representative = group[0];
      if (!representative) continue;
      if (validHash(representative.sourceSha256)) {
        const owners = sourceDigestOwners.get(representative.sourceSha256) ?? new Set<string>();
        owners.add(documentId);
        sourceDigestOwners.set(representative.sourceSha256, owners);
      }
      if (validHash(representative.canonicalTextSha256)) {
        const owners = canonicalDigestOwners.get(representative.canonicalTextSha256) ?? new Set<string>();
        owners.add(documentId);
        canonicalDigestOwners.set(representative.canonicalTextSha256, owners);
      }
    }
    for (const documentIds of sourceDigestOwners.values()) {
      if (documentIds.size < 2) continue;
      for (const documentId of documentIds) markGroup(sourceGroups.get(documentId)!, "duplicate-source-content-across-document-identities");
    }
    for (const documentIds of canonicalDigestOwners.values()) {
      if (documentIds.size < 2) continue;
      for (const documentId of documentIds) markGroup(sourceGroups.get(documentId)!, "duplicate-canonical-content-across-document-identities");
    }

    for (const record of languageRecords) {
      const reasons = [...recordReasons(record), ...(crossRecordReasons.get(record.recordId) ?? []), ...(crossLanguageReasons.get(record.recordId) ?? [])];
      if (targetVariants && !targetVariants.includes(record.variantTag)) {
        reasons.push("variant-not-in-declared-target-scope");
      }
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
    const genreCount = unique(independentDocuments.map((record) => canonicalGenreKey(record.genre))).length;
    const partitions = PARTITIONS.filter((partition) => independentDocuments.some((record) => record.partition === partition));
    const coveredVariantTags = unique(independentDocuments.map(record => record.variantTag));
    const missingVariantTags = targetVariants ? targetVariants.filter(tag => !coveredVariantTags.includes(tag)) : [];
    const variantCoverageStatus = !targetVariants ? "not-scoped" as const
      : missingVariantTags.length === 0 ? "complete" as const : "partial" as const;
    const blockers: string[] = [];
    const variantReadiness: CorpusVariantReadiness[] = (targetVariants ?? []).map((variantTag) => {
      const variantDocuments = independentDocuments.filter(record => record.variantTag === variantTag);
      const variantSources = unique(variantDocuments.map(record => record.sourceReference));
      const variantOwners = unique(variantDocuments.map(record => record.sourceOwnerId));
      const variantGenres = unique(variantDocuments.map(record => canonicalGenreKey(record.genre)));
      const variantPartitions = PARTITIONS.filter(partition =>
        variantDocuments.some(record => record.partition === partition)
      );
      const variantBlockers: string[] = [];
      if (variantDocuments.length < MULTILINGUAL_CORPUS_MIN_DOCUMENTS_PER_VARIANT) variantBlockers.push("requires-at-least-3-independent-original-documents");
      if (variantSources.length < MULTILINGUAL_CORPUS_MIN_SOURCES_PER_VARIANT) variantBlockers.push("requires-at-least-3-independent-sources");
      if (variantOwners.length < 2) variantBlockers.push("requires-at-least-2-independent-source-owners");
      if (variantGenres.length < 2) variantBlockers.push("requires-at-least-2-genres-or-records");
      for (const partition of PARTITIONS) {
        if (!variantPartitions.includes(partition)) variantBlockers.push("missing-partition-" + partition);
      }
      if (variantBlockers.length > 0) blockers.push("variant-below-minimum:" + variantTag + ":" + variantBlockers.join(","));
      return Object.freeze({
        variantTag,
        acceptedDocumentCount: variantDocuments.length,
        distinctSourceCount: variantSources.length,
        distinctSourceOwnerCount: variantOwners.length,
        distinctGenreCount: variantGenres.length,
        partitions: Object.freeze(variantPartitions),
        blockers: Object.freeze(variantBlockers)
      });
    });
    if (!targetVariants) blockers.push("target-variant-scope-not-declared");
    if (independentDocuments.length < MULTILINGUAL_CORPUS_MIN_DOCUMENTS) blockers.push("requires-at-least-3-independent-original-documents");
    if (sourceCount < MULTILINGUAL_CORPUS_MIN_SOURCES) blockers.push("requires-at-least-2-independent-source-owners");
    if (genreCount < MULTILINGUAL_CORPUS_MIN_GENRES) blockers.push("requires-at-least-2-genres-or-records");
    for (const tag of missingVariantTags) blockers.push("missing-target-variant:" + tag);
    for (const partition of PARTITIONS) if (!partitions.includes(partition)) blockers.push("missing-partition-" + partition);
    if (rejectedRecords.length > 0) blockers.push("one-or-more-records-rejected");

    const status: CorpusReadinessStatus = blockers.length === 0
      ? "candidate-ready"
      : independentDocuments.length === 0 ? "blocked" : "partial";

    return Object.freeze({
      language,
      status,
      variantCoverage: Object.freeze({
        status: variantCoverageStatus,
        targetVariantTags: Object.freeze([...(targetVariants ?? [])]),
        coveredVariantTags: Object.freeze(coveredVariantTags),
        missingVariantTags: Object.freeze(missingVariantTags),
        variants: Object.freeze(variantReadiness)
      }),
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
      "Los recuentos de titulares y fuentes se basan en identificadores declarados por el productor; no resuelven alias ni autentican que dos identificadores correspondan a personas u organizaciones realmente distintas. Esa independencia exige verificación humana contra evidencia de identidad protegida fuera del manifiesto.",
      "Un sourceOwnerId debe ser un identificador interno estable y persistente para el mismo titular en todos los idiomas y entregas; no se deben crear IDs nuevos para ocultar una identidad ya registrada.",
      "candidate-ready significa listo para revisión independiente; nunca equivale a VALIDATED-ACQUISITION ni a cobertura lingüística validada.",
      "Los recuentos exigen documentos distintos, fuentes independientes, géneros y las tres particiones; los extractos de una misma obra no inflan el umbral.",
      "La cobertura de variantes requiere targetVariantTagsByLanguage para cada idioma; si falta, se añade target-variant-scope-not-declared y el idioma no puede ser candidate-ready.",
    ])
  });
}
