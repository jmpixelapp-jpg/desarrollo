/**
 * COMPRENSIÓN-30 — modelo neuronal propio para relaciones entre pares de eventos.
 *
 * Codifica por separado el evento origen y destino con un encoder compartido,
 * aprende una representación dirigida [origen, destino, destino-origen,
 * origen*destino] y optimiza cabezas softmax por tarea con BPTT-free SGD.
 * No colapsa las relaciones a una señal léxica de presencia.
 */
import { createHash } from "node:crypto";
import type {
  NarrativeNeuralRelationPairInput,
  NarrativeNeuralRelationTask
} from "./narrative-neural-relation-pair-adapter.js";
import {
  prepareNarrativeNeuralRelationExamples
} from "./narrative-neural-relation-pair-adapter.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";

export const NARRATIVE_NEURAL_RELATION_MODEL_VERSION = "0.2.1" as const;
export const NARRATIVE_NEURAL_RELATION_FEATURE_ENCODING = "locale-aware-ordered-event-ngrams-negation-position-v3" as const;
export const NARRATIVE_NEURAL_RELATION_TASKS: readonly NarrativeNeuralRelationTask[] =
  Object.freeze(["causal", "temporal", "coherence"]);

export interface NarrativeNeuralRelationModelConfig {
  readonly featureSize?: number;
  readonly hiddenSize?: number;
  readonly epochs?: number;
  readonly learningRate?: number;
  readonly seed?: number;
  readonly maximumClassWeight?: number;
}
export interface NarrativeNeuralRelationClassMetrics {
  readonly support: number;
  readonly predicted: number;
  readonly truePositive: number;
  readonly precision: number;
  readonly recall: number;
  readonly f1: number;
}
export interface NarrativeNeuralRelationTaskMetrics {
  readonly examples: number;
  readonly correct: number;
  readonly accuracy: number;
  readonly macroF1: number;
  readonly byLabel: Readonly<Record<string, NarrativeNeuralRelationClassMetrics>>;
}
export interface NarrativeNeuralRelationPrediction {
  readonly task: NarrativeNeuralRelationTask;
  readonly label: string;
  readonly confidence: number;
  readonly alternatives: readonly { readonly label: string; readonly probability: number }[];
  readonly abstained: boolean;
  readonly modelVersion: typeof NARRATIVE_NEURAL_RELATION_MODEL_VERSION;
}
interface RelationHead {
  readonly labels: string[];
  readonly weights: number[][];
  readonly bias: number[];
  readonly classWeights: Record<string, number>;
}
export interface NarrativeNeuralRelationArtifact {
  readonly format: "comprension30-directed-relation-model";
  readonly version: typeof NARRATIVE_NEURAL_RELATION_MODEL_VERSION;
  readonly featureEncoding: typeof NARRATIVE_NEURAL_RELATION_FEATURE_ENCODING;
  readonly featureSize: number;
  readonly hiddenSize: number;
  readonly seed: number;
  readonly inputWeights: number[][];
  readonly inputBias: number[];
  readonly heads: Readonly<Record<string, RelationHead>>;
  readonly languageVariants: readonly string[];
  readonly trainingWorkHashes: readonly string[];
  readonly trainingExamples: number;
  readonly trainingWorkCount: number;
  readonly epochs: number;
  readonly learningRate: number;
  readonly limitations: readonly string[];
}
type PairInputWithRights = NarrativeNeuralRelationPairInput;
function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}
function hash(value: string): number {
  let result = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    result ^= value.charCodeAt(i);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}
