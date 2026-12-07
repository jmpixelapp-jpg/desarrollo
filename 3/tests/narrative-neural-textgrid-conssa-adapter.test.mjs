import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { validateNarrativeNeuralRightsReviewedExternalPackage } from "../dist/index.js";
import { buildNarrativeExternalExamplesFromArea2TextGrid } from "../scripts/prepare-narrative-neural-textgrid-package.mjs";

const date = "2026-12-07";
const evidence = "https://example.org/conssa-fixture";
function review(name) {
  return { status: "approved", reviewerReference: "DATA148-" + name,
    reviewedAt: date, method: "independent-human-layer-review-v1", jurisdiction: "Brazil",
    permissions: { download: true, storage: true, processing: true, training: true,
      evaluation: true, commercialUse: true, redistribution: false },
    evidenceUrl: "https://example.org/review/" + name };
}
function record() {
  const text = "Fortunata walked through the crowded room and remembered the promise made the previous evening. Jacinta watched from the doorway.";
  const teiXml = "<TEI><text><body><p>" + text + "</p></body></text></TEI>";
  return {
    datasetId: "textgrid-conssa", datasetVersion: "2.0.0", textType: "document",
    languageTagWasExplicit: true, speakerMetadataIncluded: false, audioIncluded: false,
    baseLanguage: "es", languageTag: "es", title: "Fortunata y Jacinta",
    creator: "Benito Pérez Galdós", sourceRecordId: "tg-record-1", documentId: "textgrid-abcde",
    sourceUrl: evidence, text, textSha256: createHash("sha256").update(text, "utf8").digest("hex"),
    teiXml,
    textgrid: {
      pid: "hdl:21.11113/0000-0000-0000-0000-0000-0000", textgridUri: "textgrid:abcde.0",
      revision: 0, teiSha256: createHash("sha256").update(teiXml, "utf8").digest("hex"), objectUrl: evidence,
      metadataEvidenceUrl: evidence, textLicenseId: "PDM-1.0",
      teiLicenseId: "CC-BY-4.0", metadataLicenseId: "CC-BY-4.0",
      workLicenseId: "PUBLIC-DOMAIN", workRightsEvidenceUrl: evidence,
      workRightsReview: review("WORK"), textRightsReview: review("TEXT"),
      teiRightsReview: review("TEI"),
      metadataRightsReview: review("METADATA")
    }
  };
}
// Fixture content is synthetic and used only to test admission; it is never training data.

function manifest() {
  return {
    schemaVersion: "1.0.0", datasetId: "textgrid-conssa", datasetVersion: "2.0.0",
    provider: "CoNSSA / TextGrid Repository", retrievedAt: "2026-12-07T12:00:00Z",
    jurisdiction: "Brazil", projectEvidenceUrl: "https://example.org/conssa-rights",
    records: [{ sourceRecordId: "tg-record-1", canonicalWorkId: "galdos-fortunata-jacinta",
      sequenceIndex: 0, sequenceBaseOffset: 0, split: "train" }],
    privacyReviews: [{ canonicalWorkId: "galdos-fortunata-jacinta", status: "approved",
      reviewerReference: "DATA148-PRIVACY", reviewedAt: date,
      evidenceUrl: "https://example.org/privacy", method: "human-per-work-privacy-review-v1" }]
  };
}

test("builds a private CoNSSA package with separate PDM text and CC BY TEI/metadata layers", () => {
  const prepared = buildNarrativeExternalExamplesFromArea2TextGrid([record()], manifest());
  assert.ok(prepared.examples.length >= 8);
  assert.equal(prepared.report.datasetId, "textgrid-conssa");
  assert.equal(prepared.report.annotationQuality, "project-generated-weak-cue-labels-not-human-gold");
  assert.equal(prepared.report.rawTextInReport, false);
  const accepted = validateNarrativeNeuralRightsReviewedExternalPackage(prepared.examples);
  assert.equal(accepted.length, prepared.examples.length);
  assert.ok(accepted.every(example => example.provenance.sourceId === "textgrid-conssa"));
  assert.ok(accepted.every(example => example.rightsManifest.rightsLayers.some(layer =>
    layer.layer === "metadata" && layer.licenseId === "CC-BY-4.0")));
});

test("rejects a TextGrid object without a pinned PID, revision or TEI checksum", () => {
  const bad = record();
  bad.textgrid.pid = "unknown";
  assert.throws(() => buildNarrativeExternalExamplesFromArea2TextGrid([bad], manifest()), /PID\/revisión\/huellas/u);
});

test("rejects CoNSSA data without Brazil-specific underlying-work review", () => {
  const bad = record();
  bad.textgrid.workRightsReview.jurisdiction = "Germany";
  assert.throws(() => buildNarrativeExternalExamplesFromArea2TextGrid([bad], manifest()), /revisión humana independiente/u);
});

test("rejects canonical-work leakage across train and test partitions", () => {
  const first = record();
  const second = record();
  second.sourceRecordId = "tg-record-2";
  second.documentId = "textgrid-abcde-copy";
  const data = manifest();
  data.records.push({ sourceRecordId: "tg-record-2", canonicalWorkId: "galdos-fortunata-jacinta",
    sequenceIndex: 1, sequenceBaseOffset: 1000, split: "test" });
  assert.throws(() => buildNarrativeExternalExamplesFromArea2TextGrid([first, second], data), /fuga de obra canónica/u);
});

test("rejects text that does not match the pinned TEI XML content", () => {
  const bad = record();
  bad.text = "A different sentence that is not present in the TEI source document.";
  bad.textSha256 = createHash("sha256").update(bad.text, "utf8").digest("hex");
  assert.throws(() => buildNarrativeExternalExamplesFromArea2TextGrid([bad], manifest()), /registro privado Area2 incompleto/u);
});

test("rejects DTD and external entity declarations in TEI input", () => {
  const bad = record();
  bad.teiXml = '<!DOCTYPE TEI [<!ENTITY x SYSTEM "file:///etc/passwd">]><TEI><text><p>Blocked external entity content.</p></text></TEI>';
  bad.textgrid.teiSha256 = createHash("sha256").update(bad.teiXml, "utf8").digest("hex");
  assert.throws(() => buildNarrativeExternalExamplesFromArea2TextGrid([bad], manifest()), /DTD o entidades externas/u);
});

test("rejects phone-like direct identifiers before creating weak labels", () => {
  const bad = record();
  bad.text = "Fortunata called the office at +55 11 98765-4321 before entering the crowded room.";
  bad.teiXml = "<TEI><text><body><p>" + bad.text + "</p></body></text></TEI>";
  bad.textSha256 = createHash("sha256").update(bad.text, "utf8").digest("hex");
  bad.textgrid.teiSha256 = createHash("sha256").update(bad.teiXml, "utf8").digest("hex");
  assert.throws(() => buildNarrativeExternalExamplesFromArea2TextGrid([bad], manifest()), /correo o teléfono/u);
});
