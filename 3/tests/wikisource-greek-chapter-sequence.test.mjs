import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createWikisourceSequenceManifest } from "../scripts/create-wikisource-sequence-manifest.mjs";

function reviewedRecord({ title, sourceRecordId, documentId, pageId, revisionId }) {
  const text = "Original test-only chapter placeholder used to validate sequence metadata, not a corpus sample.";
  return {
    datasetId: "wikimedia-wikisource",
    datasetVersion: "greek-sequence-unit-test-v1",
    sourceRecordId,
    documentId,
    title,
    creator: "Αλέξανδρος Παπαδιαμάντης",
    baseLanguage: "el",
    text,
    sourceUrl: "https://el.wikisource.org/wiki/Unit_test_page",
    textSha256: createHash("sha256").update(text, "utf8").digest("hex"),
    license: "CC-BY-SA-4.0",
    wikisource: {
      pageId,
      revisionId,
      workLicense: "public-domain",
      transcriptionLicense: "CC-BY-SA-4.0",
      rightsReview: {
        status: "approved",
        reviewMethod: "assistant-ai-evidence-review",
        jurisdiction: "Brazil",
        confidence: "high",
        reviewBasis: "Unit test fixture verifies metadata validation only; no source text is used as training material.",
        evidenceUrl: "https://el.wikisource.org/wiki/Unit_test_page",
        reviewedAt: "2026-12-11"
      },
      reviewedSourcePin: {
        status: "exact-match",
        expectedPageId: pageId,
        expectedRevisionId: revisionId,
        expectedTranscriptionLicenseId: "CC-BY-SA-4.0"
      }
    }
  };
}

test("groups Greek alphabetic chapter numerals into one ordered work sequence", () => {
  const records = [
    reviewedRecord({
      title: "Η Φόνισσα, Κεφάλαιο Α (1903)",
      sourceRecordId: "greek-chapter-a",
      documentId: "greek-document-a",
      pageId: 101,
      revisionId: 1001
    }),
    reviewedRecord({
      title: "Η Φόνισσα, Κεφάλαιο Β (1903)",
      sourceRecordId: "greek-chapter-b",
      documentId: "greek-document-b",
      pageId: 102,
      revisionId: 1002
    })
  ];

  const manifest = createWikisourceSequenceManifest(records, "2026-12-11");
  assert.equal(manifest.records.length, 2);
  assert.equal(manifest.records[0].workId, manifest.records[1].workId);
  assert.deepEqual(manifest.records.map(record => record.sequenceIndex), [1, 2]);
  assert.deepEqual(manifest.records.map(record => record.sequenceBaseOffset), [1_000_000_000, 2_000_000_000]);
  assert.equal(manifest.privacyReviews.length, 1);
});

test("parses additive Greek chapter numerals such as ΙΑ as eleven", () => {
  const records = [
    reviewedRecord({
      title: "Η Φόνισσα, Κεφάλαιο ΙΑ (1903)",
      sourceRecordId: "greek-chapter-ia",
      documentId: "greek-document-ia",
      pageId: 103,
      revisionId: 1003
    }),
    reviewedRecord({
      title: "Η Φόνισσα, Κεφάλαιο ΙΒ (1903)",
      sourceRecordId: "greek-chapter-ib",
      documentId: "greek-document-ib",
      pageId: 104,
      revisionId: 1004
    })
  ];

  const manifest = createWikisourceSequenceManifest(records, "2026-12-11");
  assert.deepEqual(manifest.records.map(record => record.sequenceIndex), [11, 12]);
  assert.equal(manifest.records[0].workId, manifest.records[1].workId);
});

test("normalizes Greek stigma and other archaic numeral glyphs", () => {
  const records = [
    reviewedRecord({
      title: "Η Φόνισσα, Κεφάλαιο ϛ (1903)",
      sourceRecordId: "greek-chapter-stigma",
      documentId: "greek-document-stigma",
      pageId: 105,
      revisionId: 1005
    }),
    reviewedRecord({
      title: "Η Φόνισσα, Κεφάλαιο ζ (1903)",
      sourceRecordId: "greek-chapter-zeta",
      documentId: "greek-document-zeta",
      pageId: 106,
      revisionId: 1006
    })
  ];

  const manifest = createWikisourceSequenceManifest(records, "2026-12-11");
  assert.deepEqual(manifest.records.map(record => record.sequenceIndex), [6, 7]);
  assert.equal(manifest.records[0].workId, manifest.records[1].workId);
});
