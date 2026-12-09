#!/usr/bin/env node
/** Audit one aggregated DATA-30 narrative RNN report and one autoregressive LM report. */
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const TASKS = Object.freeze(["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"]);
const BASE_LANGUAGES = 30;
const VARIANT_TAGS = 97;
const fail = message => { throw new TypeError("DATA-30 neural evidence audit: " + message); };
const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const integer = (value, label, min = 0) => {
  if (!Number.isSafeInteger(value) || value < min) fail(label + " must be an integer >= " + min);
  return value;
};
const ratio = (value, label) => {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) fail(label + " must be within [0,1]");
  return value;
};
const average = values => values.reduce((sum, value) => sum + value, 0) / values.length;

function auditNarrative(report) {
  if (!record(report) || report.schemaVersion !== "2.1.0" || report.model !== "locale-segmented-unicode-token-elman-rnn-bptt-multitask-v2") fail("unexpected narrative report schema/model");
  if (report.goldEvaluation !== false || report.productionEligible !== false) fail("weak-label narrative model must remain non-gold and non-production");
  const coverage = report.externalCoverage;
  if (!record(coverage) || coverage.targetBaseLanguages !== BASE_LANGUAGES || coverage.representedBaseLanguages !== BASE_LANGUAGES || coverage.missingBaseLanguages?.length !== 0) fail("external source must reconcile 30 base languages");
  if (coverage.targetVariantTags !== VARIANT_TAGS || !Number.isSafeInteger(coverage.representedExactVariantTags) || coverage.representedExactVariantTags < 0 || coverage.representedExactVariantTags > VARIANT_TAGS || coverage.missingVariantTags?.length !== VARIANT_TAGS - coverage.representedExactVariantTags) fail("external exact-tag coverage must reconcile 97 targets");
  const examples = integer(report.externalExamples, "externalExamples", 1);
  const sourceCount = integer(report.externalSourceCount, "externalSourceCount", 1);
  const workCount = integer(report.externalWorkCount, "externalWorkCount", 1);
  const splits = report.externalExamplesBySplit;
  if (!record(splits) || splits.train !== examples || (splits.calibration ?? 0) !== 0 || (splits.test ?? 0) !== 0 || report.externalEvaluationExamples !== 0) fail("external records must remain train-only; no external evaluation is present");
  const annotations = report.externalAnnotationCounts;
  if (!record(annotations) || Object.keys(annotations).length !== 1 || annotations.weak !== examples) fail("external annotation provenance must remain entirely weak-label");
  const byTask = report.externalExamplesByTask;
  if (!record(byTask) || TASKS.some(task => !Number.isSafeInteger(byTask[task]) || byTask[task] < 0) || TASK-NOT_CONSISTENTY_PLACEHOLDER) fail("external per-task counts do not reconcile");
