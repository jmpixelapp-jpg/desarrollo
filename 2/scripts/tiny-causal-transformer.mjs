import {
  selectBalancedTokenizerDocuments,
  trainMultilingualSubwordTokenizer,
  encodeMultilingualSubwordText,
  decodeMultilingualSubwordTokens
} from "./multilingual-subword-tokenizer.mjs";

const BOS = 0, UNK = 1, EOS = 2;
function invariant(ok, message) { if (!ok) throw new TypeError(message); }
function randomFrom(seed) {
  let state = (seed >>> 0) || 1;
  return () => { state ^= state << 13; state ^= state >>> 17; state ^= state << 5; return (state >>> 0) / 4294967296; };
}
function matrix(rows, cols, random, scale) {
  const out = new Float64Array(rows * cols);
  for (let i = 0; i < out.length; i++) out[i] = (random() * 2 - 1) * scale;
  return out;
}
function softmax(logits) {
  let max = -Infinity;
  for (const x of logits) max = Math.max(max, x);
  const p = new Float64Array(logits.length);
  let total = 0;
  for (let i = 0; i < p.length; i++) { p[i] = Math.exp(Math.max(-40, logits[i] - max)); total += p[i]; }
  for (let i = 0; i < p.length; i++) p[i] /= total;
  return p;
}
function forward(model, context, retain = false) {
  const { dimension: d, contextLength: length, vocabularySize: v } = model;
  const x = Array.from(context, (id, pos) => {
    const row = new Float64Array(d), offset = id * d, po = pos * d;
    for (let k = 0; k < d; k++) row[k] = model.embeddings[offset + k] + model.positions[po + k];
    return row;
  });
  const q = new Float64Array(d);
  const keys = [], values = [];
  for (let k = 0; k < d; k++) for (let j = 0; j < d; j++) {
    q[k] += x[length - 1][j] * model.wq[j * d + k];
  }
  for (let pos = 0; pos < length; pos++) {
    const key = new Float64Array(d), value = new Float64Array(d);
    for (let k = 0; k < d; k++) for (let j = 0; j < d; j++) {
      key[k] += x[pos][j] * model.wk[j * d + k];
      value[k] += x[pos][j] * model.wv[j * d + k];
    }
    keys.push(key); values.push(value);
  }
  const scores = new Float64Array(length), scale = 1 / Math.sqrt(d);
  for (let pos = 0; pos < length; pos++) {
    for (let k = 0; k < d; k++) scores[pos] += q[k] * keys[pos][k] * scale;
  }
  const attention = softmax(scores);
  const hidden = new Float64Array(d);
  for (let pos = 0; pos < length; pos++) for (let k = 0; k < d; k++) hidden[k] += attention[pos] * values[pos][k];
  // Residual attention path followed by a position-wise two-layer FFN.
  for (let k = 0; k < d; k++) hidden[k] += x[length - 1][k];
  const ffPre = new Float64Array(d * 2), ffHidden = new Float64Array(d * 2);
  for (let unit = 0; unit < d * 2; unit++) {
    for (let k = 0; k < d; k++) ffPre[unit] += hidden[k] * model.wf1[k * d * 2 + unit];
    ffHidden[unit] = Math.tanh(ffPre[unit]);
  }
  const outputHidden = new Float64Array(d);
  for (let k = 0; k < d; k++) {
    outputHidden[k] = hidden[k];
    for (let unit = 0; unit < d * 2; unit++) {
      outputHidden[k] += ffHidden[unit] * model.wf2[unit * d + k];
    }
  }
  const logits = new Float64Array(v);
  for (let token = 0; token < v; token++) for (let k = 0; k < d; k++) {
    logits[token] += outputHidden[k] * model.wo[k * v + token];
  }
  const probabilities = softmax(logits);
  return retain ? { x, q, keys, values, attention, hidden, ffPre, ffHidden, outputHidden, probabilities } : probabilities;
}
function trainOne(model, sample, rate) {
  const [context, target] = sample;
  const cache = forward(model, context, true);
  const { x, q, keys, values, attention, hidden, ffHidden, outputHidden, probabilities } = cache;
  const d = model.dimension, length = model.contextLength, v = model.vocabularySize;
  const dOutputHidden = new Float64Array(d), dHidden = new Float64Array(d);
  const dFfHidden = new Float64Array(d * 2), dAttention = new Float64Array(length);
  const dValues = Array.from({ length }, () => new Float64Array(d));
  const dKeys = Array.from({ length }, () => new Float64Array(d));
  const dQuery = new Float64Array(d);
  let loss = -Math.log(Math.max(1e-12, probabilities[target]));
  for (let token = 0; token < v; token++) {
    const grad = probabilities[token] - (token === target ? 1 : 0);
    for (let k = 0; k < d; k++) {
      dOutputHidden[k] += model.wo[k * v + token] * grad;
      model.wo[k * v + token] -= rate * outputHidden[k] * grad;
    }
  }
  // Backpropagate through the FFN and its residual path.
  for (let unit = 0; unit < d * 2; unit++) {
    for (let k = 0; k < d; k++) {
      dFfHidden[unit] += model.wf2[unit * d + k] * dOutputHidden[k];
      model.wf2[unit * d + k] -= rate * ffHidden[unit] * dOutputHidden[k];
    }
  }
  for (let k = 0; k < d; k++) {
    dHidden[k] = dOutputHidden[k];
    for (let unit = 0; unit < d * 2; unit++) {
      const dFfPre = dFfHidden[unit] * (1 - ffHidden[unit] * ffHidden[unit]);
      dHidden[k] += model.wf1[k * d * 2 + unit] * dFfPre;
      model.wf1[k * d * 2 + unit] -= rate * hidden[k] * dFfPre;
    }
  }
  const dInput = Array.from({ length }, () => new Float64Array(d));
  for (let k = 0; k < d; k++) dInput[length - 1][k] += dHidden[k];
  for (let pos = 0; pos < length; pos++) for (let k = 0; k < d; k++) {
    dValues[pos][k] = attention[pos] * dHidden[k];
    dAttention[pos] = dAttention[pos] + dHidden[k] * values[pos][k];
  }
  let weighted = 0;
  for (let pos = 0; pos < length; pos++) weighted += attention[pos] * dAttention[pos];
  const scale = 1 / Math.sqrt(d);
  for (let pos = 0; pos < length; pos++) {
    const dScore = attention[pos] * (dAttention[pos] - weighted);
    for (let k = 0; k < d; k++) {
      dQuery[k] += dScore * keys[pos][k] * scale;
      dKeys[pos][k] += dScore * q[k] * scale;
    }
  }
  const dQ = new Float64Array(d * d), dK = new Float64Array(d * d), dV = new Float64Array(d * d);
  const dLast = x[length - 1];
  for (let j = 0; j < d; j++) for (let k = 0; k < d; k++) {
    dQ[j * d + k] = dLast[j] * dQuery[k];
    for (let pos = 0; pos < length; pos++) {
      dK[j * d + k] += x[pos][j] * dKeys[pos][k];
      dV[j * d + k] += x[pos][j] * dValues[pos][k];
    }
  }
  for (let pos = 0; pos < length; pos++) for (let j = 0; j < d; j++) {
    for (let k = 0; k < d; k++) {
      dInput[pos][j] += model.wk[j * d + k] * dKeys[pos][k] +
        model.wv[j * d + k] * dValues[pos][k];
    }
  }
  for (let j = 0; j < d; j++) for (let k = 0; k < d; k++) {
    dInput[length - 1][j] += model.wq[j * d + k] * dQuery[k];
  }
  for (let i = 0; i < model.wq.length; i++) {
    model.wq[i] -= rate * dQ[i]; model.wk[i] -= rate * dK[i]; model.wv[i] -= rate * dV[i];
  }
  for (let pos = 0; pos < length; pos++) {
    const token = context[pos], offset = token * d, po = pos * d;
    for (let k = 0; k < d; k++) {
      model.embeddings[offset + k] -= rate * dInput[pos][k];
      model.positions[po + k] -= rate * dInput[pos][k];
    }
  }
  return loss;
}
function makeSubwordSamples(documents, tokenizer, config) {
  const buckets = new Map();
  for (let documentIndex = 0; documentIndex < documents.length; documentIndex++) {
    const doc = documents[documentIndex];
    const locale = doc.language + "/" + doc.variant;
    if (!buckets.has(locale)) buckets.set(locale, new Map());
    const sources = buckets.get(locale), source = doc.sourceId ?? "unspecified";
    if (!sources.has(source)) sources.set(source, []);
    const ids = encodeMultilingualSubwordText(tokenizer, doc.text, { addSpecialTokens: false });
    const documentLimit = Number.isSafeInteger(doc.sampleLimit) && doc.sampleLimit > 0
      ? Math.min(config.perDocumentLimit, doc.sampleLimit)
      : config.perDocumentLimit;
    const count = Math.min(documentLimit, ids.length + 1);
    const documentSamples = [];
    for (let n = 0; n < count; n++) {
      const position = Math.min(ids.length, Math.floor((n + 0.5) * (ids.length + 1) / count));
      const context = Array.from({ length: config.contextLength }, (_, j) => {
        const at = position - config.contextLength + j;
        return at < 0 ? BOS : ids[at];
      });
      const target = position === ids.length ? EOS : ids[position];
      const documentKey = String(doc.documentId ?? (source + "#" + documentIndex));
      documentSamples.push([context, target, locale, source, documentKey]);
    }
    if (documentSamples.length) sources.get(source).push({ samples: documentSamples, cursor: 0 });
  }

  const byLocale = new Map();
  const locales = [...buckets.keys()].sort();
  const quota = Math.min(config.perLocaleSampleLimit,
    Math.ceil(config.maxSamples / Math.max(1, locales.length)));
  for (const locale of locales) {
    const sourceBuckets = buckets.get(locale);
    const sources = [...sourceBuckets.keys()].sort();
    const sourceCursors = new Map(sources.map(source => [source, 0]));
    const merged = [];
    while (merged.length < quota) {
      let added = false;
      for (const source of sources) {
        const documentsForSource = sourceBuckets.get(source);
        if (!documentsForSource.length) continue;
        let selected = null;
        for (let attempt = 0; attempt < documentsForSource.length; attempt++) {
          const cursor = sourceCursors.get(source) % documentsForSource.length;
          sourceCursors.set(source, (cursor + 1) % documentsForSource.length);
          const candidate = documentsForSource[cursor];
          if (candidate.cursor < candidate.samples.length) {
            selected = candidate.samples[candidate.cursor++];
            break;
          }
        }
        if (selected) {
          merged.push(selected);
          added = true;
        }
      }
      if (!added) break;
    }
    byLocale.set(locale, merged);
  }
  const samples = [];
  for (let cursor = 0; samples.length < config.maxSamples; cursor++) {
    let added = false;
    for (const locale of locales) {
      const sample = cursor < quota ? byLocale.get(locale)[cursor] : null;
      if (sample) { samples.push(sample); added = true; }
      if (samples.length >= config.maxSamples) break;
    }
    if (!added) break;
  }
  return samples;
}

