import test from "node:test";
import assert from "node:assert/strict";
import { assertComprehension30TrainingDataPolicy } from "../scripts/train-narrative-neural-relations.mjs";

test("allows only admitted project-original rows into neural training", () => {
  assert.doesNotThrow(() => assertComprehension30TrainingDataPolicy([
    { provenance: { origin: "project-original", rightsVerified:true, licenseId:"project-owned-original", sourceId:"project-test-source", workId:"project-work-1", release:"1" } },
    { provenance: { origin: "project-original", rightsVerified:true, licenseId:"project-owned-original", sourceId:"project-test-source", workId:"project-work-1", release:"1" } }
  ]));
});

test("blocks external corpus rows under the current Area 3 policy", () => {
  assert.throws(
    () => assertComprehension30TrainingDataPolicy([
      { provenance: { origin: "project-original", rightsVerified:true, licenseId:"project-owned-original", sourceId:"project-test-source", workId:"project-work-1", release:"1" } },
      { provenance: { origin: "external-corpus", rightsVerified:true, licenseId:"external-license", sourceId:"external-source", workId:"external-work", release:"1" } }
    ]),
    /bloquea entrenamiento con corpus externo/u
  );
});

test("blocks synthetic fixtures from production neural training", () => {
  assert.throws(
    () => assertComprehension30TrainingDataPolicy([
      { provenance: { origin: "synthetic-test", rightsVerified:true, licenseId:"fixture", sourceId:"fixture-source", workId:"fixture-work", release:"1" } }
    ]),
    /fixtures sintéticos/u
  );
});

test("rejects empty or malformed training packages", () => {
  assert.throws(() => assertComprehension30TrainingDataPolicy([]), /debe contener filas/u);
  assert.throws(() => assertComprehension30TrainingDataPolicy([{}]), /bloquea entrenamiento/u);
});


test("allows the project-original DATA-77 training path when no external package is configured", async () => {
  const { assertComprehension30NoExternalNarrativePackage } = await import("../scripts/narrative-neural-training-policy.mjs");
  assert.doesNotThrow(() => assertComprehension30NoExternalNarrativePackage({}));
  assert.doesNotThrow(() => assertComprehension30NoExternalNarrativePackage({COMPRENSION30_PRIVATE_ARTIFACT_DIR:"/private/artifacts"}));
});

test("blocks external package configuration before any corpus or package file is read", async () => {
  const { assertComprehension30NoExternalNarrativePackage, COMPREHENSION30_EXTERNAL_NARRATIVE_TRAINING_BLOCK_MESSAGE } = await import("../scripts/narrative-neural-training-policy.mjs");
  assert.match(COMPREHENSION30_EXTERNAL_NARRATIVE_TRAINING_BLOCK_MESSAGE,/bloquea paquetes de corpus externos/u);
  assert.throws(() => assertComprehension30NoExternalNarrativePackage({COMPRENSION30_EXTERNAL_PACKAGE:"/must-not-read.jsonl"}),/bloquea paquetes de corpus externos/u);
});
