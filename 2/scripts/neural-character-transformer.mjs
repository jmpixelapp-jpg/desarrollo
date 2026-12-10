const BOS = 0;
const UNK = 1;
const EOS = 2;

function invariant(condition, message) {
  if (!condition) throw new TypeError(message);
}
function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}
function clamp(value, limit = 2) { return Math.max(-limit, Math.min(limit, value)); }
function softmax(logits) {
  let max = -Infinity;
  for (const value of logits) if (value > max) max = value;
  const result = new Float64Array(logits.length);
  let total = 0;
  for (let index = 0; index < logits.length; index += 1) {
    result[index] = Math.exp(Math.max(-40, logits[index] - max));
    total += result[index];
  }
  for (let index = 0; index < result.length; index += 1) result[index] /= total;
  return result;
}
function initMatrix(rows, columns, random, scale) {
  const values = new Float64Array(rows * columns);
  for (let index = 0; index < values.length; index += 1) values[index] = (random() * 2 - 1) * scale;
  return values;
}
function dot(left, right) {
  let result = 0;
  for (let index = 0; index < left.length; index += 1) result += left[index] * right[index];
  return result;
}
function matVec(input, weights, rows, columns) {
  const output = new Float64Array(columns);
  for (let row = 0; row < rows; row += 1) {
    const value = input[row];
    const offset = row * columns;
    for (let column = 0; column < columns; column += 1) output[column] += value * weights[offset + column];
  }
  return output;
}

function forward(model, context) {
  invariant(Array.isArray(context) && context.length === model.contextLength, "contexto Transformer inválido.");
  const { modelDimension: dimension, feedForwardSize, vocabularySize } = model;
  const positions = model.contextLength;
  const xs = new Array(positions);
  for (let position = 0; position < positions; position += 1) {
    const token = context[position];
    invariant(Number.isSafeInteger(token) && token >= 0 && token < vocabularySize, "ID de contexto fuera de rango.");
    const vector = new Float64Array(dimension);
    const embeddingOffset = token * dimension;
    const positionOffset = position * dimension;
    for (let index = 0; index < dimension; index += 1) {
      vector[index] = model.embeddings[embeddingOffset + index] + model.positionEmbeddings[positionOffset + index];
    }
    xs[position] = vector;
  }

  const query = matVec(xs[positions - 1], model.queryWeights, dimension, dimension);
  const keys = xs.map(vector => matVec(vector, model.keyWeights, dimension, dimension));
  const values = xs.map(vector => matVec(vector, model.valueWeights, dimension, dimension));
  const scale = 1 / Math.sqrt(dimension);
  const scores = new Float64Array(positions);
  for (let position = 0; position < positions; position += 1) scores[position] = dot(query, keys[position]) * scale;
  const attentionWeights = softmax(scores);
  const attention = new Float64Array(dimension);
  for (let position = 0; position < positions; position += 1) {
    for (let index = 0; index < dimension; index += 1) attention[index] += attentionWeights[position] * values[position][index];
  }

  const residual = new Float64Array(dimension);
  for (let index = 0; index < dimension; index += 1) residual[index] = xs[positions - 1][index] + attention[index];
  const preActivation = matVec(residual, model.ffnInputWeights, dimension, feedForwardSize);
  const hidden = new Float64Array(feedForwardSize);
  for (let index = 0; index < feedForwardSize; index += 1) {
    preActivation[index] += model.ffnInputBias[index];
    hidden[index] = Math.max(0, preActivation[index]);
  }
  const feedForward = matVec(hidden, model.ffnOutputWeights, feedForwardSize, dimension);
  const finalState = new Float64Array(dimension);
  for (let index = 0; index < dimension; index += 1) {
    feedForward[index] += model.ffnOutputBias[index];
    finalState[index] = residual[index] + feedForward[index];
  }
  const logits = matVec(finalState, model.outputWeights, dimension, vocabularySize);
  for (let token = 0; token < vocabularySize; token += 1) logits[token] += model.outputBias[token];
  return {
    probabilities: softmax(logits),
    cache: { xs, query, keys, values, attentionWeights, residual, preActivation, hidden, finalState }
  };
}

