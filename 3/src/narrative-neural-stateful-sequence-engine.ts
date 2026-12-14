/**
 * COMPRENSIÓN-30 — codificador neuronal secuencial propio.
 * Elman-RNN entrenable con BPTT, embeddings Unicode hasheados y ocho cabezas
 * multitarea. Implementación TypeScript/JavaScript propia, sin pesos externos.
 */
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";
import { validateNarrativeNeuralRightsReviewedExternalPackage } from "./narrative-neural-external-package.js";
import { hashNarrativeNeuralIdentity } from "./narrative-neural-memory-retrieval.js";
import type { CorpusLanguage } from "./multilingual-corpus-readiness.js";
import type { NarrativeNeuralExample, NarrativeNeuralProvenance, NarrativeNeuralSupervisionAnnotation, NarrativeNeuralTask, NarrativeNeuralPrediction } from "./narrative-neural-engine.js";

export const NARRATIVE_NEURAL_SEQUENCE_VERSION = "0.16.3" as const;
export const NARRATIVE_NEURAL_CLASS_LOSS_WEIGHT_EXPONENT = 0.85 as const;
export const NARRATIVE_NEURAL_MAX_CLASS_LOSS_WEIGHT_RATIO = 50 as const;
export const NARRATIVE_NEURAL_SEQUENCE_MAX_DOCUMENT_CHARS = 262_144 as const;
export const NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS = 1_500_000_000 as const;
/** F-beta calibration objective; beta=2 explicitly prioritizes positive-class recall. */
export const NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA = 2 as const;

export interface NarrativeNeuralThresholdCalibrationRow {
  readonly probability: number;
  readonly positive: boolean;
  /** Importance weight restoring the original project-training class prior. */
  readonly weight?: number;
}

/**
 * Select a binary threshold using calibration data only. F2 prioritizes
 * positive recall while macro-F1 and balanced accuracy retain negative-class
 * performance in the objective. Ties prefer recall, then balance, then 0.5.
 */
export function selectNarrativeNeuralRecallAwareThreshold(
  rows: readonly NarrativeNeuralThresholdCalibrationRow[]
): number {
  invariant(Array.isArray(rows) && rows.length > 0, "Calibración de umbral vacía.");
  for (const row of rows) {
    invariant(row !== null && typeof row === "object" &&
      Number.isFinite(row.probability) && row.probability >= 0 &&
      row.probability <= 1 && typeof row.positive === "boolean" &&
      (row.weight === undefined || (Number.isFinite(row.weight) && row.weight > 0)),
      "Puntuación de calibración inválida.");
  }
  const positives = rows.filter(row => row.positive).length;
  const negatives = rows.length - positives;
  if (positives === 0 || negatives === 0) return 0.5;

  const betaSquared = NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA ** 2;
  // Search every decision boundary present in calibration scores. A fixed
  // 0.01..0.99 grid can miss all positive examples when corrected posteriors
  // are small (common with rare weak labels), silently selecting an
  // all-negative classifier despite available positive calibration evidence.
  const thresholds = [...new Set([0, 0.5, 1, ...rows.map(row => row.probability)])]
    .sort((a, b) => a - b);
  let bestThreshold = 0.5, bestScore = -1, bestF2 = -1, bestBalanced = -1, bestMacroF1 = -1, bestPrecision = -1;
  for (const threshold of thresholds) {
    let tp = 0, fp = 0, tn = 0, fn = 0;
    for (const row of rows) {
      const predicted = row.probability >= threshold;
      const weight = row.weight ?? 1;
      if (row.positive && predicted) tp += weight;
      else if (row.positive) fn += weight;
      else if (predicted) fp += weight;
      else tn += weight;
    }
    const precisionPositive = tp + fp ? tp / (tp + fp) : 0;
    const recallPositive = tp + fn ? tp / (tp + fn) : 0;
    const precisionNegative = tn + fn ? tn / (tn + fn) : 0;
    const recallNegative = tn + fp ? tn / (tn + fp) : 0;
    const f1Positive = precisionPositive + recallPositive
      ? 2 * precisionPositive * recallPositive / (precisionPositive + recallPositive) : 0;
    const f1Negative = precisionNegative + recallNegative
      ? 2 * precisionNegative * recallNegative / (precisionNegative + recallNegative) : 0;
    const f2Positive = betaSquared * precisionPositive + recallPositive
      ? (1 + betaSquared) * precisionPositive * recallPositive /
        (betaSquared * precisionPositive + recallPositive) : 0;
    const macroF1 = (f1Positive + f1Negative) / 2;
    const balancedAccuracy = (recallPositive + recallNegative) / 2;
    // Keep class balance and macro-F1 ahead of the recall-oriented F2
    // component. F2 breaks ties and nudges recall, but cannot justify flooding
    // the model with positives when precision collapses to base prevalence.
    const score = 0.55 * macroF1 + 0.35 * balancedAccuracy + 0.10 * f2Positive;
    if (score > bestScore + 1e-12 ||
        (Math.abs(score - bestScore) <= 1e-12 && macroF1 > bestMacroF1 + 1e-12) ||
        (Math.abs(score - bestScore) <= 1e-12 && Math.abs(macroF1 - bestMacroF1) <= 1e-12 &&
          balancedAccuracy > bestBalanced + 1e-12) ||
        (Math.abs(score - bestScore) <= 1e-12 && Math.abs(macroF1 - bestMacroF1) <= 1e-12 &&
          Math.abs(balancedAccuracy - bestBalanced) <= 1e-12 && f2Positive > bestF2 + 1e-12) ||
        (Math.abs(score - bestScore) <= 1e-12 && Math.abs(macroF1 - bestMacroF1) <= 1e-12 &&
          Math.abs(balancedAccuracy - bestBalanced) <= 1e-12 &&
          Math.abs(f2Positive - bestF2) <= 1e-12 && precisionPositive > bestPrecision + 1e-12) ||
        (Math.abs(score - bestScore) <= 1e-12 && Math.abs(macroF1 - bestMacroF1) <= 1e-12 &&
          Math.abs(balancedAccuracy - bestBalanced) <= 1e-12 &&
          Math.abs(f2Positive - bestF2) <= 1e-12 &&
          Math.abs(precisionPositive - bestPrecision) <= 1e-12 &&
          Math.abs(threshold - 0.5) < Math.abs(bestThreshold - 0.5))) {
      bestThreshold = threshold;
      bestScore = score;
      bestF2 = f2Positive;
      bestBalanced = balancedAccuracy;
      bestMacroF1 = macroF1;
      bestPrecision = precisionPositive;
    }
  }
  return bestThreshold;
}

export const NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE = "locale-conditioned-input-conditioned-retention-gate-stateful-work-stream-elman-rnn-explicit-span-boundary-tokens-cross-span-truncated-bptt-multitask-global-gradient-clipping-sha256-source-scoped-canonical-work-and-adjudication-ledger-v17" as const;
/** Initial retention prior; v0.16.1 tests a less saturated gate to strengthen learning of token/context-specific retention. */
export const NARRATIVE_NEURAL_STATE_CARRY_RATE_INITIAL = 0.8 as const;
/** Larger isolated token projection initialization to test useful retention selectivity. */
export const NARRATIVE_NEURAL_STATE_CARRY_INPUT_INITIAL_SCALE = 0.16 as const;
/** Larger isolated prior-state projection initialization to test context-dependent retention. */
export const NARRATIVE_NEURAL_STATE_CARRY_RECURRENT_INITIAL_SCALE = 0.05 as const;
/** Reserved structural token inserted before every span after the first in a work stream. */
export const NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN = "<narrative-span-boundary>" as const;
export const NARRATIVE_NEURAL_SEQUENCE_TASKS: readonly NarrativeNeuralTask[] = Object.freeze([
  "character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"
]);

export interface NarrativeNeuralSequenceConfig {
  readonly tokenSize?: number;
  readonly hiddenSize?: number;
  readonly maxTokens?: number;
  /** Maximum number of consecutive tokens receiving recurrent gradients, including prior spans. */
  readonly bpttTokens?: number;
  readonly epochs?: number;
  readonly learningRate?: number;
  readonly seed?: number;
  /** Tunable inverse-frequency exponent; selected only against calibration data. */
  readonly classLossWeightExponent?: number;
  /** Optional per-head override; each value is selected against calibration only. */
  readonly classLossWeightExponentByTask?: Readonly<Partial<Record<NarrativeNeuralTask, number>>>;
  /** Global L2 clipping threshold applied to all recurrent and head gradients per BPTT window. */
  readonly gradientClipNorm?: number;
  readonly allowSyntheticTestData?: boolean;
}
interface SequenceHead {
  readonly labels: string[];
  readonly weights: number[][];
  readonly bias: number[];
}
export interface NarrativeNeuralRetentionGateDistribution {
  /** Number of recurrent token steps represented in this aggregate. */
  readonly tokenSteps:number;
  /** Number of token × hidden-dimension retention rates represented. */
  readonly hiddenValues:number;
  readonly mean:number;
  readonly min:number;
  readonly max:number;
  /** Ten counts for [0,.1), [.1,.2), ... [.9,1]. */
  readonly histogram:readonly number[];
}
export interface NarrativeNeuralRetentionGateDiagnostics {
  /** The final post-update forward pass over training works only; never calibration or test. */
  readonly scope:"train-only-post-update";
  readonly histogramBinEdges:readonly number[];
  readonly overall:NarrativeNeuralRetentionGateDistribution;
  readonly byTask:Readonly<Record<string,NarrativeNeuralRetentionGateDistribution>>;
  readonly byLanguageVariant:Readonly<Record<string,NarrativeNeuralRetentionGateDistribution>>;
}
interface MutableRetentionGateDistribution {
  tokenSteps:number; hiddenValues:number; sum:number; min:number; max:number; histogram:number[];
}

export interface NarrativeNeuralSequenceTrainingReport {
  readonly architecture: typeof NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE;
  /** Ordered source-work streams processed with recurrent state carried between spans. */
  readonly stateCarryRateInitialization: typeof NARRATIVE_NEURAL_STATE_CARRY_RATE_INITIAL;
  readonly stateCarryGateInputInitializationScale: typeof NARRATIVE_NEURAL_STATE_CARRY_INPUT_INITIAL_SCALE;
  readonly stateCarryGateRecurrentInitializationScale: typeof NARRATIVE_NEURAL_STATE_CARRY_RECURRENT_INITIAL_SCALE;
  /** Mean sigmoid of the learned gate bias before token/prior conditioning (initial prior, not observed gate mean). */
  readonly stateCarryRateMean: number;
  readonly stateCarryGateInputWeightL2: number;
  readonly stateCarryGateRecurrentWeightL2: number;
  readonly stateCarryRateMin: number;
  readonly stateCarryRateMax: number;
  /** Observed token-conditioned retention rates on a post-update pass over train works only. */
  readonly stateCarryGateDiagnostics?: NarrativeNeuralRetentionGateDiagnostics;
  readonly statefulContinuitySequences: number;
  /** Unique narrative spans presented in temporal/source order. */
  readonly statefulContinuityChunks: number;
  /** Complete input tokens processed per epoch, including locale-conditioning tokens. */
  readonly statefulTokensPerEpoch: number;
  /** Maximum gradient horizon measured in consecutive work-stream tokens. */
  readonly bpttTokens: number;
  /** Number of supervised truncated-BPTT windows per epoch. */
  readonly truncatedBpttSegmentsPerEpoch: number;
  /** Token steps actually traversed by BPTT per epoch. */
  readonly bpttWindowTokenStepsPerEpoch: number;
  /** Prior-span token steps included in later span losses per epoch. */
  readonly crossChunkBpttTokenStepsPerEpoch: number;
  /** Estimated recurrent forward + backward operations over all epochs. */
  readonly trainingOperations: number;
  /** L2 norm threshold applied to the mean combined encoder + head gradient per supervised example. */
  readonly gradientClipNorm: number;
  /** Identifies the batch-size-invariant normalization applied before global clipping. */
  readonly gradientClippingNormalization: "mean-per-supervised-example-v1";
  /** Mean/max L2 norm of the mean per-supervised-example gradient, before clipping. */
  readonly gradientNormMean: number;
  readonly gradientNormMax: number;
  readonly gradientClippedWindows: number;
  readonly version: typeof NARRATIVE_NEURAL_SEQUENCE_VERSION;
  readonly continuityGroups: number;
  readonly continuityExamples: number;
  readonly maximumContinuityDepth: number;
  readonly meanContinuityDepth: number;
  readonly examplesSeen: number;
  readonly epochs: number;
  readonly finalTrainingLoss: number;
  readonly trainingAccuracy: number;
  readonly trainingAccuracyByTask: Readonly<Record<string, { readonly examples: number; readonly correct: number; readonly accuracy: number }>>;
  readonly taskCounts: Readonly<Record<string, number>>;
  /** Per-task square-root inverse-frequency weights, normalized to mean 1. */
  readonly taskLossWeights: Readonly<Record<string, number>>;
  /** Per-class inverse-frequency weights, capped at 50:1 and normalized to mean 1 within each task. */
  readonly classLossWeights: Readonly<Record<string, number>>;
  readonly classLossWeightExponent: number;
  readonly classLossWeightExponentByTask: Readonly<Record<string, number>>;
  readonly classLossWeightMaxRatio: typeof NARRATIVE_NEURAL_MAX_CLASS_LOSS_WEIGHT_RATIO;
  readonly labelCounts: Readonly<Record<string, number>>;
  readonly languages: readonly string[];
  readonly variants: readonly string[];
  /** Exact trained language/variant pairs; independent sets are not sufficient. */
  readonly languageVariants: readonly string[];
  /**
   * Distinct source-work counts by task, exact locale and label.
   * This is coverage evidence, not proof of label quality or generalization.
   * Older checkpoints may omit it; inference then abstains conservatively.
   */
  readonly taskLanguageVariantLabelWorkSupport?: Readonly<Record<string, Readonly<Record<string, number>>>>;
  readonly provenanceCounts: Readonly<Record<string, number>>;
  readonly sampledExamples: number;
  readonly averageTokenCoverage: number;
  readonly limitations: readonly string[];
  /** Auditable metadata for the latest post-BPTT task-head retraining pass. */
  readonly headRetraining?: NarrativeNeuralSequenceHeadRetrainingCheckpoint;
}
export interface NarrativeNeuralSequenceArtifact {
  readonly format: "comprension30-sequence-neural-model";
  readonly version: typeof NARRATIVE_NEURAL_SEQUENCE_VERSION;
  readonly architecture: typeof NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE;
  readonly tokenSize: number;
  readonly hiddenSize: number;
  readonly maxTokens: number;
  readonly bpttTokens: number;
  readonly seed: number;
  readonly trainingWorkHashes: readonly string[];
  readonly inputWeights: number[][];
  readonly recurrentWeights: number[][];
  readonly recurrentBias: number[];
  /** Bias prior for the token- and state-conditioned logistic retention gate. */
  readonly recurrentCarryBias: number[];
  /** Token-conditioned retention projections, one row per hidden unit. */
  readonly recurrentCarryInputWeights: number[][];
  /** Prior-state-conditioned retention projections, one row per hidden unit. */
  readonly recurrentCarryRecurrentWeights: number[][];
  readonly heads: Readonly<Record<string, SequenceHead>>;
  /** Fine-tuning the recurrent encoder invalidates every task head until it is retrained. */
  readonly headCompatibility?: "current" | "requires-retraining" | "requires-calibration";
  readonly decisionThresholds?: Readonly<Partial<Record<NarrativeNeuralTask, number>>>;
  /** Work-level identities used to fit decision thresholds; calibration and test must remain disjoint. */
  readonly decisionCalibrationWorkHashes?: readonly string[];
  readonly decisionCalibrationQuality?: "human-adjudicated" | "weak-label";
  readonly training: NarrativeNeuralSequenceTrainingReport;
}
export interface NarrativeNeuralSequenceMemoryState {
  readonly modelVersion: string;
  readonly language: string;
  readonly variant: string;
  readonly hiddenState: readonly number[];
  readonly processedChunks: number;
  readonly chaptersSeen: number;
  /** Identidad opaca de la continuidad narrativa que produjo este estado. */
  readonly continuityId?: string;
  /** Generación CAS del repositorio durable; no interviene en el cálculo neuronal. */
  readonly generation?: number;
}
export interface NarrativeNeuralSequenceStateGradientSegment {
  readonly text: string;
  /** dL/dh at the state supplied to advanceMemory before it inserts this segment's boundary/locale tokens. */
  readonly startStateGradient?: readonly number[];
  /** dL/dh at the recurrent state immediately after this segment. */
  readonly endStateGradient?: readonly number[];
}
export interface NarrativeNeuralSequenceStateGradientExample {
  readonly split: "train";
  readonly origin: "project-original" | "external-corpus" | "synthetic-test";
  readonly annotationStatus: "human-adjudicated" | "weak-label" | "synthetic-fixture";
  readonly annotationRuleId?: string;
  readonly sourceId?: string;
  readonly licenseId?: string;
  readonly rightsVerified?: boolean;
  readonly rightsEvidenceUrl?: string;
  readonly encoderModelVersion: string;
  readonly language: string;
  readonly variant: string;
  readonly continuityId: string;
  readonly retrievalLoss: number;
  /** Ordered prior narrative fragments followed by the later query segment. */
  readonly segments: readonly NarrativeNeuralSequenceStateGradientSegment[];
}
export interface NarrativeNeuralSequenceStateGradientConfig {
  readonly learningRate?: number;
  readonly gradientClipNorm?: number;
  /** Explicitly expand full-BPTT horizon; 8..2048 tokens, never silently truncated. */
  readonly bpttTokens?: number;
  /** Only software tests may opt into synthetic fixtures. */
  readonly allowSyntheticTestData?: boolean;
  /** Explicitly permit weak retrieval gradients from rights-verified external or project-original sources; never upgrades them to gold. */
  readonly allowWeakLabels?: boolean;
}
export interface NarrativeNeuralSequenceHeadRetrainingConfig {
  readonly epochs?: number;
  readonly learningRate?: number;
  readonly gradientClipNorm?: number;
  /** Software fixtures only; production retraining must use admissible project/or rights-reviewed sources. */
  readonly allowSyntheticTestData?: boolean;
}
export interface NarrativeNeuralSequenceHeadRetrainingCheckpoint {
  readonly examples: number;
  readonly epochs: number;
  readonly initialLoss: number;
  readonly finalLoss: number;
  readonly trainingAccuracy: number;
  readonly sourceEncoderModelVersion: string;
  readonly updatedEncoderModelVersion: string;
  readonly headTrainingWorkHashes: readonly string[];
  readonly annotationPolicyVersion: "two-independent-reviewers-v1";
  readonly humanAdjudicatedExamples: number;
  readonly syntheticFixtureExamples: number;
  /** SHA-256 commitment to the private annotation/adjudication ledger; raw reviewer references are not stored. */
  readonly annotationLedgerSha256: string;
  readonly gradientClippedHeadUpdates: number;
}
export interface NarrativeNeuralSequenceHeadRetrainingReport {
  readonly examples: number;
  readonly epochs: number;
  readonly initialLoss: number;
  readonly finalLoss: number;
  readonly trainingAccuracy: number;
  readonly trainingAccuracyByTask: Readonly<Record<string,{readonly examples:number;readonly correct:number;readonly accuracy:number}>>;
  readonly gradientClippedHeadUpdates: number;
  readonly annotationPolicyVersion: "two-independent-reviewers-v1";
  readonly humanAdjudicatedExamples: number;
  readonly syntheticFixtureExamples: number;
  readonly annotationLedgerSha256: string;
  readonly sourceEncoderModelVersion: string;
  readonly updatedEncoderModelVersion: string;
  readonly decisionThresholdsInvalidated: true;
  readonly retrievalHeadRemainsCompatible: true;
}
export interface NarrativeNeuralSequenceStateGradientReport {
  readonly sequences: number;
  readonly supervisedStates: number;
  readonly tokenSteps: number;
  /** Exact full-gradient horizon used for this encoder update. */
  readonly bpttTokens: number;
  readonly meanRetrievalLoss: number;
  /** L2 norm of the mean per-query gradient before global clipping. */
  readonly gradientNorm: number;
  readonly gradientClipped: boolean;
  readonly gradientClipNorm: number;
  readonly learningRate: number;
  readonly sourceEncoderModelVersion: string;
  readonly updatedEncoderModelVersion: string;
}
export interface NarrativeNeuralSequencePrediction {
  readonly task: NarrativeNeuralTask;
  readonly label: string;
  readonly confidence: number;
  readonly alternatives: readonly { readonly label: string; readonly probability: number }[];
  readonly modelVersion: typeof NARRATIVE_NEURAL_SEQUENCE_VERSION;
  readonly abstained: boolean;
}
type Metrics = { examples: number; correct: number; accuracy: number; abstained: number };
export interface NarrativeNeuralSequenceClassMetrics {
  readonly support: number;
  readonly predicted: number;
  readonly truePositive: number;
  readonly precision: number;
  readonly recall: number;
  readonly f1: number;
}
export interface NarrativeNeuralSequenceTaskMetrics extends Metrics {
  readonly macroF1: number;
  readonly balancedAccuracy: number;
  readonly byLabel: Readonly<Record<string, NarrativeNeuralSequenceClassMetrics>>;
}

/** Diagnostic agreement with source-provided labels; never human gold or production evidence. */
export interface NarrativeNeuralWeakLabelEvaluationReport {
  readonly labelQuality: "weak-label";
  readonly productionEligible: false;
  readonly split: "calibration" | "test";
  readonly thresholdCalibrationQuality: "none" | "weak-label" | "human-adjudicated" | "legacy-unknown";
  readonly thresholdCalibrationWorkCount: number;
  readonly examples: number;
  readonly correct: number;
  readonly accuracy: number;
  readonly abstained: number;
  readonly supportedExamples: number;
  readonly coverage: number;
  readonly unsupportedLanguageVariants: readonly string[];
  readonly byTask: Readonly<Record<string, NarrativeNeuralSequenceTaskMetrics>>;
  readonly byTaskLanguageVariant: Readonly<Record<string, NarrativeNeuralSequenceTaskMetrics>>;
  readonly byLanguage: Readonly<Record<string, Metrics>>;
  readonly byVariant: Readonly<Record<string, Metrics>>;
  readonly byLanguageVariant: Readonly<Record<string, Metrics>>;
  /** Threshold-free ranking from raw positive-class probabilities; still weak-label only. */
  readonly rankingByTask: Readonly<Record<string, NarrativeNeuralWeakLabelRankingMetrics>>;
  readonly rankingByTaskLanguageVariant: Readonly<Record<string, NarrativeNeuralWeakLabelRankingMetrics>>;
  readonly limitations: readonly string[];
}

