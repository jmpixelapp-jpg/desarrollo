/**
 * LNG-003A.2: conservative selection of a provisional language candidate.
 *
 * This is not a language assignment, locale resolver, or calibrated detector.
 * The official language tag always remains "und" until independent calibration
 * and language/variant acceptance criteria are satisfied.
 */
import { LANGUAGE_CATALOG } from "./language-catalog.js";
import type { CataloguedLanguageCode } from "./language-catalog.js";
import {
  LANGUAGE_EVIDENCE_OPERATION,
  LANGUAGE_EVIDENCE_SCHEMA_VERSION
} from "./language-evidence-candidates.js";

export const LANGUAGE_CANDIDATE_SELECTION_SCHEMA_VERSION = "0.1.0" as const;
export const LANGUAGE_CANDIDATE_SELECTION_OPERATION = "select-provisional-language-candidate" as const;
export const DEFAULT_MIN_LANGUAGE_EVIDENCE_TEXT_UNITS = 48;
export const DEFAULT_MIN_DISTINCT_LANGUAGE_MARKERS = 3;
export const DEFAULT_MIN_LANGUAGE_MARKER_LEAD = 2;

export interface LanguageCandidateSelectionLimits {
  readonly minimumTextUnits?: number;
  readonly minimumDistinctMarkers?: number;
  readonly minimumMarkerLead?: number;
}

export type LanguageCandidateAbstentionReason =
  | "partial-evidence"
  | "insufficient-text"
  | "no-script-compatible-candidates"
  | "insufficient-marker-evidence"
  | "insufficient-separation";

export interface LanguageCandidateSelectionSuccess {
  readonly schemaVersion: typeof LANGUAGE_CANDIDATE_SELECTION_SCHEMA_VERSION;
  readonly operation: typeof LANGUAGE_CANDIDATE_SELECTION_OPERATION;
  readonly status: "candidate" | "abstained";
  readonly source: {
    readonly projectId: string;
    readonly documentId: string;
    readonly revision: number;
    readonly blockId: string;
    readonly startUtf16: number;
    readonly endUtf16: number;
    readonly textLengthUtf16: number;
  };
  /** This field deliberately never changes from undetermined. */
  readonly language: {
    readonly tag: "und";
    readonly status: "undetermined";
    readonly reason: "provisional-candidate-is-not-a-language-assignment";
  };
  readonly provisionalCandidate: {
    readonly baseLanguage: CataloguedLanguageCode;
    readonly nameEs: string;
    readonly distinctMarkerCount: number;
    readonly matchedMarkerOccurrences: number;
    readonly markerLead: number;
    readonly evidenceKinds: readonly string[];
    readonly evidenceSpans: readonly {
      readonly startUtf16: number;
      readonly endUtf16: number;
      readonly text: string;
      readonly normalizedToken: string;
      readonly matchKind: "whole-token" | "substring";
    }[];
    readonly requiresIndependentReview: true;
  } | null;
  readonly abstentionReason: LanguageCandidateAbstentionReason | null;
  readonly thresholds: {
    readonly minimumTextUnits: number;
    readonly minimumDistinctMarkers: number;
    readonly minimumMarkerLead: number;
  };
  readonly variantAnalysis: {
    readonly status: "not-evaluated";
    readonly reason: "variant-detection-and-calibration-not-implemented";
  };
  readonly warnings: readonly string[];
}

export interface LanguageCandidateSelectionFailure {
  readonly schemaVersion: typeof LANGUAGE_CANDIDATE_SELECTION_SCHEMA_VERSION;
  readonly operation: typeof LANGUAGE_CANDIDATE_SELECTION_OPERATION;
  readonly status: "rejected";
  readonly source: null;
  readonly language: {
    readonly tag: "und";
    readonly status: "undetermined";
    readonly reason: "provisional-candidate-is-not-a-language-assignment";
  };
  readonly provisionalCandidate: null;
  readonly error: {
    readonly code:
      | "invalid-input"
      | "invalid-evidence-result"
      | "invalid-limits"
      | "invalid-candidate"
      | "duplicate-candidate";
    readonly message: string;
  };
}

export type LanguageCandidateSelectionResult =
  | LanguageCandidateSelectionSuccess
  | LanguageCandidateSelectionFailure;

