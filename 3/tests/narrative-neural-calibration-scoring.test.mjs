import test from "node:test";
import assert from "node:assert/strict";
import {
  scoreNarrativeNeuralCalibration,
  compareNarrativeNeuralCalibrationScores,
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

test("prevents recall-only collapse by prioritizing minimum rare-head positive F1", () => {
  const recallOnly = scoreNarrativeNeuralCalibration(metrics(
    Array(8).fill(0.45), 0.45, Array(8).fill(0.9), Array(8).fill(0.2)
  ));
  const balanced = scoreNarrativeNeuralCalibration(metrics(
    Array(8).fill(0.65), 0.65, Array(8).fill(0.65), Array(8).fill(0.65)
  ));
  assert.ok(recallOnly.macroTaskPositiveRecall > balanced.macroTaskPositiveRecall);
  assert.ok(balanced.minimumRareTaskPositiveF1 > recallOnly.minimumRareTaskPositiveF1);
  assert.ok(compareNarrativeNeuralCalibrationScores(balanced, recallOnly) > 0);
});

test("uses rare-head positive precision as a tie-breaker after protecting rare-head recall", () => {
  const lowPrecision = scoreNarrativeNeuralCalibration(metrics(
    Array(8).fill(0.7), 0.7, Array(8).fill(0.6), Array(8).fill(0.25)
  ));
  const higherPrecision = scoreNarrativeNeuralCalibration(metrics(
    Array(8).fill(0.65), 0.65, Array(8).fill(0.6), Array(8).fill(0.45)
  ));
  assert.equal(lowPrecision.minimumRareTaskPositiveRecall, higherPrecision.minimumRareTaskPositiveRecall);
  assert.equal(lowPrecision.macroRareTaskPositiveRecall, higherPrecision.macroRareTaskPositiveRecall);
  assert.ok(higherPrecision.macroRareTaskPositivePrecision > lowPrecision.macroRareTaskPositivePrecision);
  assert.ok(compareNarrativeNeuralCalibrationScores(higherPrecision, lowPrecision) > 0);
});

test("uses the harmonic mean for balanced F1 while rare-head recall stays equal", () => {
  const higherPrecision = scoreNarrativeNeuralCalibration(metrics(
    Array(8).fill(0.85), 0.85, Array(8).fill(0.54), Array(8).fill(0.35)
  ));
  const balancedPrecision = scoreNarrativeNeuralCalibration(metrics(
    Array(8).fill(0.75), 0.75, Array(8).fill(0.54), Array(8).fill(0.49)
  ));
  assert.equal(higherPrecision.macroTaskBalancedAccuracy, balancedPrecision.macroTaskBalancedAccuracy);
  assert.ok(balancedPrecision.macroTaskBalancedF1 > higherPrecision.macroTaskBalancedF1);
  assert.ok(compareNarrativeNeuralCalibrationScores(balancedPrecision, higherPrecision) > 0);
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

test("balances rare-head positive precision and recall before optimizing recall alone", () => {
  const recallFocused = scoreNarrativeNeuralCalibration(metrics(
    Array(8).fill(0.62), 0.62, Array(8).fill(0.61), Array(8).fill(0.54)
  ));
  const precisionFocused = scoreNarrativeNeuralCalibration(metrics(
    Array(8).fill(0.82), 0.82, Array(8).fill(0.73), Array(8).fill(0.78)
  ));
  assert.ok(recallFocused.macroTaskPositiveF2 < precisionFocused.macroTaskPositiveF2,
    "synthetic fixture sanity check");
  const highRecall = scoreNarrativeNeuralCalibration(metrics(
    Array(8).fill(0.58), 0.58, Array(8).fill(0.72), Array(8).fill(0.48)
  ));
  const highPrecision = scoreNarrativeNeuralCalibration(metrics(
    Array(8).fill(0.88), 0.88, Array(8).fill(0.62), Array(8).fill(0.80)
  ));
  assert.ok(highRecall.macroTaskPositiveF2 > highPrecision.macroTaskPositiveF2);
  assert.ok(highPrecision.macroTaskBalancedF1 > highRecall.macroTaskBalancedF1);
  assert.ok(highPrecision.macroRareTaskPositiveF1 > highRecall.macroRareTaskPositiveF1);
  assert.ok(compareNarrativeNeuralCalibrationScores(highPrecision, highRecall) > 0);
});


test("prefers the uniform profile when it has higher positive F2 despite a marginally lower balanced-F1 score", () => {
  // Observed calibration-only values from the last combined external run.
  // The previous comparator preferred the selective profile on balanced F1
  // although its positive F2 and macro positive recall were both lower.
  const uniform = {
    macroTaskPositiveF2: 0.26966351176260595,
    macroTaskPositiveRecall: 0.293507615845344,
    macroTaskBalancedAccuracy: 0.5581123276676584,
    macroTaskBalancedF1: 0.5460392591586876,
    macroTaskF1: 0.5400548293467118,
    macroTaskAccuracy: 0.7647058823529411,
    microAccuracy: 0.7647058823529411
  };
  const selective = {
    macroTaskPositiveF2: 0.2356860901050798,
    macroTaskPositiveRecall: 0.2459666637278199,
    macroTaskBalancedAccuracy: 0.5582610490017297,
    macroTaskBalancedF1: 0.5490070415860764,
    macroTaskF1: 0.5400548293467118,
    macroTaskAccuracy: 0.7647058823529411,
    microAccuracy: 0.7647058823529411
  };
  assert.ok(selective.macroTaskBalancedF1 > uniform.macroTaskBalancedF1);
  assert.ok(uniform.macroTaskPositiveF2 > selective.macroTaskPositiveF2);
  assert.ok(uniform.macroTaskPositiveRecall > selective.macroTaskPositiveRecall);
  assert.equal(compareNarrativeNeuralCalibrationScores(uniform, selective), 1);
});


test("does not abandon one rare narrative head to inflate the other three", () => {
  const concentrated = scoreNarrativeNeuralCalibration(metrics(
    Array(8).fill(0.5), 0.5,
    [0.9, 0, 0, 0, 0.5, 0.5, 0.5, 0.5],
    Array(8).fill(0.5)
  ));
  const distributed = scoreNarrativeNeuralCalibration(metrics(
    Array(8).fill(0.5), 0.5,
    [0.2, 0.2, 0.2, 0.2, 0.5, 0.5, 0.5, 0.5],
    Array(8).fill(0.5)
  ));
  assert.ok(concentrated.macroRareTaskPositiveRecall > distributed.macroRareTaskPositiveRecall);
  assert.equal(concentrated.minimumRareTaskPositiveRecall, 0);
  assert.equal(distributed.minimumRareTaskPositiveRecall, 0.2);
  assert.ok(compareNarrativeNeuralCalibrationScores(distributed, concentrated) > 0);
});

test("does not trade broad recovery across five weak heads for a causal-only gain", () => {
  const broad = scoreNarrativeNeuralCalibration(metrics(
    [0.2558, 0.1667, 0.30, 0.7476, 0.8596, 0.8684, 0.2857, 0.2692],
    0.65,
    [0.2558, 0.1667, 0.6522, 0.7476, 0.8596, 0.8684, 0.2857, 0.2692],
    Array(8).fill(0.6)
  ));
  const causalOnly = scoreNarrativeNeuralCalibration(metrics(
    [0.2558, 0.1667, 0.30, 0.7573, 0.8070, 0.5789, 0.5714, 0.1923],
    0.60,
    [0.2558, 0.1667, 0.2609, 0.7573, 0.8070, 0.5789, 0.5714, 0.1923],
    Array(8).fill(0.6)
  ));
  assert.ok(causalOnly.taskPositiveRecall.causal > broad.taskPositiveRecall.causal);
  assert.ok(broad.macroRareTaskPositiveRecall > causalOnly.macroRareTaskPositiveRecall);
  assert.ok(compareNarrativeNeuralCalibrationScores(broad, causalOnly) > 0);
});

test("discounts sparse rare-head recall with a Wilson confidence bound", () => {
  const sparse = metrics(Array(8).fill(0.5), 0.5);
  sparse.byTask.causal.examples = 100;
  sparse.byTask.causal.byLabel["signal-present"].support = 7;
  sparse.byTask.causal.byLabel["signal-present"].recall = 0.25;

  const supported = metrics(Array(8).fill(0.5), 0.5);
  supported.byTask.causal.examples = 100;
  supported.byTask.causal.byLabel["signal-present"].support = 20;
  supported.byTask.causal.byLabel["signal-present"].recall = 0.25;

  const sparseScore = scoreNarrativeNeuralCalibration(sparse);
  const supportedScore = scoreNarrativeNeuralCalibration(supported);
  assert.equal(sparseScore.taskPositiveRecall.causal, supportedScore.taskPositiveRecall.causal);
  assert.ok(
    supportedScore.taskPositiveRecallLowerBound.causal >
      sparseScore.taskPositiveRecallLowerBound.causal
  );
  assert.ok(Math.abs(sparseScore.taskPositiveRecallLowerBound.causal - 0.0822171657) < 1e-8);
  assert.ok(Math.abs(supportedScore.taskPositiveRecallLowerBound.causal - 0.1118600528) < 1e-8);
  assert.ok(sparseScore.minimumRareTaskPositiveRecallLowerBound < 0.25);
  assert.ok(supportedScore.minimumRareTaskPositiveRecallLowerBound >
    sparseScore.minimumRareTaskPositiveRecallLowerBound);
  assert.ok(compareNarrativeNeuralCalibrationScores(supportedScore, sparseScore) > 0,
    "equally strong point recall backed by more positive cases is more reliable");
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
