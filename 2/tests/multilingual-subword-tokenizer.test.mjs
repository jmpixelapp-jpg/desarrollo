import test from "node:test";
import assert from "node:assert/strict";
import {
  trainMultilingualSubwordTokenizer,
  createMultilingualSubwordEncoder,
  encodeMultilingualSubwordText,
  decodeMultilingualSubwordTokens,
  selectBalancedTokenizerDocuments
} from "../scripts/multilingual-subword-tokenizer.mjs";

function encodeWithSequentialReference(tokenizer, text, options = {}) {
  const tokenIds = new Map(tokenizer.vocabulary.map((token, index) => [token, index]));
  let symbols = [];
  for (const character of text) {
    const codepointToken = "c:" + Array.from(character)
      .map(value => value.codePointAt(0).toString(16)).join("-");
    if (tokenIds.has(codepointToken)) symbols.push(codepointToken);
    else symbols.push(...Array.from(new TextEncoder().encode(character),
      byte => "b:" + byte.toString(16).padStart(2, "0")));
  }
  for (const merge of tokenizer.merges) {
    const updated = [];
    for (let index = 0; index < symbols.length; index += 1) {
      if (index + 1 < symbols.length &&
          symbols[index] === merge.left && symbols[index + 1] === merge.right) {
        updated.push(merge.token);
        index += 1;
      } else updated.push(symbols[index]);
    }
    symbols = updated;
  }
  const ids = symbols.map(token => tokenIds.get(token));
  return options.addSpecialTokens === false ? ids : [0, ...ids, 2];
}

test("reusable BPE encoder matches the public API across scripts and byte fallback", () => {
  const documents = [
    { text: "the archive keeps a record", language: "en", variant: "en" },
    { text: "la niña encontró una carta", language: "es", variant: "es" },
    { text: "作者打开了旧门", language: "zh", variant: "zh" },
    { text: "ภาษาไทยมีอักษรต่อเนื่อง", language: "th", variant: "th" },
    { text: "العربية مع التشكيل", language: "ar", variant: "ar" }
  ];
  const tokenizer = trainMultilingualSubwordTokenizer(documents, {
    maxVocabulary: 512, maxMergeOperations: 48, minPairFrequency: 2
  });
  const encoder = createMultilingualSubwordEncoder(tokenizer);
  assert.equal(Object.isFrozen(encoder), true);
  for (const sample of [
    "A letter from São Paulo — 2026!",
    "中文、日本語、한국어",
    "தமிழ் हिन्दी বাংলা اردو",
    "🧪🧬𐍈"
  ]) {
    const reused = encoder.encode(sample);
    const publicApi = encodeMultilingualSubwordText(tokenizer, sample);
    assert.deepEqual(reused, publicApi);
    assert.equal(decodeMultilingualSubwordTokens(tokenizer, reused), sample);
    const withoutSpecialTokens = encoder.encode(sample, { addSpecialTokens: false });
    assert.deepEqual(withoutSpecialTokens, publicApi.slice(1, -1));
  }
  assert.throws(() => createMultilingualSubwordEncoder({ format: "invalid" }), /codificador/u);
  assert.throws(() => encoder.encode(null), /texto inválido/u);
});

test("ranked BPE adjacency heap is byte-for-byte equivalent to sequential merge passes", () => {
  const repeatedAlphabet = Array.from({ length: 120 }, (_, index) =>
    String.fromCodePoint(0x0100 + index)).join("");
  const documents = [
    { text: repeatedAlphabet.repeat(2), language: "en", variant: "en" },
    { text: "a".repeat(200), language: "en", variant: "en" }
  ];
  const tokenizer = trainMultilingualSubwordTokenizer(documents, {
    maxVocabulary: 1024, maxMergeOperations: 140, minPairFrequency: 2
  });
  assert.ok(tokenizer.training.mergeOperations > 100);
  const probes = [
    ...documents.map(item => item.text),
    "a".repeat(199),
    documents[0].text + documents[1].text,
    "A letter from São Paulo — 2026! 🧪🧬",
    "中文、日本語、한국어, தமிழ், हिन्दी, বাংলা, اردو",
    "абвгдежз العربية فارسی עברית Ελληνικά українська",
    "กขคงจฉชซญฎ🙂𐍈".repeat(40),
    "the archive the archive the archive the archive"
  ];
  const encoder = createMultilingualSubwordEncoder(tokenizer);
  for (const sample of probes) {
    assert.deepEqual(encoder.encode(sample), encodeWithSequentialReference(tokenizer, sample),
      "the optimized merge scheduler must preserve the old left-to-right rank semantics");
    assert.deepEqual(encoder.encode(sample, { addSpecialTokens: false }),
      encodeWithSequentialReference(tokenizer, sample, { addSpecialTokens: false }));
  }
});

