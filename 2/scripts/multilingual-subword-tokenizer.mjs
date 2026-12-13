import { createHash } from "node:crypto";
import { getNeuralCharacterSourceFamily } from "./neural-character-language-model.mjs";
const BOS = "<BOS>";
const UNK = "<UNK>";
const EOS = "<EOS>";

function codepoints(value) { return Array.from(value); }
function hex(value) { return Array.from(value).map(char => char.codePointAt(0).toString(16)).join("-"); }
function pairKey(left, right) { return left + "\u0001" + right; }
function invariant(condition, message) { if (!condition) throw new TypeError(message); }
function stableDocumentOrderKey(document) {
  const textHash = createHash("sha256").update(document.text.normalize("NFC"), "utf8").digest("hex");
  const identity = [document.language, document.variant, document.sourceId ?? "unspecified", document.documentId ?? document.sourceRecordId ?? "", textHash].join("\u0000");
  return createHash("sha256").update("DATA30-BPE-SAMPLE-v1\u0000" + identity, "utf8").digest("hex") + "\u0000" + identity;
}


/**
 * Select a deterministic, language-balanced tokenizer training sample.
 * Each base language receives the same maximum budget; exact variants are
 * visited round-robin so a language with many locale tags cannot dominate.
 */
export function selectBalancedTokenizerDocuments(documents, options = {}) {
  invariant(Array.isArray(documents), "Se requiere una lista de documentos.");
  const maxPerLanguage = options.maxPerLanguage ?? 48;
  invariant(Number.isSafeInteger(maxPerLanguage) && maxPerLanguage > 0 && maxPerLanguage <= 4096,
    "maxPerLanguage debe estar entre 1 y 4096.");
  const byLanguage = new Map();
  for (const document of documents) {
    invariant(document && typeof document.text === "string" &&
      typeof document.language === "string" && typeof document.variant === "string",
    "Cada documento debe incluir texto, idioma base y variante.");
    if (!byLanguage.has(document.language)) byLanguage.set(document.language, new Map());
    const variants = byLanguage.get(document.language);
    if (!variants.has(document.variant)) variants.set(document.variant, []);
    variants.get(document.variant).push(document);
  }
  const selected = [];
  for (const language of [...byLanguage.keys()].sort()) {
    const variants = [...byLanguage.get(language).entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([, rows]) => {
        // Balance provenance families before individual source IDs. Without
        // this hierarchy, many project shards collectively outvote one
        // licensed external corpus in the tokenizer's language budget.
        const byFamily = new Map();
        // Stable hash ordering removes upstream file/ID ordering bias.
        // The same input set yields the same sample regardless of shard order.
        const stableRows = rows.map((document, inputIndex) => ({
          document,
          inputIndex,
          orderKey: stableDocumentOrderKey(document)
        })).sort((left, right) =>
          left.orderKey.localeCompare(right.orderKey) ||
          left.inputIndex - right.inputIndex)
          .map(item => item.document);
        for (const row of stableRows) {
          const source = row.sourceId ?? "unspecified";
          const family = getNeuralCharacterSourceFamily(source);
          if (!byFamily.has(family)) byFamily.set(family, new Map());
          const bySource = byFamily.get(family);
          if (!bySource.has(source)) bySource.set(source, []);
          bySource.get(source).push(row);
        }
        const familyStreams = new Map();
        for (const [family, bySource] of [...byFamily].sort(([left], [right]) =>
          left.localeCompare(right))) {
          const sourceIds = [...bySource.keys()].sort();
          const stream = [];
          for (let cursor = 0; ; cursor += 1) {
            let added = false;
            for (const sourceId of sourceIds) {
              const row = bySource.get(sourceId)[cursor];
              if (row) { stream.push(row); added = true; }
            }
            if (!added) break;
          }
          familyStreams.set(family, stream);
        }
        const families = [...familyStreams.keys()].sort();
        const interleaved = [];
        for (let cursor = 0; ; cursor += 1) {
          let added = false;
          for (const family of families) {
            const row = familyStreams.get(family)[cursor];
            if (row) { interleaved.push(row); added = true; }
          }
          if (!added) break;
        }
        return interleaved;
      });
    const cursors = variants.map(() => 0);
    let remaining = Math.min(maxPerLanguage, variants.reduce((sum, rows) => sum + rows.length, 0));
    while (remaining > 0) {
      let progressed = false;
      for (let index = 0; index < variants.length && remaining > 0; index += 1) {
        const cursor = cursors[index];
        if (cursor >= variants[index].length) continue;
        selected.push(variants[index][cursor]);
        cursors[index] += 1;
        remaining -= 1;
        progressed = true;
      }
      if (!progressed) break;
    }
  }
  return selected;
}

