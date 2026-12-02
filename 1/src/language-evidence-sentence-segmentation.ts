/**
 * LNG-003E: sentence-level localization of conservative language evidence.
 * The operation preserves source ranges and never assigns a language.
 */
import {
  collectLanguageEvidenceCandidates,
  MAX_LANGUAGE_EVIDENCE_CANDIDATES,
  MAX_LANGUAGE_EVIDENCE_SPANS,
  type LanguageEvidenceCandidate,
  type LanguageEvidenceSuccess
} from "./language-evidence-candidates.js";
import {
  MAX_SCRIPT_PROFILE_TEXT_UNITS,
  profileUnicodeScriptAndDirection
} from "./unicode-script-profile.js";

export const LANGUAGE_EVIDENCE_SENTENCE_SEGMENTATION_SCHEMA_VERSION = "1.1.0" as const;
export const LANGUAGE_EVIDENCE_SENTENCE_SEGMENTATION_OPERATION = "collect-language-evidence-by-sentence" as const;

export const DEFAULT_LANGUAGE_EVIDENCE_SENTENCE_TEXT_UNITS = MAX_SCRIPT_PROFILE_TEXT_UNITS;
export const MAX_LANGUAGE_EVIDENCE_SENTENCE_TEXT_UNITS = MAX_SCRIPT_PROFILE_TEXT_UNITS;
export const DEFAULT_LANGUAGE_EVIDENCE_SENTENCES = 512;
export const MAX_LANGUAGE_EVIDENCE_SENTENCES = 2_048;
export const DEFAULT_LANGUAGE_EVIDENCE_SENTENCE_TOKENS = 16_384;
export const MAX_LANGUAGE_EVIDENCE_SENTENCE_TOKENS = 32_768;
export const DEFAULT_LANGUAGE_EVIDENCE_SENTENCE_CANDIDATE_RECORDS = 8_192;
export const MAX_LANGUAGE_EVIDENCE_SENTENCE_CANDIDATE_RECORDS = 32_768;
export const DEFAULT_LANGUAGE_EVIDENCE_SENTENCE_EVIDENCE_SPANS = 8_192;
export const MAX_LANGUAGE_EVIDENCE_SENTENCE_EVIDENCE_SPANS = 32_768;
export const DEFAULT_LANGUAGE_EVIDENCE_SENTENCE_SPANS_PER_CANDIDATE = 4;
export const MAX_LANGUAGE_EVIDENCE_SENTENCE_SPANS_PER_CANDIDATE = MAX_LANGUAGE_EVIDENCE_SPANS;

export interface LanguageEvidenceSentenceLimits {
  readonly maxTextUnits?: number;
  readonly maxSentences?: number;
  readonly maxTokens?: number;
  readonly maxCandidateRecords?: number;
  readonly maxEvidenceSpans?: number;
  readonly maxEvidenceSpansPerCandidate?: number;
}

export type LanguageEvidenceSentenceOmissionReason =
  | "sentence-budget-exceeded"
  | "candidate-record-budget-exceeded";

export interface LanguageEvidenceSentenceOmission {
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly sentenceCount: number;
  readonly textUnitsUtf16: number;
  readonly reason: LanguageEvidenceSentenceOmissionReason;
}

export interface LanguageEvidenceSentence {
  readonly index: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
  readonly status: "complete" | "partial";
  readonly writingSystem: LanguageEvidenceSuccess["writingSystem"];
  readonly direction: LanguageEvidenceSuccess["direction"];
  readonly candidates: readonly LanguageEvidenceCandidate[];
  readonly metrics: {
    readonly tokensExamined: number;
    readonly lexicalMarkerOccurrences: number;
    readonly substringMarkerOccurrences: number;
    readonly candidateCountBeforeLimit: number;
    readonly omittedCandidates: number;
    readonly retainedEvidenceSpans: number;
    readonly omittedEvidenceSpans: number;
    readonly tokenBudgetReached: boolean;
  };
  readonly warnings: readonly string[];
}

