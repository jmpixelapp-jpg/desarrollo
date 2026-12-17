import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { admitData30MotTrainingRecords, runData30NativeWikisourceTraining } from "../scripts/train-data30-native-wikisource-subword.mjs";
import { compareData30NeuralRuns } from "../scripts/compare-data30-neural-runs.mjs";
import { createNeuralTrainingCheckpointStore } from "../scripts/neural-training-checkpoint-store.mjs";
import { MOT_V111_ASSETS } from "../scripts/audit-mot-v1-11-public-corpus.mjs";

const MOT_LANGUAGES = ["bn", "el", "fa", "ko", "pt", "th", "ur", "vi", "zh"];
const MOT_ATTRIBUTION = "MOT v1.11 offline integration fixture";

test("MOT duplicate and held-out checks are scoped to the exact base language", () => {
  const shared = ("A shared fixture text that appears under distinct language labels. ").repeat(4);
  const repeated = ("A same-language repeated MOT article fixture with identical normalized content. ").repeat(4);
  const heldOutOnly = ("A held-out fixture text in Bengali that must not block another language. ").repeat(4);
  const hash = value => createHash("sha256").update(value, "utf8").digest("hex");
  const rows = MOT_LANGUAGES.flatMap(language => {
    const asset = MOT_V111_ASSETS.find(item => item.baseLanguage === language);
    const text = language === "zh" ? heldOutOnly : language === "fa" ? shared : language === "bn" ? "Bengali owned corpus remains distinct from the other language. ".repeat(3) :
      language === "el" ? repeated : ("Unique MOT article fixture for " + language + " with sufficient content. ").repeat(3);
    const values = language === "el" ? [text, repeated] : [text];
    return values.map((body, rowIndex) => {
      const id = "mot-test-" + language + "-" + rowIndex;
      return { schemaVersion: "1.0.0", datasetId: "multilingual-open-text-mot",
        sourceId: "multilingual-open-text-mot", datasetVersion: "v1.11", license: "CC-BY-4.0",
        attribution: MOT_ATTRIBUTION, sourceUrl: "https://example.org/mot/" + language + "/" + rowIndex,
        sourceArchiveSha256: asset.sha256, sourceAsset: asset.asset, sourceRecordId: id, documentId: id,
        title: "Fixture " + language, authors: ["Offline fixture"], timePublished: null,
        language, variant: language, split: "train", sampleLimit: 24, text: body.normalize("NFC"),
        textSha256: hash(body.normalize("NFC")) };
    });
  });
  const result = admitData30MotTrainingRecords(rows.map(row => JSON.stringify(row)).join("\n") + "\n", {
    ownedTrainingDocuments: [{ documentId: "owned-bn-shared", language: "bn", text: shared }],
    heldOutDocuments: [{ documentId: "heldout-bn", language: "bn", text: heldOutOnly }],
    minimumPerLanguage: 1, expectedAttribution: MOT_ATTRIBUTION
  });
  assert.equal(result.admittedByLanguage.zh, 1, "cross-language held-out text must remain eligible");
  assert.equal(result.admittedByLanguage.fa, 1, "cross-language owned-train text must remain eligible");
  assert.equal(result.heldOutOverlapRejected, 0);
  assert.equal(result.duplicateTextsAgainstExistingTrain, 0, "cross-language train text is not a duplicate");
  assert.equal(result.duplicateTextsWithinSource, 1, "same-language duplicates remain excluded");
  assert.equal(result.admittedByLanguage.el, 1);
  assert.equal(result.admittedDocuments, 9);
  assert.throws(() => admitData30MotTrainingRecords(rows.map(row => JSON.stringify(row)).join("\n") + "\n", {
    ownedTrainingDocuments: [
      { documentId: "reused-owned-id", language: "bn", text: "Owned Bengali record A." },
      { documentId: "reused-owned-id", language: "bn", text: "Owned Bengali record B." }
    ],
    minimumPerLanguage: 1, expectedAttribution: MOT_ATTRIBUTION
  }), /owned train corpus contains duplicate document IDs/u);
  assert.throws(() => admitData30MotTrainingRecords(rows.map(row => JSON.stringify(row)).join("\n") + "\n", {
    ownedTrainingDocuments: [
      { documentId: "cross-corpus-reused-id", language: "bn", text: "Owned Bengali provenance record." }
    ],
    otherExternalTrainingDocuments: [
      { documentId: "cross-corpus-reused-id", language: "bn", text: "External Bengali provenance record." }
    ],
    minimumPerLanguage: 1, expectedAttribution: MOT_ATTRIBUTION
  }), /corpora contain colliding document IDs/u);
  const duplicateMotId = { ...rows[1], documentId: rows[0].documentId, sourceRecordId: rows[0].documentId };
  assert.throws(() => admitData30MotTrainingRecords(
    [...rows, duplicateMotId].map(row => JSON.stringify(row)).join("\n") + "\n", {
      minimumPerLanguage: 1, expectedAttribution: MOT_ATTRIBUTION
    }), /MOT record documentId collides with an existing train or held-out document/u);
  const invalidTitleRows = rows.map(row => ({ ...row }));
  invalidTitleRows[0].title = "   ";
  assert.throws(() => admitData30MotTrainingRecords(
    invalidTitleRows.map(row => JSON.stringify(row)).join("\n") + "\n", {
      minimumPerLanguage: 1, expectedAttribution: MOT_ATTRIBUTION
    }), /MOT record identity, attribution metadata, NFC text or text SHA-256 is invalid/u);
  const invalidDateRows = rows.map(row => ({ ...row }));
  invalidDateRows[0].timePublished = "not-a-date";
  assert.throws(() => admitData30MotTrainingRecords(
    invalidDateRows.map(row => JSON.stringify(row)).join("\n") + "\n", {
      minimumPerLanguage: 1, expectedAttribution: MOT_ATTRIBUTION
    }), /MOT record identity, attribution metadata, NFC text or text SHA-256 is invalid/u);
  const invalidAuthorRows = rows.map(row => ({ ...row }));
  invalidAuthorRows[0].authors = ["   "];
  assert.throws(() => admitData30MotTrainingRecords(
    invalidAuthorRows.map(row => JSON.stringify(row)).join("\n") + "\n", {
      minimumPerLanguage: 1, expectedAttribution: MOT_ATTRIBUTION
    }), /MOT record identity, attribution metadata, NFC text or text SHA-256 is invalid/u);
  const validPublishedRows = rows.map(row => ({ ...row, timePublished: "2020-01-02T03:04:05Z" }));
  const validPublished = admitData30MotTrainingRecords(
    validPublishedRows.map(row => JSON.stringify(row)).join("\n") + "\n", {
      minimumPerLanguage: 1, expectedAttribution: MOT_ATTRIBUTION
    });
  assert.equal(validPublished.admittedDocuments, MOT_LANGUAGES.length,
    "valid ISO publication timestamps remain admissible");
});
test("native DATA-30 trainer uses MOT as the only external fallback in both BPE optimizers", async () => {
  const tempRoot = await mkdtemp(join(tmpdir(), "data30-native-mot-bpe-ci-"));
  const outputDirectory = join(tempRoot, "private-artifacts");
  const motPrivateBase = join(tempRoot, "mot-private");
  const priorMotMode = process.env.DATA30_ENABLE_MOT_V111_TRAINING;
  const priorMotRoot = process.env.DATA30_MOT_PRIVATE_ROOT;
  try {
    process.env.DATA30_ENABLE_MOT_V111_TRAINING = "1";
    process.env.DATA30_MOT_PRIVATE_ROOT = motPrivateBase;
    const result = await runData30NativeWikisourceTraining({
      outputDirectory,
      tatoebaPreparedPath: null,
      wikisourcePreparedPath: null,
      wikisourceManifestPath: null,
      indicCorpFetchImpl: async () => { throw Object.assign(new Error("network disabled by deterministic CI fixture"), { code: "ECONNRESET" }); },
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
    const paired = report.data30NativeSubwordPairedRun;
    assert.equal(paired.evaluationIdentity.testSplitFingerprint, report.evaluationIdentity.testSplitFingerprint);
    assert.equal(paired.heldOutEvaluation.externalExamplesUsed, 0);
    assert.equal(paired.trainingProfile.profileFingerprint, report.training.profileFingerprint);
    assert.ok(paired.trainingPolicy.externalSourcesUsed.includes("multilingual-open-text-mot"));
    assert.ok(paired.externalTrainingData.sources.some(source =>
      source.sourceId === "multilingual-open-text-mot" && source.documents === 288 &&
      source.license === "CC-BY-4.0" && source.release === "v1.11"));
    for (const optimizer of ["mlp", "transformer"]) {
      assert.ok(paired.optimizerConsumption[optimizer].samplesBySource["multilingual-open-text-mot"] > 0);
    }
    const selfComparison = compareData30NeuralRuns(
      { data30NativeSubwordPairedRun: paired },
      { data30NativeSubwordPairedRun: paired }
    );
    assert.equal(selfComparison.sameHeldOutDocuments, true);
    assert.equal(selfComparison.trainingComparison.sameTrainingProfile, true);
    assert.equal(selfComparison.trainingComparison.candidateExternalSources.includes("multilingual-open-text-mot"), true);
    assert.equal(selfComparison.byModel.transformer.overall.deltaBitsPerByte, 0);
    assert.equal(selfComparison.byModel.mlp.overall.deltaBitsPerByte, 0);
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
