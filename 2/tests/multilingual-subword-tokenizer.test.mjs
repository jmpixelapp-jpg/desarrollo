import test from "node:test";
import assert from "node:assert/strict";
import {
  trainMultilingualSubwordTokenizer,
  encodeMultilingualSubwordText,
  decodeMultilingualSubwordTokens,
  selectBalancedTokenizerDocuments
} from "../scripts/multilingual-subword-tokenizer.mjs";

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
    "per-language-normalized-bpe-pairs-with-cjk-priority-script-budget-v4"
  );
  const sample = "ภาษาไทยและ English 🧪";
  assert.equal(
    decodeMultilingualSubwordTokens(tokenizer, encodeMultilingualSubwordText(tokenizer, sample)),
    sample
  );
});


test("DATA-30 allocates direct character tokens across Latin, non-Latin and common Unicode groups", () => {
  const latin = "abcdefghijklmnopqrstuvwxyz".repeat(20);
  const nonLatin = "ภาษาไทย中文日本語かなカナ한국어العربيةБългарскиहिन्दीதமிழ்".repeat(20);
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


test("DATA-30 CJK-priority script allocation reduces held-out Han and Hangul byte fallback without losing exact Unicode", () => {
  const sharedHan = Array.from({ length: 1000 }, (_, index) => String.fromCodePoint(0x4E00 + index)).join("");
  const zhOnly = Array.from({ length: 600 }, (_, index) => String.fromCodePoint(0x5400 + index)).join("");
  const jaOnly = Array.from({ length: 600 }, (_, index) => String.fromCodePoint(0x6000 + index)).join("");
  const hangul = Array.from({ length: 1200 }, (_, index) => String.fromCodePoint(0xAC00 + index)).join("");
  const kana = [
    Array.from({ length: 86 }, (_, index) => String.fromCodePoint(0x3041 + index)).join(""),
    Array.from({ length: 90 }, (_, index) => String.fromCodePoint(0x30A1 + index)).join(""),
    Array.from({ length: 16 }, (_, index) => String.fromCodePoint(0x31F0 + index)).join(""),
    Array.from({ length: 56 }, (_, index) => String.fromCodePoint(0xFF66 + index)).join("")
  ].join("");
  const otherScripts = [
    Array.from({ length: 420 }, (_, index) => String.fromCodePoint(0x0600 + index)).join(""),
    Array.from({ length: 420 }, (_, index) => String.fromCodePoint(0x0900 + index)).join(""),
    Array.from({ length: 420 }, (_, index) => String.fromCodePoint(0x0400 + index)).join("")
  ].join("");
  const latin = "abcdefghijklmnopqrstuvwxyz".repeat(60);
  const common = " .,!?—()0123456789".repeat(30);
  const training = [
    { text: sharedHan + zhOnly + common, language: "zh", variant: "zh" },
    { text: sharedHan + jaOnly + kana + common, language: "ja", variant: "ja" },
    { text: hangul + common, language: "ko", variant: "ko" },
    { text: otherScripts + common, language: "hi", variant: "hi" },
    { text: latin + common, language: "en", variant: "en" }
  ];
  const legacyShares = {
    han: 0.16, kana: 0.06, hangul: 0.10,
    "other-script": 0.30, latin: 0.28, "common-inherited": 0.10
  };
  const options = { maxVocabulary: 4096, maxMergeOperations: 384, minPairFrequency: 2 };
  const legacy = trainMultilingualSubwordTokenizer(training, {
    ...options, characterAllocationShares: legacyShares
  });
  const cjkPriority = trainMultilingualSubwordTokenizer(training, options);
  const probes = [sharedHan + zhOnly, sharedHan + jaOnly + kana, hangul];
  const fallbackTokens = (tokenizer, value) =>
    encodeMultilingualSubwordText(tokenizer, value, { addSpecialTokens: false })
      .filter(id => tokenizer.vocabulary[id]?.startsWith("b:")).length;
  const legacyFallback = probes.reduce((sum, value) => sum + fallbackTokens(legacy, value), 0);
  const cjkFallback = probes.reduce((sum, value) => sum + fallbackTokens(cjkPriority, value), 0);

  assert.deepEqual(cjkPriority.training.characterAllocationShares, {
    han: 0.28, kana: 0.07, hangul: 0.18,
    "other-script": 0.22, latin: 0.15, "common-inherited": 0.10
  });
  assert.ok(cjkPriority.training.characterAllocationByScript.han >
    legacy.training.characterAllocationByScript.han);
  assert.ok(cjkPriority.training.characterAllocationShares.kana >
    legacy.training.characterAllocationShares.kana,
    "the declared Kana budget must rise even when this fixture exhausts its available Kana code points");
  assert.ok(cjkPriority.training.characterAllocationByScript.hangul >
    legacy.training.characterAllocationByScript.hangul);
  assert.ok(cjkFallback < legacyFallback,
    "the CJK-priority vocabulary should replace byte fallback with direct Unicode character IDs");
  for (const probe of probes) {
    const ids = encodeMultilingualSubwordText(cjkPriority, probe, { addSpecialTokens: false });
    assert.equal(decodeMultilingualSubwordTokens(cjkPriority, ids), probe);
  }
});