function score(model, documents, options = {}) {
  invariant(Array.isArray(documents) && documents.length, "Se requieren documentos de evaluación.");
  let samples = 0, loss = 0, correct = 0, unknown = 0, weightedLoss = 0, codepoints = 0;
  const byLanguage = {}, byVariant = {};
  const maxSamples = options.maxSamples ?? 100000;
  const perDocumentLimit = options.perDocumentLimit ?? 96;
  for (const doc of documents) {
    invariant(typeof doc.text === "string" && doc.language && doc.variant, "Documento de evaluación incompleto.");
    const ids = encodeMultilingualSubwordText(model.tokenizer, doc.text, { addSpecialTokens: false });
    const totalTargets = ids.length + 1;
    const count = Math.min(totalTargets, perDocumentLimit, Math.max(0, maxSamples - samples));
    if (count === 0) break;
    const documentCodepoints = Array.from(doc.text).length;
    codepoints += documentCodepoints;
    for (const [bucket, key] of [[byLanguage, doc.language], [byVariant, doc.variant]]) {
      if (!bucket[key]) bucket[key] = { samples: 0, loss: 0, weightedLoss: 0, codepoints: 0, correct: 0 };
      bucket[key].codepoints += documentCodepoints;
    }
    for (let n = 0; n < count; n++) {
      const position = Math.min(ids.length, Math.floor((n + 0.5) * (ids.length + 1) / count));
      const context = Array.from({ length: model.contextLength }, (_, j) => {
        const at = position - model.contextLength + j;
        return at < 0 ? BOS : ids[at];
      });
      const target = position === ids.length ? EOS : ids[position];
      const p = forward(model, context);
      const l = -Math.log(Math.max(1e-12, p[target]));
      let best = 0;
      for (let k = 1; k < p.length; k++) if (p[k] > p[best]) best = k;
      const sampleWeight = totalTargets / count;
      loss += l; weightedLoss += l * sampleWeight;
      correct += best === target ? 1 : 0; unknown += target === UNK ? 1 : 0; samples++;
      for (const [bucket, key] of [[byLanguage, doc.language], [byVariant, doc.variant]]) {
        bucket[key].samples++; bucket[key].loss += l;
        bucket[key].weightedLoss += l * sampleWeight;
        bucket[key].correct += best === target ? 1 : 0;
      }
    }
    if (samples >= maxSamples) break;
  }
  const finalize = bucket => Object.fromEntries(Object.entries(bucket).map(([key, row]) => [key, {
    samples: row.samples, crossEntropy: row.loss / row.samples,
    estimatedNllPerCodepoint: row.weightedLoss / Math.max(1, row.codepoints),
    codepoints: row.codepoints,
    perplexity: Math.exp(Math.min(20, row.loss / row.samples)), accuracy: row.correct / row.samples
  }]));
  const mean = loss / Math.max(1, samples);
  return { samples, codepoints, crossEntropy: mean,
    estimatedNllPerCodepoint: weightedLoss / Math.max(1, codepoints),
    perplexity: Math.exp(Math.min(20, mean)),
    accuracy: correct / Math.max(1, samples), unknownTargetRate: unknown / Math.max(1, samples),
    byLanguage: finalize(byLanguage), byVariant: finalize(byVariant) };
}