test("DATA-30 subword tokenizer roundtrips 30-script text and unseen Unicode through byte fallback", () => {
  const documents = [
    { text: "the quick brown fox jumps over the lazy dog", language: "en", variant: "en" },
    { text: "la niña recordó la canción", language: "es", variant: "es" },
    { text: "中文字符和日本語の文章", language: "zh", variant: "zh" },
    { text: "مرحبا بالعالم", language: "ar", variant: "ar" },
    { text: "বাংলা ভাষার লেখা தமிழ் உரை", language: "bn", variant: "bn" },
    { text: "한국어 문장과 русский текст", language: "ko", variant: "ko" }
  ];
  const tokenizer = trainMultilingualSubwordTokenizer(documents, {
    maxVocabulary: 512, maxMergeOperations: 100, minPairFrequency: 2
  });
  const sample = "la niña 🧪 中文 العربية தமிழ்";
  const encoded = encodeMultilingualSubwordText(tokenizer, sample);
  assert.equal(decodeMultilingualSubwordTokens(tokenizer, encoded), sample);
  assert.equal(tokenizer.training.byteFallbackTokens, 256);
  assert.ok(tokenizer.training.mergeOperations > 0);
  assert.ok(tokenizer.vocabulary.length <= 512);
});

test("DATA-30 byte fallback reuses UTF-8 encoding without changing exact roundtrips", () => {
  const tokenizer = trainMultilingualSubwordTokenizer([
    { text: "plain Latin alphabet and words ".repeat(20), language: "en", variant: "en" }
  ], { maxVocabulary: 300, maxMergeOperations: 0 });
  const sample = "தமிழ்中文🧪🧬𐍈";
  const encoded = encodeMultilingualSubwordText(tokenizer, sample, { addSpecialTokens: false });
  const byteCount = encoded.filter(id => tokenizer.vocabulary[id]?.startsWith("b:")).length;
  assert.ok(byteCount > 0, "unseen Unicode must take the explicit UTF-8 byte fallback");
  assert.equal(decodeMultilingualSubwordTokens(tokenizer, encoded), sample);
  assert.deepEqual(
    encodeMultilingualSubwordText(tokenizer, sample, { addSpecialTokens: false }),
    encoded,
    "repeated encoding must remain deterministic"
  );
});

test("DATA-30 subword tokenizer preserves exact Unicode when special tokens are disabled", () => {
  const tokenizer = trainMultilingualSubwordTokenizer([
    { text: "абвгдежз абвгдежз", language: "ru", variant: "ru" }
  ], { maxVocabulary: 400, maxMergeOperations: 20 });
  const sample = "абвгдежз🧬";
  const encoded = encodeMultilingualSubwordText(tokenizer, sample, { addSpecialTokens: false });
  assert.equal(decodeMultilingualSubwordTokens(tokenizer, encoded), sample);
  assert.equal(tokenizer.vocabulary[0], "<BOS>");
  assert.equal(tokenizer.vocabulary[1], "<UNK>");
  assert.equal(tokenizer.vocabulary[2], "<EOS>");
});

