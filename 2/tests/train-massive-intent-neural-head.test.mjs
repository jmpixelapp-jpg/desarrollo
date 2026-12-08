import test from "node:test";
import assert from "node:assert/strict";
import { extractCharacterFeatures } from "../scripts/train-massive-intent-neural-head.mjs";

test("character feature extraction is deterministic, bounded and Unicode-aware", () => {
  const a = extractCharacterFeatures("¿Dónde está la estación?", { vocabSize: 1024, maxFeatures: 12 });
  const b = extractCharacterFeatures("¿Dónde está la estación?", { vocabSize: 1024, maxFeatures: 12 });
  assert.deepEqual(a, b);
  assert.ok(a.length > 0 && a.length <= 12);
  assert.ok(a.every(id => Number.isInteger(id) && id >= 0 && id < 1024));
  const zh = extractCharacterFeatures("你好世界", { vocabSize: 1024, maxFeatures: 12 });
  assert.ok(zh.length > 0);
  const suffixA = extractCharacterFeatures("same opening text with a final apple", { vocabSize: 1024, maxFeatures: 24 });
  const suffixB = extractCharacterFeatures("same opening text with a final banana", { vocabSize: 1024, maxFeatures: 24 });
  assert.notDeepEqual(suffixA, suffixB, "features must represent the entire utterance, not only its prefix");
});

test("character feature extraction rejects empty input and invalid limits", () => {
  assert.throws(() => extractCharacterFeatures(""), /texto vacío/u);
  assert.throws(() => extractCharacterFeatures("hello", { vocabSize: 1 }), /parámetros/u);
});
