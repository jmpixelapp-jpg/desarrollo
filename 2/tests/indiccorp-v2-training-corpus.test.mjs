import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  INDICCORP_V2_COMMIT,
  INDICCORP_V2_LANGUAGES,
  INDICCORP_V2_SOURCE_ID,
  gitBlobSha1,
  prepareIndicCorpV2LanguageRecords
} from "../scripts/prepare-indiccorp-v2-training-corpus.mjs";

const samples = {
  bn: "বাংলা ভাষার একটি সম্পূর্ণ নমুনা বাক্য যা স্বাভাবিক পাঠ্য হিসেবে লেখা হয়েছে এবং এখানে যথেষ্ট অক্ষর রয়েছে। ",
  hi: "हिन्दी भाषा का यह एक पूरा उदाहरण वाक्य है जिसमें पर्याप्त अक्षर और स्वाभाविक पाठ शामिल हैं। ",
  ta: "தமிழ் மொழியில் எழுதப்பட்ட இந்த முழுமையான எடுத்துக்காட்டு வாக்கியத்தில் போதுமான எழுத்துகள் உள்ளன. ",
  ur: "اردو زبان میں لکھا گیا یہ ایک مکمل نمونہ جملہ ہے جس میں کافی حروف اور بامعنی عبارت موجود ہے۔ "
};

function corpusFor(language) {
  return Array.from({ length: 5000 }, (_, index) => samples[language] + "نمونہ-" + index).join("\n") + "\n";
}

function hashesFor(content) {
  const bytes = new TextEncoder().encode(content);
  return {
    sourceBlobSha1: gitBlobSha1(bytes),
    sourceFileSha256: createHash("sha256").update(bytes).digest("hex")
  };
}

test("IndicCorpV2 importer deterministically prepares only four train-only base language corpora", () => {
  for (const language of ["bn", "hi", "ta", "ur"]) {
    const content = corpusFor(language);
    const hashes = hashesFor(content);
    const first = prepareIndicCorpV2LanguageRecords(content, {
      language, ...hashes, maxDocumentsPerLanguage: 128
    });
    const second = prepareIndicCorpV2LanguageRecords(content, {
      language, ...hashes, maxDocumentsPerLanguage: 128
    });
    assert.equal(first.documents.length, 128, language);
    assert.deepEqual(
      first.documents.map(item => item.sourceRecordId),
      second.documents.map(item => item.sourceRecordId),
      language + " deterministic sample"
    );
    assert.ok(first.documents.every(item =>
      item.datasetId === INDICCORP_V2_SOURCE_ID &&
      item.datasetVersion === INDICCORP_V2_COMMIT &&
      item.license === "cc0-1.0" &&
      item.language === language &&
      item.variant === language &&
      item.split === "train" &&
      item.sampleLimit === 8 &&
      item.sourceBlobSha1 === hashes.sourceBlobSha1 &&
      item.sourceFileSha256 === hashes.sourceFileSha256 &&
      item.textSha256 === createHash("sha256").update(item.text, "utf8").digest("hex")
    ), language + " record provenance");
    assert.equal(first.report.sourceNonemptyLines, 5000);
    assert.equal(first.report.preparedDocuments, 128);
    assert.equal(first.report.exactVariantPolicy, "base-language-tag-only-no-regional-inference");
    assert.equal(first.report.rejected.duplicateText, 0);
    assert.equal(first.report.rejected.wrongScript, 0);
  }
});

test("IndicCorpV2 Git blob verification uses the canonical Git object header", () => {
  const bytes = new TextEncoder().encode("hello\n");
  const expected = createHash("sha1")
    .update(Buffer.concat([Buffer.from("blob 6\0"), Buffer.from(bytes)]))
    .digest("hex");
  assert.equal(gitBlobSha1(bytes), expected);
  assert.throws(() => gitBlobSha1("hello"), /UTF-8 bytes/u);
});

test("IndicCorpV2 rejects wrong script, short records, duplicate text and direct contact data", () => {
  const wrongScript = Array.from({ length: 5000 }, (_, index) => "This is English text repeated many times for a wrong language sample " + index).join("\n");
  assert.throws(() => prepareIndicCorpV2LanguageRecords(wrongScript, {
    language: "ta", sourceBlobSha1: "a".repeat(40), sourceFileSha256: "b".repeat(64)
  }), /128 usable unique documents/u);

  const short = Array.from({ length: 5000 }, (_, index) => "தமிழ் " + index).join("\n");
  assert.throws(() => prepareIndicCorpV2LanguageRecords(short, {
    language: "ta", sourceBlobSha1: "a".repeat(40), sourceFileSha256: "b".repeat(64)
  }), /128 usable unique documents/u);

  const duplicate = Array.from({ length: 5000 }, () => samples.ta.repeat(2)).join("\n");
  assert.throws(() => prepareIndicCorpV2LanguageRecords(duplicate, {
    language: "ta", sourceBlobSha1: "a".repeat(40), sourceFileSha256: "b".repeat(64)
  }), /128 usable unique documents/u);

  const contact = Array.from({ length: 5000 }, (_, index) =>
    samples.ta + " contact data@example.org " + index).join("\n");
  assert.throws(() => prepareIndicCorpV2LanguageRecords(contact, {
    language: "ta", sourceBlobSha1: "a".repeat(40), sourceFileSha256: "b".repeat(64)
  }), /128 usable unique documents/u);
});

test("IndicCorpV2 rejects unsupported tags, bad hashes and non-5000-line snapshots", () => {
  const content = corpusFor("ta");
  const hashes = hashesFor(content);
  assert.throws(() => prepareIndicCorpV2LanguageRecords(content, {
    language: "ta-IN", ...hashes
  }), /unsupported Indic language/u);
  assert.throws(() => prepareIndicCorpV2LanguageRecords(content, {
    language: "ta", ...hashes, sourceBlobSha1: "bad"
  }), /pinned Git blob SHA-1/u);
  assert.throws(() => prepareIndicCorpV2LanguageRecords(content.slice(0, 1000), {
    language: "ta", ...hashes
  }), /expected 5000 non-empty source lines/u);
  assert.deepEqual(Object.keys(INDICCORP_V2_LANGUAGES).sort(), ["bn", "hi", "ta", "ur"]);
});


test("IndicCorpV2 can admit the full 4096-document per-language training cap deterministically", () => {
  for (const language of ["bn", "hi", "ta", "ur"]) {
    const content = corpusFor(language);
    const hashes = hashesFor(content);
    const first = prepareIndicCorpV2LanguageRecords(content, {
      language, ...hashes, maxDocumentsPerLanguage: 4096
    });
    const second = prepareIndicCorpV2LanguageRecords(content, {
      language, ...hashes, maxDocumentsPerLanguage: 4096
    });
    assert.equal(first.documents.length, 4096, language);
    assert.deepEqual(
      first.documents.map(item => item.sourceRecordId),
      second.documents.map(item => item.sourceRecordId),
      language + " deterministic 4096-document sample"
    );
    assert.ok(first.documents.every(item =>
      item.license === "cc0-1.0" &&
      item.datasetVersion === INDICCORP_V2_COMMIT &&
      item.variant === language &&
      item.split === "train"
    ), language + " remains pinned CC0 train-only");
  }
});
