/**
 * LNG-003D: binds an approved corpus manifest to candidate evaluation.
 * Canonical text is checked in memory and never included in the result.
 */
import { validateLanguageCorpusManifest, MAX_LANGUAGE_CORPUS_MANIFEST_TEXT_UNITS } from "./language-corpus-manifest.js";
import type { LanguageCorpusPartition } from "./language-corpus-manifest.js";
import { evaluateLanguageCandidateDataset } from "./language-candidate-evaluation.js";
import type { LanguageCandidateEvaluationLimits, LanguageCandidateEvaluationSuccess } from "./language-candidate-evaluation.js";
import { Sha256 } from "./sha256.js";
import { collectLanguageVariantEvidenceCandidates, EVALUATED_LANGUAGE_VARIANT_TAGS, DEFAULT_LANGUAGE_VARIANT_EVIDENCE_TOKENS, MAX_LANGUAGE_VARIANT_EVIDENCE_TEXT_UNITS } from "./language-variant-evidence.js";
import type { LanguageVariantTag } from "./language-variant-evidence.js";
import type { CataloguedLanguageCode } from "./language-catalog.js";
import type { LanguageCorpusManifestRecord } from "./language-corpus-manifest.js";

export const LANGUAGE_CORPUS_EVALUATION_SCHEMA_VERSION = "1.1.0" as const;
export const DEFAULT_LANGUAGE_CORPUS_VARIANT_EVALUATION_TOKENS = 262_144;
export const MAX_LANGUAGE_CORPUS_VARIANT_EVALUATION_TOKENS = 1_048_576;
export const MAX_LANGUAGE_CORPUS_EVALUATION_TEXT_BYTES = 64 * 1024 * 1024;

export interface LanguageCorpusEvaluationTextSource {
  readonly recordId: string;
  readonly text: string;
}

export interface LanguageCorpusVariantEvaluationLimits { readonly maxAggregateTokens?: number; }
export interface LanguageCorpusPartitionEvaluationInput {
  readonly manifest: unknown;
  readonly partition: LanguageCorpusPartition;
  readonly textSources: readonly LanguageCorpusEvaluationTextSource[];
  readonly limits?: LanguageCandidateEvaluationLimits;
  readonly variantLimits?: LanguageCorpusVariantEvaluationLimits;
}
export interface LanguageCorpusVariantPerTagMetrics {
  readonly variantTag: LanguageVariantTag;
  readonly goldExamples: number;
  readonly retrievedGoldExamples: number;
  readonly missedGoldExamples: number;
  readonly partialGoldExamples: number;
  readonly notEvaluatedGoldExamples: number;
  readonly candidateEvidenceExamples: number;
  readonly additionalCandidateEvidenceExamples: number;
  readonly candidateEvidenceRecall: number | null;
}
export interface LanguageCorpusVariantFixtureMetrics {
  readonly recordId: string;
  readonly status: "complete" | "partial" | "not-evaluated";
  readonly expectedVariantTags: readonly string[];
  readonly evaluatedGoldVariantTags: readonly LanguageVariantTag[];
  readonly notEvaluatedGoldVariantTags: readonly string[];
  readonly candidateVariantTags: readonly LanguageVariantTag[];
  readonly retrievedGoldVariantTags: readonly LanguageVariantTag[];
  readonly missedGoldVariantTags: readonly LanguageVariantTag[];
  readonly additionalCandidateVariantTags: readonly LanguageVariantTag[];
  readonly ambiguousBaseLanguages: readonly CataloguedLanguageCode[];
  readonly tokensExamined: number;
  readonly reason?: string;
}
export interface LanguageCorpusVariantAnalysis {
  readonly status: "complete" | "partial" | "not-evaluated";
  readonly evaluatedVariantTags: typeof EVALUATED_LANGUAGE_VARIANT_TAGS;
  readonly notEvaluatedGoldVariantTags: readonly string[];
  readonly metrics: {
    readonly goldVariantRecordCount: number;
    readonly evaluatedRecordCount: number;
    readonly partialRecordCount: number;
    readonly notEvaluatedRecordCount: number;
    readonly expectedVariantOccurrences: number;
    readonly retrievedGoldVariantOccurrences: number;
    readonly missedGoldVariantOccurrences: number;
    readonly partialGoldVariantOccurrences: number;
    readonly notEvaluatedGoldVariantOccurrences: number;
    readonly additionalCandidateVariantOccurrences: number;
    readonly ambiguousRecordCount: number;
    readonly tokensExamined: number;
    readonly tokenBudgetReached: boolean;
    readonly candidateEvidenceRecall: number | null;
  };
  readonly perVariant: readonly LanguageCorpusVariantPerTagMetrics[];
  readonly fixtures: readonly LanguageCorpusVariantFixtureMetrics[];
  readonly warnings: readonly string[];
}

