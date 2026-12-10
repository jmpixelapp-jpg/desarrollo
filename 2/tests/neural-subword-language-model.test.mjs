import test from "node:test";
import assert from "node:assert/strict";
import { trainMultilingualSubwordTokenizer } from "../scripts/multilingual-subword-tokenizer.mjs";
import {
  trainNeuralSubwordLanguageModel,
  evaluateNeuralSubwordLanguageModel,
  evaluateNeuralSubwordLanguageModelGroups,
  generateNeuralSubwordText
} from "../scripts/neural-subword-language-model.mjs";

test("DATA-30 BPE model optimizes tokenizer IDs and evaluates multilingual held-out text", () => {
  const train = [];
  const heldOut = [];
  const texts = [
    ["en", "en", "The author opened the old door and found a letter inside. ".repeat(3)],
    ["es", "es", "La autora abrió la puerta antigua y encontró una carta dentro. ".repeat(3)],
    ["zh", "zh", "作者打开了旧门，发现里面有一封信。".repeat(12)],
    ["ko", "ko", "작가는 오래된 문을 열고 안에서 편지를 발견했다. ".repeat(5)]
  ];
  for (const [language, variant, text] of texts) {
    train.push({ language, variant, text, split: "train", sourceId: "fixture" });
    heldOut.push({ language, variant, text: text + text, split: "test", sourceId: "fixture-test" });
  }
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 400, maxMergeOperations: 40, minPairFrequency: 2
  });
  const model = trainNeuralSubwordLanguageModel(tokenizer, train, {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    learningRate: 0.02, maxSamples: 256, perDocumentLimit: 64,
    perLocaleSampleLimit: 64, seed: 17
  });
  assert.equal(model.tokenizerVersion, tokenizer.version);
  assert.ok(model.training.samples >= 100);
  assert.ok(model.training.lossByEpoch.every(Number.isFinite));
  const evaluation = evaluateNeuralSubwordLanguageModel(tokenizer, model, heldOut, {
    maxSamples: 256, perDocumentLimit: 64
  });
  assert.ok(evaluation.samples > 0);
  assert.ok(Number.isFinite(evaluation.perplexity));
  const byLanguage = evaluateNeuralSubwordLanguageModelGroups(
    tokenizer, model, heldOut, item => item.language, { maxSamplesPerGroup: 128, perDocumentLimit: 32 }
  );
  assert.equal(Object.keys(byLanguage).length, 4);
  const generated = generateNeuralSubwordText(tokenizer, model, "The author", {
    maxTokens: 8, temperature: 0.9, seed: 18
  });
  assert.ok(generated.startsWith("The author"));
  assert.ok(generated.length > "The author".length);
});
