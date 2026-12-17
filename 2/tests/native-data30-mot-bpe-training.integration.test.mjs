import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  parseTatoebaCc0Tsv,
  prepareExternalTrainingRecords
} from "../scripts/prepare-external-training-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { runData30NativeWikisourceTraining } from "../scripts/train-data30-native-wikisource-subword.mjs";
import { createNeuralTrainingCheckpointStore } from "../scripts/neural-training-checkpoint-store.mjs";
import { MOT_V111_ASSETS } from "../scripts/audit-mot-v1-11-public-corpus.mjs";

const MOT_LANGUAGES = ["bn", "el", "fa", "ko", "pt", "th", "ur", "vi", "zh"];
const MOT_ATTRIBUTION = "MOT v1.11 offline integration fixture";

test("native DATA-30 trainer consumes MOT in both BPE optimizers without changing held-out evaluation", async () => {
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const version = "2026-12-17";
  const languageRows = [
    ["eng", index => "A distinct English training sentence " + index + " describes a clear everyday observation."],
    ["cmn", index => "这是用于多语言模型训练的独立中文句子，编号为" + index + "，描述日常观察。"],
    ["ben", index => "এটি বহুভাষিক মডেল প্রশিক্ষণের জন্য একটি স্বতন্ত্র বাংলা বাক্য, নম্বর " + index + "।"],
    ["tam", index => "இது பன்மொழி மாதிரி பயிற்சிக்கான தனித்துவமான தமிழ் வாக்கியம் எண் " + index + " ஆகும்."]
  ];
  const tsv = languageRows.flatMap(([language, makeText], languageIndex) =>
    Array.from({ length: 48 }, (_, index) =>
      (710000 + languageIndex * 1000 + index) + "\t" + language + "\t" +
      makeText(index + 1) + "\t2026-12-16"
    )
  ).join("\n");
  const parsed = parseTatoebaCc0Tsv(tsv, { datasetVersion: version });
  const tatoeba = prepareExternalTrainingRecords(parsed, {
    datasetId: "tatoeba-cc0", datasetVersion: version, allowAttribution: false, catalog
  });
  assert.equal(tatoeba.accepted.length, 192);
  assert.equal(tatoeba.rejected.length, 0);
  assert.equal(tatoeba.duplicates.length, 0);

  const tempRoot = await mkdtemp(join(tmpdir(), "data30-native-mot-bpe-ci-"));
  const feedPath = join(tempRoot, "tatoeba-prepared.jsonl");
  const outputDirectory = join(tempRoot, "private-artifacts");
  const motPrivateBase = join(tempRoot, "mot-private");
  const priorMotMode = process.env.DATA30_ENABLE_MOT_V111_TRAINING;
  const priorMotRoot = process.env.DATA30_MOT_PRIVATE_ROOT;
  try {
    await writeFile(feedPath, tatoeba.accepted.map(row => JSON.stringify(row)).join("\n") + "\n", { mode: 0o600 });
    process.env.DATA30_ENABLE_MOT_V111_TRAINING = "1";
    process.env.DATA30_MOT_PRIVATE_ROOT = motPrivateBase;
    const result = await runData30NativeWikisourceTraining({
      outputDirectory,
      tatoebaPreparedPath: feedPath,
      wikisourcePreparedPath: null,
      wikisourceManifestPath: null,
      indicCorpFetchImpl: async () => { throw new Error("network disabled by deterministic CI fixture"); },
      prepareMot: async () => {
        const privateRoot = process.env.DATA30_MOT_PRIVATE_ROOT;
        await mkdir(privateRoot, { recursive: true, mode: 0o700 });
        const preparedTrainingPath = join(privateRoot, "prepared-training.jsonl");
        const rows = MOT_LANGUAGES.flatMap(language =>
          Array.from({ length: 32 }, (_, index) => {
            const asset = MOT_V111_ASSETS.find(item => item.baseLanguage === language);
            const text = ("MOT public article fixture " + language + " " + index + " ").repeat(24).normalize("NFC");
            const documentId = createHash("sha256")
              .update("mot-fixture|" + language + "|" + index, "utf8").digest("hex");
            return {
              schemaVersion: "1.0.0",
              datasetId: "multilingual-open-text-mot",
              sourceId: "multilingual-open-text-mot",
              datasetVersion: "v1.11",
              license: "CC-BY-4.0",
              attribution: MOT_ATTRIBUTION,
              sourceUrl: "https://example.org/mot/" + language + "/" + index,
              sourceArchiveSha256: asset.sha256,
              sourceAsset: asset.asset,
              sourceRecordId: documentId,
              documentId,
              title: "MOT fixture article " + language,
              authors: ["Offline integration fixture"],
              timePublished: null,
              language,
              variant: language,
              split: "train",
              sampleLimit: 24,
              text,
              textSha256: createHash("sha256").update(text, "utf8").digest("hex")
            };
          }));
        await writeFile(preparedTrainingPath, rows.map(row => JSON.stringify(row)).join("\n") + "\n", { mode: 0o600 });
        return {
          preparedTrainingPath,
          report: {
            datasetId: "multilingual-open-text-mot",
            datasetVersion: "v1.11",
            license: "CC-BY-4.0",
            attribution: MOT_ATTRIBUTION,
            rightsEvidence: { note: "Deterministic fixture only; not a human/legal certification." },
            datasetUrl: "https://github.com/bltlab/mot",
            trainingPerformed: false,
            articleLanguageAndHttpsGatesPassed: true,
            trainingEligibility: "admitted-train-only-after-current-run-gates",
            trainingDocumentsPrepared: rows.length,
            trainingDocumentsPreparedByLanguage: Object.fromEntries(MOT_LANGUAGES.map(language => [language, 32])),
            assets: MOT_V111_ASSETS.map(asset => ({
              asset: asset.asset,
              siteLanguageCode: asset.siteLanguageCode,
              baseLanguage: asset.baseLanguage,
              languageTag: asset.languageTag,
              compressedBytes: asset.sizeBytes,
              archiveSha256: asset.sha256,
              license: "CC-BY-4.0",
              validArticleDocuments: 32,
              invalidArticleDocuments: 0,
              invalidJsonDocuments: 0,
              nonArticleJsonDocuments: 0,
              siteLanguageMismatches: 0,
              missingSourceUrls: 0,
              invalidSourceUrls: 0
            }))
          }
        };
      },
      trainingOptions: {
        tokenizer: { maxVocabulary: 512, maxMergeOperations: 64, minPairFrequency: 2 },
        model: {
          epochs: 1,
          maxSamples: 1200,
          perDocumentLimit: 12,
          perLocaleSampleLimit: 48,
          perLanguageSampleLimit: 120
        }
      }
    });

    const report = result.report;
    assert.equal(report.sourceAcquisition.motV111.status, "admitted-for-training");
    assert.equal(report.sourceAcquisition.motV111.preparedDocuments, 288);
    assert.equal(report.sourceAcquisition.motV111.admittedDocuments, 288);
    const motSource = report.additionalSources.find(source =>
      source.datasetId === "multilingual-open-text-mot");
    assert.equal(motSource.admittedDocuments, 288);
    assert.deepEqual(motSource.byLanguage, Object.fromEntries(MOT_LANGUAGES.map(language => [language, 32])));

    for (const optimizer of ["mlp", "transformer"]) {
      const receipt = report.optimizerConsumption[optimizer];
      assert.ok(receipt.samplesBySource["multilingual-open-text-mot"] > 0);
      for (const language of MOT_LANGUAGES) {
        assert.ok(receipt.samplesByLanguageAndSource[language + "|multilingual-open-text-mot"] > 0,
          optimizer + " did not consume MOT for " + language);
      }
      assert.equal(receipt.coverage.baseLanguagesConsumed, 30);
      assert.equal(receipt.coverage.targetLocalesConsumed, 97);
    }

    assert.equal(report.heldOutEvaluation.source, "project-owned-test-split-only");
    assert.equal(report.heldOutEvaluation.externalExamplesUsed, 0);
    assert.equal(Object.keys(report.heldOutEvaluation.mlpByLanguage).length, 30);
    assert.equal(Object.keys(report.heldOutEvaluation.mlpByVariant).length, 97);
    assert.equal(Object.keys(report.heldOutEvaluation.transformerByLanguage).length, 30);
    assert.equal(Object.keys(report.heldOutEvaluation.transformerByVariant).length, 97);
    assert.equal(report.evaluationIdentity.testSplitFingerprint.length, 64);
    assert.equal(report.comprehensionProven, false);
    assert.equal(report.productionEligible, false);

    const store = createNeuralTrainingCheckpointStore(outputDirectory);
    assert.ok(store.load("data30-native-multisource-subword-mlp-epochs-owned-supplements-v1-mot-v111"));
    assert.ok(store.load("data30-native-multisource-subword-transformer-epochs-owned-supplements-v1-mot-v111"));
    assert.equal(store.load("data30-native-multisource-subword-mlp-epochs-owned-supplements-v1"), null);
    assert.equal(store.load("data30-native-multisource-subword-transformer-epochs-owned-supplements-v1"), null);
    const persisted = JSON.parse(await readFile(join(outputDirectory, "report.json"), "utf8"));
    assert.deepEqual(persisted.optimizerConsumption, report.optimizerConsumption);
  } finally {
    if (priorMotMode === undefined) delete process.env.DATA30_ENABLE_MOT_V111_TRAINING;
    else process.env.DATA30_ENABLE_MOT_V111_TRAINING = priorMotMode;
    if (priorMotRoot === undefined) delete process.env.DATA30_MOT_PRIVATE_ROOT;
    else process.env.DATA30_MOT_PRIVATE_ROOT = priorMotRoot;
    await rm(tempRoot, { recursive: true, force: true });
  }
});
