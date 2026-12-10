/**
 * DATA-30 experimental reversible multilingual subword tokenizer.
 * Learns deterministic character-span pieces and falls back to Unicode
 * characters or UTF-8 bytes. It is an experiment, not a replacement for
 * the production/reference tokenizer.
 */
import { TextDecoder } from "node:util";

function invariant(condition, message) {
  if (!condition) throw new Error("DATA-30 tokenizer: " + message);
}

export function trainSubwordVocabulary(texts, {
  vocabSize = 16000,
  minFrequency = 2,
  maxTokenCodePoints = 8
} = {}) {
  invariant(Array.isArray(texts) && texts.length > 0 &&
    texts.every(text => typeof text === "string"), "texts debe contener textos.");
  invariant(Number.isInteger(vocabSize) && vocabSize >= 1 &&
    Number.isInteger(minFrequency) && minFrequency >= 1 &&
    Number.isInteger(maxTokenCodePoints) && maxTokenCodePoints >= 2,
  "parámetros de vocabulario inválidos.");

  const counts = new Map();
  for (const text of texts) {
    for (const word of text.match(/\\S+/gu) || []) {
      const chars = Array.from(word);
      for (let start = 0; start < chars.length; start += 1) {
        for (let length = 2; length <= maxTokenCodePoints && start + length <= chars.length; length += 1) {
          const piece = chars.slice(start, start + length).join("");
          counts.set(piece, (counts.get(piece) || 0) + 1);
        }
      }
    }
  }
  return [...counts.entries()]
    .filter(([, count]) => count >= minFrequency)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .slice(0, vocabSize)
    .map(([piece]) => piece);
}

export function tokenizeMultilingual(text, vocabulary, { fallback = "byte" } = {}) {
  invariant(typeof text === "string", "text debe ser una cadena.");
  invariant(Array.isArray(vocabulary) && vocabulary.every(piece =>
    typeof piece === "string" && Array.from(piece).length >= 2), "vocabulary inválido.");
  invariant(fallback === "byte" || fallback === "character", "fallback debe ser byte o character.");

  const pieces = [...new Set(vocabulary)].sort((a, b) =>
    Array.from(b).length - Array.from(a).length || (a < b ? -1 : a > b ? 1 : 0));
  const tokens = [];
  let offset = 0;
  while (offset < text.length) {
    const match = pieces.find(piece => text.startsWith(piece, offset));
    if (match) {
      tokens.push({ type: "subword", value: match });
      offset += match.length;
      continue;
    }
    const point = String.fromCodePoint(text.codePointAt(offset));
    if (/^\\s$/u.test(point) || fallback === "character") {
      tokens.push({ type: "character", value: point });
    } else {
      for (const byte of new TextEncoder().encode(point)) {
        tokens.push({ type: "byte", value: byte });
      }
    }
    offset += point.length;
  }
  return tokens;
}

export function detokenizeMultilingual(tokens) {
  invariant(Array.isArray(tokens), "tokens debe ser un arreglo.");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let result = "";
  let byteRun = [];
  const flushBytes = () => {
    if (byteRun.length) {
      result += decoder.decode(Uint8Array.from(byteRun));
      byteRun = [];
    }
  };
  for (const token of tokens) {
    invariant(token && ["subword", "character", "byte"].includes(token.type),
      "tipo de token inválido.");
    if (token.type === "byte") {
      invariant(Number.isInteger(token.value) && token.value >= 0 && token.value <= 255,
        "byte inválido.");
      byteRun.push(token.value);
    } else {
      flushBytes();
      invariant(typeof token.value === "string", "valor de token inválido.");
      result += token.value;
    }
  }
  flushBytes();
  return result;
}