export interface LanguageEvidenceSentenceSegmentationSuccess {
  readonly schemaVersion: typeof LANGUAGE_EVIDENCE_SENTENCE_SEGMENTATION_SCHEMA_VERSION;
  readonly operation: typeof LANGUAGE_EVIDENCE_SENTENCE_SEGMENTATION_OPERATION;
  readonly status: "complete" | "partial";
  readonly source: {
    readonly projectId: string;
    readonly documentId: string;
    readonly revision: number;
    readonly blockId: string;
    readonly startUtf16: number;
    readonly endUtf16: number;
    readonly textLengthUtf16: number;
    readonly documentTextLengthUtf16?: number;
  };
  readonly language: {
    readonly tag: "und";
    readonly status: "undetermined";
    readonly reason: "sentence-evidence-is-not-calibrated-language-detection";
  };
  readonly granularity: "sentence";
  readonly segmenter: {
    readonly engine: "ECMAScript Intl.Segmenter";
    readonly requestedLocale: "und";
    readonly resolvedLocale: string;
    readonly localeResolution: "language-neutral" | "runtime-default";
  };
  readonly coverage: {
    readonly sentenceCount: number;
    readonly processedSentenceCount: number;
    readonly partialSentenceCount: number;
    readonly omittedSentenceCount: number;
    readonly analyzedTextUnitsUtf16: number;
    readonly omittedTextUnitsUtf16: number;
    readonly candidateRecordCount: number;
    readonly candidateCountBeforeLimit: number;
    readonly omittedCandidateRecords: number;
    readonly tokensExamined: number;
    readonly substringMarkerOccurrences: number;
    readonly tokenBudgetReached: boolean;
    readonly retainedEvidenceSpans: number;
    readonly omittedEvidenceSpans: number;
    readonly complete: boolean;
  };
  readonly sentences: readonly LanguageEvidenceSentence[];
  readonly omissions: readonly LanguageEvidenceSentenceOmission[];
  readonly warnings: readonly string[];
  readonly limitations: readonly string[];
}

export interface LanguageEvidenceSentenceSegmentationFailure {
  readonly schemaVersion: typeof LANGUAGE_EVIDENCE_SENTENCE_SEGMENTATION_SCHEMA_VERSION;
  readonly operation: typeof LANGUAGE_EVIDENCE_SENTENCE_SEGMENTATION_OPERATION;
  readonly status: "rejected" | "unavailable";
  readonly source: null;
  readonly language: {
    readonly tag: "und";
    readonly status: "undetermined";
    readonly reason: "sentence-evidence-is-not-calibrated-language-detection";
  };
  readonly sentences: readonly [];
  readonly omissions: readonly [];
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly offsetUtf16?: number;
  };
}

export type LanguageEvidenceSentenceSegmentationResult =
  | LanguageEvidenceSentenceSegmentationSuccess
  | LanguageEvidenceSentenceSegmentationFailure;

interface EvidenceBudgetResult {
  readonly candidates: readonly LanguageEvidenceCandidate[];
  readonly retained: number;
  readonly omitted: number;
}

const UNDETERMINED = Object.freeze({
  tag: "und" as const,
  status: "undetermined" as const,
  reason: "sentence-evidence-is-not-calibrated-language-detection" as const
});

const LIMITATIONS = Object.freeze([
  "La operación localiza candidatos por oración; no asigna idioma, variante, probabilidad ni confianza.",
  "Los marcadores léxicos son una lista propia inicial; las búsquedas por subcadena cubren parcialmente chino, japonés, tailandés y tamil, pero no constituyen segmentación ni detección calibrada.",
  "La compatibilidad de escritura mantiene candidatos compartidos; una escritura no equivale a un idioma.",
  "Las fronteras de oración dependen de Intl.Segmenter, ICU/CLDR y del locale resuelto por el runtime.",
  "Cuando und se resuelve al locale predeterminado del runtime, el resultado se marca partial y expone ese locale.",
  "No separa de manera fiable cambios de idioma dentro de una misma oración, citas o nombres propios.",
  "Las variantes regionales no se evalúan y el idioma permanece und hasta contar con corpus autorizado y calibración."
]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const safeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);

const validBudget = (value: unknown, maximum: number): value is number =>
  safeInteger(value) && value >= 0 && value <= maximum;

const onlyKeys = (value: Record<string, unknown>, allowed: readonly string[]): boolean =>
  Object.keys(value).every(key => allowed.includes(key));

