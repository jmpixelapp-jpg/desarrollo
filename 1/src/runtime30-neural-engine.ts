/**
 * RUNTIME-30 — baseline neuronal propio de predicción de siguiente grafema.
 * Arquitectura: embedding -> proyección tanh -> softmax de siguiente carácter.
 * No es un LLM ni un parser. No escribe archivos ni conserva textos fuente.
 */
import type {
  Runtime30EngineRequest,
  Runtime30EngineResponse,
  Runtime30NeuralEngine as Runtime30NeuralEngineContract,
} from "./language-engine-contracts.js";

export const RUNTIME30_NEURAL_SCHEMA = "runtime30-char-context-v1";
export const RUNTIME30_NEURAL_VERSION = "0.1.0";

export interface Runtime30TrainingDocument {
  readonly sourceId: string;
  readonly languageTag: string;
  readonly text: string;
}
export interface Runtime30NeuralTrainingOptions {
  readonly authorizedSourceIds: ReadonlySet<string>;
  readonly manifestSha256: string;
  readonly seed?: number;
  readonly embeddingSize?: number;
  readonly epochs?: number;
  readonly learningRate?: number;
  readonly maxVocabulary?: number;
}
export interface Runtime30NeuralCheckpoint {
  readonly schema: typeof RUNTIME30_NEURAL_SCHEMA;
  readonly modelId: string;
  readonly modelVersion: string;
  readonly manifestSha256: string;
  readonly sourceIds: readonly string[];
  readonly languageTags: readonly string[];
  readonly seed: number;
  readonly epochs: number;
  readonly learningRate: number;
  readonly vocabulary: readonly string[];
  readonly embeddingSize: number;
  readonly embeddings: readonly number[];
  readonly outputWeights: readonly number[];
  readonly outputBias: readonly number[];
  readonly training: {
    readonly examples: number;
    readonly finalLoss: number;
    readonly lossByEpoch: readonly number[];
  };
}
export interface Runtime30NeuralPrediction {
  readonly codePoint: string;
  readonly score: number;
}
export interface Runtime30NeuralEngineOptions {
  readonly checkpoint: Runtime30NeuralCheckpoint;
  readonly topK?: number;
}

const DEFAULT_MAX_VOCABULARY = 512;
const MAX_TRAINING_EXAMPLES = 2_000_000;
const MAX_EPOCHS = 20;
const MAX_EMBEDDING_SIZE = 128;

