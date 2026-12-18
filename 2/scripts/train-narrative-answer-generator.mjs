#!/usr/bin/env node
/**
 * DATA-30 conditional narrative text generator.
 *
 * A small owned neural baseline: hashed Unicode n-gram context/query encoder
 * plus an autoregressive character RNN decoder. It trains only on reviewed
 * train records; calibration selects the epoch; test is generation-only holdout.
 * This is not a semantic comprehension certificate or a production model.
 */
import { createHash } from "node:crypto";
import {
  chmod, mkdir, readFile, realpath, rename, rm, writeFile, lstat
} from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import {
  DOCUMENT_LANGUAGE_CODES,
  NARRATIVE_SUPERVISION_TASKS,
  validateNarrativeSupervisionDataset
} from "../dist/index.js";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

export const NARRATIVE_TEXT_GENERATOR_SCHEMA_VERSION = "data30-narrative-answer-generator/1.0.0";
export const NARRATIVE_TEXT_GENERATOR_ARCHITECTURE = "hashed-unicode-context-query-encoder-character-rnn-v2";
const FEATURE_VOCABULARY_SIZE = 8192;
const DEFAULT_EMBEDDING_SIZE = 24;
const DEFAULT_HIDDEN_SIZE = 32;
const MAX_OUTPUT_VOCABULARY = 2048;
const MAX_CONTEXT_CODEPOINTS = 24_000;
const MAX_QUESTION_CODEPOINTS = 2_048;
const MAX_TARGET_CODEPOINTS = 384;
const MAX_CONTEXT_FEATURES = 512;
const MAX_QUESTION_FEATURES = 160;
const UNK = 0;
const BOS = 1;
const EOS = 2;
const DEFAULT_OUTPUT_DIRECTORY = resolve(homedir(), ".data30-narrative-answer-generator");

function invariant(condition, message) {
  if (!condition) throw new TypeError("DATA-30 narrative generator: " + message);
}

function positiveInteger(value, label, minimum, maximum) {
  invariant(Number.isSafeInteger(value) && value >= minimum && value <= maximum,
    label + " debe ser un entero entre " + minimum + " y " + maximum + ".");
  return value;
}

function randomGenerator(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

function hashFeature(value) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function sampleWindows(codepoints, maximum) {
  if (codepoints.length <= maximum) {
    return [{ start: 0, values: codepoints }];
  }
  // Use up to four windows even when each document receives a small share
  // of the total context budget. The previous floor(maximum / 256) policy
  // collapsed budgets of 256-511 codepoints into one central window, losing
  // both the chapter opening and ending.
  const windowCount = Math.min(4, maximum);
  const baseLength = Math.floor(maximum / windowCount);
  const remainder = maximum % windowCount;
  const windows = [];
  for (let index = 0; index < windowCount; index += 1) {
    const windowLength = baseLength + (index < remainder ? 1 : 0);
    const start = windowCount === 1
      ? Math.floor((codepoints.length - windowLength) / 2)
      : Math.floor(index * (codepoints.length - windowLength) / (windowCount - 1));
    windows.push({
      start,
      values: codepoints.slice(start, start + windowLength)
    });
  }
  return windows;
}

/** Returns deterministic, document-wide context windows for inspection and tests. */
export function sampleNarrativeContextWindows(text, maximum) {
  invariant(typeof text === "string", "el contexto debe ser texto.");
  positiveInteger(maximum, "maximumCodepoints", 1, 200_000);
  const codepoints = Array.from(text.normalize("NFKC").toLocaleLowerCase("und"));
  return Object.freeze(sampleWindows(codepoints, maximum).map(window => Object.freeze({
    startCodepoint: window.start,
    endCodepoint: window.start + window.values.length,
    text: window.values.join("")
  })));
}

export function allocateNarrativeContextDocumentBudgets(segments, maximum) {
  invariant(Array.isArray(segments) && segments.length > 0,
    "se necesita al menos un documento para asignar presupuesto de contexto.");
  positiveInteger(maximum, "maximumCodepoints", 1, 200_000);
  const lengths = segments.map(item => {
    invariant(item && typeof item.text === "string", "cada documento debe contener texto.");
    return Array.from(item.text).length;
  });
  invariant(lengths.length <= maximum,
    "el presupuesto de contexto no puede asignar al menos un punto de código a cada documento.");
  const total = lengths.reduce((sum, length) => sum + length, 0);
  if (total <= maximum) return lengths;

  // Reserve an equal floor for every chapter/document before distributing
  // unused capacity. This prevents one long chapter from consuming almost
  // the entire context window while short but narratively decisive chapters
  // are reduced to a handful of characters.
  const equalFloor = Math.floor(maximum / lengths.length);
  const budgets = lengths.map(length => Math.min(length, equalFloor));
  let used = budgets.reduce((sum, value) => sum + value, 0);

  while (used < maximum) {
    const remaining = maximum - used;
    const active = lengths.map((length, index) => ({
      index,
      capacity: length - budgets[index]
    })).filter(item => item.capacity > 0);
    if (active.length === 0) break;
    const totalCapacity = active.reduce((sum, item) => sum + item.capacity, 0);
    if (totalCapacity <= remaining) {
      for (const item of active) budgets[item.index] += item.capacity;
      used += totalCapacity;
      break;
    }

    const shares = active.map(item => {
      const exact = remaining * item.capacity / totalCapacity;
      const whole = Math.floor(exact);
      return { ...item, whole, remainder: exact - whole };
    });
    let distributed = 0;
    for (const item of shares) {
      budgets[item.index] += item.whole;
      distributed += item.whole;
    }
    let leftover = remaining - distributed;
    shares.sort((left, right) => right.remainder - left.remainder || left.index - right.index);
    for (const item of shares) {
      if (leftover === 0) break;
      if (budgets[item.index] < lengths[item.index]) {
        budgets[item.index] += 1;
        leftover -= 1;
      }
    }
    const added = remaining - leftover;
    invariant(added > 0, "no se pudo distribuir el presupuesto de contexto.");
    used += added;
  }
  return budgets;
}

function buildFeatureBag(segments, { maximumCodepoints, maximumFeatures, segmentBudgets = null }) {
  invariant(Array.isArray(segments) && segments.length > 0, "la entrada narrativa no puede estar vacía.");
  const budgets = segmentBudgets ?? allocateNarrativeContextDocumentBudgets(segments, maximumCodepoints);
  const counts = new Map();
  const bucketCounts = Array.from({ length: segments.length * 4 }, () => new Map());
  const positionBucketsById = new Map();
  const documentIndexesById = new Map();
  for (let segmentIndex = 0; segmentIndex < segments.length; segmentIndex += 1) {
    const segment = segments[segmentIndex];
    invariant(typeof segment.text === "string", "cada segmento debe contener texto.");
    const normalized = Array.from(segment.text.normalize("NFKC").toLocaleLowerCase("und"));
    if (normalized.length === 0) continue;
    const windows = sampleWindows(normalized, Math.max(1, budgets[segmentIndex] ?? normalized.length));
    for (const window of windows) {
      for (let size = 1; size <= 4; size += 1) {
        for (let offset = 0; offset + size <= window.values.length; offset += 1) {
          const absolute = window.start + offset;
          const positionBucket = Math.min(3, Math.floor(absolute * 4 / Math.max(1, normalized.length)));
          const gram = window.values.slice(offset, offset + size).join("");
          const key = String(segment.namespace) + "|" + positionBucket + "|" + size + "|" + gram;
          const id = hashFeature(key) % FEATURE_VOCABULARY_SIZE;
          counts.set(id, (counts.get(id) ?? 0) + 1);
          const bucket = bucketCounts[segmentIndex * 4 + positionBucket];
          bucket.set(id, (bucket.get(id) ?? 0) + 1);
          const memberships = positionBucketsById.get(id) ?? new Set();
          memberships.add(positionBucket);
          positionBucketsById.set(id, memberships);
          const documents = documentIndexesById.get(id) ?? new Set();
          documents.add(segmentIndex);
          documentIndexesById.set(id, documents);
        }
      }
    }
  }
  // First reserve one feature for each document. Then rotate across every
  // document/region pair so a long chapter cannot monopolize the feature cap.
  const rankedByBucket = bucketCounts.map(bucket => [...bucket.entries()]
    .sort((left, right) => right[1] - left[1] || left[0] - right[0]));
  const selectedIds = new Set();
  for (let documentIndex = 0; documentIndex < segments.length &&
      selectedIds.size < maximumFeatures; documentIndex += 1) {
    const ranked = rankedByBucket.slice(documentIndex * 4, documentIndex * 4 + 4)
      .flat().sort((left, right) => right[1] - left[1] || left[0] - right[0]);
    if (ranked.length > 0) selectedIds.add(ranked[0][0]);
  }
  for (let rank = 0; selectedIds.size < maximumFeatures; rank += 1) {
    let added = false;
    for (const ranked of rankedByBucket) {
      if (rank >= ranked.length) continue;
      selectedIds.add(ranked[rank][0]);
      added = true;
      if (selectedIds.size >= maximumFeatures) break;
    }
    if (!added) break;
  }
  const globallyRanked = [...counts.entries()]
    .sort((left, right) => right[1] - left[1] || left[0] - right[0]);
  for (const [id] of globallyRanked) {
    if (selectedIds.size >= maximumFeatures) break;
    selectedIds.add(id);
  }
  const selected = [...selectedIds].map(id => [id, counts.get(id)])
    .sort((left, right) => right[1] - left[1] || left[0] - right[0]);
  const total = selected.reduce((sum, item) => sum + item[1], 0) || 1;
  return Object.freeze(selected.map(([id, count]) => Object.freeze({
    id,
    weight: count / total,
    positionBuckets: Object.freeze([...(positionBucketsById.get(id) ?? [])].sort()),
    documentIndexes: Object.freeze([...(documentIndexesById.get(id) ?? [])].sort((a, b) => a - b))
  })));
}

/** Exposes deterministic feature extraction for tests and inspection. */
export function extractNarrativeTextGeneratorFeatures(question, contextDocuments, options = {}) {
  invariant(typeof question === "string" && question.trim().length > 0, "la pregunta debe ser texto no vacío.");
  invariant(Array.isArray(contextDocuments) && contextDocuments.length > 0 &&
    contextDocuments.every(item => item && typeof item.text === "string" && item.text.trim().length > 0),
  "se necesitan todos los documentos de contexto de la historia.");
  const maxContextCodepoints = options.maxContextCodepoints ?? MAX_CONTEXT_CODEPOINTS;
  const maxQuestionCodepoints = options.maxQuestionCodepoints ?? MAX_QUESTION_CODEPOINTS;
  const maxContextFeatures = options.maxContextFeatures ?? MAX_CONTEXT_FEATURES;
  const maxQuestionFeatures = options.maxQuestionFeatures ?? MAX_QUESTION_FEATURES;
  positiveInteger(maxContextCodepoints, "maxContextCodepoints", 256, 200_000);
  positiveInteger(maxQuestionCodepoints, "maxQuestionCodepoints", 16, 16_384);
  positiveInteger(maxContextFeatures, "maxContextFeatures", 8, 4_096);
  positiveInteger(maxQuestionFeatures, "maxQuestionFeatures", 4, 1_024);
  const contextSegments = contextDocuments.map((document, index) => ({
    namespace: "document-" + index,
    text: document.text
  }));
  const contextDocumentBudgets = allocateNarrativeContextDocumentBudgets(
    contextSegments, maxContextCodepoints
  );
  return Object.freeze({
    context: buildFeatureBag(contextSegments, {
      maximumCodepoints: maxContextCodepoints,
      maximumFeatures: maxContextFeatures,
      segmentBudgets: contextDocumentBudgets
    }),
    question: buildFeatureBag([{ namespace: "question", text: question }], {
      maximumCodepoints: maxQuestionCodepoints,
      maximumFeatures: maxQuestionFeatures
    }),
    contextDocumentBudgeting: Object.freeze({
      policy: "equal-document-floor-then-proportional-unused-capacity",
      maximumCodepoints: maxContextCodepoints,
      allocatedCodepoints: contextDocumentBudgets.reduce((sum, value) => sum + value, 0),
      documentCount: contextSegments.length,
      documentsTruncated: contextDocumentBudgets.filter((budget, index) =>
        budget < Array.from(contextSegments[index].text).length
      ).length,
      budgets: Object.freeze(contextDocumentBudgets)
    })
  });
}

function extractRows(records, split, maximumTargetCodepoints) {
  const rows = [];
  let skippedInsufficient = 0;
  let skippedEmpty = 0;
  for (const record of records) {
    if (record.split !== split) continue;
    for (const question of record.questions) {
      if (question.answerability === "insufficient") {
        skippedInsufficient += 1;
        continue;
      }
      if (typeof question.expectedAnswer !== "string" || question.expectedAnswer.trim().length === 0) {
        skippedEmpty += 1;
        continue;
      }
      const targetText = question.expectedAnswer.normalize("NFC");
      const targetCodepoints = Array.from(targetText);
      invariant(targetCodepoints.length <= maximumTargetCodepoints,
        "la respuesta " + question.id + " supera el máximo de " + maximumTargetCodepoints + " caracteres; no se truncará silenciosamente.");
      rows.push({
        storyId: record.storyId,
        language: record.language,
        variantTag: record.variantTag,
        task: question.task,
        question: question.question,
        contextDocuments: record.documents,
        targetText,
        targetCodepoints,
        split
      });
    }
  }
  return { rows, skippedInsufficient, skippedEmpty };
}

function buildOutputVocabulary(rows) {
  const counts = new Map();
  for (const row of rows) {
    for (const codepoint of row.targetCodepoints) {
      counts.set(codepoint, (counts.get(codepoint) ?? 0) + 1);
    }
  }
  const characters = [...counts.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].codePointAt(0) - right[0].codePointAt(0))
    .slice(0, MAX_OUTPUT_VOCABULARY - 3)
    .map(([character]) => character);
  invariant(characters.length >= 2, "el train necesita al menos dos caracteres de salida distintos.");
  const vocabulary = ["<UNK>", "<BOS>", "<EOS>", ...characters];
  return {
    vocabulary,
    vocabularyMap: new Map(vocabulary.map((value, index) => [value, index]))
  };
}

