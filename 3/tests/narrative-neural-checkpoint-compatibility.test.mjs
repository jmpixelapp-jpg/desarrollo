import test from "node:test";
import assert from "node:assert/strict";
import { assessNarrativeNeuralCheckpointProvenance } from "../scripts/narrative-neural-checkpoint-compatibility.mjs";

function workHash(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

const examples = [
  { language: "en", variant: "narrative", provenance: { workId: "work-a" } },
  { language: "es", variant: "dialogue", provenance: { workId: "work-b" } }
];
function validBundle() {
  return {
    model: {
      trainingWorkHashes: ["work-a", "work-b"].map(workHash).sort(),
      training: {
        languages: ["en", "es"], variants: ["dialogue", "narrative"],
        languageVariants: ["en/narrative", "es/dialogue"]
      }
    },
    metadata: {
      sourceDataset: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
      sourceRelease: "DATA-77-1940", dataProvenance: { externalExamples: 0 }
    }
  };
}
const args = bundle => ({
  bundle, trainingExamples: examples,
  sourceDataset: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS", sourceRelease: "DATA-77-1940"
});

test("accepts a checkpoint only when training works, variants and source release match", () => {
  assert.deepEqual(assessNarrativeNeuralCheckpointProvenance(args(validBundle())), {
    compatible: true, reasons: []
  });
});

test("rejects a checkpoint trained on a different set of works", () => {
  const bundle = validBundle();
  bundle.model.trainingWorkHashes = [workHash("work-a")];
  assert.ok(assessNarrativeNeuralCheckpointProvenance(args(bundle)).reasons.includes("training-work-hashes-mismatch"));
});

test("rejects changed language-variant coverage and source release", () => {
  const bundle = validBundle();
  bundle.model.training.languageVariants = ["en/narrative"];
  bundle.metadata.sourceRelease = "DATA-77-OLD";
  const result = assessNarrativeNeuralCheckpointProvenance(args(bundle));
  assert.ok(result.reasons.includes("training-language-variants-mismatch"));
  assert.ok(result.reasons.includes("source-release-mismatch"));
});

test("rejects checkpoints that contain external examples or missing provenance", () => {
  const bundle = validBundle();
  bundle.metadata.dataProvenance.externalExamples = 1;
  assert.ok(assessNarrativeNeuralCheckpointProvenance(args(bundle)).reasons.includes("checkpoint-contains-unapproved-external-examples"));
  assert.equal(assessNarrativeNeuralCheckpointProvenance(args(null)).compatible, false);
});
