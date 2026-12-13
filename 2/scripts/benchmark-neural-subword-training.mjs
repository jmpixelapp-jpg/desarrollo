#!/usr/bin/env node
/**
 * Paired A/B benchmark for DATA-30 BPE trainer buffer reuse.
 * Both arms use identical fixture, tokenizer, seed, sample budget and optimizer.
 * The baseline source is pinned to the PR base commit, not a moving branch.
 */
import { execFileSync } from "node:child_process";
import { performance } from "node:perf_hooks";
import { writeFile, unlink } from "node:fs/promises";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { trainMultilingualSubwordTokenizer } from "./multilingual-subword-tokenizer.mjs";
import {
  trainNeuralSubwordLanguageModel,
  evaluateNeuralSubwordLanguageModel
} from "./neural-subword-language-model.mjs";

const BASELINE_COMMIT = "824d36dc9ebc2d0576f94722057d14e334473b9d";
const BASELINE_PATH = "2/scripts/neural-subword-language-model.mjs";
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
      language, variant, split: "train", sourceId: "unspecified",
      provenance: { kind: "synthetic-test-fixture", source: "benchmark-inline-fixture" },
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
function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
function percentile(values, fraction) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * fraction))];
}
function validateEvaluation(evaluation, arm) {
  if (evaluation.samples === 0 || !Number.isFinite(evaluation.crossEntropy) ||
      !Number.isFinite(evaluation.perplexity) || !Number.isFinite(evaluation.bitsPerByte) ||
      evaluation.targetUtf8Bytes <= 0) {
    throw new Error("Evaluación held-out incompleta en brazo " + arm + ".");
  }
}
const baselineSource = execFileSync("git", [
  "show", BASELINE_COMMIT + ":" + BASELINE_PATH
], { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
const baselineModulePath = join(dirname(new URL(import.meta.url).pathname),
  ".neural-subword-baseline-" + process.pid + ".mjs");
let baseline;
try {
  await writeFile(baselineModulePath, baselineSource, "utf8");
  baseline = await import(pathToFileURL(baselineModulePath).href);
  const arms = {
    baseline: baseline.trainNeuralSubwordLanguageModel,
    optimized: trainNeuralSubwordLanguageModel
  };
  const evaluations = {
    baseline: baseline.evaluateNeuralSubwordLanguageModel,
    optimized: evaluateNeuralSubwordLanguageModel
  };
  const fingerprints = {};
  const durations = { baseline: [], optimized: [] };
  const memory = { baseline: [], optimized: [] };
  const models = {};

  // Warm both arms once; then alternate the order to reduce thermal/JIT bias.
  for (const arm of ["baseline", "optimized"]) {
    models[arm] = arms[arm](tokenizer, documents, config);
    fingerprints[arm] = fingerprint(models[arm]);
  }
  const repetitions = 7;
  for (let repetition = 0; repetition < repetitions; repetition += 1) {
    const order = repetition % 2 === 0
      ? ["baseline", "optimized"] : ["optimized", "baseline"];
    for (const arm of order) {
      const heapBefore = process.memoryUsage().heapUsed;
      const started = performance.now();
      const model = arms[arm](tokenizer, documents, config);
      const elapsed = performance.now() - started;
      const heapAfter = process.memoryUsage().heapUsed;
      if (fingerprint(model) !== fingerprints[arm]) {
        throw new Error("El brazo " + arm + " no fue determinista entre repeticiones.");
      }
      durations[arm].push(elapsed);
      memory[arm].push(heapAfter - heapBefore);
      models[arm] = model;
    }
  }
  const sampleCounts = {
    baseline: models.baseline.training.samples,
    optimized: models.optimized.training.samples
  };
  if (sampleCounts.baseline !== sampleCounts.optimized ||
      fingerprints.baseline !== fingerprints.optimized) {
    throw new Error("La optimización alteró muestras o pesos: A/B no es equivalente.");
  }
  const heldOutResults = {};
  for (const arm of ["baseline", "optimized"]) {
    heldOutResults[arm] = evaluations[arm](tokenizer, models[arm], heldOut, {
      maxSamples: 1024, perDocumentLimit: 96
    });
    validateEvaluation(heldOutResults[arm], arm);
  }
  const baselineMedian = median(durations.baseline);
  const optimizedMedian = median(durations.optimized);
  const report = {
    schemaVersion: "data30-bpe-training-ab-benchmark/1.0.0",
    status: "paired-ab-equivalence-checked-fixture-only",
    environment: { node: process.version, platform: process.platform, arch: process.arch },
    baseline: { commit: BASELINE_COMMIT, path: BASELINE_PATH },
    fixture: {
      documents: documents.length, languages: FIXTURE.length,
      variants: FIXTURE.map(([, variant]) => variant),
      tokenizerVocabulary: tokenizer.vocabulary.length
    },
    config,
    warmupRunsPerArm: 1,
    measuredRunsPerArm: repetitions,
    training: Object.fromEntries(["baseline", "optimized"].map(arm => {
      const values = durations[arm];
      const center = median(values);
      return [arm, {
        samplesPerEpoch: sampleCounts[arm], epochs: config.epochs,
        optimizerSampleUpdates: sampleCounts[arm] * config.epochs,
        medianMilliseconds: Number(center.toFixed(3)),
        p10Milliseconds: Number(percentile(values, 0.1).toFixed(3)),
        p90Milliseconds: Number(percentile(values, 0.9).toFixed(3)),
        samplesPerSecond: Number((sampleCounts[arm] * config.epochs / (center / 1000)).toFixed(2)),
        heapDeltaMedianBytes: median(memory[arm]),
        lossByEpoch: models[arm].training.lossByEpoch
      }];
    })),
    comparison: {
      optimizedToBaselineMedianTimeRatio: Number((optimizedMedian / baselineMedian).toFixed(5)),
      medianTimeChangePercent: Number(((optimizedMedian / baselineMedian - 1) * 100).toFixed(2)),
      identicalModelFingerprint: fingerprints.baseline === fingerprints.optimized,
      identicalTrainingSampleCount: sampleCounts.baseline === sampleCounts.optimized,
      heldOutMetricsEquivalent: ["crossEntropy", "perplexity", "bitsPerByte", "targetUtf8Bytes", "samples"]
        .every(key => heldOutResults.baseline[key] === heldOutResults.optimized[key])
    },
    heldOutFixtureEvaluation: heldOutResults,
    reproducibility: { identicalFingerprintWithinEachArm: true, seed: config.seed },
    limitations: [
      "Synthetic fixture only; no production corpus or language competence claim.",
      "Timing is a paired microbenchmark and may vary with CI host contention.",
      "Heap deltas are noisy process observations, not allocation profiling or peak-memory measurements."
    ]
  };
  if (!report.comparison.heldOutMetricsEquivalent) {
    throw new Error("La equivalencia de evaluación held-out falló entre brazos.");
  }
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
} finally {
  await unlink(baselineModulePath).catch(() => {});
}