test("DATA-30 tokenizer sampling gives equal base-language budgets and round-robins exact variants", () => {
  const documents = [];
  for (let index = 0; index < 100; index += 1) {
    documents.push({ text: "en base " + index, language: "en", variant: "en" });
    documents.push({ text: "en US " + index, language: "en", variant: "en-US" });
    documents.push({ text: "en GB " + index, language: "en", variant: "en-GB" });
  }
  for (let index = 0; index < 100; index += 1) {
    documents.push({ text: "ta base " + index, language: "ta", variant: "ta" });
  }
  const selected = selectBalancedTokenizerDocuments(documents, { maxPerLanguage: 48 });
  const byLanguage = new Map();
  const byVariant = new Map();
  for (const item of selected) {
    byLanguage.set(item.language, (byLanguage.get(item.language) ?? 0) + 1);
    byVariant.set(item.variant, (byVariant.get(item.variant) ?? 0) + 1);
  }
  assert.deepEqual([...byLanguage.entries()].sort(), [["en", 48], ["ta", 48]]);
  assert.deepEqual([...byVariant.entries()].sort(), [["en", 16], ["en-GB", 16], ["en-US", 16], ["ta", 48]]);
});

test("reserves BPE merge slots when unique Unicode code points exceed vocabulary capacity", () => {
  const diverse = Array.from({ length: 300 }, (_, index) => String.fromCodePoint(0x4E00 + index)).join("");
  const repeated = "multilingualcommonphrase".repeat(4);
  const tokenizer = trainMultilingualSubwordTokenizer([
    { text: diverse + repeated + repeated, language: "zh", variant: "zh" },
    { text: repeated + repeated, language: "en", variant: "en" }
  ], { maxVocabulary: 300, maxMergeOperations: 20, minPairFrequency: 2 });
  assert.equal(tokenizer.training.mergeCapacity, 20);
  assert.ok(tokenizer.training.mergeOperations > 0);
  assert.ok(tokenizer.training.mergeOperations <= 20);
  assert.ok(tokenizer.vocabulary.length <= 300);
  const sample = "multilingualcommonphrase🧪漢";
  assert.equal(
    decodeMultilingualSubwordTokens(tokenizer, encodeMultilingualSubwordText(tokenizer, sample)),
    sample
  );
});


test("DATA-30 reserves shared vocabulary capacity for low-resource scripts under severe length imbalance", () => {
  const dominant = ("abcdefghijklmnopqrstuvwxyz ".repeat(400));
  const lowResource = "กขคงจฉชซญฎ";
  const tokenizer = trainMultilingualSubwordTokenizer([
    { text: dominant, language: "en", variant: "en" },
    { text: lowResource, language: "th", variant: "th" }
  ], { maxVocabulary: 300, maxMergeOperations: 20, minPairFrequency: 2 });

  const thaiCharacterTokens = lowResource.split("").map(character =>
    "c:" + Array.from(character).map(value => value.codePointAt(0).toString(16)).join("-"));
  assert.ok(thaiCharacterTokens.some(token => tokenizer.vocabulary.includes(token)),
    "El idioma con menos caracteres no debe perder todo su alfabeto por la longitud del corpus dominante.");
  assert.equal(
    tokenizer.training.balancingStrategy,
    "per-language-normalized-bpe-pairs-with-active-script-stratified-character-budget-v4"
  );
  const sample = "ภาษาไทยและ English 🧪";
  assert.equal(
    decodeMultilingualSubwordTokens(tokenizer, encodeMultilingualSubwordText(tokenizer, sample)),
    sample
  );
});


