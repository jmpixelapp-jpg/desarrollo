/**
 * COMPRENSIÓN-30 — codificador neuronal secuencial propio.
 * Elman-RNN entrenable con BPTT, embeddings Unicode hasheados y ocho cabezas
 * multitarea. Implementación TypeScript/JavaScript propia, sin pesos externos.
 */
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";
import { validateNarrativeNeuralRightsReviewedExternalPackage } from "./narrative-neural-external-package.js";
import type { CorpusLanguage } from "./multilingual-corpus-readiness.js";
import type { NarrativeNeuralExample, NarrativeNeuralTask, NarrativeNeuralPrediction } from "./narrative-neural-engine.js";

export const NARRATIVE_NEURAL_SEQUENCE_VERSION = "0.8.2" as const;
export const NARRATIVE_NEURAL_RECURRENT_CARRY_RATE = 0.05 as const;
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

export const NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE = "locale-segmented-unicode-token-leaky-elman-rnn-bptt-multitask-v3" as const;
export const NARRATIVE_NEURAL_SEQUENCE_TASKS: readonly NarrativeNeuralTask[] = Object.freeze([
  "character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"
]);

export type NarrativeNeuralPriorContextSamplingStrategy = "recent-tail-v1" | "global-plus-recent-v2";

export interface NarrativeNeuralSequenceConfig {
  readonly tokenSize?: number;
  readonly hiddenSize?: number;
  readonly maxTokens?: number;
  readonly epochs?: number;
  readonly learningRate?: number;
  readonly seed?: number;
  /** Tunable inverse-frequency exponent; selected only against calibration data. */
  readonly classLossWeightExponent?: number;
  /** Optional per-head override; each value is selected against calibration only. */
  readonly classLossWeightExponentByTask?: Readonly<Partial<Record<NarrativeNeuralTask, number>>>;
  /** Global L2 norm bound applied to the complete per-example BPTT gradient. */
  readonly gradientClipNorm?: number;
  /** Controls whether prior narrative evidence is sampled only from the tail or across the full history plus tail. */
  readonly priorContextSamplingStrategy?: NarrativeNeuralPriorContextSamplingStrategy;
  readonly allowSyntheticTestData?: boolean;
}
interface SequenceHead {
  readonly labels: string[];
  readonly weights: number[][];
  readonly bias: number[];
}
export interface NarrativeNeuralSequenceTrainingReport {
  readonly architecture: typeof NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE;
  readonly version: typeof NARRATIVE_NEURAL_SEQUENCE_VERSION;
  readonly priorContextSamplingStrategy: NarrativeNeuralPriorContextSamplingStrategy;
  readonly priorContextSamplingDiversity: {
    readonly comparisonStrategy: NarrativeNeuralPriorContextSamplingStrategy;
    readonly examplesCompared: number;
    readonly examplesWithPrior: number;
    readonly examplesWithDifferentTokenSequences: number;
    readonly differingTokenPositions: number;
    readonly maximumPriorTokenCount: number;
    readonly meanPriorTokenCount: number;
  };
  /** Compares sampled training inputs with the full token stream consumed by runtime inference. */
  readonly trainingInferenceContextAlignment: {
    readonly examplesCompared: number;
    readonly examplesWithPriorContext: number;
    readonly exactSequenceMatches: number;
    readonly meanTrainingTokens: number;
    readonly meanInferenceTokens: number;
    readonly trainingTokenCoverageOfInference: number;
  };
  readonly continuityGroups: number;
  readonly continuityExamples: number;
  readonly maximumContinuityDepth: number;
  readonly meanContinuityDepth: number;
  readonly examplesSeen: number;
  readonly epochs: number;
  readonly finalTrainingLoss: number;
  /** Global-norm clipping telemetry, measured before clipping on every train step. */
  readonly gradientClipNorm: number;
  /** Fixed residual carry rate preserving a direct temporal gradient path. */
  readonly recurrentCarryRate: typeof NARRATIVE_NEURAL_RECURRENT_CARRY_RATE;
  readonly gradientClippedSteps: number;
  readonly meanGradientNorm: number;
  readonly maximumGradientNorm: number;
  /** BPTT signal magnitude by distance from the prediction position; diagnostic only. */
  readonly temporalGradientNormByLag: Readonly<Record<"lag-0"|"lag-1"|"lag-2-3"|"lag-4-7"|"lag-8-15"|"lag-16-plus", {
    readonly tokens: number;
    readonly meanNorm: number;
    readonly relativeToLagZero: number | null;
  }>>;
  /** Total gradient reaching each recurrent hidden state, including residual carry. */
  readonly temporalStateGradientNormByLag: Readonly<Record<"lag-0"|"lag-1"|"lag-2-3"|"lag-4-7"|"lag-8-15"|"lag-16-plus", {
    readonly tokens: number;
    readonly meanNorm: number;
    readonly relativeToLagZero: number | null;
  }>>;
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
  readonly provenanceCounts: Readonly<Record<string, number>>;
  readonly sampledExamples: number;
  /** Retained fraction of current-fragment tokens only; prior-context coverage is reported separately. */
  readonly averageTokenCoverage: number;
  readonly limitations: readonly string[];
}
export interface NarrativeNeuralSequenceArtifact {
  readonly format: "comprension30-sequence-neural-model";
  readonly version: typeof NARRATIVE_NEURAL_SEQUENCE_VERSION;
  readonly architecture: typeof NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE;
  readonly tokenSize: number;
  readonly hiddenSize: number;
  readonly maxTokens: number;
  readonly seed: number;
  readonly trainingWorkHashes: readonly string[];
  readonly inputWeights: number[][];
  readonly recurrentWeights: number[][];
  readonly recurrentBias: number[];
  readonly heads: Readonly<Record<string, SequenceHead>>;
  readonly decisionThresholds?: Readonly<Partial<Record<NarrativeNeuralTask, number>>>;
  /** Pair-specific thresholds; with a scoped map, unsupported pairs use neutral 0.5 instead of cross-language task-threshold transfer. */
  readonly decisionThresholdsByLanguageVariant?: Readonly<Record<string, Readonly<Partial<Record<NarrativeNeuralTask, number>>>>>;
  readonly training: NarrativeNeuralSequenceTrainingReport;
}
export interface NarrativeNeuralSequenceMemoryState {
  readonly modelVersion: string;
  readonly language: string;
  readonly variant: string;
  readonly hiddenState: readonly number[];
  readonly processedChunks: number;
  readonly chaptersSeen: number;
  /** Generación CAS del repositorio durable; no interviene en el cálculo neuronal. */
  readonly generation?: number;
}
export interface NarrativeNeuralSequencePrediction {
  readonly task: NarrativeNeuralTask;
  readonly label: string;
  readonly confidence: number;
  readonly alternatives: readonly { readonly label: string; readonly probability: number }[];
  readonly modelVersion: typeof NARRATIVE_NEURAL_SEQUENCE_VERSION;
  readonly abstained: boolean;
}
type Metrics = { examples: number; correct: number; accuracy: number };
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
export interface NarrativeNeuralSequenceRankingRow {
  readonly score: number;
  readonly positive: boolean;
}
export interface NarrativeNeuralSequenceRankingMetrics {
  readonly examples: number;
  readonly positiveSupport: number;
  readonly negativeSupport: number;
  readonly positivePrevalence: number | null;
  readonly positiveLabel: string;
  readonly rocAuc: number | null;
  readonly averagePrecision: number | null;
  readonly status: "evaluable-weak-label-ranking" | "not-evaluable-no-positive-support" | "not-evaluable-no-negative-support";
}
function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}

/**
 * Threshold-independent ranking diagnostics for the positive class.
 * ROC-AUC uses average ranks for ties; average precision groups tied scores
 * before updating precision, so arbitrary item order cannot change the result.
 */
