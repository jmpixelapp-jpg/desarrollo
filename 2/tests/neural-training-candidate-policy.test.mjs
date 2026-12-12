import test from "node:test";
import assert from "node:assert/strict";
import { shouldRunNeuralCapacityCandidate } from "../scripts/neural-training-candidate-policy.mjs";

test("runs the paired capacity probe when any authorized external feed is active", () => {
  for (const key of ["tatoebaDocuments", "externalDocuments", "motDocuments", "indicDocuments"]) {
    assert.equal(shouldRunNeuralCapacityCandidate({ [key]: [{ sourceId: key }] }), true, key);
  }
});

test("does not run the external capacity probe when there is no external feed", () => {
  assert.equal(shouldRunNeuralCapacityCandidate(), false);
  assert.equal(shouldRunNeuralCapacityCandidate({
    tatoebaDocuments: [], externalDocuments: [], motDocuments: [], indicDocuments: []
  }), false);
});

test("rejects malformed source collections rather than silently skipping a probe", () => {
  assert.throws(() => shouldRunNeuralCapacityCandidate({ indicDocuments: {} }), /indicDocuments must be an array/u);
});