function encodeRows(rows, vocabularyMap, featureOptions) {
  return rows.map(row => {
    const features = extractNarrativeTextGeneratorFeatures(
      row.question,
      row.contextDocuments,
      featureOptions
    );
    const targetIds = row.targetCodepoints.map(character => vocabularyMap.get(character) ?? UNK);
    targetIds.push(EOS);
    return { ...row, features, targetIds };
  });
}

function initializeMatrix(length, fanIn, fanOut, random) {
  const values = new Float32Array(length);
  const scale = Math.sqrt(6 / Math.max(1, fanIn + fanOut));
  for (let index = 0; index < values.length; index += 1) {
    values[index] = (random() * 2 - 1) * scale;
  }
  return values;
}

function initializeModel(vocabulary, configuration) {
  const random = randomGenerator(configuration.seed);
  const dimension = configuration.embeddingSize;
  const hidden = configuration.hiddenSize;
  const outputSize = vocabulary.length;
  const featureEmbedding = new Float32Array(FEATURE_VOCABULARY_SIZE * dimension);
  const featureScale = Math.sqrt(3 / dimension);
  for (let index = 0; index < featureEmbedding.length; index += 1) {
    featureEmbedding[index] = (random() * 2 - 1) * featureScale;
  }
  const characterEmbedding = new Float32Array(outputSize * dimension);
  for (let index = 0; index < characterEmbedding.length; index += 1) {
    characterEmbedding[index] = (random() * 2 - 1) * featureScale;
  }
  return {
    schemaVersion: NARRATIVE_TEXT_GENERATOR_SCHEMA_VERSION,
    architecture: NARRATIVE_TEXT_GENERATOR_ARCHITECTURE,
    vocabulary: [...vocabulary],
    configuration,
    featureEmbedding,
    characterEmbedding,
    contextProjection: initializeMatrix(dimension * hidden, dimension, hidden, random),
    questionProjection: initializeMatrix(dimension * hidden, dimension, hidden, random),
    characterProjection: initializeMatrix(dimension * hidden, dimension, hidden, random),
    recurrentProjection: initializeMatrix(hidden * hidden, hidden, hidden, random),
    outputProjection: initializeMatrix(hidden * outputSize, hidden, outputSize, random),
    contextBias: new Float32Array(hidden),
    questionBias: new Float32Array(hidden),
    hiddenBias: new Float32Array(hidden),
    outputBias: new Float32Array(outputSize)
  };
}