test("DATA-30 reserves direct alphabet tokens independently for active low-resource writing systems", () => {
  const samples = [
    ["cyrillic", "ЖЗИЙК"],
    ["greek", "ΩΨΧΦΘ"],
    ["hebrew", "אבגדה"],
    ["arabic", "ابتثج"],
    ["devanagari", "अआइईउ"],
    ["bengali", "অআইঈউ"],
    ["tamil", "அஆஇஈஉ"],
    ["thai", "กขคงจ"],
    ["indic-other", "કખગઘઙ"]
  ];
  const latin = "abcdefghijklmnopqrstuvwxyz ".repeat(800);
  const documents = [
    { text: latin, language: "en", variant: "en" },
    ...samples.map(([script, text]) => ({
      text: (text + " ").repeat(8), language: script, variant: script
    }))
  ];
  const tokenizer = trainMultilingualSubwordTokenizer(documents, {
    maxVocabulary: 512, maxMergeOperations: 40, minPairFrequency: 2
  });
  const tokens = new Set(tokenizer.vocabulary);
  for (const [script, text] of samples) {
    const characters = Array.from(text);
    assert.ok(characters.some(character => tokens.has(
      "c:" + Array.from(character).map(value => value.codePointAt(0).toString(16)).join("-")
    )), script + " must receive direct character-token capacity instead of relying entirely on UTF-8 byte fallback");
    assert.ok(tokenizer.training.characterAllocationByScript[script] > 0,
      script + " must appear in the tokenizer allocation receipt");
  }
  assert.equal(
    tokenizer.training.balancingStrategy,
    "per-language-normalized-bpe-pairs-with-active-script-stratified-character-budget-v4"
  );
  assert.equal(
    Object.values(tokenizer.training.characterAllocationByScript).reduce((sum, count) => sum + count, 0),
    tokenizer.training.characterTokens
  );
});


test("DATA-30 allocates direct character tokens across Latin, non-Latin and common Unicode groups", () => {
  const latin = "abcdefghijklmnopqrstuvwxyz".repeat(20);
  const nonLatin = "ภาษาไทย中文日本語かなカナ한국어العربيةБългарскиहिन्दीதமிழ்Հայերեն".repeat(20);
  const common = "  .,!?—()0123456789".repeat(20);
  const tokenizer = trainMultilingualSubwordTokenizer([
    { text: latin + common, language: "en", variant: "en" },
    { text: nonLatin + common, language: "th", variant: "th" }
  ], { maxVocabulary: 512, maxMergeOperations: 40, minPairFrequency: 2 });
  const allocation = tokenizer.training.characterAllocationByScript;
  assert.ok(allocation.latin > 0);
  assert.ok(allocation.han > 0);
  assert.ok(allocation.kana > 0);
  assert.ok(allocation.hangul > 0);
  assert.ok(allocation["other-script"] > 0);
  assert.ok(allocation["common-inherited"] > 0);
  assert.equal(
    Object.values(allocation).reduce((sum, count) => sum + count, 0),
    tokenizer.training.characterTokens
  );
  const sample = "English ภาษาไทย 中文 日本語 한국어 العربية हिन्दी தமிழ் — 2026!";
  assert.equal(
    decodeMultilingualSubwordTokens(tokenizer, encodeMultilingualSubwordText(tokenizer, sample)),
    sample
  );
});


test("balanced tokenizer sampling interleaves original and licensed external sources", () => {
  const documents = [];
  for (let index = 0; index < 20; index += 1) {
    documents.push({ text: "original source document " + index, language: "en", variant: "en", sourceId: "AREA2-DATA30-PROJECT-ORIGINAL" });
  }
  for (let index = 0; index < 20; index += 1) {
    documents.push({ text: "licensed external document " + index, language: "en", variant: "en", sourceId: "tatoeba-cc0" });
  }
  for (let index = 0; index < 20; index += 1) {
    documents.push({ text: "reviewed book text " + index, language: "en", variant: "en", sourceId: "wikimedia-wikisource" });
  }
  const selected = selectBalancedTokenizerDocuments(documents, { maxPerLanguage: 9 });
  assert.equal(selected.length, 9);
  assert.deepEqual(
    [...new Set(selected.map(item => item.sourceId))].sort(),
    ["AREA2-DATA30-PROJECT-ORIGINAL", "tatoeba-cc0", "wikimedia-wikisource"]
  );
  const external = selected.filter(item => item.sourceId !== "AREA2-DATA30-PROJECT-ORIGINAL");
  const project = selected.filter(item => item.sourceId === "AREA2-DATA30-PROJECT-ORIGINAL");
  assert.equal(external.length, 5);
  assert.equal(project.length, 4);
  assert.equal(selected[0].sourceId, "tatoeba-cc0");
  assert.equal(selected[1].sourceId, "AREA2-DATA30-PROJECT-ORIGINAL");
});



