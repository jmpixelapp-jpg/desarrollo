import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeNeuralHumanGoldAcquisitionQueue } from "../scripts/build-narrative-neural-human-gold-acquisition-queue.mjs";

function report(overrides = {}) {
  return {
    sourceDataset: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
    sourceRelease: "DATA-77-1940",
    modelVersion: "0.10.0",
    externalExamples: 0,
    positiveClassSupportByTaskLanguageVariant: {
      "memory/es/es-ES": {
        training: { total: 20, positive: 0, negative: 20 },
        calibration: { total: 5, positive: 2, negative: 3 },
        evaluation: { total: 30, positive: 10, negative: 20 }
      },
      "event/pt/pt-BR": {
        training: { total: 18, positive: 3, negative: 15 },
        calibration: { total: 5, positive: 2, negative: 3 },
        evaluation: { total: 30, positive: 10, negative: 20 }
      },
      "dialogue/en/en-US": {
        training: { total: 20, positive: 10, negative: 10 },
        calibration: { total: 5, positive: 2, negative: 3 },
        evaluation: { total: 30, positive: 10, negative: 20 }
      }
    },
    ...overrides
  };
}

test("queues low-support cells using training counts only and omits calibration/evaluation data", () => {
  const queue = buildNarrativeNeuralHumanGoldAcquisitionQueue(report());
  assert.equal(queue.cellsReviewed, 3);
  assert.equal(queue.cellsQueued, 2);
  assert.equal(queue.criticalCells, 1);
  assert.equal(queue.zeroPositiveTrainingCells, 1);
  assert.equal(queue.items[0].cell, "memory/es/es-ES");
  assert.equal(queue.items[0].priority, "critical");
  assert.deepEqual(queue.items[0].requestedAdditionalExamples, { positive: 5, negative: 0 });
  assert.equal(queue.items[1].cell, "event/pt/pt-BR");
  assert.deepEqual(queue.items[1].requestedAdditionalExamples, { positive: 2, negative: 0 });
  assert.equal(queue.selectionBasis, "training-split-only; calibration-and-evaluation-excluded");
  assert.equal(Object.hasOwn(queue, "evaluation"), false);
  assert.equal(Object.hasOwn(queue, "calibration"), false);
  assert.equal(queue.items.every(item => !Object.hasOwn(item, "evaluationSupport") && !Object.hasOwn(item, "calibrationSupport")), true);
  assert.equal(JSON.stringify(queue).includes("Mara"), false);
});

test("does not queue cells that meet both training support floors", () => {
  const queue = buildNarrativeNeuralHumanGoldAcquisitionQueue(report(), {
    minimumTrainingPositiveSupport: 5,
    minimumTrainingNegativeSupport: 5
  });
  assert.equal(queue.items.some(item => item.cell === "dialogue/en/en-US"), false);
});

test("rejects reports from any dataset other than DATA-77", () => {
  assert.throws(() => buildNarrativeNeuralHumanGoldAcquisitionQueue(report({
    sourceDataset: "external-corpus"
  })), /DATA-77-1940/u);
});

test("rejects external corpus reports", () => {
  assert.throws(() => buildNarrativeNeuralHumanGoldAcquisitionQueue(report({
    externalExamples: 1
  })), /zero external examples/u);
});

test("rejects malformed or inconsistent training support", () => {
  const input = report();
  input.positiveClassSupportByTaskLanguageVariant["memory/es/es-ES"].training.positive = 4;
  assert.throws(() => buildNarrativeNeuralHumanGoldAcquisitionQueue(input), /support counts/u);
});

test("rejects missing support matrices and invalid thresholds", () => {
  assert.throws(() => buildNarrativeNeuralHumanGoldAcquisitionQueue(report({
    positiveClassSupportByTaskLanguageVariant: {}
  })), /support matrix/u);
  assert.throws(() => buildNarrativeNeuralHumanGoldAcquisitionQueue(report(), {
    minimumTrainingPositiveSupport: 0
  }), /integer between 1 and 1000/u);
});
