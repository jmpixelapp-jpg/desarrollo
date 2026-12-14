#!/usr/bin/env node
/**
 * DATA-30 auxiliary neural head — supervised MASSIVE intent classifier.
 * One-hidden-layer character-ngram embedding MLP; train only on MASSIVE train,
 * select no hyperparameters from test, report validation and held-out test.
 * The JSON model contains weights/labels/attribution only, never utterances.
 */
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import { LOCALE_TO_TARGET } from "./acquire-massive-1.1-auxiliary.mjs";
import { trainMassiveSlotPresenceHead } from "./train-massive-slot-presence-neural-head.mjs";
import { createNeuralTrainingCheckpointStore } from "./neural-training-checkpoint-store.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const PRIVATE_ROOT = resolve(process.env.AREA2_MASSIVE_PRIVATE_ROOT || resolve(HERE, "../.private-training-corpus/massive-1.1"));
export const DEFAULT_INPUT = resolve(PRIVATE_ROOT, "prepared-intent-slot-training.jsonl");
export const DEFAULT_OUTPUT = PRIVATE_ROOT;
export const VOCAB_SIZE = 8192;
export const FEATURE_LIMIT = 24;
export const EMBEDDING_DIM = 24;
export const HIDDEN_DIM = 48;
export const MAX_CLASSES = 128;
export const SOURCE_LICENSE = "CC-BY-4.0";
export const SOURCE_ATTRIBUTION = "FitzGerald et al. (2023), MASSIVE, ACL 2023; Amazon.com Inc. or its affiliates; CC BY 4.0.";

function invariant(value, message) { if (!value) throw new Error("MASSIVE neural intent head: " + message); }
const within = (root, path) => {
  const rel = relative(root, path);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
};
const sha256 = value => createHash("sha256").update(value).digest("hex");
async function sha256File(path) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest("hex");
}
function headCheckpointFingerprint(task, sourceArchiveSha256, preparedDataSha256, config, meta) {
  return sha256(JSON.stringify({
    task, sourceArchiveSha256, preparedDataSha256, config,
    intentLabels: meta.intentLabels, slotLabels: meta.slotLabels ?? null,
    locales: meta.locales, splitCounts: meta.counts
  }));
}
function restoreFloat32(values, expectedLength, label) {
  invariant(Array.isArray(values) && values.length === expectedLength &&
    values.every(Number.isFinite), "checkpoint MASSIVE tiene pesos inválidos: " + label);
  return Float32Array.from(values);
}

