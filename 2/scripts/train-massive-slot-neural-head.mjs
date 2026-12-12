#!/usr/bin/env node
/**
 * DATA-30 auxiliary neural slot head for the licensed MASSIVE 1.1 corpus.
 * Two-stage, project-owned MLP: BIO entity detector + BIO slot-type classifier.
 * Train split only; checkpoint/threshold selection on validation; test once.
 * Raw text and records remain in the private workspace and never enter outputs.
 */
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import {
  LOCALE_TO_TARGET,
  MASSIVE_URL as SOURCE_URL,
  MASSIVE_VERSION as SOURCE_VERSION,
  MASSIVE_LICENSE,
  MASSIVE_ATTRIBUTION
} from "./acquire-massive-1.1-auxiliary.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const PRIVATE_ROOT = resolve(process.env.AREA2_MASSIVE_PRIVATE_ROOT ||
  resolve(HERE, "../.private-training-corpus/massive-1.1"));
export const DEFAULT_INPUT = resolve(PRIVATE_ROOT, "prepared-intent-slot-training.jsonl");
export const DEFAULT_OUTPUT = PRIVATE_ROOT;
export const VOCAB_SIZE = 4096;
export const FEATURE_LIMIT = 12;
export const EMBEDDING_DIM = 8;
export const HIDDEN_DIM = 12;
export const MAX_EPOCHS = 3;
export const SOURCE_LICENSE = MASSIVE_LICENSE;
export const SOURCE_ATTRIBUTION = MASSIVE_ATTRIBUTION;
export const SOURCE_REPOSITORY = "https://github.com/alexa/massive";
const SEGMENTER_CACHE = new Map();

function invariant(value, message) {
  if (!value) throw new Error("MASSIVE neural slot head: " + message);
}
const within = (root, path) => {
  const rel = relative(root, path);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
};
const hasPrivateFileMode = info => process.platform === "win32" || (info.mode & 0o077) === 0;
function fnv1a(value) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Parse MASSIVE's [slot : entity] markup and prove it reconstructs the raw utterance. */
export function parseAnnotatedSlots(utterance, annotatedUtterance) {
  invariant(typeof utterance === "string" && utterance.length > 0 &&
    typeof annotatedUtterance === "string" && annotatedUtterance.length > 0,
  "utterance/annotatedUtterance vacíos.");
  const pattern = /\[([^\[\]:]+?)\s*:\s*([^\[\]]+?)\]/gu;
  const slots = [];
  let last = 0;
  let reconstructed = "";
  for (const match of annotatedUtterance.matchAll(pattern)) {
    const index = match.index;
    reconstructed += annotatedUtterance.slice(last, index);
    const slot = match[1].trim();
    const entity = match[2].trim();
    invariant(slot.length > 0 && entity.length > 0, "anotación MASSIVE vacía.");
    const start = reconstructed.length;
    reconstructed += entity;
    slots.push({ slot, entity, start, end: reconstructed.length });
    last = index + match[0].length;
  }
  reconstructed += annotatedUtterance.slice(last);
  invariant(reconstructed === utterance,
    "annotatedUtterance no reconstruye exactamente utterance; se rechaza el registro.");
  return slots;
}

/** Locale-aware Unicode tokenization with UTF-16 offsets (same coordinate system as JS strings). */
export function tokenizeText(text, locale) {
  invariant(typeof text === "string" && text.length > 0, "texto vacío para tokenizar.");
  invariant(typeof locale === "string" && locale.length > 0, "locale ausente.");
  let segments;
  if (typeof Intl.Segmenter === "function") {
    let segmenter = SEGMENTER_CACHE.get(locale);
    if (!segmenter) {
      segmenter = new Intl.Segmenter(locale, { granularity: "word" });
      SEGMENTER_CACHE.set(locale, segmenter);
    }
    segments = [...segmenter.segment(text)]
      .filter(item => !/^\s+$/u.test(item.segment))
      .map(item => ({ text: item.segment, start: item.index, end: item.index + item.segment.length }));
  } else {
    segments = [...text.matchAll(/[\p{L}\p{M}\p{N}]+|[^\s]/gu)]
      .map(item => ({ text: item[0], start: item.index, end: item.index + item[0].length }));
  }
  invariant(segments.length > 0 && segments.every(item =>
    item.start >= 0 && item.end > item.start && text.slice(item.start, item.end) === item.text),
  "segmentación Unicode inválida.");
  return segments;
}

/** Convert exact source spans into BIO labels; token boundaries are never fabricated. */
export function labelTokens(tokens, slots) {
  invariant(Array.isArray(tokens) && Array.isArray(slots), "tokens/slots inválidos.");
  const labels = Array(tokens.length).fill("O");
  for (const slot of slots) {
    const covered = [];
    for (let i = 0; i < tokens.length; i += 1) {
      if (tokens[i].start < slot.end && tokens[i].end > slot.start) covered.push(i);
    }
    invariant(covered.length > 0, "una entidad no coincide con ningún token.");
    for (let j = 0; j < covered.length; j += 1) {
      const index = covered[j];
      invariant(labels[index] === "O", "dos entidades se solapan en los mismos tokens.");
      labels[index] = (j === 0 ? "B:" : "I:") + slot.slot;
    }
  }
  return labels;
}

/** Deterministic role-marked char n-gram features from previous/current/next tokens. */
export function extractTokenFeatures(tokens, index, locale, {
  vocabSize = VOCAB_SIZE, maxFeatures = FEATURE_LIMIT
} = {}) {
  invariant(Array.isArray(tokens) && Number.isInteger(index) && index >= 0 && index < tokens.length &&
    typeof locale === "string" && Number.isInteger(vocabSize) && vocabSize > 1 &&
    Number.isInteger(maxFeatures) && maxFeatures > 0, "parámetros de features inválidos.");
  const groups = { P: new Map(), C: new Map(), N: new Map() };
  const add = (role, value, maxN) => {
    const normalized = value.normalize("NFKC").toLocaleLowerCase(locale);
    const chars = Array.from(normalized);
    if (!chars.length) return;
    const wrapped = ["^", ...chars, "$"];
    for (let n = 1; n <= Math.min(maxN, wrapped.length); n += 1) {
      for (let i = 0; i + n <= wrapped.length; i += 1) {
        const gram = wrapped.slice(i, i + n).join("");
        const key = role + "|" + locale + "|" + gram;
        const id = fnv1a(key) % vocabSize;
        groups[role].set(id, (groups[role].get(id) || 0) + 1);
      }
    }
  };
  add("P", index > 0 ? tokens[index - 1].text : "<BOS>", 3);
  add("C", tokens[index].text, 5);
  add("N", index + 1 < tokens.length ? tokens[index + 1].text : "<EOS>", 3);
  const currentLimit = Math.ceil(maxFeatures / 2);
  const previousLimit = Math.floor(maxFeatures / 4);
  const nextLimit = maxFeatures - currentLimit - previousLimit;
  const select = (role, limit) => [...groups[role].entries()]
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .slice(0, limit)
    .map(([id]) => id);
  const features = [...select("C", currentLimit), ...select("P", previousLimit), ...select("N", nextLimit)];
  return features.length ? features : [fnv1a("C|" + locale) % vocabSize];
}

