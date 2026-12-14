#!/usr/bin/env node
/**
 * DATA-30 auxiliary neural head — MASSIVE slot-type presence.
 * Predicts which slot types occur in an utterance. It does not predict span
 * boundaries. Train/dev/test are kept separate and only aggregate metrics and
 * weights are returned; no utterance text or worker identifiers are serialized.
 */
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { lstat, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { createInterface } from "node:readline";
import { LOCALE_TO_TARGET } from "./acquire-massive-1.1-auxiliary.mjs";

const VOCAB_SIZE = 8192;
const FEATURE_LIMIT = 24;
const EMBEDDING_DIM = 24;
const HIDDEN_DIM = 48;
const MAX_SLOT_TYPES = 128;
const SOURCE_LICENSE = "CC-BY-4.0";
const SOURCE_ATTRIBUTION = "FitzGerald et al. (2023), MASSIVE, ACL 2023; Amazon.com Inc. or its affiliates; CC BY 4.0.";

function invariant(value, message) {
  if (!value) throw new Error("MASSIVE slot-presence head: " + message);
}
const sha256 = value => createHash("sha256").update(value).digest("hex");
function restoreFloat32(values, expectedLength, label) {
  invariant(Array.isArray(values) && values.length === expectedLength && values.every(Number.isFinite),
    "checkpoint slot-presence tiene pesos inválidos: " + label);
  return Float32Array.from(values);
}
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}
function sigmoid(value) {
  const clipped = Math.max(-30, Math.min(30, value));
  return 1 / (1 + Math.exp(-clipped));
}

export function deriveSlotPresenceWeights(positiveCounts, totalExamples, maxWeight = 256) {
  invariant(Array.isArray(positiveCounts) && positiveCounts.length > 0 &&
    positiveCounts.every(count => Number.isSafeInteger(count) && count > 0 && count <= totalExamples) &&
    Number.isSafeInteger(totalExamples) && totalExamples > 0 &&
    Number.isFinite(maxWeight) && maxWeight >= 1,
    "se requieren soportes positivos y un total de ejemplos válido.");
  return positiveCounts.map(count => Math.min(maxWeight, Math.max(1, (totalExamples - count) / count)));
}

export function deriveSlotPresenceLocaleWeights(localeCounts, maxWeight = 4) {
  invariant(Array.isArray(localeCounts) && localeCounts.length > 0 &&
    localeCounts.every(count => Number.isSafeInteger(count) && count > 0) &&
    Number.isFinite(maxWeight) && maxWeight >= 1,
    "los conteos de locale deben ser enteros positivos.");
  const total = localeCounts.reduce((sum, count) => sum + count, 0);
  const meanSupport = total / localeCounts.length;
  return localeCounts.map(count => Math.min(maxWeight, Math.sqrt(meanSupport / count)));
}

export function summarizeSlotPresenceCounts(slotLabels, truePositive, falsePositive, falseNegative) {
  invariant(Array.isArray(slotLabels) && slotLabels.length > 0 &&
    Array.isArray(truePositive) && Array.isArray(falsePositive) && Array.isArray(falseNegative) &&
    truePositive.length === slotLabels.length && falsePositive.length === slotLabels.length &&
    falseNegative.length === slotLabels.length &&
    [...truePositive, ...falsePositive, ...falseNegative].every(value =>
      Number.isSafeInteger(value) && value >= 0),
    "conteos multietiqueta incompatibles o inválidos.");
  let sumTp = 0, sumFp = 0, sumFn = 0, macroF1 = 0, active = 0;
  const perSlot = slotLabels.map((slot, index) => {
    const tp = truePositive[index], fp = falsePositive[index], fn = falseNegative[index];
    const precision = tp / (tp + fp || 1);
    const recall = tp / (tp + fn || 1);
    const f1 = precision + recall === 0 ? 0 : 2 * precision * recall / (precision + recall);
    const support = tp + fn;
    if (support > 0) { macroF1 += f1; active += 1; }
    sumTp += tp; sumFp += fp; sumFn += fn;
    return { slot, support, predicted: tp + fp, truePositive: tp, precision, recall, f1 };
  });
  const microPrecision = sumTp / (sumTp + sumFp || 1);
  const microRecall = sumTp / (sumTp + sumFn || 1);
  const microF1 = microPrecision + microRecall === 0
    ? 0 : 2 * microPrecision * microRecall / (microPrecision + microRecall);
  return {
    slotTypeCount: slotLabels.length,
    activeSlotTypes: active,
    macroF1: active ? macroF1 / active : 0,
    microPrecision,
    microRecall,
    microF1,
    truePositiveCount: sumTp,
    predictedPositiveCount: sumTp + sumFp,
    actualPositiveCount: sumTp + sumFn,
    perSlot
  };
}

