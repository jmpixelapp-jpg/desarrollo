import { NARRATIVE_NEURAL_SEQUENCE_TASKS } from "./narrative-neural-sequence-engine.js";
import type { NarrativeNeuralTask } from "./narrative-neural-engine.js";

export interface NarrativeNeuralCalibrationMetrics {
  readonly accuracy: number;
  readonly byTask: Readonly<Record<string, {
    readonly examples: number;
    readonly accuracy: number;
    readonly macroF1: number;
    readonly balancedAccuracy: number;
    readonly byLabel: Readonly<Record<string, {
      readonly support: number;
      readonly precision: number;
      readonly recall: number;
      readonly f1: number;
    }>>;
  }>>;
}
export interface NarrativeNeuralCalibrationScore {
  readonly macroTaskPositiveF2: number;
  readonly macroTaskPositiveRecall: number;
  readonly macroTaskBalancedAccuracy: number;
  readonly macroTaskBalancedF1: number;
  readonly macroTaskF1: number;
  readonly macroTaskAccuracy: number;
  readonly microAccuracy: number;
  readonly taskScores: Readonly<Record<NarrativeNeuralTask, number>>;
  readonly taskBalancedAccuracy: Readonly<Record<NarrativeNeuralTask, number>>;
  readonly taskMacroF1: Readonly<Record<NarrativeNeuralTask, number>>;
  readonly taskPositiveF2: Readonly<Record<NarrativeNeuralTask, number>>;
  readonly taskPositiveRecall: Readonly<Record<NarrativeNeuralTask, number>>;
}

/**
 * Select checkpoints for narrative evidence recovery, not raw accuracy.
 * Positive-class F2 and recall are primary because missed narrative signals
 * are costly; balanced accuracy and macro-F1 remain safeguards against
 * indiscriminate positive predictions. All selection metrics come from calibration.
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
  const taskPositiveF2 = {} as Record<NarrativeNeuralTask, number>;
  const taskPositiveRecall = {} as Record<NarrativeNeuralTask, number>;
  let accuracySum = 0;
  let balancedAccuracySum = 0;
  let macroF1Sum = 0;
  let positiveF2Sum = 0;
  let positiveRecallSum = 0;
  for (const task of NARRATIVE_NEURAL_SEQUENCE_TASKS) {
    const item = metrics.byTask[task];
    if (!item || !Number.isSafeInteger(item.examples) || item.examples < 1 ||
        !Number.isFinite(item.accuracy) || item.accuracy < 0 || item.accuracy > 1 ||
        !Number.isFinite(item.balancedAccuracy) || item.balancedAccuracy < 0 || item.balancedAccuracy > 1 ||
        !Number.isFinite(item.macroF1) || item.macroF1 < 0 || item.macroF1 > 1 ||
        !item.byLabel || !item.byLabel["signal-present"] ||
        !Number.isSafeInteger(item.byLabel["signal-present"].support) ||
        item.byLabel["signal-present"].support < 1 ||
        !Number.isFinite(item.byLabel["signal-present"].precision) ||
        item.byLabel["signal-present"].precision < 0 || item.byLabel["signal-present"].precision > 1 ||
        !Number.isFinite(item.byLabel["signal-present"].recall) ||
        item.byLabel["signal-present"].recall < 0 || item.byLabel["signal-present"].recall > 1) {
      throw new RangeError("Calibración sin métricas válidas para la cabeza " + task + ".");
    }
    taskScores[task] = item.accuracy;
    taskBalancedAccuracy[task] = item.balancedAccuracy;
    taskMacroF1[task] = item.macroF1;
    const positive = item.byLabel["signal-present"];
    const positivePrecision = positive.precision;
    const positiveRecall = positive.recall;
    const positiveF2 = 4 * positivePrecision + positiveRecall === 0 ? 0 :
      5 * positivePrecision * positiveRecall / (4 * positivePrecision + positiveRecall);
    taskPositiveF2[task] = positiveF2;
    taskPositiveRecall[task] = positiveRecall;
    accuracySum += item.accuracy;
    balancedAccuracySum += item.balancedAccuracy;
    macroF1Sum += item.macroF1;
    positiveF2Sum += positiveF2;
    positiveRecallSum += positiveRecall;
  }
  const taskCount = NARRATIVE_NEURAL_SEQUENCE_TASKS.length;
  return Object.freeze({
    macroTaskPositiveF2: positiveF2Sum / taskCount,
    macroTaskPositiveRecall: positiveRecallSum / taskCount,
    macroTaskBalancedAccuracy: balancedAccuracySum / taskCount,
    macroTaskBalancedF1: (balancedAccuracySum + macroF1Sum) === 0 ? 0 :
      (2 * (balancedAccuracySum / taskCount) * (macroF1Sum / taskCount)) /
      ((balancedAccuracySum / taskCount) + (macroF1Sum / taskCount)),
    macroTaskF1: macroF1Sum / taskCount,
    macroTaskAccuracy: accuracySum / taskCount,
    microAccuracy: metrics.accuracy,
    taskScores: Object.freeze(taskScores),
    taskBalancedAccuracy: Object.freeze(taskBalancedAccuracy),
    taskMacroF1: Object.freeze(taskMacroF1),
    taskPositiveF2: Object.freeze(taskPositiveF2),
    taskPositiveRecall: Object.freeze(taskPositiveRecall)
  });
}


export interface NarrativeNeuralCalibrationGate {
  readonly accepted: boolean;
  readonly tolerance: number;
  readonly regressions: readonly Readonly<{
    metric: string;
    baseline: number;
    candidate: number;
  }>[];
}

/**
 * Reject a shared-encoder adaptation when calibration shows a material
 * regression in any of the eight narrative heads. The comparison is
 * calibration-only; test metrics are deliberately not accepted by this API.
 */