export interface LanguageCorpusPartitionEvaluationSuccess {
  readonly schemaVersion: typeof LANGUAGE_CORPUS_EVALUATION_SCHEMA_VERSION;
  readonly status: "complete" | "partial";
  readonly partition: LanguageCorpusPartition;
  readonly manifestSha256: string;
  readonly evaluation: LanguageCandidateEvaluationSuccess;
  readonly variantAnalysis: LanguageCorpusVariantAnalysis;
  readonly warnings: readonly string[];
}

export interface LanguageCorpusPartitionEvaluationFailure {
  readonly schemaVersion: typeof LANGUAGE_CORPUS_EVALUATION_SCHEMA_VERSION;
  readonly status: "rejected" | "unavailable";
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly recordId?: string;
  };
}

export type LanguageCorpusPartitionEvaluationResult =
  | LanguageCorpusPartitionEvaluationSuccess
  | LanguageCorpusPartitionEvaluationFailure;

type RecordValue = Record<string, unknown>;
const PARTITIONS = new Set<string>(["development", "validation", "test"]);
const isRecord = (value: unknown): value is RecordValue =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const onlyKeys = (value: RecordValue, allowed: readonly string[]): boolean => {
  const keys = new Set(allowed);
  return Object.keys(value).every((key) => keys.has(key));
};

function failure(status: "rejected" | "unavailable", code: string, message: string, recordId?: string): LanguageCorpusPartitionEvaluationFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_CORPUS_EVALUATION_SCHEMA_VERSION,
    status,
    error: Object.freeze({ code, message, ...(recordId === undefined ? {} : { recordId }) })
  });
}

function hasUnpairedSurrogate(text: string): boolean {
  for (let index = 0; index < text.length; index++) {
    const unit = text.charCodeAt(index);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = text.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
      index++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      return true;
    }
  }
  return false;
}

/**
 * Evaluates one explicit partition after verifying canonical text integrity.
 * The caller separately verifies original file bytes with verifyLanguageCorpusDigest.
 */