export function trainRuntime30NeuralModel(
  documents: readonly Runtime30TrainingDocument[],
  options: Runtime30NeuralTrainingOptions,
): Runtime30NeuralCheckpoint {
  if (documents.length === 0) throw new Error("Training requires at least one document.");
  if (!/^[a-f0-9]{64}$/iu.test(options.manifestSha256)) throw new Error("A SHA-256 manifest hash is required.");
  const sourceIds = [...new Set(documents.map((document) => document.sourceId))].sort();
  if (sourceIds.some((id) => !options.authorizedSourceIds.has(id))) {
    throw new Error("Training blocked: a source is not in the approved RUNTIME-30 allowlist.");
  }
  if (documents.some((document) => document.text.length === 0 || document.languageTag.length === 0)) {
    throw new Error("Training documents must have non-empty text and language tags.");
  }

  const seed = options.seed ?? 30_120_626;
  const epochs = options.epochs ?? 3;
  const learningRate = options.learningRate ?? 0.025;
  const embeddingSize = options.embeddingSize ?? 24;
  const maxVocabulary = options.maxVocabulary ?? DEFAULT_MAX_VOCABULARY;
  if (!Number.isInteger(epochs) || epochs < 1 || epochs > MAX_EPOCHS) throw new Error("epochs must be between 1 and 20.");
  if (!Number.isFinite(learningRate) || learningRate <= 0 || learningRate > 1) throw new Error("learningRate must be in (0, 1].");
  if (!Number.isInteger(embeddingSize) || embeddingSize < 2 || embeddingSize > MAX_EMBEDDING_SIZE) throw new Error("embeddingSize must be between 2 and 128.");
  if (!Number.isInteger(maxVocabulary) || maxVocabulary < 8 || maxVocabulary > 4096) throw new Error("maxVocabulary must be between 8 and 4096.");

  const allPoints = documents.flatMap((document) => Array.from(document.text.normalize("NFC")));
  const counts = new Map<string, number>();
  for (const point of allPoints) counts.set(point, (counts.get(point) ?? 0) + 1);
  const vocabulary = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || compareOrdinal(a[0], b[0]))
    .slice(0, maxVocabulary - 1)
    .map(([point]) => point);
  vocabulary.push("<unk>");
  const index = new Map(vocabulary.map((point, i) => [point, i]));
  const sequences = documents.map((document) =>
    Array.from(document.text.normalize("NFC"), (point) => index.get(point) ?? vocabulary.length - 1),
  );
  const exampleCount = sequences.reduce((sum, sequence) => sum + Math.max(0, sequence.length - 1), 0);
  if (exampleCount < 1 || exampleCount > MAX_TRAINING_EXAMPLES) {
    throw new Error("Training examples must be between 1 and " + MAX_TRAINING_EXAMPLES + ".");
  }

  const vocabSize = vocabulary.length;
  const embeddings = new Float64Array(vocabSize * embeddingSize);
  const outputWeights = new Float64Array(vocabSize * embeddingSize);
  const outputBias = new Float64Array(vocabSize);
  let randomState = seed >>> 0;
  const random = () => {
    randomState ^= randomState << 13;
    randomState ^= randomState >>> 17;
    randomState ^= randomState << 5;
    return (randomState >>> 0) / 0x1_0000_0000;
  };
  const scale = Math.sqrt(2 / embeddingSize);
  for (let i = 0; i < embeddings.length; i++) embeddings[i] = (random() * 2 - 1) * scale;
  for (let i = 0; i < outputWeights.length; i++) outputWeights[i] = (random() * 2 - 1) * scale;

  const lossByEpoch: number[] = [];
  for (let epoch = 0; epoch < epochs; epoch++) {
    let loss = 0;
    let seen = 0;
    for (const sequence of sequences) {
      for (let position = 0; position < sequence.length - 1; position++) {
        const input = sequence[position] ?? vocabSize - 1;
        const target = sequence[position + 1] ?? vocabSize - 1;
        const hidden = new Float64Array(embeddingSize);
        const logits = new Float64Array(vocabSize);
        let maxLogit = Number.NEGATIVE_INFINITY;
        for (let d = 0; d < embeddingSize; d++) hidden[d] = Math.tanh(embeddings[input * embeddingSize + d] ?? 0);
        for (let token = 0; token < vocabSize; token++) {
          let value = outputBias[token] ?? 0;
          for (let d = 0; d < embeddingSize; d++) value += (outputWeights[token * embeddingSize + d] ?? 0) * (hidden[d] ?? 0);
          logits[token] = value;
          if (value > maxLogit) maxLogit = value;
        }
        let denominator = 0;
        for (let token = 0; token < vocabSize; token++) {
          const value = Math.exp((logits[token] ?? 0) - maxLogit);
          logits[token] = value;
          denominator += value;
        }
        loss -= Math.log(Math.max(Number.EPSILON, (logits[target] ?? 0) / denominator));
        for (let token = 0; token < vocabSize; token++) {
          const probability = (logits[token] ?? 0) / denominator;
          const gradient = probability - (token === target ? 1 : 0);
          outputBias[token] = (outputBias[token] ?? 0) - learningRate * gradient;
          for (let d = 0; d < embeddingSize; d++) {
            const weightIndex = token * embeddingSize + d;
            const oldWeight = outputWeights[weightIndex] ?? 0;
            const hiddenValue = hidden[d] ?? 0;
            outputWeights[weightIndex] = oldWeight - learningRate * gradient * hiddenValue;
            const embeddingIndex = input * embeddingSize + d;
            const derivative = (1 - hiddenValue * hiddenValue) * gradient * oldWeight;
            embeddings[embeddingIndex] = (embeddings[embeddingIndex] ?? 0) - learningRate * derivative;
          }
        }
        seen++;
      }
    }
    lossByEpoch.push(seen === 0 ? 0 : loss / seen);
  }

  return {
    schema: RUNTIME30_NEURAL_SCHEMA,
    modelId: "runtime30-char-context",
    modelVersion: RUNTIME30_NEURAL_VERSION,
    manifestSha256: options.manifestSha256.toLowerCase(),
    sourceIds,
    languageTags: [...new Set(documents.map((document) => document.languageTag))].sort(),
    seed,
    epochs,
    learningRate,
    vocabulary,
    embeddingSize,
    embeddings: Array.from(embeddings),
    outputWeights: Array.from(outputWeights),
    outputBias: Array.from(outputBias),
    training: { examples: exampleCount, finalLoss: lossByEpoch[lossByEpoch.length - 1] ?? 0, lossByEpoch },
  };
}

