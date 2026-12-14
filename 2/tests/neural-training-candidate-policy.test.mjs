import test from "node:test";
import assert from "node:assert/strict";
import { hasSameNeuralTrainingSampleDistribution, shouldRunNeuralCapacityCandidate, verifyIntermediateExternalDose } from "../scripts/neural-training-candidate-policy.mjs";

test("runs the paired capacity probe when any authorized external feed is active", () => {
  for (const key of ["tatoebaDocuments", "externalDocuments", "motDocuments", "indicDocuments", "wikipediaDocuments"]) {
    assert.equal(shouldRunNeuralCapacityCandidate({ [key]: [{ sourceId: key }] }), true, key);
  }
});

test("does not run the external capacity probe when there is no external feed", () => {
  assert.equal(shouldRunNeuralCapacityCandidate(), false);
  assert.equal(shouldRunNeuralCapacityCandidate({
    tatoebaDocuments: [], externalDocuments: [], motDocuments: [], indicDocuments: [], wikipediaDocuments: []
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


test("accepts an exact 30-language intermediate-dose receipt with both source families", () => {
  const samplesByLanguage = Object.fromEntries(
    Array.from({ length: 30 }, (_, index) => ["lang-" + index, 1600])
  );
  const receipt = verifyIntermediateExternalDose({
    samples: 48000,
    samplesByLanguage,
    samplesBySourceFamily: { "project-original": 24000, "licensed-external": 24000 }
  });
  assert.equal(receipt.verified, true);
  assert.equal(receipt.languagesCovered, 30);
  assert.equal(receipt.actualSamples, 48000);
  assert.throws(() => verifyIntermediateExternalDose({
    samples: 48000,
    samplesByLanguage,
    samplesBySourceFamily: { "project-original": 24000, "licensed-external": 24000 }
  }, { expectedLanguageCodes: Array.from({ length: 30 }, (_, index) => "wrong-" + index) }),
  /todos los idiomas/u);
});

test("rejects a missing language, an exceeded cap, and an inconsistent total", () => {
  const samplesByLanguage = Object.fromEntries(
    Array.from({ length: 30 }, (_, index) => ["lang-" + index, 100])
  );
  const base = {
    samples: 3000, samplesByLanguage,
    samplesBySourceFamily: { "project-original": 1500, "licensed-external": 1500 }
  };
  const missing = { ...base, samplesByLanguage: { ...samplesByLanguage } };
  delete missing.samplesByLanguage["lang-29"];
  missing.samples = 2900;
  missing.samplesBySourceFamily = { "project-original": 1450, "licensed-external": 1450 };
  assert.throws(() => verifyIntermediateExternalDose(missing), /todos los idiomas/u);

  const overCap = { ...base, samplesByLanguage: { ...samplesByLanguage, "lang-0": 1601 }, samples: 4501 };
  assert.throws(() => verifyIntermediateExternalDose(overCap), /límite/u);

  assert.throws(() => verifyIntermediateExternalDose({ ...base, samples: 2999 }), /no concilia/u);
});

test("rejects an intermediate-dose receipt without both original and licensed source families", () => {
  const samplesByLanguage = Object.fromEntries(
    Array.from({ length: 30 }, (_, index) => ["lang-" + index, 10])
  );
  assert.throws(() => verifyIntermediateExternalDose({
    samples: 300,
    samplesByLanguage,
    samplesBySourceFamily: { "project-original": 300 }
  }), /familias/u);
});


test("rejects unclassified or extra source families in an intermediate-dose receipt", () => {
  const samplesByLanguage = Object.fromEntries(
    Array.from({ length: 30 }, (_, index) => ["lang-" + index, 10])
  );
  const base = {
    samples: 300,
    samplesByLanguage,
    samplesBySourceFamily: { "project-original": 150, "licensed-external": 150 }
  };
  assert.throws(() => verifyIntermediateExternalDose({
    ...base,
    samplesBySourceFamily: {
      ...base.samplesBySourceFamily,
      "unreviewed-source": 0
    }
  }), /exclusivamente/u);
  assert.throws(() => verifyIntermediateExternalDose({
    ...base,
    samplesBySourceFamily: {
      "project-original": 150,
      "licensed-external": 149
    }
  }), /exclusivamente/u);
});
