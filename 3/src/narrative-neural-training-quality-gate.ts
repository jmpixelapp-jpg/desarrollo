/**
 * Acceptance gate for the eight weak-label narrative heads.
 *
 * Raw accuracy is not a valid majority-baseline comparison under severe
 * class imbalance. Require positive recovery and balanced accuracy above
 * the 0.5 majority-only baseline for every task. This is an engineering
 * minimum on weak labels, not evidence of human understanding.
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
    const negative = metric.byLabel["signal-absent"];
    const validClass = (value: typeof positive): value is NonNullable<typeof positive> =>
      !!value && Number.isSafeInteger(value.support) && value.support > 0 &&
      Number.isSafeInteger(value.truePositive) && value.truePositive >= 0 &&
      value.truePositive <= value.support;
    if (!validClass(positive) || !validClass(negative) ||
        positive.support + negative.support !== metric.examples) {
      failures.push(task + ": soporte o conteos por clase inválidos/incompletos.");
      continue;
    }
    const expectedAccuracy = (positive.truePositive + negative.truePositive) / metric.examples;
    if (Math.abs(metric.accuracy - expectedAccuracy) > 1e-9) {
      failures.push(task + ": exactitud agregada inconsistente con la matriz por clase.");
      continue;
    }
    if (positive.truePositive === 0) {
      failures.push(task + ": recall positivo cero; no se acepta la cabeza.");
    }
    const positiveRecall = positive.truePositive / positive.support;
    const negativeRecall = negative.truePositive / negative.support;
    const balancedAccuracy = (positiveRecall + negativeRecall) / 2;
    if (balancedAccuracy <= 0.5) {
      failures.push(task + ": no supera el baseline balanceado (balanced accuracy " +
        balancedAccuracy.toFixed(4) + " <= 0.5000).");
    }
  }
  return Object.freeze({
    passed: failures.length === 0 && tasksEvaluated === NARRATIVE_NEURAL_QUALITY_GATE_TASKS.length,
    failures: Object.freeze(failures),
    tasksEvaluated
  });
}