export function calculateNarrativeNeuralSequenceRankingMetrics(
  rows: readonly NarrativeNeuralSequenceRankingRow[],
  positiveLabel = "signal-present"
): NarrativeNeuralSequenceRankingMetrics {
  invariant(Array.isArray(rows) && rows.length > 0 &&
    typeof positiveLabel === "string" && positiveLabel.trim() === positiveLabel && positiveLabel.length > 0,
    "Se requieren puntuaciones y una etiqueta positiva canónica.");
  for (const row of rows) {
    invariant(row !== null && typeof row === "object" &&
      Number.isFinite(row.score) && row.score >= 0 && row.score <= 1 &&
      typeof row.positive === "boolean",
      "Puntuación de ranking inválida.");
  }
  const positives = rows.filter(row => row.positive).length;
  const negatives = rows.length - positives;
  const base = {
    examples: rows.length,
    positiveSupport: positives,
    negativeSupport: negatives,
    positivePrevalence: positives / rows.length,
    positiveLabel
  };
  if (positives === 0) {
    return Object.freeze({...base, rocAuc:null, averagePrecision:null,
      status:"not-evaluable-no-positive-support" as const});
  }
  if (negatives === 0) {
    return Object.freeze({...base, rocAuc:null, averagePrecision:null,
      status:"not-evaluable-no-negative-support" as const});
  }

  const ascending = [...rows].sort((a,b)=>a.score-b.score);
  let positiveRankSum=0, rank=1;
  for(let start=0;start<ascending.length;){
    let end=start+1;
    while(end<ascending.length&&ascending[end]!.score===ascending[start]!.score)end+=1;
    const averageRank=(rank+(rank+(end-start)-1))/2;
    for(let index=start;index<end;index+=1){
      if(ascending[index]!.positive)positiveRankSum+=averageRank;
    }
    rank+=end-start;
    start=end;
  }
  const rocAuc=(positiveRankSum-positives*(positives+1)/2)/(positives*negatives);

  const descending=[...rows].sort((a,b)=>b.score-a.score);
  let seenPositive=0,seenNegative=0,averagePrecision=0;
  for(let start=0;start<descending.length;){
    let end=start+1;
    while(end<descending.length&&descending[end]!.score===descending[start]!.score)end+=1;
    let groupPositive=0;
    for(let index=start;index<end;index+=1)if(descending[index]!.positive)groupPositive+=1;
    seenPositive+=groupPositive;
    seenNegative+=(end-start)-groupPositive;
    if(groupPositive>0){
      averagePrecision+=(groupPositive/positives)*(seenPositive/(seenPositive+seenNegative));
    }
    start=end;
  }
  return Object.freeze({...base,rocAuc,averagePrecision,
    status:"evaluable-weak-label-ranking" as const});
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
function validate(example: NarrativeNeuralExample, split: "train" | "calibration" | "evaluation"): void {
  invariant(example && typeof example === "object", "Ejemplo secuencial inválido.");
  for (const [value, name] of [[example.id,"id"],[example.text,"text"],[example.label,"label"],
    [example.language,"language"],[example.variant,"variant"],[example.provenance?.sourceId,"sourceId"],
    [example.provenance?.workId,"workId"],[example.provenance?.release,"release"],[example.provenance?.licenseId,"licenseId"]] as const) {
    invariant(typeof value === "string" && value.trim().length > 0 && value === value.trim(), name + " debe ser canónico.");
  }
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
  } else if (example.provenance.origin === "synthetic-test") {
    invariant(split === "evaluation" || example.provenance.purpose === "training", "Finalidad sintética inválida.");
  } else invariant(example.provenance.origin === "project-original", "Origen de datos no admitido.");
}
const localeSegmenters = new Map<string, Intl.Segmenter>();

function tokenizeComplete(text: string, locale = "und"): string[] {
  let canonicalLocale: string | null = null;
  try {
    canonicalLocale = Intl.getCanonicalLocales(locale)[0] ?? null;
  } catch {
    canonicalLocale = null;
  }
  const normalizedText = text.normalize("NFKC");
  const normalized = canonicalLocale
    ? normalizedText.toLocaleLowerCase(canonicalLocale)
    : normalizedText.toLowerCase();
  if (!canonicalLocale) {
    // Invalid BCP-47 tags keep the deterministic Unicode fallback rather than
    // silently switching to generic Intl segmentation under "und".
    return normalized.match(/[\p{L}\p{M}\p{N}]+|[^\s]/gu) ?? [];
  }
  try {
    let segmenter = localeSegmenters.get(canonicalLocale);
    if (!segmenter) {
      segmenter = new Intl.Segmenter(canonicalLocale, { granularity: "word" });
      localeSegmenters.set(canonicalLocale, segmenter);
    }
    // Native Unicode word boundaries support scripts without whitespace word
    // separators (CJK, Thai, Lao, Khmer, Myanmar, and others).
    return Array.from(segmenter.segment(normalized), part => part.segment)
      .filter(part => part.trim().length > 0);
  } catch {
    // Deterministic fallback when a valid locale's native segmenter is unavailable.
    return normalized.match(/[\p{L}\p{M}\p{N}]+|[^\s]/gu) ?? [];
  }
}
function tokenize(text: string, maxTokens: number, locale = "und"): string[] {
  const all = tokenizeComplete(text, locale);
  if (all.length <= maxTokens) return all;
  // Uniform ordered sampling spans the whole document instead of dropping its middle.
  const sampled: string[] = [];
  for (let i = 0; i < maxTokens; i += 1) {
    const index = Math.round(i * (all.length - 1) / (maxTokens - 1));
    sampled.push(all[index]!);
  }
  return sampled;
}

function sampleGlobalPlusRecentPriorTokens(prior: readonly string[], budget: number): string[] {
  const count=Math.min(prior.length,budget);
  if(count===0)return [];
  const recentBudget=Math.min(Math.ceil(count/2),prior.length);
  const globalBudget=count-recentBudget;
  const olderLength=prior.length-recentBudget;
  const selected:string[]=[];
  if(globalBudget===1)selected.push(prior[0]!);
  else if(globalBudget>1){
    for(let index=0;index<globalBudget;index+=1){
      const sourceIndex=Math.round(index*(olderLength-1)/(globalBudget-1));
      selected.push(prior[sourceIndex]!);
    }
  }
  selected.push(...prior.slice(-recentBudget));
  return selected;
}

