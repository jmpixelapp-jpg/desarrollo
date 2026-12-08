/**
 * COMPRENSIÓN-30 — codificador neuronal secuencial propio.
 * Elman-RNN entrenable con BPTT, embeddings Unicode hasheados y ocho cabezas
 * multitarea. Implementación TypeScript/JavaScript propia, sin pesos externos.
 */
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";
import { validateNarrativeNeuralRightsReviewedExternalPackage } from "./narrative-neural-external-package.js";
import type { CorpusLanguage } from "./multilingual-corpus-readiness.js";
import type { NarrativeNeuralExample, NarrativeNeuralTask, NarrativeNeuralPrediction } from "./narrative-neural-engine.js";

export const NARRATIVE_NEURAL_SEQUENCE_VERSION = "0.8.0" as const;
export const NARRATIVE_NEURAL_CLASS_LOSS_WEIGHT_EXPONENT = 0.85 as const;
export const NARRATIVE_NEURAL_MAX_CLASS_LOSS_WEIGHT_RATIO = 50 as const;
export const NARRATIVE_NEURAL_SEQUENCE_MAX_DOCUMENT_CHARS = 262_144 as const;
export const NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS = 1_500_000_000 as const;
export const NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE = "locale-segmented-unicode-token-elman-rnn-bptt-multitask-balanced-threshold-calibrated-v5" as const;
export const NARRATIVE_NEURAL_SEQUENCE_TASKS: readonly NarrativeNeuralTask[] = Object.freeze([
  "character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"
]);

export interface NarrativeNeuralSequenceConfig {
  readonly tokenSize?: number;
  readonly hiddenSize?: number;
  readonly maxTokens?: number;
  readonly epochs?: number;
  readonly learningRate?: number;
  readonly seed?: number;
  readonly allowSyntheticTestData?: boolean;
  readonly classLossWeightExponent?: number;
  readonly classLossWeightMaxRatio?: number;
}
interface SequenceHead {
  readonly labels: string[];
  readonly weights: number[][];
  readonly bias: number[];
}
export interface NarrativeNeuralSequenceTrainingReport {
  readonly architecture: typeof NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE;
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
  /** Per-class inverse-frequency weights, with tunable exponent/cap and mean-1 normalization per task. */
  readonly classLossWeights: Readonly<Record<string, number>>;
  /** Per-task positive-class decision thresholds selected on calibration only. */
  readonly positiveDecisionThresholds: Readonly<Record<string, number>>;
  readonly classLossWeightExponent: number;
  readonly classLossWeightMaxRatio: number;
  readonly labelCounts: Readonly<Record<string, number>>;
  readonly languages: readonly string[];
  readonly variants: readonly string[];
  /** Exact trained language/variant pairs; independent sets are not sufficient. */
  readonly languageVariants: readonly string[];
  readonly provenanceCounts: Readonly<Record<string, number>>;
  readonly sampledExamples: number;
  readonly averageTokenCoverage: number;
  readonly inferencePolicy?: {
    readonly mode: "global-plus-window-max-v1";
    readonly windowChars: number;
    readonly windowStride: number;
    readonly maxWindows: number;
  };
  readonly limitations: readonly string[];
}
export type NarrativeNeuralInferenceMode = "full-document" | "global-plus-window-max-v1";
export interface NarrativeNeuralWindowPoolingOptions {
  readonly windowChars?: number;
  readonly windowStride?: number;
  readonly maxWindows?: number;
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
  const normalized = text.normalize("NFKC").toLocaleLowerCase("und");
  try {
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
    // Deterministic fallback when a BCP-47 locale is unavailable.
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

export function sampleNarrativeContextTokens(
  priorContext: string,
  currentText: string,
  maxTokens: number,
  locale = "und"
): readonly string[] {
  invariant(typeof priorContext === "string" && typeof currentText === "string" &&
    currentText.trim().length > 0 && Number.isSafeInteger(maxTokens) &&
    maxTokens >= 2 && maxTokens <= 256, "Contexto o límite de muestreo inválido.");
  const current = tokenizeComplete(currentText, locale);
  if (current.length >= maxTokens) return Object.freeze(tokenize(currentText, maxTokens, locale));
  const prior = tokenizeComplete(priorContext, locale);
  const availablePrior = maxTokens - current.length;
  return Object.freeze([...prior.slice(-availablePrior), ...current]);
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
 * Deshace la distorsión del prior introducida por la entropía cruzada
 * ponderada por clase. En el óptimo ponderado q(y|x) ∝ p(y|x)·w(y);
 * restar log(w) a cada logit recupera el posterior natural antes de
 * decidir etiquetas, aplicar abstención o calcular métricas.
 */
export function correctClassWeightedProbabilities(
  labels: readonly string[], logits: readonly number[], task: NarrativeNeuralTask,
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
function selectPredictionIndex(labels: readonly string[], probabilities: readonly number[], positiveThreshold: number): number {
  const positiveIndex = labels.indexOf("signal-present");
  if (labels.length === 2 && positiveIndex >= 0) {
    if (probabilities[positiveIndex]! >= positiveThreshold) return positiveIndex;
    return positiveIndex === 0 ? 1 : 0;
  }
  return probabilities.indexOf(Math.max(...probabilities));
}

function freeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value as Record<string,unknown>)) freeze(child);
  }
  return value;
}
function workHash(workId: string): string { return hash(workId).toString(16).padStart(8,"0"); }

