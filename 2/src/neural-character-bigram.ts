/**
 * Minimal, trainable multilingual neural language-model foundation.
 *
 * This is an experimental character-level neural bigram (embedding + softmax),
 * not a production LLM and not evidence of semantic understanding or reasoning.
 * Training and evaluation inputs are deliberately separated by the caller.
 */
export const NEURAL_BIGRAM_MODEL_VERSION = "0.1.0" as const;
export const NEURAL_BIGRAM_MODEL_KIND = "character-embedding-softmax-bigram" as const;

export type NeuralCorpusClass =
  | "project-original-synthetic"
  | "project-original-human"
  | "external-authorized";

export interface NeuralTrainingDocument {
  readonly documentId: string;
  readonly languageTag: string;
  readonly corpusClass: NeuralCorpusClass;
  readonly rightsOrAuthorshipReference: string;
  readonly text: string;
}

export interface NeuralTrainingRequest {
  readonly corpusId: string;
  readonly corpusVersion: string;
  readonly trainingDocuments: readonly NeuralTrainingDocument[];
  readonly evaluationDocuments: readonly NeuralTrainingDocument[];
  readonly embeddingSize?: number;
  readonly maxVocabularySize?: number;
  readonly epochs?: number;
  readonly learningRate?: number;
  readonly seed?: number;
}

export interface NeuralTrainingMetrics {
  readonly epoch: number;
  readonly trainingLoss: number;
  readonly evaluationLoss: number | null;
  readonly trainingExamples: number;
  readonly evaluationExamples: number;
}

export interface NeuralCharacterBigramModel {
  readonly modelKind: typeof NEURAL_BIGRAM_MODEL_KIND;
  readonly version: typeof NEURAL_BIGRAM_MODEL_VERSION;
  readonly corpusId: string;
  readonly corpusVersion: string;
  readonly vocabulary: readonly string[];
  readonly embeddingSize: number;
  readonly maxVocabularySize: number;
  readonly embeddings: readonly number[];
  readonly outputWeights: readonly number[];
  readonly outputBias: readonly number[];
  readonly trainingDocumentIds: readonly string[];
  readonly evaluationDocumentIds: readonly string[];
  readonly sourceClasses: readonly NeuralCorpusClass[];
  readonly metrics: readonly NeuralTrainingMetrics[];
  readonly trainingCompleted: true;
}

export interface NeuralNextCharacter {
  readonly character: string;
  readonly probability: number;
}

const MAX_DOCUMENTS = 10_000;
const MAX_TEXT_UNITS_PER_DOCUMENT = 2_000_000;
const MAX_TOTAL_TEXT_UNITS = 20_000_000;
const MAX_VOCABULARY = 16_384;
const MAX_EPOCHS = 100;
const MAX_EMBEDDING_SIZE = 128;
const SPECIAL = ["<bos>", "<eos>", "<unk>"] as const;
const compareText = (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0;

function assertRecord(value: unknown, label: string): asserts value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TypeError(label + " debe ser un objeto.");
  }
}

function requiredString(value: unknown, label: string, maximum: number): string {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > maximum) {
    throw new TypeError(label + " debe ser una cadena no vacía dentro del límite.");
  }
  return value;
}

function readDocuments(value: unknown, label: string, allowEmpty = false): readonly NeuralTrainingDocument[] {
  if (!Array.isArray(value) || (!allowEmpty && value.length < 1) || value.length > MAX_DOCUMENTS) {
    throw new RangeError(label + " debe contener entre " + (allowEmpty ? 0 : 1) + " y " + MAX_DOCUMENTS + " documentos.");
  }
  const ids = new Set<string>();
  const documents: NeuralTrainingDocument[] = [];
  let total = 0;
  for (const raw of value) {
    assertRecord(raw, label + "[]");
    const documentId = requiredString(raw.documentId, "documentId", 256);
    const languageTag = requiredString(raw.languageTag, "languageTag", 64);
    const rightsOrAuthorshipReference = requiredString(
      raw.rightsOrAuthorshipReference, "rightsOrAuthorshipReference", 1024
    );
    const text = requiredString(raw.text, "text", MAX_TEXT_UNITS_PER_DOCUMENT);
    const corpusClass = raw.corpusClass;
    if (corpusClass !== "project-original-synthetic" &&
        corpusClass !== "project-original-human" &&
        corpusClass !== "external-authorized") {
      throw new TypeError("corpusClass no pertenece al catálogo permitido.");
    }
    if (!/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u.test(languageTag)) {
      throw new TypeError("languageTag debe ser un tag BCP 47 conservador.");
    }
    if (ids.has(documentId)) throw new Error("documentId duplicado en " + label + ".");
    ids.add(documentId);
    total += text.length;
    if (total > MAX_TOTAL_TEXT_UNITS) throw new RangeError(label + " supera el presupuesto total.");
    documents.push(Object.freeze({
      documentId, languageTag, corpusClass, rightsOrAuthorshipReference, text
    }));
  }
  return Object.freeze(documents);
}

function tokenize(text: string): string[] {
  return Array.from(text);
}

