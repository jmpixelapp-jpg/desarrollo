/**
 * LNG-003D: binds an approved corpus manifest to candidate evaluation.
 * Canonical text is checked in memory and never included in the result.
 */
import { validateLanguageCorpusManifest, MAX_LANGUAGE_CORPUS_MANIFEST_TEXT_UNITS } from "./language-corpus-manifest.js";
import type { LanguageCorpusPartition } from "./language-corpus-manifest.js";
import { evaluateLanguageCandidateDataset } from "./language-candidate-evaluation.js";
import type { LanguageCandidateEvaluationLimits, LanguageCandidateEvaluationSuccess } from "./language-candidate-evaluation.js";
import { Sha256 } from "./sha256.js";

export const LANGUAGE_CORPUS_EVALUATION_SCHEMA_VERSION = "1.0.0" as const;
export const MAX_LANGUAGE_CORPUS_EVALUATION_TEXT_BYTES = 64 * 1024 * 1024;

export interface LanguageCorpusEvaluationTextSource {
  readonly recordId: string;
  readonly text: string;
}

export interface LanguageCorpusPartitionEvaluationInput {
  readonly manifest: unknown;
  readonly partition: LanguageCorpusPartition;
  readonly textSources: readonly LanguageCorpusEvaluationTextSource[];
  readonly limits?: LanguageCandidateEvaluationLimits;
}

export interface LanguageCorpusPartitionEvaluationSuccess {
  readonly schemaVersion: typeof LANGUAGE_CORPUS_EVALUATION_SCHEMA_VERSION;
  readonly status: "complete" | "partial";
  readonly partition: LanguageCorpusPartition;
  readonly manifestSha256: string;
  readonly evaluation: LanguageCandidateEvaluationSuccess;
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
export function evaluateLanguageCorpusPartition(input: unknown): LanguageCorpusPartitionEvaluationResult {
  if (!isRecord(input) || !onlyKeys(input, ["manifest", "partition", "textSources", "limits"])) {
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
  let variantRecords = 0;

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
    if (record.goldVariantTags.length > 0) variantRecords++;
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

  const warnings = [...evaluation.warnings];
  warnings.push("Este paso verifica el texto canónico; el llamador debe verificar por separado contentSha256 y byteLength de los archivos originales.");
  if (variantRecords > 0) {
    warnings.push("El manifiesto registra variantes gold, pero LNG-003A no las evalúa; estas métricas cubren solo códigos base.");
  }
  return Object.freeze({
    schemaVersion: LANGUAGE_CORPUS_EVALUATION_SCHEMA_VERSION,
    status: evaluation.status,
    partition,
    manifestSha256: manifestResult.manifestSha256,
    evaluation,
    warnings: Object.freeze(warnings)
  });
}