function sampleNarrativeTextWindows(text: string, options: NarrativeNeuralWindowPoolingOptions = {}): string[] {
  const windowChars=options.windowChars??480;
  const windowStride=options.windowStride??240;
  const maxWindows=options.maxWindows??16;
  invariant(Number.isSafeInteger(windowChars)&&windowChars>=64&&windowChars<=8192,
    "windowChars debe estar entre 64 y 8192.");
  invariant(Number.isSafeInteger(windowStride)&&windowStride>=1&&windowStride<=windowChars,
    "windowStride debe estar entre 1 y windowChars.");
  invariant(Number.isSafeInteger(maxWindows)&&maxWindows>=1&&maxWindows<=64,
    "maxWindows debe estar entre 1 y 64.");
  const chars=Array.from(text.normalize("NFC"));
  if(chars.length<=windowChars)return [chars.join("").trim()];
  const starts:number[]=[];
  for(let start=0;start+windowChars<=chars.length;start+=windowStride)starts.push(start);
  const lastStart=Math.max(0,chars.length-windowChars);
  if(starts.at(-1)!==lastStart)starts.push(lastStart);
  let selected=starts;
  if(starts.length>maxWindows){
    selected=maxWindows===1?[starts[Math.floor((starts.length-1)/2)]!]:
      Array.from({length:maxWindows},(_,index)=>starts[Math.round(index*(starts.length-1)/(maxWindows-1))]!);
  }
  const unique=[...new Set(selected)];
  return unique.map(start=>{
    let value=chars.slice(start,start+windowChars).join("");
    if(start>0){const firstSpace=value.search(/\\s/u);if(firstSpace>0&&firstSpace<40)value=value.slice(firstSpace+1);}
    if(start+windowChars<chars.length){const lastSpace=value.lastIndexOf(" ");if(lastSpace>value.length*0.65)value=value.slice(0,lastSpace);}
    return value.trim();
  }).filter(value=>value.length>0);
}
function narrativeContextCacheKey(example:NarrativeNeuralExample):string{
  return JSON.stringify([example.provenance.workId,example.language,example.variant,
    example.continuity?.continuityId??example.id,example.continuity?.sequenceIndex??0,
    example.continuity?.sequenceOffset??0]);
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
    // Parallel translations/variants of one work must never share recurrent context.
    const groupKey = JSON.stringify([example.continuity.continuityId, example.language, example.variant]);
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
    const groupKey = JSON.stringify([example.continuity.continuityId, example.language, example.variant]);
    const chapters = groups.get(groupKey)!;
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
      recurrentBias: artifact.recurrentBias, heads: artifact.heads,
      classLossWeights: artifact.training.classLossWeights,
      positiveDecisionThresholds: artifact.training.positiveDecisionThresholds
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
    const classLossWeightExponent=config.classLossWeightExponent ?? NARRATIVE_NEURAL_CLASS_LOSS_WEIGHT_EXPONENT;
    const classLossWeightMaxRatio=config.classLossWeightMaxRatio ?? NARRATIVE_NEURAL_MAX_CLASS_LOSS_WEIGHT_RATIO;
    invariant(Number.isFinite(classLossWeightExponent)&&classLossWeightExponent>=0.5&&classLossWeightExponent<=1.25,
      "classLossWeightExponent fuera de rango.");
    invariant(Number.isFinite(classLossWeightMaxRatio)&&classLossWeightMaxRatio>=2&&classLossWeightMaxRatio<=128,
      "classLossWeightMaxRatio fuera de rango.");
    invariant(Number.isSafeInteger(tokenSize) && tokenSize>=16 && tokenSize<=256, "tokenSize fuera de rango.");
    invariant(Number.isSafeInteger(hiddenSize) && hiddenSize>=8 && hiddenSize<=256, "hiddenSize fuera de rango.");
    invariant(Number.isSafeInteger(maxTokens) && maxTokens>=8 && maxTokens<=256, "maxTokens fuera de rango.");
    invariant(Number.isSafeInteger(epochs) && epochs>=1 && epochs<=100, "epochs fuera de rango.");
    invariant(Number.isFinite(learningRate) && learningRate>0 && learningRate<=0.5, "learningRate fuera de rango.");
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
        return [key,Math.pow(taskCounts[task]!/(taskLabels.size*labelCounts[key]!),classLossWeightExponent)];
      }));
      const maximumRaw=Math.max(...Object.values(uncappedRaw));
      const minimumAllowed=maximumRaw/classLossWeightMaxRatio;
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
    const positiveDecisionThresholds=Object.fromEntries(NARRATIVE_NEURAL_SEQUENCE_TASKS.map(task=>[task,0.5]));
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
    const vectors=examples.map(ex=>[
      ...languageConditionTokens(ex.language,ex.variant),
      ...sampleNarrativeContextTokens(continuityContext.priorTextsById.get(ex.id) ?? "",ex.text,maxTokens-2,ex.variant)
    ].map(token=>tokenVector(token,tokenSize,seed)));
    let finalLoss=0;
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
        // Apply the output-layer update only after the complete hidden gradient
        // has been computed from one consistent parameter snapshot.
        for(let o=0;o<head.labels.length;o+=1){
          for(let h=0;h<hiddenSize;h+=1){
            head.weights[o]![h]=head.weights[o]![h]!-learningRate*outputDelta[o]!*finalState[h]!;
          }
          head.bias[o]=head.bias[o]!-learningRate*outputDelta[o]!;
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
        for(let h=0;h<hiddenSize;h+=1){
          recurrentBias[h]=recurrentBias[h]!-learningRate*gradBias[h]!;
          for(let i=0;i<tokenSize;i+=1) inputWeights[h]![i]=inputWeights[h]![i]!-learningRate*gradInput[h]![i]!;
          for(let j=0;j<hiddenSize;j+=1) recurrentWeights[h]![j]=recurrentWeights[h]![j]!-learningRate*gradRecurrent[h]![j]!;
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
        head.weights.map((row,k)=>row.reduce((sum,w,h)=>sum+w*states[h]!,head.bias[k]!)),
        ex.task,classLossWeights);
      const predictedIndex=selectPredictionIndex(head.labels,probs,positiveDecisionThresholds[ex.task]??0.5);
      const matched=head.labels[predictedIndex]===ex.label;
      if(matched) correct+=1;
      const stats=trainingAccuracyByTask[ex.task]??{examples:0,correct:0,accuracy:0};
      stats.examples+=1;if(matched)stats.correct+=1;stats.accuracy=stats.correct/stats.examples;
      trainingAccuracyByTask[ex.task]=stats;
    }
    const report:NarrativeNeuralSequenceTrainingReport={
      architecture:NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE,version:NARRATIVE_NEURAL_SEQUENCE_VERSION,
      continuityGroups:continuityContext.groups,continuityExamples:continuityContext.examples,
      maximumContinuityDepth:continuityContext.maximumDepth,
      meanContinuityDepth:continuityContext.meanDepth,
      examplesSeen:examples.length,epochs,finalTrainingLoss:finalLoss,trainingAccuracy:correct/examples.length,
      trainingAccuracyByTask,taskCounts,taskLossWeights,classLossWeights,positiveDecisionThresholds,
      classLossWeightExponent,
      classLossWeightMaxRatio,
      labelCounts,languages:[...new Set(examples.map(x=>x.language))].sort(),
      variants:[...new Set(examples.map(x=>x.variant))].sort(),
      languageVariants:[...new Set(examples.map(x=>x.language+"/"+x.variant))].sort(),
      provenanceCounts,sampledExamples,averageTokenCoverage:totalTokens?retainedTokens/totalTokens:1,
      limitations:[
        "Codificador recurrente Elman entrenado con BPTT y contexto dentro de una ventana máxima de tokens.",
        "La ventana de entrenamiento conserva el fragmento objetivo completo cuando cabe y prioriza el contexto previo más reciente; si el fragmento objetivo excede la ventana, usa muestreo uniforme de principio, medio y final. Los tokens omitidos aún pueden contener hechos relevantes.",
        "La memoria recurrente y la retropropagación siguen limitadas por maxTokens y pueden sufrir olvido del gradiente.",
        "Cuando los ejemplos incluyen continuidad por obra e índice, BPTT incorpora los fragmentos anteriores disponibles; sin esos metadatos, cada ejemplo se procesa de forma independiente.",
        "Las etiquetas débiles no equivalen a anotación narrativa gold ni a comprensión humana.",
        "La pérdida y los gradientes usan ponderación inversa a la frecuencia por tarea y por clase (raíz cuadrada, normalizada a media 1) para reducir el dominio de tareas y clases sobrerrepresentadas.",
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
    invariant(Array.isArray(artifact.trainingWorkHashes)&&artifact.trainingWorkHashes.every(x=>/^[0-9a-f]{8}$/u.test(x))&&
      new Set(artifact.trainingWorkHashes).size===artifact.trainingWorkHashes.length,"Hashes de obras inválidos.");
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
    // Reject finite-but-extreme checkpoint values that can overflow dot products
    // and turn softmax probabilities into NaN during inference.
    const boundedWeight=(value:number)=>Number.isFinite(value)&&Math.abs(value)<=1_000_000;
    invariant(Array.isArray(artifact.inputWeights)&&artifact.inputWeights.length===h&&artifact.inputWeights.every(r=>r.length===t&&r.every(boundedWeight)),
      "Pesos de entrada inválidos.");
    invariant(Array.isArray(artifact.recurrentWeights)&&artifact.recurrentWeights.length===h&&artifact.recurrentWeights.every(r=>r.length===h&&r.every(boundedWeight)),
      "Pesos recurrentes inválidos.");
    invariant(Array.isArray(artifact.recurrentBias)&&artifact.recurrentBias.length===h&&artifact.recurrentBias.every(boundedWeight),"Sesgos recurrentes inválidos.");
    invariant(artifact.training.classLossWeights && typeof artifact.training.classLossWeights === "object",
      "El checkpoint carece de pesos de clase para corregir el prior de inferencia.");
    invariant(Number.isFinite(artifact.training.classLossWeightExponent) &&
      artifact.training.classLossWeightExponent >= 0.5 && artifact.training.classLossWeightExponent <= 1.25 &&
      Number.isFinite(artifact.training.classLossWeightMaxRatio) &&
      artifact.training.classLossWeightMaxRatio >= 2 && artifact.training.classLossWeightMaxRatio <= 128,
      "Metadatos de ponderación de clases inválidos.");
    invariant(artifact.training.positiveDecisionThresholds && typeof artifact.training.positiveDecisionThresholds === "object",
      "El checkpoint carece de umbrales positivos calibrados.");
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
      for(const label of head.labels){
        const weight=artifact.training.classLossWeights[task+":"+label];
        invariant(typeof weight==="number"&&Number.isFinite(weight)&&weight>0,
          "Peso de clase ausente o inválido: "+task+":"+label);
      }
      const decisionThreshold=artifact.training.positiveDecisionThresholds[task];
      invariant(typeof decisionThreshold==="number"&&Number.isFinite(decisionThreshold)&&decisionThreshold>=0&&decisionThreshold<=1,
        "Umbral positivo ausente o inválido: "+task);
    }
    if(artifact.training.inferencePolicy){
      const policy=artifact.training.inferencePolicy;
      invariant(policy.mode==="global-plus-window-max-v1"&&Number.isSafeInteger(policy.windowChars)&&policy.windowChars>=64&&
        Number.isSafeInteger(policy.windowStride)&&policy.windowStride>=1&&policy.windowStride<=policy.windowChars&&
        Number.isSafeInteger(policy.maxWindows)&&policy.maxWindows>=1&&policy.maxWindows<=64,
        "Política de inferencia por ventanas inválida.");
    }
    return new NarrativeNeuralSequenceEngine(JSON.parse(JSON.stringify(artifact)) as NarrativeNeuralSequenceArtifact);
  }

  calibratePositiveDecisionThresholds(
    examples: readonly NarrativeNeuralExample[],
    options: { readonly minPositiveSupport?: number; readonly thresholds?: readonly number[];
      readonly inferenceMode?: NarrativeNeuralInferenceMode; readonly windowChars?: number;
      readonly windowStride?: number; readonly maxWindows?: number } = {}
  ): Readonly<{
    engine: NarrativeNeuralSequenceEngine;
    report: Readonly<{
      objective: "harmonic-mean-positive-F2-and-negative-F1";
      minPositiveSupport: number;
      byTask: Readonly<Record<string, {
        positiveSupport: number;
        negativeSupport: number;
        selectedThreshold: number;
        precision: number;
        recall: number;
        negativeRecall: number;
        balancedAccuracy: number;
        macroF1: number;
        selectionScore: number;
        status: "calibrated" | "low-positive-support" | "no-positive-class" | "no-separation";
      }>>;
    }>;
  }> {
    invariant(Array.isArray(examples) && examples.length > 0, "La calibración de umbrales requiere ejemplos.");
    const minPositiveSupport = options.minPositiveSupport ?? 5;
    const inferenceMode=options.inferenceMode??this.#artifact.training.inferencePolicy?.mode??"full-document";
    invariant(inferenceMode==="full-document"||inferenceMode==="global-plus-window-max-v1","Modo de inferencia/calibración desconocido.");
    const policy=this.#artifact.training.inferencePolicy;
    const windowChars=options.windowChars??policy?.windowChars;
    const windowStride=options.windowStride??policy?.windowStride;
    const maxWindows=options.maxWindows??policy?.maxWindows;
    const windowOptions:NarrativeNeuralWindowPoolingOptions={
      ...(windowChars===undefined?{}:{windowChars}),
      ...(windowStride===undefined?{}:{windowStride}),
      ...(maxWindows===undefined?{}:{maxWindows})
    };
    const thresholds = [...new Set(options.thresholds ?? [0.005,0.01,0.02,0.03,0.04,...Array.from({ length: 19 }, (_, index) => (index + 1) * 0.05)])].sort((a,b)=>a-b);
    invariant(Number.isSafeInteger(minPositiveSupport) && minPositiveSupport >= 1, "minPositiveSupport debe ser un entero positivo.");
    invariant(thresholds.length > 0 && thresholds.every(value=>Number.isFinite(value)&&value>0&&value<=1),
      "La rejilla de umbrales debe contener valores entre 0 y 1.");
    const trainWorks = new Set(this.#artifact.trainingWorkHashes);
    const ids = new Set<string>();
    const contexts = buildContinuityContexts(examples);
    const predictionCache=new Map<string,Readonly<Record<NarrativeNeuralTask,NarrativeNeuralSequencePrediction>>>();
    const scores = new Map<NarrativeNeuralTask, Array<{ probability: number; positive: boolean }>>();
    for (const task of NARRATIVE_NEURAL_SEQUENCE_TASKS) scores.set(task, []);
    for (const example of examples) {
      validate(example, "calibration");
      invariant(!trainWorks.has(workHash(example.provenance.workId)),
        "Fuga train/calibration por obra: " + example.provenance.workId);
      invariant(this.supportsLanguageVariant(example.language, example.variant),
        "La calibración incluye una variante no entrenada: " + example.language + "/" + example.variant);
      invariant(!ids.has(example.id), "ID de calibración duplicado: " + example.id);
      ids.add(example.id);
      const head = this.#artifact.heads[example.task]!;
      const positiveIndex = head.labels.indexOf("signal-present");
      if (head.labels.length !== 2 || positiveIndex < 0) continue;
      invariant(head.labels.includes(example.label), "Etiqueta de calibración ausente del checkpoint: " + example.task + "/" + example.label);
      const text = contexts.textsById.get(example.id) ?? example.text;
      const cacheKey=narrativeContextCacheKey(example);
      let predictions=predictionCache.get(cacheKey);
      if(!predictions){
        if(inferenceMode==="global-plus-window-max-v1"){
          predictions=this.predictAllForDocumentWithEvidencePooling(text,example.language,example.variant,0,undefined,windowOptions).predictions;
        }else{
          const state=this.advanceMemory(text,example.language,example.variant);
          predictions=Object.freeze(Object.fromEntries(NARRATIVE_NEURAL_SEQUENCE_TASKS.map(task=>
            [task,this.predictFromMemoryState(task,state,0)])) as Record<NarrativeNeuralTask,NarrativeNeuralSequencePrediction>);
        }
        predictionCache.set(cacheKey,predictions);
      }
      const task=example.task as NarrativeNeuralTask;
      const positiveProbability=predictions[task]!.alternatives.find((item:{readonly label:string;readonly probability:number})=>item.label==="signal-present")?.probability??0;
      scores.get(task)!.push({ probability: positiveProbability, positive: example.label === "signal-present" });
    }
    const selectedThresholds: Record<string, number> = { ...this.#artifact.training.positiveDecisionThresholds };
    const byTask: Record<string, {
      positiveSupport:number;negativeSupport:number;selectedThreshold:number;bestCandidateThreshold:number;bestCandidatePositiveF2:number;bestCandidateNegativeF1:number;
      precision:number;recall:number;positiveF2:number;negativeRecall:number;negativeF1:number;
      balancedAccuracy:number;macroF1:number;selectionScore:number;
      positiveProbabilityMin:number;positiveProbabilityMax:number;positiveProbabilityMean:number;
      negativeProbabilityMin:number;negativeProbabilityMax:number;negativeProbabilityMean:number;
      status:"calibrated"|"low-positive-support"|"no-positive-class"|"no-separation";
    }> = {};
    for (const task of NARRATIVE_NEURAL_SEQUENCE_TASKS) {
      const rows = scores.get(task)!;
      const positiveSupport = rows.filter(row=>row.positive).length;
      const negativeSupport = rows.length - positiveSupport;
      if (rows.length === 0) {
        selectedThresholds[task] = 0.5;
        byTask[task] = { positiveSupport,negativeSupport,selectedThreshold:0.5,bestCandidateThreshold:0.5,bestCandidatePositiveF2:0,bestCandidateNegativeF1:0,precision:0,recall:0,positiveF2:0,
          negativeRecall:0,negativeF1:0,balancedAccuracy:0,macroF1:0,selectionScore:0,
          positiveProbabilityMin:0,positiveProbabilityMax:0,positiveProbabilityMean:0,
          negativeProbabilityMin:0,negativeProbabilityMax:0,negativeProbabilityMean:0,status:"no-positive-class" };
        continue;
      }
      if (positiveSupport < minPositiveSupport || negativeSupport === 0) {
        selectedThresholds[task] = 0.5;
        const positiveRows=rows.filter(row=>row.positive),negativeRows=rows.filter(row=>!row.positive);
        const meanProbability=(items:typeof rows)=>items.length?items.reduce((sum,row)=>sum+row.probability,0)/items.length:0;
        byTask[task] = { positiveSupport,negativeSupport,selectedThreshold:0.5,bestCandidateThreshold:0.5,bestCandidatePositiveF2:0,bestCandidateNegativeF1:0,precision:0,recall:0,positiveF2:0,
          negativeRecall:0,negativeF1:0,balancedAccuracy:0,macroF1:0,selectionScore:0,
          positiveProbabilityMin:positiveRows.length?Math.min(...positiveRows.map(row=>row.probability)):0,
          positiveProbabilityMax:positiveRows.length?Math.max(...positiveRows.map(row=>row.probability)):0,
          positiveProbabilityMean:meanProbability(positiveRows),
          negativeProbabilityMin:negativeRows.length?Math.min(...negativeRows.map(row=>row.probability)):0,
          negativeProbabilityMax:negativeRows.length?Math.max(...negativeRows.map(row=>row.probability)):0,
          negativeProbabilityMean:meanProbability(negativeRows),status:"low-positive-support" };
        continue;
      }
      const positiveRows=rows.filter(row=>row.positive),negativeRows=rows.filter(row=>!row.positive);
      const meanProbability=(items:typeof rows)=>items.length?items.reduce((sum,row)=>sum+row.probability,0)/items.length:0;
      let best = { threshold:0.5,precision:0,recall:0,positiveF2:0,negativeRecall:0,negativeF1:0,balancedAccuracy:0,macroF1:0,selectionScore:-1 };
      for (const threshold of thresholds) {
        let truePositive=0,falsePositive=0,falseNegative=0,trueNegative=0;
        for (const row of rows) {
          const predicted=row.probability>=threshold;
          if(predicted&&row.positive)truePositive+=1;
          else if(predicted&&!row.positive)falsePositive+=1;
          else if(!predicted&&row.positive)falseNegative+=1;
          else trueNegative+=1;
        }
        const precision=truePositive+falsePositive===0?0:truePositive/(truePositive+falsePositive);
        const recall=truePositive+falseNegative===0?0:truePositive/(truePositive+falseNegative);
        const negativePrecision=trueNegative+falseNegative===0?0:trueNegative/(trueNegative+falseNegative);
        const negativeRecall=trueNegative+falsePositive===0?0:trueNegative/(trueNegative+falsePositive);
        const positiveF1=precision+recall===0?0:2*precision*recall/(precision+recall);
        const positiveF2=4*precision+recall===0?0:5*precision*recall/(4*precision+recall);
        const negativeF1=negativePrecision+negativeRecall===0?0:2*negativePrecision*negativeRecall/(negativePrecision+negativeRecall);
        const balancedAccuracy=(recall+negativeRecall)/2;
        const macroF1=(positiveF1+negativeF1)/2;
        const selectionScore=positiveF2+negativeF1===0?0:2*positiveF2*negativeF1/(positiveF2+negativeF1);
        if(selectionScore>best.selectionScore+1e-12 ||
          Math.abs(selectionScore-best.selectionScore)<=1e-12 && (positiveF2>best.positiveF2+1e-12 ||
          Math.abs(positiveF2-best.positiveF2)<=1e-12 && (recall>best.recall+1e-12 ||
          Math.abs(recall-best.recall)<=1e-12 && negativeF1>best.negativeF1+1e-12))) {
          best={threshold,precision,recall,positiveF2,negativeRecall,negativeF1,balancedAccuracy,macroF1,selectionScore};
        }
      }
      selectedThresholds[task]=best.threshold;
      if(best.selectionScore<=1e-12) {
        byTask[task]={positiveSupport,negativeSupport,selectedThreshold:0.5,
          bestCandidateThreshold:best.threshold,bestCandidatePositiveF2:best.positiveF2,bestCandidateNegativeF1:best.negativeF1,
          precision:0,recall:0,positiveF2:0,negativeRecall:0,negativeF1:0,balancedAccuracy:0,macroF1:0,selectionScore:0,
          positiveProbabilityMin:Math.min(...positiveRows.map(row=>row.probability)),
          positiveProbabilityMax:Math.max(...positiveRows.map(row=>row.probability)),
          positiveProbabilityMean:meanProbability(positiveRows),
          negativeProbabilityMin:Math.min(...negativeRows.map(row=>row.probability)),
          negativeProbabilityMax:Math.max(...negativeRows.map(row=>row.probability)),
          negativeProbabilityMean:meanProbability(negativeRows),status:"no-separation"};
        selectedThresholds[task]=0.5;
        continue;
      }
      byTask[task]={positiveSupport,negativeSupport,selectedThreshold:best.threshold,
        bestCandidateThreshold:best.threshold,bestCandidatePositiveF2:best.positiveF2,bestCandidateNegativeF1:best.negativeF1,
        precision:best.precision,recall:best.recall,positiveF2:best.positiveF2,negativeRecall:best.negativeRecall,negativeF1:best.negativeF1,
        balancedAccuracy:best.balancedAccuracy,macroF1:best.macroF1,selectionScore:best.selectionScore,
        positiveProbabilityMin:Math.min(...positiveRows.map(row=>row.probability)),
        positiveProbabilityMax:Math.max(...positiveRows.map(row=>row.probability)),
        positiveProbabilityMean:meanProbability(positiveRows),
        negativeProbabilityMin:Math.min(...negativeRows.map(row=>row.probability)),
        negativeProbabilityMax:Math.max(...negativeRows.map(row=>row.probability)),
        negativeProbabilityMean:meanProbability(negativeRows),status:"calibrated"};
    }
    const artifact = JSON.parse(JSON.stringify(this.#artifact)) as NarrativeNeuralSequenceArtifact;
    const calibratedArtifact = {
      ...artifact,
      training: { ...artifact.training, positiveDecisionThresholds: selectedThresholds }
    } as NarrativeNeuralSequenceArtifact;
    return Object.freeze({
      engine: NarrativeNeuralSequenceEngine.fromArtifact(calibratedArtifact),
      report: Object.freeze({ objective:"harmonic-mean-positive-F2-and-negative-F1" as const,
        minPositiveSupport,byTask:Object.freeze(byTask) })
    });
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
    // La inferencia de memoria debe recorrer el documento completo: el muestreo uniforme
    // solo se permite al construir ejemplos de entrenamiento, nunca al leer capítulos.
    const tokens=[...languageConditionTokens(language,variant),...tokenizeComplete(text,variant)];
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
    const predictedIndex=selectPredictionIndex(head.labels,probabilities,this.#artifact.training.positiveDecisionThresholds[task]??0.5);
    const best=alternatives.find(item=>item.label===head.labels[predictedIndex])!;
    return Object.freeze({task,label:best.label,confidence:best.probability,alternatives:Object.freeze(alternatives),
      modelVersion:NARRATIVE_NEURAL_SEQUENCE_VERSION,abstained:best.probability<threshold});
  }

  predictWithMemory(task:NarrativeNeuralTask,text:string,language:string,variant:string,
    previousState?:NarrativeNeuralSequenceMemoryState,threshold=0.55):Readonly<{prediction:NarrativeNeuralSequencePrediction;memoryState:NarrativeNeuralSequenceMemoryState}>{
    const policy=this.#artifact.training.inferencePolicy;
    if(policy){
      const pooled=this.predictAllForDocumentWithEvidencePooling(text,language,variant,threshold,previousState,policy);
      invariant(pooled.memoryState!==undefined,"No se pudo crear estado de memoria para el par idioma/variante.");
      return Object.freeze({prediction:pooled.predictions[task],memoryState:pooled.memoryState});
    }
    const memoryState=this.advanceMemory(text,language,variant,previousState);
    return Object.freeze({prediction:this.predictFromMemoryState(task,memoryState,threshold),memoryState});
  }

  /**
   * Ejecuta las ocho cabezas sobre un único estado recurrente compartido.
   * Evita recorrer ocho veces el mismo capítulo y devuelve memoria reutilizable
   * para el siguiente capítulo de la misma obra.
   */
  predictAllForDocumentWithEvidencePooling(text:string,language:string,variant:string|undefined,threshold=0.55,
    previousState?:NarrativeNeuralSequenceMemoryState,options:NarrativeNeuralWindowPoolingOptions={}):Readonly<{
      predictions:Readonly<Record<NarrativeNeuralTask,NarrativeNeuralSequencePrediction>>;
      memoryState?:NarrativeNeuralSequenceMemoryState;
      evidenceWindows:number;
      aggregation:"global-plus-window-max-v1";
    }>{
    invariant(typeof text==="string"&&text.trim().length>0&&text.length<=NARRATIVE_NEURAL_SEQUENCE_MAX_DOCUMENT_CHARS,
      "Texto de inferencia vacío o demasiado largo.");
    invariant(Number.isFinite(threshold)&&threshold>=0&&threshold<=1,"Umbral inválido.");
    const heads=this.#artifact.heads;
    const predictions={} as Record<NarrativeNeuralTask,NarrativeNeuralSequencePrediction>;
    if(!variant||!this.supportsLanguageVariant(language,variant)){
      for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
        invariant(heads[task],"No existe cabeza entrenada para "+task+".");
        predictions[task]=Object.freeze({task,label:"",confidence:0,alternatives:Object.freeze([]),
          modelVersion:NARRATIVE_NEURAL_SEQUENCE_VERSION,abstained:true});
      }
      return Object.freeze({predictions:Object.freeze(predictions),evidenceWindows:0,aggregation:"global-plus-window-max-v1"});
    }
    const globalState=this.advanceMemory(text,language,variant,previousState);
    const windows=sampleNarrativeTextWindows(text,options);
    const windowPredictions=windows.map(window=>{
      const state=this.advanceMemory(window,language,variant,previousState);
      return Object.fromEntries(NARRATIVE_NEURAL_SEQUENCE_TASKS.map(task=>
        [task,this.predictFromMemoryState(task,state,0)])) as Record<NarrativeNeuralTask,NarrativeNeuralSequencePrediction>;
    });
    for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
      const head=heads[task]!;
      const globalPrediction=this.predictFromMemoryState(task,globalState,0);
      const positiveIndex=head.labels.indexOf("signal-present");
      if(head.labels.length!==2||positiveIndex<0){predictions[task]=this.predictFromMemoryState(task,globalState,threshold);continue;}
      const positiveProbabilities=[
        globalPrediction.alternatives.find(item=>item.label==="signal-present")?.probability??0,
        ...windowPredictions.map(item=>item[task]!.alternatives.find(alternative=>alternative.label==="signal-present")?.probability??0)
      ];
      const positiveProbability=Math.max(...positiveProbabilities);
      const probabilities=head.labels.map(label=>label==="signal-present"?positiveProbability:1-positiveProbability);
      const alternatives=head.labels.map((label,index)=>({label,probability:probabilities[index]!}))
        .sort((a,b)=>b.probability-a.probability||(a.label<b.label?-1:a.label>b.label?1:0));
      const predictedIndex=selectPredictionIndex(head.labels,probabilities,this.#artifact.training.positiveDecisionThresholds[task]??0.5);
      const best=alternatives.find(item=>item.label===head.labels[predictedIndex])!;
      predictions[task]=Object.freeze({task,label:best.label,confidence:best.probability,alternatives:Object.freeze(alternatives),
        modelVersion:NARRATIVE_NEURAL_SEQUENCE_VERSION,abstained:best.probability<threshold});
    }
    return Object.freeze({predictions:Object.freeze(predictions),memoryState:globalState,
      evidenceWindows:windows.length,aggregation:"global-plus-window-max-v1"});
  }

  predictForDocumentWithEvidencePooling(task:NarrativeNeuralTask,text:string,language:string,variant:string|undefined,
    threshold=0.55,previousState?:NarrativeNeuralSequenceMemoryState,options:NarrativeNeuralWindowPoolingOptions={}):NarrativeNeuralSequencePrediction{
    return this.predictAllForDocumentWithEvidencePooling(text,language,variant,threshold,previousState,options).predictions[task];
  }

  predictAllForDocument(text:string,language:string,variant:string|undefined,threshold=0.55,
    previousState?:NarrativeNeuralSequenceMemoryState):Readonly<{
      predictions:Readonly<Record<NarrativeNeuralTask,NarrativeNeuralSequencePrediction>>;
      memoryState?:NarrativeNeuralSequenceMemoryState;
      evidenceWindows?:number;
      aggregation?:"global-plus-window-max-v1";
    }>{
    const policy=this.#artifact.training.inferencePolicy;
    if(policy){
      const pooled=this.predictAllForDocumentWithEvidencePooling(text,language,variant,threshold,previousState,policy);
      return Object.freeze({predictions:pooled.predictions,...(pooled.memoryState?{memoryState:pooled.memoryState}:{}),
        evidenceWindows:pooled.evidenceWindows,aggregation:pooled.aggregation});
    }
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
    const policy=this.#artifact.training.inferencePolicy;
    if(policy)return this.predictForDocumentWithEvidencePooling(task,text,language,variant,threshold,previousState,policy);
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
    const predictedIndex=selectPredictionIndex(head.labels,probabilities,this.#artifact.training.positiveDecisionThresholds[task]??0.5);
    const best=alternatives.find(item=>item.label===head.labels[predictedIndex])!;
    return Object.freeze({task,label:best.label,confidence:best.probability,alternatives:Object.freeze(alternatives),
      modelVersion:NARRATIVE_NEURAL_SEQUENCE_VERSION,abstained:best.probability<threshold});
  }

  evaluate(examples:readonly NarrativeNeuralExample[],split:"calibration"|"test"="test",
    options:{readonly inferenceMode?:NarrativeNeuralInferenceMode;readonly windowChars?:number;readonly windowStride?:number;readonly maxWindows?:number}={}):Readonly<{
    examples:number;correct:number;accuracy:number;
    byTask:Readonly<Record<string,NarrativeNeuralSequenceTaskMetrics>>;
    byTaskLanguageVariant:Readonly<Record<string,NarrativeNeuralSequenceTaskMetrics>>;
    byLanguage:Readonly<Record<string,Metrics>>;byVariant:Readonly<Record<string,Metrics>>;
    byLanguageVariant:Readonly<Record<string,Metrics>>;
  }>{
    invariant(Array.isArray(examples)&&examples.length>0,"Holdout vacío.");
    validateExternalExamples(examples);
    const trainWorks=new Set(this.#artifact.trainingWorkHashes),ids=new Set<string>();
    for (const ex of examples) validate(ex, split === "calibration" ? "calibration" : "evaluation");
    const continuityContext=buildContinuityContexts(examples);
    const inferenceMode=options.inferenceMode??this.#artifact.training.inferencePolicy?.mode??"full-document";
    invariant(inferenceMode==="full-document"||inferenceMode==="global-plus-window-max-v1","Modo de evaluación desconocido.");
    const policy=this.#artifact.training.inferencePolicy;
    const windowChars=options.windowChars??policy?.windowChars;
    const windowStride=options.windowStride??policy?.windowStride;
    const maxWindows=options.maxWindows??policy?.maxWindows;
    const windowOptions:NarrativeNeuralWindowPoolingOptions={
      ...(windowChars===undefined?{}:{windowChars}),
      ...(windowStride===undefined?{}:{windowStride}),
      ...(maxWindows===undefined?{}:{maxWindows})
    };
    const predictionCache=new Map<string,Readonly<Record<NarrativeNeuralTask,NarrativeNeuralSequencePrediction>>>();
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
      const cacheKey=narrativeContextCacheKey(ex);
      let predictions=predictionCache.get(cacheKey);
      if(!predictions){
        if(inferenceMode==="global-plus-window-max-v1"){
          predictions=this.predictAllForDocumentWithEvidencePooling(memoryText,ex.language,ex.variant,0,undefined,windowOptions).predictions;
        }else{
          const memoryState=this.advanceMemory(memoryText,ex.language,ex.variant);
          predictions=Object.freeze(Object.fromEntries(NARRATIVE_NEURAL_SEQUENCE_TASKS.map(task=>
            [task,this.predictFromMemoryState(task,memoryState,0)])) as Record<NarrativeNeuralTask,NarrativeNeuralSequencePrediction>);
        }
        predictionCache.set(cacheKey,predictions);
      }
      const task=ex.task as NarrativeNeuralTask;
      const predicted=predictions[task]!.label;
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
