import {
  assessMultilingualSourceIntake,
  type MultilingualSourceIntakeAssessment,
  type MultilingualSourceIntakeRecord
} from "./multilingual-source-intake.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";

export const MULTILINGUAL_INTAKE_BATCH_AUDIT_VERSION = "0.1.0";

export interface MultilingualIntakeBatchItem {
  readonly index: number;
  readonly assessment: MultilingualSourceIntakeAssessment;
  readonly batchIssues: readonly string[];
  readonly status: MultilingualSourceIntakeAssessment["status"] | "blocked";
}

export interface MultilingualIntakeBatchScopeSummary {
  readonly language: string;
  readonly variantTag: string;
  readonly receivedRows: number;
  readonly awaitingIndependentVerification: number;
  readonly blockedRows: number;
  readonly excludedRows: number;
}

export interface MultilingualIntakeBatchReport {
  readonly version: string;
  readonly receivedRows: number;
  readonly awaitingIndependentVerification: number;
  readonly blockedRows: number;
  readonly excludedRows: number;
  readonly duplicateIntakeIdRows: number;
  readonly duplicateArtifactReferenceRows: number;
  readonly duplicateSourceDigestRows: number;
  readonly outOfScopeRows: number;
  readonly languageCount: number;
  readonly variantCount: number;
  readonly byVariant: readonly MultilingualIntakeBatchScopeSummary[];
  readonly items: readonly MultilingualIntakeBatchItem[];
  readonly limitations: readonly string[];
}

function field(value: unknown, key: keyof MultilingualSourceIntakeRecord): unknown {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)[key]
    : undefined;
}

function duplicateValues(records: readonly unknown[], key: keyof MultilingualSourceIntakeRecord): Set<number> {
  const indexes = new Map<string, number[]>();
  records.forEach((record, index) => {
    const value = field(record, key);
    if (typeof value !== "string" || value.trim().length === 0) return;
    const rows = indexes.get(value) ?? [];
    rows.push(index);
    indexes.set(value, rows);
  });
  return new Set([...indexes.values()].filter(rows => rows.length > 1).flat());
}

/**
 * Audits a batch of intake declarations for repeated identities and exact source
 * bytes. It does not open artifacts, hash files, authenticate authors, or admit
 * documents. Every result remains a queue state pending independent verification.
 */
export function assessMultilingualSourceIntakeBatch(
  records: readonly unknown[]
): MultilingualIntakeBatchReport {
  const input = Array.isArray(records) ? records : [];
  const duplicateIds = duplicateValues(input, "intakeId");
  const duplicateArtifacts = duplicateValues(input, "sourceArtifactReference");
  const duplicateDigests = duplicateValues(input, "sourceSha256");
  const items: MultilingualIntakeBatchItem[] = input.map((record, index) => {
    const assessment = assessMultilingualSourceIntake(record);
    const batchIssues: string[] = [];
    if (duplicateIds.has(index)) batchIssues.push("duplicate-intake-id-in-batch");
    if (duplicateArtifacts.has(index)) batchIssues.push("duplicate-source-artifact-reference-in-batch");
    if (duplicateDigests.has(index)) batchIssues.push("duplicate-source-digest-in-batch");
    const status = batchIssues.length > 0 ? "blocked" : assessment.status;
    return Object.freeze({
      index,
      assessment,
      batchIssues: Object.freeze(batchIssues),
      status
    });
  });
  const variants = Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)
    .flatMap(([language, tags]) => tags.map(variantTag => {
      const scoped = items.filter(item =>
        field(input[item.index], "language") === language &&
        field(input[item.index], "variantTag") === variantTag
      );
      return Object.freeze({
        language,
        variantTag,
        receivedRows: scoped.length,
        awaitingIndependentVerification: scoped.filter(item => item.status === "awaiting-independent-verification").length,
        blockedRows: scoped.filter(item => item.status === "blocked").length,
        excludedRows: scoped.filter(item =>
          item.status === "excluded-synthetic" || item.status === "excluded-project-authored-unreviewed"
        ).length
      });
    }));
  const awaitingIndependentVerification = items.filter(item => item.status === "awaiting-independent-verification").length;
  const blockedRows = items.filter(item => item.status === "blocked").length;
  const excludedRows = items.filter(item =>
    item.status === "excluded-synthetic" || item.status === "excluded-project-authored-unreviewed"
  ).length;
  return Object.freeze({
    version: MULTILINGUAL_INTAKE_BATCH_AUDIT_VERSION,
    receivedRows: input.length,
    awaitingIndependentVerification,
    blockedRows,
    excludedRows,
    duplicateIntakeIdRows: duplicateIds.size,
    duplicateArtifactReferenceRows: duplicateArtifacts.size,
    duplicateSourceDigestRows: duplicateDigests.size,
    outOfScopeRows: input.filter(record => {
      const language = field(record, "language");
      const variantTag = field(record, "variantTag");
      return typeof language !== "string" || !Object.hasOwn(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE, language) ||
        typeof variantTag !== "string" ||
        !TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[language as keyof typeof TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE]?.includes(variantTag);
    }).length,
    languageCount: 30,
    variantCount: variants.length,
    byVariant: Object.freeze(variants),
    items: Object.freeze(items),
    limitations: Object.freeze([
      "El lote solo audita declaraciones y duplicados exactos entre metadatos; no inspecciona archivos ni recalcula hashes.",
      "awaiting-independent-verification no equivale a adquisición admitida ni a verificación humana.",
      "Los identificadores de revisión no autentican personas ni demuestran independencia real.",
      "No se incorporan fuentes, corpus, textos ni materiales de terceros."
    ])
  });
}
