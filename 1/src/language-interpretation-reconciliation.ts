/**
 * Cross-layer interpretation ledger for RUNTIME-30.
 *
 * This module does not infer language facts. It reconciles the exact-span
 * outputs of the morphology, syntax, morphosyntax, contextual-meaning,
 * semantic-role and pragmatics engines, preserving ambiguity and conflict.
 */
import { resolveLanguageTag } from "./language-catalog.js";
import { foldUnicodeCase } from "./unicode-case-fold.js";
import { isUnicodeLetterMarkNumberCodePoint } from "./unicode-text-properties.js";
import type { LanguageMorphologyResult } from "./language-morphology.js";
import type { LanguageSyntaxCandidate, LanguageSyntaxSentenceResult } from "./language-syntax.js";
import type { LanguageMorphosyntaxRelationsResult } from "./language-morphosyntax-relations.js";
import type { LanguageSemanticContextResult } from "./language-semantic-context.js";
import type { LanguageSemanticRelationsResult } from "./language-semantic-relations.js";
import type { LanguagePragmaticsResult } from "./language-pragmatics.js";

export const LANGUAGE_INTERPRETATION_RECONCILIATION_SCHEMA_VERSION = "1.3.0" as const;
export const LANGUAGE_INTERPRETATION_RECONCILIATION_ENGINE_VERSION = "0.7.0" as const;
export const MAX_LANGUAGE_INTERPRETATION_CONTEXT_UNITS = 65_536;

type DimensionStatus = "complete" | "partial" | "unavailable";

type PreparedMorphologyAnalysis = {
  readonly lemma: string;
  readonly upos: string;
  readonly featureBundle: string;
  readonly features: Readonly<Record<string, readonly string[]>>;
  readonly entryIds: readonly string[];
  readonly resourceIds: readonly string[];
};

type PreparedMorphologySourceToken = {
  readonly status: "analyzed" | "ambiguous" | "unmatched";
  readonly candidateUpos: readonly string[];
  readonly analyses: readonly PreparedMorphologyAnalysis[];
};

type PreparedMorphologySourceMap = ReadonlyMap<string, PreparedMorphologySourceToken>;
type SemanticArgumentMorphologyStatus =
  | "confirmed" | "ambiguous" | "conflict" | "unmatched" | "not-supplied";

const NO_SPACE_BOUNDARY_LANGUAGES = new Set(["zh", "ja", "th"]);

function sourcePreviousScalar(text: string, offset: number): string {
  if (offset <= 0) return "";
  let start = offset - 1;
  const last = text.charCodeAt(start);
  if (last >= 0xdc00 && last <= 0xdfff && start > 0) {
    const previous = text.charCodeAt(start - 1);
    if (previous >= 0xd800 && previous <= 0xdbff) start--;
  }
  return text.slice(start, offset);
}

function sourceNextScalar(text: string, offset: number): string {
  if (offset >= text.length) return "";
  const point = text.codePointAt(offset);
  if (point === undefined) return "";
  return text.slice(offset, offset + (point > 0xffff ? 2 : 1));
}

function isLetterMarkNumberSequence(value: string): boolean {
  if (value.length === 0) return false;
  for (const scalar of value) {
    const point = scalar.codePointAt(0);
    if (point === undefined || !isUnicodeLetterMarkNumberCodePoint(point)) return false;
  }
  return true;
}

function hasReviewedCueBoundaries(
  text: string,
  startUtf16: number,
  endUtf16: number,
  baseLanguage: string
): boolean {
  if (NO_SPACE_BOUNDARY_LANGUAGES.has(baseLanguage)) return true;
  return !isLetterMarkNumberSequence(sourcePreviousScalar(text, startUtf16)) &&
    !isLetterMarkNumberSequence(sourceNextScalar(text, endUtf16));
}

interface ExpectedScoredCueOutcome {
  readonly decision: "none" | "ambiguous" | "resolved";
  readonly selected: Readonly<Record<string, unknown>> | null;
}

/** Recomputes the deterministic outcome from cited evidence and the published thresholds. */
function deriveScoredCueOutcome(
  candidateValues: readonly unknown[],
  selectedField: "senseId" | "entryId"
): ExpectedScoredCueOutcome | null {
  if (candidateValues.length === 0 || candidateValues.length > 100_000) return null;
  const candidates: Record<string, unknown>[] = [];
  const entryIds = new Set<string>();
  for (const value of candidateValues) {
    if (!isRecord(value) || typeof value.entryId !== "string" || value.entryId.length === 0 ||
        entryIds.has(value.entryId) || typeof value[selectedField] !== "string" ||
        (value[selectedField] as string).length === 0 ||
        typeof value.score !== "number" || !Number.isFinite(value.score) ||
        !safeInteger(value.positiveCueHits) || value.positiveCueHits < 0 || value.positiveCueHits > 24 ||
        !safeInteger(value.counterCueHits) || value.counterCueHits < 0 || value.counterCueHits > 24 ||
        !safeInteger(value.minimumEvidenceHits) || value.minimumEvidenceHits < 1 || value.minimumEvidenceHits > 4 ||
        !safeInteger(value.minimumScoreMargin) || value.minimumScoreMargin < 1 || value.minimumScoreMargin > 8 ||
        value.score !== value.positiveCueHits - value.counterCueHits) return null;
    entryIds.add(value.entryId);
    candidates.push(value);
  }
  candidates.sort((left, right) =>
    (right.score as number) - (left.score as number) ||
    (right.positiveCueHits as number) - (left.positiveCueHits as number) ||
    ((left.entryId as string) < (right.entryId as string) ? -1 :
      (left.entryId as string) > (right.entryId as string) ? 1 : 0)
  );
  const eligible = candidates.filter(candidate =>
    (candidate.positiveCueHits as number) >= (candidate.minimumEvidenceHits as number) &&
    (candidate.score as number) > 0
  );
  if (eligible.length === 0) return Object.freeze({ decision: "none", selected: null });
  const top = eligible[0]!;
  const tied = eligible.filter(candidate =>
    candidate.score === top.score && candidate.positiveCueHits === top.positiveCueHits
  );
  const runnerUp = candidates.find(candidate => candidate.entryId !== top.entryId);
  const requiredMargin = Math.max(
    top.minimumScoreMargin as number,
    (runnerUp?.minimumScoreMargin as number | undefined) ?? (top.minimumScoreMargin as number)
  );
  const scoreMargin = runnerUp === undefined
    ? Number.POSITIVE_INFINITY
    : (top.score as number) - (runnerUp.score as number);
  if (tied.length > 1 || scoreMargin < requiredMargin) {
    return Object.freeze({ decision: "ambiguous", selected: null });
  }
  return Object.freeze({ decision: "resolved", selected: top });
}
type SourceRange = {
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly textLengthUtf16: number;
};

export interface LanguageInterpretationReconciliationInput {
  readonly languageTag: string;
  readonly sentence: LanguageSyntaxSentenceResult;
  /** Optional original paragraph/block window used by contextual and pragmatic evidence. */
  readonly contextText?: string;
  readonly contextStartUtf16?: number;
  readonly morphology?: LanguageMorphologyResult;
  readonly grammaticalRelations?: LanguageMorphosyntaxRelationsResult;
  readonly contextualMeaning?: LanguageSemanticContextResult;
  readonly semanticRoles?: LanguageSemanticRelationsResult;
  readonly pragmatics?: LanguagePragmaticsResult;
}

export type LanguageInterpretationFindingCode =
  | "syntax-template-unmatched"
  | "syntax-annotation-ambiguous"
  | "syntax-token-analysis-ambiguous"
  | "morphology-result-not-supplied"
  | "morphology-resource-unavailable"
  | "morphology-syntax-token-gap"
  | "grammatical-relations-not-supplied"
  | "grammatical-relations-unavailable"
  | "grammatical-relations-conflict"
  | "grammatical-relations-ambiguous"
  | "grammatical-relations-unverified"
  | "grammatical-syntax-annotation-mismatch"
  | "grammatical-morphology-evidence-mismatch"
  | "grammatical-feature-conflict"
  | "grammatical-feature-ambiguous"
  | "grammatical-feature-unverified"
  | "semantic-role-ambiguous"
  | "semantic-role-unverified"
  | "semantic-role-syntax-annotation-mismatch"
  | "semantic-role-morphology-evidence-mismatch"
  | "semantic-role-decision-inconsistent"
  | "contextual-meaning-not-supplied"
  | "contextual-meaning-unavailable"
  | "contextual-sense-ambiguous"
  | "contextual-sense-abstained"
  | "semantic-roles-not-supplied"
  | "semantic-frames-unavailable"
  | "semantic-role-conflict"
  | "pragmatics-not-supplied"
  | "pragmatics-resource-unavailable"
  | "pragmatic-pattern-ambiguous"
  | "pragmatic-pattern-candidate-only";

export interface LanguageInterpretationFinding {
  readonly code: LanguageInterpretationFindingCode;
  readonly layer: "syntax" | "morphology" | "grammatical-relations" |
    "contextual-meaning" | "semantic-roles" | "pragmatics";
  readonly severity: "notice" | "warning" | "conflict";
  readonly sourceSpan?: {
    readonly startUtf16: number;
    readonly endUtf16: number;
  };
}

export interface LanguageInterpretationEvidenceReference {
  readonly layer: "morphology" | "syntax" | "contextual-meaning" |
    "semantic-roles" | "pragmatics";
  readonly resourceId: string;
  readonly resourceSha256: string;
  readonly sourceReference: string;
  readonly reviewEvidenceReference?: string;
  readonly reviewerReferences?: readonly string[];
  readonly reviewedAt?: string;
  readonly sourceType?: "project-original" | "licensed-external";
  readonly license?: string;
  readonly licenseUrl?: string;
  readonly rightsEvidenceReference?: string;
}

