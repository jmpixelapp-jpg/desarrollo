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
function interleaveSampleQueues(queues, limit = Number.POSITIVE_INFINITY) {
  const output = [];
  for (let cursor = 0; output.length < limit; cursor += 1) {
    let added = false;
    for (const queue of queues) {
      if (cursor >= queue.length) continue;
      output.push(queue[cursor]);
      added = true;
      if (output.length >= limit) break;
    }
    if (!added) break;
  }
  return output;
}

// Retained reference sampler from model v0.2. It is trained only as a control
// candidate so that hierarchical balancing is compared at the same total
// sample budget; it is never silently substituted for the balanced sampler.
function makeLegacyLocaleSamples(documents, vocabulary, limit, perDocumentLimit, contextLength, perLocaleSampleLimit, localeQuotaBudget = limit) {
  const ids = new Map(vocabulary.map((character, index) => [character, index]));
  const buckets = new Map();
  let documentSequence = 0;
  for (const document of documents) {
    const chars = codepoints(document.text);
    if (chars.length < 1) continue;
    const locale = document.language + "/" + document.variant;
    let sourceBuckets = buckets.get(locale);
    if (!sourceBuckets) { sourceBuckets = new Map(); buckets.set(locale, sourceBuckets); }
    const sourceId = document.sourceId ?? "unspecified";
    let bucket = sourceBuckets.get(sourceId);
    if (!bucket) { bucket = []; sourceBuckets.set(sourceId, bucket); }
    const documentId = document.documentId ?? document.id ?? "document-" + documentSequence;
    documentSequence += 1;
    const documentLimit = Number.isSafeInteger(document.sampleLimit) && document.sampleLimit > 0
      ? document.sampleLimit : perDocumentLimit;
    const count = Math.min(documentLimit, chars.length + 1);
    for (let sample = 0; sample < count; sample += 1) {
      const position = count === 1 ? chars.length : Math.round(sample * chars.length / (count - 1));
      const context = Array.from({ length: contextLength }, (_, offset) => {
        const sourcePosition = position - contextLength + offset;
        return sourcePosition < 0 ? BOS : (ids.get(chars[sourcePosition]) ?? UNK);
      });
      const target = position === chars.length ? EOS : (ids.get(chars[position]) ?? UNK);
      bucket.push([
        context, target, locale, sourceId,
        position === chars.length ? 0 : new TextEncoder().encode(chars[position]).length,
        documentId
      ]);
    }
  }
  const localeSamples = new Map();
  for (const [locale, sourceBuckets] of buckets) {
    const sources = [...sourceBuckets.keys()].sort();
    const interleaved = [];
    for (let cursor = 0; ; cursor += 1) {
      let added = false;
      for (const sourceId of sources) {
        const sample = sourceBuckets.get(sourceId)[cursor];
        if (!sample) continue;
        interleaved.push(sample);
        added = true;
      }
      if (!added) break;
    }
    localeSamples.set(locale, interleaved);
  }
  const locales = [...localeSamples.keys()].sort();
  const localeQuota = Math.min(perLocaleSampleLimit, Math.max(1, Math.ceil(localeQuotaBudget / Math.max(1, locales.length))));
  const selected = [];
  for (let cursor = 0; selected.length < limit; cursor += 1) {
    let added = false;
    for (const locale of locales) {
      if (cursor >= localeQuota) continue;
      const sample = localeSamples.get(locale)[cursor];
      if (!sample) continue;
      selected.push(sample);
      added = true;
      if (selected.length >= limit) break;
    }
    if (!added) break;
  }
  return selected;
}


function allocateCapacityWeightedQuotas(capacities, requestedTotal, minimumShare = 0.5) {
  if (!Array.isArray(capacities) || !capacities.length) return [];
  const totalCapacity = capacities.reduce((sum, value) => sum + value, 0);
  const target = Math.min(requestedTotal, totalCapacity);
  const minimum = Math.floor(target * minimumShare / capacities.length);
  const allocated = capacities.map(value => Math.min(value, minimum));
  let remaining = target - allocated.reduce((sum, value) => sum + value, 0);

  while (remaining > 0) {
    const active = capacities.map((capacity, index) => ({ capacity, index, left: capacity - allocated[index] }))
      .filter(item => item.left > 0);
    if (!active.length) break;
    const totalWeight = active.reduce((sum, item) => sum + Math.sqrt(item.capacity), 0);
    const proposals = active.map(item => {
      const exact = remaining * Math.sqrt(item.capacity) / Math.max(1, totalWeight);
      return { ...item, exact, whole: Math.min(item.left, Math.floor(exact)), fraction: exact - Math.floor(exact) };
    });
    const wholeAllocated = proposals.reduce((sum, item) => sum + item.whole, 0);
    if (wholeAllocated > 0) {
      for (const item of proposals) allocated[item.index] += item.whole;
      remaining -= wholeAllocated;
      continue;
    }
    proposals.sort((a, b) => b.fraction - a.fraction ||
      Math.sqrt(b.capacity) - Math.sqrt(a.capacity) || a.index - b.index);
    for (const item of proposals) {
      if (remaining <= 0) break;
      if (allocated[item.index] >= capacities[item.index]) continue;
      allocated[item.index] += 1;
      remaining -= 1;
    }
  }
  return allocated;
}