export interface NarrativeNeuralWeakLabelRankingMetrics {
  readonly examples: number;
  readonly positiveSupport: number;
  readonly negativeSupport: number;
  readonly positivePrevalence: number;
  readonly rocAuc: number | null;
  readonly averagePrecision: number | null;
  readonly status: "evaluable-weak-label-ranking" | "not-evaluable-no-positive-support" | "not-evaluable-no-negative-support";
}

/** Computes threshold-free ranking diagnostics without fitting a decision threshold. */
export function calculateNarrativeNeuralWeakLabelRankingMetrics(rows: readonly {
  readonly probability: number;
  readonly positive: boolean;
}[]): NarrativeNeuralWeakLabelRankingMetrics {
  invariant(Array.isArray(rows) && rows.every(row => row !== null && typeof row === "object" &&
    Number.isFinite(row.probability) && row.probability >= 0 && row.probability <= 1 &&
    typeof row.positive === "boolean"), "Filas de ranking weak-label inválidas.");
  const positiveSupport = rows.filter(row => row.positive).length;
  const negativeSupport = rows.length - positiveSupport;
  const status = positiveSupport === 0 ? "not-evaluable-no-positive-support" as const :
    negativeSupport === 0 ? "not-evaluable-no-negative-support" as const :
    "evaluable-weak-label-ranking" as const;
  if (status !== "evaluable-weak-label-ranking") {
    return Object.freeze({ examples: rows.length, positiveSupport, negativeSupport,
      positivePrevalence: rows.length ? positiveSupport / rows.length : 0,
      rocAuc: null, averagePrecision: null, status });
  }
  let wins = 0;
  for (const positive of rows) if (positive.positive) {
    for (const negative of rows) if (!negative.positive) {
      wins += positive.probability > negative.probability ? 1 :
        positive.probability === negative.probability ? 0.5 : 0;
    }
  }
  const sorted = [...rows].sort((a, b) => b.probability - a.probability);
  let seen = 0, found = 0, averagePrecision = 0;
  for (let start = 0; start < sorted.length;) {
    let end = start + 1;
    while (end < sorted.length && sorted[end]!.probability === sorted[start]!.probability) end += 1;
    let groupPositive = 0;
    for (let index = start; index < end; index += 1) if (sorted[index]!.positive) groupPositive += 1;
    seen += end - start;
    found += groupPositive;
    if (groupPositive > 0) averagePrecision += (groupPositive / positiveSupport) * (found / seen);
    start = end;
  }
  return Object.freeze({ examples: rows.length, positiveSupport, negativeSupport,
    positivePrevalence: positiveSupport / rows.length, rocAuc: wins / (positiveSupport * negativeSupport),
    averagePrecision, status });
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}
function hash(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) { h ^= value.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => { state ^= state << 13; state ^= state >>> 17; state ^= state << 5; return (state >>> 0) / 4294967296; };
}
function validateExternalExamples(examples: readonly NarrativeNeuralExample[]): void {
  const external = examples.filter(example => example.provenance?.origin === "external-corpus");
  if (external.length > 0) validateNarrativeNeuralRightsReviewedExternalPackage(external);
}
function requireAdjudicatedSupervision(
  example:NarrativeNeuralExample,
  operation:string,
  allowSyntheticTestData=false
):void {
  const annotation: NarrativeNeuralSupervisionAnnotation|undefined=example.annotation;
  if(example.provenance.origin==="synthetic-test"){
    invariant(allowSyntheticTestData&&annotation?.status==="synthetic-fixture"&&
      (annotation.reviewerReferences===undefined||
        Array.isArray(annotation.reviewerReferences)&&annotation.reviewerReferences.length===0)&&
      annotation.adjudicationId===undefined,
      operation+" solo admite fixtures sintéticos marcados explícitamente, sin metadatos de revisión humana y con allowSyntheticTestData=true.");
    return;
  }
  invariant(annotation?.status==="human-adjudicated"&&
    Array.isArray(annotation.reviewerReferences)&&annotation.reviewerReferences.length>=2&&
    annotation.reviewerReferences.every(value=>typeof value==="string"&&value.length>0&&value.trim()===value)&&
    new Set(annotation.reviewerReferences).size===annotation.reviewerReferences.length&&
    typeof annotation.adjudicationId==="string"&&annotation.adjudicationId.length>0&&
    annotation.adjudicationId.trim()===annotation.adjudicationId,
    operation+" requiere anotación human-adjudicated, dos revisores independientes y adjudicationId.");
}
function validate(example: NarrativeNeuralExample, split: "train" | "calibration" | "evaluation", allowSyntheticTestData = false): void {
  invariant(example && typeof example === "object", "Ejemplo secuencial inválido.");
  for (const [value, name] of [[example.id,"id"],[example.text,"text"],[example.label,"label"],
    [example.language,"language"],[example.variant,"variant"],[example.provenance?.sourceId,"sourceId"],
    [example.provenance?.workId,"workId"],[example.provenance?.release,"release"],[example.provenance?.licenseId,"licenseId"]] as const) {
    invariant(typeof value === "string" && value.trim().length > 0 && value === value.trim(), name + " debe ser canónico.");
  }
  invariant(example.provenance.canonicalWorkId===undefined||
    (typeof example.provenance.canonicalWorkId==="string"&&example.provenance.canonicalWorkId.length>0&&
      example.provenance.canonicalWorkId.trim()===example.provenance.canonicalWorkId),
    "canonicalWorkId debe ser una identidad canónica no vacía cuando se proporciona.");
  invariant(example.text.length > 0 && example.text.length <= 16384, "Texto vacío o superior a 16.384 unidades UTF-16.");
  invariant(NARRATIVE_NEURAL_SEQUENCE_TASKS.includes(example.task), "Tarea secuencial no admitida.");
  const tags = TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[example.language as CorpusLanguage];
  invariant(Array.isArray(tags) && tags.includes(example.variant), "Idioma/variante fuera del catálogo 30/97.");
  const expectedSplit = split === "train" ? "train" : split === "calibration" ? "calibration" : "test";
  const expectedPurpose = split === "train" ? "training" : split === "calibration" ? "calibration" : "evaluation";
  invariant(example.provenance.split === expectedSplit, "Partición incorrecta para la operación.");
  invariant(example.provenance.purpose === expectedPurpose, "Finalidad incorrecta para la operación.");
  if (example.continuity !== undefined) {
    invariant(example.continuity && typeof example.continuity.continuityId === "string" &&
      example.continuity.continuityId.trim() === example.continuity.continuityId &&
      example.continuity.continuityId.length > 0 && example.continuity.continuityId === example.provenance.workId &&
      Number.isSafeInteger(example.continuity.sequenceIndex) && example.continuity.sequenceIndex >= 0 &&
      (example.continuity.sequenceOffset === undefined ||
        Number.isSafeInteger(example.continuity.sequenceOffset) && example.continuity.sequenceOffset >= 0),
      "La continuidad narrativa debe identificar la obra y un índice secuencial entero no negativo.");
  }
  if (example.provenance.origin === "external-corpus") {
    invariant(example.provenance.rightsVerified &&
      typeof example.provenance.rightsEvidenceUrl === "string" && /^https:\/\//u.test(example.provenance.rightsEvidenceUrl),
      "Corpus externo bloqueado: faltan derechos, licencia o evidencia HTTPS.");
    invariant(example.provenance.sequenceOrderKnown===false
      ?example.continuity===undefined
      :example.continuity!==undefined&&Number.isSafeInteger(example.continuity.sequenceOffset),
      "Cada ejemplo externo debe declarar si el orden es conocido; sólo spans explícitamente ordenados pueden transportar continuidad recurrente.");
  } else if (example.provenance.origin === "synthetic-test") {
    invariant(example.provenance.purpose === (split === "train" ? "training" : split === "calibration" ? "calibration" : "evaluation") &&
      (split !== "calibration" || allowSyntheticTestData), "Finalidad sintética inválida.");
  } else invariant(example.provenance.origin === "project-original", "Origen de datos no admitido.");
}
const localeSegmenters = new Map<string, Intl.Segmenter>();

function tokenizeComplete(text: string, locale = "und"): string[] {
  const tokenizeSegment=(segment:string):string[]=>{
    const normalized=segment.normalize("NFKC").toLocaleLowerCase("und");
    try{
      let segmenter=localeSegmenters.get(locale);
      if(!segmenter){
        segmenter=new Intl.Segmenter(locale,{granularity:"word"});
        localeSegmenters.set(locale,segmenter);
      }
      // Native Unicode word boundaries support scripts without whitespace word
      // separators (CJK, Thai, Lao, Khmer, Myanmar, and others).
      return Array.from(segmenter.segment(normalized),part=>part.segment)
        .filter(part=>part.trim().length>0);
    }catch{
      // Deterministic fallback when a BCP-47 locale is unavailable.
      return normalized.match(/[\p{L}\p{M}\p{N}]+|[^\s]/gu)??[];
    }
  };
  // Structural markers survive serialized whole-work inference as one token,
  // so callers can reproduce the exact incremental token stream.
  const segments=text.split(NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN);
  if(segments.length===1)return tokenizeSegment(text);
  const tokens:string[]=[];
  for(let index=0;index<segments.length;index++){
    tokens.push(...tokenizeSegment(segments[index]!));
    if(index<segments.length-1)tokens.push(NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN);
  }
  return tokens;
}
/**
 * Down-samples lexical content without ever dropping structural span boundaries.
 * If the boundary metadata alone exhausts the budget, fail closed rather than
 * silently converting a segmented narrative into an apparently flat sequence.
 */
function sampleTokensPreservingNarrativeBoundaries(tokens: readonly string[], maxTokens: number): string[] {
  invariant(Number.isSafeInteger(maxTokens) && maxTokens >= 1,
    "Presupuesto de tokens inválido para conservar fronteras narrativas.");
  if (tokens.length <= maxTokens) return [...tokens];
  const boundaryIndices: number[] = [];
  const contentIndices: number[] = [];
  for (let index = 0; index < tokens.length; index += 1) {
    if (tokens[index] === NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN) boundaryIndices.push(index);
    else contentIndices.push(index);
  }
  invariant(boundaryIndices.length < maxTokens,
    "El presupuesto no permite conservar todas las fronteras narrativas y al menos un token de contenido.");
  const contentBudget = maxTokens - boundaryIndices.length;
  const selected = new Set<number>(boundaryIndices);
  if (contentIndices.length <= contentBudget) {
    for (const index of contentIndices) selected.add(index);
  } else if (contentBudget === 1) {
    selected.add(contentIndices[Math.floor((contentIndices.length - 1) / 2)]!);
  } else {
    for (let index = 0; index < contentBudget; index += 1) {
      const sourceIndex = Math.round(index * (contentIndices.length - 1) / (contentBudget - 1));
      selected.add(contentIndices[sourceIndex]!);
    }
  }
  return tokens.filter((_token, index) => selected.has(index));
}

/** Keeps the most recent prior content while retaining every prior span boundary. */
function sampleRecentTokensPreservingNarrativeBoundaries(tokens: readonly string[], maxTokens: number): string[] {
  invariant(Number.isSafeInteger(maxTokens) && maxTokens >= 0,
    "Presupuesto de contexto previo inválido.");
  if (tokens.length <= maxTokens) return [...tokens];
  const boundaryIndices: number[] = [];
  const contentIndices: number[] = [];
  for (let index = 0; index < tokens.length; index += 1) {
    if (tokens[index] === NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN) boundaryIndices.push(index);
    else contentIndices.push(index);
  }
  invariant(boundaryIndices.length < maxTokens,
    "El presupuesto de contexto previo no permite conservar todas las fronteras narrativas y contenido.");
  const contentBudget = maxTokens - boundaryIndices.length;
  const selected = new Set<number>(boundaryIndices);
  for (const index of contentIndices.slice(-contentBudget)) selected.add(index);
  return tokens.filter((_token, index) => selected.has(index));
}

function tokenize(text: string, maxTokens: number, locale = "und"): string[] {
  return sampleTokensPreservingNarrativeBoundaries(tokenizeComplete(text, locale), maxTokens);
}

export function sampleNarrativeContextTokens(
  priorContext: string,
  currentText: string,
  maxTokens: number,
  locale = "und"
): readonly string[] {
  invariant(typeof priorContext === "string" && typeof currentText === "string" &&
    currentText.trim().length > 0 && Number.isSafeInteger(maxTokens) &&
    maxTokens >= 2 && maxTokens <= 256, "Contexto o límite de muestreo inválido.");
  const prior = tokenizeComplete(priorContext, locale);
  const currentTokens = tokenizeComplete(currentText, locale);
  // The two arguments represent adjacent spans. Add their structural boundary
  // unless the serialized input already carries it at either side of the join.
  const current = prior.length > 0 && prior.at(-1) !== NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN &&
    currentTokens[0] !== NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN
    ? [NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN, ...currentTokens]
    : currentTokens;
  if (prior.length === 0) {
    return Object.freeze(current.length <= maxTokens
      ? current
      : tokenize(currentText, maxTokens, locale));
  }

  // Reserve space for every structural boundary in both prior and current spans.
  // A boundary that cannot fit is a hard budget error, never a silently dropped cue.
  const priorBoundaries=prior.filter(token=>token===NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN).length;
  const currentBoundaries=current.filter(token=>token===NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN).length;
  const priorContent=prior.length-priorBoundaries;
  const currentContent=current.length-currentBoundaries;
  const priorMinimum=prior.length===0?0:priorBoundaries+(priorContent>0?1:0);
  const currentMinimum=current.length===0?0:currentBoundaries+(currentContent>0?1:0);
  invariant(priorMinimum+currentMinimum<=maxTokens,
    "El presupuesto no permite conservar las fronteras y contenido de ambos contextos narrativos.");

  // Reserve up to one third of the content budget for recent history, after
  // accounting for structural markers which must survive sampling.
  const contentBudget=maxTokens-priorBoundaries-currentBoundaries;
  const preferredPriorContentBudget=priorContent===0||contentBudget<=1
    ?0:Math.min(priorContent,Math.max(1,Math.floor(contentBudget/3)));
  let priorBudget=Math.min(prior.length,
    Math.max(priorMinimum,preferredPriorContentBudget+priorBoundaries),
    maxTokens-currentMinimum);
  let currentBudget=maxTokens-priorBudget;
  if(currentBudget<currentMinimum){
    priorBudget=maxTokens-currentMinimum;
    currentBudget=currentMinimum;
  }
  const selectedCurrent=sampleTokensPreservingNarrativeBoundaries(current,currentBudget);
  // If the current span is short, unused capacity flows back to recent history.
  const remainingPriorBudget=maxTokens-selectedCurrent.length;
  const selectedPrior=sampleRecentTokensPreservingNarrativeBoundaries(prior,remainingPriorBudget);
  return Object.freeze([...selectedPrior,...selectedCurrent]);
}
function languageConditionTokens(language: string, variant: string): readonly string[] {
  return Object.freeze(["<language:" + language + ">", "<variant:" + variant + ">"]);
}
export function sampleNarrativeSequenceTokens(text: string, maxTokens: number, locale = "und"): readonly string[] {
  invariant(typeof text === "string" && Number.isSafeInteger(maxTokens) && maxTokens >= 8 && maxTokens <= 256,
    "Texto o límite de muestreo inválido.");
  return Object.freeze(tokenize(text, maxTokens, locale));
}
function tokenVector(token: string, size: number, seed: number): number[] {
  const result = new Array<number>(size).fill(0);
  const add = (feature: string, weight: number) => {
    const h = hash(seed.toString(36) + ":" + feature);
    const i = h % size;
    result[i] = result[i]! + ((h & 1) === 0 ? weight : -weight);
  };
  add("w:" + token, 1);
  const chars = Array.from("^" + token + "$");
  for (let n = 2; n <= 3; n += 1) for (let i = 0; i + n <= chars.length; i += 1) add("c:" + chars.slice(i, i+n).join(""), 0.3);
  const norm = Math.sqrt(result.reduce((sum,x)=>sum+x*x,0)) || 1;
  return result.map(x=>x/norm);
}
function logistic(value:number):number {
  return value>=0?1/(1+Math.exp(-value)):Math.exp(value)/(1+Math.exp(value));
}
/** Counts candidate and retention-gate input/recurrent projections for each token. */
function recurrentGateAndCandidateOperations(tokenSteps:number,tokenSize:number,hiddenSize:number):number {
  return 4*tokenSteps*hiddenSize*(tokenSize+hiddenSize);
}
function softmax(logits: readonly number[]): number[] {
  const max = Math.max(...logits);
  const exps = logits.map(x=>Math.exp(Math.max(-40,Math.min(40,x-max))));
  const sum = exps.reduce((a,b)=>a+b,0) || 1;
  return exps.map(x=>x/sum);
}
/**
 * Removes the class-prior distortion introduced by weighted cross-entropy.
 * Training keeps weighted loss; inference and calibration recover the
 * unweighted posterior by subtracting log(classWeight) from each logit.
 */
export function correctClassWeightedProbabilities(
  labels: readonly string[],
  logits: readonly number[],
  task: NarrativeNeuralTask,
  classLossWeights: Readonly<Record<string, number>>
): readonly number[] {
  invariant(Array.isArray(labels) && labels.length > 1 && labels.length === logits.length &&
    labels.every(label => typeof label === "string" && label.length > 0 && label.trim() === label) &&
    new Set(labels).size === labels.length && logits.every(Number.isFinite) &&
    classLossWeights && typeof classLossWeights === "object",
    "Logits, etiquetas o pesos de clase inválidos.");
  const corrected = logits.map((logit, index) => {
    const key = task + ":" + labels[index]!;
    const weight = classLossWeights[key];
    invariant(typeof weight === "number" && Number.isFinite(weight) && weight > 0,
      "Peso de clase ausente o inválido para " + key + ".");
    return logit - Math.log(weight);
  });
  return Object.freeze(softmax(corrected));
}

function freeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value as Record<string,unknown>)) freeze(child);
  }
  return value;
}
/** Stable work-count key; local IDs remain source-scoped, reviewed canonical IDs merge editions. */
function workSupportIdentity(provenance:Pick<NarrativeNeuralProvenance,"sourceId"|"workId"|"canonicalWorkId">):string {
  return provenance.canonicalWorkId===undefined
    ?JSON.stringify(["source-work",provenance.sourceId,provenance.workId])
    :JSON.stringify(["canonical-work",provenance.canonicalWorkId]);
}
function workIdentityHashes(provenance:Pick<NarrativeNeuralProvenance,"sourceId"|"workId"|"canonicalWorkId">):string[]{
  const identities=[
    "comprension30-task-source-work-v2\u0000"+provenance.sourceId+"\u0000"+provenance.workId
  ];
  if(provenance.canonicalWorkId!==undefined)
    identities.push("comprension30-task-canonical-work-v2\u0000"+provenance.canonicalWorkId);
  return identities.map(hashNarrativeNeuralIdentity);
}

/** A narrative chain is local to its source edition and exact language variant. */
/** Stable local identity for a single evaluation/inference pass over one source work. */
function memoryIdentityForExample(example: NarrativeNeuralExample): string {
  return JSON.stringify([
    example.provenance.sourceId,
    example.provenance.release,
    example.provenance.workId,
    example.language,
    example.variant,
    example.continuity?.continuityId ?? example.id
  ]);
}

function continuityGroupKey(example: NarrativeNeuralExample): string {
  invariant(example.continuity!==undefined,"Falta continuidad narrativa.");
  return JSON.stringify([
    example.provenance.sourceId,
    example.provenance.release,
    example.provenance.workId,
    example.language,
    example.variant,
    example.continuity.continuityId
  ]);
}

/**
 * Orders spans only from explicit source offsets or a single span per chapter.
 * Input-array order is not evidence of narrative order; ambiguous chapters fail closed.
 */
function orderNarrativeContinuityChunks<T extends { readonly offset?: number; readonly order: number }>(
  chunks: Iterable<T>
): T[] {
  const values=[...chunks];
  const offsetCount=values.filter(chunk=>chunk.offset!==undefined).length;
  invariant(offsetCount===0||offsetCount===values.length,
    "No se pueden mezclar spans con y sin sequenceOffset dentro del mismo capítulo.");
  invariant(values.length<=1||offsetCount===values.length,
    "Múltiples spans de un mismo capítulo requieren sequenceOffset explícito para ordenar la continuidad.");
  return values.sort((a,b)=>
    a.offset!==undefined&&b.offset!==undefined?a.offset-b.offset:a.order-b.order);
}

function buildContinuityContexts(examples: readonly NarrativeNeuralExample[]): {
  readonly spansById: ReadonlyMap<string, readonly string[]>;
  readonly groups: number;
  readonly examples: number;
  readonly maximumDepth: number;
  readonly meanDepth: number;
} {
  type Chunk = { readonly text: string; readonly offset?: number; readonly order: number };
  const groups = new Map<string, Map<number, Map<string, Chunk>>>();
  for (const example of examples) {
    if (!example.continuity) continue;
    const groupKey=continuityGroupKey(example);
    let chapters = groups.get(groupKey);
    if (!chapters) { chapters = new Map(); groups.set(groupKey, chapters); }
    let chunks = chapters.get(example.continuity.sequenceIndex);
    if (!chunks) { chunks = new Map(); chapters.set(example.continuity.sequenceIndex, chunks); }
    const chunkKey = example.continuity.sequenceOffset === undefined
      ? "text:" + example.text
      : "offset:" + example.continuity.sequenceOffset;
    const prior = chunks.get(chunkKey);
    if (!prior) {
      chunks.set(chunkKey, {
        text: example.text,
        ...(example.continuity.sequenceOffset === undefined ? {} : { offset: example.continuity.sequenceOffset }),
        order: chunks.size
      });
    } else if (prior.text !== example.text || prior.offset !== example.continuity.sequenceOffset) {
      throw new TypeError("Un offset de origen no puede identificar dos spans narrativos distintos.");
    }
  }
  const ordered = (chunks: Map<string, Chunk>): Chunk[] =>
    orderNarrativeContinuityChunks(chunks.values());
  const spansById = new Map<string, readonly string[]>();
  let maximumDepth = 0;
  let depthSum = 0;
  let depthCount = 0;
  for (const example of examples) {
    if (!example.continuity) {
      spansById.set(example.id, Object.freeze([example.text]));
      continue;
    }
    const chapters = groups.get(continuityGroupKey(example))!;
    const priorChapters = [...chapters.entries()]
      .filter(([index]) => index < example.continuity!.sequenceIndex)
      .sort(([a], [b]) => a - b)
      .flatMap(([, chunks]) => ordered(chunks));
    const currentChapterPrior = ordered(chapters.get(example.continuity.sequenceIndex)!)
      .filter(chunk => example.continuity!.sequenceOffset !== undefined &&
        chunk.offset !== undefined && chunk.offset < example.continuity!.sequenceOffset);
    const context = [...priorChapters, ...currentChapterPrior].map(chunk => chunk.text);
    spansById.set(example.id,Object.freeze([...context,example.text]));
    const depth = context.length + 1;
    maximumDepth = Math.max(maximumDepth, depth);
    depthSum += depth;
    depthCount += 1;
  }
  return Object.freeze({
    spansById,
    groups: groups.size,
    examples: examples.filter(example => example.continuity !== undefined).length,
    maximumDepth,
    meanDepth: depthCount ? depthSum / depthCount : 0
  });
}

