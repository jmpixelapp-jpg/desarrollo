import test from "node:test";
import assert from "node:assert/strict";
import { aggregateLocaleConfusionsByBaseLanguage, summarizeConfusionMatrix } from "../scripts/train-massive-intent-neural-head.mjs";

const matrix = rows => rows.map(row => Uint32Array.from(row));

test("MASSIVE agrega variantes de un idioma base sin promediar métricas de forma incorrecta", () => {
  const result = aggregateLocaleConfusionsByBaseLanguage(
    [
      matrix([[2, 1], [0, 1]]),
      matrix([[1, 0], [1, 2]]),
      matrix([[3, 0], [0, 1]])
    ],
    ["zh-CN", "zh-TW", "en-US"]
  );
  assert.deepEqual(result.zh["localeTags"], ["zh-CN", "zh-TW"]);
  assert.equal(result.zh.examples, 8);
  assert.equal(result.zh.accuracy, 0.75);
  assert.equal(result.zh.evaluatedClasses, 2);
  assert.deepEqual(result.en["localeTags"], ["en-US"]);
  assert.equal(result.en.examples, 4);
  assert.equal(result.en.accuracy, 1);
});

test("MASSIVE rechaza locales sin mapeo y matrices inconsistentes", () => {
  assert.throws(
    () => aggregateLocaleConfusionsByBaseLanguage([matrix([[1, 0], [0, 1]])], ["xx-XX"]),
    /locale o matriz de confusión inválida/u
  );
  assert.throws(
    () => aggregateLocaleConfusionsByBaseLanguage([], ["en-US"]),
    /misma longitud no vacía/u
  );
});


test("MASSIVE publica precisión, recall, F1 y exactitud balanceada por clase", () => {
  const metrics = summarizeConfusionMatrix(matrix([
    [2, 1, 0],
    [1, 3, 0],
    [0, 1, 0]
  ]));
  assert.equal(metrics.activeClasses, 3);
  assert.ok(Math.abs(metrics.balancedAccuracy - metrics.macroRecall) < 1e-12);
  assert.ok(metrics.macroPrecision >= 0 && metrics.macroPrecision <= 1);
  assert.ok(metrics.macroRecall >= 0 && metrics.macroRecall <= 1);
  assert.ok(metrics.macroF1 >= 0 && metrics.macroF1 <= 1);
  assert.equal(metrics.perClass.length, 3);
  assert.deepEqual(metrics.perClass[0], {
    support: 3, predicted: 3, truePositive: 2,
    precision: 2/3, recall: 2/3, f1: 2/3
  });
});

test("MASSIVE devuelve métricas por clase y exactitud balanceada en cada idioma base", () => {
  const result = aggregateLocaleConfusionsByBaseLanguage(
    [
      matrix([[2, 1], [0, 1]]),
      matrix([[1, 0], [1, 2]]),
      matrix([[3, 0], [0, 1]])
    ],
    ["zh-CN", "zh-TW", "en-US"],
    undefined,
    ["intent-a", "intent-b"]
  );
  assert.equal(result.zh.balancedAccuracy, result.zh.macroRecall);
  assert.equal(result.zh.perClass.length, 2);
  assert.deepEqual(result.zh.perClass.map(item => item.label), ["intent-a", "intent-b"]);
  assert.ok(result.zh.perClass.every(item =>
    Number.isSafeInteger(item.support) && item.support > 0 &&
    Number.isFinite(item.precision) && Number.isFinite(item.recall) && Number.isFinite(item.f1)));
});
