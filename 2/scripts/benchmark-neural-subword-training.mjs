#!/usr/bin/env node
/**
 * Reproducible, fixture-only benchmark for the DATA-30 BPE MLP trainer.
 * It measures the current implementation; it does not claim a speedup
 * against an unmeasured baseline or certify language competence.
 */
import { performance } from "node:perf_hooks";
import { trainMultilingualSubwordTokenizer } from "./multilingual-subword-tokenizer.mjs";
import {
  trainNeuralSubwordLanguageModel,
  evaluateNeuralSubwordLanguageModel
} from "./neural-subword-language-model.mjs";

const FIXTURE = [
  ["en", "en-US", "The archivist opened the old coastal archive and carefully recorded every letter. "],
  ["es", "es-MX", "La archivista abrió el antiguo archivo costero y registró cuidadosamente cada carta. "],
  ["zh", "zh-CN", "档案管理员打开古老的海岸档案馆，仔细记录了每一封信。"],
  ["ko", "ko-KR", "기록 관리자는 오래된 해안 기록 보관소를 열고 모든 편지를 주의 깊게 기록했다. "]
];
const documents = [];
for (const [language, variant, sentence] of FIXTURE) {
  for (let index = 0; index < 4; index += 1) {
    documents.push({
      language, variant, split: "train", sourceId: "unspecified", provenance: { kind: "synthetic-test-fixture", source: "benchmark-inline-fixture" },
      text: Array.from({ length: 48 }, (_, offset) => sentence + "Record " + index + "-" + offset + ". ").join("")
    });
  }
}
const heldOut = FIXTURE.map(([language, variant, sentence]) => ({
  language, variant, split: "test", text: sentence.repeat(24)
}));
const tokenizer = trainMultilingualSubwordTokenizer(documents, {
  maxVocabulary: 512, maxMergeOperations: 48, minPairFrequency: 2
});
const config = Object.freeze({
  embeddingSize: 8, hiddenSize: 16, contextLength: 4, epochs: 2,
  learningRate: 0.025, maxSamples: 4096, perDocumentLimit: 96,
  perLocaleSampleLimit: 1024, perLanguageSampleLimit: 1024,
  balanceSourceFamilies: true, seed: 30121313
});
function fingerprint(model) {
  return JSON.stringify({
    training: model.training, embeddings: model.embeddings,
    inputWeights: model.inputWeights, inputBias: model.inputBias,
    outputWeights: model.outputWeights, outputBias: model.outputBias
  });
}
function percentile(values, fraction) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * fraction))];
}
function trainOnce() {
  const started = performance.now();
  const model = trainNeuralSubwordLanguageModel(tokenizer, documents, config);
  return { model, elapsedMs: performance.now() - started };
}

// One unmeasured warm-up reduces first-run/JIT bias.
const warmup = trainOnce();
const expectedFingerprint = fingerprint(warmup.model);
const durations = [];
let measuredModel = warmup.model;
const memoryBefore = process.memoryUsage();
for (let repetition = 0; repetition < 3; repetition += 1) {
  const result = trainOnce();
  if (fingerprint(result.model) !== expectedFingerprint) {
    throw new Error("El entrenamiento dejó de ser determinista entre repeticiones idénticas.");
  }
  durations.push(result.elapsedMs);
  measuredModel = result.model;
}
const memoryAfter = process.memoryUsage();
const samplesPerEpoch = measuredModel.training.samples;
const medianMs = percentile(durations, 0.5);
const evaluation = evaluateNeuralSubwordLanguageModel(tokenizer, measuredModel, heldOut, {
  maxSamples: 1024, perDocumentLimit: 96
});
if (samplesPerEpoch < 100 || evaluation.samples === 0 ||
    !Number.isFinite(evaluation.crossEntropy) ||
    !Number.isFinite(evaluation.perplexity) ||
    !Number.isFinite(evaluation.bitsPerByte) ||
    evaluation.targetUtf8Bytes <= 0) {
  throw new Error("Benchmark incompleto: muestras, métricas held-out o bytes UTF-8 no válidos.");
}
const report = {
  schemaVersion: "data30-bpe-training-benchmark/1.0.0",
  status: "measured-current-implementation-fixture-only",
  environment: { node: process.version, platform: process.platform, arch: process.arch },
  fixture: {
    documents: documents.length,
    languages: FIXTURE.length,
    variants: FIXTURE.map(([, variant]) => variant),
    tokenizerVocabulary: tokenizer.vocabulary.length
  },
  config,
  warmupRuns: 1,
  measuredRuns: durations.length,
  training: {
    samplesPerEpoch,
    epochs: config.epochs,
    optimizerSampleUpdates: samplesPerEpoch * config.epochs,
    medianMilliseconds: Number(medianMs.toFixed(3)),
    minMilliseconds: Number(Math.min(...durations).toFixed(3)),
    maxMilliseconds: Number(Math.max(...durations).toFixed(3)),
    medianSamplesPerSecond: Number((samplesPerEpoch * config.epochs / (medianMs / 1000)).toFixed(2)),
    lossByEpoch: measuredModel.training.lossByEpoch
  },
  heldOutFixtureEvaluation: {
    samples: evaluation.samples,
    crossEntropy: evaluation.crossEntropy,
    perplexity: evaluation.perplexity,
    bitsPerByte: evaluation.bitsPerByte,
    targetUtf8Bytes: evaluation.targetUtf8Bytes
  },
  memorySnapshotBytes: {
    heapUsedBefore: memoryBefore.heapUsed,
    heapUsedAfter: memoryAfter.heapUsed,
    rssBefore: memoryBefore.rss,
    rssAfter: memoryAfter.rss
  },
  reproducibility: { identicalModelFingerprintAcrossRuns: true, seed: config.seed },
  limitations: [
    "Synthetic benchmark fixture only; not a production corpus.",
    "No before/after baseline was measured in this report.",
    "Memory snapshots are process-level observations, not isolated allocation measurements.",
    "Held-out fixture metrics do not establish general linguistic competence."
  ]
};
process.stdout.write(JSON.stringify(report, null, 2) + "\n");
