/**
 * Small trainable recurrent neural language model over caller-supplied token IDs.
 * A vanilla tanh RNN with BPTT; not a Transformer and not proof of reasoning.
 */
export const NEURAL_RNN_MODEL_VERSION = "0.1.0" as const;
export const NEURAL_RNN_MODEL_KIND = "vanilla-rnn-next-token" as const;
const BOS = "<bos>";
const EOS = "<eos>";
const UNK = "<unk>";
const MAX_DOCUMENTS = 10_000;
const MAX_SEQUENCE_TOKENS = 512;
const MAX_VOCABULARY = 1024;
const GRADIENT_CLIP_NORM = 1;

export interface NeuralTokenSequenceDocument {
  readonly documentId: string;
  readonly tokenIds: readonly number[];
}

export interface NeuralRnnTrainingRequest {
  readonly corpusId: string;
  readonly corpusVersion: string;
  readonly vocabulary: readonly string[];
  readonly trainingSequences: readonly NeuralTokenSequenceDocument[];
  readonly evaluationSequences: readonly NeuralTokenSequenceDocument[];
  readonly embeddingSize?: number;
  readonly hiddenSize?: number;
  readonly epochs?: number;
  readonly learningRate?: number;
  readonly seed?: number;
}

export interface NeuralRnnMetric {
  readonly epoch: number;
  readonly trainingLoss: number;
  readonly evaluationLoss: number | null;
  readonly trainingTokens: number;
  readonly evaluationTokens: number;
}

export interface NeuralRecurrentLanguageModel {
  readonly kind: typeof NEURAL_RNN_MODEL_KIND;
  readonly version: typeof NEURAL_RNN_MODEL_VERSION;
  readonly corpusId: string;
  readonly corpusVersion: string;
  readonly vocabulary: readonly string[];
  readonly embeddingSize: number;
  readonly hiddenSize: number;
  readonly embeddings: readonly number[];
  readonly inputWeights: readonly number[];
  readonly recurrentWeights: readonly number[];
  readonly hiddenBias: readonly number[];
  readonly outputWeights: readonly number[];
  readonly outputBias: readonly number[];
  readonly trainingDocumentIds: readonly string[];
  readonly evaluationDocumentIds: readonly string[];
  readonly metrics: readonly NeuralRnnMetric[];
  readonly trainingCompleted: true;
}

export interface NeuralTokenProbability {
  readonly token: string;
  readonly tokenId: number;
  readonly probability: number;
}

function requiredString(value: unknown, label: string, maximum = 256): string {
  if (typeof value !== "string" || !value.trim() || value.length > maximum) {
    throw new TypeError(label + " debe ser una cadena no vacía.");
  }
  return value;
}

function makeRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x1_0000_0000;
  };
}

function softmax(logits: readonly number[]): number[] {
  let maximum = -Infinity;
  for (const value of logits) if (value > maximum) maximum = value;
  const probabilities = logits.map(value => Math.exp(value - maximum));
  const total = probabilities.reduce((sum, value) => sum + value, 0);
  return probabilities.map(value => value / total);
}

function validateVocabulary(value: unknown): readonly string[] {
  if (!Array.isArray(value) || value.length < 4 || value.length > MAX_VOCABULARY ||
      value[0] !== BOS || value[1] !== EOS || value[2] !== UNK) {
    throw new TypeError("El vocabulario debe comenzar exactamente con <bos>, <eos>, <unk> y estar dentro del límite.");
  }
  const seen = new Set<string>();
  for (const token of value) {
    if (typeof token !== "string" || !token || token.length > 4096 || seen.has(token)) {
      throw new TypeError("El vocabulario contiene tokens inválidos o duplicados.");
    }
    seen.add(token);
  }
  return value;
}

