const BOS = 0;
const UNK = 1;
const EOS = 2;

function assert(condition, message) {
  if (!condition) throw new TypeError(message);
}
function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}
function softmax(logits) {
  let max = -Infinity;
  for (const value of logits) if (value > max) max = value;
  const result = new Float64Array(logits.length);
  let total = 0;
  for (let i = 0; i < logits.length; i += 1) {
    result[i] = Math.exp(Math.max(-40, logits[i] - max));
    total += result[i];
  }
  for (let i = 0; i < result.length; i += 1) result[i] /= total;
  return result;
}
function validateDocuments(documents, split) {
  assert(Array.isArray(documents) && documents.length > 0, "Se requieren documentos para el modelo de caracteres.");
  for (const document of documents) {
    assert(document && typeof document.text === "string" && codepoints(document.text.trim()).length >= 4,
      "Documento de lenguaje vacío o demasiado corto (mínimo 4 puntos de código Unicode).");
    assert(typeof document.language === "string" && typeof document.variant === "string",
      "Falta idioma o variante exacta.");
    if (split) assert(document.split === split, "Partición de documento incorrecta: " + split + ".");
  }
}
function codepoints(text) { return Array.from(text.normalize("NFC")); }

/**
 * Keep the autoregressive trainer's documented four-code-point minimum
 * without aborting a mixed-source run when an otherwise rights-valid source
 * contains a short fragment. Malformed records are deliberately passed through
 * so validateDocuments still rejects them instead of silently dropping them.
 */