export function trainTinyCausalTransformer(trainingDocuments, options = {}) {
  invariant(Array.isArray(trainingDocuments) && trainingDocuments.length, "Se requieren documentos train.");
  invariant(trainingDocuments.every(doc => doc.split === "train"), "El Transformer solo admite la partición train.");
  const { tokenizer: suppliedTokenizer, ...overrides } = options;
  const config = { tokenizerMaxVocabulary: 512, tokenizerMaxMergeOperations: 128, dimension: 16,
    contextLength: 12, epochs: 3, learningRate: 0.025, maxSamples: 8000,
    perDocumentLimit: 64, perLocaleSampleLimit: 128, seed: 30120926, ...overrides };
  invariant(Number.isSafeInteger(config.dimension) && config.dimension >= 4 && config.dimension <= 64, "dimension fuera de rango.");
  invariant(Number.isSafeInteger(config.contextLength) && config.contextLength >= 2 && config.contextLength <= 16, "contextLength fuera de rango.");
  invariant(Number.isSafeInteger(config.epochs) && config.epochs >= 1 && config.epochs <= 10, "epochs fuera de rango.");
  invariant(Number.isFinite(config.learningRate) && config.learningRate > 0 && config.learningRate <= 0.1, "learningRate fuera de rango.");
  invariant(Number.isSafeInteger(config.tokenizerMaxVocabulary) && config.tokenizerMaxVocabulary >= 300 && config.tokenizerMaxVocabulary <= 8192,
    "tokenizerMaxVocabulary fuera de rango.");
  const tokenizerDocuments = selectBalancedTokenizerDocuments(trainingDocuments, { maxPerLanguage: 48 });
  const tokenizer = suppliedTokenizer ?? trainMultilingualSubwordTokenizer(tokenizerDocuments, {
    maxVocabulary: config.tokenizerMaxVocabulary,
    maxMergeOperations: config.tokenizerMaxMergeOperations,
    minPairFrequency: 2
  });
  invariant(tokenizer?.format === "data30-multilingual-character-bpe-byte-fallback" &&
    tokenizer.vocabulary?.length >= 300 && Array.isArray(tokenizer.merges),
    "Tokenizer subléxico suministrado inválido.");
  const vocabulary = tokenizer.vocabulary;
  const samples = makeSubwordSamples(trainingDocuments, tokenizer, config);
  invariant(samples.length >= 100, "No hay suficientes muestras subléxicas para el Transformer.");
  const random = randomFrom(config.seed), d = config.dimension, v = vocabulary.length;
  const model = { format: "data30-tiny-causal-transformer", version: "0.3.0-experimental",
    architecture: "single-layer-single-head-causal-self-attention-residual-positionwise-tanh-ffn-softmax-bpe-byte-fallback",
    tokenizer, vocabulary, vocabularySize: v, dimension: d, contextLength: config.contextLength,
    embeddings: matrix(v, d, random, 0.08), positions: matrix(config.contextLength, d, random, 0.02),
    wq: matrix(d, d, random, 0.06), wk: matrix(d, d, random, 0.06), wv: matrix(d, d, random, 0.06),
    wf1: matrix(d, d * 2, random, 0.05), wf2: matrix(d * 2, d, random, 0.05),
    wo: matrix(d, v, random, 0.04), config,
    training: { documents: trainingDocuments.length, samples: samples.length, lossByEpoch: [] } };
  for (let epoch = 0; epoch < config.epochs; epoch++) {
    const order = samples.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    let total = 0;
    for (const index of order) total += trainOne(model, samples[index], config.learningRate);
    model.training.lossByEpoch.push(total / samples.length);
  }
  model.training.languages = [...new Set(trainingDocuments.map(x => x.language))].sort();
  model.training.variants = [...new Set(trainingDocuments.map(x => x.variant))].sort();
  model.training.samplesByLocale = Object.fromEntries(samples.reduce((map, row) => map.set(row[2], (map.get(row[2]) ?? 0) + 1), new Map()));
  model.training.samplesByLocaleAndSource = Object.fromEntries(samples.reduce((map, row) => {
    const key = row[2] + "|" + row[3];
    return map.set(key, (map.get(key) ?? 0) + 1);
  }, new Map()));
  model.training.documentsByLocaleAndSource = Object.fromEntries([...new Set(samples.map(row => row[2] + "|" + row[3]))].map(key => [
    key, new Set(samples.filter(row => row[2] + "|" + row[3] === key).map(row => row[4])).size
  ]));
  model.training.samplingStrategy = "locale-source-document-round-robin-v3";
  model.training.sourceSamples = Object.fromEntries(samples.reduce((map, row) => map.set(row[3], (map.get(row[3]) ?? 0) + 1), new Map()));
  model.training.sourceDocuments = Object.fromEntries([...new Set(samples.map(row => row[3]))].map(source => [
    source, new Set(samples.filter(row => row[3] === source).map(row => row[4])).size
  ]));
  model.training.tokenizer = { format: tokenizer.format, vocabularySize: tokenizer.vocabulary.length,
    mergeOperations: tokenizer.merges.length, byteFallbackTokens: 256,
    trainingDocuments: tokenizer.training.documents, languages: tokenizer.training.observedLanguages,
    variants: tokenizer.training.observedVariants, sources: tokenizer.training.observedSources };
  return model;
}

