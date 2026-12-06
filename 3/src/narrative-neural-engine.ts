import { TARGET_CORPUS_LANGUAGES } from "./multilingual-corpus-readiness.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";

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
export const NARRATIVE_NEURAL_ENGINE_VERSION = "0.1.0" as const;
export const NARRATIVE_NEURAL_ARCHITECTURE = "unicode-ngram-mlp-multitask-v1" as const;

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
  readonly workId: string;
  readonly release: string;
  readonly licenseId: string;
  readonly rightsVerified: boolean;
  readonly sourceUrl?: string;
  readonly rightsEvidenceUrl?: string;
  readonly jurisdiction?: string;
  readonly checksumSha256?: string;
  readonly privacyReviewed?: boolean;
  readonly trainingAllowed?: boolean;
  readonly evaluationAllowed?: boolean;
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
  readonly documentId?: string;
  readonly sourceDocumentId?: string;
}

export interface NarrativeNeuralConfig {
  readonly inputSize?: number;
  readonly hiddenSize?: number;
  readonly epochs?: number;
  readonly learningRate?: number;
  readonly seed?: number;
  readonly requireAllTasks?: boolean;
  readonly requiredVariants?: readonly string[];
  readonly requireAllTasksPerVariant?: boolean;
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
  readonly languages: readonly string[];
  readonly variants: readonly string[];
  readonly provenanceCounts: Readonly<Record<NarrativeDataOrigin, number>>;
  readonly languageVariantCounts: Readonly<Record<string, number>>;
  readonly variantTaskCounts: Readonly<Record<string, number>>;
  readonly provenanceSummary: readonly { readonly origin: NarrativeDataOrigin; readonly sourceId: string; readonly workId: string; readonly release: string; readonly licenseId: string; readonly sourceUrl?: string; readonly rightsEvidenceUrl?: string; readonly jurisdiction?: string; readonly checksumSha256?: string }[];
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
const TARGET_LANGUAGE_SET = new Set<string>(TARGET_CORPUS_LANGUAGES);
const TARGET_VARIANT_SCOPE: ReadonlyMap<string, readonly string[]> = new Map(Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE));

function validateExample(example: NarrativeNeuralExample, operation: "training" | "evaluation" = "training"): void {
  invariant(example && typeof example === "object", "Cada ejemplo debe ser un objeto.");
  for (const [value, name] of [[example.id, "id"], [example.text, "text"],
    [example.label, "label"], [example.language, "language"], [example.variant, "variant"],
    [example.provenance?.sourceId, "sourceId"], [example.provenance?.workId, "workId"], [example.provenance?.release, "release"],
    [example.provenance?.licenseId, "licenseId"]] as const) {
    invariant(typeof value === "string" && value.trim().length > 0 && value === value.trim(),
      name + " debe ser una cadena canónica no vacía.");
  }
  invariant(example.text.length <= 16_384, "La unidad supera el límite de 16.384 unidades UTF-16.");
  invariant(["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"].includes(example.task),
    "Tarea neuronal no admitida.");
  invariant(TARGET_LANGUAGE_SET.has(example.language), "Idioma base fuera del catálogo COMPRENSIÓN-30.");
  invariant(TARGET_VARIANT_SCOPE.get(example.language)?.includes(example.variant), "Variante fuera del catálogo objetivo de 97 tags.");
  invariant(["external-corpus", "project-original", "synthetic-test"].includes(example.provenance.origin),
    "Origen de datos no admitido.");
  invariant(["train", "calibration", "test"].includes(example.provenance.split), "Partición no admitida.");
  invariant(example.provenance.purpose === "training" || example.provenance.purpose === "calibration" ||
    example.provenance.purpose === "evaluation", "Finalidad de datos no admitida.");
  if (example.provenance.origin === "external-corpus") {
    invariant(example.provenance.rightsVerified && example.provenance.licenseId !== "unknown" &&
      typeof example.provenance.sourceUrl === "string" && /^https:\/\//u.test(example.provenance.sourceUrl) &&
      typeof example.provenance.rightsEvidenceUrl === "string" && /^https:\/\//u.test(example.provenance.rightsEvidenceUrl) &&
      typeof example.provenance.checksumSha256 === "string" && /^[a-f0-9]{64}$/iu.test(example.provenance.checksumSha256) &&
      example.provenance.privacyReviewed === true &&
      (operation === "training" ? example.provenance.trainingAllowed === true : example.provenance.evaluationAllowed === true) &&
      typeof example.documentId === "string" && example.documentId.trim().length > 0 &&
      typeof example.sourceDocumentId === "string" && example.sourceDocumentId.trim().length > 0,
      "Corpus externo bloqueado: se requieren derechos, licencia, URL, checksum, privacidad, permiso de uso y trazabilidad documental.");
    invariant(example.provenance.purpose === (operation === "training" ? "training" : "evaluation"),
      "La finalidad del corpus externo no coincide con la operación.");
  }
  if (example.provenance.origin === "synthetic-test") {
    invariant(example.provenance.split !== "train" || example.provenance.purpose === "training",
      "Los ejemplos sintéticos deben conservar su finalidad declarada.");
  }
}

