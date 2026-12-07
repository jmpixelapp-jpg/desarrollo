import test from "node:test";
import assert from "node:assert/strict";
import {
  assertStorySparkQaSourceVerified,
  loadStorySparkQaGoldCases,
  evaluateStorySparkQaSample
} from "../scripts/evaluate-storysparkqa-sample.mjs";

test("StorySparkQA is gated by per-section source-text verification, not by a global Area 1 corpus switch", async () => {
  assert.throws(
    () => assertStorySparkQaSourceVerified({ records: { sections: 9 }, sourceTextVerification: "not independently completed" }),
    error => error?.code === "STORYSPARKQA_SOURCE_ALIGNMENT_PENDING"
  );
  await assert.rejects(
    () => loadStorySparkQaGoldCases(),
    error => error?.code === "STORYSPARKQA_SOURCE_ALIGNMENT_PENDING"
  );
  await assert.rejects(
    () => evaluateStorySparkQaSample(),
    error => error?.code === "STORYSPARKQA_SOURCE_ALIGNMENT_PENDING"
  );
});

test("StorySparkQA accepts only complete, zero-mismatch, hash-pinned section verification", () => {
  const evidence = {
    status: "verified-per-section",
    sourceUrl: "https://www.gutenberg.org/cache/epub/14304/pg14304-images.html",
    method: "normalized-section-substring-v1",
    sourceTextSha256: "a".repeat(64),
    sectionsTotal: 9,
    sectionsVerified: 9,
    mismatches: 0,
    reviewerReference: "AREA2:SOURCE-ALIGNMENT-REVIEW-001",
    verifiedAt: "2026-12-07T00:00:00.000Z"
  };
  assert.deepEqual(assertStorySparkQaSourceVerified({ records: { sections: 9 }, sourceTextVerification: evidence }), evidence);
  assert.throws(
    () => assertStorySparkQaSourceVerified({ records: { sections: 9 }, sourceTextVerification: { ...evidence, mismatches: 1 } }),
    error => error?.code === "STORYSPARKQA_SOURCE_ALIGNMENT_PENDING"
  );
});