const VARIANT_BASE_LANGUAGE: Readonly<Record<LanguageVariantTag, CataloguedLanguageCode>> = Object.freeze({
  "en-GB": "en", "en-US": "en", "es-ES": "es", "es-MX": "es", "pt-BR": "pt", "pt-PT": "pt",
  "zh-Hans": "zh", "zh-Hant": "zh"
});
const EVALUATED_VARIANT_TAG_SET = new Set<string>(EVALUATED_LANGUAGE_VARIANT_TAGS);
interface MutableVariantMetrics {
  goldExamples: number; retrievedGoldExamples: number; missedGoldExamples: number;
  partialGoldExamples: number; notEvaluatedGoldExamples: number;
  candidateEvidenceExamples: number; additionalCandidateEvidenceExamples: number;
}
function evaluateCorpusVariantEvidence(
  records: readonly LanguageCorpusManifestRecord[],
  textByRecord: ReadonlyMap<string, string>,
  datasetId: string,
  maxAggregateTokens: number
): LanguageCorpusVariantAnalysis {
  const perVariant = new Map<LanguageVariantTag, MutableVariantMetrics>();
  for (const tag of EVALUATED_LANGUAGE_VARIANT_TAGS) perVariant.set(tag, {
    goldExamples: 0, retrievedGoldExamples: 0, missedGoldExamples: 0,
    partialGoldExamples: 0, notEvaluatedGoldExamples: 0,
    candidateEvidenceExamples: 0, additionalCandidateEvidenceExamples: 0
  });
  const fixtures: LanguageCorpusVariantFixtureMetrics[] = [];
  const notEvaluatedTags = new Set<string>();
  let goldVariantRecordCount = 0, evaluatedRecordCount = 0, partialRecordCount = 0, notEvaluatedRecordCount = 0;
  let expectedVariantOccurrences = 0, retrievedGoldVariantOccurrences = 0, missedGoldVariantOccurrences = 0;
  let partialGoldVariantOccurrences = 0, notEvaluatedGoldVariantOccurrences = 0;
  let additionalCandidateVariantOccurrences = 0, ambiguousRecordCount = 0, tokensExamined = 0;
  let tokenBudgetReached = false, remainingTokens = maxAggregateTokens;

  for (const record of records) {
    const expectedTags = [...record.goldVariantTags].sort();
    if (expectedTags.length === 0) continue;
    goldVariantRecordCount++;
    const supportedExpected = expectedTags.filter((tag): tag is LanguageVariantTag => EVALUATED_VARIANT_TAG_SET.has(tag));
    const unsupportedExpected = expectedTags.filter((tag) => !EVALUATED_VARIANT_TAG_SET.has(tag));
    for (const tag of unsupportedExpected) notEvaluatedTags.add(tag);
    const supportedBases = new Set(supportedExpected.map((tag) => VARIANT_BASE_LANGUAGE[tag]));

    const skip = (reason: string): void => {
      for (const tag of supportedExpected) {
        perVariant.get(tag)!.notEvaluatedGoldExamples++;
        notEvaluatedTags.add(tag);
      }
      notEvaluatedGoldVariantOccurrences += expectedTags.length;
      notEvaluatedRecordCount++;
      fixtures.push(Object.freeze({
        recordId: record.recordId, status: "not-evaluated",
        expectedVariantTags: Object.freeze(expectedTags),
        evaluatedGoldVariantTags: Object.freeze([]),
        notEvaluatedGoldVariantTags: Object.freeze(expectedTags),
        candidateVariantTags: Object.freeze([]), retrievedGoldVariantTags: Object.freeze([]),
        missedGoldVariantTags: Object.freeze([]), additionalCandidateVariantTags: Object.freeze([]),
        ambiguousBaseLanguages: Object.freeze([]), tokensExamined: 0, reason
      }));
    };
    if (supportedExpected.length === 0) {
      skip("gold-variant-not-supported-by-current-collector");
      continue;
    }
    if (remainingTokens <= 0) {
      tokenBudgetReached = true;
      skip("aggregate-variant-token-budget-exhausted");
      continue;
    }
    const text = textByRecord.get(record.recordId);
    if (text === undefined) { skip("canonical-text-source-missing"); continue; }
    const scan = collectLanguageVariantEvidenceCandidates({
      projectId: datasetId, documentId: record.sourceDocumentReference,
      revision: record.sourceRevision, blockId: record.recordId,
      startUtf16: record.sourceStartUtf16, text,
      limits: {
        maxTextUnits: MAX_LANGUAGE_VARIANT_EVIDENCE_TEXT_UNITS,
        maxTokens: Math.min(DEFAULT_LANGUAGE_VARIANT_EVIDENCE_TOKENS, remainingTokens)
      }
    });
    if ("error" in scan) {
      skip("variant-evidence-" + scan.error.code);
      continue;
    }
    tokensExamined += scan.metrics.tokensExamined;
    remainingTokens -= scan.metrics.tokensExamined;
    if (scan.metrics.tokenBudgetReached) tokenBudgetReached = true;

    const candidates = scan.variantAnalysis.candidates
      .filter((candidate) => supportedBases.has(candidate.baseLanguage))
      .map((candidate) => candidate.variantTag).sort();
    const candidateSet = new Set<LanguageVariantTag>(candidates);
    const expectedSet = new Set<LanguageVariantTag>(supportedExpected);
    const retrieved = supportedExpected.filter((tag) => candidateSet.has(tag));
    const additional = candidates.filter((tag) => !expectedSet.has(tag));
    const ambiguousBases = scan.variantAnalysis.ambiguities
      .filter((item) => supportedBases.has(item.baseLanguage))
      .map((item) => item.baseLanguage).sort();
    if (ambiguousBases.length > 0) ambiguousRecordCount++;

    for (const tag of candidates) {
      const metrics = perVariant.get(tag)!;
      metrics.candidateEvidenceExamples++;
      if (!expectedSet.has(tag)) metrics.additionalCandidateEvidenceExamples++;
    }
    additionalCandidateVariantOccurrences += additional.length;

    const completeScan = scan.status === "complete";
    if (completeScan) {
      evaluatedRecordCount++;
      for (const tag of supportedExpected) {
        const metrics = perVariant.get(tag)!;
        metrics.goldExamples++;
        expectedVariantOccurrences++;
        if (candidateSet.has(tag)) {
          metrics.retrievedGoldExamples++;
          retrievedGoldVariantOccurrences++;
        } else {
          metrics.missedGoldExamples++;
          missedGoldVariantOccurrences++;
        }
      }
    } else {
      partialRecordCount++;
      for (const tag of supportedExpected) {
        perVariant.get(tag)!.partialGoldExamples++;
        partialGoldVariantOccurrences++;
        notEvaluatedTags.add(tag);
      }
    }
    notEvaluatedGoldVariantOccurrences += unsupportedExpected.length;
    const notEvaluatedFixtureTags = [...unsupportedExpected, ...(!completeScan ? supportedExpected : [])].sort();
    const status = !completeScan || unsupportedExpected.length > 0 ? "partial" : "complete";
    if (completeScan && unsupportedExpected.length > 0) partialRecordCount++;
    fixtures.push(Object.freeze({
      recordId: record.recordId, status,
      expectedVariantTags: Object.freeze(expectedTags),
      evaluatedGoldVariantTags: Object.freeze(completeScan ? [...supportedExpected] : []),
      notEvaluatedGoldVariantTags: Object.freeze(notEvaluatedFixtureTags),
      candidateVariantTags: Object.freeze(candidates),
      retrievedGoldVariantTags: Object.freeze(retrieved),
      missedGoldVariantTags: Object.freeze(completeScan ? supportedExpected.filter((tag) => !candidateSet.has(tag)) : []),
      additionalCandidateVariantTags: Object.freeze(additional),
      ambiguousBaseLanguages: Object.freeze(ambiguousBases),
      tokensExamined: scan.metrics.tokensExamined,
      ...(!completeScan ? { reason: "per-record-variant-token-budget-exhausted" } : {})
    }));
  }

  const notEvaluatedGoldVariantTags = [...notEvaluatedTags].sort();
  const hasAnnotations = goldVariantRecordCount > 0;
  const incomplete = notEvaluatedRecordCount > 0 || partialRecordCount > 0 ||
    notEvaluatedGoldVariantOccurrences > 0 || partialGoldVariantOccurrences > 0 ||
    notEvaluatedGoldVariantTags.length > 0;
  const status = !hasAnnotations ? "not-evaluated" : incomplete ? "partial" : "complete";
  const warnings = [
    "La evaluación regional mide recuperación de evidencia candidata frente a etiquetas gold; no detecta ni asigna idioma o variante.",
    "Los marcadores pueden aparecer en citas, ejemplos o referencias regionales; los candidatos adicionales no equivalen a falsos positivos definitivos."
  ];
  if (goldVariantRecordCount > 0) warnings.push("Las variantes gold se comparan únicamente como evidencia candidata, no como asignaciones del locale.");
  if (!hasAnnotations) warnings.push("La partición no contiene etiquetas gold regionales; la evaluación de variantes queda sin medir.");
  if (notEvaluatedGoldVariantTags.length > 0) warnings.push("Hay etiquetas gold regionales no evaluadas por el recolector actual; no se extrapolan resultados a esas variantes.");
  if (tokenBudgetReached) warnings.push("Se alcanzó un presupuesto de tokens del corpus o de un registro; las partes no examinadas permanecen explícitamente parciales.");
  if (partialRecordCount > 0) warnings.push("Algunos registros tuvieron una lectura parcial o cobertura regional incompleta; sus ausencias no se cuentan como misses.");
  const frozenPerVariant = EVALUATED_LANGUAGE_VARIANT_TAGS.map((tag) => {
    const metrics = perVariant.get(tag)!;
    return Object.freeze({
      variantTag: tag, ...metrics,
      candidateEvidenceRecall: metrics.goldExamples > 0 ? metrics.retrievedGoldExamples / metrics.goldExamples : null
    });
  });
  return Object.freeze({
    status, evaluatedVariantTags: EVALUATED_LANGUAGE_VARIANT_TAGS,
    notEvaluatedGoldVariantTags: Object.freeze(notEvaluatedGoldVariantTags),
    metrics: Object.freeze({
      goldVariantRecordCount, evaluatedRecordCount, partialRecordCount, notEvaluatedRecordCount,
      expectedVariantOccurrences, retrievedGoldVariantOccurrences, missedGoldVariantOccurrences,
      partialGoldVariantOccurrences, notEvaluatedGoldVariantOccurrences,
      additionalCandidateVariantOccurrences, ambiguousRecordCount, tokensExamined, tokenBudgetReached,
      candidateEvidenceRecall: expectedVariantOccurrences > 0 ? retrievedGoldVariantOccurrences / expectedVariantOccurrences : null
    }),
    perVariant: Object.freeze(frozenPerVariant),
    fixtures: Object.freeze(fixtures),
    warnings: Object.freeze(warnings)
  });
}