/**
 * Preflights a complete ordered narrative stream using the same locale and
 * span-boundary tokens as incremental inference. The budget is cumulative
 * across the work, not reset at every chapter.
 */
export function estimateNarrativeNeuralMemorySpanCost(
  spans:readonly string[],
  tokenSize:number,
  hiddenSize:number,
  variant:string
):Readonly<{tokenSteps:number;operations:number}>{
  invariant(Array.isArray(spans)&&spans.length>0,
    "Una secuencia de memoria debe contener al menos un span.");
  invariant(Number.isSafeInteger(tokenSize)&&tokenSize>=8&&tokenSize<=2048&&
    Number.isSafeInteger(hiddenSize)&&hiddenSize>=8&&hiddenSize<=128,
    "Dimensiones inválidas para estimar el coste de memoria narrativa.");
  invariant(typeof variant==="string"&&variant.length>0&&variant.trim()===variant,
    "La variante debe ser canónica para estimar el coste de memoria.");
  let tokenSteps=2;
  for(let index=0;index<spans.length;index++){
    const span=spans[index]!;
    invariant(typeof span==="string"&&span.trim().length>0&&
      span.length<=NARRATIVE_NEURAL_SEQUENCE_MAX_DOCUMENT_CHARS,
      "Span vacío o demasiado largo en la secuencia de memoria.");
    const spanTokens=tokenizeComplete(span,variant);
    invariant(spanTokens.length>0,"Un span de memoria no contiene tokens.");
    tokenSteps+=spanTokens.length+(index===0?0:1);
    const operations=recurrentGateAndCandidateOperations(tokenSteps,tokenSize,hiddenSize);
    invariant(Number.isSafeInteger(operations)&&operations<=NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,
      "La secuencia completa de memoria excede el presupuesto acumulado de inferencia; dividirla en obras o lotes menores.");
  }
  return Object.freeze({
    tokenSteps,
    operations:recurrentGateAndCandidateOperations(tokenSteps,tokenSize,hiddenSize)
  });
}

function advanceMemoryOverNarrativeSpans(
  engine:NarrativeNeuralSequenceEngine,
  spans:readonly string[],
  language:string,
  variant:string,
  continuityId:string
):NarrativeNeuralSequenceMemoryState {
  invariant(Array.isArray(spans)&&spans.length>0,
    "Una evaluación narrativa debe conservar al menos un span de origen.");
  const artifact=engine.exportArtifact();
  estimateNarrativeNeuralMemorySpanCost(spans,artifact.tokenSize,artifact.hiddenSize,variant);
  let state:NarrativeNeuralSequenceMemoryState|undefined;
  for(const span of spans){
    state=engine.advanceMemory(span,language,variant,state,continuityId);
  }
  invariant(state!==undefined,"No se pudo reconstruir el estado de memoria de la obra.");
  return state;
}

interface NarrativeNeuralTrainingChunk {
  readonly text: string;
  readonly sequenceIndex: number;
  readonly offset?: number;
  readonly order: number;
  readonly exampleIndexes: readonly number[];
}
interface NarrativeNeuralTrainingSequence {
  readonly key: string;
  readonly hasContinuity: boolean;
  readonly chunks: readonly NarrativeNeuralTrainingChunk[];
}

/**
 * Build source-ordered streams. All task labels attached to the same source
 * span share one forward state; recurrent state is carried to the next span.
 * Work/edition/locale identity is the same composite used by BPTT context.
 */
function buildNarrativeNeuralTrainingSequences(
  examples: readonly NarrativeNeuralExample[]
): readonly NarrativeNeuralTrainingSequence[] {
  type MutableChunk = {
    text: string; sequenceIndex: number; offset?: number; order: number; exampleIndexes: number[];
  };
  type MutableSequence = {
    key: string; hasContinuity: boolean; chapters: Map<number, Map<string, MutableChunk>>;
  };
  const groups = new Map<string, MutableSequence>();
  examples.forEach((example, exampleIndex) => {
    const hasContinuity = example.continuity !== undefined;
    const key = hasContinuity ? continuityGroupKey(example) : JSON.stringify(["independent",example.id]);
    let sequence = groups.get(key);
    if (!sequence) {
      sequence = {key,hasContinuity,chapters:new Map()};
      groups.set(key,sequence);
    }
    const sequenceIndex = example.continuity?.sequenceIndex ?? 0;
    let chapter = sequence.chapters.get(sequenceIndex);
    if (!chapter) {
      chapter = new Map();
      sequence.chapters.set(sequenceIndex,chapter);
    }
    const offset = example.continuity?.sequenceOffset;
    const chunkKey = hasContinuity
      ? (offset === undefined ? "text:"+example.text : "offset:"+offset)
      : "single:"+example.id;
    const previous = chapter.get(chunkKey);
    if (!previous) {
      chapter.set(chunkKey,{
        text:example.text,sequenceIndex,
        ...(offset===undefined?{}:{offset}),
        order:chapter.size,exampleIndexes:[exampleIndex]
      });
    } else {
      if (previous.text!==example.text || previous.offset!==offset) {
        throw new TypeError("Un offset de origen no puede identificar dos spans narrativos distintos.");
      }
      previous.exampleIndexes.push(exampleIndex);
    }
  });
  const result: NarrativeNeuralTrainingSequence[] = [];
  for (const sequence of groups.values()) {
    const chunks = [...sequence.chapters.entries()]
      .sort(([a],[b])=>a-b)
      .flatMap(([,chapter])=>orderNarrativeContinuityChunks(chapter.values()));
    result.push(Object.freeze({
      key:sequence.key,
      hasContinuity:sequence.hasContinuity,
      chunks:Object.freeze(chunks.map(chunk=>Object.freeze({
        text:chunk.text,sequenceIndex:chunk.sequenceIndex,
        ...(chunk.offset===undefined?{}:{offset:chunk.offset}),
        order:chunk.order,exampleIndexes:Object.freeze([...chunk.exampleIndexes])
      })))
    }));
  }
  return Object.freeze(result);
}

