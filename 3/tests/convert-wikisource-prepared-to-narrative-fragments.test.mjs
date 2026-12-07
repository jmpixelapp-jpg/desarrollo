import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { convertWikisourcePreparedRecords } from "../scripts/convert-wikisource-prepared-to-narrative-fragments.mjs";

const permissions = { download: true, storage: true, processing: true, training: true,
  evaluation: true, commercialUse: true, redistribution: false };

function preparedRows() {
  const rows = [];
  const splits = [
    ["train", 8],
    ["calibration", 2],
    ["test", 2]
  ];
  for (const [split, workCount] of splits) {
    for (let workIndex = 0; workIndex < workCount; workIndex += 1) {
      const workId = split + "-work-" + workIndex;
      const title = "Original narrative " + workId;
      for (let sequenceIndex = 0; sequenceIndex < 2; sequenceIndex += 1) {
        const pageId = rows.length + 100;
        const revisionId = rows.length + 900;
        const sourceUrl = "https://pt.wikisource.org/wiki/" + encodeURIComponent(title.replaceAll(" ", "_")) +
          "/Chapter_" + sequenceIndex;
        const workEvidence = "https://example.org/rights/work/" + workId;
        const transcriptionEvidence = "https://creativecommons.org/licenses/by-sa/4.0/";
        const workReview = {
          status: "approved", reviewerReference: "work-reviewer-" + workId,
          reviewedAt: "2026-12-05", method: "human-rights-review",
          jurisdiction: "Brazil", evidenceUrl: workEvidence
        };
        const transcriptionReview = {
          status: "approved", reviewerReference: "transcription-reviewer-" + workId,
          reviewedAt: "2026-12-05", method: "human-transcription-rights-review",
          jurisdiction: "Brazil", evidenceUrl: transcriptionEvidence
        };
        const layer = (name, licenseId, evidenceUrl, rightsReview, attributionRequired = false) => ({
          layer: name, licenseId, evidenceUrl, rightsReview, permissions, attributionRequired,
          ...(attributionRequired ? { attributionText: "Author, title, source URL, CC BY-SA 4.0" } : {})
        });
        const text = "This original chapter contains characters, events, dialogue, temporal references and causal relations. ".repeat(8) +
          "Chapter " + sequenceIndex + " of " + title + ".";
        const textSha256 = createHash("sha256").update(text, "utf8").digest("hex");
        const retrievedAt = "2026-12-07T08:00:00.000Z";
        const rightsManifest = {
          provider: "Wikimedia Wikisource", title, authorOrRightsholder: "Author " + workId,
          sourceUrl, release: "2026-12-07", retrievedAt, checksumSha256: textSha256,
          textLicenseId: "public-domain", annotationLicenseId: "project-owned-internal",
          jurisdiction: "Brazil", permissions,
          privacyReview: {
            status: "approved", reviewerReference: "privacy-review-" + workId,
            reviewedAt: "2026-12-05", evidenceUrl: "https://example.org/privacy/" + workId,
            method: "human-privacy-review"
          },
          retention: "Retain the private source package for 90 days, then delete.",
          accessControl: "Encrypted private runner; restricted project operators only.",
          attributionRequired: true,
          attributionText: "Author, title, source URL, CC BY-SA 4.0",
          rightsLayers: [
            layer("text", "public-domain", workEvidence, workReview),
            layer("underlying-work", "public-domain", workEvidence, workReview),
            layer("transcription", "cc-by-sa-4.0", transcriptionEvidence, transcriptionReview, true)
          ]
        };
        rows.push({
          schemaVersion: "1.0.0",
          documentId: "wikimedia-wikisource-2026-12-07-" + workId + "-" + sequenceIndex,
          datasetId: "wikimedia-wikisource",
          datasetVersion: "2026-12-07",
          baseLanguage: "pt",
          languageTag: "pt",
          title,
          creator: "Author " + workId,
          sourceUrl,
          text,
          textSha256,
          wikisource: {
            pageId, revisionId, retrievedAt,
            workLicense: "public-domain",
            workLicenseEvidenceUrl: "https://example.org/rights/work-license/" + workId,
            transcriptionLicense: "cc-by-sa-4.0",
            rightsReview: workReview,
            reviewedSourcePin: {
              expectedPageId: pageId, expectedRevisionId: revisionId,
              expectedTranscriptionLicenseId: "cc-by-sa-4.0", status: "exact-match"
            },
            narrativeTraining: {
              workId, split, sequenceIndex, genre: "literary-fiction", rightsManifest
            }
          }
        });
      }
    }
  }
  return rows;
}

test("convierte DATA-148 en 24 fragmentos con derechos por capa y partición 8/2/2 por obra", () => {
  const result = convertWikisourcePreparedRecords(preparedRows());
  assert.equal(result.fragments.length, 24);
  assert.equal(result.report.workCount, 12);
  assert.deepEqual(result.report.worksBySplit, { train: 8, calibration: 2, test: 2 });
  assert.equal(result.report.weakLabelsGenerated, false);
  assert.equal(result.report.goldLabelsGenerated, false);
  const fragment = result.fragments[0];
  assert.equal(fragment.provenance.origin, "external-corpus");
  assert.equal(fragment.provenance.sourceId, "wikimedia-wikisource");
  assert.equal(fragment.provenance.purpose, "training");
  assert.equal(fragment.continuity.sequenceIndex, 0);
  assert.equal(fragment.rightsManifest.checksumSha256, fragment.provenance.rightsEvidenceUrl ? fragment.rightsManifest.checksumSha256 : "");
  assert.equal(fragment.rightsManifest.rightsLayers.some(layer => layer.layer === "annotation"), false);
});

test("rechaza una obra dividida entre train, calibration y test", () => {
  const rows = preparedRows();
  rows[1].wikisource.narrativeTraining.split = "test";
  assert.throws(() => convertWikisourcePreparedRecords(rows), /particiones distintas/u);
});

test("rechaza una capa NC/ND aunque declare permisos comerciales afirmativos", () => {
  const rows = preparedRows();
  rows[0].wikisource.narrativeTraining.rightsManifest.rightsLayers[2].licenseId = "CC-BY-NC-SA-4.0";
  assert.throws(() => convertWikisourcePreparedRecords(rows), /NC|ND/u);
});

test("rechaza dominio público no verificado en Brasil", () => {
  const rows = preparedRows();
  const source = rows[0].wikisource;
  source.rightsReview.jurisdiction = "United States";
  source.narrativeTraining.rightsManifest.jurisdiction = "United States";
  for (const layer of source.narrativeTraining.rightsManifest.rightsLayers) {
    layer.rightsReview.jurisdiction = "United States";
  }
  assert.throws(() => convertWikisourcePreparedRecords(rows), /Brasil/u);
});
