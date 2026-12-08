#!/usr/bin/env node
/**
 * DATA-30: validates the privacy-safe aggregate report emitted by the
 * COMPRENSIÓN-30 recurrent baseline. This audits report integrity and gates
 * claims; it does not retrain the model or certify linguistic competence.
 */
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const DEFAULT_REPORT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../reports/comprension30-rnn-multitask-baseline-2026-12-08.json"
);

const TASKS = Object.freeze([
  "character", "memory", "event", "dialogue",
  "reference", "temporal", "causal", "coherence"
]);

function invariant(condition, message) {
  if (!condition) throw new Error("Auditor baseline neuronal DATA-30: " + message);
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function metric(value, label) {
  invariant(typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1,
    label + " debe ser un número finito entre 0 y 1.");
}

export function auditNeuralBaselineReport(report) {
  invariant(isRecord(report) && report.schemaVersion === "1.0.0" &&
    report.reportId === "DATA30-RNN-MULTITASK-BASELINE",
    "identidad o versión de informe no reconocida.");
  invariant(report.architecture === "locale-segmented-unicode-token-elman-rnn-bptt-multitask-v2",
    "arquitectura inesperada; revisar migración del esquema.");
  invariant(isRecord(report.dataset) && report.dataset.documentsRead === 1940 &&
    report.dataset.trainingExamples > 0 && report.dataset.calibrationExamples > 0 &&
    report.dataset.evaluationExamples > 0,
    "conteos de documentos/particiones ausentes o inconsistentes.");
  invariant(isRecord(report.hyperparameters) && Number.isSafeInteger(report.hyperparameters.epochs) &&
    report.hyperparameters.epochs > 0 && Number.isSafeInteger(report.hyperparameters.hiddenSize) &&
    report.hyperparameters.hiddenSize > 0,
    "hiperparámetros incompletos.");
  invariant(isRecord(report.metrics) && isRecord(report.metrics.byTask) &&
    isRecord(report.metrics.positiveWeakLabelCounts),
    "métricas multitarea ausentes.");
  metric(report.metrics.macroTaskF1, "macroTaskF1");
  metric(report.metrics.macroTaskBalancedAccuracy, "macroTaskBalancedAccuracy");
  metric(report.metrics.evaluationAccuracyWeakLabels, "evaluationAccuracyWeakLabels");

  const taskRows = {};
  for (const task of TASKS) {
    const row = report.metrics.byTask[task];
    invariant(isRecord(row) && Number.isSafeInteger(row.examples) && row.examples > 0,
      "falta el bloque de evaluación de la tarea " + task + ".");
    metric(row.accuracy, task + ".accuracy");
    metric(row.macroF1, task + ".macroF1");
    metric(row.balancedAccuracy, task + ".balancedAccuracy");
    const positives = report.metrics.positiveWeakLabelCounts[task];
    invariant(Number.isSafeInteger(positives) && positives >= 0,
      "conteo de positivos weak-label inválido para " + task + ".");
    taskRows[task] = { positives, evaluationExamples: row.examples, macroF1: row.macroF1,
      balancedAccuracy: row.balancedAccuracy };
  }

  invariant(isRecord(report.coverage), "matriz de cobertura ausente.");
  for (const split of ["training", "calibration", "evaluation"]) {
    const row = report.coverage[split];
    invariant(isRecord(row) && row.baseLanguages === 30 && row.variants === 97 &&
      row.targetVariants === 97,
      "la partición " + split + " no concilia 30 idiomas/97 variantes.");
  }
  invariant(report.coverage.training.targetBaseLanguages === 30,
    "el entrenamiento no declara los 30 idiomas objetivo.");
  invariant(isRecord(report.validation) && report.validation.goldEvaluation === false &&
    report.validation.productionEligible === false &&
    report.validation.weakLabelsAreHumanGold === false &&
    report.validation.evaluationSetHeldOutByDocument === true &&
    report.validation.testEvaluatedOnceAfterSelection === true &&
    report.validation.modelCheckpointPublished === false,
    "las salvaguardas de evaluación, procedencia o publicación no coinciden.");

  const warnings = [];
  if (report.metrics.macroTaskF1 < 0.60) warnings.push("Macro-F1 inferior a 0,60: supervisión discriminativa insuficiente.");
  if (report.metrics.macroTaskBalancedAccuracy < 0.60) warnings.push("Balanced accuracy inferior a 0,60: revisar desequilibrio por clase.");
  for (const task of ["memory", "causal", "coherence", "temporal"]) {
    if (taskRows[task].positives < 100) {
      warnings.push(task + ": solo " + taskRows[task].positives + " positivos weak-label; ampliar evidencia antes de afirmar capacidad.");
    }
  }
  if (report.externalTraining?.externalEvaluationExamples !== 0) {
    warnings.push("La evaluación externa debe revisarse: el baseline esperado no incluye test externo.");
  }
  return {
    valid: true,
    modelVersion: report.modelVersion,
    architecture: report.architecture,
    epochs: report.hyperparameters.epochs,
    documentsRead: report.dataset.documentsRead,
    examples: {
      train: report.dataset.trainingExamples,
      calibration: report.dataset.calibrationExamples,
      evaluation: report.dataset.evaluationExamples
    },
    coverage: { baseLanguages: 30, variants: 97, interpretation: "presencia de ejemplos; no certifica competencia" },
    macroTaskF1: report.metrics.macroTaskF1,
    macroTaskBalancedAccuracy: report.metrics.macroTaskBalancedAccuracy,
    tasks: taskRows,
    goldEvaluation: false,
    productionEligible: false,
    warnings
  };
}

async function main() {
  const reportPath = resolve(process.argv[2] ?? DEFAULT_REPORT);
  const report = JSON.parse(await readFile(reportPath, "utf8"));
  const result = auditNeuralBaselineReport(report);
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