function poolFeatures(features, embedding, dimension) {
  const pooled = new Float32Array(dimension);
  for (const feature of features) {
    const start = feature.id * dimension;
    for (let index = 0; index < dimension; index += 1) {
      pooled[index] += embedding[start + index] * feature.weight;
    }
  }
  return pooled;
}

function projectCondition(features, model, projection, bias) {
  const dimension = model.configuration.embeddingSize;
  const hidden = model.configuration.hiddenSize;
  const pooled = poolFeatures(features, model.featureEmbedding, dimension);
  const projected = new Float32Array(hidden);
  for (let out = 0; out < hidden; out += 1) {
    let sum = bias[out];
    for (let input = 0; input < dimension; input += 1) {
      sum += pooled[input] * projection[input * hidden + out];
    }
    projected[out] = Math.tanh(sum);
  }
  return { pooled, projected };
}

function softmax(logits) {
  let maximum = -Infinity;
  for (const value of logits) maximum = Math.max(maximum, value);
  const probabilities = new Float64Array(logits.length);
  let total = 0;
  for (let index = 0; index < logits.length; index += 1) {
    probabilities[index] = Math.exp(Math.max(-40, logits[index] - maximum));
    total += probabilities[index];
  }
  for (let index = 0; index < probabilities.length; index += 1) {
    probabilities[index] /= total;
  }
  return probabilities;
}

function forwardCharacter(model, previousToken, previousHidden, context, question) {
  const dimension = model.configuration.embeddingSize;
  const hiddenSize = model.configuration.hiddenSize;
  const outputSize = model.vocabulary.length;
  const characterStart = previousToken * dimension;
  const preActivation = new Float32Array(hiddenSize);
  const hidden = new Float32Array(hiddenSize);
  for (let out = 0; out < hiddenSize; out += 1) {
    let sum = model.hiddenBias[out] + context[out] + question[out];
    for (let input = 0; input < dimension; input += 1) {
      sum += model.characterEmbedding[characterStart + input] *
        model.characterProjection[input * hiddenSize + out];
    }
    for (let input = 0; input < hiddenSize; input += 1) {
      sum += previousHidden[input] *
        model.recurrentProjection[input * hiddenSize + out];
    }
    preActivation[out] = sum;
    hidden[out] = Math.tanh(sum);
  }
  const logits = new Float64Array(outputSize);
  for (let out = 0; out < outputSize; out += 1) {
    let sum = model.outputBias[out];
    for (let input = 0; input < hiddenSize; input += 1) {
      sum += hidden[input] * model.outputProjection[input * outputSize + out];
    }
    logits[out] = sum;
  }
  return { preActivation, hidden, probabilities: softmax(logits) };
}

function createGradientBuffers(model) {
  return {
    characterEmbedding: new Float32Array(model.characterEmbedding.length),
    contextProjection: new Float32Array(model.contextProjection.length),
    questionProjection: new Float32Array(model.questionProjection.length),
    characterProjection: new Float32Array(model.characterProjection.length),
    recurrentProjection: new Float32Array(model.recurrentProjection.length),
    outputProjection: new Float32Array(model.outputProjection.length),
    contextBias: new Float32Array(model.contextBias.length),
    questionBias: new Float32Array(model.questionBias.length),
    hiddenBias: new Float32Array(model.hiddenBias.length),
    outputBias: new Float32Array(model.outputBias.length),
    featureEmbedding: new Map()
  };
}

function accumulateFeatureGradient(map, features, gradient, dimension) {
  for (const feature of features) {
    let target = map.get(feature.id);
    if (!target) {
      target = new Float32Array(dimension);
      map.set(feature.id, target);
    }
    for (let index = 0; index < dimension; index += 1) {
      target[index] += gradient[index] * feature.weight;
    }
  }
}

function updateFromGradients(model, gradients, learningRate, maximumNorm) {
  let normSquared = 0;
  for (const [name, gradient] of Object.entries(gradients)) {
    if (name === "featureEmbedding") {
      for (const values of gradient.values()) {
        for (const value of values) normSquared += value * value;
      }
    } else {
      for (const value of gradient) normSquared += value * value;
    }
  }
  const norm = Math.sqrt(normSquared);
  invariant(Number.isFinite(norm), "la norma del gradiente no es finita.");
  const scale = Math.min(1, maximumNorm / Math.max(norm, 1e-12));
  for (const [name, gradient] of Object.entries(gradients)) {
    if (name === "featureEmbedding") {
      for (const [id, values] of gradient.entries()) {
        const start = id * model.configuration.embeddingSize;
        for (let index = 0; index < values.length; index += 1) {
          model.featureEmbedding[start + index] -= learningRate * values[index] * scale;
        }
      }
      continue;
    }
    const parameter = model[name];
    for (let index = 0; index < parameter.length; index += 1) {
      parameter[index] -= learningRate * gradient[index] * scale;
    }
  }
  return { norm, clipped: norm > maximumNorm };
}

export function getNarrativeSampleGradientClipNorm(gradientClipNorm, sampleWeight) {
  invariant(typeof gradientClipNorm === "number" && Number.isFinite(gradientClipNorm) &&
    gradientClipNorm > 0 && gradientClipNorm <= 100,
  "gradientClipNorm debe ser positivo y finito.");
  invariant(typeof sampleWeight === "number" && Number.isFinite(sampleWeight) &&
    sampleWeight > 0 && sampleWeight <= 100_000,
  "sampleWeight debe ser un peso positivo y finito acotado.");
  return gradientClipNorm * sampleWeight;
}

function trainOneExample(row, model, learningRate, gradientClipNorm, sampleWeight = 1) {
  invariant(typeof sampleWeight === "number" && Number.isFinite(sampleWeight) && sampleWeight > 0 && sampleWeight <= 100_000,
    "sampleWeight debe ser un peso positivo y finito acotado.");
  const dimension = model.configuration.embeddingSize;
  const hiddenSize = model.configuration.hiddenSize;
  const context = projectCondition(row.features.context, model, model.contextProjection, model.contextBias);
  const question = projectCondition(row.features.question, model, model.questionProjection, model.questionBias);
  const trace = [];
  let previousHidden = new Float32Array(hiddenSize);
  let previousToken = BOS;
  let totalLoss = 0;

  for (const targetToken of row.targetIds) {
    const result = forwardCharacter(model, previousToken, previousHidden,
      context.projected, question.projected);
    totalLoss -= Math.log(Math.max(1e-12, result.probabilities[targetToken]));
    trace.push({
      previousToken,
      previousHidden,
      hidden: result.hidden,
      probabilities: result.probabilities,
      targetToken
    });
    previousHidden = result.hidden;
    previousToken = targetToken;
  }

  const gradients = createGradientBuffers(model);
  const contextGradient = new Float32Array(hiddenSize);
  const questionGradient = new Float32Array(hiddenSize);
  const hiddenCarry = new Float32Array(hiddenSize);
  const tokenScale = sampleWeight / Math.max(1, trace.length);

  for (let time = trace.length - 1; time >= 0; time -= 1) {
    const step = trace[time];
    const deltaLogits = Float32Array.from(step.probabilities, value => value * tokenScale);
    deltaLogits[step.targetToken] -= tokenScale;
    const hiddenGradient = new Float32Array(hiddenSize);
    for (let out = 0; out < model.vocabulary.length; out += 1) {
      const delta = deltaLogits[out];
      gradients.outputBias[out] += delta;
      for (let input = 0; input < hiddenSize; input += 1) {
        gradients.outputProjection[input * model.vocabulary.length + out] +=
          step.hidden[input] * delta;
        hiddenGradient[input] += model.outputProjection[input * model.vocabulary.length + out] * delta;
      }
    }

    const previousCarry = new Float32Array(hiddenSize);
    const characterStart = step.previousToken * dimension;
    const characterGradient = new Float32Array(dimension);
    for (let out = 0; out < hiddenSize; out += 1) {
      const delta = (hiddenGradient[out] + hiddenCarry[out]) *
        (1 - step.hidden[out] * step.hidden[out]);
      gradients.hiddenBias[out] += delta;
      contextGradient[out] += delta;
      questionGradient[out] += delta;
      for (let input = 0; input < dimension; input += 1) {
        gradients.characterProjection[input * hiddenSize + out] +=
          model.characterEmbedding[characterStart + input] * delta;
        characterGradient[input] += model.characterProjection[input * hiddenSize + out] * delta;
      }
      for (let input = 0; input < hiddenSize; input += 1) {
        gradients.recurrentProjection[input * hiddenSize + out] +=
          step.previousHidden[input] * delta;
        previousCarry[input] += model.recurrentProjection[input * hiddenSize + out] * delta;
      }
    }
    for (let input = 0; input < dimension; input += 1) {
      gradients.characterEmbedding[characterStart + input] += characterGradient[input];
    }
    hiddenCarry.set(previousCarry);
  }

  const contextRawGradient = new Float32Array(dimension);
  const questionRawGradient = new Float32Array(dimension);
  for (let out = 0; out < hiddenSize; out += 1) {
    const contextDelta = contextGradient[out] *
      (1 - context.projected[out] * context.projected[out]);
    const questionDelta = questionGradient[out] *
      (1 - question.projected[out] * question.projected[out]);
    gradients.contextBias[out] += contextDelta;
    gradients.questionBias[out] += questionDelta;
    for (let input = 0; input < dimension; input += 1) {
      gradients.contextProjection[input * hiddenSize + out] +=
        context.pooled[input] * contextDelta;
      gradients.questionProjection[input * hiddenSize + out] +=
        question.pooled[input] * questionDelta;
      contextRawGradient[input] += model.contextProjection[input * hiddenSize + out] * contextDelta;
      questionRawGradient[input] += model.questionProjection[input * hiddenSize + out] * questionDelta;
    }
  }
  accumulateFeatureGradient(gradients.featureEmbedding, row.features.context,
    contextRawGradient, dimension);
  accumulateFeatureGradient(gradients.featureEmbedding, row.features.question,
    questionRawGradient, dimension);

  // Scale the clipping threshold with the sample weight. Since the gradients
  // already include sampleWeight, this preserves the same clipping factor as
  // clipping the unweighted gradient, instead of erasing large weights at a
  // fixed post-scaling threshold.
  const weightedClipNorm = getNarrativeSampleGradientClipNorm(gradientClipNorm, sampleWeight);
  const gradientTelemetry = updateFromGradients(model, gradients, learningRate, weightedClipNorm);
  return { loss: (totalLoss / Math.max(1, trace.length)) * sampleWeight, ...gradientTelemetry };
}