export interface LanguageInterpretationSenseDecision {
  readonly surfaceForm: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly decision: "resolved" | "ambiguous" | "abstained";
  readonly selectedSenseId: string | null;
  readonly candidateSenseIds: readonly string[];
  readonly candidateLabels: readonly string[];
}

export interface LanguageInterpretationSemanticRoleDecision {
  readonly frameId: string;
  readonly frameLabel: string;
  readonly predicateLemma: string;
  readonly dependencyRelation: string;
  readonly semanticRole: string;
  readonly predicateSpan: { readonly startUtf16: number; readonly endUtf16: number };
  readonly argumentSpan: { readonly startUtf16: number; readonly endUtf16: number };
  readonly argumentText: string;
  /** Morphology certainty is independent from syntax-supported semantic-role mapping. */
  readonly morphologyStatus: SemanticArgumentMorphologyStatus;
  readonly evidenceStatus: string;
  readonly supported: boolean;
}

export interface LanguageInterpretationPragmaticDecision {
  readonly expression: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly decision: "recognized" | "ambiguous" | "candidate";
  readonly interpretationStatus: "figurative" | "pragmatic" | "undetermined";
  readonly selectedEntryId: string | null;
  readonly interpretation: string | null;
  readonly literalInterpretation: string | null;
  readonly culturalNote: string | null;
  readonly register: string | null;
  readonly candidateEntryIds: readonly string[];
}

export interface LanguageInterpretationReconciliationSuccess {
  readonly schemaVersion: typeof LANGUAGE_INTERPRETATION_RECONCILIATION_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_INTERPRETATION_RECONCILIATION_ENGINE_VERSION;
  readonly operation: "reconcile-language-interpretation-evidence";
  readonly status: "complete" | "partial";
  readonly language: {
    readonly tag: string;
    readonly baseLanguage: string;
    readonly resolution: "exact-variant";
  };
  readonly sentence: {
    readonly index: number;
    readonly startUtf16: number;
    readonly endUtf16: number;
    readonly text: string;
    readonly syntaxStatus: "analyzed" | "ambiguous" | "unmatched";
  };
  readonly coverage: {
    readonly morphology: {
      readonly status: DimensionStatus;
      readonly syntaxTokenCount: number;
      readonly alignedTokenCount: number;
      readonly missingSyntaxTokenCount: number;
      readonly ambiguousTokenCount: number;
      readonly unmatchedTokenCount: number;
    };
    readonly syntax: {
      readonly status: DimensionStatus;
      readonly candidateCount: number;
      readonly tokenCount: number;
      readonly dependencyCount: number;
      readonly clauseCount: number;
      /** Token spans with multiple reviewed lemma/UPOS readings across syntax candidates. */
      readonly ambiguousTokenAnalysisCount: number;
    };
    readonly grammaticalRelations: {
      readonly status: DimensionStatus;
      readonly dependencyCount: number;
      readonly consistentCount: number;
      readonly ambiguousCount: number;
      readonly conflictCount: number;
      readonly unverifiedCount: number;
      readonly featureConflictCount: number;
      readonly featureAmbiguousCount: number;
      readonly featureUnverifiedCount: number;
    };
    readonly contextualMeaning: {
      readonly status: DimensionStatus;
      readonly occurrenceCount: number;
      readonly resolvedCount: number;
      readonly ambiguousCount: number;
      readonly abstainedCount: number;
    };
    readonly semanticRoles: {
      readonly status: DimensionStatus;
      readonly frameCount: number;
      readonly roleCount: number;
      /** A role mapping may be syntax-supported while morphology has a different evidence state. */
      readonly supportedRoleCount: number;
      readonly ambiguousCount: number;
      readonly unverifiedCount: number;
      readonly conflictCount: number;
      readonly morphologyConfirmedCount: number;
      readonly morphologyAmbiguousCount: number;
      readonly morphologyConflictCount: number;
      readonly morphologyUnmatchedCount: number;
      readonly morphologyNotSuppliedCount: number;
    };
    readonly pragmatics: {
      readonly status: DimensionStatus;
      readonly occurrenceCount: number;
      readonly recognizedCount: number;
      readonly ambiguousCount: number;
      readonly candidateOnlyCount: number;
    };
    readonly allDimensionsComplete: boolean;
  };
  readonly senseDecisions: readonly LanguageInterpretationSenseDecision[];
  readonly semanticRoleDecisions: readonly LanguageInterpretationSemanticRoleDecision[];
  readonly pragmaticDecisions: readonly LanguageInterpretationPragmaticDecision[];
  readonly findings: readonly LanguageInterpretationFinding[];
  readonly evidence: readonly LanguageInterpretationEvidenceReference[];
  readonly warnings: readonly string[];
  readonly limitations: readonly string[];
}

export interface LanguageInterpretationReconciliationFailure {
  readonly schemaVersion: typeof LANGUAGE_INTERPRETATION_RECONCILIATION_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_INTERPRETATION_RECONCILIATION_ENGINE_VERSION;
  readonly operation: "reconcile-language-interpretation-evidence";
  readonly status: "rejected";
  readonly language: null;
  readonly sentence: null;
  readonly error: { readonly code: string; readonly message: string };
}

export type LanguageInterpretationReconciliationResult =
  | LanguageInterpretationReconciliationSuccess
  | LanguageInterpretationReconciliationFailure;

const LIMITATIONS = Object.freeze([
  "Este informe reconcilia evidencia de motores separados; no es un parser abierto ni un modelo semántico general.",
  "Una salida complete describe la cobertura de las capas suministradas para esta oración, no la aceptación lingüística del idioma ni la comprensión completa del documento.",
  "Las decisiones dependen de paquetes propios revisados y de sus anotaciones; no se inventan sentidos, dependencias, roles, intenciones ni equivalencias culturales.",
  "Los textos literarios externos autorizados pueden servir como entradas técnicas no anotadas, pero no se convierten en gold ni en datos derivados.",
  "La aceptación lingüística requiere revisión humana independiente por idioma y variante, adjudicación y evidencia de competencia autenticada."
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function onlyKeys(value: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(value).every(key => allowed.includes(key));
}

function safeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value);
}

function rejected(code: string, message: string): LanguageInterpretationReconciliationFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_INTERPRETATION_RECONCILIATION_SCHEMA_VERSION,
    engineVersion: LANGUAGE_INTERPRETATION_RECONCILIATION_ENGINE_VERSION,
    operation: "reconcile-language-interpretation-evidence",
    status: "rejected",
    language: null,
    sentence: null,
    error: Object.freeze({ code, message })
  });
}

function validateLayerMetadata(
  layer: unknown,
  languageTag: string,
  sentence: LanguageSyntaxSentenceResult,
  spanMode: "exact" | "covers"
): string | null {
  if (!isRecord(layer) || !isRecord(layer.language) || layer.language.tag !== languageTag ||
      !isRecord(layer.source)) return "layer-locale-or-source-mismatch";
  const source = layer.source;
  if (!safeInteger(source.startUtf16) || !safeInteger(source.endUtf16) ||
      !safeInteger(source.textLengthUtf16) || source.startUtf16 < 0 ||
      source.endUtf16 < source.startUtf16 ||
      source.endUtf16 - source.startUtf16 !== source.textLengthUtf16) {
    return "layer-source-range-invalid";
  }
  if (spanMode === "exact" &&
      (source.startUtf16 !== sentence.startUtf16 || source.endUtf16 !== sentence.endUtf16 ||
       source.textLengthUtf16 !== sentence.text.length)) return "layer-sentence-span-mismatch";
  if (spanMode === "covers" &&
      (source.startUtf16 > sentence.startUtf16 || source.endUtf16 < sentence.endUtf16)) {
    return "layer-does-not-cover-sentence";
  }
  return null;
}

function validateLayerContextWindow(
  layer: unknown,
  sentence: LanguageSyntaxSentenceResult,
  contextText: string | undefined,
  contextStartUtf16: number | undefined
): string | null {
  if (!isRecord(layer) || layer.contextWindow === undefined) return null;
  const window = layer.contextWindow;
  if (!isRecord(window) || !safeInteger(window.startUtf16) ||
      !safeInteger(window.endUtf16) || !safeInteger(window.textLengthUtf16) ||
      window.startUtf16 < 0 || window.endUtf16 < window.startUtf16 ||
      window.endUtf16 - window.startUtf16 !== window.textLengthUtf16 ||
      !["target-sentence", "provided-context-window"].includes(String(window.scope))) {
    return "context-window-metadata-invalid";
  }
  if (window.scope === "target-sentence") {
    const sentenceOnlyWindow = window.startUtf16 === sentence.startUtf16 &&
      window.endUtf16 === sentence.endUtf16 &&
      window.textLengthUtf16 === sentence.text.length;
    if (!sentenceOnlyWindow) return "context-window-sentence-span-mismatch";
    if (contextText !== undefined &&
        (contextStartUtf16 !== sentence.startUtf16 || contextText !== sentence.text)) {
      return "context-window-source-mismatch";
    }
    return null;
  }
  if (contextText === undefined || contextStartUtf16 === undefined) {
    return "context-window-source-not-supplied";
  }
  if (window.startUtf16 !== contextStartUtf16 ||
      window.endUtf16 !== contextStartUtf16 + contextText.length ||
      window.textLengthUtf16 !== contextText.length) {
    return "context-window-source-mismatch";
  }
  const sentenceOffset = sentence.startUtf16 - contextStartUtf16;
  if (sentenceOffset < 0 || sentenceOffset + sentence.text.length > contextText.length ||
      contextText.slice(sentenceOffset, sentenceOffset + sentence.text.length) !== sentence.text) {
    return "context-window-does-not-contain-exact-sentence";
  }
  return null;
}

