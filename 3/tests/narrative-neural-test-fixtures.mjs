import {
  NarrativeNeuralSequenceEngine,
  NARRATIVE_NEURAL_SEQUENCE_TASKS
} from "../dist/index.js";

export function makeNarrativeNeuralSequenceEngine() {
  const examples = NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task =>
    ["signal-absent", "signal-present"].map(label => ({
      id: task + ":" + label,
      task,
      text: "Una narración describe personajes y acontecimientos: " + task + " " + label,
      label,
      language: "es",
      variant: "es-ES",
      provenance: {
        origin: "synthetic-test",
        sourceId: "memory-scope-fixture-v1",
        workId: task + ":" + label,
        release: "1.0.0",
        licenseId: "project-fixture",
        rightsVerified: false,
        purpose: "training",
        split: "train"
      }
    }))
  );
  return NarrativeNeuralSequenceEngine.train(examples, {
    allowSyntheticTestData: true,
    tokenSize: 16,
    hiddenSize: 8,
    maxTokens: 16,
    epochs: 1,
    seed: 301211
  });
}