/** Decode BIO labels into exact token-boundary entity spans. */
export function decodeBioEntities(labels, tokens) {
  invariant(Array.isArray(labels) && Array.isArray(tokens) && labels.length === tokens.length,
    "secuencia BIO/tokens inconsistente.");
  const entities = [];
  let active = null;
  const close = () => {
    if (active) entities.push(active);
    active = null;
  };
  for (let i = 0; i < labels.length; i += 1) {
    const value = labels[i];
    if (value === "O") { close(); continue; }
    const match = /^(B|I):(.+)$/u.exec(value);
    invariant(match, "etiqueta BIO desconocida: " + value);
    const prefix = match[1], type = match[2];
    if (prefix === "B" || !active || active.type !== type) {
      close();
      active = { type, start: tokens[i].start, end: tokens[i].end };
    } else {
      active.end = tokens[i].end;
    }
  }
  close();
  return entities;
}

export function scoreEntitySets(goldEntities, predictedEntities) {
  invariant(Array.isArray(goldEntities) && Array.isArray(predictedEntities),
    "las entidades deben ser listas.");
  const key = item => item.type + "|" + item.start + "|" + item.end;
  const gold = new Set(goldEntities.map(key));
  const predicted = new Set(predictedEntities.map(key));
  let truePositive = 0;
  for (const item of predicted) if (gold.has(item)) truePositive += 1;
  const falsePositive = predicted.size - truePositive;
  const falseNegative = gold.size - truePositive;
  const precision = truePositive / (truePositive + falsePositive || 1);
  const recall = truePositive / (truePositive + falseNegative || 1);
  return {
    truePositive, falsePositive, falseNegative,
    goldEntities: gold.size, predictedEntities: predicted.size,
    precision, recall,
    f1: precision + recall === 0 ? 0 : 2 * precision * recall / (precision + recall)
  };
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

export function deriveClassWeights(counts, exponent = 0.5, maxWeight = 4) {
  invariant(Array.isArray(counts) && counts.length >= 2 &&
    counts.every(value => Number.isSafeInteger(value) && value > 0),
  "conteos de clase deben ser enteros positivos.");
  invariant(Number.isFinite(exponent) && exponent >= 0 && exponent <= 1 &&
    Number.isFinite(maxWeight) && maxWeight >= 1, "balance de clases inválido.");
  const total = counts.reduce((sum, value) => sum + value, 0);
  const raw = counts.map(count => Math.min(maxWeight,
    Math.pow(total / (counts.length * count), exponent)));
  const mean = raw.reduce((sum, value) => sum + value, 0) / raw.length;
  return raw.map(value => value / mean);
}

function initializeModel(classCount, seed) {
  const random = seededRandom(seed);
  const embed = new Float32Array(VOCAB_SIZE * EMBEDDING_DIM);
  const w1 = new Float32Array(EMBEDDING_DIM * HIDDEN_DIM);
  const b1 = new Float32Array(HIDDEN_DIM);
  const w2 = new Float32Array(HIDDEN_DIM * classCount);
  const b2 = new Float32Array(classCount);
  const eScale = Math.sqrt(3 / EMBEDDING_DIM);
  const hScale = Math.sqrt(6 / (EMBEDDING_DIM + HIDDEN_DIM));
  const oScale = Math.sqrt(6 / (HIDDEN_DIM + classCount));
  for (let i = 0; i < embed.length; i += 1) embed[i] = (random() * 2 - 1) * eScale;
  for (let i = 0; i < w1.length; i += 1) w1[i] = (random() * 2 - 1) * hScale;
  for (let i = 0; i < w2.length; i += 1) w2[i] = (random() * 2 - 1) * oScale;
  return { embed, w1, b1, w2, b2, classCount };
}

function forward(features, model) {
  const x = new Float32Array(EMBEDDING_DIM);
  for (const id of features) {
    const offset = id * EMBEDDING_DIM;
    for (let d = 0; d < EMBEDDING_DIM; d += 1) x[d] += model.embed[offset + d] / features.length;
  }
  const h = new Float32Array(HIDDEN_DIM);
  const pre = new Float32Array(HIDDEN_DIM);
  for (let j = 0; j < HIDDEN_DIM; j += 1) {
    let sum = model.b1[j];
    for (let d = 0; d < EMBEDDING_DIM; d += 1) sum += x[d] * model.w1[d * HIDDEN_DIM + j];
    pre[j] = sum;
    h[j] = sum > 0 ? sum : 0;
  }
  const probabilities = new Float32Array(model.classCount);
  let max = -Infinity;
  for (let c = 0; c < model.classCount; c += 1) {
    let sum = model.b2[c];
    for (let j = 0; j < HIDDEN_DIM; j += 1) sum += h[j] * model.w2[j * model.classCount + c];
    probabilities[c] = sum;
    if (sum > max) max = sum;
  }
  let total = 0;
  for (let c = 0; c < model.classCount; c += 1) {
    probabilities[c] = Math.exp(probabilities[c] - max);
    total += probabilities[c];
  }
  for (let c = 0; c < model.classCount; c += 1) probabilities[c] /= total;
  return { x, h, pre, probabilities };
}

function trainOne(features, target, model, learningRate, sampleWeight) {
  const out = forward(features, model);
  const delta2 = out.probabilities;
  for (let c = 0; c < delta2.length; c += 1) delta2[c] *= sampleWeight;
  delta2[target] -= sampleWeight;
  const deltaH = new Float32Array(HIDDEN_DIM);
  for (let j = 0; j < HIDDEN_DIM; j += 1) {
    let sum = 0;
    for (let c = 0; c < model.classCount; c += 1) {
      sum += model.w2[j * model.classCount + c] * delta2[c];
    }
    deltaH[j] = out.pre[j] > 0 ? sum : 0;
  }
  const deltaX = new Float32Array(EMBEDDING_DIM);
  for (let d = 0; d < EMBEDDING_DIM; d += 1) {
    let sum = 0;
    for (let j = 0; j < HIDDEN_DIM; j += 1) sum += model.w1[d * HIDDEN_DIM + j] * deltaH[j];
    deltaX[d] = sum;
  }
  for (let j = 0; j < HIDDEN_DIM; j += 1) {
    const offset = j * model.classCount;
    for (let c = 0; c < model.classCount; c += 1) {
      model.w2[offset + c] -= learningRate * out.h[j] * delta2[c];
    }
  }
  for (let c = 0; c < model.classCount; c += 1) model.b2[c] -= learningRate * delta2[c];
  for (let d = 0; d < EMBEDDING_DIM; d += 1) {
    const offset = d * HIDDEN_DIM;
    for (let j = 0; j < HIDDEN_DIM; j += 1) {
      model.w1[offset + j] -= learningRate * out.x[d] * deltaH[j];
    }
  }
  for (let j = 0; j < HIDDEN_DIM; j += 1) model.b1[j] -= learningRate * deltaH[j];
  const scale = learningRate / features.length;
  for (const id of features) {
    const offset = id * EMBEDDING_DIM;
    for (let d = 0; d < EMBEDDING_DIM; d += 1) model.embed[offset + d] -= scale * deltaX[d];
  }
}

async function validateRegisteredSource() {
  const registryPath = resolve(HERE, "../data/external-training-sources/registry.json");
  const info = await lstat(registryPath);
  invariant(info.isFile() && !info.isSymbolicLink() && info.size > 0 && info.size <= 8 * 1024 * 1024,
    "registro de fuentes no es un archivo regular válido.");
  const registry = JSON.parse(await readFile(registryPath, "utf8"));
  const source = registry?.sources?.find(item => item?.datasetId === "amazon-massive");
  invariant(registry?.schemaVersion === "1.0.0" &&
    source?.status === "approved-auxiliary-with-attribution" &&
    source?.license === SOURCE_LICENSE && source?.pinnedRelease === SOURCE_VERSION &&
    source?.datasetUrl === SOURCE_REPOSITORY && source?.downloadUrl === SOURCE_URL &&
    source?.targetExactTagCount === 29 && source?.targetBaseLanguages === 28 &&
    source?.data30InventoryEffect === "none" && source?.productRuntimeIntake === false &&
    source?.attribution === SOURCE_ATTRIBUTION &&
    Array.isArray(source?.exactLocaleTags) &&
    source.exactLocaleTags.length === Object.keys(LOCALE_TO_TARGET).length &&
    new Set(source.exactLocaleTags).size === Object.keys(LOCALE_TO_TARGET).length &&
    Object.keys(LOCALE_TO_TARGET).every(tag => source.exactLocaleTags.includes(tag)),
  "el registro no autoriza exactamente MASSIVE 1.1 o sus condiciones cambiaron.");
}

async function sha256File(path) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest("hex");
}

