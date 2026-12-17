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

test("prioritizes positive precision enrichment before recall-heavy F2", () => {
  const highPrecision = scoreNarrativeNeuralCalibration(metrics(Array(8).fill(0.7), 0.7, Array(8).fill(0.55), Array(8).fill(0.8)));
  const highRecall = scoreNarrativeNeuralCalibration(metrics(Array(8).fill(0.7), 0.7, Array(8).fill(0.9), Array(8).fill(0.5)));
  assert.ok(highRecall.macroTaskPositiveF2 > highPrecision.macroTaskPositiveF2);
  assert.ok(highPrecision.minimumTaskPositivePrecisionLiftRatio > highRecall.minimumTaskPositivePrecisionLiftRatio);
  assert.ok(highPrecision.macroTaskPositivePrecisionLiftRatio > highRecall.macroTaskPositivePrecisionLiftRatio);
  assert.ok(compareNarrativeNeuralCalibrationScores(highPrecision, highRecall) > 0);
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

test("does not let positive recall override better precision enrichment",()=>{
  const recallFirst=scoreNarrativeNeuralCalibration(metrics(
    Array(8).fill(0.7),0.7,Array(8).fill(0.9),Array(8).fill(0.4)
  ));
  const precisionFirst=scoreNarrativeNeuralCalibration(metrics(
    Array(8).fill(0.7),0.7,Array(8).fill(0.7),Array(8).fill(0.7)
  ));
  assert.ok(recallFirst.macroTaskPositiveF2>precisionFirst.macroTaskPositiveF2);
  assert.ok(precisionFirst.minimumTaskPositivePrecisionLiftRatio>recallFirst.minimumTaskPositivePrecisionLiftRatio);
  assert.ok(precisionFirst.macroTaskPositivePrecisionLiftRatio>recallFirst.macroTaskPositivePrecisionLiftRatio);
  assert.ok(compareNarrativeNeuralCalibrationScores(precisionFirst,recallFirst)>0);
});

test("selects by the number of calibration language-variant cells that satisfy the full acceptance gate", () => {
  const cell = (precision, negativeRecall = 0.7) => {
    const truePositive = Math.round(precision * 10);
    const negativeTruePositive = Math.round(negativeRecall * 10);
    return {
      examples: 20,
      accuracy: (truePositive + negativeTruePositive) / 20,
      balancedAccuracy: (precision + negativeRecall) / 2,
      byLabel: {
        "signal-present": { support: 10, predicted: 10, truePositive },
        "signal-absent": { support: 10, predicted: 10, truePositive: negativeTruePositive }
      }
    };
  };
  const onePassingCell = metrics(Array(8).fill(0.7));
  onePassingCell.byTaskLanguageVariant = {
    "character/en/en-US": cell(0.8),
    "memory/en/en-US": cell(0.6)
  };
  const twoPassingCells = metrics(Array(8).fill(0.7));
  twoPassingCells.byTaskLanguageVariant = {
    "character/en/en-US": cell(0.8),
    "memory/en/en-US": cell(0.9)
  };
  const weaker = scoreNarrativeNeuralCalibration(onePassingCell);
  const stronger = scoreNarrativeNeuralCalibration(twoPassingCells);
  assert.equal(weaker.languageVariantCellsEvaluated, 2);
  assert.equal(weaker.languageVariantAcceptancePassCount, 1);
  assert.equal(stronger.languageVariantAcceptancePassCount, 2);
  assert.ok(compareNarrativeNeuralCalibrationScores(stronger, weaker) > 0);
});

test("recomputes variant balanced accuracy from both class recalls like the acceptance gate", () => {
  const sample = metrics(Array(8).fill(0.7));
  sample.byTaskLanguageVariant = {
    "causal/pt/pt": {
      examples: 20,
      accuracy: 0.5,
      balancedAccuracy: 1,
      byLabel: {
        "signal-present": { support: 10, predicted: 10, truePositive: 8 },
        "signal-absent": { support: 10, predicted: 10, truePositive: 2 }
      }
    }
  };
  const score = scoreNarrativeNeuralCalibration(sample);
  assert.equal(score.languageVariantCellsEvaluated, 1);
  assert.equal(score.languageVariantAcceptancePassCount, 0);
});

test("rejects malformed task/language/variant calibration cell keys", () => {
  const sample = metrics(Array(8).fill(0.7));
  sample.byTaskLanguageVariant = {
    "causal/pt/pt/extra": {
      examples: 20,
      accuracy: 0.75,
      balancedAccuracy: 0.75,
      byLabel: {
        "signal-present": { support: 10, predicted: 10, truePositive: 8 },
        "signal-absent": { support: 10, predicted: 10, truePositive: 7 }
      }
    }
  };
  assert.throws(() => scoreNarrativeNeuralCalibration(sample), /causal\/pt\/pt\/extra/u);
});

test("excludes one-class language-variant calibration cells from discrimination scoring", () => {
  const sample = metrics(Array(8).fill(0.7));
  sample.byTaskLanguageVariant = {
    "event/zh/zh-Hans": {
      examples: 10,
      accuracy: 1,
      balancedAccuracy: 1,
      byLabel: {
        "signal-absent": { support: 10, predicted: 10, truePositive: 10 }
      }
    }
  };
  const score = scoreNarrativeNeuralCalibration(sample);
  assert.equal(score.languageVariantCellsEvaluated, 0);
  assert.equal(score.languageVariantAcceptancePassCount, 0);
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


test("prefers accepted calibration cells with stronger minority-class support over fragile tiny cells", () => {
  const cell = (support, precision, negativeRecall = 0.8) => {
    const truePositive = Math.round(support * precision);
    const negativeTruePositive = Math.round(support * negativeRecall);
    return {
      examples: support * 2,
      accuracy: (truePositive + negativeTruePositive) / (support * 2),
      balancedAccuracy: (precision + negativeRecall) / 2,
      byLabel: {
        "signal-present": { support, predicted: support, truePositive },
        "signal-absent": { support, predicted: support, truePositive: negativeTruePositive }
      }
    };
  };
  const fragile = metrics(Array(8).fill(0.7));
  fragile.byTaskLanguageVariant = { "character/en/en-US": cell(1, 1) };
  const supported = metrics(Array(8).fill(0.7));
  supported.byTaskLanguageVariant = { "character/en/en-US": cell(8, 1) };
  const fragileScore = scoreNarrativeNeuralCalibration(fragile);
  const supportedScore = scoreNarrativeNeuralCalibration(supported);
  assert.equal(fragileScore.languageVariantAcceptancePassCount, 1);
  assert.equal(supportedScore.languageVariantAcceptancePassCount, 1);
  assert.equal(fragileScore.languageVariantAcceptanceSupport, 1);
  assert.equal(supportedScore.languageVariantAcceptanceSupport, 8);
  assert.ok(compareNarrativeNeuralCalibrationScores(supportedScore, fragileScore) > 0);
});
