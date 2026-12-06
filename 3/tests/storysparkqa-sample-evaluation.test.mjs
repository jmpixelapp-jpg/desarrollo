import test from "node:test";
import assert from "node:assert/strict";
import {
  loadStorySparkQaGoldCases,
  evaluateStorySparkQaSample
} from "../scripts/evaluate-storysparkqa-sample.mjs";

test("StorySparkQA remains quarantined because MIT is outside the owner allowlist", async () => {
  await assert.rejects(
    () => loadStorySparkQaGoldCases(),
    error => error?.code === "EXTERNAL_CORPUS_OPERATION_DISABLED"
  );
  await assert.rejects(
    () => evaluateStorySparkQaSample(),
    error => error?.code === "EXTERNAL_CORPUS_OPERATION_DISABLED"
  );
});
