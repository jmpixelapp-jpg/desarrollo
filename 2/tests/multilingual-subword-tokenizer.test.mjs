import test from "node:test";
import assert from "node:assert/strict";
import {
  trainMultilingualSubwordTokenizer,
  encodeMultilingualSubwordText,
  decodeMultilingualSubwordTokens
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