export class NarrativeNeuralSequenceEngine {
  readonly #artifact: NarrativeNeuralSequenceArtifact;
  readonly #encoderModelVersion: string;
  readonly #memoryModelVersion: string;
  private constructor(artifact: NarrativeNeuralSequenceArtifact) {
    this.#artifact = freeze(artifact);
    const encoderIdentity=JSON.stringify({
      version:artifact.version,architecture:artifact.architecture,tokenSize:artifact.tokenSize,
      hiddenSize:artifact.hiddenSize,maxTokens:artifact.maxTokens,bpttTokens:artifact.bpttTokens,seed:artifact.seed,
      inputWeights:artifact.inputWeights,recurrentWeights:artifact.recurrentWeights,
      recurrentBias:artifact.recurrentBias,recurrentCarryBias:artifact.recurrentCarryBias,
      recurrentCarryInputWeights:artifact.recurrentCarryInputWeights,
      recurrentCarryRecurrentWeights:artifact.recurrentCarryRecurrentWeights,
      languageVariants:artifact.training.languageVariants
    });
    // Checkpoint identity gates retrieval-state reuse and joint-training inputs.
    // Use the shared SHA-256 identity rather than a pair of 32-bit non-cryptographic hashes.
    this.#encoderModelVersion=artifact.version+"@"+hashNarrativeNeuralIdentity(encoderIdentity);
    const identity = JSON.stringify({
      version: artifact.version, architecture: artifact.architecture, tokenSize: artifact.tokenSize,
      hiddenSize: artifact.hiddenSize, maxTokens: artifact.maxTokens, bpttTokens: artifact.bpttTokens, seed: artifact.seed,
      inputWeights: artifact.inputWeights, recurrentWeights: artifact.recurrentWeights,
      recurrentBias: artifact.recurrentBias, recurrentCarryBias:artifact.recurrentCarryBias,
      recurrentCarryInputWeights:artifact.recurrentCarryInputWeights,
      recurrentCarryRecurrentWeights:artifact.recurrentCarryRecurrentWeights,
      heads: artifact.heads, headCompatibility:artifact.headCompatibility,
      decisionThresholds: artifact.decisionThresholds,
      decisionCalibrationWorkHashes:artifact.decisionCalibrationWorkHashes,
      classLossWeights:artifact.training.classLossWeights,
      languageVariants:artifact.training.languageVariants,
      taskLanguageVariantLabelWorkSupport: artifact.training.taskLanguageVariantLabelWorkSupport
    });
    this.#memoryModelVersion = artifact.version + "@" + hashNarrativeNeuralIdentity(identity);
  }
  /** Identity of recurrent tokenization/weights only; task-head changes do not invalidate retrieval vectors. */
  get encoderModelVersion(): string { return this.#encoderModelVersion; }
  /** Exact sequence checkpoint identity, including heads and calibration metadata. */
  get memoryModelVersion(): string { return this.#memoryModelVersion; }

  static train(examples: readonly NarrativeNeuralExample[], config: NarrativeNeuralSequenceConfig = {}): NarrativeNeuralSequenceEngine {
    invariant(Array.isArray(examples) && examples.length >= 16 && examples.length <= 25000, "Se requieren entre 16 y 25.000 ejemplos.");
    validateExternalExamples(examples);
    const tokenSize=config.tokenSize ?? 64, hiddenSize=config.hiddenSize ?? 48, maxTokens=config.maxTokens ?? 96;
    const bpttTokens=config.bpttTokens ?? Math.min(512,maxTokens*2);
    const epochs=config.epochs ?? 8, learningRate=config.learningRate ?? 0.025, seed=config.seed ?? 301206;
    const gradientClipNorm=config.gradientClipNorm ?? 5;
    const classLossWeightExponent=config.classLossWeightExponent ?? NARRATIVE_NEURAL_CLASS_LOSS_WEIGHT_EXPONENT;
    const suppliedTaskExponents=config.classLossWeightExponentByTask ?? {};
    invariant(suppliedTaskExponents && typeof suppliedTaskExponents === "object" &&
      !Array.isArray(suppliedTaskExponents) &&
      Object.keys(suppliedTaskExponents).every(task =>
        NARRATIVE_NEURAL_SEQUENCE_TASKS.includes(task as NarrativeNeuralTask)),
      "classLossWeightExponentByTask contiene una tarea no admitida.");
    const classLossWeightExponentByTask=Object.fromEntries(
      NARRATIVE_NEURAL_SEQUENCE_TASKS.map(task=>[
        task,
        suppliedTaskExponents[task] ?? classLossWeightExponent
      ])
    ) as Record<NarrativeNeuralTask,number>;
    invariant(Number.isSafeInteger(tokenSize) && tokenSize>=16 && tokenSize<=256, "tokenSize fuera de rango.");
    invariant(Number.isSafeInteger(hiddenSize) && hiddenSize>=8 && hiddenSize<=256, "hiddenSize fuera de rango.");
    invariant(Number.isSafeInteger(maxTokens) && maxTokens>=8 && maxTokens<=256, "maxTokens fuera de rango.");
    invariant(Number.isSafeInteger(bpttTokens) && bpttTokens>=8 && bpttTokens<=2048, "bpttTokens debe estar entre 8 y 2.048.");
    invariant(Number.isSafeInteger(epochs) && epochs>=1 && epochs<=100, "epochs fuera de rango.");
    invariant(Number.isFinite(learningRate) && learningRate>0 && learningRate<=0.5, "learningRate fuera de rango.");
    invariant(Number.isFinite(gradientClipNorm) && gradientClipNorm>=0.01 && gradientClipNorm<=100,
      "gradientClipNorm debe estar entre 0.01 y 100.");
    invariant(Number.isFinite(classLossWeightExponent) && classLossWeightExponent>=0 && classLossWeightExponent<=2,
      "classLossWeightExponent debe estar entre 0 y 2.");
    invariant(Object.entries(classLossWeightExponentByTask).every(([task,exponent])=>
      NARRATIVE_NEURAL_SEQUENCE_TASKS.includes(task as NarrativeNeuralTask) &&
      Number.isFinite(exponent) && exponent>=0 && exponent<=2),
      "Cada classLossWeightExponentByTask debe estar entre 0 y 2.");

    const ids=new Set<string>(), workHashes=new Set<string>(), labels=new Map<string,Set<string>>();
    const taskLocaleLabelWorks=new Map<string,Map<string,Set<string>>>();
    const taskCounts:Record<string,number>={}, labelCounts:Record<string,number>={};
    const provenanceCounts:Record<string,number>={"external-corpus":0,"project-original":0,"synthetic-test":0};
    for (const ex of examples) {
      validate(ex,"train");
      invariant(!ids.has(ex.id),"ID de entrenamiento duplicado: "+ex.id); ids.add(ex.id);
      for(const identity of workIdentityHashes(ex.provenance))workHashes.add(identity);
      const set=labels.get(ex.task) ?? new Set<string>(); set.add(ex.label); labels.set(ex.task,set);
      taskCounts[ex.task]=(taskCounts[ex.task] ?? 0)+1;
      labelCounts[ex.task+":"+ex.label]=(labelCounts[ex.task+":"+ex.label] ?? 0)+1;
      const taskLocaleKey=JSON.stringify([ex.task,ex.language,ex.variant]);
      const localeLabels=taskLocaleLabelWorks.get(taskLocaleKey) ?? new Map<string,Set<string>>();
      const labelWorks=localeLabels.get(ex.label) ?? new Set<string>();
      labelWorks.add(workSupportIdentity(ex.provenance));
      localeLabels.set(ex.label,labelWorks);
      taskLocaleLabelWorks.set(taskLocaleKey,localeLabels);
      provenanceCounts[ex.provenance.origin]=(provenanceCounts[ex.provenance.origin] ?? 0)+1;
      if (ex.provenance.origin==="synthetic-test" && config.allowSyntheticTestData!==true) {
        throw new TypeError("Datos sintéticos solo permitidos con allowSyntheticTestData=true.");
      }
    }
    const missing=NARRATIVE_NEURAL_SEQUENCE_TASKS.filter(task=>!labels.has(task) || labels.get(task)!.size<2);
    invariant(missing.length===0,"Faltan tareas o clases para: "+missing.join(", "));
    const totalTaskExamples=Object.values(taskCounts).reduce((sum,count)=>sum+count,0);
    const rawTaskWeights=Object.fromEntries(Object.entries(taskCounts).map(([task,count])=>[task,Math.sqrt(totalTaskExamples/(labels.size*count))]));
    const meanTaskWeight=Object.entries(rawTaskWeights).reduce((sum,[task,weight])=>sum+taskCounts[task]!*weight,0)/totalTaskExamples;
    const taskLossWeights=Object.fromEntries(Object.entries(rawTaskWeights).map(([task,weight])=>[task,weight/meanTaskWeight]));
    const classLossWeights:Record<string,number>={};
    for(const [task,taskLabels] of labels){
      const uncappedRaw=Object.fromEntries([...taskLabels].map(label=>{
        const key=task+":"+label;
        return [key,Math.pow(taskCounts[task]!/(taskLabels.size*labelCounts[key]!),classLossWeightExponentByTask[task as NarrativeNeuralTask])];
      }));
      const maximumRaw=Math.max(...Object.values(uncappedRaw));
      const minimumAllowed=maximumRaw/NARRATIVE_NEURAL_MAX_CLASS_LOSS_WEIGHT_RATIO;
      const raw=Object.fromEntries(Object.entries(uncappedRaw).map(([key,weight])=>[key,Math.max(weight,minimumAllowed)]));
      const mean=[...taskLabels].reduce((sum,label)=>{
        const key=task+":"+label;
        return sum+labelCounts[key]!*raw[key]!;
      },0)/taskCounts[task]!;
      for(const label of taskLabels){
        const key=task+":"+label;
        classLossWeights[key]=raw[key]!/mean;
      }
    }
    const random=rng(seed);
    const inputWeights=Array.from({length:hiddenSize},()=>Array.from({length:tokenSize},()=> (random()*2-1)*0.08));
    const recurrentWeights=Array.from({length:hiddenSize},()=>Array.from({length:hiddenSize},()=> (random()*2-1)*0.025));
    const recurrentBias=new Array<number>(hiddenSize).fill(0);
    const initialCarryBias=Math.log(NARRATIVE_NEURAL_STATE_CARRY_RATE_INITIAL/
      (1-NARRATIVE_NEURAL_STATE_CARRY_RATE_INITIAL));
    const recurrentCarryBias=new Array<number>(hiddenSize).fill(initialCarryBias);
    // A separate deterministic stream prevents gate initialization from changing
    // the legacy encoder/head initialization. Small projections break the zero-gate
    // symmetry while keeping the 0.8 retention prior as the dominant initial term.
    const gateRandom=rng(seed ^ 0x6d2b79f5);
    const recurrentCarryInputWeights=Array.from({length:hiddenSize},()=>
      Array.from({length:tokenSize},()=>(gateRandom()*2-1)*NARRATIVE_NEURAL_STATE_CARRY_INPUT_INITIAL_SCALE));
    const recurrentCarryRecurrentWeights=Array.from({length:hiddenSize},()=>
      Array.from({length:hiddenSize},()=>(gateRandom()*2-1)*NARRATIVE_NEURAL_STATE_CARRY_RECURRENT_INITIAL_SCALE));
    const heads:Record<string,SequenceHead>={};
    for (const [task,set] of labels) {
      const sorted=[...set].sort();
      heads[task]={labels:sorted,weights:sorted.map(()=>Array.from({length:hiddenSize},()=> (random()*2-1)*0.04)),bias:new Array<number>(sorted.length).fill(0)};
    }
    const continuityContext=buildContinuityContexts(examples);
    const trainingSequences=buildNarrativeNeuralTrainingSequences(examples);
    const preparedSequences=trainingSequences.map(sequence=>Object.freeze({
      key:sequence.key,
      hasContinuity:sequence.hasContinuity,
      chunks:Object.freeze(sequence.chunks.map((chunk,chunkIndex)=>Object.freeze({
        ...chunk,
        // Match incremental inference: locale sentinels condition the work once,
        // not every chapter/span in the same recurrent continuity.
        vectors:Object.freeze([
          ...(chunkIndex===0?languageConditionTokens(
            examples[chunk.exampleIndexes[0]!]!.language,
            examples[chunk.exampleIndexes[0]!]!.variant
          ):[]),
          ...(chunkIndex===0?[]:[NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN]),
          ...tokenizeComplete(chunk.text,examples[chunk.exampleIndexes[0]!]!.variant)
        ].map(token=>tokenVector(token,tokenSize,seed)))
      })))
    }));
    const statefulContinuitySequences=preparedSequences.filter(sequence=>sequence.hasContinuity).length;
    const statefulContinuityChunks=preparedSequences
      .filter(sequence=>sequence.hasContinuity)
      .reduce((sum,sequence)=>sum+sequence.chunks.length,0);
    const statefulTokensPerEpoch=preparedSequences.reduce((sum,sequence)=>
      sum+sequence.chunks.reduce((chunkSum,chunk)=>chunkSum+chunk.vectors.length,0),0);
    // BPTT windows partition each complete work stream. Only windows containing
    // at least one supervised span-end can contribute gradients; their token
    // counts are known before training and provide an exact recurrent-cost bound.
    const bpttWindowStats=preparedSequences.reduce((aggregate,sequence)=>{
      const chunkEnds:number[]=[];
      let sequenceTokens=0;
      for(const chunk of sequence.chunks){
        sequenceTokens+=chunk.vectors.length;
        chunkEnds.push(sequenceTokens);
      }
      for(let start=0;start<sequenceTokens;start+=bpttTokens){
        const end=Math.min(sequenceTokens,start+bpttTokens);
        if(chunkEnds.some(boundary=>boundary>start&&boundary<=end)){
          aggregate.windows+=1;
          aggregate.tokenSteps+=end-start;
        }
      }
      return aggregate;
    },{windows:0,tokenSteps:0});
    const truncatedBpttSegmentsPerEpoch=bpttWindowStats.windows;
    const bpttWindowTokenStepsPerEpoch=bpttWindowStats.tokenSteps;
    // Forward processes every source token. Backward is limited to supervised
    // windows and can now cross chapter/span boundaries.
    const sampledExamples=0;
    const totalTokens=statefulTokensPerEpoch;
    const retainedTokens=statefulTokensPerEpoch;
    const trainingOperations=recurrentGateAndCandidateOperations(
      statefulTokensPerEpoch+bpttWindowTokenStepsPerEpoch,tokenSize,hiddenSize)*epochs;
    invariant(Number.isSafeInteger(trainingOperations)&&
      trainingOperations<=NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,
      "El presupuesto de forward+BPTT excede el máximo: operations="+trainingOperations+
      ", limit="+NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS+
      ", statefulTokensPerEpoch="+statefulTokensPerEpoch+
      ", bpttWindowTokenStepsPerEpoch="+bpttWindowTokenStepsPerEpoch+
      ", tokenSize="+tokenSize+", hiddenSize="+hiddenSize+", epochs="+epochs+
      "; reducir epochs/tamaño o preparar spans más pequeños.");
    let finalLoss=0;
    let gradientNormSum=0,gradientNormMax=0,gradientWindows=0,gradientClippedWindows=0;
    let crossChunkBpttTokenStepsPerEpoch=0;
    for(let epoch=0;epoch<epochs;epoch+=1){
      // Shuffle complete works only. Chapter/span order inside each work is preserved.
      const order=preparedSequences.map((_,index)=>index);
      for(let i=order.length-1;i>0;i-=1){
        const j=Math.floor(random()*(i+1));
        [order[i],order[j]]=[order[j]!,order[i]!];
      }
      let epochLoss=0;
      let epochCrossChunkBpttTokenSteps=0;
      for(const sequenceIndex of order){
        const sequence=preparedSequences[sequenceIndex]!;
        let recurrentState=new Array<number>(hiddenSize).fill(0);
        type BpttStep={
          readonly x:readonly number[];
          readonly state:number[];
          readonly candidate:number[];
          readonly carryRate:number[];
          readonly directHiddenDelta:number[];
          readonly chunkIndex:number;
        };
        let window:BpttStep[]=[];
        let windowInitialState=[...recurrentState];
        let windowLabels=0;
        let windowLoss=0;
        let windowHeadGradients=new Map<NarrativeNeuralTask,{weights:number[][];bias:number[]}>();

        const flushBpttWindow=()=>{
          if(window.length===0)return;
          if(windowLabels>0){
            const gradInput=Array.from({length:hiddenSize},()=>new Array<number>(tokenSize).fill(0));
            const gradRecurrent=Array.from({length:hiddenSize},()=>new Array<number>(hiddenSize).fill(0));
            const gradRecurrentBias=new Array<number>(hiddenSize).fill(0);
            const gradRecurrentCarryBias=new Array<number>(hiddenSize).fill(0);
            const gradRecurrentCarryInput=Array.from({length:hiddenSize},()=>new Array<number>(tokenSize).fill(0));
            const gradRecurrentCarryRecurrent=Array.from({length:hiddenSize},()=>new Array<number>(hiddenSize).fill(0));
            let backDelta=new Array<number>(hiddenSize).fill(0);

            // Direct loss gradients may originate at several span ends. Reverse
            // recurrence carries each later loss into earlier chapters in-window.
            for(let time=window.length-1;time>=0;time-=1){
              const step=window[time]!;
              const candidate=step.candidate;
              const carryRate=step.carryRate;
              const prior=time===0?windowInitialState:window[time-1]!.state;
              const x=step.x;
              const totalDelta=backDelta.map((value,h)=>value+step.directHiddenDelta[h]!);
              const delta=totalDelta.map((value,h)=>
                value*(1-carryRate[h]!)*(1-candidate[h]!*candidate[h]!));
              const carryDelta=totalDelta.map((value,h)=>
                value*(prior[h]!-candidate[h]!)*carryRate[h]!*(1-carryRate[h]!));

              for(let h=0;h<hiddenSize;h+=1){
                gradRecurrentCarryBias[h]=gradRecurrentCarryBias[h]!+carryDelta[h]!;
                for(let i=0;i<tokenSize;i+=1)
                  gradRecurrentCarryInput[h]![i]=gradRecurrentCarryInput[h]![i]!+carryDelta[h]!*x[i]!;
                for(let j=0;j<hiddenSize;j+=1)
                  gradRecurrentCarryRecurrent[h]![j]=gradRecurrentCarryRecurrent[h]![j]!+carryDelta[h]!*prior[j]!;
                gradRecurrentBias[h]=gradRecurrentBias[h]!+delta[h]!;
                for(let i=0;i<tokenSize;i+=1){
                  gradInput[h]![i]=gradInput[h]![i]!+delta[h]!*x[i]!;
                }
                for(let j=0;j<hiddenSize;j+=1){
                  gradRecurrent[h]![j]=gradRecurrent[h]![j]!+delta[h]!*prior[j]!;
                }
              }
              const priorDelta=new Array<number>(hiddenSize).fill(0);
              for(let j=0;j<hiddenSize;j+=1){
                priorDelta[j]=totalDelta[j]!*carryRate[j]!;
                for(let h=0;h<hiddenSize;h+=1){
                  priorDelta[j]=priorDelta[j]!+recurrentWeights[h]![j]!*delta[h]!+
                    recurrentCarryRecurrentWeights[h]![j]!*carryDelta[h]!;
                }
              }
              backDelta=priorDelta;
            }

            // Clip the mean gradient, not the accumulated sum. The update below
            // divides by windowLabels; clipping the sum first makes the effective
            // threshold shrink with batch size and changes the update when identical
            // supervision is duplicated. Normalize the norm by the same denominator
            // while retaining one global vector across encoder and all task heads.
            let gradientNormSquared=0;
            const accumulateNorm=(values:readonly number[])=>{
              for(const value of values)gradientNormSquared+=value*value;
            };
            for(let h=0;h<hiddenSize;h+=1){
              accumulateNorm(gradInput[h]!);
              accumulateNorm(gradRecurrent[h]!);
            }
            accumulateNorm(gradRecurrentBias);
            accumulateNorm(gradRecurrentCarryBias);
            for(const row of gradRecurrentCarryInput)accumulateNorm(row);
            for(const row of gradRecurrentCarryRecurrent)accumulateNorm(row);
            for(const gradients of windowHeadGradients.values()){
              for(const row of gradients.weights)accumulateNorm(row);
              accumulateNorm(gradients.bias);
            }
            const gradientNorm=Math.sqrt(gradientNormSquared)/windowLabels;
            invariant(Number.isFinite(gradientNorm),"Norma de gradiente no finita; se aborta la actualización del optimizador.");
            gradientNormSum+=gradientNorm;
            gradientNormMax=Math.max(gradientNormMax,gradientNorm);
            gradientWindows+=1;
            const gradientScale=gradientNorm>gradientClipNorm?gradientClipNorm/gradientNorm:1;
            if(gradientScale<1)gradientClippedWindows+=1;
            const updateScale=learningRate/windowLabels*gradientScale;
            for(let h=0;h<hiddenSize;h+=1){
              recurrentBias[h]=recurrentBias[h]!-updateScale*gradRecurrentBias[h]!;
              recurrentCarryBias[h]=recurrentCarryBias[h]!-updateScale*gradRecurrentCarryBias[h]!;
              for(let i=0;i<tokenSize;i+=1)
                recurrentCarryInputWeights[h]![i]=recurrentCarryInputWeights[h]![i]!-updateScale*gradRecurrentCarryInput[h]![i]!;
              for(let j=0;j<hiddenSize;j+=1)
                recurrentCarryRecurrentWeights[h]![j]=recurrentCarryRecurrentWeights[h]![j]!-updateScale*gradRecurrentCarryRecurrent[h]![j]!;
              for(let i=0;i<tokenSize;i+=1){
                inputWeights[h]![i]=inputWeights[h]![i]!-updateScale*gradInput[h]![i]!;
              }
              for(let j=0;j<hiddenSize;j+=1){
                recurrentWeights[h]![j]=recurrentWeights[h]![j]!-updateScale*gradRecurrent[h]![j]!;
              }
            }
            for(const [task,gradients] of windowHeadGradients){
              const head=heads[task]!;
              for(let output=0;output<head.labels.length;output+=1){
                for(let h=0;h<hiddenSize;h+=1){
                  head.weights[output]![h]=head.weights[output]![h]!-
                    updateScale*gradients.weights[output]![h]!;
                }
                head.bias[output]=head.bias[output]!-updateScale*gradients.bias[output]!;
              }
            }
            epochLoss+=windowLoss;
          }

          recurrentState=window[window.length-1]!.state;
          window=[];
          windowInitialState=[...recurrentState];
          windowLabels=0;
          windowLoss=0;
          windowHeadGradients=new Map<NarrativeNeuralTask,{weights:number[][];bias:number[]}>();
        };

        for(let chunkIndex=0;chunkIndex<sequence.chunks.length;chunkIndex+=1){
          const chunk=sequence.chunks[chunkIndex]!;
          invariant(chunk.vectors.length>0,"Un span recurrente no contiene tokens.");
          for(let tokenIndex=0;tokenIndex<chunk.vectors.length;tokenIndex+=1){
            const x=chunk.vectors[tokenIndex]!;
            if(window.length===0)windowInitialState=[...recurrentState];
            const state=new Array<number>(hiddenSize);
            const candidate=new Array<number>(hiddenSize);
            const carryRate=new Array<number>(hiddenSize);
            for(let h=0;h<hiddenSize;h+=1){
              let z=recurrentBias[h]!;
              for(let i=0;i<tokenSize;i+=1)z+=inputWeights[h]![i]!*x[i]!;
              for(let j=0;j<hiddenSize;j+=1)z+=recurrentWeights[h]![j]!*recurrentState[j]!;
              candidate[h]=Math.tanh(z);
              let gateZ=recurrentCarryBias[h]!;
              for(let i=0;i<tokenSize;i+=1)gateZ+=recurrentCarryInputWeights[h]![i]!*x[i]!;
              for(let j=0;j<hiddenSize;j+=1)gateZ+=recurrentCarryRecurrentWeights[h]![j]!*recurrentState[j]!;
              carryRate[h]=logistic(gateZ);
              const rate=carryRate[h]!;
              state[h]=rate*recurrentState[h]!+(1-rate)*candidate[h]!;
            }
            window.push({
              x,state,candidate,carryRate,
              directHiddenDelta:new Array<number>(hiddenSize).fill(0),
              chunkIndex
            });
            recurrentState=state;

            // Defer a flush on the final token until this span's supervised
            // loss has been attached to it. Mid-span windows remain detached.
            const isLastToken=tokenIndex===chunk.vectors.length-1;
            if(window.length>=bpttTokens&&!isLastToken)flushBpttWindow();
          }

          const finalState=recurrentState;
          const labelledExamples=chunk.exampleIndexes.length;
          invariant(labelledExamples>0,"Un span recurrente no tiene ejemplos supervisados.");
          const supervisedStep=window[window.length-1]!;
          const hiddenDelta=supervisedStep.directHiddenDelta;
          let chunkLoss=0;
          for(const exampleIndex of chunk.exampleIndexes){
            const example=examples[exampleIndex]!;
            const head=heads[example.task]!;
            const probabilities=softmax(head.weights.map((row,index)=>
              row.reduce((sum,weight,hiddenIndex)=>sum+weight*finalState[hiddenIndex]!,head.bias[index]!)));
            const target=head.labels.indexOf(example.label);
            invariant(target>=0,"Etiqueta ausente de la cabeza neuronal para "+example.task+"/"+example.label+".");
            const sampleWeight=taskLossWeights[example.task]!*classLossWeights[example.task+":"+example.label]!;
            chunkLoss-=sampleWeight*Math.log(Math.max(probabilities[target]!,1e-12));
            const outputDelta=probabilities.map((probability,index)=>
              (probability-(index===target?1:0))*sampleWeight);
            let gradients=windowHeadGradients.get(example.task);
            if(!gradients){
              gradients={
                weights:head.labels.map(()=>new Array<number>(hiddenSize).fill(0)),
                bias:new Array<number>(head.labels.length).fill(0)
              };
              windowHeadGradients.set(example.task,gradients);
            }
            for(let output=0;output<head.labels.length;output+=1){
              gradients.bias[output]=gradients.bias[output]!+outputDelta[output]!;
              for(let h=0;h<hiddenSize;h+=1){
                gradients.weights[output]![h]=gradients.weights[output]![h]!+
                  outputDelta[output]!*finalState[h]!;
                hiddenDelta[h]=hiddenDelta[h]!+outputDelta[output]!*head.weights[output]![h]!;
              }
            }
          }
          windowLabels+=labelledExamples;
          windowLoss+=chunkLoss;
          epochCrossChunkBpttTokenSteps+=window.reduce((sum,step)=>
            sum+(step.chunkIndex<chunkIndex?1:0),0);

          if(window.length>=bpttTokens)flushBpttWindow();
        }
        flushBpttWindow();
      }
      finalLoss=epochLoss/examples.length;
      crossChunkBpttTokenStepsPerEpoch=epochCrossChunkBpttTokenSteps;
    }
    let correct=0;
    const trainingAccuracyByTask:Record<string,{examples:number;correct:number;accuracy:number}>={};
    const retentionOverall=createRetentionGateDistribution();
    const retentionByTask=new Map<string,MutableRetentionGateDistribution>(
      NARRATIVE_NEURAL_SEQUENCE_TASKS.map(task=>[task,createRetentionGateDistribution()])
    );
    const retentionByLocale=new Map<string,MutableRetentionGateDistribution>(
      [...new Set(examples.map(example=>example.language+"/"+example.variant))]
        .map(locale=>[locale,createRetentionGateDistribution()])
    );
    for(const sequence of preparedSequences){
      let recurrentState=new Array<number>(hiddenSize).fill(0);
      for(const chunk of sequence.chunks){
        const chunkExamples=chunk.exampleIndexes.map(index=>examples[index]!);
        const tasksForChunk=[...new Set(chunkExamples.map(example=>example.task))];
        const localeForChunk=chunkExamples[0]!.language+"/"+chunkExamples[0]!.variant;
        recurrentState=thisForward(chunk.vectors,inputWeights,recurrentWeights,recurrentBias,
          recurrentCarryBias,recurrentCarryInputWeights,recurrentCarryRecurrentWeights,hiddenSize,recurrentState,
          rates=>{
            addRetentionGateRates(retentionOverall,rates);
            addRetentionGateRates(retentionByLocale.get(localeForChunk)!,rates);
            for(const task of tasksForChunk)addRetentionGateRates(retentionByTask.get(task)!,rates);
          });
        const finalState=recurrentState;
        for(const exampleIndex of chunk.exampleIndexes){
          const example=examples[exampleIndex]!,head=heads[example.task]!;
          const probabilities=correctClassWeightedProbabilities(head.labels,
            head.weights.map((row,index)=>row.reduce((sum,weight,hiddenIndex)=>
              sum+weight*finalState[hiddenIndex]!,head.bias[index]!)),example.task,classLossWeights);
          const matched=head.labels[probabilities.indexOf(Math.max(...probabilities))]===example.label;
          if(matched)correct+=1;
          const stats=trainingAccuracyByTask[example.task]??{examples:0,correct:0,accuracy:0};
          stats.examples+=1;
          if(matched)stats.correct+=1;
          stats.accuracy=stats.correct/stats.examples;
          trainingAccuracyByTask[example.task]=stats;
        }
      }
    }
    const taskLanguageVariantLabelWorkSupport=Object.fromEntries(
      [...taskLocaleLabelWorks.entries()]
        .sort(([a],[b])=>a<b?-1:a>b?1:0)
        .map(([key,labelsByWork])=>[
          key,
          Object.fromEntries([...labelsByWork.entries()]
            .sort(([a],[b])=>a<b?-1:a>b?1:0)
            .map(([label,works])=>[label,works.size]))
        ])
    );
    const report:NarrativeNeuralSequenceTrainingReport={
      architecture:NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE,version:NARRATIVE_NEURAL_SEQUENCE_VERSION,
      stateCarryRateInitialization:NARRATIVE_NEURAL_STATE_CARRY_RATE_INITIAL,
      stateCarryGateInputInitializationScale:NARRATIVE_NEURAL_STATE_CARRY_INPUT_INITIAL_SCALE,
      stateCarryGateRecurrentInitializationScale:NARRATIVE_NEURAL_STATE_CARRY_RECURRENT_INITIAL_SCALE,
      stateCarryRateMean:recurrentCarryBias.reduce((sum,value)=>sum+logistic(value),0)/hiddenSize,
      stateCarryGateInputWeightL2:Math.sqrt(recurrentCarryInputWeights.flat().reduce((sum,value)=>sum+value*value,0)),
      stateCarryGateRecurrentWeightL2:Math.sqrt(recurrentCarryRecurrentWeights.flat().reduce((sum,value)=>sum+value*value,0)),
      stateCarryRateMin:Math.min(...recurrentCarryBias.map(logistic)),
      stateCarryRateMax:Math.max(...recurrentCarryBias.map(logistic)),
      stateCarryGateDiagnostics:Object.freeze({
        scope:"train-only-post-update" as const,
        histogramBinEdges:Object.freeze([0,0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1]),
        overall:freezeRetentionGateDistribution(retentionOverall),
        byTask:Object.freeze(Object.fromEntries([...retentionByTask.entries()]
          .filter(([,stats])=>stats.hiddenValues>0).sort(([a],[b])=>a<b?-1:a>b?1:0)
          .map(([task,stats])=>[task,freezeRetentionGateDistribution(stats)]))),
        byLanguageVariant:Object.freeze(Object.fromEntries([...retentionByLocale.entries()]
          .filter(([,stats])=>stats.hiddenValues>0).sort(([a],[b])=>a<b?-1:a>b?1:0)
          .map(([locale,stats])=>[locale,freezeRetentionGateDistribution(stats)])))
      }),
      statefulContinuitySequences,statefulContinuityChunks,
      statefulTokensPerEpoch,bpttTokens,truncatedBpttSegmentsPerEpoch,
      bpttWindowTokenStepsPerEpoch,crossChunkBpttTokenStepsPerEpoch,trainingOperations,
      gradientClipNorm,gradientClippingNormalization:"mean-per-supervised-example-v1",
      gradientNormMean:gradientWindows?gradientNormSum/gradientWindows:0,
      gradientNormMax,gradientClippedWindows,
      continuityGroups:continuityContext.groups,continuityExamples:continuityContext.examples,
      maximumContinuityDepth:continuityContext.maximumDepth,
      meanContinuityDepth:continuityContext.meanDepth,
      examplesSeen:examples.length,epochs,finalTrainingLoss:finalLoss,trainingAccuracy:correct/examples.length,
      trainingAccuracyByTask,taskCounts,taskLossWeights,classLossWeights,
      classLossWeightExponent,
      classLossWeightExponentByTask,
      classLossWeightMaxRatio:NARRATIVE_NEURAL_MAX_CLASS_LOSS_WEIGHT_RATIO,
      labelCounts,languages:[...new Set(examples.map(x=>x.language))].sort(),
      variants:[...new Set(examples.map(x=>x.variant))].sort(),
      languageVariants:[...new Set(examples.map(x=>x.language+"/"+x.variant))].sort(),
      taskLanguageVariantLabelWorkSupport,
      provenanceCounts,sampledExamples,averageTokenCoverage:totalTokens?retainedTokens/totalTokens:1,
      limitations:[
        "El codificador Elman procesa cada obra como un flujo de spans en orden; el estado recurrente se conserva entre capítulos/spans y entre bloques de tokens.",
        "La compuerta de retención es selectiva: su tasa logística depende del embedding del token actual y del estado recurrente previo. Sus proyecciones se inicializan a cero para preservar el prior 0,9 y se aprenden por BPTT; no se fuerza una tasa fija para todos los tokens.",
        "Todos los tokens de cada span se procesan en el forward pass; no se muestrean ni descartan segmentos del texto durante el entrenamiento.",
        "BPTT se ejecuta en ventanas de hasta bpttTokens tokens sobre el flujo concatenado de la obra; una pérdida al final de un span puede retropropagar a tokens de spans previos dentro de la misma ventana.",
        "Las ventanas sin finales de span supervisados se descartan sin actualización; al cerrar una ventana, su estado se conserva en el forward pero el gradiente se detiene. No hay BPTT ilimitado ni gradiente a través de los límites entre ventanas.",
        "Las pérdidas de varios spans dentro de una misma ventana comparten un paso de actualización normalizado por el número de etiquetas supervisadas de esa ventana.",
        "El gradiente medio conjunto de encoder recurrente, compuerta selectiva y cabezas multitarea (suma dividida por etiquetas supervisadas de la ventana) se limita por norma L2 global; normalizar antes del clipping hace la actualización invariante a duplicar supervisión idéntica dentro de la misma ventana. Se registran normas medias/máximas previas al clipping y ventanas recortadas. El recorte estabiliza actualizaciones, pero no demuestra mayor comprensión.",
        "Las obras se barajan como unidades entre épocas; el orden de capítulos/spans dentro de cada obra se mantiene. Los spans externos exigen offsets de origen explícitos; cuando un ejemplo interno no tiene offsets, el orden dentro del capítulo depende del orden de entrada.",
        "Ejemplos sin metadatos de continuidad se procesan como secuencias independientes y no enseñan recuerdo entre capítulos.",
        "Las etiquetas débiles no equivalen a anotación narrativa gold ni a comprensión humana.",
        "La pérdida y los gradientes usan ponderación inversa a la frecuencia por tarea y por clase, normalizada, para reducir el dominio de tareas y clases sobrerrepresentadas.",
        "La cobertura real corresponde solo a idiomas y variantes presentes en los ejemplos; no se extrapola a 30/97."
      ]
    };
    return new NarrativeNeuralSequenceEngine({format:"comprension30-sequence-neural-model",version:NARRATIVE_NEURAL_SEQUENCE_VERSION,
      architecture:NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE,tokenSize,hiddenSize,maxTokens,bpttTokens,seed,
      trainingWorkHashes:[...workHashes].sort(),inputWeights,recurrentWeights,recurrentBias,recurrentCarryBias,
      recurrentCarryInputWeights,recurrentCarryRecurrentWeights,heads,training:report});
  }

  static fromArtifact(artifact:NarrativeNeuralSequenceArtifact):NarrativeNeuralSequenceEngine{
    invariant(artifact?.format==="comprension30-sequence-neural-model" && artifact.version===NARRATIVE_NEURAL_SEQUENCE_VERSION &&
      artifact.architecture===NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE,"Checkpoint secuencial incompatible.");
    // Legacy calibrated checkpoints did not persist their calibration work set.
    // They remain loadable, but their thresholds are discarded and inference
    // abstains until a disjoint calibration split is registered again.
    if(artifact.decisionThresholds!==undefined&&artifact.decisionCalibrationWorkHashes===undefined){
      const {decisionThresholds:_legacyThresholds,decisionCalibrationQuality:_legacyCalibrationQuality,...uncalibratedArtifact}=artifact;
      artifact={...uncalibratedArtifact,headCompatibility:"requires-calibration"};
    }
    invariant(Number.isSafeInteger(artifact.tokenSize)&&artifact.tokenSize>=16&&artifact.tokenSize<=256&&
      Number.isSafeInteger(artifact.hiddenSize)&&artifact.hiddenSize>=8&&artifact.hiddenSize<=256&&
      Number.isSafeInteger(artifact.maxTokens)&&artifact.maxTokens>=8&&artifact.maxTokens<=256&&
      Number.isSafeInteger(artifact.bpttTokens)&&artifact.bpttTokens>=8&&artifact.bpttTokens<=2048,"Dimensiones secuenciales inválidas.");
    invariant(Array.isArray(artifact.trainingWorkHashes)&&artifact.trainingWorkHashes.every(x=>/^[0-9a-f]{64}$/u.test(x))&&
      new Set(artifact.trainingWorkHashes).size===artifact.trainingWorkHashes.length,"Hashes de obras inválidos.");
    invariant(artifact.decisionThresholds===undefined ||
      Object.keys(artifact.decisionThresholds).length===NARRATIVE_NEURAL_SEQUENCE_TASKS.length&&
      NARRATIVE_NEURAL_SEQUENCE_TASKS.every(task=>Number.isFinite(artifact.decisionThresholds?.[task])&&
        artifact.decisionThresholds![task]!>=0&&artifact.decisionThresholds![task]!<=1),
      "Los umbrales calibrados deben cubrir las ocho tareas con probabilidades válidas.");
    invariant(artifact.decisionCalibrationWorkHashes===undefined||
      (Array.isArray(artifact.decisionCalibrationWorkHashes)&&
       artifact.decisionCalibrationWorkHashes.every(value=>/^[0-9a-f]{64}$/u.test(value))&&
       new Set(artifact.decisionCalibrationWorkHashes).size===artifact.decisionCalibrationWorkHashes.length&&
       artifact.decisionCalibrationWorkHashes.every(value=>!artifact.trainingWorkHashes.includes(value))),
      "Hashes de obras de calibración de umbral inválidos o solapados con train.");
    invariant(artifact.decisionCalibrationQuality===undefined||
      (artifact.decisionThresholds!==undefined&&
        (artifact.decisionCalibrationQuality==="human-adjudicated"||artifact.decisionCalibrationQuality==="weak-label")),
      "Calidad de calibración de umbrales inválida.");
    invariant(artifact.decisionThresholds===undefined||
      (Array.isArray(artifact.decisionCalibrationWorkHashes)&&artifact.decisionCalibrationWorkHashes.length>0),
      "Un checkpoint con umbrales debe registrar las obras independientes usadas para calibrarlos.");
    invariant(artifact.decisionCalibrationWorkHashes===undefined||artifact.decisionThresholds!==undefined,
      "No se pueden registrar obras de calibración sin umbrales calibrados.");
    invariant(Array.isArray(artifact.training?.languageVariants)&&artifact.training.languageVariants.length>0&&
      artifact.training.languageVariants.every((pair,index,array)=>typeof pair==="string"&&pair.includes("/")&&
        (index===0||array[index-1]!<pair)), "Pares de idioma/variante del checkpoint inválidos.");
    for(const pair of artifact.training.languageVariants){
      const separator=pair.indexOf("/"),language=pair.slice(0,separator),variant=pair.slice(separator+1);
      const allowed=TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[language as CorpusLanguage];
      invariant(Array.isArray(allowed)&&allowed.includes(variant)&&artifact.training.languages.includes(language)&&
        artifact.training.variants.includes(variant), "Par idioma/variante no admitido en checkpoint: "+pair);
    }
    const gateDiagnostics=artifact.training.stateCarryGateDiagnostics;
    if(gateDiagnostics!==undefined){
      const validDistribution=(value:NarrativeNeuralRetentionGateDistribution)=>value!==null&&
        typeof value==="object"&&Number.isSafeInteger(value.tokenSteps)&&value.tokenSteps>0&&
        Number.isSafeInteger(value.hiddenValues)&&value.hiddenValues===value.tokenSteps*artifact.hiddenSize&&
        Number.isFinite(value.mean)&&value.mean>=0&&value.mean<=1&&
        Number.isFinite(value.min)&&value.min>=0&&value.min<=1&&
        Number.isFinite(value.max)&&value.max>=value.min&&value.max<=1&&
        Array.isArray(value.histogram)&&value.histogram.length===10&&
        value.histogram.every(count=>Number.isSafeInteger(count)&&count>=0)&&
        value.histogram.reduce((sum,count)=>sum+count,0)===value.hiddenValues;
      invariant(gateDiagnostics.scope==="train-only-post-update"&&
        Array.isArray(gateDiagnostics.histogramBinEdges)&&
        JSON.stringify(gateDiagnostics.histogramBinEdges)==="[0,0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1]"&&
        validDistribution(gateDiagnostics.overall)&&
        gateDiagnostics.byTask!==null&&typeof gateDiagnostics.byTask==="object"&&
        !Array.isArray(gateDiagnostics.byTask)&&
        Object.entries(gateDiagnostics.byTask).every(([task,stats])=>
          NARRATIVE_NEURAL_SEQUENCE_TASKS.includes(task as NarrativeNeuralTask)&&validDistribution(stats))&&
        gateDiagnostics.byLanguageVariant!==null&&typeof gateDiagnostics.byLanguageVariant==="object"&&
        !Array.isArray(gateDiagnostics.byLanguageVariant)&&
        Object.entries(gateDiagnostics.byLanguageVariant).every(([locale,stats])=>
          artifact.training.languageVariants.includes(locale)&&validDistribution(stats)),
        "Diagnósticos agregados de compuerta de retención inválidos.");
    }
    const h=artifact.hiddenSize,t=artifact.tokenSize;
    // Reject finite-but-extreme checkpoint values too: they can overflow dot products they can overflow dot products
    // and turn softmax probabilities into NaN during inference.
    const boundedWeight=(value:number)=>Number.isFinite(value)&&Math.abs(value)<=1_000_000;
    invariant(Array.isArray(artifact.inputWeights)&&artifact.inputWeights.length===h&&artifact.inputWeights.every(r=>r.length===t&&r.every(boundedWeight)),
      "Pesos de entrada inválidos.");
    invariant(Array.isArray(artifact.recurrentWeights)&&artifact.recurrentWeights.length===h&&artifact.recurrentWeights.every(r=>r.length===h&&r.every(boundedWeight)),
      "Pesos recurrentes inválidos.");
    invariant(Array.isArray(artifact.recurrentBias)&&artifact.recurrentBias.length===h&&artifact.recurrentBias.every(boundedWeight),"Sesgos recurrentes inválidos.");
    invariant(Array.isArray(artifact.recurrentCarryBias)&&artifact.recurrentCarryBias.length===h&&
      artifact.recurrentCarryBias.every(value=>Number.isFinite(value)&&Math.abs(value)<=20),
      "Compuertas de persistencia recurrente inválidas.");
    invariant(Array.isArray(artifact.recurrentCarryInputWeights)&&artifact.recurrentCarryInputWeights.length===h&&
      artifact.recurrentCarryInputWeights.every(row=>Array.isArray(row)&&row.length===t&&row.every(boundedWeight)),
      "Proyecciones de entrada de la compuerta de retención inválidas.");
    invariant(Array.isArray(artifact.recurrentCarryRecurrentWeights)&&artifact.recurrentCarryRecurrentWeights.length===h&&
      artifact.recurrentCarryRecurrentWeights.every(row=>Array.isArray(row)&&row.length===h&&row.every(boundedWeight)),
      "Proyecciones recurrentes de la compuerta de retención inválidas.");
    const expectedHeadTasks=[...NARRATIVE_NEURAL_SEQUENCE_TASKS].sort();
    invariant(artifact.headCompatibility===undefined||artifact.headCompatibility==="current"||
      artifact.headCompatibility==="requires-retraining"||artifact.headCompatibility==="requires-calibration", "Estado de compatibilidad de cabezas inválido.");
    invariant(artifact.heads&&typeof artifact.heads==="object"&&
      JSON.stringify(Object.keys(artifact.heads).sort())===JSON.stringify(expectedHeadTasks),
      "El checkpoint debe contener exactamente las ocho cabezas neuronales.");
    invariant(Array.isArray(artifact.training.languages)&&artifact.training.languages.length>0&&
      artifact.training.languages.every((value,index,array)=>typeof value==="string"&&value.length>0&&
        value.trim()===value&&(index===0||array[index-1]!<value)),
      "Idiomas de entrenamiento inválidos o no canónicos.");
    invariant(Array.isArray(artifact.training.variants)&&artifact.training.variants.length>0&&
      artifact.training.variants.every((value,index,array)=>typeof value==="string"&&value.length>0&&
        value.trim()===value&&(index===0||array[index-1]!<value)),
      "Variantes de entrenamiento inválidas o no canónicas.");
    for(const [task,head] of Object.entries(artifact.heads)){
      invariant(NARRATIVE_NEURAL_SEQUENCE_TASKS.includes(task as NarrativeNeuralTask)&&
        Array.isArray(head.labels)&&head.labels.length>=2&&
        head.labels.every((label,index,array)=>typeof label==="string"&&label.length>0&&label.trim()===label&&
          (index===0||array[index-1]!<label))&&
        new Set(head.labels).size===head.labels.length&&Array.isArray(head.weights)&&head.weights.length===head.labels.length&&
        head.weights.every(r=>r.length===h&&r.every(boundedWeight))&&head.bias.length===head.labels.length&&head.bias.every(boundedWeight),
        "Cabeza neuronal secuencial inválida.");
    }
    const localeSupport=artifact.training.taskLanguageVariantLabelWorkSupport;
    if(localeSupport!==undefined){
      invariant(localeSupport!==null&&typeof localeSupport==="object"&&!Array.isArray(localeSupport),
        "Mapa de soporte por tarea/idioma/variante inválido.");
      for(const [key,labelWorkCounts] of Object.entries(localeSupport)){
        let identity:unknown;
        try{identity=JSON.parse(key);}catch{throw new TypeError("Clave de soporte por tarea/variante no es JSON canónico.");}
        invariant(Array.isArray(identity)&&identity.length===3&&JSON.stringify(identity)===key&&
          typeof identity[0]==="string"&&NARRATIVE_NEURAL_SEQUENCE_TASKS.includes(identity[0] as NarrativeNeuralTask)&&
          typeof identity[1]==="string"&&typeof identity[2]==="string"&&
          artifact.training.languageVariants.includes(identity[1]+"/"+identity[2]),
          "Clave de soporte por tarea/idioma/variante inválida.");
        const support=labelWorkCounts as unknown as Record<string,unknown>;
        const head=artifact.heads[identity[0] as string]!;
        invariant(support!==null&&typeof support==="object"&&!Array.isArray(support)&&
          Object.keys(support).length>0&&Object.entries(support).every(([label,count])=>
            head.labels.includes(label)&&typeof count==="number"&&Number.isSafeInteger(count)&&count>0),
          "Cobertura de etiquetas por tarea/idioma/variante inválida.");
      }
    }
    const headRetraining=artifact.training.headRetraining;
    if(headRetraining!==undefined){
      invariant(artifact.headCompatibility!=="requires-retraining"&&
        Number.isSafeInteger(headRetraining.examples)&&headRetraining.examples>=16&&headRetraining.examples<=25000&&
        Number.isSafeInteger(headRetraining.epochs)&&headRetraining.epochs>=1&&headRetraining.epochs<=200&&
        Number.isFinite(headRetraining.initialLoss)&&headRetraining.initialLoss>=0&&
        Number.isFinite(headRetraining.finalLoss)&&headRetraining.finalLoss>=0&&
        headRetraining.finalLoss<headRetraining.initialLoss&&
        Number.isFinite(headRetraining.trainingAccuracy)&&headRetraining.trainingAccuracy>=0&&headRetraining.trainingAccuracy<=1&&
        typeof headRetraining.sourceEncoderModelVersion==="string"&&headRetraining.sourceEncoderModelVersion.length>0&&
        headRetraining.sourceEncoderModelVersion===headRetraining.updatedEncoderModelVersion&&
        Number.isSafeInteger(headRetraining.gradientClippedHeadUpdates)&&headRetraining.gradientClippedHeadUpdates>=0&&
        headRetraining.annotationPolicyVersion==="two-independent-reviewers-v1"&&
        Number.isSafeInteger(headRetraining.humanAdjudicatedExamples)&&headRetraining.humanAdjudicatedExamples>=0&&
        Number.isSafeInteger(headRetraining.syntheticFixtureExamples)&&headRetraining.syntheticFixtureExamples>=0&&
        headRetraining.humanAdjudicatedExamples+headRetraining.syntheticFixtureExamples===headRetraining.examples&&
        (headRetraining.syntheticFixtureExamples===0||headRetraining.humanAdjudicatedExamples===0)&&
        typeof headRetraining.annotationLedgerSha256==="string"&&/^[0-9a-f]{64}$/u.test(headRetraining.annotationLedgerSha256)&&
        Array.isArray(headRetraining.headTrainingWorkHashes)&&headRetraining.headTrainingWorkHashes.length>0&&
        headRetraining.headTrainingWorkHashes.every(value=>/^[0-9a-f]{64}$/u.test(value)&&
          artifact.trainingWorkHashes.includes(value))&&
        new Set(headRetraining.headTrainingWorkHashes).size===headRetraining.headTrainingWorkHashes.length,
        "Metadatos de reentrenamiento de cabezas inválidos o incompatibles con las obras train.");
    }
    return new NarrativeNeuralSequenceEngine(JSON.parse(JSON.stringify(artifact)) as NarrativeNeuralSequenceArtifact);
  }

  supportsLanguage(language:string):boolean{return this.#artifact.training.languages.includes(language);}
  supportsVariant(variant:string):boolean{return this.#artifact.training.variants.includes(variant);}
  supportsLanguageVariant(language:string,variant:string):boolean{
    return this.#artifact.training.languageVariants.includes(language+"/"+variant);
  }

  /**
   * Applies retrieval-loss seeds to recurrent states and backpropagates them
   * through the actual Elman-RNN weights. Every example is one ordered work
   * stream (locale sentinels + fragments + query); no calibration/test labels
   * can enter this update. The full stream must fit the checkpoint BPTT horizon.
   */
  applyTrainingStateGradients(
    examples: readonly NarrativeNeuralSequenceStateGradientExample[],
    config: NarrativeNeuralSequenceStateGradientConfig = {}
  ): Readonly<{ engine: NarrativeNeuralSequenceEngine; report: NarrativeNeuralSequenceStateGradientReport }> {
    invariant(Array.isArray(examples) && examples.length > 0 && examples.length <= 2048,
      "El lote de gradientes de memoria debe contener entre 1 y 2.048 secuencias.");
    const learningRate=config.learningRate??0.001;
    const gradientClipNorm=config.gradientClipNorm??this.#artifact.training.gradientClipNorm??5;
    const bpttTokens=config.bpttTokens??this.#artifact.bpttTokens;
    invariant(Number.isSafeInteger(bpttTokens)&&bpttTokens>=this.#artifact.bpttTokens&&bpttTokens<=2048,
      "bpttTokens debe ampliar explícitamente el horizonte actual y no superar 2.048.");
    invariant(Number.isFinite(learningRate)&&learningRate>0&&learningRate<=0.05,
      "learningRate de memoria debe estar entre 0 y 0.05.");
    invariant(Number.isFinite(gradientClipNorm)&&gradientClipNorm>=0.01&&gradientClipNorm<=100,
      "gradientClipNorm de memoria debe estar entre 0.01 y 100.");
    const sourceEncoderModelVersion=this.encoderModelVersion;
    const hiddenSize=this.#artifact.hiddenSize,tokenSize=this.#artifact.tokenSize;
    const inputWeights=this.#artifact.inputWeights.map(row=>[...row]);
    const recurrentWeights=this.#artifact.recurrentWeights.map(row=>[...row]);
    const recurrentBias=[...this.#artifact.recurrentBias];
    const recurrentCarryBias=[...this.#artifact.recurrentCarryBias];
    const recurrentCarryInputWeights=this.#artifact.recurrentCarryInputWeights.map(row=>[...row]);
    const recurrentCarryRecurrentWeights=this.#artifact.recurrentCarryRecurrentWeights.map(row=>[...row]);
    const gradInput=Array.from({length:hiddenSize},()=>new Array<number>(tokenSize).fill(0));
    const gradRecurrent=Array.from({length:hiddenSize},()=>new Array<number>(hiddenSize).fill(0));
    const gradBias=new Array<number>(hiddenSize).fill(0);
    const gradCarryBias=new Array<number>(hiddenSize).fill(0);
    const gradCarryInput=Array.from({length:hiddenSize},()=>new Array<number>(tokenSize).fill(0));
    const gradCarryRecurrent=Array.from({length:hiddenSize},()=>new Array<number>(hiddenSize).fill(0));
    let supervisedStates=0,tokenSteps=0,lossSum=0,totalOperations=0;
    for(const example of examples){
      invariant(example&&example.split==="train",
        "Solo los grupos del split train pueden producir actualizaciones del encoder.");
      invariant(example.origin==="project-original"||
        (example.origin==="external-corpus"&&example.rightsVerified===true&&
          typeof example.rightsEvidenceUrl==="string"&&example.rightsEvidenceUrl.startsWith("https://"))||
        (example.origin==="synthetic-test"&&config.allowSyntheticTestData===true),
        "El ajuste neuronal real solo admite datos originales o corpus externo con derechos verificados y evidencia HTTPS; fixtures sintéticos requieren autorización explícita de pruebas.");
      invariant(((example.origin==="project-original"||example.origin==="external-corpus")&&example.annotationStatus==="human-adjudicated")||
        (example.annotationStatus==="weak-label"&&config.allowWeakLabels===true&&
          typeof example.annotationRuleId==="string"&&example.annotationRuleId.length>0&&
          example.annotationRuleId.trim()===example.annotationRuleId&&example.rightsVerified===true&&
          ((example.origin==="external-corpus"&&typeof example.rightsEvidenceUrl==="string"&&
            example.rightsEvidenceUrl.startsWith("https://"))||
           (example.origin==="project-original"&&example.sourceId==="AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS"&&
            example.licenseId==="project-created-internal")))||
        (example.origin==="synthetic-test"&&example.annotationStatus==="synthetic-fixture"),
        "La procedencia y el estado de adjudicación/etiqueta débil no coinciden; las etiquetas internas requieren la colección original verificada.");
      invariant(example.encoderModelVersion===sourceEncoderModelVersion,
        "Los gradientes pertenecen a otro checkpoint recurrente; hay que recodificar los estados.");
      invariant(this.supportsLanguageVariant(example.language,example.variant),
        "El checkpoint no cubre el idioma/variante del gradiente.");
      invariant(typeof example.continuityId==="string"&&example.continuityId.length>0&&
        example.continuityId.trim()===example.continuityId,
        "continuityId inválido en gradiente de memoria.");
      invariant(Number.isFinite(example.retrievalLoss)&&example.retrievalLoss>=0&&
        Array.isArray(example.segments)&&example.segments.length>0&&example.segments.length<=512,
        "Pérdida o secuencia narrativa inválida.");
      const tokens=[...languageConditionTokens(example.language,example.variant)];
      const targets:Array<{readonly tokenIndex:number;readonly gradient:readonly number[]}>= [];
      for(let segmentIndex=0;segmentIndex<example.segments.length;segmentIndex++){
        const segment=example.segments[segmentIndex]!;
        if(segmentIndex>0)tokens.push(NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN);
        const segmentStartTokenIndex=tokens.length;
        invariant(segment&&typeof segment.text==="string"&&segment.text.trim().length>0&&
          segment.text.length<=NARRATIVE_NEURAL_SEQUENCE_MAX_DOCUMENT_CHARS,
          "Fragmento vacío o demasiado largo en gradiente de memoria.");
        const segmentTokens=tokenizeComplete(segment.text,example.variant);
        invariant(segmentTokens.length>0,"Un fragmento de memoria no contiene tokens.");
        tokens.push(...segmentTokens);
        if(segment.startStateGradient!==undefined){
          invariant(segmentIndex>0&&segmentStartTokenIndex>=2&&Array.isArray(segment.startStateGradient)&&
            segment.startStateGradient.length===hiddenSize&&
            segment.startStateGradient.every((value:number)=>Number.isFinite(value)&&Math.abs(value)<=1_000_000),
            "El gradiente inicial debe apuntar al estado anterior a un fragmento no inicial y ser finito.");
          // advanceMemory captures the prior state before inserting the span
          // boundary token. For later segments that exact state is the output
          // of the preceding segment, two token positions before this segment's
          // first text token (the intervening position is the boundary token).
          // The first segment's prior state is the constant zero state before
          // locale conditioning, so it has no trainable recurrent parameters.
          targets.push({tokenIndex:segmentStartTokenIndex-2,gradient:segment.startStateGradient});
          supervisedStates+=1;
        }
        if(segment.endStateGradient!==undefined){
          invariant(Array.isArray(segment.endStateGradient)&&segment.endStateGradient.length===hiddenSize&&
            segment.endStateGradient.every((value:number)=>Number.isFinite(value)&&Math.abs(value)<=1_000_000),
            "Gradiente de estado oculto final inválido.");
          targets.push({tokenIndex:tokens.length-1,gradient:segment.endStateGradient});
          supervisedStates+=1;
        }
      }
      invariant(targets.length>0,"Cada secuencia debe aportar al menos un gradiente de estado.");
      invariant(tokens.length<=bpttTokens&&tokens.length<=2048,
        "La secuencia completa supera el horizonte BPTT solicitado; no se permite truncar silenciosamente la señal de recuperación.");
      const operations=recurrentGateAndCandidateOperations(tokens.length,tokenSize,hiddenSize);
      totalOperations+=operations;
      invariant(Number.isSafeInteger(totalOperations)&&totalOperations<=NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,
        "El presupuesto total de BPTT para memoria se ha excedido.");
      tokenSteps+=tokens.length;
      lossSum+=example.retrievalLoss;
      const tape:Array<{x:number[];state:number[];candidate:number[];carryRate:number[]}>= [];
      let prior=new Array<number>(hiddenSize).fill(0);
      for(const token of tokens){
        const x=tokenVector(token,tokenSize,this.#artifact.seed);
        const candidate=new Array<number>(hiddenSize);
        const carryRate=new Array<number>(hiddenSize);
        const state=new Array<number>(hiddenSize);
        for(let h=0;h<hiddenSize;h++){
          let z=recurrentBias[h]!;
          for(let i=0;i<tokenSize;i++)z+=inputWeights[h]![i]!*x[i]!;
          for(let j=0;j<hiddenSize;j++)z+=recurrentWeights[h]![j]!*prior[j]!;
          candidate[h]=Math.tanh(z);
          let gateZ=recurrentCarryBias[h]!;
          for(let i=0;i<tokenSize;i++)gateZ+=recurrentCarryInputWeights[h]![i]!*x[i]!;
          for(let j=0;j<hiddenSize;j++)gateZ+=recurrentCarryRecurrentWeights[h]![j]!*prior[j]!;
          carryRate[h]=logistic(gateZ);
          state[h]=carryRate[h]!*prior[h]!+(1-carryRate[h]!)*candidate[h]!;
        }
        tape.push({x,state,candidate,carryRate});
        prior=state;
      }
      const direct=tape.map(()=>new Array<number>(hiddenSize).fill(0));
      for(const target of targets){
        for(let h=0;h<hiddenSize;h++)direct[target.tokenIndex]![h]=
          direct[target.tokenIndex]![h]!+target.gradient[h]!;
      }
      let backDelta=new Array<number>(hiddenSize).fill(0);
      for(let time=tape.length-1;time>=0;time--){
        const step=tape[time]!;
        const priorState=time===0?new Array<number>(hiddenSize).fill(0):tape[time-1]!.state;
        const totalDelta=backDelta.map((value,h)=>value+direct[time]![h]!);
        const delta=totalDelta.map((value,h)=>
          value*(1-step.carryRate[h]!)*(1-step.candidate[h]!*step.candidate[h]!));
        const carryDelta=totalDelta.map((value,h)=>
          value*(priorState[h]!-step.candidate[h]!)*step.carryRate[h]!*(1-step.carryRate[h]!));
        for(let h=0;h<hiddenSize;h++){
          gradCarryBias[h]=gradCarryBias[h]!+carryDelta[h]!;
          for(let i=0;i<tokenSize;i++)gradCarryInput[h]![i]=gradCarryInput[h]![i]!+carryDelta[h]!*step.x[i]!;
          for(let j=0;j<hiddenSize;j++)gradCarryRecurrent[h]![j]=
            gradCarryRecurrent[h]![j]!+carryDelta[h]!*priorState[j]!;
          gradBias[h]=gradBias[h]!+delta[h]!;
          for(let i=0;i<tokenSize;i++)gradInput[h]![i]=gradInput[h]![i]!+delta[h]!*step.x[i]!;
          for(let j=0;j<hiddenSize;j++)gradRecurrent[h]![j]=
            gradRecurrent[h]![j]!+delta[h]!*priorState[j]!;
        }
        const priorDelta=new Array<number>(hiddenSize).fill(0);
        for(let j=0;j<hiddenSize;j++){
          priorDelta[j]=totalDelta[j]!*step.carryRate[j]!;
          for(let h=0;h<hiddenSize;h++)priorDelta[j]=priorDelta[j]!+
            recurrentWeights[h]![j]!*delta[h]!+recurrentCarryRecurrentWeights[h]![j]!*carryDelta[h]!;
        }
        backDelta=priorDelta;
      }
    }
    invariant(supervisedStates>0&&tokenSteps>0,"No se acumularon gradientes de recuperación.");
    let normSquared=0;
    const addNorm=(values:readonly number[])=>{for(const value of values)normSquared+=value*value;};
    for(let h=0;h<hiddenSize;h++){
      addNorm(gradInput[h]!);addNorm(gradRecurrent[h]!);
    }
    addNorm(gradBias);addNorm(gradCarryBias);
    for(const row of gradCarryInput)addNorm(row);
    for(const row of gradCarryRecurrent)addNorm(row);
    // The objective is the mean retrieval loss per query. Normalize the
    // accumulated gradient before clipping so the effective learning rate
    // and clipping decision do not depend on how many queries were batched.
    const gradientNorm=Math.sqrt(normSquared)/examples.length;
    invariant(Number.isFinite(gradientNorm)&&gradientNorm>0,
      "Gradiente de recuperación nulo o no finito; se rechaza el ajuste.");
    const scale=Math.min(1,gradientClipNorm/gradientNorm);
    const updateScale=learningRate/examples.length*scale;
    for(let h=0;h<hiddenSize;h++){
      recurrentBias[h]=recurrentBias[h]!-updateScale*gradBias[h]!;
      recurrentCarryBias[h]=recurrentCarryBias[h]!-updateScale*gradCarryBias[h]!;
      for(let i=0;i<tokenSize;i++)recurrentCarryInputWeights[h]![i]=
        recurrentCarryInputWeights[h]![i]!-updateScale*gradCarryInput[h]![i]!;
      for(let j=0;j<hiddenSize;j++)recurrentCarryRecurrentWeights[h]![j]=
        recurrentCarryRecurrentWeights[h]![j]!-updateScale*gradCarryRecurrent[h]![j]!;
      for(let i=0;i<tokenSize;i++)inputWeights[h]![i]=inputWeights[h]![i]!-updateScale*gradInput[h]![i]!;
      for(let j=0;j<hiddenSize;j++)recurrentWeights[h]![j]=
        recurrentWeights[h]![j]!-updateScale*gradRecurrent[h]![j]!;
    }
    const {headRetraining:_staleHeadRetraining,stateCarryGateDiagnostics:_staleGateDiagnostics,
      ...trainingWithoutOldHeadRetraining}=this.#artifact.training;
    const {decisionThresholds:_staleThresholds,decisionCalibrationWorkHashes:_staleCalibrationHashes,
      decisionCalibrationQuality:_staleCalibrationQuality,...artifactWithoutOldCalibration}=this.#artifact;
    const artifact:NarrativeNeuralSequenceArtifact={
      ...artifactWithoutOldCalibration,inputWeights,recurrentWeights,recurrentBias,recurrentCarryBias,
      recurrentCarryInputWeights,recurrentCarryRecurrentWeights,bpttTokens,
      headCompatibility:"requires-retraining",
      training:{...trainingWithoutOldHeadRetraining,bpttTokens,
        stateCarryRateMean:recurrentCarryBias.reduce((sum,value)=>sum+logistic(value),0)/hiddenSize,
        stateCarryRateMin:Math.min(...recurrentCarryBias.map(logistic)),
        stateCarryRateMax:Math.max(...recurrentCarryBias.map(logistic)),
        stateCarryGateInputWeightL2:Math.sqrt(recurrentCarryInputWeights.flat().reduce((sum,value)=>sum+value*value,0)),
        stateCarryGateRecurrentWeightL2:Math.sqrt(recurrentCarryRecurrentWeights.flat().reduce((sum,value)=>sum+value*value,0)),
        limitations:[...this.#artifact.training.limitations,
          "Se aplicó ajuste supervisado por gradientes de recuperación en estados ocultos mediante BPTT completo dentro del horizonte explícito; el checkpoint de recuperación anterior queda obsoleto y debe reentrenarse con estados recodificados."] }
    };
    const engine=NarrativeNeuralSequenceEngine.fromArtifact(artifact);
    const report=Object.freeze({sequences:examples.length,supervisedStates,tokenSteps,bpttTokens,
      meanRetrievalLoss:lossSum/examples.length,gradientNorm,gradientClipped:scale<1,
      gradientClipNorm,learningRate,sourceEncoderModelVersion,
      updatedEncoderModelVersion:engine.encoderModelVersion});
    return Object.freeze({engine,report});
  }

  /**
   * Retrains the eight classification heads after retrieval-driven BPTT has
   * changed the recurrent representation. Encoder weights stay frozen here.
   * Only train examples are accepted; calibration/test remain untouched.
   */
  retrainInvalidatedTaskHeads(
    examples: readonly NarrativeNeuralExample[],
    config: NarrativeNeuralSequenceHeadRetrainingConfig = {}
  ): Readonly<{engine:NarrativeNeuralSequenceEngine;report:NarrativeNeuralSequenceHeadRetrainingReport}> {
    invariant(this.#artifact.headCompatibility==="requires-retraining",
      "Las cabezas solo pueden reentrenarse después de una invalidación explícita del encoder.");
    invariant(Array.isArray(examples)&&examples.length>=16&&examples.length<=25000,
      "Se requieren entre 16 y 25.000 ejemplos train para reentrenar las ocho cabezas.");
    validateExternalExamples(examples);
    const epochs=config.epochs??24,learningRate=config.learningRate??0.015;
    const gradientClipNorm=config.gradientClipNorm??5;
    invariant(Number.isSafeInteger(epochs)&&epochs>=1&&epochs<=200,"epochs para cabezas fuera de rango.");
    invariant(Number.isFinite(learningRate)&&learningRate>0&&learningRate<=0.5,
      "learningRate para cabezas debe estar entre 0 y 0.5.");
    invariant(Number.isFinite(gradientClipNorm)&&gradientClipNorm>=0.01&&gradientClipNorm<=100,
      "gradientClipNorm para cabezas debe estar entre 0.01 y 100.");

    const ids=new Set<string>(),workHashes=new Set<string>();
    const examplesByTask=new Map<NarrativeNeuralTask,NarrativeNeuralExample[]>();
    const exampleIndicesByTask=new Map<NarrativeNeuralTask,number[]>();
    const taskLabelCounts=new Map<NarrativeNeuralTask,Map<string,number>>();
    const taskLocaleLabelWorks=new Map<string,Map<string,Set<string>>>();
    let humanAdjudicatedExamples=0,syntheticFixtureExamples=0;
    const annotationLedgerEntries:Array<{
      exampleId:string;status:string;adjudicationId:string|null;reviewerReferences:readonly string[]
    }>=[];
    for(let exampleIndex=0;exampleIndex<examples.length;exampleIndex++){
      const example=examples[exampleIndex]!;
      validate(example,"train");
      requireAdjudicatedSupervision(example,"El reentrenamiento de cabezas",config.allowSyntheticTestData===true);
      if(example.provenance.origin==="synthetic-test")syntheticFixtureExamples++;
      else humanAdjudicatedExamples++;
      annotationLedgerEntries.push({
        exampleId:example.id,status:example.annotation!.status,
        adjudicationId:example.annotation!.adjudicationId??null,
        reviewerReferences:Object.freeze([...(example.annotation!.reviewerReferences??[])].sort())
      });
      invariant(this.supportsLanguageVariant(example.language,example.variant),
        "El nuevo entrenamiento de cabezas incluye un idioma/variante no soportado por el encoder: "+
        example.language+"/"+example.variant);
      invariant(example.provenance.origin!=="synthetic-test"||config.allowSyntheticTestData===true,
        "Los fixtures sintéticos solo se permiten con allowSyntheticTestData=true en pruebas.");
      invariant(!ids.has(example.id),"ID duplicado al reentrenar cabezas: "+example.id);
      ids.add(example.id);
      for(const identity of workIdentityHashes(example.provenance))workHashes.add(identity);
      const taskExamples=examplesByTask.get(example.task)??[];
      taskExamples.push(example);examplesByTask.set(example.task,taskExamples);
      const taskIndices=exampleIndicesByTask.get(example.task)??[];
      taskIndices.push(exampleIndex);exampleIndicesByTask.set(example.task,taskIndices);
      const counts=taskLabelCounts.get(example.task)??new Map<string,number>();
      counts.set(example.label,(counts.get(example.label)??0)+1);taskLabelCounts.set(example.task,counts);
      const localeKey=JSON.stringify([example.task,example.language,example.variant]);
      const labelsByWork=taskLocaleLabelWorks.get(localeKey)??new Map<string,Set<string>>();
      const works=labelsByWork.get(example.label)??new Set<string>();
      works.add(workSupportIdentity(example.provenance));labelsByWork.set(example.label,works);
      taskLocaleLabelWorks.set(localeKey,labelsByWork);
    }
    invariant(syntheticFixtureExamples===0||syntheticFixtureExamples===examples.length,
      "No se permite mezclar fixtures sintéticos con ejemplos originales/adjudicados en un mismo reentrenamiento.");
    const annotationLedgerSha256=hashNarrativeNeuralIdentity(JSON.stringify(
      annotationLedgerEntries.sort((a,b)=>a.exampleId<b.exampleId?-1:a.exampleId>b.exampleId?1:0)
    ));
    for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
      const head=this.#artifact.heads[task]!;
      const taskExamples=examplesByTask.get(task)??[];
      const labels=taskLabelCounts.get(task)??new Map<string,number>();
      invariant(taskExamples.length>0&&head.labels.length===2&&
        labels.size===head.labels.length&&head.labels.every(label=>(labels.get(label)??0)>0),
        "El reentrenamiento debe cubrir las dos clases originales de la tarea "+task+".");
    }
    const sequences=buildNarrativeNeuralTrainingSequences(examples);
    const states:Array<number[]|undefined>=new Array(examples.length);
    let totalTokens=0,totalOperations=0;
    for(const sequence of sequences){
      let recurrentState=new Array<number>(this.#artifact.hiddenSize).fill(0);
      for(let chunkIndex=0;chunkIndex<sequence.chunks.length;chunkIndex++){
        const chunk=sequence.chunks[chunkIndex]!;
        const firstExample=examples[chunk.exampleIndexes[0]!]!;
        const tokens=[
          ...(chunkIndex===0?languageConditionTokens(firstExample.language,firstExample.variant):[]),
          ...(chunkIndex===0?[]:[NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN]),
          ...tokenizeComplete(chunk.text,firstExample.variant)
        ];
        invariant(tokens.length>0&&chunk.text.length<=NARRATIVE_NEURAL_SEQUENCE_MAX_DOCUMENT_CHARS,
          "Span vacío o demasiado largo durante el reentrenamiento de cabezas.");
        totalTokens+=tokens.length;
        totalOperations+=recurrentGateAndCandidateOperations(
          tokens.length,this.#artifact.tokenSize,this.#artifact.hiddenSize);
        invariant(Number.isSafeInteger(totalOperations)&&
          totalOperations<=NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,
          "El presupuesto de codificación para reentrenar cabezas se ha excedido.");
        const vectors=tokens.map(token=>tokenVector(token,this.#artifact.tokenSize,this.#artifact.seed));
        recurrentState=thisForward(vectors,this.#artifact.inputWeights,this.#artifact.recurrentWeights,
          this.#artifact.recurrentBias,this.#artifact.recurrentCarryBias,this.#artifact.recurrentCarryInputWeights,
          this.#artifact.recurrentCarryRecurrentWeights,this.#artifact.hiddenSize,recurrentState);
        for(const exampleIndex of chunk.exampleIndexes)states[exampleIndex]=[...recurrentState];
      }
    }
    invariant(totalTokens>0&&states.every(state=>state!==undefined),
      "No se pudieron reconstruir todos los estados recurrentes para el reentrenamiento.");
    const hiddenSize=this.#artifact.hiddenSize;
    const heads:Record<string,SequenceHead>={};
    for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
      const original=this.#artifact.heads[task]!;
      heads[task]={labels:[...original.labels],weights:original.weights.map(row=>[...row]),bias:[...original.bias]};
    }
    const classLossWeights:Record<string,number>={};
    for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
      const counts=taskLabelCounts.get(task)!;
      const head=heads[task]!;
      const exponent=this.#artifact.training.classLossWeightExponentByTask?.[task]??
        this.#artifact.training.classLossWeightExponent;
      const raw=Object.fromEntries(head.labels.map(label=>[
        label,Math.pow((examplesByTask.get(task)!.length)/(head.labels.length*counts.get(label)!),exponent)
      ]));
      const maximumRaw=Math.max(...Object.values(raw));
      const minimumAllowed=maximumRaw/NARRATIVE_NEURAL_MAX_CLASS_LOSS_WEIGHT_RATIO;
      const capped=Object.fromEntries(Object.entries(raw).map(([label,weight])=>
        [label,Math.max(weight,minimumAllowed)]));
      const mean=head.labels.reduce((sum,label)=>
        sum+counts.get(label)!*capped[label]!,0)/examplesByTask.get(task)!.length;
      for(const label of head.labels)classLossWeights[task+":"+label]=capped[label]!/mean;
    }
    const lossForHeads=():number=>{
      let sum=0,count=0;
      for(let index=0;index<examples.length;index++){
        const example=examples[index]!,head=heads[example.task]!,state=states[index]!;
        const logits=head.weights.map((row,output)=>row.reduce((total,weight,h)=>
          total+weight*state[h]!,head.bias[output]!));
        const probabilities=softmax(logits),target=head.labels.indexOf(example.label);
        sum-=classLossWeights[example.task+":"+example.label]!*
          Math.log(Math.max(probabilities[target]!,1e-12));
        count+=1;
      }
      return sum/count;
    };
    const initialLoss=lossForHeads();
    let gradientClippedHeads=0;
    for(let epoch=0;epoch<epochs;epoch++){
      for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
        const taskIndices=exampleIndicesByTask.get(task)!;
        const head=heads[task]!;
        const gradWeights=head.labels.map(()=>new Array<number>(hiddenSize).fill(0));
        const gradBias=new Array<number>(head.labels.length).fill(0);
        for(const exampleIndex of taskIndices){
          const example=examples[exampleIndex]!;
          const state=states[exampleIndex]!;
          const probabilities=softmax(head.weights.map((row,output)=>row.reduce((sum,weight,h)=>
            sum+weight*state[h]!,head.bias[output]!)));
          const target=head.labels.indexOf(example.label);
          const weight=classLossWeights[task+":"+example.label]!;
          for(let output=0;output<head.labels.length;output++){
            const delta=(probabilities[output]!-(output===target?1:0))*weight;
            gradBias[output]=gradBias[output]!+delta;
            for(let h=0;h<hiddenSize;h++)gradWeights[output]![h]=
              gradWeights[output]![h]!+delta*state[h]!;
          }
        }
        let normSquared=gradBias.reduce((sum,value)=>sum+value*value,0);
        for(const row of gradWeights)for(const value of row)normSquared+=value*value;
        // The per-task objective is a mean over that task's examples.
        // Clip the mean gradient, not the accumulated sum, so duplicating an
        // equivalent batch cannot change the clipping decision or update size.
        const norm=Math.sqrt(normSquared)/taskIndices.length;
        invariant(Number.isFinite(norm),"Gradiente de cabeza no finito en "+task+".");
        const scale=norm>gradientClipNorm?gradientClipNorm/norm:1;
        if(scale<1)gradientClippedHeads+=1;
        const updateScale=learningRate/taskIndices.length*scale;
        for(let output=0;output<head.labels.length;output++){
          head.bias[output]=head.bias[output]!-updateScale*gradBias[output]!;
          for(let h=0;h<hiddenSize;h++)head.weights[output]![h]=
            head.weights[output]![h]!-updateScale*gradWeights[output]![h]!;
        }
      }
    }
    const finalLoss=lossForHeads();
    invariant(Number.isFinite(initialLoss)&&Number.isFinite(finalLoss)&&finalLoss<initialLoss,
      "Las cabezas actualizadas no redujeron la pérdida train; se conserva el artefacto invalidado.");
    const accuracyByTask:Record<string,{examples:number;correct:number;accuracy:number}>={};
    let correct=0;
    for(let index=0;index<examples.length;index++){
      const example=examples[index]!,head=heads[example.task]!,state=states[index]!;
      const logits=head.weights.map((row,output)=>row.reduce((sum,weight,h)=>
        sum+weight*state[h]!,head.bias[output]!));
      const probabilities=correctClassWeightedProbabilities(head.labels,logits,example.task,classLossWeights);
      const matched=head.labels[probabilities.indexOf(Math.max(...probabilities))]===example.label;
      if(matched)correct++;
      const metrics=accuracyByTask[example.task]??{examples:0,correct:0,accuracy:0};
      metrics.examples++;if(matched)metrics.correct++;
      metrics.accuracy=metrics.correct/metrics.examples;accuracyByTask[example.task]=metrics;
    }
    const taskLanguageVariantLabelWorkSupport=Object.fromEntries(
      [...taskLocaleLabelWorks.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([key,labelsByWork])=>[
        key,Object.fromEntries([...labelsByWork.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0)
          .map(([label,works])=>[label,works.size]))
      ])
    );
    const trainingWorkHashes=[...new Set([...this.#artifact.trainingWorkHashes,...workHashes])].sort();
    const checkpointReport:NarrativeNeuralSequenceHeadRetrainingCheckpoint=Object.freeze({
      examples:examples.length,epochs,initialLoss,finalLoss,trainingAccuracy:correct/examples.length,
      sourceEncoderModelVersion:this.encoderModelVersion,updatedEncoderModelVersion:this.encoderModelVersion,
      headTrainingWorkHashes:Object.freeze([...workHashes].sort()),
      annotationPolicyVersion:"two-independent-reviewers-v1" as const,
      humanAdjudicatedExamples,syntheticFixtureExamples,annotationLedgerSha256,
      gradientClippedHeadUpdates:gradientClippedHeads
    });
    const {decisionThresholds:_staleThresholds,decisionCalibrationWorkHashes:_staleCalibrationHashes,
      decisionCalibrationQuality:_staleCalibrationQuality,...artifactWithoutThresholds}=this.#artifact;
    const artifact:NarrativeNeuralSequenceArtifact={
      ...artifactWithoutThresholds,
      heads,
      headCompatibility:"requires-calibration",
      trainingWorkHashes,
      training:{
        ...this.#artifact.training,
        classLossWeights:Object.freeze(classLossWeights),
        taskLanguageVariantLabelWorkSupport:Object.freeze(taskLanguageVariantLabelWorkSupport),
        headRetraining:checkpointReport,
        limitations:[...this.#artifact.training.limitations,
          "Las ocho cabezas multitarea fueron reentrenadas sobre estados reconstruidos con el encoder recurrente actualizado; los umbrales anteriores se eliminaron y requieren calibración independiente."]
      }
    };
    const engine=NarrativeNeuralSequenceEngine.fromArtifact(artifact);
    invariant(engine.encoderModelVersion===this.encoderModelVersion,
      "El reentrenamiento de cabezas modificó inesperadamente la identidad del encoder.");
    const report=Object.freeze({
      ...checkpointReport,
      trainingAccuracyByTask:Object.freeze(accuracyByTask),
      gradientClippedHeadUpdates:gradientClippedHeads,
      decisionThresholdsInvalidated:true as const,retrievalHeadRemainsCompatible:true as const
    });
    return Object.freeze({engine,report});
  }

  createInitialMemoryState(language:string,variant:string,continuityId:string):NarrativeNeuralSequenceMemoryState{
    invariant(this.supportsLanguageVariant(language,variant),"El modelo no cubre el par idioma/variante solicitado.");
    invariant(typeof continuityId==="string"&&continuityId.trim().length>0&&continuityId===continuityId.trim()&&continuityId.length<=1024,
      "Se requiere una identidad de continuidad explícita, canónica y no vacía para iniciar la memoria.");
    return Object.freeze({modelVersion:this.#memoryModelVersion,language,variant,continuityId,
      hiddenState:Object.freeze(new Array<number>(this.#artifact.hiddenSize).fill(0)),processedChunks:0,chaptersSeen:0});
  }

  advanceMemory(text:string,language:string,variant:string,previousState?:NarrativeNeuralSequenceMemoryState,
    continuityId?:string):NarrativeNeuralSequenceMemoryState{
    invariant(this.supportsLanguageVariant(language,variant),"El modelo no cubre el par idioma/variante solicitado.");
    invariant(typeof continuityId==="string"&&continuityId.trim().length>0&&continuityId===continuityId.trim()&&continuityId.length<=1024,
      "Se requiere continuityId explícito para crear o reanudar cualquier estado de memoria.");
    const resolvedContinuityId=continuityId;
    invariant(typeof text==="string"&&text.trim().length>0&&text.length<=NARRATIVE_NEURAL_SEQUENCE_MAX_DOCUMENT_CHARS,"Texto de memoria vacío o demasiado largo.");
    let state=previousState?Array.from(previousState.hiddenState):new Array<number>(this.#artifact.hiddenSize).fill(0);
    let processedChunks=previousState?.processedChunks??0;
    const chaptersSeen=(previousState?.chaptersSeen??0)+1;
    if(previousState){
      invariant(previousState.modelVersion===this.#memoryModelVersion&&previousState.language===language&&
        previousState.variant===variant&&previousState.continuityId===resolvedContinuityId&&
        state.length===this.#artifact.hiddenSize&&state.every(value=>Number.isFinite(value)&&value>=-1&&value<=1)&&
        Number.isSafeInteger(processedChunks)&&processedChunks>=0&&processedChunks<Number.MAX_SAFE_INTEGER&&
        Number.isSafeInteger(previousState.chaptersSeen)&&previousState.chaptersSeen>=0&&
        previousState.chaptersSeen<Number.MAX_SAFE_INTEGER&&processedChunks>=previousState.chaptersSeen,
        "El estado de memoria no corresponde a este modelo/idioma/variante.");
    }
    // Training conditions each complete work on language/variant exactly once.
    // Incremental chapter inference must preserve the same token sequence: adding the
    // locale sentinels again on every chapter shifts the recurrent state distribution.
    const startsWork=previousState===undefined||previousState.chaptersSeen===0;
    const tokens=[...(startsWork?languageConditionTokens(language,variant):[]),
      ...(startsWork?[]:[NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN]),
      ...tokenizeComplete(text,variant)];
    const operations=recurrentGateAndCandidateOperations(
      tokens.length,this.#artifact.tokenSize,this.#artifact.hiddenSize);
    invariant(Number.isSafeInteger(operations)&&operations<=NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,
      "El documento excede el presupuesto de inferencia secuencial; dividirlo en capítulos o fragmentos menores.");
    for(let offset=0;offset<tokens.length;offset+=this.#artifact.maxTokens){
      const vectors=tokens.slice(offset,offset+this.#artifact.maxTokens)
        .map(token=>tokenVector(token,this.#artifact.tokenSize,this.#artifact.seed));
      state=thisForward(vectors,this.#artifact.inputWeights,this.#artifact.recurrentWeights,
        this.#artifact.recurrentBias,this.#artifact.recurrentCarryBias,this.#artifact.recurrentCarryInputWeights,
        this.#artifact.recurrentCarryRecurrentWeights,this.#artifact.hiddenSize,state);
      processedChunks+=1;
    }
    return Object.freeze({modelVersion:this.#memoryModelVersion,language,variant,continuityId:resolvedContinuityId,
      hiddenState:Object.freeze(state),processedChunks,chaptersSeen});
  }

  predictFromMemoryState(task:NarrativeNeuralTask,state:NarrativeNeuralSequenceMemoryState,threshold=0.55):NarrativeNeuralSequencePrediction{
    invariant(state.modelVersion===this.#memoryModelVersion&&this.supportsLanguageVariant(state.language,state.variant)&&
      NARRATIVE_NEURAL_SEQUENCE_TASKS.includes(task)&&
      Array.isArray(state.hiddenState)&&state.hiddenState.length===this.#artifact.hiddenSize&&
      state.hiddenState.every(value=>Number.isFinite(value)&&value>=-1&&value<=1)&&
      Number.isSafeInteger(state.processedChunks)&&state.processedChunks>=0&&state.processedChunks<Number.MAX_SAFE_INTEGER&&
      Number.isSafeInteger(state.chaptersSeen)&&state.chaptersSeen>=0&&
      state.chaptersSeen<Number.MAX_SAFE_INTEGER&&state.processedChunks>=state.chaptersSeen,
      "Estado de memoria incompatible con el checkpoint.");
    invariant(Number.isFinite(threshold)&&threshold>=0&&threshold<=1,"Umbral inválido.");
    const head=this.#artifact.heads[task];invariant(head,"No existe cabeza entrenada para "+task+".");
    if(this.#artifact.headCompatibility==="requires-retraining"||this.#artifact.headCompatibility==="requires-calibration"){
      return Object.freeze({task,label:"",confidence:0,alternatives:Object.freeze([]),
        modelVersion:NARRATIVE_NEURAL_SEQUENCE_VERSION,abstained:true});
    }
    const localeSupportKey=JSON.stringify([task,state.language,state.variant]);
    const labelWorkCounts=this.#artifact.training.taskLanguageVariantLabelWorkSupport?.[localeSupportKey];
    // A global task head is not sufficient evidence for every locale. Never
    // emit a class prediction when this exact task/locale lacks any head label.
    if(!labelWorkCounts||!head.labels.every(label=>
      Number.isSafeInteger(labelWorkCounts[label])&&labelWorkCounts[label]!>0)){
      return Object.freeze({task,label:"",confidence:0,alternatives:Object.freeze([]),
        modelVersion:NARRATIVE_NEURAL_SEQUENCE_VERSION,abstained:true});
    }
    const probabilities=correctClassWeightedProbabilities(head.labels,
      head.weights.map((row,i)=>row.reduce((sum,w,h)=>sum+w*state.hiddenState[h]!,head.bias[i]!)),
      task,this.#artifact.training.classLossWeights);
    const alternatives=head.labels.map((label,i)=>({label,probability:probabilities[i]!}))
      .sort((a,b)=>b.probability-a.probability||(a.label<b.label?-1:a.label>b.label?1:0));
    const best=alternatives[0]!;
    const decisionThreshold=this.#artifact.decisionThresholds?.[task] ?? 0.5;
    const positiveIndex=head.labels.indexOf("signal-present");
    const negativeIndex=head.labels.indexOf("signal-absent");
    const selected=positiveIndex>=0&&negativeIndex>=0
      ? (probabilities[positiveIndex]!>=decisionThreshold
          ? alternatives.find(item=>item.label==="signal-present")!
          : alternatives.find(item=>item.label==="signal-absent")!)
      : best;
    return Object.freeze({task,label:selected.label,confidence:selected.probability,alternatives:Object.freeze(alternatives),
      modelVersion:NARRATIVE_NEURAL_SEQUENCE_VERSION,abstained:selected.probability<threshold});
  }

  predictWithMemory(task:NarrativeNeuralTask,text:string,language:string,variant:string,
    previousState?:NarrativeNeuralSequenceMemoryState,threshold=0.55,continuityId?:string):Readonly<{prediction:NarrativeNeuralSequencePrediction;memoryState:NarrativeNeuralSequenceMemoryState}>{
    const memoryState=this.advanceMemory(text,language,variant,previousState,continuityId);
    return Object.freeze({prediction:this.predictFromMemoryState(task,memoryState,threshold),memoryState});
  }

  /**
   * Ejecuta las ocho cabezas sobre un único estado recurrente compartido.
   * Evita recorrer ocho veces el mismo capítulo y devuelve memoria reutilizable
   * para el siguiente capítulo de la misma obra.
   */
  predictAllForDocument(text:string,language:string,variant:string|undefined,threshold=0.55,
    previousState?:NarrativeNeuralSequenceMemoryState,continuityId?:string):Readonly<{
      predictions:Readonly<Record<NarrativeNeuralTask,NarrativeNeuralSequencePrediction>>;
      memoryState?:NarrativeNeuralSequenceMemoryState;
    }>{
    invariant(typeof text==="string"&&text.trim().length>0&&
      text.length<=NARRATIVE_NEURAL_SEQUENCE_MAX_DOCUMENT_CHARS,"Texto de inferencia vacío o demasiado largo.");
    invariant(Number.isFinite(threshold)&&threshold>=0&&threshold<=1,"Umbral inválido.");
    const heads=this.#artifact.heads;
    const predictions={} as Record<NarrativeNeuralTask,NarrativeNeuralSequencePrediction>;
    if(!variant||!this.supportsLanguageVariant(language,variant)){
      for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
        invariant(heads[task],"No existe cabeza entrenada para "+task+".");
        predictions[task]=Object.freeze({task,label:"",confidence:0,alternatives:Object.freeze([]),
          modelVersion:NARRATIVE_NEURAL_SEQUENCE_VERSION,abstained:true});
      }
      return Object.freeze({predictions:Object.freeze(predictions)});
    }
    const memoryState=this.advanceMemory(text,language,variant,previousState,continuityId);
    for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
      predictions[task]=this.predictFromMemoryState(task,memoryState,threshold);
    }
    return Object.freeze({predictions:Object.freeze(predictions),memoryState});
  }

  predictForDocument(task:NarrativeNeuralTask,text:string,language:string,variant:string|undefined,
    threshold=0.55,previousState?:NarrativeNeuralSequenceMemoryState,continuityId?:string):NarrativeNeuralSequencePrediction{
    if(!variant||!this.supportsLanguageVariant(language,variant)){
      invariant(typeof text==="string"&&text.trim().length>0&&text.length<=NARRATIVE_NEURAL_SEQUENCE_MAX_DOCUMENT_CHARS,"Texto de inferencia vacío o demasiado largo.");
      invariant(Number.isFinite(threshold)&&threshold>=0&&threshold<=1,"Umbral inválido.");
      invariant(this.#artifact.heads[task],"No existe cabeza entrenada para "+task+".");
      return Object.freeze({task,label:"",confidence:0,alternatives:Object.freeze([]),modelVersion:NARRATIVE_NEURAL_SEQUENCE_VERSION,abstained:true});
    }
    const memoryState=this.advanceMemory(text,language,variant,previousState,continuityId);
    return this.predictFromMemoryState(task,memoryState,threshold);
  }

  predict(task:NarrativeNeuralTask,text:string,threshold=0.55):NarrativeNeuralSequencePrediction{
    invariant(typeof text==="string"&&text.trim().length>0&&text.length<=16384,"Texto de inferencia vacío o demasiado largo.");
    invariant(Number.isFinite(threshold)&&threshold>=0&&threshold<=1,"Umbral inválido.");
    invariant(this.#artifact.heads[task],"No existe cabeza entrenada para "+task+".");
    // This legacy API has no locale argument. It is safe only when the checkpoint
    // contains exactly one locale; otherwise the caller must use predictForDocument.
    const pairs=this.#artifact.training.languageVariants;
    if(pairs.length!==1){
      return Object.freeze({task,label:"",confidence:0,alternatives:Object.freeze([]),
        modelVersion:NARRATIVE_NEURAL_SEQUENCE_VERSION,abstained:true});
    }
    const separator=pairs[0]!.indexOf("/");
    const language=pairs[0]!.slice(0,separator),variant=pairs[0]!.slice(separator+1);
    return this.predictForDocument(task,text,language,variant,threshold,undefined,
      "single-locale-predict:"+language+"/"+variant);
  }

  calibrateDecisionThresholds(
    examples: readonly NarrativeNeuralExample[],
    referenceExamples?: readonly NarrativeNeuralExample[],
    config: Readonly<{allowSyntheticTestData?:boolean}> = {}
  ): NarrativeNeuralSequenceEngine {
    invariant(this.#artifact.headCompatibility!=="requires-retraining",
      "No se pueden calibrar cabezas multitarea obsoletas; deben reentrenarse sobre el encoder actualizado.");
    invariant(Array.isArray(examples) && examples.length > 0, "Calibración de umbrales vacía.");
    validateExternalExamples(examples);
    const trainWorks = new Set(this.#artifact.trainingWorkHashes);
    const existingCalibrationWorks=this.#artifact.decisionCalibrationWorkHashes;
    const calibrationWorkHashes=new Set<string>();
    const referenceByTask = new Map<NarrativeNeuralTask, { positive: number; total: number }>();
    if (referenceExamples !== undefined) {
      invariant(Array.isArray(referenceExamples) && referenceExamples.length > 0,
        "La referencia original de prevalencia está vacía.");
      const referenceIds = new Set<string>();
      for (const example of referenceExamples) {
        validate(example, "train");
        invariant(example.provenance.origin === "project-original",
          "La prevalencia de referencia debe proceder sólo de DATA-77.");
        invariant(!referenceIds.has(example.id), "ID de referencia de entrenamiento duplicado: " + example.id);
        referenceIds.add(example.id);
        const stats = referenceByTask.get(example.task) ?? { positive: 0, total: 0 };
        stats.total += 1;
        if (example.label === "signal-present") stats.positive += 1;
        referenceByTask.set(example.task, stats);
      }
    }
    const ids = new Set<string>();
    const context = buildContinuityContexts(examples);
    const scores = new Map<NarrativeNeuralTask, Array<{ probability: number; positive: boolean; weight?: number }>>();
    for (const example of examples) {
      validate(example, "calibration", config.allowSyntheticTestData === true);
      requireAdjudicatedSupervision(example,"La calibración de umbrales",config.allowSyntheticTestData===true);
      invariant(this.supportsLanguageVariant(example.language, example.variant),
        "Calibración incluye variante no entrenada: " + example.language + "/" + example.variant);
      const workIdentityHashesForExample=workIdentityHashes(example.provenance);
      invariant(workIdentityHashesForExample.every(identity=>!trainWorks.has(identity)),
        "Fuga train/calibration por obra: " + example.provenance.workId);
      for(const identity of workIdentityHashesForExample)calibrationWorkHashes.add(identity);
      invariant(!ids.has(example.id), "ID de calibración duplicado: " + example.id);
      ids.add(example.id);
      const head = this.#artifact.heads[example.task];
      invariant(head, "No existe cabeza entrenada para " + example.task + ".");
      const localeLabelWorkSupport=this.#artifact.training.taskLanguageVariantLabelWorkSupport?.[
        JSON.stringify([example.task,example.language,example.variant])
      ];
      invariant(localeLabelWorkSupport&&head.labels.every(label=>
        Number.isSafeInteger(localeLabelWorkSupport[label])&&localeLabelWorkSupport[label]!>0),
        "Calibración incluye una tarea/locale sin soporte completo de entrenamiento: "+
        example.task+"/"+example.language+"/"+example.variant);
      invariant(head.labels.length === 2, "La calibración por umbral requiere una cabeza binaria: " + example.task);
      const positiveIndex = head.labels.indexOf("signal-present") >= 0 ? head.labels.indexOf("signal-present") : 1;
      const positiveLabel = head.labels[positiveIndex]!;
      const state = advanceMemoryOverNarrativeSpans(this,
        context.spansById.get(example.id)??[example.text],example.language,example.variant,
        memoryIdentityForExample(example));
      const probabilities = correctClassWeightedProbabilities(head.labels,head.weights.map((row, index) =>
        row.reduce((sum, weight, hiddenIndex) => sum + weight * state.hiddenState[hiddenIndex]!, head.bias[index]!)),
        example.task,this.#artifact.training.classLossWeights);
      const taskScores = scores.get(example.task) ?? [];
      taskScores.push({ probability: probabilities[positiveIndex]!, positive: example.label === positiveLabel });
      scores.set(example.task, taskScores);
    }
    if(existingCalibrationWorks!==undefined){
      const previous=new Set(existingCalibrationWorks);
      invariant(previous.size===calibrationWorkHashes.size&&
        [...previous].every(value=>calibrationWorkHashes.has(value)),
        "No se puede sustituir el conjunto de obras de calibración ya registrado.");
    }
    // Calibration is enriched with rare positives by the split rebalance.
    // Restore the original DATA-77 development prior so thresholds are not
    // biased by that enrichment; external train-only data never sets this prior.
    if (referenceExamples !== undefined) {
      for (const [task, taskScores] of scores) {
        const reference = referenceByTask.get(task);
        const positiveCount = taskScores.filter(row => row.positive).length;
        const negativeCount = taskScores.length - positiveCount;
        if (!reference || reference.total === 0 || reference.positive === 0 ||
            reference.positive === reference.total || positiveCount === 0 || negativeCount === 0) continue;
        const targetPrior = reference.positive / reference.total;
        const calibrationPrior = positiveCount / taskScores.length;
        const positiveWeight = targetPrior / calibrationPrior;
        const negativeWeight = (1 - targetPrior) / (1 - calibrationPrior);
        scores.set(task, taskScores.map(row => ({
          ...row, weight: row.positive ? positiveWeight : negativeWeight
        })));
      }
    }
    const thresholds: Partial<Record<NarrativeNeuralTask, number>> = {};
    for (const task of NARRATIVE_NEURAL_SEQUENCE_TASKS) {
      const rows = scores.get(task) ?? [];
      invariant(rows.length>0&&rows.some(row=>row.positive)&&rows.some(row=>!row.positive),
        "La calibración necesita ejemplos positivos y negativos para la tarea "+task+".");
      thresholds[task] = selectNarrativeNeuralRecallAwareThreshold(rows);

    }
    return new NarrativeNeuralSequenceEngine({
      ...this.#artifact,
      decisionThresholds: Object.freeze(thresholds),
      decisionCalibrationWorkHashes:Object.freeze([...calibrationWorkHashes].sort()),
      decisionCalibrationQuality:"human-adjudicated",
      headCompatibility:"current"
    });
  }

  /**
   * Fits decision thresholds on weak source annotations from calibration works only.
   * This is a diagnostic calibration, never human gold and never production approval.
   */
  calibrateWeakLabelDecisionThresholds(
    examples: readonly NarrativeNeuralExample[],
    config: Readonly<{allowSyntheticTestData?:boolean}> = {}
  ): Readonly<{
    engine:NarrativeNeuralSequenceEngine;
    report:Readonly<{
      labelQuality:"weak-label";goldEvaluation:false;productionEligible:false;
      examples:number;calibrationWorkCount:number;
      calibratedTasks:readonly NarrativeNeuralTask[];
      fallbackTasks:readonly NarrativeNeuralTask[];
      thresholds:Readonly<Record<NarrativeNeuralTask,number>>;
      weightsUpdated:false;
    }>
  }> {
    invariant(this.#artifact.headCompatibility!=="requires-retraining",
      "No se pueden calibrar cabezas obsoletas; deben reentrenarse sobre el encoder actualizado.");
    invariant(this.#artifact.decisionCalibrationQuality!=="human-adjudicated",
      "La calibración weak-label no puede degradar una calibración gold humana existente.");
    invariant(Array.isArray(examples)&&examples.length>0,"Calibración weak-label vacía.");
    const externalExamples=examples.filter(example=>example?.provenance?.origin==="external-corpus");
    if(externalExamples.length)validateExternalExamples(externalExamples);
    const trainWorks=new Set(this.#artifact.trainingWorkHashes);
    const calibrationWorkHashes=new Set<string>(),ids=new Set<string>();
    const context=buildContinuityContexts(examples);
    const scores=new Map<NarrativeNeuralTask,Array<{probability:number;positive:boolean}>>();
    for(const example of examples){
      validate(example,"calibration",config.allowSyntheticTestData===true);
      invariant(example.provenance.origin==="external-corpus"||
        (example.provenance.origin==="synthetic-test"&&config.allowSyntheticTestData===true),
        "La calibración weak-label solo admite corpus externo con derechos revisados o fixtures sintéticos explícitos.");
      invariant(example.annotationProvenance!==undefined&&
        (example.annotationProvenance.status==="weak"||example.annotationProvenance.status==="source-annotation"),
        "La calibración weak-label exige procedencia de etiqueta débil explícita.");
      invariant(example.provenance.origin!=="external-corpus"||
        (example.rightsManifest!==undefined&&example.rightsManifest.privacyReview?.status==="approved"),
        "La calibración externa exige manifiesto de derechos y privacidad aprobado.");
      const identities=workIdentityHashes(example.provenance);
      invariant(identities.every(identity=>!trainWorks.has(identity)),
        "Fuga train/calibration por obra: "+example.provenance.workId);
      for(const identity of identities)calibrationWorkHashes.add(identity);
      invariant(!ids.has(example.id),"ID weak-label de calibración duplicado: "+example.id);
      ids.add(example.id);
      invariant(this.supportsLanguageVariant(example.language,example.variant),
        "Calibración incluye variante no entrenada: "+example.language+"/"+example.variant);
      const head=this.#artifact.heads[example.task];
      invariant(head,"No existe cabeza entrenada para "+example.task+".");
      const localeSupport=this.#artifact.training.taskLanguageVariantLabelWorkSupport?.[
        JSON.stringify([example.task,example.language,example.variant])
      ];
      if(!localeSupport||!head.labels.every(label=>
        Number.isSafeInteger(localeSupport[label])&&localeSupport[label]!>0))continue;
      invariant(head.labels.includes("signal-present")&&head.labels.includes("signal-absent"),
        "La calibración weak-label requiere una cabeza binaria completa.");
      const state=advanceMemoryOverNarrativeSpans(this,
        context.spansById.get(example.id)??[example.text],example.language,example.variant,
        memoryIdentityForExample(example));
      const positiveIndex=head.labels.indexOf("signal-present");
      const probabilities=correctClassWeightedProbabilities(head.labels,head.weights.map((row,index)=>
        row.reduce((sum,weight,hiddenIndex)=>sum+weight*state.hiddenState[hiddenIndex]!,head.bias[index]!)),
        example.task,this.#artifact.training.classLossWeights);
      const rows=scores.get(example.task)??[];
      rows.push({probability:probabilities[positiveIndex]!,positive:example.label==="signal-present"});
      scores.set(example.task,rows);
    }
    invariant(calibrationWorkHashes.size>0,"No hay obras independientes para calibración weak-label.");
    const existing=this.#artifact.decisionCalibrationWorkHashes;
    if(existing!==undefined){
      const previous=new Set(existing);
      invariant(previous.size===calibrationWorkHashes.size&&
        [...previous].every(value=>calibrationWorkHashes.has(value)),
        "No se puede sustituir el conjunto de obras de calibración ya registrado.");
    }
    const thresholds={} as Record<NarrativeNeuralTask,number>;
    const calibratedTasks:NarrativeNeuralTask[]=[],fallbackTasks:NarrativeNeuralTask[]=[];
    for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
      const rows=scores.get(task)??[];
      if(rows.some(row=>row.positive)&&rows.some(row=>!row.positive)){
        thresholds[task]=selectNarrativeNeuralRecallAwareThreshold(rows);
        calibratedTasks.push(task);
      }else{
        thresholds[task]=0.5;
        fallbackTasks.push(task);
      }
    }
    const engine=new NarrativeNeuralSequenceEngine({
      ...this.#artifact,decisionThresholds:Object.freeze(thresholds),
      decisionCalibrationWorkHashes:Object.freeze([...calibrationWorkHashes].sort()),
      decisionCalibrationQuality:"weak-label",headCompatibility:"current"
    });
    const report=Object.freeze({
      labelQuality:"weak-label" as const,goldEvaluation:false as const,productionEligible:false as const,
      examples:examples.length,calibrationWorkCount:calibrationWorkHashes.size,
      calibratedTasks:Object.freeze(calibratedTasks),fallbackTasks:Object.freeze(fallbackTasks),
      thresholds:Object.freeze(thresholds),weightsUpdated:false as const
    });
    return Object.freeze({engine,report});
  }

  /**
   * Compares predictions with source-provided weak labels without promoting
   * them to human gold. This diagnostic deliberately does not fit thresholds,
   * alter weights, or authorize production.
   */
  evaluateWeakLabels(examples:readonly NarrativeNeuralExample[],
    split:"calibration"|"test"="test"):NarrativeNeuralWeakLabelEvaluationReport{
    invariant(Array.isArray(examples)&&examples.length>0,"Evaluación weak-label vacía.");
    validateExternalExamples(examples);
    const trainWorks=new Set(this.#artifact.trainingWorkHashes);
    const calibrationWorks=new Set(this.#artifact.decisionCalibrationWorkHashes??[]);
    const ids=new Set<string>();
    const continuityContext=buildContinuityContexts(examples);
    const labels=["signal-present","signal-absent"];
    type Confusion=Map<string,Map<string,number>>;
    const taskConfusions=new Map<string,Confusion>();
    const taskLocaleConfusions=new Map<string,Confusion>();
    const byLanguage:Record<string,Metrics>={},byVariant:Record<string,Metrics>={},
      byLanguageVariant:Record<string,Metrics>={};
    const rankingRowsByTask=new Map<string,{probability:number;positive:boolean}[]>();
    const rankingRowsByTaskLocale=new Map<string,{probability:number;positive:boolean}[]>();
    let correct=0,abstained=0,supportedExamples=0;
    const unsupportedLanguageVariants=new Set<string>();
    const addSimple=(target:Record<string,Metrics>,key:string,matched:boolean,wasAbstained:boolean)=>{
      const item=target[key]??{examples:0,correct:0,accuracy:0,abstained:0};
      item.examples+=1;
      if(matched)item.correct+=1;
      if(wasAbstained)item.abstained+=1;
      item.accuracy=item.correct/item.examples;
      target[key]=item;
    };
    const addConfusion=(target:Map<string,Confusion>,key:string,gold:string,predicted:string)=>{
      const matrix=target.get(key)??new Map<string,Map<string,number>>();
      const row=matrix.get(gold)??new Map<string,number>();
      row.set(predicted,(row.get(predicted)??0)+1);
      matrix.set(gold,row);
      target.set(key,matrix);
    };
    for(const example of examples){
      validate(example,split==="calibration"?"calibration":"evaluation");
      invariant(labels.includes(example.label),
        "La evaluación weak-label requiere exactamente signal-present/signal-absent.");
      invariant(example.provenance.origin==="external-corpus"&&
        example.annotationProvenance!==undefined&&
        (example.annotationProvenance.status==="weak"||
          example.annotationProvenance.status==="source-annotation"),
        "La evaluación weak-label solo admite etiquetas externas identificadas como débiles o de fuente.");
      const supportedVariant=this.supportsLanguageVariant(example.language,example.variant);
      if(!supportedVariant)unsupportedLanguageVariants.add(example.language+"/"+example.variant);
      const identities=workIdentityHashes(example.provenance);
      invariant(identities.every(identity=>!trainWorks.has(identity)),
        "Fuga train/"+split+" por obra: "+example.provenance.workId);
      if(split==="test"&&calibrationWorks.size>0){
        invariant(identities.every(identity=>!calibrationWorks.has(identity)),
          "Fuga calibration/test por obra: "+example.provenance.workId);
      }
      if(split==="calibration"&&calibrationWorks.size>0){
        invariant(identities.every(identity=>calibrationWorks.has(identity)),
          "La evaluación calibration no coincide con las obras registradas para calibración.");
      }
      invariant(!ids.has(example.id),"ID weak-label duplicado: "+example.id);
      ids.add(example.id);
      let predicted="__abstain__",wasAbstained=true;
      if(supportedVariant){
        const state=advanceMemoryOverNarrativeSpans(this,
          continuityContext.spansById.get(example.id)??[example.text],example.language,example.variant,
          memoryIdentityForExample(example));
        const prediction=this.predictFromMemoryState(example.task,state,0);
        predicted=prediction.abstained?"__abstain__":prediction.label;
        wasAbstained=prediction.abstained;
        const positiveProbability=prediction.alternatives.find(item=>item.label==="signal-present")?.probability;
        if(positiveProbability!==undefined){
          const row={probability:positiveProbability,positive:example.label==="signal-present"};
          const taskRows=rankingRowsByTask.get(example.task)??[];
          taskRows.push(row);rankingRowsByTask.set(example.task,taskRows);
          const localeKey=example.task+"/"+example.language+"/"+example.variant;
          const localeRows=rankingRowsByTaskLocale.get(localeKey)??[];
          localeRows.push(row);rankingRowsByTaskLocale.set(localeKey,localeRows);
        }
      }
      const matched=!wasAbstained&&predicted===example.label;
      if(matched)correct+=1;
      if(wasAbstained)abstained+=1;
      else supportedExamples+=1;
      addConfusion(taskConfusions,example.task,example.label,predicted);
      addConfusion(taskLocaleConfusions,example.task+"/"+example.language+"/"+example.variant,
        example.label,predicted);
      addSimple(byLanguage,example.language,matched,wasAbstained);
      addSimple(byVariant,example.variant,matched,wasAbstained);
      addSimple(byLanguageVariant,example.language+"/"+example.variant,matched,wasAbstained);
    }
    const taskMetrics=(matrix:Confusion):NarrativeNeuralSequenceTaskMetrics=>{
      let examplesCount=0,truePositives=0,abstainedCount=0;
      const byLabel:Record<string,NarrativeNeuralSequenceClassMetrics>={};
      const recalls:number[]=[],f1s:number[]=[];
      for(const label of labels){
        const row=matrix.get(label)??new Map<string,number>();
        const support=[...row.values()].reduce((sum,count)=>sum+count,0);
        examplesCount+=support;
        const predicted=[...matrix.values()].reduce((sum,counts)=>sum+(counts.get(label)??0),0);
        const tp=row.get(label)??0;
        truePositives+=tp;
        const precision=predicted?tp/predicted:0;
        const recall=support?tp/support:0;
        const f1=precision+recall?2*precision*recall/(precision+recall):0;
        recalls.push(recall);f1s.push(f1);
        byLabel[label]=Object.freeze({support,predicted,truePositive:tp,precision,recall,f1});
      }
      for(const row of matrix.values())abstainedCount+=row.get("__abstain__")??0;
      const accuracy=examplesCount?truePositives/examplesCount:0;
      return Object.freeze({
        examples:examplesCount,correct:truePositives,accuracy,abstained:abstainedCount,
        macroF1:f1s.reduce((sum,value)=>sum+value,0)/labels.length,
        balancedAccuracy:recalls.reduce((sum,value)=>sum+value,0)/labels.length,
        byLabel:Object.freeze(byLabel)
      });
    };
    const byTask=Object.fromEntries([...taskConfusions].map(([key,matrix])=>[key,taskMetrics(matrix)]));
    const byTaskLanguageVariant=Object.fromEntries([...taskLocaleConfusions].map(([key,matrix])=>[key,taskMetrics(matrix)]));
    return freeze({
      labelQuality:"weak-label" as const,productionEligible:false as const,split,
      thresholdCalibrationQuality:this.#artifact.decisionCalibrationQuality??(this.#artifact.decisionThresholds?"legacy-unknown":"none"),
      thresholdCalibrationWorkCount:this.#artifact.decisionCalibrationWorkHashes?.length??0,
      examples:examples.length,correct,accuracy:correct/examples.length,abstained,
      supportedExamples,coverage:supportedExamples/examples.length,
      unsupportedLanguageVariants:Object.freeze([...unsupportedLanguageVariants].sort()),
      byTask:Object.freeze(byTask),byTaskLanguageVariant:Object.freeze(byTaskLanguageVariant),
      byLanguage:Object.freeze(byLanguage),byVariant:Object.freeze(byVariant),
      byLanguageVariant:Object.freeze(byLanguageVariant),
      rankingByTask:Object.freeze(Object.fromEntries([...rankingRowsByTask.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0)
        .map(([key,rows])=>[key,calculateNarrativeNeuralWeakLabelRankingMetrics(rows)]))),
      rankingByTaskLanguageVariant:Object.freeze(Object.fromEntries([...rankingRowsByTaskLocale.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0)
        .map(([key,rows])=>[key,calculateNarrativeNeuralWeakLabelRankingMetrics(rows)]))),
      limitations:Object.freeze([
        "Las métricas comparan el modelo con etiquetas proporcionadas por la fuente; no son human-gold.",
        "No se ajustan umbrales ni se modifica el checkpoint durante esta evaluación.",
        "La calidad de las etiquetas débiles puede limitar o sesgar el resultado.",
        "Las variantes no entrenadas y las cabezas sin soporte local cuentan como abstenciones; se informan por separado.",
        "La cobertura es la fracción de ejemplos con predicción no abstencionista; no equivale a exactitud.",
        "El reporte no demuestra generalización a obras, géneros, idiomas o variantes no representados."
      ])
    });
  }

  evaluate(examples:readonly NarrativeNeuralExample[],split:"calibration"|"test"="test",
    config:Readonly<{allowSyntheticTestData?:boolean}>={}):Readonly<{
    examples:number;correct:number;accuracy:number;abstained:number;
    byTask:Readonly<Record<string,NarrativeNeuralSequenceTaskMetrics>>;
    byTaskLanguageVariant:Readonly<Record<string,NarrativeNeuralSequenceTaskMetrics>>;
    byLanguage:Readonly<Record<string,Metrics>>;byVariant:Readonly<Record<string,Metrics>>;
    byLanguageVariant:Readonly<Record<string,Metrics>>;
  }>{
    invariant(Array.isArray(examples)&&examples.length>0,"Holdout vacío.");
    validateExternalExamples(examples);
    const trainWorks=new Set(this.#artifact.trainingWorkHashes),
      calibrationWorks=new Set(this.#artifact.decisionCalibrationWorkHashes??[]),ids=new Set<string>();
    if(split==="test"&&this.#artifact.decisionThresholds!==undefined){
      invariant(calibrationWorks.size>0,
        "Debe registrar obras de calibración antes de evaluar test con umbrales calibrados.");
    }
    const allowSyntheticCalibration=split==="calibration"&&config.allowSyntheticTestData===true;
    for (const ex of examples) validate(ex, split === "calibration" ? "calibration" : "evaluation",
      split==="test"||allowSyntheticCalibration);
    const continuityContext=buildContinuityContexts(examples);
    const byTask:Record<string,Metrics>={},byLanguage:Record<string,Metrics>={},byVariant:Record<string,Metrics>={},byLanguageVariant:Record<string,Metrics>={},byTaskLanguageVariant:Record<string,Metrics>={};
    const taskConfusions=new Map<string,Map<string,Map<string,number>>>();
    const taskLanguageVariantConfusions=new Map<string,Map<string,Map<string,number>>>();
    const taskGoldSupportCounts=new Map<string,Map<string,number>>();
    const taskLanguageVariantGoldSupportCounts=new Map<string,Map<string,number>>();
    let correct=0,abstained=0;
    const addGoldSupport=(target:Map<string,Map<string,number>>,key:string,label:string)=>{
      const counts=target.get(key)??new Map<string,number>();
      counts.set(label,(counts.get(label)??0)+1);
      target.set(key,counts);
    };
    const add=(target:Record<string,Metrics>,key:string,matched:boolean,wasAbstained:boolean)=>{
      const item=target[key]??{examples:0,correct:0,accuracy:0,abstained:0};
      item.examples+=1;
      if(matched)item.correct+=1;
      if(wasAbstained)item.abstained+=1;
      item.accuracy=item.correct/item.examples;
      target[key]=item;
    };
    for(const ex of examples){
      validate(ex,split==="calibration"?"calibration":"evaluation",
        split==="test"||allowSyntheticCalibration);
      requireAdjudicatedSupervision(ex,"La evaluación de cabezas multitarea",
        split==="test"||allowSyntheticCalibration);
      invariant(this.supportsLanguageVariant(ex.language,ex.variant),
        "Holdout incluye una variante no entrenada: "+ex.language+"/"+ex.variant);
      const workIdentityHashesForExample=workIdentityHashes(ex.provenance);
      invariant(workIdentityHashesForExample.every(identity=>!trainWorks.has(identity)),
        "Fuga train/"+split+" por obra: "+ex.provenance.workId);
      if(split==="test"&&calibrationWorks.size>0){
        invariant(workIdentityHashesForExample.every(identity=>!calibrationWorks.has(identity)),
          "Fuga calibration/test por obra: "+ex.provenance.workId);
      }
      if(split==="calibration"&&calibrationWorks.size>0){
        invariant(workIdentityHashesForExample.every(identity=>calibrationWorks.has(identity)),
          "La obra no pertenece al conjunto de calibración registrado: "+ex.provenance.workId);
      }
      invariant(!ids.has(ex.id),"ID holdout duplicado: "+ex.id);ids.add(ex.id);
      const memoryState=advanceMemoryOverNarrativeSpans(this,
        continuityContext.spansById.get(ex.id)??[ex.text],ex.language,ex.variant,memoryIdentityForExample(ex));
      const prediction=this.predictFromMemoryState(ex.task,memoryState,0);
      const predicted=prediction.label;
      const wasAbstained=prediction.abstained;
      const matched=!wasAbstained&&predicted===ex.label;
      if(matched)correct+=1;
      if(wasAbstained)abstained+=1;
      add(byTask,ex.task,matched,wasAbstained);
      add(byLanguage,ex.language,matched,wasAbstained);
      add(byVariant,ex.variant,matched,wasAbstained);
      add(byLanguageVariant,ex.language+"/"+ex.variant,matched,wasAbstained);
      const groupKey=ex.task+"/"+ex.language+"/"+ex.variant;
      add(byTaskLanguageVariant,groupKey,matched,wasAbstained);
      addGoldSupport(taskGoldSupportCounts,ex.task,ex.label);
      addGoldSupport(taskLanguageVariantGoldSupportCounts,groupKey,ex.label);
      const groupMatrix=taskLanguageVariantConfusions.get(groupKey)??new Map<string,Map<string,number>>();
      const groupGoldRow=groupMatrix.get(ex.label)??new Map<string,number>();
      if(!wasAbstained)groupGoldRow.set(predicted,(groupGoldRow.get(predicted)??0)+1);
      groupMatrix.set(ex.label,groupGoldRow);taskLanguageVariantConfusions.set(groupKey,groupMatrix);
      const taskMatrix=taskConfusions.get(ex.task)??new Map<string,Map<string,number>>();
      const goldRow=taskMatrix.get(ex.label)??new Map<string,number>();
      if(!wasAbstained)goldRow.set(predicted,(goldRow.get(predicted)??0)+1);
      taskMatrix.set(ex.label,goldRow);taskConfusions.set(ex.task,taskMatrix);
    }
    const detail=(base:Metrics,matrix:Map<string,Map<string,number>>,
      goldSupport:Map<string,number>):NarrativeNeuralSequenceTaskMetrics=>{
      const goldLabels=[...goldSupport.keys()].sort();
      const labels=[...new Set([...goldLabels,...[...matrix.values()].flatMap(row=>[...row.keys()])])].sort();
      const byLabel:Record<string,NarrativeNeuralSequenceClassMetrics>={};
      for(const label of labels){
        const support=goldSupport.get(label)??0;
        let predicted=0;
        for(const row of matrix.values())predicted+=row.get(label)??0;
        const truePositive=matrix.get(label)?.get(label)??0;
        const precision=predicted===0?0:truePositive/predicted;
        const recall=support===0?0:truePositive/support;
        const f1=precision+recall===0?0:2*precision*recall/(precision+recall);
        byLabel[label]=Object.freeze({support,predicted,truePositive,precision,recall,f1});
      }
      const macroF1=labels.length?labels.reduce((sum,label)=>sum+byLabel[label]!.f1,0)/labels.length:0;
      const balancedAccuracy=goldLabels.length?goldLabels.reduce((sum,label)=>sum+byLabel[label]!.recall,0)/goldLabels.length:0;
      return Object.freeze({...base,macroF1,balancedAccuracy,byLabel:Object.freeze(byLabel)});
    };
    const detailedByTask:Record<string,NarrativeNeuralSequenceTaskMetrics>={};
    for(const [task,base] of Object.entries(byTask)) detailedByTask[task]=detail(
      base,taskConfusions.get(task)!,taskGoldSupportCounts.get(task)!);
    const detailedByTaskLanguageVariant:Record<string,NarrativeNeuralSequenceTaskMetrics>={};
    for(const [key,base] of Object.entries(byTaskLanguageVariant)){
      detailedByTaskLanguageVariant[key]=detail(
        base,taskLanguageVariantConfusions.get(key)!,taskLanguageVariantGoldSupportCounts.get(key)!);
    }
    return freeze({examples:examples.length,correct,accuracy:correct/examples.length,abstained,
      byTask:detailedByTask,byTaskLanguageVariant:detailedByTaskLanguageVariant,
      byLanguage,byVariant,byLanguageVariant});
  }

  exportArtifact():NarrativeNeuralSequenceArtifact{return this.#artifact;}
}

/** Selects the best source-specific checkpoint for an exact document language/variant. */
export function selectNarrativeNeuralSequenceEngineForDocument(
  engines: readonly NarrativeNeuralSequenceEngine[], language: string, variant: string | undefined
): NarrativeNeuralSequenceEngine | undefined {
  if (!Array.isArray(engines) || !variant) return undefined;
  const eligible=engines.filter(engine=>engine.supportsLanguageVariant(language,variant)&&
    engine.exportArtifact().headCompatibility!=="requires-retraining"&&
    engine.exportArtifact().headCompatibility!=="requires-calibration");
  if(eligible.length===0)return undefined;
  const external=eligible.filter(engine=>(engine.exportArtifact().training.provenanceCounts["external-corpus"]??0)>0);
  const project=eligible.filter(engine=>(engine.exportArtifact().training.provenanceCounts["project-original"]??0)>0);
  const candidates=external.length?external:project.length?project:eligible;
  return [...candidates].sort((a,b)=>b.exportArtifact().training.examplesSeen-a.exportArtifact().training.examplesSeen)[0];
}
function createRetentionGateDistribution():MutableRetentionGateDistribution {
  return {tokenSteps:0,hiddenValues:0,sum:0,min:Infinity,max:-Infinity,histogram:new Array<number>(10).fill(0)};
}
function addRetentionGateRates(stats:MutableRetentionGateDistribution,rates:readonly number[]):void {
  stats.tokenSteps+=1;
  for(const rate of rates){
    stats.hiddenValues+=1;
    stats.sum+=rate;
    stats.min=Math.min(stats.min,rate);
    stats.max=Math.max(stats.max,rate);
    stats.histogram[Math.min(9,Math.floor(rate*10))]!+=1;
  }
}
function freezeRetentionGateDistribution(stats:MutableRetentionGateDistribution):NarrativeNeuralRetentionGateDistribution {
  invariant(stats.tokenSteps>0&&stats.hiddenValues>0&&Number.isFinite(stats.min)&&Number.isFinite(stats.max),
    "No se observaron tasas de retención para el diagnóstico.");
  return Object.freeze({tokenSteps:stats.tokenSteps,hiddenValues:stats.hiddenValues,
    mean:stats.sum/stats.hiddenValues,min:stats.min,max:stats.max,
    histogram:Object.freeze([...stats.histogram])});
}
function thisForward(vectors:readonly number[][],input:number[][],recurrent:number[][],bias:number[],
  recurrentCarryBias:number[],recurrentCarryInputWeights:number[][],
  recurrentCarryRecurrentWeights:number[][],hiddenSize:number,initialState?:readonly number[],
  onCarryRates?:(rates:readonly number[])=>void):number[]{
  let state=initialState?Array.from(initialState):new Array<number>(hiddenSize).fill(0);
  for(const x of vectors){
    const next=new Array<number>(hiddenSize);
    const observedRates=onCarryRates?new Array<number>(hiddenSize):undefined;
    for(let h=0;h<hiddenSize;h+=1){
      let z=bias[h]!;
      for(let i=0;i<x.length;i+=1)z+=input[h]![i]!*x[i]!;
      for(let j=0;j<hiddenSize;j+=1)z+=recurrent[h]![j]!*state[j]!;
      const candidate=Math.tanh(z);
      let gateZ=recurrentCarryBias[h]!;
      for(let i=0;i<x.length;i+=1)gateZ+=recurrentCarryInputWeights[h]![i]!*x[i]!;
      for(let j=0;j<hiddenSize;j+=1)gateZ+=recurrentCarryRecurrentWeights[h]![j]!*state[j]!;
      const carryRate=logistic(gateZ);
      if(observedRates)observedRates[h]=carryRate;
      next[h]=carryRate*state[h]!+(1-carryRate)*candidate;
    }
    if(observedRates)onCarryRates!(observedRates);
    state=next;
  }
  return state;
}