function readSequences(
  value: unknown,
  label: string,
  vocabularySize: number,
  allowEmpty: boolean
): readonly NeuralTokenSequenceDocument[] {
  if (!Array.isArray(value) || (!allowEmpty && value.length < 1) || value.length > MAX_DOCUMENTS) {
    throw new RangeError(label + " debe contener entre " + (allowEmpty ? 0 : 1) + " y " + MAX_DOCUMENTS + " documentos.");
  }
  const ids = new Set<string>();
  const result: NeuralTokenSequenceDocument[] = [];
  for (const raw of value) {
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw new TypeError(label + " contiene un registro inválido.");
    const item = raw as Record<string, unknown>;
    const documentId = requiredString(item.documentId, "documentId");
    if (ids.has(documentId)) throw new Error("documentId duplicado en " + label + ".");
    ids.add(documentId);
    if (!Array.isArray(item.tokenIds) || item.tokenIds.length < 1 || item.tokenIds.length > MAX_SEQUENCE_TOKENS) {
      throw new RangeError("Cada secuencia debe contener entre 1 y " + MAX_SEQUENCE_TOKENS + " tokens.");
    }
    const tokenIds = item.tokenIds.map((token: unknown) => {
      if (!Number.isSafeInteger(token) || (token as number) < 2 || (token as number) >= vocabularySize) {
        throw new RangeError("Token ID fuera del vocabulario o reservado.");
      }
      return token as number;
    });
    result.push(Object.freeze({ documentId, tokenIds: Object.freeze(tokenIds) }));
  }
  return Object.freeze(result);
}

interface ForwardStep {
  readonly inputToken: number;
  readonly previousHidden: readonly number[];
  readonly hidden: readonly number[];
  readonly probabilities: readonly number[];
  readonly target: number;
}

function forwardDocument(
  tokenIds: readonly number[],
  embeddings: readonly number[],
  inputWeights: readonly number[],
  recurrentWeights: readonly number[],
  hiddenBias: readonly number[],
  outputWeights: readonly number[],
  outputBias: readonly number[],
  embeddingSize: number,
  hiddenSize: number,
  vocabularySize: number,
  keepCache: boolean
): { loss: number; tokens: number; cache: readonly ForwardStep[]; finalHidden: readonly number[] } {
  let previousHidden = new Array<number>(hiddenSize).fill(0);
  const cache: ForwardStep[] = [];
  let loss = 0;
  const inputs = [0, ...tokenIds];
  const targets = [...tokenIds, 1];
  for (let step = 0; step < inputs.length; step += 1) {
    const inputToken = inputs[step]!;
    const target = targets[step]!;
    const embeddingOffset = inputToken * embeddingSize;
    const hidden = new Array<number>(hiddenSize);
    for (let h = 0; h < hiddenSize; h += 1) {
      let activation = hiddenBias[h]!;
      for (let e = 0; e < embeddingSize; e += 1) {
        activation += embeddings[embeddingOffset + e]! * inputWeights[e * hiddenSize + h]!;
      }
      for (let previous = 0; previous < hiddenSize; previous += 1) {
        activation += previousHidden[previous]! * recurrentWeights[previous * hiddenSize + h]!;
      }
      hidden[h] = Math.tanh(activation);
    }
    const logits = new Array<number>(vocabularySize);
    for (let token = 0; token < vocabularySize; token += 1) {
      let score = outputBias[token]!;
      for (let h = 0; h < hiddenSize; h += 1) {
        score += hidden[h]! * outputWeights[h * vocabularySize + token]!;
      }
      logits[token] = score;
    }
    const probabilities = softmax(logits);
    loss -= Math.log(Math.max(probabilities[target]!, 1e-12));
    if (keepCache) {
      cache.push(Object.freeze({
        inputToken,
        previousHidden: Object.freeze(previousHidden),
        hidden: Object.freeze(hidden),
        probabilities: Object.freeze(probabilities),
        target
      }));
    }
    previousHidden = hidden;
  }
  return { loss, tokens: targets.length, cache: Object.freeze(cache), finalHidden: Object.freeze(previousHidden) };
}

function evaluateLoss(
  documents: readonly NeuralTokenSequenceDocument[],
  parameters: {
    embeddings: readonly number[]; inputWeights: readonly number[]; recurrentWeights: readonly number[];
    hiddenBias: readonly number[]; outputWeights: readonly number[]; outputBias: readonly number[];
  },
  embeddingSize: number, hiddenSize: number, vocabularySize: number
): { loss: number; tokens: number } {
  let loss = 0;
  let tokens = 0;
  for (const document of documents) {
    const result = forwardDocument(document.tokenIds, parameters.embeddings, parameters.inputWeights,
      parameters.recurrentWeights, parameters.hiddenBias, parameters.outputWeights, parameters.outputBias,
      embeddingSize, hiddenSize, vocabularySize, false);
    loss += result.loss;
    tokens += result.tokens;
  }
  return { loss: tokens ? loss / tokens : 0, tokens };
}

