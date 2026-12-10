import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { acquireCoNSSATextGridRecords } from "../../../2/scripts/prepare-textgrid-conssa-training-corpus.mjs";
import { buildNarrativeExternalExamplesFromArea2TextGrid } from "../../scripts/prepare-narrative-neural-textgrid-package.mjs";
import { validateNarrativeNeuralRightsReviewedExternalPackage } from "../../dist/index.js";

const date = "2026-12-07";
const teiXml = '<TEI><teiHeader><fileDesc><titleStmt><title>Private fixture header</title></titleStmt></fileDesc></teiHeader><text><body><p>Fortunata entered the room and remembered the promise made the previous evening.</p><p>Jacinta watched from the doorway and waited for the visitor to speak.</p></body></text></TEI>';
const metadataXml = '<object><generated><textgridUri>textgrid:abcde.0</textgridUri><revision>0</revision></generated></object>';
const hash = value => createHash("sha256").update(value, "utf8").digest("hex");
function review(id) {
  return { status: "approved", reviewerReference: "SYNTHETIC-" + id,
    reviewedAt: date, method: "synthetic-integration-rights-fixture",
    jurisdiction: "Brazil",
    permissions: { download: true, storage: true, processing: true, training: true,
      evaluation: true, commercialUse: true, redistribution: false },
    evidenceUrl: "https://example.org/synthetic/" + id };
}
function sourceManifest() {
  return {
    schemaVersion: "1.0.0", datasetId: "textgrid-conssa", datasetVersion: "synthetic-integration-v1",
    provider: "CoNSSA / TextGrid Repository", jurisdiction: "Brazil",
    retrievedAt: "2026-12-07T12:00:00Z", projectEvidenceUrl: "https://example.org/project",
    records: [{
      sourceRecordId: "synthetic-conssa-record", documentId: "synthetic-textgrid-document",
      canonicalWorkId: "synthetic-canonical-work",
      pid: "hdl:21.11113/0000-0000-0000-0000-0000-0000",
      textgridUri: "textgrid:abcde.0", revision: 0,
      expectedTeiSha256: hash(teiXml), expectedMetadataSha256: hash(metadataXml),
      title: "Synthetic narrative fixture", creator: "Synthetic author",
      baseLanguage: "es", languageTag: "es",
      sourceUrl: "https://example.org/synthetic/object",
      objectUrl: "https://textgridlab.org/1.0/tgcrud/rest/textgrid:abcde.0/data",
      metadataEvidenceUrl: "https://textgridlab.org/1.0/tgcrud/rest/textgrid:abcde.0/metadata",
      textLicenseId: "PDM-1.0", teiLicenseId: "CC-BY-4.0",
      metadataLicenseId: "CC-BY-4.0", workLicenseId: "PUBLIC-DOMAIN",
      workRightsEvidenceUrl: "https://example.org/synthetic/work",
      workRightsReview: review("WORK"), textRightsReview: review("TEXT"),
      teiRightsReview: review("TEI"), metadataRightsReview: review("METADATA"),
      sequenceIndex: 0, sequenceBaseOffset: 0, split: "train"
    }],
    privacyReviews: [{
      canonicalWorkId: "synthetic-canonical-work", status: "approved",
      reviewerReference: "SYNTHETIC-PRIVACY", reviewedAt: date,
      evidenceUrl: "https://example.org/synthetic/privacy",
      method: "synthetic-integration-privacy-fixture"
    }]
  };
}
function fetchFixture(url) {
  const body = url.endsWith("/metadata") ? metadataXml : teiXml;
  return Promise.resolve(new Response(body, {
    status: 200, headers: { "content-type": "text/xml; charset=utf-8" }
  }));
}

test("Area 2 TextGrid acquisition output is accepted by the Area 3 eight-task package builder", async () => {
  const acquired = await acquireCoNSSATextGridRecords(sourceManifest(), { fetchImpl: fetchFixture });
  assert.equal(acquired.records.length, 1);
  const prepared = buildNarrativeExternalExamplesFromArea2TextGrid(
    acquired.records, acquired.sequenceManifest
  );
  const accepted = validateNarrativeNeuralRightsReviewedExternalPackage(prepared.examples);
  assert.equal(accepted.length, prepared.examples.length);
  assert.equal(prepared.report.datasetId, "textgrid-conssa");
  assert.equal(prepared.report.tasks.character > 0, true);
  assert.equal(prepared.report.tasks.coherence > 0, true);
  assert.equal(prepared.report.rawTextInReport, false);
  assert.ok(accepted.every(example => example.provenance.workId === "synthetic-canonical-work"));
  assert.ok(accepted.every(example => example.rightsManifest.rightsLayers.some(layer =>
    layer.layer === "metadata" && layer.licenseId === "CC-BY-4.0")));
});