function makeRandom(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}
function matrix(rows: number, columns: number, random: () => number): number[][] {
  const scale = Math.sqrt(6 / (rows + columns));
  return Array.from({ length: rows }, () =>
    Array.from({ length: columns }, () => (random() * 2 - 1) * scale));
}
function softmax(logits: readonly number[]): number[] {
  const maximum = Math.max(...logits);
  const values = logits.map(value => Math.exp(Math.max(-40, Math.min(40, value - maximum))));
  const total = values.reduce((sum, value) => sum + value, 0) || 1;
  return values.map(value => value / total);
}
const segmenters = new Map<string, Intl.Segmenter>();
function words(text: string, locale: string): string[] {
  try {
    let segmenter = segmenters.get(locale);
    if (!segmenter) {
      segmenter = new Intl.Segmenter(locale, { granularity: "word" });
      segmenters.set(locale, segmenter);
    }
    return Array.from(segmenter.segment(text.normalize("NFKC").toLocaleLowerCase(locale)),
      item => item.segment).filter(item => item.trim().length > 0);
  } catch {
    // A malformed or unavailable locale must not disable Unicode fallback.
    // These are actual Unicode property escapes, not literal backslash-p text.
    return text.normalize("NFKC").toLocaleLowerCase("und").match(/[\p{L}\p{M}\p{N}]+|[^\s]/gu) ?? [];
  }
}
export function tokenizeNarrativeRelationTokens(text: string, locale = "und"): readonly string[] {
  invariant(typeof text === "string", "El texto narrativo debe ser una cadena.");
  invariant(typeof locale === "string" && locale.length > 0, "El locale narrativo es obligatorio.");
  return Object.freeze(words(text, locale));
}
function encodeEvent(text: string, locale: string, size: number, seed: number): number[] {
  const output = new Array<number>(size).fill(0);
  const tokens = words(text, locale);
  const add = (feature: string, weight: number) => {
    const value = hash(seed.toString(36) + ":" + feature);
    const index = value % size;
    output[index] = output[index]! + ((value & 1) === 0 ? weight : -weight);
  };

  // Keep lexical content and add local order. A bag of words loses
  // predicate/argument roles when the agent and patient exchange positions.
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]!;
    add("w:" + token, 1);
    const chars = Array.from("^" + token + "$");
    for (let width = 2; width <= 4; width += 1) {
      for (let offset = 0; offset + width <= chars.length; offset += 1) {
        add("c:" + chars.slice(offset, offset + width).join(""), 0.25);
      }
    }
    if (index + 1 < tokens.length) add("b:" + token + " " + tokens[index + 1]!, 0.8);
    if (index + 2 < tokens.length) add("t:" + token + " " + tokens[index + 1]! + " " + tokens[index + 2]!, 0.45);
    if (index < 3) add("p" + index + ":" + token, 0.3);
    if (index >= tokens.length - 3) add("s" + (tokens.length - 1 - index) + ":" + token, 0.3);
  }

  // Negation changes event polarity; preserve its presence and nearby scope.
  const negation = /^(?:no|not|never|neither|nunca|jamás|sin|ningún|ninguna|ninguno|pas|ne|plus|aucun|aucune|kein|keine|nicht|nie|non|mai|нет|не|никогда|没有|不|没|ไม่ได้|ไม่|아니|않|없|नहीं|मत|لا|لم|لن|ليس|ليست|இல்லை|அல்ல|không|chưa|tak|tidak|bukan|belum|não|nem|nada|לא|אין|ない|ません|ぬ)$/iu;
  for (let index = 0; index < tokens.length; index += 1) {
    if (!negation.test(tokens[index]!)) continue;
    add("negation:present", 1.25);
    if (tokens[index + 1]) add("negation:next:" + tokens[index + 1], 0.9);
    if (tokens[index + 2]) add("negation:scope:" + tokens[index + 2], 0.55);
  }

  const norm = Math.sqrt(output.reduce((sum, value) => sum + value * value, 0)) || 1;
  return output.map(value => value / norm);
}
function pairVector(
  source: string, target: string, locale: string, size: number, seed: number
): number[] {
  const left = encodeEvent(source, locale, size, seed);
  const right = encodeEvent(target, locale, size, seed);
  return [...left, ...right, ...right.map((value, index) => value - left[index]!),
    ...left.map((value, index) => value * right[index]!)];
}
function forward(input: readonly number[], weights: readonly number[][], bias: readonly number[]): number[] {
  return weights.map((row, index) =>
    Math.tanh(row.reduce((sum, value, column) => sum + value * input[column]!, bias[index]!)));
}
function workKey(pair: NarrativeNeuralRelationPairInput): string {
  return pair.provenance.workId;
}
function workHash(workId: string): string {
  // Cryptographic pseudonym: collision-resistant split isolation without storing raw work IDs.
  return createHash("sha256").update("comprension30-work-id\\0" + workId, "utf8").digest("hex");
}
function validateRights(pairs: readonly PairInputWithRights[]): void {
  invariant(!pairs.some(pair => pair.provenance.origin === "external-corpus"),
    "COMPRENSIÓN-30 bloquea el uso de corpus externos como datos de entrenamiento/evaluación según la política vigente.");
}

