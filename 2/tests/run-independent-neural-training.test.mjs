import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  runIndependentNeuralTraining,
  validateDatasetVersion,
  validateNeuralTrainingReport,
  validateTatoebaTrainingReceipt,
  validateWikisourceTrainingReceipt
} from "../scripts/run-independent-neural-training.mjs";

const languages = Array.from({ length: 30 }, (_, index) => "lang-" + String(index + 1).padStart(2, "0"));
const variants = Array.from({ length: 97 }, (_, index) => "variant-" + String(index + 1).padStart(3, "0"));

function groupedMetrics(keys) {
  return Object.fromEntries(keys.map(key => [key, {
    samples: 4,
    crossEntropy: 0.8,
    perplexity: 2.2,
    nextCharacterAccuracy: 0.61,
    bitsPerByte: 0.7,
    targetUtf8Bytes: 64
  }]));
}

function neuralReport(samplesBySource = {}, {
  indicStatus = "not-requested",
  indicDocuments = 0,
  indicFailureName = null
} = {}) {
  return {
    status: "trained-and-evaluated-experimental-autoregressive-model",
    trainingDocuments: 4000,
    trainingSamples: 96000,
    trainingSamplesBySource: samplesBySource,
    calibrationLocalePairs: 97,
    evaluationLocalePairs: 97,
    calibrationByLanguage: groupedMetrics(languages),
    calibrationByVariant: groupedMetrics(variants),
    evaluationByLanguage: groupedMetrics(languages),
    evaluationByVariant: groupedMetrics(variants),
    evaluation: {
      samples: 12000,
      crossEntropy: 0.8,
      perplexity: 2.2,
      bitsPerByte: 0.7,
      targetUtf8Bytes: 100000
    },
    generationChecks: languages.map(language => ({
      language, trained: true, generated: true, generatedCharacters: 48
    })),
    humanGold: false,
    productionEligible: false,
    rawTextPublished: false,
    indicTrainingStatus: indicStatus,
    indicTrainingFailureErrorName: indicFailureName,
    indicTrainingFailureErrorCode: indicFailureName ? "ETIMEDOUT" : null,
    indicTrainingDocuments: indicDocuments,
    indicLanguageCount: indicDocuments > 0 ? 4 : 0,
    indicModelSamplesBySource: indicDocuments > 0
      ? { characterLm: 1200, subwordMlp: 1100, transformer: 1000 } : {},
    indicModelSamplesByLanguage: indicDocuments > 0
      ? Object.fromEntries(["bn", "hi", "ta", "ur"].map(language => [language, {
          characterLm: 300, subwordMlp: 275, transformer: 250
        }])) : {}
  };
}

const tatoebaReceipt = {
  datasetId: "tatoeba-cc0",
  datasetVersion: "2026-12-14",
  acceptedDocuments: 42,
  languageCount: 5,
  licenses: { "cc0-1.0": 42 },
  sourceSha256: "a".repeat(64),
  trainingOnly: true,
  sourceTextIncludedInReport: false,
  audioIncluded: false,
  speakerIdentifiersIncluded: false
};

const wikimanifest = {
  schemaVersion: "1.0.0",
  datasetId: "wikimedia-wikisource",
  datasetVersion: "2026-12-14-test-wikisource",
  pages: [
    { baseLanguage: "cs" },
    { baseLanguage: "uk" }
  ]
};

const wikiReport = {
  status: "prepared-external-candidates-not-independent-rights-certification",
  pagesPrepared: 2,
  languageCount: 2,
  byLanguage: { cs: 1, uk: 1 },
  licenseCounts: { "cc-by-sa-4.0": 2 },
  privacy: {
    sourceTextIncluded: false,
    individualDocumentIdsIncluded: false,
    individualHashesIncluded: false
  }
};

test("accepts only real calendar dates for fresh Tatoeba retrieval labels", () => {
  assert.equal(validateDatasetVersion("2026-12-14"), "2026-12-14");
  assert.throws(() => validateDatasetVersion("2026-02-30"), /fecha ISO real/u);
  assert.throws(() => validateDatasetVersion("2026-12"), /YYYY-MM-DD/u);
});

