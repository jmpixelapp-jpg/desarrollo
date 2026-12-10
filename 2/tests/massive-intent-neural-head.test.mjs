import test from "node:test";
import assert from "node:assert/strict";
import { summarizeConfusionMatrix, summarizeLocaleBalancedF1, sortPosteriorCorrectionCalibration } from "../scripts/train-massive-intent-neural-head.mjs";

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

test("MASSIVE checkpoint metric gives every represented locale equal weight", () => {
  const result = summarizeLocaleBalancedF1([
    { examples: 1000, macroF1: 0.9 },
    { examples: 10, macroF1: 0.3 },
    { examples: 0, macroF1: 0 }
  ]);
  assert.equal(result.evaluatedLocales, 2);
  assert.equal(result.missingLocales, 1);
  assert.equal(result.macroLocaleF1, 0.6);
});

test("MASSIVE locale-balanced metric rejects invalid locale metrics", () => {
  assert.throws(() => summarizeLocaleBalancedF1([]), /métricas por locale inválidas/u);
  assert.throws(() => summarizeLocaleBalancedF1([{ examples: -1, macroF1: 0.5 }]), /métricas por locale inválidas/u);
  assert.throws(() => summarizeLocaleBalancedF1([{ examples: 1, macroF1: 1.1 }]), /métricas por locale inválidas/u);
});

test("MASSIVE posterior calibration ranks locale-balanced score before global metrics", () => {
  const result = sortPosteriorCorrectionCalibration([
    { exponent: 0, macroLocaleF1: 0.50, macroF1: 0.90, accuracy: 0.90, crossEntropy: 0.2 },
    { exponent: 0.5, macroLocaleF1: 0.60, macroF1: 0.40, accuracy: 0.40, crossEntropy: 1.2 },
    { exponent: 1, macroLocaleF1: 0.60, macroF1: 0.50, accuracy: 0.50, crossEntropy: 1.0 }
  ]);
  assert.deepEqual(result.map(row => row.exponent), [1, 0.5, 0]);
});

test("MASSIVE posterior calibration rejects missing locale-balanced scores", () => {
  assert.throws(() => sortPosteriorCorrectionCalibration([
    { exponent: 0, macroF1: 0.5, accuracy: 0.5, crossEntropy: 1 }
  ]), /candidatos de calibración inválidos/u);
});