export function evaluateTinyCausalTransformer(model, documents, options = {}) {
  invariant(model?.format === "data30-tiny-causal-transformer", "Checkpoint Transformer inválido.");
  return score(model, documents, options);
}
export function generateTinyCausalTransformerText(model, prompt, options = {}) {
  invariant(model?.format === "data30-tiny-causal-transformer" && typeof prompt === "string", "Modelo o prompt inválido.");
  const maxTokens = options.maxTokens ?? options.maxCharacters ?? 120;
  invariant(Number.isSafeInteger(maxTokens) && maxTokens >= 1 && maxTokens <= 1000, "maxTokens fuera de rango.");
  const generated = [];
  const promptIds = encodeMultilingualSubwordText(model.tokenizer, prompt, { addSpecialTokens: false });
  for (let step = 0; step < maxTokens; step++) {
    const sequence = [...promptIds, ...generated];
    const context = Array.from({ length: model.contextLength }, (_, i) => {
      const at = sequence.length - model.contextLength + i;
      return at < 0 ? BOS : sequence[at];
    });
    const p = forward(model, context);
    let best = EOS;
    for (let i = 3; i < p.length; i++) if (best === EOS || p[i] > p[best]) best = i;
    if (best === EOS) break;
    generated.push(best);
  }
  return decodeMultilingualSubwordTokens(model.tokenizer, [...promptIds, ...generated]);
}
export function serializeTinyCausalTransformer(model) {
  invariant(model?.format === "data30-tiny-causal-transformer", "Checkpoint Transformer inválido.");
  return JSON.stringify({ ...model, embeddings: Array.from(model.embeddings), positions: Array.from(model.positions),
    wq: Array.from(model.wq), wk: Array.from(model.wk), wv: Array.from(model.wv),
    wf1: Array.from(model.wf1), wf2: Array.from(model.wf2), wo: Array.from(model.wo) });
}