export function evaluateLanguageCorpusPartition(input: unknown): LanguageCorpusPartitionEvaluationResult {
  if (!isRecord(input) || !onlyKeys(input, ["manifest", "partition", "textSources", "limits", "variantLimits"])) {
    return failure("rejected", "invalid-corpus-evaluation-input", "La entrada solo admite manifest, partition, textSources y limits.");
  }
  const manifestResult = validateLanguageCorpusManifest(input.manifest);
  if (manifestResult.status !== "valid") {
    return failure("rejected", "invalid-corpus-manifest", manifestResult.error.message);
  }
  if (typeof input.partition !== "string" || !PARTITIONS.has(input.partition)) {
    return failure("rejected", "invalid-corpus-partition", "Debe seleccionarse explícitamente development, validation o test.");
  }
  const partition = input.partition as LanguageCorpusPartition;
  if (input.variantLimits !== undefined && (!isRecord(input.variantLimits) || !onlyKeys(input.variantLimits, ["maxAggregateTokens"]))) {
    return failure("rejected", "invalid-variant-evaluation-limits", "variantLimits solo admite maxAggregateTokens.");
  }
  const rawVariantBudget = isRecord(input.variantLimits) ? input.variantLimits.maxAggregateTokens : undefined;
  const maxAggregateVariantTokens = rawVariantBudget ?? DEFAULT_LANGUAGE_CORPUS_VARIANT_EVALUATION_TOKENS;
  if (typeof maxAggregateVariantTokens !== "number" || !Number.isSafeInteger(maxAggregateVariantTokens) ||
      maxAggregateVariantTokens < 1 || maxAggregateVariantTokens > MAX_LANGUAGE_CORPUS_VARIANT_EVALUATION_TOKENS) {
    return failure("rejected", "invalid-variant-evaluation-budget", "maxAggregateTokens debe estar entre 1 y 1.048.576.");
  }
  if (!Array.isArray(input.textSources)) {
    return failure("rejected", "invalid-corpus-text-sources", "textSources debe ser una lista.");
  }

  const selected = manifestResult.manifest.records.filter((record) => record.partition === partition);
  if (selected.length === 0) return failure("rejected", "empty-corpus-partition", "La partición seleccionada no contiene registros.");
  if (input.textSources.length !== selected.length) {
    return failure("rejected", "corpus-text-source-count-mismatch", "Debe recibirse exactamente un texto por registro de la partición seleccionada.");
  }

  const textByRecord = new Map<string, string>();
  for (const rawSource of input.textSources as readonly unknown[]) {
    if (!isRecord(rawSource) ||
        !onlyKeys(rawSource, ["recordId", "text"]) ||
        typeof rawSource.recordId !== "string" ||
        rawSource.recordId.trim().length === 0 ||
        typeof rawSource.text !== "string") {
      return failure("rejected", "invalid-corpus-text-source", "Cada fuente textual debe contener solo recordId y text.");
    }
    if (textByRecord.has(rawSource.recordId)) {
      return failure("rejected", "duplicate-corpus-text-source", "Hay más de un texto para el mismo registro.", rawSource.recordId);
    }
    textByRecord.set(rawSource.recordId, rawSource.text);
  }

  let totalTextUnits = 0;
  let totalTextBytes = 0;
  const fixtures: {
    readonly id: string;
    readonly kind: string;
    readonly source: {
      readonly projectId: string;
      readonly documentId: string;
      readonly revision: number;
      readonly blockId: string;
      readonly startUtf16: number;
      readonly text: string;
    };
    readonly expectedBaseLanguages: readonly string[];
    readonly strata: { readonly format: string; readonly genre?: string };
  }[] = [];

  for (const record of selected) {
    const text = textByRecord.get(record.recordId);
    if (text === undefined) return failure("rejected", "missing-corpus-text-source", "Falta el texto de un registro.", record.recordId);
    if (hasUnpairedSurrogate(text)) return failure("rejected", "malformed-corpus-text", "El texto contiene un sustituto UTF-16 sin pareja.", record.recordId);
    if (text.length !== record.textLengthUtf16) {
      return failure("rejected", "canonical-text-length-mismatch", "La longitud UTF-16 no coincide con el manifiesto.", record.recordId);
    }

    totalTextUnits += text.length;
    if (!Number.isSafeInteger(totalTextUnits) || totalTextUnits > MAX_LANGUAGE_CORPUS_MANIFEST_TEXT_UNITS) {
      return failure("rejected", "corpus-evaluation-text-budget-exceeded", "Los textos exceden el presupuesto UTF-16 de evaluación.", record.recordId);
    }

    const encoded = new TextEncoder().encode(text);
    totalTextBytes += encoded.byteLength;
    if (!Number.isSafeInteger(totalTextBytes) ||
        totalTextBytes > MAX_LANGUAGE_CORPUS_EVALUATION_TEXT_BYTES ||
        encoded.byteLength !== record.canonicalTextUtf8ByteLength) {
      return failure("rejected", "canonical-text-byte-length-mismatch", "La longitud UTF-8 no coincide con el manifiesto o excede el presupuesto.", record.recordId);
    }
    if (new Sha256().update(encoded).digestHex() !== record.canonicalTextSha256) {
      return failure("rejected", "canonical-text-digest-mismatch", "El texto recibido no coincide con el SHA-256 canónico del manifiesto.", record.recordId);
    }
    if (!Number.isSafeInteger(record.sourceStartUtf16 + text.length)) {
      return failure("rejected", "canonical-source-range-invalid", "El rango UTF-16 absoluto del registro no es seguro.", record.recordId);
    }

    fixtures.push(Object.freeze({
      id: record.recordId,
      kind: record.kind,
      source: Object.freeze({
        projectId: manifestResult.manifest.datasetId,
        documentId: record.sourceDocumentReference,
        revision: record.sourceRevision,
        blockId: record.recordId,
        startUtf16: record.sourceStartUtf16,
        text
      }),
      expectedBaseLanguages: record.goldBaseLanguages,
      strata: Object.freeze({
        format: record.format,
        ...(record.genre === undefined ? {} : { genre: record.genre })
      })
    }));
  }

  const evaluation = evaluateLanguageCandidateDataset({
    datasetId: manifestResult.manifest.datasetId,
    datasetVersion: manifestResult.manifest.datasetVersion,
    provenance: manifestResult.manifest.provenance.sourceReference,
    rightsReviewed: true,
    fixtures,
    ...(input.limits === undefined ? {} : { limits: input.limits })
  });
  if ("error" in evaluation) {
    return failure(
      evaluation.status,
      "candidate-evaluation-" + evaluation.error.code,
      evaluation.error.message,
      evaluation.error.fixtureId
    );
  }

  const variantAnalysis = evaluateCorpusVariantEvidence(selected, textByRecord, manifestResult.manifest.datasetId, maxAggregateVariantTokens);
  const warnings = [...evaluation.warnings];
  warnings.push("Este paso verifica el texto canónico; el llamador debe verificar por separado contentSha256 y byteLength de los archivos originales.");
  warnings.push(...variantAnalysis.warnings);
  return Object.freeze({
    schemaVersion: LANGUAGE_CORPUS_EVALUATION_SCHEMA_VERSION,
    status: evaluation.status === "partial" || variantAnalysis.status === "partial" ? "partial" : "complete",
    partition,
    manifestSha256: manifestResult.manifestSha256,
    evaluation,
    variantAnalysis,
    warnings: Object.freeze(warnings)
  });
}