test("tokenizer selection balances source families before numerous project shards", () => {
  const documents = [];
  for (const sourceId of [
    "AREA2-DATA30-SHARD-A",
    "AREA2-DATA30-SHARD-B",
    "AREA2-DATA30-SHARD-C"
  ]) {
    for (let index = 0; index < 12; index += 1) {
      documents.push({
        text: "project shard " + sourceId + " document " + index,
        language: "en", variant: "en", sourceId
      });
    }
  }
  for (let index = 0; index < 36; index += 1) {
    documents.push({
      text: "licensed external Tatoeba sentence " + index,
      language: "en", variant: "en", sourceId: "tatoeba-cc0"
    });
  }
  const selected = selectBalancedTokenizerDocuments(documents, { maxPerLanguage: 24 });
  const byFamily = selected.reduce((counts, item) => {
    const family = item.sourceId.startsWith("AREA2-") ? "project-original" : "licensed-external";
    counts[family] = (counts[family] ?? 0) + 1;
    return counts;
  }, {});
  assert.equal(selected.length, 24);
  assert.deepEqual(byFamily, { "licensed-external": 12, "project-original": 12 });
  for (const sourceId of ["AREA2-DATA30-SHARD-A", "AREA2-DATA30-SHARD-B",
    "AREA2-DATA30-SHARD-C", "tatoeba-cc0"]) {
    assert.ok(selected.some(item => item.sourceId === sourceId));
  }
});

test("DATA-30 expanded 4096-token BPE vocabulary reduces UTF-8 byte fallback for CJK scripts", () => {
  const han = Array.from({ length: 1800 }, (_, index) => String.fromCodePoint(0x4E00 + index)).join("");
  const kana = Array.from({ length: 420 }, (_, index) => String.fromCodePoint(0x3041 + index)).join("");
  const hangul = Array.from({ length: 720 }, (_, index) => String.fromCodePoint(0xAC00 + index)).join("");
  const training = [
    { text: (han + " ").repeat(3), language: "zh", variant: "zh" },
    { text: (kana + " ").repeat(3), language: "ja", variant: "ja" },
    { text: (hangul + " ").repeat(3), language: "ko", variant: "ko" },
    { text: ("common latin vocabulary and punctuation ").repeat(80), language: "en", variant: "en" }
  ];
  const baseline = trainMultilingualSubwordTokenizer(training, {
    maxVocabulary: 2048, maxMergeOperations: 256, minPairFrequency: 2
  });
  const expanded = trainMultilingualSubwordTokenizer(training, {
    maxVocabulary: 4096, maxMergeOperations: 256, minPairFrequency: 2
  });
  const probes = [
    { text: han, language: "zh", variant: "zh" },
    { text: kana, language: "ja", variant: "ja" },
    { text: hangul, language: "ko", variant: "ko" }
  ];
  const fallbackTokens = (tokenizer, text) =>
    encodeMultilingualSubwordText(tokenizer, text, { addSpecialTokens: false })
      .filter(id => tokenizer.vocabulary[id]?.startsWith("b:")).length;
  const baselineFallback = probes.reduce((sum, item) => sum + fallbackTokens(baseline, item.text), 0);
  const expandedFallback = probes.reduce((sum, item) => sum + fallbackTokens(expanded, item.text), 0);

  assert.equal(baseline.training.mergeCapacity, 256);
  assert.equal(expanded.training.mergeCapacity, 256);
  assert.equal(expanded.training.maxVocabulary, 4096);
  assert.ok(expanded.training.characterTokens > baseline.training.characterTokens);
  assert.ok(expandedFallback < baselineFallback,
    "additional direct character IDs should reduce byte fallback on the same CJK probes");
  for (const item of probes) {
    const ids = encodeMultilingualSubwordText(expanded, item.text, { addSpecialTokens: false });
    assert.equal(decodeMultilingualSubwordTokens(expanded, ids), item.text);
  }
});