export function assessNarrativeNeuralCalibrationNonRegression(
  baseline: NarrativeNeuralCalibrationScore,
  candidate: NarrativeNeuralCalibrationScore,
  tolerance = 0.01
): NarrativeNeuralCalibrationGate {
  if (!baseline || !candidate || !Number.isFinite(tolerance) || tolerance < 0 || tolerance > 0.1) {
    throw new TypeError("Configuración de puerta de no-regresión narrativa inválida.");
  }
  const regressions: Array<{metric: string; baseline: number; candidate: number}> = [];
  const aggregateMetrics = [
    "macroTaskPositiveF2",
    "macroTaskPositiveRecall",
    "macroTaskBalancedAccuracy",
    "macroTaskBalancedF1",
    "macroTaskF1",
    "macroTaskAccuracy",
    "microAccuracy"
  ] as const;
  for (const metric of aggregateMetrics) {
    const before = baseline[metric], after = candidate[metric];
    if (!Number.isFinite(before) || !Number.isFinite(after) || before < 0 || before > 1 || after < 0 || after > 1) {
      throw new TypeError("Puntuación de calibración inválida para " + metric + ".");
    }
    if (after + tolerance < before) regressions.push(Object.freeze({metric, baseline: before, candidate: after}));
  }
  for (const task of NARRATIVE_NEURAL_SEQUENCE_TASKS) {
    for (const [metric, beforeMap, afterMap] of [
      ["positiveRecall", baseline.taskPositiveRecall, candidate.taskPositiveRecall],
      ["balancedAccuracy", baseline.taskBalancedAccuracy, candidate.taskBalancedAccuracy],
      ["macroF1", baseline.taskMacroF1, candidate.taskMacroF1]
    ] as const) {
      const before = beforeMap[task], after = afterMap[task];
      if (!Number.isFinite(before) || !Number.isFinite(after) || before < 0 || before > 1 || after < 0 || after > 1) {
        throw new TypeError("Puntuación de calibración inválida para " + task + "/" + metric + ".");
      }
      if (after + tolerance < before) {
        regressions.push(Object.freeze({metric: task + "/" + metric, baseline: before, candidate: after}));
      }
    }
  }
  return Object.freeze({
    accepted: regressions.length === 0,
    tolerance,
    regressions: Object.freeze(regressions)
  });
}

/** Positive means left is preferred; negative means right is preferred. */
export function compareNarrativeNeuralCalibrationScores(
  left: NarrativeNeuralCalibrationScore,
  right: NarrativeNeuralCalibrationScore
): number {
  for (const key of ["macroTaskPositiveF2", "macroTaskPositiveRecall", "macroTaskBalancedAccuracy", "macroTaskBalancedF1", "macroTaskF1", "macroTaskAccuracy", "microAccuracy"] as const) {
    if (left[key] !== right[key]) return left[key] > right[key] ? 1 : -1;
  }
  return 0;
}
