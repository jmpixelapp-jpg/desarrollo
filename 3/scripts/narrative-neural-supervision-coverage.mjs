/**
 * Audits independent weak-label support by task and exact language/variant.
 * Counts only original source examples; derived windows never inflate source coverage.
 */
export function summarizeNarrativeWeakSupervisionCoverage({ training, calibration, evaluation }) {
  const splits = { training, calibration, evaluation };
  for (const [split, rows] of Object.entries(splits)) {
    if (!Array.isArray(rows)) throw new TypeError("La cobertura requiere las tres particiones.");
    for (const row of rows) {
      if (!row || typeof row.task !== "string" || !row.task ||
          typeof row.language !== "string" || !row.language ||
          typeof row.variant !== "string" || !row.variant ||
          !["signal-present", "signal-absent"].includes(row.label) ||
          row.provenance?.origin !== "project-original" ||
          row.provenance?.split !== (split === "training" ? "train" : split === "calibration" ? "calibration" : "test")) {
        throw new TypeError("La cobertura sólo admite ejemplos DATA-77 originales con partición y etiqueta válidas.");
      }
    }
  }
  const tasks = [...new Set([...training, ...calibration, ...evaluation].map(row => row.task))].sort();
  const positivePairs = rows => new Set(rows
    .filter(row => row.label === "signal-present")
    .map(row => row.task + "/" + row.language + "/" + row.variant));
  const trainPairs = positivePairs(training);
  const byTask = Object.create(null);
  for (const task of tasks) {
    const rowsForTask = rows => rows.filter(row => row.task === task);
    const train = rowsForTask(training);
    const calibrate = rowsForTask(calibration);
    const evaluate = rowsForTask(evaluation);
    const taskTrainPairs = new Set(train.filter(row => row.label === "signal-present")
      .map(row => row.language + "/" + row.variant));
    const taskEvaluationPairs = new Set(evaluate.filter(row => row.label === "signal-present")
      .map(row => row.language + "/" + row.variant));
    const unsupportedEvaluationPairs = [...taskEvaluationPairs]
      .filter(pair => !taskTrainPairs.has(pair)).sort();
    const unsupportedPairSet = new Set(unsupportedEvaluationPairs);
    byTask[task] = Object.freeze({
      trainingPositiveExamples: train.filter(row => row.label === "signal-present").length,
      calibrationPositiveExamples: calibrate.filter(row => row.label === "signal-present").length,
      evaluationPositiveExamples: evaluate.filter(row => row.label === "signal-present").length,
      trainingPositiveLanguageVariantPairs: taskTrainPairs.size,
      evaluationPositiveLanguageVariantPairs: taskEvaluationPairs.size,
      evaluationPositivePairsWithoutTrainingPositiveSupport: unsupportedEvaluationPairs,
      evaluationPositiveExamplesWithoutTrainingPositiveSupport: evaluate.filter(row =>
        row.label === "signal-present" && unsupportedPairSet.has(row.language + "/" + row.variant)
      ).length
    });
  }
  return Object.freeze({
    scope: "independent-project-original-source-examples",
    derivedWindowsIncluded: false,
    byTask: Object.freeze({ ...byTask }),
    interpretation: "Evaluation-only positive language/variant pairs identify weak-supervision coverage gaps; they are not added to training."
  });
}