function makeSamples(documents, vocabulary, limit, perDocumentLimit, contextLength, perLocaleSampleLimit) {
  const ids = new Map(vocabulary.map((character, index) => [character, index]));
  // Preserve a minimum share for every base language and exact locale, then
  // distribute the remaining fixed budget by square-root sample capacity.
  const byLanguage = new Map();
  let documentSequence = 0;
  for (const document of documents) {
    const chars = codepoints(document.text);
    if (chars.length < 1) continue;
    const language = document.language;
    const locale = language + "/" + document.variant;
    if (!byLanguage.has(language)) byLanguage.set(language, new Map());
    const locales = byLanguage.get(language);
    if (!locales.has(locale)) locales.set(locale, new Map());
    const sources = locales.get(locale);
    const sourceId = document.sourceId ?? "unspecified";
    if (!sources.has(sourceId)) sources.set(sourceId, []);
    const documentSamples = [];
    sources.get(sourceId).push(documentSamples);
    const documentId = document.documentId ?? document.id ?? "document-" + documentSequence;
    documentSequence += 1;
    const documentLimit = Number.isSafeInteger(document.sampleLimit) && document.sampleLimit > 0
      ? document.sampleLimit : perDocumentLimit;
    const count = Math.min(documentLimit, chars.length + 1);
    for (let sample = 0; sample < count; sample += 1) {
      const position = count === 1 ? chars.length : Math.round(sample * chars.length / (count - 1));
      const context = Array.from({ length: contextLength }, (_, offset) => {
        const sourcePosition = position - contextLength + offset;
        return sourcePosition < 0 ? BOS : (ids.get(chars[sourcePosition]) ?? UNK);
      });
      const target = position === chars.length ? EOS : (ids.get(chars[position]) ?? UNK);
      documentSamples.push([
        context, target, locale, sourceId,
        position === chars.length ? 0 : new TextEncoder().encode(chars[position]).length,
        documentId
      ]);
    }
  }

  const languageNames = [...byLanguage.keys()].sort();
  const localeQueuesByLanguage = new Map();
  const languageCapacities = [];
  for (const language of languageNames) {
    const locales = byLanguage.get(language);
    const localeQueues = [];
    for (const locale of [...locales.keys()].sort()) {
      const sources = locales.get(locale);
      const sourceQueues = [...sources.keys()].sort().map(source =>
        interleaveSampleQueues(sources.get(source))
      );
      localeQueues.push(interleaveSampleQueues(sourceQueues).slice(0, perLocaleSampleLimit));
    }
    localeQueuesByLanguage.set(language, localeQueues);
    languageCapacities.push(localeQueues.reduce((sum, queue) => sum + queue.length, 0));
  }

  const languageQuotas = allocateCapacityWeightedQuotas(languageCapacities, limit, 0.5);
  const languageQueues = new Map();
  for (let languageIndex = 0; languageIndex < languageNames.length; languageIndex += 1) {
    const language = languageNames[languageIndex];
    const localeQueues = localeQueuesByLanguage.get(language);
    const quota = languageQuotas[languageIndex];
    const localeQuotas = allocateCapacityWeightedQuotas(
      localeQueues.map(queue => queue.length), quota, 0.5
    );
    const selectedLocaleQueues = localeQueues.map((queue, index) => queue.slice(0, localeQuotas[index]));
    languageQueues.set(language, interleaveSampleQueues(selectedLocaleQueues, quota));
  }
  return interleaveSampleQueues(languageNames.map(language => languageQueues.get(language)), limit);
}

/** Public shared vocabulary builder used by both the reference LM and the tiny Transformer. */
export function buildNeuralCharacterVocabulary(documents, maximum = 512) {
  validateDocuments(documents);
  assert(Number.isSafeInteger(maximum) && maximum >= 32 && maximum <= 4096, "maximum fuera de rango.");
  return buildVocabulary(documents, maximum);
}

