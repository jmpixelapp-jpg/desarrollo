/**
 * Acceptance gate for the eight weak-label narrative heads.
 *
 * Raw accuracy is not a valid majority-baseline comparison under severe
 * class imbalance. Require positive recovery, balanced accuracy above the
 * 0.5 majority-only baseline, and at least 1.5x positive precision enrichment
 * over prevalence for every task. This is an engineering minimum on weak
 * labels, not evidence of human understanding.
 */
export interface NarrativeNeuralWeakLabelTaskMetrics {
  readonly examples: number;
  readonly accuracy: number;
  readonly byLabel: Readonly<Record<string, {
    readonly support: number;
    readonly predicted: number;
    readonly truePositive: number;
  }>>;
}

export interface NarrativeNeuralWeakLabelQualityGate {
  readonly passed: boolean;
  readonly failures: readonly string[];
  readonly tasksEvaluated: number;
}

export const NARRATIVE_NEURAL_MIN_POSITIVE_PRECISION_LIFT_RATIO = 1.5 as const;

export const NARRATIVE_NEURAL_QUALITY_GATE_TASKS = Object.freeze([
  "character", "memory", "event", "dialogue",
  "reference", "temporal", "causal", "coherence"
] as const);

export function evaluateNarrativeNeuralWeakLabelQualityGate(
  byTask: Readonly<Record<string, NarrativeNeuralWeakLabelTaskMetrics>>
): NarrativeNeuralWeakLabelQualityGate {
  const failures: string[] = [];
  let tasksEvaluated = 0;
  if (!byTask || typeof byTask !== "object" || Array.isArray(byTask)) {
    return Object.freeze({
      passed: false,
      failures: Object.freeze(["No se proporcionaron métricas por tarea."]),
      tasksEvaluated
    });
  }
  for (const task of NARRATIVE_NEURAL_QUALITY_GATE_TASKS) {
    const metric = byTask[task];
    if (!metric || typeof metric !== "object" || Array.isArray(metric) || !Number.isSafeInteger(metric.examples) || metric.examples <= 0 ||
        !Number.isFinite(metric.accuracy) || metric.accuracy < 0 || metric.accuracy > 1 ||
        !metric.byLabel || typeof metric.byLabel !== "object" || Array.isArray(metric.byLabel)) {
      failures.push(task + ": faltan métricas de evaluación válidas.");
      continue;
    }
    tasksEvaluated += 1;
    const positive = metric.byLabel["signal-present"];
    const negative = metric.byLabel["signal-absent"];
    const validClass = (value: typeof positive): value is NonNullable<typeof positive> =>
      !!value && Number.isSafeInteger(value.support) && value.support > 0 &&
      Number.isSafeInteger(value.predicted) && value.predicted >= 0 &&
      value.predicted <= metric.examples &&
      Number.isSafeInteger(value.truePositive) && value.truePositive >= 0 &&
      value.truePositive <= value.support && value.truePositive <= value.predicted;
    if (!validClass(positive) || !validClass(negative) ||
        positive.support + negative.support !== metric.examples ||
        positive.predicted + negative.predicted !== metric.examples) {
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
    const positivePrecision = positive.predicted > 0 ? positive.truePositive / positive.predicted : 0;
    const positivePrevalence = positive.support / metric.examples;
    if (positivePrecision < NARRATIVE_NEURAL_MIN_POSITIVE_PRECISION_LIFT_RATIO * positivePrevalence) {
      failures.push(task + ": precision positiva insuficiente frente a prevalencia (" +
        positivePrecision.toFixed(4) + " < " +
        (NARRATIVE_NEURAL_MIN_POSITIVE_PRECISION_LIFT_RATIO * positivePrevalence).toFixed(4) +
        "; requiere al menos " + NARRATIVE_NEURAL_MIN_POSITIVE_PRECISION_LIFT_RATIO.toFixed(1) + "x).");
    }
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
