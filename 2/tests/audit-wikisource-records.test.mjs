import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { auditCrossSourceOwnedOverlap } from "../scripts/audit-cross-source-owned-overlap.mjs";

const text = "A reviewed public text with enough words to test the licensed Wikisource source record and its provenance.";
const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");

function ownedRecord() {
  return {
    schemaVersion: "1.0.0",
    documentId: "owned-en-001",
    datasetId: "DATA-TEST",
    baseLanguage: "en",
    variantTag: "en",
    text
  };
}
function externalRecord(overrides = {}) {
  const sourceUrl = "https://en.wikisource.org/wiki/Example_work";
  const creator = "Example Author";
  const title = "Example Work";
  return {
    schemaVersion: "1.0.0",
    documentId: "wikimedia-wikisource-2026-12-03-ws-en-73-914",
    datasetId: "wikimedia-wikisource",
    datasetVersion: "2026-12-03",
    baseLanguage: "en",
    languageTag: "en",
    languageTagWasExplicit: true,
    sourceLanguageCode: "en",
    sourceDateModified: "2026-12-02T18:22:00Z",
    textType: "document",
    collection: "wikisource-page-html-extract",
    title,
    creator,
    sourceRecordId: "ws-en-73-914",
    sourceUrl,
    license: "cc-by-sa-4.0",
    attributionRequired: true,
    attribution: { creator, title, sourceUrl, license: "cc-by-sa-4.0" },
    textSha256: sha256(text),
    speakerMetadataIncluded: false,
    audioIncluded: false,
    text,
    wikisource: {
      pageId: 73,
      revisionId: 914,
      revisionTimestamp: "2026-12-02T18:22:00Z",
      canonicalTitle: title,
      contentModel: "wikitext",
      platformLicenseTitle: "CC BY-SA 4.0",
      platformLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      workLicense: "public-domain",
      workLicenseEvidenceUrl: sourceUrl,
      transcriptionLicense: "cc-by-sa-4.0",
      transcriptionLicenseEvidence: "mediawiki-rest-page-license-metadata",
      rightsReview: {
        status: "approved",
        jurisdiction: "United States",
        reviewerReference: "reviewer-001",
        reviewedAt: "2026-12-03",
        evidenceUrl: sourceUrl,
        evidenceReference: "rights-ticket-001"
      },
      extractionMethod: "mediawiki-rest-html-to-plain-text",
      extractorVersion: "0.1.0",
      codePointCount: Array.from(text).length
    },
    ...overrides
  };
}
async function writeJsonl(path, rows) {
  await mkdir(join(path, ".."), { recursive: true });
  await writeFile(path, rows.map(row => JSON.stringify(row)).join("\n") + "\n", "utf8");
}

test("DATA-148 overlap audit admits Wikisource only with exact tag and per-work rights evidence", async t => {
  const root = await mkdtemp(join(tmpdir(), "data148-overlap-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const dataRoot = join(root, "data");
  const privateRoot = join(root, "private-training");
  await writeJsonl(join(dataRoot, "original-written-fixture", "owned.jsonl"), [ownedRecord()]);
  await writeJsonl(join(privateRoot, "wikimedia-wikisource", "2026-12-03", "prepared-training.jsonl"), [externalRecord()]);

  const report = await auditCrossSourceOwnedOverlap({
    dataRoot,
    privateTrainingRoot: privateRoot,
    writeReport: false
  });
  assert.equal(report.status, "needs-manual-review");
  assert.equal(report.inventory.ownedDocumentCount, 1);
  assert.equal(report.inventory.externalRecordCount, 1);
  assert.equal(report.overlap.exactMatchPairs, 1);
  assert.equal(report.policy.externalCorpusMergedIntoOwnedCorpus, false);
  const source = report.byExternalDataset.find(item => item.datasetId === "wikimedia-wikisource");
  assert.equal(source.records, 1);
  assert.equal(source.exactMatchPairs, 1);
  assert.equal(report.privacy.sourceTextsIncluded, false);
  assert.equal(JSON.stringify(report).includes(text), false);
});

test("DATA-152 overlap audit admits regional Wikisource only with exact-tag human variant review", async t => {
  const root = await mkdtemp(join(tmpdir(), "data152-overlap-regional-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const dataRoot = join(root, "data");
  const privateRoot = join(root, "private-training");
  await writeJsonl(join(dataRoot, "original-written-fixture", "owned.jsonl"), [ownedRecord()]);
  const regional = externalRecord();
  regional.documentId = "wikimedia-wikisource-2026-12-03-ws-en-74-915";
  regional.sourceRecordId = "ws-en-74-915";
  regional.languageTag = "en-US";
  regional.wikisource.sourceEdition = "en";
  regional.wikisource.pageId = 74;
  regional.wikisource.revisionId = 915;
  regional.wikisource.variantReview = {
    status: "approved",
    languageTag: "en-US",
    method: "human-native-language-review",
    reviewerReference: "native-reviewer-001",
    reviewedAt: "2026-12-04",
    evidenceUrl: "https://en.wikisource.org/wiki/Example_work",
    evidenceReference: "regional-review-001"
  };
  regional.wikisource.variantReviewAssurance = "operator-attested-not-authenticated";
  await writeJsonl(join(privateRoot, "wikimedia-wikisource", "2026-12-03", "prepared-training.jsonl"), [regional]);
  const report = await auditCrossSourceOwnedOverlap({
    dataRoot, privateTrainingRoot: privateRoot, writeReport: false
  });
  assert.equal(report.inventory.externalRecordCount, 1);
  const source = report.byExternalDataset.find(item => item.datasetId === "wikimedia-wikisource");
  assert.equal(source.records, 1);
  assert.equal(report.policy.externalCorpusMergedIntoOwnedCorpus, false);
});

test("DATA-152 overlap audit rejects a regional tag without its exact-tag variant review", async t => {
  const root = await mkdtemp(join(tmpdir(), "data152-overlap-missing-regional-review-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const dataRoot = join(root, "data");
  const privateRoot = join(root, "private-training");
  await writeJsonl(join(dataRoot, "original-written-fixture", "owned.jsonl"), [ownedRecord()]);
  const regional = externalRecord();
  regional.documentId = "wikimedia-wikisource-2026-12-03-ws-en-74-915";
  regional.sourceRecordId = "ws-en-74-915";
  regional.languageTag = "en-US";
  regional.wikisource.sourceEdition = "en";
  await writeJsonl(join(privateRoot, "wikimedia-wikisource", "2026-12-03", "prepared-training.jsonl"), [regional]);
  await assert.rejects(
    auditCrossSourceOwnedOverlap({ dataRoot, privateTrainingRoot: privateRoot, writeReport: false }),
    /edición exacta, licencia o revisión de derechos\/variante trazables/
  );
});

test("DATA-148 overlap audit rejects missing or unreviewed work rights", async t => {
  const root = await mkdtemp(join(tmpdir(), "data148-rights-audit-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const dataRoot = join(root, "data");
  const privateRoot = join(root, "private-training");
  await writeJsonl(join(dataRoot, "original-written-fixture", "owned.jsonl"), [ownedRecord()]);
  const record = externalRecord();
  record.wikisource.rightsReview.status = "pending";
  await writeJsonl(join(privateRoot, "wikimedia-wikisource", "2026-12-03", "prepared-training.jsonl"), [record]);

  await assert.rejects(
    auditCrossSourceOwnedOverlap({ dataRoot, privateTrainingRoot: privateRoot, writeReport: false }),
    /carece de licencia y revisión de derechos/
  );
});
