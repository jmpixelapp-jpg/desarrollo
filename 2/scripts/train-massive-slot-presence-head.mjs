#!/usr/bin/env node
/**
 * DATA-30 auxiliary neural head — MASSIVE slot-type presence.
 *
 * Learns whether an utterance contains each annotated slot TYPE. This is a
 * multi-label logistic output head over hashed character n-gram features.
 * It does NOT locate/extract slot value spans and is not narrative entity
 * extraction. Train/validation/test partitions remain isolated.
 */
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import { extractCharacterFeatures, VOCAB_SIZE } from "./train-massive-intent-neural-head.mjs";
import { LOCALE_TO_TARGET, MASSIVE_LICENSE } from "./acquire-massive-1.1-auxiliary.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_INPUT = resolve(HERE, "../.private-training-corpus/massive-1.1/prepared-intent-slot-training.jsonl");
export const DEFAULT_OUTPUT = resolve(HERE, "../.private-training-corpus/massive-1.1");
export const SLOT_FEATURE_LIMIT = 20;
export const SLOT_EPOCHS = 4;
export const SLOT_LEARNING_RATE = 0.08;
export const SLOT_NEGATIVE_TO_POSITIVE_RATIO = 4;
const REGULARIZATION = 0.00001;

function invariant(value, message) {
  if (!value) throw new Error("MASSIVE slot-presence head: " + message);
}
const within = (root, path) => {
  const rel = relative(root, path);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
};
const sha256 = value => createHash("sha256").update(value).digest("hex");

export function serializeSlotTrainingReport(report) {
  return JSON.stringify(report, null, 2) + "\n";
}

export function normalizeSlotLabels(slots) {
  invariant(Array.isArray(slots), "slots debe ser una lista.");
  const labels = [];
  const seen = new Set();
  for (const item of slots) {
    invariant(item && typeof item === "object" && !Array.isArray(item) &&
      typeof item.slot === "string" && /^[a-z][a-z0-9_]{0,63}$/u.test(item.slot) &&
      typeof item.method === "string" && item.method.length > 0,
      "anotación de slot inválida.");
    if (!seen.has(item.slot)) {
      seen.add(item.slot);
      labels.push(item.slot);
    }
  }
  return labels.sort();
}