async function readAcquisitionEvidence(root) {
  const reportPath = resolve(root, "massive-1.1-acquisition-report.json");
  const report = JSON.parse(await readFile(reportPath, "utf8"));
  invariant(report.datasetId === "amazon-massive" && report.datasetVersion === SOURCE_VERSION &&
    report.sourceUrl === SOURCE_URL && report.sourceRepository === SOURCE_REPOSITORY &&
    report.license === SOURCE_LICENSE && report.attribution === SOURCE_ATTRIBUTION &&
    report.status === "real-public-source-acquired-private-training-staging" &&
    report.targetExactLocaleCount === 29 && report.targetBaseLanguageCount === 28 &&
    /^[a-f0-9]{64}$/u.test(report.sourceArchiveSha256 || "") &&
    report.rawTextPublished === false && report.workerIdentifiersRetained === false &&
    report.judgmentsRetained === false,
  "evidencia de adquisición MASSIVE incompleta o incompatible.");
  return report;
}

function validateRecord(row, line) {
  invariant(row && typeof row === "object" && row.datasetId === "amazon-massive" &&
    row.datasetVersion === SOURCE_VERSION && row.license === SOURCE_LICENSE &&
    row.attribution === SOURCE_ATTRIBUTION, "línea " + line + ": dataset/licencia/atribución incorrectos.");
  invariant(typeof row.utterance === "string" && typeof row.annotatedUtterance === "string" &&
    typeof row.sourceRecordId === "string" && row.sourceRecordId.length > 0 &&
    typeof row.locale === "string" && typeof row.languageTag === "string" &&
    typeof row.baseLanguage === "string", "línea " + line + ": faltan campos de procedencia/texto.");
  const target = LOCALE_TO_TARGET[row.locale];
  invariant(target && target[0] === row.baseLanguage && target[1] === row.languageTag &&
    row.languageTagWasExplicit === true, "línea " + line + ": mapping locale/tag no es exacto.");
  invariant(["train", "validation", "test"].includes(row.split),
    "línea " + line + ": partición inválida.");
  invariant(row.sourceUrl === SOURCE_REPOSITORY,
    "línea " + line + ": URL de origen MASSIVE inesperada.");
  invariant(Array.isArray(row.slots) && row.slots.every(item =>
    item && typeof item.slot === "string" && item.slot.length > 0 &&
    typeof item.method === "string" && item.method.length > 0),
  "línea " + line + ": falta slot_method normalizado.");
  const spans = parseAnnotatedSlots(row.utterance, row.annotatedUtterance);
  const slotMethods = new Set(row.slots.map(item => item.slot));
  invariant(spans.every(span => slotMethods.has(span.slot)),
    "línea " + line + ": slot anotado sin registro slot_method.");
  return spans;
}

