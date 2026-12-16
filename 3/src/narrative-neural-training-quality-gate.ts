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
  /** Cells with both gold classes present; only these admit per-cell discrimination metrics. */
  readonly languageVariantCellsEvaluated: number;
  /** All observed task/language/variant cells, including single-class cells. */
  readonly languageVariantCellsObserved: number;
  readonly languageVariantCellsSingleClass: number;
}

export const NARRATIVE_NEURAL_MIN_POSITIVE_PRECISION_LIFT_RATIO = 1.5 as const;

export const NARRATIVE_NEURAL_QUALITY_GATE_TASKS = Object.freeze([
  "character", "memory", "event", "dialogue",
  "reference", "temporal", "causal", "coherence"
] as const);

function validateTaskMetric(
  metric: NarrativeNeuralWeakLabelTaskMetrics | undefined,
  label: string,
  failures: string[]
): boolean {
  if (!metric || typeof metric !== "object" || Array.isArray(metric) ||
      !Number.isSafeInteger(metric.examples) || metric.examples <= 0 ||
      !Number.isFinite(metric.accuracy) || metric.accuracy < 0 || metric.accuracy > 1 ||
      !metric.byLabel || typeof metric.byLabel !== "object" || Array.isArray(metric.byLabel)) {
    failures.push(label + ": faltan métricas de evaluación válidas.");
    return false;
  }
  const classKeys = Object.keys(metric.byLabel).sort();
  if (classKeys.length !== 2 || classKeys[0] !== "signal-absent" || classKeys[1] !== "signal-present") {
    failures.push(label + ": el catálogo de clases debe contener exactamente signal-present y signal-absent.");
    return false;
  }
  const positive = metric.byLabel["signal-present"];
  const negative = metric.byLabel["signal-absent"];
  const validClass = (value: typeof positive): value is NonNullable<typeof positive> =>
    !!value && typeof value === "object" && !Array.isArray(value) &&
    Number.isSafeInteger(value.support) && value.support > 0 &&
    Number.isSafeInteger(value.predicted) && value.predicted >= 0 &&
    value.predicted <= metric.examples &&
    Number.isSafeInteger(value.truePositive) && value.truePositive >= 0 &&
    value.truePositive <= value.support && value.truePositive <= value.predicted;
  if (!validClass(positive) || !validClass(negative) ||
      positive.support + negative.support !== metric.examples ||
      positive.predicted + negative.predicted !== metric.examples) {
    failures.push(label + ": soporte o conteos por clase inválidos/incompletos.");
    return false;
  }
  const expectedAccuracy = (positive.truePositive + negative.truePositive) / metric.examples;
  if (Math.abs(metric.accuracy - expectedAccuracy) > 1e-9) {
    failures.push(label + ": exactitud agregada inconsistente con la matriz por clase.");
    return false;
  }
  if (positive.truePositive === 0) {
    failures.push(label + ": recall positivo cero; no se acepta la cabeza.");
  }
  const positiveRecall = positive.truePositive / positive.support;
  const negativeRecall = negative.truePositive / negative.support;
  const positivePrecision = positive.predicted > 0 ? positive.truePositive / positive.predicted : 0;
  const positivePrevalence = positive.support / metric.examples;
  if (positivePrecision + 1e-12 < NARRATIVE_NEURAL_MIN_POSITIVE_PRECISION_LIFT_RATIO * positivePrevalence) {
    failures.push(label + ": precision positiva insuficiente frente a prevalencia (" +
      positivePrecision.toFixed(4) + " < " +
      (NARRATIVE_NEURAL_MIN_POSITIVE_PRECISION_LIFT_RATIO * positivePrevalence).toFixed(4) +
      "; requiere al menos " + NARRATIVE_NEURAL_MIN_POSITIVE_PRECISION_LIFT_RATIO.toFixed(1) + "x).");
  }
  const balancedAccuracy = (positiveRecall + negativeRecall) / 2;
  if (balancedAccuracy <= 0.5) {
    failures.push(label + ": no supera el baseline balanceado (balanced accuracy " +
      balancedAccuracy.toFixed(4) + " <= 0.5000).");
  }
  return true;
}

