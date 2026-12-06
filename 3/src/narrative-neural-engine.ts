/**
 * COMPRENSIÓN-30 — motor neuronal narrativo original (prototipo entrenable).
 *
 * Implementación propia en TypeScript/JavaScript puro: codificador Unicode por
 * n-gramas + red densa tanh + cabezas softmax independientes por tarea.
 * No carga modelos, pesos, código ni servicios de terceros.
 *
 * El modelo clasifica unidades de evidencia anotadas; no sustituye todavía la
 * extracción de eventos ni demuestra comprensión integral de una obra.
 */
export const NARRATIVE_NEURAL_ENGINE_VERSION = "0.2.0" as const;
export const NARRATIVE_NEURAL_ARCHITECTURE = "unicode-positioned-sequence-mlp-multitask-v2" as const;

import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";
import type { CorpusLanguage } from "./multilingual-corpus-readiness.js";

export type NarrativeNeuralTask =
  | "character"
  | "memory"
  | "event"
  | "dialogue"
  | "reference"
  | "temporal"
  | "causal"
  | "coherence";

export type NarrativeDataOrigin = "external-corpus" | "project-original" | "synthetic-test";

export interface NarrativeNeuralProvenance {
  readonly origin: NarrativeDataOrigin;
  readonly sourceId: string;
  /** Stable work-level identity used to keep chapters/segments in one split. */
  readonly workId: string;
  readonly release: string;
  readonly licenseId: string;
  readonly rightsVerified: boolean;
  readonly rightsEvidenceUrl?: string;
  readonly jurisdiction?: string;
  readonly purpose: "training" | "calibration" | "evaluation";
  readonly split: "train" | "calibration" | "test";
}

export interface NarrativeNeuralExample {
  readonly id: string;
  readonly task: NarrativeNeuralTask;
  readonly text: string;
  readonly label: string;
  readonly language: string;
  readonly variant: string;
  readonly provenance: NarrativeNeuralProvenance;
}

export interface NarrativeNeuralConfig {
  readonly inputSize?: number;
  readonly hiddenSize?: number;
  readonly epochs?: number;
  readonly learningRate?: number;
  readonly seed?: number;
}

export interface NarrativeNeuralPrediction {
  readonly task: NarrativeNeuralTask;
  readonly label: string;
  readonly confidence: number;
  readonly alternatives: readonly { readonly label: string; readonly probability: number }[];
  readonly modelVersion: typeof NARRATIVE_NEURAL_ENGINE_VERSION;
  readonly abstained: boolean;
}

export interface NarrativeNeuralTrainingReport {
  readonly architecture: typeof NARRATIVE_NEURAL_ARCHITECTURE;
  readonly modelVersion: typeof NARRATIVE_NEURAL_ENGINE_VERSION;
  readonly examplesSeen: number;
  readonly taskCounts: Readonly<Record<string, number>>;
  readonly labelCounts: Readonly<Record<string, number>>;
  readonly epochs: number;
  readonly finalTrainingLoss: number;
  readonly trainingAccuracy: number;
  readonly trainingAccuracyByTask: Readonly<Record<string, { readonly examples: number; readonly correct: number; readonly accuracy: number }>>;
  readonly languages: readonly string[];
  readonly variants: readonly string[];
  readonly provenanceCounts: Readonly<Record<NarrativeDataOrigin, number>>;
  readonly limitations: readonly string[];
}

interface Head {
  readonly labels: string[];
  readonly outputWeights: number[][];
  readonly outputBias: number[];
}

export interface NarrativeNeuralModelArtifact {
  readonly format: "comprension30-neural-model";
  readonly version: typeof NARRATIVE_NEURAL_ENGINE_VERSION;
  readonly architecture: typeof NARRATIVE_NEURAL_ARCHITECTURE;
  readonly inputSize: number;
  readonly hiddenSize: number;
  readonly encoderSeed: number;
  readonly trainingWorkHashes: readonly string[];
  readonly encoderWeights: number[][];
  readonly encoderBias: number[];
  readonly heads: Readonly<Record<string, Head>>;
  readonly training: NarrativeNeuralTrainingReport;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}
