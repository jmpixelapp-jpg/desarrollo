import test from "node:test";
import assert from "node:assert/strict";
import {
  assessMultilingualCorpusReadiness,
  TARGET_CORPUS_LANGUAGES
} from "../dist/multilingual-corpus-readiness.js";

// Synthetic control-flow fixtures only. They are never corpus data or acquisition evidence.
const HASH_A = "a".repeat(64);
const HASH_B = "b".repeat(64);

function record(language, index, overrides = {}) {
  const partitions = ["development", "validation", "test"];
  return {
    recordId: language + "-record-" + index,
    sourceDocumentId: language + "-document-" + index,
    sourceOwnerId: language + "-owner-" + (index % 2),
    sourceReference: "fixture-source:" + language + ":" + index,
    language,
    variantTag: language + "-x-fixture",
    scripts: ["Latn"],
    genre: index === 0 ? "fiction" : "journalism",
    partition: partitions[index % 3],
    sourceOrigin: "original",
    sourceAvailable: true,
    sourceSha256: HASH_A,
    sourceByteLength: 1024 + index,
    canonicalTextSha256: HASH_B,
    canonicalTextUtf8ByteLength: 512 + index,
    canonicalTextLengthUtf16: 500 + index,
    rightsStatus: "approved",
    rightsReviewReference: "fixture-rights-review",
    privacyStatus: "approved",
    privacyReviewReference: "fixture-privacy-review",
    goldReviewStatus: "approved",
    goldReviewReference: "fixture-gold-review",
    goldReviewerReferences: ["reviewer-a", "reviewer-b"],
    goldAdjudicated: true,
    sourceDigestStatus: "verified",
    canonicalDigestStatus: "verified",
    extractionStatus: "complete",
    snapshotReference: "fixture-snapshot:" + language + ":" + index,
    ...overrides
  };
}

function completeFixture() {
  return TARGET_CORPUS_LANGUAGES.flatMap(language =>
    [0, 1, 2].map(index => record(language, index))
  );
}

test("defines the exact 30 target languages", () => {
  assert.equal(TARGET_CORPUS_LANGUAGES.length, 30);
  assert.equal(new Set(TARGET_CORPUS_LANGUAGES).size, 30);
});

test("reports candidate readiness only when all structural thresholds are met", () => {
  const report = assessMultilingualCorpusReadiness({ records: completeFixture() });
  assert.equal(report.status, "candidate-ready-30");
  assert.equal(report.candidateReadyLanguageCount, 30);
  assert.equal(report.partialLanguageCount, 0);
  assert.equal(report.blockedLanguageCount, 0);
  for (const language of report.languages) {
    assert.equal(language.status, "candidate-ready", language.language);
    assert.equal(language.acceptedDocumentCount, 3, language.language);
    assert.deepEqual(language.partitions, ["development", "validation", "test"]);
  }
  assert.ok(report.limitations.some(value => /no certificación independiente/u.test(value)));
});

test("does not count translated, unknown, or unapproved source material", () => {
  const records = [
    record("es", 0, { sourceOrigin: "translated" }),
    record("es", 1, { rightsStatus: "pending" }),
    record("es", 2, { privacyStatus: "rejected" })
  ];
  const report = assessMultilingualCorpusReadiness({ records });
  const spanish = report.languages.find(item => item.language === "es");
  assert.equal(spanish.status, "blocked");
  assert.equal(spanish.acceptedDocumentCount, 0);
  assert.equal(spanish.rejectedRecords.length, 3);
});

test("requires two distinct gold reviewers and adjudication", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [record("es", 0, { goldReviewerReferences: ["same", "same"], goldAdjudicated: false })]
  });
  const spanish = report.languages.find(item => item.language === "es");
  assert.ok(spanish.rejectedRecords[0].reasons.includes("two-independent-gold-reviewers-required"));
  assert.ok(spanish.rejectedRecords[0].reasons.includes("gold-review-not-adjudicated"));
});

test("rejects invalid hashes, absent snapshots and unverified extraction digests", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [record("zh", 0, {
      sourceSha256: "not-a-hash",
      canonicalDigestStatus: "not-checked",
      snapshotReference: ""
    })]
  });
  const chinese = report.languages.find(item => item.language === "zh");
  assert.ok(chinese.rejectedRecords[0].reasons.includes("source-sha256-invalid"));
  assert.ok(chinese.rejectedRecords[0].reasons.includes("canonical-digest-not-verified"));
  assert.ok(chinese.rejectedRecords[0].reasons.includes("canonical-snapshot-reference-missing"));
});

test("does not inflate independent-document count with excerpts from one work", () => {
  const records = [
    record("pt", 0, { sourceDocumentId: "same-book", partition: "development" }),
    record("pt", 1, { sourceDocumentId: "same-book", partition: "development" }),
    record("pt", 2, { sourceDocumentId: "same-book", partition: "development" })
  ];
  const report = assessMultilingualCorpusReadiness({ records });
  const portuguese = report.languages.find(item => item.language === "pt");
  assert.equal(portuguese.acceptedDocumentCount, 1);
  assert.ok(portuguese.blockers.includes("requires-at-least-3-independent-original-documents"));
});

test("rejects document leakage between evaluation partitions", () => {
  const records = [
    record("ar", 0, { sourceDocumentId: "same-source-document", partition: "development" }),
    record("ar", 1, { sourceDocumentId: "same-source-document", partition: "test" })
  ];
  const report = assessMultilingualCorpusReadiness({ records });
  const arabic = report.languages.find(item => item.language === "ar");
  assert.ok(arabic.rejectedRecords.some(item => item.reasons.includes("document-leaks-across-partitions")));
});

test("requires source independence and genre diversity", () => {
  const records = [
    record("ja", 0, { sourceOwnerId: "one-owner", genre: "fiction" }),
    record("ja", 1, { sourceOwnerId: "one-owner", genre: "fiction" }),
    record("ja", 2, { sourceOwnerId: "one-owner", genre: "fiction" })
  ];
  const report = assessMultilingualCorpusReadiness({ records });
  const japanese = report.languages.find(item => item.language === "ja");
  assert.ok(japanese.blockers.includes("requires-at-least-2-independent-source-owners"));
  assert.ok(japanese.blockers.includes("requires-at-least-2-genres-or-records"));
});

test("rejects duplicate record IDs and languages outside the fixed scope", () => {
  assert.throws(() => assessMultilingualCorpusReadiness({
    records: [record("es", 0), record("es", 0)]
  }), /recordId duplicado/u);
  assert.throws(() => assessMultilingualCorpusReadiness({
    records: [{ ...record("es", 0), language: "xx" }]
  }), /fuera del objetivo/u);
});

test("returns blocked status for empty evidence without claiming any language acquired", () => {
  const report = assessMultilingualCorpusReadiness({ records: [] });
  assert.equal(report.status, "blocked");
  assert.equal(report.candidateReadyLanguageCount, 0);
  assert.equal(report.languages.length, 30);
  assert.ok(report.languages.every(item => item.status === "blocked"));
});