export function summarizeBinaryMetrics(counts) {
  invariant(counts && ["tp","fp","fn","tn"].every(key =>
    Number.isSafeInteger(counts[key]) && counts[key] >= 0),
  "contadores binarios inválidos.");
  const precision = counts.tp / (counts.tp + counts.fp || 1);
  const recall = counts.tp / (counts.tp + counts.fn || 1);
  const f1 = precision + recall === 0 ? 0 : 2 * precision * recall / (precision + recall);
  const support = counts.tp + counts.fn;
  const predicted = counts.tp + counts.fp;
  return { ...counts, support, predicted, precision, recall, f1 };
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

function shuffle(values, rand) {
  for (let i = values.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

function sigmoid(value) {
  if (value >= 18) return 0.99999998;
  if (value <= -18) return 0.00000002;
  return 1 / (1 + Math.exp(-value));
}

function score(features, weights, bias) {
  let value = bias;
  for (const id of features) value += weights[id] / features.length;
  return sigmoid(value);
}

export function predictSlotPresence(text, model, threshold = null, locale = null) {
  invariant(typeof text === "string" && text.length > 0 &&
    model && Array.isArray(model.slotLabels) && model.slotLabels.length > 0 &&
    Array.isArray(model.weights) && model.weights.length === model.slotLabels.length &&
    Number.isSafeInteger(model.vocabSize) && model.vocabSize > 1 &&
    Number.isSafeInteger(model.featureLimit) && model.featureLimit > 0 &&
    model.weights.every(row => Array.isArray(row) && row.length === model.vocabSize) &&
    Array.isArray(model.biases) && model.biases.length === model.slotLabels.length &&
    model.biases.every(Number.isFinite) &&
    (threshold === null || (Number.isFinite(threshold) && threshold > 0 && threshold < 1)) &&
    (locale === null || (typeof locale === "string" && model.locales?.includes(locale))) &&
    (model.slotThresholdsByLocale === undefined || Object.entries(model.slotThresholdsByLocale).every(([tag, values]) =>
      model.locales?.includes(tag) && Array.isArray(values) && values.length === model.slotLabels.length &&
      values.every(value => Number.isFinite(value) && value > 0 && value < 1))) &&
    (model.slotThresholds === undefined || (Array.isArray(model.slotThresholds) &&
      model.slotThresholds.length === model.slotLabels.length &&
      model.slotThresholds.every(value => Number.isFinite(value) && value > 0 && value < 1))),
  "modelo o umbral inválido.");
  const features = extractCharacterFeatures(text, {
    vocabSize: model.vocabSize, maxFeatures: model.featureLimit
  });
  return model.slotLabels.filter((_, index) =>
    score(features, model.weights[index], model.biases[index]) >=
      (threshold ?? model.slotThresholdsByLocale?.[locale]?.[index] ?? model.slotThresholds?.[index] ?? model.threshold ?? 0.5));
}

function trainOne(features, target, weights, bias, learningRate) {
  const probability = score(features, weights, bias);
  const error = probability - target;
  const scale = learningRate * error / features.length;
  for (const id of features) {
    weights[id] -= scale + learningRate * REGULARIZATION * weights[id];
  }
  return bias - learningRate * error;
}

async function scanDataset(inputPath) {
  const slots = new Set();
  const allSlots = new Set();
  const locales = new Set();
  const counts = { train: 0, validation: 0, test: 0 };
  let total = 0;
  const rl = createInterface({ input: createReadStream(inputPath, { encoding: "utf8" }), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    const row = JSON.parse(line);
    invariant(row.datasetId === "amazon-massive" && row.datasetVersion === "1.1" &&
      row.license === MASSIVE_LICENSE && typeof row.utterance === "string" &&
      row.utterance.length > 0 && ["train","validation","test"].includes(row.split) &&
      typeof row.locale === "string" && Object.hasOwn(LOCALE_TO_TARGET, row.locale) &&
      typeof row.annotatedUtterance === "string",
    "registro fuera del esquema MASSIVE 1.1.");
    const labels = normalizeSlotLabels(row.slots);
    for (const label of labels) allSlots.add(label);
    if (row.split === "train") for (const label of labels) slots.add(label);
    locales.add(row.locale);
    counts[row.split] += 1;
    total += 1;
  }
  invariant(total > 0 && counts.train > 0 && counts.validation > 0 && counts.test > 0,
    "faltan particiones train/validation/test.");
  invariant(locales.size === 29, "el corpus no contiene los 29 locales exactos.");
  invariant(slots.size >= 2 && slots.size <= 128, "cantidad de tipos de slot no válida.");
  return { total, counts, slotLabels: [...slots].sort(), unmodeledSlotLabels: [...allSlots].filter(label => !slots.has(label)).sort(), locales: [...locales].sort() };
}

async function loadDataset(inputPath, meta) {
  const rows = meta.total;
  const bytesPerRow = Math.ceil(meta.slotLabels.length / 8);
  const features = new Uint16Array(rows * SLOT_FEATURE_LIMIT);
  const featureCounts = new Uint8Array(rows);
  const slotBits = new Uint8Array(rows * bytesPerRow);
  const splits = new Uint8Array(rows);
  const locales = new Uint8Array(rows);
  const labelMap = new Map(meta.slotLabels.map((label, index) => [label, index]));
  const localeMap = new Map(meta.locales.map((locale, index) => [locale, index]));
  const splitMap = new Map([["train",0],["validation",1],["test",2]]);
  let rowIndex = 0;
  const rl = createInterface({ input: createReadStream(inputPath, { encoding: "utf8" }), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    const row = JSON.parse(line);
    const rowFeatures = extractCharacterFeatures(row.utterance, {
      vocabSize: VOCAB_SIZE, maxFeatures: SLOT_FEATURE_LIMIT
    });
    featureCounts[rowIndex] = rowFeatures.length;
    for (let i = 0; i < rowFeatures.length; i += 1) {
      features[rowIndex * SLOT_FEATURE_LIMIT + i] = rowFeatures[i];
    }
    for (const label of normalizeSlotLabels(row.slots)) {
      const slotIndex = labelMap.get(label);
      if (slotIndex !== undefined) {
        slotBits[rowIndex * bytesPerRow + (slotIndex >> 3)] |= 1 << (slotIndex & 7);
      }
    }
    splits[rowIndex] = splitMap.get(row.split);
    locales[rowIndex] = localeMap.get(row.locale);
    rowIndex += 1;
  }
  invariant(rowIndex === rows, "el JSONL cambió entre escaneo y carga.");
  return { features, featureCounts, slotBits, bytesPerRow, splits, locales };
}

function rowFeatures(data, index) {
  const count = data.featureCounts[index];
  const start = index * SLOT_FEATURE_LIMIT;
  const values = new Array(count);
  for (let i = 0; i < count; i += 1) values[i] = data.features[start + i];
  return values;
}
function hasSlot(data, rowIndex, slotIndex) {
  const byte = data.slotBits[rowIndex * data.bytesPerRow + (slotIndex >> 3)];
  return (byte & (1 << (slotIndex & 7))) !== 0;
}

export function selectFbetaThreshold(rows, fallback = 0.975, beta = 0.5) {
  invariant(Array.isArray(rows) && Number.isFinite(fallback) && fallback > 0 && fallback < 1 &&
    Number.isFinite(beta) && beta > 0 && beta <= 2 &&
    rows.every(row => row && Number.isFinite(row.probability) && row.probability >= 0 &&
      row.probability <= 1 && typeof row.actual === "boolean"),
  "muestras o parámetros de calibración inválidos.");
  if (!rows.length || !rows.some(row => row.actual)) return fallback;
  const betaSquared = beta * beta;
  let bestThreshold = 0.5, bestScore = -1, bestPrecision = -1;
  for (let step = 1; step <= 39; step += 1) {
    const threshold = step * 0.025;
    let tp = 0, fp = 0, fn = 0;
    for (const row of rows) {
      const predicted = row.probability >= threshold;
      if (predicted && row.actual) tp += 1;
      else if (predicted) fp += 1;
      else if (row.actual) fn += 1;
    }
    const metrics = summarizeBinaryMetrics({tp,fp,fn,tn:0});
    const denominator = betaSquared * metrics.precision + metrics.recall;
    const score = denominator === 0 ? 0 :
      (1 + betaSquared) * metrics.precision * metrics.recall / denominator;
    if (score > bestScore + 1e-12 ||
        (Math.abs(score - bestScore) <= 1e-12 && metrics.precision > bestPrecision)) {
      bestScore = score;
      bestPrecision = metrics.precision;
      bestThreshold = threshold;
    }
  }
  return bestThreshold;
}

function calibrateSlotThresholds(data, model) {
  const globalScores = model.slotLabels.map(() => []);
  const localeScores = Object.fromEntries(model.locales.map(locale =>
    [locale, model.slotLabels.map(() => [])]));
  for (let row = 0; row < data.splits.length; row += 1) {
    if (data.splits[row] !== 1) continue;
    const features = rowFeatures(data, row);
    const locale = model.locales[data.locales[row]];
    for (let slot = 0; slot < model.slotLabels.length; slot += 1) {
      const item = {
        probability: score(features, model.weights[slot], model.biases[slot]),
        actual: hasSlot(data, row, slot)
      };
      globalScores[slot].push(item);
      localeScores[locale][slot].push(item);
    }
  }
  const global = globalScores.map((rows, slot) => {
    invariant(rows.length > 0, "validación vacía para slot: " + model.slotLabels[slot]);
    return selectFbetaThreshold(rows);
  });
  const byLocale = Object.fromEntries(model.locales.map(locale => {
    const thresholds = localeScores[locale].map((rows, slot) => {
      invariant(rows.length > 0, "validación vacía para locale/slot: " + locale + "/" + model.slotLabels[slot]);
      const positiveCount = rows.reduce((sum, row) => sum + Number(row.actual), 0);
      // Avoid overfitting rare locale-slot combinations; fall back to the
      // cross-locale validation threshold until at least 20 positives exist.
      return positiveCount >= 20 ? selectFbetaThreshold(rows, global[slot]) : global[slot];
    });
    return [locale, thresholds];
  }));
  return { global, byLocale };
}

function evaluate(data, model, splitCode) {
  const slotCounts = model.slotLabels.map(() => ({ tp:0, fp:0, fn:0, tn:0 }));
  const localeCounts = model.locales.map(() => ({ tp:0, fp:0, fn:0, tn:0 }));
  let examples = 0;
  for (let row = 0; row < data.splits.length; row += 1) {
    if (data.splits[row] !== splitCode) continue;
    examples += 1;
    const features = rowFeatures(data, row);
    const locale = data.locales[row];
    for (let slot = 0; slot < model.slotLabels.length; slot += 1) {
      const actual = hasSlot(data, row, slot);
      const predicted = score(features, model.weights[slot], model.biases[slot]) >=
        (model.slotThresholdsByLocale?.[model.locales[locale]]?.[slot] ?? model.slotThresholds?.[slot] ?? model.threshold ?? 0.5);
      const key = actual ? (predicted ? "tp" : "fn") : (predicted ? "fp" : "tn");
      slotCounts[slot][key] += 1;
      localeCounts[locale][key] += 1;
    }
  }
  const perSlot = Object.fromEntries(model.slotLabels.map((label, index) =>
    [label, summarizeBinaryMetrics(slotCounts[index])]));
  const active = Object.values(perSlot).filter(item => item.support > 0);
  const macroF1 = active.length ? active.reduce((sum, item) => sum + item.f1, 0) / active.length : 0;
  const micro = slotCounts.reduce((sum, item) => ({
    tp:sum.tp+item.tp, fp:sum.fp+item.fp, fn:sum.fn+item.fn, tn:sum.tn+item.tn
  }), { tp:0, fp:0, fn:0, tn:0 });
  const perLocale = Object.fromEntries(model.locales.map((locale, index) => {
    const metrics = summarizeBinaryMetrics(localeCounts[index]);
    return [locale, { ...metrics, microF1: metrics.f1 }];
  }));
  const byBaseLanguage = {};
  for (const [locale, metrics] of Object.entries(perLocale)) {
    const base = LOCALE_TO_TARGET[locale][0];
    const target = byBaseLanguage[base] ??= { tp:0, fp:0, fn:0, tn:0, localeTags:[] };
    for (const key of ["tp","fp","fn","tn"]) target[key] += metrics[key];
    target.localeTags.push(locale);
  }
  for (const [base, counts] of Object.entries(byBaseLanguage)) {
    const metrics = summarizeBinaryMetrics(counts);
    byBaseLanguage[base] = { ...metrics, microF1: metrics.f1, localeTags: counts.localeTags.sort() };
  }
  return {
    examples, slotTypeCount: model.slotLabels.length,
    microF1: summarizeBinaryMetrics(micro).f1, macroF1,
    perSlot, byLocale: perLocale, byBaseLanguage
  };
}

export async function trainMassiveSlotPresenceHead({
  inputPath = DEFAULT_INPUT, outputRoot = DEFAULT_OUTPUT,
  epochs = SLOT_EPOCHS, learningRate = SLOT_LEARNING_RATE, seed = 30122026
} = {}) {
  invariant(Number.isInteger(epochs) && epochs >= 1 && epochs <= 8 &&
    Number.isFinite(learningRate) && learningRate > 0 && learningRate <= 0.2,
  "parámetros de entrenamiento fuera de rango.");
  const meta = await scanDataset(inputPath);
  const data = await loadDataset(inputPath, meta);
  const weights = meta.slotLabels.map(() => new Float32Array(VOCAB_SIZE));
  const biases = meta.slotLabels.map(() => 0);
  const trainRows = [];
  for (let i = 0; i < meta.total; i += 1) if (data.splits[i] === 0) trainRows.push(i);
  const trainingBySlot = meta.slotLabels.map((_, slot) => {
    const positives = [], negatives = [];
    for (const row of trainRows) (hasSlot(data, row, slot) ? positives : negatives).push(row);
    invariant(positives.length > 0 && negatives.length > 0,
      "slot sin positivos o negativos suficientes: " + meta.slotLabels[slot]);
    const negativeSampleCount = Math.min(
      negatives.length, positives.length * SLOT_NEGATIVE_TO_POSITIVE_RATIO
    );
    return { positives, negatives, negativeSampleCount };
  });
  for (let epoch = 0; epoch < epochs; epoch += 1) {
    for (let slot = 0; slot < meta.slotLabels.length; slot += 1) {
      const random = seededRandom(seed + epoch * 1009 + slot * 9176);
      const sample = trainingBySlot[slot];
      // Keep every positive and sample up to 4 negatives per positive. The former
      // 1:1 balance distorted the training prior and caused severe false positives
      // on naturally sparse slot labels. Validation-only threshold calibration
      // remains responsible for the final operating point.
      const positiveRows = shuffle(sample.positives.slice(), random);
      const negativeRows = shuffle(sample.negatives.slice(), random).slice(0, sample.negativeSampleCount);
      const batch = shuffle([
        ...positiveRows.map(row => [row,1]),
        ...negativeRows.map(row => [row,0])
      ], random);
      for (const [row, target] of batch) {
        biases[slot] = trainOne(rowFeatures(data, row), target, weights[slot], biases[slot], learningRate);
      }
    }
  }
  const model = {
    schemaVersion:"1.0.0", modelId:"data30-massive-slot-presence-logistic-1",
    modelType:"multi-label-char-ngram-logistic-output-head",
    task:"slot-type-presence-classification-not-span-extraction",
    datasetId:"amazon-massive", datasetVersion:"1.1", license:MASSIVE_LICENSE,
    attribution:"FitzGerald et al. (2023), MASSIVE, ACL 2023; Amazon.com Inc. or its affiliates; CC BY 4.0.",
    vocabSize:VOCAB_SIZE, featureLimit:SLOT_FEATURE_LIMIT, threshold:0.5,
    slotLabels:meta.slotLabels, unmodeledSlotLabels:meta.unmodeledSlotLabels, locales:meta.locales,
    weights:weights.map(values => Array.from(values)), biases,
    trainingExamples:meta.counts.train, sampledTrainingExamplesPerEpoch:trainingBySlot.reduce((sum, item) => sum + item.positives.length + item.negativeSampleCount, 0),
    negativeToPositiveSamplingRatio:SLOT_NEGATIVE_TO_POSITIVE_RATIO, validationExamples:meta.counts.validation,
    testExamples:meta.counts.test, epochs, learningRate,
    limitations:["slot type presence only","does not extract slot value spans","not narrative entity/event extraction","slot labels absent from train are excluded and reported separately"]
  };
  const calibratedThresholds = calibrateSlotThresholds(data, model);
  model.slotThresholds = calibratedThresholds.global;
  model.slotThresholdsByLocale = calibratedThresholds.byLocale;
  const validation = evaluate(data, model, 1);
  const test = evaluate(data, model, 2);
  const payload = JSON.stringify({ ...model, validation, test }, null, 2) + "\n";
  const outRoot = resolve(outputRoot);
  await mkdir(outRoot, { recursive:true, mode:0o700 });
  const rootReal = await realpath(outRoot);
  const target = resolve(rootReal, "massive-slot-presence-model.json");
  invariant(within(rootReal, target), "ruta de salida fuera del staging.");
  await writeFile(target, payload, { encoding:"utf8", flag:"w", mode:0o600 });
  const report = {
    status:"trained-private-slot-presence-head",
    modelId:model.modelId, modelBytes:Buffer.byteLength(payload),
    modelSha256:sha256(payload), slotTypeCount:model.slotLabels.length,
    trainingExamples:model.trainingExamples, sampledTrainingExamplesPerEpoch:model.sampledTrainingExamplesPerEpoch,
    negativeToPositiveSamplingRatio:model.negativeToPositiveSamplingRatio, validationExamples:model.validationExamples,
    testExamples:model.testExamples, epochs, validation:{microF1:validation.microF1,macroF1:validation.macroF1},
    test:{microF1:test.microF1,macroF1:test.macroF1,byLocale:test.byLocale,byBaseLanguage:test.byBaseLanguage},
    unmodeledSlotLabels:model.unmodeledSlotLabels,
    limitations:model.limitations,
    source:{datasetId:model.datasetId,datasetVersion:model.datasetVersion,license:model.license,attribution:model.attribution}
  };
  const reportPath = resolve(rootReal, "massive-slot-presence-training-report.json");
  invariant(within(rootReal, reportPath), "ruta del informe fuera del staging.");
  await writeFile(reportPath, serializeSlotTrainingReport(report), { encoding:"utf8", flag:"w", mode:0o600 });
  return report;
}

async function main() {
  const report = await trainMassiveSlotPresenceHead();
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