export function predictRuntime30NextCodePoint(
  checkpoint: Runtime30NeuralCheckpoint,
  context: string,
  topK = 5,
): readonly Runtime30NeuralPrediction[] {
  validateCheckpoint(checkpoint);
  if (!Number.isInteger(topK) || topK < 1 || topK > 32) throw new Error("topK must be between 1 and 32.");
  const points = Array.from(context.normalize("NFC"));
  if (points.length === 0) return [];
  const vocab = new Map(checkpoint.vocabulary.map((point, i) => [point, i]));
  const input = vocab.get(points[points.length - 1] ?? "") ?? checkpoint.vocabulary.length - 1;
  const { vocabulary, embeddingSize } = checkpoint;
  const hidden = new Float64Array(embeddingSize);
  for (let d = 0; d < embeddingSize; d++) hidden[d] = Math.tanh(checkpoint.embeddings[input * embeddingSize + d] ?? 0);
  const logits = vocabulary.map((_, token) => {
    let value = checkpoint.outputBias[token] ?? 0;
    for (let d = 0; d < embeddingSize; d++) value += (checkpoint.outputWeights[token * embeddingSize + d] ?? 0) * (hidden[d] ?? 0);
    return value;
  });
  const maxLogit = Math.max(...logits);
  const exp = logits.map((value) => Math.exp(value - maxLogit));
  const denominator = exp.reduce((sum, value) => sum + value, 0);
  return exp.map((value, i) => ({ codePoint: vocabulary[i] === "<unk>" ? "�" : vocabulary[i] ?? "�", score: value / denominator }))
    .sort((a, b) => b.score - a.score || compareOrdinal(a.codePoint, b.codePoint))
    .slice(0, topK);
}

export function serializeRuntime30NeuralCheckpoint(checkpoint: Runtime30NeuralCheckpoint): string {
  validateCheckpoint(checkpoint);
  return JSON.stringify(checkpoint);
}
export function parseRuntime30NeuralCheckpoint(serialized: string): Runtime30NeuralCheckpoint {
  const parsed: unknown = JSON.parse(serialized);
  if (!isCheckpoint(parsed)) throw new Error("Invalid RUNTIME-30 neural checkpoint.");
  validateCheckpoint(parsed);
  return parsed;
}

export class Runtime30NeuralEngine implements Runtime30NeuralEngineContract {
  readonly kind = "neural" as const;
  readonly modelId: string;
  readonly modelVersion: string;
  readonly #checkpoint: Runtime30NeuralCheckpoint;
  readonly #topK: number;

  constructor(options: Runtime30NeuralEngineOptions) {
    validateCheckpoint(options.checkpoint);
    this.#checkpoint = options.checkpoint;
    this.modelId = options.checkpoint.modelId;
    this.modelVersion = options.checkpoint.modelVersion;
    this.#topK = options.topK ?? 5;
  }

