/**
 * COMPRENSIÓN-30 — codificador neuronal secuencial propio.
 * Elman-RNN entrenable con BPTT, embeddings Unicode hasheados y ocho cabezas
 * multitarea. Implementación TypeScript/JavaScript propia, sin pesos externos.
 */
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";
import type { CorpusLanguage } from "./multilingual-corpus-readiness.js";
import type { NarrativeNeuralExample, NarrativeNeuralTask, NarrativeNeuralPrediction } from "./narrative-neural-engine.js";

export const NARRATIVE_NEURAL_SEQUENCE_VERSION = "0.8.0" as const;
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

export const NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE = "locale-segmented-unicode-token-elman-rnn-bptt-multitask-v2" as const;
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
  readonly continuityGroups: number;
  readonly continuityExamples: number;
  readonly maximumContinuityDepth: number;
  readonly meanContinuityDepth: number;
  readonly examplesSeen: number;
  /** Exact token-vector reuse during deterministic training preprocessing. */
  readonly tokenVectorCacheHits: number;
  readonly tokenVectorCacheEntries: number;
  readonly epochs: number;
  readonly finalTrainingLoss: number;
  /** Global-norm clipping telemetry, measured before clipping on every train step. */
  readonly gradientClipNorm: number;
  readonly gradientClippedSteps: number;
  readonly meanGradientNorm: number;
  readonly maximumGradientNorm: number;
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
  readonly sampledPriorContextExamples: number;
  readonly sampledCurrentTextExamples: number;
  readonly totalPriorContextTokens: number;
  readonly retainedPriorContextTokens: number;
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
  readonly training: NarrativeNeuralSequenceTrainingReport;
  readonly headCompatibility?: "compatible" | "requires-retraining";
}
export interface NarrativeNeuralMemoryPairExample {
  readonly text:string; readonly language:string; readonly variant:string; readonly answer:boolean;
  readonly queryId?:string;
}
export interface NarrativeNeuralMemoryPairTrainingConfig {
  readonly epochs?:number; readonly learningRate?:number; readonly encoderLearningRate?:number;
  readonly retrievalLearningRate?:number; readonly gradientClipNorm?:number; readonly seed?:number;
  readonly bpttTokens?:number; readonly positiveClassWeight?:number;
  readonly querywiseRanking?:boolean;
  readonly unanswerableQueryWeight?:number;
  /** Optional hard cap checked after exact tokenization and before any BPTT updates. */
  readonly maxEstimatedMultiplyAccumulateOperations?:number;
}
export interface NarrativeNeuralMemoryPairTrainingResult {
  readonly engine:NarrativeNeuralSequenceEngine;
  readonly retrievalHead:Readonly<{weights:readonly number[];bias:number}>;
  /** Final hidden representations in the same deterministic order as input pairs. */
  readonly finalStates:readonly (readonly number[])[];
  readonly report:Readonly<{initialLoss:number;finalLoss:number;supervisedStates:number;bpttTokens:number;positiveClassWeight:number;
    lossMetric:"unweighted-binary-cross-entropy-diagnostic"|"querywise-listwise-ranking-bptt-v1";
    querywiseBptt?:Readonly<{objective:"querywise-listwise-ranking-bptt-v1";queries:number;answerableQueries:number;
      unanswerableQueries:number;answerableQueryWeight:number;unanswerableQueryWeight:number}>;
    gradientClippedSteps:number;meanGradientNorm:number;maximumGradientNorm:number;truncatedSequences:number;
    queryTokensAvailable:number;queryTokensRetained:number;queryTokenCoverage:number;
    evidenceTokensAvailable:number;evidenceTokensRetained:number;evidenceTokenCoverage:number;
    memoryPairRepresentation?:"evidence-mean-query-interaction-v2";
    retrievalHeadInitialization?:"transferred-memory-logit-difference-v1"|"seeded-random-v1";
    evidencePoolWeight?:number;queryPoolWeight?:number;
    estimatedMultiplyAccumulateOperations:number}>;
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
  invariant(!examples.some(example => example.provenance?.origin === "external-corpus"),
    "COMPRENSIÓN-30 bloquea corpus externos en entrenamiento, calibración y evaluación según la adenda operativa vigente.");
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
    invariant(false,
      "COMPRENSIÓN-30 bloquea corpus externos en entrenamiento, calibración y evaluación según la adenda operativa vigente.");
  } else if (example.provenance.origin === "synthetic-test") {
    invariant(split === "evaluation" || example.provenance.purpose === "training", "Finalidad sintética inválida.");
  } else invariant(example.provenance.origin === "project-original", "Origen de datos no admitido.");
}
const localeSegmenters = new Map<string, Intl.Segmenter>();