function validateCandidateCueEvidence(
  candidate: unknown,
  occurrenceStartUtf16: number,
  occurrenceEndUtf16: number,
  sentence: LanguageSyntaxSentenceResult,
  contextText: string | undefined,
  contextStartUtf16: number | undefined,
  baseLanguage: string
): boolean {
  if (!isRecord(candidate) || !Array.isArray(candidate.positiveEvidence) ||
      !Array.isArray(candidate.counterEvidence) ||
      !safeInteger(candidate.positiveCueHits) || candidate.positiveCueHits < 0 ||
      candidate.positiveCueHits > 24 || !safeInteger(candidate.counterCueHits) ||
      candidate.counterCueHits < 0 || candidate.counterCueHits > 24 ||
      !safeInteger(candidate.minimumEvidenceHits) || candidate.minimumEvidenceHits < 1 ||
      candidate.minimumEvidenceHits > 4 || !safeInteger(candidate.minimumScoreMargin) ||
      candidate.minimumScoreMargin < 1 || candidate.minimumScoreMargin > 8 ||
      (candidate.maxCueDistanceUtf16 !== undefined &&
        (!safeInteger(candidate.maxCueDistanceUtf16) || candidate.maxCueDistanceUtf16 < 1 ||
         candidate.maxCueDistanceUtf16 > 4096)) ||
      typeof candidate.score !== "number" || !Number.isFinite(candidate.score) ||
      candidate.positiveCueHits !== candidate.positiveEvidence.length ||
      candidate.counterCueHits !== candidate.counterEvidence.length ||
      candidate.score !== candidate.positiveCueHits - candidate.counterCueHits) {
    return false;
  }
  const sourceText = contextText ?? sentence.text;
  const sourceStart = contextText === undefined ? sentence.startUtf16 : contextStartUtf16;
  if (sourceStart === undefined) return false;
  const sourceEnd = sourceStart + sourceText.length;
  const foldMode = baseLanguage === "tr" ? "turkic" : "default";
  const seenEvidence = new Set<string>();
  for (const evidence of [...candidate.positiveEvidence, ...candidate.counterEvidence]) {
    if (!isRecord(evidence) || typeof evidence.cue !== "string" || evidence.cue.length === 0 ||
        !safeInteger(evidence.startUtf16) || !safeInteger(evidence.endUtf16) ||
        evidence.startUtf16 < sourceStart || evidence.endUtf16 > sourceEnd ||
        evidence.endUtf16 <= evidence.startUtf16 ||
        (evidence.startUtf16 < occurrenceEndUtf16 && evidence.endUtf16 > occurrenceStartUtf16)) {
      return false;
    }
    const localStart = evidence.startUtf16 - sourceStart;
    const localEnd = evidence.endUtf16 - sourceStart;
    const observed = sourceText.slice(localStart, localEnd);
    if (foldUnicodeCase(observed, foldMode) !== foldUnicodeCase(evidence.cue, foldMode) ||
        !hasReviewedCueBoundaries(sourceText, localStart, localEnd, baseLanguage)) {
      return false;
    }
    const maxCueDistance = candidate.maxCueDistanceUtf16;
    if (maxCueDistance !== undefined) {
      const distance = evidence.endUtf16 <= occurrenceStartUtf16
        ? occurrenceStartUtf16 - evidence.endUtf16
        : evidence.startUtf16 >= occurrenceEndUtf16
          ? evidence.startUtf16 - occurrenceEndUtf16
          : 0;
      if (distance > maxCueDistance) return false;
    }
    const key = evidence.startUtf16 + ":" + evidence.endUtf16;
    if (seenEvidence.has(key)) return false;
    seenEvidence.add(key);
  }
  return true;
}

type ReconciledSyntaxToken = {
  readonly id: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
  readonly upos: string;
};

function uniqueSyntaxTokens(sentence: LanguageSyntaxSentenceResult):
  | {
      readonly tokens: readonly ReconciledSyntaxToken[];
      readonly ambiguousAnalysisSpans: readonly {
        readonly startUtf16: number;
        readonly endUtf16: number;
      }[];
      readonly error: null;
    }
  | {
      readonly tokens: readonly [];
      readonly ambiguousAnalysisSpans: readonly [];
      readonly error: string;
    } {
  const tokens = new Map<string, {
    id: number;
    startUtf16: number;
    endUtf16: number;
    text: string;
    upos: string;
    readings: Map<string, { readonly lemma: string; readonly upos: string }>;
  }>();
  const candidateEntryIds = new Set<string>();

  for (const candidate of sentence.candidates) {
    if (!isRecord(candidate) || typeof candidate.entryId !== "string" ||
        candidate.entryId.length === 0 || candidateEntryIds.has(candidate.entryId) ||
        !Array.isArray(candidate.tokens) || !Array.isArray(candidate.dependencies)) {
      return {
        tokens: Object.freeze([]),
        ambiguousAnalysisSpans: Object.freeze([]),
        error: "syntax-candidate-structure-invalid"
      };
    }
    candidateEntryIds.add(candidate.entryId);
    const candidateIds = new Set<number>();

    for (const token of candidate.tokens) {
      if (!isRecord(token) || !safeInteger(token.id) || token.id < 1 ||
          !safeInteger(token.startUtf16) || !safeInteger(token.endUtf16) ||
          token.startUtf16 < sentence.startUtf16 || token.endUtf16 > sentence.endUtf16 ||
          token.endUtf16 <= token.startUtf16 || typeof token.text !== "string" ||
          token.text.length === 0 || token.endUtf16 - token.startUtf16 !== token.text.length ||
          sentence.text.slice(token.startUtf16 - sentence.startUtf16,
            token.endUtf16 - sentence.startUtf16) !== token.text ||
          typeof token.lemma !== "string" || token.lemma.length === 0 || token.lemma.length > 512 ||
          typeof token.upos !== "string" || token.upos.length === 0 || token.upos.length > 32 ||
          candidateIds.has(token.id)) {
        return {
          tokens: Object.freeze([]),
          ambiguousAnalysisSpans: Object.freeze([]),
          error: "syntax-token-source-span-invalid"
        };
      }
      candidateIds.add(token.id);
      const key = token.startUtf16 + ":" + token.endUtf16 + ":" + token.text;
      const readingKey = token.lemma + "\u0000" + token.upos;
      const previous = tokens.get(key);
      if (previous === undefined) {
        tokens.set(key, {
          id: token.id,
          startUtf16: token.startUtf16,
          endUtf16: token.endUtf16,
          text: token.text,
          upos: token.upos,
          readings: new Map([[readingKey, Object.freeze({ lemma: token.lemma, upos: token.upos })]])
        });
      } else {
        previous.readings.set(readingKey, Object.freeze({ lemma: token.lemma, upos: token.upos }));
      }
    }

    for (const dependency of candidate.dependencies) {
      if (!isRecord(dependency) || !safeInteger(dependency.dependentId) ||
          !candidateIds.has(dependency.dependentId) || !safeInteger(dependency.headId) ||
          dependency.headId < 0 ||
          (dependency.headId !== 0 && !candidateIds.has(dependency.headId)) ||
          dependency.headId === dependency.dependentId ||
          typeof dependency.relation !== "string" || dependency.relation.length === 0 ||
          dependency.relation.length > 64) {
        return {
          tokens: Object.freeze([]),
          ambiguousAnalysisSpans: Object.freeze([]),
          error: "syntax-dependency-reference-invalid"
        };
      }
    }
  }

  const ordered = [...tokens.values()].sort((a, b) =>
    a.startUtf16 - b.startUtf16 || a.endUtf16 - b.endUtf16
  );
  const ambiguousAnalysisSpans = ordered
    .filter(token => token.readings.size > 1)
    .map(token => Object.freeze({
      startUtf16: token.startUtf16,
      endUtf16: token.endUtf16
    }));
  return {
    tokens: Object.freeze(ordered.map(({ readings: _readings, ...token }) =>
      Object.freeze(token)
    )),
    ambiguousAnalysisSpans: Object.freeze(ambiguousAnalysisSpans),
    error: null
  };
}

function morphologyEndpointMatchesSource(
  tokenEvidence: unknown,
  morphologyBySpan: PreparedMorphologySourceMap
): boolean {
  if (!isRecord(tokenEvidence) || !safeInteger(tokenEvidence.startUtf16) ||
      !safeInteger(tokenEvidence.endUtf16) || typeof tokenEvidence.surfaceForm !== "string" ||
      !Array.isArray(tokenEvidence.morphologyCandidateUpos) ||
      !Array.isArray(tokenEvidence.morphologyAnalyses)) return false;
  const key = tokenEvidence.startUtf16 + ":" + tokenEvidence.endUtf16 + ":" + tokenEvidence.surfaceForm;
  const expected = morphologyBySpan.get(key);
  const expectedStatus = expected?.status ?? "missing";
  const expectedUpos = expected?.candidateUpos ?? [];
  const expectedAnalyses = expected?.analyses ?? [];
  if (tokenEvidence.morphologyTokenStatus !== expectedStatus ||
      JSON.stringify(tokenEvidence.morphologyCandidateUpos) !== JSON.stringify(expectedUpos)) return false;
  const actualAnalyses = tokenEvidence.morphologyAnalyses;
  if (actualAnalyses.length !== expectedAnalyses.length) return false;
  for (let index = 0; index < expectedAnalyses.length; index++) {
    const actual = actualAnalyses[index];
    const expectedAnalysis = expectedAnalyses[index];
    if (!isRecord(actual) || actual.upos !== expectedAnalysis?.upos || !isRecord(actual.features)) return false;
    const actualFeatures: Record<string, string[]> = {};
    for (const [name, values] of Object.entries(actual.features).sort(([a], [b]) => a.localeCompare(b))) {
      if (!Array.isArray(values) || !values.every(value => typeof value === "string")) return false;
      actualFeatures[name] = [...values].sort();
    }
    const expectedFeatures = Object.fromEntries(
      Object.entries(expectedAnalysis?.features ?? {}).map(([name, values]) => [name, [...values].sort()])
    );
    if (JSON.stringify(actualFeatures) !== JSON.stringify(expectedFeatures)) return false;
  }
  return true;
}

