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
  const reconciled = {
    byTask: Object.create(null),
    byLanguage: Object.create(null),
    byVariant: Object.create(null),
    bySplit: Object.create(null),
    byTaskLanguageVariant: Object.create(null),
    byTaskSplit: Object.create(null),
    byTaskLabel: Object.create(null),
    byTaskLanguageVariantSplit: Object.create(null)
  };
  let supportExamples = 0;
  const add = (map, key, amount) => { map[key] = (map[key] ?? 0) + amount; };
  const assertCountersEqual = (actual, expected, name) => {
    // Older valid manifests expose only total + granular support. Validate every
    // optional aggregate when present, without rejecting those existing manifests.
    if (actual === undefined) return;
    invariant(record(actual), name + " debe ser un objeto agregado.");
    const actualKeys = Object.keys(actual).sort();
    const expectedKeys = Object.keys(expected).sort();
    invariant(actualKeys.length === expectedKeys.length &&
      actualKeys.every((key, index) => key === expectedKeys[index]) &&
      actualKeys.every(key => nonnegativeInteger(actual[key]) && actual[key] === expected[key]),
    name + " no concilia con el desglose por tarea/locale/etiqueta/partición.");
  };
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
    supportExamples += value.examples;
    invariant(Number.isSafeInteger(supportExamples), "la suma del soporte granular supera el rango entero seguro.");
    add(reconciled.byTask, parsed[0], value.examples);
    add(reconciled.byLanguage, parsed[1], value.examples);
    add(reconciled.byVariant, parsed[2], value.examples);
    add(reconciled.bySplit, parsed[4], value.examples);
    add(reconciled.byTaskLanguageVariant, JSON.stringify([parsed[0], parsed[1], parsed[2]]), value.examples);
    add(reconciled.byTaskSplit, JSON.stringify([parsed[0], parsed[4]]), value.examples);
    add(reconciled.byTaskLabel, JSON.stringify([parsed[0], parsed[3]]), value.examples);
    add(reconciled.byTaskLanguageVariantSplit, JSON.stringify([parsed[0], parsed[1], parsed[2], parsed[4]]), value.examples);
  }
  invariant(nonnegativeInteger(manifest.counts.total) && manifest.counts.total === supportExamples,
    "counts.total no coincide con la suma del soporte granular.");
  for (const key of Object.keys(reconciled)) {
    assertCountersEqual(manifest.counts[key], reconciled[key], "counts." + key);
  }

  const gaps = [];
  const languageStats = new Map();
  const taskStats = new Map();
  const splitStats = new Map();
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
            update(taskStats, task);
            update(splitStats, split);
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
  return {
    schemaVersion: "data30-neural-training-gap-report/1.0.0",
    status: gaps.length ? "coverage-gaps-found" : "minimum-support-met-for-all-target-cells",
    thresholds: { minimumExamples, minimumIndependentWorks },
    target: { baseLanguages: 30, exactLanguageVariantPairs: 97, tasks: REQUIRED_TASKS.length, labels: REQUIRED_LABELS.length, splits: REQUIRED_SPLITS.length },
    support: { expectedCells, completeCells, incompleteCells: gaps.length, completionRate: expectedCells ? completeCells / expectedCells : 0 },
    manifestIntegrity: {
      aggregateCountsReconciled: true,
      aggregateCountersPresent: Object.keys(reconciled).filter(key => manifest.counts[key] !== undefined).sort(),
      aggregateCountersOmitted: Object.keys(reconciled).filter(key => manifest.counts[key] === undefined).sort(),
      examplesReconciled: supportExamples
    },
    gaps,
    byLanguage: summarize(languageStats),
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
    completionRate: report.support.completionRate, output: resolve(args.output),
    sourceTextIncluded: false
  }, null, 2) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