function applyDocumentGradient(
  document: NeuralTokenSequenceDocument,
  parameters: {
    embeddings: number[]; inputWeights: number[]; recurrentWeights: number[];
    hiddenBias: number[]; outputWeights: number[]; outputBias: number[];
  },
  embeddingSize: number, hiddenSize: number, vocabularySize: number, learningRate: number
): { loss: number; tokens: number } {
  const forward = forwardDocument(document.tokenIds, parameters.embeddings, parameters.inputWeights,
    parameters.recurrentWeights, parameters.hiddenBias, parameters.outputWeights, parameters.outputBias,
    embeddingSize, hiddenSize, vocabularySize, true);
  const gradients = {
    embeddings: new Array<number>(parameters.embeddings.length).fill(0),
    inputWeights: new Array<number>(parameters.inputWeights.length).fill(0),
    recurrentWeights: new Array<number>(parameters.recurrentWeights.length).fill(0),
    hiddenBias: new Array<number>(parameters.hiddenBias.length).fill(0),
    outputWeights: new Array<number>(parameters.outputWeights.length).fill(0),
    outputBias: new Array<number>(parameters.outputBias.length).fill(0)
  };
  let hiddenGradientNext = new Array<number>(hiddenSize).fill(0);
  for (let step = forward.cache.length - 1; step >= 0; step -= 1) {
    const item = forward.cache[step]!;
    const outputGradient = [...item.probabilities];
    outputGradient[item.target] = outputGradient[item.target]! - 1;
    const hiddenGradient = [...hiddenGradientNext];
    for (let token = 0; token < vocabularySize; token += 1) {
      const error = outputGradient[token]!;
      gradients.outputBias[token] = gradients.outputBias[token]! + error;
      for (let h = 0; h < hiddenSize; h += 1) {
        gradients.outputWeights[h * vocabularySize + token] =
          gradients.outputWeights[h * vocabularySize + token]! + item.hidden[h]! * error;
        hiddenGradient[h] = hiddenGradient[h]! + parameters.outputWeights[h * vocabularySize + token]! * error;
      }
    }
    const previousGradient = new Array<number>(hiddenSize).fill(0);
    const embeddingOffset = item.inputToken * embeddingSize;
    for (let h = 0; h < hiddenSize; h += 1) {
      const derivative = hiddenGradient[h]! * (1 - item.hidden[h]! * item.hidden[h]!);
      gradients.hiddenBias[h] = gradients.hiddenBias[h]! + derivative;
      for (let e = 0; e < embeddingSize; e += 1) {
        gradients.inputWeights[e * hiddenSize + h] =
          gradients.inputWeights[e * hiddenSize + h]! + parameters.embeddings[embeddingOffset + e]! * derivative;
        gradients.embeddings[embeddingOffset + e] =
          gradients.embeddings[embeddingOffset + e]! + parameters.inputWeights[e * hiddenSize + h]! * derivative;
      }
      for (let previous = 0; previous < hiddenSize; previous += 1) {
        gradients.recurrentWeights[previous * hiddenSize + h] =
          gradients.recurrentWeights[previous * hiddenSize + h]! + item.previousHidden[previous]! * derivative;
        previousGradient[previous] =
          previousGradient[previous]! + parameters.recurrentWeights[previous * hiddenSize + h]! * derivative;
      }
    }
    hiddenGradientNext = previousGradient;
  }

  let normSquared = 0;
  for (const group of Object.values(gradients)) for (const value of group) normSquared += value * value;
  const norm = Math.sqrt(normSquared);
  const scale = norm > GRADIENT_CLIP_NORM ? GRADIENT_CLIP_NORM / norm : 1;
  const divisor = Math.max(1, forward.tokens);
  for (const key of Object.keys(gradients) as Array<keyof typeof gradients>) {
    const weights = parameters[key];
    const gradient = gradients[key];
    for (let i = 0; i < weights.length; i += 1) {
      weights[i] = weights[i]! - learningRate * scale * gradient[i]! / divisor;
    }
  }
  return { loss: forward.loss, tokens: forward.tokens };
}

