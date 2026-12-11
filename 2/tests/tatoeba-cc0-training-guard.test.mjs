import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  TATOEBA_CC0_EXPORT_URL,
  TATOEBA_MAX_RECEIPT_AGE_MS,
  validateTatoebaCc0TrainingReceipt
} from "../scripts/tatoeba-cc0-training-guard.mjs";

const sha256 = value => createHash("sha256").update(value).digest("hex");

function fixture({ now = Date.parse("2026-12-11T12:00:00.000Z") } = {}) {
  const datasetVersion = new Date(now).toISOString().slice(0, 10);
  const rawBytes = Buffer.from("1001\teng\tA fresh CC0 sentence.\t2026-12-11\n", "utf8");
  const text = "A fresh CC0 sentence.";
  const row = {
    schemaVersion: "1.0.0",
    documentId: "tatoeba-cc0-" + datasetVersion + "-1001",
    datasetId: "tatoeba-cc0",
    datasetVersion,
    baseLanguage: "en",
    languageTag: "en",
    languageTagWasExplicit: false,
    sourceLanguageCode: "eng",
    sourceDateModified: "2026-12-11",
    textType: "sentence",
    collection: "cc0-original-sentence",
    sourceRecordId: "1001",
    sourceUrl: "https://tatoeba.org/en/sentences/show/1001",
    license: "cc0-1.0",
    attributionRequired: false,
    attribution: null,
    textSha256: sha256(text),
    speakerMetadataIncluded: false,
    audioIncluded: false,
    text
  };
  const receipt = {
    datasetId: "tatoeba-cc0",
    datasetVersion,
    datasetUrl: TATOEBA_CC0_EXPORT_URL,
    downloadUrl: TATOEBA_CC0_EXPORT_URL,
    finalDownloadHost: "downloads.tatoeba.org",
    licenses: { "cc0-1.0": 1 },
    acceptedDocuments: 1,
    languageCount: 1,
    sourceBytes: rawBytes.byteLength,
    sourceSha256: sha256(rawBytes),
    retrievedAt: new Date(now).toISOString(),
    sourceTextIncludedInReport: false,
    audioIncluded: false,
    speakerIdentifiersIncluded: false,
    demographicMetadataIncluded: false
  };
  return {
    receipt, rawBytes, rows: [row],
    targetVariantTagsByLanguage: { en: ["en"] },
    catalog: { targets: [{ baseLanguage: "en", languageTag: "en" }], packages: new Map([["en", {}]]) },
    now
  };
}

test("fresh Tatoeba CC0 receipt admits exact base-language sentences with pinned raw bytes", () => {
  const input = fixture();
  const result = validateTatoebaCc0TrainingReceipt(input);
  assert.equal(result.datasetId, "tatoeba-cc0");
  assert.equal(result.acceptedDocuments, 1);
  assert.equal(result.languageCount, 1);
  assert.equal(result.license, "CC0-1.0");
  assert.equal(result.trainingOnly, true);
  assert.equal(result.regionalVariantInference, false);
});

test("Tatoeba training rejects an altered raw export or byte count", () => {
  const input = fixture();
  input.rawBytes = Buffer.from(input.rawBytes.toString("utf8") + "1002\teng\tAnother row.\t2026-12-11\n");
  assert.throws(() => validateTatoebaCc0TrainingReceipt(input), /byte count or SHA-256/u);
  const second = fixture();
  second.receipt.sourceBytes += 1;
  assert.throws(() => validateTatoebaCc0TrainingReceipt(second), /byte count or SHA-256/u);
});

test("Tatoeba training rejects stale or future retrieval receipts", () => {
  const stale = fixture();
  stale.now += TATOEBA_MAX_RECEIPT_AGE_MS + 1;
  assert.throws(() => validateTatoebaCc0TrainingReceipt(stale), /older than the permitted freshness window/u);
  const future = fixture();
  future.receipt.retrievedAt = new Date(future.now + 1).toISOString();
  assert.throws(() => validateTatoebaCc0TrainingReceipt(future), /future-dated/u);
});

