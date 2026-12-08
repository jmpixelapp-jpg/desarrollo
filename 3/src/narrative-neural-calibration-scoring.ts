import { NARRATIVE_NEURAL_SEQUENCE_TASKS } from "./narrative-neural-sequence-engine.js";
import type { NarrativeNeuralTask } from "./narrative-neural-engine.js";

export interface NarrativeNeuralCalibrationMetrics {
  readonly accuracy: number;
  readonly byTask: Readonly<Record<string, {
    readonly examples: number;
    readonly accuracy: number;
    readonly macroF1: number;
    readonly balancedAccuracy: number;
    readonly byLabel?: Readonly<Record<string, { readonly support: number; readonly precision: number; readonly recall: number }>>;
  }>>;
}
export interface NarrativeNeuralCalibrationScore {
  readonly macroPositiveF2: number;
  readonly macroPositiveRecall: number;
  readonly positiveRecallTaskCount: number;
  readonly macroTaskBalancedAccuracy: number;
  readonly macroTaskBalancedF1: number;
  readonly macroTaskF1: number;
  readonly macroTaskAccuracy: number;
  readonly microAccuracy: number;
  readonly taskScores: Readonly<Record<NarrativeNeuralTask, number>>;
  readonly taskBalancedAccuracy: Readonly<Record<NarrativeNeuralTask, number>>;
  readonly taskMacroF1: Readonly<Record<NarrativeNeuralTask, number>>;
}

/**
 * Select checkpoints by class-balanced performance, not raw accuracy.
 * Positive-class F2 is primary (only tasks with at least five positive calibration
 * examples contribute); balanced F1 and positive recall discourage majority-class collapse.
 */
export function scoreNarrativeNeuralCalibration(
  metrics: NarrativeNeuralCalibrationMetrics
): NarrativeNeuralCalibrationScore {
  if (!metrics || typeof metrics !== "object" ||
      !Number.isFinite(metrics.accuracy) || metrics.accuracy < 0 || metrics.accuracy > 1 ||
      !metrics.byTask || typeof metrics.byTask !== "object") {
    throw new TypeError("Métricas de calibración inválidas.");
  }
  const taskScores = {} as Record<NarrativeNeuralTask, number>;
  const taskBalancedAccuracy = {} as Record<NarrativeNeuralTask, number>;
  const taskMacroF1 = {} as Record<NarrativeNeuralTask, number>;
  let accuracySum = 0;
  let balancedAccuracySum = 0;
  let macroF1Sum = 0;
  let positiveF2Sum = 0;
  let positiveRecallSum = 0;
  let positiveRecallTaskCount = 0;
  for (const task of NARRATIVE_NEURAL_SEQUENCE_TASKS) {
    const item = metrics.byTask[task];
    if (!item || !Number.isSafeInteger(item.examples) || item.examples < 1 ||
        !Number.isFinite(item.accuracy) || item.accuracy < 0 || item.accuracy > 1 ||
        !Number.isFinite(item.balancedAccuracy) || item.balancedAccuracy < 0 || item.balancedAccuracy > 1 ||
        !Number.isFinite(item.macroF1) || item.macroF1 < 0 || item.macroF1 > 1) {
      throw new RangeError("Calibración sin métricas válidas para la cabeza " + task + ".");
    }
    taskScores[task] = item.accuracy;
    taskBalancedAccuracy[task] = item.balancedAccuracy;
    taskMacroF1[task] = item.macroF1;
    accuracySum += item.accuracy;
    balancedAccuracySum += item.balancedAccuracy;
    macroF1Sum += item.macroF1;
    const positive = item.byLabel?.["signal-present"];
    if (positive && Number.isSafeInteger(positive.support) && positive.support >= 5 &&
        Number.isFinite(positive.precision) && positive.precision >= 0 && positive.precision <= 1 &&
        Number.isFinite(positive.recall) && positive.recall >= 0 && positive.recall <= 1) {
      const f2 = 4 * positive.precision + positive.recall === 0 ? 0 :
        5 * positive.precision * positive.recall / (4 * positive.precision + positive.recall);
      positiveF2Sum += f2;
      positiveRecallSum += positive.recall;
      positiveRecallTaskCount += 1;
    }
  }
  const taskCount = NARRATIVE_NEURAL_SEQUENCE_TASKS.length;
  return Object.freeze({
    macroPositiveF2: positiveRecallTaskCount ? positiveF2Sum / positiveRecallTaskCount : 0,
    macroPositiveRecall: positiveRecallTaskCount ? positiveRecallSum / positiveRecallTaskCount : 0,
    positiveRecallTaskCount,
    macroTaskBalancedAccuracy: balancedAccuracySum / taskCount,
    macroTaskBalancedF1: (balancedAccuracySum + macroF1Sum) === 0 ? 0 :
      (2 * (balancedAccuracySum / taskCount) * (macroF1Sum / taskCount)) /
      ((balancedAccuracySum / taskCount) + (macroF1Sum / taskCount)),
    macroTaskF1: macroF1Sum / taskCount,
    macroTaskAccuracy: accuracySum / taskCount,
    microAccuracy: metrics.accuracy,
    taskScores: Object.freeze(taskScores),
    taskBalancedAccuracy: Object.freeze(taskBalancedAccuracy),
    taskMacroF1: Object.freeze(taskMacroF1)
  });
}

/** Positive means left is preferred; negative means right is preferred. */
export function compareNarrativeNeuralCalibrationScores(
  left: NarrativeNeuralCalibrationScore,
  right: NarrativeNeuralCalibrationScore
): number {
  for (const key of ["macroPositiveF2", "macroTaskBalancedF1", "macroPositiveRecall", "macroTaskBalancedAccuracy", "macroTaskF1", "macroTaskAccuracy", "microAccuracy"] as const) {
    if (left[key] !== right[key]) return left[key] > right[key] ? 1 : -1;
  }
  return 0;
}