export function filterNeuralCharacterLanguageModelDocuments(documents) {
  assert(Array.isArray(documents) && documents.length > 0,
    "Se requieren documentos para filtrar el modelo de caracteres.");
  const accepted = [];
  const excludedBySource = {};
  for (const document of documents) {
    if (document && typeof document.text === "string" &&
        codepoints(document.text.trim()).length < 4) {
      const source = typeof document.sourceId === "string" && document.sourceId.trim()
        ? document.sourceId : "unspecified";
      excludedBySource[source] = (excludedBySource[source] ?? 0) + 1;
    } else {
      accepted.push(document);
    }
  }
  return Object.freeze({
    documents: Object.freeze(accepted),
    excludedDocuments: Object.values(excludedBySource).reduce((sum, count) => sum + count, 0),
    excludedBySource: Object.freeze(excludedBySource)
  });
}
function buildVocabulary(documents, maximum) {
  const counts = new Map();
  const countsByLanguage = new Map();
  for (const document of documents) {
    let languageCounts = countsByLanguage.get(document.language);
    if (!languageCounts) { languageCounts = new Map(); countsByLanguage.set(document.language, languageCounts); }
    for (const character of codepoints(document.text)) {
      counts.set(character, (counts.get(character) ?? 0) + 1);
      languageCounts.set(character, (languageCounts.get(character) ?? 0) + 1);
    }
  }
  // Allocate per-language vocabulary capacity in proportion to the observed
  // number of distinct code points. Equal quotas severely underrepresented
  // CJK and other large-script inventories in the shared 30-language model.
  const budget = maximum - 3;
  const entries = [...countsByLanguage.entries()].map(([language, languageCounts]) => ({
    language, languageCounts, weight: languageCounts.size
  })).sort((a, b) => a.language.localeCompare(b.language));
  const totalWeight = entries.reduce((sum, entry) => sum + entry.weight, 0);
  const quotas = entries.map(entry => {
    const exact = budget * entry.weight / Math.max(1, totalWeight);
    return { ...entry, quota: Math.floor(exact), remainder: exact - Math.floor(exact) };
  });
  let remaining = budget - quotas.reduce((sum, entry) => sum + entry.quota, 0);
  for (const entry of [...quotas].sort((a, b) =>
    b.remainder - a.remainder || a.language.localeCompare(b.language)).slice(0, remaining)) {
    entry.quota += 1;
  }
  const selected = new Set();
  for (const entry of quotas) {
    const rankedLanguage = [...entry.languageCounts]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    for (const [character] of rankedLanguage.slice(0, entry.quota)) selected.add(character);
  }
  const ranked = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  for (const [character] of ranked) {
    if (selected.size >= budget) break;
    selected.add(character);
  }
  return ["<BOS>", "<UNK>", "<EOS>", ...[...selected].sort((a, b) =>
    (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b))];
}
function makeSamples(documents, vocabulary, limit, perDocumentLimit, contextLength) {
  const ids = new Map(vocabulary.map((character, index) => [character, index]));
  const buckets = new Map();
  for (const document of documents) {
    const chars = codepoints(document.text);
    if (chars.length < 1) continue;
    const locale = document.language + "/" + document.variant;
    let sources = buckets.get(locale);
    if (!sources) { sources = new Map(); buckets.set(locale, sources); }
    const sourceId = typeof document.sourceId === "string" && document.sourceId
      ? document.sourceId : "project-original";
    let bucket = sources.get(sourceId);
    if (!bucket) { bucket = []; sources.set(sourceId, bucket); }
    const documentLimit = Number.isSafeInteger(document.sampleLimit) && document.sampleLimit > 0 ? document.sampleLimit : perDocumentLimit;
    const count = Math.min(documentLimit, chars.length + 1);
    for (let sample = 0; sample < count; sample += 1) {
      // Two-sample external records (Tatoeba/MASSIVE) must contribute two
      // visible character targets, not spend half their budget on EOS.
      // Reserve EOS for documents with at least three sampled positions.
      const includesEndOfDocument = count >= 3;
      const position = includesEndOfDocument && sample === count - 1
        ? chars.length
        : count === 1 ? 0 : Math.floor(sample * (chars.length - 1) / (count - 1));
      const context = Array.from({ length: contextLength }, (_, offset) => {
        const sourcePosition = position - contextLength + offset;
        return sourcePosition < 0 ? BOS : (ids.get(chars[sourcePosition]) ?? UNK);
      });
      const target = position === chars.length ? EOS : (ids.get(chars[position]) ?? UNK);
      bucket.push([context, target, locale, sourceId]);
    }
  }
  const locales = [...buckets.keys()].sort();
  const sourcesByLocale = new Map(locales.map(locale => [
    locale, [...buckets.get(locale).keys()].sort()
  ]));
  const total = locales.reduce((sum, locale) =>
    sum + [...buckets.get(locale).values()].reduce((count, bucket) => count + bucket.length, 0), 0);
  const flatten = () => locales.flatMap(locale =>
    sourcesByLocale.get(locale).flatMap(sourceId => buckets.get(locale).get(sourceId)));
  const allEndSamples = [];
  const visibleBuckets = new Map();
  for (const locale of locales) {
    const visibleSources = new Map();
    for (const sourceId of sourcesByLocale.get(locale)) {
      const bucket = buckets.get(locale).get(sourceId);
      const endSample = bucket.find(sample => sample[1] === EOS);
      if (endSample) allEndSamples.push(endSample);
      visibleSources.set(sourceId, bucket.filter(sample => sample[1] !== EOS));
    }
    visibleBuckets.set(locale, visibleSources);
  }
  const endSampleBudget = Math.max(1, Math.floor(limit * 0.05));
  const needsBoundedSampling = total > limit || allEndSamples.length > endSampleBudget;
  if (!needsBoundedSampling) return flatten();
  // Reserve one EOS target per eligible exact-locale/source bucket before the
  // round-robin. Otherwise a tight global budget can truncate every bucket
  // before its final sample and silently train zero document-ending targets.
  const selected = allEndSamples.slice(0, endSampleBudget);
  const targetCount = Math.min(limit, total);
  // Round-robin visible character targets by exact locale and source.
  for (let cursor = 0; selected.length < targetCount; cursor += 1) {
    let added = false;
    for (const locale of locales) {
      if (selected.length >= targetCount) break;
      for (const sourceId of sourcesByLocale.get(locale)) {
        if (selected.length >= targetCount) break;
        const sample = visibleBuckets.get(locale).get(sourceId)[cursor];
        if (!sample) continue;
        selected.push(sample);
        added = true;
      }
    }
    if (!added) break;
  }
  return selected;
}
function initMatrix(rows, columns, random, scale) {
  const matrix = new Float64Array(rows * columns);
  for (let i = 0; i < matrix.length; i += 1) matrix[i] = (random() * 2 - 1) * scale;
  return matrix;
}
function forward(model, context) {
  const { vocabularySize, embeddingSize, hiddenSize, embeddings, inputWeights, inputBias, outputWeights, outputBias } = model;
  const hidden = new Float64Array(hiddenSize);
  const features = new Float64Array(embeddingSize * context.length);
  for (let position = 0; position < context.length; position += 1) {
    const token = context[position];
    const sourceOffset = token * embeddingSize;
    const targetOffset = position * embeddingSize;
    for (let i = 0; i < embeddingSize; i += 1) features[targetOffset + i] = embeddings[sourceOffset + i];
  }
  for (let h = 0; h < hiddenSize; h += 1) {
    let sum = inputBias[h];
    const offset = h * features.length;
    for (let j = 0; j < features.length; j += 1) sum += inputWeights[offset + j] * features[j];
    hidden[h] = Math.tanh(sum);
  }
  const logits = new Float64Array(vocabularySize);
  for (let token = 0; token < vocabularySize; token += 1) {
    let sum = outputBias[token];
    const offset = token * hiddenSize;
    for (let h = 0; h < hiddenSize; h += 1) sum += outputWeights[offset + h] * hidden[h];
    logits[token] = sum;
  }
  return { features, hidden, probabilities: softmax(logits) };
}
function update(model, sample, learningRate) {
  const [context, target] = sample;
  const { features, hidden, probabilities } = forward(model, context);
  const error = new Float64Array(model.vocabularySize);
  for (let token = 0; token < model.vocabularySize; token += 1) error[token] = probabilities[token];
  error[target] -= 1;
  const hiddenGradient = new Float64Array(model.hiddenSize);
  let loss = -Math.log(Math.max(1e-12, probabilities[target]));
  for (let token = 0; token < model.vocabularySize; token += 1) {
    const gradient = error[token];
    const offset = token * model.hiddenSize;
    for (let h = 0; h < model.hiddenSize; h += 1) {
      hiddenGradient[h] += model.outputWeights[offset + h] * gradient;
      model.outputWeights[offset + h] -= learningRate * gradient * hidden[h];
    }
    model.outputBias[token] -= learningRate * gradient;
  }
  const featureGradient = new Float64Array(features.length);
  for (let h = 0; h < model.hiddenSize; h += 1) {
    const gradient = Math.max(-5, Math.min(5, hiddenGradient[h] * (1 - hidden[h] * hidden[h])));
    const offset = h * features.length;
    for (let j = 0; j < features.length; j += 1) {
      featureGradient[j] += model.inputWeights[offset + j] * gradient;
      model.inputWeights[offset + j] -= learningRate * gradient * features[j];
    }
    model.inputBias[h] -= learningRate * gradient;
  }
  for (let position = 0; position < context.length; position += 1) {
    const token = context[position];
    const sourceOffset = token * model.embeddingSize;
    const gradientOffset = position * model.embeddingSize;
    for (let i = 0; i < model.embeddingSize; i += 1) {
      model.embeddings[sourceOffset + i] -= learningRate * featureGradient[gradientOffset + i];
    }
  }
  return loss;
}
function scoreSamples(model, samples) {
  let loss = 0, correct = 0, unknownTargets = 0;
  for (const [context, target] of samples) {
    const probabilities = forward(model, context).probabilities;
    let best = 0;
    for (let i = 1; i < probabilities.length; i += 1) if (probabilities[i] > probabilities[best]) best = i;
    if (best === target) correct += 1;
    if (target === UNK) unknownTargets += 1;
    loss -= Math.log(Math.max(1e-12, probabilities[target]));
  }
  const meanLoss = samples.length ? loss / samples.length : 0;
  return { samples: samples.length, crossEntropy: meanLoss, perplexity: Math.exp(Math.min(20, meanLoss)),
    nextCharacterAccuracy: samples.length ? correct / samples.length : 0, unknownTargets };
}