function validatePairs(
  pairs: readonly PairInputWithRights[],
  purpose: "training" | "calibration" | "evaluation"
): void {
  invariant(Array.isArray(pairs) && pairs.length > 0, "Se requiere un conjunto de pares no vacío.");
  const expectedSplit = purpose === "training" ? "train" : purpose === "calibration" ? "calibration" : "test";
  for (const pair of pairs) {
    const tags = TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[pair.language as keyof typeof TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE];
    invariant(Array.isArray(tags) && tags.includes(pair.variant),
      "El par idioma/variante no pertenece al catálogo exacto 30/97.");
    invariant(pair.provenance.purpose === purpose && pair.provenance.split === expectedSplit,
      "La finalidad y partición de los pares no coinciden con " + purpose + ".");
  }
  prepareNarrativeNeuralRelationExamples(pairs);
  validateRights(pairs);
}
function classWeights(pairs: readonly NarrativeNeuralRelationPairInput[], maximum: number): Record<string, Record<string, number>> {
  const result: Record<string, Record<string, number>> = {};
  for (const task of NARRATIVE_NEURAL_RELATION_TASKS) {
    const rows = pairs.filter(pair => pair.task === task);
    if (!rows.length) continue;
    const counts = new Map<string, number>();
    for (const row of rows) counts.set(row.relationLabel, (counts.get(row.relationLabel) ?? 0) + 1);
    const labels = [...counts.keys()];
    const raw = labels.map(label => Math.min(maximum, Math.sqrt(rows.length / (labels.length * counts.get(label)!))));
    const mean = raw.reduce((sum, value) => sum + value, 0) / raw.length;
    result[task] = Object.fromEntries(labels.map((label, index) => [label, raw[index]! / mean]));
  }
  return result;
}
function freeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value as Record<string, unknown>)) freeze(child);
  }
  return value;
}
function pairLocale(language: string, variant: string): string {
  return variant.includes("-") ? variant : language;
}
function taskMetrics(rows: readonly { expected: string; predicted: string }[]): NarrativeNeuralRelationTaskMetrics {
  const labels = [...new Set(rows.flatMap(row => [row.expected, row.predicted]))].sort();
  const byLabel: Record<string, NarrativeNeuralRelationClassMetrics> = {};
  for (const label of labels) {
    const support = rows.filter(row => row.expected === label).length;
    const predicted = rows.filter(row => row.predicted === label).length;
    const truePositive = rows.filter(row => row.expected === label && row.predicted === label).length;
    const precision = predicted ? truePositive / predicted : 0;
    const recall = support ? truePositive / support : 0;
    byLabel[label] = Object.freeze({
      support, predicted, truePositive, precision, recall,
      f1: precision + recall ? 2 * precision * recall / (precision + recall) : 0
    });
  }
  const correct = rows.filter(row => row.expected === row.predicted).length;
  return Object.freeze({
    examples: rows.length, correct, accuracy: rows.length ? correct / rows.length : 0,
    macroF1: labels.length ? labels.reduce((sum, label) => sum + byLabel[label]!.f1, 0) / labels.length : 0,
    byLabel: Object.freeze(byLabel)
  });
}