async function scanDataset(inputPath) {
  const slots = new Set();
  const tokenCountsBySplit = { train: 0, validation: 0, test: 0 };
  const documentCountsBySplit = { train: 0, validation: 0, test: 0 };
  const tokenCountsByLocale = {};
  const documentCountsByLocale = {};
  const documentCountsByLocaleAndSplit = { train: {}, validation: {}, test: {} };
  const positiveTokensBySplit = { train: 0, validation: 0, test: 0 };
  let totalTokens = 0;
  let totalEntities = 0;
  let lineNumber = 0;
  const rl = createInterface({ input: createReadStream(inputPath, { encoding: "utf8" }), crlfDelay: Infinity });
  for await (const line of rl) {
    lineNumber += 1;
    if (!line.trim()) continue;
    const row = JSON.parse(line);
    const spans = validateRecord(row, lineNumber);
    const tokens = tokenizeText(row.utterance, row.locale);
    const labels = labelTokens(tokens, spans);
    for (const span of spans) slots.add(span.slot);
    documentCountsBySplit[row.split] += 1;
    documentCountsByLocale[row.locale] = (documentCountsByLocale[row.locale] || 0) + 1;
    const localeSplitCounts = documentCountsByLocaleAndSplit[row.split];
    localeSplitCounts[row.locale] = (localeSplitCounts[row.locale] || 0) + 1;
    tokenCountsBySplit[row.split] += tokens.length;
    positiveTokensBySplit[row.split] += labels.filter(label => label !== "O").length;
    tokenCountsByLocale[row.locale] = (tokenCountsByLocale[row.locale] || 0) + tokens.length;
    totalTokens += tokens.length;
    totalEntities += spans.length;
  }
  invariant(documentCountsBySplit.train > 0 && documentCountsBySplit.validation > 0 &&
    documentCountsBySplit.test > 0, "faltan particiones train/validation/test.");
  invariant(Object.keys(tokenCountsByLocale).length === 29 &&
    Object.keys(LOCALE_TO_TARGET).every(locale => tokenCountsByLocale[locale] > 0),
  "el feed no cubre los 29 locales exactos; no inferir idiomas faltantes.");
  for (const split of ["train", "validation", "test"]) {
    invariant(Object.keys(documentCountsByLocaleAndSplit[split]).length === 29 &&
      Object.keys(LOCALE_TO_TARGET).every(locale => documentCountsByLocaleAndSplit[split][locale] > 0),
    "la partición " + split + " no contiene los 29 locales; se rechaza cobertura incompleta.");
  }
  invariant(slots.size > 0 && slots.size <= 55, "catálogo de tipos slot fuera del alcance MASSIVE.");
  invariant(totalTokens > 0 && totalEntities > 0, "no hay tokens/entidades para entrenar.");
  return {
    slotTypes: [...slots].sort(),
    tokenCountsBySplit,
    documentCountsBySplit,
    tokenCountsByLocale,
    documentCountsByLocale,
    documentCountsByLocaleAndSplit,
    positiveTokensBySplit,
    totalTokens,
    totalEntities
  };
}

function extractFeaturesToBuffer(tokens, index, locale, buffer, offset) {
  const features = extractTokenFeatures(tokens, index, locale);
  for (let i = 0; i < features.length; i += 1) buffer[offset + i] = features[i];
  return features.length;
}

async function loadDataset(inputPath, meta) {
  let capacity = 262144;
  let featureIds = new Uint16Array(capacity * FEATURE_LIMIT);
  let featureCounts = new Uint8Array(capacity);
  let labels = new Uint16Array(capacity);
  let locales = new Uint8Array(capacity);
  let count = 0;
  const labelStrings = ["O"];
  for (const slot of meta.slotTypes) labelStrings.push("B:" + slot, "I:" + slot);
  const labelMap = new Map(labelStrings.map((label, index) => [label, index]));
  const localeNames = Object.keys(LOCALE_TO_TARGET);
  const localeMap = new Map(localeNames.map((locale, index) => [locale, index]));
  const docs = [];
  const ensure = required => {
    if (required <= capacity) return;
    let next = capacity;
    while (next < required) next *= 2;
    const nextIds = new Uint16Array(next * FEATURE_LIMIT);
    nextIds.set(featureIds);
    const nextCounts = new Uint8Array(next);
    nextCounts.set(featureCounts);
    const nextLabels = new Uint16Array(next);
    nextLabels.set(labels);
    const nextLocales = new Uint8Array(next);
    nextLocales.set(locales);
    featureIds = nextIds; featureCounts = nextCounts; labels = nextLabels; locales = nextLocales;
    capacity = next;
  };
  const rl = createInterface({ input: createReadStream(inputPath, { encoding: "utf8" }), crlfDelay: Infinity });
  let lineNumber = 0;
  for await (const line of rl) {
    lineNumber += 1;
    if (!line.trim()) continue;
    const row = JSON.parse(line);
    const spans = validateRecord(row, lineNumber);
    const tokens = tokenizeText(row.utterance, row.locale);
    const tokenLabels = labelTokens(tokens, spans);
    const start = count;
    ensure(count + tokens.length);
    for (let i = 0; i < tokens.length; i += 1) {
      const offset = count * FEATURE_LIMIT;
      featureCounts[count] = extractFeaturesToBuffer(tokens, i, row.locale, featureIds, offset);
      labels[count] = labelMap.get(tokenLabels[i]);
      locales[count] = localeMap.get(row.locale);
      count += 1;
    }
    docs.push({ start, count: tokens.length, split: row.split, locale: localeMap.get(row.locale), tokens });
  }
  return {
    featureIds: featureIds.subarray(0, count * FEATURE_LIMIT),
    featureCounts: featureCounts.subarray(0, count),
    labels: labels.subarray(0, count),
    locales: locales.subarray(0, count),
    docs, labelStrings, labelMap, localeNames, tokenCount: count
  };
}

function rowFeatures(data, tokenIndex, buffer) {
  const count = data.featureCounts[tokenIndex];
  const offset = tokenIndex * FEATURE_LIMIT;
  for (let i = 0; i < count; i += 1) buffer[i] = data.featureIds[offset + i];
  buffer.length = count;
  return buffer;
}

function metricRow(tp, fp, fn) {
  const precision = tp / (tp + fp || 1);
  const recall = tp / (tp + fn || 1);
  return { truePositive: tp, falsePositive: fp, falseNegative: fn,
    precision, recall, f1: precision + recall === 0 ? 0 : 2 * precision * recall / (precision + recall) };
}
function makeCounter() {
  return { tp: 0, fp: 0, fn: 0, goldEntities: 0, predictedEntities: 0, correctTokens: 0, tokens: 0, documents: 0 };
}
function counterMetrics(value) {
  const metrics = metricRow(value.tp, value.fp, value.fn);
  return {
    documents: value.documents, tokens: value.tokens,
    correctTokens: value.correctTokens,
    tokenAccuracy: value.tokens ? value.correctTokens / value.tokens : 0,
    goldEntities: value.goldEntities, predictedEntities: value.predictedEntities,
    ...metrics
  };
}

