import test from "node:test";
import assert from "node:assert/strict";
import { evaluateLitBankSample } from "../scripts/evaluate-litbank-sample.mjs";

function isReferenceOnlyBlock(error) {
  return error?.code === "EXTERNAL_CORPUS_OPERATION_DISABLED" &&
    /OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03/u.test(error.message) &&
    /BLOCKED:/u.test(error.message);
}

test("LitBank evaluation entrypoint hard-stops before loading quarantined corpus", async () => {
  await assert.rejects(evaluateLitBankSample(), isReferenceOnlyBlock);
});
