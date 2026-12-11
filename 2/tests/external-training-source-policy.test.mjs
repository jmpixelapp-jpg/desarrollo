import test from "node:test";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import {
  AREA2_EXTERNAL_DATA_POLICY_ID,
  assertArea2ExternalDatasetAllowed,
  assertArea2CommonVoiceLocaleAttestation,
  assertArea2CommonVoicePreparedRecords,
  assertArea2IndicCorpV2PreparedRecords
} from "../scripts/external-training-source-policy.mjs";
import {
  INDICCORP_V2_COMMIT,
  INDICCORP_V2_LANGUAGES,
  INDICCORP_V2_SOURCE_ID
} from "../scripts/prepare-indiccorp-v2-training-corpus.mjs";

test("DATA-30 admits Common Voice v27 text-only CC0 training under its current source registry", () => {
  const approval = assertArea2ExternalDatasetAllowed("mozilla-common-voice", "training");
  assert.equal(approval.policyId, AREA2_EXTERNAL_DATA_POLICY_ID);
  assert.equal(approval.release, "v27.0");
  assert.equal(approval.license, "CC0-1.0");
});

test("DATA-30 admits Wikisource only through per-work and jurisdiction review", () => {
  const approval = assertArea2ExternalDatasetAllowed("wikimedia-wikisource", "text-import");
  assert.equal(approval.policyId, AREA2_EXTERNAL_DATA_POLICY_ID);
  assert.throws(() => assertArea2ExternalDatasetAllowed("wikimedia-wikisource", "bulk-site-scrape"), /outside its approved per-work scope/u);
});

test("DATA-30 does not reactivate PleIAs full-text acquisition or historical Tatoeba imports", () => {
  assert.throws(() => assertArea2ExternalDatasetAllowed("pleias-common-corpus", "training"), /not currently admitted/u);
  assert.throws(() => assertArea2ExternalDatasetAllowed("tatoeba-cc0", "training"), /not currently admitted/u);
});

test("Common Voice requires an exact official per-locale CC0 v27.0 attestation", () => {
  assert.equal(assertArea2CommonVoiceLocaleAttestation({
    languageTag: "th",
    datasetUrl: "https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5",
    license: "CC0-1.0",
    release: "v27.0"
  }), true);
  assert.throws(() => assertArea2CommonVoiceLocaleAttestation({
    languageTag: "th", datasetUrl: "https://example.org/dataset", license: "CC0-1.0", release: "v27.0"
  }), /official Mozilla Data Collective/u);
  assert.throws(() => assertArea2CommonVoiceLocaleAttestation({
    languageTag: "th", datasetUrl: "https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5",
    license: "CC-BY-4.0", release: "v27.0"
  }), /exact v27.0 locale attestation/u);
});


test("Common Voice training rechecks release, exact source page, text-only fields and SHA-256 at the trainer boundary", () => {
  const text = "A short verified sentence.";
  const record = {
    datasetId: "mozilla-common-voice",
    datasetVersion: "v27.0",
    license: "cc0-1.0",
    textType: "sentence",
    audioIncluded: false,
    speakerMetadataIncluded: false,
    languageTag: "th",
    sourceUrl: "https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5",
    text,
    textSha256: createHash("sha256").update(text, "utf8").digest("hex")
  };
  assert.equal(assertArea2CommonVoicePreparedRecords([record]), true);
  assert.throws(() => assertArea2CommonVoicePreparedRecords([{...record,textSha256:"0".repeat(64)}]), /SHA-256/u);
  assert.throws(() => assertArea2CommonVoicePreparedRecords([{...record,datasetVersion:"v26.0"}]), /schema/u);
  assert.throws(() => assertArea2CommonVoicePreparedRecords([{...record,sourceUrl:"https://example.org/datasets/id"}]), /official dataset page/u);
  assert.throws(() => assertArea2CommonVoicePreparedRecords([{...record,audioIncluded:true}]), /schema/u);
});


test("DATA-30 admits only the pinned IndicCorpV2 5K CC0 train-only subset", () => {
  const approval = assertArea2ExternalDatasetAllowed(
    INDICCORP_V2_SOURCE_ID, "training", { datasetVersion: INDICCORP_V2_COMMIT }
  );
  assert.equal(approval.license, "cc0-1.0");
  assert.equal(approval.release, INDICCORP_V2_COMMIT);
  assert.equal(approval.trainingOnly, true);
  assert.equal(approval.evaluationAllowed, false);
  assert.throws(() => assertArea2ExternalDatasetAllowed(
    INDICCORP_V2_SOURCE_ID, "evaluation", { datasetVersion: INDICCORP_V2_COMMIT }
  ), /train-only/u);
  assert.throws(() => assertArea2ExternalDatasetAllowed(
    INDICCORP_V2_SOURCE_ID, "training", { datasetVersion: "main" }
  ), /exact immutable subset commit/u);
});

test("IndicCorpV2 records are revalidated against exact language, pinned file, CC0 and train-only provenance", () => {
  const records = Object.entries(INDICCORP_V2_LANGUAGES).map(([language, file]) => {
    const text = ({
      bn: "বাংলা ভাষার একটি যাচাইকৃত নমুনা পাঠ্য যেখানে যথেষ্ট অক্ষর রয়েছে। ".repeat(2),
      hi: "हिन्दी भाषा का एक सत्यापित नमूना पाठ जिसमें पर्याप्त अक्षर मौजूद हैं। ".repeat(2),
      ta: "தமிழ் மொழியில் உள்ள சரிபார்க்கப்பட்ட மாதிரி உரையில் போதுமான எழுத்துகள் உள்ளன. ".repeat(2),
      ur: "اردو زبان میں ایک تصدیق شدہ نمونہ عبارت جس میں کافی حروف موجود ہیں۔ ".repeat(2)
    })[language];
    const textSha256 = createHash("sha256").update(text, "utf8").digest("hex");
    const sourceRecordId = createHash("sha256").update(INDICCORP_V2_SOURCE_ID + "|" +
      INDICCORP_V2_COMMIT + "|" + language + "|12|" + textSha256).digest("hex");
    return {
      datasetId: INDICCORP_V2_SOURCE_ID,
      upstreamDatasetId: "ai4bharat/IndicCorpV2",
      datasetVersion: INDICCORP_V2_COMMIT,
      sourceCommitSha: INDICCORP_V2_COMMIT,
      license: "cc0-1.0",
      sourceId: INDICCORP_V2_SOURCE_ID,
      sourceRecordId,
      documentId: sourceRecordId,
      sourceUrl: "https://github.com/rony0000013/indiccorpV2-5k/blob/" + INDICCORP_V2_COMMIT + "/" + file.path,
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
  assert.equal(assertArea2IndicCorpV2PreparedRecords(records, { minDocumentsPerLanguage: 1 }), true);
  assert.throws(() => assertArea2IndicCorpV2PreparedRecords([
    ...records.slice(0, 3), { ...records[3], split: "test" }
  ]), /train-only schema/u);
  assert.throws(() => assertArea2IndicCorpV2PreparedRecords([
    ...records.slice(0, 3), { ...records[3], variant: "ur-PK" }
  ]), /train-only schema/u);
  assert.throws(() => assertArea2IndicCorpV2PreparedRecords([
    ...records, records[0]
  ]), /duplicate record/u);
});