test("validates Tatoeba CC0, train-only metadata and source integrity before use", () => {
  const receipt = validateTatoebaTrainingReceipt(tatoebaReceipt, 8192);
  assert.equal(receipt.acceptedDocuments, 42);
  assert.equal(receipt.languageCount, 5);
  assert.throws(
    () => validateTatoebaTrainingReceipt({ ...tatoebaReceipt, licenses: { "cc-by-4.0": 42 } }, 8192),
    /CC0-1.0/u
  );
  assert.throws(
    () => validateTatoebaTrainingReceipt({ ...tatoebaReceipt, sourceSha256: "bad" }, 8192),
    /SHA-256/u
  );
  assert.throws(
    () => validateTatoebaTrainingReceipt({ ...tatoebaReceipt, trainingOnly: false }, 8192),
    /train-only/u
  );
  assert.throws(() => validateTatoebaTrainingReceipt(tatoebaReceipt, 0), /JSONL/u);
});

test("validates Wikisource page inventory and aggregate privacy independently", () => {
  const summary = validateWikisourceTrainingReceipt(wikiReport, wikimanifest, 4096);
  assert.equal(summary.pagesPrepared, 2);
  assert.deepEqual(summary.byLanguage, { cs: 1, uk: 1 });
  assert.throws(
    () => validateWikisourceTrainingReceipt({ ...wikiReport, pagesPrepared: 1 }, wikimanifest, 4096),
    /no concilia/u
  );
  assert.throws(
    () => validateWikisourceTrainingReceipt({
      ...wikiReport,
      privacy: { ...wikiReport.privacy, sourceTextIncluded: true }
    }, wikimanifest, 4096),
    /material privado/u
  );
});

test("requires complete 30-language and 97-variant held-out neural evaluation", () => {
  const report = neuralReport({ "tatoeba-cc0": 1200 });
  assert.equal(validateNeuralTrainingReport(report, { expectedSources: ["tatoeba-cc0"] }).evaluationLocalePairs, 97);
  assert.throws(
    () => validateNeuralTrainingReport({
      ...report,
      evaluationByVariant: Object.fromEntries(variants.slice(0, 96).map(key => [key, {}]))
    }),
    /97 variantes/u
  );
  assert.throws(
    () => validateNeuralTrainingReport(report, { expectedSources: ["wikimedia-wikisource"] }),
    /no consumida/u
  );
});

test("a Wikisource failure does not block Tatoeba acquisition or neural training", async () => {
  const privateRoot = await mkdtemp(join(tmpdir(), "data30-independent-tatoeba-"));
  try {
    let trainerCalls = 0;
    let trainerEnvironment;
    const result = await runIndependentNeuralTraining({
      privateRoot,
      datasetVersion: "2026-12-14",
      runId: "test-tatoeba-only-001",
      includeTatoeba: true,
      includeWikisource: true,
      includeIndicCorpV2: true,
      acquireTatoebaImpl: async () => ({
        preparedPath: "/private/tatoeba/prepared-training.jsonl",
        reportPath: "/private/tatoeba/preparation-report.json",
        summary: {
          datasetVersion: "2026-12-14",
          acceptedDocuments: 42,
          languageCount: 5,
          sourceSha256: "a".repeat(64),
          preparedBytes: 8192
        }
      }),
      acquireWikisourceImpl: async () => {
        throw Object.assign(new Error("private transport detail"), { code: "ETIMEDOUT" });
      },
      runTrainerImpl: async ({ trainerEnvironment: env }) => {
        trainerCalls += 1;
        trainerEnvironment = env;
        return {
          report: neuralReport(
            { "tatoeba-cc0": 1200 },
            { indicStatus: "skipped-optional-source-gate", indicFailureName: "TimeoutError" }
          ),
          reportPath: "/private/model/report.json",
          artifactSizes: {}
        };
      },
      runCommand: async () => ({ exitCode: 0 }),
      ensurePrerequisites: async () => ({ area2DependenciesReady: true, area3ContractsBuilt: true }),
      environment: { PATH: "/usr/bin" }
    });
    assert.equal(trainerCalls, 1);
    assert.equal(trainerEnvironment.COMPRENSION30_TATOEBA_PREPARED, "/private/tatoeba/prepared-training.jsonl");
    assert.equal(trainerEnvironment.COMPRENSION30_EXTERNAL_PACKAGE, undefined);
    assert.equal(trainerEnvironment.DATA30_OPTIONAL_INDICCORP_V2_TRAINING, "1");
    assert.equal(trainerEnvironment.DATA30_INCLUDE_MOT_TRAINING, "optional");
    assert.equal(result.report.sourceAcquisition.tatoeba.status, "acquired-and-prepared");
    assert.equal(result.report.sourceAcquisition.wikimediaWikisource.status, "omitted-after-source-failure");
    assert.equal(result.report.sourceAcquisition.wikimediaWikisource.errorCode, "ETIMEDOUT");
    assert.equal(result.report.neuralTraining.trainingSamplesBySource["tatoeba-cc0"], 1200);
    const persisted = JSON.parse(await readFile(result.receiptPath, "utf8"));
    assert.equal(persisted.rawTextPublished, false);
    assert.equal(persisted.sourceTextIncluded, false);
    assert.equal(persisted.sourceAcquisition.tatoeba.acceptedDocuments, 42);
  } finally {
    await rm(privateRoot, { recursive: true, force: true });
  }
});