/** Score entity boundaries exactly, with per-locale and per-slot breakdowns. */
export function scoreSequenceBatch(rows) {
  invariant(Array.isArray(rows), "lote de secuencias inválido.");
  const total = makeCounter();
  const byLocale = new Map();
  const byBaseLanguage = new Map();
  const bySlot = new Map();
  for (const row of rows) {
    const gold = decodeBioEntities(row.goldLabels, row.tokens);
    const predicted = decodeBioEntities(row.predictedLabels, row.tokens);
    const goldKeys = gold.map(item => item.type + "|" + item.start + "|" + item.end);
    const predictedKeys = predicted.map(item => item.type + "|" + item.start + "|" + item.end);
    const goldSet = new Set(goldKeys), predictedSet = new Set(predictedKeys);
    const tp = [...predictedSet].filter(item => goldSet.has(item)).length;
    total.tp += tp; total.fp += predictedSet.size - tp; total.fn += goldSet.size - tp;
    total.goldEntities += goldSet.size; total.predictedEntities += predictedSet.size;
    total.documents += 1; total.tokens += row.goldLabels.length;
    total.correctTokens += row.goldLabels.filter((label, index) => label === row.predictedLabels[index]).length;
    const correctTokens = row.goldLabels.filter((label, index) => label === row.predictedLabels[index]).length;
    const local = byLocale.get(row.locale) || makeCounter();
    local.tp += tp; local.fp += predictedSet.size - tp; local.fn += goldSet.size - tp;
    local.goldEntities += goldSet.size; local.predictedEntities += predictedSet.size;
    local.documents += 1; local.tokens += row.goldLabels.length; local.correctTokens += correctTokens;
    byLocale.set(row.locale, local);
    const baseLanguage = LOCALE_TO_TARGET[row.locale]?.[0];
    invariant(baseLanguage, "locale sin idioma base durante la evaluación: " + row.locale);
    const base = byBaseLanguage.get(baseLanguage) || makeCounter();
    base.tp += tp; base.fp += predictedSet.size - tp; base.fn += goldSet.size - tp;
    base.goldEntities += goldSet.size; base.predictedEntities += predictedSet.size;
    base.documents += 1; base.tokens += row.goldLabels.length; base.correctTokens += correctTokens;
    byBaseLanguage.set(baseLanguage, base);
    const slotNames = new Set([...gold, ...predicted].map(item => item.type));
    for (const name of slotNames) {
      const g = gold.filter(item => item.type === name).map(item => item.type + "|" + item.start + "|" + item.end);
      const p = predicted.filter(item => item.type === name).map(item => item.type + "|" + item.start + "|" + item.end);
      const gset = new Set(g), pset = new Set(p);
      const slot = bySlot.get(name) || { tp: 0, fp: 0, fn: 0, goldEntities: 0, predictedEntities: 0 };
      const stp = [...pset].filter(item => gset.has(item)).length;
      slot.tp += stp; slot.fp += pset.size - stp; slot.fn += gset.size - stp;
      slot.goldEntities += gset.size; slot.predictedEntities += pset.size;
      bySlot.set(name, slot);
    }
  }
  const slotRows = Object.fromEntries([...bySlot].sort(([a], [b]) => a.localeCompare(b))
    .map(([name, value]) => [name, { ...value, ...metricRow(value.tp, value.fp, value.fn) }]));
  const macroF1 = Object.values(slotRows)
    .reduce((sum, value, _, list) => sum + value.f1 / list.length, 0);
  return {
    ...counterMetrics(total),
    macroSlotF1: macroF1,
    byLocale: Object.fromEntries([...byLocale].sort(([a], [b]) => a.localeCompare(b))
      .map(([locale, value]) => [locale, counterMetrics(value)])),
    byBaseLanguage: Object.fromEntries([...byBaseLanguage].sort(([a], [b]) => a.localeCompare(b))
      .map(([language, value]) => [language, counterMetrics(value)])),
    bySlotType: slotRows
  };
}

function predictDocument(data, doc, detector, tagger, modelBioLabels, tagIndex, threshold, buffer, goldLabels) {
  const predictedLabels = [];
  let detectionLoss = 0;
  let slotTypeLoss = 0;
  let supervisedSlotTokens = 0;
  for (let i = 0; i < doc.count; i += 1) {
    const tokenIndex = doc.start + i;
    const features = rowFeatures(data, tokenIndex, buffer);
    const detection = forward(features, detector).probabilities;
    const positive = goldLabels[i] !== "O" ? 1 : 0;
    detectionLoss -= Math.log(Math.max(detection[positive], 1e-12));
    const shouldPredictEntity = detection[1] >= threshold;
    const typeProbabilities = (positive || shouldPredictEntity)
      ? forward(features, tagger).probabilities : null;
    const target = tagIndex.get(goldLabels[i]);
    if (positive && target !== undefined) {
      slotTypeLoss -= Math.log(Math.max(typeProbabilities[target], 1e-12));
      supervisedSlotTokens += 1;
    }
    if (!shouldPredictEntity) {
      predictedLabels.push("O");
      continue;
    }
    let best = 0;
    for (let j = 1; j < typeProbabilities.length; j += 1) {
      if (typeProbabilities[j] > typeProbabilities[best]) best = j;
    }
    predictedLabels.push(modelBioLabels[best]);
  }
  return { predictedLabels, detectionLoss, slotTypeLoss, supervisedSlotTokens };
}

function evaluateSplit(data, split, detector, tagger, modelBioLabels, threshold) {
  const rows = [];
  const buffer = [];
  const tagIndex = new Map(modelBioLabels.map((label, index) => [label, index]));
  let detectionLoss = 0;
  let slotTypeLoss = 0;
  let supervisedSlotTokens = 0;
  for (const doc of data.docs) {
    if (doc.split !== split) continue;
    const goldLabels = [];
    for (let i = 0; i < doc.count; i += 1) goldLabels.push(data.labelStrings[data.labels[doc.start + i]]);
    const predicted = predictDocument(data, doc, detector, tagger, modelBioLabels, tagIndex,
      threshold, buffer, goldLabels);
    detectionLoss += predicted.detectionLoss;
    slotTypeLoss += predicted.slotTypeLoss;
    supervisedSlotTokens += predicted.supervisedSlotTokens;
    rows.push({ goldLabels, predictedLabels: predicted.predictedLabels, tokens: doc.tokens,
      locale: data.localeNames[doc.locale] });
  }
  const metrics = scoreSequenceBatch(rows);
  return {
    ...metrics,
    detectionCrossEntropy: metrics.tokens ? detectionLoss / metrics.tokens : 0,
    slotTypeCrossEntropy: supervisedSlotTokens ? slotTypeLoss / supervisedSlotTokens : 0,
    crossEntropy: metrics.tokens ? detectionLoss / metrics.tokens +
      (supervisedSlotTokens ? slotTypeLoss / supervisedSlotTokens : 0) : 0
  };
}

function countSplitTokens(data, split) {
  let tokens = 0, positiveTokens = 0, entities = 0, documents = 0, oTokens = 0;
  for (const doc of data.docs) {
    if (doc.split !== split) continue;
    documents += 1; tokens += doc.count;
    const labels = [];
    for (let i = 0; i < doc.count; i += 1) {
      const label = data.labelStrings[data.labels[doc.start + i]];
      labels.push(label);
      if (label === "O") oTokens += 1; else positiveTokens += 1;
    }
    entities += decodeBioEntities(labels, doc.tokens).length;
  }
  return { documents, tokens, positiveTokens, entities, oTokens };
}

function snapshotModel(model) {
  return {
    embed: model.embed.slice(), w1: model.w1.slice(), b1: model.b1.slice(),
    w2: model.w2.slice(), b2: model.b2.slice(), classCount: model.classCount
  };
}