/** Small trainable Elman-style character predictor; autoregressive generation uses its learned next-codepoint distribution. */
export function trainNeuralCharacterLanguageModel(trainingDocuments, options = {}) {
  validateDocuments(trainingDocuments, "train");
  const config = {
    maxVocabulary: options.maxVocabulary ?? 512,
    embeddingSize: options.embeddingSize ?? 8,
    hiddenSize: options.hiddenSize ?? 16,
    epochs: options.epochs ?? 2,
    learningRate: options.learningRate ?? 0.035,
    maxSamples: options.maxSamples ?? 12000,
    perDocumentLimit: options.perDocumentLimit ?? 96,
    seed: options.seed ?? 30120826,
    contextLength: options.contextLength ?? 8
  };
  assert(Number.isSafeInteger(config.maxVocabulary) && config.maxVocabulary >= 32 && config.maxVocabulary <= 16384, "maxVocabulary fuera de rango.");
  assert(Number.isSafeInteger(config.embeddingSize) && config.embeddingSize >= 4 && config.embeddingSize <= 64, "embeddingSize fuera de rango.");
  assert(Number.isSafeInteger(config.hiddenSize) && config.hiddenSize >= 8 && config.hiddenSize <= 128, "hiddenSize fuera de rango.");
  assert(Number.isSafeInteger(config.epochs) && config.epochs >= 1 && config.epochs <= 10, "epochs fuera de rango.");
  assert(Number.isFinite(config.learningRate) && config.learningRate > 0 && config.learningRate <= 0.2, "learningRate fuera de rango.");
  assert(Number.isSafeInteger(config.maxSamples) && config.maxSamples >= 100 && config.maxSamples <= 100000, "maxSamples fuera de rango.");
  assert(Number.isSafeInteger(config.contextLength) && config.contextLength >= 2 && config.contextLength <= 16, "contextLength fuera de rango.");
  const vocabulary = buildVocabulary(trainingDocuments, config.maxVocabulary);
  const samples = makeSamples(trainingDocuments, vocabulary, config.maxSamples, config.perDocumentLimit, config.contextLength);
  assert(samples.length >= 100, "No hay suficientes contextos de caracteres para entrenar.");
  const random = makeRandom(config.seed);
  const model = {
    format: "comprension30-neural-character-language-model",
    version: "0.3.0",
    architecture: "unicode-configurable-context-character-embedding-tanh-softmax-autoregressive-v3",
    contextLength: config.contextLength,
    vocabulary,
    vocabularySize: vocabulary.length,
    embeddingSize: config.embeddingSize,
    hiddenSize: config.hiddenSize,
    embeddings: initMatrix(vocabulary.length, config.embeddingSize, random, 0.08),
    inputWeights: initMatrix(config.hiddenSize, config.embeddingSize * config.contextLength, random, 0.08),
    inputBias: new Float64Array(config.hiddenSize),
    outputWeights: initMatrix(vocabulary.length, config.hiddenSize, random, 0.04),
    outputBias: new Float64Array(vocabulary.length),
    config,
    training: { documents: trainingDocuments.length, samples: samples.length, endOfDocumentSamples: samples.reduce((count, sample) => count + (sample[1] === EOS ? 1 : 0), 0), epochs: config.epochs, lossByEpoch: [] }
  };
  for (let epoch = 0; epoch < config.epochs; epoch += 1) {
    // Deterministic Fisher-Yates shuffle keeps runs reproducible.
    const order = samples.map((_, index) => index);
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    let loss = 0;
    for (const index of order) loss += update(model, samples[index], config.learningRate);
    model.training.lossByEpoch.push(loss / samples.length);
  }
  model.training.languages = [...new Set(trainingDocuments.map(item => item.language))].sort();
  model.training.variants = [...new Set(trainingDocuments.map(item => item.variant))].sort();
  model.training.samplesByLocale = Object.fromEntries([...samples.reduce((counts, sample) => {
    counts.set(sample[2], (counts.get(sample[2]) ?? 0) + 1);
    return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.samplesBySource = Object.fromEntries([...samples.reduce((counts, sample) => {
    counts.set(sample[3], (counts.get(sample[3]) ?? 0) + 1);
    return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.totalCharacters = trainingDocuments.reduce((sum, item) => sum + codepoints(item.text).length, 0);
  return model;
}

/**
 * Reports code-point vocabulary coverage without exposing source text.
 * Counts both occurrences and distinct Unicode code points per language/variant.
 */
export function summarizeNeuralCharacterVocabularyCoverage(model, documents) {
  assert(model?.format === "comprension30-neural-character-language-model", "Checkpoint generativo inválido.");
  validateDocuments(documents);
  const vocabulary = new Set(model.vocabulary);
  const groups = new Map();
  for (const document of documents) {
    const keys = [document.language, document.language + "/" + document.variant];
    const chars = codepoints(document.text);
    for (const key of keys) {
      let group = groups.get(key);
      if (!group) {
        group = { documents: 0, codePoints: 0, coveredCodePoints: 0, unique: new Set(), coveredUnique: new Set() };
        groups.set(key, group);
      }
      group.documents += 1;
      for (const character of chars) {
        group.codePoints += 1;
        group.unique.add(character);
        if (vocabulary.has(character)) {
          group.coveredCodePoints += 1;
          group.coveredUnique.add(character);
        }
      }
    }
  }
  return Object.fromEntries([...groups].sort((a, b) => a[0].localeCompare(b[0])).map(([key, group]) => [
    key,
    {
      documents: group.documents,
      codePoints: group.codePoints,
      coveredCodePoints: group.coveredCodePoints,
      unknownCodePoints: group.codePoints - group.coveredCodePoints,
      codePointCoverage: group.codePoints ? group.coveredCodePoints / group.codePoints : 0,
      uniqueCodePoints: group.unique.size,
      coveredUniqueCodePoints: group.coveredUnique.size,
      unknownUniqueCodePoints: group.unique.size - group.coveredUnique.size,
      uniqueCodePointCoverage: group.unique.size ? group.coveredUnique.size / group.unique.size : 0
    }
  ]));
}

export function evaluateNeuralCharacterLanguageModel(model, documents, options = {}) {
  assert(model?.format === "comprension30-neural-character-language-model", "Checkpoint generativo inválido.");
  validateDocuments(documents);
  const samples = makeSamples(documents, model.vocabulary, options.maxSamples ?? 5000, options.perDocumentLimit ?? 96, model.contextLength ?? 2);
  return scoreSamples(model, samples);
}

export function generateNeuralCharacterText(model, prompt, options = {}) {
  assert(model?.format === "comprension30-neural-character-language-model", "Checkpoint generativo inválido.");
  assert(typeof prompt === "string", "El prompt debe ser texto.");
  const maxCharacters = options.maxCharacters ?? 240;
  const minCharacters = options.minCharacters ?? 0;
  const temperature = options.temperature ?? 0.85;
  assert(Number.isSafeInteger(maxCharacters) && maxCharacters >= 1 && maxCharacters <= 2000, "maxCharacters fuera de rango.");
  assert(Number.isSafeInteger(minCharacters) && minCharacters >= 0 && minCharacters <= maxCharacters, "minCharacters fuera de rango.");
  assert(Number.isFinite(temperature) && temperature >= 0.1 && temperature <= 2, "temperature fuera de rango.");
  const ids = new Map(model.vocabulary.map((character, index) => [character, index]));
  const reverse = model.vocabulary;
  const chars = codepoints(prompt);
  let context = Array.from({ length: model.contextLength ?? 2 }, (_, index) => {
    const sourceIndex = chars.length - (model.contextLength ?? 2) + index;
    return sourceIndex < 0 ? BOS : (ids.get(chars[sourceIndex]) ?? UNK);
  });
  const random = makeRandom(options.seed ?? 30120826);
  let generated = "";
  let generatedCharacters = 0;
  for (let step = 0; step < maxCharacters; step += 1) {
    const probabilities = forward(model, context).probabilities;
    const scaled = new Float64Array(probabilities.length);
    let total = 0;
    for (let i = 0; i < probabilities.length; i += 1) {
      scaled[i] = Math.pow(probabilities[i], 1 / temperature);
    }
    // BOS is context-only. EOS and UNK are also suppressed until the caller's
    // minimum visible-character budget is met, so a learned stop token cannot
    // turn a generation smoke check into an empty completion.
    scaled[BOS] = 0;
    if (generatedCharacters < minCharacters) {
      scaled[UNK] = 0;
      scaled[EOS] = 0;
    }
    for (let i = 0; i < scaled.length; i += 1) total += scaled[i];
    assert(Number.isFinite(total) && total > 0, "Distribución de generación sin masa probabilística válida.");
    let sample = random() * total, selected = EOS;
    for (let i = 0; i < scaled.length; i += 1) {
      sample -= scaled[i];
      if (sample <= 0) { selected = i; break; }
    }
    if (selected === EOS) break;
    const character = reverse[selected] ?? "";
    if (selected >= 3) {
      generated += character;
      generatedCharacters += 1;
    }
    context = [...context.slice(1), selected];
  }
  return prompt + generated;
}

export function serializeNeuralCharacterLanguageModel(model) {
  assert(model?.format === "comprension30-neural-character-language-model", "Checkpoint generativo inválido.");
  return JSON.stringify({ ...model, embeddings: Array.from(model.embeddings), inputWeights: Array.from(model.inputWeights),
    inputBias: Array.from(model.inputBias), outputWeights: Array.from(model.outputWeights), outputBias: Array.from(model.outputBias) });
}