test("DATA-30 BPE compacts very long Unicode sequences without argument spreading", () => {
  const longText = "ab".repeat(150_000);
  const tokenizer = trainMultilingualSubwordTokenizer([
    { text: longText, language: "en", variant: "en", sourceId: "stress-long-sequence" }
  ], { maxVocabulary: 300, maxMergeOperations: 1, minPairFrequency: 2 });
  assert.equal(tokenizer.training.mergeOperations, 1);
  assert.ok(tokenizer.vocabulary.length <= 300);
  const encoded = encodeMultilingualSubwordText(tokenizer, longText, { addSpecialTokens: false });
  assert.equal(decodeMultilingualSubwordTokens(tokenizer, encoded), longText);
});

  const latin = "abcdefghijklmnopqrstuvwxyz".repeat(20);
  const nonLatin = "ภาษาไทย中文日本語かなカナ한국어العربيةБългарскиहिन्दीதமிழ்Հայերեն".repeat(20);
  const common = "  .,!?—()0123456789".repeat(20);
  const tokenizer = trainMultilingualSubwordTokenizer([
    { text: latin + common, language: "en", variant: "en" },
    { text: nonLatin + common, language: "th", variant: "th" }
  ], { maxVocabulary: 512, maxMergeOperations: 40, minPairFrequency: 2 });
  const allocation = tokenizer.training.characterAllocationByScript;
  assert.ok(allocation.latin > 0);
  assert.ok(allocation.han > 0);
  assert.ok(allocation.kana > 0);
  assert.ok(allocation.hangul > 0);
  assert.ok(allocation["other-script"] > 0);
  assert.ok(allocation["common-inherited"] > 0);
  assert.equal(
    Object.values(allocation).reduce((sum, count) => sum + count, 0),
    tokenizer.training.characterTokens
  );
  const sample = "English ภาษาไทย 中文 日本語 한국어 العربية हिन्दी தமிழ் — 2026!";
  assert.equal(
    decodeMultilingualSubwordTokens(tokenizer, encodeMultilingualSubwordText(tokenizer, sample)),
    sample
  );
});


test("balanced tokenizer sampling interleaves original and licensed external sources", () => {
  const documents = [];
  for (let index = 0; index < 20; index += 1) {
    documents.push({ text: "original source document " + index, language: "en", variant: "en", sourceId: "AREA2-DATA30-PROJECT-ORIGINAL" });
  }
  for (let index = 0; index < 20; index += 1) {
    documents.push({ text: "licensed external document " + index, language: "en", variant: "en", sourceId: "tatoeba-cc0" });
  }
  for (let index = 0; index < 20; index += 1) {
    documents.push({ text: "reviewed book text " + index, language: "en", variant: "en", sourceId: "wikimedia-wikisource" });
  }
  const selected = selectBalancedTokenizerDocuments(documents, { maxPerLanguage: 9 });
  assert.equal(selected.length, 9);
  assert.deepEqual(
    [...new Set(selected.map(item => item.sourceId))].sort(),
    ["AREA2-DATA30-PROJECT-ORIGINAL", "tatoeba-cc0", "wikimedia-wikisource"]
  );
  const external = selected.filter(item => item.sourceId !== "AREA2-DATA30-PROJECT-ORIGINAL");
  const project = selected.filter(item => item.sourceId === "AREA2-DATA30-PROJECT-ORIGINAL");
  assert.equal(external.length, 5);
  assert.equal(project.length, 4);
  assert.equal(selected[0].sourceId, "tatoeba-cc0");
  assert.equal(selected[1].sourceId, "AREA2-DATA30-PROJECT-ORIGINAL");
});