function validateLanguageVariantMetric(
  metric: NarrativeNeuralWeakLabelTaskMetrics | undefined,
  label: string,
  failures: string[]
): { examples: number; counts: Map<string, { support: number; predicted: number; truePositive: number }>; hasBothClasses: boolean } | undefined {
  if (!metric || typeof metric !== "object" || Array.isArray(metric) ||
      !Number.isSafeInteger(metric.examples) || metric.examples <= 0 ||
      !Number.isFinite(metric.accuracy) || metric.accuracy < 0 || metric.accuracy > 1 ||
      !metric.byLabel || typeof metric.byLabel !== "object" || Array.isArray(metric.byLabel)) {
    failures.push(label + ": faltan métricas de celda válidas.");
    return undefined;
  }
  const counts = new Map<string, { support: number; predicted: number; truePositive: number }>();
  for (const className of ["signal-present", "signal-absent"]) {
    counts.set(className, { support: 0, predicted: 0, truePositive: 0 });
  }
  for (const [className, value] of Object.entries(metric.byLabel)) {
    if (!counts.has(className) || !value || typeof value !== "object" || Array.isArray(value) ||
        !Number.isSafeInteger(value.support) || value.support < 0 ||
        !Number.isSafeInteger(value.predicted) || value.predicted < 0 || value.predicted > metric.examples ||
        !Number.isSafeInteger(value.truePositive) || value.truePositive < 0 ||
        value.truePositive > value.support || value.truePositive > value.predicted) {
      failures.push(label + ": matriz de confusión de celda inválida.");
      return undefined;
    }
    counts.set(className, {
      support: value.support,
      predicted: value.predicted,
      truePositive: value.truePositive
    });
  }
  const values = [...counts.values()];
  const supportTotal = values.reduce((sum, value) => sum + value.support, 0);
  const predictedTotal = values.reduce((sum, value) => sum + value.predicted, 0);
  const truePositiveTotal = values.reduce((sum, value) => sum + value.truePositive, 0);
  if (supportTotal !== metric.examples || predictedTotal !== metric.examples ||
      Math.abs(metric.accuracy - truePositiveTotal / metric.examples) > 1e-9) {
    failures.push(label + ": la matriz de celda no reconstruye ejemplos, predicciones y exactitud.");
    return undefined;
  }
  return {
    examples: metric.examples,
    counts,
    hasBothClasses: values.every(value => value.support > 0)
  };
}