const CATALOGUED_CODES = new Set<string>(LANGUAGE_CATALOG.map((entry) => entry.tag));
const SCRIPT_CODES = new Set<string>(LANGUAGE_CATALOG.flatMap((entry) => entry.scripts));
const EVIDENCE_KINDS = new Set(["script-compatibility", "lexical-marker", "substring-marker"]);
const WRITING_SYSTEM_STATUSES = new Set(["single-script", "mixed-script", "unclassified", "no-letters"]);
const OFFICIAL_LANGUAGE = Object.freeze({
  tag: "und" as const,
  status: "undetermined" as const,
  reason: "provisional-candidate-is-not-a-language-assignment" as const
});
const VARIANT_NOT_EVALUATED = Object.freeze({
  status: "not-evaluated" as const,
  reason: "variant-detection-and-calibration-not-implemented" as const
});

type RecordValue = Record<string, unknown>;
const isRecord = (value: unknown): value is RecordValue =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isSafeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

type ValidWritingSystem = RecordValue & {
  readonly status: "single-script" | "mixed-script" | "unclassified" | "no-letters";
  readonly scripts: readonly {
    readonly code: string;
    readonly count: number;
    readonly direction: "ltr" | "rtl";
  }[];
  readonly unclassifiedLetterCount: number;
  readonly letterCount: number;
};

function isValidWritingSystem(value: unknown): value is ValidWritingSystem {
  if (!isRecord(value) ||
      typeof value.status !== "string" ||
      !WRITING_SYSTEM_STATUSES.has(value.status) ||
      !Array.isArray(value.scripts) ||
      !isSafeInteger(value.unclassifiedLetterCount) || value.unclassifiedLetterCount < 0 ||
      !isSafeInteger(value.letterCount) || value.letterCount < 0) return false;

  const seen = new Set<string>();
  let classifiedLetterCount = 0;
  for (const item of value.scripts) {
    if (!isRecord(item) ||
        typeof item.code !== "string" || !SCRIPT_CODES.has(item.code) ||
        !isSafeInteger(item.count) || item.count < 1 ||
        (item.direction !== "ltr" && item.direction !== "rtl") ||
        seen.has(item.code)) return false;
    seen.add(item.code);
    classifiedLetterCount += item.count;
    if (!Number.isSafeInteger(classifiedLetterCount)) return false;
  }

  if (classifiedLetterCount + value.unclassifiedLetterCount !== value.letterCount) return false;
  const scriptKinds = value.scripts.length + (value.unclassifiedLetterCount > 0 ? 1 : 0);
  const expectedStatus =
    value.letterCount === 0 ? "no-letters" :
    scriptKinds === 0 ? "unclassified" :
    scriptKinds === 1 && value.unclassifiedLetterCount === 0 ? "single-script" :
    scriptKinds === 1 ? "unclassified" : "mixed-script";
  return value.status === expectedStatus;
}

function reject(
  code: LanguageCandidateSelectionFailure["error"]["code"],
  message: string
): LanguageCandidateSelectionFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_CANDIDATE_SELECTION_SCHEMA_VERSION,
    operation: LANGUAGE_CANDIDATE_SELECTION_OPERATION,
    status: "rejected",
    source: null,
    language: OFFICIAL_LANGUAGE,
    provisionalCandidate: null,
    error: Object.freeze({ code, message })
  });
}

function validLimits(value: unknown): LanguageCandidateSelectionLimits | null {
  if (value === undefined) return {};
  if (!isRecord(value)) return null;
  const limits: Record<string, unknown> = value;
  const output: {
    minimumTextUnits?: number;
    minimumDistinctMarkers?: number;
    minimumMarkerLead?: number;
  } = {};
  const fields = [
    ["minimumTextUnits", DEFAULT_MIN_LANGUAGE_EVIDENCE_TEXT_UNITS, 256 * 1024],
    ["minimumDistinctMarkers", DEFAULT_MIN_DISTINCT_LANGUAGE_MARKERS, 32],
    ["minimumMarkerLead", DEFAULT_MIN_LANGUAGE_MARKER_LEAD, 32]
  ] as const;
  for (const [key, fallback, maximum] of fields) {
    const candidate = limits[key] ?? fallback;
    if (!isSafeInteger(candidate) || candidate < 0 || candidate > maximum) return null;
    output[key] = candidate;
  }
  return output;
}

