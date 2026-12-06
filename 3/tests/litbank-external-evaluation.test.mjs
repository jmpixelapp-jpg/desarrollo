import test from "node:test";
import assert from "node:assert/strict";
import { evaluateLitBankSample } from "../scripts/evaluate-litbank-sample.mjs";

test("LitBank manifest, CC-BY rights, pinned bytes and narrative annotations are verified", async () => {
  const report = await evaluateLitBankSample();
  assert.equal(report.dataset, "LitBank");
  assert.equal(report.license, "CC-BY-4.0");
  assert.equal(report.spanIntegrity, "all-annotations-aligned");
  assert.equal(report.coreferenceMentions, 452);
  assert.equal(report.entityMentions, 75);
  assert.equal(report.eventMentions, 93);
  assert.equal(report.quotationTurns, 19);
  assert.equal(report.speakerAttributions, 19);
  assert.equal(report.provenance.trainingAllowed, true);
  assert.equal(report.provenance.evaluationAllowed, true);
  assert.match(report.provenance.checksumSha256, /^[a-f0-9]{64}$/u);
  assert.ok(report.limitations.some(item => item.includes("not multilingual validation")));
});
