import test from "node:test";
import assert from "node:assert/strict";
import { evaluateLitBankSample } from "../scripts/evaluate-litbank-sample.mjs";

test("LitBank evaluation validates admitted source alignment without claiming model accuracy", async () => {
  const report = await evaluateLitBankSample();
  assert.equal(report.dataset, "LitBank");
  assert.equal(report.textLicense, "public-domain");
  assert.equal(report.annotationLicense, "CC-BY-4.0");
  assert.equal(report.modelAccuracyEvaluated, false);
  assert.equal(report.sourceAnnotationAlignment, "all BRAT spans verified against pinned text");
  assert.equal(report.split, "train-only; one work; no external calibration or test examples");
  assert.equal(report.sourceCounts.coreferenceMentions, 452);
  assert.equal(report.sourceCounts.entityMentions, 75);
  assert.equal(report.sourceCounts.eventMentions, 93);
  assert.equal(report.sourceCounts.quotationTurns, 19);
  assert.ok(report.taskCounts.character > 0);
  assert.ok(report.taskCounts.event > 0);
  assert.ok(report.taskCounts.reference > 0);
  assert.ok(report.taskCounts.memory > 0);
  assert.ok(report.taskCounts.dialogue > 0);
});
