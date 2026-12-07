/**
 * Deterministic Unicode-safe byte-pair tokenizer for multilingual text.
 * It is a project-owned tokenizer component; it does not itself imply language understanding.
 */
export const BYTE_PAIR_TOKENIZER_VERSION = "0.1.0" as const;
export const BYTE_PAIR_TOKENIZER_KIND = "unicode-codepoint-bpe" as const;
const UNKNOWN = "<unk>";
const MAX_DOCUMENTS = 10_000;
const MAX_TOTAL_CODE_POINTS = 2_000_000;
const MAX_VOCABULARY = 8192;
const compareText = (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0;

export interface BytePairMerge {
  readonly left: string;
  readonly right: string;
  readonly token: string;
}

export interface BytePairTokenizerModel {
  readonly kind: typeof BYTE_PAIR_TOKENIZER_KIND;
  readonly version: typeof BYTE_PAIR_TOKENIZER_VERSION;
  readonly normalization: "NFC";
  readonly unknownToken: typeof UNKNOWN;
  readonly vocabulary: readonly string[];
  readonly merges: readonly BytePairMerge[];
  readonly trainingDocumentCount: number;
  readonly trainingCodePointCount: number;
}

export interface BytePairTokenizerOptions {
  readonly maxVocabularySize?: number;
  readonly minPairFrequency?: number;
  readonly maxCodePoints?: number;
}

function assertDocument(value: unknown): asserts value is { documentId: string; text: string } {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TypeError("Cada documento BPE debe ser un objeto.");
  }
  const item = value as Record<string, unknown>;
  if (typeof item.documentId !== "string" || !item.documentId.trim() ||
      item.documentId.length > 256 || typeof item.text !== "string" || !item.text.trim()) {
    throw new TypeError("Cada documento BPE requiere documentId y text no vacíos.");
  }
}

function mergeSequence(sequence: readonly string[], left: string, right: string, token: string): string[] {
  const result: string[] = [];
  for (let i = 0; i < sequence.length; i += 1) {
    if (sequence[i] === left && sequence[i + 1] === right) {
      result.push(token);
      i += 1;
    } else {
      result.push(sequence[i]!);
    }
  }
  return result;
}

function pairKey(left: string, right: string): string {
  return JSON.stringify([left, right]);
}