async function scanDataset(inputPath) {
  const slotTypes = new Set();
  const trainSlotTypes = new Set();
  const slotCountsBySplit = { train: new Map(), validation: new Map(), test: new Map() };
  const counts = { train: 0, validation: 0, test: 0 };
  const examplesWithSlots = { train: 0, validation: 0, test: 0 };
  const examplesWithSlotsByLocaleAndSplit = Object.fromEntries(
    Object.keys(LOCALE_TO_TARGET).map(locale => [locale, { train: 0, validation: 0, test: 0 }])
  );
  const positiveSlotLabelsByLocaleAndSplit = Object.fromEntries(
    Object.keys(LOCALE_TO_TARGET).map(locale => [locale, { train: 0, validation: 0, test: 0 }])
  );
  const locales = new Set();
  let total = 0;
  const rl = createInterface({ input: createReadStream(inputPath, { encoding: "utf8" }), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    const row = JSON.parse(line);
    invariant(row.datasetId === "amazon-massive" && row.license === SOURCE_LICENSE &&
      typeof row.utterance === "string" && row.utterance.trim().length > 0 &&
      ["train", "validation", "test"].includes(row.split) &&
      typeof row.locale === "string" && Object.hasOwn(LOCALE_TO_TARGET, row.locale) &&
      Array.isArray(row.slots),
      "registro fuera del esquema MASSIVE o sin slots estructurados.");
    const rowSlots = new Set();
    for (const item of row.slots) {
      invariant(item && typeof item.slot === "string" && item.slot.length > 0 &&
        typeof item.method === "string" && item.method.length > 0,
        "anotación de slot inválida.");
      rowSlots.add(item.slot);
    }
    counts[row.split] += 1;
    locales.add(row.locale);
    if (rowSlots.size) {
      examplesWithSlots[row.split] += 1;
      examplesWithSlotsByLocaleAndSplit[row.locale][row.split] += 1;
    }
    positiveSlotLabelsByLocaleAndSplit[row.locale][row.split] += rowSlots.size;
    for (const slot of rowSlots) {
      slotTypes.add(slot);
      slotCountsBySplit[row.split].set(slot, (slotCountsBySplit[row.split].get(slot) || 0) + 1);
      if (row.split === "train") trainSlotTypes.add(slot);
    }
    total += 1;
  }
  invariant(total > 0 && counts.train > 0 && counts.validation > 0 && counts.test > 0,
    "faltan particiones train/validation/test.");
  invariant(locales.size === 29, "el corpus no contiene los 29 locales exactos esperados.");
  const slotLabels = [...trainSlotTypes].sort();
  invariant(slotLabels.length >= 2 && slotLabels.length <= MAX_SLOT_TYPES,
    "cantidad de tipos de slot observados en train fuera de rango.");
  const slotCounts = Object.fromEntries(slotLabels.map(slot => [slot, slotCountsBySplit.train.get(slot) || 0]));
  invariant(slotLabels.every(slot => slotCounts[slot] > 0), "tipo de slot sin soporte train.");
  const sortedLocales = [...locales].sort();
  const slotSupervisionLocaleCountBySplit = Object.fromEntries(
    ["train", "validation", "test"].map(split => [
      split, sortedLocales.filter(locale => examplesWithSlotsByLocaleAndSplit[locale][split] > 0).length
    ])
  );
  return {
    total, counts, examplesWithSlots,
    examplesWithSlotsByLocaleAndSplit,
    positiveSlotLabelsByLocaleAndSplit,
    slotSupervisionLocaleCountBySplit,
    locales: sortedLocales,
    slotLabels,
    observedSlotLabels: [...slotTypes].sort(),
    slotCountsBySplit: Object.fromEntries(Object.entries(slotCountsBySplit).map(([split, values]) => [
      split, Object.fromEntries([...values.entries()].sort((a, b) => a[0].localeCompare(b[0])))
    ])),
    trainingSlotCounts: slotCounts
  };
}

async function loadTypedDataset(inputPath, meta, extractCharacterFeatures) {
  invariant(typeof extractCharacterFeatures === "function", "falta extractor de características validado.");
  const ids = new Uint16Array(meta.total * FEATURE_LIMIT);
  const featureCounts = new Uint8Array(meta.total);
  const slotTargets = new Uint8Array(meta.total * meta.slotLabels.length);
  const splits = new Uint8Array(meta.total);
  const locales = new Uint8Array(meta.total);
  const slotMap = new Map(meta.slotLabels.map((value, index) => [value, index]));
  const localeMap = new Map(meta.locales.map((value, index) => [value, index]));
  const splitMap = new Map([["train", 0], ["validation", 1], ["test", 2]]);
  let index = 0;
  const rl = createInterface({ input: createReadStream(inputPath, { encoding: "utf8" }), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    const row = JSON.parse(line);
    invariant(row && typeof row.utterance === "string" && Array.isArray(row.slots) &&
      slotMap && localeMap.has(row.locale) && splitMap.has(row.split),
      "el JSONL cambió o contiene un registro incompleto entre lecturas.");
    const features = extractCharacterFeatures(row.utterance, {
      vocabSize: VOCAB_SIZE, maxFeatures: FEATURE_LIMIT
    });
    invariant(features.length > 0 && features.length <= FEATURE_LIMIT &&
      features.every(id => Number.isInteger(id) && id >= 0 && id < VOCAB_SIZE),
      "vector de características inválido.");
    featureCounts[index] = features.length;
    const featureOffset = index * FEATURE_LIMIT;
    for (let j = 0; j < features.length; j += 1) ids[featureOffset + j] = features[j];
    const targetOffset = index * meta.slotLabels.length;
    for (const item of row.slots) {
      const slotId = slotMap.get(item.slot);
      if (slotId !== undefined) slotTargets[targetOffset + slotId] = 1;
    }
    splits[index] = splitMap.get(row.split);
    locales[index] = localeMap.get(row.locale);
    index += 1;
  }
  invariant(index === meta.total, "el JSONL cambió entre el escaneo y la carga.");
  return { ids, featureCounts, slotTargets, splits, locales };
}

function rowFeatures(data, index, reusableBuffer = null) {
  const count = data.featureCounts[index];
  const offset = index * FEATURE_LIMIT;
  const features = reusableBuffer ?? new Array(count);
  features.length = count;
  for (let j = 0; j < count; j += 1) features[j] = data.ids[offset + j];
  return features;
}

function initializeModel(slotCount, seed) {
  const random = seededRandom(seed);
  const embed = new Float32Array(VOCAB_SIZE * EMBEDDING_DIM);
  const w1 = new Float32Array(EMBEDDING_DIM * HIDDEN_DIM);
  const b1 = new Float32Array(HIDDEN_DIM);
  const w2 = new Float32Array(HIDDEN_DIM * slotCount);
  const b2 = new Float32Array(slotCount);
  const embeddingScale = Math.sqrt(3 / EMBEDDING_DIM);
  const hiddenScale = Math.sqrt(6 / (EMBEDDING_DIM + HIDDEN_DIM));
  const outputScale = Math.sqrt(6 / (HIDDEN_DIM + slotCount));
  for (let i = 0; i < embed.length; i += 1) embed[i] = (random() * 2 - 1) * embeddingScale;
  for (let i = 0; i < w1.length; i += 1) w1[i] = (random() * 2 - 1) * hiddenScale;
  for (let i = 0; i < w2.length; i += 1) w2[i] = (random() * 2 - 1) * outputScale;
  return { embed, w1, b1, w2, b2, slotCount };
}

function forward(features, model, scratch = null) {
  const x = scratch?.x ?? new Float32Array(EMBEDDING_DIM);
  x.fill(0);
  for (const id of features) {
    const offset = id * EMBEDDING_DIM;
    for (let d = 0; d < EMBEDDING_DIM; d += 1) x[d] += model.embed[offset + d] / features.length;
  }
  const h = scratch?.h ?? new Float32Array(HIDDEN_DIM);
  const pre = scratch?.pre ?? new Float32Array(HIDDEN_DIM);
  for (let j = 0; j < HIDDEN_DIM; j += 1) {
    let sum = model.b1[j];
    for (let d = 0; d < EMBEDDING_DIM; d += 1) sum += x[d] * model.w1[d * HIDDEN_DIM + j];
    pre[j] = sum;
    h[j] = sum > 0 ? sum : 0;
  }
  const probabilities = scratch?.probabilities ?? new Float32Array(model.slotCount);
  for (let slot = 0; slot < model.slotCount; slot += 1) {
    let sum = model.b2[slot];
    for (let j = 0; j < HIDDEN_DIM; j += 1) sum += h[j] * model.w2[j * model.slotCount + slot];
    probabilities[slot] = sigmoid(sum);
  }
  const result = scratch?.output ?? {};
  result.x = x; result.h = h; result.pre = pre; result.probabilities = probabilities;
  return result;
}

function trainOne(features, targetBuffer, targetOffset, model, learningRate,
  positiveWeights, localeWeight, slotDeltas, deltaHidden, deltaInput, forwardScratch = null) {
  const out = forward(features, model, forwardScratch);
  let loss = 0;
  for (let slot = 0; slot < model.slotCount; slot += 1) {
    const target = targetBuffer[targetOffset + slot];
    const probability = Math.max(1e-7, Math.min(1 - 1e-7, out.probabilities[slot]));
    const weight = target ? positiveWeights[slot] : 1;
    slotDeltas[slot] = (out.probabilities[slot] - target) *
      weight * localeWeight / model.slotCount;
    loss -= target ? Math.log(probability) : Math.log(1 - probability);
  }
  for (let j = 0; j < HIDDEN_DIM; j += 1) {
    let sum = 0;
    const base = j * model.slotCount;
    for (let slot = 0; slot < model.slotCount; slot += 1) {
      sum += model.w2[base + slot] * slotDeltas[slot];
    }
    deltaHidden[j] = out.pre[j] > 0 ? sum : 0;
  }
  for (let j = 0; j < HIDDEN_DIM; j += 1) {
    const base = j * model.slotCount;
    for (let slot = 0; slot < model.slotCount; slot += 1) {
      model.w2[base + slot] -= learningRate * out.h[j] * slotDeltas[slot];
    }
  }
  for (let slot = 0; slot < model.slotCount; slot += 1) {
    model.b2[slot] -= learningRate * slotDeltas[slot];
  }
  for (let d = 0; d < EMBEDDING_DIM; d += 1) {
    let sum = 0;
    const base = d * HIDDEN_DIM;
    for (let j = 0; j < HIDDEN_DIM; j += 1) sum += model.w1[base + j] * deltaHidden[j];
    deltaInput[d] = sum;
  }
  for (let d = 0; d < EMBEDDING_DIM; d += 1) {
    const base = d * HIDDEN_DIM;
    for (let j = 0; j < HIDDEN_DIM; j += 1) {
      model.w1[base + j] -= learningRate * out.x[d] * deltaHidden[j];
    }
  }
  for (let j = 0; j < HIDDEN_DIM; j += 1) model.b1[j] -= learningRate * deltaHidden[j];
  const embeddingRate = learningRate / features.length;
  for (const id of features) {
    const base = id * EMBEDDING_DIM;
    for (let d = 0; d < EMBEDDING_DIM; d += 1) {
      model.embed[base + d] -= embeddingRate * deltaInput[d];
    }
  }
  return loss / model.slotCount;
}

function summarizeCounts(slotLabels, tp, fp, fn) {
  return summarizeSlotPresenceCounts(slotLabels, tp, fp, fn);
}

export function chooseSlotThresholdFromCounts(candidates, truePositive, falsePositive, falseNegative) {
  invariant(Array.isArray(candidates) && candidates.length > 0 &&
    candidates.every(value => Number.isFinite(value) && value > 0 && value < 1) &&
    Array.isArray(truePositive) && Array.isArray(falsePositive) && Array.isArray(falseNegative) &&
    truePositive.length === candidates.length && falsePositive.length === candidates.length &&
    falseNegative.length === candidates.length &&
    [...truePositive, ...falsePositive, ...falseNegative].every(value =>
      Number.isSafeInteger(value) && value >= 0),
    "candidatos o conteos de calibración inválidos.");
  const ranked = candidates.map((threshold, index) => {
    const tp = truePositive[index], fp = falsePositive[index], fn = falseNegative[index];
    const precision = tp / (tp + fp || 1);
    const recall = tp / (tp + fn || 1);
    const f1 = precision + recall === 0 ? 0 : 2 * precision * recall / (precision + recall);
    return { threshold, truePositive: tp, falsePositive: fp, falseNegative: fn, precision, recall, f1 };
  }).sort((a, b) => b.f1 - a.f1 || b.precision - a.precision || b.threshold - a.threshold);
  return ranked[0];
}

function calibrateSlotThresholds(data, model, candidates) {
  const slotCount = model.slotCount;
  const counts = model.slotLabels.map(() => candidates.map(() => ({ tp: 0, fp: 0, fn: 0 })));
  let examples = 0;
  for (let index = 0; index < data.splits.length; index += 1) {
    if (data.splits[index] !== 1) continue;
    const probabilities = forward(rowFeatures(data, index), model).probabilities;
    const offset = index * slotCount;
    for (let slot = 0; slot < slotCount; slot += 1) {
      const actual = data.slotTargets[offset + slot] === 1;
      const values = counts[slot];
      for (let candidate = 0; candidate < candidates.length; candidate += 1) {
        const predicted = probabilities[slot] >= candidates[candidate];
        if (actual && predicted) values[candidate].tp += 1;
        else if (predicted) values[candidate].fp += 1;
        else if (actual) values[candidate].fn += 1;
      }
    }
    examples += 1;
  }
  const bySlot = model.slotLabels.map((slot, index) => {
    const slotCounts = counts[index];
    const support = slotCounts[0].tp + slotCounts[0].fn;
    const selected = support > 0
      ? chooseSlotThresholdFromCounts(
        candidates,
        slotCounts.map(value => value.tp),
        slotCounts.map(value => value.fp),
        slotCounts.map(value => value.fn)
      )
      : { threshold: 0.5, truePositive: 0, falsePositive: 0, falseNegative: 0,
        precision: 0, recall: 0, f1: 0 };
    return { slot, support, ...selected };
  });
  const active = bySlot.filter(value => value.support > 0);
  return {
    examples,
    thresholdsBySlot: Object.fromEntries(bySlot.map(value => [value.slot, value.threshold])),
    bySlot,
    validationMacroF1: active.length
      ? active.reduce((sum, value) => sum + value.f1, 0) / active.length : 0
  };
}

function evaluate(data, model, splitCode, threshold = 0.5, includeBreakdown = true) {
  const slotCount = model.slotCount;
  invariant((Array.isArray(threshold) && threshold.length === slotCount &&
    threshold.every(value => Number.isFinite(value) && value > 0 && value < 1)) ||
    (!Array.isArray(threshold) && Number.isFinite(threshold) && threshold > 0 && threshold < 1),
    "umbral de decisión global o por slot inválido.");
  const thresholds = Array.isArray(threshold) ? threshold : Array(slotCount).fill(threshold);
  const tp = Array(slotCount).fill(0);
  const fp = Array(slotCount).fill(0);
  const fn = Array(slotCount).fill(0);
  const localeStats = includeBreakdown ? model.locales.map(() => ({
    tp: Array(slotCount).fill(0), fp: Array(slotCount).fill(0), fn: Array(slotCount).fill(0),
    examples: 0, exactMatches: 0
  })) : null;
  let examples = 0, exactMatches = 0, binaryCrossEntropySum = 0;
  for (let index = 0; index < data.splits.length; index += 1) {
    if (data.splits[index] !== splitCode) continue;
    const output = forward(rowFeatures(data, index), model).probabilities;
    const targetOffset = index * slotCount;
    let exact = true;
    if (localeStats) localeStats[data.locales[index]].examples += 1;
    for (let slot = 0; slot < slotCount; slot += 1) {
      const actual = data.slotTargets[targetOffset + slot] === 1;
      const clippedProbability = Math.max(1e-7, Math.min(1 - 1e-7, output[slot]));
      binaryCrossEntropySum -= actual ? Math.log(clippedProbability) : Math.log(1 - clippedProbability);
      const predicted = output[slot] >= thresholds[slot];
      if (actual && predicted) { tp[slot] += 1; if (localeStats) localeStats[data.locales[index]].tp[slot] += 1; }
      else if (predicted) { fp[slot] += 1; if (localeStats) localeStats[data.locales[index]].fp[slot] += 1; exact = false; }
      else if (actual) { fn[slot] += 1; if (localeStats) localeStats[data.locales[index]].fn[slot] += 1; exact = false; }
      if (actual !== predicted) exact = false;
    }
    if (exact) {
      exactMatches += 1;
      if (localeStats) localeStats[data.locales[index]].exactMatches += 1;
    }
    examples += 1;
  }
  const summary = summarizeCounts(model.slotLabels, tp, fp, fn);
  const result = {
    examples,
    decisionThreshold: Array.isArray(threshold) ? Object.fromEntries(model.slotLabels.map((slot, index) => [slot, thresholds[index]])) : threshold,
    binaryCrossEntropy: examples && slotCount ? binaryCrossEntropySum / (examples * slotCount) : 0,
    exactSetAccuracy: examples ? exactMatches / examples : 0,
    ...summary
  };
  if (!includeBreakdown) return result;
  const byLocale = Object.fromEntries(model.locales.map((locale, index) => {
    const value = localeStats[index];
    return [locale, {
      examples: value.examples,
      exactSetAccuracy: value.examples ? value.exactMatches / value.examples : 0,
      ...summarizeCounts(model.slotLabels, value.tp, value.fp, value.fn)
    }];
  }));
  const baseCounts = new Map();
  for (let index = 0; index < model.locales.length; index += 1) {
    const base = LOCALE_TO_TARGET[model.locales[index]]?.[0];
    invariant(typeof base === "string", "locale sin idioma base autorizado: " + model.locales[index]);
    let entry = baseCounts.get(base);
    if (!entry) {
      entry = { tp: Array(slotCount).fill(0), fp: Array(slotCount).fill(0), fn: Array(slotCount).fill(0), examples: 0, exactMatches: 0 };
      baseCounts.set(base, entry);
    }
    const value = localeStats[index];
    entry.examples += value.examples;
    entry.exactMatches += value.exactMatches;
    for (let slot = 0; slot < slotCount; slot += 1) {
      entry.tp[slot] += value.tp[slot];
      entry.fp[slot] += value.fp[slot];
      entry.fn[slot] += value.fn[slot];
    }
  }
  const byBaseLanguage = Object.fromEntries([...baseCounts.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([base, value]) => [
    base, {
      examples: value.examples,
      exactSetAccuracy: value.examples ? value.exactMatches / value.examples : 0,
      ...summarizeCounts(model.slotLabels, value.tp, value.fp, value.fn)
    }
  ]));
  return { ...result, byLocale, byBaseLanguage };
}

export async function trainMassiveSlotPresenceHead({
  inputPath,
  learningRate = 0.02,
  epochs = 10,
  seed = 30121212,
  featureExtractor,
  checkpointStore = null,
  checkpointFingerprint = null,
  checkpointId = "massive-slot-type-presence"
} = {}) {
  invariant(Number.isFinite(learningRate) && learningRate > 0 && learningRate <= 0.2,
    "learningRate fuera de rango.");
  invariant(Number.isInteger(epochs) && epochs >= 1 && epochs <= 10,
    "epochs debe estar entre 1 y 10.");
  invariant(typeof inputPath === "string" && inputPath.length > 0,
    "inputPath es obligatorio.");
  const inputInfo = await lstat(inputPath);
  invariant(!inputInfo.isSymbolicLink() && inputInfo.isFile() && inputInfo.size > 0 &&
    inputInfo.size <= 1024 * 1024 * 1024, "el JSONL debe ser un archivo regular menor de 1 GiB.");
  const extractor = featureExtractor || (await import("./train-massive-intent-neural-head.mjs")).extractCharacterFeatures;
  invariant(typeof extractor === "function", "extractor de características no disponible.");
  const meta = await scanDataset(inputPath);
  const data = await loadTypedDataset(inputPath, meta, extractor);
  const model = initializeModel(meta.slotLabels.length, seed);
  model.slotLabels = meta.slotLabels;
  model.locales = meta.locales;
  invariant(checkpointStore === null || (typeof checkpointStore.load === "function" &&
    typeof checkpointStore.save === "function"), "checkpointStore inválido.");
  invariant(checkpointFingerprint === null ||
    (typeof checkpointFingerprint === "string" && /^[a-f0-9]{64}$/u.test(checkpointFingerprint)),
    "checkpointFingerprint debe ser SHA-256.");
  invariant(typeof checkpointId === "string" && /^[a-z0-9][a-z0-9._-]{0,127}$/iu.test(checkpointId),
    "checkpointId inválido.");
  const trainingFingerprint = checkpointStore
    ? sha256(JSON.stringify({
      task: "slot-presence", checkpointFingerprint, checkpointId,
      architecture: "one-hidden-layer-character-ngram-embedding-multilabel-slot-presence-mlp-v1",
      slotLabels: meta.slotLabels, locales: meta.locales, splitCounts: meta.counts,
      learningRate, seed, epochSchedule: "sqrt-decay-v1"
    }))
    : null;
  const priorCheckpoint = checkpointStore ? checkpointStore.load(checkpointId) : null;
  const trainIndices = [];
  const trainLocaleCounts = Array(meta.locales.length).fill(0);
  const trainSlotCounts = meta.slotLabels.map(slot => meta.trainingSlotCounts[slot]);
  const positiveWeights = deriveSlotPresenceWeights(trainSlotCounts,
    meta.counts.train > 0 ? meta.counts.train : trainIndices.length, 256);
  let trainingExamplesWithSlots = 0;
  let trainingPositiveLabels = 0;
  for (let index = 0; index < meta.total; index += 1) {
    if (data.splits[index] !== 0) continue;
    trainIndices.push(index);
    trainLocaleCounts[data.locales[index]] += 1;
    const offset = index * model.slotCount;
    let count = 0;
    for (let slot = 0; slot < model.slotCount; slot += 1) {
      if (data.slotTargets[offset + slot]) { count += 1; trainingPositiveLabels += 1; }
    }
    if (count > 0) trainingExamplesWithSlots += 1;
  }
  invariant(trainIndices.length === meta.counts.train, "conteo train inconsistente.");
  const localeWeights = deriveSlotPresenceLocaleWeights(trainLocaleCounts);
  const trainingWeightsBySlot = Object.fromEntries(model.slotLabels.map((slot, index) => [
    slot, positiveWeights[index]
  ]));
  const localeWeightsByTag = Object.fromEntries(meta.locales.map((locale, index) => [
    locale, localeWeights[index]
  ]));
  const slotDeltas = new Float32Array(model.slotCount);
  const deltaHidden = new Float32Array(HIDDEN_DIM);
  const deltaInput = new Float32Array(EMBEDDING_DIM);
  let bestModel = null, bestValidation = null, bestEpoch = 0, staleEpochs = 0;
  let validationHistory = [];
  let trainingLossByEpoch = [];
  let epochsCompleted = 0, startEpoch = 0;
  const serializeSlotModel = value => ({
    slotCount: value.slotCount, slotLabels: value.slotLabels, locales: value.locales,
    embed: Array.from(value.embed), w1: Array.from(value.w1), b1: Array.from(value.b1),
    w2: Array.from(value.w2), b2: Array.from(value.b2)
  });
  const restoreSlotModel = (value, label) => {
    invariant(value && value.slotCount === meta.slotLabels.length &&
      JSON.stringify(value.slotLabels) === JSON.stringify(meta.slotLabels) &&
      JSON.stringify(value.locales) === JSON.stringify(meta.locales),
    "checkpoint slot-presence no coincide en tipos o locales: " + label);
    return {
      slotCount: value.slotCount, slotLabels: value.slotLabels, locales: value.locales,
      embed: restoreFloat32(value.embed, VOCAB_SIZE * EMBEDDING_DIM, label + ".embed"),
      w1: restoreFloat32(value.w1, EMBEDDING_DIM * HIDDEN_DIM, label + ".w1"),
      b1: restoreFloat32(value.b1, HIDDEN_DIM, label + ".b1"),
      w2: restoreFloat32(value.w2, HIDDEN_DIM * meta.slotLabels.length, label + ".w2"),
      b2: restoreFloat32(value.b2, meta.slotLabels.length, label + ".b2")
    };
  };
  if (priorCheckpoint !== null) {
    invariant(priorCheckpoint.schemaVersion === "data30-massive-slot-epoch-checkpoint/1.0.0" &&
      priorCheckpoint.checkpointId === checkpointId &&
      priorCheckpoint.trainingFingerprint === trainingFingerprint &&
      Number.isSafeInteger(priorCheckpoint.nextEpoch) && priorCheckpoint.nextEpoch >= 1 &&
      priorCheckpoint.nextEpoch <= epochs,
    "checkpoint slot-presence incompatible con los datos, tarea, seed o configuración actuales.");
    invariant(Array.isArray(priorCheckpoint.trainIndices) &&
      priorCheckpoint.trainIndices.length === trainIndices.length &&
      new Set(priorCheckpoint.trainIndices).size === trainIndices.length &&
      priorCheckpoint.trainIndices.every(index => Number.isSafeInteger(index) && index >= 0 &&
        index < meta.total && data.splits[index] === 0),
    "orden de índices train del checkpoint slot-presence inválido.");
    invariant(Array.isArray(priorCheckpoint.validationHistory) &&
      priorCheckpoint.validationHistory.length === priorCheckpoint.nextEpoch &&
      Array.isArray(priorCheckpoint.trainingLossByEpoch) &&
      priorCheckpoint.trainingLossByEpoch.length === priorCheckpoint.nextEpoch &&
      priorCheckpoint.trainingLossByEpoch.every(Number.isFinite) &&
      Number.isSafeInteger(priorCheckpoint.bestEpoch) && priorCheckpoint.bestEpoch >= 1 &&
      priorCheckpoint.bestEpoch <= priorCheckpoint.nextEpoch &&
      Number.isSafeInteger(priorCheckpoint.staleEpochs) && priorCheckpoint.staleEpochs >= 0 &&
      priorCheckpoint.staleEpochs <= 2 && priorCheckpoint.bestValidation,
    "historial/selección del checkpoint slot-presence inválido.");
    trainIndices.length = 0;
    for (const index of priorCheckpoint.trainIndices) trainIndices.push(index);
    Object.assign(model, restoreSlotModel(priorCheckpoint.model, "current"));
    bestModel = restoreSlotModel(priorCheckpoint.bestModel, "best");
    bestValidation = priorCheckpoint.bestValidation;
    bestEpoch = priorCheckpoint.bestEpoch;
    staleEpochs = priorCheckpoint.staleEpochs;
    validationHistory = [...priorCheckpoint.validationHistory];
    trainingLossByEpoch = [...priorCheckpoint.trainingLossByEpoch];
    epochsCompleted = priorCheckpoint.nextEpoch;
    startEpoch = priorCheckpoint.nextEpoch;
  }
  // Reuse one feature array for every training row instead of allocating one per example.
  const trainingFeatureBuffer = [];
  const trainingForwardScratch = {
    x: new Float32Array(EMBEDDING_DIM),
    h: new Float32Array(HIDDEN_DIM),
    pre: new Float32Array(HIDDEN_DIM),
    probabilities: new Float32Array(model.slotCount),
    output: {}
  };
  for (let epoch = startEpoch; epoch < epochs && staleEpochs < 2; epoch += 1) {
    const random = seededRandom(seed + 1 + epoch);
    for (let i = trainIndices.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [trainIndices[i], trainIndices[j]] = [trainIndices[j], trainIndices[i]];
    }
    const epochRate = learningRate / Math.sqrt(epoch + 1);
    let epochLoss = 0;
    for (const index of trainIndices) {
      const localeId = data.locales[index];
      const offset = index * model.slotCount;
      epochLoss += trainOne(rowFeatures(data, index, trainingFeatureBuffer), data.slotTargets, offset, model, epochRate,
        positiveWeights, localeWeights[localeId], slotDeltas, deltaHidden, deltaInput,
        trainingForwardScratch);
    }
    epochsCompleted = epoch + 1;
    trainingLossByEpoch.push(epochLoss / trainIndices.length);
    const validationAtEpoch = evaluate(data, model, 1, 0.05, false);
    validationHistory.push({
      epoch: epoch + 1,
      binaryCrossEntropy: validationAtEpoch.binaryCrossEntropy,
      macroF1AtMonitorThreshold: validationAtEpoch.macroF1,
      microF1AtMonitorThreshold: validationAtEpoch.microF1,
      exactSetAccuracyAtMonitorThreshold: validationAtEpoch.exactSetAccuracy,
      monitorThreshold: 0.05
    });
    const improved = !bestValidation ||
      validationAtEpoch.binaryCrossEntropy < bestValidation.binaryCrossEntropy - 1e-9 ||
      (Math.abs(validationAtEpoch.binaryCrossEntropy - bestValidation.binaryCrossEntropy) <= 1e-9 &&
        validationAtEpoch.macroF1 > bestValidation.macroF1);
    if (improved) {
      bestValidation = validationAtEpoch;
      bestEpoch = epoch + 1;
      bestModel = {
        embed: model.embed.slice(), w1: model.w1.slice(), b1: model.b1.slice(),
        w2: model.w2.slice(), b2: model.b2.slice(), slotCount: model.slotCount,
        slotLabels: model.slotLabels, locales: model.locales
      };
      staleEpochs = 0;
    } else {
      staleEpochs += 1;
    }
    if (checkpointStore) {
      checkpointStore.save(checkpointId, {
        schemaVersion: "data30-massive-slot-epoch-checkpoint/1.0.0",
        checkpointId, trainingFingerprint, nextEpoch: epoch + 1, trainIndices,
        model: serializeSlotModel(model), bestModel: serializeSlotModel(bestModel),
        bestValidation, bestEpoch, staleEpochs, validationHistory, trainingLossByEpoch,
        epochsCompleted
      });
    }
  }
  invariant(bestModel && bestValidation, "no se produjo checkpoint de validación.");
  const thresholdCandidates = [
    0.005, 0.01, 0.02, 0.04, 0.06, 0.08, 0.1, 0.15, 0.2,
    0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 0.98
  ];
  const thresholdCalibration = calibrateSlotThresholds(data, bestModel, thresholdCandidates);
  const decisionThresholdsBySlot = bestModel.slotLabels.map(slot =>
    thresholdCalibration.thresholdsBySlot[slot]
  );
  const validation = evaluate(data, bestModel, 1, decisionThresholdsBySlot, true);
  const test = evaluate(data, bestModel, 2, decisionThresholdsBySlot, true);
  const acquisition = JSON.parse(await readFile(resolve(dirname(inputPath), "massive-1.1-acquisition-report.json"), "utf8"));
  invariant(typeof acquisition.sourceArchiveSha256 === "string" &&
    /^[a-f0-9]{64}$/u.test(acquisition.sourceArchiveSha256),
    "recibo de adquisición sin SHA-256 de la fuente.");
  const modelArtifact = {
    modelId: "data30-massive-slot-type-presence-mlp-1",
    modelType: "one-hidden-layer-character-ngram-embedding-multilabel-slot-presence-mlp-v1",
    sourceDataset: "amazon-massive",
    sourceVersion: "1.1",
    sourceLicense: SOURCE_LICENSE,
    attribution: SOURCE_ATTRIBUTION,
    sourceArchiveSha256: acquisition.sourceArchiveSha256,
    vocabSize: VOCAB_SIZE,
    featureLimit: FEATURE_LIMIT,
    embeddingDim: EMBEDDING_DIM,
    hiddenDim: HIDDEN_DIM,
    slotLabels: bestModel.slotLabels,
    locales: bestModel.locales,
    decisionThresholdsBySlot: thresholdCalibration.thresholdsBySlot,
    positiveWeights: trainingWeightsBySlot,
    parameters: {
      slotCount: bestModel.slotCount,
      embed: Array.from(bestModel.embed),
      w1: Array.from(bestModel.w1),
      b1: Array.from(bestModel.b1),
      w2: Array.from(bestModel.w2),
      b2: Array.from(bestModel.b2)
    }
  };
  const report = {
    schemaVersion: "1.0.0",
    modelId: modelArtifact.modelId,
    modelType: modelArtifact.modelType,
    status: "trained-from-real-public-supervised-data",
    task: "multi-label-slot-type-presence-classification",
    sourceDataset: "amazon-massive",
    sourceVersion: "1.1",
    sourceLicense: SOURCE_LICENSE,
    attribution: SOURCE_ATTRIBUTION,
    sourceArchiveSha256: acquisition.sourceArchiveSha256,
    trainingExamples: trainIndices.length,
    trainingExamplesWithAtLeastOneSlot: trainingExamplesWithSlots,
    trainingPositiveSlotLabels: trainingPositiveLabels,
    slotTypeCount: bestModel.slotCount,
    slotLabels: bestModel.slotLabels,
    slotTypesObservedOutsideTrainWithoutTrainSupport: meta.observedSlotLabels
      .filter(slot => !bestModel.slotLabels.includes(slot)),
    sourceSplitCounts: meta.counts,
    examplesWithSlotsBySplit: meta.examplesWithSlots,
    examplesWithSlotsByLocaleAndSplit: meta.examplesWithSlotsByLocaleAndSplit,
    positiveSlotLabelsByLocaleAndSplit: meta.positiveSlotLabelsByLocaleAndSplit,
    slotSupervisionLocaleCountBySplit: meta.slotSupervisionLocaleCountBySplit,
    positiveExamplesBySlotAndSplit: meta.slotCountsBySplit,
    positiveWeightsBySlot: trainingWeightsBySlot,
    localeSampleWeights: localeWeightsByTag,
    trainingEpochs: epochsCompleted,
    bestEpoch,
    learningRate,
    seed,
    trainingAllocationOptimization: {
      reusedFeatureBuffer: true,
      reusedForwardBuffers: true,
      reusedForwardResultObject: true,
      perExampleFeatureArrayAllocationsAvoided: true,
      perExampleForwardTypedArrayAllocationsAvoided: true
    },
    trainingCheckpoint: {
      enabled: Boolean(checkpointStore),
      resumedFromEpoch: startEpoch,
      completedEpochs: epochsCompleted,
      fingerprint: trainingFingerprint
    },
    trainingLossByEpoch,
    validationHistory,
    thresholdCalibration: {
      candidateThresholds: thresholdCandidates,
      validationMacroF1: thresholdCalibration.validationMacroF1,
      bySlot: thresholdCalibration.bySlot
    },
    decisionThresholdsBySlot: thresholdCalibration.thresholdsBySlot,
    validation,
    test,
    testSetUsedForOptimization: false,
    storesUtteranceText: false,
    storesWorkerIdentifiers: false,
    limitations: [
      "predicts which slot types occur in an utterance; it does not locate slot span boundaries",
      "auxiliary semantic supervision only; not narrative comprehension or general text generation",
      "test is held out from training, epoch selection and threshold calibration"
    ]
  };
  return { model: modelArtifact, report };
}