function stableHash(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
function randomGenerator(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}
function validateExample(example: NarrativeNeuralExample): void {
  invariant(example && typeof example === "object", "Cada ejemplo debe ser un objeto.");
  for (const [value, name] of [[example.id, "id"], [example.text, "text"],
    [example.label, "label"], [example.language, "language"], [example.variant, "variant"],
    [example.provenance?.sourceId, "sourceId"], [example.provenance?.workId, "workId"],
    [example.provenance?.release, "release"], [example.provenance?.licenseId, "licenseId"]] as const) {
    invariant(typeof value === "string" && value.trim().length > 0 && value === value.trim(),
      name + " debe ser una cadena canónica no vacía.");
  }
  invariant(example.text.length <= 16_384, "La unidad supera el límite de 16.384 unidades UTF-16.");
  invariant(["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"].includes(example.task),
    "Tarea neuronal no admitida.");
  invariant(["external-corpus", "project-original", "synthetic-test"].includes(example.provenance.origin),
    "Origen de datos no admitido.");
  const language = example.language as CorpusLanguage;
  const targetVariants = TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[language];
  invariant(Array.isArray(targetVariants), "Idioma fuera de los 30 idiomas objetivo: " + example.language);
  invariant(targetVariants.includes(example.variant),
    "Variante fuera del catálogo objetivo de 97 etiquetas: " + example.variant);
  invariant(["train", "calibration", "test"].includes(example.provenance.split), "Partición no admitida.");
  invariant(example.provenance.purpose === "training" || example.provenance.purpose === "calibration" ||
    example.provenance.purpose === "evaluation", "Finalidad de datos no admitida.");
  if (example.provenance.origin === "external-corpus") {
    invariant(example.provenance.rightsVerified && example.provenance.licenseId !== "unknown" &&
      typeof example.provenance.rightsEvidenceUrl === "string" &&
      /^https:\/\//u.test(example.provenance.rightsEvidenceUrl),
      "Corpus externo bloqueado: derechos, licencia y evidencia HTTPS deben estar verificados.");
  }
  if (example.provenance.origin === "synthetic-test") {
    invariant(example.provenance.split !== "train" || example.provenance.purpose === "training",
      "Los ejemplos sintéticos deben conservar su finalidad declarada.");
  }
}

/** Codificación determinista, independiente del idioma y basada en puntos Unicode. */
export function encodeNarrativeSequence(text: string, size: number, seed: number): number[] {
  invariant(typeof text === "string" && text.length <= 16_384,
    "El texto del codificador no puede superar 16.384 unidades UTF-16.");
  invariant(Number.isSafeInteger(size) && size >= 64 && size <= 4096,
    "El tamaño del vector secuencial está fuera de rango.");
  invariant(Number.isSafeInteger(seed), "La semilla del codificador debe ser entera.");
  const vector = new Array<number>(size).fill(0);
  const normalized = text.normalize("NFKC").toLocaleLowerCase("und");
  const rawTokens = normalized.match(/[\p{L}\p{M}\p{N}]+|[.!?;:…—–\n\r]/gu) ?? [];
  const words = rawTokens.filter(token => /^[\p{L}\p{M}\p{N}]+$/u.test(token));
  const add = (feature: string, weight: number) => {
    const hash = stableHash(seed.toString(36) + ":" + feature);
    const index = hash % size;
    vector[index] = (vector[index] ?? 0) + ((hash & 1) === 0 ? weight : -weight);
  };
  for (let i = 0; i < words.length; i += 1) {
    const token = words[i]!;
    add("w:" + token, 1.35);
    const points = Array.from("^" + token + "$");
    for (let n = 2; n <= 4; n += 1) {
      for (let j = 0; j + n <= points.length; j += 1) {
        add("c:" + points.slice(j, j + n).join(""), 0.45);
      }
    }
    const bucket = Math.min(7, Math.floor((i / Math.max(1, words.length)) * 8));
    add("position:" + bucket + ":" + token, 0.42);
    if (i > 0) add("ordered-bigram:" + words[i - 1] + ">" + token, 0.8);
    if (i > 1) add("ordered-trigram:" + words[i - 2] + ">" + words[i - 1] + ">" + token, 0.38);
    for (const distance of [-2, -1, 1, 2]) {
      const context = words[i + distance];
      if (context !== undefined) add("context:" + distance + ":" + token + ">" + context, 0.24);
    }
  }
  let wordOffset = 0;
  for (const token of rawTokens) {
    if (/^[.!?;:…—–\n\r]$/u.test(token)) {
      const boundary = token === "\n" || token === "\r" ? "paragraph" : "clause:" + token;
      add("boundary:" + boundary + ":" + Math.min(7,
        Math.floor((wordOffset / Math.max(1, words.length)) * 8)), 0.3);
    } else {
      wordOffset += 1;
    }
  }
  if (words.length > 0) {
    add("document-first:" + words[0], 0.55);
    add("document-last:" + words[words.length - 1], 0.55);
  }
  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1;
  return vector.map(value => value / norm);
}
function softmax(logits: readonly number[]): number[] {
  const max = Math.max(...logits);
  const exps = logits.map(value => Math.exp(Math.max(-40, Math.min(40, value - max))));
  const sum = exps.reduce((a, b) => a + b, 0) || 1;
  return exps.map(value => value / sum);
}
function forward(x: readonly number[], weights: readonly number[][], bias: readonly number[]): number[] {
  return weights.map((row, index) => Math.tanh(row.reduce((sum, value, i) => sum + value * (x[i] ?? 0), bias[index] ?? 0)));
}
function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child);
  }
  return value;
}

