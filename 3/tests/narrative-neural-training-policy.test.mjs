import test from "node:test";
import assert from "node:assert/strict";
import { assertComprehension30TrainingDataPolicy } from "../scripts/train-narrative-neural-relations.mjs";

test("allows only admitted project-original rows into neural training", () => {
  assert.doesNotThrow(() => assertComprehension30TrainingDataPolicy([
    { provenance: { origin: "project-original" } },
    { provenance: { origin: "project-original" } }
  ]));
});

test("blocks external corpus rows under the current Area 3 policy", () => {
  assert.throws(
    () => assertComprehension30TrainingDataPolicy([
      { provenance: { origin: "project-original" } },
      { provenance: { origin: "external-corpus" } }
    ]),
    /bloquea entrenamiento con corpus externo/u
  );
});

test("blocks synthetic fixtures from production neural training", () => {
  assert.throws(
    () => assertComprehension30TrainingDataPolicy([
      { provenance: { origin: "synthetic-test" } }
    ]),
    /fixtures sintéticos/u
  );
});

test("rejects empty or malformed training packages", () => {
  assert.throws(() => assertComprehension30TrainingDataPolicy([]), /debe contener filas/u);
  assert.throws(() => assertComprehension30TrainingDataPolicy([{}]), /bloquea entrenamiento/u);
});
