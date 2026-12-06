/**
 * RUNTIME-30 — bounded ephemeral vector memory for the project-owned neural engine.
 *
 * The memory stores text only in process memory and never serializes or writes
 * entries to disk. Retrieval uses mean-pooled learned character embeddings;
 * this is a retrieval aid, not a claim of semantic understanding.
 */
import { normalizeUnicodeCanonical } from "./unicode-canonical-normalization.js";
import { resolveLanguageTag } from "./language-catalog.js";
import {
  RUNTIME30_NEURAL_SCHEMA,
  type Runtime30NeuralCheckpoint,
} from "./runtime30-neural-engine.js";

export interface Runtime30NeuralMemoryOptions {
  readonly maxEntries?: number;
  readonly maxTextCodePoints?: number;
  readonly minimumSimilarity?: number;
}

export interface Runtime30NeuralMemoryInput {
  readonly memoryId: string;
  readonly languageTag: string;
  readonly text: string;
}

export interface Runtime30NeuralMemoryHit {
  readonly memoryId: string;
  readonly languageTag: string;
  readonly text: string;
  readonly similarity: number;
}

interface StoredMemory extends Runtime30NeuralMemoryInput {
  readonly vector: readonly number[];
}

const DEFAULT_MAX_ENTRIES = 512;
const MAX_ENTRIES_LIMIT = 10_000;
const DEFAULT_MAX_TEXT_CODE_POINTS = 8_192;
const MAX_TEXT_CODE_POINTS_LIMIT = 100_000;
const DEFAULT_MINIMUM_SIMILARITY = -1;

