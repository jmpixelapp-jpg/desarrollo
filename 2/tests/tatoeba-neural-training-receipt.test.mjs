import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  validateTatoebaCc0TrainingReceipt,
  validateTatoebaCc0TrainingRows
} from "../scripts/tatoeba-neural-training-receipt.mjs";
import { parseExternalNeuralTrainingArgs } from "../scripts/train-authorized-external-neural.mjs";

const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");
const targetLanguages = {
  en: ["en", "en-US"],
  ta: ["ta"],
  zh: ["zh"]
};

function makeReceipt(overrides = {}) {
  return {
    datasetId: "tatoeba-cc0",
    datasetVersion: "2026-12-10",
    datasetUrl: "https://downloads.tatoeba.org/exports/sentences_CC0.csv",
    downloadUrl: "https://downloads.tatoeba.org/exports/sentences_CC0.csv",
    finalDownloadHost: "downloads.tatoeba.org",
    sourceBytes: 1024,
    sourceSha256: "a".repeat(64),
    acceptedDocuments: 2,
    languageCount: 2,
    licenses: { "cc0-1.0": 2 },
    languages: { en: 1, ta: 1 },
    audioIncluded: false,
    speakerIdentifiersIncluded: false,
    demographicMetadataIncluded: false,
    sourceTextIncludedInReport: false,
    auxiliaryProfileTrainingSkipped: true,
    gateEffect: "none",
    data30InventoryEffect: "none",
    productCorpusEffect: "none",
    ...overrides
  };
}

function makeRow(id, language, text, version = "2026-12-10") {
  return {
    schemaVersion: "1.0.0",
    documentId: "tatoeba-cc0-" + version + "-" + id,
    datasetId: "tatoeba-cc0",
    datasetVersion: version,
    baseLanguage: language,
    languageTag: language,
    languageTagWasExplicit: false,
    sourceLanguageCode: language === "en" ? "eng" : "tam",
    textType: "sentence",
    collection: "cc0-original-sentence",
    title: "Tatoeba CC0 sentence " + id,
    creator: "Tatoeba CC0 contributors",
    sourceRecordId: id,
    sourceUrl: "https://tatoeba.org/en/sentences/show/" + id,
    license: "cc0-1.0",
    attributionRequired: false,
    attribution: null,
    textSha256: sha256(text),
    speakerMetadataIncluded: false,
    audioIncluded: false,
    text
  };
}

test("DATA-30 accepts fresh Tatoeba CC0 receipts without pinning an obsolete row count or checksum", () => {
  const receipt = makeReceipt({ acceptedDocuments: 2, licenses: { "cc0-1.0": 2 } });
  const validated = validateTatoebaCc0TrainingReceipt(receipt, "2026-12-10");
  assert.equal(validated.datasetVersion, "2026-12-10");
  assert.equal(validated.acceptedDocuments, 2);
  assert.equal(validated.sourceSha256, "a".repeat(64));
  assert.throws(() => validateTatoebaCc0TrainingReceipt(receipt, "2026-12-11"), /no coincide/u);
});

test("DATA-30 refuses stale, mislicensed, unverified or privacy-unsafe Tatoeba receipts", () => {
  assert.throws(() => validateTatoebaCc0TrainingReceipt(
    makeReceipt({ datasetVersion: "2026-12-03" })
  ), /desde 2026-12-08/u);
  assert.throws(() => validateTatoebaCc0TrainingReceipt(
    makeReceipt({ finalDownloadHost: "example.org" })
  ), /procedencia/u);
  assert.throws(() => validateTatoebaCc0TrainingReceipt(
    makeReceipt({ sourceSha256: "not-a-hash" })
  ), /SHA-256/u);
  assert.throws(() => validateTatoebaCc0TrainingReceipt(
    makeReceipt({ licenses: { "cc-by-4.0": 2 } })
  ), /CC0/u);
  assert.throws(() => validateTatoebaCc0TrainingReceipt(
    makeReceipt({ sourceTextIncludedInReport: true })
  ), /privacidad/u);
});

test("DATA-30 revalidates Tatoeba prepared rows, checksums and base-language-only tags", () => {
  const rows = [
    makeRow("1001", "en", "A short English sentence."),
    makeRow("1002", "ta", "ஒரு சிறிய தமிழ் வாக்கியம்.")
  ];
  const receipt = makeReceipt();
  const result = validateTatoebaCc0TrainingRows(rows, receipt, targetLanguages);
  assert.equal(result.acceptedDocuments, 2);
  assert.equal(result.languageCount, 2);
  assert.deepEqual(result.representedBaseLanguages, ["en", "ta"]);
  assert.equal(result.regionalTagsInferred, 0);
});

test("DATA-30 rejects tampered text, regional inference, duplicate records and unknown languages", () => {
  const receipt = makeReceipt();
  const changedText = [makeRow("1001", "en", "Original English sentence.")];
  changedText[0].text = "Tampered English sentence.";
  assert.throws(() => validateTatoebaCc0TrainingRows(
    changedText, { ...receipt, acceptedDocuments: 1, languageCount: 1, languages: { en: 1 }, licenses: { "cc0-1.0": 1 } }, targetLanguages
  ), /integridad/u);

  const regional = [makeRow("1002", "en", "A regional English sentence.")];
  regional[0].languageTag = "en-US";
  assert.throws(() => validateTatoebaCc0TrainingRows(
    regional, { ...receipt, acceptedDocuments: 1, languageCount: 1, languages: { en: 1 }, licenses: { "cc0-1.0": 1 } }, targetLanguages
  ), /esquema CC0/u);

  const duplicate = [makeRow("1003", "en", "One sentence."), makeRow("1003", "en", "Another sentence.")];
  const duplicateReceipt = {
    ...receipt,
    acceptedDocuments: 2,
    languageCount: 1,
    licenses: { "cc0-1.0": 2 },
    languages: { en: 2 }
  };
  assert.throws(() => validateTatoebaCc0TrainingRows(
    duplicate, duplicateReceipt, targetLanguages
  ), /documentId duplicado/u);

  const unknown = [makeRow("1004", "xx", "An unknown language sentence.")];
  assert.throws(() => validateTatoebaCc0TrainingRows(
    unknown, { ...receipt, acceptedDocuments: 1, languageCount: 1, languages: { xx: 1 }, licenses: { "cc0-1.0": 1 } }, targetLanguages
  ), /esquema CC0/u);
});

test("DATA-30 keyless training command requires a fresh snapshot label and absolute private paths", () => {
  assert.deepEqual(
    parseExternalNeuralTrainingArgs(["--dataset-version", "2026-12-10"]),
    { "dataset-version": "2026-12-10" }
  );
  assert.throws(() => parseExternalNeuralTrainingArgs(["--dataset-version", "2026-12-03"]), /desde 2026-12-08/u);
  assert.throws(() => parseExternalNeuralTrainingArgs([
    "--dataset-version", "2026-12-10", "--staging-root", "relative/path"
  ]), /ruta absoluta/u);
  assert.throws(() => parseExternalNeuralTrainingArgs([
    "--dataset-version", "2026-12-10", "--api-key", "not-allowed"
  ]), /opción no reconocida/u);
});