export class NarrativeNeuralEngine {
  readonly #artifact: NarrativeNeuralModelArtifact;
  private constructor(artifact: NarrativeNeuralModelArtifact) { this.#artifact = deepFreeze(artifact); }

  /** Rehydrates a project-owned checkpoint after strict shape and finite-value checks. */
  static fromArtifact(artifact: NarrativeNeuralModelArtifact): NarrativeNeuralEngine {
    invariant(artifact && artifact.format === "comprension30-neural-model" &&
      artifact.version === NARRATIVE_NEURAL_ENGINE_VERSION &&
      artifact.architecture === NARRATIVE_NEURAL_ARCHITECTURE,
      "El checkpoint no pertenece a esta arquitectura/version.");
    invariant(Number.isSafeInteger(artifact.inputSize) && artifact.inputSize >= 64 && artifact.inputSize <= 4096 &&
      Number.isSafeInteger(artifact.hiddenSize) && artifact.hiddenSize >= 8 && artifact.hiddenSize <= 512,
      "Dimensiones del checkpoint fuera de rango.");
    invariant(Number.isSafeInteger(artifact.encoderSeed), "Semilla del checkpoint inválida.");
    invariant(Array.isArray(artifact.trainingWorkHashes) &&
      artifact.trainingWorkHashes.every(hash => typeof hash === "string" && /^[0-9a-f]{8}$/u.test(hash)) &&
      new Set(artifact.trainingWorkHashes).size === artifact.trainingWorkHashes.length,
      "Hashes de obras de entrenamiento inválidos.");
    invariant(Array.isArray(artifact.encoderWeights) && artifact.encoderWeights.length === artifact.hiddenSize &&
      artifact.encoderWeights.every(row => Array.isArray(row) && row.length === artifact.inputSize &&
        row.every(Number.isFinite)), "Pesos del codificador inválidos.");
    invariant(Array.isArray(artifact.encoderBias) && artifact.encoderBias.length === artifact.hiddenSize &&
      artifact.encoderBias.every(Number.isFinite), "Sesgos del codificador inválidos.");
    invariant(artifact.heads && typeof artifact.heads === "object" &&
      Object.keys(artifact.heads).length > 0, "El checkpoint no contiene cabezas de tarea.");
    for (const [task, head] of Object.entries(artifact.heads)) {
      invariant(["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"].includes(task),
        "Cabeza de tarea no reconocida.");
      invariant(Array.isArray(head.labels) && head.labels.length >= 2 &&
        head.labels.every(label => typeof label === "string" && label.trim() === label && label.length > 0) &&
        new Set(head.labels).size === head.labels.length, "Etiquetas del checkpoint inválidas.");
      invariant(Array.isArray(head.outputWeights) && head.outputWeights.length === head.labels.length &&
        head.outputWeights.every(row => Array.isArray(row) && row.length === artifact.hiddenSize &&
          row.every(Number.isFinite)), "Pesos de salida inválidos.");
      invariant(Array.isArray(head.outputBias) && head.outputBias.length === head.labels.length &&
        head.outputBias.every(Number.isFinite), "Sesgos de salida inválidos.");
    }
    invariant(artifact.training && artifact.training.architecture === NARRATIVE_NEURAL_ARCHITECTURE &&
      Number.isSafeInteger(artifact.training.examplesSeen) && artifact.training.examplesSeen >= 2,
      "Metadatos de entrenamiento inválidos.");
    const copy = JSON.parse(JSON.stringify(artifact)) as NarrativeNeuralModelArtifact;
    return new NarrativeNeuralEngine(copy);
  }

  static train(examples: readonly NarrativeNeuralExample[], config: NarrativeNeuralConfig = {}): NarrativeNeuralEngine {
    invariant(Array.isArray(examples) && examples.length >= 2 && examples.length <= 25_000,
      "Se requieren entre 2 y 25.000 ejemplos de entrenamiento para esta versión del prototipo.");
    const inputSize = config.inputSize ?? 384;
    const hiddenSize = config.hiddenSize ?? 64;
    const epochs = config.epochs ?? 24;
    const learningRate = config.learningRate ?? 0.035;
    const seed = config.seed ?? 30_120_026;
    invariant(Number.isSafeInteger(inputSize) && inputSize >= 64 && inputSize <= 4096, "inputSize fuera de rango.");
    invariant(Number.isSafeInteger(hiddenSize) && hiddenSize >= 8 && hiddenSize <= 512, "hiddenSize fuera de rango.");
    invariant(Number.isSafeInteger(epochs) && epochs >= 1 && epochs <= 500, "epochs fuera de rango.");
    invariant(Number.isFinite(learningRate) && learningRate > 0 && learningRate <= 1, "learningRate fuera de rango.");
    invariant(examples.length * inputSize * hiddenSize * epochs <= 1_500_000_000,
      "Se superó el presupuesto computacional del entrenamiento; reduzca ejemplos, dimensiones o épocas.");
    const ids = new Set<string>();
    const trainingWorkHashes = [...new Set(examples.map(example => stableHash(example.provenance.workId).toString(16).padStart(8, "0")))].sort();
    for (const example of examples) {
      validateExample(example);
      invariant(example.provenance.split === "train" && example.provenance.purpose === "training",
        "train() solo admite ejemplos marcados train/training.");
      invariant(!ids.has(example.id), "ID de ejemplo duplicado: " + example.id);
      ids.add(example.id);
    }
    const taskLabels = new Map<string, Set<string>>();
    for (const example of examples) {
      const labels = taskLabels.get(example.task) ?? new Set<string>();
      labels.add(example.label); taskLabels.set(example.task, labels);
    }
    for (const [task, labels] of taskLabels) invariant(labels.size >= 2,
      "La tarea " + task + " requiere al menos dos clases para aprender.");
    const rng = randomGenerator(seed);
    const encoderWeights = Array.from({ length: hiddenSize }, () =>
      Array.from({ length: inputSize }, () => (rng() * 2 - 1) * Math.sqrt(2 / inputSize)));
    const encoderBias = new Array<number>(hiddenSize).fill(0);
    const heads: Record<string, Head> = {};
    for (const [task, labelSet] of taskLabels) {
      const labels = [...labelSet].sort();
      heads[task] = { labels,
        outputWeights: labels.map(() => Array.from({ length: hiddenSize }, () => (rng() * 2 - 1) * 0.04)),
        outputBias: new Array<number>(labels.length).fill(0) };
    }
    const vectors = examples.map(example => encodeNarrativeSequence(example.text, inputSize, seed));
    let finalLoss = 0;
    for (let epoch = 0; epoch < epochs; epoch += 1) {
      let loss = 0;
      const order = examples.map((_, index) => index);
      // Fisher-Yates reproducible; avoids dependence on host locale or Math.random.
      for (let i = order.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j]!, order[i]!];
      }
      for (const sampleIndex of order) {
        const example = examples[sampleIndex]!;
        const head = heads[example.task]!;
        const hidden = forward(vectors[sampleIndex]!, encoderWeights, encoderBias);
        const logits = head.outputWeights.map((row, index) =>
          row.reduce((sum, value, i) => sum + value * hidden[i]!, head.outputBias[index]!));
        const probabilities = softmax(logits);
        const target = head.labels.indexOf(example.label);
        loss -= Math.log(Math.max(probabilities[target]!, 1e-12));
        const outputDelta = probabilities.map((value, index) => value - (index === target ? 1 : 0));
        const hiddenDelta = new Array<number>(hiddenSize).fill(0);
        for (let out = 0; out < head.labels.length; out += 1) {
          for (let h = 0; h < hiddenSize; h += 1) {
            hiddenDelta[h] = hiddenDelta[h]! + outputDelta[out]! * head.outputWeights[out]![h]!;
            head.outputWeights[out]![h] = head.outputWeights[out]![h]! - learningRate * outputDelta[out]! * hidden[h]!;
          }
          head.outputBias[out] = head.outputBias[out]! - learningRate * outputDelta[out]!;
        }
        for (let h = 0; h < hiddenSize; h += 1) {
          const delta = hiddenDelta[h]! * (1 - hidden[h]! * hidden[h]!);
          for (let i = 0; i < inputSize; i += 1) encoderWeights[h]![i] = encoderWeights[h]![i]! - learningRate * delta * vectors[sampleIndex]![i]!;
          encoderBias[h] = encoderBias[h]! - learningRate * delta;
        }
      }
      finalLoss = loss / examples.length;
    }
    let correct = 0;
    const taskAccuracy: Record<string, { examples: number; correct: number; accuracy: number }> = {};
    for (let i = 0; i < examples.length; i += 1) {
      const example = examples[i]!;
      const head = heads[example.task]!;
      const hidden = forward(vectors[i]!, encoderWeights, encoderBias);
      const probabilities = softmax(head.outputWeights.map((row, index) =>
        row.reduce((sum, value, h) => sum + value * hidden[h]!, head.outputBias[index]!)));
      const matched = head.labels[probabilities.indexOf(Math.max(...probabilities))] === example.label;
      if (matched) correct += 1;
      const stats = taskAccuracy[example.task] ?? { examples: 0, correct: 0, accuracy: 0 };
      stats.examples += 1;
      if (matched) stats.correct += 1;
      stats.accuracy = stats.correct / stats.examples;
      taskAccuracy[example.task] = stats;
    }
    const taskCounts: Record<string, number> = {};
    const labelCounts: Record<string, number> = {};
    const provenanceCounts: Record<NarrativeDataOrigin, number> = {
      "external-corpus": 0, "project-original": 0, "synthetic-test": 0
    };
    for (const example of examples) {
      taskCounts[example.task] = (taskCounts[example.task] ?? 0) + 1;
      const key = example.task + ":" + example.label;
      labelCounts[key] = (labelCounts[key] ?? 0) + 1;
      switch (example.provenance.origin) {
        case "external-corpus": provenanceCounts["external-corpus"] += 1; break;
        case "project-original": provenanceCounts["project-original"] += 1; break;
        case "synthetic-test": provenanceCounts["synthetic-test"] += 1; break;
      }
    }
    const report: NarrativeNeuralTrainingReport = {
      architecture: NARRATIVE_NEURAL_ARCHITECTURE, modelVersion: NARRATIVE_NEURAL_ENGINE_VERSION,
      examplesSeen: examples.length, taskCounts, labelCounts, epochs, finalTrainingLoss: finalLoss,
      trainingAccuracy: correct / examples.length,
      trainingAccuracyByTask: taskAccuracy,
      languages: [...new Set(examples.map(item => item.language))].sort(),
      variants: [...new Set(examples.map(item => item.variant))].sort(),
      provenanceCounts,
      limitations: [
        "La exactitud informada es sobre entrenamiento; no es una métrica de generalización.",
        "El clasificador aprende etiquetas de unidades de evidencia, no extrae por sí solo eventos ni entidades desde una obra.",
        "El codificador incorpora orden local y posiciones relativas, pero todavía no mantiene memoria recurrente entre capítulos ni realiza razonamiento causal composicional.",
        "La cobertura de idiomas y variantes equivale únicamente a los ejemplos realmente presentes.",
        "Se requiere evaluación holdout independiente por idioma, variante y tarea antes de cualquier aceptación."
      ]
    };
    return new NarrativeNeuralEngine({ format: "comprension30-neural-model", version: NARRATIVE_NEURAL_ENGINE_VERSION,
      architecture: NARRATIVE_NEURAL_ARCHITECTURE, inputSize, hiddenSize, encoderSeed: seed,
      trainingWorkHashes, encoderWeights, encoderBias, heads, training: report });
  }

  /** True only for a base language represented in the actual training partition. */
  supportsLanguage(language: string): boolean {
    return this.#artifact.training.languages.includes(language);
  }

  /** True only for an exact variant tag represented in the actual training partition. */
  supportsVariant(variantTag: string): boolean {
    return this.#artifact.training.variants.includes(variantTag);
  }

  /** Language- and variant-aware inference abstains on unknown or unseen tags. */
  predictForDocument(task: NarrativeNeuralTask, text: string, language: string,
    variantTag: string | undefined, threshold = 0.55): NarrativeNeuralPrediction {
    if (!this.supportsLanguage(language) || !variantTag || !this.supportsVariant(variantTag)) {
      invariant(typeof text === "string" && text.trim().length > 0 && text.length <= 16_384,
        "El texto de inferencia debe ser no vacío y no superar 16.384 unidades UTF-16.");
      invariant(Number.isFinite(threshold) && threshold >= 0 && threshold <= 1, "threshold fuera de rango.");
      invariant(this.#artifact.heads[task], "El modelo no tiene una cabeza entrenada para la tarea " + task + ".");
      return deepFreeze({
        task, label: "", confidence: 0, alternatives: [],
        modelVersion: NARRATIVE_NEURAL_ENGINE_VERSION, abstained: true
      });
    }
    return this.predict(task, text, threshold);
  }

  predict(task: NarrativeNeuralTask, text: string, threshold = 0.55): NarrativeNeuralPrediction {
    invariant(typeof text === "string" && text.trim().length > 0 && text.length <= 16_384,
      "El texto de inferencia debe ser no vacío y no superar 16.384 unidades UTF-16.");
    invariant(Number.isFinite(threshold) && threshold >= 0 && threshold <= 1, "threshold fuera de rango.");
    const head = this.#artifact.heads[task];
    invariant(head, "El modelo no tiene una cabeza entrenada para la tarea " + task + ".");
    const vector = encodeNarrativeSequence(text, this.#artifact.inputSize, this.#artifact.encoderSeed);
    const hidden = forward(vector, this.#artifact.encoderWeights, this.#artifact.encoderBias);
    const probabilities = softmax(head.outputWeights.map((row, index) =>
      row.reduce((sum, value, i) => sum + value * hidden[i]!, head.outputBias[index]!)));
    const ranked = head.labels.map((label, index) => ({ label, probability: probabilities[index]! }))
      .sort((a, b) => b.probability - a.probability || (a.label < b.label ? -1 : a.label > b.label ? 1 : 0));
    const best = ranked[0]!;
    return deepFreeze({ task, label: best.label, confidence: best.probability,
      alternatives: ranked.slice(1, 4), modelVersion: NARRATIVE_NEURAL_ENGINE_VERSION,
      abstained: best.probability < threshold });
  }

  evaluate(examples: readonly NarrativeNeuralExample[]): Readonly<{
    examples: number; correct: number; accuracy: number;
    byTask: Readonly<Record<string, { examples: number; correct: number; accuracy: number }>>;
    byLanguage: Readonly<Record<string, { examples: number; correct: number; accuracy: number }>>;
    byVariant: Readonly<Record<string, { examples: number; correct: number; accuracy: number }>>;
    byLanguageVariant: Readonly<Record<string, { examples: number; correct: number; accuracy: number }>>;
  }> {
    invariant(Array.isArray(examples), "La evaluación debe ser una lista.");
    const ids = new Set<string>();
    const trainingWorkHashes = new Set(this.#artifact.trainingWorkHashes);
    const byTask: Record<string, { examples: number; correct: number; accuracy: number }> = {};
    const byLanguage: Record<string, { examples: number; correct: number; accuracy: number }> = {};
    const byVariant: Record<string, { examples: number; correct: number; accuracy: number }> = {};
    const byLanguageVariant: Record<string, { examples: number; correct: number; accuracy: number }> = {};
    let correct = 0;
    const update = (target: Record<string, { examples: number; correct: number; accuracy: number }>,
      key: string, matched: boolean) => {
      const stats = target[key] ?? { examples: 0, correct: 0, accuracy: 0 };
      stats.examples += 1;
      if (matched) stats.correct += 1;
      stats.accuracy = stats.correct / stats.examples;
      target[key] = stats;
    };
    for (const example of examples) {
      validateExample(example);
      invariant(example.provenance.split !== "train", "La evaluación no admite ejemplos de entrenamiento.");
      const workHash = stableHash(example.provenance.workId).toString(16).padStart(8, "0");
      invariant(!trainingWorkHashes.has(workHash),
        "Fuga entre entrenamiento y evaluación: la obra " + example.provenance.workId + " ya aparece en entrenamiento.");
      invariant(!ids.has(example.id), "ID de evaluación duplicado: " + example.id); ids.add(example.id);
      const prediction = this.predict(example.task, example.text, 0);
      const matched = prediction.label === example.label;
      if (matched) correct += 1;
      update(byTask, example.task, matched);
      update(byLanguage, example.language, matched);
      update(byVariant, example.variant, matched);
      update(byLanguageVariant, example.language + "/" + example.variant, matched);
    }
    return deepFreeze({ examples: examples.length, correct, accuracy: examples.length ? correct / examples.length : 0,
      byTask, byLanguage, byVariant, byLanguageVariant });
  }

  /** Exporta solo arquitectura, pesos y metadatos agregados; nunca ejemplos ni textos. */
  exportArtifact(): NarrativeNeuralModelArtifact {
    return this.#artifact;
  }
}
