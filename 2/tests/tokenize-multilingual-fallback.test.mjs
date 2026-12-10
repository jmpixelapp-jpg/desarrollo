import test from "node:test";
import assert from "node:assert/strict";
import { trainSubwordVocabulary, tokenizeMultilingual, detokenizeMultilingual } from "../scripts/tokenize-multilingual-fallback.mjs";

test("subword vocabulary is deterministic and bounded", () => {
  const texts = ["hello hello", "你好世界 你好", "नमस्ते दुनिया"];
  const a = trainSubwordVocabulary(texts, { vocabSize: 32, minFrequency: 2 });
  const b = trainSubwordVocabulary(texts, { vocabSize: 32, minFrequency: 2 });
  assert.deepEqual(a, b);
  assert.ok(a.length <= 32);
});

test("UTF-8 byte fallback round-trips mixed scripts, emoji and punctuation", () => {
  const source = "English 中文 العربية हिन्दी বাংলা தமிழ் 日本語 한국어 😀\n";
  const vocabulary = trainSubwordVocabulary([source, source], { vocabSize: 128 });
  const tokens = tokenizeMultilingual(source, vocabulary, { fallback: "byte" });
  assert.equal(detokenizeMultilingual(tokens), source);
  assert.ok(tokens.some(token => token.type === "byte"));
});

test("character fallback round-trips unseen code points", () => {
  const source = "తెలుగు ქართული עברית ภาษาไทย";
  const tokens = tokenizeMultilingual(source, [], { fallback: "character" });
  assert.equal(detokenizeMultilingual(tokens), source);
  assert.ok(tokens.every(token => token.type === "character"));
});

test("invalid configuration and malformed bytes are rejected", () => {
  assert.throws(() => trainSubwordVocabulary(["x"], { vocabSize: 0 }), /parámetros/u);
  assert.throws(() => tokenizeMultilingual("x", [], { fallback: "unknown" }), /fallback/u);
  assert.throws(() => detokenizeMultilingual([{ type: "byte", value: 255 }]), /encoded data/u);
});
