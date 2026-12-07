#!/usr/bin/env node
/**
 * DATA-30 shared neural engine v0.2 experimental.
 * A sequence-aware recurrent encoder shares representations across tasks.
 * Language/variant recognition use dedicated classifiers; the other tasks
 * use independent task-specific autoregressive decoders.
 * This is a compact CPU research implementation, not a production LLM.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

export const ENGINE_ID_V2 = "DATA30-SHARED-MULTITASK-NEURAL-ENGINE";
export const ENGINE_VERSION_V2 = "0.2.0-experimental";
export const TASKS_V2 = Object.freeze([
  "language-recognition", "morphology", "syntax", "semantics", "context",
  "comprehension", "generation", "translation", "regional-variant"
]);
export const CLASSIFICATION_TASKS_V2 = Object.freeze(["language-recognition", "regional-variant"]);
export const SEQUENCE_TASKS_V2 = Object.freeze(TASKS_V2.filter(task => !CLASSIFICATION_TASKS_V2.includes(task)));
export const SPECIAL_TOKENS_V2 = Object.freeze(["<pad>", "<unk>", "<bos>", "<eos>"]);
const DEFAULTS = Object.freeze({
  embeddingSize: 24, maxVocabulary: 2048, learningRate: 0.02,
  epochs: 2, maxSourceTokens: 128, maxTargetTokens: 64, gradientClipNorm: 5
});
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../.private-training-corpus/neural-engine-v2");
const hash = value => createHash("sha256").update(value, "utf8").digest("hex");

export function tokenizeV2(text, languageTag = "und") {
  if (typeof text !== "string" || !text.trim()) throw new Error("Cada ejemplo requiere texto no vacío.");
  const normalized = text.normalize("NFC");
  if (typeof Intl.Segmenter === "function") {
    try {
      const segmenter = new Intl.Segmenter(languageTag, { granularity: "word" });
      return [...segmenter.segment(normalized)]
        .filter(item => item.isWordLike || !/^\s+$/u.test(item.segment))
        .map(item => item.segment.toLocaleLowerCase(languageTag));
    } catch {
      // Fall through to Unicode-safe tokenization for tags unsupported by Intl.
    }
  }
  return normalized.match(/[\p{L}\p{M}\p{N}]+|[^\s]/gu)?.map(token => token.toLowerCase()) ?? [];
}
function seeded(seed) {
  let state = Number.parseInt(hash(seed).slice(0, 8), 16) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}
function zeros(rows, cols) { return Array.from({ length: rows }, () => new Float64Array(cols)); }
function initializeMatrix(rows, cols, random, scale = 0.12) {
  return Array.from({ length: rows }, () =>
    Float64Array.from({ length: cols }, () => (random() * 2 - 1) * scale));
}
function softmax(logits) {
  let maximum = -Infinity;
  for (const value of logits) if (value > maximum) maximum = value;
  const probabilities = new Float64Array(logits.length);
  let total = 0;
  for (let i = 0; i < logits.length; i++) {
    probabilities[i] = Math.exp(logits[i] - maximum);
    total += probabilities[i];
  }
  if (!Number.isFinite(total) || total <= 0) throw new Error("Softmax produjo una normalización no finita.");
  for (let i = 0; i < probabilities.length; i++) probabilities[i] /= total;
  return probabilities;
}
function normalizeOptions(options = {}) {
  const config = { ...DEFAULTS, ...options };
  for (const key of ["embeddingSize", "maxVocabulary", "epochs", "maxSourceTokens", "maxTargetTokens"]) {
    if (!Number.isInteger(config[key]) || config[key] <= 0) throw new Error("Opción inválida: " + key);
  }
  for (const key of ["learningRate", "gradientClipNorm"]) {
    if (!Number.isFinite(config[key]) || config[key] <= 0) throw new Error("Opción inválida: " + key);
  }
  if (config.maxVocabulary < SPECIAL_TOKENS_V2.length + 4) throw new Error("El vocabulario debe permitir tokens especiales y contenido.");
  return config;
}
function buildVocabulary(examples, options) {
  const counts = new Map();
  for (const example of examples) {
    const sourceTag = CLASSIFICATION_TASKS_V2.includes(example.task) ? "und" : example.sourceLanguageTag;
    const input = tokenizeV2(example.inputText, sourceTag);
    const target = SEQUENCE_TASKS_V2.includes(example.task) ? tokenizeV2(example.targetText, example.targetLanguageTag) : [];
    for (const token of [...input, ...target]) counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  const ordered = [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "und"))
    .slice(0, options.maxVocabulary - SPECIAL_TOKENS_V2.length)
    .map(entry => entry[0]);
  const tokens = [...SPECIAL_TOKENS_V2, ...ordered];
  return { tokens, ids: new Map(tokens.map((token, index) => [token, index])) };
}
function classificationLabelsForCatalog(catalog) {
  const all = catalog.targets.map(target => target.languageTag);
  const regional = catalog.targets.filter(target => target.languageTag !== target.baseLanguage).map(target => target.languageTag);
  if (new Set(all).size !== all.length || new Set(regional).size !== regional.length || regional.length === 0) {
    throw new Error("El catálogo debe contener tags exactos únicos y variantes regionales.");
  }
  return { "language-recognition": all, "regional-variant": regional };
}
function initializeModel(vocabularySize, catalog, options, seed) {
  const random = seeded(seed);
  const d = options.embeddingSize;
  const labels = classificationLabelsForCatalog(catalog);
  const decoderHeads = {};
  const classifierHeads = {};
  for (const task of SEQUENCE_TASKS_V2) {
    decoderHeads[task] = {
      weights: initializeMatrix(vocabularySize, d, random),
      bias: new Float64Array(vocabularySize)
    };
  }
  for (const task of CLASSIFICATION_TASKS_V2) {
    classifierHeads[task] = {
      labels: [...labels[task]],
      weights: initializeMatrix(labels[task].length, d, random),
      bias: new Float64Array(labels[task].length)
    };
  }
  const languageTags = catalog.targets.map(target => target.languageTag).sort();
  return {
    embeddings: initializeMatrix(vocabularySize, d, random),
    taskEmbeddings: initializeMatrix(TASKS_V2.length, d, random),
    languageTags,
    languageEmbeddings: initializeMatrix(languageTags.length, d, random),
    encoderInputWeights: initializeMatrix(d, d, random),
    encoderRecurrentWeights: initializeMatrix(d, d, random),
    encoderBias: new Float64Array(d),
    decoderHeads,
    classifierHeads,
    embeddingSize: d,
    vocabularySize
  };
}
function encodeSequence(model, sourceIds, taskIndex) {
  const d = model.embeddingSize;
  let previousHidden = new Float64Array(d);
  const states = [];
  for (const tokenId of sourceIds) {
    const input = new Float64Array(d);
    const current = new Float64Array(d);
    for (let j = 0; j < d; j++) input[j] = model.embeddings[tokenId][j] + model.taskEmbeddings[taskIndex][j];
    for (let i = 0; i < d; i++) {
      let activation = model.encoderBias[i];
      for (let j = 0; j < d; j++) {
        activation += model.encoderInputWeights[i][j] * input[j];
        activation += model.encoderRecurrentWeights[i][j] * previousHidden[j];
      }
      current[i] = Math.tanh(activation);
    }
    states.push({ tokenId, input, previousHidden, hidden: current });
    previousHidden = current;
  }
  return { states, hidden: previousHidden };
}
function addSparseGradient(map, tokenId, vector) {
  let row = map.get(tokenId);
  if (!row) { row = new Float64Array(vector.length); map.set(tokenId, row); }
  for (let i = 0; i < vector.length; i++) row[i] += vector[i];
}
function backpropEncoder(model, states, taskIndex, finalGradient, gradients) {
  const d = model.embeddingSize;
  let hiddenGradient = finalGradient;
  for (let time = states.length - 1; time >= 0; time--) {
    const state = states[time];
    const activationGradient = new Float64Array(d);
    const inputGradient = new Float64Array(d);
    const previousHiddenGradient = new Float64Array(d);
    for (let i = 0; i < d; i++) {
      activationGradient[i] = hiddenGradient[i] * (1 - state.hidden[i] * state.hidden[i]);
      gradients.encoderBias[i] += activationGradient[i];
      for (let j = 0; j < d; j++) {
        gradients.encoderInputWeights[i][j] += activationGradient[i] * state.input[j];
        gradients.encoderRecurrentWeights[i][j] += activationGradient[i] * state.previousHidden[j];
        inputGradient[j] += model.encoderInputWeights[i][j] * activationGradient[i];
        previousHiddenGradient[j] += model.encoderRecurrentWeights[i][j] * activationGradient[i];
      }
    }
    addSparseGradient(gradients.embeddings, state.tokenId, inputGradient);
    for (let j = 0; j < d; j++) gradients.taskEmbedding[j] += inputGradient[j];
    hiddenGradient = previousHiddenGradient;
  }
}
function collectGradientRows(gradients) {
  const rows = [
    ...gradients.encoderInputWeights, ...gradients.encoderRecurrentWeights,
    gradients.encoderBias, gradients.taskEmbedding
  ];
  for (const row of gradients.embeddings.values()) rows.push(row);
  if (gradients.headWeights) rows.push(...gradients.headWeights);
  if (gradients.headBias) rows.push(gradients.headBias);
  if (gradients.targetLanguageEmbedding) rows.push(gradients.targetLanguageEmbedding);
  return rows;
}
function clipAndApplyGradients(model, gradients, task, taskIndex, targetLanguageIndex, rate, clipNorm) {
  const rows = collectGradientRows(gradients);
  let squaredNorm = 0;
  for (const row of rows) for (const value of row) squaredNorm += value * value;
  const norm = Math.sqrt(squaredNorm);
  const scale = norm > clipNorm ? clipNorm / norm : 1;
  for (const row of rows) for (let i = 0; i < row.length; i++) row[i] *= scale;
  for (const [tokenId, gradient] of gradients.embeddings) {
    for (let j = 0; j < model.embeddingSize; j++) model.embeddings[tokenId][j] -= rate * gradient[j];
  }
  for (let j = 0; j < model.embeddingSize; j++) {
    model.taskEmbeddings[taskIndex][j] -= rate * gradients.taskEmbedding[j];
    if (gradients.targetLanguageEmbedding) model.languageEmbeddings[targetLanguageIndex][j] -= rate * gradients.targetLanguageEmbedding[j];
  }
  for (let i = 0; i < model.embeddingSize; i++) {
    model.encoderBias[i] -= rate * gradients.encoderBias[i];
    for (let j = 0; j < model.embeddingSize; j++) {
      model.encoderInputWeights[i][j] -= rate * gradients.encoderInputWeights[i][j];
      model.encoderRecurrentWeights[i][j] -= rate * gradients.encoderRecurrentWeights[i][j];
    }
  }
  if (CLASSIFICATION_TASKS_V2.includes(task)) {
    const head = model.classifierHeads[task];
    for (let i = 0; i < head.weights.length; i++) {
      head.bias[i] -= rate * gradients.headBias[i];
      for (let j = 0; j < model.embeddingSize; j++) head.weights[i][j] -= rate * gradients.headWeights[i][j];
    }
  } else {
    const head = model.decoderHeads[task];
    for (let i = 0; i < head.weights.length; i++) {
      head.bias[i] -= rate * gradients.headBias[i];
      for (let j = 0; j < model.embeddingSize; j++) head.weights[i][j] -= rate * gradients.headWeights[i][j];
    }
  }
  return { gradientNorm: norm, clipped: scale < 1 };
}
function createGradients(model, task) {
  return {
    embeddings: new Map(),
    encoderInputWeights: zeros(model.embeddingSize, model.embeddingSize),
    encoderRecurrentWeights: zeros(model.embeddingSize, model.embeddingSize),
    encoderBias: new Float64Array(model.embeddingSize),
    taskEmbedding: new Float64Array(model.embeddingSize),
    targetLanguageEmbedding: CLASSIFICATION_TASKS_V2.includes(task) ? null : new Float64Array(model.embeddingSize),
    headWeights: CLASSIFICATION_TASKS_V2.includes(task)
      ? zeros(model.classifierHeads[task].weights.length, model.embeddingSize)
      : zeros(model.vocabularySize, model.embeddingSize),
    headBias: CLASSIFICATION_TASKS_V2.includes(task)
      ? new Float64Array(model.classifierHeads[task].bias.length)
      : new Float64Array(model.vocabularySize)
  };
}
function trainOneV2(model, vocabulary, example, options, targetLabelIndices, languageTagIndices) {
  const task = example.task;
  const taskIndex = TASKS_V2.indexOf(task);
  const targetLanguageIndex = languageTagIndices.get(example.targetLanguageTag);
  if (targetLanguageIndex === undefined) throw new Error("Target language tag is not in the model catalog: " + example.targetLanguageTag);
  const sourceTag = CLASSIFICATION_TASKS_V2.includes(task) ? "und" : example.sourceLanguageTag;
  const sourceTokens = tokenizeV2(example.inputText, sourceTag).slice(0, options.maxSourceTokens);
  const sourceIds = sourceTokens.map(token => vocabulary.ids.get(token) ?? 1);
  if (sourceIds.length === 0) throw new Error("Ejemplo sin tokens de entrada: " + task);
  const encoded = encodeSequence(model, sourceIds, taskIndex);
  const gradients = createGradients(model, task);
  const finalGradient = new Float64Array(model.embeddingSize);
  let loss = 0;
  let correct = 0;
  let units = 0;
  let gradientNorm = 0;
  let clipped = false;
  if (CLASSIFICATION_TASKS_V2.includes(task)) {
    const head = model.classifierHeads[task];
    const labelIndex = targetLabelIndices[task].get(example.targetLanguageTag);
    if (labelIndex === undefined) throw new Error("Etiqueta de clasificación no admitida para " + task + ": " + example.targetLanguageTag);
    const logits = new Float64Array(head.labels.length);
    for (let k = 0; k < logits.length; k++) {
      let score = head.bias[k];
      for (let j = 0; j < model.embeddingSize; j++) score += head.weights[k][j] * encoded.hidden[j];
      logits[k] = score;
    }
    const probabilities = softmax(logits);
    loss = -Math.log(Math.max(probabilities[labelIndex], 1e-12));
    let best = 0;
    for (let k = 1; k < probabilities.length; k++) if (probabilities[k] > probabilities[best]) best = k;
    correct = best === labelIndex ? 1 : 0;
    units = 1;
    for (let k = 0; k < probabilities.length; k++) {
      const gradient = probabilities[k] - (k === labelIndex ? 1 : 0);
      gradients.headBias[k] += gradient;
      for (let j = 0; j < model.embeddingSize; j++) {
        gradients.headWeights[k][j] += gradient * encoded.hidden[j];
        finalGradient[j] += head.weights[k][j] * gradient;
      }
    }
  } else {
    const head = model.decoderHeads[task];
    const targetTokens = [...tokenizeV2(example.targetText, example.targetLanguageTag), 3]
      .slice(0, options.maxTargetTokens + 1)
      .map(token => typeof token === "number" ? token : (vocabulary.ids.get(token) ?? 1));
    if (targetTokens.length === 0) throw new Error("Ejemplo sin objetivo tokenizable: " + task);
    let previous = 2;
    for (let step = 0; step < targetTokens.length; step++) {
      const expected = targetTokens[step];
      const decoderInput = new Float64Array(model.embeddingSize);
      for (let j = 0; j < model.embeddingSize; j++) {
        decoderInput[j] = encoded.hidden[j] + model.embeddings[previous][j] + model.languageEmbeddings[targetLanguageIndex][j];
      }
      const logits = new Float64Array(model.vocabularySize);
      for (let k = 0; k < model.vocabularySize; k++) {
        let score = head.bias[k];
        for (let j = 0; j < model.embeddingSize; j++) score += head.weights[k][j] * decoderInput[j];
        logits[k] = score;
      }
      const probabilities = softmax(logits);
      loss -= Math.log(Math.max(probabilities[expected], 1e-12));
      let best = 0;
      for (let k = 1; k < probabilities.length; k++) if (probabilities[k] > probabilities[best]) best = k;
      if (best === expected) correct++;
      units++;
      const contextGradient = new Float64Array(model.embeddingSize);
      const previousEmbeddingGradient = new Float64Array(model.embeddingSize);
      for (let k = 0; k < probabilities.length; k++) {
        const gradient = (probabilities[k] - (k === expected ? 1 : 0)) / targetTokens.length;
        gradients.headBias[k] += gradient;
        for (let j = 0; j < model.embeddingSize; j++) {
          gradients.headWeights[k][j] += gradient * decoderInput[j];
          contextGradient[j] += head.weights[k][j] * gradient;
        }
      }
      for (let j = 0; j < model.embeddingSize; j++) {
        finalGradient[j] += contextGradient[j];
        previousEmbeddingGradient[j] += contextGradient[j];
        gradients.targetLanguageEmbedding[j] += contextGradient[j];
      }
      addSparseGradient(gradients.embeddings, previous, previousEmbeddingGradient);
      previous = expected;
    }
    loss /= targetTokens.length;
  }
  backpropEncoder(model, encoded.states, taskIndex, finalGradient, gradients);
  const update = clipAndApplyGradients(model, gradients, task, taskIndex, targetLanguageIndex, options.learningRate, options.gradientClipNorm);
  gradientNorm = update.gradientNorm;
  clipped = update.clipped;
  return { loss, accuracy: correct / Math.max(units, 1), units, gradientNorm, clipped };
}
function makeTaskLabelIndices(model) {
  return Object.fromEntries(CLASSIFICATION_TASKS_V2.map(task => [
    task, new Map(model.classifierHeads[task].labels.map((label, index) => [label, index]))
  ]));
}
function makeLanguageTagIndices(model) {
  return new Map(model.languageTags.map((tag, index) => [tag, index]));
}
export function validateExamplesV2(examples, catalog, options = {}) {
  if (!Array.isArray(examples) || examples.length === 0) throw new Error("El conjunto de entrenamiento está vacío.");
  if (!catalog || !Array.isArray(catalog.targets) || catalog.targets.length === 0) throw new Error("El catálogo de idiomas no es válido.");
  const tagMap = new Map(catalog.targets.map(target => [target.languageTag, target]));
  if (tagMap.size !== catalog.targets.length) throw new Error("El catálogo contiene tags duplicados.");
  const baseLanguages = [...new Set(catalog.targets.map(target => target.baseLanguage))];
  const sourceByTask = new Map(TASKS_V2.map(task => [task, new Set()]));
  const targetByTask = new Map(TASKS_V2.map(task => [task, new Set()]));
  const foundTasks = new Set();
  const normalized = examples.map((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("Ejemplo inválido en índice " + index + ".");
    if (!TASKS_V2.includes(item.task)) throw new Error("Tarea no admitida en ejemplo " + index + ".");
    const sourceTag = item.sourceLanguageTag ?? item.languageTag;
    const targetTag = item.targetLanguageTag ?? item.languageTag;
    if (!tagMap.has(sourceTag) || !tagMap.has(targetTag)) throw new Error("El ejemplo " + index + " contiene tags de origen o destino ajenos al catálogo.");
    if (typeof item.inputText !== "string" || !item.inputText.trim()) throw new Error("El ejemplo " + index + " requiere inputText.");
    if (CLASSIFICATION_TASKS_V2.includes(item.task)) {
      if (item.targetText !== undefined && typeof item.targetText !== "string") throw new Error("targetText debe ser texto cuando se proporciona.");
      if (item.task === "regional-variant" && tagMap.get(targetTag).languageTag === tagMap.get(targetTag).baseLanguage) {
        throw new Error("regional-variant exige una variante regional exacta, no un tag base.");
      }
    } else if (typeof item.targetText !== "string" || !item.targetText.trim()) {
      throw new Error("La tarea secuencial " + item.task + " requiere targetText.");
    }
    foundTasks.add(item.task);
    sourceByTask.get(item.task).add(sourceTag);
    targetByTask.get(item.task).add(targetTag);
    return Object.freeze({
      task: item.task, sourceLanguageTag: sourceTag, targetLanguageTag: targetTag,
      inputText: item.inputText.normalize("NFC"),
      targetText: typeof item.targetText === "string" ? item.targetText.normalize("NFC") : targetTag
    });
  });
  if (options.requireAllTasks !== false) {
    const missing = TASKS_V2.filter(task => !foundTasks.has(task));
    if (missing.length) throw new Error("Faltan tareas DATA-30: " + missing.join(", "));
  }
  if (options.requireAllBaseLanguages === true) {
    for (const task of TASKS_V2.filter(task => task !== "regional-variant")) {
      const missingSource = baseLanguages.filter(base => ![...sourceByTask.get(task)].some(tag => tagMap.get(tag).baseLanguage === base));
      const missingTarget = baseLanguages.filter(base => ![...targetByTask.get(task)].some(tag => tagMap.get(tag).baseLanguage === base));
      if (missingSource.length || missingTarget.length) throw new Error("Cobertura 30 idiomas incompleta en " + task + ".");
    }
  }
  if (options.requireAllTags === true) {
    const allTags = catalog.targets.map(target => target.languageTag);
    for (const task of TASKS_V2) {
      const missingSource = allTags.filter(tag => !sourceByTask.get(task).has(tag));
      const missingTarget = allTags.filter(tag => !targetByTask.get(task).has(tag));
      if (missingSource.length || missingTarget.length) throw new Error("Cobertura 97 tags incompleta en " + task + ".");
    }
  }
  const coverageByTask = {};
  const representedBaseLanguages = new Set();
  const representedExactTags = new Set();
  for (const task of TASKS_V2) {
    const sourceTags = [...sourceByTask.get(task)].sort();
    const targetTags = [...targetByTask.get(task)].sort();
    const sourceBases = [...new Set(sourceTags.map(tag => tagMap.get(tag).baseLanguage))].sort();
    const targetBases = [...new Set(targetTags.map(tag => tagMap.get(tag).baseLanguage))].sort();
    for (const tag of [...sourceTags, ...targetTags]) representedExactTags.add(tag);
    for (const base of [...sourceBases, ...targetBases]) representedBaseLanguages.add(base);
    coverageByTask[task] = Object.freeze({
      exampleCount: normalized.filter(example => example.task === task).length,
      sourceExactTags: sourceTags.length,
      targetExactTags: targetTags.length,
      sourceBaseLanguages: sourceBases.length,
      targetBaseLanguages: targetBases.length,
      sourceTags: Object.freeze(sourceTags),
      targetTags: Object.freeze(targetTags),
      sourceBaseLanguageCodes: Object.freeze(sourceBases),
      targetBaseLanguageCodes: Object.freeze(targetBases)
    });
  }
  return Object.freeze({
    examples: normalized, taskCount: foundTasks.size, exampleCount: normalized.length,
    catalogBaseLanguageCount: baseLanguages.length,
    catalogExactTagCount: tagMap.size,
    representedBaseLanguageCount: representedBaseLanguages.size,
    representedExactTagCount: representedExactTags.size,
    representedBaseLanguages: Object.freeze([...representedBaseLanguages].sort()),
    representedExactTags: Object.freeze([...representedExactTags].sort()),
    coverageByTask: Object.freeze(coverageByTask)
  });
}
export function createTrainingPlanV2(examples, options = {}) {
  const examplesByTask = Object.fromEntries(TASKS_V2.map(task => [task, examples.filter(example => example.task === task).length]));
  const activeTasks = TASKS_V2.filter(task => examplesByTask[task] > 0);
  const maximum = Math.max(0, ...activeTasks.map(task => examplesByTask[task]));
  const schedule = [];
  for (let index = 0; index < maximum; index++) for (const task of activeTasks) schedule.push(task);
  return Object.freeze({
    mode: activeTasks.length === TASKS_V2.length ? "shared-parameter-multitask-v2" : "shared-parameter-task-subset-v2",
    activeTasks: Object.freeze([...activeTasks]),
    examplesByTask: Object.freeze(examplesByTask),
    updatesPerTaskPerEpoch: maximum,
    schedule: Object.freeze(schedule),
    epochs: options.epochs ?? DEFAULTS.epochs
  });
}
export function trainData30MultiTaskV2(examples, catalog, options = {}) {
  const config = normalizeOptions(options);
  const validation = validateExamplesV2(examples, catalog, options);
  const vocabulary = buildVocabulary(validation.examples, config);
  const model = initializeModel(vocabulary.tokens.length, catalog, config, options.seed ?? "DATA30-v0.2");
  const targetLabelIndices = makeTaskLabelIndices(model);
  const languageTagIndices = makeLanguageTagIndices(model);
  const plan = createTrainingPlanV2(validation.examples, config);
  const metrics = [];
  for (let epoch = 1; epoch <= config.epochs; epoch++) {
    const losses = Object.fromEntries(TASKS_V2.map(task => [task, []]));
    const accuracies = Object.fromEntries(TASKS_V2.map(task => [task, []]));
    const cursors = Object.fromEntries(TASKS_V2.map(task => [task, 0]));
    const taskExamples = Object.fromEntries(TASKS_V2.map(task => [
      task, validation.examples.filter(example => example.task === task)
    ]));
    for (const task of plan.schedule) {
      const rows = taskExamples[task];
      const cursor = cursors[task]++;
      const selected = rows[cursor % rows.length];
      const result = trainOneV2(model, vocabulary, selected, config, targetLabelIndices, languageTagIndices);
      losses[task].push(result.loss);
      accuracies[task].push(result.accuracy);
    }
    const taskMetrics = {};
    for (const task of TASKS_V2) {
      const values = losses[task];
      taskMetrics[task] = values.length ? {
        loss: Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(6)),
        accuracy: Number((accuracies[task].reduce((sum, value) => sum + value, 0) / accuracies[task].length).toFixed(6)),
        metricKind: CLASSIFICATION_TASKS_V2.includes(task) ? "tag-classification-accuracy" : "teacher-forced-token-accuracy",
        updates: values.length
      } : null;
    }
    metrics.push({ epoch, tasks: taskMetrics, activeTasks: [...plan.activeTasks] });
  }
  return {
    metadata: {
      engineId: ENGINE_ID_V2,
      engineVersion: ENGINE_VERSION_V2,
      architecture: "shared-sequence-aware-tanh-rnn-with-target-language-conditioned-task-specific-output-heads",
      trainedAt: new Date().toISOString(),
      trainingMode: plan.mode,
      activeTasks: [...plan.activeTasks],
      baseLanguageCount: validation.representedBaseLanguageCount,
      catalogBaseLanguageCount: validation.catalogBaseLanguageCount,
      targetTagCount: validation.representedExactTagCount,
      catalogExactTagCount: validation.catalogExactTagCount,
      representedBaseLanguages: validation.representedBaseLanguages,
      representedExactTags: validation.representedExactTags,
      coverageByTask: validation.coverageByTask,
      trainingExampleCount: validation.exampleCount,
      embeddingSize: config.embeddingSize,
      vocabularySize: vocabulary.tokens.length,
      epochs: config.epochs,
      learningRate: config.learningRate,
      gradientClipNorm: config.gradientClipNorm,
      seed: options.seed ?? "DATA30-v0.2",
      pretrainedWeights: false,
      trainingDataIsSynthetic: options.trainingDataIsSynthetic === true,
      trainingDataIncludesMachineDerivedProxies: options.trainingDataIncludesMachineDerivedProxies === true,
      limitations: [
        "Small experimental CPU model; not a production-scale language model.",
        "The recurrent encoder preserves token order but is not a Transformer or a long-context architecture.",
        "Classification heads are used for language and regional-tag recognition; other tasks have independent autoregressive decoders.",
        "Teacher-forced token accuracy and training loss do not demonstrate understanding, reasoning, fluency, or regional naturalness.",
        "Dataset rights, annotation validity, coverage, deduplication and independent evaluation must be audited separately."
      ]
    },
    vocabulary: vocabulary.tokens,
    model,
    metrics,
    trainingPlan: plan
  };
}
export function generateData30OutputV2(checkpoint, options = {}) {
  const { task, inputText, sourceLanguageTag = "und", targetLanguageTag, maxTokens = 48 } = options;
  if (!checkpoint?.model || !Array.isArray(checkpoint.vocabulary) || !TASKS_V2.includes(task)) throw new Error("Checkpoint o tarea inválidos.");
  if (typeof inputText !== "string" || !inputText.trim()) throw new Error("Entrada vacía.");
  const model = checkpoint.model;
  const d = model.embeddingSize;
  const vocabulary = checkpoint.vocabulary;
  const ids = new Map(vocabulary.map((token, index) => [token, index]));
  const taskIndex = TASKS_V2.indexOf(task);
  const sourceTokens = tokenizeV2(inputText, CLASSIFICATION_TASKS_V2.includes(task) ? "und" : sourceLanguageTag).slice(0, 128);
  const sourceIds = sourceTokens.map(token => ids.get(token) ?? 1);
  const encoded = encodeSequence(model, sourceIds, taskIndex);
  if (CLASSIFICATION_TASKS_V2.includes(task)) {
    const head = model.classifierHeads[task];
    const logits = new Float64Array(head.labels.length);
    for (let k = 0; k < logits.length; k++) {
      let score = head.bias[k];
      for (let j = 0; j < d; j++) score += head.weights[k][j] * encoded.hidden[j];
      logits[k] = score;
    }
    const probabilities = softmax(logits);
    let best = 0;
    for (let k = 1; k < probabilities.length; k++) if (probabilities[k] > probabilities[best]) best = k;
    return { task, predictedLanguageTag: head.labels[best], confidence: probabilities[best] };
  }
  const head = model.decoderHeads[task];
  const targetTag = targetLanguageTag ?? sourceLanguageTag;
  const tagIndex = model.languageTags.indexOf(targetTag);
  if (tagIndex < 0) throw new Error("El idioma destino no existe en el vocabulario del checkpoint: " + targetTag);
  const output = [];
  let previous = 2;
  for (let step = 0; step < Math.min(maxTokens, 256); step++) {
    const decoderInput = new Float64Array(d);
    for (let j = 0; j < d; j++) decoderInput[j] = encoded.hidden[j] + model.embeddings[previous][j] + model.languageEmbeddings[tagIndex][j];
    const logits = new Float64Array(model.vocabularySize);
    for (let k = 0; k < model.vocabularySize; k++) {
      let score = head.bias[k];
      for (let j = 0; j < d; j++) score += head.weights[k][j] * decoderInput[j];
      logits[k] = score;
    }
    const probabilities = softmax(logits);
    let best = 0;
    for (let k = 1; k < probabilities.length; k++) if (probabilities[k] > probabilities[best]) best = k;
    if (best === 3) break;
    output.push(vocabulary[best]);
    previous = best;
  }
  return { task, text: output.join(" ") };
}
export async function trainFromJsonlFileV2(inputPath, options = {}) {
  const absolute = resolve(inputPath);
  const info = await lstat(absolute);
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 || info.size > 256 * 1024 * 1024) {
    throw new Error("El JSONL debe ser un archivo regular, no vacío y menor de 256 MiB.");
  }
  const raw = await readFile(absolute, "utf8");
  const examples = raw.split(/\r?\n/u).filter(Boolean).map((line, index) => {
    try { return JSON.parse(line); }
    catch { throw new Error("JSONL inválido en línea " + (index + 1) + "."); }
  });
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const checkpoint = trainData30MultiTaskV2(examples, catalog, options);
  const root = resolve(options.outputDirectory ?? ROOT);
  await mkdir(root, { recursive: true, mode: 0o700 });
  const rootInfo = await lstat(root);
  if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) throw new Error("Workspace privado de checkpoints inválido.");
  const target = resolve(root, "data30-multitask-v2-" + Date.now() + ".json");
  const rel = relative(root, target);
  if (rel === ".." || rel.startsWith(".." + sep) || isAbsolute(rel)) throw new Error("Checkpoint fuera del workspace privado.");
  await writeFile(target, JSON.stringify(checkpoint, null, 2) + "\n", { encoding: "utf8", flag: "wx", mode: 0o600 });
  return { checkpointPath: target, metrics: checkpoint.metrics, metadata: checkpoint.metadata };
}
async function main(argv = process.argv.slice(2)) {
  if (argv.includes("--help")) {
    process.stdout.write("DATA-30 engine v0.2 experimental\nUso: node scripts/data30-multitask-neural-engine-v2.mjs <training.jsonl> [--epochs=N] [--embedding-size=N] [--max-vocabulary=N] [--max-source-tokens=N] [--max-target-tokens=N] [--learning-rate=N] [--require-all-tags] [--require-all-base-languages]\n");
    return;
  }
  const input = argv.find(value => !value.startsWith("--"));
  if (!input) throw new Error("Indica el JSONL privado de entrenamiento.");
  const numeric = (prefix, fallback) => {
    const found = argv.find(value => value.startsWith(prefix + "="));
    return found ? Number(found.slice(prefix.length + 1)) : fallback;
  };
  const result = await trainFromJsonlFileV2(input, {
    epochs: numeric("--epochs", DEFAULTS.epochs),
    embeddingSize: numeric("--embedding-size", DEFAULTS.embeddingSize),
    maxVocabulary: numeric("--max-vocabulary", DEFAULTS.maxVocabulary),
    maxSourceTokens: numeric("--max-source-tokens", DEFAULTS.maxSourceTokens),
    maxTargetTokens: numeric("--max-target-tokens", DEFAULTS.maxTargetTokens),
    learningRate: numeric("--learning-rate", DEFAULTS.learningRate),
    requireAllTasks: !argv.includes("--allow-task-subset"),
    requireAllTags: argv.includes("--require-all-tags"),
    requireAllBaseLanguages: argv.includes("--require-all-base-languages"),
    seed: argv.find(value => value.startsWith("--seed="))?.slice(7) ?? "DATA30-v0.2",
    trainingDataIsSynthetic: argv.includes("--synthetic-test-only"),
    trainingDataIncludesMachineDerivedProxies: argv.includes("--includes-machine-derived-proxies")
  });
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write("DATA-30 engine v0.2 FAILED: " + (error?.stack ?? String(error)) + "\n");
    process.exitCode = 1;
  });
}
