import test from "node:test";
import assert from "node:assert/strict";
import { createProjectOriginalOnlyAdmission, assessProjectOriginalHumanAuthoredCorpus } from "../scripts/narrative-neural-training-corpus-policy.mjs";

test("DATA-77-only admission returns no external examples when no package is configured", () => {
  for (const value of [undefined, null, ""]) {
    const admission = createProjectOriginalOnlyAdmission(value);
    assert.deepEqual(admission.examples, []);
    assert.equal(admission.report, null);
    assert.equal(Object.isFrozen(admission), true);
    assert.equal(Object.isFrozen(admission.examples), true);
  }
});

test("DATA-77-only admission rejects any configured external package path", () => {
  for (const value of ["/private/external-corpus.jsonl", "  /private/external-corpus.jsonl  "]) {
    assert.throws(
      () => createProjectOriginalOnlyAdmission(value),
      /política vigente.*prohíbe cargar corpus externos/u
    );
  }
});

