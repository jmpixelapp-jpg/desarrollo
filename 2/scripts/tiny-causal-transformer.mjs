import {
  buildNeuralCharacterVocabulary,
  makeNeuralCharacterSamples
} from "./neural-character-language-model.mjs";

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
  // Residual connection from the final context state.
  for (let k = 0; k < d; k++) hidden[k] += x[length - 1][k];
  const logits = new Float64Array(v);
  for (let token = 0; token < v; token++) for (let k = 0; k < d; k++) {
    logits[token] += hidden[k] * model.wo[k * v + token];
  }
  const probabilities = softmax(logits);
  return retain ? { x, q, keys, values, attention, hidden, probabilities } : probabilities;
}
function trainOne(model, sample, rate) {
  const [context, target] = sample;
  const cache = forward(model, context, true);
  const { x, q, keys, values, attention, hidden, probabilities } = cache;
  const d = model.dimension, length = model.contextLength, v = model.vocabularySize;
  const dHidden = new Float64Array(d), dAttention = new Float64Array(length);
  const dValues = Array.from({ length }, () => new Float64Array(d));
  const dKeys = Array.from({ length }, () => new Float64Array(d));
  const dQuery = new Float64Array(d);
  let loss = -Math.log(Math.max(1e-12, probabilities[target]));
  for (let token = 0; token < v; token++) {
    const grad = probabilities[token] - (token === target ? 1 : 0);
    for (let k = 0; k < d; k++) {
      dHidden[k] += model.wo[k * v + token] * grad;
      model.wo[k * v + token] -= rate * hidden[k] * grad;
    }
  }
  // Residual path.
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
function score(model, documents, options = {}) {
  invariant(Array.isArray(documents) && documents.length, "Se requieren documentos de evaluación.");
  const ids = new Map(model.vocabulary.map((token, i) => [token, i]));
  let samples = 0, loss = 0, correct = 0, unknown = 0;
  const byLanguage = {}, byVariant = {};
  for (const doc of documents) {
    invariant(typeof doc.text === "string" && doc.language && doc.variant, "Documento de evaluación incompleto.");
    const chars = Array.from(doc.text.normalize("NFC"));
    const rows = [];
    for (let i = 0; i < chars.length; i++) {
      const context = Array.from({ length: model.contextLength }, (_, j) => {
        const at = i - model.contextLength + j;
        return at < 0 ? BOS : (ids.get(chars[at]) ?? UNK);
      });
      rows.push([context, ids.get(chars[i]) ?? UNK]);
    }
    const limit = Math.min(rows.length, options.perDocumentLimit ?? 96);
    const step = Math.max(1, Math.floor(rows.length / Math.max(1, limit)));
    for (let i = 0; i < rows.length && samples < (options.maxSamples ?? 100000); i += step) {
      const [context, target] = rows[i], p = forward(model, context);
      const l = -Math.log(Math.max(1e-12, p[target]));
      loss += l; correct += p.indexOf(Math.max(...p)) === target ? 1 : 0;
      unknown += target === UNK ? 1 : 0; samples++;
      for (const [bucket, key] of [[byLanguage, doc.language], [byVariant, doc.variant]]) {
        if (!bucket[key]) bucket[key] = { samples: 0, loss: 0, correct: 0 };
        bucket[key].samples++; bucket[key].loss += l; bucket[key].correct += p.indexOf(Math.max(...p)) === target ? 1 : 0;
      }
    }
  }
  const finalize = bucket => Object.fromEntries(Object.entries(bucket).map(([key, row]) => [key, {
    samples: row.samples, crossEntropy: row.loss / row.samples,
    perplexity: Math.exp(Math.min(20, row.loss / row.samples)),
    accuracy: row.correct / row.samples
  }]));
  return { samples, crossEntropy: loss / Math.max(1, samples), perplexity: Math.exp(Math.min(20, loss / Math.max(1, samples))),
    accuracy: correct / Math.max(1, samples), unknownTargetRate: unknown / Math.max(1, samples),
    byLanguage: finalize(byLanguage), byVariant: finalize(byVariant) };
}

export function trainTinyCausalTransformer(trainingDocuments, options = {}) {
  invariant(Array.isArray(trainingDocuments) && trainingDocuments.length, "Se requieren documentos train.");
  invariant(trainingDocuments.every(doc => doc.split === "train"), "El Transformer solo admite la partición train.");
  const config = { maxVocabulary: 512, dimension: 16, contextLength: 12, epochs: 3,
    learningRate: 0.025, maxSamples: 8000, perDocumentLimit: 64, perLocaleSampleLimit: 128, seed: 30120926, ...options };
  invariant(Number.isSafeInteger(config.dimension) && config.dimension >= 4 && config.dimension <= 64, "dimension fuera de rango.");
  invariant(Number.isSafeInteger(config.contextLength) && config.contextLength >= 2 && config.contextLength <= 16, "contextLength fuera de rango.");
  invariant(Number.isSafeInteger(config.epochs) && config.epochs >= 1 && config.epochs <= 10, "epochs fuera de rango.");
  invariant(Number.isFinite(config.learningRate) && config.learningRate > 0 && config.learningRate <= 0.1, "learningRate fuera de rango.");
  const vocabulary = buildNeuralCharacterVocabulary(trainingDocuments, config.maxVocabulary);
  const samples = makeNeuralCharacterSamples(trainingDocuments, vocabulary, config);
  invariant(samples.length >= 100, "No hay suficientes muestras para el Transformer.");
  const random = randomFrom(config.seed), d = config.dimension, v = vocabulary.length;
  const model = { format: "data30-tiny-causal-transformer", version: "0.1.0-experimental",
    architecture: "single-layer-single-head-causal-self-attention-residual-softmax",
    vocabulary, vocabularySize: v, dimension: d, contextLength: config.contextLength,
    embeddings: matrix(v, d, random, 0.08), positions: matrix(config.contextLength, d, random, 0.02),
    wq: matrix(d, d, random, 0.06), wk: matrix(d, d, random, 0.06), wv: matrix(d, d, random, 0.06),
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
  model.training.samplingStrategy = "shared-locale-and-source-round-robin-v2";
  return model;
}

export function evaluateTinyCausalTransformer(model, documents, options = {}) {
  invariant(model?.format === "data30-tiny-causal-transformer", "Checkpoint Transformer inválido.");
  return score(model, documents, options);
}
export function generateTinyCausalTransformerText(model, prompt, options = {}) {
  invariant(model?.format === "data30-tiny-causal-transformer" && typeof prompt === "string", "Modelo o prompt inválido.");
  const maxCharacters = options.maxCharacters ?? 120;
  invariant(Number.isSafeInteger(maxCharacters) && maxCharacters >= 1 && maxCharacters <= 1000, "maxCharacters fuera de rango.");
  const ids = new Map(model.vocabulary.map((token, i) => [token, i]));
  const chars = Array.from(prompt.normalize("NFC")), generated = [];
  for (let step = 0; step < maxCharacters; step++) {
    const context = Array.from({ length: model.contextLength }, (_, i) => {
      const at = chars.length - model.contextLength + i;
      return at < 0 ? BOS : (ids.get(chars[at]) ?? UNK);
    });
    const p = forward(model, context);
    let best = EOS;
    for (let i = 3; i < p.length; i++) if (best === EOS || p[i] > p[best]) best = i;
    if (best === EOS) break;
    const char = model.vocabulary[best];
    chars.push(char); generated.push(char);
  }
  return prompt + generated.join("");
}
export function serializeTinyCausalTransformer(model) {
  invariant(model?.format === "data30-tiny-causal-transformer", "Checkpoint Transformer inválido.");
  return JSON.stringify({ ...model, embeddings: Array.from(model.embeddings), positions: Array.from(model.positions),
    wq: Array.from(model.wq), wk: Array.from(model.wk), wv: Array.from(model.wv), wo: Array.from(model.wo) });
}
