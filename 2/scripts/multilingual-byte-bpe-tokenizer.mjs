import { TextDecoder, TextEncoder } from "node:util";

const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });
const BYTE_VOCABULARY = Object.freeze(Array.from({ length: 256 }, (_, value) => value.toString(16).padStart(2, "0")));

function invariant(condition, message) {
  if (!condition) throw new TypeError(message);
}
function normalizeText(text) {
  invariant(typeof text === "string" && text.length > 0, "el texto debe ser una cadena no vacía.");
  const normalized = text.normalize("NFC");
  const bytes = encoder.encode(normalized);
  invariant(decoder.decode(bytes) === normalized, "el texto contiene Unicode no válido.");
  return normalized;
}
function pairKey(left, right) { return left + "." + right; }

function truncateUtf8Prefix(bytes, maximum) {
  let end = Math.min(bytes.length, maximum);
  while (end > 0 && end < bytes.length && (bytes[end] & 0xc0) === 0x80) end -= 1;
  return bytes.slice(0, end);
}

function sampleUtf8Windows(bytes, maximum) {
  if (bytes.length <= maximum) return [bytes];
  const windowSize = Math.max(1, Math.floor(maximum / 4));
  const lastStart = Math.max(0, bytes.length - windowSize);
  const proposed = [0, Math.floor(lastStart / 3), Math.floor((lastStart * 2) / 3), lastStart];
  const starts = [...new Set(proposed)].sort((a, b) => a - b);
  const windows = [];
  for (let start of starts) {
    while (start < bytes.length && (bytes[start] & 0xc0) === 0x80) start += 1;
    if (start >= bytes.length) continue;
    const window = truncateUtf8Prefix(bytes.slice(start), windowSize);
    if (window.length) windows.push(window);
  }
  return windows;
}