/** Codificación determinista, independiente del idioma y basada en puntos Unicode. */
function encode(text: string, size: number, seed: number, language = "und", variant = "und"): number[] {
  const vector = new Array<number>(size).fill(0);
  const normalized = text.normalize("NFKC").toLocaleLowerCase("und");
  const chars = Array.from(normalized);
  const add = (feature: string, weight: number) => {
    const hash = stableHash(seed.toString(36) + ":" + feature);
    const index = hash % size;
    vector[index] = (vector[index] ?? 0) + ((hash & 1) === 0 ? weight : -weight);
  };
  add("language:" + language, 0.8);
  add("variant:" + variant, 1.0);
  for (const token of normalized.split(/[\s\p{P}\p{S}]+/u).filter(Boolean)) {
    add("w:" + token, 1.5);
    const points = Array.from("^" + token + "$");
    for (let n = 2; n <= 4; n += 1) {
      for (let i = 0; i + n <= points.length; i += 1) add("c:" + points.slice(i, i + n).join(""), 0.55);
    }
  }
  for (let i = 0; i < chars.length; i += 1) {
    add("p:" + chars[i], 0.12);
    if (i + 1 < chars.length) add("b:" + chars[i] + chars[i + 1], 0.2);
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

  static fromArtifact(artifact: NarrativeNeuralModelArtifact): NarrativeNeuralEngine {
    invariant(artifact && artifact.format === "comprension30-neural-model" &&
      artifact.version === NARRATIVE_NEURAL_ENGINE_VERSION &&
      artifact.architecture === NARRATIVE_NEURAL_ARCHITECTURE,
      "Checkpoint neuronal incompatible o no reconocido.");
    invariant(Number.isSafeInteger(artifact.inputSize) && artifact.inputSize >= 64 &&
      Number.isSafeInteger(artifact.hiddenSize) && artifact.hiddenSize >= 8 &&
      artifact.encoderWeights.length === artifact.hiddenSize &&
      artifact.encoderWeights.every(row => row.length === artifact.inputSize && row.every(Number.isFinite)) &&
      artifact.encoderBias.length === artifact.hiddenSize && artifact.encoderBias.every(Number.isFinite),
      "Checkpoint neuronal con dimensiones o pesos inválidos.");
    for (const [task, head] of Object.entries(artifact.heads)) {
      invariant(["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"].includes(task) &&
        head.labels.length >= 2 && head.outputWeights.length === head.labels.length &&
        head.outputWeights.every(row => row.length === artifact.hiddenSize && row.every(Number.isFinite)) &&
        head.outputBias.length === head.labels.length && head.outputBias.every(Number.isFinite),
        "Cabeza neuronal inválida: " + task);
    }
    return new NarrativeNeuralEngine(artifact);
  }

  static train(examples: readonly NarrativeNeuralExample[], config: NarrativeNeuralConfig = {}): NarrativeNeuralEngine {
    invariant(Array.isArray(examples) && examples.length >= 2 && examples.length <= 250_000,
      "Se requieren entre 2 y 250.000 ejemplos de entrenamiento.");
    const inputSize = config.inputSize ?? 384;
    const hiddenSize = config.hiddenSize ?? 64;
    const epochs = config.epochs ?? 24;
    const learningRate = config.learningRate ?? 0.035;
    const seed = config.seed ?? 30_120_026;
    invariant(Number.isSafeInteger(inputSize) && inputSize >= 64 && inputSize <= 4096, "inputSize fuera de rango.");
    invariant(Number.isSafeInteger(hiddenSize) && hiddenSize >= 8 && hiddenSize <= 512, "hiddenSize fuera de rango.");
    invariant(Number.isSafeInteger(epochs) && epochs >= 1 && epochs <= 500, "epochs fuera de rango.");
    invariant(Number.isFinite(learningRate) && learningRate > 0 && learningRate <= 1, "learningRate fuera de rango.");
    const ids = new Set<string>();
    for (const example of examples) {
      validateExample(example, "training");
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
    if (config.requireAllTasks) invariant(["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"].every(task => taskLabels.has(task)),
      "El entrenamiento debe cubrir las ocho tareas narrativas.");
    const observedVariants = new Set(examples.map(example => example.variant));
    for (const variant of config.requiredVariants ?? []) invariant(observedVariants.has(variant),
      "Falta cobertura de entrenamiento para la variante requerida " + variant + ".");
    if (config.requireAllTasksPerVariant) {
      for (const variant of config.requiredVariants ?? [...observedVariants]) {
        for (const task of ["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"]) {
          invariant(examples.some(example => example.variant === variant && example.task === task),
            "Falta la tarea " + task + " en la variante " + variant + ".");
        }
      }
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
    const vectors = examples.map(example => encode(example.text, inputSize, seed, example.language, example.variant));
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
    for (let i = 0; i < examples.length; i += 1) {
      const example = examples[i]!;
      const head = heads[example.task]!;
      const hidden = forward(vectors[i]!, encoderWeights, encoderBias);
      const probabilities = softmax(head.outputWeights.map((row, index) =>
        row.reduce((sum, value, h) => sum + value * hidden[h]!, head.outputBias[index]!)));
      if (head.labels[probabilities.indexOf(Math.max(...probabilities))] === example.label) correct += 1;
    }
    const taskCounts: Record<string, number> = {};
    const labelCounts: Record<string, number> = {};
    const languageVariantCounts: Record<string, number> = {};
    const variantTaskCounts: Record<string, number> = {};
    const provenanceSummary = [...new Map(examples.map(example => {
      const p = example.provenance;
      const key = [p.origin, p.sourceId, p.release, p.licenseId].join("|");
      return [key, { origin: p.origin, sourceId: p.sourceId, workId: p.workId, release: p.release, licenseId: p.licenseId,
        ...(p.sourceUrl ? { sourceUrl: p.sourceUrl } : {}),
        ...(p.rightsEvidenceUrl ? { rightsEvidenceUrl: p.rightsEvidenceUrl } : {}),
        ...(p.jurisdiction ? { jurisdiction: p.jurisdiction } : {}),
        ...(p.checksumSha256 ? { checksumSha256: p.checksumSha256 } : {}) }] as const;
    })).values()];
    const provenanceCounts: Record<NarrativeDataOrigin, number> = {
      "external-corpus": 0, "project-original": 0, "synthetic-test": 0
    };
    for (const example of examples) {
      taskCounts[example.task] = (taskCounts[example.task] ?? 0) + 1;
      const key = example.task + ":" + example.label;
      labelCounts[key] = (labelCounts[key] ?? 0) + 1;
      const localeKey = example.language + "|" + example.variant;
      languageVariantCounts[localeKey] = (languageVariantCounts[localeKey] ?? 0) + 1;
      const taskKey = example.task + "|" + example.variant;
      variantTaskCounts[taskKey] = (variantTaskCounts[taskKey] ?? 0) + 1;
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
      languages: [...new Set(examples.map(item => item.language))].sort(),
      variants: [...new Set(examples.map(item => item.variant))].sort(),
      provenanceCounts, languageVariantCounts, variantTaskCounts, provenanceSummary,
      limitations: [
        "La exactitud informada es sobre entrenamiento; no es una métrica de generalización.",
        "El clasificador aprende etiquetas de unidades de evidencia, no extrae por sí solo eventos ni entidades desde una obra.",
        "La codificación de n-gramas no representa todavía orden narrativo largo, memoria persistente ni razonamiento causal composicional.",
        "La cobertura de idiomas y variantes equivale únicamente a los ejemplos realmente presentes.",
        "Se requiere evaluación holdout independiente por idioma, variante y tarea antes de cualquier aceptación."
      ]
    };
    return new NarrativeNeuralEngine({ format: "comprension30-neural-model", version: NARRATIVE_NEURAL_ENGINE_VERSION,
      architecture: NARRATIVE_NEURAL_ARCHITECTURE, inputSize, hiddenSize, encoderSeed: seed,
      encoderWeights, encoderBias, heads, training: report });
  }

  predict(task: NarrativeNeuralTask, text: string, threshold = 0.55, language = "und", variant = "und"): NarrativeNeuralPrediction {
    invariant(typeof text === "string" && text.trim().length > 0 && text.length <= 16_384,
      "El texto de inferencia debe ser no vacío y no superar 16.384 unidades UTF-16.");
    invariant(Number.isFinite(threshold) && threshold >= 0 && threshold <= 1, "threshold fuera de rango.");
    const head = this.#artifact.heads[task];
    invariant(head, "El modelo no tiene una cabeza entrenada para la tarea " + task + ".");
    if (language !== "und") invariant(TARGET_LANGUAGE_SET.has(language), "Idioma de inferencia fuera del catálogo.");
    if (variant !== "und") invariant(TARGET_VARIANT_SCOPE.get(language)?.includes(variant), "Variante de inferencia fuera del catálogo de 97 tags.");
    const vector = encode(text, this.#artifact.inputSize, this.#artifact.encoderSeed, language, variant);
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
    examples: number; correct: number; accuracy: number; byTask: Readonly<Record<string, { examples: number; correct: number; accuracy: number }>>;
    byTaskAndVariant: Readonly<Record<string, { examples: number; correct: number; accuracy: number }>>;
    byLanguage: Readonly<Record<string, { examples: number; correct: number; accuracy: number }>>;
    byVariant: Readonly<Record<string, { examples: number; correct: number; accuracy: number }>>;
    byLanguageVariant: Readonly<Record<string, { examples: number; correct: number; accuracy: number }>>;
  }> {
    invariant(Array.isArray(examples), "La evaluación debe ser una lista.");
    const ids = new Set<string>();
    const byTask: Record<string, { examples: number; correct: number; accuracy: number }> = {};
    const byTaskAndVariant: Record<string, { examples: number; correct: number; accuracy: number }> = {};
    const byLanguage: Record<string, { examples: number; correct: number; accuracy: number }> = {};
    const byVariant: Record<string, { examples: number; correct: number; accuracy: number }> = {};
    const byLanguageVariant: Record<string, { examples: number; correct: number; accuracy: number }> = {};
    const update = (target: Record<string, { examples: number; correct: number; accuracy: number }>, key: string, matched: boolean) => {
      const stats = target[key] ?? { examples: 0, correct: 0, accuracy: 0 };
      stats.examples += 1;
      if (matched) stats.correct += 1;
      stats.accuracy = stats.correct / stats.examples;
      target[key] = stats;
    };
    let correct = 0;
    for (const example of examples) {
      validateExample(example, "evaluation");
      invariant(example.provenance.split === "test" && example.provenance.purpose === "evaluation", "La evaluación no admite ejemplos de entrenamiento; requiere partición test/evaluation separada.");
      invariant(!ids.has(example.id), "ID de evaluación duplicado: " + example.id); ids.add(example.id);
      const prediction = this.predict(example.task, example.text, 0, example.language, example.variant);
      const stats = byTask[example.task] ?? { examples: 0, correct: 0, accuracy: 0 };
      stats.examples += 1;
      if (prediction.label === example.label) { stats.correct += 1; correct += 1; }
      stats.accuracy = stats.correct / stats.examples;
      byTask[example.task] = stats;
      update(byLanguage, example.language, prediction.label === example.label);
      update(byVariant, example.variant, prediction.label === example.label);
      update(byLanguageVariant, example.language + "/" + example.variant, prediction.label === example.label);
      const localeKey = example.task + "|" + example.variant;
      const localeStats = byTaskAndVariant[localeKey] ?? { examples: 0, correct: 0, accuracy: 0 };
      localeStats.examples += 1;
      if (prediction.label === example.label) localeStats.correct += 1;
      localeStats.accuracy = localeStats.correct / localeStats.examples;
      byTaskAndVariant[localeKey] = localeStats;
    }
    return deepFreeze({ examples: examples.length, correct, accuracy: examples.length ? correct / examples.length : 0, byTask, byTaskAndVariant, byLanguage, byVariant, byLanguageVariant });
  }

  /** Exporta solo arquitectura, pesos y metadatos agregados; nunca ejemplos ni textos. */
  exportArtifact(): NarrativeNeuralModelArtifact {
    return this.#artifact;
  }
}
