import test from "node:test";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import {
  DEFAULT_TATOEBA_RECEIPT_MAX_AGE_MS,
  TATOEBA_CC0_EXPORT_URL,
  validateTatoebaTrainingReceipt,
  validateTatoebaPreparedRecords
} from "../scripts/tatoeba-training-receipt.mjs";

const makeReceipt = overrides => ({
  datasetId: "tatoeba-cc0",
  datasetVersion: "2026-12-11",
  acquiredAt: "2026-12-11T10:15:00.000Z",
  downloadUrl: TATOEBA_CC0_EXPORT_URL,
  finalDownloadHost: "downloads.tatoeba.org",
  sourceBytes: 4096,
  sourceSha256: "a".repeat(64),
  acceptedDocuments: 12,
  licenses: { "cc0-1.0": 12 },
  trainingOnly: true,
  sourceTextIncludedInReport: false,
  audioIncluded: false,
  speakerIdentifiersIncluded: false,
  demographicMetadataIncluded: false,
  ...overrides
});

test("accepts a newly acquired CC0 snapshot and returns its measured provenance", () => {
  const receipt = makeReceipt();
  const verified = validateTatoebaTrainingReceipt(receipt, {
    now: Date.parse("2026-12-11T10:16:00.000Z")
  });
  assert.deepEqual(verified, {
    datasetId: "tatoeba-cc0",
    datasetVersion: "2026-12-11",
    acquiredAt: "2026-12-11T10:15:00.000Z",
    acceptedDocuments: 12,
    sourceSha256: "a".repeat(64),
    sourceBytes: 4096,
    license: "CC0-1.0"
  });
});

test("does not require the historical export row count or hash to remain unchanged", () => {
  const receipt = makeReceipt({
    acceptedDocuments: 27,
    licenses: { "cc0-1.0": 27 },
    sourceBytes: 8192,
    sourceSha256: "b".repeat(64)
  });
  assert.equal(validateTatoebaTrainingReceipt(receipt, {
    now: Date.parse("2026-12-11T10:16:00.000Z")
  }).acceptedDocuments, 27);
});

test("accepts the minimum admitted snapshot date when acquisition itself is recent", () => {
  const receipt = makeReceipt({ datasetVersion: "2026-12-08" });
  assert.equal(validateTatoebaTrainingReceipt(receipt, {
    now: Date.parse("2026-12-11T10:16:00.000Z")
  }).datasetVersion, "2026-12-08");
});

test("rejects old snapshots, missing acquisition time and stale receipts", () => {
  const now = Date.parse("2026-12-11T10:16:00.000Z");
  assert.throws(() => validateTatoebaTrainingReceipt(
    makeReceipt({ datasetVersion: "2026-12-07" }), { now }
  ), /fecha válida admitida/u);
  assert.throws(() => validateTatoebaTrainingReceipt(
    makeReceipt({ acquiredAt: undefined }), { now }
  ), /fecha de adquisición/u);
  assert.throws(() => validateTatoebaTrainingReceipt(
    makeReceipt({ acquiredAt: "2026-11-01T00:00:00.000Z" }), { now }
  ), /ventana de frescura/u);
});

test("rejects future-dated, malformed, or mismatched provenance", () => {
  const now = Date.parse("2026-12-11T10:16:00.000Z");
  assert.throws(() => validateTatoebaTrainingReceipt(
    makeReceipt({ acquiredAt: "2026-12-12T10:15:00.000Z" }), { now }
  ), /futura/u);
  assert.throws(() => validateTatoebaTrainingReceipt(
    makeReceipt({ licenses: { "cc0-1.0": 11 } }), { now }
  ), /no coinciden/u);
  assert.throws(() => validateTatoebaTrainingReceipt(
    makeReceipt({ sourceSha256: "not-a-hash" }), { now }
  ), /SHA-256/u);
  assert.throws(() => validateTatoebaTrainingReceipt(
    makeReceipt({ downloadUrl: "https://downloads.tatoeba.org/exports/sentences.csv" }), { now }
  ), /origen/u);
  assert.throws(() => validateTatoebaTrainingReceipt(
    makeReceipt({ audioIncluded: true }), { now }
  ), /privacidad/u);
});

test("uses a bounded freshness window rather than allowing historical receipts forever", () => {
  assert.equal(DEFAULT_TATOEBA_RECEIPT_MAX_AGE_MS, 14 * 24 * 60 * 60 * 1000);
  const receipt = makeReceipt({ acquiredAt: "2026-12-10T00:00:00.000Z" });
  assert.throws(() => validateTatoebaTrainingReceipt(receipt, {
    now: Date.parse("2026-12-11T00:00:00.000Z"),
    maxAgeMs: 60 * 60 * 1000
  }), /ventana de frescura/u);
});


