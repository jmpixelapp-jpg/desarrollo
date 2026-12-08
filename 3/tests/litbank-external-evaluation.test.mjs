import test from "node:test";
import assert from "node:assert/strict";
import { evaluateLitBankSample } from "../scripts/evaluate-litbank-sample.mjs";

test("blocks excluded LitBank before reading text or annotations",async()=>{
  await assert.rejects(evaluateLitBankSample(),/LitBank está excluido/u);
});