export function evaluateNarrativeNeuralWeakLabelQualityGate(
  byTask: Readonly<Record<string, NarrativeNeuralWeakLabelTaskMetrics>>,
  byTaskLanguageVariant?: Readonly<Record<string, NarrativeNeuralWeakLabelTaskMetrics>>,
  expectedLanguageVariantPairs?: readonly string[]
): NarrativeNeuralWeakLabelQualityGate {
  const failures: string[] = [];
  let tasksEvaluated = 0;
  let languageVariantCellsEvaluated = 0;
  let languageVariantCellsObserved = 0;
  let languageVariantCellsSingleClass = 0;
  const examplesByTaskLanguageVariant = new Map<string, number>();
  const classCountsByTaskLanguageVariant = new Map<string, Map<string, { support: number; predicted: number; truePositive: number }>>();
  if (!byTask || typeof byTask !== "object" || Array.isArray(byTask)) {
    return Object.freeze({
      passed: false,
      failures: Object.freeze(["No se proporcionaron métricas por tarea."]),
      tasksEvaluated,
      languageVariantCellsEvaluated,
      languageVariantCellsObserved,
      languageVariantCellsSingleClass
    });
  }
  const actualTaskKeys = Object.keys(byTask).sort();
  for (const key of actualTaskKeys) {
    if (!NARRATIVE_NEURAL_QUALITY_GATE_TASKS.includes(key as typeof NARRATIVE_NEURAL_QUALITY_GATE_TASKS[number])) {
      failures.push("Tarea agregada fuera del catálogo: " + key + ".");
    }
  }
  for (const task of NARRATIVE_NEURAL_QUALITY_GATE_TASKS) {
    const metric = byTask[task];
    if (validateTaskMetric(metric, task, failures)) tasksEvaluated += 1;
  }
  if (byTaskLanguageVariant !== undefined) {
    const expectedPairs = expectedLanguageVariantPairs;
    const validExpectedPairs = Array.isArray(expectedPairs) && expectedPairs.length > 0 &&
      expectedPairs.every(pair => typeof pair === "string" && pair.length > 0 && pair === pair.trim() &&
        pair.split("/").length === 2 && pair.split("/").every(part => part.length > 0 && part === part.trim())) &&
      new Set(expectedPairs).size === expectedPairs.length;
    if (!validExpectedPairs) {
      failures.push("El catálogo esperado de pares idioma-variante debe ser explícito, canónico y sin duplicados.");
    }
    if (!byTaskLanguageVariant || typeof byTaskLanguageVariant !== "object" ||
        Array.isArray(byTaskLanguageVariant) || Object.keys(byTaskLanguageVariant).length === 0) {
      failures.push("No se proporcionaron métricas válidas por tarea e idioma-variante.");
    } else {
      for (const [key, metric] of Object.entries(byTaskLanguageVariant)) {
        const separator = key.indexOf("/");
        const task = separator < 0 ? "" : key.slice(0, separator);
        const pair = separator < 0 ? "" : key.slice(separator + 1);
        const pairParts = pair.split("/");
        if (!NARRATIVE_NEURAL_QUALITY_GATE_TASKS.includes(task as typeof NARRATIVE_NEURAL_QUALITY_GATE_TASKS[number]) ||
            pairParts.length !== 2 || pairParts.some(part => part.length === 0 || part !== part.trim())) {
          failures.push("Grupo tarea/idioma-variante inválido: " + key + ".");
          continue;
        }
        const cell = validateLanguageVariantMetric(metric, task + " [" + pair + "]", failures);
        if (cell) {
          languageVariantCellsObserved += 1;
          if (cell.hasBothClasses) {
            languageVariantCellsEvaluated += 1;
            validateTaskMetric(metric, task + " [" + pair + "]", failures);
          } else {
            // A one-class cell cannot define balanced accuracy or positive-class lift.
            // It still contributes all counts to coverage and aggregate reconstruction.
            languageVariantCellsSingleClass += 1;
          }
          examplesByTaskLanguageVariant.set(task,
            (examplesByTaskLanguageVariant.get(task) ?? 0) + cell.examples);
          const classTotals = classCountsByTaskLanguageVariant.get(task) ?? new Map();
          for (const label of ["signal-present", "signal-absent"]) {
            const current = classTotals.get(label) ?? { support: 0, predicted: 0, truePositive: 0 };
            const classCell = cell.counts.get(label)!;
            current.support += classCell.support;
            current.predicted += classCell.predicted;
            current.truePositive += classCell.truePositive;
            classTotals.set(label, current);
          }
          classCountsByTaskLanguageVariant.set(task, classTotals);
        }
      }
      if (validExpectedPairs) {
        const expectedKeys = NARRATIVE_NEURAL_QUALITY_GATE_TASKS.flatMap(task =>
          expectedPairs!.map(pair => task + "/" + pair));
        const actualKeys = Object.keys(byTaskLanguageVariant);
        for (const key of expectedKeys) {
          if (!Object.prototype.hasOwnProperty.call(byTaskLanguageVariant, key)) {
            failures.push("Falta celda obligatoria tarea/idioma-variante: " + key + ".");
          }
        }
        for (const key of actualKeys) {
          if (!expectedKeys.includes(key)) {
            failures.push("Celda tarea/idioma-variante fuera del catálogo objetivo: " + key + ".");
          }
        }
      }
      for (const task of NARRATIVE_NEURAL_QUALITY_GATE_TASKS) {
        const aggregate = byTask[task];
        if (aggregate && Number.isSafeInteger(aggregate.examples) && aggregate.examples > 0) {
          if (examplesByTaskLanguageVariant.get(task) !== aggregate.examples) {
            failures.push(task + ": cobertura idioma-variante incompleta; las celdas válidas no particionan todos los ejemplos agregados.");
          }
          const totals = classCountsByTaskLanguageVariant.get(task);
          for (const label of ["signal-present", "signal-absent"]) {
            const expected = aggregate.byLabel?.[label];
            const actual = totals?.get(label);
            if (!expected || !actual ||
                actual.support !== expected.support ||
                actual.predicted !== expected.predicted ||
                actual.truePositive !== expected.truePositive) {
              failures.push(task + ": la matriz por variante no reconstruye los conteos agregados de " + label + ".");
            }
          }
        }
      }
    }
  }
  return Object.freeze({
    passed: failures.length === 0 && tasksEvaluated === NARRATIVE_NEURAL_QUALITY_GATE_TASKS.length &&
      (byTaskLanguageVariant === undefined || languageVariantCellsObserved === Object.keys(byTaskLanguageVariant).length),
    failures: Object.freeze(failures),
    tasksEvaluated,
    languageVariantCellsEvaluated,
    languageVariantCellsObserved,
    languageVariantCellsSingleClass
  });
}
