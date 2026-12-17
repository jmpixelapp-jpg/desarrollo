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
  /** Calibration-only per-task/language/variant cells used by the acceptance gate. */
  readonly byTaskLanguageVariant?: Readonly<Record<string, {
    readonly examples: number;
    readonly accuracy: number;
    readonly balancedAccuracy: number;
    readonly byLabel: Readonly<Record<string, {
      readonly support: number;
      readonly precision: number;
      readonly recall: number;
    }>>;
  }>>;
}
export interface NarrativeNeuralCalibrationScore {
  readonly languageVariantAcceptancePassCount: number;
  readonly languageVariantCellsEvaluated: number;
  readonly taskAcceptancePassCount: number;
  readonly minimumTaskPositivePrecisionLiftRatio: number;
  readonly macroTaskPositivePrecisionLiftRatio: number;
  readonly macroTaskPositivePrecision: number;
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
 * First maximize calibration cells that satisfy the exact task/language/variant
 * acceptance criteria, then aggregate task acceptance and precision lift.
 * This aligns checkpoint selection with the independent gate without using test.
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
  let languageVariantAcceptancePassCount = 0;
  let languageVariantCellsEvaluated = 0;
  let taskAcceptancePassCount = 0;
  let accuracySum = 0;
  let balancedAccuracySum = 0;
  let macroF1Sum = 0;
  let minimumTaskPositivePrecisionLiftRatio = Number.POSITIVE_INFINITY;
  let positivePrecisionLiftRatioSum = 0;
  let positivePrecisionSum = 0;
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
    const prevalence = positive.support / item.examples;
    const precisionLiftRatio = prevalence > 0 ? positivePrecision / prevalence : 0;
    minimumTaskPositivePrecisionLiftRatio = Math.min(minimumTaskPositivePrecisionLiftRatio, precisionLiftRatio);
    if (positiveRecall > 0 && positivePrecision + 1e-12 >= 1.5 * prevalence && item.balancedAccuracy > 0.5) {
      taskAcceptancePassCount += 1;
    }
    positivePrecisionLiftRatioSum += precisionLiftRatio;
    positivePrecisionSum += positivePrecision;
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
  if (metrics.byTaskLanguageVariant !== undefined) {
    if (!metrics.byTaskLanguageVariant || typeof metrics.byTaskLanguageVariant !== "object" ||
        Array.isArray(metrics.byTaskLanguageVariant)) {
      throw new TypeError("Métricas de calibración por tarea/idioma-variante inválidas.");
    }
    for (const [key, item] of Object.entries(metrics.byTaskLanguageVariant)) {
      const byLabel = item?.byLabel;
      const positive = byLabel?.["signal-present"];
      const negative = byLabel?.["signal-absent"];
      const positiveSupport = positive?.support ?? 0;
      const negativeSupport = negative?.support ?? 0;
      const taskLanguageVariant = key.split("/");
      if (!NARRATIVE_NEURAL_SEQUENCE_TASKS.includes(taskLanguageVariant[0] as NarrativeNeuralTask) ||
          taskLanguageVariant.length !== 3 ||
          taskLanguageVariant.some(part => !part || part !== part.trim()) ||
          !Number.isSafeInteger(item?.examples) || item.examples < 1 ||
          !Number.isFinite(item?.balancedAccuracy) || item.balancedAccuracy < 0 || item.balancedAccuracy > 1 ||
          !byLabel || typeof byLabel !== "object" || Array.isArray(byLabel) ||
          Object.keys(byLabel).length < 1 || Object.keys(byLabel).length > 2 ||
          Object.keys(byLabel).some(label => label !== "signal-present" && label !== "signal-absent") ||
          (positive && (!Number.isSafeInteger(positive.support) || positive.support < 0 ||
            !Number.isFinite(positive.precision) || positive.precision < 0 || positive.precision > 1 ||
            !Number.isFinite(positive.recall) || positive.recall < 0 || positive.recall > 1)) ||
          (negative && (!Number.isSafeInteger(negative.support) || negative.support < 0 ||
            !Number.isFinite(negative.recall) || negative.recall < 0 || negative.recall > 1)) ||
          positiveSupport + negativeSupport !== item.examples) {
        throw new RangeError("Celda de calibración inválida: " + key + ".");
      }
      // One-class cells are present in the corpus but, like the acceptance gate,
      // are excluded from per-cell discrimination scoring.
      if (positiveSupport === 0 || negativeSupport === 0) continue;
      languageVariantCellsEvaluated += 1;
      const prevalence = positiveSupport / item.examples;
      const precisionLiftRatio = prevalence > 0 ? positive!.precision / prevalence : 0;
      // Recompute balanced accuracy from class recalls, exactly as the gate does;
      // never trust a pre-aggregated scalar that could hide a weak negative recall.
      const gateBalancedAccuracy = (positive!.recall + negative!.recall) / 2;
      if (positive!.recall > 0 && positive!.precision + 1e-12 >= 1.5 * prevalence && gateBalancedAccuracy > 0.5) {
        languageVariantAcceptancePassCount += 1;
      }
    }
  }
  const taskCount = NARRATIVE_NEURAL_SEQUENCE_TASKS.length;
  return Object.freeze({
    languageVariantAcceptancePassCount,
    languageVariantCellsEvaluated,
    taskAcceptancePassCount,
    // The gate evaluates task/language/variant cells independently. Use the
    // count of calibration cells meeting all three conditions as the primary
    // checkpoint objective; task-level precision lift remains a safeguard.
    minimumTaskPositivePrecisionLiftRatio,
    macroTaskPositivePrecisionLiftRatio: positivePrecisionLiftRatioSum / taskCount,
    macroTaskPositivePrecision: positivePrecisionSum / taskCount,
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

/** Positive means left is preferred; negative means right is preferred. */
export function compareNarrativeNeuralCalibrationScores(
  left: NarrativeNeuralCalibrationScore,
  right: NarrativeNeuralCalibrationScore
): number {
  for (const key of ["languageVariantAcceptancePassCount", "taskAcceptancePassCount", "minimumTaskPositivePrecisionLiftRatio", "macroTaskPositivePrecisionLiftRatio", "macroTaskPositivePrecision", "macroTaskBalancedAccuracy", "macroTaskPositiveF2", "macroTaskPositiveRecall", "macroTaskBalancedF1", "macroTaskF1", "macroTaskAccuracy", "microAccuracy"] as const) {
    if (left[key] !== right[key]) return left[key] > right[key] ? 1 : -1;
  }
  return 0;
}
