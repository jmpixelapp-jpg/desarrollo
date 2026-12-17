import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

/**
 * Build a privacy-safe, train-split-only acquisition queue for human-adjudicated
 * project-original narrative examples. Calibration and evaluation counts are
 * deliberately excluded so neither partition can influence acquisition.
 */
export function buildNarrativeNeuralHumanGoldAcquisitionQueue(report, options = {}) {
  const minimumTrainingPositiveSupport = options.minimumTrainingPositiveSupport ?? 5;
  const minimumTrainingNegativeSupport = options.minimumTrainingNegativeSupport ?? 5;
  for (const [name, value] of Object.entries({
    minimumTrainingPositiveSupport,
    minimumTrainingNegativeSupport
  })) {
    if (!Number.isSafeInteger(value) || value < 1 || value > 1000) {
      throw new Error(name + " must be an integer between 1 and 1000.");
    }
  }
  if (!report || typeof report !== "object" || Array.isArray(report)) {
    throw new Error("A parsed DATA-77 training report is required.");
  }
  if (report.sourceDataset !== "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS" ||
      report.sourceRelease !== "DATA-77-1940" || report.externalExamples !== 0) {
    throw new Error("Human acquisition queue accepts only AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS / DATA-77-1940 with zero external examples.");
  }
  const support = report.positiveClassSupportByTaskLanguageVariant;
  if (!support || typeof support !== "object" || Array.isArray(support) ||
      Object.keys(support).length === 0) {
    throw new Error("The report has no task/language/variant training-support matrix.");
  }

  const priorityRank = { critical: 0, high: 1, medium: 2 };
  const items = [];
  for (const [cell, counts] of Object.entries(support)) {
    const parts = cell.split("/");
    if (parts.length !== 3 || parts.some(part => !part)) {
      throw new Error("Invalid task/language/variant cell key: " + cell);
    }
    const training = counts?.training;
    if (!training || !["total", "positive", "negative"].every(key =>
      Number.isSafeInteger(training[key]) && training[key] >= 0) ||
      training.positive + training.negative !== training.total) {
      throw new Error("Invalid training-only support counts for " + cell);
    }

    const positiveNeeded = Math.max(0, minimumTrainingPositiveSupport - training.positive);
    const negativeNeeded = Math.max(0, minimumTrainingNegativeSupport - training.negative);
    if (positiveNeeded === 0 && negativeNeeded === 0) continue;

    const priority = training.positive === 0 || training.negative === 0
      ? "critical"
      : positiveNeeded > 0 ? "high" : "medium";
    items.push({
      cell,
      task: parts[0],
      language: parts[1],
      variant: parts[2],
      priority,
      trainingSupport: {
        total: training.total,
        positive: training.positive,
        negative: training.negative
      },
      requestedAdditionalExamples: {
        positive: positiveNeeded,
        negative: negativeNeeded
      },
      requestedPartition: "train",
      humanAuthoredRequired: true,
      humanAdjudicationRequired: true
    });
  }

  items.sort((a, b) =>
    priorityRank[a.priority] - priorityRank[b.priority] ||
    a.language.localeCompare(b.language) ||
    a.variant.localeCompare(b.variant) ||
    a.task.localeCompare(b.task));

  return Object.freeze({
    schemaVersion: "1.0.0",
    purpose: "acquire-project-original-human-adjudicated-narrative-training-examples",
    sourceRelease: report.sourceRelease,
    sourceDataset: report.sourceDataset,
    sourceModelVersion: report.modelVersion,
    selectionBasis: "training-split-only; calibration-and-evaluation-excluded",
    sourcePolicy: "project-original-only; external-corpora-prohibited",
    minimumTrainingPositiveSupport,
    minimumTrainingNegativeSupport,
    cellsReviewed: Object.keys(support).length,
    cellsQueued: items.length,
    criticalCells: items.filter(item => item.priority === "critical").length,
    zeroPositiveTrainingCells: items.filter(item => item.trainingSupport.positive === 0).length,
    items: Object.freeze(items)
  });
}

async function main() {
  const [inputPath, outputPath] = process.argv.slice(2);
  if (!inputPath || !outputPath) {
    throw new Error("Usage: node scripts/build-narrative-neural-human-gold-acquisition-queue.mjs <training-report.json> <queue.json>");
  }
  const report = JSON.parse(await readFile(resolve(inputPath), "utf8"));
  const queue = buildNarrativeNeuralHumanGoldAcquisitionQueue(report);
  await writeFile(resolve(outputPath), JSON.stringify(queue, null, 2) + "\n", "utf8");
  process.stdout.write("Queued " + queue.cellsQueued + " of " + queue.cellsReviewed +
    " task/language/variant cells; " + queue.criticalCells +
    " require urgent positive/negative human support. No text or evaluation counts exported.\n");
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  main().catch(error => {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  });
}
