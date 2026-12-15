/**
 * Acceptance gate for the eight weak-label narrative heads.
 *
 * Training completion is not model acceptance: each task must beat its
 * majority-class baseline and recover at least one supported positive case.
 * This is a minimum software-quality gate, not evidence of human understanding.
 */
export interface NarrativeNeuralWeakLabelTaskMetrics {
  readonly examples: number;
  readonly accuracy: number;
  readonly byLabel: Readonly<Record<string, {
    readonly support: number;
    readonly truePositive: number;
  }>>;
}

export interface NarrativeNeuralWeakLabelQualityGate {
  readonly passed: boolean;
  readonly failures: readonly string[];
  readonly tasksEvaluated: number;
}

export const NARRATIVE_NEURAL_QUALITY_GATE_TASKS = Object.freeze([
  "character", "memory", "event", "dialogue",
  "reference", "temporal", "causal", "coherence"
] as const);

export function evaluateNarrativeNeuralWeakLabelQualityGate(
  byTask: Readonly<Record<string, NarrativeNeuralWeakLabelTaskMetrics>>
): NarrativeNeuralWeakLabelQualityGate {
  const failures: string[] = [];
  let tasksEvaluated = 0;
  if (!byTask || typeof byTask !== "object") {
    return Object.freeze({
      passed: false,
      failures: Object.freeze(["No se proporcionaron métricas por tarea."]),
      tasksEvaluated
    });
  }
  for (const task of NARRATIVE_NEURAL_QUALITY_GATE_TASKS) {
    const metric = byTask[task];
    if (!metric || !Number.isSafeInteger(metric.examples) || metric.examples <= 0 ||
        !Number.isFinite(metric.accuracy) || metric.accuracy < 0 || metric.accuracy > 1 ||
        !metric.byLabel || typeof metric.byLabel !== "object") {
      failures.push(task + ": faltan métricas de evaluación válidas.");
      continue;
    }
    tasksEvaluated += 1;
    const positive = metric.byLabel["signal-present"];
    if (!positive || !Number.isSafeInteger(positive.support) || positive.support <= 0) {
      failures.push(task + ": no hay soporte positivo evaluable.");
    } else if (!Number.isSafeInteger(positive.truePositive) || positive.truePositive <= 0) {
      failures.push(task + ": recall positivo cero; no se acepta la cabeza.");
    }
    const supports = Object.values(metric.byLabel).map(value => value.support);
    if (supports.length === 0 || supports.some(value => !Number.isSafeInteger(value) || value < 0)) {
      failures.push(task + ": soporte por clase inválido.");
      continue;
    }
    const majorityAccuracy = Math.max(...supports) / metric.examples;
    if (metric.accuracy <= majorityAccuracy) {
      failures.push(task + ": no supera el baseline de clase mayoritaria (" +
        metric.accuracy.toFixed(4) + " <= " + majorityAccuracy.toFixed(4) + ").");
    }
  }
  return Object.freeze({
    passed: failures.length === 0 && tasksEvaluated === NARRATIVE_NEURAL_QUALITY_GATE_TASKS.length,
    failures: Object.freeze(failures),
    tasksEvaluated
  });
}