function failure(
  status: "rejected" | "unavailable",
  code: string,
  message: string,
  offsetUtf16?: number
): LanguageEvidenceSentenceSegmentationFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_EVIDENCE_SENTENCE_SEGMENTATION_SCHEMA_VERSION,
    operation: LANGUAGE_EVIDENCE_SENTENCE_SEGMENTATION_OPERATION,
    status,
    source: null,
    language: UNDETERMINED,
    sentences: Object.freeze([]) as readonly [],
    omissions: Object.freeze([]) as readonly [],
    error: Object.freeze({
      code,
      message,
      ...(offsetUtf16 === undefined ? {} : { offsetUtf16 })
    })
  });
}

function retainEvidenceWithinBudget(
  candidates: readonly LanguageEvidenceCandidate[],
  remainingBudget: number
): EvidenceBudgetResult {
  let remaining = remainingBudget;
  let retained = 0;
  let omitted = 0;

  const next = candidates.map(candidate => {
    const retainCount = Math.min(candidate.evidence.length, remaining);
    const evidence = Object.freeze(candidate.evidence.slice(0, retainCount));
    remaining -= retainCount;
    retained += retainCount;

    const omittedForCandidate = candidate.evidence.length - retainCount;
    omitted += omittedForCandidate;

    if (omittedForCandidate === 0) return candidate;
    return Object.freeze({
      ...candidate,
      omittedDistinctMarkers: candidate.omittedDistinctMarkers + omittedForCandidate,
      evidence
    });
  });

  return Object.freeze({
    candidates: Object.freeze(next),
    retained,
    omitted
  });
}

/**
 * Splits one source block into sentence spans and collects candidate evidence
 * independently for each span. All returned offsets remain absolute UTF-16
 * positions in the original document snapshot.
 */
