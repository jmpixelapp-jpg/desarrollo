import { NARRATIVE_NEURAL_SEQUENCE_TASKS } from "./narrative-neural-sequence-engine.js";
import type { NarrativeNeuralTask } from "./narrative-neural-engine.js";
import type { NarrativeNeuralTask } from "./narrative-neural-engine.js";

export interface NarrativeNeuralCalibrationMetrics {
  readonly accuracy: number;
  readonly byTask: Readonly<Record<string, { readonly examples: number; readonly accuracy: number }>>;
}
export interface NarrativeNeuralCalibrationScore {
  readonly macroTaskAccuracy: number;
  readonly microAccuracy: number;
  readonly taskScores: Readonly<Record<NarrativeNeuralTask, number>>;
}

/**
 * Gives every narrative head equal influence during checkpoint selection.
 * The micro score is retained only as a deterministic tie-breaker.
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
  let sum = 0;
  for (const task of NARRATIVE_NEURAL_SEQUENCE_TASKS) {
    const item = metrics.byTask[task];
    if (!item || !Number.isSafeInteger(item.examples) || item.examples < 1 ||
        !Number.isFinite(item.accuracy) || item.accuracy < 0 || item.accuracy > 1) {
      throw new RangeError("Calibración sin métricas válidas para la cabeza " + task + ".");
    }
    taskScores[task] = item.accuracy;
    sum += item.accuracy;
  }
  return Object.freeze({
    macroTaskAccuracy: sum / NARRATIVE_NEURAL_SEQUENCE_TASKS.length,
    microAccuracy: metrics.accuracy,
    taskScores: Object.freeze(taskScores)
  });
}
