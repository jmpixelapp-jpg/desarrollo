import test from "node:test";
import assert from "node:assert/strict";
import { summarizeConfusionMatrix } from "../scripts/train-massive-intent-neural-head.mjs";

test("MASSIVE neural head reports macro-F1 over active classes", () => {
  const result = summarizeConfusionMatrix([
    new Uint32Array([8, 2, 0]),
    new Uint32Array([1, 5, 0]),
    new Uint32Array([0, 0, 0])
  ]);
  assert.equal(result.activeClasses, 2);
  assert.equal(result.perClass[0].support, 10);
  assert.equal(result.perClass[1].support, 6);
  assert.equal(result.perClass[2].support, 0);
  assert.ok(result.macroF1 > 0 && result.macroF1 <= 1);
});

test("MASSIVE neural head rejects malformed confusion matrices", () => {
  assert.throws(() => summarizeConfusionMatrix([[1, 0], [0]]), /matriz de confusión inválida/u);
  assert.throws(() => summarizeConfusionMatrix([[1, -1], [0, 1]]), /matriz de confusión inválida/u);
});