function selectBalancedDocuments(documents, { maxBytesPerLocale, maxBytesPerDocument }) {
  invariant(Array.isArray(documents) && documents.length > 0, "se requieren documentos de entrenamiento.");
  const groups = new Map();
  let truncatedDocuments = 0;
  for (const document of documents) {
    invariant(document && typeof document === "object" && !Array.isArray(document), "documento inválido.");
    const text = normalizeText(document.text);
    invariant(typeof document.language === "string" && document.language.trim() &&
      typeof document.variant === "string" && document.variant.trim(), "cada documento requiere idioma y variante exactos.");
    const locale = document.language.trim() + "/" + document.variant.trim();
    const source = typeof document.sourceId === "string" && document.sourceId.trim()
      ? document.sourceId : "unspecified-source";
    const bytes = encoder.encode(text);
    if (bytes.length > maxBytesPerDocument) truncatedDocuments += 1;
    const segments = sampleUtf8Windows(bytes, maxBytesPerDocument);
    if (!groups.has(locale)) groups.set(locale, new Map());
    const sourceGroups = groups.get(locale);
    if (!sourceGroups.has(source)) sourceGroups.set(source, []);
    sourceGroups.get(source).push(segments);
  }
  const selected = [];
  const bytesByLocale = {};
  const bytesByLocaleAndSource = {};
  let documentsSelected = 0;
  for (const locale of [...groups.keys()].sort()) {
    const sources = [...groups.get(locale).keys()].sort();
    const sourceBudget = Math.max(1, Math.floor(maxBytesPerLocale / sources.length));
    let localeBytes = 0;
    for (const source of sources) {
      let sourceBytes = 0;
      for (const documentSegments of groups.get(locale).get(source)) {
        const before = sourceBytes;
        for (const segment of documentSegments) {
          const remaining = sourceBudget - sourceBytes;
          if (remaining <= 0) break;
          const selectedBytes = truncateUtf8Prefix(segment, remaining);
          if (!selectedBytes.length) continue;
          selected.push(selectedBytes);
          sourceBytes += selectedBytes.length;
        }
        if (sourceBytes > before) documentsSelected += 1;
        if (sourceBytes >= sourceBudget) break;
      }
      bytesByLocaleAndSource[locale + "|" + source] = sourceBytes;
      localeBytes += sourceBytes;
    }
    bytesByLocale[locale] = localeBytes;
  }
  invariant(selected.length > 0, "los límites de bytes excluyeron todos los documentos.");
  return {
    sequences: selected, documentsSelected, truncatedDocuments,
    bytesByLocale, bytesByLocaleAndSource, locales: Object.keys(bytesByLocale)
  };
}
function countPairs(sequences) {
  const counts = new Map();
  for (const sequence of sequences) {
    for (let index = 0; index + 1 < sequence.length; index += 1) {
      const key = pairKey(sequence[index], sequence[index + 1]);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return counts;
}

function mergePair(sequence, left, right, merged) {
  const result = [];
  for (let index = 0; index < sequence.length; index += 1) {
    if (sequence[index] === left && sequence[index + 1] === right) {
      result.push(merged);
      index += 1;
    } else {
      result.push(sequence[index]);
    }
  }
  return result;
}

export function trainMultilingualByteBpeTokenizer(documents, options = {}) {
  const config = {
    maxMerges: options.maxMerges ?? 128,
    minPairFrequency: options.minPairFrequency ?? 2,
    maxBytesPerLocale: options.maxBytesPerLocale ?? 65536,
    maxBytesPerDocument: options.maxBytesPerDocument ?? 16384
  };
  invariant(Number.isSafeInteger(config.maxMerges) && config.maxMerges >= 0 && config.maxMerges <= 4096,
    "maxMerges debe estar entre 0 y 4096.");
  invariant(Number.isSafeInteger(config.minPairFrequency) && config.minPairFrequency >= 2,
    "minPairFrequency debe ser un entero mayor o igual a 2.");
  invariant(Number.isSafeInteger(config.maxBytesPerLocale) && config.maxBytesPerLocale >= 16,
    "maxBytesPerLocale debe ser un entero de al menos 16.");
  invariant(Number.isSafeInteger(config.maxBytesPerDocument) && config.maxBytesPerDocument >= 4 &&
    config.maxBytesPerDocument <= config.maxBytesPerLocale, "maxBytesPerDocument fuera de rango.");

  const selected = selectBalancedDocuments(documents, config);
  const characterTokens = new Set();
  let sequences = selected.sequences.map(bytes => Array.from(decoder.decode(bytes), character => {
    const token = Array.from(encoder.encode(character), value => value.toString(16).padStart(2, "0")).join("");
    characterTokens.add(token);
    return token;
  }));
  const merges = [];
  for (let step = 0; step < config.maxMerges; step += 1) {
    const counts = countPairs(sequences);
    let best = null;
    let bestCount = config.minPairFrequency - 1;
    for (const [key, count] of counts) {
      if (count > bestCount || (count === bestCount && (best === null || key < best.key))) {
        best = { key, count };
        bestCount = count;
      }
    }
    if (!best) break;
    const separator = best.key.indexOf(".");
    const left = best.key.slice(0, separator);
    const right = best.key.slice(separator + 1);
    const merged = left + right;
    merges.push({ left, right, token: merged, frequency: best.count });
    sequences = sequences.map(sequence => mergePair(sequence, left, right, merged));
  }

  const sortedCharacterTokens = [...characterTokens].sort();
  const vocabulary = [...new Set([...BYTE_VOCABULARY, ...sortedCharacterTokens, ...merges.map(item => item.token)])];
  return {
    schemaVersion: "1.0.0",
    tokenizerId: "DATA30-MULTILINGUAL-BYTE-BPE",
    algorithm: "unicode-character-initialization-with-byte-fallback-and-bpe-merges",
    normalization: "Unicode NFC; trained code-point tokens; UTF-8 byte fallback for unseen code points",
    byteFallback: true,
    baseByteTokenCount: 256,
    baseCharacterTokenCount: sortedCharacterTokens.length,
    characterTokens: sortedCharacterTokens,
    merges,
    vocabulary,
    vocabularySize: vocabulary.length,
    training: {
      documents: selected.documentsSelected,
      sequences: selected.sequences.length,
      truncatedDocuments: selected.truncatedDocuments,
      locales: selected.locales,
      localeCount: selected.locales.length,
      bytesByLocale: selected.bytesByLocale,
      bytesByLocaleAndSource: selected.bytesByLocaleAndSource,
      totalBytes: Object.values(selected.bytesByLocale).reduce((sum, value) => sum + value, 0),
      maxMergesRequested: config.maxMerges,
      mergesLearned: merges.length,
      minPairFrequency: config.minPairFrequency,
      maxBytesPerLocale: config.maxBytesPerLocale,
      maxBytesPerDocument: config.maxBytesPerDocument
    },
    privacy: { sourceTextIncluded: false, documentIdsIncluded: false }
  };
}

function tokenizeToStrings(text, tokenizer) {
  invariant(tokenizer?.tokenizerId === "DATA30-MULTILINGUAL-BYTE-BPE" &&
    tokenizer.byteFallback === true && Array.isArray(tokenizer.merges) &&
    Array.isArray(tokenizer.vocabulary) && Array.isArray(tokenizer.characterTokens),
    "tokenizer byte-BPE inválido.");
  const normalized = normalizeText(text);
  const characterTokens = new Set(tokenizer.characterTokens);
  let byteFallbackCodePoints = 0;
  let sequence = [];
  for (const character of Array.from(normalized)) {
    const bytes = encoder.encode(character);
    const characterToken = Array.from(bytes, value => value.toString(16).padStart(2, "0")).join("");
    if (characterTokens.has(characterToken)) {
      sequence.push(characterToken);
    } else {
      byteFallbackCodePoints += 1;
      for (const value of bytes) sequence.push(value.toString(16).padStart(2, "0"));
    }
  }
  for (const merge of tokenizer.merges) sequence = mergePair(sequence, merge.left, merge.right, merge.token);
  return { tokens: sequence, byteFallbackCodePoints, codePoints: Array.from(normalized).length };
}

export function encodeMultilingualByteBpe(text, tokenizer) {
  const encoded = tokenizeToStrings(text, tokenizer);
  const ids = new Map(tokenizer.vocabulary.map((token, index) => [token, index]));
  return encoded.tokens.map(token => {
    const id = ids.get(token);
    invariant(id !== undefined, "token fuera del vocabulario sin respaldo de bytes.");
    return id;
  });
}
export function decodeMultilingualByteBpe(tokenIds, tokenizer) {
  invariant(tokenizer?.tokenizerId === "DATA30-MULTILINGUAL-BYTE-BPE" &&
    Array.isArray(tokenizer.vocabulary) && Array.isArray(tokenIds), "entrada de decodificación byte-BPE inválida.");
  const bytes = [];
  for (const id of tokenIds) {
    invariant(Number.isSafeInteger(id) && id >= 0 && id < tokenizer.vocabulary.length, "ID de token fuera de rango.");
    const token = tokenizer.vocabulary[id];
    invariant(typeof token === "string" && token.length > 0 && token.length % 2 === 0 && /^[a-f0-9]+$/u.test(token),
      "token de bytes inválido.");
    for (let offset = 0; offset < token.length; offset += 2) bytes.push(Number.parseInt(token.slice(offset, offset + 2), 16));
  }
  return decoder.decode(Uint8Array.from(bytes));
}

export function evaluateMultilingualByteBpeCoverage(tokenizer, documents) {
  invariant(Array.isArray(documents) && documents.length > 0, "se requieren documentos de evaluación.");
  const groups = new Map();
  for (const document of documents) {
    invariant(document && typeof document.text === "string" &&
      typeof document.language === "string" && typeof document.variant === "string",
      "documento de evaluación inválido.");
    const locale = document.language + "/" + document.variant;
    const encoded = tokenizeToStrings(document.text, tokenizer);
    const byteLength = encoder.encode(normalizeText(document.text)).length;
    const state = groups.get(locale) ?? {
      documents: 0, utf8Bytes: 0, codePoints: 0, tokens: 0, byteFallbackCodePoints: 0
    };
    state.documents += 1;
    state.utf8Bytes += byteLength;
    state.codePoints += encoded.codePoints;
    state.tokens += encoded.tokens.length;
    state.byteFallbackCodePoints += encoded.byteFallbackCodePoints;
    groups.set(locale, state);
  }
  return Object.fromEntries([...groups].sort(([a], [b]) => a.localeCompare(b)).map(([locale, state]) => [
    locale, {
      ...state,
      bytesPerToken: state.tokens ? state.utf8Bytes / state.tokens : 0,
      tokensPerCodePoint: state.codePoints ? state.tokens / state.codePoints : 0,
      byteFallbackRate: state.codePoints ? state.byteFallbackCodePoints / state.codePoints : 0
    }
  ]));
}
