import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import assert from "node:assert/strict";
import { trainMultilingualSubwordTokenizer } from "../scripts/multilingual-subword-tokenizer.mjs";
import {
  trainNeuralSubwordTransformer,
  serializeNeuralSubwordTransformer,
  deserializeNeuralSubwordTransformer
} from "../scripts/neural-subword-language-model.mjs";
import { runData30NarrativeInference, unwrapData30TransformerCheckpoint } from "../scripts/run-data30-narrative-inference.mjs";
import { createNeuralTrainingCheckpointStore } from "../scripts/neural-training-checkpoint-store.mjs";

function fixture() {
  const baseText = "Ana llegó a la estación y dejó una carta sobre la mesa. Luis encontró la carta y cerró la puerta. María regresó al día siguiente porque necesitaba hablar con Ana.";
  const training = Array.from({ length: 10 }, (_, index) => ({
    documentId: "train-" + (index + 1), sourceWorkId: "training-work-a",
    language: "es", variant: "es-ES", split: "train",
    text: (baseText + " ").repeat(20)
  }));
  const tokenizer = trainMultilingualSubwordTokenizer(training, {
    maxVocabulary: 300, maxMergeOperations: 8, minPairFrequency: 2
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

test("rejects a same-size tokenizer whose vocabulary content differs from the trained checkpoint", () => {
  const { tokenizer, model } = fixture();
  const alteredTokenizer = structuredClone(tokenizer);
  alteredTokenizer.vocabulary[3] = alteredTokenizer.vocabulary[3] + "-altered";
  assert.equal(alteredTokenizer.vocabulary.length, tokenizer.vocabulary.length);
  assert.throws(() => deserializeNeuralSubwordTransformer(
    serializeNeuralSubwordTransformer(model), alteredTokenizer),
  /contenido del tokenizador.*fingerprint/u);
});

test("fingerprints tokenizer merge rules and decoded token text, not only vocabulary IDs", () => {
  const { tokenizer, model } = fixture();
  const serialized = serializeNeuralSubwordTransformer(model);
  const alteredMerges = structuredClone(tokenizer);
  alteredMerges.merges[0].right = alteredMerges.merges[0].left;
  assert.equal(alteredMerges.vocabulary.length, tokenizer.vocabulary.length);
  assert.throws(() => deserializeNeuralSubwordTransformer(serialized, alteredMerges),
    /contenido del tokenizador.*fingerprint/u);

  const alteredTokenText = structuredClone(tokenizer);
  const mergedToken = alteredTokenText.merges[0].token;
  alteredTokenText.tokenText[mergedToken] += "-altered";
  assert.equal(alteredTokenText.vocabulary.length, tokenizer.vocabulary.length);
  assert.throws(() => deserializeNeuralSubwordTransformer(serialized, alteredTokenText),
    /contenido del tokenizador.*fingerprint/u);
});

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

test("binds the benchmark training-work manifest to source works embedded in the trained checkpoint", () => {
  const { tokenizer, hydrated, benchmark } = fixture();
  benchmark.trainingSourceWorkIds = ["different-training-work"];
  assert.throws(() => runData30NarrativeInference({ tokenizer, model: hydrated, benchmark }),
    /do not match the source works embedded in the loaded checkpoint/u);
});

test("rejects legacy checkpoints without source-work provenance for held-out narrative evaluation", () => {
  const { tokenizer, hydrated, benchmark } = fixture();
  delete hydrated.training.trainingSourceWorkIds;
  assert.throws(() => runData30NarrativeInference({ tokenizer, model: hydrated, benchmark }),
    /must contain canonical trainingSourceWorkIds/u);
  const incomplete = fixture();
  incomplete.hydrated.training.trainingSourceWorkProvenanceComplete = false;
  assert.throws(() => runData30NarrativeInference({
    tokenizer: incomplete.tokenizer, model: incomplete.hydrated, benchmark: incomplete.benchmark
  }), /must contain canonical trainingSourceWorkIds/u);
});

test("rejects a held-out source work declared in the training manifest", () => {
  const { tokenizer, hydrated, benchmark } = fixture();
  benchmark.trainingSourceWorkIds.push("heldout-work-a");
  assert.throws(() => runData30NarrativeInference({ tokenizer, model: hydrated, benchmark }),
    /overlaps a declared training source work/u);
});

test("rejects padded source-work identifiers instead of bypassing held-out overlap checks", () => {
  const { tokenizer, hydrated, benchmark } = fixture();
  benchmark.trainingSourceWorkIds[0] = " training-work-a ";
  assert.throws(() => runData30NarrativeInference({ tokenizer, model: hydrated, benchmark }),
    /trainingSourceWorkIds\\[0\\].*leading or trailing whitespace/u);

  const second = fixture();
  second.benchmark.records[0].sourceWorkId = " heldout-work-a ";
  assert.throws(() => runData30NarrativeInference({
    tokenizer: second.tokenizer, model: second.hydrated, benchmark: second.benchmark
  }), /sourceWorkId.*leading or trailing whitespace/u);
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

test("loads the exact SHA-256 checkpoint envelope emitted by the real trainer store", async () => {
  const { model, tokenizer } = fixture();
  const directory = await mkdtemp(join(tmpdir(), "data30-checkpoint-inference-"));
  try {
    const store = createNeuralTrainingCheckpointStore(directory);
    const payload = JSON.parse(serializeNeuralSubwordTransformer(model));
    store.save("transformer", payload);
    const checkpointPath = join(directory, "transformer.json");
    const envelopeText = await readFile(checkpointPath, "utf8");
    const unwrapped = unwrapData30TransformerCheckpoint(envelopeText);
    assert.equal(unwrapped, JSON.stringify(payload));
    const restored = deserializeNeuralSubwordTransformer(unwrapped, tokenizer);
    assert.ok(restored.embeddings instanceof Float64Array);
    assert.equal(restored.training.checkpointFingerprint, model.training.checkpointFingerprint);

    const envelope = JSON.parse(envelopeText);
    envelope.payloadSha256 = "0".repeat(64);
    await writeFile(checkpointPath, JSON.stringify(envelope), "utf8");
    const corruptedText = await readFile(checkpointPath, "utf8");
    assert.throws(() => unwrapData30TransformerCheckpoint(corruptedText),
      /SHA-256 verification failed/u);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});


test("runs the complete narrative inference CLI from persisted trainer artifacts", async () => {
  const { model, tokenizer, benchmark } = fixture();
  const directory = await mkdtemp(join(tmpdir(), "data30-narrative-cli-"));
  try {
    const store = createNeuralTrainingCheckpointStore(join(directory, "checkpoints"));
    store.save("data30-subword-transformer", JSON.parse(serializeNeuralSubwordTransformer(model)));
    const modelPath = join(store.directory, "data30-subword-transformer.json");
    const tokenizerPath = join(directory, "data30-tokenizer.json");
    const benchmarkPath = join(directory, "benchmark.json");
    const predictionsPath = join(directory, "predictions.jsonl");
    const reportPath = join(directory, "report.json");
    await Promise.all([
      writeFile(tokenizerPath, JSON.stringify(tokenizer), "utf8"),
      writeFile(benchmarkPath, JSON.stringify(benchmark), "utf8")
    ]);
    const scriptPath = fileURLToPath(new URL("../scripts/run-data30-narrative-inference.mjs", import.meta.url));
    const run = spawnSync(process.execPath, [scriptPath, modelPath, tokenizerPath,
      benchmarkPath, predictionsPath, reportPath], {
      encoding: "utf8",
      env: { ...process.env, DATA30_NARRATIVE_MAX_TOKENS: "4",
        DATA30_NARRATIVE_OVERFLOW_POLICY: "abstain" }
    });
    assert.equal(run.status, 0, run.stderr || run.stdout);
    const predictionLines = (await readFile(predictionsPath, "utf8")).trim().split("\\n");
    assert.equal(predictionLines.length, 1);
    const prediction = JSON.parse(predictionLines[0]);
    assert.equal(prediction.sourceWorkId, "heldout-work-a");
    const report = JSON.parse(await readFile(reportPath, "utf8"));
    assert.equal(report.schemaVersion, "data30-narrative-inference-report/1.0.0");
    assert.equal(report.evaluation.overall.examples, 1);
    assert.equal(report.contextFit.overall.admitted, 1);
    const stdout = JSON.parse(run.stdout.trim());
    assert.equal(stdout.status, report.evaluation.status);
    assert.equal(stdout.examples, 1);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
