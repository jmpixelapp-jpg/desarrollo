import test from "node:test";
import assert from "node:assert/strict";
import {
  prepareIndicCorpV2LanguageRecords
} from "../scripts/prepare-indiccorp-v2-training-corpus.mjs";

const SOURCE_BLOB = "a".repeat(40);
const SOURCE_SHA256 = "b".repeat(64);

function bengaliFixture(count = 128) {
  return Array.from({ length: count }, (_, index) =>
    ("বাংলা ভাষার তথ্য গবেষণা শিক্ষা সংস্কৃতি মানুষের জীবন ও সমাজের বিবরণ ".repeat(4) +
      "বিশেষ নমুনা সংখ্যা " + String(index + 1))
  ).join("\n");
}

test("IndicCorp intake deterministically prepares unique Bengali train-only records", () => {
  const content = bengaliFixture();
  const options = {
    language: "bn",
    sourceBlobSha1: SOURCE_BLOB,
    sourceFileSha256: SOURCE_SHA256,
    maxDocumentsPerLanguage: 64,
    expectedNonemptyLines: 128
  };
  const first = prepareIndicCorpV2LanguageRecords(content, options);
  const second = prepareIndicCorpV2LanguageRecords(content, options);

  assert.equal(first.documents.length, 64);
  assert.deepEqual(
    first.documents.map(row => row.sourceRecordId),
    second.documents.map(row => row.sourceRecordId)
  );
  assert.equal(first.report.candidateDocumentsAfterQuality, 128);
  assert.equal(first.report.rejected.duplicateText, 0);
  assert.equal(first.report.split, "train");
  assert.ok(first.documents.every(row =>
    row.language === "bn" &&
    row.variant === "bn" &&
    row.split === "train" &&
    row.license === "cc0-1.0" &&
    row.sourceBlobSha1 === SOURCE_BLOB &&
    row.sourceFileSha256 === SOURCE_SHA256 &&
    /^[a-f0-9]{64}$/u.test(row.textSha256) &&
    row.text.length > 80
  ));
});

test("IndicCorp intake rejects records outside the declared script", () => {
  const latin = Array.from({ length: 128 }, (_, index) =>
    ("This is a Latin script sentence used as an invalid Bengali record ".repeat(3) + index)
  ).join("\n");
  assert.throws(() => prepareIndicCorpV2LanguageRecords(latin, {
    language: "bn",
    sourceBlobSha1: SOURCE_BLOB,
    sourceFileSha256: SOURCE_SHA256,
    maxDocumentsPerLanguage: 64,
    expectedNonemptyLines: 128
  }), /fewer than 128 usable unique documents/u);
});

test("IndicCorp intake rejects duplicate text before subsampling", () => {
  const repeated = Array.from({ length: 128 }, () =>
    "বাংলা ভাষার একই পুনরাবৃত্ত নমুনা তথ্য গবেষণা শিক্ষা সংস্কৃতি মানুষের জীবন সমাজের বিবরণ ".repeat(3)
  ).join("\n");
  assert.throws(() => prepareIndicCorpV2LanguageRecords(repeated, {
    language: "bn",
    sourceBlobSha1: SOURCE_BLOB,
    sourceFileSha256: SOURCE_SHA256,
    maxDocumentsPerLanguage: 64,
    expectedNonemptyLines: 128
  }), /fewer than 128 usable unique documents/u);
});
