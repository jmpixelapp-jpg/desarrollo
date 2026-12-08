import test from "node:test";
import assert from "node:assert/strict";
import { aggregateLocaleConfusionsByBaseLanguage } from "../scripts/train-massive-intent-neural-head.mjs";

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
