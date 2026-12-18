#!/usr/bin/env node
/**
 * DATA-30: privacy-safe acquisition priority report for supervised neural coverage.
 * Consumes only the aggregate manifest emitted by validate-neural-training-feed.mjs.
 * It never reads or emits source text, record IDs, source URLs or hashes.
 */
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateNeuralFeedCatalog } from "./validate-neural-training-feed.mjs";

export const REQUIRED_TASKS = Object.freeze([
  "character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"
]);
export const REQUIRED_LABELS = Object.freeze(["signal-absent", "signal-present"]);
export const REQUIRED_SPLITS = Object.freeze(["train", "calibration", "test"]);

function invariant(value, message) {
  if (!value) throw new TypeError("DATA-30 neural gap report: " + message);
}
function record(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function nonnegativeInteger(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

export function buildNeuralTrainingGapReport(manifest, catalog, options = {}) {
  invariant(record(manifest) && manifest.schemaVersion === "data30-neural-training-package/1.0.0" &&
    record(manifest.counts) && record(manifest.counts.byTaskLanguageVariantLabelSplit),
    "se requiere el manifiesto agregado de cobertura por tarea/locale/etiqueta/partición.");
  const pairs = validateNeuralFeedCatalog(catalog);
  const minimumExamples = options.minimumExamples ?? 2;
  const minimumIndependentWorks = options.minimumIndependentWorks ?? 2;
  invariant(Number.isSafeInteger(minimumExamples) && minimumExamples >= 1 && minimumExamples <= 1000,
    "minimumExamples fuera de rango.");
  invariant(Number.isSafeInteger(minimumIndependentWorks) && minimumIndependentWorks >= 1 && minimumIndependentWorks <= 1000,
    "minimumIndependentWorks fuera de rango.");

  const support = manifest.counts.byTaskLanguageVariantLabelSplit;
  for (const [key, value] of Object.entries(support)) {
    let parsed;
    try { parsed = JSON.parse(key); } catch { invariant(false, "clave de soporte no es JSON."); }
    invariant(Array.isArray(parsed) && parsed.length === 5 &&
      REQUIRED_TASKS.includes(parsed[0]) && typeof parsed[1] === "string" &&
      typeof parsed[2] === "string" && REQUIRED_LABELS.includes(parsed[3]) &&
      REQUIRED_SPLITS.includes(parsed[4]) && pairs.has(parsed[1] + "|" + parsed[2]) &&
      record(value) && nonnegativeInteger(value.examples) &&
      nonnegativeInteger(value.independentWorks) && value.independentWorks <= value.examples,
    "entrada de soporte agregada inválida.");
  }

  const gaps = [];
  const languageStats = new Map();
  const exactLocaleStats = new Map();
  const taskStats = new Map();
  const splitStats = new Map();
  const localeSplitStats = new Map();
  let expectedCells = 0, completeCells = 0;
  for (const [language, variants] of Object.entries(catalog.languageVariants)) {
    for (const variant of variants) {
      for (const task of REQUIRED_TASKS) {
        for (const label of REQUIRED_LABELS) {
          for (const split of REQUIRED_SPLITS) {
            expectedCells += 1;
            const key = JSON.stringify([task, language, variant, label, split]);
            const observed = support[key] ?? { examples: 0, independentWorks: 0 };
            const missingExamples = Math.max(0, minimumExamples - observed.examples);
            const missingIndependentWorks = Math.max(0, minimumIndependentWorks - observed.independentWorks);
            const complete = missingExamples === 0 && missingIndependentWorks === 0;
            if (complete) completeCells += 1;
            const deficit = missingExamples + missingIndependentWorks * minimumExamples;
            const row = {
              language, variant, task, label, split,
              examples: observed.examples,
              independentWorks: observed.independentWorks,
              minimumExamples, minimumIndependentWorks,
              missingExamples, missingIndependentWorks,
              complete
            };
            const update = (map, id) => {
              const current = map.get(id) ?? { expectedCells: 0, completeCells: 0, missingExamples: 0, missingIndependentWorks: 0 };
              current.expectedCells += 1;
              current.completeCells += complete ? 1 : 0;
              current.missingExamples += missingExamples;
              current.missingIndependentWorks += missingIndependentWorks;
              map.set(id, current);
            };
            update(languageStats, language);
            update(exactLocaleStats, language + "|" + variant);
            update(taskStats, task);
            update(splitStats, split);
            update(localeSplitStats, language + "|" + variant + "|" + split);
            if (!complete) gaps.push({ ...row, priorityScore: deficit });
          }
        }
      }
    }
  }
  gaps.sort((a, b) => b.priorityScore - a.priorityScore ||
    a.split.localeCompare(b.split) || a.language.localeCompare(b.language) ||
    a.variant.localeCompare(b.variant) || a.task.localeCompare(b.task) || a.label.localeCompare(b.label));

  const summarize = map => Object.fromEntries([...map].sort((a, b) => a[0].localeCompare(b[0])));
  const prioritySort = (a, b) => b.incompleteCells - a.incompleteCells ||
    b.missingIndependentWorks - a.missingIndependentWorks ||
    b.missingExamples - a.missingExamples ||
    a.exactLocale.localeCompare(b.exactLocale);
  const localeAcquisitionPriority = [...exactLocaleStats]
    .map(([exactLocale, stats]) => ({
      exactLocale,
      language: exactLocale.split("|", 1)[0],
      variant: exactLocale.slice(exactLocale.indexOf("|") + 1),
      ...stats,
      incompleteCells: stats.expectedCells - stats.completeCells
    }))
    .sort(prioritySort);
  const localeSplitRows = [...localeSplitStats].map(([key, stats]) => {
    const [language, variant, split] = key.split("|");
    return {
      exactLocale: language + "|" + variant, language, variant, split,
      ...stats, incompleteCells: stats.expectedCells - stats.completeCells
    };
  });
  const rankLocalesForSplits = splits => {
    const selected = localeSplitRows.filter(row => splits.includes(row.split));
    const grouped = new Map();
    for (const row of selected) {
      const current = grouped.get(row.exactLocale) ?? {
        exactLocale: row.exactLocale, language: row.language, variant: row.variant,
        expectedCells: 0, completeCells: 0, missingExamples: 0,
        missingIndependentWorks: 0, bySplit: {}
      };
      current.expectedCells += row.expectedCells;
      current.completeCells += row.completeCells;
      current.missingExamples += row.missingExamples;
      current.missingIndependentWorks += row.missingIndependentWorks;
      current.bySplit[row.split] = {
        expectedCells: row.expectedCells,
        completeCells: row.completeCells,
        incompleteCells: row.incompleteCells,
        missingExamples: row.missingExamples,
        missingIndependentWorks: row.missingIndependentWorks
      };
      grouped.set(row.exactLocale, current);
    }
    return [...grouped.values()].map(row => ({
      ...row, incompleteCells: row.expectedCells - row.completeCells
    })).sort(prioritySort);
  };
  const trainAcquisitionPriority = rankLocalesForSplits(["train"]);
  const heldOutEvaluationPriority = rankLocalesForSplits(["calibration", "test"]);
  return {
    schemaVersion: "data30-neural-training-gap-report/1.0.0",
    status: gaps.length ? "coverage-gaps-found" : "minimum-support-met-for-all-target-cells",
    thresholds: { minimumExamples, minimumIndependentWorks },
    target: { baseLanguages: 30, exactLanguageVariantPairs: 97, tasks: REQUIRED_TASKS.length, labels: REQUIRED_LABELS.length, splits: REQUIRED_SPLITS.length },
    support: { expectedCells, completeCells, incompleteCells: gaps.length, completionRate: expectedCells ? completeCells / expectedCells : 0 },
    gaps,
    byLanguage: summarize(languageStats),
    byExactLocale: summarize(exactLocaleStats),
    localeAcquisitionPriority,
    trainAcquisitionPriority,
    heldOutEvaluationPriority,
    prioritySemantics: {
      trainAcquisitionPriority: "train-only support deficits; use for selecting new training works, never calibration/test.",
      heldOutEvaluationPriority: "calibration and test support deficits; acquire independent works and preserve their held-out split, never move them into train.",
      aggregation: "missing example and independent-work slots are summed across task/label cells; they are support-slot deficits, not unique document counts."
    },
    byTask: summarize(taskStats),
    bySplit: summarize(splitStats),
    interpretation: "Coverage support is an acquisition/training sufficiency diagnostic, not a language-competence or human-gold claim.",
    privacy: { sourceTextIncluded: false, recordIdsIncluded: false, sourceUrlsIncluded: false, documentHashesIncluded: false }
  };
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (!argv[i].startsWith("--") || !argv[i + 1]) throw new TypeError("Argumento inválido: " + argv[i]);
    args[argv[i].slice(2)] = argv[++i];
  }
  for (const key of ["manifest", "catalog", "output"]) invariant(args[key], "falta --" + key + ".");
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const [manifest, catalog] = await Promise.all([
    readFile(resolve(args.manifest), "utf8").then(JSON.parse),
    readFile(resolve(args.catalog), "utf8").then(JSON.parse)
  ]);
  const report = buildNeuralTrainingGapReport(manifest, catalog);
  await writeFile(resolve(args.output), JSON.stringify(report, null, 2) + "\n", { mode: 0o600 });
  process.stdout.write(JSON.stringify({
    status: report.status, expectedCells: report.support.expectedCells,
    completeCells: report.support.completeCells, incompleteCells: report.support.incompleteCells,
    completionRate: report.support.completionRate,
    topTrainAcquisitionLocales: report.trainAcquisitionPriority.slice(0, 10).map(item => ({
      exactLocale: item.exactLocale,
      incompleteCells: item.incompleteCells,
      missingExamples: item.missingExamples,
      missingIndependentWorks: item.missingIndependentWorks
    })),
    topHeldOutEvaluationLocales: report.heldOutEvaluationPriority.slice(0, 10).map(item => ({
      exactLocale: item.exactLocale,
      incompleteCells: item.incompleteCells,
      missingExamples: item.missingExamples,
      missingIndependentWorks: item.missingIndependentWorks,
      calibration: item.bySplit.calibration,
      test: item.bySplit.test
    })),
    output: resolve(args.output),
    sourceTextIncluded: false
  }, null, 2) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