/** Train BPE merges using training text only; no evaluation document is accepted here. */
export function trainBytePairTokenizer(
  documents: readonly { readonly documentId: string; readonly text: string }[],
  options: BytePairTokenizerOptions = {}
): BytePairTokenizerModel {
  if (!Array.isArray(documents) || documents.length < 1 || documents.length > MAX_DOCUMENTS) {
    throw new RangeError("BPE requiere entre 1 y " + MAX_DOCUMENTS + " documentos.");
  }
  const maxVocabularySize = options.maxVocabularySize ?? 1024;
  const minPairFrequency = options.minPairFrequency ?? 2;
  const maxCodePoints = options.maxCodePoints ?? MAX_TOTAL_CODE_POINTS;
  if (!Number.isSafeInteger(maxVocabularySize) || maxVocabularySize < 16 || maxVocabularySize > MAX_VOCABULARY) {
    throw new RangeError("maxVocabularySize BPE debe estar entre 16 y " + MAX_VOCABULARY + ".");
  }
  if (!Number.isSafeInteger(minPairFrequency) || minPairFrequency < 2 || minPairFrequency > 1_000_000) {
    throw new RangeError("minPairFrequency BPE debe ser un entero entre 2 y 1000000.");
  }
  if (!Number.isSafeInteger(maxCodePoints) || maxCodePoints < 1 || maxCodePoints > MAX_TOTAL_CODE_POINTS) {
    throw new RangeError("maxCodePoints BPE debe estar entre 1 y " + MAX_TOTAL_CODE_POINTS + ".");
  }

  const ids = new Set<string>();
  const characterFrequency = new Map<string, number>();
  const rawSequences: string[][] = [];
  let totalCodePoints = 0;
  for (const raw of documents) {
    assertDocument(raw);
    if (ids.has(raw.documentId)) throw new Error("documentId BPE duplicado.");
    ids.add(raw.documentId);
    const normalized = raw.text.normalize("NFC");
    const characters = Array.from(normalized);
    totalCodePoints += characters.length;
    if (totalCodePoints > maxCodePoints) throw new RangeError("El corpus BPE supera el presupuesto de puntos de código.");
    rawSequences.push(characters);
    for (const character of characters) {
      characterFrequency.set(character, (characterFrequency.get(character) ?? 0) + 1);
    }
  }

  const selectedCharacters = [...characterFrequency.entries()]
    .sort((a, b) => b[1] - a[1] || compareText(a[0], b[0]))
    .slice(0, maxVocabularySize - 1)
    .map(([character]) => character)
    .sort();
  const vocabulary = new Set<string>([UNKNOWN, ...selectedCharacters]);
  let sequences = rawSequences.map(sequence =>
    sequence.map(character => vocabulary.has(character) ? character : UNKNOWN)
  );
  const merges: BytePairMerge[] = [];

  while (vocabulary.size < maxVocabularySize) {
    const pairCounts = new Map<string, { left: string; right: string; count: number }>();
    for (const sequence of sequences) {
      for (let i = 0; i + 1 < sequence.length; i += 1) {
        const left = sequence[i]!;
        const right = sequence[i + 1]!;
        if (left === UNKNOWN || right === UNKNOWN) continue;
        const key = pairKey(left, right);
        const current = pairCounts.get(key);
        if (current) current.count += 1;
        else pairCounts.set(key, { left, right, count: 1 });
      }
    }
    const best = [...pairCounts.values()]
      .filter(pair => pair.count >= minPairFrequency)
      .sort((a, b) => b.count - a.count ||
        compareText(a.left, b.left) || compareText(a.right, b.right))[0];
    if (!best) break;
    const token = best.left + best.right;
    if (vocabulary.has(token)) break;
    sequences = sequences.map(sequence => mergeSequence(sequence, best.left, best.right, token));
    vocabulary.add(token);
    merges.push(Object.freeze({ left: best.left, right: best.right, token }));
  }

  return Object.freeze({
    kind: BYTE_PAIR_TOKENIZER_KIND,
    version: BYTE_PAIR_TOKENIZER_VERSION,
    normalization: "NFC",
    unknownToken: UNKNOWN,
    vocabulary: Object.freeze([...vocabulary]),
    merges: Object.freeze(merges),
    trainingDocumentCount: documents.length,
    trainingCodePointCount: totalCodePoints
  });
}

export function encodeBytePairTokens(
  model: BytePairTokenizerModel,
  text: string
): readonly string[] {
  if (!model || model.kind !== BYTE_PAIR_TOKENIZER_KIND || model.version !== BYTE_PAIR_TOKENIZER_VERSION) {
    throw new TypeError("Modelo BPE incompatible.");
  }
  if (typeof text !== "string" || text.length > 2_000_000) {
    throw new TypeError("Texto BPE inválido o demasiado largo.");
  }
  const vocabulary = new Set(model.vocabulary);
  let tokens = Array.from(text.normalize("NFC")).map(character =>
    vocabulary.has(character) ? character : UNKNOWN
  );
  for (const merge of model.merges) {
    tokens = mergeSequence(tokens, merge.left, merge.right, merge.token);
  }
  return Object.freeze(tokens);
}

export function decodeBytePairTokens(
  model: BytePairTokenizerModel,
  tokens: readonly string[]
): string {
  if (!model || model.kind !== BYTE_PAIR_TOKENIZER_KIND || model.version !== BYTE_PAIR_TOKENIZER_VERSION) {
    throw new TypeError("Modelo BPE incompatible.");
  }
  if (!Array.isArray(tokens)) throw new TypeError("tokens BPE debe ser una lista.");
  const vocabulary = new Set(model.vocabulary);
  let output = "";
  for (const token of tokens) {
    if (typeof token !== "string" || !vocabulary.has(token)) {
      throw new Error("Token fuera del vocabulario BPE.");
    }
    output += token === UNKNOWN ? "\uFFFD" : token;
  }
  return output;
}