function byteSymbols(value) {
  return [...new TextEncoder().encode(value)].map(byte => "b:" + byte.toString(16).padStart(2, "0"));
}

/**
 * Deterministic multilingual character-BPE tokenizer with UTF-8 byte fallback.
 * Common Unicode code points are the base alphabet; frequent adjacent pairs are
 * merged into sublexical units. Unseen code points remain losslessly encodable.
 */
export function trainMultilingualSubwordTokenizer(documents, options = {}) {
  invariant(Array.isArray(documents) && documents.length > 0 &&
    documents.every(item => item && typeof item.text === "string" && item.text.length > 0),
  "Se requieren documentos de entrenamiento no vacíos.");
  const maxVocabulary = options.maxVocabulary ?? 2048;
  const maxMergeOperations = options.maxMergeOperations ?? 1024;
  const minPairFrequency = options.minPairFrequency ?? 2;
  invariant(Number.isSafeInteger(maxVocabulary) && maxVocabulary >= 300 && maxVocabulary <= 8192,
    "maxVocabulary debe estar entre 300 y 8192.");
  invariant(Number.isSafeInteger(maxMergeOperations) && maxMergeOperations >= 0 && maxMergeOperations <= 8000,
    "maxMergeOperations fuera de rango.");
  invariant(Number.isSafeInteger(minPairFrequency) && minPairFrequency >= 2,
    "minPairFrequency debe ser al menos 2.");

  const charCounts = new Map();
  const charCountsByLanguage = new Map();
  for (const document of documents) {
    const language = document.language || "und";
    if (!charCountsByLanguage.has(language)) charCountsByLanguage.set(language, new Map());
    const languageCounts = charCountsByLanguage.get(language);
    for (const character of codepoints(document.text)) {
      charCounts.set(character, (charCounts.get(character) ?? 0) + 1);
      languageCounts.set(character, (languageCounts.get(character) ?? 0) + 1);
    }
  }
  // Each base language contributes one normalized vote to character ranking.
  // Raw token frequency otherwise lets a few long/high-volume languages
  // monopolize the shared alphabet and pushes low-resource scripts to bytes.
  const characterScores = new Map();
  for (const languageCounts of charCountsByLanguage.values()) {
    const total = [...languageCounts.values()].reduce((sum, count) => sum + count, 0);
    for (const [character, count] of languageCounts) {
      characterScores.set(character, (characterScores.get(character) ?? 0) + count / Math.max(1, total));
    }
  }
  const fixedCount = 3 + 256;
  // Reserve explicit capacity for merges; otherwise a corpus with more unique
  // code points than the vocabulary budget silently leaves zero room for BPE.
  const mergeCapacity = Math.min(maxMergeOperations, Math.max(0, maxVocabulary - fixedCount - 1));
  const charBudget = Math.max(0, maxVocabulary - fixedCount - mergeCapacity);
  const rankedCharacters = [...charCounts.keys()].sort((a, b) =>
    (characterScores.get(b) ?? 0) - (characterScores.get(a) ?? 0) || a.localeCompare(b));
  const scriptGroup = character => {
    const point = character.codePointAt(0);
    if ((point >= 0x0041 && point <= 0x024f) || (point >= 0x1e00 && point <= 0x1eff)) return "latin";
    if ((point >= 0x3400 && point <= 0x9fff) || (point >= 0xf900 && point <= 0xfaff) ||
        (point >= 0x20000 && point <= 0x2fa1f)) return "han";
    if ((point >= 0x3040 && point <= 0x30ff) || (point >= 0x31f0 && point <= 0x31ff) ||
        (point >= 0xff65 && point <= 0xff9f)) return "kana";
    if ((point >= 0x1100 && point <= 0x11ff) || (point >= 0x3130 && point <= 0x318f) ||
        (point >= 0xac00 && point <= 0xd7af)) return "hangul";
    if (point <= 0x0040 || (point >= 0x2000 && point <= 0x206f) ||
        (point >= 0x3000 && point <= 0x303f)) return "common-inherited";
    return "other-script";
  };
  const scriptShares = {
    han: 0.16, kana: 0.06, hangul: 0.10,
    "other-script": 0.30, latin: 0.28, "common-inherited": 0.10
  };
  const allocationOrder = ["han", "kana", "hangul", "other-script", "latin", "common-inherited"];
  const scriptGroups = new Map(allocationOrder.map(group => [group, []]));
  for (const character of rankedCharacters) scriptGroups.get(scriptGroup(character)).push(character);
  const quotas = Object.fromEntries(Object.entries(scriptShares).map(([group, share]) =>
    [group, Math.floor(charBudget * share)]));
  let unallocated = charBudget - Object.values(quotas).reduce((sum, quota) => sum + quota, 0);
  for (const group of allocationOrder) {
    if (unallocated <= 0) break;
    quotas[group] += 1;
    unallocated -= 1;
  }
  const selectedCharacterSet = new Set();
  for (const group of allocationOrder) {
    for (const character of scriptGroups.get(group).slice(0, quotas[group])) selectedCharacterSet.add(character);
  }
  for (const character of rankedCharacters) {
    if (selectedCharacterSet.size >= charBudget) break;
    selectedCharacterSet.add(character);
  }
  const selectedByScript = Object.fromEntries(allocationOrder.map(group =>
    [group, [...selectedCharacterSet].filter(character => scriptGroup(character) === group).length]));
  const selectedCharacters = [...selectedCharacterSet].sort((a, b) =>
    (characterScores.get(b) ?? 0) - (characterScores.get(a) ?? 0) || a.localeCompare(b));
  const charTokens = new Map(selectedCharacters.map(character => [character, "c:" + hex(character)]));
  const sequences = documents.map(document => codepoints(document.text).map(character =>
    charTokens.get(character) ?? byteSymbols(character)).flat());
  const merges = [];
  const tokenText = Object.fromEntries(selectedCharacters.map(character => ["c:" + hex(character), character]));
  let nextMergeIndex = 0;

  while (merges.length < maxMergeOperations && 3 + 256 + selectedCharacters.length + merges.length < maxVocabulary) {
    const countsByLanguage = new Map();
    for (let documentIndex = 0; documentIndex < sequences.length; documentIndex += 1) {
      const language = documents[documentIndex].language || "und";
      if (!countsByLanguage.has(language)) countsByLanguage.set(language, new Map());
      const counts = countsByLanguage.get(language);
      const sequence = sequences[documentIndex];
      for (let index = 0; index + 1 < sequence.length; index += 1) {
        const left = sequence[index], right = sequence[index + 1];
        if (!left.startsWith("c:") && !left.startsWith("m:")) continue;
        if (!right.startsWith("c:") && !right.startsWith("m:")) continue;
        const key = pairKey(left, right);
        const item = counts.get(key);
        if (item) item.count += 1;
        else counts.set(key, { left, right, count: 1 });
      }
    }
    const aggregate = new Map();
    for (const counts of countsByLanguage.values()) {
      const total = [...counts.values()].reduce((sum, item) => sum + item.count, 0);
      for (const [key, item] of counts) {
        const current = aggregate.get(key) ?? { left: item.left, right: item.right, count: 0, score: 0 };
        current.count += item.count;
        current.score += item.count / Math.max(1, total);
        aggregate.set(key, current);
      }
    }
    const best = [...aggregate.entries()].sort((a, b) =>
      b[1].score - a[1].score || b[1].count - a[1].count || a[0].localeCompare(b[0]))[0];
    if (!best || best[1].count < minPairFrequency) break;
    const merged = "m:" + String(nextMergeIndex++).padStart(6, "0");
    const merge = { left: best[1].left, right: best[1].right, token: merged, frequency: best[1].count,
      languageBalancedScore: best[1].score };
    merges.push(merge);
    tokenText[merged] = (tokenText[merge.left] ?? "") + (tokenText[merge.right] ?? "");
    for (const sequence of sequences) {
      const updated = [];
      for (let index = 0; index < sequence.length; index += 1) {
        if (index + 1 < sequence.length && sequence[index] === merge.left && sequence[index + 1] === merge.right) {
          updated.push(merged);
          index += 1;
        } else updated.push(sequence[index]);
      }
      sequence.splice(0, sequence.length, ...updated);
    }
  }

  const vocabulary = [BOS, UNK, EOS,
    ...Array.from({ length: 256 }, (_, byte) => "b:" + byte.toString(16).padStart(2, "0")),
    ...selectedCharacters.map(character => charTokens.get(character)),
    ...merges.map(item => item.token)];
  return {
    format: "data30-multilingual-character-bpe-byte-fallback",
    version: "0.3.0-experimental",
    vocabulary,
    merges,
    tokenText,
    training: {
      documents: documents.length,
      distinctCodepoints: charCounts.size,
      characterTokens: selectedCharacters.length,
      byteFallbackTokens: 256,
      mergeOperations: merges.length,
      maxVocabulary,
      mergeCapacity,
      balancingStrategy: "per-language-normalized-bpe-pairs-with-script-stratified-character-budget-v3",
      characterAllocationByScript: selectedByScript,
      characterAllocationShares: scriptShares,
      observedLanguages: [...new Set(documents.map(item => item.language).filter(Boolean))].sort(),
      observedVariants: [...new Set(documents.map(item => item.variant).filter(Boolean))].sort()
    }
  };
}