/** Train a vanilla recurrent next-token model with full BPTT per bounded document. */
export function trainNeuralRecurrentLanguageModel(
  input: NeuralRnnTrainingRequest
): NeuralRecurrentLanguageModel {
  if (!input || typeof input !== "object") throw new TypeError("request RNN inválida.");
  const corpusId = requiredString(input.corpusId, "corpusId");
  const corpusVersion = requiredString(input.corpusVersion, "corpusVersion", 64);
  const vocabulary = validateVocabulary(input.vocabulary);
  const vocabularySize = vocabulary.length;
  const trainingSequences = readSequences(input.trainingSequences, "trainingSequences", vocabularySize, false);
  const evaluationSequences = readSequences(input.evaluationSequences ?? [], "evaluationSequences", vocabularySize, true);
  const trainingIds = new Set(trainingSequences.map(item => item.documentId));
  if (evaluationSequences.some(item => trainingIds.has(item.documentId))) {
    throw new Error("Un documento RNN no puede aparecer en train y evaluación.");
  }
  const embeddingSize = input.embeddingSize ?? 16;
  const hiddenSize = input.hiddenSize ?? 16;
  const epochs = input.epochs ?? 4;
  const learningRate = input.learningRate ?? 0.04;
  const seed = input.seed ?? 20261207;
  if (!Number.isSafeInteger(embeddingSize) || embeddingSize < 2 || embeddingSize > 64 ||
      !Number.isSafeInteger(hiddenSize) || hiddenSize < 2 || hiddenSize > 64) {
    throw new RangeError("embeddingSize y hiddenSize deben estar entre 2 y 64.");
  }
  if (!Number.isSafeInteger(epochs) || epochs < 1 || epochs > 100) {
    throw new RangeError("epochs debe estar entre 1 y 100.");
  }
  if (typeof learningRate !== "number" || !Number.isFinite(learningRate) || learningRate <= 0 || learningRate > 0.5) {
    throw new RangeError("learningRate debe estar en (0, 0.5].");
  }
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffff_ffff) {
    throw new RangeError("seed debe ser un entero uint32.");
  }

  const random = makeRandom(seed);
  const embeddings = Array.from({ length: vocabularySize * embeddingSize }, () => (random() - 0.5) * 0.15);
  const inputWeights = Array.from({ length: embeddingSize * hiddenSize }, () => (random() - 0.5) * 0.15);
  const recurrentWeights = Array.from({ length: hiddenSize * hiddenSize }, () => (random() - 0.5) * 0.15);
  const hiddenBias = new Array<number>(hiddenSize).fill(0);
  const outputWeights = Array.from({ length: hiddenSize * vocabularySize }, () => (random() - 0.5) * 0.15);
  const outputBias = new Array<number>(vocabularySize).fill(0);
  const metrics: NeuralRnnMetric[] = [];

  for (let epoch = 1; epoch <= epochs; epoch += 1) {
    let totalLoss = 0;
    let totalTokens = 0;
    for (const document of trainingSequences) {
      const result = applyDocumentGradient(document, {
        embeddings, inputWeights, recurrentWeights, hiddenBias, outputWeights, outputBias
      }, embeddingSize, hiddenSize, vocabularySize, learningRate);
      totalLoss += result.loss;
      totalTokens += result.tokens;
    }
    const evaluation = evaluateLoss(evaluationSequences, {
      embeddings, inputWeights, recurrentWeights, hiddenBias, outputWeights, outputBias
    }, embeddingSize, hiddenSize, vocabularySize);
    metrics.push(Object.freeze({
      epoch,
      trainingLoss: totalLoss / Math.max(1, totalTokens),
      evaluationLoss: evaluation.tokens ? evaluation.loss : null,
      trainingTokens: totalTokens,
      evaluationTokens: evaluation.tokens
    }));
  }

  return Object.freeze({
    kind: NEURAL_RNN_MODEL_KIND,
    version: NEURAL_RNN_MODEL_VERSION,
    corpusId,
    corpusVersion,
    vocabulary: Object.freeze([...vocabulary]),
    embeddingSize,
    hiddenSize,
    embeddings: Object.freeze(embeddings),
    inputWeights: Object.freeze(inputWeights),
    recurrentWeights: Object.freeze(recurrentWeights),
    hiddenBias: Object.freeze(hiddenBias),
    outputWeights: Object.freeze(outputWeights),
    outputBias: Object.freeze(outputBias),
    trainingDocumentIds: Object.freeze(trainingSequences.map(item => item.documentId)),
    evaluationDocumentIds: Object.freeze(evaluationSequences.map(item => item.documentId)),
    metrics: Object.freeze(metrics),
    trainingCompleted: true
  });
}