function teacherForcedLoss(rows, model) {
  let loss = 0;
  let tokens = 0;
  const hiddenSize = model.configuration.hiddenSize;
  for (const row of rows) {
    const context = projectCondition(row.features.context, model, model.contextProjection, model.contextBias);
    const question = projectCondition(row.features.question, model, model.questionProjection, model.questionBias);
    let hidden = new Float32Array(hiddenSize);
    let previousToken = BOS;
    for (const targetToken of row.targetIds) {
      const result = forwardCharacter(model, previousToken, hidden, context.projected, question.projected);
      loss -= Math.log(Math.max(1e-12, result.probabilities[targetToken]));
      tokens += 1;
      hidden = result.hidden;
      previousToken = targetToken;
    }
  }
  return tokens ? loss / tokens : null;
}

function greedyGenerateFeatures(features, model, maximumTokens) {
  const context = projectCondition(features.context, model, model.contextProjection, model.contextBias);
  const question = projectCondition(features.question, model, model.questionProjection, model.questionBias);
  let hidden = new Float32Array(model.configuration.hiddenSize);
  let previousToken = BOS;
  let text = "";
  let stoppedByEos = false;
  for (let step = 0; step < maximumTokens; step += 1) {
    const result = forwardCharacter(model, previousToken, hidden, context.projected, question.projected);
    let best = 0;
    for (let index = 1; index < result.probabilities.length; index += 1) {
      if (result.probabilities[index] > result.probabilities[best]) best = index;
    }
    hidden = result.hidden;
    if (best === EOS) {
      stoppedByEos = true;
      break;
    }
    if (best === UNK) text += "\uFFFD";
    else if (best !== BOS) text += model.vocabulary[best];
    previousToken = best;
  }
  return { text, generatedCodepoints: Array.from(text).length, stoppedByEos };
}

function normalizedForScoring(value) {
  return value.normalize("NFC").replace(/\s+/gu, " ").trim();
}

function editDistance(leftValue, rightValue) {
  const left = Array.from(leftValue);
  const right = Array.from(rightValue);
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let row = 1; row <= left.length; row += 1) {
    const current = new Array(right.length + 1);
    current[0] = row;
    for (let column = 1; column <= right.length; column += 1) {
      const substitution = previous[column - 1] + (left[row - 1] === right[column - 1] ? 0 : 1);
      current[column] = Math.min(previous[column] + 1, current[column - 1] + 1, substitution);
    }
    previous = current;
  }
  return previous[right.length];
}

function summarizePredictions(rows, predictions, model, includeTeacherForcedLoss = false) {
  const count = rows.length;
  if (!count) return Object.freeze({
    examples: 0, exactMatchAccuracy: null, normalizedEditSimilarity: null,
    characterErrorRate: null, meanGeneratedCodepoints: null, teacherForcedLoss: null
  });
  let exact = 0;
  let distanceTotal = 0;
  let targetCharacters = 0;
  let generatedCharacters = 0;
  for (let index = 0; index < rows.length; index += 1) {
    const expected = normalizedForScoring(rows[index].targetText);
    const predicted = normalizedForScoring(predictions[index].text);
    if (predicted === expected) exact += 1;
    distanceTotal += editDistance(predicted, expected);
    targetCharacters += Array.from(expected).length;
    generatedCharacters += Array.from(predicted).length;
  }
  const maximumLength = Math.max(1, targetCharacters, generatedCharacters);
  return Object.freeze({
    examples: count,
    exactMatchAccuracy: exact / count,
    normalizedEditSimilarity: Math.max(0, 1 - distanceTotal / maximumLength),
    characterErrorRate: targetCharacters ? distanceTotal / targetCharacters : null,
    meanGeneratedCodepoints: generatedCharacters / count,
    teacherForcedLoss: includeTeacherForcedLoss ? teacherForcedLoss(rows, model) : null
  });
}

function evaluateRows(rows, model, maximumTokens) {
  const predictions = rows.map(row => greedyGenerateFeatures(row.features, model, maximumTokens));
  return { predictions, metrics: summarizePredictions(rows, predictions, model, true) };
}

function groupMetrics(rows, predictions, model, key, expectedKeys) {
  const groups = new Map(expectedKeys.map(value => [value, []]));
  for (let index = 0; index < rows.length; index += 1) {
    const value = key(rows[index]);
    if (!groups.has(value)) groups.set(value, []);
    groups.get(value).push({ row: rows[index], prediction: predictions[index] });
  }
  return Object.freeze(Object.fromEntries([...groups].sort(([left], [right]) => left.localeCompare(right))
    .map(([name, values]) => {
      const selectedRows = values.map(item => item.row);
      const selectedPredictions = values.map(item => item.prediction);
      return [name, summarizePredictions(selectedRows, selectedPredictions, model, false)];
    })));
}

function majorityTargetBaseline(trainRows, testRows) {
  const counts = new Map();
  for (const row of trainRows) counts.set(row.targetText, (counts.get(row.targetText) ?? 0) + 1);
  const selected = [...counts.entries()].sort((left, right) =>
    right[1] - left[1] || left[0].localeCompare(right[0]))[0]?.[0] ?? "";
  let exact = 0;
  let distanceTotal = 0;
  let targetCharacters = 0;
  let generatedCharacters = 0;
  for (const row of testRows) {
    const expected = normalizedForScoring(row.targetText);
    const predicted = normalizedForScoring(selected);
    if (expected === predicted) exact += 1;
    distanceTotal += editDistance(predicted, expected);
    targetCharacters += Array.from(expected).length;
    generatedCharacters += Array.from(predicted).length;
  }
  const count = testRows.length;
  return Object.freeze({
    baseline: "most-frequent-train-target",
    examples: count,
    exactMatchAccuracy: count ? exact / count : null,
    normalizedEditSimilarity: count
      ? Math.max(0, 1 - distanceTotal / Math.max(1, targetCharacters, generatedCharacters)) : null,
    characterErrorRate: targetCharacters ? distanceTotal / targetCharacters : null
  });
}

