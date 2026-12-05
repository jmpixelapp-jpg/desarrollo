import test from "node:test";
import assert from "node:assert/strict";
import {
  loadStorySparkQaGoldCases,
  evaluateStorySparkQaSample
} from "../scripts/evaluate-storysparkqa-sample.mjs";

function isTestOnlyPolicyBlock(error) {
  return error?.code === "EXTERNAL_CORPUS_OPERATION_DISABLED" &&
    /OWNER-CC0-PD-TEST-VALIDATION-2026-12-05/u.test(error.message) &&
    /BLOCKED:/u.test(error.message);
}

test("StorySparkQA source loader hard-stops before reading quarantined QA/corpus files", async () => {
  await assert.rejects(loadStorySparkQaGoldCases(), isTestOnlyPolicyBlock);
});

test("StorySparkQA evaluation entrypoint hard-stops without producing benchmark output", async () => {
  await assert.rejects(evaluateStorySparkQaSample(), isTestOnlyPolicyBlock);
});
