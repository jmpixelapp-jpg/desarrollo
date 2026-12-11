import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_TATOEBA_RECEIPT_MAX_AGE_MS,
  TATOEBA_CC0_EXPORT_URL,
  validateTatoebaTrainingReceipt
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
