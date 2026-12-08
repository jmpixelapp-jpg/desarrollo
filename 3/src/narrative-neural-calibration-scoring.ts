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
  /** Weakest head controls selection so aggregate scores cannot hide a collapsed task. */
  readonly minimumTaskPositiveF2: number;
  readonly minimumTaskPositiveRecall: number;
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
 * Select checkpoints by class-balanced performance, not raw accuracy.
 * The harmonic mean of macro-F1 and balanced accuracy is primary. Positive F2
 * and recall remain important secondary signals, but cannot justify predicting
 * every example as positive when that destroys precision and negative recall.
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
    minimumTaskPositiveF2: Math.min(...Object.values(taskPositiveF2)),
    minimumTaskPositiveRecall: Math.min(...Object.values(taskPositiveRecall)),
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

export interface NarrativeNeuralWeakLabelQualityAudit {
  readonly passed: boolean;
  readonly minimumPositiveSupport: number;
  readonly minimumPositiveRecall: number;
  readonly byTask: Readonly<Record<NarrativeNeuralTask, {
    readonly positiveSupport: number;
    readonly positivePrevalence: number;
    readonly positivePrecision: number;
    readonly positiveRecall: number;
    readonly precisionLift: number;
    readonly passed: boolean;
  }>>;
  readonly failures: readonly string[];
}

/**
 * Promotion audit for the eight heads against held-out weak labels.
 * This is deliberately not human gold and never makes a checkpoint production-ready.
 */
export function auditNarrativeNeuralWeakLabelQuality(
  metrics: NarrativeNeuralCalibrationMetrics,
  minimumPositiveSupport = 5,
  minimumPositiveRecall = 0.5
): NarrativeNeuralWeakLabelQualityAudit {
  if (!Number.isSafeInteger(minimumPositiveSupport) || minimumPositiveSupport < 1 ||
      !Number.isFinite(minimumPositiveRecall) || minimumPositiveRecall <= 0 || minimumPositiveRecall > 1) {
    throw new RangeError("Parámetros del control de calidad débiles inválidos.");
  }
  const byTask = {} as Record<NarrativeNeuralTask, {
    positiveSupport: number; positivePrevalence: number; positivePrecision: number;
    positiveRecall: number; precisionLift: number; passed: boolean;
  }>;
  const failures: string[] = [];
  for (const task of NARRATIVE_NEURAL_SEQUENCE_TASKS) {
    const item = metrics?.byTask?.[task];
    const positive = item?.byLabel?.["signal-present"];
    if (!item || !Number.isSafeInteger(item.examples) || item.examples < 1 ||
        !positive || !Number.isSafeInteger(positive.support) || positive.support < 0 ||
        !Number.isFinite(positive.precision) || positive.precision < 0 || positive.precision > 1 ||
        !Number.isFinite(positive.recall) || positive.recall < 0 || positive.recall > 1) {
      throw new TypeError("Evaluación débil inválida para la cabeza " + task + ".");
    }
    const prevalence = positive.support / item.examples;
    const lift = positive.precision - prevalence;
    const taskFailures: string[] = [];
    if (positive.support < minimumPositiveSupport) taskFailures.push("soporte positivo insuficiente");
    if (positive.recall < minimumPositiveRecall) taskFailures.push("recall positivo inferior al mínimo");
    if (positive.precision <= prevalence) taskFailures.push("precisión no supera prevalencia");
    for (const failure of taskFailures) failures.push(task + ": " + failure);
    byTask[task] = Object.freeze({
      positiveSupport: positive.support,
      positivePrevalence: prevalence,
      positivePrecision: positive.precision,
      positiveRecall: positive.recall,
      precisionLift: lift,
      passed: taskFailures.length === 0
    });
  }
  return Object.freeze({
    passed: failures.length === 0,
    minimumPositiveSupport,
    minimumPositiveRecall,
    byTask: Object.freeze(byTask),
    failures: Object.freeze(failures)
  });
}

/** Positive means left is preferred; negative means right is preferred. */
export function compareNarrativeNeuralCalibrationScores(
  left: NarrativeNeuralCalibrationScore,
  right: NarrativeNeuralCalibrationScore
): number {
  // Maximize the weakest narrative capability first. A strong average must not
  // conceal a memory/causality head that has collapsed to zero positive recall.
  for (const key of ["minimumTaskPositiveF2", "minimumTaskPositiveRecall", "macroTaskPositiveF2", "macroTaskBalancedF1", "macroTaskBalancedAccuracy", "macroTaskF1", "macroTaskPositiveRecall", "macroTaskAccuracy", "microAccuracy"] as const) {
    if (left[key] !== right[key]) return left[key] > right[key] ? 1 : -1;
  }
  return 0;
}