function update(model, sample, learningRate) {
  const [context, target] = sample;
  const { probabilities, cache } = forward(model, context);
  invariant(Number.isSafeInteger(target) && target >= 0 && target < model.vocabularySize, "objetivo Transformer fuera de rango.");
  const { modelDimension: dimension, feedForwardSize, vocabularySize } = model;
  const error = Float64Array.from(probabilities);
  error[target] -= 1;
  const loss = -Math.log(Math.max(1e-12, probabilities[target]));

  // Output projection and its backward pass.
  const finalGradient = new Float64Array(dimension);
  for (let token = 0; token < vocabularySize; token += 1) {
    const gradient = clamp(error[token]);
    for (let index = 0; index < dimension; index += 1) {
      const weightIndex = index * vocabularySize + token;
      const weight = model.outputWeights[weightIndex];
      finalGradient[index] += weight * gradient;
      model.outputWeights[weightIndex] -= learningRate * cache.finalState[index] * gradient;
    }
    model.outputBias[token] -= learningRate * gradient;
  }

  // Residual feed-forward block.
  const residualGradient = Float64Array.from(finalGradient);
  const hiddenGradient = new Float64Array(feedForwardSize);
  for (let output = 0; output < dimension; output += 1) {
    const gradient = clamp(finalGradient[output]);
    model.ffnOutputBias[output] -= learningRate * gradient;
    for (let hidden = 0; hidden < feedForwardSize; hidden += 1) {
      const weightIndex = hidden * dimension + output;
      const weight = model.ffnOutputWeights[weightIndex];
      hiddenGradient[hidden] += weight * gradient;
      model.ffnOutputWeights[weightIndex] -= learningRate * cache.hidden[hidden] * gradient;
    }
  }
  for (let hidden = 0; hidden < feedForwardSize; hidden += 1) {
    const gradient = cache.preActivation[hidden] > 0 ? clamp(hiddenGradient[hidden]) : 0;
    model.ffnInputBias[hidden] -= learningRate * gradient;
    for (let input = 0; input < dimension; input += 1) {
      const weightIndex = input * feedForwardSize + hidden;
      const weight = model.ffnInputWeights[weightIndex];
      residualGradient[input] += weight * gradient;
      model.ffnInputWeights[weightIndex] -= learningRate * cache.residual[input] * gradient;
    }
  }

  // Single-head causal self-attention. The query is the last observed position,
  // so all keys/values are strictly in the available past context.
  const positions = model.contextLength;
  const scale = 1 / Math.sqrt(dimension);
  const alphaGradient = new Float64Array(positions);
  let weightedAlphaGradient = 0;
  for (let position = 0; position < positions; position += 1) {
    alphaGradient[position] = dot(residualGradient, cache.values[position]);
    weightedAlphaGradient += cache.attentionWeights[position] * alphaGradient[position];
  }
  const scoreGradient = new Float64Array(positions);
  const queryGradient = new Float64Array(dimension);
  const keyGradients = Array.from({ length: positions }, () => new Float64Array(dimension));
  const valueGradients = Array.from({ length: positions }, () => new Float64Array(dimension));
  for (let position = 0; position < positions; position += 1) {
    scoreGradient[position] = cache.attentionWeights[position] *
      (alphaGradient[position] - weightedAlphaGradient);
    const scaled = scoreGradient[position] * scale;
    for (let index = 0; index < dimension; index += 1) {
      queryGradient[index] += scaled * cache.keys[position][index];
      keyGradients[position][index] = scaled * cache.query[index];
      valueGradients[position][index] = cache.attentionWeights[position] * residualGradient[index];
    }
  }

  const inputGradients = Array.from({ length: positions }, () => new Float64Array(dimension));
  for (let index = 0; index < dimension; index += 1) inputGradients[positions - 1][index] += residualGradient[index];

  // Query projection gradient.
  for (let input = 0; input < dimension; input += 1) {
    for (let output = 0; output < dimension; output += 1) {
      const weightIndex = input * dimension + output;
      const weight = model.queryWeights[weightIndex];
      inputGradients[positions - 1][input] += weight * queryGradient[output];
      model.queryWeights[weightIndex] -= learningRate * cache.xs[positions - 1][input] * clamp(queryGradient[output]);
    }
  }

  // Compute all input gradients with the pre-update K/V weights before changing shared projections.
  for (let position = 0; position < positions; position += 1) {
    for (let input = 0; input < dimension; input += 1) {
      for (let output = 0; output < dimension; output += 1) {
        const weightIndex = input * dimension + output;
        inputGradients[position][input] +=
          model.keyWeights[weightIndex] * keyGradients[position][output] +
          model.valueWeights[weightIndex] * valueGradients[position][output];
      }
    }
  }
  for (let position = 0; position < positions; position += 1) {
    for (let input = 0; input < dimension; input += 1) {
      for (let output = 0; output < dimension; output += 1) {
        const weightIndex = input * dimension + output;
        model.keyWeights[weightIndex] -= learningRate * cache.xs[position][input] * clamp(keyGradients[position][output]);
        model.valueWeights[weightIndex] -= learningRate * cache.xs[position][input] * clamp(valueGradients[position][output]);
      }
    }
  }

  // Update token and positional embeddings after the complete backward pass.
  for (let position = 0; position < positions; position += 1) {
    const tokenOffset = context[position] * dimension;
    const positionOffset = position * dimension;
    for (let index = 0; index < dimension; index += 1) {
      const gradient = clamp(inputGradients[position][index]);
      model.embeddings[tokenOffset + index] -= learningRate * gradient;
      model.positionEmbeddings[positionOffset + index] -= learningRate * gradient;
    }
  }
  return loss;
}