function summarizeCoverage(rows, expectedVariants) {
  const countsByLanguage = Object.create(null);
  const countsByVariant = Object.create(null);
  const countsByTask = Object.create(null);
  for (const row of rows) {
    countsByLanguage[row.language] = (countsByLanguage[row.language] ?? 0) + 1;
    countsByVariant[row.variantTag] = (countsByVariant[row.variantTag] ?? 0) + 1;
    countsByTask[row.task] = (countsByTask[row.task] ?? 0) + 1;
  }
  const observedLanguages = Object.keys(countsByLanguage);
  const observedVariants = Object.keys(countsByVariant);
  return {
    examples: rows.length,
    targetLanguageCount: DOCUMENT_LANGUAGE_CODES.length,
    observedLanguages: observedLanguages.length,
    languageCoverage: observedLanguages.length / DOCUMENT_LANGUAGE_CODES.length,
    missingLanguages: DOCUMENT_LANGUAGE_CODES.filter(language => !Object.hasOwn(countsByLanguage, language)),
    observedVariants: observedVariants.length,
    targetVariantCount: expectedVariants.length,
    variantCoverage: observedVariants.length / expectedVariants.length,
    missingVariants: expectedVariants.filter(variant => !Object.hasOwn(countsByVariant, variant)),
    examplesByLanguage: Object.fromEntries(DOCUMENT_LANGUAGE_CODES.map(language =>
      [language, countsByLanguage[language] ?? 0])),
    examplesByVariant: Object.fromEntries(expectedVariants.map(variant =>
      [variant, countsByVariant[variant] ?? 0])),
    examplesByTask: Object.fromEntries(NARRATIVE_SUPERVISION_TASKS.map(task =>
      [task, countsByTask[task] ?? 0]))
  };
}

function cloneModel(model) {
  const copy = { ...model };
  for (const key of [
    "featureEmbedding", "characterEmbedding", "contextProjection", "questionProjection",
    "characterProjection", "recurrentProjection", "outputProjection",
    "contextBias", "questionBias", "hiddenBias", "outputBias"
  ]) copy[key] = new Float32Array(model[key]);
  copy.vocabulary = [...model.vocabulary];
  copy.configuration = { ...model.configuration };
  return copy;
}

function validateModel(model) {
  invariant(model && typeof model === "object" &&
    model.schemaVersion === NARRATIVE_TEXT_GENERATOR_SCHEMA_VERSION &&
    model.architecture === NARRATIVE_TEXT_GENERATOR_ARCHITECTURE &&
    Array.isArray(model.vocabulary) && model.vocabulary.length >= 5 &&
    model.vocabulary[UNK] === "<UNK>" && model.vocabulary[BOS] === "<BOS>" &&
    model.vocabulary[EOS] === "<EOS>", "modelo o vocabulario incompatibles.");
  const configuration = model.configuration;
  invariant(configuration && Number.isSafeInteger(configuration.embeddingSize) &&
    Number.isSafeInteger(configuration.hiddenSize), "dimensiones del modelo inválidas.");
  const dimension = configuration.embeddingSize;
  const hidden = configuration.hiddenSize;
  const output = model.vocabulary.length;
  const shapes = {
    featureEmbedding: FEATURE_VOCABULARY_SIZE * dimension,
    characterEmbedding: output * dimension,
    contextProjection: dimension * hidden,
    questionProjection: dimension * hidden,
    characterProjection: dimension * hidden,
    recurrentProjection: hidden * hidden,
    outputProjection: hidden * output,
    contextBias: hidden, questionBias: hidden, hiddenBias: hidden, outputBias: output
  };
  const converted = { ...model };
  for (const [name, length] of Object.entries(shapes)) {
    const value = model[name];
    invariant((Array.isArray(value) || (ArrayBuffer.isView(value) && !(value instanceof DataView))) &&
      value.length === length && Array.from(value).every(Number.isFinite),
    "pesos inválidos o de longitud incorrecta: " + name);
    converted[name] = value instanceof Float32Array ? value : Float32Array.from(value);
  }
  return converted;
}

/**
 * Generates response text using only the supplied question and full context.
 * No gold answer, rationale, evidence span or task label is accepted by inference.
 */
export function generateNarrativeAnswer(modelValue, input, options = {}) {
  const model = validateModel(modelValue);
  invariant(input && typeof input.question === "string" &&
    Array.isArray(input.contextDocuments) && input.contextDocuments.length > 0,
  "la inferencia necesita pregunta y todos los documentos de la historia.");
  const features = extractNarrativeTextGeneratorFeatures(
    input.question, input.contextDocuments, model.configuration.featureOptions
  );
  const maximumTokens = options.maxTokens ?? model.configuration.maxTargetCodepoints;
  positiveInteger(maximumTokens, "maxTokens", 1, 2_048);
  const generated = greedyGenerateFeatures(features, model, maximumTokens);
  const evidenceVerification = verifyNarrativeAnswerEvidence(generated.text, input.contextDocuments);
  return Object.freeze({ ...generated, evidenceVerification });
}

/**
 * Checks whether the complete generated answer occurs verbatim in any supplied
 * context document. Offsets refer to NFC-normalized document text and count
 * Unicode code points. A miss is explicitly unsupported, never silently cited.
 *
 * This is lexical traceability only: an exact match does not prove entailment,
 * causal validity, or that the quoted sentence answers the question.
 */
export function verifyNarrativeAnswerEvidence(answer, contextDocuments) {
  invariant(typeof answer === "string" && answer.trim().length > 0,
    "la respuesta que se verificará debe ser texto no vacío.");
  invariant(Array.isArray(contextDocuments) && contextDocuments.length > 0 &&
    contextDocuments.every(item => item && typeof item.text === "string"),
  "se necesitan documentos de contexto válidos para verificar evidencia.");
  const normalizedAnswer = answer.normalize("NFC").trim();
  const normalizedDocuments = contextDocuments.map(document => document.text.normalize("NFC"));
  // Hash normalized snapshots once per document so evidence can be checked
  // against an immutable content identity without returning source text.
  const documentSha256 = normalizedDocuments.map(text =>
    createHash("sha256").update(text, "utf8").digest("hex")
  );
  const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");
  const locate = query => {
    const matches = [];
    for (let documentIndex = 0; documentIndex < normalizedDocuments.length; documentIndex += 1) {
      const normalizedDocument = normalizedDocuments[documentIndex];
      const startUtf16 = normalizedDocument.indexOf(query);
      if (startUtf16 < 0) continue;
      // Keep one compact locator per document, but count every occurrence.
      // Advancing by one UTF-16 code unit also counts overlapping matches.
      let occurrenceCount = 0;
      let searchFrom = 0;
      let firstOccurrenceUtf16 = -1;
      while (searchFrom <= normalizedDocument.length - query.length) {
        const occurrence = normalizedDocument.indexOf(query, searchFrom);
        if (occurrence < 0) break;
        if (firstOccurrenceUtf16 < 0) firstOccurrenceUtf16 = occurrence;
        occurrenceCount += 1;
        searchFrom = occurrence + 1;
      }
      const startCodepoint = Array.from(normalizedDocument.slice(0, firstOccurrenceUtf16)).length;
      const document = contextDocuments[documentIndex];
      matches.push(Object.freeze({
        documentIndex,
        documentId: typeof document.documentId === "string" ? document.documentId : null,
        revision: Number.isSafeInteger(document.revision) ? document.revision : null,
        startCodepoint,
        endCodepoint: startCodepoint + Array.from(query).length,
        occurrenceCount,
        excerpt: query,
        excerptSha256: sha256(query),
        documentSha256: documentSha256[documentIndex],
        offsetUnit: "unicode-codepoints-in-NFC-normalized-document"
      }));
    }
    return matches;
  };
  const evidence = locate(normalizedAnswer);
  // Split only at explicit sentence punctuation followed by whitespace, at CJK
  // sentence punctuation, or at paragraph boundaries. No semantic segmentation
  // is implied; each segment is still checked as a literal NFC substring.
  const answerSegments = normalizedAnswer
    .split(/(?<=[.!?؟])\s+|(?<=[。！？])|[\r\n]+/u)
    .map(segment => segment.trim())
    .filter(Boolean);
  const segmentEvidence = answerSegments.map(segment => {
    const matches = locate(segment);
    return Object.freeze({
      text: segment,
      status: matches.length > 0 ? "exact-segment-match" : "no-exact-segment-match",
      evidence: Object.freeze(matches)
    });
  });
  const matchedSegmentCount = segmentEvidence.filter(item => item.evidence.length > 0).length;
  const evidenceDocumentIndexes = new Set(segmentEvidence.flatMap(item =>
    item.evidence.map(match => match.documentIndex)
  ));
  const evidenceDocumentCount = evidenceDocumentIndexes.size;
  return Object.freeze({
    status: evidence.length > 0 ? "exact-match-found" : "no-exact-match",
    exactMatch: evidence.length > 0,
    answerSha256: sha256(normalizedAnswer),
    evidence: Object.freeze(evidence),
    segmentCoverage: answerSegments.length > 0 ? matchedSegmentCount / answerSegments.length : 0,
    matchedSegmentCount,
    segmentCount: answerSegments.length,
    evidenceDocumentCount,
    contextDocumentCount: contextDocuments.length,
    evidenceDocumentCoverage: contextDocuments.length > 0
      ? evidenceDocumentCount / contextDocuments.length : 0,
    segmentEvidence: Object.freeze(segmentEvidence),
    unmatchedSegments: Object.freeze(segmentEvidence
      .filter(item => item.evidence.length === 0)
      .map(item => item.text)),
    limitation: "Exact lexical occurrence and sentence-segment coverage are traceability signals, not proof of semantic entailment, causal validity, or answer correctness."
  });
}

