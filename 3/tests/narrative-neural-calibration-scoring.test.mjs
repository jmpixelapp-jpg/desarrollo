import test from "node:test";
import assert from "node:assert/strict";
import {
  scoreNarrativeNeuralCalibration,
  compareNarrativeNeuralCalibrationScores,
  auditNarrativeNeuralWeakLabelQuality,
  NARRATIVE_NEURAL_SEQUENCE_TASKS
} from "../dist/index.js";

function metrics(values, accuracy = 0.8, balanced = undefined, f1 = undefined) {
  const balancedValues = balanced ?? values;
  const f1Values = f1 ?? values;
  return {
    accuracy,
    byTask: Object.fromEntries(NARRATIVE_NEURAL_SEQUENCE_TASKS.map((task, index) => [
      task, {
        examples: index === 0 ? 1000 : 10,
        accuracy: values[index],
        balancedAccuracy: balancedValues[index],
        macroF1: f1Values[index],
        byLabel: {
          "signal-present": {
            support: 10,
            precision: f1Values[index],
            recall: balancedValues[index],
            f1: f1Values[index]
          }
        }
      }
    ]))
  };
}

test("scores all eight heads equally instead of allowing a frequent head to dominate", () => {
  const imbalanced = metrics([1, 0, 0, 0, 0, 0, 0, 0], 0.8);
  const balanced = metrics(Array(8).fill(0.6), 0.6);
  assert.equal(scoreNarrativeNeuralCalibration(imbalanced).macroTaskAccuracy, 0.125);
  assert.equal(scoreNarrativeNeuralCalibration(balanced).macroTaskAccuracy, 0.6);
  assert.ok(scoreNarrativeNeuralCalibration(balanced).macroTaskAccuracy >
    scoreNarrativeNeuralCalibration(imbalanced).macroTaskAccuracy);
});

test("prefers class-balanced recall and macro-F1 over deceptively high accuracy", () => {
  const collapsed = scoreNarrativeNeuralCalibration(metrics(
    [0.96, 0.96, 0.90, 0.74, 0.63, 0.84, 0.96, 0.91],
    0.86,
    [0.55, 0.5, 0.5, 0.55, 0.5, 0.5, 0.5, 0.5],
    [0.57, 0.49, 0.47, 0.53, 0.38, 0.45, 0.49, 0.48]
  ));
  const improved = scoreNarrativeNeuralCalibration(metrics(
    Array(8).fill(0.78),
    0.78,
    Array(8).fill(0.72),
    Array(8).fill(0.70)
  ));
  assert.ok(collapsed.macroTaskAccuracy > improved.macroTaskAccuracy);
  assert.ok(improved.macroTaskBalancedAccuracy > collapsed.macroTaskBalancedAccuracy);
  assert.ok(compareNarrativeNeuralCalibrationScores(improved, collapsed) > 0);
});

test("uses balanced accuracy, macro-F1, macro accuracy and micro accuracy as deterministic tie-breakers", () => {
  const highBalanced = scoreNarrativeNeuralCalibration(metrics(Array(8).fill(0.7), 0.7, Array(8).fill(0.8), Array(8).fill(0.6)));
  const highF1 = scoreNarrativeNeuralCalibration(metrics(Array(8).fill(0.7), 0.7, Array(8).fill(0.6), Array(8).fill(0.8)));
  assert.equal(highBalanced.macroTaskBalancedF1, highF1.macroTaskBalancedF1);
  assert.ok(compareNarrativeNeuralCalibrationScores(highBalanced, highF1) > 0);
  const accuracyHigher = scoreNarrativeNeuralCalibration(metrics(Array(8).fill(0.8), 0.7, Array(8).fill(0.8), Array(8).fill(0.6)));
  assert.ok(compareNarrativeNeuralCalibrationScores(accuracyHigher, highBalanced) > 0);
  const microHigher = scoreNarrativeNeuralCalibration(metrics(Array(8).fill(0.7), 0.8, Array(8).fill(0.8), Array(8).fill(0.6)));
  assert.ok(compareNarrativeNeuralCalibrationScores(microHigher, highBalanced) > 0);
});

test("uses the harmonic mean so a small balanced-accuracy gain cannot hide a large macro-F1 loss", () => {
  const higherRecallCollapsed = scoreNarrativeNeuralCalibration(metrics(
    Array(8).fill(0.85), 0.85, Array(8).fill(0.56), Array(8).fill(0.35)
  ));
  const balancedPrecision = scoreNarrativeNeuralCalibration(metrics(
    Array(8).fill(0.75), 0.75, Array(8).fill(0.52), Array(8).fill(0.49)
  ));
  assert.ok(higherRecallCollapsed.macroTaskBalancedAccuracy > balancedPrecision.macroTaskBalancedAccuracy);
  assert.ok(balancedPrecision.macroTaskBalancedF1 > higherRecallCollapsed.macroTaskBalancedF1);
  assert.ok(compareNarrativeNeuralCalibrationScores(balancedPrecision, higherRecallCollapsed) > 0);
});