export interface NarrativeNeuralSampledContextParts {
  readonly priorTokens: readonly string[];
  readonly currentTokens: readonly string[];
}
export function sampleNarrativeContextParts(
  priorContext: string,
  currentText: string,
  maxTokens: number,
  locale = "und",
  strategy: NarrativeNeuralPriorContextSamplingStrategy = "recent-tail-v1"
): NarrativeNeuralSampledContextParts {
  invariant(typeof priorContext === "string" && typeof currentText === "string" &&
    currentText.trim().length > 0 && Number.isSafeInteger(maxTokens) &&
    maxTokens >= 2 && maxTokens <= 256, "Contexto o límite de muestreo inválido.");
  invariant(strategy==="recent-tail-v1"||strategy==="global-plus-recent-v2",
    "Estrategia de muestreo de contexto inválida.");
  const current = tokenizeComplete(currentText, locale);
  const prior = tokenizeComplete(priorContext, locale);
  if (prior.length === 0) {
    const selectedCurrent = current.length <= maxTokens
      ? current
      : tokenize(currentText, maxTokens, locale);
    return Object.freeze({ priorTokens: Object.freeze([]), currentTokens: Object.freeze(selectedCurrent) });
  }

  // Reserve up to one third of the window for the most recent prior context.
  // Previously, prior chapters were discarded whenever the current chapter
  // alone filled the window, silently removing continuity from long examples.
  const priorBudget = Math.min(prior.length, Math.max(1, Math.floor(maxTokens / 3)));
  const currentBudget = maxTokens - priorBudget;
  let selectedCurrent: string[];
  if (current.length <= currentBudget) {
    selectedCurrent = current;
  } else if (currentBudget === 1) {
    selectedCurrent = [current[current.length - 1]!];
  } else {
    selectedCurrent = [];
    for (let index = 0; index < currentBudget; index += 1) {
      const sourceIndex = Math.round(index * (current.length - 1) / (currentBudget - 1));
      selectedCurrent.push(current[sourceIndex]!);
    }
  }
  // If the current chapter is short, let its unused budget carry more history.
  const remainingPriorBudget = maxTokens - selectedCurrent.length;
  const selectedPrior=strategy==="recent-tail-v1"
    ? prior.slice(-remainingPriorBudget)
    : sampleGlobalPlusRecentPriorTokens(prior,remainingPriorBudget);
  return Object.freeze({
    priorTokens: Object.freeze(selectedPrior),
    currentTokens: Object.freeze(selectedCurrent)
  });
}
export function sampleNarrativeContextTokens(
  priorContext: string,
  currentText: string,
  maxTokens: number,
  locale = "und",
  strategy: NarrativeNeuralPriorContextSamplingStrategy = "recent-tail-v1"
): readonly string[] {
  const parts = sampleNarrativeContextParts(priorContext, currentText, maxTokens, locale, strategy);
  return Object.freeze([...parts.priorTokens, ...parts.currentTokens]);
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
function workHash(workId: string): string { return hash(workId).toString(16).padStart(8,"0"); }

function buildContinuityContexts(examples: readonly NarrativeNeuralExample[]): {
  readonly textsById: ReadonlyMap<string, string>;
  readonly priorTextsById: ReadonlyMap<string, string>;
  readonly groups: number;
  readonly examples: number;
  readonly maximumDepth: number;
  readonly meanDepth: number;
} {
  type Chunk = { readonly text: string; readonly offset?: number; readonly order: number };
  const groups = new Map<string, Map<number, Map<string, Chunk>>>();
  for (const example of examples) {
    if (!example.continuity) continue;
    let chapters = groups.get(example.continuity.continuityId);
    if (!chapters) { chapters = new Map(); groups.set(example.continuity.continuityId, chapters); }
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
  const ordered = (chunks: Map<string, Chunk>): Chunk[] => [...chunks.values()].sort((a, b) =>
    a.offset !== undefined && b.offset !== undefined ? a.offset - b.offset : a.order - b.order);
  const textsById = new Map<string, string>();
  const priorTextsById = new Map<string, string>();
  let maximumDepth = 0;
  let depthSum = 0;
  let depthCount = 0;
  for (const example of examples) {
    if (!example.continuity) {
      textsById.set(example.id, example.text);
      priorTextsById.set(example.id, "");
      continue;
    }
    const chapters = groups.get(example.continuity.continuityId)!;
    const priorChapters = [...chapters.entries()]
      .filter(([index]) => index < example.continuity!.sequenceIndex)
      .sort(([a], [b]) => a - b)
      .flatMap(([, chunks]) => ordered(chunks));
    const currentChapterPrior = ordered(chapters.get(example.continuity.sequenceIndex)!)
      .filter(chunk => example.continuity!.sequenceOffset !== undefined &&
        chunk.offset !== undefined && chunk.offset < example.continuity!.sequenceOffset);
    const context = [...priorChapters, ...currentChapterPrior].map(chunk => chunk.text);
    priorTextsById.set(example.id, context.join(" "));
    const depth = context.length + 1;
    maximumDepth = Math.max(maximumDepth, depth);
    depthSum += depth;
    depthCount += 1;
    textsById.set(example.id, [...context, example.text].join(" "));
  }
  return Object.freeze({
    textsById,
    priorTextsById,
    groups: groups.size,
    examples: examples.filter(example => example.continuity !== undefined).length,
    maximumDepth,
    meanDepth: depthCount ? depthSum / depthCount : 0
  });
}

export class NarrativeNeuralSequenceEngine {
  readonly #artifact: NarrativeNeuralSequenceArtifact;
  readonly #memoryModelVersion: string;
  private constructor(artifact: NarrativeNeuralSequenceArtifact) {
    this.#artifact = freeze(artifact);
    const identity = JSON.stringify({
      version: artifact.version, architecture: artifact.architecture, tokenSize: artifact.tokenSize,
      hiddenSize: artifact.hiddenSize, maxTokens: artifact.maxTokens, seed: artifact.seed,
      inputWeights: artifact.inputWeights, recurrentWeights: artifact.recurrentWeights,
      recurrentBias: artifact.recurrentBias, heads: artifact.heads, decisionThresholds: artifact.decisionThresholds,
      decisionThresholdsByLanguageVariant: artifact.decisionThresholdsByLanguageVariant
    });
    const forward = hash(identity).toString(16).padStart(8, "0");
    const reverse = hash(identity.split("").reverse().join("") + ":" + identity.length).toString(16).padStart(8, "0");
    this.#memoryModelVersion = artifact.version + "@" + forward + reverse;
  }
  get memoryModelVersion(): string { return this.#memoryModelVersion; }

  static train(examples: readonly NarrativeNeuralExample[], config: NarrativeNeuralSequenceConfig = {}): NarrativeNeuralSequenceEngine {
    invariant(Array.isArray(examples) && examples.length >= 16 && examples.length <= 25000, "Se requieren entre 16 y 25.000 ejemplos.");
    validateExternalExamples(examples);
    const tokenSize=config.tokenSize ?? 64, hiddenSize=config.hiddenSize ?? 48, maxTokens=config.maxTokens ?? 96;
    const epochs=config.epochs ?? 8, learningRate=config.learningRate ?? 0.025, seed=config.seed ?? 301206;
    const gradientClipNorm=config.gradientClipNorm ?? 1000;
    const priorContextSamplingStrategy=config.priorContextSamplingStrategy ?? "recent-tail-v1";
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
    invariant(Number.isSafeInteger(epochs) && epochs>=1 && epochs<=100, "epochs fuera de rango.");
    invariant(Number.isFinite(learningRate) && learningRate>0 && learningRate<=0.5, "learningRate fuera de rango.");
    invariant(Number.isFinite(gradientClipNorm) && gradientClipNorm>0 && gradientClipNorm<=1000,
      "gradientClipNorm debe ser mayor que 0 y no superar 1000.");
    invariant(priorContextSamplingStrategy==="recent-tail-v1"||priorContextSamplingStrategy==="global-plus-recent-v2",
      "priorContextSamplingStrategy no está admitida.");
    invariant(Number.isFinite(classLossWeightExponent) && classLossWeightExponent>=0 && classLossWeightExponent<=2,
      "classLossWeightExponent debe estar entre 0 y 2.");
    invariant(Object.entries(classLossWeightExponentByTask).every(([task,exponent])=>
      NARRATIVE_NEURAL_SEQUENCE_TASKS.includes(task as NarrativeNeuralTask) &&
      Number.isFinite(exponent) && exponent>=0 && exponent<=2),
      "Cada classLossWeightExponentByTask debe estar entre 0 y 2.");
    invariant(examples.length*maxTokens*hiddenSize*(tokenSize+hiddenSize)*epochs<=NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS, "Presupuesto computacional excedido.");
    const ids=new Set<string>(), workHashes=new Set<string>(), labels=new Map<string,Set<string>>();
    const taskCounts:Record<string,number>={}, labelCounts:Record<string,number>={};
    const provenanceCounts:Record<string,number>={"external-corpus":0,"project-original":0,"synthetic-test":0};
    let sampledExamples=0, totalTokens=0, retainedTokens=0;
    for (const ex of examples) {
      validate(ex,"train");
      invariant(!ids.has(ex.id),"ID de entrenamiento duplicado: "+ex.id); ids.add(ex.id);
      workHashes.add(workHash(ex.provenance.workId));
      const set=labels.get(ex.task) ?? new Set<string>(); set.add(ex.label); labels.set(ex.task,set);
      taskCounts[ex.task]=(taskCounts[ex.task] ?? 0)+1;
      labelCounts[ex.task+":"+ex.label]=(labelCounts[ex.task+":"+ex.label] ?? 0)+1;
      provenanceCounts[ex.provenance.origin]=(provenanceCounts[ex.provenance.origin] ?? 0)+1;
      const tokenCount=tokenize(ex.text,Number.MAX_SAFE_INTEGER,ex.variant).length;
      totalTokens+=tokenCount;
      retainedTokens+=Math.min(tokenCount,maxTokens-2);
      if(tokenCount>maxTokens-2) sampledExamples+=1;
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
    const heads:Record<string,SequenceHead>={};
    for (const [task,set] of labels) {
      const sorted=[...set].sort();
      heads[task]={labels:sorted,weights:sorted.map(()=>Array.from({length:hiddenSize},()=> (random()*2-1)*0.04)),bias:new Array<number>(sorted.length).fill(0)};
    }
    const continuityContext=buildContinuityContexts(examples);
    const comparisonStrategy: NarrativeNeuralPriorContextSamplingStrategy =
      priorContextSamplingStrategy==="recent-tail-v1"?"global-plus-recent-v2":"recent-tail-v1";
    let examplesWithPrior=0,examplesWithDifferentTokenSequences=0,differingTokenPositions=0;
    let maximumPriorTokenCount=0,totalPriorTokenCount=0;
    let exactTrainingInferenceSequenceMatches=0,totalSelectedNarrativeTokens=0,totalRuntimeNarrativeTokens=0;
    const vectors=examples.map(ex=>{
      const priorText=continuityContext.priorTextsById.get(ex.id) ?? "";
      const priorTokenCount=tokenizeComplete(priorText,ex.variant).length;
      if(priorTokenCount>0){
        examplesWithPrior+=1;
        totalPriorTokenCount+=priorTokenCount;
        maximumPriorTokenCount=Math.max(maximumPriorTokenCount,priorTokenCount);
      }
      const selectedTokens=sampleNarrativeContextTokens(priorText,ex.text,maxTokens-2,ex.variant,priorContextSamplingStrategy);
      const inferenceText=continuityContext.textsById.get(ex.id) ?? ex.text;
      const inferenceTokens=tokenizeComplete(inferenceText,ex.variant);
      totalSelectedNarrativeTokens+=selectedTokens.length;
      totalRuntimeNarrativeTokens+=inferenceTokens.length;
      if(selectedTokens.length===inferenceTokens.length&&
        selectedTokens.every((token,index)=>token===inferenceTokens[index])){
        exactTrainingInferenceSequenceMatches+=1;
      }
      const comparisonTokens=sampleNarrativeContextTokens(priorText,ex.text,maxTokens-2,ex.variant,comparisonStrategy);
      const length=Math.max(selectedTokens.length,comparisonTokens.length);
      let sampleDifferences=0;
      for(let index=0;index<length;index+=1){
        if(selectedTokens[index]!==comparisonTokens[index])sampleDifferences+=1;
      }
      if(sampleDifferences>0){
        examplesWithDifferentTokenSequences+=1;
        differingTokenPositions+=sampleDifferences;
      }
      return [
        ...languageConditionTokens(ex.language,ex.variant),
        ...selectedTokens
      ].map(token=>tokenVector(token,tokenSize,seed));
    });
    const priorContextSamplingDiversity={
      comparisonStrategy,examplesCompared:examples.length,examplesWithPrior,
      examplesWithDifferentTokenSequences,differingTokenPositions,
      maximumPriorTokenCount,
      meanPriorTokenCount:examplesWithPrior?totalPriorTokenCount/examplesWithPrior:0
    };
    const trainingInferenceContextAlignment={
      examplesCompared:examples.length,
      examplesWithPriorContext:examplesWithPrior,
      exactSequenceMatches:exactTrainingInferenceSequenceMatches,
      meanTrainingTokens:examples.length?totalSelectedNarrativeTokens/examples.length:0,
      meanInferenceTokens:examples.length?totalRuntimeNarrativeTokens/examples.length:0,
      trainingTokenCoverageOfInference:totalRuntimeNarrativeTokens
        ?totalSelectedNarrativeTokens/totalRuntimeNarrativeTokens:1
    };
    let finalLoss=0,gradientNormSum=0,maximumGradientNorm=0,gradientClippedSteps=0,gradientSteps=0;
    const temporalGradientBuckets={
      "lag-0":{tokens:0,sumNorm:0},
      "lag-1":{tokens:0,sumNorm:0},
      "lag-2-3":{tokens:0,sumNorm:0},
      "lag-4-7":{tokens:0,sumNorm:0},
      "lag-8-15":{tokens:0,sumNorm:0},
      "lag-16-plus":{tokens:0,sumNorm:0}
    };
    const temporalStateGradientBuckets={
      "lag-0":{tokens:0,sumNorm:0},
      "lag-1":{tokens:0,sumNorm:0},
      "lag-2-3":{tokens:0,sumNorm:0},
      "lag-4-7":{tokens:0,sumNorm:0},
      "lag-8-15":{tokens:0,sumNorm:0},
      "lag-16-plus":{tokens:0,sumNorm:0}
    };
    for(let epoch=0;epoch<epochs;epoch+=1){
      const order=examples.map((_,i)=>i);
      for(let i=order.length-1;i>0;i-=1){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j]!,order[i]!];}
      let loss=0;
      for(const sampleIndex of order){
        const ex=examples[sampleIndex]!, sequence=vectors[sampleIndex]!, head=heads[ex.task]!;
        const states:number[][]=[],candidateStates:number[][]=[];
        let previous=new Array<number>(hiddenSize).fill(0);
        for(const x of sequence){
          const state=new Array<number>(hiddenSize),candidate=new Array<number>(hiddenSize);
          for(let h=0;h<hiddenSize;h+=1){
            let z=recurrentBias[h]!;
            for(let i=0;i<tokenSize;i+=1) z+=inputWeights[h]![i]!*x[i]!;
            for(let j=0;j<hiddenSize;j+=1) z+=recurrentWeights[h]![j]!*previous[j]!;
            candidate[h]=Math.tanh(z);
            state[h]=(1-NARRATIVE_NEURAL_RECURRENT_CARRY_RATE)*candidate[h]!+
              NARRATIVE_NEURAL_RECURRENT_CARRY_RATE*previous[h]!;
          }
          candidateStates.push(candidate);states.push(state);previous=state;
        }
        const finalState=states[states.length-1]!;
        const probabilities=softmax(head.weights.map((row,i)=>row.reduce((sum,w,h)=>sum+w*finalState[h]!,head.bias[i]!)));
        const target=head.labels.indexOf(ex.label);
        const sampleWeight=taskLossWeights[ex.task]!*classLossWeights[ex.task+":"+ex.label]!;
        loss-=sampleWeight*Math.log(Math.max(probabilities[target]!,1e-12));
        const outputDelta=probabilities.map((p,i)=>(p-(i===target?1:0))*sampleWeight);
        const hiddenDelta=new Array<number>(hiddenSize).fill(0);
        // Backpropagate through the output layer with the pre-update weights.
        // Updating each row before accumulating the next hidden gradient mixes
        // parameter versions and is not the gradient of the forward pass.
        for(let o=0;o<head.labels.length;o+=1){
          for(let h=0;h<hiddenSize;h+=1){
            hiddenDelta[h]=hiddenDelta[h]!+outputDelta[o]!*head.weights[o]![h]!;
          }
        }
        // Keep the output-layer gradient until the recurrent gradient is complete:
        // clipping must operate on one global norm across every trainable parameter.
        const gradHeadWeights=head.weights.map(()=>new Array<number>(hiddenSize).fill(0));
        const gradHeadBias=[...outputDelta];
        for(let o=0;o<head.labels.length;o+=1)for(let h=0;h<hiddenSize;h+=1){
          gradHeadWeights[o]![h]=outputDelta[o]!*finalState[h]!;
        }
        const gradInput=Array.from({length:hiddenSize},()=>new Array<number>(tokenSize).fill(0));
        const gradRecurrent=Array.from({length:hiddenSize},()=>new Array<number>(hiddenSize).fill(0));
        const gradBias=new Array<number>(hiddenSize).fill(0);
        for(let t=states.length-1;t>=0;t-=1){
          const state=states[t]!,candidate=candidateStates[t]!,
            prior=t===0?new Array<number>(hiddenSize).fill(0):states[t-1]!,x=sequence[t]!;
          const delta=hiddenDelta.map((value,h)=>value*(1-NARRATIVE_NEURAL_RECURRENT_CARRY_RATE)*
            (1-candidate[h]!*candidate[h]!));
          const lag=states.length-1-t;
          const bucket=lag===0?"lag-0":lag===1?"lag-1":lag<=3?"lag-2-3":
            lag<=7?"lag-4-7":lag<=15?"lag-8-15":"lag-16-plus";
          const bucketStats=temporalGradientBuckets[bucket];
          bucketStats.tokens+=1;
          bucketStats.sumNorm+=Math.sqrt(delta.reduce((sum,value)=>sum+value*value,0));
          const stateBucketStats=temporalStateGradientBuckets[bucket];
          stateBucketStats.tokens+=1;
          stateBucketStats.sumNorm+=Math.sqrt(hiddenDelta.reduce((sum,value)=>sum+value*value,0));
          for(let h=0;h<hiddenSize;h+=1){
            gradBias[h]=gradBias[h]!+delta[h]!;
            for(let i=0;i<tokenSize;i+=1) gradInput[h]![i]=gradInput[h]![i]!+delta[h]!*x[i]!;
            for(let j=0;j<hiddenSize;j+=1) gradRecurrent[h]![j]=gradRecurrent[h]![j]!+delta[h]!*prior[j]!;
          }
          const priorDelta=new Array<number>(hiddenSize).fill(0);
          for(let j=0;j<hiddenSize;j+=1){
            priorDelta[j]=NARRATIVE_NEURAL_RECURRENT_CARRY_RATE*hiddenDelta[j]!;
            for(let h=0;h<hiddenSize;h+=1) priorDelta[j]=priorDelta[j]!+recurrentWeights[h]![j]!*delta[h]!;
          }
          for(let j=0;j<hiddenSize;j+=1) hiddenDelta[j]=priorDelta[j]!;
        }
        let squaredGradientNorm=0;
        const accumulateNorm=(values:readonly number[])=>{
          for(const value of values)squaredGradientNorm+=value*value;
        };
        for(const row of gradHeadWeights)accumulateNorm(row);
        accumulateNorm(gradHeadBias);
        for(const row of gradInput)accumulateNorm(row);
        for(const row of gradRecurrent)accumulateNorm(row);
        accumulateNorm(gradBias);
        const gradientNorm=Math.sqrt(squaredGradientNorm);
        invariant(Number.isFinite(gradientNorm),"Norma global de gradiente no finita.");
        gradientNormSum+=gradientNorm;
        gradientSteps+=1;
        maximumGradientNorm=Math.max(maximumGradientNorm,gradientNorm);
        const gradientScale=gradientNorm>gradientClipNorm?gradientClipNorm/gradientNorm:1;
        if(gradientScale<1)gradientClippedSteps+=1;
        for(let o=0;o<head.labels.length;o+=1){
          for(let h=0;h<hiddenSize;h+=1){
            head.weights[o]![h]=head.weights[o]![h]!-learningRate*gradientScale*gradHeadWeights[o]![h]!;
          }
          head.bias[o]=head.bias[o]!-learningRate*gradientScale*gradHeadBias[o]!;
        }
        for(let h=0;h<hiddenSize;h+=1){
          recurrentBias[h]=recurrentBias[h]!-learningRate*gradientScale*gradBias[h]!;
          for(let i=0;i<tokenSize;i+=1) inputWeights[h]![i]=inputWeights[h]![i]!-learningRate*gradientScale*gradInput[h]![i]!;
          for(let j=0;j<hiddenSize;j+=1) recurrentWeights[h]![j]=recurrentWeights[h]![j]!-learningRate*gradientScale*gradRecurrent[h]![j]!;
        }
      }
      finalLoss=loss/examples.length;
    }
    let correct=0;
    const trainingAccuracyByTask:Record<string,{examples:number;correct:number;accuracy:number}>={};
    for(let i=0;i<examples.length;i+=1){
      const ex=examples[i]!, head=heads[ex.task]!;
      const states=thisForward(vectors[i]!,inputWeights,recurrentWeights,recurrentBias,hiddenSize);
      const probs=correctClassWeightedProbabilities(head.labels,
        head.weights.map((row,k)=>row.reduce((sum,w,h)=>sum+w*states[h]!,head.bias[k]!)),ex.task,classLossWeights);
      const matched=head.labels[probs.indexOf(Math.max(...probs))]===ex.label;
      if(matched) correct+=1;
      const stats=trainingAccuracyByTask[ex.task]??{examples:0,correct:0,accuracy:0};
      stats.examples+=1;if(matched)stats.correct+=1;stats.accuracy=stats.correct/stats.examples;
      trainingAccuracyByTask[ex.task]=stats;
    }
    const lagZeroMean=temporalGradientBuckets["lag-0"].tokens
      ?temporalGradientBuckets["lag-0"].sumNorm/temporalGradientBuckets["lag-0"].tokens:0;
    const temporalGradientNormByLag=Object.fromEntries(
      Object.entries(temporalGradientBuckets).map(([bucket,stats])=>[
        bucket,{
          tokens:stats.tokens,
          meanNorm:stats.tokens?stats.sumNorm/stats.tokens:0,
          relativeToLagZero:stats.tokens&&lagZeroMean>0
            ?(stats.sumNorm/stats.tokens)/lagZeroMean:null
        }
      ])
    ) as NarrativeNeuralSequenceTrainingReport["temporalGradientNormByLag"];
    const stateLagZeroMean=temporalStateGradientBuckets["lag-0"].tokens
      ?temporalStateGradientBuckets["lag-0"].sumNorm/temporalStateGradientBuckets["lag-0"].tokens:0;
    const temporalStateGradientNormByLag=Object.fromEntries(
      Object.entries(temporalStateGradientBuckets).map(([bucket,stats])=>[
        bucket,{
          tokens:stats.tokens,
          meanNorm:stats.tokens?stats.sumNorm/stats.tokens:0,
          relativeToLagZero:stats.tokens&&stateLagZeroMean>0
            ?(stats.sumNorm/stats.tokens)/stateLagZeroMean:null
        }
      ])
    ) as NarrativeNeuralSequenceTrainingReport["temporalStateGradientNormByLag"];
    const report:NarrativeNeuralSequenceTrainingReport={
      architecture:NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE,version:NARRATIVE_NEURAL_SEQUENCE_VERSION,
      priorContextSamplingStrategy,priorContextSamplingDiversity,trainingInferenceContextAlignment,
      continuityGroups:continuityContext.groups,continuityExamples:continuityContext.examples,
      maximumContinuityDepth:continuityContext.maximumDepth,
      meanContinuityDepth:continuityContext.meanDepth,
      examplesSeen:examples.length,epochs,finalTrainingLoss:finalLoss,
      gradientClipNorm,recurrentCarryRate:NARRATIVE_NEURAL_RECURRENT_CARRY_RATE,
      gradientClippedSteps,meanGradientNorm:gradientSteps?gradientNormSum/gradientSteps:0,
      maximumGradientNorm,temporalGradientNormByLag,temporalStateGradientNormByLag,
      trainingAccuracy:correct/examples.length,
      trainingAccuracyByTask,taskCounts,taskLossWeights,classLossWeights,
      classLossWeightExponent,
      classLossWeightExponentByTask,
      classLossWeightMaxRatio:NARRATIVE_NEURAL_MAX_CLASS_LOSS_WEIGHT_RATIO,
      labelCounts,languages:[...new Set(examples.map(x=>x.language))].sort(),
      variants:[...new Set(examples.map(x=>x.variant))].sort(),
      languageVariants:[...new Set(examples.map(x=>x.language+"/"+x.variant))].sort(),
      provenanceCounts,sampledExamples,averageTokenCoverage:totalTokens?retainedTokens/totalTokens:1,
      limitations:[
        "Codificador recurrente Elman con ruta residual de memoria: cada estado conserva el 90% del estado previo y aprende el 10% de la actualización candidata; BPTT retropropaga por ambas rutas.",
        "La ventana de entrenamiento conserva el fragmento objetivo completo cuando cabe y selecciona el contexto previo mediante la estrategia registrada (cola reciente o cobertura global más cola). Si el fragmento objetivo excede la ventana, usa muestreo uniforme de principio, medio y final. Los tokens omitidos aún pueden contener hechos relevantes.",
        "La ruta residual atenúa menos el gradiente a corto/medio plazo, pero no garantiza memoria semántica indefinida; el horizonte sigue limitado por la secuencia procesada y el estado aprendido.",
        "Cuando los ejemplos incluyen continuidad por obra e índice, BPTT incorpora los fragmentos anteriores disponibles; sin esos metadatos, cada ejemplo se procesa de forma independiente.",
        "Las etiquetas débiles no equivalen a anotación narrativa gold ni a comprensión humana.",
        "La pérdida y los gradientes usan ponderación inversa a la frecuencia por tarea y por clase (raíz cuadrada, normalizada a media 1) para reducir el dominio de tareas y clases sobrerrepresentadas.",
        "Cada paso aplica clipping por norma L2 global al gradiente conjunto de las ocho cabezas y del RNN; el informe registra frecuencia y magnitud previa al clipping.",
        "La cobertura real corresponde solo a idiomas y variantes presentes en los ejemplos.",
        ...(priorContextSamplingDiversity.examplesWithDifferentTokenSequences===0
          ? ["La estrategia alternativa de contexto previo produjo las mismas secuencias de tokens en todos los ejemplos; la ablación no demuestra un efecto de muestreo."]
          : [])
      ]
    };
    return new NarrativeNeuralSequenceEngine({format:"comprension30-sequence-neural-model",version:NARRATIVE_NEURAL_SEQUENCE_VERSION,
      architecture:NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE,tokenSize,hiddenSize,maxTokens,seed,
      trainingWorkHashes:[...workHashes].sort(),inputWeights,recurrentWeights,recurrentBias,heads,training:report});
  }

  static fromArtifact(artifact:NarrativeNeuralSequenceArtifact):NarrativeNeuralSequenceEngine{
    invariant(artifact?.format==="comprension30-sequence-neural-model" && artifact.version===NARRATIVE_NEURAL_SEQUENCE_VERSION &&
      artifact.architecture===NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE,"Checkpoint secuencial incompatible.");
    invariant(Number.isSafeInteger(artifact.tokenSize)&&artifact.tokenSize>=16&&artifact.tokenSize<=256&&
      Number.isSafeInteger(artifact.hiddenSize)&&artifact.hiddenSize>=8&&artifact.hiddenSize<=256&&
      Number.isSafeInteger(artifact.maxTokens)&&artifact.maxTokens>=8&&artifact.maxTokens<=256,"Dimensiones secuenciales inválidas.");
    invariant(Array.isArray(artifact.trainingWorkHashes)&&artifact.trainingWorkHashes.every(x=>/^[0-9a-f]{8}$/u.test(x))&&
      new Set(artifact.trainingWorkHashes).size===artifact.trainingWorkHashes.length,"Hashes de obras inválidos.");
    invariant(artifact.decisionThresholds===undefined || Object.entries(artifact.decisionThresholds).every(([task,value])=>
      NARRATIVE_NEURAL_SEQUENCE_TASKS.includes(task as NarrativeNeuralTask)&&Number.isFinite(value)&&value>=0&&value<=1),
      "Umbrales de decisión del checkpoint inválidos.");
    invariant(artifact.training?.recurrentCarryRate===NARRATIVE_NEURAL_RECURRENT_CARRY_RATE,
      "La tasa de memoria residual del checkpoint es incompatible.");
    invariant(Array.isArray(artifact.training?.languageVariants)&&artifact.training.languageVariants.length>0&&
      artifact.training.languageVariants.every((pair,index,array)=>typeof pair==="string"&&pair.includes("/")&&
        (index===0||array[index-1]!<pair)), "Pares de idioma/variante del checkpoint inválidos.");
    for(const pair of artifact.training.languageVariants){
      const separator=pair.indexOf("/"),language=pair.slice(0,separator),variant=pair.slice(separator+1);
      const allowed=TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[language as CorpusLanguage];
      invariant(Array.isArray(allowed)&&allowed.includes(variant)&&artifact.training.languages.includes(language)&&
        artifact.training.variants.includes(variant), "Par idioma/variante no admitido en checkpoint: "+pair);
    }
    invariant(artifact.decisionThresholdsByLanguageVariant===undefined ||
      (artifact.decisionThresholdsByLanguageVariant!==null &&
       typeof artifact.decisionThresholdsByLanguageVariant==="object" &&
       !Array.isArray(artifact.decisionThresholdsByLanguageVariant) &&
       Object.entries(artifact.decisionThresholdsByLanguageVariant).every(([pair,thresholds])=>
         artifact.training.languageVariants.includes(pair) && thresholds!==null &&
         typeof thresholds==="object" && !Array.isArray(thresholds) &&
         Object.entries(thresholds).every(([task,value])=>
           NARRATIVE_NEURAL_SEQUENCE_TASKS.includes(task as NarrativeNeuralTask) &&
           Number.isFinite(value) && value>=0 && value<=1))),
      "Umbrales de decisión por idioma/variante inválidos.");
    const h=artifact.hiddenSize,t=artifact.tokenSize;
    // Reject finite-but-extreme checkpoint values too: they can overflow dot products
    // and turn softmax probabilities into NaN during inference.
    const boundedWeight=(value:number)=>Number.isFinite(value)&&Math.abs(value)<=1_000_000;
    invariant(Array.isArray(artifact.inputWeights)&&artifact.inputWeights.length===h&&artifact.inputWeights.every(r=>r.length===t&&r.every(boundedWeight)),
      "Pesos de entrada inválidos.");
    invariant(Array.isArray(artifact.recurrentWeights)&&artifact.recurrentWeights.length===h&&artifact.recurrentWeights.every(r=>r.length===h&&r.every(boundedWeight)),
      "Pesos recurrentes inválidos.");
    invariant(Array.isArray(artifact.recurrentBias)&&artifact.recurrentBias.length===h&&artifact.recurrentBias.every(boundedWeight),"Sesgos recurrentes inválidos.");
    const expectedHeadTasks=[...NARRATIVE_NEURAL_SEQUENCE_TASKS].sort();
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
    return new NarrativeNeuralSequenceEngine(JSON.parse(JSON.stringify(artifact)) as NarrativeNeuralSequenceArtifact);
  }

  supportsLanguage(language:string):boolean{return this.#artifact.training.languages.includes(language);}
  supportsVariant(variant:string):boolean{return this.#artifact.training.variants.includes(variant);}
  supportsLanguageVariant(language:string,variant:string):boolean{
    return this.#artifact.training.languageVariants.includes(language+"/"+variant);
  }

  createInitialMemoryState(language:string,variant:string):NarrativeNeuralSequenceMemoryState{
    invariant(this.supportsLanguageVariant(language,variant),"El modelo no cubre el par idioma/variante solicitado.");
    return Object.freeze({modelVersion:this.#memoryModelVersion,language,variant,
      hiddenState:Object.freeze(new Array<number>(this.#artifact.hiddenSize).fill(0)),processedChunks:0,chaptersSeen:0});
  }

  advanceMemory(text:string,language:string,variant:string,previousState?:NarrativeNeuralSequenceMemoryState):NarrativeNeuralSequenceMemoryState{
    invariant(this.supportsLanguageVariant(language,variant),"El modelo no cubre el par idioma/variante solicitado.");
    invariant(typeof text==="string"&&text.trim().length>0&&text.length<=NARRATIVE_NEURAL_SEQUENCE_MAX_DOCUMENT_CHARS,"Texto de memoria vacío o demasiado largo.");
    let state=previousState?Array.from(previousState.hiddenState):new Array<number>(this.#artifact.hiddenSize).fill(0);
    let processedChunks=previousState?.processedChunks??0;
    const chaptersSeen=(previousState?.chaptersSeen??0)+1;
    if(previousState){
      invariant(previousState.modelVersion===this.#memoryModelVersion&&previousState.language===language&&
        previousState.variant===variant&&state.length===this.#artifact.hiddenSize&&state.every(value=>Number.isFinite(value)&&value>=-1&&value<=1)&&
        Number.isSafeInteger(processedChunks)&&processedChunks>=0&&processedChunks<Number.MAX_SAFE_INTEGER&&
        Number.isSafeInteger(previousState.chaptersSeen)&&previousState.chaptersSeen>=0&&
        previousState.chaptersSeen<Number.MAX_SAFE_INTEGER&&processedChunks>=previousState.chaptersSeen,
        "El estado de memoria no corresponde a este modelo/idioma/variante.");
    }
    // El entrenamiento concatena la condición lingüística una sola vez al inicio
    // de cada secuencia de obra. Repetirla en cada capítulo durante inferencia cambia
    // la distribución de entrada y puede sobrescribir parte del estado narrativo.
    // Solo se añade al iniciar una memoria nueva; los capítulos posteriores continúan
    // exactamente la secuencia recurrente anterior.
    const languagePrefix=processedChunks===0?languageConditionTokens(language,variant):[];
    // La inferencia recorre el documento completo: el muestreo uniforme solo se
    // permite al construir ejemplos de entrenamiento, nunca al leer capítulos.
    const tokens=[...languagePrefix,...tokenizeComplete(text,variant)];
    const operations=tokens.length*this.#artifact.hiddenSize*(this.#artifact.tokenSize+this.#artifact.hiddenSize);
    invariant(Number.isSafeInteger(operations)&&operations<=NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,
      "El documento excede el presupuesto de inferencia secuencial; dividirlo en capítulos o fragmentos menores.");
    for(let offset=0;offset<tokens.length;offset+=this.#artifact.maxTokens){
      const vectors=tokens.slice(offset,offset+this.#artifact.maxTokens)
        .map(token=>tokenVector(token,this.#artifact.tokenSize,this.#artifact.seed));
      state=thisForward(vectors,this.#artifact.inputWeights,this.#artifact.recurrentWeights,
        this.#artifact.recurrentBias,this.#artifact.hiddenSize,state);
      processedChunks+=1;
    }
    return Object.freeze({modelVersion:this.#memoryModelVersion,language,variant,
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
    const probabilities=correctClassWeightedProbabilities(head.labels,
      head.weights.map((row,i)=>row.reduce((sum,w,h)=>sum+w*state.hiddenState[h]!,head.bias[i]!)),
      task,this.#artifact.training.classLossWeights);
    const alternatives=head.labels.map((label,i)=>({label,probability:probabilities[i]!}))
      .sort((a,b)=>b.probability-a.probability||(a.label<b.label?-1:a.label>b.label?1:0));
    const best=alternatives[0]!;
    const pairKey=state.language+"/"+state.variant;
    const pairThresholds=this.#artifact.decisionThresholdsByLanguageVariant;
    // A task-global threshold calibrated on another language/variant is not
    // evidence of calibration transfer. When pair-scoped calibration exists,
    // unsupported pairs use the predeclared neutral 0.5 threshold rather than
    // borrowing a potentially shifted threshold from the calibration language.
    const decisionThreshold=pairThresholds!==undefined
      ? pairThresholds[pairKey]?.[task] ?? 0.5
      : this.#artifact.decisionThresholds?.[task] ?? 0.5;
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
    previousState?:NarrativeNeuralSequenceMemoryState,threshold=0.55):Readonly<{prediction:NarrativeNeuralSequencePrediction;memoryState:NarrativeNeuralSequenceMemoryState}>{
    const memoryState=this.advanceMemory(text,language,variant,previousState);
    return Object.freeze({prediction:this.predictFromMemoryState(task,memoryState,threshold),memoryState});
  }

  /**
   * Ejecuta las ocho cabezas sobre un único estado recurrente compartido.
   * Evita recorrer ocho veces el mismo capítulo y devuelve memoria reutilizable
   * para el siguiente capítulo de la misma obra.
   */
  predictAllForDocument(text:string,language:string,variant:string|undefined,threshold=0.55,
    previousState?:NarrativeNeuralSequenceMemoryState):Readonly<{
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
    const memoryState=this.advanceMemory(text,language,variant,previousState);
    for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
      predictions[task]=this.predictFromMemoryState(task,memoryState,threshold);
    }
    return Object.freeze({predictions:Object.freeze(predictions),memoryState});
  }

  predictForDocument(task:NarrativeNeuralTask,text:string,language:string,variant:string|undefined,
    threshold=0.55,previousState?:NarrativeNeuralSequenceMemoryState):NarrativeNeuralSequencePrediction{
    if(!variant||!this.supportsLanguageVariant(language,variant)){
      invariant(typeof text==="string"&&text.trim().length>0&&text.length<=NARRATIVE_NEURAL_SEQUENCE_MAX_DOCUMENT_CHARS,"Texto de inferencia vacío o demasiado largo.");
      invariant(Number.isFinite(threshold)&&threshold>=0&&threshold<=1,"Umbral inválido.");
      invariant(this.#artifact.heads[task],"No existe cabeza entrenada para "+task+".");
      return Object.freeze({task,label:"",confidence:0,alternatives:Object.freeze([]),modelVersion:NARRATIVE_NEURAL_SEQUENCE_VERSION,abstained:true});
    }
    const memoryState=this.advanceMemory(text,language,variant,previousState);
    return this.predictFromMemoryState(task,memoryState,threshold);
  }

  predict(task:NarrativeNeuralTask,text:string,threshold=0.55):NarrativeNeuralSequencePrediction{
    invariant(typeof text==="string"&&text.trim().length>0&&text.length<=16384,"Texto de inferencia vacío o demasiado largo.");
    invariant(Number.isFinite(threshold)&&threshold>=0&&threshold<=1,"Umbral inválido.");
    const head=this.#artifact.heads[task]; invariant(head,"No existe cabeza entrenada para "+task+".");
    const vectors=tokenize(text,this.#artifact.maxTokens).map(token=>tokenVector(token,this.#artifact.tokenSize,this.#artifact.seed));
    const state=thisForward(vectors,this.#artifact.inputWeights,this.#artifact.recurrentWeights,this.#artifact.recurrentBias,this.#artifact.hiddenSize);
    const probabilities=correctClassWeightedProbabilities(head.labels,
      head.weights.map((row,i)=>row.reduce((sum,w,h)=>sum+w*state[h]!,head.bias[i]!)),
      task,this.#artifact.training.classLossWeights);
    const alternatives=head.labels.map((label,i)=>({label,probability:probabilities[i]!})).sort((a,b)=>b.probability-a.probability||(a.label<b.label?-1:a.label>b.label?1:0));
    const best=alternatives[0]!;
    // Without an explicit language/variant pair, do not transfer a global
    // calibration threshold learned from a different linguistic distribution.
    const decisionThreshold=this.#artifact.decisionThresholdsByLanguageVariant!==undefined
      ? 0.5
      : this.#artifact.decisionThresholds?.[task] ?? 0.5;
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

  calibrateDecisionThresholds(
    examples: readonly NarrativeNeuralExample[],
    referenceExamples?: readonly NarrativeNeuralExample[]
  ): NarrativeNeuralSequenceEngine {
    invariant(Array.isArray(examples) && examples.length > 0, "Calibración de umbrales vacía.");
    validateExternalExamples(examples);
    const trainWorks = new Set(this.#artifact.trainingWorkHashes);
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
    const scoresByLanguageVariant = new Map<string, Map<NarrativeNeuralTask, Array<{ probability: number; positive: boolean; weight?: number }>>>();
    for (const example of examples) {
      validate(example, "calibration");
      invariant(this.supportsLanguageVariant(example.language, example.variant),
        "Calibración incluye variante no entrenada: " + example.language + "/" + example.variant);
      invariant(!trainWorks.has(workHash(example.provenance.workId)),
        "Fuga train/calibration por obra: " + example.provenance.workId);
      invariant(!ids.has(example.id), "ID de calibración duplicado: " + example.id);
      ids.add(example.id);
      const head = this.#artifact.heads[example.task];
      invariant(head, "No existe cabeza entrenada para " + example.task + ".");
      invariant(head.labels.length === 2, "La calibración por umbral requiere una cabeza binaria: " + example.task);
      const positiveIndex = head.labels.indexOf("signal-present") >= 0 ? head.labels.indexOf("signal-present") : 1;
      const positiveLabel = head.labels[positiveIndex]!;
      const memoryText = context.textsById.get(example.id) ?? example.text;
      const state = this.advanceMemory(memoryText, example.language, example.variant);
      const probabilities = correctClassWeightedProbabilities(head.labels,head.weights.map((row, index) =>
        row.reduce((sum, weight, hiddenIndex) => sum + weight * state.hiddenState[hiddenIndex]!, head.bias[index]!)),
        example.task,this.#artifact.training.classLossWeights);
      const taskScores = scores.get(example.task) ?? [];
      taskScores.push({ probability: probabilities[positiveIndex]!, positive: example.label === positiveLabel });
      scores.set(example.task, taskScores);
      const pairKey=example.language+"/"+example.variant;
      const pairScores=scoresByLanguageVariant.get(pairKey)??new Map<NarrativeNeuralTask,Array<{probability:number;positive:boolean;weight?:number}>>();
      const pairTaskScores=pairScores.get(example.task)??[];
      pairTaskScores.push({probability:probabilities[positiveIndex]!,positive:example.label===positiveLabel});
      pairScores.set(example.task,pairTaskScores);
      scoresByLanguageVariant.set(pairKey,pairScores);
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
    if(referenceExamples!==undefined){
      for(const pairScores of scoresByLanguageVariant.values()){
        for(const [task,rows] of pairScores){
          const reference=referenceByTask.get(task);
          const positives=rows.filter(row=>row.positive).length;
          const negatives=rows.length-positives;
          if(!reference||reference.total===0||reference.positive===0||
             reference.positive===reference.total||positives===0||negatives===0)continue;
          const targetPrior=reference.positive/reference.total;
          const calibrationPrior=positives/rows.length;
          const positiveWeight=targetPrior/calibrationPrior;
          const negativeWeight=(1-targetPrior)/(1-calibrationPrior);
          pairScores.set(task,rows.map(row=>({...row,weight:row.positive?positiveWeight:negativeWeight})));
        }
      }
    }
    const thresholds: Partial<Record<NarrativeNeuralTask, number>> = {};
    for (const task of NARRATIVE_NEURAL_SEQUENCE_TASKS) {
      const rows = scores.get(task) ?? [];
      thresholds[task] = selectNarrativeNeuralRecallAwareThreshold(rows);

    }
    const thresholdsByLanguageVariant:Record<string,Partial<Record<NarrativeNeuralTask,number>>>={};
    for(const [pairKey,pairScores] of scoresByLanguageVariant){
      const pairThresholds:Partial<Record<NarrativeNeuralTask,number>>={};
      for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
        const rows=pairScores.get(task)??[];
        const positives=rows.filter(row=>row.positive).length;
        const negatives=rows.length-positives;
        // Avoid fitting unstable thresholds from tiny per-language samples.
        // Unsupported pairs/tasks use a fixed, predeclared neutral threshold.
        if(positives>=5&&negatives>=5){
          pairThresholds[task]=selectNarrativeNeuralRecallAwareThreshold(rows);
        }
      }
      if(Object.keys(pairThresholds).length>0)thresholdsByLanguageVariant[pairKey]=Object.freeze(pairThresholds);
    }
    return new NarrativeNeuralSequenceEngine({
      ...this.#artifact,
      decisionThresholds: Object.freeze(thresholds),
      decisionThresholdsByLanguageVariant: Object.freeze(thresholdsByLanguageVariant)
    });
  }

  evaluate(examples:readonly NarrativeNeuralExample[],split:"calibration"|"test"="test"):Readonly<{
    examples:number;correct:number;accuracy:number;
    byTask:Readonly<Record<string,NarrativeNeuralSequenceTaskMetrics>>;
    byTaskLanguageVariant:Readonly<Record<string,NarrativeNeuralSequenceTaskMetrics>>;
    byTaskScoreDiscrimination:Readonly<Record<string,NarrativeNeuralSequenceRankingMetrics>>;
    byTaskLanguageVariantScoreDiscrimination:Readonly<Record<string,NarrativeNeuralSequenceRankingMetrics>>;
    byTaskAnnotationRule:Readonly<Record<string,NarrativeNeuralSequenceTaskMetrics>>;
    byTaskAnnotationRuleLanguageVariant:Readonly<Record<string,NarrativeNeuralSequenceTaskMetrics>>;
    byLanguage:Readonly<Record<string,Metrics>>;byVariant:Readonly<Record<string,Metrics>>;
    byLanguageVariant:Readonly<Record<string,Metrics>>;
  }>{
    invariant(Array.isArray(examples)&&examples.length>0,"Holdout vacío.");
    validateExternalExamples(examples);
    const trainWorks=new Set(this.#artifact.trainingWorkHashes),ids=new Set<string>();
    for (const ex of examples) validate(ex, split === "calibration" ? "calibration" : "evaluation");
    const continuityContext=buildContinuityContexts(examples);
    const byTask:Record<string,Metrics>={},byLanguage:Record<string,Metrics>={},byVariant:Record<string,Metrics>={},byLanguageVariant:Record<string,Metrics>={},byTaskLanguageVariant:Record<string,Metrics>={};
    const byTaskAnnotationRule:Record<string,Metrics>={},byTaskAnnotationRuleLanguageVariant:Record<string,Metrics>={};
    const taskConfusions=new Map<string,Map<string,Map<string,number>>>();
    const taskLanguageVariantConfusions=new Map<string,Map<string,Map<string,number>>>();
    const taskRankingRows=new Map<string,NarrativeNeuralSequenceRankingRow[]>();
    const taskLanguageVariantRankingRows=new Map<string,NarrativeNeuralSequenceRankingRow[]>();
    const taskAnnotationRuleConfusions=new Map<string,Map<string,Map<string,number>>>();
    const taskAnnotationRuleLanguageVariantConfusions=new Map<string,Map<string,Map<string,number>>>();
    let correct=0;
    const add=(target:Record<string,Metrics>,key:string,matched:boolean)=>{
      const item=target[key]??{examples:0,correct:0,accuracy:0};item.examples+=1;if(matched)item.correct+=1;item.accuracy=item.correct/item.examples;target[key]=item;
    };
    for(const ex of examples){
      validate(ex,split==="calibration"?"calibration":"evaluation");
      invariant(this.supportsLanguageVariant(ex.language,ex.variant),
        "Holdout incluye una variante no entrenada: "+ex.language+"/"+ex.variant);
      invariant(!trainWorks.has(workHash(ex.provenance.workId)),"Fuga train/"+split+" por obra: "+ex.provenance.workId);
      invariant(!ids.has(ex.id),"ID holdout duplicado: "+ex.id);ids.add(ex.id);
      const memoryText=continuityContext.textsById.get(ex.id) ?? ex.text;
      const memoryState=this.advanceMemory(memoryText,ex.language,ex.variant);
      const predicted=this.predictFromMemoryState(ex.task,memoryState,0).label;
      const head=this.#artifact.heads[ex.task]!;
      const positiveIndex=head.labels.indexOf("signal-present");
      const resolvedPositiveIndex=positiveIndex>=0?positiveIndex:head.labels.length-1;
      const positiveLabel=head.labels[resolvedPositiveIndex]!;
      const probabilities=correctClassWeightedProbabilities(head.labels,
        head.weights.map((row,index)=>row.reduce((sum,weight,hiddenIndex)=>
          sum+weight*memoryState.hiddenState[hiddenIndex]!,head.bias[index]!)),
        ex.task,this.#artifact.training.classLossWeights);
      const rankingRow={score:probabilities[resolvedPositiveIndex]!,positive:ex.label===positiveLabel};
      const taskRows=taskRankingRows.get(ex.task)??[];
      taskRows.push(rankingRow);taskRankingRows.set(ex.task,taskRows);
      const taskLanguageVariantKey=ex.task+"/"+ex.language+"/"+ex.variant;
      const pairRows=taskLanguageVariantRankingRows.get(taskLanguageVariantKey)??[];
      pairRows.push(rankingRow);taskLanguageVariantRankingRows.set(taskLanguageVariantKey,pairRows);
      const matched=predicted===ex.label;if(matched)correct+=1;
      add(byTask,ex.task,matched);add(byLanguage,ex.language,matched);add(byVariant,ex.variant,matched);
      add(byLanguageVariant,ex.language+"/"+ex.variant,matched);
      const groupKey=ex.task+"/"+ex.language+"/"+ex.variant;
      add(byTaskLanguageVariant,groupKey,matched);
      const groupMatrix=taskLanguageVariantConfusions.get(groupKey)??new Map<string,Map<string,number>>();
      const groupGoldRow=groupMatrix.get(ex.label)??new Map<string,number>();
      groupGoldRow.set(predicted,(groupGoldRow.get(predicted)??0)+1);
      groupMatrix.set(ex.label,groupGoldRow);taskLanguageVariantConfusions.set(groupKey,groupMatrix);
      const ruleId=ex.annotationProvenance?.ruleId??"unspecified";
      const taskRuleKey=ex.task+"/"+ruleId;
      const taskRuleLanguageVariantKey=taskRuleKey+"/"+ex.language+"/"+ex.variant;
      add(byTaskAnnotationRule,taskRuleKey,matched);
      add(byTaskAnnotationRuleLanguageVariant,taskRuleLanguageVariantKey,matched);
      const taskRuleMatrix=taskAnnotationRuleConfusions.get(taskRuleKey)??new Map<string,Map<string,number>>();
      const taskRuleGoldRow=taskRuleMatrix.get(ex.label)??new Map<string,number>();
      taskRuleGoldRow.set(predicted,(taskRuleGoldRow.get(predicted)??0)+1);
      taskRuleMatrix.set(ex.label,taskRuleGoldRow);taskAnnotationRuleConfusions.set(taskRuleKey,taskRuleMatrix);
      const taskRuleLanguageVariantMatrix=taskAnnotationRuleLanguageVariantConfusions.get(taskRuleLanguageVariantKey)??new Map<string,Map<string,number>>();
      const taskRuleLanguageVariantGoldRow=taskRuleLanguageVariantMatrix.get(ex.label)??new Map<string,number>();
      taskRuleLanguageVariantGoldRow.set(predicted,(taskRuleLanguageVariantGoldRow.get(predicted)??0)+1);
      taskRuleLanguageVariantMatrix.set(ex.label,taskRuleLanguageVariantGoldRow);
      taskAnnotationRuleLanguageVariantConfusions.set(taskRuleLanguageVariantKey,taskRuleLanguageVariantMatrix);
      const taskMatrix=taskConfusions.get(ex.task)??new Map<string,Map<string,number>>();
      const goldRow=taskMatrix.get(ex.label)??new Map<string,number>();
      goldRow.set(predicted,(goldRow.get(predicted)??0)+1);
      taskMatrix.set(ex.label,goldRow);taskConfusions.set(ex.task,taskMatrix);
    }
    const detail=(base:Metrics,matrix:Map<string,Map<string,number>>):NarrativeNeuralSequenceTaskMetrics=>{
      const goldLabels=[...matrix.keys()].sort();
      const labels=[...new Set([...goldLabels,...[...matrix.values()].flatMap(row=>[...row.keys()])])].sort();
      const byLabel:Record<string,NarrativeNeuralSequenceClassMetrics>={};
      for(const label of labels){
        const support=[...(matrix.get(label)?.values()??[])].reduce((sum,count)=>sum+count,0);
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
    for(const [task,base] of Object.entries(byTask)) detailedByTask[task]=detail(base,taskConfusions.get(task)!);
    const detailedByTaskLanguageVariant:Record<string,NarrativeNeuralSequenceTaskMetrics>={};
    for(const [key,base] of Object.entries(byTaskLanguageVariant)){
      detailedByTaskLanguageVariant[key]=detail(base,taskLanguageVariantConfusions.get(key)!);
    }
    const detailedByTaskAnnotationRule:Record<string,NarrativeNeuralSequenceTaskMetrics>={};
    for(const [key,base] of Object.entries(byTaskAnnotationRule)){
      detailedByTaskAnnotationRule[key]=detail(base,taskAnnotationRuleConfusions.get(key)!);
    }
    const detailedByTaskAnnotationRuleLanguageVariant:Record<string,NarrativeNeuralSequenceTaskMetrics>={};
    for(const [key,base] of Object.entries(byTaskAnnotationRuleLanguageVariant)){
      detailedByTaskAnnotationRuleLanguageVariant[key]=detail(base,taskAnnotationRuleLanguageVariantConfusions.get(key)!);
    }
    const byTaskScoreDiscrimination=Object.fromEntries([...taskRankingRows].map(([task,rows])=>{
      const head=this.#artifact.heads[task]!;
      const positiveLabel=head.labels.includes("signal-present")?"signal-present":head.labels[head.labels.length-1]!;
      return [task,calculateNarrativeNeuralSequenceRankingMetrics(rows,positiveLabel)];
    }));
    const byTaskLanguageVariantScoreDiscrimination=Object.fromEntries([...taskLanguageVariantRankingRows].map(([key,rows])=>{
      const task=key.slice(0,key.indexOf("/"));
      const head=this.#artifact.heads[task]!;
      const positiveLabel=head.labels.includes("signal-present")?"signal-present":head.labels[head.labels.length-1]!;
      return [key,calculateNarrativeNeuralSequenceRankingMetrics(rows,positiveLabel)];
    }));
    return freeze({examples:examples.length,correct,accuracy:correct/examples.length,
      byTask:detailedByTask,byTaskLanguageVariant:detailedByTaskLanguageVariant,
      byTaskScoreDiscrimination,byTaskLanguageVariantScoreDiscrimination,
      byTaskAnnotationRule:detailedByTaskAnnotationRule,
      byTaskAnnotationRuleLanguageVariant:detailedByTaskAnnotationRuleLanguageVariant,
      byLanguage,byVariant,byLanguageVariant});
  }

  exportArtifact():NarrativeNeuralSequenceArtifact{return this.#artifact;}
}

/** Selects the best source-specific checkpoint for an exact document language/variant. */
export function selectNarrativeNeuralSequenceEngineForDocument(
  engines: readonly NarrativeNeuralSequenceEngine[], language: string, variant: string | undefined
): NarrativeNeuralSequenceEngine | undefined {
  if (!Array.isArray(engines) || !variant) return undefined;
  const eligible=engines.filter(engine=>engine.supportsLanguageVariant(language,variant));
  if(eligible.length===0)return undefined;
  const external=eligible.filter(engine=>(engine.exportArtifact().training.provenanceCounts["external-corpus"]??0)>0);
  const project=eligible.filter(engine=>(engine.exportArtifact().training.provenanceCounts["project-original"]??0)>0);
  const candidates=external.length?external:project.length?project:eligible;
  return [...candidates].sort((a,b)=>b.exportArtifact().training.examplesSeen-a.exportArtifact().training.examplesSeen)[0];
}
function thisForward(vectors:readonly number[][],input:number[][],recurrent:number[][],bias:number[],hiddenSize:number,initialState?:readonly number[]):number[]{
  let state=initialState?Array.from(initialState):new Array<number>(hiddenSize).fill(0);
  for(const x of vectors){
    const next=new Array<number>(hiddenSize);
    for(let h=0;h<hiddenSize;h+=1){
      let z=bias[h]!;
      for(let i=0;i<x.length;i+=1)z+=input[h]![i]!*x[i]!;
      for(let j=0;j<hiddenSize;j+=1)z+=recurrent[h]![j]!*state[j]!;
      const candidate=Math.tanh(z);
      next[h]=(1-NARRATIVE_NEURAL_RECURRENT_CARRY_RATE)*candidate+
        NARRATIVE_NEURAL_RECURRENT_CARRY_RATE*state[h]!;
    }
    state=next;
  }
  return state;
}