function semanticArgumentMorphologyEvidenceMatchesSource(
  argument: unknown,
  expectedArgumentUpos: unknown,
  morphologyAvailable: boolean,
  morphologyBySpan: PreparedMorphologySourceMap
): {
  readonly matches: boolean;
  readonly status: SemanticArgumentMorphologyStatus;
  readonly relationStatus: "syntax-supported" | "morphology-confirmed" |
    "morphology-ambiguous" | "morphology-conflict" | "morphology-unmatched";
} {
  if (!isRecord(argument) || !safeInteger(argument.startUtf16) ||
      !safeInteger(argument.endUtf16) || argument.endUtf16 <= argument.startUtf16 ||
      typeof argument.text !== "string" || typeof argument.upos !== "string" ||
      !Array.isArray(expectedArgumentUpos) ||
      !expectedArgumentUpos.every(value => typeof value === "string" && value.length > 0) ||
      !Array.isArray(argument.morphologyAnalyses)) {
    return { matches: false, status: "not-supplied", relationStatus: "syntax-supported" };
  }

  const key = argument.startUtf16 + ":" + argument.endUtf16 + ":" + argument.text;
  const source = morphologyBySpan.get(key);
  const expectedAnalyses = source?.analyses ?? [];
  let expectedStatus: SemanticArgumentMorphologyStatus;
  let expectedRelationStatus:
    | "syntax-supported" | "morphology-confirmed" | "morphology-ambiguous"
    | "morphology-conflict" | "morphology-unmatched";
  if (!morphologyAvailable) {
    expectedStatus = "not-supplied";
    expectedRelationStatus = "syntax-supported";
  } else if (source === undefined || source.status === "unmatched") {
    expectedStatus = "unmatched";
    expectedRelationStatus = "morphology-unmatched";
  } else {
    const compatible = expectedAnalyses.filter(item =>
      item.upos === argument.upos && expectedArgumentUpos.includes(item.upos)
    );
    if (compatible.length === 0) {
      expectedStatus = source.status === "ambiguous" ? "ambiguous" : "conflict";
      expectedRelationStatus = "morphology-conflict";
    } else if (source.status === "ambiguous" || compatible.length < expectedAnalyses.length) {
      expectedStatus = "ambiguous";
      expectedRelationStatus = "morphology-ambiguous";
    } else {
      expectedStatus = "confirmed";
      expectedRelationStatus = "morphology-confirmed";
    }
  }

  if (argument.morphologyStatus !== expectedStatus ||
      argument.morphologyAnalyses.length !== expectedAnalyses.length) {
    return { matches: false, status: expectedStatus, relationStatus: expectedRelationStatus };
  }

  for (let index = 0; index < expectedAnalyses.length; index++) {
    const actual = argument.morphologyAnalyses[index];
    const expected = expectedAnalyses[index];
    if (!isRecord(actual) || actual.lemma !== expected?.lemma ||
        actual.upos !== expected?.upos || actual.featureBundle !== expected?.featureBundle ||
        !isRecord(actual.features) || !Array.isArray(actual.entryIds) ||
        !Array.isArray(actual.resourceIds) ||
        !actual.entryIds.every(value => typeof value === "string") ||
        !actual.resourceIds.every(value => typeof value === "string")) {
      return { matches: false, status: expectedStatus, relationStatus: expectedRelationStatus };
    }
    const actualFeatures: Record<string, string[]> = {};
    for (const [name, values] of Object.entries(actual.features).sort(([a], [b]) => a.localeCompare(b))) {
      if (!Array.isArray(values) || !values.every(value => typeof value === "string")) {
        return { matches: false, status: expectedStatus, relationStatus: expectedRelationStatus };
      }
      actualFeatures[name] = [...values].sort();
    }
    const expectedFeatures = Object.fromEntries(
      Object.entries(expected?.features ?? {}).map(([name, values]) => [name, [...values].sort()])
    );
    const actualEntryIds = [...actual.entryIds].sort();
    const expectedEntryIds = [...(expected?.entryIds ?? [])].sort();
    const actualResourceIds = [...actual.resourceIds].sort();
    const expectedResourceIds = [...(expected?.resourceIds ?? [])].sort();
    if (JSON.stringify(actualFeatures) !== JSON.stringify(expectedFeatures) ||
        JSON.stringify(actualEntryIds) !== JSON.stringify(expectedEntryIds) ||
        JSON.stringify(actualResourceIds) !== JSON.stringify(expectedResourceIds)) {
      return { matches: false, status: expectedStatus, relationStatus: expectedRelationStatus };
    }
  }
  return { matches: true, status: expectedStatus, relationStatus: expectedRelationStatus };
}

function expectedSemanticRelationDecision(
  relation: {
    readonly dependencyRelation: string;
    readonly predicate: { readonly tokenId: number };
    readonly argument: { readonly tokenId: number; readonly upos: string };
    readonly expectedArgumentUpos: readonly string[];
  },
  frameRelations: readonly {
    readonly dependencyRelation: string;
    readonly predicate: { readonly tokenId: number };
    readonly argument: { readonly tokenId: number };
  }[],
  morphologyRelationStatus:
    | "syntax-supported" | "morphology-confirmed" | "morphology-ambiguous"
    | "morphology-conflict" | "morphology-unmatched"
): { readonly status: string; readonly supported: boolean } {
  const sameDependencyMappings = frameRelations.filter(item =>
    item.dependencyRelation === relation.dependencyRelation &&
    item.predicate.tokenId === relation.predicate.tokenId &&
    item.argument.tokenId === relation.argument.tokenId
  );
  const mappingAmbiguous = sameDependencyMappings.length > 1;
  const syntaxCompatible = relation.expectedArgumentUpos.includes(relation.argument.upos);
  const status = mappingAmbiguous ? "mapping-ambiguous" :
    !syntaxCompatible ? "syntax-conflict" : morphologyRelationStatus;
  return Object.freeze({
    status,
    supported: !mappingAmbiguous && [
      "syntax-supported", "morphology-confirmed", "morphology-ambiguous", "morphology-unmatched"
    ].includes(status)
  });
}

function pushFinding(
  findings: LanguageInterpretationFinding[],
  code: LanguageInterpretationFindingCode,
  layer: LanguageInterpretationFinding["layer"],
  severity: LanguageInterpretationFinding["severity"],
  startUtf16?: number,
  endUtf16?: number
): void {
  findings.push(Object.freeze({
    code,
    layer,
    severity,
    ...(startUtf16 === undefined || endUtf16 === undefined ? {} : {
      sourceSpan: Object.freeze({ startUtf16, endUtf16 })
    })
  }));
}