test("Tatoeba training rejects rows with altered text hashes, IDs, or source URLs", () => {
  const badHash = fixture();
  badHash.rows[0].textSha256 = "0".repeat(64);
  assert.throws(() => validateTatoebaCc0TrainingReceipt(badHash), /text-integrity requirements/u);

  const badId = fixture();
  badId.rows[0].sourceRecordId = "1002";
  assert.throws(() => validateTatoebaCc0TrainingReceipt(badId), /source identity or URL/u);

  const badUrl = fixture();
  badUrl.rows[0].sourceUrl = "https://example.org/sentence/1001";
  assert.throws(() => validateTatoebaCc0TrainingReceipt(badUrl), /source identity or URL/u);
});

test("Tatoeba prepared text must be identical to the pinned original export row", () => {
  const forged = fixture();
  forged.rows[0].text = "A plausible but altered sentence.";
  forged.rows[0].textSha256 = sha256(forged.rows[0].text);
  assert.throws(() => validateTatoebaCc0TrainingReceipt(forged), /does not reproduce its exact source sentence/u);
});

test("Tatoeba training never promotes a base-language label into a regional variant", () => {
  const input = fixture();
  input.rows[0].languageTag = "en-US";
  input.targetVariantTagsByLanguage.en = ["en", "en-US"];
  assert.throws(() => validateTatoebaCc0TrainingReceipt(input), /language, privacy or text-integrity requirements/u);
});

test("Tatoeba training rejects privacy leakage, likely direct identifiers and non-CC0 rows", () => {
  const email = fixture();
  email.rows[0].text = "Contact person@example.org for information.";
  email.rows[0].textSha256 = sha256(email.rows[0].text);
  assert.throws(() => validateTatoebaCc0TrainingReceipt(email), /language, privacy or text-integrity requirements/u);

  const demographics = fixture();
  demographics.rows[0].speakerMetadataIncluded = true;
  assert.throws(() => validateTatoebaCc0TrainingReceipt(demographics), /language, privacy or text-integrity requirements/u);

  const license = fixture();
  license.rows[0].license = "cc-by-4.0";
  assert.throws(() => validateTatoebaCc0TrainingReceipt(license), /language, privacy or text-integrity requirements/u);
});

test("Tatoeba training rejects duplicate identifiers and duplicate text within a language", () => {
  const duplicateId = fixture();
  duplicateId.rows.push({ ...duplicateId.rows[0] });
  duplicateId.receipt.acceptedDocuments = 2;
  duplicateId.receipt.licenses["cc0-1.0"] = 2;
  assert.throws(() => validateTatoebaCc0TrainingReceipt(duplicateId), /duplicate prepared document ID/u);

  const duplicateText = fixture();
  duplicateText.rows.push({
    ...duplicateText.rows[0],
    documentId: "tatoeba-cc0-" + duplicateText.receipt.datasetVersion + "-1002",
    sourceRecordId: "1002",
    sourceUrl: "https://tatoeba.org/en/sentences/show/1002"
  });
  duplicateText.rawBytes = Buffer.from(
    "1001\teng\tA fresh CC0 sentence.\t2026-12-11\\n" +
    "1002\teng\tA fresh CC0 sentence.\t2026-12-11\\n", "utf8"
  );
  duplicateText.receipt.sourceBytes = duplicateText.rawBytes.byteLength;
  duplicateText.receipt.sourceSha256 = sha256(duplicateText.rawBytes);
  duplicateText.receipt.acceptedDocuments = 2;
  duplicateText.receipt.licenses["cc0-1.0"] = 2;
  assert.throws(() => validateTatoebaCc0TrainingReceipt(duplicateText), /duplicate language\/text content/u);
});
