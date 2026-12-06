import test from "node:test";
import assert from "node:assert/strict";
import {
  loadStorySparkQaGoldCases,
  evaluateStorySparkQaSample
} from "../scripts/evaluate-storysparkqa-sample.mjs";

test("StorySparkQA manifest, MIT notice, pinned source bytes and QA cases are verified", async () => {
  const loaded = await loadStorySparkQaGoldCases();
  assert.equal(loaded.audit.datasetId, "storysparkqa-peter-rabbit-en");
  assert.equal(loaded.audit.license, "MIT");
  assert.equal(loaded.audit.qaPairCount, 19);
  assert.equal(loaded.audit.sectionCount, 9);
  assert.equal(loaded.cases.length, 19);
  assert.equal(loaded.sections.length, 9);
  assert.ok(loaded.fullStoryText.length > 1000);
  assert.equal(loaded.audit.provenance.trainingAllowed, true);
  assert.equal(loaded.audit.provenance.evaluationAllowed, true);
  assert.match(loaded.audit.checksumSha256, /^[a-f0-9]{64}$/u);
});

test("StorySparkQA source evaluation reports annotation availability without claiming model accuracy", async () => {
  const report = await evaluateStorySparkQaSample();
  assert.equal(report.status, "storysparkqa-contextual-qa-benchmark-loaded");
  assert.equal(report.qaPairCount, 19);
  assert.equal(report.modelPredictionsEvaluated, false);
  assert.equal(report.predictionScoringReady, true);
});