function countSamplesBy(samples, index) {
  const counts = new Map();
  for (const sample of samples) {
    const key = typeof sample[index] === "string" && sample[index] ? sample[index] : "unspecified";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Object.fromEntries([...counts].sort((a, b) => a[0].localeCompare(b[0])));
}

function countSamplesByLocaleAndSource(samples) {
  const counts = new Map();
  for (const sample of samples) {
    const key = sample[2] + "|" + (typeof sample[3] === "string" && sample[3] ? sample[3] : "unspecified");
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Object.fromEntries([...counts].sort((a, b) => a[0].localeCompare(b[0])));
}

export function trainTinyCausalTransformer(vocabulary, trainingSamples, options = {}) {
  invariant(Array.isArray(vocabulary) && vocabulary.length >= 4, "vocabulario Transformer inválido.");
  invariant(Array.isArray(trainingSamples) && trainingSamples.length >= 100, "Se requieren al menos 100 muestras para el Transformer.");
  const config = {
    contextLength: options.contextLength ?? trainingSamples[0]?.[0]?.length ?? 8,
    modelDimension: options.modelDimension ?? 16,
    feedForwardSize: options.feedForwardSize ?? 32,
    epochs: options.epochs ?? 2,
    learningRate: options.learningRate ?? 0.004,
    seed: options.seed ?? 30120826
  };
  invariant(Number.isSafeInteger(config.contextLength) && config.contextLength >= 2 && config.contextLength <= 16,
    "contextLength Transformer fuera de rango.");
  invariant(Number.isSafeInteger(config.modelDimension) && config.modelDimension >= 8 && config.modelDimension <= 32,
    "modelDimension Transformer fuera de rango.");
  invariant(Number.isSafeInteger(config.feedForwardSize) && config.feedForwardSize >= 16 && config.feedForwardSize <= 64,
    "feedForwardSize Transformer fuera de rango.");
  invariant(Number.isSafeInteger(config.epochs) && config.epochs >= 1 && config.epochs <= 10,
    "epochs Transformer fuera de rango.");
  invariant(Number.isFinite(config.learningRate) && config.learningRate >= 0.0001 && config.learningRate <= 0.05,
    "learningRate Transformer fuera de rango.");
  for (const sample of trainingSamples) {
    invariant(Array.isArray(sample) && Array.isArray(sample[0]) && sample[0].length === config.contextLength &&
      Number.isSafeInteger(sample[1]) && sample[1] >= 0 && sample[1] < vocabulary.length,
      "muestra de entrenamiento Transformer inválida.");
  }

  const random = makeRandom(config.seed);
  const dimension = config.modelDimension;
  const feedForwardSize = config.feedForwardSize;
  const vocabularySize = vocabulary.length;
  const model = {
    format: "data30-tiny-causal-character-transformer",
    version: "0.1.0-experimental",
    architecture: "one-layer-single-head-causal-self-attention-learned-position-residual-feed-forward",
    contextLength: config.contextLength,
    modelDimension: dimension,
    feedForwardSize,
    vocabulary,
    vocabularySize,
    embeddings: initMatrix(vocabularySize, dimension, random, 0.06),
    positionEmbeddings: initMatrix(config.contextLength, dimension, random, 0.02),
    queryWeights: initMatrix(dimension, dimension, random, 1 / Math.sqrt(dimension)),
    keyWeights: initMatrix(dimension, dimension, random, 1 / Math.sqrt(dimension)),
    valueWeights: initMatrix(dimension, dimension, random, 1 / Math.sqrt(dimension)),
    ffnInputWeights: initMatrix(dimension, feedForwardSize, random, 1 / Math.sqrt(dimension)),
    ffnInputBias: new Float64Array(feedForwardSize),
    ffnOutputWeights: initMatrix(feedForwardSize, dimension, random, 1 / Math.sqrt(feedForwardSize)),
    ffnOutputBias: new Float64Array(dimension),
    outputWeights: initMatrix(dimension, vocabularySize, random, 1 / Math.sqrt(dimension)),
    outputBias: new Float64Array(vocabularySize),
    config,
    training: {
      samples: trainingSamples.length,
      samplesByLocale: countSamplesBy(trainingSamples, 2),
      samplesBySource: countSamplesBy(trainingSamples, 3),
      samplesByLocaleAndSource: countSamplesByLocaleAndSource(trainingSamples),
      epochs: config.epochs,
      lossByEpoch: []
    }
  };
  model.parameterCount = [
    model.embeddings, model.positionEmbeddings, model.queryWeights, model.keyWeights,
    model.valueWeights, model.ffnInputWeights, model.ffnInputBias, model.ffnOutputWeights,
    model.ffnOutputBias, model.outputWeights, model.outputBias
  ].reduce((sum, values) => sum + values.length, 0);

  for (let epoch = 0; epoch < config.epochs; epoch += 1) {
    const order = trainingSamples.map((_, index) => index);
    for (let index = order.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(random() * (index + 1));
      [order[index], order[swap]] = [order[swap], order[index]];
    }
    let loss = 0;
    for (const index of order) loss += update(model, trainingSamples[index], config.learningRate);
    model.training.lossByEpoch.push(loss / trainingSamples.length);
  }
  return model;
}

export function evaluateTinyCausalTransformer(model, samples) {
  invariant(model?.format === "data30-tiny-causal-character-transformer" &&
    Array.isArray(samples), "modelo o muestras Transformer inválidos.");
  let loss = 0, correct = 0, unknownTargets = 0;
  for (const [context, target] of samples) {
    const probabilities = forward(model, context).probabilities;
    let best = 0;
    for (let index = 1; index < probabilities.length; index += 1) {
      if (probabilities[index] > probabilities[best]) best = index;
    }
    if (best === target) correct += 1;
    if (target === UNK) unknownTargets += 1;
    loss -= Math.log(Math.max(1e-12, probabilities[target]));
  }
  const crossEntropy = samples.length ? loss / samples.length : 0;
  return {
    samples: samples.length,
    crossEntropy,
    perplexity: Math.exp(Math.min(20, crossEntropy)),
    nextCharacterAccuracy: samples.length ? correct / samples.length : 0,
    unknownTargets
  };
}

export function generateTinyCausalTransformerText(model, prefix, options = {}) {
  invariant(model?.format === "data30-tiny-causal-character-transformer" && typeof prefix === "string",
    "modelo o prefijo Transformer inválidos.");
  const maxCharacters = options.maxCharacters ?? 48;
  const temperature = options.temperature ?? 0.85;
  invariant(Number.isSafeInteger(maxCharacters) && maxCharacters >= 1 && maxCharacters <= 512,
    "maxCharacters Transformer fuera de rango.");
  invariant(Number.isFinite(temperature) && temperature > 0 && temperature <= 2,
    "temperature Transformer fuera de rango.");
  const random = makeRandom(options.seed ?? 30120826);
  const ids = new Map(model.vocabulary.map((token, index) => [token, index]));
  const context = Array.from(prefix.normalize("NFC"), character => ids.get(character) ?? UNK);
  let output = prefix.normalize("NFC");
  for (let step = 0; step < maxCharacters; step += 1) {
    const recent = context.slice(-model.contextLength);
    while (recent.length < model.contextLength) recent.unshift(BOS);
    const probabilities = forward(model, recent).probabilities;
    const weights = new Float64Array(probabilities.length);
    let total = 0;
    for (let index = 0; index < probabilities.length; index += 1) {
      if (index === BOS || index === EOS) continue;
      weights[index] = Math.pow(Math.max(1e-12, probabilities[index]), 1 / temperature);
      total += weights[index];
    }
    if (total <= 0) break;
    let draw = random() * total;
    let next = UNK;
    for (let index = 0; index < weights.length; index += 1) {
      draw -= weights[index];
      if (draw <= 0 && weights[index] > 0) { next = index; break; }
    }
    const token = model.vocabulary[next];
    output += token === "<UNK>" ? "�" : token;
    context.push(next);
  }
  return output;
}