function runPrefix(
  model: NeuralRecurrentLanguageModel,
  prefixTokenIds: readonly number[]
): { hidden: number[]; probabilities: number[] } {
  const vocabularySize = model.vocabulary.length;
  let hidden = new Array<number>(model.hiddenSize).fill(0);
  const inputs = [0, ...prefixTokenIds];
  for (let step = 0; step < inputs.length; step += 1) {
    const tokenId = inputs[step]!;
    if (!Number.isSafeInteger(tokenId) || (step === 0 ? tokenId !== 0 : tokenId < 2) || tokenId >= vocabularySize) {
      throw new RangeError("Prompt contiene un token ID inválido o reservado.");
    }
    const embeddingOffset = tokenId * model.embeddingSize;
    const nextHidden = new Array<number>(model.hiddenSize);
    for (let h = 0; h < model.hiddenSize; h += 1) {
      let activation = model.hiddenBias[h]!;
      for (let e = 0; e < model.embeddingSize; e += 1) {
        activation += model.embeddings[embeddingOffset + e]! * model.inputWeights[e * model.hiddenSize + h]!;
      }
      for (let previous = 0; previous < model.hiddenSize; previous += 1) {
        activation += hidden[previous]! * model.recurrentWeights[previous * model.hiddenSize + h]!;
      }
      nextHidden[h] = Math.tanh(activation);
    }
    hidden = nextHidden;
  }
  const logits = new Array<number>(vocabularySize);
  for (let token = 0; token < vocabularySize; token += 1) {
    let score = model.outputBias[token]!;
    for (let h = 0; h < model.hiddenSize; h += 1) {
      score += hidden[h]! * model.outputWeights[h * vocabularySize + token]!;
    }
    logits[token] = score;
  }
  return { hidden, probabilities: softmax(logits) };
}

export function predictNextNeuralTokens(
  model: NeuralRecurrentLanguageModel,
  prefixTokenIds: readonly number[],
  limit = 5
): readonly NeuralTokenProbability[] {
  if (!model || model.kind !== NEURAL_RNN_MODEL_KIND || model.version !== NEURAL_RNN_MODEL_VERSION) {
    throw new TypeError("Modelo RNN incompatible.");
  }
  if (!Array.isArray(prefixTokenIds) || prefixTokenIds.length > MAX_SEQUENCE_TOKENS ||
      !Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw new RangeError("Prompt o límite RNN fuera del presupuesto.");
  }
  const result = runPrefix(model, prefixTokenIds);
  const candidates = result.probabilities.map((probability, tokenId) => ({
    token: model.vocabulary[tokenId]!, tokenId, probability
  })).filter(item => item.token !== BOS);
  const total = candidates.reduce((sum, item) => sum + item.probability, 0);
  return Object.freeze(candidates
    .map(item => Object.freeze({ ...item, probability: item.probability / total }))
    .sort((a, b) => b.probability - a.probability || (a.token < b.token ? -1 : a.token > b.token ? 1 : 0))
    .slice(0, limit));
}

/** Greedy autoregressive generation; EOS terminates the sequence. */
export function generateNeuralTokenIds(
  model: NeuralRecurrentLanguageModel,
  promptTokenIds: readonly number[],
  maxNewTokens = 32
): readonly number[] {
  if (!Number.isSafeInteger(maxNewTokens) || maxNewTokens < 0 || maxNewTokens > 256) {
    throw new RangeError("maxNewTokens debe estar entre 0 y 256.");
  }
  const output = [...promptTokenIds];
  for (let step = 0; step < maxNewTokens; step += 1) {
    const next = predictNextNeuralTokens(model, output.slice(-MAX_SEQUENCE_TOKENS), 1)[0];
    if (!next || next.tokenId === 1) break;
    output.push(next.tokenId);
  }
  return Object.freeze(output);
}