test("a Tatoeba failure does not block independently prepared Wikisource training", async () => {
  const privateRoot = await mkdtemp(join(tmpdir(), "data30-independent-wikisource-"));
  try {
    let trainerEnvironment;
    const result = await runIndependentNeuralTraining({
      privateRoot,
      datasetVersion: "2026-12-14",
      runId: "test-wikisource-only-001",
      includeTatoeba: true,
      includeWikisource: true,
      includeIndicCorpV2: false,
      acquireTatoebaImpl: async () => {
        throw Object.assign(new Error("private download detail"), { code: "ECONNRESET" });
      },
      acquireWikisourceImpl: async () => ({
        packagePath: "/private/wikisource/neural-package.jsonl",
        summary: {
          datasetVersion: wikimanifest.datasetVersion,
          pagesPrepared: 2,
          languageCount: 2,
          byLanguage: { cs: 1, uk: 1 },
          licenseCounts: { "cc-by-sa-4.0": 2 },
          preparedBytes: 4096
        },
        packageBytes: 2048
      }),
      runTrainerImpl: async ({ trainerEnvironment: env }) => {
        trainerEnvironment = env;
        return {
          report: neuralReport({ "wikimedia-wikisource": 800 }),
          reportPath: "/private/model/report.json",
          artifactSizes: {}
        };
      },
      runCommand: async () => ({ exitCode: 0 }),
      ensurePrerequisites: async () => ({ area2DependenciesReady: true, area3ContractsBuilt: true }),
      environment: { PATH: "/usr/bin" }
    });
    assert.equal(trainerEnvironment.COMPRENSION30_TATOEBA_PREPARED, undefined);
    assert.equal(trainerEnvironment.COMPRENSION30_EXTERNAL_PACKAGE, "/private/wikisource/neural-package.jsonl");
    assert.equal(trainerEnvironment.DATA30_ENABLE_INDICCORP_V2_TRAINING, "0");
    assert.equal(trainerEnvironment.DATA30_INCLUDE_MOT_TRAINING, "optional");
    assert.equal(result.report.sourceAcquisition.tatoeba.status, "omitted-after-source-failure");
    assert.equal(result.report.sourceAcquisition.wikimediaWikisource.status, "acquired-and-prepared");
    assert.equal(result.report.neuralTraining.trainingSamplesBySource["wikimedia-wikisource"], 800);
  } finally {
    await rm(privateRoot, { recursive: true, force: true });
  }
});