function compareOrdinal(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function cosineSimilarity(left: readonly number[], right: readonly number[]): number {
  if (left.length !== right.length || left.length === 0) return 0;
  let dot = 0;
  for (let index = 0; index < left.length; index += 1) {
    dot += (left[index] ?? 0) * (right[index] ?? 0);
  }
  return Math.max(-1, Math.min(1, dot));
}

export class Runtime30NeuralMemory {
  private readonly checkpoint: Runtime30NeuralCheckpoint;
  private readonly maxEntries: number;
  private readonly maxTextCodePoints: number;
  private readonly minimumSimilarity: number;
  private readonly vocabularyIndex: ReadonlyMap<string, number>;
  private readonly unknownIndex: number;
  private readonly languageIndex: ReadonlyMap<string, number>;
  private readonly entries = new Map<string, StoredMemory>();

  constructor(checkpoint: Runtime30NeuralCheckpoint, options: Runtime30NeuralMemoryOptions = {}) {
    if (!checkpoint || checkpoint.schema !== RUNTIME30_NEURAL_SCHEMA ||
        !Array.isArray(checkpoint.vocabulary) || checkpoint.vocabulary.length < 2 ||
        new Set(checkpoint.vocabulary).size !== checkpoint.vocabulary.length ||
        !checkpoint.vocabulary.includes("<unk>") ||
        !Array.isArray(checkpoint.languageTags) || checkpoint.languageTags.length === 0 ||
        new Set(checkpoint.languageTags).size !== checkpoint.languageTags.length ||
        !checkpoint.languageTags.every(tag => {
          const resolved = resolveLanguageTag(tag);
          return resolved.status === "catalogued" && resolved.canonicalTag === tag;
        }) ||
        !Number.isInteger(checkpoint.embeddingSize) || checkpoint.embeddingSize < 2 ||
        !Array.isArray(checkpoint.embeddings) || !Array.isArray(checkpoint.languageEmbeddings) ||
        checkpoint.embeddings.length !== checkpoint.vocabulary.length * checkpoint.embeddingSize ||
        checkpoint.languageEmbeddings.length !== checkpoint.languageTags.length * checkpoint.embeddingSize ||
        !checkpoint.embeddings.every(Number.isFinite) ||
        !checkpoint.languageEmbeddings.every(Number.isFinite)) {
      throw new Error("Neural memory requires a structurally valid RUNTIME-30 checkpoint.");
    }
    const maxEntries = options.maxEntries ?? DEFAULT_MAX_ENTRIES;
    const maxTextCodePoints = options.maxTextCodePoints ?? DEFAULT_MAX_TEXT_CODE_POINTS;
    const minimumSimilarity = options.minimumSimilarity ?? DEFAULT_MINIMUM_SIMILARITY;
    if (!Number.isInteger(maxEntries) || maxEntries < 1 || maxEntries > MAX_ENTRIES_LIMIT) {
      throw new Error("maxEntries must be between 1 and 10000.");
    }
    if (!Number.isInteger(maxTextCodePoints) || maxTextCodePoints < 1 ||
        maxTextCodePoints > MAX_TEXT_CODE_POINTS_LIMIT) {
      throw new Error("maxTextCodePoints must be between 1 and 100000.");
    }
    if (!Number.isFinite(minimumSimilarity) || minimumSimilarity < -1 || minimumSimilarity > 1) {
      throw new Error("minimumSimilarity must be between -1 and 1.");
    }
    this.checkpoint = checkpoint;
    this.maxEntries = maxEntries;
    this.maxTextCodePoints = maxTextCodePoints;
    this.minimumSimilarity = minimumSimilarity;
    this.vocabularyIndex = new Map(checkpoint.vocabulary.map((token, index) => [token, index]));
    this.unknownIndex = this.vocabularyIndex.get("<unk>") ?? checkpoint.vocabulary.length - 1;
    this.languageIndex = new Map(checkpoint.languageTags.map((tag, index) => [tag, index]));
  }

  private validateLanguageTag(languageTag: string): number {
    const resolved = resolveLanguageTag(languageTag);
    if (resolved.status !== "catalogued" || resolved.canonicalTag !== languageTag) {
      throw new Error("Neural memory requires an exact canonical RUNTIME-30 language tag.");
    }
    const index = this.languageIndex.get(languageTag);
    if (index === undefined) throw new Error("The checkpoint has no learned embedding for " + languageTag + ".");
    return index;
  }

  private embed(text: string, languageTag: string): readonly number[] {
    if (typeof text !== "string") throw new Error("Memory text must be a string.");
    const normalized = normalizeUnicodeCanonical(text);
    const points = Array.from(normalized);
    if (points.length === 0 || points.length > this.maxTextCodePoints) {
      throw new Error("Memory text is empty or exceeds the configured code-point limit.");
    }
    const languageIndex = this.validateLanguageTag(languageTag);
    const size = this.checkpoint.embeddingSize;
    const vector = new Array<number>(size);
    const languageOffset = languageIndex * size;
    for (let dimension = 0; dimension < size; dimension += 1) {
      vector[dimension] = this.checkpoint.languageEmbeddings[languageOffset + dimension] ?? 0;
    }
    for (const point of points) {
      const tokenIndex = this.vocabularyIndex.get(point) ?? this.unknownIndex;
      const offset = tokenIndex * size;
      for (let dimension = 0; dimension < size; dimension += 1) {
        vector[dimension] = (vector[dimension] ?? 0) +
          (this.checkpoint.embeddings[offset + dimension] ?? 0) / points.length;
      }
    }
    let norm = 0;
    for (const value of vector) norm += value * value;
    norm = Math.sqrt(norm);
    if (!Number.isFinite(norm) || norm <= Number.EPSILON) {
      throw new Error("Neural memory could not produce a finite non-zero embedding.");
    }
    return Object.freeze(vector.map(value => value / norm));
  }

  remember(input: Runtime30NeuralMemoryInput): void {
    if (!input || typeof input.memoryId !== "string" || input.memoryId.trim().length === 0 ||
        input.memoryId.length > 128) {
      throw new Error("memoryId must be a non-empty string of at most 128 characters.");
    }
    if (typeof input.languageTag !== "string" || typeof input.text !== "string") {
      throw new Error("Memory entries require languageTag and text strings.");
    }
    const vector = this.embed(input.text, input.languageTag);
    this.entries.delete(input.memoryId);
    this.entries.set(input.memoryId, Object.freeze({
      memoryId: input.memoryId,
      languageTag: input.languageTag,
      text: input.text,
      vector,
    }));
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value as string | undefined;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
  }

  recall(query: string, languageTag: string, topK = 5, crossLanguage = false): readonly Runtime30NeuralMemoryHit[] {
    if (!Number.isInteger(topK) || topK < 1 || topK > 100) {
      throw new Error("topK must be between 1 and 100.");
    }
    const queryVector = this.embed(query, languageTag);
    const hits: Runtime30NeuralMemoryHit[] = [];
    for (const entry of this.entries.values()) {
      if (!crossLanguage && entry.languageTag !== languageTag) continue;
      const similarity = cosineSimilarity(queryVector, entry.vector);
      if (similarity < this.minimumSimilarity) continue;
      hits.push(Object.freeze({
        memoryId: entry.memoryId,
        languageTag: entry.languageTag,
        text: entry.text,
        similarity,
      }));
    }
    hits.sort((left, right) =>
      right.similarity - left.similarity || compareOrdinal(left.memoryId, right.memoryId));
    return Object.freeze(hits.slice(0, topK));
  }

  forget(memoryId: string): boolean {
    return this.entries.delete(memoryId);
  }

  clear(): void {
    this.entries.clear();
  }

  get size(): number {
    return this.entries.size;
  }
}