test("prioritizes positive-class F2 and recall over raw accuracy when selecting a checkpoint", () => {
  const highAccuracyCollapsed = scoreNarrativeNeuralCalibration(metrics(
    Array(8).fill(0.95), 0.95, Array(8).fill(0.5), Array(8).fill(0.2)
  ));
  const positiveRecovery = scoreNarrativeNeuralCalibration(metrics(
    Array(8).fill(0.68), 0.68, Array(8).fill(0.78), Array(8).fill(0.82)
  ));
  assert.ok(highAccuracyCollapsed.macroTaskAccuracy > positiveRecovery.macroTaskAccuracy);
  assert.ok(positiveRecovery.macroTaskPositiveF2 > highAccuracyCollapsed.macroTaskPositiveF2);
  assert.ok(positiveRecovery.macroTaskBalancedF1 > highAccuracyCollapsed.macroTaskBalancedF1);
  assert.ok(compareNarrativeNeuralCalibrationScores(positiveRecovery, highAccuracyCollapsed) > 0);
});

test("rejects missing or invalid task metrics instead of silently reducing the macro score", () => {
  const missing = metrics(Array(8).fill(0.5));
  delete missing.byTask.character;
  assert.throws(() => scoreNarrativeNeuralCalibration(missing), /character/u);
  const invalid = metrics(Array(8).fill(0.5));
  invalid.byTask.dialogue.balancedAccuracy = 1.2;
  assert.throws(() => scoreNarrativeNeuralCalibration(invalid), /dialogue/u);
  const missingF1 = metrics(Array(8).fill(0.5));
  delete missingF1.byTask.reference.macroF1;
  assert.throws(() => scoreNarrativeNeuralCalibration(missingF1), /reference/u);
  const missingPositive = metrics(Array(8).fill(0.5));
  delete missingPositive.byTask.causal.byLabel["signal-present"];
  assert.throws(() => scoreNarrativeNeuralCalibration(missingPositive), /causal/u);
});

test("audits minimum positive support, recall and precision lift across all eight heads", () => {
  const strong = metrics(Array(8).fill(0.8), 0.8, Array(8).fill(0.8), Array(8).fill(0.8));
  for (const item of Object.values(strong.byTask)) item.examples = 100;
  const passed = auditNarrativeNeuralWeakLabelQuality(strong, 5, 0.5);
  assert.equal(passed.passed, true);
  assert.equal(Object.keys(passed.byTask).length, 8);
  const collapsed = metrics(Array(8).fill(0.2), 0.8, Array(8).fill(0.2), Array(8).fill(0.2));
  for (const item of Object.values(collapsed.byTask)) item.examples = 100;
  collapsed.byTask.memory.byLabel["signal-present"].support = 2;
  const failed = auditNarrativeNeuralWeakLabelQuality(collapsed, 5, 0.5);
  assert.equal(failed.passed, false);
  assert.ok(failed.failures.some(value => value.startsWith("memory:")));
  assert.ok(failed.failures.some(value => value.startsWith("character:")));
  assert.throws(() => auditNarrativeNeuralWeakLabelQuality(strong, 0, 0.5), /Parámetros/u);
});

test("selects by the weakest task positive recall so a collapsed head cannot hide in the macro average", () => {
  const strongAverageButCollapsed = metrics(Array(8).fill(0.9), 0.9, Array(8).fill(0.9), Array(8).fill(0.9));
  strongAverageButCollapsed.byTask.memory.byLabel["signal-present"].recall = 0;
  const lowerAverageButNoCollapsedHead = metrics(Array(8).fill(0.3), 0.3, Array(8).fill(0.3), Array(8).fill(0.3));
  const collapsedScore = scoreNarrativeNeuralCalibration(strongAverageButCollapsed);
  const balancedScore = scoreNarrativeNeuralCalibration(lowerAverageButNoCollapsedHead);
  assert.equal(collapsedScore.minimumTaskPositiveRecall, 0);
  assert.equal(balancedScore.minimumTaskPositiveRecall, 0.3);
  assert.ok(compareNarrativeNeuralCalibrationScores(balancedScore, collapsedScore) > 0);
});