interface ValidCandidate {
  readonly baseLanguage: CataloguedLanguageCode;
  readonly nameEs: string;
  readonly scriptCompatible: boolean;
  readonly distinctMarkerCount: number;
  readonly matchedMarkerOccurrences: number;
  readonly omittedDistinctMarkers: number;
  readonly observedScripts: readonly string[];
  readonly evidenceKinds: readonly ("script-compatibility" | "lexical-marker" | "substring-marker")[];
  readonly evidence: readonly {
    readonly startUtf16: number;
    readonly endUtf16: number;
    readonly text: string;
    readonly normalizedToken: string;
    readonly matchKind: "whole-token" | "substring";
  }[];
}

function parseCandidate(
  value: unknown,
  source: RecordValue
): ValidCandidate | null {
  if (!isRecord(value) ||
      typeof value.baseLanguage !== "string" ||
      !CATALOGUED_CODES.has(value.baseLanguage) ||
      !isNonEmptyString(value.nameEs) ||
      typeof value.scriptCompatible !== "boolean" ||
      !isSafeInteger(value.distinctMarkerCount) || value.distinctMarkerCount < 0 ||
      !isSafeInteger(value.matchedMarkerOccurrences) ||
      value.matchedMarkerOccurrences < value.distinctMarkerCount ||
      !isSafeInteger(value.omittedDistinctMarkers) || value.omittedDistinctMarkers < 0 ||
      !Array.isArray(value.observedScripts) ||
      !value.observedScripts.every((script) => typeof script === "string" && SCRIPT_CODES.has(script)) ||
      new Set(value.observedScripts).size !== value.observedScripts.length ||
      !Array.isArray(value.evidenceKinds) ||
      !value.evidenceKinds.every((item) => typeof item === "string" && EVIDENCE_KINDS.has(item)) ||
      new Set(value.evidenceKinds).size !== value.evidenceKinds.length ||
      !Array.isArray(value.evidence)) return null;

  const evidence = [];
  for (const span of value.evidence) {
    if (!isRecord(span) ||
        !isSafeInteger(span.startUtf16) ||
        !isSafeInteger(span.endUtf16) ||
        !isNonEmptyString(span.text) ||
        !isNonEmptyString(span.normalizedToken) ||
        (span.matchKind !== "whole-token" && span.matchKind !== "substring") ||
        span.endUtf16 <= span.startUtf16 ||
        span.endUtf16 - span.startUtf16 !== span.text.length ||
        span.startUtf16 < (source.startUtf16 as number) ||
        span.endUtf16 > (source.endUtf16 as number)) return null;
    evidence.push(Object.freeze({
      startUtf16: span.startUtf16,
      endUtf16: span.endUtf16,
      text: span.text,
      normalizedToken: span.normalizedToken,
      matchKind: span.matchKind
    }));
  }

  if (value.distinctMarkerCount !== evidence.length + value.omittedDistinctMarkers) return null;

  return Object.freeze({
    baseLanguage: value.baseLanguage as CataloguedLanguageCode,
    nameEs: value.nameEs,
    scriptCompatible: value.scriptCompatible,
    distinctMarkerCount: value.distinctMarkerCount,
    matchedMarkerOccurrences: value.matchedMarkerOccurrences,
    omittedDistinctMarkers: value.omittedDistinctMarkers,
    observedScripts: Object.freeze([...value.observedScripts]),
    evidenceKinds: Object.freeze([...value.evidenceKinds]) as ValidCandidate["evidenceKinds"],
    evidence: Object.freeze(evidence)
  });
}

/**
 * Selects a reviewable candidate from LNG-003A evidence.
 *
 * A leading candidate is only a search hint. This operation never changes
 * the source language tag from "und", never infers a regional variant and
 * abstains on partial evidence, short input, weak signals or a close tie.
 */