export class NarrativeNeuralRelationPairEngine {
  readonly #artifact: NarrativeNeuralRelationArtifact;
  private constructor(artifact: NarrativeNeuralRelationArtifact) { this.#artifact = freeze(artifact); }

  /**
   * Restore a trained relation model from an untrusted JSON artifact.
   * Validate every tensor and provenance field before it can reach inference.
   */
  static fromArtifact(input: unknown): NarrativeNeuralRelationPairEngine {
    invariant(input !== null && typeof input === "object" && !Array.isArray(input),
      "El artefacto relacional debe ser un objeto.");
    const artifact = input as NarrativeNeuralRelationArtifact;
    invariant(artifact.format === "comprension30-directed-relation-model" &&
      artifact.version === NARRATIVE_NEURAL_RELATION_MODEL_VERSION &&
      artifact.featureEncoding === NARRATIVE_NEURAL_RELATION_FEATURE_ENCODING,
      "Formato, versión o codificación del artefacto relacional no compatibles.");
    invariant(Number.isSafeInteger(artifact.featureSize) && artifact.featureSize >= 16 &&
      artifact.featureSize <= 512 && Number.isSafeInteger(artifact.hiddenSize) &&
      artifact.hiddenSize >= 8 && artifact.hiddenSize <= 256 &&
      Number.isSafeInteger(artifact.seed) && Number.isSafeInteger(artifact.epochs) &&
      artifact.epochs >= 1 && artifact.epochs <= 500 &&
      Number.isFinite(artifact.learningRate) && artifact.learningRate > 0 &&
      artifact.learningRate <= 1,
      "Dimensiones o hiperparámetros del artefacto relacional inválidos.");
    const finiteVector = (value: unknown, length: number): value is number[] =>
      Array.isArray(value) && value.length === length &&
      value.every(item => typeof item === "number" && Number.isFinite(item));
    const finiteMatrix = (value: unknown, rows: number, columns: number): value is number[][] =>
      Array.isArray(value) && value.length === rows &&
      value.every(row => finiteVector(row, columns));
    invariant(finiteMatrix(artifact.inputWeights, artifact.hiddenSize, artifact.featureSize * 4) &&
      finiteVector(artifact.inputBias, artifact.hiddenSize),
      "Los tensores compartidos del artefacto relacional tienen dimensiones inválidas.");
    invariant(artifact.heads !== null && typeof artifact.heads === "object" &&
      !Array.isArray(artifact.heads) && Object.keys(artifact.heads).length > 0,
      "El artefacto relacional no contiene cabezas entrenadas.");
    for (const [task, head] of Object.entries(artifact.heads)) {
      invariant(NARRATIVE_NEURAL_RELATION_TASKS.includes(task as NarrativeNeuralRelationTask) &&
        head !== null && typeof head === "object" && Array.isArray(head.labels) &&
        head.labels.length >= 2 && new Set(head.labels).size === head.labels.length &&
        head.labels.every(label => typeof label === "string" && /^[a-z][a-z0-9-]{0,63}$/u.test(label)),
        "Cabeza relacional o etiquetas inválidas: " + task + ".");
      invariant(finiteMatrix(head.weights, head.labels.length, artifact.hiddenSize) &&
        finiteVector(head.bias, head.labels.length) &&
        head.classWeights !== null && typeof head.classWeights === "object" &&
        head.labels.every(label => Number.isFinite(head.classWeights[label]) && head.classWeights[label]! > 0),
        "Pesos de la cabeza relacional inválidos: " + task + ".");
    }
    invariant(Array.isArray(artifact.languageVariants) && artifact.languageVariants.length > 0 &&
      new Set(artifact.languageVariants).size === artifact.languageVariants.length &&
      artifact.languageVariants.every(key => {
        const separator = key.indexOf("/");
        if (separator <= 0 || separator === key.length - 1) return false;
        const language = key.slice(0, separator);
        const variant = key.slice(separator + 1);
        const tags = TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[language as keyof typeof TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE];
        return Array.isArray(tags) && tags.includes(variant);
      }),
      "Cobertura idioma/variante del artefacto relacional inválida.");
    invariant(Array.isArray(artifact.trainingWorkHashes) &&
      artifact.trainingWorkHashes.length > 0 &&
      artifact.trainingWorkHashes.every(value => typeof value === "string" && /^[a-f0-9]{64}$/u.test(value)) &&
      new Set(artifact.trainingWorkHashes).size === artifact.trainingWorkHashes.length &&
      artifact.trainingWorkCount === artifact.trainingWorkHashes.length &&
      Number.isSafeInteger(artifact.trainingExamples) && artifact.trainingExamples >= artifact.trainingWorkCount &&
      Array.isArray(artifact.limitations) && artifact.limitations.every(value => typeof value === "string"),
      "La procedencia o las limitaciones del artefacto relacional son inválidas.");
    return new NarrativeNeuralRelationPairEngine(JSON.parse(JSON.stringify(artifact)) as NarrativeNeuralRelationArtifact);
  }

  static train(
    input: readonly PairInputWithRights[],
    config: NarrativeNeuralRelationModelConfig = {}
  ): NarrativeNeuralRelationPairEngine {
    validatePairs(input, "training");
    const featureSize = config.featureSize ?? 64;
    const hiddenSize = config.hiddenSize ?? 48;
    const epochs = config.epochs ?? 24;
    const learningRate = config.learningRate ?? 0.025;
    const seed = config.seed ?? 3042026;
    const maximumClassWeight = config.maximumClassWeight ?? 4;
    invariant(Number.isSafeInteger(featureSize) && featureSize >= 16 && featureSize <= 512 &&
      Number.isSafeInteger(hiddenSize) && hiddenSize >= 8 && hiddenSize <= 256 &&
      Number.isSafeInteger(epochs) && epochs >= 1 && epochs <= 500 &&
      Number.isFinite(learningRate) && learningRate > 0 && learningRate <= 1 &&
      Number.isSafeInteger(seed) && Number.isFinite(maximumClassWeight) &&
      maximumClassWeight >= 1 && maximumClassWeight <= 16,
      "Configuración del modelo de relaciones fuera de rango.");
    const labelsByTask: Record<string, string[]> = {};
    for (const task of NARRATIVE_NEURAL_RELATION_TASKS) {
      const labels = [...new Set(input.filter(pair => pair.task === task).map(pair => pair.relationLabel))].sort();
      if (labels.length) {
        invariant(labels.length >= 2, "Cada tarea entrenada requiere al menos dos relaciones distintas: " + task);
        labelsByTask[task] = labels;
      }
    }
    invariant(Object.keys(labelsByTask).length > 0, "No hay tareas de relación entrenables.");
    const weightsByTask = classWeights(input, maximumClassWeight);
    const random = makeRandom(seed);
    const inputWeights = matrix(hiddenSize, featureSize * 4, random);
    const inputBias = new Array<number>(hiddenSize).fill(0);
    const heads: Record<string, RelationHead> = {};
    for (const [task, labels] of Object.entries(labelsByTask)) {
      heads[task] = {
        labels,
        weights: matrix(labels.length, hiddenSize, random),
        bias: new Array<number>(labels.length).fill(0),
        classWeights: weightsByTask[task]!
      };
    }
    const prepared = input.map(pair => ({
      pair,
      features: pairVector(pair.sourceEventText, pair.targetEventText,
        pairLocale(pair.language, pair.variant), featureSize, seed)
    }));
    for (let epoch = 0; epoch < epochs; epoch += 1) {
      const order = Array.from({ length: prepared.length }, (_, index) => index);
      for (let index = order.length - 1; index > 0; index -= 1) {
        const swap = Math.floor(random() * (index + 1));
        [order[index], order[swap]] = [order[swap]!, order[index]!];
      }
      for (const rowIndex of order) {
        const row = prepared[rowIndex]!;
        const head = heads[row.pair.task]!;
        const hidden = forward(row.features, inputWeights, inputBias);
        const logits = head.weights.map((values, index) =>
          values.reduce((sum, value, column) => sum + value * hidden[column]!, head.bias[index]!));
        const probabilities = softmax(logits);
        const targetIndex = head.labels.indexOf(row.pair.relationLabel);
        const weight = head.classWeights[row.pair.relationLabel] ?? 1;
        const outputDelta = probabilities.map((value, index) =>
          (value - (index === targetIndex ? 1 : 0)) * weight);
        const hiddenDelta = new Array<number>(hiddenSize).fill(0);
        for (let labelIndex = 0; labelIndex < head.labels.length; labelIndex += 1) {
          for (let column = 0; column < hiddenSize; column += 1) {
            hiddenDelta[column] = hiddenDelta[column]! + head.weights[labelIndex]![column]! * outputDelta[labelIndex]!;
            head.weights[labelIndex]![column] = head.weights[labelIndex]![column]! - learningRate * outputDelta[labelIndex]! * hidden[column]!;
          }
          head.bias[labelIndex] = head.bias[labelIndex]! - learningRate * outputDelta[labelIndex]!;
        }
        for (let column = 0; column < hiddenSize; column += 1) {
          const delta = hiddenDelta[column]! * (1 - hidden[column]! * hidden[column]!);
          for (let feature = 0; feature < row.features.length; feature += 1) {
            inputWeights[column]![feature] = inputWeights[column]![feature]! - learningRate * delta * row.features[feature]!;
          }
          inputBias[column] = inputBias[column]! - learningRate * delta;
        }
      }
    }
    const languageVariants = [...new Set(input.map(pair => pair.language + "/" + pair.variant))].sort();
    const artifact: NarrativeNeuralRelationArtifact = {
      format: "comprension30-directed-relation-model",
      version: NARRATIVE_NEURAL_RELATION_MODEL_VERSION,
      featureEncoding: NARRATIVE_NEURAL_RELATION_FEATURE_ENCODING,
      featureSize, hiddenSize, seed, inputWeights, inputBias, heads,
      languageVariants,
      trainingWorkHashes: [...new Set(input.map(workKey))].map(workHash).sort(),
      trainingExamples: input.length,
      trainingWorkCount: new Set(input.map(workKey)).size,
      epochs, learningRate,
      limitations: [
        "El modelo aprende relaciones explícitas entre pares anotados; no sustituye la interpretación de una narración completa.",
        "La competencia solo se acredita para pares idioma/variante con evaluación independiente suficiente.",
        "El entrenamiento con etiquetas débiles no constituye validación gold humana."
      ]
    };
    return new NarrativeNeuralRelationPairEngine(artifact);
  }

  predict(
    task: NarrativeNeuralRelationTask,
    sourceEventText: string,
    targetEventText: string,
    language: string,
    variant: string
  ): NarrativeNeuralRelationPrediction {
    invariant(NARRATIVE_NEURAL_RELATION_TASKS.includes(task) &&
      typeof sourceEventText === "string" && sourceEventText.trim().length > 0 &&
      typeof targetEventText === "string" && targetEventText.trim().length > 0 &&
      sourceEventText !== targetEventText && typeof language === "string" && language.length > 0 &&
      typeof variant === "string" && variant.length > 0,
      "Entrada de inferencia relacional inválida.");
    const head = this.#artifact.heads[task];
    if (!head || !this.#artifact.languageVariants.includes(language + "/" + variant)) {
      return Object.freeze({
        task, label: "", confidence: 0, alternatives: Object.freeze([]),
        abstained: true, modelVersion: NARRATIVE_NEURAL_RELATION_MODEL_VERSION
      });
    }
    const features = pairVector(sourceEventText, targetEventText,
      pairLocale(language, variant), this.#artifact.featureSize, this.#artifact.seed);
    const hidden = forward(features, this.#artifact.inputWeights, this.#artifact.inputBias);
    const logits = head.weights.map((values, index) =>
      values.reduce((sum, value, column) => sum + value * hidden[column]!, head.bias[index]!));
    const probabilities = softmax(logits);
    const alternatives = head.labels.map((label, index) => ({
      label, probability: probabilities[index]!
    })).sort((left, right) => right.probability - left.probability || left.label.localeCompare(right.label));
    return Object.freeze({
      task, label: alternatives[0]!.label, confidence: alternatives[0]!.probability,
      alternatives: Object.freeze(alternatives), abstained: false,
      modelVersion: NARRATIVE_NEURAL_RELATION_MODEL_VERSION
    });
  }

  evaluate(
    input: readonly PairInputWithRights[],
    purpose: "calibration" | "evaluation"
  ): Readonly<Record<string, NarrativeNeuralRelationTaskMetrics>> {
    validatePairs(input, purpose);
    const trainingWorkHashes = new Set(this.#artifact.trainingWorkHashes);
    const results: Record<string, { expected: string; predicted: string }[]> = {};
    for (const pair of input) {
      invariant(!this.#artifact.languageVariants.includes(pair.language + "/" + pair.variant) ||
        this.#artifact.heads[pair.task] !== undefined,
        "El checkpoint carece de cabeza para la tarea evaluada.");
      invariant(!trainingWorkHashes.has(workHash(pair.provenance.workId)),
        "Fuga de obra: una narración de evaluación ya apareció en entrenamiento.");
      const prediction = this.predict(pair.task, pair.sourceEventText, pair.targetEventText, pair.language, pair.variant);
      invariant(!prediction.abstained, "El modelo debe abstenerse ante un par idioma/variante no entrenado.");
      (results[pair.task] ??= []).push({ expected: pair.relationLabel, predicted: prediction.label });
    }
    return Object.freeze(Object.fromEntries(Object.entries(results).map(([task, rows]) =>
      [task, taskMetrics(rows)])));
  }

  evaluateByLanguageVariant(
    input: readonly PairInputWithRights[],
    purpose: "calibration" | "evaluation"
  ): Readonly<Record<string, Readonly<Record<string, NarrativeNeuralRelationTaskMetrics>>>> {
    validatePairs(input, purpose);
    const groups = new Map<string, PairInputWithRights[]>();
    for (const pair of input) {
      const key = pair.language + "/" + pair.variant;
      const rows = groups.get(key) ?? [];
      rows.push(pair);
      groups.set(key, rows);
    }
    return Object.freeze(Object.fromEntries([...groups.entries()].sort(([left], [right]) =>
      left.localeCompare(right)).map(([key, rows]) => [key, this.evaluate(rows, purpose)])));
  }

  exportArtifact(): NarrativeNeuralRelationArtifact {
    return JSON.parse(JSON.stringify(this.#artifact)) as NarrativeNeuralRelationArtifact;
  }
}
