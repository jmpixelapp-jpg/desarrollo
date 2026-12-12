import test from "node:test";
import assert from "node:assert/strict";
import { hasSameNeuralTrainingSampleDistribution, shouldRunNeuralCapacityCandidate } from "../scripts/neural-training-candidate-policy.mjs";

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


test("requires exact source and locale allocations for paired architecture comparisons", () => {
  const left = {
    samples: 100,
    samplesBySource: { original: 80, licensed: 20 },
    samplesByLocale: { "en/en": 50, "es/es": 50 },
    samplesByLocaleAndSource: {
      "en/en|original": 40, "en/en|licensed": 10,
      "es/es|original": 40, "es/es|licensed": 10
    }
  };
  const same = {
    samples: 100,
    samplesBySource: { licensed: 20, original: 80 },
    samplesByLocale: { "es/es": 50, "en/en": 50 },
    samplesByLocaleAndSource: {
      "es/es|licensed": 10, "es/es|original": 40,
      "en/en|licensed": 10, "en/en|original": 40
    }
  };
  assert.equal(hasSameNeuralTrainingSampleDistribution(left, same), true);
  const alteredLocaleMix = structuredClone(same);
  alteredLocaleMix.samplesByLocaleAndSource["en/en|licensed"] = 11;
  alteredLocaleMix.samplesByLocaleAndSource["en/en|original"] = 39;
  assert.equal(hasSameNeuralTrainingSampleDistribution(left, alteredLocaleMix), false);
  assert.equal(hasSameNeuralTrainingSampleDistribution(left, { ...same, samples: 99 }), false);
  assert.equal(hasSameNeuralTrainingSampleDistribution(left, { ...same, samplesBySource: null }), false);
});