function tokenizeComplete(text: string, locale = "und"): string[] {
  const normalizedText = text.normalize("NFKC");
  try {
    // Case mapping is language-sensitive (notably Turkish and Azerbaijani).
    // Use the exact trained locale before segmentation so training and
    // inference share the same orthographic representation.
    const normalized = normalizedText.toLocaleLowerCase(locale);
    let segmenter = localeSegmenters.get(locale);
    if (!segmenter) {
      segmenter = new Intl.Segmenter(locale, { granularity: "word" });
      localeSegmenters.set(locale, segmenter);
    }
    // Native Unicode word boundaries support scripts without whitespace word
    // separators (CJK, Thai, Lao, Khmer, Myanmar, and others).
    return Array.from(segmenter.segment(normalized), part => part.segment)
      .filter(part => part.trim().length > 0);
  } catch {
    // Deterministic language-neutral fallback when a BCP-47 locale is unavailable.
    const fallback = normalizedText.toLocaleLowerCase("und");
    return fallback.match(/[\p{L}\p{M}\p{N}]+|[^\s]/gu) ?? [];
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

export function sampleNarrativeContextTokens(
  priorContext: string,
  currentText: string,
  maxTokens: number,
  locale = "und",
  strategy: NarrativeNeuralPriorContextSamplingStrategy = "recent-tail-v1"
): readonly string[] {
  invariant(typeof priorContext === "string" && typeof currentText === "string" &&
    currentText.trim().length > 0 && Number.isSafeInteger(maxTokens) &&
    maxTokens >= 2 && maxTokens <= 256, "Contexto o límite de muestreo inválido.");
  invariant(strategy==="recent-tail-v1"||strategy==="global-plus-recent-v2",
    "Estrategia de muestreo de contexto inválida.");
  const current = tokenizeComplete(currentText, locale);
  const prior = tokenizeComplete(priorContext, locale);
  if (prior.length === 0) {
    return Object.freeze(current.length <= maxTokens
      ? current
      : tokenize(currentText, maxTokens, locale));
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
  return Object.freeze([...selectedPrior, ...selectedCurrent]);
}
function languageConditionTokens(language: string, variant: string): readonly string[] {
  return Object.freeze(["<language:" + language + ">", "<variant:" + variant + ">"]);
}
function sampleOrderedTokens(tokens: readonly string[], budget: number): string[] {
  if (budget <= 0 || tokens.length === 0) return [];
  if (tokens.length <= budget) return [...tokens];
  if (budget === 1) return [tokens[tokens.length - 1]!];
  return Array.from({length: budget}, (_, index) =>
    tokens[Math.round(index * (tokens.length - 1) / (budget - 1))]!);
}

/** Preserve the query side of evidence/query pairs when BPTT must truncate. */
function sampleMemoryPairTokens(text: string, maxTokens: number, locale: string): {
  readonly tokens: readonly string[];
  readonly queryTokensAvailable: number;
  readonly queryTokensRetained: number;
  readonly evidenceTokensAvailable:number;
  readonly evidenceTokensRetained:number;
  readonly evidenceStartIndex:number;
  readonly evidenceEndIndex:number;
} {
  const marker = " [QUERY] ";
  const markerIndex = text.lastIndexOf(marker);
  if (markerIndex < 0) {
    const tokens = sampleNarrativeSequenceTokens(text, maxTokens, locale);
    return {tokens, queryTokensAvailable: 0, queryTokensRetained: 0,
      evidenceTokensAvailable:tokens.length,evidenceTokensRetained:tokens.length,
      evidenceStartIndex:0,evidenceEndIndex:tokens.length};
  }
  const evidence = tokenizeComplete(text.slice(0, markerIndex), locale);
  const query = tokenizeComplete(text.slice(markerIndex + marker.length), locale);
  const boundary = tokenizeComplete("[QUERY]", locale);
  const contentBudget = Math.max(0, maxTokens - boundary.length);
  // Reserve half of the bounded window for the query when both sides are long.
  // Keep evidence and query context balanced: the controlled DATA-77 comparison
  // showed that stronger query priority increased query coverage but degraded
  // calibration retrieval quality, so do not trade away evidence tokens blindly.
  let queryBudget = Math.min(query.length, Math.max(query.length > 0 ? 1 : 0, Math.ceil(contentBudget / 2)));
  let evidenceBudget = Math.min(evidence.length, contentBudget - queryBudget);
  let remaining = contentBudget - queryBudget - evidenceBudget;
  const extraQuery = Math.min(remaining, query.length - queryBudget);
  queryBudget += extraQuery;
  remaining -= extraQuery;
  evidenceBudget += Math.min(remaining, evidence.length - evidenceBudget);
  const tokens = [...sampleOrderedTokens(evidence, evidenceBudget), ...boundary,
    ...sampleOrderedTokens(query, queryBudget)];
  return Object.freeze({tokens: Object.freeze(tokens), queryTokensAvailable: query.length,
    queryTokensRetained: Math.min(query.length, queryBudget),
    evidenceTokensAvailable:evidence.length,evidenceTokensRetained:Math.min(evidence.length,evidenceBudget),
    evidenceStartIndex:0,evidenceEndIndex:evidenceBudget});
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
// Work identity is an isolation boundary, not a feature hash. Use a 64-bit FNV-1a fingerprint
// to reduce accidental train/calibration/test identity collisions as the corpus grows.
// This is not a cryptographic integrity primitive; the value is metadata only.
function workHash(workId: string): string {
  let value = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;
  for (let index = 0; index < workId.length; index += 1) {
    value ^= BigInt(workId.charCodeAt(index));
    value = (value * prime) & mask;
  }
  return value.toString(16).padStart(16, "0");
}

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
      recurrentBias: artifact.recurrentBias, heads: artifact.heads, decisionThresholds: artifact.decisionThresholds
    });
    const forward = hash(identity).toString(16).padStart(8, "0");
    const reverse = hash(identity.split("").reverse().join("") + ":" + identity.length).toString(16).padStart(8, "0");
    this.#memoryModelVersion = artifact.version + "@" + forward + reverse;
  }

  get memoryModelVersion(): string { return this.#memoryModelVersion; }
  get encoderModelVersion(): string { return this.#memoryModelVersion; }
  get classificationHeadsCompatible():boolean {
    return this.#artifact.headCompatibility!=="requires-retraining";
  }
  #assertClassificationHeadsCompatible():void {
    invariant(this.classificationHeadsCompatible,
      "Las cabezas de clasificación quedaron invalidadas por la adaptación recurrente; deben reentrenarse antes de predecir, calibrar o evaluar.");
  }

  /**
   * Jointly adapts the recurrent encoder and a binary evidence-retrieval head.
   * Every query/candidate pair contributes a supervised sequence-level loss;
   * gradients are backpropagated through the complete recurrent token sequence.
   * The original eight classification heads are retained but explicitly
   * invalidated because their encoder representation has changed.
   */
  trainMemoryPairAdapter(
    examples:readonly NarrativeNeuralMemoryPairExample[],
    config:NarrativeNeuralMemoryPairTrainingConfig={}
  ):NarrativeNeuralMemoryPairTrainingResult{
    invariant(Array.isArray(examples)&&examples.length>=2&&examples.some(x=>x.answer)&&examples.some(x=>!x.answer),
      "El entrenamiento de memoria requiere pares positivos y negativos.");
    const epochs=config.epochs??8;
    const encoderLearningRate=config.encoderLearningRate??config.learningRate??0.001;
    const retrievalLearningRate=config.retrievalLearningRate??config.learningRate??0.001;
    const gradientClipNorm=config.gradientClipNorm??5,seed=config.seed??301214;
    const bpttTokens=config.bpttTokens??256,positiveClassWeight=config.positiveClassWeight??1;
    const querywiseRanking=config.querywiseRanking??false;
    const unanswerableQueryWeight=config.unanswerableQueryWeight??1;
    invariant(!querywiseRanking||(examples.every(example=>typeof example.queryId==="string"&&example.queryId.trim().length>0)&&
      Number.isFinite(unanswerableQueryWeight)&&unanswerableQueryWeight>=0.1&&unanswerableQueryWeight<=16),
      "El BPTT por consulta necesita queryId y peso de abstención válidos.");
    invariant(Number.isSafeInteger(epochs)&&epochs>=1&&epochs<=100&&
      Number.isFinite(encoderLearningRate)&&encoderLearningRate>0&&encoderLearningRate<=0.5&&
      Number.isFinite(retrievalLearningRate)&&retrievalLearningRate>0&&retrievalLearningRate<=0.5&&
      Number.isFinite(gradientClipNorm)&&gradientClipNorm>0&&gradientClipNorm<=1000&&Number.isSafeInteger(seed)&&
      Number.isSafeInteger(bpttTokens)&&bpttTokens>=16&&bpttTokens<=256&&
      Number.isFinite(positiveClassWeight)&&positiveClassWeight>=1&&positiveClassWeight<=16&&
      (config.maxEstimatedMultiplyAccumulateOperations===undefined||
        Number.isSafeInteger(config.maxEstimatedMultiplyAccumulateOperations)&&config.maxEstimatedMultiplyAccumulateOperations>=0),
      "Configuración de adaptación de memoria inválida.");
    const artifact=this.#artifact,hiddenSize=artifact.hiddenSize,tokenSize=artifact.tokenSize;
    const random=rng(seed);
    let retrievalHeadInitialization:"transferred-memory-logit-difference-v1"|"seeded-random-v1"="seeded-random-v1";
    let retrievalWeights:number[];
    let retrievalBias=0;
    if(querywiseRanking){
      // Warm-start the pair retriever from the already trained memory head.
      // For a binary softmax head, the exact positive-vs-negative logit is
      // (w+ - w-)·h + (b+ - b-) - log(classWeight+) + log(classWeight-).
      // This preserves useful memory knowledge instead of discarding it for
      // a fresh random head before the low-data BPTT adaptation.
      const memoryHead=artifact.heads.memory;
      const positiveIndex=memoryHead?.labels.indexOf("signal-present")??-1;
      const negativeIndex=memoryHead?.labels.indexOf("signal-absent")??-1;
      invariant(memoryHead&&positiveIndex>=0&&negativeIndex>=0,
        "La adaptación query-wise requiere la cabeza neuronal de memoria preentrenada.");
      const positiveWeight=artifact.training.classLossWeights["memory:signal-present"]??Number.NaN;
      const negativeWeight=artifact.training.classLossWeights["memory:signal-absent"]??Number.NaN;
      invariant(Number.isFinite(positiveWeight)&&positiveWeight>0&&Number.isFinite(negativeWeight)&&negativeWeight>0,
        "La inicialización de memoria requiere pesos de clase positivos y finitos.");
      retrievalWeights=memoryHead.weights[positiveIndex]!.map((weight,index)=>
        weight-memoryHead.weights[negativeIndex]![index]!);
      retrievalBias=memoryHead.bias[positiveIndex]!-memoryHead.bias[negativeIndex]!
        -Math.log(positiveWeight)+Math.log(negativeWeight);
      retrievalHeadInitialization="transferred-memory-logit-difference-v1";
    }else retrievalWeights=Array.from({length:hiddenSize},()=>((random()*2)-1)*0.04);
    let inputWeights=artifact.inputWeights.map(row=>[...row]);
    let recurrentWeights=artifact.recurrentWeights.map(row=>[...row]);
    let recurrentBias=[...artifact.recurrentBias];
    let truncatedSequences=0;
    const sequences=examples.map((example,sequenceIndex)=>{
      invariant(example&&typeof example.text==="string"&&example.text.trim().length>0&&example.text.length<=NARRATIVE_NEURAL_SEQUENCE_MAX_DOCUMENT_CHARS&&
        typeof example.answer==="boolean"&&this.supportsLanguageVariant(example.language,example.variant),
        "Par de memoria inválido o variante no entrenada.");
      const conditions=languageConditionTokens(example.language,example.variant);
      const complete=tokenizeComplete(example.text,example.variant);
      const sampled=sampleMemoryPairTokens(example.text,bpttTokens-conditions.length,example.variant);
      const content=sampled.tokens;
      if(content.length<complete.length)truncatedSequences+=1;
      const tokens=[...conditions,...content];
      return {queryId:example.queryId??"__independent_pair_"+sequenceIndex,
        vectors:tokens.map(token=>tokenVector(token,tokenSize,artifact.seed)),target:example.answer?1:0,
        queryTokensAvailable:sampled.queryTokensAvailable,queryTokensRetained:sampled.queryTokensRetained,
        evidenceTokensAvailable:sampled.evidenceTokensAvailable,evidenceTokensRetained:sampled.evidenceTokensRetained,
        evidenceStartIndex:conditions.length+sampled.evidenceStartIndex,
        evidenceEndIndex:conditions.length+sampled.evidenceEndIndex};
    });
    const sequenceTokenCount=sequences.reduce((sum,sequence)=>sum+sequence.vectors.length,0);
    const queryGroupsById=new Map<string,number[]>();
    if(querywiseRanking){
      for(let index=0;index<sequences.length;index++){
        const group=queryGroupsById.get(sequences[index]!.queryId)??[];
        group.push(index);queryGroupsById.set(sequences[index]!.queryId,group);
      }
    }
    const queryGroups=[...queryGroupsById.values()];
    let answerableQueryCount=0,unanswerableQueryCount=0;
    if(querywiseRanking){
      for(const group of queryGroups){
        invariant(group.length>=2,"Cada consulta debe tener al menos dos candidatos.");
        const positives=group.filter(index=>sequences[index]!.target===1).length;
        invariant(positives<=1,"Cada consulta debe tener como máximo una evidencia positiva.");
        if(positives===1)answerableQueryCount++;else unanswerableQueryCount++;
      }
      invariant(answerableQueryCount>0,
        "El BPTT por consulta necesita al menos una consulta respondible.");
    }
    // Preserve the selected train-query prior instead of forcing 50/50 groups.
    // The calibration-only head sweep controls abstention separately.
    const answerableQueryWeight=1;
    // Count the dominant dense products separately: forward propagation
    // (input + recurrent), BPTT gradients (input + recurrent) and recurrent
    // error propagation. Add the two diagnostic forward passes. This remains
    // an algorithmic MAC estimate, not a hardware-instruction counter.
    const forwardMacsPerToken=hiddenSize*(tokenSize+hiddenSize);
    const backwardMacsPerToken=hiddenSize*(tokenSize+2*hiddenSize);
    const estimatedMultiplyAccumulateOperations=sequenceTokenCount*(
      epochs*(forwardMacsPerToken+backwardMacsPerToken)+3*forwardMacsPerToken)+
      (querywiseRanking?sequences.length*hiddenSize*2*epochs:0);
    invariant(Number.isSafeInteger(estimatedMultiplyAccumulateOperations),
      "La estimación de operaciones de adaptación de memoria excede el rango entero seguro.");
    if(config.maxEstimatedMultiplyAccumulateOperations!==undefined){
      invariant(estimatedMultiplyAccumulateOperations<=config.maxEstimatedMultiplyAccumulateOperations,
        "COMPRENSION30_MEMORY_COMPUTE_BUDGET_EXCEEDED: estimated="+estimatedMultiplyAccumulateOperations+
        "; allowed="+config.maxEstimatedMultiplyAccumulateOperations+
        ". No se ejecutaron actualizaciones BPTT del adaptador de memoria.");
    }
    let initialLoss=0,finalLoss=0,clipped=0,normSum=0,maxNorm=0,steps=0;
    const evidencePoolWeight=0.5,queryPoolWeight=0.5;
    const poolSequenceStates=(sequence:typeof sequences[number],states:readonly number[][]):number[]=>{
      const start=sequence.evidenceStartIndex,end=sequence.evidenceEndIndex,evidenceCount=end-start;
      invariant(evidenceCount>0&&start>=0&&end<=states.length,
        "La representación de memoria necesita tokens de evidencia dentro de la secuencia.");
      const result=new Array<number>(hiddenSize).fill(0);
      for(let index=start;index<end;index++)for(let dimension=0;dimension<hiddenSize;dimension++)
        result[dimension]=result[dimension]!+evidencePoolWeight*states[index]![dimension]!/evidenceCount;
      const queryState=states[states.length-1]!;
      for(let dimension=0;dimension<hiddenSize;dimension++){
        const evidenceMean=result[dimension]!/evidencePoolWeight;
        const query=queryState[dimension]!;
        result[dimension]=Math.tanh(result[dimension]!+queryPoolWeight*query+
          0.5*evidenceMean*query);
      }
      return result;
    };
    const lossOnCurrent=():number=>{
      const sigmoid=(value:number)=>1/(1+Math.exp(-Math.max(-40,Math.min(40,value))));
      const softplus=(value:number)=>Math.max(value,0)+Math.log1p(Math.exp(-Math.abs(value)));
      if(querywiseRanking){
        let weightedLoss=0,totalWeight=0;
        for(const group of queryGroups){
          const logits=group.map(index=>{
            const sequence=sequences[index]!,states:number[][]=[];
            let state=new Array<number>(hiddenSize).fill(0);
            for(const x of sequence.vectors){
              const next=new Array<number>(hiddenSize);
              for(let h=0;h<hiddenSize;h++){
                let z=recurrentBias[h]!;
                for(let i=0;i<tokenSize;i++)z+=inputWeights[h]![i]!*x[i]!;
                for(let j=0;j<hiddenSize;j++)z+=recurrentWeights[h]![j]!*state[j]!;
                next[h]=Math.tanh(z);
              }
              states.push(next);state=next;
            }
            const feature=poolSequenceStates(sequence,states);
            return retrievalWeights.reduce((sum,w,h)=>sum+w*feature[h]!,retrievalBias);
          });
          const positiveIndex=group.findIndex(index=>sequences[index]!.target===1);
          let loss=0,weight=unanswerableQueryWeight;
          if(positiveIndex>=0){
            const maximum=Math.max(...logits);
            const logNormalizer=maximum+Math.log(logits.reduce((sum,value)=>sum+Math.exp(value-maximum),0));
            const positiveScore=logits[positiveIndex]!;
            const negatives=logits.filter((_,index)=>index!==positiveIndex);
            loss=logNormalizer-positiveScore+0.25*softplus(-positiveScore)+
              0.10*negatives.reduce((sum,value)=>sum+softplus(value),0)/negatives.length;
            weight=answerableQueryWeight;
          }else loss=logits.reduce((sum,value)=>sum+softplus(value),0)/logits.length;
          weightedLoss+=weight*loss;totalWeight+=weight;
        }
        return totalWeight?weightedLoss/totalWeight:0;
      }
      let loss=0;
      for(const sequence of sequences){
        let state=new Array<number>(hiddenSize).fill(0);
        for(const x of sequence.vectors){
          const next=new Array<number>(hiddenSize);
          for(let h=0;h<hiddenSize;h++){
            let z=recurrentBias[h]!;
            for(let i=0;i<tokenSize;i++)z+=inputWeights[h]![i]!*x[i]!;
            for(let j=0;j<hiddenSize;j++)z+=recurrentWeights[h]![j]!*state[j]!;
            next[h]=Math.tanh(z);
          }
          state=next;
        }
        const logit=retrievalWeights.reduce((sum,w,h)=>sum+w*state[h]!,retrievalBias);
        const probability=sigmoid(logit);
        loss-=sequence.target*Math.log(Math.max(probability,1e-12))+(1-sequence.target)*Math.log(Math.max(1-probability,1e-12));
      }
      return loss/sequences.length;
    };
    initialLoss=lossOnCurrent();
    if(querywiseRanking){
      const sigmoid=(value:number)=>1/(1+Math.exp(-Math.max(-40,Math.min(40,value))));
      const softplus=(value:number)=>Math.max(value,0)+Math.log1p(Math.exp(-Math.abs(value)));
      for(let epoch=0;epoch<epochs;epoch++){
        const order=queryGroups.map((_,index)=>index);
        for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j]!,order[i]!];}
        let epochWeightedLoss=0,epochTotalWeight=0;
        for(const groupIndex of order){
          const group=queryGroups[groupIndex]!;
          const forward=group.map(sequenceIndex=>{
            const sequence=sequences[sequenceIndex]!,states:number[][]=[];
            let previous=new Array<number>(hiddenSize).fill(0);
            for(const x of sequence.vectors){
              const state=new Array<number>(hiddenSize);
              for(let h=0;h<hiddenSize;h++){
                let z=recurrentBias[h]!;
                for(let i=0;i<tokenSize;i++)z+=inputWeights[h]![i]!*x[i]!;
                for(let j=0;j<hiddenSize;j++)z+=recurrentWeights[h]![j]!*previous[j]!;
                state[h]=Math.tanh(z);
              }
              states.push(state);previous=state;
            }
            const finalState=states[states.length-1]!;
            const pooledState=poolSequenceStates(sequence,states);
            const logit=retrievalWeights.reduce((sum,w,h)=>sum+w*pooledState[h]!,retrievalBias);
            return {sequence,states,finalState,pooledState,logit};
          });
          const logits=forward.map(item=>item.logit);
          const positiveIndex=forward.findIndex(item=>item.sequence.target===1);
          const deltas=new Array<number>(group.length).fill(0);
          let groupLoss=0,groupWeight=unanswerableQueryWeight;
          if(positiveIndex>=0){
            const maximum=Math.max(...logits);
            const expScores=logits.map(value=>Math.exp(value-maximum));
            const denominator=expScores.reduce((sum,value)=>sum+value,0);
            const positiveScore=logits[positiveIndex]!,negativeCount=logits.length-1;
            groupLoss=maximum+Math.log(denominator)-positiveScore+0.25*softplus(-positiveScore);
            for(let i=0;i<logits.length;i++){
              deltas[i]=expScores[i]!/denominator-(i===positiveIndex?1:0);
              if(i===positiveIndex)deltas[i]=(deltas[i]??0)+0.25*(sigmoid(logits[i]!)-1);
              else{
                groupLoss+=0.10*softplus(logits[i]!)/negativeCount;
                deltas[i]=(deltas[i]??0)+0.10*sigmoid(logits[i]!)/negativeCount;
              }
            }
            groupWeight=answerableQueryWeight;
          }else{
            groupLoss=logits.reduce((sum,value)=>sum+softplus(value),0)/logits.length;
            for(let i=0;i<logits.length;i++)deltas[i]=sigmoid(logits[i]!)/logits.length;
          }
          epochWeightedLoss+=groupWeight*groupLoss;epochTotalWeight+=groupWeight;
          const gradRetrieval=new Float64Array(hiddenSize);
          const gradInput=Array.from({length:hiddenSize},()=>new Float64Array(tokenSize));
          const gradRecurrent=Array.from({length:hiddenSize},()=>new Float64Array(hiddenSize));
          const gradBias=new Float64Array(hiddenSize);
          let retrievalBiasGradient=0;
          for(let candidateIndex=0;candidateIndex<forward.length;candidateIndex++){
            const item=forward[candidateIndex]!,outputDelta=deltas[candidateIndex]!*groupWeight;
            retrievalBiasGradient+=outputDelta;
            for(let h=0;h<hiddenSize;h++)gradRetrieval[h]=(gradRetrieval[h]??0)+outputDelta*item.pooledState[h]!;
            const featureDelta=retrievalWeights.map(weight=>weight*outputDelta);
            const recurrentDelta=new Float64Array(hiddenSize);
            const evidenceCount=item.sequence.evidenceEndIndex-item.sequence.evidenceStartIndex;
            const evidenceMean=new Float64Array(hiddenSize);
            for(let t=item.sequence.evidenceStartIndex;t<item.sequence.evidenceEndIndex;t++)
              for(let h=0;h<hiddenSize;h++)evidenceMean[h]=(evidenceMean[h]??0)+
                item.states[t]![h]!/evidenceCount;
            const queryState=item.states[item.states.length-1]!;
            for(let t=item.states.length-1;t>=0;t--){
              const state=item.states[t]!,prior=t===0?new Array<number>(hiddenSize).fill(0):item.states[t-1]!;
              const x=item.sequence.vectors[t]!;
              const evidencePosition=t>=item.sequence.evidenceStartIndex&&t<item.sequence.evidenceEndIndex;
              const evidenceScale=evidencePosition?evidencePoolWeight/evidenceCount:0;
              const queryScale=t===item.states.length-1?queryPoolWeight:0;
              // poolSequenceStates includes 0.5 * evidenceMean * queryState before
              // tanh. Its cross-term contributes gradients to both evidence tokens
              // and the final query state; omitting it makes BPTT optimize a
              // different function from the one used by retrieval/inference.
              const delta=featureDelta.map((value,h)=>{
                const interactionScale=queryState[h]!*evidenceScale+
                  evidenceMean[h]!*queryScale;
                return (recurrentDelta[h]!+value*(evidenceScale+queryScale+interactionScale))*
                  (1-state[h]!*state[h]!);
              });
              for(let h=0;h<hiddenSize;h++){
                gradBias[h]=(gradBias[h]??0)+delta[h]!;
                for(let i=0;i<tokenSize;i++)gradInput[h]![i]=(gradInput[h]![i]??0)+delta[h]!*x[i]!;
                for(let j=0;j<hiddenSize;j++)gradRecurrent[h]![j]=(gradRecurrent[h]![j]??0)+delta[h]!*prior[j]!;
              }
              const priorDelta=new Float64Array(hiddenSize);
              for(let j=0;j<hiddenSize;j++)for(let h=0;h<hiddenSize;h++)
                priorDelta[j]=(priorDelta[j]??0)+recurrentWeights[h]![j]!*delta[h]!;
              for(let j=0;j<hiddenSize;j++)recurrentDelta[j]=priorDelta[j]!;
            }
          }
          let normSquared=retrievalBiasGradient*retrievalBiasGradient;
          for(const value of gradRetrieval)normSquared+=value*value;
          for(const row of gradInput)for(const value of row)normSquared+=value*value;
          for(const row of gradRecurrent)for(const value of row)normSquared+=value*value;
          for(const value of gradBias)normSquared+=value*value;
          const norm=Math.sqrt(normSquared);invariant(Number.isFinite(norm),"Gradiente BPTT por consulta no finito.");
          normSum+=norm;steps++;maxNorm=Math.max(maxNorm,norm);
          const scale=norm>gradientClipNorm?gradientClipNorm/norm:1;if(scale<1)clipped++;
          for(let h=0;h<hiddenSize;h++){
            retrievalWeights[h]=retrievalWeights[h]!-retrievalLearningRate*scale*gradRetrieval[h]!;
            recurrentBias[h]=recurrentBias[h]!-encoderLearningRate*scale*gradBias[h]!;
            for(let i=0;i<tokenSize;i++)inputWeights[h]![i]=inputWeights[h]![i]!-encoderLearningRate*scale*gradInput[h]![i]!;
            for(let j=0;j<hiddenSize;j++)recurrentWeights[h]![j]=recurrentWeights[h]![j]!-encoderLearningRate*scale*gradRecurrent[h]![j]!;
          }
          retrievalBias-=retrievalLearningRate*scale*retrievalBiasGradient;
        }
        finalLoss=epochTotalWeight?epochWeightedLoss/epochTotalWeight:0;
      }
    }else{
    for(let epoch=0;epoch<epochs;epoch++){
      let epochLoss=0;
      const order=sequences.map((_,i)=>i);
      for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j]!,order[i]!];}
      for(const index of order){
        const sequence=sequences[index]!,states:number[][]=[];
        let previous=new Array<number>(hiddenSize).fill(0);
        for(const x of sequence.vectors){
          const state=new Array<number>(hiddenSize);
          for(let h=0;h<hiddenSize;h++){
            let z=recurrentBias[h]!;
            for(let i=0;i<tokenSize;i++)z+=inputWeights[h]![i]!*x[i]!;
            for(let j=0;j<hiddenSize;j++)z+=recurrentWeights[h]![j]!*previous[j]!;
            state[h]=Math.tanh(z);
          }
          states.push(state);previous=state;
        }
        const finalState=states[states.length-1]!;
        const logit=retrievalWeights.reduce((sum,w,h)=>sum+w*finalState[h]!,retrievalBias);
        const probability=1/(1+Math.exp(-Math.max(-40,Math.min(40,logit))));
        epochLoss-=sequence.target*Math.log(Math.max(probability,1e-12))+(1-sequence.target)*Math.log(Math.max(1-probability,1e-12));
        const outputDelta=(probability-sequence.target)*(sequence.target?positiveClassWeight:1);
        const gradRetrieval=retrievalWeights.map((_,h)=>outputDelta*finalState[h]!);
        const gradInput=Array.from({length:hiddenSize},()=>new Array<number>(tokenSize).fill(0));
        const gradRecurrent=Array.from({length:hiddenSize},()=>new Array<number>(hiddenSize).fill(0));
        const gradBias=new Array<number>(hiddenSize).fill(0);
        const hiddenDelta=retrievalWeights.map(weight=>weight*outputDelta);
        for(let t=states.length-1;t>=0;t--){
          const state=states[t]!,prior=t===0?new Array<number>(hiddenSize).fill(0):states[t-1]!,x=sequence.vectors[t]!;
          const delta=hiddenDelta.map((value,h)=>value*(1-state[h]!*state[h]!));
          for(let h=0;h<hiddenSize;h++){
            gradBias[h]=gradBias[h]!+delta[h]!;
            for(let i=0;i<tokenSize;i++)gradInput[h]![i]=gradInput[h]![i]!+delta[h]!*x[i]!;
            for(let j=0;j<hiddenSize;j++)gradRecurrent[h]![j]=gradRecurrent[h]![j]!+delta[h]!*prior[j]!;
          }
          const priorDelta=new Array<number>(hiddenSize).fill(0);
          for(let j=0;j<hiddenSize;j++)for(let h=0;h<hiddenSize;h++)priorDelta[j]=priorDelta[j]!+recurrentWeights[h]![j]!*delta[h]!;
          for(let j=0;j<hiddenSize;j++)hiddenDelta[j]=priorDelta[j]!;
        }
        let normSquared=gradRetrieval.reduce((sum,value)=>sum+value*value,outputDelta*outputDelta);
        for(const row of gradInput)for(const value of row)normSquared+=value*value;
        for(const row of gradRecurrent)for(const value of row)normSquared+=value*value;
        for(const value of gradBias)normSquared+=value*value;
        const norm=Math.sqrt(normSquared);invariant(Number.isFinite(norm),"Gradiente de memoria no finito.");
        normSum+=norm;steps++;maxNorm=Math.max(maxNorm,norm);
        const scale=norm>gradientClipNorm?gradientClipNorm/norm:1;if(scale<1)clipped++;
        for(let h=0;h<hiddenSize;h++){
          retrievalWeights[h]=retrievalWeights[h]!-retrievalLearningRate*scale*gradRetrieval[h]!
          recurrentBias[h]=recurrentBias[h]!-encoderLearningRate*scale*gradBias[h]!
          for(let i=0;i<tokenSize;i++)inputWeights[h]![i]=inputWeights[h]![i]!-encoderLearningRate*scale*gradInput[h]![i]!
          for(let j=0;j<hiddenSize;j++)recurrentWeights[h]![j]=recurrentWeights[h]![j]!-encoderLearningRate*scale*gradRecurrent[h]![j]!
        }
        retrievalBias-=retrievalLearningRate*scale*outputDelta;
      }
      finalLoss=epochLoss/sequences.length;
    }
    }
    const updated=new NarrativeNeuralSequenceEngine({...artifact,inputWeights,recurrentWeights,recurrentBias,headCompatibility:"requires-retraining"});
    // Reuse post-BPTT pair representations for query-group ranking training.
    // This costs one additional forward pass, included in the compute estimate above.
    const finalStates=sequences.map(sequence=>{
      const states:number[][]=[];
      let state=new Array<number>(hiddenSize).fill(0);
      for(const x of sequence.vectors){
        const next=new Array<number>(hiddenSize);
        for(let h=0;h<hiddenSize;h++){
          let z=recurrentBias[h]!;
          for(let i=0;i<tokenSize;i++)z+=inputWeights[h]![i]!*x[i]!;
          for(let j=0;j<hiddenSize;j++)z+=recurrentWeights[h]![j]!*state[j]!;
          next[h]=Math.tanh(z);
        }
        states.push(next);state=next;
      }
      return Object.freeze(querywiseRanking?poolSequenceStates(sequence,states):state);
    });
    return Object.freeze({engine:updated,retrievalHead:Object.freeze({weights:Object.freeze([...retrievalWeights]),bias:retrievalBias}),
      finalStates:Object.freeze(finalStates),
      report:Object.freeze({initialLoss,finalLoss:lossOnCurrent(),supervisedStates:examples.length,bpttTokens,positiveClassWeight,
        lossMetric:querywiseRanking?"querywise-listwise-ranking-bptt-v1":"unweighted-binary-cross-entropy-diagnostic",
        ...(querywiseRanking?{memoryPairRepresentation:"evidence-mean-query-interaction-v2" as const,
          retrievalHeadInitialization,evidencePoolWeight,queryPoolWeight}:{}),
        ...(querywiseRanking?{querywiseBptt:Object.freeze({objective:"querywise-listwise-ranking-bptt-v1" as const,
          queries:queryGroups.length,answerableQueries:answerableQueryCount,unanswerableQueries:unanswerableQueryCount,
          answerableQueryWeight,unanswerableQueryWeight})}:{}),
        gradientClippedSteps:clipped,meanGradientNorm:steps?normSum/steps:0,maximumGradientNorm:maxNorm,truncatedSequences,
        estimatedMultiplyAccumulateOperations,
        queryTokensAvailable:sequences.reduce((sum,sequence)=>sum+sequence.queryTokensAvailable,0),
        queryTokensRetained:sequences.reduce((sum,sequence)=>sum+sequence.queryTokensRetained,0),
        queryTokenCoverage:(()=>{const available=sequences.reduce((sum,sequence)=>sum+sequence.queryTokensAvailable,0);
          return available?sequences.reduce((sum,sequence)=>sum+sequence.queryTokensRetained,0)/available:1;})(),
        evidenceTokensAvailable:sequences.reduce((sum,sequence)=>sum+sequence.evidenceTokensAvailable,0),
        evidenceTokensRetained:sequences.reduce((sum,sequence)=>sum+sequence.evidenceTokensRetained,0),
        evidenceTokenCoverage:(()=>{const available=sequences.reduce((sum,sequence)=>sum+sequence.evidenceTokensAvailable,0);
          return available?sequences.reduce((sum,sequence)=>sum+sequence.evidenceTokensRetained,0)/available:1;})(),
        encoderLearningRate,retrievalLearningRate})});
  }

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
    const continuityContext=buildContinuityContexts(examples);
    const sampledTokensById=new Map<string,readonly string[]>();
    let sampledExamples=0,sampledPriorContextExamples=0,sampledCurrentTextExamples=0;
    let totalTokens=0,retainedTokens=0,totalPriorContextTokens=0,retainedPriorContextTokens=0;
    for (const ex of examples) {
      validate(ex,"train");
      invariant(!ids.has(ex.id),"ID de entrenamiento duplicado: "+ex.id); ids.add(ex.id);
      workHashes.add(workHash(ex.provenance.workId));
      const set=labels.get(ex.task) ?? new Set<string>(); set.add(ex.label); labels.set(ex.task,set);
      taskCounts[ex.task]=(taskCounts[ex.task] ?? 0)+1;
      labelCounts[ex.task+":"+ex.label]=(labelCounts[ex.task+":"+ex.label] ?? 0)+1;
      provenanceCounts[ex.provenance.origin]=(provenanceCounts[ex.provenance.origin] ?? 0)+1;
      const priorText=continuityContext.priorTextsById.get(ex.id) ?? "";
      const priorTokens=tokenizeComplete(priorText,ex.variant);
      const currentTokens=tokenizeComplete(ex.text,ex.variant);
      const contentBudget=maxTokens-2;
      const sampledTokens=sampleNarrativeContextTokens(priorText,ex.text,contentBudget,ex.variant,priorContextSamplingStrategy);
      sampledTokensById.set(ex.id,sampledTokens);
      const priorBudget=priorTokens.length===0?0:Math.min(priorTokens.length,Math.max(1,Math.floor(contentBudget/3)));
      const currentBudget=contentBudget-priorBudget;
      const selectedCurrentCount=Math.min(currentTokens.length,currentBudget);
      const selectedPriorCount=Math.min(priorTokens.length,contentBudget-selectedCurrentCount);
      const contextTokenCount=priorTokens.length+currentTokens.length;
      totalTokens+=contextTokenCount;
      retainedTokens+=sampledTokens.length;
      totalPriorContextTokens+=priorTokens.length;
      retainedPriorContextTokens+=selectedPriorCount;
      if(sampledTokens.length<contextTokenCount)sampledExamples+=1;
      if(priorTokens.length>selectedPriorCount)sampledPriorContextExamples+=1;
      if(currentTokens.length>selectedCurrentCount)sampledCurrentTextExamples+=1;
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
    // Reuse token vectors across examples. Repeated words and locale markers
    // are common in multilingual batches; caching avoids rebuilding the same
    // Unicode hash/ngram vector for every occurrence. A hard cap bounds memory.
    const tokenVectorCache=new Map<string,number[]>();
    const tokenVectorCacheLimit=65_536;
    let tokenVectorCacheHits=0;
    const vectorize=(token:string):number[]=>{
      const cached=tokenVectorCache.get(token);
      if(cached){tokenVectorCacheHits+=1;return cached;}
      const vector=tokenVector(token,tokenSize,seed);
      if(tokenVectorCache.size<tokenVectorCacheLimit)tokenVectorCache.set(token,vector);
      return vector;
    };
    const vectors=examples.map(ex=>[
      ...languageConditionTokens(ex.language,ex.variant),
      ...(sampledTokensById.get(ex.id) ?? [])
    ].map(vectorize));
    let finalLoss=0,gradientNormSum=0,maximumGradientNorm=0,gradientClippedSteps=0,gradientSteps=0;
    for(let epoch=0;epoch<epochs;epoch+=1){
      const order=examples.map((_,i)=>i);
      for(let i=order.length-1;i>0;i-=1){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j]!,order[i]!];}
      let loss=0;
      for(const sampleIndex of order){
        const ex=examples[sampleIndex]!, sequence=vectors[sampleIndex]!, head=heads[ex.task]!;
        const states:number[][]=[]; let previous=new Array<number>(hiddenSize).fill(0);
        for(const x of sequence){
          const state=new Array<number>(hiddenSize);
          for(let h=0;h<hiddenSize;h+=1){
            let z=recurrentBias[h]!;
            for(let i=0;i<tokenSize;i+=1) z+=inputWeights[h]![i]!*x[i]!;
            for(let j=0;j<hiddenSize;j+=1) z+=recurrentWeights[h]![j]!*previous[j]!;
            state[h]=Math.tanh(z);
          }
          states.push(state); previous=state;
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
          const state=states[t]!, prior=t===0?new Array<number>(hiddenSize).fill(0):states[t-1]!, x=sequence[t]!;
          const delta=hiddenDelta.map((value,h)=>value*(1-state[h]!*state[h]!));
          for(let h=0;h<hiddenSize;h+=1){
            gradBias[h]=gradBias[h]!+delta[h]!;
            for(let i=0;i<tokenSize;i+=1) gradInput[h]![i]=gradInput[h]![i]!+delta[h]!*x[i]!;
            for(let j=0;j<hiddenSize;j+=1) gradRecurrent[h]![j]=gradRecurrent[h]![j]!+delta[h]!*prior[j]!;
          }
          const priorDelta=new Array<number>(hiddenSize).fill(0);
          for(let j=0;j<hiddenSize;j+=1) for(let h=0;h<hiddenSize;h+=1) priorDelta[j]=priorDelta[j]!+recurrentWeights[h]![j]!*delta[h]!;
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
    const report:NarrativeNeuralSequenceTrainingReport={
      architecture:NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE,version:NARRATIVE_NEURAL_SEQUENCE_VERSION,
      priorContextSamplingStrategy,
      continuityGroups:continuityContext.groups,continuityExamples:continuityContext.examples,
      maximumContinuityDepth:continuityContext.maximumDepth,
      meanContinuityDepth:continuityContext.meanDepth,
      examplesSeen:examples.length,tokenVectorCacheHits,tokenVectorCacheEntries:tokenVectorCache.size,
      epochs,finalTrainingLoss:finalLoss,
      gradientClipNorm,gradientClippedSteps,meanGradientNorm:gradientSteps?gradientNormSum/gradientSteps:0,
      maximumGradientNorm,trainingAccuracy:correct/examples.length,
      trainingAccuracyByTask,taskCounts,taskLossWeights,classLossWeights,
      classLossWeightExponent,
      classLossWeightExponentByTask,
      classLossWeightMaxRatio:NARRATIVE_NEURAL_MAX_CLASS_LOSS_WEIGHT_RATIO,
      labelCounts,languages:[...new Set(examples.map(x=>x.language))].sort(),
      variants:[...new Set(examples.map(x=>x.variant))].sort(),
      languageVariants:[...new Set(examples.map(x=>x.language+"/"+x.variant))].sort(),
      provenanceCounts,sampledExamples,sampledPriorContextExamples,sampledCurrentTextExamples,
      totalPriorContextTokens,retainedPriorContextTokens,
      averageTokenCoverage:totalTokens?retainedTokens/totalTokens:1,
      limitations:[
        "Codificador recurrente Elman entrenado con BPTT y contexto dentro de una ventana máxima de tokens.",
        "La ventana de entrenamiento conserva el fragmento objetivo completo cuando cabe y selecciona el contexto previo mediante la estrategia registrada (cola reciente o cobertura global más cola). Si el fragmento objetivo excede la ventana, usa muestreo uniforme de principio, medio y final. Los tokens omitidos aún pueden contener hechos relevantes.",
        "La memoria recurrente y la retropropagación siguen limitadas por maxTokens y pueden sufrir olvido del gradiente.",
        "Cuando los ejemplos incluyen continuidad por obra e índice, BPTT incorpora los fragmentos anteriores disponibles; sin esos metadatos, cada ejemplo se procesa de forma independiente.",
        "Las etiquetas débiles no equivalen a anotación narrativa gold ni a comprensión humana.",
        "El preprocesamiento reutiliza vectores hash Unicode idénticos mediante una caché acotada a 65.536 tokens; los contadores de aciertos y entradas permiten verificar la reutilización sin alterar los valores del modelo.",
        "La pérdida y los gradientes usan ponderación inversa a la frecuencia por tarea y por clase (raíz cuadrada, normalizada a media 1) para reducir el dominio de tareas y clases sobrerrepresentadas.",
        "Cada paso aplica clipping por norma L2 global al gradiente conjunto de las ocho cabezas y del RNN; el informe registra frecuencia y magnitud previa al clipping.",
        "La cobertura real corresponde solo a idiomas y variantes presentes en los ejemplos."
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
    invariant(Array.isArray(artifact.trainingWorkHashes)&&artifact.trainingWorkHashes.every(x=>/^[0-9a-f]{16}$/u.test(x))&&
      new Set(artifact.trainingWorkHashes).size===artifact.trainingWorkHashes.length,"Hashes de obras inválidos.");
    invariant(artifact.decisionThresholds===undefined || Object.entries(artifact.decisionThresholds).every(([task,value])=>
      NARRATIVE_NEURAL_SEQUENCE_TASKS.includes(task as NarrativeNeuralTask)&&Number.isFinite(value)&&value>=0&&value<=1),
      "Umbrales de decisión del checkpoint inválidos.");
    invariant(Array.isArray(artifact.training?.languageVariants)&&artifact.training.languageVariants.length>0&&
      artifact.training.languageVariants.every((pair,index,array)=>typeof pair==="string"&&pair.includes("/")&&
        (index===0||array[index-1]!<pair)), "Pares de idioma/variante del checkpoint inválidos.");
    for(const pair of artifact.training.languageVariants){
      const separator=pair.indexOf("/"),language=pair.slice(0,separator),variant=pair.slice(separator+1);
      const allowed=TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[language as CorpusLanguage];
      invariant(Array.isArray(allowed)&&allowed.includes(variant)&&artifact.training.languages.includes(language)&&
        artifact.training.variants.includes(variant), "Par idioma/variante no admitido en checkpoint: "+pair);
    }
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

  /**
   * Encodes one retrieval pair with the same bounded evidence/query sampler
   * used during BPTT, pooling evidence states and the final query state.
   */
  encodeMemoryPair(text:string,language:string,variant:string,maxTokens=24):readonly number[]{
    invariant(this.supportsLanguageVariant(language,variant),
      "El modelo no cubre el par idioma/variante solicitado.");
    invariant(typeof text==="string"&&text.trim().length>0&&
      text.length<=NARRATIVE_NEURAL_SEQUENCE_MAX_DOCUMENT_CHARS&&
      Number.isSafeInteger(maxTokens)&&maxTokens>=16&&maxTokens<=256,
      "Par de memoria o ventana de tokens inválidos.");
    const conditions=languageConditionTokens(language,variant);
    invariant(maxTokens-conditions.length>=8,
      "La ventana de memoria no deja espacio suficiente para evidencia y pregunta.");
    const sampled=sampleMemoryPairTokens(text,maxTokens-conditions.length,variant);
    const tokens=[...conditions,...sampled.tokens];
    const evidenceStart=conditions.length+sampled.evidenceStartIndex;
    const evidenceEnd=conditions.length+sampled.evidenceEndIndex;
    invariant(evidenceEnd>evidenceStart,
      "El par de memoria no contiene tokens de evidencia recuperables.");
    const operations=tokens.length*this.#artifact.hiddenSize*
      (this.#artifact.tokenSize+this.#artifact.hiddenSize);
    invariant(Number.isSafeInteger(operations)&&operations<=NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,
      "El par de memoria excede el presupuesto de inferencia.");
    const states:number[][]=[];
    let previous=new Array<number>(this.#artifact.hiddenSize).fill(0);
    for(const token of tokens){
      const vector=tokenVector(token,this.#artifact.tokenSize,this.#artifact.seed);
      const next=new Array<number>(this.#artifact.hiddenSize);
      for(let h=0;h<this.#artifact.hiddenSize;h++){
        let z=this.#artifact.recurrentBias[h]!;
        for(let i=0;i<this.#artifact.tokenSize;i++)
          z+=this.#artifact.inputWeights[h]![i]!*vector[i]!;
        for(let j=0;j<this.#artifact.hiddenSize;j++)
          z+=this.#artifact.recurrentWeights[h]![j]!*previous[j]!;
        next[h]=Math.tanh(z);
      }
      states.push(next);previous=next;
    }
    const evidenceCount=evidenceEnd-evidenceStart;
    const evidenceMean=new Array<number>(this.#artifact.hiddenSize).fill(0);
    for(let index=evidenceStart;index<evidenceEnd;index++)
      for(let h=0;h<this.#artifact.hiddenSize;h++)
        evidenceMean[h]=evidenceMean[h]!+states[index]![h]!/evidenceCount;
    const queryFinal=states[states.length-1]!;
    return Object.freeze(evidenceMean.map((value,index)=>
      Math.tanh(0.5*value+0.5*queryFinal[index]!+0.5*value*queryFinal[index]!)));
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
    // La inferencia de memoria debe recorrer el documento completo: el muestreo uniforme
    // solo se permite al construir ejemplos de entrenamiento, nunca al leer capítulos.
    // Language conditioning belongs to the stream, not to every incoming chapter.
    // Re-injecting it on each call changes the recurrent trajectory and makes
    // incremental chapter processing diverge from a single continuous pass.
    const tokens=[...(processedChunks===0?languageConditionTokens(language,variant):[]),...tokenizeComplete(text,variant)];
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
    this.#assertClassificationHeadsCompatible();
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
    this.#assertClassificationHeadsCompatible();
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

  calibrateDecisionThresholds(
    examples: readonly NarrativeNeuralExample[],
    referenceExamples?: readonly NarrativeNeuralExample[]
  ): NarrativeNeuralSequenceEngine {
    this.#assertClassificationHeadsCompatible();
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
      thresholds[task] = selectNarrativeNeuralRecallAwareThreshold(rows);

    }
    return new NarrativeNeuralSequenceEngine({
      ...this.#artifact,
      decisionThresholds: Object.freeze(thresholds)
    });
  }

  evaluate(examples:readonly NarrativeNeuralExample[],split:"calibration"|"test"="test"):Readonly<{
    examples:number;correct:number;accuracy:number;
    byTask:Readonly<Record<string,NarrativeNeuralSequenceTaskMetrics>>;
    byTaskLanguageVariant:Readonly<Record<string,NarrativeNeuralSequenceTaskMetrics>>;
    byLanguage:Readonly<Record<string,Metrics>>;byVariant:Readonly<Record<string,Metrics>>;
    byLanguageVariant:Readonly<Record<string,Metrics>>;
  }>{
    this.#assertClassificationHeadsCompatible();
    invariant(Array.isArray(examples)&&examples.length>0,"Holdout vacío.");
    validateExternalExamples(examples);
    const trainWorks=new Set(this.#artifact.trainingWorkHashes),ids=new Set<string>();
    for (const ex of examples) validate(ex, split === "calibration" ? "calibration" : "evaluation");
    const continuityContext=buildContinuityContexts(examples);
    const byTask:Record<string,Metrics>={},byLanguage:Record<string,Metrics>={},byVariant:Record<string,Metrics>={},byLanguageVariant:Record<string,Metrics>={},byTaskLanguageVariant:Record<string,Metrics>={};
    const taskConfusions=new Map<string,Map<string,Map<string,number>>>();
    const taskLanguageVariantConfusions=new Map<string,Map<string,Map<string,number>>>();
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
      const matched=predicted===ex.label;if(matched)correct+=1;
      add(byTask,ex.task,matched);add(byLanguage,ex.language,matched);add(byVariant,ex.variant,matched);
      add(byLanguageVariant,ex.language+"/"+ex.variant,matched);
      const groupKey=ex.task+"/"+ex.language+"/"+ex.variant;
      add(byTaskLanguageVariant,groupKey,matched);
      const groupMatrix=taskLanguageVariantConfusions.get(groupKey)??new Map<string,Map<string,number>>();
      const groupGoldRow=groupMatrix.get(ex.label)??new Map<string,number>();
      groupGoldRow.set(predicted,(groupGoldRow.get(predicted)??0)+1);
      groupMatrix.set(ex.label,groupGoldRow);taskLanguageVariantConfusions.set(groupKey,groupMatrix);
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
    return freeze({examples:examples.length,correct,accuracy:correct/examples.length,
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
      next[h]=Math.tanh(z);
    }
    state=next;
  }
  return state;
}
