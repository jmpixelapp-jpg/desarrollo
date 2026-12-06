import { createHash } from "node:crypto";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";

export const NARRATIVE_NEURAL_ENGINE_ID = "COMPRENSION30-NARRATIVE-NEURAL-CORE";
export const NARRATIVE_NEURAL_ENGINE_VERSION = "0.1.0-experimental";
export const NARRATIVE_NEURAL_TASKS = Object.freeze([
  "character-state", "character-memory", "dialogue-speaker", "reference-resolution",
  "event-role", "chronology", "causality", "global-coherence"
] as const);

export type NarrativeNeuralTask = typeof NARRATIVE_NEURAL_TASKS[number];
export type NarrativeNeuralSplit = "train" | "validation" | "test";
export interface NarrativeNeuralProvenance {
  readonly kind: "external_corpus" | "synthetic_test";
  readonly sourceId: string;
  readonly sourceUrl?: string;
  readonly title?: string;
  readonly license: string;
  readonly version: string;
  readonly checksumSha256: string;
  readonly rightsVerified: boolean;
  readonly trainingAllowed: boolean;
  readonly evaluationAllowed: boolean;
  readonly privacyReviewed: boolean;
}
export interface NarrativeNeuralTrainingRecord {
  readonly task: NarrativeNeuralTask;
  readonly languageTag: string;
  readonly documentId: string;
  readonly sourceDocumentId: string;
  readonly text: string;
  readonly label: string;
  readonly provenance: NarrativeNeuralProvenance;
}
export interface NarrativeNeuralModel {
  readonly engineId: typeof NARRATIVE_NEURAL_ENGINE_ID;
  readonly version: typeof NARRATIVE_NEURAL_ENGINE_VERSION;
  readonly featureSize: number;
  readonly hiddenSize: number;
  readonly labelsByTask: Readonly<Record<NarrativeNeuralTask, readonly string[]>>;
  readonly encoderWeights: readonly number[];
  readonly encoderBias: readonly number[];
  readonly heads: Readonly<Record<NarrativeNeuralTask, {
    readonly weights: readonly number[];
    readonly bias: readonly number[];
  }>>;
  readonly training: Readonly<{
    exampleCount: number;
    taskCounts: Readonly<Record<NarrativeNeuralTask, number>>;
    languageTagCounts: Readonly<Record<string, number>>;
    dataDigestSha256: string;
    sourceIds: readonly string[];
    licenses: readonly string[];
    epochs: number;
    learningRate: number;
  }>;
}
export interface NarrativeNeuralTrainingOptions {
  readonly epochs?: number;
  readonly learningRate?: number;
  readonly hiddenSize?: number;
  readonly featureSize?: number;
  readonly seed?: string;
  readonly requireAllTasks?: boolean;
  readonly requiredLanguageTags?: readonly string[];
  readonly allowSyntheticFixtures?: boolean;
}
export interface NarrativeNeuralTrainingReport {
  readonly model: NarrativeNeuralModel;
  readonly epochs: readonly { readonly epoch: number; readonly meanCrossEntropy: number }[];
}
export interface NarrativeNeuralPrediction {
  readonly task: NarrativeNeuralTask;
  readonly languageTag: string;
  readonly label: string;
  readonly confidence: number;
  readonly probabilities: readonly { readonly label: string; readonly probability: number }[];
  readonly status: "model-hypothesis-not-confirmed";
}

const DEFAULT_FEATURES = 256;
const DEFAULT_HIDDEN = 24;
const DEFAULT_EPOCHS = 12;
const DEFAULT_RATE = 0.025;
const TASK_SET = new Set<string>(NARRATIVE_NEURAL_TASKS);

function assertNonEmpty(value: unknown, name: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.trim() !== value) {
    throw new TypeError(name + " debe ser texto no vacío y sin espacios exteriores.");
  }
}
const TARGET_TAGS = new Set(Object.values(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE).flat());

