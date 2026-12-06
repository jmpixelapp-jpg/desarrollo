import test from "node:test";
import assert from "node:assert/strict";
import { evaluateLitBankSample } from "../scripts/evaluate-litbank-sample.mjs";
import { assertApprovedNarrativeCorpusSource } from "../scripts/narrative-external-corpus-source-policy.mjs";

function isNonAllowlistedPolicyBlock(error) {
  return error?.code === "EXTERNAL_CORPUS_OPERATION_DISABLED" &&
    /OWNER-CC0-PD-TRAINING-2026-12-05/u.test(error.message) &&
    /BLOCKED:/u.test(error.message);
}

test("LitBank evaluation entrypoint hard-stops before loading quarantined corpus", async () => {
  await assert.rejects(evaluateLitBankSample(), isNonAllowlistedPolicyBlock);
});


test("COMPRENSIÓN-30 corpus admission is source-specific and rejects other datasets", () => {
  assert.throws(() => assertApprovedNarrativeCorpusSource({ datasetId: "arbitrary", dataset: "unknown" }, "litbank"), /manifest does not match/u);
  assert.throws(() => assertApprovedNarrativeCorpusSource({}, "unlisted-source"), /not in its approved source registry/u);
});
