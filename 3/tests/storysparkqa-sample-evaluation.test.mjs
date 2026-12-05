import test from "node:test";
import assert from "node:assert/strict";
import { loadStorySparkQaGoldCases, evaluateStorySparkQaSample } from "../scripts/evaluate-storysparkqa-sample.mjs";

test("loads a complete story context with expert QA pairs and external knowledge triples", async () => {
  const loaded = await loadStorySparkQaGoldCases();
  assert.equal(loaded.audit.status, "storysparkqa-sample-license-and-integrity-audited");
  assert.equal(loaded.cases.length, 19);
  assert.equal(loaded.sections.length, 9);
  assert.ok(loaded.fullStoryText.length > 1000);
  assert.ok(loaded.cases.every(item => item.requiresExternalKnowledge));
  assert.ok(loaded.cases.every(item => item.question.length > 0 && item.answer.length > 0));
  assert.ok(loaded.cases.every(item => item.fullStoryText === loaded.fullStoryText));
  assert.ok(loaded.cases.every(item => item.knowledgeTriple.subject && item.knowledgeTriple.relation && item.knowledgeTriple.object));
});

test("benchmark summary does not claim model prediction accuracy without predictions", async () => {
  const report = await evaluateStorySparkQaSample();
  assert.equal(report.status, "storysparkqa-contextual-qa-benchmark-loaded");
  assert.equal(report.qaPairCount, 19);
  assert.equal(report.sectionCount, 9);
  assert.equal(report.predictionScoringReady, true);
  assert.equal(report.modelPredictionsEvaluated, false);
});