function reconcileLanguageInterpretationEvidenceUnchecked(
  input: unknown
): LanguageInterpretationReconciliationResult {
  if (!isRecord(input) || !onlyKeys(input, [
    "languageTag", "sentence", "contextText", "contextStartUtf16", "morphology", "grammaticalRelations",
    "contextualMeaning", "semanticRoles", "pragmatics"
  ]) || typeof input.languageTag !== "string" || !isRecord(input.sentence)) {
    return rejected("invalid-interpretation-input",
      "Se requiere un tag exacto, una oración sintáctica y resultados tipados de las capas disponibles.");
  }

  const locale = resolveLanguageTag(input.languageTag);
  if (locale.status !== "catalogued") {
    return rejected("unsupported-interpretation-locale", "El idioma o variante no está catalogado.");
  }

  const sentence = input.sentence as unknown as LanguageSyntaxSentenceResult;
  if (!safeInteger(sentence.index) || !safeInteger(sentence.startUtf16) ||
      !safeInteger(sentence.endUtf16) || sentence.startUtf16 < 0 ||
      sentence.endUtf16 < sentence.startUtf16 || typeof sentence.text !== "string" ||
      sentence.endUtf16 - sentence.startUtf16 !== sentence.text.length ||
      !["analyzed", "ambiguous", "unmatched"].includes(sentence.status) ||
      !Array.isArray(sentence.candidates)) {
    return rejected("invalid-syntax-sentence", "Los offsets o el estado de la oración sintáctica son inválidos.");
  }
  if ((sentence.status === "unmatched" && sentence.candidates.length !== 0) ||
      (sentence.status !== "unmatched" && sentence.candidates.length === 0)) {
    return rejected("syntax-status-candidate-mismatch",
      "El estado unmatched exige cero candidatos y los demás estados exigen al menos uno.");
  }

  const contextText = input.contextText as string | undefined;
  const contextStartUtf16 = input.contextStartUtf16 as number | undefined;
  if ((contextText === undefined) !== (contextStartUtf16 === undefined) ||
      (contextText !== undefined &&
        (typeof contextText !== "string" || contextText.length > MAX_LANGUAGE_INTERPRETATION_CONTEXT_UNITS ||
         !safeInteger(contextStartUtf16) || contextStartUtf16 < 0))) {
    return rejected("invalid-interpretation-context-window",
      "La ventana contextual debe incluir texto y offset UTF-16 válidos dentro del límite.");
  }
  if (contextText !== undefined) {
    const sentenceOffset = sentence.startUtf16 - contextStartUtf16!;
    if (sentenceOffset < 0 || sentenceOffset + sentence.text.length > contextText.length ||
        contextText.slice(sentenceOffset, sentenceOffset + sentence.text.length) !== sentence.text) {
      return rejected("interpretation-context-sentence-mismatch",
        "La ventana contextual no contiene exactamente la oración que se está conciliando.");
    }
  }

  const syntaxTokenResult = uniqueSyntaxTokens(sentence);
  if (syntaxTokenResult.error !== null) {
    return rejected(syntaxTokenResult.error, "La anotación sintáctica contiene tokens o dependencias inválidos.");
  }
  const syntaxTokens = syntaxTokenResult.tokens;
  const ambiguousSyntaxTokenSpans = syntaxTokenResult.ambiguousAnalysisSpans;

  const morphology = input.morphology as LanguageMorphologyResult | undefined;
  const grammaticalRelations = input.grammaticalRelations as LanguageMorphosyntaxRelationsResult | undefined;
  const contextualMeaning = input.contextualMeaning as LanguageSemanticContextResult | undefined;
  const semanticRoles = input.semanticRoles as LanguageSemanticRelationsResult | undefined;
  const pragmatics = input.pragmatics as LanguagePragmaticsResult | undefined;

  const findings: LanguageInterpretationFinding[] = [];
  const evidence: LanguageInterpretationEvidenceReference[] = [];
  const evidenceKeys = new Set<string>();
  const addEvidence = (layer: LanguageInterpretationEvidenceReference["layer"], raw: unknown): void => {
    if (!isRecord(raw) || typeof raw.resourceId !== "string" ||
        typeof raw.resourceSha256 !== "string" || typeof raw.sourceReference !== "string") return;
    const key = [layer, raw.resourceId, raw.resourceSha256].join(":");
    if (evidenceKeys.has(key)) return;
    evidenceKeys.add(key);
    const reviewerReferences = Array.isArray(raw.reviewerReferences)
      ? raw.reviewerReferences.filter((item): item is string => typeof item === "string")
      : [];
    evidence.push(Object.freeze({
      layer,
      resourceId: raw.resourceId,
      resourceSha256: raw.resourceSha256,
      sourceReference: raw.sourceReference,
      ...(typeof raw.reviewEvidenceReference === "string"
        ? { reviewEvidenceReference: raw.reviewEvidenceReference } : {}),
      ...(reviewerReferences.length > 0 ? {
        reviewerReferences: Object.freeze(reviewerReferences)
      } : {}),
      ...(typeof raw.reviewedAt === "string" ? { reviewedAt: raw.reviewedAt } : {}),
      ...(raw.sourceType === "project-original" || raw.sourceType === "licensed-external"
        ? { sourceType: raw.sourceType } : {}),
      ...(typeof raw.license === "string" ? { license: raw.license } : {}),
      ...(typeof raw.licenseUrl === "string" ? { licenseUrl: raw.licenseUrl } : {}),
      ...(typeof raw.rightsEvidenceReference === "string"
        ? { rightsEvidenceReference: raw.rightsEvidenceReference } : {})
    }));
  };

  let morphologyStatus: DimensionStatus = "unavailable";
  let alignedTokenCount = 0;
  let missingSyntaxTokenCount = syntaxTokens.length;
  let ambiguousTokenCount = 0;
  let unmatchedTokenCount = 0;
  const morphologyBySpan = new Map<string, PreparedMorphologySourceToken>();
  const morphologyAvailableForSemanticRoles =
    morphology !== undefined && (morphology.status === "complete" || morphology.status === "partial");

  if (morphology === undefined) {
    pushFinding(findings, "morphology-result-not-supplied", "morphology", "notice");
  } else if (morphology.status === "rejected") {
    return rejected("morphology-result-rejected", "La capa morfológica rechazó la oración.");
  } else {
    const metadataError = validateLayerMetadata(morphology, locale.canonicalTag, sentence, "covers");
    if (metadataError !== null) return rejected("morphology-" + metadataError,
      "La morfología no pertenece al mismo idioma o no cubre exactamente el fragmento.");
    morphologyStatus = morphology.status === "unavailable" ? "unavailable" : morphology.status;
    if (morphology.status === "unavailable") {
      pushFinding(findings, "morphology-resource-unavailable", "morphology", "notice");
    } else {
      if (!Array.isArray(morphology.tokens)) {
        return rejected("morphology-token-list-invalid",
          "La morfología debe proporcionar una lista explícita de tokens.");
      }
      for (const token of morphology.tokens) {
        if (!isRecord(token) || !safeInteger(token.startUtf16) || !safeInteger(token.endUtf16) ||
            typeof token.surfaceForm !== "string" || token.surfaceForm.length === 0 ||
            (token.status !== "analyzed" && token.status !== "ambiguous" &&
              token.status !== "unmatched") ||
            !Array.isArray(token.candidates) ||
            token.endUtf16 <= token.startUtf16 ||
            token.endUtf16 - token.startUtf16 !== token.surfaceForm.length ||
            token.startUtf16 < morphology.source.startUtf16 ||
            token.endUtf16 > morphology.source.endUtf16 ||
            (token.status === "unmatched" && token.candidates.length !== 0) ||
            (token.status !== "unmatched" && token.candidates.length === 0)) {
          return rejected("morphology-token-source-span-invalid",
            "Un token morfológico tiene estado, candidatos u offsets inválidos.");
        }
        const overlaps = token.startUtf16 < sentence.endUtf16 && token.endUtf16 > sentence.startUtf16;
        if (!overlaps) continue;
        if (token.startUtf16 < sentence.startUtf16 || token.endUtf16 > sentence.endUtf16 ||
            sentence.text.slice(token.startUtf16 - sentence.startUtf16,
              token.endUtf16 - sentence.startUtf16) !== token.surfaceForm) {
          return rejected("morphology-token-source-span-invalid",
            "Un token morfológico cruza el límite de oración o no coincide con el texto fuente.");
        }
        const morphologySpanKey =
          token.startUtf16 + ":" + token.endUtf16 + ":" + token.surfaceForm;
        if (morphologyBySpan.has(morphologySpanKey)) {
          return rejected("duplicate-morphology-token-source-span",
            "La morfología repitió un tramo de token; las lecturas alternativas deben agruparse en un solo token.");
        }
        if (token.candidates.some(candidate =>
          !isRecord(candidate) || typeof candidate.upos !== "string" || candidate.upos.length === 0 ||
          !isRecord(candidate.features) || Object.entries(candidate.features).some(([name, values]) =>
            !/^[A-Z][A-Za-z0-9]*$/u.test(name) || !Array.isArray(values) ||
            values.length === 0 || !values.every(value => typeof value === "string" && value.length > 0)
          )
        )) {
          return rejected("morphology-candidate-features-invalid",
            "Una lectura morfológica contiene UPOS o rasgos FEATS inválidos.");
        }
        const preparedAnalyses = Object.freeze(token.candidates.map(candidate => {
          const features: Record<string, readonly string[]> = {};
          for (const [name, values] of Object.entries(candidate.features).sort(([a], [b]) => a.localeCompare(b))) {
            features[name] = Object.freeze([...new Set(values as string[])].sort());
          }
          return Object.freeze({
            lemma: candidate.lemma,
            upos: candidate.upos as string,
            featureBundle: candidate.featureBundle,
            features: Object.freeze(features),
            entryIds: Object.freeze([...candidate.entryIds]),
            resourceIds: Object.freeze([...candidate.resourceIds])
          });
        }));
        morphologyBySpan.set(morphologySpanKey, {
          status: token.status,
          candidateUpos: Object.freeze(preparedAnalyses.map(item => item.upos)),
          analyses: preparedAnalyses
        });
        for (const candidate of token.candidates) {
          for (const resourceId of candidate.resourceIds) {
            for (const provenance of candidate.provenance) {
              addEvidence("morphology", {
                resourceId,
                resourceSha256: provenance.resourceSha256,
                sourceReference: provenance.sourceReference,
                sourceType: provenance.sourceType,
                license: provenance.license,
                licenseUrl: provenance.licenseUrl,
                rightsEvidenceReference: provenance.rightsEvidenceReference
              });
            }
          }
          for (const derivation of candidate.derivations ?? []) {
            addEvidence("morphology", {
              resourceId: derivation.ruleResourceId,
              resourceSha256: derivation.ruleResourceSha256,
              sourceReference: derivation.sourceReference,
              reviewEvidenceReference: derivation.reviewEvidenceReference,
              reviewerReferences: derivation.reviewerReferences,
              reviewedAt: derivation.reviewedAt
            });
          }
        }
      }
      for (const token of syntaxTokens) {
        const match = morphologyBySpan.get(token.startUtf16 + ":" + token.endUtf16 + ":" + token.text);
        if (match === undefined) {
          missingSyntaxTokenCount += 0;
          continue;
        }
        alignedTokenCount += 1;
        if (match.status === "ambiguous") ambiguousTokenCount += 1;
        if (match.status === "unmatched") unmatchedTokenCount += 1;
      }
      missingSyntaxTokenCount = Math.max(0, syntaxTokens.length - alignedTokenCount);
      if (missingSyntaxTokenCount > 0) {
        pushFinding(findings, "morphology-syntax-token-gap", "morphology", "warning");
      }
      morphologyStatus = morphology.status === "complete" &&
        missingSyntaxTokenCount === 0 && ambiguousTokenCount === 0 && unmatchedTokenCount === 0
        ? "complete"
        : "partial";
    }
  }

  const syntaxCandidateAmbiguity = sentence.status === "ambiguous" ||
    sentence.candidates.length > 1;
  let syntaxStatus: DimensionStatus =
    sentence.status === "analyzed" && sentence.candidates.length === 1 &&
      ambiguousSyntaxTokenSpans.length === 0
      ? "complete"
      : "partial";
  if (sentence.status === "unmatched") {
    pushFinding(findings, "syntax-template-unmatched", "syntax", "warning");
  } else if (syntaxCandidateAmbiguity) {
    // Do not trust a caller-supplied "analyzed" status when multiple candidates are present.
    pushFinding(findings, "syntax-annotation-ambiguous", "syntax", "warning");
  }
  for (const span of ambiguousSyntaxTokenSpans) {
    pushFinding(findings, "syntax-token-analysis-ambiguous", "syntax", "warning",
      span.startUtf16, span.endUtf16);
  }
  for (const candidate of sentence.candidates) {
    addEvidence("syntax", {
      resourceId: candidate.resourceId,
      resourceSha256: candidate.provenance.resourceSha256,
      sourceReference: candidate.provenance.sourceReference,
      reviewEvidenceReference: candidate.provenance.reviewEvidenceReference,
      reviewerReferences: candidate.provenance.reviewerReferences,
      reviewedAt: candidate.provenance.reviewedAt
    });
  }
  const syntaxDependencyCount = sentence.candidates.reduce(
    (total, candidate) => total + candidate.dependencies.length, 0
  );
  const syntaxClauseCount = sentence.candidates.reduce(
    (total, candidate) => total + candidate.clauses.length, 0
  );

  let grammaticalStatus: DimensionStatus = "unavailable";
  let grammaticalDependencyCount = 0;
  let grammaticalConsistentCount = 0;
  let grammaticalAmbiguousCount = 0;
  let grammaticalConflictCount = 0;
  let grammaticalUnverifiedCount = 0;
  let featureConflictCount = 0;
  let featureAmbiguousCount = 0;
  let featureUnverifiedCount = 0;

  if (grammaticalRelations === undefined) {
    pushFinding(findings, "grammatical-relations-not-supplied", "grammatical-relations", "notice");
  } else if (grammaticalRelations.status === "rejected") {
    return rejected("grammatical-relations-result-rejected", "La reconciliación gramatical rechazó la oración.");
  } else {
    const metadataError = validateLayerMetadata(
      grammaticalRelations, locale.canonicalTag, sentence, "exact"
    );
    if (metadataError !== null) return rejected("grammatical-relations-" + metadataError,
      "Las relaciones gramaticales no pertenecen al mismo idioma y fragmento exacto.");
    grammaticalStatus = grammaticalRelations.status === "unavailable"
      ? "unavailable" : grammaticalRelations.status;
    if (grammaticalRelations.status === "unavailable") {
      pushFinding(findings, "grammatical-relations-unavailable", "grammatical-relations", "notice");
    } else {
      for (const candidate of grammaticalRelations.candidates) {
        grammaticalDependencyCount += candidate.relations.length;
        const syntaxCandidate = sentence.candidates.find(item =>
          item.entryId === candidate.syntaxEntryId
        );
        if (syntaxCandidate === undefined) {
          if (candidate.relations.length === 0) grammaticalConflictCount += 1;
          pushFinding(findings, "grammatical-syntax-annotation-mismatch",
            "grammatical-relations", "conflict");
        }
        for (const relation of candidate.relations) {
          const dependentToken = syntaxCandidate?.tokens.find((token: LanguageSyntaxCandidate["tokens"][number]) =>
            token.id === relation.dependent.tokenId
          );
          const headToken = relation.dependency.headId === 0
            ? undefined
            : syntaxCandidate?.tokens.find((token: LanguageSyntaxCandidate["tokens"][number]) => token.id === relation.dependency.headId);
          const headMatches = relation.dependency.headId === 0
            ? "kind" in relation.head && relation.head.kind === "root"
            : headToken !== undefined && !("kind" in relation.head) &&
              relation.head.tokenId === headToken.id &&
              relation.head.startUtf16 === headToken.startUtf16 &&
              relation.head.endUtf16 === headToken.endUtf16 &&
              relation.head.surfaceForm === headToken.text &&
              relation.head.syntaxUpos === headToken.upos;
          const dependencyMatches = syntaxCandidate !== undefined &&
            syntaxCandidate.dependencies.some((dependency: LanguageSyntaxCandidate["dependencies"][number]) =>
              dependency.dependentId === relation.dependency.dependentId &&
              dependency.headId === relation.dependency.headId &&
              dependency.relation === relation.dependency.relation
            ) &&
            dependentToken !== undefined &&
            relation.dependency.dependentId === dependentToken.id &&
            relation.dependent.startUtf16 === dependentToken.startUtf16 &&
            relation.dependent.endUtf16 === dependentToken.endUtf16 &&
            relation.dependent.surfaceForm === dependentToken.text &&
            relation.dependent.syntaxUpos === dependentToken.upos &&
            headMatches;
          const morphologyEvidenceMatches = dependencyMatches &&
            morphologyEndpointMatchesSource(relation.dependent, morphologyBySpan) &&
            ("kind" in relation.head || morphologyEndpointMatchesSource(relation.head, morphologyBySpan));
          if (!dependencyMatches) {
            grammaticalConflictCount += 1;
            pushFinding(findings, "grammatical-syntax-annotation-mismatch",
              "grammatical-relations", "conflict",
              relation.dependent.startUtf16, relation.dependent.endUtf16);
          } else if (!morphologyEvidenceMatches) {
            grammaticalConflictCount += 1;
            pushFinding(findings, "grammatical-morphology-evidence-mismatch",
              "grammatical-relations", "conflict",
              relation.dependent.startUtf16, relation.dependent.endUtf16);
          } else if (relation.status === "consistent") grammaticalConsistentCount += 1;
          else if (relation.status === "ambiguous") grammaticalAmbiguousCount += 1;
          else if (relation.status === "conflict") grammaticalConflictCount += 1;
          else grammaticalUnverifiedCount += 1;
          featureConflictCount += relation.featureCompatibilityChecks
            .filter(check => check.status === "conflict").length;
          featureAmbiguousCount += relation.featureCompatibilityChecks
            .filter(check => check.status === "ambiguous").length;
          featureUnverifiedCount += relation.featureCompatibilityChecks
            .filter(check => check.status === "unverified").length;
        }
        if (candidate.clauseEvidence !== null) {
          addEvidence("syntax", {
            resourceId: candidate.syntaxEntryId,
            resourceSha256: candidate.clauseEvidence.provenance.resourceSha256,
            sourceReference: candidate.clauseEvidence.provenance.sourceReference,
            reviewEvidenceReference: candidate.clauseEvidence.provenance.reviewEvidenceReference,
            reviewerReferences: candidate.clauseEvidence.provenance.reviewerReferences,
            reviewedAt: candidate.clauseEvidence.provenance.reviewedAt
          });
        }
      }
      if (grammaticalConflictCount > 0) {
        pushFinding(findings, "grammatical-relations-conflict", "grammatical-relations", "conflict");
      }
      if (grammaticalAmbiguousCount > 0) {
        pushFinding(findings, "grammatical-relations-ambiguous", "grammatical-relations", "warning");
      }
      if (grammaticalUnverifiedCount > 0) {
        pushFinding(findings, "grammatical-relations-unverified", "grammatical-relations", "notice");
      }
      if (featureConflictCount > 0) {
        pushFinding(findings, "grammatical-feature-conflict", "grammatical-relations", "conflict");
      }
      if (featureAmbiguousCount > 0) {
        pushFinding(findings, "grammatical-feature-ambiguous", "grammatical-relations", "warning");
      }
      if (featureUnverifiedCount > 0) {
        pushFinding(findings, "grammatical-feature-unverified", "grammatical-relations", "notice");
      }
      if (grammaticalAmbiguousCount > 0 || grammaticalUnverifiedCount > 0 ||
          grammaticalConflictCount > 0 || featureConflictCount > 0 ||
          featureAmbiguousCount > 0 || featureUnverifiedCount > 0) {
        grammaticalStatus = "partial";
      }
    }
  }

  let contextualStatus: DimensionStatus = "unavailable";
  const senseDecisions: LanguageInterpretationSenseDecision[] = [];
  if (contextualMeaning === undefined) {
    pushFinding(findings, "contextual-meaning-not-supplied", "contextual-meaning", "notice");
  } else if (contextualMeaning.status === "rejected") {
    return rejected("contextual-meaning-result-rejected", "La capa de significado contextual rechazó la oración.");
  } else {
    const metadataError = validateLayerMetadata(contextualMeaning, locale.canonicalTag, sentence, "exact");
    if (metadataError !== null) return rejected("contextual-meaning-" + metadataError,
      "El significado contextual no pertenece al mismo idioma y fragmento exacto.");
    const contextWindowError = validateLayerContextWindow(
      contextualMeaning, sentence, contextText, contextStartUtf16
    );
    if (contextWindowError !== null) return rejected("contextual-meaning-" + contextWindowError,
      "La ventana de evidencia contextual no coincide con el texto documental original.");
    contextualStatus = contextualMeaning.status === "unavailable"
      ? "unavailable" : contextualMeaning.status;
    if (contextualMeaning.status === "unavailable") {
      pushFinding(findings, "contextual-meaning-unavailable", "contextual-meaning", "notice");
    } else {
      for (const occurrence of contextualMeaning.occurrences) {
        if (!["resolved", "ambiguous", "abstained"].includes(occurrence.decision) ||
            !Array.isArray(occurrence.candidates) ||
            occurrence.startUtf16 < sentence.startUtf16 || occurrence.endUtf16 > sentence.endUtf16 ||
            occurrence.endUtf16 <= occurrence.startUtf16 ||
            sentence.text.slice(occurrence.startUtf16 - sentence.startUtf16,
              occurrence.endUtf16 - sentence.startUtf16) !== occurrence.surfaceForm) {
          return rejected("contextual-sense-source-span-invalid",
            "Una decisión de sentido contextual no coincide con el fragmento fuente o su estructura.");
        }
        if (!occurrence.candidates.every(candidate => validateCandidateCueEvidence(
          candidate, occurrence.startUtf16, occurrence.endUtf16, sentence,
          contextText, contextStartUtf16, locale.baseLanguage
        ))) {
          return rejected("contextual-cue-evidence-invalid",
            "Una pista positiva o contradictoria no coincide con su span exacto en la ventana contextual.");
        }
        const expectedOutcome = deriveScoredCueOutcome(occurrence.candidates, "senseId");
        const decisionIsConsistent = expectedOutcome !== null &&
          occurrence.decision === (expectedOutcome.decision === "none" ? "abstained" : expectedOutcome.decision) &&
          occurrence.selectedSenseId === (
            expectedOutcome.decision === "resolved"
              ? expectedOutcome.selected?.senseId as string
              : null
          );
        if (!decisionIsConsistent) {
          return rejected("contextual-sense-decision-inconsistent",
            "La decisión de sentido no coincide con sus candidatos ni con el identificador seleccionado.");
        }
        senseDecisions.push(Object.freeze({
          surfaceForm: occurrence.surfaceForm,
          startUtf16: occurrence.startUtf16,
          endUtf16: occurrence.endUtf16,
          decision: occurrence.decision,
          selectedSenseId: occurrence.selectedSenseId,
          candidateSenseIds: Object.freeze(occurrence.candidates.map(candidate => candidate.senseId)),
          candidateLabels: Object.freeze(occurrence.candidates.map(candidate => candidate.senseLabel))
        }));
        for (const candidate of occurrence.candidates) addEvidence("contextual-meaning", candidate.provenance);
        if (occurrence.decision === "ambiguous") {
          pushFinding(findings, "contextual-sense-ambiguous", "contextual-meaning", "warning",
            occurrence.startUtf16, occurrence.endUtf16);
        } else if (occurrence.decision === "abstained") {
          pushFinding(findings, "contextual-sense-abstained", "contextual-meaning", "notice",
            occurrence.startUtf16, occurrence.endUtf16);
        }
      }
    }
  }

  let semanticRolesStatus: DimensionStatus = "unavailable";
  const semanticRoleDecisions: LanguageInterpretationSemanticRoleDecision[] = [];
  let semanticRoleFrameCount = 0;
  let semanticRoleSupportedCount = 0;
  let semanticRoleConflictCount = 0;
  let semanticRoleAmbiguousCount = 0;
  let semanticRoleUnverifiedCount = 0;
  let semanticRoleMorphologyConfirmedCount = 0;
  let semanticRoleMorphologyAmbiguousCount = 0;
  let semanticRoleMorphologyConflictCount = 0;
  let semanticRoleMorphologyUnmatchedCount = 0;
  let semanticRoleMorphologyNotSuppliedCount = 0;
  if (semanticRoles === undefined) {
    pushFinding(findings, "semantic-roles-not-supplied", "semantic-roles", "notice");
  } else if (semanticRoles.status === "rejected") {
    return rejected("semantic-role-result-rejected", "La capa de roles semánticos rechazó la oración.");
  } else {
    const metadataError = validateLayerMetadata(semanticRoles, locale.canonicalTag, sentence, "exact");
    if (metadataError !== null) return rejected("semantic-roles-" + metadataError,
      "Los roles semánticos no pertenecen al mismo idioma y fragmento exacto.");
    semanticRolesStatus = semanticRoles.status === "unavailable" ? "unavailable" : semanticRoles.status;
    if (semanticRoles.status === "unavailable") {
      pushFinding(findings, "semantic-frames-unavailable", "semantic-roles", "notice");
    } else {
      semanticRoleFrameCount = semanticRoles.candidates.length;
      for (const frame of semanticRoles.candidates) {
        addEvidence("semantic-roles", frame.provenance);
        const syntaxCandidate = sentence.candidates.find(item =>
          item.entryId === frame.syntaxEntryId
        );
        if (syntaxCandidate === undefined) {
          if (frame.relations.length === 0) semanticRoleConflictCount += 1;
          pushFinding(findings, "semantic-role-syntax-annotation-mismatch",
            "semantic-roles", "conflict");
        }
        for (const relation of frame.relations) {
          if (relation.predicate.startUtf16 < sentence.startUtf16 ||
              relation.predicate.endUtf16 > sentence.endUtf16 ||
              relation.argument.startUtf16 < sentence.startUtf16 ||
              relation.argument.endUtf16 > sentence.endUtf16 ||
              sentence.text.slice(relation.predicate.startUtf16 - sentence.startUtf16,
                relation.predicate.endUtf16 - sentence.startUtf16) !== relation.predicate.text ||
              sentence.text.slice(relation.argument.startUtf16 - sentence.startUtf16,
                relation.argument.endUtf16 - sentence.startUtf16) !== relation.argument.text) {
            return rejected("semantic-role-source-span-invalid",
              "Un rol semántico contiene un predicado o argumento desalineado con el texto fuente.");
          }
          const predicateToken = syntaxCandidate?.tokens.find((token: LanguageSyntaxCandidate["tokens"][number]) =>
            token.id === relation.predicate.tokenId
          );
          const argumentToken = syntaxCandidate?.tokens.find((token: LanguageSyntaxCandidate["tokens"][number]) =>
            token.id === relation.argument.tokenId
          );
          const dependencyMatches = syntaxCandidate !== undefined &&
            predicateToken !== undefined && argumentToken !== undefined &&
            predicateToken.startUtf16 === relation.predicate.startUtf16 &&
            predicateToken.endUtf16 === relation.predicate.endUtf16 &&
            predicateToken.text === relation.predicate.text &&
            argumentToken.startUtf16 === relation.argument.startUtf16 &&
            argumentToken.endUtf16 === relation.argument.endUtf16 &&
            argumentToken.text === relation.argument.text &&
            syntaxCandidate.dependencies.some((dependency: LanguageSyntaxCandidate["dependencies"][number]) =>
              dependency.headId === relation.predicate.tokenId &&
              dependency.dependentId === relation.argument.tokenId &&
              dependency.relation === relation.dependencyRelation
            );
          const morphologyEvidence = semanticArgumentMorphologyEvidenceMatchesSource(
            relation.argument, relation.expectedArgumentUpos,
            morphologyAvailableForSemanticRoles, morphologyBySpan
          );
          const expectedDecision = expectedSemanticRelationDecision(
            relation, frame.relations, morphologyEvidence.relationStatus
          );
          const morphologyEvidenceMatches = morphologyEvidence.matches;
          const semanticDecisionMatches = relation.status === expectedDecision.status &&
            relation.supported === expectedDecision.supported;
          const effectiveStatus = !dependencyMatches ? "syntax-conflict" :
            !morphologyEvidenceMatches ? "morphology-conflict" :
              !semanticDecisionMatches ? "decision-conflict" : expectedDecision.status;
          const supported = dependencyMatches && morphologyEvidenceMatches &&
            semanticDecisionMatches && expectedDecision.supported;
          if (!dependencyMatches) {
            pushFinding(findings, "semantic-role-syntax-annotation-mismatch",
              "semantic-roles", "conflict",
              relation.argument.startUtf16, relation.argument.endUtf16);
          }
          if (!morphologyEvidenceMatches) {
            pushFinding(findings, "semantic-role-morphology-evidence-mismatch",
              "semantic-roles", "conflict",
              relation.argument.startUtf16, relation.argument.endUtf16);
          } else if (!semanticDecisionMatches) {
            pushFinding(findings, "semantic-role-decision-inconsistent",
              "semantic-roles", "conflict",
              relation.argument.startUtf16, relation.argument.endUtf16);
          }
          if (morphologyEvidence.status === "confirmed") semanticRoleMorphologyConfirmedCount += 1;
          else if (morphologyEvidence.status === "ambiguous") semanticRoleMorphologyAmbiguousCount += 1;
          else if (morphologyEvidence.status === "conflict") semanticRoleMorphologyConflictCount += 1;
          else if (morphologyEvidence.status === "unmatched") semanticRoleMorphologyUnmatchedCount += 1;
          else semanticRoleMorphologyNotSuppliedCount += 1;
          semanticRoleDecisions.push(Object.freeze({
            frameId: frame.frameId,
            frameLabel: frame.frameLabel,
            predicateLemma: frame.predicateLemma,
            dependencyRelation: relation.dependencyRelation,
            semanticRole: relation.semanticRole,
            predicateSpan: Object.freeze({
              startUtf16: relation.predicate.startUtf16, endUtf16: relation.predicate.endUtf16
            }),
            argumentSpan: Object.freeze({
              startUtf16: relation.argument.startUtf16, endUtf16: relation.argument.endUtf16
            }),
            argumentText: relation.argument.text,
            morphologyStatus: morphologyEvidence.status,
            evidenceStatus: effectiveStatus,
            supported
          }));
          if (supported) semanticRoleSupportedCount += 1;
          if (effectiveStatus === "syntax-conflict" || effectiveStatus === "morphology-conflict" ||
              effectiveStatus === "decision-conflict") {
            semanticRoleConflictCount += 1;
            pushFinding(findings, "semantic-role-conflict", "semantic-roles", "conflict",
              relation.argument.startUtf16, relation.argument.endUtf16);
          } else if (effectiveStatus === "morphology-ambiguous" ||
                     effectiveStatus === "mapping-ambiguous") {
            semanticRoleAmbiguousCount += 1;
            pushFinding(findings, "semantic-role-ambiguous", "semantic-roles", "warning",
              relation.argument.startUtf16, relation.argument.endUtf16);
          } else if (!supported) {
            semanticRoleUnverifiedCount += 1;
            pushFinding(findings, "semantic-role-unverified", "semantic-roles", "notice",
              relation.argument.startUtf16, relation.argument.endUtf16);
          }
        }
      }
      if (semanticRoles.status === "complete" && semanticRoleConflictCount === 0 &&
          semanticRoleAmbiguousCount === 0 && semanticRoleUnverifiedCount === 0) {
        semanticRolesStatus = "complete";
      } else {
        semanticRolesStatus = "partial";
      }
    }
  }

  let pragmaticsStatus: DimensionStatus = "unavailable";
  const pragmaticDecisions: LanguageInterpretationPragmaticDecision[] = [];
  if (pragmatics === undefined) {
    pushFinding(findings, "pragmatics-not-supplied", "pragmatics", "notice");
  } else if (pragmatics.status === "rejected") {
    return rejected("pragmatics-result-rejected", "La capa pragmática rechazó la oración.");
  } else {
    const metadataError = validateLayerMetadata(pragmatics, locale.canonicalTag, sentence, "exact");
    if (metadataError !== null) return rejected("pragmatics-" + metadataError,
      "La pragmática no pertenece al mismo idioma y fragmento exacto.");
    const contextWindowError = validateLayerContextWindow(
      pragmatics, sentence, contextText, contextStartUtf16
    );
    if (contextWindowError !== null) return rejected("pragmatics-" + contextWindowError,
      "La ventana de evidencia pragmática no coincide con el texto documental original.");
    pragmaticsStatus = pragmatics.status === "unavailable" ? "unavailable" : pragmatics.status;
    if (pragmatics.status === "unavailable") {
      pushFinding(findings, "pragmatics-resource-unavailable", "pragmatics", "notice");
    } else {
      for (const occurrence of pragmatics.occurrences) {
        if (!["recognized", "ambiguous", "candidate"].includes(occurrence.decision) ||
            !Array.isArray(occurrence.candidates) ||
            occurrence.startUtf16 < sentence.startUtf16 || occurrence.endUtf16 > sentence.endUtf16 ||
            occurrence.endUtf16 <= occurrence.startUtf16 ||
            sentence.text.slice(occurrence.startUtf16 - sentence.startUtf16,
              occurrence.endUtf16 - sentence.startUtf16) !== occurrence.expression) {
          return rejected("pragmatic-expression-source-span-invalid",
            "Una expresión pragmática no coincide con su span o estructura en el texto fuente.");
        }
        if (!occurrence.candidates.every(candidate => validateCandidateCueEvidence(
          candidate, occurrence.startUtf16, occurrence.endUtf16, sentence,
          contextText, contextStartUtf16, locale.baseLanguage
        ))) {
          return rejected("pragmatic-cue-evidence-invalid",
            "Una pista pragmática no coincide con su span exacto en la ventana contextual.");
        }
        const expectedOutcome = deriveScoredCueOutcome(occurrence.candidates, "entryId");
        const selected = expectedOutcome?.selected ?? undefined;
        const selectedInterpretation = typeof selected?.interpretation === "string"
          ? selected.interpretation : null;
        const selectedLiteralInterpretation = typeof selected?.literalInterpretation === "string"
          ? selected.literalInterpretation : null;
        const selectedCulturalNote = typeof selected?.culturalNote === "string"
          ? selected.culturalNote : null;
        const selectedRegister = typeof selected?.register === "string" ? selected.register : null;
        const expectedDecision = expectedOutcome === null ? null :
          expectedOutcome.decision === "none" ? "candidate" :
            expectedOutcome.decision === "ambiguous" ? "ambiguous" : "recognized";
        const expectedInterpretationStatus = expectedOutcome?.decision === "resolved"
          ? selected?.patternType === "idiom" || selected?.patternType === "figurative-expression"
            ? "figurative" : "pragmatic"
          : "undetermined";
        const decisionIsConsistent = expectedDecision !== null &&
          occurrence.decision === expectedDecision &&
          occurrence.selectedEntryId === (
            expectedOutcome?.decision === "resolved" ? selected?.entryId as string : null
          ) &&
          occurrence.interpretationStatus === expectedInterpretationStatus &&
          (expectedOutcome?.decision !== "resolved" ||
            (selectedInterpretation !== null && selectedRegister !== null &&
              (selected?.literalInterpretation === undefined || selectedLiteralInterpretation !== null) &&
              (selected?.culturalNote === undefined || selectedCulturalNote !== null)));
        if (!decisionIsConsistent) {
          return rejected("pragmatic-decision-inconsistent",
            "La decisión pragmática no coincide con sus candidatos ni con el identificador seleccionado.");
        }
        pragmaticDecisions.push(Object.freeze({
          expression: occurrence.expression,
          startUtf16: occurrence.startUtf16,
          endUtf16: occurrence.endUtf16,
          decision: occurrence.decision,
          interpretationStatus: occurrence.interpretationStatus,
          selectedEntryId: occurrence.selectedEntryId,
          interpretation: selectedInterpretation,
          literalInterpretation: selectedLiteralInterpretation,
          culturalNote: selectedCulturalNote,
          register: selectedRegister,
          candidateEntryIds: Object.freeze(occurrence.candidates.map(candidate => candidate.entryId))
        }));
        for (const candidate of occurrence.candidates) addEvidence("pragmatics", candidate.provenance);
        if (occurrence.decision === "ambiguous") {
          pushFinding(findings, "pragmatic-pattern-ambiguous", "pragmatics", "warning",
            occurrence.startUtf16, occurrence.endUtf16);
        } else if (occurrence.decision === "candidate") {
          pushFinding(findings, "pragmatic-pattern-candidate-only", "pragmatics", "notice",
            occurrence.startUtf16, occurrence.endUtf16);
        }
      }
    }
  }

  const coverage = Object.freeze({
    morphology: Object.freeze({
      status: morphologyStatus,
      syntaxTokenCount: syntaxTokens.length,
      alignedTokenCount,
      missingSyntaxTokenCount,
      ambiguousTokenCount,
      unmatchedTokenCount
    }),
    syntax: Object.freeze({
      status: syntaxStatus,
      candidateCount: sentence.candidates.length,
      tokenCount: syntaxTokens.length,
      dependencyCount: syntaxDependencyCount,
      clauseCount: syntaxClauseCount,
      ambiguousTokenAnalysisCount: ambiguousSyntaxTokenSpans.length
    }),
    grammaticalRelations: Object.freeze({
      status: grammaticalStatus,
      dependencyCount: grammaticalDependencyCount,
      consistentCount: grammaticalConsistentCount,
      ambiguousCount: grammaticalAmbiguousCount,
      conflictCount: grammaticalConflictCount,
      unverifiedCount: grammaticalUnverifiedCount,
      featureConflictCount,
      featureAmbiguousCount,
      featureUnverifiedCount
    }),
    contextualMeaning: Object.freeze({
      status: contextualStatus,
      occurrenceCount: senseDecisions.length,
      resolvedCount: senseDecisions.filter(item => item.decision === "resolved").length,
      ambiguousCount: senseDecisions.filter(item => item.decision === "ambiguous").length,
      abstainedCount: senseDecisions.filter(item => item.decision === "abstained").length
    }),
    semanticRoles: Object.freeze({
      status: semanticRolesStatus,
      frameCount: semanticRoleFrameCount,
      roleCount: semanticRoleDecisions.length,
      supportedRoleCount: semanticRoleSupportedCount,
      ambiguousCount: semanticRoleAmbiguousCount,
      unverifiedCount: semanticRoleUnverifiedCount,
      conflictCount: semanticRoleConflictCount,
      morphologyConfirmedCount: semanticRoleMorphologyConfirmedCount,
      morphologyAmbiguousCount: semanticRoleMorphologyAmbiguousCount,
      morphologyConflictCount: semanticRoleMorphologyConflictCount,
      morphologyUnmatchedCount: semanticRoleMorphologyUnmatchedCount,
      morphologyNotSuppliedCount: semanticRoleMorphologyNotSuppliedCount
    }),
    pragmatics: Object.freeze({
      status: pragmaticsStatus,
      occurrenceCount: pragmaticDecisions.length,
      recognizedCount: pragmaticDecisions.filter(item => item.decision === "recognized").length,
      ambiguousCount: pragmaticDecisions.filter(item => item.decision === "ambiguous").length,
      candidateOnlyCount: pragmaticDecisions.filter(item => item.decision === "candidate").length
    }),
    allDimensionsComplete: [
      morphologyStatus, syntaxStatus, grammaticalStatus, contextualStatus,
      semanticRolesStatus, pragmaticsStatus
    ].every(status => status === "complete")
  });

  const status = coverage.allDimensionsComplete && findings.length === 0 ? "complete" : "partial";
  return Object.freeze({
    schemaVersion: LANGUAGE_INTERPRETATION_RECONCILIATION_SCHEMA_VERSION,
    engineVersion: LANGUAGE_INTERPRETATION_RECONCILIATION_ENGINE_VERSION,
    operation: "reconcile-language-interpretation-evidence",
    status,
    language: Object.freeze({
      tag: locale.canonicalTag,
      baseLanguage: locale.baseLanguage,
      resolution: "exact-variant"
    }),
    sentence: Object.freeze({
      index: sentence.index,
      startUtf16: sentence.startUtf16,
      endUtf16: sentence.endUtf16,
      text: sentence.text,
      syntaxStatus: sentence.status
    }),
    coverage,
    senseDecisions: Object.freeze(senseDecisions),
    semanticRoleDecisions: Object.freeze(semanticRoleDecisions),
    pragmaticDecisions: Object.freeze(pragmaticDecisions),
    findings: Object.freeze(findings),
    evidence: Object.freeze(evidence),
    warnings: Object.freeze(findings.map(item => item.code)),
    limitations: LIMITATIONS
  });
}


/**
 * Public fault boundary for all six evidence layers.
 * Malformed or incomplete nested layer output becomes a typed rejection;
 * caller data must never leak an uncaught exception into the document runtime.
 */
export function reconcileLanguageInterpretationEvidence(
  input: unknown
): LanguageInterpretationReconciliationResult {
  try {
    return reconcileLanguageInterpretationEvidenceUnchecked(input);
  } catch {
    return rejected(
      "invalid-layer-result-structure",
      "Una de las salidas morfológica, sintáctica, gramatical, contextual, semántica o pragmática está incompleta o malformada."
    );
  }
}