function canonicalLanguageTag(tag: string): string {
  assertNonEmpty(tag, "languageTag");
  try {
    const canonical = Intl.getCanonicalLocales(tag);
    if (canonical.length !== 1) throw new Error("invalid");
    if (!TARGET_TAGS.has(canonical[0]!)) throw new Error("tag fuera del catálogo COMPRENSIÓN-30");
    return canonical[0]!;
  } catch {
    throw new RangeError("languageTag debe pertenecer al catálogo de 97 variantes COMPRENSIÓN-30.");
  }
}
function validateRecord(record: NarrativeNeuralTrainingRecord, allowSynthetic: boolean, operation: "training" | "evaluation" = "training"): void {
  if (!record || typeof record !== "object" || !TASK_SET.has(record.task)) {
    throw new TypeError("Cada registro debe declarar una tarea neuronal admitida.");
  }
  canonicalLanguageTag(record.languageTag);
  assertNonEmpty(record.documentId, "documentId");
  assertNonEmpty(record.sourceDocumentId, "sourceDocumentId");
  assertNonEmpty(record.text, "text");
  assertNonEmpty(record.label, "label");
  const p = record.provenance;
  if (!p || typeof p !== "object" || !["external_corpus", "synthetic_test"].includes(p.kind)) {
    throw new TypeError("Cada ejemplo requiere procedencia explícita.");
  }
  assertNonEmpty(p.sourceId, "provenance.sourceId");
  assertNonEmpty(p.license, "provenance.license");
  assertNonEmpty(p.version, "provenance.version");
  if (!/^[a-f0-9]{64}$/iu.test(p.checksumSha256)) {
    throw new RangeError("provenance.checksumSha256 debe ser SHA-256 hexadecimal.");
  }
  if (p.kind === "synthetic_test") {
    if (!allowSynthetic) throw new Error("Los fixtures sintéticos solo se permiten con allowSyntheticFixtures explícito.");
  } else {
    if (!p.sourceUrl || !/^https:\/\//iu.test(p.sourceUrl) ||
        p.rightsVerified !== true || (operation === "training" ? p.trainingAllowed !== true : p.evaluationAllowed !== true) || p.privacyReviewed !== true) {
      throw new Error("Corpus externo bloqueado: faltan URL HTTPS, derechos, permiso de entrenamiento/evaluación o revisión de privacidad.");
    }
  }
}
function hashIndex(value: string, size: number): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % size;
}
function features(text: string, languageTag: string, size: number): number[] {
  const vector = new Array<number>(size).fill(0);
  const normalized = text.normalize("NFKC").toLocaleLowerCase(languageTag);
  const words = normalized.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  const add = (feature: string, weight: number) => {
    vector[hashIndex(feature, size)]! += weight;
  };
  add("lang:" + languageTag.toLowerCase(), 1);
  add("length:" + Math.min(20, Math.floor(normalized.length / 20)), 0.25);
  for (const word of words) {
    add("w:" + word, 1);
    const padded = "^" + word + "$";
    for (let n = 2; n <= 4; n++) {
      for (let i = 0; i + n <= padded.length; i++) add("c:" + padded.slice(i, i + n), 0.2);
    }
  }
  for (let i = 0; i + 1 < words.length; i++) add("b:" + words[i] + "_" + words[i + 1], 0.35);
  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1;
  return vector.map(value => value / norm);
}
function seededRandom(seed: string): () => number {
  let state = Number.parseInt(createHash("sha256").update(seed).digest("hex").slice(0, 8), 16) || 1;
  return () => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return ((state >>> 0) / 0xffffffff) * 2 - 1;
  };
}
function interleave(records: readonly NarrativeNeuralTrainingRecord[]): NarrativeNeuralTrainingRecord[] {
  const queues = new Map<NarrativeNeuralTask, NarrativeNeuralTrainingRecord[]>();
  for (const task of NARRATIVE_NEURAL_TASKS) queues.set(task, records.filter(row => row.task === task));
  const result: NarrativeNeuralTrainingRecord[] = [];
  let remaining = records.length;
  while (remaining > 0) {
    for (const task of NARRATIVE_NEURAL_TASKS) {
      const row = queues.get(task)!.shift();
      if (row) { result.push(row); remaining--; }
    }
  }
  return result;
}
function softmax(logits: readonly number[]): number[] {
  const max = Math.max(...logits);
  const exps = logits.map(value => Math.exp(Math.max(-40, Math.min(40, value - max))));
  const total = exps.reduce((sum, value) => sum + value, 0) || 1;
  return exps.map(value => value / total);
}
function forward(model: Pick<NarrativeNeuralModel, "featureSize" | "hiddenSize" | "encoderWeights" | "encoderBias" | "heads" | "labelsByTask">, task: NarrativeNeuralTask, vector: readonly number[]) {
  const hidden = new Array<number>(model.hiddenSize);
  for (let j = 0; j < model.hiddenSize; j++) {
    let value = model.encoderBias[j]!;
    for (let i = 0; i < model.featureSize; i++) value += vector[i]! * model.encoderWeights[i * model.hiddenSize + j]!;
    hidden[j] = Math.tanh(value);
  }
  const head = model.heads[task];
  const labels = model.labelsByTask[task];
  const logits = labels.map((_, k) => {
    let value = head.bias[k]!;
    for (let j = 0; j < model.hiddenSize; j++) value += hidden[j]! * head.weights[j * labels.length + k]!;
    return value;
  });
  return { hidden, logits, probabilities: softmax(logits) };
}

