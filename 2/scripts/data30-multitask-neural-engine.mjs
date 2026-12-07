#!/usr/bin/env node
/**
 * DATA-30 shared multi-task neural engine (experimental v0.4).
 * Pure JavaScript CPU reference implementation; no pretrained weights or external
 * model are bundled. All nine objectives share embeddings and encoder weights.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

export const ENGINE_ID = "DATA30-SHARED-MULTITASK-NEURAL-ENGINE";
export const ENGINE_VERSION = "0.6.0-position-aware-pooled-encoder";
export const TASKS = Object.freeze([
  "language-recognition", "morphology", "syntax", "semantics", "context",
  "comprehension", "generation", "translation", "regional-variant"
]);
export const SPECIAL_TOKENS = Object.freeze(["<pad>", "<unk>", "<bos>", "<eos>"]);
const DEFAULTS = Object.freeze({ embeddingSize: 24, maxVocabulary: 2048, learningRate: 0.025, epochs: 8, maxTargetTokens: 96 });
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../.private-training-corpus/neural-engine");

const hash = value => createHash("sha256").update(value, "utf8").digest("hex");
function assertObject(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError(label + " debe ser un objeto.");
}
export function tokenize(text, languageTag) {
  if (typeof text !== "string" || !text.trim()) throw new Error("Cada ejemplo requiere texto de entrada no vacío.");
  if (typeof Intl.Segmenter === "function") {
    const segmenter = new Intl.Segmenter(languageTag, { granularity: "word" });
    return [...segmenter.segment(text.normalize("NFC"))].filter(x => x.isWordLike || !/^\s+$/u.test(x.segment)).map(x => x.segment.toLocaleLowerCase(languageTag));
  }
  return text.normalize("NFC").match(/[\p{L}\p{M}\p{N}]+|[^\s]/gu)?.map(x => x.toLocaleLowerCase(languageTag)) ?? [];
}

// Character n-grams preserve script and orthographic cues across languages that
// do not use whitespace-delimited words (e.g. Chinese, Japanese and Thai).
export function tokenizeClassification(text, languageTag = "und") {
  if (typeof text !== "string" || !text.trim()) throw new Error("Cada ejemplo de clasificación requiere texto no vacío.");
  const normalized = text.normalize("NFC").toLocaleLowerCase(languageTag);
  const graphemes = typeof Intl.Segmenter === "function"
    ? [...new Intl.Segmenter(languageTag, {granularity:"grapheme"}).segment(normalized)].map(x=>x.segment)
    : Array.from(normalized);
  const padded = ["^", ...graphemes, "$"];
  const features = [];
  for (let n=2;n<=4;n++) {
    for (let i=0;i+n<=padded.length;i++) {
      const gram=padded.slice(i,i+n).join("");
      if (!/^\s+$/u.test(gram)) features.push("char"+n+":"+gram);
    }
  }
  // Script indicators provide a robust low-data cue without claiming language identity.
  const scripts = [
    ["Latin",/\p{Script=Latin}/u],["Cyrillic",/\p{Script=Cyrillic}/u],
    ["Arabic",/\p{Script=Arabic}/u],["Devanagari",/\p{Script=Devanagari}/u],
    ["Bengali",/\p{Script=Bengali}/u],["Han",/\p{Script=Han}/u],
    ["Hiragana",/\p{Script=Hiragana}/u],["Katakana",/\p{Script=Katakana}/u],
    ["Hangul",/\p{Script=Hangul}/u],["Thai",/\p{Script=Thai}/u],
    ["Tamil",/\p{Script=Tamil}/u],["Hebrew",/\p{Script=Hebrew}/u],
    ["Greek",/\p{Script=Greek}/u]
  ];
  for (const [name,re] of scripts) if (re.test(normalized)) features.push("script:"+name);
  return features;
}
function seeded(seed) {
  let state = Number.parseInt(hash(seed).slice(0, 8), 16) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}
function zeros(rows, cols) { return Array.from({ length: rows }, () => new Float64Array(cols)); }
function softmax(logits) {
  let max = -Infinity;
  for (const x of logits) if (x > max) max = x;
  const values = new Float64Array(logits.length);
  let sum = 0;
  for (let i = 0; i < logits.length; i++) { values[i] = Math.exp(logits[i] - max); sum += values[i]; }
  if (!Number.isFinite(sum) || sum <= 0) throw new Error("Softmax produjo una normalización no finita.");
  for (let i = 0; i < values.length; i++) values[i] /= sum;
  return values;
}
function buildVocabulary(examples, options) {
  const counts = new Map();
  for (const ex of examples) {
    const classification = ex.task === "language-recognition" || ex.task === "regional-variant";
    const inputTokens = classification
      ? tokenizeClassification(ex.inputText, ex.sourceLanguageTag ?? ex.languageTag)
      : tokenize(ex.inputText, ex.sourceLanguageTag ?? ex.languageTag);
    const targetTokens = classification ? [] : tokenize(ex.targetText, ex.targetLanguageTag ?? ex.languageTag);
    const featureWeight = classification ? 4 : 1;
    for (const token of [...inputTokens, ...targetTokens]) counts.set(token, (counts.get(token) ?? 0) + featureWeight);
  }
  const ordered = [...counts].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0], "und")).slice(0, options.maxVocabulary - SPECIAL_TOKENS.length).map(x => x[0]);
  const tokens = [...SPECIAL_TOKENS, ...ordered];
  return { tokens, ids: new Map(tokens.map((token, i) => [token, i])) };
}
function initialize(vocabSize, options, seed, examples) {
  const random = seeded(seed), d = options.embeddingSize;
  const scale = 0.18;
  const matrix = (rows, cols) => Array.from({length:rows}, () => Float64Array.from({length:cols}, () => (random() * 2 - 1) * scale));
  return {
    embeddings: matrix(vocabSize, d),
    taskEmbeddings: matrix(TASKS.length, d),
    encoderWeights: matrix(d, d),
    encoderBias: new Float64Array(d),
    taskDecoderWeights: Array.from({ length: TASKS.length }, () => matrix(vocabSize, d)),
    taskDecoderBias: Array.from({ length: TASKS.length }, () => new Float64Array(vocabSize)),
    classifierLabels: Object.fromEntries(["language-recognition","regional-variant"].map(task => [task, [...new Set(examples.filter(x => x.task === task).map(x => x.targetText.trim()))].sort()])),
    classifierWeights: Object.fromEntries(["language-recognition","regional-variant"].map(task => [task, matrix(new Set(examples.filter(x => x.task === task).map(x => x.targetText.trim())).size, d)])),
    classifierBias: Object.fromEntries(["language-recognition","regional-variant"].map(task => [task, new Float64Array(new Set(examples.filter(x => x.task === task).map(x => x.targetText.trim())).size)])),
    embeddingSize: d,
    vocabularySize: vocabSize
  };
}
// This deterministic position bias breaks permutation invariance; it is not self-attention or a contextual sequence model.
export function sourcePositionWeights(tokenCount) {
  if (!Number.isSafeInteger(tokenCount) || tokenCount < 1) throw new Error("tokenCount debe ser un entero positivo.");
  if (tokenCount === 1) return [1];
  const raw = Array.from({length:tokenCount},(_,index)=>1 + index/(tokenCount-1));
  const total = raw.reduce((sum,value)=>sum+value,0);
  return raw.map(value=>value/total);
}
function forwardEncoder(model, sourceIds, taskIndex) {
  const d = model.embeddingSize, mean = new Float64Array(d);
  const sourceWeights = sourcePositionWeights(sourceIds.length);
  for (let position=0;position<sourceIds.length;position++) {
    const id=sourceIds[position],weight=sourceWeights[position];
    for (let j=0;j<d;j++) mean[j] += model.embeddings[id][j] * weight;
  }
  const combined = Float64Array.from(mean, (v,j) => v + model.taskEmbeddings[taskIndex][j]);
  const hidden = new Float64Array(d);
  for (let i=0;i<d;i++) {
    let sum = model.encoderBias[i];
    for (let j=0;j<d;j++) sum += model.encoderWeights[i][j] * combined[j];
    hidden[i] = Math.tanh(sum);
  }
  return { mean, combined, hidden, sourceWeights };
}
function trainClassificationOne(model, vocab, example, options, taskIndex) {
  const task = example.task, labels = model.classifierLabels[task];
  const label = example.targetText.trim();
  const expected = labels.indexOf(label);
  if (expected < 0) throw new Error("Etiqueta de clasificación fuera del catálogo para " + task + ": " + label);
  const sourceLanguageTag = example.sourceLanguageTag ?? example.languageTag;
  const source = tokenizeClassification(example.inputText, sourceLanguageTag).map(t => vocab.ids.get(t) ?? 1);
  if (!source.length) throw new Error("Ejemplo de clasificación sin tokens de entrada.");
  const { combined, hidden, sourceWeights } = forwardEncoder(model, source, taskIndex);
  const weights = model.classifierWeights[task], bias = model.classifierBias[task];
  const logits = new Float64Array(labels.length);
  for (let k=0;k<labels.length;k++) {
    let score = bias[k];
    for (let j=0;j<model.embeddingSize;j++) score += weights[k][j] * hidden[j];
    logits[k] = score;
  }
  const probabilities = softmax(logits);
  const loss = -Math.log(Math.max(probabilities[expected], 1e-12));
  const hiddenGradient = new Float64Array(model.embeddingSize);
  const encoderWeightsBeforeUpdate = model.encoderWeights.map(row => Float64Array.from(row));
  const rate = options.learningRate;
  for (let k=0;k<labels.length;k++) {
    const gradient = probabilities[k] - (k === expected ? 1 : 0);
    bias[k] -= rate * gradient;
    for (let j=0;j<model.embeddingSize;j++) {
      hiddenGradient[j] += gradient * weights[k][j];
      weights[k][j] -= rate * gradient * hidden[j];
    }
  }
  const preActivationGradient = new Float64Array(model.embeddingSize);
  for (let j=0;j<model.embeddingSize;j++) preActivationGradient[j] = hiddenGradient[j] * (1 - hidden[j] * hidden[j]);
  const taskGradient = new Float64Array(model.embeddingSize);
  const embeddingGradient = zeros(model.vocabularySize, model.embeddingSize);
  for (let i=0;i<model.embeddingSize;i++) {
    model.encoderBias[i] -= rate * preActivationGradient[i];
    for (let j=0;j<model.embeddingSize;j++) {
      model.encoderWeights[i][j] -= rate * preActivationGradient[i] * combined[j];
      const contribution = encoderWeightsBeforeUpdate[i][j] * preActivationGradient[i];
      taskGradient[j] += contribution;
      for (let position=0;position<source.length;position++) embeddingGradient[source[position]][j] += contribution * sourceWeights[position];
    }
  }
  for (let j=0;j<model.embeddingSize;j++) model.taskEmbeddings[taskIndex][j] -= rate * taskGradient[j];
  for (let id=0;id<model.vocabularySize;id++) for (let j=0;j<model.embeddingSize;j++) {
    if (embeddingGradient[id][j] !== 0) model.embeddings[id][j] -= rate * embeddingGradient[id][j];
  }
  return loss;
}
function trainOne(model, vocab, example, options) {
  const taskIndex = TASKS.indexOf(example.task);
  if (example.task === "language-recognition" || example.task === "regional-variant") return trainClassificationOne(model, vocab, example, options, taskIndex);
  const sourceLanguageTag = example.sourceLanguageTag ?? example.languageTag;
  const targetLanguageTag = example.targetLanguageTag ?? example.languageTag;
  const source = tokenize(example.inputText, sourceLanguageTag).map(t => vocab.ids.get(t) ?? 1);
  const target = [...tokenize(example.targetText, targetLanguageTag), 3].map(t => vocab.ids.get(t) ?? 1).slice(0, options.maxTargetTokens + 1);
  if (!source.length || !target.length) throw new Error("Ejemplo sin tokens después de tokenización.");
  const { combined, hidden, sourceWeights } = forwardEncoder(model, source, taskIndex);
  const d = model.embeddingSize, v = model.vocabularySize;
  const hiddenGradient = new Float64Array(d);
  // Freeze every parameter read by this example's forward pass. Accumulate all
  // gradients first; apply the optimizer step only after the complete backward pass.
  // These arrays are read-only during forward/backward. The optimizer step is
  // applied only after every gradient has been accumulated, so full matrix
  // copies per example are unnecessary and made CPU training prohibitively slow.
  const decoderWeightsBeforeUpdate = model.taskDecoderWeights[taskIndex];
  const decoderBiasBeforeUpdate = model.taskDecoderBias[taskIndex];
  const encoderWeightsBeforeUpdate = model.encoderWeights;
  const embeddingsBeforeUpdate = model.embeddings;
  const decoderWeightGradient = zeros(v, d);
  const decoderBiasGradient = new Float64Array(v);
  const embeddingGradient = zeros(v, d);
  const encoderWeightGradient = zeros(d, d);
  const encoderBiasGradient = new Float64Array(d);
  const taskEmbeddingGradient = new Float64Array(d);
  let loss = 0;
  let previous = 2;
  for (let step=0;step<target.length;step++) {
    const state = new Float64Array(d);
    for (let j=0;j<d;j++) state[j] = hidden[j] + embeddingsBeforeUpdate[previous][j];
    const logits = new Float64Array(v);
    for (let k=0;k<v;k++) {
      let score = decoderBiasBeforeUpdate[k];
      for (let j=0;j<d;j++) score += decoderWeightsBeforeUpdate[k][j] * state[j];
      logits[k] = score;
    }
    const probabilities = softmax(logits), expected = target[step];
    loss -= Math.log(Math.max(probabilities[expected], 1e-12));
    const stateGradient = new Float64Array(d);
    for (let k=0;k<v;k++) {
      const gradient = probabilities[k] - (k === expected ? 1 : 0);
      decoderBiasGradient[k] += gradient / target.length;
      for (let j=0;j<d;j++) {
        stateGradient[j] += gradient * decoderWeightsBeforeUpdate[k][j] / target.length;
        decoderWeightGradient[k][j] += gradient * state[j] / target.length;
      }
    }
    for (let j=0;j<d;j++) {
      hiddenGradient[j] += stateGradient[j];
      embeddingGradient[previous][j] += stateGradient[j];
    }
    previous = expected;
  }
  const preActivationGradient = new Float64Array(d);
  for (let j=0;j<d;j++) preActivationGradient[j] = hiddenGradient[j] * (1 - hidden[j] * hidden[j]);
  for (let i=0;i<d;i++) {
    encoderBiasGradient[i] = preActivationGradient[i];
    for (let j=0;j<d;j++) {
      encoderWeightGradient[i][j] = preActivationGradient[i] * combined[j];
      const contribution = encoderWeightsBeforeUpdate[i][j] * preActivationGradient[i];
      taskEmbeddingGradient[j] += contribution;
      for (let position=0;position<source.length;position++) embeddingGradient[source[position]][j] += contribution * sourceWeights[position];
    }
  }
  // Single optimizer application: no parameter used in the forward/backward
  // calculation above is mutated until all gradients for this example exist.
  const rate = options.learningRate;
  for (let k=0;k<v;k++) {
    model.taskDecoderBias[taskIndex][k] -= rate * decoderBiasGradient[k];
    for (let j=0;j<d;j++) model.taskDecoderWeights[taskIndex][k][j] -= rate * decoderWeightGradient[k][j];
  }
  for (let i=0;i<d;i++) {
    model.encoderBias[i] -= rate * encoderBiasGradient[i];
    for (let j=0;j<d;j++) model.encoderWeights[i][j] -= rate * encoderWeightGradient[i][j];
  }
  for (let j=0;j<d;j++) model.taskEmbeddings[taskIndex][j] -= rate * taskEmbeddingGradient[j];
  for (let id=0;id<v;id++) for (let j=0;j<d;j++) {
    if (embeddingGradient[id][j] !== 0) model.embeddings[id][j] -= rate * embeddingGradient[id][j];
  }
  return loss / target.length;
}
function normalizeOptions(options = {}) {
  const merged = { ...DEFAULTS, ...options };
  for (const key of ["embeddingSize","maxVocabulary","epochs","maxTargetTokens"]) {
    if (!Number.isSafeInteger(merged[key]) || merged[key] < 1 || merged[key] > (key === "maxVocabulary" ? 10000 : 512)) throw new Error("Configuración inválida: " + key);
  }
  if (typeof merged.learningRate !== "number" || !Number.isFinite(merged.learningRate) || merged.learningRate <= 0 || merged.learningRate > 0.5) throw new Error("learningRate fuera del rango permitido.");
  return merged;
}
export function validateTrainingExamples(examples, catalog, { requireAllTasks = true, requireAllTags = false, requireAllBaseLanguages = false } = {}) {
  if (!Array.isArray(examples) || !examples.length) throw new Error("Se requiere un conjunto de entrenamiento no vacío.");
  const allowedTags = new Set(catalog.targets.map(x => x.languageTag));
  const baseByTag = new Map(catalog.targets.map(x => [x.languageTag, x.baseLanguage]));
  const expectedBaseLanguages = new Set(catalog.packages?.keys?.() ?? catalog.targets.map(x => x.baseLanguage));
  const foundTasks = new Set(), foundTags = new Set();
  const foundSourceBaseByTask = new Map(TASKS.map(task => [task, new Set()]));
  const foundTargetBaseByTask = new Map(TASKS.map(task => [task, new Set()]));
  const foundRegionalTags = new Set();
  const normalized = examples.map((item, index) => {
    assertObject(item, "Ejemplo " + index);
    if (!TASKS.includes(item.task)) throw new Error("Tarea no admitida en ejemplo " + index + ".");
    const sourceLanguageTag = item.sourceLanguageTag ?? item.languageTag;
    const targetLanguageTag = item.targetLanguageTag ?? item.languageTag;
    if (typeof sourceLanguageTag !== "string" || !allowedTags.has(sourceLanguageTag) || typeof targetLanguageTag !== "string" || !allowedTags.has(targetLanguageTag)) throw new Error("El ejemplo " + index + " debe usar tags de origen y destino exactos del catálogo DATA-30.");
    if (typeof item.inputText !== "string" || !item.inputText.trim() || typeof item.targetText !== "string" || !item.targetText.trim()) throw new Error("El ejemplo " + index + " requiere inputText y targetText.");
    const sourceBase = baseByTag.get(sourceLanguageTag), targetBase = baseByTag.get(targetLanguageTag);
    foundTasks.add(item.task); foundTags.add(sourceLanguageTag); foundTags.add(targetLanguageTag);
    foundSourceBaseByTask.get(item.task).add(sourceBase); foundTargetBaseByTask.get(item.task).add(targetBase);
    if (item.task === "language-recognition" && item.targetText.trim() !== sourceBase) throw new Error("La etiqueta language-recognition debe coincidir con el idioma base de origen en ejemplo " + index + ".");
    if (item.task === "regional-variant" && item.targetText.trim() !== sourceLanguageTag) throw new Error("La etiqueta regional-variant debe coincidir con el tag BCP-47 exacto de origen en ejemplo " + index + ".");
    if (item.task === "regional-variant" && sourceLanguageTag !== sourceBase) foundRegionalTags.add(sourceLanguageTag);
    return Object.freeze({ task:item.task, languageTag:sourceLanguageTag, sourceLanguageTag, targetLanguageTag, inputText:item.inputText.normalize("NFC"), targetText:item.targetText.normalize("NFC") });
  });
  if (requireAllTasks) {
    const missing = TASKS.filter(task => !foundTasks.has(task));
    if (missing.length) throw new Error("Entrenamiento multitarea incompleto; faltan tareas: " + missing.join(", "));
  }
  if (requireAllTags) {
    const missing = catalog.targets.map(x=>x.languageTag).filter(tag=>!foundTags.has(tag));
    if (missing.length) throw new Error("Cobertura de entrenamiento incompleta; faltan tags: " + missing.join(", "));
  }
  if (requireAllBaseLanguages) {
    const missing = [];
    for (const task of TASKS.filter(task => task !== "regional-variant")) {
      const foundSource = foundSourceBaseByTask.get(task), foundTarget = foundTargetBaseByTask.get(task);
      for (const base of expectedBaseLanguages) {
        if (!foundSource.has(base)) missing.push(task + " source:" + base);
        if (!foundTarget.has(base)) missing.push(task + " target:" + base);
      }
    }
    if (missing.length) throw new Error("Cobertura de idiomas base incompleta; faltan idiomas en tareas: " + missing.join(", "));
    if (!foundTasks.has("regional-variant") || foundRegionalTags.size === 0) throw new Error("La tarea regional-variant requiere al menos un tag regional exacto documentado por la fuente.");
  }
  const observedBaseLanguages = new Set();
  for (const map of [foundSourceBaseByTask,foundTargetBaseByTask]) for (const tags of map.values()) for (const base of tags) observedBaseLanguages.add(base);
  return Object.freeze({
    examples:Object.freeze(normalized),taskCount:foundTasks.size,tagCount:foundTags.size,
    baseLanguageCount:observedBaseLanguages.size,regionalTagCount:foundRegionalTags.size,
    exampleCount:normalized.length
  });
}
export function createTrainingPlan(examples, options = {}) {
  const byTask = Object.fromEntries(TASKS.map(task => [task, examples.filter(x => x.task === task).length]));
  const activeTasks = TASKS.filter(task => byTask[task] > 0);
  const maximum = Math.max(...activeTasks.map(task => byTask[task]));
  // Equalize optimizer updates per active task. Smaller task datasets are
  // cycled deterministically; metrics remain per task and report update counts.
  const schedule = [];
  for (let i=0;i<maximum;i++) for (const task of activeTasks) schedule.push(task);
  return Object.freeze({ mode:activeTasks.length === TASKS.length ? "shared-parameter-multitask" : "shared-parameter-task-subset", taskOrder:Object.freeze([...activeTasks]), activeTasks:Object.freeze([...activeTasks]), schedule:Object.freeze(schedule), examplesByTask:Object.freeze(byTask), updatesPerTaskPerEpoch:maximum, epochs:options.epochs ?? DEFAULTS.epochs });
}
export function trainData30MultiTask(examples, catalog, options = {}) {
  const config = normalizeOptions(options);
  const validation = validateTrainingExamples(examples, catalog, { requireAllTasks: options.requireAllTasks !== false, requireAllTags: options.requireAllTags === true, requireAllBaseLanguages: options.requireAllBaseLanguages === true });
  const vocab = buildVocabulary(validation.examples, config);
  const model = initialize(vocab.tokens.length, config, options.seed ?? "DATA30-v0.3", validation.examples);
  const plan = createTrainingPlan(validation.examples, config);
  const metrics = [];
  for (let epoch=1;epoch<=config.epochs;epoch++) {
    const losses = Object.fromEntries(TASKS.map(task => [task, []]));
    const cursors = Object.fromEntries(TASKS.map(task => [task, 0]));
    const examplesByTask = Object.fromEntries(TASKS.map(task => [task, validation.examples.filter(item=>item.task===task)]));
    for (const task of plan.schedule) {
      // Every task updates the same encoder/embedding/decoder parameters in one epoch.
      const cursor = cursors[task]++;
      const selected = examplesByTask[task][cursor % examplesByTask[task].length];
      const loss = trainOne(model, vocab, selected, config);
      losses[task].push(loss);
    }
    const taskLosses = Object.fromEntries(TASKS.map(task => [task, losses[task].length ? Number((losses[task].reduce((sum,x)=>sum+x,0) / losses[task].length).toFixed(6)) : null]));
    const activeLosses = plan.activeTasks.map(task => taskLosses[task]);
    metrics.push({epoch, taskLosses, activeTasks:[...plan.activeTasks], updatesByTask:Object.fromEntries(plan.activeTasks.map(task=>[task,losses[task].length])), meanLoss:Number((activeLosses.reduce((a,b)=>a+b,0)/activeLosses.length).toFixed(6))});
  }
  return {
    metadata:{engineId:ENGINE_ID,engineVersion:ENGINE_VERSION,trainedAt:new Date().toISOString(),trainingMode:plan.mode,activeTasks:[...plan.activeTasks],taskOrder:[...plan.activeTasks],baseLanguageCount:catalog.baseLanguageCount,targetVariantCount:catalog.targetVariantCount,observedTrainingTags:validation.tagCount,observedBaseLanguages:validation.baseLanguageCount,observedRegionalTags:validation.regionalTagCount,trainingExampleCount:validation.exampleCount,classifierFeatureRepresentation:"NFC grapheme character n-grams of lengths 2-4 plus Unicode script indicators",encoderRepresentation:"position-weighted token-embedding pooling with trainable shared tanh projection",embeddingSize:config.embeddingSize,vocabularySize:vocab.tokens.length,epochs:config.epochs,learningRate:config.learningRate,seed:options.seed ?? "DATA30-v0.3",corpusProvenance:options.corpusProvenance ?? "not-specified-by-caller",pretrainedWeights:false,trainingDataIsSynthetic:options.trainingDataIsSynthetic === true,trainingDataIncludesMachineDerivedProxies:options.trainingDataIncludesMachineDerivedProxies === true,supervisionProfile:options.supervisionProfile ?? "not-specified-by-caller",classifierLabelCounts:Object.fromEntries(Object.entries(model.classifierLabels).map(([task,labels])=>[task,labels.length])),classifierDiscriminability:Object.fromEntries(Object.entries(model.classifierLabels).map(([task,labels])=>[task,labels.length>=2?"multiple-observed-classes":labels.length===1?"single-class-not-discriminative":"no-observed-class"])),taskHeads:{classification:["language-recognition","regional-variant"],genericAutoregressiveSequence:["morphology","syntax","semantics","context","comprehension","generation","translation"],blocked:[]},objectiveLimitations:["Only language-recognition and regional-variant currently use categorical cross-entropy classification heads.","The other seven tasks currently share the same autoregressive token objective; separate output matrices do not make their loss functions task-expert.","Morphology, syntax, semantics, context, comprehension and translation require further objective-specific formulations and held-out evaluations."],limitations:["Experimental compact CPU reference network with position-weighted pooled encoding; not a production-scale language model or attention-based transformer.","Quality depends on task-labelled examples; raw sentences alone do not supervise all nine objectives.","No claim of competence for any language or variant is made by training completion.","No external pretrained weights are loaded."]},
    vocabulary:vocab.tokens,
    model,
    metrics,
    trainingPlan:plan
  };
}
export function generateData30Text(checkpoint, { task, languageTag, sourceLanguageTag = languageTag, targetLanguageTag = languageTag, inputText, maxTokens = 48 } = {}) {
  if (!checkpoint?.model || !Array.isArray(checkpoint.vocabulary) || !TASKS.includes(task)) throw new Error("Checkpoint o tarea inválidos.");
  if (!checkpoint.metadata?.activeTasks?.includes(task)) throw new Error("La tarea no fue entrenada en este checkpoint: " + task);
  const options = normalizeOptions({embeddingSize:checkpoint.model.embeddingSize,maxVocabulary:checkpoint.vocabulary.length,epochs:1,maxTargetTokens:maxTokens,learningRate:0.01});
  const ids = new Map(checkpoint.vocabulary.map((token,i)=>[token,i]));
  const taskIndex=TASKS.indexOf(task), model=checkpoint.model, d=model.embeddingSize, v=model.vocabularySize;
  const classification = task === "language-recognition" || task === "regional-variant";
  const source = (classification ? tokenizeClassification(inputText, sourceLanguageTag) : tokenize(inputText, sourceLanguageTag)).map(token=>ids.get(token)??1);
  if (!source.length) throw new Error("Entrada vacía.");
  const {hidden}=forwardEncoder(model,source,taskIndex);
  if (task === "language-recognition" || task === "regional-variant") {
    const labels=model.classifierLabels[task], weights=model.classifierWeights[task], bias=model.classifierBias[task];
    if (!Array.isArray(labels) || labels.length < 2) throw new Error("La cabeza clasificadora requiere al menos dos clases observadas: " + task);
    const logits=Float64Array.from(labels,(_,k)=>{let score=bias[k];for(let j=0;j<d;j++)score+=weights[k][j]*hidden[j];return score;});
    const probabilities=softmax(logits);let best=0;for(let i=1;i<probabilities.length;i++)if(probabilities[i]>probabilities[best])best=i;
    return labels[best];
  }
  const output=[]; let previous=2;
  for(let step=0;step<Math.min(maxTokens,options.maxTargetTokens);step++){
    const logits=new Float64Array(v);
    for(let k=0;k<v;k++){let score=model.taskDecoderBias[taskIndex][k];for(let j=0;j<d;j++)score+=model.taskDecoderWeights[taskIndex][k][j]*(hidden[j]+model.embeddings[previous][j]);logits[k]=score;}
    const probabilities=softmax(logits);let best=0;for(let i=1;i<v;i++)if(probabilities[i]>probabilities[best])best=i;
    if(best===3)break;
    output.push(checkpoint.vocabulary[best]);previous=best;
  }
  return output.join(" ");
}
export function evaluateData30MultiTask(checkpoint, examples, catalog, { split = "held-out" } = {}) {
  if (!checkpoint?.model || !Array.isArray(checkpoint.vocabulary)) throw new Error("Checkpoint inválido para evaluación.");
  const validation = validateTrainingExamples(examples, catalog, { requireAllTasks: false });
  const model = checkpoint.model, vocabulary = checkpoint.vocabulary;
  const ids = new Map(vocabulary.map((token, index) => [token, index]));
  const accumulators = Object.fromEntries(TASKS.map(task => [task, { examples: 0, loss: 0, units: 0, correct: 0, exact: 0, unseenLabels: 0, confusionMatrix: null }]));
  const directionAccumulators = new Map();
  for (const example of validation.examples) {
    const task = example.task;
    if (!checkpoint.metadata?.activeTasks?.includes(task)) throw new Error("No se puede evaluar una tarea ausente del checkpoint: " + task);
    const taskIndex = TASKS.indexOf(task), classification = task === "language-recognition" || task === "regional-variant";
    const source = (classification ? tokenizeClassification(example.inputText, example.sourceLanguageTag) : tokenize(example.inputText, example.sourceLanguageTag)).map(token => ids.get(token) ?? 1);
    if (!source.length) throw new Error("Ejemplo de evaluación sin tokens de entrada.");
    const { hidden } = forwardEncoder(model, source, taskIndex);
    const stats = accumulators[task];
    stats.examples++;
    let directionStats = null;
    if (task === "translation") {
      const direction = (example.sourceLanguageTag ?? example.languageTag) + "->" + (example.targetLanguageTag ?? example.languageTag);
      if (!directionAccumulators.has(direction)) directionAccumulators.set(direction, {examples:0,loss:0,units:0,correct:0,exact:0});
      directionStats = directionAccumulators.get(direction);
      directionStats.examples++;
    }
    if (task === "language-recognition" || task === "regional-variant") {
      const labels = model.classifierLabels[task], expected = labels.indexOf(example.targetText.trim());
      if (expected < 0) { stats.unseenLabels++; continue; }
      const weights = model.classifierWeights[task], bias = model.classifierBias[task], logits = new Float64Array(labels.length);
      for (let k = 0; k < labels.length; k++) {
        let score = bias[k];
        for (let j = 0; j < model.embeddingSize; j++) score += weights[k][j] * hidden[j];
        logits[k] = score;
      }
      const probabilities = softmax(logits);
      let best = 0;
      for (let k = 1; k < probabilities.length; k++) if (probabilities[k] > probabilities[best]) best = k;
      if (!stats.confusionMatrix) stats.confusionMatrix = {
        labels: [...labels],
        counts: labels.map(() => labels.map(() => 0))
      };
      stats.confusionMatrix.counts[expected][best]++;
      stats.loss += -Math.log(Math.max(probabilities[expected], 1e-12));
      stats.units++;
      if (best === expected) { stats.correct++; stats.exact++; }
      continue;
    }
    const targetTag = example.targetLanguageTag;
    const target = [...tokenize(example.targetText, targetTag), SPECIAL_TOKENS[3]].map(token => ids.get(token) ?? 1);
    let previous = 2, exact = true;
    for (const expected of target) {
      const logits = new Float64Array(model.vocabularySize);
      for (let k = 0; k < model.vocabularySize; k++) {
        let score = model.taskDecoderBias[taskIndex][k];
        for (let j = 0; j < model.embeddingSize; j++) score += model.taskDecoderWeights[taskIndex][k][j] * (hidden[j] + model.embeddings[previous][j]);
        logits[k] = score;
      }
      const probabilities = softmax(logits);
      let best = 0;
      for (let k = 1; k < probabilities.length; k++) if (probabilities[k] > probabilities[best]) best = k;
      const tokenLoss = -Math.log(Math.max(probabilities[expected], 1e-12));
      stats.loss += tokenLoss;
      stats.units++;
      if (directionStats) { directionStats.loss += tokenLoss; directionStats.units++; }
      if (best === expected) {
        stats.correct++;
        if (directionStats) directionStats.correct++;
      } else exact = false;
      previous = expected;
    }
    if (exact) {
      stats.exact++;
      if (directionStats) directionStats.exact++;
    }
  }
  const perTask = {};
  for (const task of TASKS) {
    const s = accumulators[task];
    if (!s.examples) continue;
    const classification = s.confusionMatrix;
    let macroF1 = null, balancedAccuracy = null, perClassMetrics = null;
    if (classification) {
      perClassMetrics = classification.labels.map((label, index) => {
        const truePositive = classification.counts[index][index];
        const support = classification.counts[index].reduce((sum, value) => sum + value, 0);
        const predicted = classification.counts.reduce((sum, row) => sum + row[index], 0);
        const precision = predicted ? truePositive / predicted : 0;
        const recall = support ? truePositive / support : 0;
        const denominator = precision + recall;
        const f1 = denominator ? (2 * precision * recall) / denominator : 0;
        return {
          label, support, predicted,
          precision: Number(precision.toFixed(6)),
          recall: Number(recall.toFixed(6)),
          f1: Number(f1.toFixed(6))
        };
      });
      const f1Scores = perClassMetrics.map(item => item.f1);
      const supportedClasses = perClassMetrics.filter(item => item.support > 0);
      macroF1 = f1Scores.length ? Number((f1Scores.reduce((sum, value) => sum + value, 0) / f1Scores.length).toFixed(6)) : null;
      balancedAccuracy = supportedClasses.length
        ? Number((supportedClasses.reduce((sum, item) => sum + item.recall, 0) / supportedClasses.length).toFixed(6))
        : null;
    }
    perTask[task] = {
      examples: s.examples,
      scoredUnits: s.units,
      meanLoss: s.units ? Number((s.loss / s.units).toFixed(6)) : null,
      accuracy: s.units ? Number((s.correct / s.units).toFixed(6)) : null,
      exactMatchRate: s.units ? Number((s.exact / s.examples).toFixed(6)) : null,
      unseenLabels: s.unseenLabels,
      ...(classification ? { macroF1, balancedAccuracy, perClassMetrics, confusionMatrix: classification } : {})
    };
  }
  const perLanguageDirection = Object.fromEntries([...directionAccumulators.entries()].sort(([a],[b])=>a.localeCompare(b,"und")).map(([direction,s])=>[direction,{
    examples:s.examples,scoredUnits:s.units,
    meanLoss:s.units?Number((s.loss/s.units).toFixed(6)):null,
    tokenAccuracy:s.units?Number((s.correct/s.units).toFixed(6)):null,
    exactMatchRate:s.examples?Number((s.exact/s.examples).toFixed(6)):null
  }]));
  return {
    status: "HELD_OUT_TEACHER_FORCED_EVALUATION_NOT_PROOF_OF_COMPETENCE",
    split,
    exampleCount: validation.exampleCount,
    activeTasks: Object.keys(perTask),
    perTask,
    ...(Object.keys(perLanguageDirection).length ? {perLanguageDirection} : {}),
    limitations: [
      "Sequence metrics are teacher-forced token loss/accuracy, not free-generation quality.",
      "Classification metrics cover only labels already observed in training; unseen labels are counted and not scored.",
      "Small or imbalanced held-out sets do not establish language competence, reasoning or general comprehension.",
      "Evaluation does not update model parameters."
    ]
  };
}
export async function trainFromJsonlFile(inputPath, options = {}) {
  const absolute=resolve(inputPath), info=await lstat(absolute);
  if(info.isSymbolicLink()||!info.isFile()||info.size<=0||info.size>256*1024*1024)throw new Error("El archivo de ejemplos debe ser regular, no vacío y menor de 256 MiB.");
  const raw=await readFile(absolute,"utf8");
  const examples=raw.split(/\r?\n/u).filter(Boolean).map((line,index)=>{try{return JSON.parse(line);}catch{throw new Error("JSONL inválido en línea "+(index+1)+".");}});
  const catalog=await loadArea2SourceCorpusTargetCatalog();
  const checkpoint=trainData30MultiTask(examples,catalog,options);
  const evaluation = {};
  for (const split of ["dev","test"]) {
    const validationPath = options[split+"File"];
    if (!validationPath) continue;
    const validationAbsolute = resolve(validationPath), validationInfo = await lstat(validationAbsolute);
    if (validationInfo.isSymbolicLink() || !validationInfo.isFile() || validationInfo.size <= 0 || validationInfo.size > 256*1024*1024) throw new Error("El archivo "+split+" debe ser regular, no vacío y menor de 256 MiB.");
    const validationRaw = await readFile(validationAbsolute,"utf8");
    const validationExamples = validationRaw.split(/\r?\n/u).filter(Boolean).map((line,index)=>{try{return JSON.parse(line);}catch{throw new Error("JSONL inválido en "+split+":"+ (index+1));}});
    evaluation[split] = evaluateData30MultiTask(checkpoint, validationExamples, catalog, {split});
  }
  const root=resolve(options.outputDirectory??ROOT);
  await mkdir(root,{recursive:true,mode:0o700});
  const rootInfo=await lstat(root);if(rootInfo.isSymbolicLink()||!rootInfo.isDirectory())throw new Error("La carpeta privada de checkpoints no es segura.");
  const target=resolve(root,"data30-multitask-"+Date.now()+".json");
  const rel=relative(root,target);if(rel===".."||rel.startsWith(".."+sep)||isAbsolute(rel))throw new Error("Ruta de checkpoint fuera del workspace.");
  await writeFile(target,JSON.stringify(checkpoint,null,2)+"\n",{encoding:"utf8",flag:"wx",mode:0o600});
  return {checkpointPath:target,metrics:checkpoint.metrics,metadata:checkpoint.metadata,evaluation};
}
async function main(argv=process.argv.slice(2)){
  if(argv.includes("--help")){process.stdout.write("Uso: node scripts/data30-multitask-neural-engine.mjs <training-examples.jsonl> [--epochs=N] [--embedding-size=N] [--max-vocabulary=N] [--max-target-tokens=N] [--learning-rate=N] [--allow-task-subset] [--require-all-tags] [--require-all-base-languages] [--dev-file=PATH] [--test-file=PATH]\nPor defecto exige las nueve tareas. --require-all-base-languages exige cobertura de los 30 idiomas base en cada objetivo (regional-variant requiere tags regionales exactos disponibles). --require-all-tags mantiene la comprobación estricta de los 97 tags.\n");return;}
  const input=argv.find(x=>!x.startsWith("--"));if(!input)throw new Error("Indica el JSONL privado de ejemplos multitarea.");
  const epochsArg=argv.find(x=>x.startsWith("--epochs="));
  const numericOption=(prefix,fallback)=>{const value=argv.find(x=>x.startsWith(prefix+"="));return value?Number(value.slice(prefix.length+1)):fallback;};
  const result=await trainFromJsonlFile(input,{epochs:epochsArg?Number(epochsArg.slice(9)):DEFAULTS.epochs,embeddingSize:numericOption("--embedding-size",DEFAULTS.embeddingSize),maxVocabulary:numericOption("--max-vocabulary",DEFAULTS.maxVocabulary),maxTargetTokens:numericOption("--max-target-tokens",DEFAULTS.maxTargetTokens),learningRate:numericOption("--learning-rate",DEFAULTS.learningRate),requireAllTasks:!argv.includes("--allow-task-subset"),requireAllTags:argv.includes("--require-all-tags"),requireAllBaseLanguages:argv.includes("--require-all-base-languages"),seed:argv.find(x=>x.startsWith("--seed="))?.slice(7)??"DATA30-v0.1",corpusProvenance:argv.find(x=>x.startsWith("--provenance="))?.slice(13)??"not-specified-by-caller",devFile:argv.find(x=>x.startsWith("--dev-file="))?.slice(11),testFile:argv.find(x=>x.startsWith("--test-file="))?.slice(12),trainingDataIncludesMachineDerivedProxies:argv.includes("--includes-machine-derived-proxies"),supervisionProfile:argv.find(x=>x.startsWith("--supervision-profile="))?.slice(22)??"not-specified-by-caller"});
  process.stdout.write(JSON.stringify(result,null,2)+"\n");
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(error=>{process.stderr.write((error?.stack??String(error))+"\n");process.exitCode=1;});
