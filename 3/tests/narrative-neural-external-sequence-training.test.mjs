import test from "node:test";
import assert from "node:assert/strict";
import {
  COMPREHENSION30_EXTERNAL_SEQUENCE_TRAINING_ENABLED,
  COMPREHENSION30_EXTERNAL_SEQUENCE_TRAINING_BLOCK_MESSAGE,
  assertComprehension30ExternalSequenceTrainingDisabled,
  trainNarrativeSequenceFromExternalPackage,
  parseNarrativeExternalPackageJsonl,
  runNarrativeExternalSequenceTraining
} from "../scripts/train-narrative-neural-sequence-from-external-package.mjs";

const blocked = /mantiene deshabilitada la ingesta y el entrenamiento con corpus externos/u;

test("external sequence ingestion and training remain fail-closed under the current Area 3 policy", () => {
  assert.equal(COMPREHENSION30_EXTERNAL_SEQUENCE_TRAINING_ENABLED, false);
  assert.match(COMPREHENSION30_EXTERNAL_SEQUENCE_TRAINING_BLOCK_MESSAGE, blocked);
  assert.throws(() => assertComprehension30ExternalSequenceTrainingDisabled(), blocked);
});

test("does not parse or validate an external text package even when rights metadata claims approval", () => {
  const claimedApprovedPackage = [{
    id: "fixture-only", task: "memory", text: "synthetic test placeholder", label: "class-a",
    provenance: { origin: "external-corpus", rightsVerified: true, licenseId: "CC0-1.0" }
  }];
  assert.throws(() => parseNarrativeExternalPackageJsonl(JSON.stringify(claimedApprovedPackage)), blocked);
  assert.throws(() => trainNarrativeSequenceFromExternalPackage(claimedApprovedPackage), blocked);
});

test("does not read files or create checkpoints through the disabled external workflow", async () => {
  await assert.rejects(() => runNarrativeExternalSequenceTraining({
    inputPath: "/path/that/must/not/be/read.jsonl",
    checkpointPath: "/path/that/must/not/be/created.json",
    reportPath: "/path/that/must/not/be/created-report.json"
  }), blocked);
});