/** Entrena una red neuronal feed-forward propia: codificador denso compartido y ocho cabezas multitarea. */
export function trainNarrativeNeuralModel(
  records: readonly NarrativeNeuralTrainingRecord[],
  options: NarrativeNeuralTrainingOptions = {}
): NarrativeNeuralTrainingReport {
  if (!Array.isArray(records) || records.length < 16) throw new RangeError("Se requieren al menos 16 ejemplos supervisados.");
  const epochs = options.epochs ?? DEFAULT_EPOCHS;
  const learningRate = options.learningRate ?? DEFAULT_RATE;
  const featureSize = options.featureSize ?? DEFAULT_FEATURES;
  const hiddenSize = options.hiddenSize ?? DEFAULT_HIDDEN;
  if (!Number.isSafeInteger(epochs) || epochs < 1 || epochs > 500) throw new RangeError("epochs debe estar entre 1 y 500.");
  if (!Number.isFinite(learningRate) || learningRate <= 0 || learningRate > 0.5) throw new RangeError("learningRate fuera de rango.");
  if (!Number.isSafeInteger(featureSize) || featureSize < 32 || featureSize > 4096 ||
      !Number.isSafeInteger(hiddenSize) || hiddenSize < 4 || hiddenSize > 256) throw new RangeError("Dimensiones neuronales fuera de rango.");
  for (const row of records) validateRecord(row, options.allowSyntheticFixtures === true);
  const taskCounts = Object.fromEntries(NARRATIVE_NEURAL_TASKS.map(task => [task, records.filter(row => row.task === task).length])) as Record<NarrativeNeuralTask, number>;
  const languageTagCounts = Object.fromEntries([...new Set(records.map(row => canonicalLanguageTag(row.languageTag)))].sort().map(tag => [tag, records.filter(row => canonicalLanguageTag(row.languageTag) === tag).length]));
  for (const requiredTag of options.requiredLanguageTags ?? []) {
    const canonical = canonicalLanguageTag(requiredTag);
    if (!languageTagCounts[canonical]) throw new Error("Falta cobertura de entrenamiento para el tag requerido " + canonical + ".");
  }
  if (options.requireAllTasks !== false && NARRATIVE_NEURAL_TASKS.some(task => taskCounts[task] === 0)) {
    throw new Error("Entrenamiento multitarea incompleto: deben existir ejemplos para las ocho tareas.");
  }
  const labelsByTask = Object.fromEntries(NARRATIVE_NEURAL_TASKS.map(task => {
    const labels = [...new Set(records.filter(row => row.task === task).map(row => row.label))].sort();
    if (taskCounts[task] > 0 && labels.length < 2) throw new Error("La tarea " + task + " requiere al menos dos clases supervisadas.");
    return [task, labels];
  })) as Record<NarrativeNeuralTask, string[]>;
  const random = seededRandom(options.seed ?? "COMPRENSION30-v0.1");
  const encoderWeights = Array.from({ length: featureSize * hiddenSize }, () => random() * 0.08);
  const encoderBias = new Array<number>(hiddenSize).fill(0);
  const heads = Object.fromEntries(NARRATIVE_NEURAL_TASKS.map(task => {
    const count = labelsByTask[task].length;
    return [task, { weights: Array.from({ length: hiddenSize * count }, () => random() * 0.08), bias: new Array<number>(count).fill(0) }];
  })) as Record<NarrativeNeuralTask, { weights: number[]; bias: number[] }>;
  const ordered = interleave(records);
  const epochReports: { epoch: number; meanCrossEntropy: number }[] = [];
  for (let epoch = 1; epoch <= epochs; epoch++) {
    let totalLoss = 0;
    let trained = 0;
    for (const row of ordered) {
      const labels = labelsByTask[row.task];
      const target = labels.indexOf(row.label);
      const vector = features(row.text, row.languageTag, featureSize);
      const pass = forward({ featureSize, hiddenSize, encoderWeights, encoderBias, heads, labelsByTask }, row.task, vector);
      const head = heads[row.task];
      const dLogits = pass.probabilities.map((probability, index) => probability - (index === target ? 1 : 0));
      totalLoss -= Math.log(Math.max(1e-12, pass.probabilities[target]!));
      const dHidden = new Array<number>(hiddenSize).fill(0);
      for (let j = 0; j < hiddenSize; j++) {
        for (let k = 0; k < labels.length; k++) {
          dHidden[j]! += dLogits[k]! * head.weights[j * labels.length + k]!;
          head.weights[j * labels.length + k]! -= learningRate * dLogits[k]! * pass.hidden[j]!;
        }
      }
      for (let k = 0; k < labels.length; k++) head.bias[k]! -= learningRate * dLogits[k]!;
      for (let j = 0; j < hiddenSize; j++) {
        const delta = dHidden[j]! * (1 - pass.hidden[j]! * pass.hidden[j]!);
        encoderBias[j]! -= learningRate * delta;
        for (let i = 0; i < featureSize; i++) {
          encoderWeights[i * hiddenSize + j]! -= learningRate * delta * vector[i]!;
        }
      }
      trained++;
    }
    epochReports.push({ epoch, meanCrossEntropy: Number((totalLoss / Math.max(1, trained)).toFixed(6)) });
  }
  const digest = createHash("sha256").update(JSON.stringify(records)).digest("hex");
  const model: NarrativeNeuralModel = Object.freeze({
    engineId: NARRATIVE_NEURAL_ENGINE_ID,
    version: NARRATIVE_NEURAL_ENGINE_VERSION,
    featureSize, hiddenSize,
    labelsByTask: Object.freeze(Object.fromEntries(NARRATIVE_NEURAL_TASKS.map(task => [task, Object.freeze([...labelsByTask[task]])])) as Record<NarrativeNeuralTask, readonly string[]>),
    encoderWeights: Object.freeze(encoderWeights),
    encoderBias: Object.freeze(encoderBias),
    heads: Object.freeze(Object.fromEntries(NARRATIVE_NEURAL_TASKS.map(task => [task, Object.freeze({ weights: Object.freeze([...heads[task].weights]), bias: Object.freeze([...heads[task].bias]) })])) as NarrativeNeuralModel["heads"]),
    training: Object.freeze({
      exampleCount: records.length,
      taskCounts: Object.freeze(taskCounts),
      languageTagCounts: Object.freeze(languageTagCounts),
      dataDigestSha256: digest,
      sourceIds: Object.freeze([...new Set(records.map(row => row.provenance.sourceId))].sort()),
      licenses: Object.freeze([...new Set(records.map(row => row.provenance.license))].sort()),
      epochs, learningRate
    })
  });
  return Object.freeze({ model, epochs: Object.freeze(epochReports.map(row => Object.freeze(row))) });
}

