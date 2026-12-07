import test from "node:test";
import assert from "node:assert/strict";
import { evaluateData30MultiTask } from "../scripts/data30-multitask-neural-engine.mjs";

test("classification evaluation reports unseen-label coverage instead of hiding it", () => {
  const checkpoint = {
    metadata: { activeTasks: ["language-recognition"] },
    vocabulary: ["<pad>", "<unk>", "<bos>", "<eos>", "hello", "bonjour"],
    model: {
      embeddingSize: 1,
      vocabularySize: 6,
      embeddings: Array.from({ length: 6 }, () => new Float64Array([0])),
      taskEmbeddings: Array.from({ length: 9 }, () => new Float64Array([0])),
      encoderWeights: [new Float64Array([0])],
      encoderBias: new Float64Array([0]),
      classifierLabels: { "language-recognition": ["en"] },
      classifierWeights: { "language-recognition": [new Float64Array([0])] },
      classifierBias: { "language-recognition": new Float64Array([0]) }
    }
  };
  const catalog = {
    targets: [
      { languageTag: "en-US", baseLanguage: "en" },
      { languageTag: "fr-FR", baseLanguage: "fr" }
    ]
  };
  const examples = [
    { task: "language-recognition", sourceLanguageTag: "en-US", targetLanguageTag: "en-US", inputText: "hello", targetText: "en" },
    { task: "language-recognition", sourceLanguageTag: "fr-FR", targetLanguageTag: "fr-FR", inputText: "bonjour", targetText: "fr" }
  ];
  const result = evaluateData30MultiTask(checkpoint, examples, catalog, { split: "test" });
  const metrics = result.perTask["language-recognition"];
  assert.equal(metrics.examples, 2);
  assert.equal(metrics.scoredExamples, 1);
  assert.equal(metrics.labelCoverage, 0.5);
  assert.equal(metrics.unseenLabels, 1);
  assert.equal(metrics.unseenLabelRate, 0.5);
  assert.equal(metrics.accuracy, 1);
});
