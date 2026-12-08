import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  acquireCoNSSATextGridRecords,
  extractTextGridTeiText
} from "../scripts/prepare-textgrid-conssa-training-corpus.mjs";

const date = "2026-12-07";
const teiXml = '<?xml version="1.0"?><TEI><teiHeader><fileDesc><titleStmt><title>Header title</title></titleStmt></fileDesc></teiHeader><text><body><p>Fortunata entered the crowded room and remembered the promise made the previous evening.</p><p>Jacinta watched carefully from the doorway.</p></body></text></TEI>';
const metadataXml = '<object><generic><generated><textgridUri>textgrid:abcde.0</textgridUri><revision>0</revision></generated></generic></object>';
const hash = value => createHash("sha256").update(value, "utf8").digest("hex");
function review(id) {
  return { status: "approved", reviewerReference: "DATA148-" + id, reviewedAt: date,
    method: "independent-human-review-v1", jurisdiction: "Brazil",
    permissions: { download: true, storage: true, processing: true, training: true,
      evaluation: true, commercialUse: true, redistribution: false },
    evidenceUrl: "https://example.org/review/" + id };
}
function manifest() {
  return {
    schemaVersion: "1.0.0", datasetId: "textgrid-conssa", datasetVersion: "conssa-v2-pinned",
    provider: "CoNSSA / TextGrid Repository", jurisdiction: "Brazil",
    retrievedAt: "2026-12-07T12:00:00Z", projectEvidenceUrl: "https://example.org/project",
    records: [{
      sourceRecordId: "conssa-record-1", documentId: "textgrid-abcde",
      canonicalWorkId: "galdos-fortunata-jacinta",
      pid: "hdl:21.11113/0000-0000-0000-0000-0000-0000", textgridUri: "textgrid:abcde.0", revision: 0,
      expectedTeiSha256: hash(teiXml), expectedMetadataSha256: hash(metadataXml),
      title: "Fortunata y Jacinta", creator: "Benito Pérez Galdós",
      baseLanguage: "es", languageTag: "es",
      sourceUrl: "https://example.org/conssa-fixture",
      objectUrl: "https://textgridlab.org/1.0/tgcrud/rest/textgrid:abcde.0/data",
      metadataEvidenceUrl: "https://textgridlab.org/1.0/tgcrud/rest/textgrid:abcde.0/metadata",
      textLicenseId: "PDM-1.0", teiLicenseId: "CC-BY-4.0",
      metadataLicenseId: "CC-BY-4.0", workLicenseId: "PUBLIC-DOMAIN",
      workRightsEvidenceUrl: "https://example.org/work-rights",
      workRightsReview: review("WORK"), textRightsReview: review("TEXT"),
      teiRightsReview: review("TEI"),
      metadataRightsReview: review("METADATA"),
      sequenceIndex: 0, sequenceBaseOffset: 0, split: "train"
    }],
    privacyReviews: [{
      canonicalWorkId: "galdos-fortunata-jacinta", status: "approved",
      reviewerReference: "DATA148-PRIVACY", reviewedAt: date,
      evidenceUrl: "https://example.org/privacy", method: "human-per-work-privacy-review-v1"
    }]
  };
}
function mockFetch({ badMetadata = false, badTei = false } = {}) {
  const calls = [];
  const fetchImpl = async url => {
    calls.push(url);
    const metadata = url.endsWith("/metadata");
    const body = metadata ? (badMetadata ? metadataXml + " " : metadataXml) :
      (badTei ? teiXml + " " : teiXml);
    return new Response(body, { status: 200, headers: { "content-type": "text/xml; charset=utf-8" } });
  };
  return { fetchImpl, calls };
}

test("extracts only TEI text content and excludes teiHeader", () => {
  const text = extractTextGridTeiText(teiXml);
  assert.match(text, /Fortunata entered/u);
  assert.match(text, /Jacinta watched/u);
  assert.doesNotMatch(text, /Header title/u);
});

test("acquires only exact pinned, separately reviewed CoNSSA revisions", async () => {
  const mock = mockFetch();
  const result = await acquireCoNSSATextGridRecords(manifest(), { fetchImpl: mock.fetchImpl });
  assert.equal(mock.calls.length, 2);
  assert.ok(mock.calls.every(url => url.startsWith("https://textgridlab.org/1.0/tgcrud/rest/textgrid:abcde.0/")));
  assert.equal(result.records.length, 1);
  assert.equal(result.records[0].datasetId, "textgrid-conssa");
  assert.equal(result.records[0].datasetVersion, "conssa-v2-pinned");
  assert.equal(result.records[0].textgrid.teiSha256, hash(teiXml));
  assert.match(result.records[0].text, /Fortunata entered/u);
  assert.equal(result.sequenceManifest.records[0].canonicalWorkId, "galdos-fortunata-jacinta");
});

test("rejects incomplete per-layer rights review before any download", async () => {
  const data = manifest();
  delete data.records[0].metadataRightsReview;
  const mock = mockFetch();
  await assert.rejects(() => acquireCoNSSATextGridRecords(data, { fetchImpl: mock.fetchImpl }),
    /revisión humana independiente/u);
  assert.equal(mock.calls.length, 0);
});

test("rejects source bytes whose SHA-256 differs from the reviewed pin", async () => {
  const mock = mockFetch({ badTei: true });
  await assert.rejects(() => acquireCoNSSATextGridRecords(manifest(), { fetchImpl: mock.fetchImpl }),
    /checksum SHA-256/u);
});

test("rejects metadata that does not identify the exact TextGrid revision", async () => {
  const data = manifest();
  data.records[0].expectedMetadataSha256 = hash("<object/>");
  const mock = mockFetch();
  await assert.rejects(() => acquireCoNSSATextGridRecords(data, { fetchImpl: mock.fetchImpl }),
    /checksum SHA-256/u);
});

test("rejects canonical-work leakage across train and test partitions", async () => {
  const data = manifest();
  const second = { ...data.records[0], sourceRecordId: "conssa-record-2",
    documentId: "textgrid-abcde-copy", sequenceIndex: 1, split: "test" };
  data.records.push(second);
  const mock = mockFetch();
  await assert.rejects(() => acquireCoNSSATextGridRecords(data, { fetchImpl: mock.fetchImpl }),
    /obra canónica aparece/u);
  assert.equal(mock.calls.length, 0);
});

test("rejects DTD and external entity declarations", () => {
  assert.throws(() => extractTextGridTeiText(
    '<!DOCTYPE TEI [<!ENTITY x SYSTEM "file:///etc/passwd">]><TEI><text><p>blocked</p></text></TEI>'
  ), /DTD\/entidades externas/u);
});

test("rejects object and metadata evidence URLs that do not match the pinned TextGrid revision endpoints", async () => {
  for (const field of ["objectUrl", "metadataEvidenceUrl"]) {
    const data = manifest();
    data.records[0][field] = "https://attacker.example/unrelated";
    const mock = mockFetch();
    await assert.rejects(() => acquireCoNSSATextGridRecords(data, { fetchImpl: mock.fetchImpl }),
      /URI\/revision|pin PID/iu);
    assert.equal(mock.calls.length, 0, field + " mismatch must fail before network access");
  }
});