/**
 * Trains a conditional character decoder from DATA-200/201 records.
 * Records marked insufficient are intentionally excluded: abstention is handled
 * by the separate response-mode head and is not fabricated as answer text.
 */
export function trainNarrativeAnswerGenerator(records, options = {}) {
  const audit = validateNarrativeSupervisionDataset(records);
  const syntheticFixtureMode = options.allowSyntheticFixtures === true;
  const hasSyntheticRecords = audit.recordsByReviewStatus["synthetic-test"] > 0;
  const hasHumanReviewedRecords = audit.recordsByReviewStatus["human-verified"] > 0;
  invariant(!(hasSyntheticRecords && hasHumanReviewedRecords),
    "no se pueden mezclar registros sintéticos y revisados por personas en un mismo entrenamiento.");
  invariant(!hasSyntheticRecords || syntheticFixtureMode,
    "el entrenamiento real rechaza registros synthetic-test; solo las pruebas pueden habilitar allowSyntheticFixtures.");
  invariant(!syntheticFixtureMode || hasSyntheticRecords,
    "allowSyntheticFixtures solo se permite con un dataset exclusivamente synthetic-test.");
  const trainingDataTrustLevel = hasSyntheticRecords ? "synthetic-test-only" : "human-verified-only";
  const epochs = options.epochs ?? 8;
  const patience = options.patience ?? 3;
  const learningRate = options.learningRate ?? 0.02;
  const seed = options.seed ?? 30121801;
  const embeddingSize = options.embeddingSize ?? DEFAULT_EMBEDDING_SIZE;
  const hiddenSize = options.hiddenSize ?? DEFAULT_HIDDEN_SIZE;
  const maxTargetCodepoints = options.maxTargetCodepoints ?? MAX_TARGET_CODEPOINTS;
  const maxContextCodepoints = options.maxContextCodepoints ?? MAX_CONTEXT_CODEPOINTS;
  const maxQuestionCodepoints = options.maxQuestionCodepoints ?? MAX_QUESTION_CODEPOINTS;
  const maxContextFeatures = options.maxContextFeatures ?? MAX_CONTEXT_FEATURES;
  const maxQuestionFeatures = options.maxQuestionFeatures ?? MAX_QUESTION_FEATURES;
  const gradientClipNorm = options.gradientClipNorm ?? 1;
  positiveInteger(epochs, "epochs", 1, 40);
  positiveInteger(patience, "patience", 1, 12);
  positiveInteger(seed, "seed", 1, 0xffffffff);
  positiveInteger(embeddingSize, "embeddingSize", 8, 64);
  positiveInteger(hiddenSize, "hiddenSize", 8, 96);
  positiveInteger(maxTargetCodepoints, "maxTargetCodepoints", 8, 2_048);
  positiveInteger(maxContextCodepoints, "maxContextCodepoints", 256, 200_000);
  positiveInteger(maxQuestionCodepoints, "maxQuestionCodepoints", 16, 16_384);
  positiveInteger(maxContextFeatures, "maxContextFeatures", 8, 4_096);
  positiveInteger(maxQuestionFeatures, "maxQuestionFeatures", 4, 1_024);
  invariant(typeof learningRate === "number" && Number.isFinite(learningRate) &&
    learningRate > 0 && learningRate <= 0.2, "learningRate fuera de rango.");
  invariant(typeof gradientClipNorm === "number" && Number.isFinite(gradientClipNorm) &&
    gradientClipNorm > 0 && gradientClipNorm <= 100, "gradientClipNorm fuera de rango.");

  const observedVariants = [...new Set(records.map(record => record.variantTag))].sort();
  const expectedVariants = options.expectedVariantTags ?? observedVariants;
  invariant(Array.isArray(expectedVariants) && expectedVariants.length > 0 &&
    expectedVariants.length <= 97 && new Set(expectedVariants).size === expectedVariants.length &&
    expectedVariants.every(value => typeof value === "string" && value.trim().length > 0),
  "expectedVariantTags debe contener entre 1 y 97 tags únicos.");
  const expectedVariantSet = new Set(expectedVariants);
  invariant(records.every(record => expectedVariantSet.has(record.variantTag)),
    "un registro utiliza una variante fuera del catálogo esperado.");

  const featureOptions = {
    maxContextCodepoints: maxContextCodepoints,
    maxQuestionCodepoints: maxQuestionCodepoints,
    maxContextFeatures: maxContextFeatures,
    maxQuestionFeatures: maxQuestionFeatures
  };
  const extracted = Object.fromEntries(["train", "calibration", "test"].map(split => {
    const selected = extractRows(records, split, maxTargetCodepoints);
    return [split, selected];
  }));
  for (const split of ["train", "calibration", "test"]) {
    invariant(extracted[split].rows.length > 0,
      "train, calibration y test deben contener respuestas textuales revisadas; split vacío: " + split + ".");
  }
  const trainTargets = new Set(extracted.train.rows.map(row => row.targetText));
  invariant(extracted.train.rows.length >= 2 && trainTargets.size >= 2,
    "train necesita al menos dos ejemplos y dos respuestas textuales distintas.");

  const { vocabulary, vocabularyMap } = buildOutputVocabulary(extracted.train.rows);
  const encoded = Object.fromEntries(["train", "calibration", "test"].map(split =>
    [split, encodeRows(extracted[split].rows, vocabularyMap, featureOptions)]
  ));
  const modelConfiguration = {
    embeddingSize, hiddenSize, seed, maxTargetCodepoints,
    featureOptions: { ...featureOptions },
    featureVocabularySize: FEATURE_VOCABULARY_SIZE,
    outputVocabularySize: vocabulary.length,
    decoder: "tanh-character-rnn-with-autoregressive-teacher-forcing",
    conditioning: "separate-hashed-unicode-context-and-question-feature-bags",
    contextDocumentBudgetingPolicy: "equal-document-floor-then-proportional-unused-capacity"
  };
  const trainCountsByLanguageVariant = Object.create(null);
  const trainCountsByLanguage = Object.create(null);
  const trainCountsByVariant = Object.create(null);
  const trainVariantsByLanguage = Object.create(null);
  for (const row of encoded.train) {
    const language = row.language;
    const variant = row.variantTag;
    trainCountsByLanguage[language] = (trainCountsByLanguage[language] ?? 0) + 1;
    trainVariantsByLanguage[language] ??= new Set();
    trainVariantsByLanguage[language].add(variant);
    trainCountsByVariant[variant] = (trainCountsByVariant[variant] ?? 0) + 1;
    trainCountsByLanguageVariant[language] ??= Object.create(null);
    trainCountsByLanguageVariant[language][variant] =
      (trainCountsByLanguageVariant[language][variant] ?? 0) + 1;
  }
  const observedTrainingLanguages = Object.keys(trainCountsByLanguage).sort();
  const languageWeightByCode = Object.fromEntries(observedTrainingLanguages.map(language => [
    language, encoded.train.length / observedTrainingLanguages.length
  ]));
  const trainSampleWeights = encoded.train.map(row => {
    const variantCount = trainVariantsByLanguage[row.language].size;
    const variantWeight = languageWeightByCode[row.language] / variantCount;
    return variantWeight / trainCountsByLanguageVariant[row.language][row.variantTag];
  });
  const observedTrainingVariants = Object.keys(trainCountsByVariant).sort();
  const missingTrainingLanguages = DOCUMENT_LANGUAGE_CODES.filter(
    language => !Object.hasOwn(trainCountsByLanguage, language)
  );
  const examplesByTrainingLanguage = Object.fromEntries(DOCUMENT_LANGUAGE_CODES.map(language => [
    language, trainCountsByLanguage[language] ?? 0
  ]));
  const examplesByTrainingVariant = Object.fromEntries(expectedVariants.map(variant => [
    variant, trainCountsByVariant[variant] ?? 0
  ]));
  const missingTrainingVariants = expectedVariants.filter(
    variant => !Object.hasOwn(examplesByTrainingVariant, variant) || examplesByTrainingVariant[variant] === 0
  );
  const trainingCoverage = Object.freeze({
    targetLanguageCount: DOCUMENT_LANGUAGE_CODES.length,
    observedLanguageCount: observedTrainingLanguages.length,
    languageCoverage: observedTrainingLanguages.length / DOCUMENT_LANGUAGE_CODES.length,
    missingLanguages: Object.freeze(missingTrainingLanguages),
    examplesByLanguage: Object.freeze(examplesByTrainingLanguage),
    targetVariantCount: expectedVariants.length,
    observedVariantCount: observedTrainingVariants.length,
    variantCoverage: observedTrainingVariants.length / expectedVariants.length,
    missingVariants: Object.freeze(missingTrainingVariants),
    examplesByVariant: Object.freeze(examplesByTrainingVariant)
  });
  const trainingBalance = Object.freeze({
    policy: "equal-nominal-sample-weight-per-observed-base-language-then-variant",
    observedLanguageCount: observedTrainingLanguages.length,
    exampleCount: encoded.train.length,
    coverage: trainingCoverage,
    byLanguage: Object.freeze(Object.fromEntries(observedTrainingLanguages.map(language => {
      const variants = [...trainVariantsByLanguage[language]].sort();
      const byVariant = Object.freeze(Object.fromEntries(variants.map(variant => {
        const examples = trainCountsByLanguageVariant[language][variant];
        const perExampleWeight = languageWeightByCode[language] / (variants.length * examples);
        return [variant, Object.freeze({
          examples,
          perExampleWeight,
          totalNominalWeight: examples * perExampleWeight
        })];
      })));
      return [language, Object.freeze({
        examples: trainCountsByLanguage[language],
        observedVariantCount: variants.length,
        totalNominalWeight: languageWeightByCode[language],
        byVariant
      })];
    }))),
    limitation: "Coverage and balancing are measured only on eligible train examples; languages and variants absent from train receive no examples or weight. Observed train balance does not imply 30-language or 97-variant coverage."
  });
  const model = initializeModel(vocabulary, modelConfiguration);
  const untrainedBaselineModel = cloneModel(model);
  const history = [];
  let bestModel = null;
  let bestSimilarity = -Infinity;
  let bestCalibrationLoss = Infinity;
  let bestEpoch = 0;
  let staleEpochs = 0;
  let gradientClippedSteps = 0;
  let totalGradientSteps = 0;
  let maximumGradientNorm = 0;

  for (let epoch = 0; epoch < epochs && staleEpochs < patience; epoch += 1) {
    const order = Array.from({ length: encoded.train.length }, (_, index) => index);
    const random = randomGenerator(seed + epoch + 1);
    for (let index = order.length - 1; index > 0; index -= 1) {
      const selected = Math.floor(random() * (index + 1));
      [order[index], order[selected]] = [order[selected], order[index]];
    }
    let trainLoss = 0;
    for (const index of order) {
      const step = trainOneExample(encoded.train[index], model,
        learningRate / Math.sqrt(epoch + 1), gradientClipNorm, trainSampleWeights[index]);
      trainLoss += step.loss;
      if (step.clipped) gradientClippedSteps += 1;
      totalGradientSteps += 1;
      maximumGradientNorm = Math.max(maximumGradientNorm, step.norm);
    }
    const calibrationPredictions = evaluateRows(
      encoded.calibration, model, maxTargetCodepoints
    );
    const calibrationLoss = calibrationPredictions.metrics.teacherForcedLoss;
    const similarity = calibrationPredictions.metrics.normalizedEditSimilarity ?? 0;
    const improved = similarity > bestSimilarity ||
      (similarity === bestSimilarity && calibrationLoss < bestCalibrationLoss);
    history.push({
      epoch: epoch + 1,
      trainTeacherForcedLoss: trainLoss / Math.max(1, order.length),
      calibrationTeacherForcedLoss: calibrationLoss,
      calibrationExactMatchAccuracy: calibrationPredictions.metrics.exactMatchAccuracy,
      calibrationNormalizedEditSimilarity: similarity,
      selectedByCalibration: improved
    });
    if (improved) {
      bestSimilarity = similarity;
      bestCalibrationLoss = calibrationLoss;
      bestModel = cloneModel(model);
      bestEpoch = epoch + 1;
      staleEpochs = 0;
    } else {
      staleEpochs += 1;
    }
  }
  invariant(bestModel !== null, "no se conservó un modelo seleccionado por calibration.");

  // Both initial and selected models are measured on the same held-out rows.
  // The test split is never used for epoch selection or parameter updates.
  const initialTestEvaluation = evaluateRows(encoded.test, untrainedBaselineModel, maxTargetCodepoints);
  const testEvaluation = evaluateRows(encoded.test, bestModel, maxTargetCodepoints);
  const baseline = majorityTargetBaseline(extracted.train.rows, encoded.test);
  const testImprovementOverInitialization = Object.freeze({
    exactMatchAccuracyDelta:
      (testEvaluation.metrics.exactMatchAccuracy ?? 0) -
      (initialTestEvaluation.metrics.exactMatchAccuracy ?? 0),
    normalizedEditSimilarityDelta:
      (testEvaluation.metrics.normalizedEditSimilarity ?? 0) -
      (initialTestEvaluation.metrics.normalizedEditSimilarity ?? 0),
    characterErrorRateDelta:
      (testEvaluation.metrics.characterErrorRate ?? 0) -
      (initialTestEvaluation.metrics.characterErrorRate ?? 0),
    interpretation: "paired-heldout-diagnostic-only; never used for calibration or selection"
  });
  const testByLanguage = groupMetrics(encoded.test, testEvaluation.predictions, bestModel,
    row => row.language, DOCUMENT_LANGUAGE_CODES);
  const testByVariant = groupMetrics(encoded.test, testEvaluation.predictions, bestModel,
    row => row.variantTag, expectedVariants);
  const taskNames = [...NARRATIVE_SUPERVISION_TASKS];
  const testByTask = groupMetrics(encoded.test, testEvaluation.predictions, bestModel,
    row => row.task, taskNames);

  const unknownCharacters = {};
  for (const split of ["train", "calibration", "test"]) {
    let total = 0;
    let unknown = 0;
    for (const row of extracted[split].rows) {
      for (const character of row.targetCodepoints) {
        total += 1;
        if (!vocabularyMap.has(character)) unknown += 1;
      }
    }
    unknownCharacters[split] = {
      totalCodepoints: total,
      unknownCodepoints: unknown,
      unknownRate: total ? unknown / total : 0
    };
  }

  const report = Object.freeze({
    schemaVersion: NARRATIVE_TEXT_GENERATOR_SCHEMA_VERSION,
    status: "experimental-neural-text-generator-trained-calibrated-and-heldout-evaluated",
    architecture: NARRATIVE_TEXT_GENERATOR_ARCHITECTURE,
    trainingDataTrustLevel,
    trainingBalance,
    dataset: {
      audit,
      examplesBySplit: {
        train: encoded.train.length,
        calibration: encoded.calibration.length,
        test: encoded.test.length
      },
      skippedInsufficientBySplit: {
        train: extracted.train.skippedInsufficient,
        calibration: extracted.calibration.skippedInsufficient,
        test: extracted.test.skippedInsufficient
      },
      skippedEmptyBySplit: {
        train: extracted.train.skippedEmpty,
        calibration: extracted.calibration.skippedEmpty,
        test: extracted.test.skippedEmpty
      },
      coverageBySplit: {
        train: summarizeCoverage(extracted.train.rows, expectedVariants),
        calibration: summarizeCoverage(extracted.calibration.rows, expectedVariants),
        test: summarizeCoverage(extracted.test.rows, expectedVariants)
      }
    },
    configuration: {
      epochsRequested: epochs,
      epochsCompleted: history.length,
      bestEpoch,
      patience,
      learningRate,
      seed,
      embeddingSize,
      hiddenSize,
      gradientClipNorm,
      gradientClippedSteps,
      gradientSteps: totalGradientSteps,
      maximumGradientNorm,
      featureVocabularySize: FEATURE_VOCABULARY_SIZE,
      outputVocabularySize: vocabulary.length,
      maximumTargetCodepoints: maxTargetCodepoints,
      featureOptions,
      vocabularyBuiltFrom: "train-target-characters-only"
    },
    unknownTargetCharacters: unknownCharacters,
    calibration: {
      selectedEpoch: bestEpoch,
      teacherForcedLoss: bestCalibrationLoss,
      normalizedEditSimilarity: bestSimilarity
    },
    calibrationHistory: Object.freeze(history),
    test: testEvaluation.metrics,
    testUntrainedInitializationBaseline: initialTestEvaluation.metrics,
    testImprovementOverInitialization,
    testMajorityTargetBaseline: baseline,
    testByLanguage,
    testByVariant,
    testByTask,
    limitations: Object.freeze([
      "This is a small experimental character-level conditional generator, not a foundation language model.",
      "The context encoder uses bounded hashed Unicode n-gram feature bags; it does not preserve a full learned token-by-token story representation.",
      "When the context exceeds its budget, each document receives an equal initial code-point floor and unused capacity is redistributed proportionally; this protects short chapters from length domination but does not guarantee semantic evidence coverage.",
      "Normalized edit similarity and exact match are string metrics, not semantic correctness or narrative coherence judgments.",
      "Inference produces text only; it does not emit verified evidence citations or prove factual support.",
      "Human-reviewed and synthetic-test records have distinct contract states; the trainer rejects synthetic-test records unless the explicit test-only allowSyntheticFixtures option is set, and never mixes the two states.",
      "A human-verified declaration is structurally checked but does not authenticate reviewer identity or semantic correctness.",
      "Insufficient-information examples are excluded from text generation and remain the responsibility of a separately evaluated abstention head.",
      "Results are meaningful only with adequate independent reviewed examples per language and exact regional variant.",
      "Nominal sample weights are balanced across observed base languages and their observed variants; weighted per-example clipping preserves the unweighted clipping factor, while absent languages or variants remain untrained and are reported as missing."
    ])
  });
  return Object.freeze({ model: bestModel, report });
}

