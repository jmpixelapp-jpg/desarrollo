import test from "node:test";
import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { loadData30OriginalDocuments, rebalanceData30OriginalWritingSplits } from "../scripts/train-data30-neural-motor.mjs";
import { loadData30OwnedTrainingSupplements, DATA30_OWNED_SUPPLEMENT_EXPECTED_DOCUMENTS } from "../scripts/data30-owned-training-supplements.mjs";
import { assertData30NativeTrainingInputCoverage } from "../scripts/train-data30-native-wikisource-subword.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

test("native DATA-30 admits all fixed owned supplements as train-only records without contaminating held-out", async () => {
  const targets = await loadArea2SourceCorpusTargetCatalog();
  const baseDocuments = await loadData30OriginalDocuments({ root: ROOT, targetCatalog: targets });
  const supplements = await loadData30OwnedTrainingSupplements({
    root: ROOT,
    targetCatalog: targets,
    existingDocuments: baseDocuments
  });

  assert.equal(DATA30_OWNED_SUPPLEMENT_EXPECTED_DOCUMENTS, 1136);
  assert.equal(supplements.schemaVersion, "data30-owned-training-supplements/1.0.0");
  assert.equal(supplements.sourceCount, 18);
  assert.equal(supplements.preparedDocuments, 1136);
  assert.equal(supplements.inventory.reduce((sum, item) => sum + item.documents, 0), 1136);
  assert.equal(supplements.inventory.reduce((sum, item) => sum +
    item.partitionDocuments.development + item.partitionDocuments.validation + item.partitionDocuments.test, 0), 1136);
  assert.equal(supplements.inventory.reduce((sum, item) => sum + item.partitionDocuments.validation, 0), 4);
  assert.equal(supplements.inventory.reduce((sum, item) => sum + item.partitionDocuments.test, 0), 67);
  assert.ok(supplements.trainingDocumentCount >= 1000,
    "the fixed development partitions should supply a substantial additional train feed");
  assert.ok(supplements.duplicateCalibrationDocumentsExcluded <= 4);
  assert.ok(supplements.duplicateHeldOutDocumentsExcluded <= 67);
  assert.ok(supplements.duplicateTextRecordsExcluded >= 0);
  assert.equal(supplements.calibrationDocumentCount + supplements.duplicateCalibrationDocumentsExcluded, 4);
  assert.equal(supplements.heldOutDocumentCount + supplements.duplicateHeldOutDocumentsExcluded, 67);
  assert.equal(supplements.calibrationDocumentCount, supplements.calibrationDocuments.length);
  assert.equal(supplements.heldOutDocumentCount, supplements.heldOutDocuments.length);

  assert.equal(supplements.trainingDocuments.length, supplements.trainingDocumentCount);
  assert.ok(supplements.inventory.every(item =>
    Number.isSafeInteger(item.sourceFileBytes) && item.sourceFileBytes > 0 &&
    /^[a-f0-9]{64}$/u.test(item.sourceFileSha256)
  ));
  for (const rows of [supplements.trainingDocuments, supplements.calibrationDocuments, supplements.heldOutDocuments]) {
    assert.ok(rows.every(row =>
      row.sourceId.startsWith("AREA2-DATA") &&
      row.sourceVersion === "1.0.0" &&
      row.sourceLicense === "project-original-no-third-party" &&
      typeof row.sourceRecordId === "string" &&
      typeof row.documentId === "string" &&
      row.text === row.text.normalize("NFC")
    ));
  }
  assert.ok(supplements.trainingDocuments.every(row => row.split === "train"));
  assert.ok(supplements.calibrationDocuments.every(row => row.split === "calibration"));
  assert.ok(supplements.heldOutDocuments.every(row => row.split === "test"));
  assert.equal(new Set(supplements.trainingDocuments.map(row => row.documentId)).size,
    supplements.trainingDocumentCount);
  assert.equal(supplements.trainingDocuments.some(row => row.split !== "train"), false);

  const baseTrain = rebalanceData30OriginalWritingSplits(baseDocuments, targets)
    .filter(row => row.split === "train")
    .map(row => ({
      language: row.baseLanguage, variant: row.variantTag, text: row.text,
      split: "train", documentId: row.documentId,
      sourceId: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS"
    }));
  const combinedCoverage = assertData30NativeTrainingInputCoverage(
    [...baseTrain, ...supplements.trainingDocuments], targets
  );
  assert.equal(combinedCoverage.baseLanguagesPresent, 30);
  assert.equal(combinedCoverage.targetLocalesPresent, 97);

  // The full autoregressive trainer imports the shared target-tag map through
  // the Folder 3 contract; both entrypoints must resolve identical shards.
  const sharedTargetVariantTagsByLanguage = Object.fromEntries(
    [...targets.packages].map(([language, item]) => [language, item.targetVariantTags])
  );
  const fullTrainerSupplements = await loadData30OwnedTrainingSupplements({
    root: ROOT,
    targetVariantTagsByLanguage: sharedTargetVariantTagsByLanguage,
    existingDocuments: baseDocuments
  });
  assert.equal(fullTrainerSupplements.trainingDocumentCount, supplements.trainingDocumentCount);
  assert.equal(fullTrainerSupplements.calibrationDocumentCount, supplements.calibrationDocumentCount);
  assert.equal(fullTrainerSupplements.heldOutDocumentCount, supplements.heldOutDocumentCount);
  assert.deepEqual(
    fullTrainerSupplements.inventory.map(item => [item.datasetId, item.sourceFileBytes, item.sourceFileSha256]),
    supplements.inventory.map(item => [item.datasetId, item.sourceFileBytes, item.sourceFileSha256])
  );

  const fs = await import("node:fs/promises");
  const runner = await fs.readFile(
    new URL("../scripts/train-data30-native-wikisource-subword.mjs", import.meta.url), "utf8"
  );
  const fullTrainer = await fs.readFile(
    new URL("../scripts/train-neural-character-language-model.mjs", import.meta.url), "utf8"
  );
  assert.match(fullTrainer, /loadData30OwnedTrainingSupplements/u);
  assert.match(fullTrainer, /projectSupplementFileIntegrity/u);
  assert.match(fullTrainer, /projectSupplementBpeOptimizerSamplesByDataset/u);
  assert.match(fullTrainer, /projectSupplementBpeOptimizerSamplesByLanguage/u);
  assert.match(fullTrainer, /validateNeuralSubwordEncodingCache/u);
  assert.match(fullTrainer, /subwordEncodingIntegrity/u);
  assert.match(fullTrainer, /missingBaseLanguages/u);
  assert.match(fullTrainer, /missingLocales/u);
  assert.match(fullTrainer, /localeSampleTotal !== optimizerSamples/u);
  assert.doesNotMatch(fullTrainer, /const OWNED_ORIGINAL_SUPPLEMENT_SOURCES =/u,
    "the full trainer must not maintain a second divergent allowlist of the same shards");
  assert.match(runner, /loadData30OwnedTrainingSupplements/u);
  assert.match(runner, /ownedSupplementTrainingDocuments/u);
  assert.match(runner, /combinedProjectOwnedTrainDocuments/u);
  assert.match(runner, /owned-supplements-v1/u);
  assert.match(runner, /project-owned-test-split-only/u);
  assert.match(runner, /externalExamplesUsed: 0/u);
});