  async analyze(request: Runtime30EngineRequest): Promise<Runtime30EngineResponse> {
    const predictions = predictRuntime30NextCodePoint(this.#checkpoint, request.text, this.#topK);
    return {
      engine: "neural",
      engineVersion: this.modelVersion,
      evidence: predictions.length === 0 ? [] : [{
        evidenceId: "neural-next-codepoint:" + request.languageTag + ":" + request.text.length,
        engine: "neural",
        engineVersion: this.modelVersion,
        languageTag: request.languageTag,
        layer: "orthography",
        status: "candidate",
        payload: { task: "next-codepoint", predictions },
        scoreMeaning: "softmax distribution over next Unicode code points; not a calibrated linguistic confidence",
        sourceKind: "runtime-observation",
        provenance: [this.modelId, this.#checkpoint.manifestSha256],
      }],
      diagnostics: ["Character-context neural baseline; not a semantic or syntactic parser."],
    };
  }
}

function validateCheckpoint(checkpoint: Runtime30NeuralCheckpoint): void {
  if (checkpoint.schema !== RUNTIME30_NEURAL_SCHEMA) throw new Error("Unsupported neural checkpoint schema.");
  const size = checkpoint.vocabulary.length * checkpoint.embeddingSize;
  if (checkpoint.embeddingSize < 2 || checkpoint.vocabulary.length < 2 ||
      checkpoint.embeddings.length !== size || checkpoint.outputWeights.length !== size ||
      checkpoint.outputBias.length !== checkpoint.vocabulary.length ||
      !checkpoint.embeddings.every(Number.isFinite) ||
      !checkpoint.outputWeights.every(Number.isFinite) ||
      !checkpoint.outputBias.every(Number.isFinite) ||
      !/^[a-f0-9]{64}$/iu.test(checkpoint.manifestSha256)) {
    throw new Error("Neural checkpoint integrity validation failed.");
  }
}
function isCheckpoint(value: unknown): value is Runtime30NeuralCheckpoint {
  return typeof value === "object" && value !== null &&
    (value as { schema?: unknown }).schema === RUNTIME30_NEURAL_SCHEMA;
}
function compareOrdinal(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

export interface Runtime30NeuralEvaluationDocument {
  readonly sourceId: string;
  readonly languageTag: string;
  readonly text: string;
}
export interface Runtime30NeuralEvaluationReport {
  readonly examples: number;
  readonly meanNegativeLogLikelihood: number;
  readonly nextCodePointTop1Accuracy: number;
  readonly languagesEvaluated: number;
  readonly perLanguage: readonly {
    readonly languageTag: string;
    readonly examples: number;
    readonly meanNegativeLogLikelihood: number;
    readonly nextCodePointTop1Accuracy: number;
  }[];
}

/** Evaluate next-code-point prediction on a caller-supplied disjoint holdout. */
export function evaluateRuntime30NeuralModel(
  checkpoint: Runtime30NeuralCheckpoint,
  documents: readonly Runtime30NeuralEvaluationDocument[],
): Runtime30NeuralEvaluationReport {
  validateCheckpoint(checkpoint);
  const approved = new Set(checkpoint.sourceIds);
  const vocabulary = new Map(checkpoint.vocabulary.map((point, index) => [point, index]));
  const unknownIndex = checkpoint.vocabulary.length - 1;
  const perLanguage = new Map<string, {examples:number;loss:number;correct:number}>();
  for (const document of documents) {
    if (!approved.has(document.sourceId)) throw new Error("Evaluation blocked: source is not in the checkpoint provenance.");
    if (!checkpoint.languageTags.includes(document.languageTag)) throw new Error("Evaluation language is not represented by the checkpoint.");
    const points = Array.from(document.text.normalize("NFC"));
    if (points.length < 2) continue;
    const metrics = perLanguage.get(document.languageTag) ?? {examples:0,loss:0,correct:0};
    for (let position = 0; position < points.length - 1; position++) {
      const input = vocabulary.get(points[position] ?? "") ?? unknownIndex;
      const target = vocabulary.get(points[position + 1] ?? "") ?? unknownIndex;
      const hidden = new Float64Array(checkpoint.embeddingSize);
      for (let dimension = 0; dimension < checkpoint.embeddingSize; dimension++) {
        hidden[dimension] = Math.tanh(checkpoint.embeddings[input * checkpoint.embeddingSize + dimension] ?? 0);
      }
      const logits = new Float64Array(checkpoint.vocabulary.length);
      let maximum = Number.NEGATIVE_INFINITY;
      let bestIndex = 0;
      for (let token = 0; token < checkpoint.vocabulary.length; token++) {
        let value = checkpoint.outputBias[token] ?? 0;
        for (let dimension = 0; dimension < checkpoint.embeddingSize; dimension++) {
          value += (checkpoint.outputWeights[token * checkpoint.embeddingSize + dimension] ?? 0) * (hidden[dimension] ?? 0);
        }
        logits[token] = value;
        if (value > maximum) { maximum = value; bestIndex = token; }
      }
      let denominator = 0;
      for (let token = 0; token < logits.length; token++) {
        const probability = Math.exp((logits[token] ?? 0) - maximum);
        logits[token] = probability;
        denominator += probability;
      }
      metrics.loss -= Math.log(Math.max(Number.EPSILON, (logits[target] ?? 0) / denominator));
      if (bestIndex === target) metrics.correct++;
      metrics.examples++;
    }
    perLanguage.set(document.languageTag, metrics);
  }
  const rows = [...perLanguage.entries()].sort(([left],[right]) => compareOrdinal(left,right)).map(([languageTag,metrics]) => ({
    languageTag,
    examples:metrics.examples,
    meanNegativeLogLikelihood:metrics.loss / Math.max(1,metrics.examples),
    nextCodePointTop1Accuracy:metrics.correct / Math.max(1,metrics.examples),
  }));
  const examples = rows.reduce((sum,row)=>sum+row.examples,0);
  const totalLoss = rows.reduce((sum,row)=>sum+row.meanNegativeLogLikelihood*row.examples,0);
  const totalCorrect = rows.reduce((sum,row)=>sum+row.nextCodePointTop1Accuracy*row.examples,0);
  if (examples === 0) throw new Error("Neural holdout evaluation requires at least one next-code-point example.");
  return Object.freeze({
    examples,
    meanNegativeLogLikelihood:totalLoss/examples,
    nextCodePointTop1Accuracy:totalCorrect/examples,
    languagesEvaluated:rows.length,
    perLanguage:Object.freeze(rows),
  });
}
