import test from "node:test";
import assert from "node:assert/strict";
import { evaluateLitBankSample } from "../scripts/evaluate-litbank-sample.mjs";

test("LitBank remains quarantined because CC-BY-4.0 is outside the owner allowlist", async () => {
  await assert.rejects(
    () => evaluateLitBankSample(),
    error => error?.code === "EXTERNAL_CORPUS_OPERATION_DISABLED"
  );
});