test("when all external acquisitions fail, the project-original baseline still trains", async () => {
  const privateRoot = await mkdtemp(join(tmpdir(), "data30-independent-baseline-"));
  try {
    let trainerCalls = 0;
    const result = await runIndependentNeuralTraining({
      privateRoot,
      datasetVersion: "2026-12-14",
      runId: "test-original-fallback-001",
      acquireTatoebaImpl: async () => { throw new Error("Tatoeba unavailable"); },
      acquireWikisourceImpl: async () => { throw new Error("Wikisource unavailable"); },
      includeIndicCorpV2: false,
      runTrainerImpl: async () => {
        trainerCalls += 1;
        return {
          report: neuralReport({}),
          reportPath: "/private/model/report.json",
          artifactSizes: {}
        };
      },
      runCommand: async () => ({ exitCode: 0 }),
      ensurePrerequisites: async () => ({ area2DependenciesReady: true, area3ContractsBuilt: true }),
      environment: { PATH: "/usr/bin" }
    });
    assert.equal(trainerCalls, 1);
    assert.equal(result.report.sourceAcquisition.tatoeba.status, "omitted-after-source-failure");
    assert.equal(result.report.sourceAcquisition.wikimediaWikisource.status, "omitted-after-source-failure");
    assert.equal(result.report.neuralTraining.trainingSamples, 96000);
    assert.equal(result.report.humanGold, false);
  } finally {
    await rm(privateRoot, { recursive: true, force: true });
  }
});

test("independent coordinator admits MOT only after its train-only receipt proves optimizer consumption", async () => {
  const privateRoot = await mkdtemp(join(tmpdir(), "data30-independent-mot-"));
  try {
    let trainerEnvironment;
    const motSamplesByLanguage = Object.fromEntries(
      ["bn", "el", "fa", "ko", "pt", "th", "ur", "vi", "zh"].map(language => [language, {
        bpeMlp: 20, transformer: 24
      }])
    );
    const report = neuralReport({ "multilingual-open-text-mot": 450 });
    Object.assign(report, {
      motTrainingPolicy: "explicit-optional-opt-in",
      motTrainingStatus: "admitted-to-training-input",
      motDatasetVersion: "v1.11",
      motLicense: "CC-BY-4.0",
      motPreparedDocuments: 460,
      motTrainingDocuments: 450,
      motValidArticleDocumentsAvailable: 9000,
      motLanguageCount: 9,
      motTrainingDocumentsByLanguage: Object.fromEntries(
        ["bn", "el", "fa", "ko", "pt", "th", "ur", "vi", "zh"].map(language => [language, 50])
      ),
      motModelSamplesByLanguage: motSamplesByLanguage,
      motCharacterSamplesTotal: 300,
      motAssetSha256: Object.fromEntries(
        ["bn", "zh", "el", "fa", "ko", "pt", "th", "ur", "vi"].map(asset => [asset, "a".repeat(64)])
      )
    });
    const result = await runIndependentNeuralTraining({
      privateRoot,
      datasetVersion: "2026-12-14",
      runId: "test-mot-only-001",
      includeTatoeba: false,
      includeWikisource: false,
      includeIndicCorpV2: false,
      includeMotV111: true,
      runTrainerImpl: async ({ trainerEnvironment: env }) => {
        trainerEnvironment = env;
        return { report, reportPath: "/private/model/report.json", artifactSizes: {} };
      },
      runCommand: async () => ({ exitCode: 0 }),
      ensurePrerequisites: async () => ({ area2DependenciesReady: true, area3ContractsBuilt: true }),
      environment: { PATH: "/usr/bin" }
    });
    assert.equal(trainerEnvironment.DATA30_INCLUDE_MOT_TRAINING, "optional");
    assert.equal(result.report.sourceAcquisition.motV111.status, "admitted-to-training-input");
    assert.equal(result.report.sourceAcquisition.motV111.documentsAdmitted, 450);
    assert.equal(result.report.sourceAcquisition.motV111.languageCount, 9);
    assert.equal(result.report.neuralTraining.trainingSamplesBySource["multilingual-open-text-mot"], 450);
    assert.equal(result.report.productionEligible, false);
    assert.equal(result.report.rawTextPublished, false);
  } finally {
    await rm(privateRoot, { recursive: true, force: true });
  }
});
