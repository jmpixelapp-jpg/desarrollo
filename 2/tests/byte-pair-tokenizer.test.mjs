import test from "node:test";
import assert from "node:assert/strict";
import {
  trainBytePairTokenizer, encodeBytePairTokens, decodeBytePairTokens
} from "../dist/byte-pair-tokenizer.js";

test("aprende merges BPE deterministas y reconstruye texto conocido", () => {
  const docs = [
    { documentId: "a", text: "abababababab" },
    { documentId: "b", text: "abababababab" },
    { documentId: "c", text: "abababababab" }
  ];
  const first = trainBytePairTokenizer(docs, { maxVocabularySize: 32, minPairFrequency: 2 });
  const second = trainBytePairTokenizer(docs, { maxVocabularySize: 32, minPairFrequency: 2 });
  assert.deepEqual(first.merges, second.merges);
  assert.ok(first.merges.length > 0);
  const encoded = encodeBytePairTokens(first, "abababab");
  assert.equal(decodeBytePairTokens(first, encoded), "abababab");
});

test("conserva Unicode multiescritura y puntos de código suplementarios", () => {
  const text = "தமிழ் ภาษาไทย العربية 😀 日本語";
  const model = trainBytePairTokenizer([
    { documentId: "unicode-1", text },
    { documentId: "unicode-2", text }
  ], { maxVocabularySize: 128 });
  const encoded = encodeBytePairTokens(model, text);
  assert.equal(decodeBytePairTokens(model, encoded), text);
  assert.ok(model.vocabulary.includes("😀"));
});

test("los caracteres no vistos se convierten en UNK sin romper el tokenizador", () => {
  const model = trainBytePairTokenizer([
    { documentId: "known-1", text: "abcdefabcdef" },
    { documentId: "known-2", text: "abcdefabcdef" }
  ], { maxVocabularySize: 32 });
  const encoded = encodeBytePairTokens(model, "abcdef漢");
  assert.ok(encoded.includes("<unk>"));
  assert.equal(decodeBytePairTokens(model, encoded), "abcdef\uFFFD");
});

test("aplica límites y rechaza IDs duplicados", () => {
  assert.throws(() => trainBytePairTokenizer([
    { documentId: "same", text: "abcdef" },
    { documentId: "same", text: "abcdef" }
  ]), /duplicado/u);
  assert.throws(() => trainBytePairTokenizer([
    { documentId: "large", text: "abcdef" }
  ], { maxCodePoints: 2 }), /presupuesto/u);
  assert.throws(() => trainBytePairTokenizer([
    { documentId: "small", text: "abcdef" }
  ], { maxVocabularySize: 8 }), /maxVocabularySize/u);
});