function fnv1a(value) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function extractCharacterFeatures(text, { vocabSize = VOCAB_SIZE, maxFeatures = FEATURE_LIMIT } = {}) {
  invariant(typeof text === "string" && text.length > 0, "texto vacío.");
  invariant(Number.isInteger(vocabSize) && vocabSize > 1 && Number.isInteger(maxFeatures) && maxFeatures > 0,
    "parámetros de vectorización inválidos.");
  const chars = Array.from(("^" + text.normalize("NFKC").toLocaleLowerCase() + "$"));
  const frequencies = new Map();
  for (let n = 2; n <= 5; n += 1) {
    for (let i = 0; i + n <= chars.length; i += 1) {
      const gram = chars.slice(i, i + n).join("");
      const id = fnv1a(gram) % vocabSize;
      frequencies.set(id, (frequencies.get(id) || 0) + 1);
    }
  }
  const result = [...frequencies.entries()]
    .sort((a,b) => b[1] - a[1] || a[0] - b[0])
    .slice(0, maxFeatures)
    .map(([id]) => id);
  return result.length ? result : [fnv1a(chars.join("")) % vocabSize];
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

export function applySampleWeightToSoftmaxGradient(probabilities, target, sampleWeight = 1) {
  invariant(probabilities instanceof Float32Array && probabilities.length >= 2 &&
    Number.isInteger(target) && target >= 0 && target < probabilities.length &&
    Number.isFinite(sampleWeight) && sampleWeight > 0,
    "gradiente softmax o peso de muestra inválido.");
  for (let c = 0; c < probabilities.length; c += 1) probabilities[c] *= sampleWeight;
  probabilities[target] -= sampleWeight;
  return probabilities;
}

export function deriveClassWeights(classCounts, exponent = 0.5, maxWeight = 4) {
  invariant(Array.isArray(classCounts) && classCounts.length >= 2 &&
    classCounts.every(value => Number.isSafeInteger(value) && value > 0),
    "se requieren conteos positivos por clase.");
  invariant(Number.isFinite(exponent) && exponent >= 0 && exponent <= 1 &&
    Number.isFinite(maxWeight) && maxWeight >= 1, "parámetros de balance inválidos.");
  const total = classCounts.reduce((sum, value) => sum + value, 0);
  const raw = classCounts.map(count => Math.min(maxWeight, Math.pow(total / (classCounts.length * count), exponent)));
  const mean = raw.reduce((sum, value) => sum + value, 0) / raw.length;
  return raw.map(value => value / mean);
}


export function deriveLocaleSampleWeights(localeCounts, exponent = 0.5, maxWeight = 4) {
  invariant(Array.isArray(localeCounts) && localeCounts.length > 0 &&
    localeCounts.every(count => Number.isSafeInteger(count) && count > 0),
    "los conteos por locale deben ser enteros positivos.");
  return deriveClassWeights(localeCounts, exponent, maxWeight);
}

function initializeModel(classCount, seed = 30082026) {
  const rand = seededRandom(seed);
  const embed = new Float32Array(VOCAB_SIZE * EMBEDDING_DIM);
  const w1 = new Float32Array(EMBEDDING_DIM * HIDDEN_DIM);
  const b1 = new Float32Array(HIDDEN_DIM);
  const w2 = new Float32Array(HIDDEN_DIM * classCount);
  const b2 = new Float32Array(classCount);
  const eScale = Math.sqrt(3 / EMBEDDING_DIM);
  const hScale = Math.sqrt(6 / (EMBEDDING_DIM + HIDDEN_DIM));
  const oScale = Math.sqrt(6 / (HIDDEN_DIM + classCount));
  for (let i = 0; i < embed.length; i += 1) embed[i] = (rand() * 2 - 1) * eScale;
  for (let i = 0; i < w1.length; i += 1) w1[i] = (rand() * 2 - 1) * hScale;
  for (let i = 0; i < w2.length; i += 1) w2[i] = (rand() * 2 - 1) * oScale;
  return { embed, w1, b1, w2, b2, classCount };
}

function forward(features, model, scratch = null) {
  const { embed, w1, b1, w2, b2, classCount } = model;
  const x = scratch?.x ?? new Float32Array(EMBEDDING_DIM);
  x.fill(0);
  const count = features.length;
  for (const id of features) {
    const offset = id * EMBEDDING_DIM;
    for (let d = 0; d < EMBEDDING_DIM; d += 1) x[d] += embed[offset + d] / count;
  }
  const h = scratch?.h ?? new Float32Array(HIDDEN_DIM);
  const pre = scratch?.pre ?? new Float32Array(HIDDEN_DIM);
  for (let j = 0; j < HIDDEN_DIM; j += 1) {
    let sum = b1[j];
    for (let d = 0; d < EMBEDDING_DIM; d += 1) sum += x[d] * w1[d * HIDDEN_DIM + j];
    pre[j] = sum;
    h[j] = sum > 0 ? sum : 0;
  }
  const logits = scratch?.probabilities ?? new Float32Array(classCount);
  let max = -Infinity;
  for (let c = 0; c < classCount; c += 1) {
    let sum = b2[c];
    for (let j = 0; j < HIDDEN_DIM; j += 1) sum += h[j] * w2[j * classCount + c];
    logits[c] = sum;
    if (sum > max) max = sum;
  }
  let denom = 0;
  for (let c = 0; c < classCount; c += 1) {
    logits[c] = Math.exp(logits[c] - max);
    denom += logits[c];
  }
  for (let c = 0; c < classCount; c += 1) logits[c] /= denom;
  const result = scratch?.output ?? {};
  result.x = x; result.h = h; result.pre = pre; result.probabilities = logits;
  return result;
}

export function correctClassWeightedProbabilities(intentLabels, probabilities, classWeights, exponent = 1) {
  invariant(Array.isArray(intentLabels) && probabilities instanceof Float32Array &&
    intentLabels.length === probabilities.length && classWeights && typeof classWeights === "object" &&
    Number.isFinite(exponent) && exponent >= 0 && exponent <= 1,
    "parámetros de corrección posterior inválidos.");
  const corrected = new Float64Array(probabilities.length);
  let total = 0;
  for (let i = 0; i < probabilities.length; i += 1) {
    const weight = classWeights[intentLabels[i]];
    invariant(Number.isFinite(weight) && weight > 0 && Number.isFinite(probabilities[i]) && probabilities[i] >= 0,
      "peso o probabilidad de clase inválidos.");
    corrected[i] = probabilities[i] / Math.pow(weight, exponent);
    total += corrected[i];
  }
  invariant(Number.isFinite(total) && total > 0, "la distribución corregida no se puede normalizar.");
  for (let i = 0; i < corrected.length; i += 1) corrected[i] /= total;
  return corrected;
}

export function predictIntent(text, model) {
  const features = extractCharacterFeatures(text, { vocabSize: model.vocabSize, maxFeatures: model.featureLimit });
  const output = forward(features, model.parameters);
  const classWeights = model.classWeights ?? Object.fromEntries(model.intentLabels.map(label => [label, 1]));
  const probabilities = correctClassWeightedProbabilities(
    model.intentLabels, output.probabilities, classWeights, model.posteriorCorrectionExponent ?? 0
  );
  let best = 0;
  for (let i = 1; i < probabilities.length; i += 1) {
    if (probabilities[i] > probabilities[best]) best = i;
  }
  return { intent: model.intentLabels[best], confidence: probabilities[best] };
}

function trainOne(features, target, model, learningRate, sampleWeight = 1, scratch = null) {
  const out = forward(features, model, scratch);
  const { embed, w1, b1, w2, b2, classCount } = model;
  const delta2 = applySampleWeightToSoftmaxGradient(out.probabilities, target, sampleWeight);
  const deltaH = scratch?.deltaH ?? new Float32Array(HIDDEN_DIM);
  for (let j = 0; j < HIDDEN_DIM; j += 1) {
    let sum = 0;
    for (let c = 0; c < classCount; c += 1) sum += w2[j * classCount + c] * delta2[c];
    deltaH[j] = out.pre[j] > 0 ? sum : 0;
  }
  const deltaX = scratch?.deltaX ?? new Float32Array(EMBEDDING_DIM);
  for (let d = 0; d < EMBEDDING_DIM; d += 1) {
    let sum = 0;
    for (let j = 0; j < HIDDEN_DIM; j += 1) sum += w1[d * HIDDEN_DIM + j] * deltaH[j];
    deltaX[d] = sum;
  }
  for (let j = 0; j < HIDDEN_DIM; j += 1) {
    const base = j * classCount;
    for (let c = 0; c < classCount; c += 1) w2[base + c] -= learningRate * out.h[j] * delta2[c];
  }
  for (let c = 0; c < classCount; c += 1) b2[c] -= learningRate * delta2[c];
  for (let d = 0; d < EMBEDDING_DIM; d += 1) {
    const base = d * HIDDEN_DIM;
    for (let j = 0; j < HIDDEN_DIM; j += 1) w1[base + j] -= learningRate * out.x[d] * deltaH[j];
  }
  for (let j = 0; j < HIDDEN_DIM; j += 1) b1[j] -= learningRate * deltaH[j];
  const scale = learningRate / features.length;
  for (const id of features) {
    const base = id * EMBEDDING_DIM;
    for (let d = 0; d < EMBEDDING_DIM; d += 1) embed[base + d] -= scale * deltaX[d];
  }
}

async function scanDataset(inputPath) {
  const intents = new Set();
  const locales = new Set();
  const counts = { train:0, validation:0, test:0 };
  let total = 0;
  const rl = createInterface({ input:createReadStream(inputPath,{encoding:"utf8"}), crlfDelay:Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    const row = JSON.parse(line);
    invariant(row.datasetId === "amazon-massive" && row.license === SOURCE_LICENSE &&
      typeof row.utterance === "string" && typeof row.intent === "string" &&
      ["train","validation","test"].includes(row.split) &&
      typeof row.locale === "string" && typeof row.languageTag === "string",
      "registro fuera del esquema MASSIVE.");
    intents.add(row.intent);
    locales.add(row.locale);
    counts[row.split] += 1;
    total += 1;
  }
  invariant(total > 0 && counts.train > 0 && counts.validation > 0 && counts.test > 0,
    "faltan particiones de entrenamiento/validación/test.");
  invariant(intents.size >= 2 && intents.size <= MAX_CLASSES, "cantidad de clases de intención no válida.");
  invariant(locales.size === 29, "el corpus no contiene los 29 locales exactos esperados.");
  return { total, counts, intentLabels:[...intents].sort(), locales:[...locales].sort() };
}

async function loadTypedDataset(inputPath, meta) {
  const max = meta.total;
  const ids = new Uint16Array(max * FEATURE_LIMIT);
  const featureCounts = new Uint8Array(max);
  const labels = new Uint8Array(max);
  const splits = new Uint8Array(max);
  const locales = new Uint8Array(max);
  const labelMap = new Map(meta.intentLabels.map((value,index)=>[value,index]));
  const localeMap = new Map(meta.locales.map((value,index)=>[value,index]));
  const splitMap = new Map([["train",0],["validation",1],["test",2]]);
  let index = 0;
  const rl = createInterface({ input:createReadStream(inputPath,{encoding:"utf8"}), crlfDelay:Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    const row = JSON.parse(line);
    const features = extractCharacterFeatures(row.utterance);
    featureCounts[index] = features.length;
    const offset = index * FEATURE_LIMIT;
    for (let j = 0; j < features.length; j += 1) ids[offset+j] = features[j];
    labels[index] = labelMap.get(row.intent);
    splits[index] = splitMap.get(row.split);
    locales[index] = localeMap.get(row.locale);
    index += 1;
  }
  invariant(index === max, "el JSONL cambió entre el escaneo y la carga.");
  return { ids, featureCounts, labels, splits, locales, labelMap, localeMap };
}

function rowFeatures(data, index, reusableBuffer = null) {
  const count = data.featureCounts[index];
  const offset = index * FEATURE_LIMIT;
  const features = reusableBuffer ?? new Array(count);
  features.length = count;
  for (let j = 0; j < count; j += 1) features[j] = data.ids[offset + j];
  return features;
}


function evaluateConstantClass(data, splitCode, classCount, locales, intentLabels, predictedClass) {
  const confusion=Array.from({length:classCount},()=>new Uint32Array(classCount));
  let examples=0,correct=0;
  for(let i=0;i<data.labels.length;i+=1){
    if(data.splits[i]!==splitCode) continue;
    const actual=data.labels[i];
    confusion[actual][predictedClass]+=1;
    examples+=1;
    if(actual===predictedClass) correct+=1;
  }
  let macroF1=0,active=0;
  const perClass=intentLabels.map((label,c)=>{
    const tp=confusion[c][c];let fp=0,fn=0,predicted=0;
    for(let k=0;k<classCount;k+=1){predicted+=confusion[k][c];if(k!==c){fp+=confusion[k][c];fn+=confusion[c][k];}}
    const support=tp+fn,precision=tp/(tp+fp||1),recall=tp/(support||1);
    const f1=precision+recall===0?0:2*precision*recall/(precision+recall);
    if(support>0){macroF1+=f1;active+=1;}
    return {label,support,predicted,truePositive:tp,precision,recall,f1};
  });
  return {examples,accuracy:examples?correct/examples:0,macroF1:active?macroF1/active:0,predictedLabel:intentLabels[predictedClass],perClass};
}

export function summarizeConfusionMatrix(confusion) {
  invariant(Array.isArray(confusion) && confusion.length >= 2 &&
    confusion.every(row => (Array.isArray(row) || row instanceof Uint32Array) && row.length === confusion.length &&
      [...row].every(value => Number.isSafeInteger(value) && value >= 0)),
    "matriz de confusión inválida.");
  let macroF1 = 0, activeClasses = 0;
  const perClass = confusion.map((row, c) => {
    const tp = row[c];
    let fp = 0, fn = 0, support = 0;
    for (let k = 0; k < confusion.length; k += 1) {
      support += row[k];
      if (k !== c) { fp += confusion[k][c]; fn += row[k]; }
    }
    const precision = tp / (tp + fp || 1), recall = tp / (support || 1);
    const f1 = precision + recall === 0 ? 0 : 2 * precision * recall / (precision + recall);
    if (support > 0) { macroF1 += f1; activeClasses += 1; }
    return { support, precision, recall, f1 };
  });
  return { macroF1: activeClasses ? macroF1 / activeClasses : 0, activeClasses, perClass };
}

export function aggregateLocaleConfusionsByBaseLanguage(localeConfusions, locales, localeToTarget = LOCALE_TO_TARGET) {
  invariant(Array.isArray(localeConfusions) && Array.isArray(locales) &&
    localeConfusions.length === locales.length && locales.length > 0,
    "confusiones y locales deben tener la misma longitud no vacía.");
  const grouped = new Map();
  for (let index = 0; index < locales.length; index += 1) {
    const locale = locales[index];
    const target = localeToTarget[locale];
    const matrix = localeConfusions[index];
    invariant(target && Array.isArray(matrix) && matrix.length >= 2 &&
      matrix.every(row => row instanceof Uint32Array && row.length === matrix.length),
      "locale o matriz de confusión inválida: " + locale);
    const baseLanguage = target[0];
    let aggregate = grouped.get(baseLanguage);
    if (!aggregate) {
      aggregate = { confusion: Array.from({ length: matrix.length }, () => new Uint32Array(matrix.length)), localeTags: [] };
      grouped.set(baseLanguage, aggregate);
    }
    invariant(aggregate.confusion.length === matrix.length, "número de clases inconsistente entre locales.");
    aggregate.localeTags.push(locale);
    for (let row = 0; row < matrix.length; row += 1) {
      for (let column = 0; column < matrix.length; column += 1) {
        const next = aggregate.confusion[row][column] + matrix[row][column];
        invariant(Number.isSafeInteger(next) && next <= 0xffff_ffff,
          "desbordamiento al agregar métricas por idioma.");
        aggregate.confusion[row][column] = next;
      }
    }
  }
  return Object.fromEntries([...grouped.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([baseLanguage, value]) => {
    const metrics = summarizeConfusionMatrix(value.confusion);
    let examples = 0, correct = 0;
    for (let row = 0; row < value.confusion.length; row += 1) {
      for (let column = 0; column < value.confusion.length; column += 1) {
        const count = value.confusion[row][column];
        examples += count;
        if (row === column) correct += count;
      }
    }
    return [baseLanguage, {
      examples,
      accuracy: examples ? correct / examples : 0,
      macroF1: metrics.macroF1,
      evaluatedClasses: metrics.activeClasses,
      localeTags: value.localeTags.sort()
    }];
  }));
}

function evaluate(data, model, splitCode, localeCount, classWeights = null, correctionExponent = 0) {
  const classes = model.classCount;
  const confusion = Array.from({length:classes},()=>new Uint32Array(classes));
  const localeStats = Array.from({length:localeCount},()=>({total:0,correct:0}));
  const localeConfusions = Array.from({length:localeCount},()=>Array.from({length:classes},()=>new Uint32Array(classes)));
  let total=0, correct=0, loss=0;
  for (let i=0;i<data.labels.length;i+=1) {
    if (data.splits[i] !== splitCode) continue;
    const out = forward(rowFeatures(data,i),model);
    const probabilities = classWeights
      ? correctClassWeightedProbabilities(model.intentLabels, out.probabilities, classWeights, correctionExponent)
      : out.probabilities;
    let predicted=0;
    for(let c=1;c<classes;c+=1) if(probabilities[c]>probabilities[predicted]) predicted=c;
    const actual=data.labels[i];
    confusion[actual][predicted]+=1;
    localeConfusions[data.locales[i]][actual][predicted]+=1;
    total+=1;
    if(predicted===actual){correct+=1;localeStats[data.locales[i]].correct+=1;}
    localeStats[data.locales[i]].total+=1;
    loss-=Math.log(Math.max(probabilities[actual],1e-12));
  }
  let macroF1=0, activeClasses=0;
  const perClass = model.intentLabels.map((label,c) => {
    const tp=confusion[c][c];
    let fp=0,fn=0,predicted=0;
    for(let k=0;k<classes;k+=1){
      predicted+=confusion[k][c];
      if(k!==c){fp+=confusion[k][c];fn+=confusion[c][k];}
    }
    const support=tp+fn;
    const precision=tp/(tp+fp||1);
    const recall=tp/(support||1);
    const f1=precision+recall===0?0:2*precision*recall/(precision+recall);
    if(support>0){macroF1+=f1;activeClasses+=1;}
    return {label,support,predicted,truePositive:tp,precision,recall,f1};
  });
  return {
    examples:total, accuracy:total?correct/total:0, macroF1:activeClasses?macroF1/activeClasses:0,
    crossEntropy:total?loss/total:0, perClass,
    byLocale:Object.fromEntries(model.locales.map((locale,index)=>{
      const metrics = summarizeConfusionMatrix(localeConfusions[index]);
      return [locale,{
        examples:localeStats[index].total,
        accuracy:localeStats[index].total?localeStats[index].correct/localeStats[index].total:0,
        macroF1:metrics.macroF1,
        evaluatedClasses:metrics.activeClasses
      }];
    })),
    byBaseLanguage: aggregateLocaleConfusionsByBaseLanguage(localeConfusions, model.locales)
  };
}


/**
 * Fail closed before publishing the auxiliary MASSIVE model: require the
 * per-slot validation calibration and independent metrics for every locale.
 */
export function validateSlotPresenceTrainingReceipt(report, model, expectedSplitCounts) {
  const fail = message => { throw new Error("MASSIVE slot-presence receipt: " + message); };
  const isRatio = value => Number.isFinite(value) && value >= 0 && value <= 1;
  const isCount = value => Number.isSafeInteger(value) && value >= 0;
  if (!report || !model || !expectedSplitCounts) fail("missing report, model or split counts.");
  if (report.status !== "trained-from-real-public-supervised-data" ||
      report.task !== "multi-label-slot-type-presence-classification" ||
      report.testSetUsedForOptimization !== false ||
      report.storesUtteranceText !== false || report.storesWorkerIdentifiers !== false) {
    fail("status, task, privacy or held-out-test boundary is invalid.");
  }
  if (typeof report.sourceArchiveSha256 !== "string" ||
      !/^[a-f0-9]{64}$/u.test(report.sourceArchiveSha256) ||
      model.sourceArchiveSha256 !== report.sourceArchiveSha256) {
    fail("source SHA-256 is missing or differs between report and model.");
  }
  const slotLabels = model.slotLabels;
  const locales = model.locales;
  if (!Array.isArray(slotLabels) || slotLabels.length < 2 ||
      new Set(slotLabels).size !== slotLabels.length ||
      report.slotTypeCount !== slotLabels.length ||
      !Array.isArray(locales) || locales.length !== 29 ||
      new Set(locales).size !== 29) {
    fail("slot-label or exact-locale coverage is invalid.");
  }
  const baseLanguages = new Set();
  for (const locale of locales) {
    const mapping = LOCALE_TO_TARGET[locale];
    if (!mapping || mapping[1] !== locale) fail("locale is not an exact registered MASSIVE target: " + locale);
    baseLanguages.add(mapping[0]);
  }
  if (baseLanguages.size !== 28) fail("expected exactly 28 represented base languages.");
  if (model.parameters?.slotCount !== slotLabels.length) fail("model parameter slot count differs from its labels.");
  const expectedLocales = [...locales].sort();
  const expectedBases = [...baseLanguages].sort();
  for (const [split, metrics] of [["validation", report.validation], ["test", report.test]]) {
    const expectedExamples = expectedSplitCounts[split];
    if (!isCount(expectedExamples) || expectedExamples < 1 ||
        metrics?.examples !== expectedExamples ||
        !isRatio(metrics.macroF1) || !isRatio(metrics.microF1) ||
        !isRatio(metrics.microPrecision) || !isRatio(metrics.microRecall) ||
        !isCount(metrics.truePositiveCount) || !isCount(metrics.predictedPositiveCount) ||
        !isCount(metrics.actualPositiveCount)) {
      fail(split + " aggregate metrics or example count is incomplete.");
    }
    for (const [groupName, expectedKeys] of [
      ["byLocale", expectedLocales],
      ["byBaseLanguage", expectedBases]
    ]) {
      const groups = metrics[groupName];
      if (!groups || typeof groups !== "object" || Array.isArray(groups) ||
          JSON.stringify(Object.keys(groups).sort()) !== JSON.stringify(expectedKeys)) {
        fail(split + " " + groupName + " does not cover the exact expected groups.");
      }
      for (const [key, group] of Object.entries(groups)) {
        if (!isCount(group.examples) || group.examples < 1 ||
            !isRatio(group.macroF1) ||
            (groupName === "byLocale" && !isRatio(group.exactSetAccuracy))) {
          fail(split + " " + groupName + " has missing or invalid metrics for " + key + ".");
        }
      }
    }
  }
  const calibration = report.thresholdCalibration;
  const modelThresholdMap = model.decisionThresholdsBySlot;
  const reportThresholdMap = report.decisionThresholdsBySlot;
  if (!calibration || !Array.isArray(calibration.candidateThresholds) ||
      calibration.candidateThresholds.length === 0 ||
      calibration.candidateThresholds.some(value => !Number.isFinite(value) || value <= 0 || value >= 1) ||
      !isRatio(calibration.validationMacroF1) ||
      !Array.isArray(calibration.bySlot) || calibration.bySlot.length !== slotLabels.length ||
      !reportThresholdMap || typeof reportThresholdMap !== "object" || Array.isArray(reportThresholdMap) ||
      !modelThresholdMap || typeof modelThresholdMap !== "object" || Array.isArray(modelThresholdMap)) {
    fail("per-slot validation calibration is missing or incomplete.");
  }
  const calibratedSlots = new Set();
  for (let index = 0; index < slotLabels.length; index += 1) {
    const slot = slotLabels[index];
    const row = calibration.bySlot[index];
    const reportThreshold = reportThresholdMap[slot];
    const modelThreshold = modelThresholdMap[slot];
    if (!row || row.slot !== slot || calibratedSlots.has(slot) ||
        !isCount(row.support) || !Number.isFinite(row.threshold) ||
        row.threshold <= 0 || row.threshold >= 1 ||
        !Number.isFinite(reportThreshold) || reportThreshold <= 0 || reportThreshold >= 1 ||
        !Number.isFinite(modelThreshold) || modelThreshold <= 0 || modelThreshold >= 1 ||
        Math.abs(row.threshold - reportThreshold) > 1e-12 ||
        Math.abs(modelThreshold - reportThreshold) > 1e-12) {
      fail("validation threshold mismatch for slot " + slot + ".");
    }
    calibratedSlots.add(slot);
  }
  if (Object.keys(modelThresholdMap).length !== slotLabels.length ||
      Object.keys(reportThresholdMap).length !== slotLabels.length ||
      !report.sourceSplitCounts ||
      ["train", "validation", "test"].some(split =>
        !isCount(report.sourceSplitCounts[split]) ||
        report.sourceSplitCounts[split] !== expectedSplitCounts[split]) ||
      report.trainingExamples !== expectedSplitCounts.train ||
      !isCount(report.trainingPositiveSlotLabels) || report.trainingPositiveSlotLabels < 1 ||
      !Number.isInteger(report.trainingEpochs) || report.trainingEpochs < 1 ||
      !Number.isInteger(report.bestEpoch) || report.bestEpoch < 1 ||
      report.bestEpoch > report.trainingEpochs) {
    fail("training receipt is inconsistent with the source partitions.");
  }
  return true;
}

export async function trainMassiveIntentHead({
  inputPath=DEFAULT_INPUT, outputRoot=DEFAULT_OUTPUT, learningRate=0.02, epochs=10, seed=30082026,
  checkpointStore: suppliedCheckpointStore = null
}={}) {
  invariant(Number.isFinite(learningRate)&&learningRate>0&&learningRate<=0.2,"learningRate fuera de rango.");
  invariant(Number.isInteger(epochs)&&epochs>=1&&epochs<=10,"epochs debe estar entre 1 y 10.");
  const meta=await scanDataset(inputPath);
  const data=await loadTypedDataset(inputPath,meta);
  const checkpointStore = suppliedCheckpointStore || createNeuralTrainingCheckpointStore(
    process.env.DATA30_NEURAL_CHECKPOINT_DIR || resolve(outputRoot, "neural-checkpoints")
  );
  const sourceArchiveSha256 = await hashFileFromReport(resolve(outputRoot));
  const preparedDataSha256 = await sha256File(inputPath);
  const checkpointId = "massive-intent-classification";
  const trainingFingerprint = headCheckpointFingerprint("intent-classification",
    sourceArchiveSha256, preparedDataSha256, {
      architecture: "one-hidden-layer-character-ngram-embedding-mlp-v4",
      learningRate, seed, epochsSchedule: "sqrt-decay-v1"
    }, meta);
  const priorCheckpoint = checkpointStore.load(checkpointId);
  let model=initializeModel(meta.intentLabels.length,seed);
  model.locales=meta.locales;
  model.intentLabels=meta.intentLabels;
  const trainIndices=[];
  const trainClassCounts=Array(meta.intentLabels.length).fill(0);
  const trainLocaleCounts=Array(meta.locales.length).fill(0);
  for(let i=0;i<meta.total;i+=1) if(data.splits[i]===0) {
    trainIndices.push(i);
    trainClassCounts[data.labels[i]]+=1;
    trainLocaleCounts[data.locales[i]]+=1;
  }
  const classWeights=deriveClassWeights(trainClassCounts,0.5,4);
  const localeSampleWeights=deriveLocaleSampleWeights(trainLocaleCounts,0.5,4);
  const localeSampleWeightsByTag=Object.fromEntries(meta.locales.map((locale,index)=>[locale,localeSampleWeights[index]]));
  const classWeightsByLabel=Object.fromEntries(meta.intentLabels.map((label,index)=>[label,classWeights[index]]));
  let bestModel=null, bestValidation=null, bestEpoch=0, staleEpochs=0;
  let validationHistory=[];
  let epochsCompleted=0, startEpoch=0;
  const serializeIntentHead = value => ({
    classCount:value.classCount,
    locales:value.locales,
    intentLabels:value.intentLabels,
    embed:Array.from(value.embed), w1:Array.from(value.w1), b1:Array.from(value.b1),
    w2:Array.from(value.w2), b2:Array.from(value.b2)
  });
  const restoreIntentHead = (value, label) => {
    invariant(value && value.classCount===meta.intentLabels.length &&
      JSON.stringify(value.locales)===JSON.stringify(meta.locales) &&
      JSON.stringify(value.intentLabels)===JSON.stringify(meta.intentLabels),
    "checkpoint MASSIVE no coincide en clases o locales: "+label);
    return {
      classCount:value.classCount, locales:value.locales, intentLabels:value.intentLabels,
      embed:restoreFloat32(value.embed,VOCAB_SIZE*EMBEDDING_DIM,label+".embed"),
      w1:restoreFloat32(value.w1,EMBEDDING_DIM*HIDDEN_DIM,label+".w1"),
      b1:restoreFloat32(value.b1,HIDDEN_DIM,label+".b1"),
      w2:restoreFloat32(value.w2,HIDDEN_DIM*meta.intentLabels.length,label+".w2"),
      b2:restoreFloat32(value.b2,meta.intentLabels.length,label+".b2")
    };
  };
  if(priorCheckpoint!==null){
    invariant(priorCheckpoint.schemaVersion==="data30-massive-intent-epoch-checkpoint/1.0.0" &&
      priorCheckpoint.checkpointId===checkpointId &&
      priorCheckpoint.trainingFingerprint===trainingFingerprint &&
      Number.isSafeInteger(priorCheckpoint.nextEpoch) && priorCheckpoint.nextEpoch>=1 &&
      priorCheckpoint.nextEpoch<=epochs,
    "checkpoint MASSIVE incompatible con el conjunto, seed, tarea o configuración actuales.");
    invariant(Array.isArray(priorCheckpoint.trainIndices) &&
      priorCheckpoint.trainIndices.length===trainIndices.length &&
      new Set(priorCheckpoint.trainIndices).size===trainIndices.length &&
      priorCheckpoint.trainIndices.every(index=>Number.isSafeInteger(index)&&index>=0&&index<meta.total&&data.splits[index]===0),
    "orden de índices train del checkpoint MASSIVE inválido.");
    invariant(Array.isArray(priorCheckpoint.validationHistory) &&
      priorCheckpoint.validationHistory.length===priorCheckpoint.nextEpoch &&
      Number.isSafeInteger(priorCheckpoint.epochsCompleted) &&
      priorCheckpoint.epochsCompleted===priorCheckpoint.nextEpoch &&
      Number.isSafeInteger(priorCheckpoint.bestEpoch) && priorCheckpoint.bestEpoch>=1 &&
      priorCheckpoint.bestEpoch<=priorCheckpoint.nextEpoch &&
      Number.isSafeInteger(priorCheckpoint.staleEpochs) && priorCheckpoint.staleEpochs>=0 &&
      priorCheckpoint.staleEpochs<=2 && priorCheckpoint.bestValidation,
    "historial/selección del checkpoint MASSIVE inválido.");
    trainIndices.length = 0;
    for (const index of priorCheckpoint.trainIndices) trainIndices.push(index);
    model=restoreIntentHead(priorCheckpoint.model,"current");
    model.locales=meta.locales; model.intentLabels=meta.intentLabels;
    bestModel=restoreIntentHead(priorCheckpoint.bestModel,"best");
    bestValidation=priorCheckpoint.bestValidation;
    bestEpoch=priorCheckpoint.bestEpoch;
    staleEpochs=priorCheckpoint.staleEpochs;
    validationHistory=[...priorCheckpoint.validationHistory];
    epochsCompleted=priorCheckpoint.epochsCompleted;
    startEpoch=priorCheckpoint.nextEpoch;
  }
  // Reuse per-example feature/gradient buffers to avoid millions of temporary allocations.
  const trainingFeatureBuffer = [];
  const trainingGradientScratch = {
    x: new Float32Array(EMBEDDING_DIM),
    h: new Float32Array(HIDDEN_DIM),
    pre: new Float32Array(HIDDEN_DIM),
    probabilities: new Float32Array(meta.intentLabels.length),
    output: {},
    deltaH: new Float32Array(HIDDEN_DIM),
    deltaX: new Float32Array(EMBEDDING_DIM)
  };
  for(let epoch=startEpoch;epoch<epochs && staleEpochs<2;epoch+=1){
    const rand=seededRandom(seed+1+epoch);
    for(let i=trainIndices.length-1;i>0;i-=1){
      const j=Math.floor(rand()*(i+1));
      [trainIndices[i],trainIndices[j]]=[trainIndices[j],trainIndices[i]];
    }
    const epochRate=learningRate/Math.sqrt(epoch+1);
    for(const index of trainIndices){
      trainOne(rowFeatures(data,index,trainingFeatureBuffer),data.labels[index],model,epochRate,classWeights[data.labels[index]]*localeSampleWeights[data.locales[index]],trainingGradientScratch);
    }
    epochsCompleted=epoch+1;
    const validationAtEpoch=evaluate(data,model,1,meta.locales.length);
    validationHistory.push({epoch:epoch+1,accuracy:validationAtEpoch.accuracy,macroF1:validationAtEpoch.macroF1,crossEntropy:validationAtEpoch.crossEntropy});
    const improved=!bestValidation || validationAtEpoch.macroF1>bestValidation.macroF1 ||
      (validationAtEpoch.macroF1===bestValidation.macroF1 && validationAtEpoch.crossEntropy<bestValidation.crossEntropy);
    if(improved){
      bestValidation=validationAtEpoch;
      bestEpoch=epoch+1;
      bestModel={embed:model.embed.slice(),w1:model.w1.slice(),b1:model.b1.slice(),w2:model.w2.slice(),b2:model.b2.slice(),classCount:model.classCount,locales:meta.locales,intentLabels:meta.intentLabels};
      staleEpochs=0;
    }else{
      staleEpochs+=1;
    }
    checkpointStore.save(checkpointId,{
      schemaVersion:"data30-massive-intent-epoch-checkpoint/1.0.0",
      checkpointId,trainingFingerprint,nextEpoch:epoch+1,trainIndices,
      model:serializeIntentHead(model),bestModel:serializeIntentHead(bestModel),
      bestValidation,bestEpoch,staleEpochs,validationHistory,epochsCompleted
    });
  }
  invariant(bestModel!==null&&bestValidation!==null,"no se produjo checkpoint de validación.");
  model=bestModel;
  const calibrationCandidates=[0,0.25,0.5,0.75,1];
  const posteriorCorrectionCalibration=calibrationCandidates.map(exponent=>{
    const metrics=evaluate(data,model,1,meta.locales.length,classWeightsByLabel,exponent);
    return {exponent,accuracy:metrics.accuracy,macroF1:metrics.macroF1,crossEntropy:metrics.crossEntropy};
  });
  posteriorCorrectionCalibration.sort((a,b)=>b.macroF1-a.macroF1||b.accuracy-a.accuracy||a.crossEntropy-b.crossEntropy||a.exponent-b.exponent);
  const posteriorCorrectionExponent=posteriorCorrectionCalibration[0].exponent;
  const validation=evaluate(data,model,1,meta.locales.length,classWeightsByLabel,posteriorCorrectionExponent);
  const test=evaluate(data,model,2,meta.locales.length,classWeightsByLabel,posteriorCorrectionExponent);
  const majorityClass=trainClassCounts.indexOf(Math.max(...trainClassCounts));
  const majorityBaseline=evaluateConstantClass(data,2,model.classCount,model.locales,model.intentLabels,majorityClass);
  const slotTypePresence = await trainMassiveSlotPresenceHead({
    inputPath, learningRate: Math.min(0.01, learningRate * 0.5), epochs, seed: seed + 1_000_003,
    featureExtractor: extractCharacterFeatures,
    checkpointStore,
    checkpointFingerprint: trainingFingerprint
  });
  const acquiredSourceSha256 = sourceArchiveSha256;
  invariant(slotTypePresence.report.sourceArchiveSha256 === acquiredSourceSha256,
    "la cabeza auxiliar de slots no está vinculada al hash de adquisición actual.");
  validateSlotPresenceTrainingReceipt(slotTypePresence.report, slotTypePresence.model, meta.counts);
  const root=resolve(outputRoot);
  await mkdir(root,{recursive:true,mode:0o700});
  const realRoot=await realpath(root);
  const modelPath=resolve(realRoot,"massive-1.1-intent-neural-model.json");
  const reportPath=resolve(realRoot,"massive-1.1-intent-neural-training-report.json");
  invariant(within(realRoot,modelPath)&&within(realRoot,reportPath),"salida fuera del workspace privado.");
  const modelArtifact={
    schemaVersion:"1.0.0", modelId:"data30-massive-intent-mlp-4", modelType:"one-hidden-layer-character-ngram-embedding-mlp-v4",
    sourceDataset:"amazon-massive", sourceVersion:"1.1", sourceLicense:SOURCE_LICENSE,
    attribution:SOURCE_ATTRIBUTION, vocabSize:VOCAB_SIZE, featureLimit:FEATURE_LIMIT,
    embeddingDim:EMBEDDING_DIM, hiddenDim:HIDDEN_DIM, intentLabels:meta.intentLabels, locales:meta.locales,
    classWeights:classWeightsByLabel,
    posteriorCorrectionExponent,
    parameters:{classCount:model.classCount,embed:Array.from(model.embed),w1:Array.from(model.w1),b1:Array.from(model.b1),w2:Array.from(model.w2),b2:Array.from(model.b2)},
    slotTypePresence: slotTypePresence.model
  };
  const modelBytes=JSON.stringify(modelArtifact);
  await writeFile(modelPath,modelBytes+"\n",{flag:"wx",mode:0o600});
  const report={
    schemaVersion:"1.0.0",modelId:modelArtifact.modelId,modelType:modelArtifact.modelType,
    status:"trained-from-real-public-supervised-data",
    sourceDataset:"amazon-massive",sourceVersion:"1.1",sourceLicense:SOURCE_LICENSE,
    attribution:SOURCE_ATTRIBUTION,sourceArchiveSha256:await hashFileFromReport(root),
    trainingExamples:trainIndices.length,trainingEpochs:epochsCompleted,bestEpoch,validationHistory,validation,test,intentClassCount:meta.intentLabels.length,
    localeCount:meta.locales.length,localeTags:meta.locales,baseLanguageCount:new Set(meta.locales.map(locale => LOCALE_TO_TARGET[locale]?.[0]).filter(Boolean)).size,
    sourceSplits:meta.counts,trainingClassCounts:Object.fromEntries(meta.intentLabels.map((label,index)=>[label,trainClassCounts[index]])),classWeights:Object.fromEntries(meta.intentLabels.map((label,index)=>[label,classWeights[index]])),localeSampleWeights:localeSampleWeightsByTag,posteriorCorrectionExponent,posteriorCorrectionCalibration,majorityBaseline,rawUtterancesStoredInModel:false,workerIdentifiersUsed:false,
    testSetUsedForOptimization:false,learningRate,seed,modelSha256:sha256(modelBytes),
    trainingCheckpoint:{enabled:true,resumedFromEpoch:startEpoch,completedEpochs:epochsCompleted,fingerprint:trainingFingerprint},
    trainingAllocationOptimization:{reusedFeatureBuffer:true,reusedForwardBuffers:true,reusedGradientBuffers:true,reusedForwardResultObject:true,perExampleFeatureArrayAllocationsAvoided:true,perExampleForwardTypedArrayAllocationsAvoided:true,perExampleGradientArrayAllocationsAvoided:true},
    modelBytes:Buffer.byteLength(modelBytes,"utf8"),
    slotTypePresence: slotTypePresence.report,
    limitations:[
      "auxiliary intent classification and slot-type-presence classification only",
      "slot-type-presence output predicts categories present in an utterance; it does not locate span boundaries",
      "not a narrative comprehension model",
      "experimental one-hidden-layer neural heads"
    ]
  };
  await writeFile(reportPath,JSON.stringify(report,null,2)+"\n",{flag:"wx",mode:0o600});
  return {modelPath,reportPath,report};
}

async function hashFileFromReport(root) {
  const path=resolve(root,"massive-1.1-acquisition-report.json");
  const parsed=JSON.parse(await readFile(path,"utf8"));
  invariant(typeof parsed.sourceArchiveSha256==="string"&&/^[a-f0-9]{64}$/u.test(parsed.sourceArchiveSha256),
    "falta el hash de adquisición MASSIVE.");
  return parsed.sourceArchiveSha256;
}

async function main(){
  const result=await trainMassiveIntentHead();
  process.stdout.write(JSON.stringify({reportPath:result.reportPath,modelPath:result.modelPath,report:result.report},null,2)+"\n");
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) await main();