/** Shared deterministic sample builder; each sample carries locale and source provenance. */
export function makeNeuralCharacterSamples(documents, vocabulary, options = {}) {
  validateDocuments(documents, "train");
  assert(Array.isArray(vocabulary) && vocabulary.length >= 3, "vocabulario neuronal inválido.");
  const maxSamples = options.maxSamples ?? 12000;
  const perDocumentLimit = options.perDocumentLimit ?? 96;
  const contextLength = options.contextLength ?? 8;
  const perLocaleSampleLimit = options.perLocaleSampleLimit ?? maxSamples;
  for (const [name, value, minimum, maximum] of [
    ["maxSamples", maxSamples, 1, 100000],
    ["perDocumentLimit", perDocumentLimit, 1, 100000],
    ["contextLength", contextLength, 2, 16],
    ["perLocaleSampleLimit", perLocaleSampleLimit, 1, 100000]
  ]) assert(Number.isSafeInteger(value) && value >= minimum && value <= maximum, name + " fuera de rango.");
  return makeSamples(documents, vocabulary, maxSamples, perDocumentLimit, contextLength, perLocaleSampleLimit);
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
  let loss = 0, correct = 0, unknownTargets = 0, targetUtf8Bytes = 0;
  for (const sample of samples) {
    const [context, target] = sample;
    const probabilities = forward(model, context).probabilities;
    let best = 0;
    for (let i = 1; i < probabilities.length; i += 1) if (probabilities[i] > probabilities[best]) best = i;
    if (best === target) correct += 1;
    if (target === UNK) unknownTargets += 1;
    loss -= Math.log(Math.max(1e-12, probabilities[target]));
    targetUtf8Bytes += sample[4] ?? 0;
  }
  const meanLoss = samples.length ? loss / samples.length : 0;
  return {
    samples: samples.length,
    crossEntropy: meanLoss,
    perplexity: Math.exp(Math.min(20, meanLoss)),
    nextCharacterAccuracy: samples.length ? correct / samples.length : 0,
    unknownTargets,
    targetUtf8Bytes,
    bitsPerByte: targetUtf8Bytes > 0 ? loss / Math.LN2 / targetUtf8Bytes : null
  };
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
    perLocaleSampleLimit: options.perLocaleSampleLimit ?? options.maxSamples ?? 12000,
    seed: options.seed ?? 30120826,
    contextLength: options.contextLength ?? 8,
    samplingStrategy: options.samplingStrategy ?? "tempered-language-v2",
    legacyLocaleQuotaBudget: options.legacyLocaleQuotaBudget ?? options.maxSamples ?? 12000
  };
  assert(Number.isSafeInteger(config.maxVocabulary) && config.maxVocabulary >= 32 && config.maxVocabulary <= 4096, "maxVocabulary fuera de rango.");
  assert(Number.isSafeInteger(config.embeddingSize) && config.embeddingSize >= 4 && config.embeddingSize <= 64, "embeddingSize fuera de rango.");
  assert(Number.isSafeInteger(config.hiddenSize) && config.hiddenSize >= 8 && config.hiddenSize <= 128, "hiddenSize fuera de rango.");
  assert(Number.isSafeInteger(config.epochs) && config.epochs >= 1 && config.epochs <= 10, "epochs fuera de rango.");
  assert(Number.isFinite(config.learningRate) && config.learningRate > 0 && config.learningRate <= 0.2, "learningRate fuera de rango.");
  assert(Number.isSafeInteger(config.maxSamples) && config.maxSamples >= 100 && config.maxSamples <= 100000, "maxSamples fuera de rango.");
  assert(Number.isSafeInteger(config.perLocaleSampleLimit) && config.perLocaleSampleLimit >= 1 && config.perLocaleSampleLimit <= 100000, "perLocaleSampleLimit fuera de rango.");
  assert(Number.isSafeInteger(config.contextLength) && config.contextLength >= 2 && config.contextLength <= 16, "contextLength fuera de rango.");
  assert(["tempered-language-v2", "legacy-locale-v2"].includes(config.samplingStrategy),
    "samplingStrategy desconocida.");
  assert(Number.isSafeInteger(config.legacyLocaleQuotaBudget) && config.legacyLocaleQuotaBudget >= 100 &&
    config.legacyLocaleQuotaBudget <= 100000, "legacyLocaleQuotaBudget fuera de rango.");
  const vocabulary = buildVocabulary(trainingDocuments, config.maxVocabulary);
  const samples = config.samplingStrategy === "legacy-locale-v2"
    ? makeLegacyLocaleSamples(trainingDocuments, vocabulary, config.maxSamples, config.perDocumentLimit,
        config.contextLength, config.perLocaleSampleLimit, config.legacyLocaleQuotaBudget)
    : makeSamples(trainingDocuments, vocabulary, config.maxSamples, config.perDocumentLimit,
        config.contextLength, config.perLocaleSampleLimit);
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
    training: { documents: trainingDocuments.length, samples: samples.length, epochs: config.epochs, lossByEpoch: [] }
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
  model.training.documentsByLanguage = Object.fromEntries([...trainingDocuments.reduce((counts, document) => {
    counts.set(document.language, (counts.get(document.language) ?? 0) + 1);
    return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.documentsByLocale = Object.fromEntries([...trainingDocuments.reduce((counts, document) => {
    const locale = document.language + "/" + document.variant;
    counts.set(locale, (counts.get(locale) ?? 0) + 1);
    return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.perLanguageSampleQuota = null;
  model.training.perLanguageSampleRemainder = null;
  model.training.minimumPerLanguageSampleQuota = config.samplingStrategy === "legacy-locale-v2"
    ? null : Math.floor(config.maxSamples * 0.5 / Math.max(1, model.training.languages.length));
  model.training.languageSampleAllocationPolicy = config.samplingStrategy === "legacy-locale-v2"
    ? "legacy-locale-round-robin-v2" : "sqrt-capacity-with-half-language-share-minimum-v2";
  model.training.variantSampleAllocationPolicy = config.samplingStrategy === "legacy-locale-v2"
    ? "legacy-locale-round-robin-v2" : "sqrt-capacity-with-half-variant-share-minimum-v2";
  model.training.variants = [...new Set(trainingDocuments.map(item => item.variant))].sort();
  model.training.samplesByLocale = Object.fromEntries([...samples.reduce((counts, sample) => {
    counts.set(sample[2], (counts.get(sample[2]) ?? 0) + 1);
    return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.samplesBySource = Object.fromEntries([...samples.reduce((counts, sample) => {
    counts.set(sample[3], (counts.get(sample[3]) ?? 0) + 1);
    return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.samplesByLocaleAndSource = Object.fromEntries([...samples.reduce((counts, sample) => {
    const key = sample[2] + "|" + sample[3];
    counts.set(key, (counts.get(key) ?? 0) + 1);
    return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.samplesByLanguage = Object.fromEntries([...samples.reduce((counts, sample) => {
    const language = sample[2].slice(0, sample[2].indexOf("/"));
    counts.set(language, (counts.get(language) ?? 0) + 1);
    return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.samplingStrategy = config.samplingStrategy === "legacy-locale-v2"
    ? "deterministic-round-robin-by-locale-and-source-with-per-locale-ceiling-v2"
    : "tempered-sqrt-capacity-language-variant-source-document-with-half-share-minimum-v2";
  model.training.perLocaleSampleLimit = config.perLocaleSampleLimit;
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
  const temperature = options.temperature ?? 0.85;
  assert(Number.isSafeInteger(maxCharacters) && maxCharacters >= 1 && maxCharacters <= 2000, "maxCharacters fuera de rango.");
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
  for (let step = 0; step < maxCharacters; step += 1) {
    const probabilities = forward(model, context).probabilities;
    const scaled = new Float64Array(probabilities.length);
    let total = 0;
    for (let i = 0; i < probabilities.length; i += 1) {
      scaled[i] = Math.pow(probabilities[i], 1 / temperature);
    }
    // BOS is a context-only token, never a legal generated token. Exclude it
    // before computing the sampling mass; otherwise its probability remains
    // in the random range and can select the default BOS index by fallthrough.
    scaled[BOS] = 0;
    for (let i = 0; i < scaled.length; i += 1) total += scaled[i];
    assert(Number.isFinite(total) && total > 0, "Distribución de generación sin masa probabilística válida.");
    let sample = random() * total, selected = EOS;
    for (let i = 0; i < scaled.length; i += 1) {
      sample -= scaled[i];
      if (sample <= 0) { selected = i; break; }
    }
    if (selected === EOS) break;
    const character = reverse[selected] ?? "";
    if (selected >= 3) generated += character;
    context = [...context.slice(1), selected];
  }
  return prompt + generated;
}

export function serializeNeuralCharacterLanguageModel(model) {
  assert(model?.format === "comprension30-neural-character-language-model", "Checkpoint generativo inválido.");
  return JSON.stringify({ ...model, embeddings: Array.from(model.embeddings), inputWeights: Array.from(model.inputWeights),
    inputBias: Array.from(model.inputBias), outputWeights: Array.from(model.outputWeights), outputBias: Array.from(model.outputBias) });
}
