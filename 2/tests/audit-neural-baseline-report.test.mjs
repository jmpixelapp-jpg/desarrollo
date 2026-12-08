import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DEFAULT_REPORT, auditNeuralBaselineReport } from "../scripts/audit-neural-baseline-report.mjs";

const report = JSON.parse(await readFile(DEFAULT_REPORT, "utf8"));

test("baseline aggregate report reconciles 30 languages, 97 variants and eight tasks", () => {
  const result = auditNeuralBaselineReport(report);
  assert.equal(result.valid, true);
  assert.equal(result.coverage.baseLanguages, 30);
  assert.equal(result.coverage.variants, 97);
  assert.equal(Object.keys(result.tasks).length, 8);
  assert.equal(result.goldEvaluation, false);
  assert.equal(result.productionEligible, false);
});

test("baseline audit exposes the weak positive-label bottlenecks", () => {
  const result = auditNeuralBaselineReport(report);
  assert.equal(result.tasks.memory.positives, 16);
  assert.equal(result.tasks.causal.positives, 5);
  assert.ok(result.warnings.some(value => value.includes("memory")));
  assert.ok(result.warnings.some(value => value.includes("causal")));
});

test("baseline audit rejects incomplete language or variant coverage", () => {
  const broken = structuredClone(report);
  broken.coverage.evaluation.variants = 96;
  assert.throws(() => auditNeuralBaselineReport(broken), /no concilia 30 idiomas\/97 variantes/u);
});

test("baseline audit rejects weak labels presented as human gold", () => {
  const broken = structuredClone(report);
  broken.validation.weakLabelsAreHumanGold = true;
  assert.throws(() => auditNeuralBaselineReport(broken), /salvaguardas/u);
});

test("baseline audit rejects non-finite and out-of-range metrics", () => {
  const broken = structuredClone(report);
  broken.metrics.macroTaskF1 = 1.5;
  assert.throws(() => auditNeuralBaselineReport(broken), /entre 0 y 1/u);
});