function serializeModel(model) {
  const output = { ...model };
  for (const key of [
    "featureEmbedding", "characterEmbedding", "contextProjection", "questionProjection",
    "characterProjection", "recurrentProjection", "outputProjection",
    "contextBias", "questionBias", "hiddenBias", "outputBias"
  ]) output[key] = Array.from(model[key]);
  output.vocabulary = [...model.vocabulary];
  output.configuration = { ...model.configuration };
  return output;
}

async function ensurePrivateDirectory(requested, projectRoot) {
  const project = resolve(projectRoot);
  const target = resolve(requested);
  const requestedRelative = relative(project, target);
  invariant(!(requestedRelative === "" ||
    (requestedRelative !== ".." && !requestedRelative.startsWith(".." + sep) && !isAbsolute(requestedRelative))),
  "los pesos y reportes deben quedar fuera del repositorio.");
  await mkdir(target, { recursive: true, mode: 0o700 });
  const info = await lstat(target);
  invariant(!info.isSymbolicLink() && info.isDirectory(),
    "la salida debe ser un directorio privado real y no un enlace simbólico.");
  const actual = await realpath(target);
  const rel = relative(project, actual);
  invariant(!(rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel))),
    "la salida real resuelve dentro del repositorio.");
  await chmod(actual, 0o700);
  if (process.platform !== "win32") {
    invariant(((await lstat(actual)).mode & 0o077) === 0,
      "el directorio de artefactos debe tener permisos privados.");
  }
  return actual;
}

