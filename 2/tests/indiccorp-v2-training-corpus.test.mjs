import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  INDICCORP_V2_COMMIT,
  INDICCORP_V2_TREE_SHA,
  INDICCORP_V2_LANGUAGES,
  INDICCORP_V2_SOURCE_ID,
  gitBlobSha1,
  verifyIndicCorpV2PinnedFileBytes,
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

test("IndicCorpV2 source manifest pins commit, tree, per-file blob SHA-1, SHA-256 and byte size", () => {
  assert.equal(INDICCORP_V2_COMMIT, "cc702752758fc4ee2c62ce0bdd1e7a0acbb8b0eb");
  assert.equal(INDICCORP_V2_TREE_SHA, "ba983aa616ed26c2e59691043ad01b3cdb429e2f");
  assert.deepEqual(
    Object.fromEntries(Object.entries(INDICCORP_V2_LANGUAGES).map(([language, spec]) => [
      language, { path: spec.path, blobSha1: spec.blobSha1, sha256: spec.sha256, sizeBytes: spec.sizeBytes }
    ])),
    {
      bn: {
        path: "data/bn.txt",
        blobSha1: "44453952ab9d852e0b77c58cacc80743e0ca9f0a",
        sha256: "eced413651019efad07c9c81b70a5415de74fef82d64155ad2859456cb889618",
        sizeBytes: 4058137
      },
      hi: {
        path: "data/hi.txt",
        blobSha1: "193ef6527a1e585bb97737669551f7f12be06cee",
        sha256: "021c824ed2354fbb4bf1779019f08f77019075a2acbe9dd699c8a06366a25964",
        sizeBytes: 3728240
      },
      ta: {
        path: "data/ta.txt",
        blobSha1: "add451e20840163999367063fdb89d5ddeca0128",
        sha256: "f1ad86eef9f50bd52747af7495168b38eea5115a639b7d768722b436049af9e1",
        sizeBytes: 4196409
      },
      ur: {
        path: "data/ur.txt",
        blobSha1: "735e700cfd5e6dc9f3bdb98427d2a4ae9ab15273",
        sha256: "19dcdf442f405ed98b23b4db2310f988543ed059269ed026f95a422bb07b2ba2",
        sizeBytes: 3033775
      }
    }
  );
});

test("IndicCorpV2 Git blob verification uses the canonical Git object header", () => {
  const bytes = new TextEncoder().encode("hello\n");
  const expected = createHash("sha1")
    .update(Buffer.concat([Buffer.from("blob 6\0"), Buffer.from(bytes)]))
    .digest("hex");
  assert.equal(gitBlobSha1(bytes), expected);
  assert.throws(() => gitBlobSha1("hello"), /UTF-8 bytes/u);
});

test("IndicCorpV2 pinned byte verifier rejects size, Git blob and SHA-256 mismatches", () => {
  const bytes = new TextEncoder().encode("verified immutable source bytes\n");
  const spec = {
    sizeBytes: bytes.byteLength,
    blobSha1: gitBlobSha1(bytes),
    sha256: createHash("sha256").update(bytes).digest("hex")
  };
  const verified = verifyIndicCorpV2PinnedFileBytes(bytes, spec);
  assert.equal(verified.blobSha1, spec.blobSha1);
  assert.equal(verified.sourceFileSha256, spec.sha256);
  assert.equal(verified.bytes, bytes);

  assert.throws(() => verifyIndicCorpV2PinnedFileBytes(bytes, {
    ...spec, sizeBytes: bytes.byteLength + 1
  }), /size does not match/u);
  assert.throws(() => verifyIndicCorpV2PinnedFileBytes(bytes, {
    ...spec, blobSha1: "a".repeat(40)
  }), /Git blob SHA-1 does not match/u);
  assert.throws(() => verifyIndicCorpV2PinnedFileBytes(bytes, {
    ...spec, sha256: "b".repeat(64)
  }), /SHA-256 does not match/u);
  assert.throws(() => verifyIndicCorpV2PinnedFileBytes(bytes, {
    ...spec, sha256: "invalid"
  }), /SHA-256 is malformed/u);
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
