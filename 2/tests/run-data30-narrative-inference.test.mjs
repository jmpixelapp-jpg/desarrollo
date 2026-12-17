import { createHash } from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import { trainMultilingualSubwordTokenizer } from "../scripts/multilingual-subword-tokenizer.mjs";
import {
  trainNeuralSubwordTransformer,
  serializeNeuralSubwordTransformer,
  deserializeNeuralSubwordTransformer
} from "../scripts/neural-subword-language-model.mjs";
import { runData30NarrativeInference, unwrapData30TransformerCheckpoint } from "../scripts/run-data30-narrative-inference.mjs";

function fixture() {
  const baseText = "Ana llegó a la estación y dejó una carta sobre la mesa. Luis encontró la carta y cerró la puerta. María regresó al día siguiente porque necesitaba hablar con Ana.";
  const training = Array.from({ length: 10 }, (_, index) => ({
    documentId: "train-" + (index + 1), language: "es", variant: "es-ES", split: "train",
    text: (baseText + " ").repeat(20)
  }));
  const tokenizer = trainMultilingualSubwordTokenizer(training, {
    maxVocabulary: 256, maxMergeOperations: 8, minPairFrequency: 2
  });
  const model = trainNeuralSubwordTransformer(tokenizer, training, {
    embeddingSize: 4, hiddenSize: 8, contextLength: 128, epochs: 1,
    learningRate: 0.01, maxSamples: 200, perDocumentLimit: 16,
    perLocaleSampleLimit: 200, perLanguageSampleLimit: 200, seed: 30121717
  });
  const hydrated = deserializeNeuralSubwordTransformer(serializeNeuralSubwordTransformer(model), tokenizer);
  const benchmark = {
    schemaVersion: "data30-narrative-benchmark/1.0.0",
    splitPolicy: "source-work-held-out",
    modelTrainingFingerprint: model.training.checkpointFingerprint,
    trainingSourceWorkIds: ["training-work-a"],
    records: [{
      id: "heldout-1-q1", storyId: "heldout-story-1", sourceWorkId: "heldout-work-a",
      language: "es", variant: "es-ES", task: "character",
      storyText: "Ana esperó en la estación. Luis encontró la carta y cerró la puerta.",
      question: "¿Quién cerró la puerta?",
      goldAnswers: ["Luis"], goldEvidenceIds: [],
      goldStatus: "adjudicated", partition: "held-out"
    }]
  };
  return { tokenizer, model, hydrated, benchmark };
}

test("hydrates a serialized DATA-30 Transformer and produces scored held-out predictions", () => {
  const { tokenizer, model, hydrated, benchmark } = fixture();
  assert.ok(hydrated.embeddings instanceof Float64Array);
  assert.equal(hydrated.training.checkpointFingerprint, model.training.checkpointFingerprint);
  const result = runData30NarrativeInference({ tokenizer, model: hydrated, benchmark, maxTokens: 4, temperature: 0.35 });
  assert.equal(result.predictions.length, 1);
  assert.equal(result.predictions[0].sourceWorkId, "heldout-work-a");
  assert.equal(result.predictions[0].inference.contextTruncated, false);
  assert.equal(result.report.overall.examples, 1);
  assert.equal(result.report.overall.evidenceEvaluatedExamples, 0);
  assert.equal(result.report.overall.evidenceF1, null);
  assert.equal(result.contextFit.overall.admitted, 1);
  assert.equal(result.contextFit.overall.overflowed, 0);
});

test("rejects a held-out source work declared in the training manifest", () => {
  const { tokenizer, hydrated, benchmark } = fixture();
  benchmark.trainingSourceWorkIds.push("heldout-work-a");
  assert.throws(() => runData30NarrativeInference({ tokenizer, model: hydrated, benchmark }),
    /overlaps a declared training source work/u);
});

test("rejects benchmark provenance from a different model training fingerprint", () => {
  const { tokenizer, hydrated, benchmark } = fixture();
  benchmark.modelTrainingFingerprint = "0".repeat(64);
  assert.throws(() => runData30NarrativeInference({ tokenizer, model: hydrated, benchmark }),
    /does not match the loaded model checkpoint/u);
});

test("rejects story prompts that exceed the model context instead of silently truncating them", () => {
  const { tokenizer, hydrated, benchmark } = fixture();
  benchmark.records[0].storyText = "Relato muy extenso. ".repeat(200);
  assert.throws(() => runData30NarrativeInference({ tokenizer, model: hydrated, benchmark }),
    /exceeds model context/u);
});

test("scores context overflow as explicit abstention without truncating the story", () => {
  const { tokenizer, hydrated, benchmark } = fixture();
  benchmark.records[0].storyText = "Relato muy extenso. ".repeat(200);
  const result = runData30NarrativeInference({ tokenizer, model: hydrated, benchmark,
    overflowPolicy: "abstain" });
  assert.equal(result.predictions[0].abstained, true);
  assert.equal(result.predictions[0].predictedAnswer, null);
  assert.equal(result.predictions[0].inference.contextOverflow, true);
  assert.equal(result.predictions[0].inference.contextTruncated, false);
  assert.equal(result.predictions[0].inference.status, "rejected-context-overflow");
  assert.equal(result.contextFit.overall.admitted, 0);
  assert.equal(result.contextFit.overall.overflowed, 1);
  assert.equal(result.contextFit.byLanguage.es.admissionRate, 0);
  assert.equal(result.report.overall.exactMatchAmongAll, 0);
});

test("rejects non-adjudicated or non-held-out benchmark rows", () => {
  const { tokenizer, hydrated, benchmark } = fixture();
  benchmark.records[0].goldStatus = "weak";
  assert.throws(() => runData30NarrativeInference({ tokenizer, model: hydrated, benchmark }),
    /independently adjudicated gold/u);
});

test("unwraps the exact SHA-256 checkpoint envelope written by the trainer store", () => {
  const { model } = fixture();
  const payload = JSON.parse(serializeNeuralSubwordTransformer(model));
  const payloadText = JSON.stringify(payload);
  const envelope = {
    schemaVersion: "data30-neural-checkpoint-store/1.0.0",
    payloadSha256: createHash("sha256").update(payloadText, "utf8").digest("hex"),
    payload
  };
  const unwrapped = unwrapData30TransformerCheckpoint(JSON.stringify(envelope));
  assert.equal(unwrapped, payloadText);
  const restored = deserializeNeuralSubwordTransformer(unwrapped, fixture().tokenizer);
  assert.ok(restored.embeddings instanceof Float64Array);
  envelope.payloadSha256 = "0".repeat(64);
  assert.throws(() => unwrapData30TransformerCheckpoint(JSON.stringify(envelope)),
    /SHA-256 verification failed/u);
});
