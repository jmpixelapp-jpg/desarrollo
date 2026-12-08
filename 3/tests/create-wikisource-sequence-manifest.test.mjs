import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createWikisourceSequenceManifest } from "../scripts/create-wikisource-sequence-manifest.mjs";

function record(index, text = "A historical narrative passage with characters, dialogue, and a sequence of events.") {
  return {
    datasetId: "wikimedia-wikisource",
    datasetVersion: "2026-12-08-wikisource-six-language-seed",
    sourceRecordId: "ws-en-page-" + index + "-revision-" + index,
    documentId: "wikimedia-wikisource-six-language-seed-ws-en-page-" + index,
    baseLanguage: "en",
    sourceUrl: "https://en.wikisource.org/wiki/Example_" + index,
    text,
    textSha256: createHash("sha256").update(text, "utf8").digest("hex"),
    wikisource: {
      rightsReview: {
        status: "approved",
        reviewMethod: "assistant-ai-evidence-review",
        jurisdiction: "United States; Brazil",
        confidence: "high",
        reviewBasis: "The exact historical work, edition, author, jurisdiction, and source evidence were reviewed separately.",
        reviewedAt: "2026-12-08"
      }
    }
  };
}

test("creates a train-only sequence manifest with per-work privacy reviews and no raw text", () => {
  const records = [record(1), record(2)];
  const manifest = createWikisourceSequenceManifest(records, "2026-12-08T12:00:00.000Z");
  assert.equal(manifest.datasetId, "wikimedia-wikisource");
  assert.equal(manifest.datasetVersion, records[0].datasetVersion);
  assert.equal(manifest.records.length, 2);
  assert.ok(manifest.records.every(item => item.split === "train" && item.sequenceIndex === 0));
  assert.equal(manifest.privacyReviews.length, 2);
  assert.ok(manifest.privacyReviews.every(item =>
    item.status === "approved" &&
    item.method === "assistant-ai-privacy-evidence-review" &&
    item.assurance === "assistant-ai-reviewed-not-human-or-legal-certification"
  ));
  assert.equal(manifest.annotationStatus, "project-generated-weak-labels-not-human-gold");
  const serialized = JSON.stringify(manifest);
  assert.equal(serialized.includes(records[0].text), false);
  assert.equal(serialized.includes(records[1].text), false);
});

test("rejects a source record containing a direct email address or phone number", () => {
  assert.throws(() => createWikisourceSequenceManifest([
    record(1, "Historical text with contact person at reader@example.org and additional narrative context."),
    record(2)
  ]), /correo o teléfono directo/u);
  assert.throws(() => createWikisourceSequenceManifest([
    record(1, "Historical text lists telephone +1 212 555 0199 in the source passage."),
    record(2)
  ]), /correo o teléfono directo/u);
});

test("rejects checksum mismatches, duplicate source identities, and mixed releases", () => {
  const checksumMismatch = record(1);
  checksumMismatch.textSha256 = "0".repeat(64);
  assert.throws(() => createWikisourceSequenceManifest([checksumMismatch, record(2)]), /checksum/u);
  const first = record(1);
  const duplicate = record(2);
  duplicate.sourceRecordId = first.sourceRecordId;
  assert.throws(() => createWikisourceSequenceManifest([first, duplicate]), /duplicado/u);
  const mixed = record(3);
  mixed.datasetVersion = "another-release";
  assert.throws(() => createWikisourceSequenceManifest([record(1), mixed]), /más de una versión/u);
});

test("requires multiple works and a high-confidence per-work rights review", () => {
  assert.throws(() => createWikisourceSequenceManifest([record(1)]), /entre 2 y 10.000/u);
  const unreviewed = record(2);
  unreviewed.wikisource.rightsReview.confidence = "medium";
  assert.throws(() => createWikisourceSequenceManifest([record(1), unreviewed]), /revisión de derechos/u);
});