export function selectProvisionalLanguageCandidate(input: unknown): LanguageCandidateSelectionResult {
  if (!isRecord(input)) return reject("invalid-input", "La solicitud debe ser un objeto.");
  if (input.limits !== undefined && !isRecord(input.limits)) {
    return reject("invalid-limits", "Los límites deben ser un objeto.");
  }
  const limits = validLimits(input.limits);
  if (!limits) return reject("invalid-limits", "Uno o más umbrales están fuera de los rangos admitidos.");

  const evidenceResult = input.evidenceResult;
  if (!isRecord(evidenceResult) ||
      evidenceResult.schemaVersion !== LANGUAGE_EVIDENCE_SCHEMA_VERSION ||
      evidenceResult.operation !== LANGUAGE_EVIDENCE_OPERATION ||
      (evidenceResult.status !== "complete" && evidenceResult.status !== "partial") ||
      !isRecord(evidenceResult.source) ||
      !isRecord(evidenceResult.language) ||
      evidenceResult.language.tag !== "und" ||
      evidenceResult.language.status !== "undetermined" ||
      !isRecord(evidenceResult.metrics) ||
      !isRecord(evidenceResult.writingSystem) ||
      !Array.isArray(evidenceResult.candidates)) {
    return reject("invalid-evidence-result", "Se requiere una salida LNG-003A válida y no asignada.");
  }

  const source = evidenceResult.source;
  if (!isNonEmptyString(source.projectId) ||
      !isNonEmptyString(source.documentId) ||
      !isSafeInteger(source.revision) || source.revision < 0 ||
      !isNonEmptyString(source.blockId) ||
      !isSafeInteger(source.startUtf16) || source.startUtf16 < 0 ||
      !isSafeInteger(source.endUtf16) ||
      !isSafeInteger(source.textLengthUtf16) ||
      source.endUtf16 <= source.startUtf16 ||
      source.endUtf16 - source.startUtf16 !== source.textLengthUtf16 ||
      !isValidWritingSystem(evidenceResult.writingSystem) ||
      !isSafeInteger(evidenceResult.metrics.tokensExamined) || evidenceResult.metrics.tokensExamined < 0 ||
      !isSafeInteger(evidenceResult.metrics.lexicalMarkerOccurrences) || evidenceResult.metrics.lexicalMarkerOccurrences < 0 ||
      !isSafeInteger(evidenceResult.metrics.substringMarkerOccurrences) || evidenceResult.metrics.substringMarkerOccurrences < 0 ||
      !isSafeInteger(evidenceResult.metrics.candidateCountBeforeLimit) || evidenceResult.metrics.candidateCountBeforeLimit < 0 ||
      !isSafeInteger(evidenceResult.metrics.omittedCandidates) || evidenceResult.metrics.omittedCandidates < 0 ||
      !isSafeInteger(evidenceResult.metrics.omittedEvidenceSpans) || evidenceResult.metrics.omittedEvidenceSpans < 0 ||
      typeof evidenceResult.metrics.tokenBudgetReached !== "boolean") {
    return reject("invalid-evidence-result", "La identidad, los rangos o las métricas de evidencia son inválidos.");
  }

  const candidates: ValidCandidate[] = [];
  const seenLanguages = new Set<string>();
  for (const raw of evidenceResult.candidates) {
    const candidate = parseCandidate(raw, source);
    if (!candidate) return reject("invalid-candidate", "Un candidato o uno de sus spans no cumple el contrato.");
    if (seenLanguages.has(candidate.baseLanguage)) {
      return reject("duplicate-candidate", "La salida contiene más de un candidato para el mismo idioma.");
    }
    seenLanguages.add(candidate.baseLanguage);
    const catalogEntry = LANGUAGE_CATALOG.find((entry) => entry.tag === candidate.baseLanguage)!;
    if (candidate.nameEs !== catalogEntry.nameEs) {
      return reject("invalid-candidate", "El nombre del candidato no coincide con el catálogo del proyecto.");
    }
    const observedScriptCodes = evidenceResult.writingSystem.scripts.map(
      (item) => (item as RecordValue).code as string
    );
    const expectedObservedScripts = catalogEntry.scripts.filter((script) =>
      observedScriptCodes.includes(script)
    );
    const expectedScriptCompatibility = observedScriptCodes.length > 0 &&
      evidenceResult.writingSystem.unclassifiedLetterCount === 0 &&
      observedScriptCodes.every((script) => catalogEntry.scripts.includes(script as typeof catalogEntry.scripts[number]));
    if (candidate.observedScripts.length !== expectedObservedScripts.length ||
        candidate.observedScripts.some((script, index) => script !== expectedObservedScripts[index]) ||
        candidate.scriptCompatible !== expectedScriptCompatibility) {
      return reject("invalid-candidate", "La compatibilidad de escritura del candidato no coincide con la evidencia Unicode.");
    }
    candidates.push(candidate);
  }

  const expectedOmittedCandidates =
    (evidenceResult.metrics.candidateCountBeforeLimit as number) - candidates.length;
  const expectedOmittedEvidenceSpans = candidates.reduce(
    (total, candidate) => total + candidate.omittedDistinctMarkers,
    0
  );
  if (expectedOmittedCandidates < 0 ||
      evidenceResult.metrics.omittedCandidates !== expectedOmittedCandidates ||
      evidenceResult.metrics.omittedEvidenceSpans !== expectedOmittedEvidenceSpans) {
    return reject("invalid-evidence-result", "Los contadores de omisiones no corresponden con la lista de candidatos.");
  }

  const sourceSummary = Object.freeze({
    projectId: source.projectId,
    documentId: source.documentId,
    revision: source.revision,
    blockId: source.blockId,
    startUtf16: source.startUtf16,
    endUtf16: source.endUtf16,
    textLengthUtf16: source.textLengthUtf16
  });
  const thresholds = Object.freeze({
    minimumTextUnits: limits.minimumTextUnits ?? DEFAULT_MIN_LANGUAGE_EVIDENCE_TEXT_UNITS,
    minimumDistinctMarkers: limits.minimumDistinctMarkers ?? DEFAULT_MIN_DISTINCT_LANGUAGE_MARKERS,
    minimumMarkerLead: limits.minimumMarkerLead ?? DEFAULT_MIN_LANGUAGE_MARKER_LEAD
  });

  let abstentionReason: LanguageCandidateAbstentionReason | null = null;
  if (evidenceResult.status !== "complete" ||
      evidenceResult.metrics.tokenBudgetReached ||
      evidenceResult.metrics.omittedCandidates > 0 ||
      evidenceResult.metrics.omittedEvidenceSpans > 0 ||
      candidates.some((candidate) => candidate.omittedDistinctMarkers > 0)) {
    abstentionReason = "partial-evidence";
  } else if (source.textLengthUtf16 < thresholds.minimumTextUnits ||
      evidenceResult.writingSystem.letterCount < thresholds.minimumDistinctMarkers * 2) {
    abstentionReason = "insufficient-text";
  }

  const scriptCompatible = candidates
    .filter((candidate) => candidate.scriptCompatible)
    .sort((left, right) =>
      right.distinctMarkerCount - left.distinctMarkerCount ||
      right.matchedMarkerOccurrences - left.matchedMarkerOccurrences ||
      (left.baseLanguage < right.baseLanguage ? -1 : left.baseLanguage > right.baseLanguage ? 1 : 0)
    );

  if (!abstentionReason) {
    if (scriptCompatible.length === 0) {
      abstentionReason = "no-script-compatible-candidates";
    } else if (scriptCompatible[0]!.distinctMarkerCount < thresholds.minimumDistinctMarkers) {
      abstentionReason = "insufficient-marker-evidence";
    } else {
      const runnerUp = scriptCompatible[1];
      const markerLead = scriptCompatible[0]!.distinctMarkerCount -
        (runnerUp?.distinctMarkerCount ?? 0);
      if (markerLead < thresholds.minimumMarkerLead) {
        abstentionReason = "insufficient-separation";
      }
    }
  }

  const top = scriptCompatible[0];
  const runnerUp = scriptCompatible[1];
  const markerLead = top
    ? top.distinctMarkerCount - (runnerUp?.distinctMarkerCount ?? 0)
    : 0;
  const selected = !abstentionReason && top ? Object.freeze({
    baseLanguage: top.baseLanguage,
    nameEs: top.nameEs,
    distinctMarkerCount: top.distinctMarkerCount,
    matchedMarkerOccurrences: top.matchedMarkerOccurrences,
    markerLead,
    evidenceKinds: top.evidenceKinds,
    evidenceSpans: top.evidence,
    requiresIndependentReview: true as const
  }) : null;

  const warnings = [
    "La sugerencia es una pista de búsqueda, no una asignación de idioma ni una probabilidad.",
    "El campo language.tag permanece und; no se infiere variante regional ni idioma de citas o nombres propios.",
    "Los umbrales son conservadores pero aún no están calibrados con corpus representativos ni revisión humana."
  ];
  if (abstentionReason) warnings.push("La operación se abstuvo: " + abstentionReason + ".");

  return Object.freeze({
    schemaVersion: LANGUAGE_CANDIDATE_SELECTION_SCHEMA_VERSION,
    operation: LANGUAGE_CANDIDATE_SELECTION_OPERATION,
    status: selected ? "candidate" : "abstained",
    source: sourceSummary,
    language: OFFICIAL_LANGUAGE,
    provisionalCandidate: selected,
    abstentionReason,
    thresholds,
    variantAnalysis: VARIANT_NOT_EVALUATED,
    warnings: Object.freeze(warnings)
  });
}
