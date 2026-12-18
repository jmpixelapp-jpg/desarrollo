import test from "node:test";
import assert from "node:assert/strict";
import {
  assessNarrativeNeuralCheckpointProvenance,
  fingerprintNarrativeNeuralModelArtifact,
  fingerprintNarrativeNeuralTrainingExamples
} from "../scripts/narrative-neural-checkpoint-compatibility.mjs";

function workHash(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}
const examples = [
  { id: "a", text: "Ana llegó", task: "character", label: "signal-present", language: "es", variant: "narrative", provenance: { workId: "work-a" } },
  { id: "b", text: "It rained", task: "event", label: "signal-absent", language: "en", variant: "dialogue", provenance: { workId: "work-b" } }
];
function validBundle() {
  return {
    model: {
      trainingWorkHashes: ["work-a", "work-b"].map(workHash).sort(),
      training: {
        languages: ["en", "es"], variants: ["dialogue", "narrative"],
        languageVariants: ["en/dialogue", "es/narrative"]
      }
    },
    metadata: {
      sourceDataset: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
      sourceRelease: "DATA-77-1940",
      modelSha256: fingerprintNarrativeNeuralModelArtifact({
        trainingWorkHashes: ["work-a", "work-b"].map(workHash).sort(),
        training: { languages: ["en", "es"], variants: ["dialogue", "narrative"], languageVariants: ["en/dialogue", "es/narrative"] }
      }),
      dataProvenance: { externalExamples: 0, trainingFingerprint: fingerprintNarrativeNeuralTrainingExamples(examples) }
    }
  };
}
const args = bundle => ({
  bundle, trainingExamples: examples,
  sourceDataset: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS", sourceRelease: "DATA-77-1940"
});

test("accepts only an exact training-data identity and source release", () => {
  assert.deepEqual(assessNarrativeNeuralCheckpointProvenance(args(validBundle())), { compatible: true, reasons: [] });
});
test("rejects a checkpoint trained on a different set of works", () => {
  const bundle = validBundle(); bundle.model.trainingWorkHashes = [workHash("work-a")];
  assert.ok(assessNarrativeNeuralCheckpointProvenance(args(bundle)).reasons.includes("training-work-hashes-mismatch"));
});
test("rejects changed language-variant coverage and source release", () => {
  const bundle = validBundle(); bundle.model.training.languageVariants = ["es/narrative"]; bundle.metadata.sourceRelease = "DATA-77-OLD";
  const result = assessNarrativeNeuralCheckpointProvenance(args(bundle));
  assert.ok(result.reasons.includes("training-language-variants-mismatch"));
  assert.ok(result.reasons.includes("source-release-mismatch"));
});
test("rejects changed training content even when work IDs are unchanged", () => {
  const bundle = validBundle();
  const changed = examples.map(row => ({ ...row })); changed[0].text = "Ana nunca llegó";
  const result = assessNarrativeNeuralCheckpointProvenance({ ...args(bundle), trainingExamples: changed });
  assert.ok(result.reasons.includes("training-content-fingerprint-mismatch"));
});
test("rejects external examples and missing provenance", () => {
  const bundle = validBundle(); bundle.metadata.dataProvenance.externalExamples = 1;
  assert.ok(assessNarrativeNeuralCheckpointProvenance(args(bundle)).reasons.includes("checkpoint-contains-unapproved-external-examples"));
  assert.equal(assessNarrativeNeuralCheckpointProvenance(args(null)).compatible, false);
});
test("fingerprint is invariant to object key order", () => {
  assert.equal(fingerprintNarrativeNeuralTrainingExamples([{ a: 1, b: 2 }]), fingerprintNarrativeNeuralTrainingExamples([{ b: 2, a: 1 }]));
});
test("fingerprint preserves source sequence order for recurrent training", () => {
  assert.notEqual(fingerprintNarrativeNeuralTrainingExamples([{ id: "first" }, { id: "second" }]), fingerprintNarrativeNeuralTrainingExamples([{ id: "second" }, { id: "first" }]));
});

test("rejects model weights that do not match the stored SHA-256 identity", () => {
  const bundle = validBundle();
  bundle.model.trainingWorkHashes = [workHash("work-a")];
  const result = assessNarrativeNeuralCheckpointProvenance(args(bundle));
  assert.ok(result.reasons.includes("training-work-hashes-mismatch"));
  assert.ok(result.reasons.includes("model-content-fingerprint-mismatch"));
});
