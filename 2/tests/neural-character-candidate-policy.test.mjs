import test from "node:test";
import assert from "node:assert/strict";
import {
  resolveNeuralCharacterBaselineCandidateId
} from "../scripts/neural-character-candidate-policy.mjs";

test("uses the project-only 48k candidate as baseline without external feeds", () => {
  assert.equal(
    resolveNeuralCharacterBaselineCandidateId(false),
    "expanded-sample-budget-v0.3"
  );
});

test("uses the exact-locale external-feed candidate as the paired baseline when external data is admitted", () => {
  assert.equal(
    resolveNeuralCharacterBaselineCandidateId(true),
    "expanded-external-feed-v0.5"
  );
});

test("rejects an ambiguous external-feed flag", () => {
  assert.throws(
    () => resolveNeuralCharacterBaselineCandidateId(undefined),
    /debe ser booleano/u
  );
});