function makeVocabulary(documents: readonly NeuralTrainingDocument[], maximum: number): string[] {
  const frequencies = new Map<string, number>();
  for (const document of documents) {
    for (const character of tokenize(document.text)) {
      frequencies.set(character, (frequencies.get(character) ?? 0) + 1);
    }
  }
  const selected = [...frequencies.entries()]
    .sort((a, b) => b[1] - a[1] || compareText(a[0], b[0]))
    .slice(0, maximum - SPECIAL.length)
    .map(([character]) => character)
    .sort();
  return [...SPECIAL, ...selected];
}

function randomGenerator(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x1_0000_0000;
  };
}

function softmax(logits: readonly number[]): number[] {
  const max = Math.max(...logits);
  const exps = logits.map(value => Math.exp(value - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map(value => value / sum);
}

function evaluateLoss(
  documents: readonly NeuralTrainingDocument[],
  vocabularyIndex: ReadonlyMap<string, number>,
  embeddings: readonly number[],
  outputWeights: readonly number[],
  outputBias: readonly number[],
  dimension: number,
  vocabularySize: number
): { loss: number; examples: number } {
  let totalLoss = 0;
  let examples = 0;
  const bos = vocabularyIndex.get("<bos>")!;
  const eos = vocabularyIndex.get("<eos>")!;
  const unk = vocabularyIndex.get("<unk>")!;
  for (const document of documents) {
    const ids = tokenize(document.text).map(char => vocabularyIndex.get(char) ?? unk);
    let previous = bos;
    for (const target of [...ids, eos]) {
      const logits = new Array<number>(vocabularySize);
      const offset = previous * dimension;
      for (let token = 0; token < vocabularySize; token++) {
        let score = outputBias[token]!;
        const weightOffset = token * dimension;
        for (let d = 0; d < dimension; d++) {
          score += embeddings[offset + d]! * outputWeights[weightOffset + d]!;
        }
        logits[token] = score;
      }
      const probabilities = softmax(logits);
      totalLoss -= Math.log(Math.max(probabilities[target]!, 1e-12));
      examples++;
      previous = target;
    }
  }
  return { loss: examples === 0 ? 0 : totalLoss / examples, examples };
}

/** Trains actual embedding and softmax weights with SGD and cross-entropy. */
export function trainNeuralCharacterBigramModel(
  input: NeuralTrainingRequest
): NeuralCharacterBigramModel {
  assertRecord(input, "request");
  const corpusId = requiredString(input.corpusId, "corpusId", 256);
  const corpusVersion = requiredString(input.corpusVersion, "corpusVersion", 64);
  const trainingDocuments = readDocuments(input.trainingDocuments, "trainingDocuments");
  const evaluationDocuments = input.evaluationDocuments === undefined
    ? Object.freeze([]) : readDocuments(input.evaluationDocuments, "evaluationDocuments", true);
  const trainingIds = new Set(trainingDocuments.map(document => document.documentId));
  if (evaluationDocuments.some(document => trainingIds.has(document.documentId))) {
    throw new Error("Un documento no puede aparecer en entrenamiento y evaluación.");
  }
  const dimension = input.embeddingSize ?? 24;
  const epochs = input.epochs ?? 8;
  const learningRate = input.learningRate ?? 0.08;
  const seed = input.seed ?? 20261207;
  const maxVocabularySize = input.maxVocabularySize ?? 1024;
  if (!Number.isSafeInteger(dimension) || dimension < 2 || dimension > MAX_EMBEDDING_SIZE) {
    throw new RangeError("embeddingSize debe estar entre 2 y " + MAX_EMBEDDING_SIZE + ".");
  }
  if (!Number.isSafeInteger(epochs) || epochs < 1 || epochs > MAX_EPOCHS) {
    throw new RangeError("epochs debe estar entre 1 y " + MAX_EPOCHS + ".");
  }
  if (typeof learningRate !== "number" || !Number.isFinite(learningRate) ||
      learningRate <= 0 || learningRate > 1) {
    throw new RangeError("learningRate debe estar en (0, 1].");
  }
  if (!Number.isSafeInteger(maxVocabularySize) || maxVocabularySize < 16 || maxVocabularySize > MAX_VOCABULARY) {
    throw new RangeError("maxVocabularySize debe estar entre 16 y " + MAX_VOCABULARY + ".");
  }
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffff_ffff) {
    throw new RangeError("seed debe ser un entero uint32.");
  }

  const vocabulary = makeVocabulary(trainingDocuments, maxVocabularySize);
  const vocabularyIndex = new Map(vocabulary.map((token, index) => [token, index]));
  const vocabularySize = vocabulary.length;
  const random = randomGenerator(seed);
  const embeddings = Array.from({ length: vocabularySize * dimension }, () =>
    (random() - 0.5) * 0.2
  );
  const outputWeights = Array.from({ length: vocabularySize * dimension }, () =>
    (random() - 0.5) * 0.2
  );
  const outputBias = new Array<number>(vocabularySize).fill(0);
  const bos = vocabularyIndex.get("<bos>")!;
  const eos = vocabularyIndex.get("<eos>")!;
  const unk = vocabularyIndex.get("<unk>")!;
  const metrics: NeuralTrainingMetrics[] = [];

  for (let epoch = 1; epoch <= epochs; epoch++) {
    let totalLoss = 0;
    let examples = 0;
    for (const document of trainingDocuments) {
      const ids = tokenize(document.text).map(char => vocabularyIndex.get(char) ?? unk);
      let previous = bos;
      for (const target of [...ids, eos]) {
        const embeddingOffset = previous * dimension;
        const logits = new Array<number>(vocabularySize);
        for (let token = 0; token < vocabularySize; token++) {
          const weightOffset = token * dimension;
          let score = outputBias[token]!;
          for (let d = 0; d < dimension; d++) {
            score += embeddings[embeddingOffset + d]! * outputWeights[weightOffset + d]!;
          }
          logits[token] = score;
        }
        const probabilities = softmax(logits);
        totalLoss -= Math.log(Math.max(probabilities[target]!, 1e-12));
        const errors = probabilities;
        errors[target] = errors[target]! - 1;
        const embeddingGradient = new Array<number>(dimension).fill(0);
        for (let token = 0; token < vocabularySize; token++) {
          const error = errors[token]!;
          const weightOffset = token * dimension;
          outputBias[token] = outputBias[token]! - learningRate * error;
          for (let d = 0; d < dimension; d++) {
            embeddingGradient[d] = embeddingGradient[d]! +
              error * outputWeights[weightOffset + d]!;
            outputWeights[weightOffset + d] = outputWeights[weightOffset + d]! -
              learningRate * error * embeddings[embeddingOffset + d]!;
          }
        }
        for (let d = 0; d < dimension; d++) {
          embeddings[embeddingOffset + d] = embeddings[embeddingOffset + d]! -
            learningRate * embeddingGradient[d]!;
        }
        examples++;
        previous = target;
      }
    }
    const evaluation = evaluateLoss(
      evaluationDocuments, vocabularyIndex, embeddings, outputWeights,
      outputBias, dimension, vocabularySize
    );
    metrics.push(Object.freeze({
      epoch,
      trainingLoss: totalLoss / Math.max(1, examples),
      evaluationLoss: evaluation.examples === 0 ? null : evaluation.loss,
      trainingExamples: examples,
      evaluationExamples: evaluation.examples
    }));
  }

  return Object.freeze({
    modelKind: NEURAL_BIGRAM_MODEL_KIND,
    version: NEURAL_BIGRAM_MODEL_VERSION,
    corpusId,
    corpusVersion,
    vocabulary: Object.freeze(vocabulary),
    embeddingSize: dimension,
    maxVocabularySize,
    embeddings: Object.freeze(embeddings),
    outputWeights: Object.freeze(outputWeights),
    outputBias: Object.freeze(outputBias),
    trainingDocumentIds: Object.freeze(trainingDocuments.map(document => document.documentId)),
    evaluationDocumentIds: Object.freeze(evaluationDocuments.map(document => document.documentId)),
    sourceClasses: Object.freeze([...new Set(trainingDocuments.map(document => document.corpusClass))].sort()),
    metrics: Object.freeze(metrics),
    trainingCompleted: true
  });
}

/** Returns a probability-ranked next-codepoint distribution for a given prefix. */
export function predictNextCharacters(
  model: NeuralCharacterBigramModel,
  prefix: string,
  limit = 5
): readonly NeuralNextCharacter[] {
  if (!model || model.modelKind !== NEURAL_BIGRAM_MODEL_KIND ||
      model.version !== NEURAL_BIGRAM_MODEL_VERSION) {
    throw new TypeError("Modelo neuronal no compatible.");
  }
  if (typeof prefix !== "string" || prefix.length > MAX_TEXT_UNITS_PER_DOCUMENT) {
    throw new TypeError("prefix debe ser una cadena dentro del límite.");
  }
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw new RangeError("limit debe estar entre 1 y 100.");
  }
  const index = new Map(model.vocabulary.map((token, i) => [token, i]));
  const chars = tokenize(prefix);
  const previous = chars.length === 0
    ? index.get("<bos>")!
    : index.get(chars[chars.length - 1]!) ?? index.get("<unk>")!;
  const logits = model.vocabulary.map((_, token) => {
    const weightOffset = token * model.embeddingSize;
    const embeddingOffset = previous * model.embeddingSize;
    let score = model.outputBias[token]!;
    for (let d = 0; d < model.embeddingSize; d++) {
      score += model.embeddings[embeddingOffset + d]! * model.outputWeights[weightOffset + d]!;
    }
    return score;
  });
  const probabilities = softmax(logits);
  return Object.freeze(probabilities
    .map((probability, token) => ({ character: model.vocabulary[token]!, probability }))
    .filter(item => item.character !== "<bos>" && item.character !== "<unk>")
    .sort((a, b) => b.probability - a.probability || a.character.localeCompare(b.character))
    .slice(0, limit)
    .map(item => Object.freeze(item)));
}
