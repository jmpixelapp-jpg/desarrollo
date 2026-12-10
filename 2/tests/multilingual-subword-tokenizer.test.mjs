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

test("tokenizer sampling round-robins sources inside each exact locale", () => {
  const documents = [];
  for (let index = 0; index < 100; index += 1) {
    documents.push({ text: "original " + index, language: "es", variant: "es-ES", sourceId: "original" });
    documents.push({ text: "external " + index, language: "es", variant: "es-ES", sourceId: "tatoeba-cc0" });
  }
  const selected = selectBalancedTokenizerDocuments(documents, { maxPerLanguage: 48 });
  const bySource = Object.fromEntries(["original", "tatoeba-cc0"].map(source => [
    source, selected.filter(item => item.sourceId === source).length
  ]));
  assert.deepEqual(bySource, { original: 24, "tatoeba-cc0": 24 });
});

test("BPE training receipt exposes balanced document counts by source and exact locale", () => {
  const documents = [];
  for (let index = 0; index < 100; index++) {
    documents.push({ text: "original phrase " + index, language: "es", variant: "es-ES", sourceId: "original" });
    documents.push({ text: "tatoeba phrase " + index, language: "es", variant: "es-ES", sourceId: "tatoeba-cc0" });
  }
  const selected = selectBalancedTokenizerDocuments(documents, { maxPerLanguage: 48 });
  const tokenizer = trainMultilingualSubwordTokenizer(selected, {
    maxVocabulary: 320, maxMergeOperations: 20, minPairFrequency: 2
  });
  assert.deepEqual(tokenizer.training.documentsBySource, { original: 24, "tatoeba-cc0": 24 });
  assert.deepEqual(tokenizer.training.documentsByLocaleAndSource, {
    "es/es-ES|original": 24,
    "es/es-ES|tatoeba-cc0": 24
  });
});
