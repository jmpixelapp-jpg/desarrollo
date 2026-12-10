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
  /** Mean positive recall on the five protected low-recovery narrative heads. */
  readonly macroRareTaskPositiveRecall?: number;
  /** Mean positive precision on character, memory, event, causal and coherence. */
  readonly macroRareTaskPositivePrecision?: number;
  /** Mean positive F1 on character, memory, event, causal and coherence. */
  readonly macroRareTaskPositiveF1?: number;
  /** Lowest positive F1 among character, memory, event, causal and coherence. */
  readonly minimumRareTaskPositiveF1?: number;
  /** Lowest positive recall among character, memory, event, causal and coherence. */
  readonly minimumRareTaskPositiveRecall?: number;
  /** Lowest 95% Wilson lower confidence bound for rare-head positive recall. */
  readonly minimumRareTaskPositiveRecallLowerBound?: number;
  readonly taskPositiveRecallLowerBound: Readonly<Record<NarrativeNeuralTask, number>>;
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
 * First maximize the minimum positive F1 and recall across character, memory, event,
 * causal and coherence, so no weak head is abandoned. Then maximize their mean recall
 * before optimizing positive-class F2 and balanced-performance safeguards.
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
  let rarePositiveRecallSum = 0;
  let rarePositivePrecisionSum = 0;
  let rarePositiveF1Sum = 0;
  const taskPositiveRecallLowerBound = {} as Record<NarrativeNeuralTask, number>;
  const rareTaskPositiveRecalls: number[] = [];
  const rareTaskPositiveRecallLowerBounds: number[] = [];
  const rareTaskPositiveF1s: number[] = [];
  for (const task of NARRATIVE_NEURAL_SEQUENCE_TASKS) {
    const item = metrics.byTask[task];
    if (!item || !Number.isSafeInteger(item.examples) || item.examples < 1 ||
        !Number.isFinite(item.accuracy) || item.accuracy < 0 || item.accuracy > 1 ||
        !Number.isFinite(item.balancedAccuracy) || item.balancedAccuracy < 0 || item.balancedAccuracy > 1 ||
        !Number.isFinite(item.macroF1) || item.macroF1 < 0 || item.macroF1 > 1 ||
        !item.byLabel || !item.byLabel["signal-present"] ||
        !Number.isSafeInteger(item.byLabel["signal-present"].support) ||
        item.byLabel["signal-present"].support < 1 ||
        item.byLabel["signal-present"].support > item.examples ||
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
    // Calibration partitions can contain very few positives for rare heads.
    // Rank recall conservatively with a Wilson lower bound instead of treating
    // 1/7 and 20/140 as equally reliable point estimates.
    const positiveSupport = positive.support;
    const observedTruePositives = Math.max(0, Math.min(positiveSupport,
      Math.round(positiveRecall * positiveSupport)));
    const z = 1.96;
    const zSquared = z * z;
    const wilsonDenominator = 1 + zSquared / positiveSupport;
    const wilsonCenter = (observedTruePositives / positiveSupport) +
      zSquared / (2 * positiveSupport);
    const wilsonMargin = z * Math.sqrt(
      (observedTruePositives * (positiveSupport - observedTruePositives) /
        (positiveSupport * positiveSupport * positiveSupport)) +
      zSquared / (4 * positiveSupport * positiveSupport)
    );
    const recallLowerBound = Math.max(0,
      (wilsonCenter - wilsonMargin) / wilsonDenominator);
    taskPositiveRecallLowerBound[task] = recallLowerBound;
    const positiveF2 = 4 * positivePrecision + positiveRecall === 0 ? 0 :
      5 * positivePrecision * positiveRecall / (4 * positivePrecision + positiveRecall);
    taskPositiveF2[task] = positiveF2;
    taskPositiveRecall[task] = positiveRecall;
    accuracySum += item.accuracy;
    balancedAccuracySum += item.balancedAccuracy;
    macroF1Sum += item.macroF1;
    positiveF2Sum += positiveF2;
    positiveRecallSum += positiveRecall;
    if (task === "character" || task === "memory" || task === "event" || task === "causal" || task === "coherence") {
      rarePositiveRecallSum += positiveRecall;
      rarePositivePrecisionSum += positivePrecision;
      const positiveF1 = positivePrecision + positiveRecall === 0 ? 0 :
        2 * positivePrecision * positiveRecall / (positivePrecision + positiveRecall);
      rarePositiveF1Sum += positiveF1;
      rareTaskPositiveRecalls.push(positiveRecall);
      rareTaskPositiveRecallLowerBounds.push(recallLowerBound);
      rareTaskPositiveF1s.push(positiveF1);
    }
  }
  const taskCount = NARRATIVE_NEURAL_SEQUENCE_TASKS.length;
  return Object.freeze({
    macroTaskPositiveF2: positiveF2Sum / taskCount,
    macroTaskPositiveRecall: positiveRecallSum / taskCount,
    macroRareTaskPositiveRecall: rarePositiveRecallSum / 5,
    macroRareTaskPositivePrecision: rarePositivePrecisionSum / 5,
    macroRareTaskPositiveF1: rarePositiveF1Sum / 5,
    minimumRareTaskPositiveF1: Math.min(...rareTaskPositiveF1s),
    minimumRareTaskPositiveRecall: Math.min(...rareTaskPositiveRecalls),
    minimumRareTaskPositiveRecallLowerBound: Math.min(...rareTaskPositiveRecallLowerBounds),
    taskPositiveRecallLowerBound: Object.freeze(taskPositiveRecallLowerBound),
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
  // Guard the weakest heads with a precision/recall-balanced positive F1
  // before maximizing recall. This prevents a classifier that predicts
  // almost everything as positive from winning on recall alone.
  for (const key of ["minimumRareTaskPositiveF1", "macroRareTaskPositiveF1",
    "minimumRareTaskPositiveRecallLowerBound", "minimumRareTaskPositiveRecall",
    "macroRareTaskPositiveRecall",
    "macroRareTaskPositivePrecision"] as const) {
    if (Number.isFinite(left[key]) && Number.isFinite(right[key]) && left[key] !== right[key]) {
      return left[key]! > right[key]! ? 1 : -1;
    }
  }
  for (const key of ["macroTaskPositiveF2", "macroTaskBalancedF1", "macroTaskBalancedAccuracy",
    "macroTaskPositiveRecall", "macroTaskF1", "macroTaskAccuracy", "microAccuracy"] as const) {
    if (left[key] !== right[key]) return left[key] > right[key] ? 1 : -1;
  }
  return 0;
}