function selectEvenly(values, count) {
  if (count <= 0 || values.length === 0) return [];
  if (count >= values.length) return [...values];
  const selected = [];
  for (let index = 0; index < count; index += 1) {
    const sourceIndex = Math.min(values.length - 1,
      Math.floor(((index + 0.5) * values.length) / count));
    selected.push(values[sourceIndex]);
  }
  return selected;
}

/** Keep rare BIO classes represented when positive-token sampling is capped. */
function selectStratifiedPositiveTokens(groups, budget) {
  const entries = [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
  const total = entries.reduce((sum, [, values]) => sum + values.length, 0);
  if (budget <= 0 || total === 0) return [];
  if (total <= budget) return entries.flatMap(([, values]) => values);
  if (budget < entries.length) {
    return [...entries]
      .sort((a, b) => a[1].length - b[1].length || a[0].localeCompare(b[0]))
      .slice(0, budget)
      .flatMap(([, values]) => selectEvenly(values, 1));
  }
  const quotas = new Map(entries.map(([label]) => [label, 0]));
  let remaining = budget;
  while (remaining > 0) {
    let added = false;
    for (const [label, values] of entries) {
      const quota = quotas.get(label);
      if (quota >= values.length) continue;
      quotas.set(label, quota + 1);
      remaining -= 1;
      added = true;
      if (remaining === 0) break;
    }
    if (!added) break;
  }
  return entries.flatMap(([label, values]) => selectEvenly(values, quotas.get(label)));
}

/**
 * Deterministic per-locale token sampling. Positive BIO tokens receive half
 * of each locale budget; unused capacity is reassigned without sampling dev/test.
 */
export function selectBalancedTrainingIndices(data, { maxTokensPerLocale = 16000 } = {}) {
  invariant(Number.isSafeInteger(maxTokensPerLocale) &&
    maxTokensPerLocale >= 1 && maxTokensPerLocale <= 100000,
  "maxTokensPerLocale debe estar entre 1 y 100000.");
  invariant(data && Array.isArray(data.docs) && data.labels &&
    Array.isArray(data.labelStrings) && Array.isArray(data.localeNames),
  "dataset preparado inválido para selección de entrenamiento.");
  const byLocale = new Map();
  for (const doc of data.docs) {
    if (doc.split !== "train") continue;
    let bucket = byLocale.get(doc.locale);
    if (!bucket) {
      bucket = { positiveByLabel: new Map(), outside: [] };
      byLocale.set(doc.locale, bucket);
    }
    for (let offset = 0; offset < doc.count; offset += 1) {
      const tokenIndex = doc.start + offset;
      const label = data.labelStrings[data.labels[tokenIndex]];
      if (label === "O") bucket.outside.push(tokenIndex);
      else {
        if (!bucket.positiveByLabel.has(label)) bucket.positiveByLabel.set(label, []);
        bucket.positiveByLabel.get(label).push(tokenIndex);
      }
    }
  }
  const selected = [];
  const tokenCountsByLocale = {};
  let selectedPositiveTokens = 0;
  let selectedOutsideTokens = 0;
  for (const [localeIndex, bucket] of [...byLocale].sort((a, b) => a[0] - b[0])) {
    const locale = data.localeNames[localeIndex];
    invariant(typeof locale === "string" && locale.length > 0, "índice de locale inválido.");
    const positiveAvailable = [...bucket.positiveByLabel.values()]
      .reduce((sum, values) => sum + values.length, 0);
    const available = positiveAvailable + bucket.outside.length;
    const localeBudget = Math.min(maxTokensPerLocale, available);
    let positiveQuota = Math.min(positiveAvailable, Math.ceil(localeBudget / 2));
    let outsideQuota = Math.min(bucket.outside.length, localeBudget - positiveQuota);
    positiveQuota += Math.min(positiveAvailable - positiveQuota,
      localeBudget - positiveQuota - outsideQuota);
    const positive = selectStratifiedPositiveTokens(bucket.positiveByLabel, positiveQuota);
    const outside = selectEvenly(bucket.outside, outsideQuota);
    selected.push(...positive, ...outside);
    selectedPositiveTokens += positive.length;
    selectedOutsideTokens += outside.length;
    tokenCountsByLocale[locale] = {
      availableTokens: available,
      availablePositiveTokens: positiveAvailable,
      availableOutsideTokens: bucket.outside.length,
      selectedTokens: positive.length + outside.length,
      selectedPositiveTokens: positive.length,
      selectedOutsideTokens: outside.length
    };
  }
  invariant(Object.keys(tokenCountsByLocale).length > 0 &&
    Object.values(tokenCountsByLocale).every(row => row.selectedTokens > 0),
  "el muestreo de entrenamiento no conserva tokens por locale.");
  invariant(selectedPositiveTokens > 0 && selectedOutsideTokens > 0,
    "el muestreo debe conservar tokens positivos y O.");
  return {
    indices: Uint32Array.from(selected),
    strategy: "deterministic-per-locale-positive-negative-cap-with-bio-class-stratification-v1",
    maxTokensPerLocale,
    selectedTokens: selected.length,
    selectedPositiveTokens,
    selectedOutsideTokens,
    tokenCountsByLocale
  };
}

export async function trainMassiveSlotHead({
  inputPath = DEFAULT_INPUT, outputRoot = DEFAULT_OUTPUT, epochs = MAX_EPOCHS,
  learningRate = 0.035, seed = 30122026, maxTrainTokensPerLocale = 16000
} = {}) {
  invariant(Number.isInteger(epochs) && epochs >= 1 && epochs <= MAX_EPOCHS,
    "epochs debe estar entre 1 y " + MAX_EPOCHS + ".");
  invariant(Number.isFinite(learningRate) && learningRate > 0 && learningRate <= 0.15,
    "learningRate fuera de rango.");
  invariant(Number.isSafeInteger(maxTrainTokensPerLocale) &&
    maxTrainTokensPerLocale >= 100 && maxTrainTokensPerLocale <= 100000,
  "maxTrainTokensPerLocale debe estar entre 100 y 100000.");
  await validateRegisteredSource();
  const privateRoot = resolve(outputRoot);
  const rootInfo = await lstat(privateRoot).catch(error => error?.code === "ENOENT" ? null : Promise.reject(error));
  invariant(!rootInfo || (rootInfo.isDirectory() && !rootInfo.isSymbolicLink() &&
    hasPrivateFileMode(rootInfo)),
    "la salida privada debe ser un directorio sin permisos de grupo/otros.");
  if (!rootInfo) await mkdir(privateRoot, { recursive: true, mode: 0o700 });
  const root = await realpath(privateRoot);
  const inputCandidate = resolve(inputPath);
  invariant(within(root, inputCandidate), "la entrada debe permanecer en el workspace privado MASSIVE.");
  const inputInfo = await lstat(inputCandidate);
  invariant(inputInfo.isFile() && !inputInfo.isSymbolicLink() && inputInfo.size > 0 &&
    hasPrivateFileMode(inputInfo),
    "el feed preparado debe ser un archivo regular sin permisos de grupo/otros.");
  const input = await realpath(inputCandidate);
  invariant(within(root, input), "la entrada real escapa del workspace privado.");
  const acquisition = await readAcquisitionEvidence(root);
  const scan = await scanDataset(input);
  const importedDocuments = scan.documentCountsBySplit.train + scan.documentCountsBySplit.validation +
    scan.documentCountsBySplit.test;
  invariant(importedDocuments === acquisition.counts.total,
    "el número de documentos del feed no coincide con el recibo de adquisición.");
  for (const split of ["train", "validation", "test"]) {
    invariant(scan.documentCountsBySplit[split] === acquisition.counts.bySplit[split],
      "la partición " + split + " no coincide con el recibo de adquisición.");
  }
  for (const locale of Object.keys(LOCALE_TO_TARGET)) {
    invariant(scan.documentCountsByLocale[locale] === acquisition.counts.byLocale[locale],
      "el volumen por locale " + locale + " no coincide con el recibo de adquisición.");
  }
  const preparedFeedSha256 = await sha256File(input);
  const data = await loadDataset(input, scan);
  invariant(data.tokenCount === scan.totalTokens, "el feed cambió entre las dos pasadas.");
  const trainCounts = countSplitTokens(data, "train");
  const validationCounts = countSplitTokens(data, "validation");
  const testCounts = countSplitTokens(data, "test");
  const trainingSelection = selectBalancedTrainingIndices(data, {
    maxTokensPerLocale: maxTrainTokensPerLocale
  });
  invariant(Object.keys(trainingSelection.tokenCountsByLocale).length === 29,
    "el muestreo train debe conservar los 29 locales MASSIVE.");
  const trainIndices = trainingSelection.indices;
  const detectorCounts = [trainingSelection.selectedOutsideTokens, trainingSelection.selectedPositiveTokens];
  invariant(detectorCounts.every(value => value > 0), "el muestreo train debe contener tokens O y entidades.");
  const tagCounts = new Map();
  for (const tokenIndex of trainIndices) {
    const label = data.labelStrings[data.labels[tokenIndex]];
    if (label !== "O") tagCounts.set(label, (tagCounts.get(label) || 0) + 1);
  }
  const modelBioLabels = [...tagCounts.keys()].sort();
  invariant(modelBioLabels.length >= 2, "faltan clases BIO con soporte en el muestreo train.");
  const tagIndex = new Map(modelBioLabels.map((label, index) => [label, index]));
  const tagClassWeights = deriveClassWeights(modelBioLabels.map(label => tagCounts.get(label)), 0.35, 4);
  const detectorWeights = deriveClassWeights(detectorCounts, 0.35, 4);
  const detector = initializeModel(2, seed);
  const tagger = initializeModel(modelBioLabels.length, seed + 1);
  const featureBuffer = [];
  const history = [];
  let best = null, bestValidation = null, bestEpoch = 0, stale = 0;
  for (let epoch = 0; epoch < epochs; epoch += 1) {
    const random = seededRandom(seed + 19 + epoch);
    for (let i = trainIndices.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      const tmp = trainIndices[i]; trainIndices[i] = trainIndices[j]; trainIndices[j] = tmp;
    }
    const rate = learningRate / Math.sqrt(epoch + 1);
    for (const tokenIndex of trainIndices) {
      const features = rowFeatures(data, tokenIndex, featureBuffer);
      const goldLabel = data.labelStrings[data.labels[tokenIndex]];
      const positive = goldLabel === "O" ? 0 : 1;
      trainOne(features, positive, detector, rate,
        detectorWeights[positive]);
      const target = tagIndex.get(goldLabel);
      if (target !== undefined) trainOne(features, target, tagger, rate, tagClassWeights[target]);
    }
    const validation = evaluateSplit(data, "validation", detector, tagger, modelBioLabels, 0.5);
    history.push({
      epoch: epoch + 1, tokenAccuracy: validation.tokenAccuracy,
      entityMicroF1: validation.f1, entityMacroSlotF1: validation.macroSlotF1,
      crossEntropy: validation.crossEntropy
    });
    const improved = !bestValidation || validation.f1 > bestValidation.f1 ||
      (validation.f1 === bestValidation.f1 && validation.macroSlotF1 > bestValidation.macroSlotF1);
    if (improved) {
      bestValidation = validation;
      best = { detector: snapshotModel(detector), tagger: snapshotModel(tagger) };
      bestEpoch = epoch + 1; stale = 0;
    } else {
      stale += 1;
      if (stale >= 1) break;
    }
  }
  invariant(best && bestValidation, "no se creó checkpoint seleccionado por validación.");
  const thresholds = [0.25, 0.35, 0.45, 0.5, 0.6, 0.7];
  const thresholdCalibration = thresholds.map(threshold => {
    const metrics = evaluateSplit(data, "validation", best.detector, best.tagger, modelBioLabels, threshold);
    return { threshold, entityMicroF1: metrics.f1, entityMacroSlotF1: metrics.macroSlotF1,
      tokenAccuracy: metrics.tokenAccuracy };
  }).sort((a, b) => b.entityMicroF1 - a.entityMicroF1 ||
    b.entityMacroSlotF1 - a.entityMacroSlotF1 || b.tokenAccuracy - a.tokenAccuracy ||
    a.threshold - b.threshold);
  const selectedThreshold = thresholdCalibration[0].threshold;
  const validation = evaluateSplit(data, "validation", best.detector, best.tagger, modelBioLabels, selectedThreshold);
  const test = evaluateSplit(data, "test", best.detector, best.tagger, modelBioLabels, selectedThreshold);
  invariant(Object.keys(validation.byLocale).length === 29 &&
    Object.keys(validation.byBaseLanguage).length === 28,
  "la validación no cubre exactamente 29 locales/28 idiomas base.");
  invariant(Object.keys(test.byLocale).length === 29 &&
    Object.keys(test.byBaseLanguage).length === 28,
  "el test reservado no cubre exactamente 29 locales/28 idiomas base.");
  const baselineAllO = {
    tokenAccuracy: testCounts.tokens ? testCounts.oTokens / testCounts.tokens : 0,
    entityMicroF1: 0,
    goldEntities: testCounts.entities,
    predictedEntities: 0,
    crossEntropy: null,
    description: "predict all tokens as O; entity extraction baseline"
  };
  const trainedSlotTypes = [...new Set(modelBioLabels.map(label => label.slice(2)))].sort();
  const slotTypesWithoutTrainSupport = scan.slotTypes.filter(slot => !trainedSlotTypes.includes(slot));
  const modelArtifact = {
    schemaVersion: "1.0.0",
    modelId: "data30-massive-slot-bio-mlp-1",
    modelType: "two-stage-token-context-character-ngram-embedding-mlp-bio-v1",
    sourceDataset: "amazon-massive",
    sourceVersion: SOURCE_VERSION,
    sourceLicense: SOURCE_LICENSE,
    attribution: SOURCE_ATTRIBUTION,
    sourceArchiveSha256: acquisition.sourceArchiveSha256,
    preparedFeedSha256,
    vocabSize: VOCAB_SIZE, featureLimit: FEATURE_LIMIT,
    embeddingDim: EMBEDDING_DIM, hiddenDim: HIDDEN_DIM,
    localeTags: Object.keys(LOCALE_TO_TARGET),
    slotTypes: scan.slotTypes,
    bioLabels: modelBioLabels,
    detector: {
      classCount: 2, embed: Array.from(best.detector.embed), w1: Array.from(best.detector.w1),
      b1: Array.from(best.detector.b1), w2: Array.from(best.detector.w2), b2: Array.from(best.detector.b2)
    },
    tagger: {
      classCount: best.tagger.classCount, embed: Array.from(best.tagger.embed), w1: Array.from(best.tagger.w1),
      b1: Array.from(best.tagger.b1), w2: Array.from(best.tagger.w2), b2: Array.from(best.tagger.b2)
    },
    detectorThreshold: selectedThreshold,
    trainingSelection: {
      strategy: trainingSelection.strategy,
      maxTokensPerLocale: trainingSelection.maxTokensPerLocale,
      selectedTokens: trainingSelection.selectedTokens,
      selectedPositiveTokens: trainingSelection.selectedPositiveTokens,
      selectedOutsideTokens: trainingSelection.selectedOutsideTokens,
      tokenCountsByLocale: trainingSelection.tokenCountsByLocale
    }
  };
  const modelBytes = JSON.stringify(modelArtifact);
  const modelSha256 = createHash("sha256").update(modelBytes).digest("hex");
  const modelPath = resolve(root, "massive-1.1-slot-neural-model.json");
  const reportPath = resolve(root, "massive-1.1-slot-neural-training-report.json");
  invariant(within(root, modelPath) && within(root, reportPath), "los artefactos escapan del workspace privado.");
  await writeFile(modelPath, modelBytes + "\n", { flag: "wx", mode: 0o600 });
  const report = {
    schemaVersion: "1.0.0",
    modelId: modelArtifact.modelId,
    modelType: modelArtifact.modelType,
    status: "trained-from-real-public-supervised-data",
    sourceDataset: "amazon-massive",
    sourceVersion: "1.1",
    sourceLicense: SOURCE_LICENSE,
    attribution: SOURCE_ATTRIBUTION,
    sourceArchiveSha256: acquisition.sourceArchiveSha256,
    preparedFeedSha256,
    modelSha256,
    modelBytes: Buffer.byteLength(modelBytes, "utf8"),
    sourceDocuments: importedDocuments,
    training: {
      ...trainCounts,
      selectedTokens: trainingSelection.selectedTokens,
      selectedPositiveTokens: trainingSelection.selectedPositiveTokens,
      selectedOutsideTokens: trainingSelection.selectedOutsideTokens,
      selectedTokensByLocale: trainingSelection.tokenCountsByLocale
    },
    trainingSelection: {
      strategy: trainingSelection.strategy,
      maxTokensPerLocale: trainingSelection.maxTokensPerLocale,
      selectedTokens: trainingSelection.selectedTokens,
      selectedPositiveTokens: trainingSelection.selectedPositiveTokens,
      selectedOutsideTokens: trainingSelection.selectedOutsideTokens
    },
    validation: validationCounts,
    heldOutTest: testCounts,
    documentsByLocaleAndSplit: scan.documentCountsByLocaleAndSplit,
    epochsCompleted: history.length,
    bestEpoch,
    validationHistory: history,
    thresholdCalibration,
    selectedDetectorThreshold: selectedThreshold,
    validationMetrics: validation,
    testMetrics: test,
    allOutsideTokenBaseline: baselineAllO,
    localeCount: 29,
    baseLanguageCount: 28,
    localeTags: Object.keys(LOCALE_TO_TARGET),
    evaluatedBaseLanguageCount: Object.keys(test.byBaseLanguage).length,
    evaluatedLocaleCount: Object.keys(test.byLocale).length,
    slotTypeCount: scan.slotTypes.length,
    trainedSlotTypeCount: trainedSlotTypes.length,
    slotTypesWithoutTrainSupport,
    trainedBioLabelCount: modelBioLabels.length,
    tokenization: "Intl.Segmenter word with exact UTF-16 source offsets; non-whitespace punctuation retained",
    featureStrategy: "role-marked current/previous/next token Unicode character n-grams with locale tag",
    splitPolicy: "MASSIVE train/dev/test preserved as train/validation/held-out test",
    testSetUsedForOptimization: false,
    rawUtterancesStoredInModel: false,
    rawUtterancesPublished: false,
    workerIdentifiersUsed: false,
    judgmentsUsed: false,
    humanGold: false,
    privateAccessControl: process.platform === "win32"
      ? "0600/0700 requested; effective protection depends on the parent NTFS ACL"
      : "POSIX group/other permissions checked; private files 0600 and directory 0700",
    data30InventoryEffect: "none",
    productRuntimeIntake: false,
    scope: ["token-level BIO slot tagging", "entity-span extraction"],
    limitations: [
      "auxiliary conversational slot extraction only; not narrative comprehension",
      "29 exact MASSIVE locales / 28 base languages; no Czech or Ukrainian support",
      "token-boundary exact entity F1 is not native-speaker or human-gold certification",
      "MASSIVE labels are weakly task-domain annotations and do not establish literary or general-domain entity quality"
    ]
  };
  await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  return { modelPath, reportPath, report };
}

async function main() {
  const result = await trainMassiveSlotHead();
  process.stdout.write(JSON.stringify({
    modelPath: result.modelPath, reportPath: result.reportPath,
    training: result.report.training, validationMetrics: {
      tokenAccuracy: result.report.validationMetrics.tokenAccuracy,
      entityMicroF1: result.report.validationMetrics.f1,
      entityMacroSlotF1: result.report.validationMetrics.macroSlotF1
    },
    testMetrics: {
      tokenAccuracy: result.report.testMetrics.tokenAccuracy,
      entityMicroF1: result.report.testMetrics.f1,
      entityMacroSlotF1: result.report.testMetrics.macroSlotF1
    },
    baselineAllO: result.report.allOutsideTokenBaseline
  }, null, 2) + "\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