test("tokenizer selection balances source families before numerous project shards", () => {
  const documents = [];
  for (const sourceId of [
    "AREA2-DATA30-SHARD-A",
    "AREA2-DATA30-SHARD-B",
    "AREA2-DATA30-SHARD-C"
  ]) {
    for (let index = 0; index < 12; index += 1) {
      documents.push({
        text: "project shard " + sourceId + " document " + index,
        language: "en", variant: "en", sourceId
      });
    }
  }
  for (let index = 0; index < 36; index += 1) {
    documents.push({
      text: "licensed external Tatoeba sentence " + index,
      language: "en", variant: "en", sourceId: "tatoeba-cc0"
    });
  }
  const selected = selectBalancedTokenizerDocuments(documents, { maxPerLanguage: 24 });
  const byFamily = selected.reduce((counts, item) => {
    const family = item.sourceId.startsWith("AREA2-") ? "project-original" : "licensed-external";
    counts[family] = (counts[family] ?? 0) + 1;
    return counts;
  }, {});
  assert.equal(selected.length, 24);
  assert.deepEqual(byFamily, { "licensed-external": 12, "project-original": 12 });
  for (const sourceId of ["AREA2-DATA30-SHARD-A", "AREA2-DATA30-SHARD-B",
    "AREA2-DATA30-SHARD-C", "tatoeba-cc0"]) {
    assert.ok(selected.some(item => item.sourceId === sourceId));
  }
});

test("DATA-30 expanded 4096-token BPE vocabulary reduces UTF-8 byte fallback for CJK scripts", () => {
  const han = Array.from({ length: 1800 }, (_, index) => String.fromCodePoint(0x4E00 + index)).join("");
  const kana = Array.from({ length: 420 }, (_, index) => String.fromCodePoint(0x3041 + index)).join("");
  const hangul = Array.from({ length: 720 }, (_, index) => String.fromCodePoint(0xAC00 + index)).join("");
  const training = [
    { text: (han + " ").repeat(3), language: "zh", variant: "zh" },
    { text: (kana + " ").repeat(3), language: "ja", variant: "ja" },
    { text: (hangul + " ").repeat(3), language: "ko", variant: "ko" },
    { text: ("common latin vocabulary and punctuation ").repeat(80), language: "en", variant: "en" }
  ];
  const baseline = trainMultilingualSubwordTokenizer(training, {
    maxVocabulary: 2048, maxMergeOperations: 256, minPairFrequency: 2
  });
  const expanded = trainMultilingualSubwordTokenizer(training, {
    maxVocabulary: 4096, maxMergeOperations: 256, minPairFrequency: 2
  });
  const probes = [
    { text: han, language: "zh", variant: "zh" },
    { text: kana, language: "ja", variant: "ja" },
    { text: hangul, language: "ko", variant: "ko" }
  ];
  const fallbackTokens = (tokenizer, text) =>
    encodeMultilingualSubwordText(tokenizer, text, { addSpecialTokens: false })
      .filter(id => tokenizer.vocabulary[id]?.startsWith("b:")).length;
  const baselineFallback = probes.reduce((sum, item) => sum + fallbackTokens(baseline, item.text), 0);
  const expandedFallback = probes.reduce((sum, item) => sum + fallbackTokens(expanded, item.text), 0);

  assert.equal(baseline.training.mergeCapacity, 256);
  assert.equal(expanded.training.mergeCapacity, 256);
  assert.equal(expanded.training.maxVocabulary, 4096);
  assert.ok(expanded.training.characterTokens > baseline.training.characterTokens);
  assert.ok(expandedFallback < baselineFallback,
    "additional direct character IDs should reduce byte fallback on the same CJK probes");
  for (const item of probes) {
    const ids = encodeMultilingualSubwordText(expanded, item.text, { addSpecialTokens: false });
    assert.equal(decodeMultilingualSubwordTokens(expanded, ids), item.text);
  }
});


test("DATA-30 BPE compacts very long Unicode sequences without argument spreading", () => {
  const longText = "ab".repeat(150_000);
  const tokenizer = trainMultilingualSubwordTokenizer([
    { text: longText, language: "en", variant: "en", sourceId: "stress-long-sequence" }
  ], { maxVocabulary: 300, maxMergeOperations: 1, minPairFrequency: 2 });
  assert.equal(tokenizer.training.mergeOperations, 1);
  assert.ok(tokenizer.vocabulary.length <= 300);
  const encoded = encodeMultilingualSubwordText(tokenizer, longText, { addSpecialTokens: false });
  assert.equal(decodeMultilingualSubwordTokens(tokenizer, encoded), longText);
});
