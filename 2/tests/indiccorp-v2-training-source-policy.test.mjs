import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  assertArea2ExternalDatasetAllowed,
  assertArea2IndicCorpV2PreparedRecords
} from "../scripts/external-training-source-policy.mjs";
import {
  INDICCORP_V2_COMMIT,
  INDICCORP_V2_LANGUAGES,
  INDICCORP_V2_SOURCE_ID,
  INDICCORP_V2_REPOSITORY
} from "../scripts/prepare-indiccorp-v2-training-corpus.mjs";

test("IndicCorpV2 permits only the pinned CC0 training operation", () => {
  const allowed = assertArea2ExternalDatasetAllowed(INDICCORP_V2_SOURCE_ID, "training", {
    datasetVersion: INDICCORP_V2_COMMIT
  });
  assert.equal(allowed.license, "cc0-1.0");
  assert.equal(allowed.trainingOnly, true);
  assert.equal(allowed.evaluationAllowed, false);
  assert.throws(() => assertArea2ExternalDatasetAllowed(INDICCORP_V2_SOURCE_ID, "evaluation", {
    datasetVersion: INDICCORP_V2_COMMIT
  }), /train-only/u);
  assert.throws(() => assertArea2ExternalDatasetAllowed(INDICCORP_V2_SOURCE_ID, "training", {
    datasetVersion: "main"
  }), /exact immutable subset commit/u);
});

test("IndicCorpV2 prepared records must preserve exact pinned provenance and train-only tags", () => {
  const sampleTexts = {
    bn: "বাংলা ভাষার একটি যাচাইকৃত নমুনা পাঠ্য যেখানে যথেষ্ট অক্ষর রয়েছে। ".repeat(2),
    hi: "हिन्दी भाषा का एक सत्यापित नमूना पाठ जिसमें पर्याप्त अक्षर मौजूद हैं। ".repeat(2),
    ta: "தமிழ் மொழியில் உள்ள சரிபார்க்கப்பட்ட மாதிரி உரையில் போதுமான எழுத்துகள் உள்ளன. ".repeat(2),
    ur: "اردو زبان میں ایک تصدیق شدہ نمونہ عبارت جس میں کافی حروف موجود ہیں۔ ".repeat(2)
  };
  const rows = Object.entries(INDICCORP_V2_LANGUAGES).map(([language, file]) => {
    const text = sampleTexts[language].normalize("NFC").trim();
    const textSha256 = createHash("sha256").update(text, "utf8").digest("hex");
    const sourceRecordId = createHash("sha256").update(
      INDICCORP_V2_SOURCE_ID + "|" + INDICCORP_V2_COMMIT + "|" +
      language + "|12|" + textSha256
    ).digest("hex");
    return {
      datasetId: INDICCORP_V2_SOURCE_ID,
      upstreamDatasetId: "ai4bharat/IndicCorpV2",
      datasetVersion: INDICCORP_V2_COMMIT,
      sourceCommitSha: INDICCORP_V2_COMMIT,
      license: "cc0-1.0",
      sourceId: INDICCORP_V2_SOURCE_ID,
      sourceRecordId,
      documentId: sourceRecordId,
      sourceUrl: "https://github.com/" + INDICCORP_V2_REPOSITORY + "/blob/" + INDICCORP_V2_COMMIT + "/" + file.path,
      sourcePath: file.path,
      sourceBlobSha1: file.blobSha1,
      sourceFileSha256: "a".repeat(64),
      sourceLineNumber: 12,
      textSha256,
      language,
      variant: language,
      split: "train",
      sampleLimit: 8,
      text
    };
  });
  assert.equal(assertArea2IndicCorpV2PreparedRecords(rows, { minDocumentsPerLanguage: 1 }), true);
  assert.throws(() => assertArea2IndicCorpV2PreparedRecords(
    [...rows.slice(0,3), {...rows[3],split:"test"}], {minDocumentsPerLanguage:1}
  ), /train-only schema/u);
  assert.throws(() => assertArea2IndicCorpV2PreparedRecords(
    [...rows.slice(0,3), {...rows[3],variant:"ur-PK"}], {minDocumentsPerLanguage:1}
  ), /train-only schema/u);
  assert.throws(() => assertArea2IndicCorpV2PreparedRecords(
    [...rows, rows[0]], {minDocumentsPerLanguage:1}
  ), /duplicate record/u);
});
