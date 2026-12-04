import test from "node:test";
import assert from "node:assert/strict";
import { evaluateLitBankSample } from "../scripts/evaluate-litbank-sample.mjs";

test("validates the pinned LitBank narrative annotations and speaker links", async () => {
  const report = await evaluateLitBankSample();
  assert.equal(report.dataset, "LitBank");
  assert.equal(report.language, "en");
  assert.equal(report.license, "CC-BY-4.0");
  assert.equal(report.spanIntegrity, "all-annotations-aligned");
  assert.equal(report.coreferenceMentions, 452);
  assert.equal(report.entityMentions, 75);
  assert.equal(report.eventMentions, 93);
  assert.equal(report.quotationTurns, 19);
  assert.equal(report.speakerAttributions, 19);
  assert.equal(report.speakerAttributionCoverage, 1);
  assert.ok(report.textCharacters > 9000);
  assert.ok(report.limitations.some(item => item.includes("not multilingual")));
  assert.ok(report.limitations.some(item => item.includes("not COMPRENSIÓN-30 prediction accuracy")));
});