const preparedRows = () => ["hello world", "bonjour tout le monde"].map((text, index) => {
  const sourceRecordId = String(7001 + index);
  const baseLanguage = index === 0 ? "en" : "fr";
  const datasetVersion = "2026-12-11";
  return {
    schemaVersion: "1.0.0",
    documentId: "tatoeba-cc0-" + datasetVersion + "-" + sourceRecordId,
    datasetId: "tatoeba-cc0",
    datasetVersion,
    textType: "sentence",
    baseLanguage,
    languageTag: baseLanguage,
    languageTagWasExplicit: false,
    sourceRecordId,
    sourceUrl: "https://tatoeba.org/en/sentences/show/" + sourceRecordId,
    license: "cc0-1.0",
    textSha256: createHash("sha256").update(text, "utf8").digest("hex"),
    audioIncluded: false,
    speakerMetadataIncluded: false,
    text
  };
});


const trainingReceipt = {
  datasetId: "tatoeba-cc0",
  datasetVersion: "2026-12-11",
  acceptedDocuments: 2
};
const languageTags = { en: ["en", "en-US"], fr: ["fr", "fr-FR"] };

test("accepts Tatoeba prepared rows with exact sentence ID, URL, locale and text hash provenance", () => {
  assert.equal(validateTatoebaPreparedRecords(preparedRows(), trainingReceipt, languageTags), true);
});

test("rejects Tatoeba sentences whose source URL, ID, or document identity do not reconcile", () => {
  const cases = [
    row => ({ ...row, sourceUrl: "https://example.org/sentences/show/" + row.sourceRecordId }),
    row => ({ ...row, sourceUrl: "https://tatoeba.org/en/sentences/show/9999" }),
    row => ({ ...row, sourceRecordId: "not-numeric" }),
    row => ({ ...row, documentId: "another-corpus-123" }),
    row => ({ ...row, sourceUrl: "http://tatoeba.org/en/sentences/show/" + row.sourceRecordId })
  ];
  for (const mutate of cases) {
    const rows = preparedRows();
    rows[0] = mutate(rows[0]);
    assert.throws(() => validateTatoebaPreparedRecords(rows, trainingReceipt, languageTags),
      /procedencia CC0/u);
  }
});

test("rejects changed sentence text, a false SHA-256, and duplicate sentence IDs", () => {
  const changedText = preparedRows();
  changedText[0] = { ...changedText[0], text: "tampered text" };
  assert.throws(() => validateTatoebaPreparedRecords(changedText, trainingReceipt, languageTags),
    /integridad SHA-256/u);

  const falseHash = preparedRows();
  falseHash[0] = { ...falseHash[0], textSha256: "0".repeat(64) };
  assert.throws(() => validateTatoebaPreparedRecords(falseHash, trainingReceipt, languageTags),
    /integridad SHA-256/u);

  const duplicate = preparedRows();
  duplicate[1] = {
    ...duplicate[0],
    text: duplicate[1].text,
    textSha256: duplicate[1].textSha256
  };
  assert.throws(() => validateTatoebaPreparedRecords(duplicate, trainingReceipt, languageTags),
    /IDs de frase Tatoeba duplicados/u);
});

test("rejects region inference, unapproved locale, and rows outside CC0 text-only scope", () => {
  const wrongLocale = preparedRows();
  wrongLocale[0] = { ...wrongLocale[0], languageTag: "en-US", languageTagWasExplicit: true };
  assert.throws(() => validateTatoebaPreparedRecords(wrongLocale, trainingReceipt, languageTags),
    /procedencia CC0/u);

  const wrongLanguage = preparedRows();
  wrongLanguage[0] = { ...wrongLanguage[0], baseLanguage: "cs", languageTag: "cs" };
  assert.throws(() => validateTatoebaPreparedRecords(wrongLanguage, trainingReceipt, languageTags),
    /procedencia CC0/u);

  const withAudio = preparedRows();
  withAudio[0] = { ...withAudio[0], audioIncluded: true };
  assert.throws(() => validateTatoebaPreparedRecords(withAudio, trainingReceipt, languageTags),
    /procedencia CC0/u);

  assert.throws(() => validateTatoebaPreparedRecords(preparedRows().slice(0, 1), trainingReceipt, languageTags),
    /recibo o catálogo objetivo/u);
});