export function collectLanguageEvidenceBySentence(input: unknown): LanguageEvidenceSentenceSegmentationResult {
  if (!isRecord(input)) {
    return failure("rejected", "invalid-input", "La solicitud debe ser un objeto.");
  }
  if (typeof input.text !== "string") {
    return failure("rejected", "invalid-text", "El texto de origen debe ser una cadena.");
  }
  if (input.limits !== undefined && !isRecord(input.limits)) {
    return failure("rejected", "invalid-limits", "Los límites deben formar un objeto.");
  }

  const limits = isRecord(input.limits) ? input.limits : {};
  const allowedLimitKeys = [
    "maxTextUnits",
    "maxSentences",
    "maxTokens",
    "maxCandidateRecords",
    "maxEvidenceSpans",
    "maxEvidenceSpansPerCandidate"
  ] as const;

  if (!onlyKeys(limits, allowedLimitKeys)) {
    return failure("rejected", "unsupported-limit-option", "La solicitud contiene un límite no reconocido.");
  }

  const maxTextUnits = limits.maxTextUnits ?? DEFAULT_LANGUAGE_EVIDENCE_SENTENCE_TEXT_UNITS;
  const maxSentences = limits.maxSentences ?? DEFAULT_LANGUAGE_EVIDENCE_SENTENCES;
  const maxTokens = limits.maxTokens ?? DEFAULT_LANGUAGE_EVIDENCE_SENTENCE_TOKENS;
  const maxCandidateRecords = limits.maxCandidateRecords ?? DEFAULT_LANGUAGE_EVIDENCE_SENTENCE_CANDIDATE_RECORDS;
  const maxEvidenceSpans = limits.maxEvidenceSpans ?? DEFAULT_LANGUAGE_EVIDENCE_SENTENCE_EVIDENCE_SPANS;
  const maxEvidenceSpansPerCandidate =
    limits.maxEvidenceSpansPerCandidate ?? DEFAULT_LANGUAGE_EVIDENCE_SENTENCE_SPANS_PER_CANDIDATE;

  if (!validBudget(maxTextUnits, MAX_LANGUAGE_EVIDENCE_SENTENCE_TEXT_UNITS) ||
      !validBudget(maxSentences, MAX_LANGUAGE_EVIDENCE_SENTENCES) ||
      !validBudget(maxTokens, MAX_LANGUAGE_EVIDENCE_SENTENCE_TOKENS) ||
      !validBudget(maxCandidateRecords, MAX_LANGUAGE_EVIDENCE_SENTENCE_CANDIDATE_RECORDS) ||
      !validBudget(maxEvidenceSpans, MAX_LANGUAGE_EVIDENCE_SENTENCE_EVIDENCE_SPANS) ||
      !validBudget(maxEvidenceSpansPerCandidate, MAX_LANGUAGE_EVIDENCE_SENTENCE_SPANS_PER_CANDIDATE)) {
    return failure("rejected", "invalid-budget", "Uno o más límites están fuera de los rangos admitidos.");
  }

  const sourceProfile = profileUnicodeScriptAndDirection({
    projectId: input.projectId,
    documentId: input.documentId,
    revision: input.revision,
    blockId: input.blockId,
    startUtf16: input.startUtf16,
    ...(input.documentTextLengthUtf16 === undefined
      ? {}
      : { documentTextLengthUtf16: input.documentTextLengthUtf16 }),
    text: input.text,
    limits: { maxTextUnits }
  });

  if (sourceProfile.status !== "complete") {
    return failure(
      sourceProfile.status === "unavailable" ? "unavailable" : "rejected",
      sourceProfile.error.code,
      sourceProfile.error.message,
      sourceProfile.error.offsetUtf16
    );
  }

  if (typeof Intl.Segmenter !== "function") {
    return failure(
      "unavailable",
      "intl-segmenter-unavailable",
      "El runtime no proporciona Intl.Segmenter."
    );
  }

  let segmenter: Intl.Segmenter;
  let resolvedLocale: string;
  try {
    segmenter = new Intl.Segmenter("und", { granularity: "sentence" });
    resolvedLocale = segmenter.resolvedOptions().locale;
  } catch {
    return failure(
      "unavailable",
      "sentence-segmenter-construction-failed",
      "No se pudo crear Intl.Segmenter para separar oraciones."
    );
  }

  const localeResolution = resolvedLocale.toLowerCase() === "und"
    ? "language-neutral"
    : "runtime-default";

  const text = input.text;
  const absoluteStart = sourceProfile.source.startUtf16;
  const sentences: LanguageEvidenceSentence[] = [];
  let expectedLocalStart = 0;
  let sentenceCount = 0;
  let partialSentenceCount = 0;
  let omittedSentenceCount = 0;
  let analyzedTextUnitsUtf16 = 0;
  let candidateRecordCount = 0;
  let candidateCountBeforeLimit = 0;
  let omittedCandidateRecords = 0;
  let tokensExamined = 0;
  let substringMarkerOccurrences = 0;
  let tokenBudgetReached = false;
  let retainedEvidenceSpans = 0;
  let omittedEvidenceSpans = 0;
  let omissionStartLocal: number | null = null;
  let omissionReason: LanguageEvidenceSentenceOmissionReason = "sentence-budget-exceeded";

  try {
    for (const part of segmenter.segment(text)) {
      if (part.index !== expectedLocalStart || part.segment.length === 0) {
        return failure(
          "unavailable",
          "non-contiguous-sentence-segmentation",
          "El runtime devolvió segmentos de oración vacíos o no contiguos.",
          absoluteStart + expectedLocalStart
        );
      }

      const localStart = part.index;
      const localEnd = localStart + part.segment.length;
      const sentenceIndex = sentenceCount;
      sentenceCount++;

      if (omissionStartLocal === null &&
          (sentenceIndex >= maxSentences || candidateRecordCount >= maxCandidateRecords)) {
        omissionStartLocal = localStart;
        omissionReason = sentenceIndex >= maxSentences
          ? "sentence-budget-exceeded"
          : "candidate-record-budget-exceeded";
      }

      if (omissionStartLocal !== null) {
        omittedSentenceCount++;
        expectedLocalStart = localEnd;
        continue;
      }

      const remainingCandidateRecords = maxCandidateRecords - candidateRecordCount;
      const remainingTokens = maxTokens - tokensExamined;
      const remainingEvidenceSpans = maxEvidenceSpans - retainedEvidenceSpans;
      const maxCandidatesForSentence = Math.min(
        MAX_LANGUAGE_EVIDENCE_CANDIDATES,
        Math.max(1, remainingCandidateRecords)
      );
      const maxEvidenceForSentence = Math.min(
        maxEvidenceSpansPerCandidate,
        remainingEvidenceSpans
      );

      const candidateResult = collectLanguageEvidenceCandidates({
        projectId: sourceProfile.source.projectId,
        documentId: sourceProfile.source.documentId,
        revision: sourceProfile.source.revision,
        blockId: sourceProfile.source.blockId,
        startUtf16: absoluteStart + localStart,
        ...(sourceProfile.source.documentTextLengthUtf16 === undefined
          ? {}
          : { documentTextLengthUtf16: sourceProfile.source.documentTextLengthUtf16 }),
        text: part.segment,
        limits: {
          maxTextUnits,
          maxTokens: remainingTokens,
          maxEvidenceSpansPerCandidate: maxEvidenceForSentence,
          maxCandidates: maxCandidatesForSentence
        }
      });

      if ("error" in candidateResult) {
        return failure(
          candidateResult.status,
          candidateResult.error.code,
          candidateResult.error.message,
          candidateResult.error.offsetUtf16
        );
      }

      const evidenceBudget = retainEvidenceWithinBudget(
        candidateResult.candidates,
        remainingEvidenceSpans
      );
      const sentenceOmittedEvidenceSpans =
        candidateResult.metrics.omittedEvidenceSpans + evidenceBudget.omitted;
      const sentencePartial =
        candidateResult.status === "partial" ||
        evidenceBudget.omitted > 0 ||
        localeResolution === "runtime-default";

      if (sentencePartial) partialSentenceCount++;

      candidateRecordCount += evidenceBudget.candidates.length;
      candidateCountBeforeLimit += candidateResult.metrics.candidateCountBeforeLimit;
      omittedCandidateRecords += candidateResult.metrics.omittedCandidates;
      tokensExamined += candidateResult.metrics.tokensExamined;
      substringMarkerOccurrences += candidateResult.metrics.substringMarkerOccurrences;
      tokenBudgetReached ||= candidateResult.metrics.tokenBudgetReached;
      retainedEvidenceSpans += evidenceBudget.retained;
      omittedEvidenceSpans += sentenceOmittedEvidenceSpans;
      analyzedTextUnitsUtf16 += part.segment.length;

      const sentenceWarnings = [...candidateResult.warnings];
      if (localeResolution === "runtime-default") {
        sentenceWarnings.push(
          "Intl.Segmenter solicitó und, pero el runtime resolvió " + resolvedLocale +
          "; los límites de oración pueden depender del locale predeterminado."
        );
      }
      if (evidenceBudget.omitted > 0) {
        sentenceWarnings.push("Se omitieron referencias de evidencia por el presupuesto global del bloque.");
      }

      sentences.push(Object.freeze({
        index: sentenceIndex,
        startUtf16: absoluteStart + localStart,
        endUtf16: absoluteStart + localEnd,
        text: part.segment,
        status: sentencePartial ? "partial" : "complete",
        writingSystem: candidateResult.writingSystem,
        direction: candidateResult.direction,
        candidates: evidenceBudget.candidates,
        metrics: Object.freeze({
          tokensExamined: candidateResult.metrics.tokensExamined,
          lexicalMarkerOccurrences: candidateResult.metrics.lexicalMarkerOccurrences,
          substringMarkerOccurrences: candidateResult.metrics.substringMarkerOccurrences,
          candidateCountBeforeLimit: candidateResult.metrics.candidateCountBeforeLimit,
          omittedCandidates: candidateResult.metrics.omittedCandidates,
          retainedEvidenceSpans: evidenceBudget.retained,
          omittedEvidenceSpans: sentenceOmittedEvidenceSpans,
          tokenBudgetReached: candidateResult.metrics.tokenBudgetReached
        }),
        warnings: Object.freeze(sentenceWarnings)
      }));

      expectedLocalStart = localEnd;
    }
  } catch {
    return failure(
      "unavailable",
      "sentence-segmentation-runtime-failed",
      "El runtime falló al recorrer las fronteras de oración."
    );
  }

  if (expectedLocalStart !== text.length) {
    return failure(
      "unavailable",
      "incomplete-sentence-segmentation",
      "El segmentador no cubrió todo el texto de origen.",
      absoluteStart + expectedLocalStart
    );
  }

  const omissions: LanguageEvidenceSentenceOmission[] = [];
  const omittedTextUnitsUtf16 = omissionStartLocal === null
    ? 0
    : text.length - omissionStartLocal;

  if (omissionStartLocal !== null) {
    omissions.push(Object.freeze({
      startUtf16: absoluteStart + omissionStartLocal,
      endUtf16: absoluteStart + text.length,
      sentenceCount: omittedSentenceCount,
      textUnitsUtf16: omittedTextUnitsUtf16,
      reason: omissionReason
    }));
  }

  const runtimeDefaultUsed = sentenceCount > 0 && localeResolution === "runtime-default";
  const warnings: string[] = [
    "El idioma permanece und: los candidatos por oración son evidencia preliminar, no una detección."
  ];
  if (runtimeDefaultUsed) {
    warnings.push(
      "Intl.Segmenter solicitó und, pero el runtime resolvió " + resolvedLocale +
      "; se usa el locale predeterminado del runtime y la salida es partial."
    );
  }
  if (omissionReason === "sentence-budget-exceeded" && omissions.length > 0) {
    warnings.push("Se omitieron oraciones al alcanzar el presupuesto de segmentos.");
  }
  if (omissionReason === "candidate-record-budget-exceeded" && omissions.length > 0) {
    warnings.push("Se omitieron oraciones al alcanzar el presupuesto global de candidatos.");
  }
  if (tokenBudgetReached) {
    warnings.push("Se alcanzó el presupuesto global de tokens; las señales léxicas pueden estar incompletas.");
  }
  if (omittedCandidateRecords > 0) {
    warnings.push("Se omitieron candidatos por el límite por oración.");
  }
  if (omittedEvidenceSpans > 0) {
    warnings.push("Se omitieron referencias de evidencia por los límites configurados; los contadores se conservan.");
  }

  const complete = omissions.length === 0 &&
    partialSentenceCount === 0 &&
    omittedCandidateRecords === 0 &&
    omittedEvidenceSpans === 0 &&
    !tokenBudgetReached &&
    analyzedTextUnitsUtf16 === text.length;

  return Object.freeze({
    schemaVersion: LANGUAGE_EVIDENCE_SENTENCE_SEGMENTATION_SCHEMA_VERSION,
    operation: LANGUAGE_EVIDENCE_SENTENCE_SEGMENTATION_OPERATION,
    status: complete ? "complete" : "partial",
    source: Object.freeze({
      projectId: sourceProfile.source.projectId,
      documentId: sourceProfile.source.documentId,
      revision: sourceProfile.source.revision,
      blockId: sourceProfile.source.blockId,
      startUtf16: sourceProfile.source.startUtf16,
      endUtf16: sourceProfile.source.endUtf16,
      textLengthUtf16: sourceProfile.source.textLengthUtf16,
      ...(sourceProfile.source.documentTextLengthUtf16 === undefined
        ? {}
        : { documentTextLengthUtf16: sourceProfile.source.documentTextLengthUtf16 })
    }),
    language: UNDETERMINED,
    granularity: "sentence",
    segmenter: Object.freeze({
      engine: "ECMAScript Intl.Segmenter",
      requestedLocale: "und",
      resolvedLocale,
      localeResolution
    }),
    coverage: Object.freeze({
      sentenceCount,
      processedSentenceCount: sentences.length,
      partialSentenceCount,
      omittedSentenceCount,
      analyzedTextUnitsUtf16,
      omittedTextUnitsUtf16,
      candidateRecordCount,
      candidateCountBeforeLimit,
      omittedCandidateRecords,
      tokensExamined,
      substringMarkerOccurrences,
      tokenBudgetReached,
      retainedEvidenceSpans,
      omittedEvidenceSpans,
      complete
    }),
    sentences: Object.freeze(sentences),
    omissions: Object.freeze(omissions),
    warnings: Object.freeze(warnings),
    limitations: LIMITATIONS
  });
}