export function predictNarrativeNeuralTask(
  model: NarrativeNeuralModel,
  task: NarrativeNeuralTask,
  languageTag: string,
  text: string
): NarrativeNeuralPrediction {
  if (!model || model.engineId !== NARRATIVE_NEURAL_ENGINE_ID || model.version !== NARRATIVE_NEURAL_ENGINE_VERSION ||
      !TASK_SET.has(task) || !model.labelsByTask[task]?.length) throw new TypeError("Modelo neuronal o tarea no compatibles.");
  const tag = canonicalLanguageTag(languageTag);
  assertNonEmpty(text, "text");
  const pass = forward(model, task, features(text, tag, model.featureSize));
  const probabilities = model.labelsByTask[task].map((label, index) => ({ label, probability: pass.probabilities[index]! }))
    .sort((a, b) => b.probability - a.probability);
  const best = probabilities[0]!;
  return Object.freeze({
    task, languageTag: tag, label: best.label,
    confidence: Number(best.probability.toFixed(6)),
    probabilities: Object.freeze(probabilities.map(row => Object.freeze({ ...row, probability: Number(row.probability.toFixed(6)) }))),
    status: "model-hypothesis-not-confirmed"
  });
}

export interface NarrativeNeuralEvaluation {
  readonly task: NarrativeNeuralTask;
  readonly languageTag: string;
  readonly examples: number;
  readonly accuracy: number;
  readonly macroF1: number;
  readonly meanCrossEntropy: number;
}
export function evaluateNarrativeNeuralModel(
  model: NarrativeNeuralModel,
  records: readonly NarrativeNeuralTrainingRecord[],
  options: { readonly allowSyntheticFixtures?: boolean } = {}
): readonly NarrativeNeuralEvaluation[] {
  if (!Array.isArray(records) || records.length === 0) throw new RangeError("La evaluación requiere ejemplos retenidos.");
  for (const row of records) validateRecord(row, options.allowSyntheticFixtures === true, "evaluation");
  return Object.freeze(NARRATIVE_NEURAL_TASKS.flatMap(task => {
    const taskRows = records.filter(row => row.task === task);
    const tags = [...new Set(taskRows.map(row => canonicalLanguageTag(row.languageTag)))].sort();
    return tags.flatMap(languageTag => {
      const rows = taskRows.filter(row => canonicalLanguageTag(row.languageTag) === languageTag);
      const labels = model.labelsByTask[task];
      if (!labels?.length || rows.some(row => !labels.includes(row.label))) {
        throw new Error("La evaluación contiene una clase no aprendida para " + task + " / " + languageTag + ".");
      }
      let correct = 0, loss = 0;
      const matrix = labels.map(() => labels.map(() => 0));
      for (const row of rows) {
        const prediction = predictNarrativeNeuralTask(model, task, row.languageTag, row.text);
        const actual = labels.indexOf(row.label);
        const predicted = labels.indexOf(prediction.label);
        if (actual === predicted) correct++;
        matrix[actual]![predicted]!++;
        const probability = prediction.probabilities.find(item => item.label === row.label)!.probability;
        loss -= Math.log(Math.max(1e-12, probability));
      }
      const f1 = labels.map((_, index) => {
        const tp = matrix[index]![index]!;
        const fp = matrix.reduce((sum, row) => sum + row[index]!, 0) - tp;
        const fn = matrix[index]!.reduce((sum, value) => sum + value, 0) - tp;
        return 2 * tp / Math.max(1, 2 * tp + fp + fn);
      });
      return [Object.freeze({
        task, languageTag, examples: rows.length,
        accuracy: Number((correct / rows.length).toFixed(6)),
        macroF1: Number((f1.reduce((sum, value) => sum + value, 0) / f1.length).toFixed(6)),
        meanCrossEntropy: Number((loss / rows.length).toFixed(6))
      })];
    });
  }));
}