export function encodeMultilingualSubwordText(tokenizer, text, options = {}) {
  invariant(tokenizer?.format === "data30-multilingual-character-bpe-byte-fallback" && typeof text === "string",
    "Tokenizer o texto inválido.");
  const tokenIds = new Map(tokenizer.vocabulary.map((token, index) => [token, index]));
  let symbols = codepoints(text).flatMap(character => {
    const token = "c:" + hex(character);
    return tokenIds.has(token) ? [token] : byteSymbols(character);
  });
  for (const merge of tokenizer.merges) {
    const updated = [];
    for (let index = 0; index < symbols.length; index += 1) {
      if (index + 1 < symbols.length && symbols[index] === merge.left && symbols[index + 1] === merge.right) {
        updated.push(merge.token);
        index += 1;
      } else updated.push(symbols[index]);
    }
    symbols = updated;
  }
  const ids = symbols.map(token => tokenIds.get(token));
  invariant(ids.every(Number.isSafeInteger), "La codificación produjo un token no registrado.");
  if (options.addSpecialTokens === false) return ids;
  return [0, ...ids, 2];
}

export function decodeMultilingualSubwordTokens(tokenizer, ids) {
  invariant(tokenizer?.format === "data30-multilingual-character-bpe-byte-fallback" && Array.isArray(ids),
    "Tokenizer o IDs inválidos.");
  const bytes = [];
  let output = "";
  const flushBytes = () => {
    if (bytes.length) { output += new TextDecoder("utf-8", { fatal: false }).decode(new Uint8Array(bytes)); bytes.length = 0; }
  };
  for (const id of ids) {
    invariant(Number.isSafeInteger(id) && id >= 0 && id < tokenizer.vocabulary.length, "ID fuera del vocabulario.");
    const token = tokenizer.vocabulary[id];
    if (token === BOS || token === EOS || token === UNK) continue;
    if (token.startsWith("b:")) { bytes.push(Number.parseInt(token.slice(2), 16)); continue; }
    flushBytes();
    output += tokenizer.tokenText[token] ?? "";
  }
  flushBytes();
  return output;
}