async function atomicJson(path, value) {
  const temporary = path + ".tmp-" + process.pid;
  try {
    await writeFile(temporary, JSON.stringify(value) + "\n", {
      encoding: "utf8", mode: 0o600, flag: "wx"
    });
    await rename(temporary, path);
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => {});
    throw error;
  }
}

function parseArguments(argv) {
  const output = {};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--help" || argument === "-h") {
      output.help = true;
      continue;
    }
    if (!["--records", "--output"].includes(argument)) {
      throw new Error("Argumento no reconocido: " + argument);
    }
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) throw new Error("Falta el valor de " + argument + ".");
    output[argument.slice(2)] = value;
    index += 1;
  }
  return output;
}

async function main() {
  const args = parseArguments(process.argv.slice(2));
  if (args.help) {
    process.stdout.write(
      "Uso: npm run train:narrative-answer-generator -- --records narrative-reviewed.jsonl [--output ~/.data30-narrative-answer-generator]\n"
    );
    return;
  }
  invariant(args.records, "se requiere --records con registros narrativos DATA-200 revisados.");
  const raw = await readFile(resolve(args.records), "utf8");
  const lines = raw.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  invariant(lines.length > 0 && lines.every(line => line.trim().length > 0),
    "JSONL vacío o con líneas en blanco.");
  const records = lines.map((line, index) => {
    try {
      return JSON.parse(line);
    } catch {
      throw new SyntaxError("JSON inválido en la línea " + (index + 1) + ".");
    }
  });
  const targetCatalog = await loadArea2SourceCorpusTargetCatalog();
  const outputDirectory = await ensurePrivateDirectory(
    args.output ?? process.env.DATA30_NARRATIVE_GENERATOR_DIR ?? DEFAULT_OUTPUT,
    resolve(dirname(fileURLToPath(import.meta.url)), "../..")
  );
  const result = trainNarrativeAnswerGenerator(records, {
    expectedVariantTags: targetCatalog.targets.map(target => target.languageTag)
  });
  const serialized = serializeModel(result.model);
  const modelText = JSON.stringify(serialized);
  const modelSha256 = createHash("sha256").update(modelText, "utf8").digest("hex");
  await atomicJson(join(outputDirectory, "narrative-answer-generator.json"), serialized);
  await atomicJson(join(outputDirectory, "report.json"), {
    ...result.report,
    modelArtifact: {
      file: "narrative-answer-generator.json",
      sha256: modelSha256,
      bytes: Buffer.byteLength(modelText, "utf8")
    }
  });
  process.stdout.write(JSON.stringify({
    status: result.report.status,
    examples: result.report.dataset.examplesBySplit,
    bestEpoch: result.report.configuration.bestEpoch,
    trainingCoverage: {
      languages: result.report.trainingBalance.coverage.observedLanguageCount + "/" +
        result.report.trainingBalance.coverage.targetLanguageCount,
      variants: result.report.trainingBalance.coverage.observedVariantCount + "/" +
        result.report.trainingBalance.coverage.targetVariantCount,
      missingLanguages: result.report.trainingBalance.coverage.missingLanguages,
      missingVariants: result.report.trainingBalance.coverage.missingVariants
    },
    test: result.report.test,
    evaluatedLanguages: Object.keys(result.report.testByLanguage).filter(
      language => result.report.testByLanguage[language].examples > 0
    ).length,
    evaluatedVariants: Object.keys(result.report.testByVariant).filter(
      variant => result.report.testByVariant[variant].examples > 0
    ).length,
    modelSha256,
    artifactDirectory: outputDirectory
  }, null, 2) + "\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  });
}
