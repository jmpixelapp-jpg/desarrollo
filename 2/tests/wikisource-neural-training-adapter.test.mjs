import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { prepareWikisourceNeuralTrainingDocuments } from "../scripts/prepare-wikisource-neural-training-documents.mjs";

function fixture() {
  const text = "日本語の公開領域作品から取得した本文です。".repeat(8);
  const rightsReview = {
    status: "approved", reviewMethod: "assistant-ai-evidence-review",
    jurisdiction: "Brazil", reviewerReference: "assistant-ai", confidence: "high",
    reviewBasis: "Reviewed the exact public-domain work, author dates, Brazilian term and page-specific transcription license with primary evidence.",
    evidenceUrl: "https://www.planalto.gov.br/ccivil_03/leis/l9610.htm",
    evidenceReference: "Evidence review for the exact page and author dates; source edition and applicable term are pinned and recorded.",
    reviewedAt: "2026-12-09"
  };
  const page = {
    baseLanguage: "ja", languageTag: "ja", sourceEdition: "ja", pageTitle: "吾輩は猫である",
    title: "吾輩は猫である", creator: "Natsume Soseki", workLicense: "public-domain",
    workLicenseEvidenceUrl: "https://ja.wikisource.org/wiki/吾輩は猫である",
    expectedPageId: 101, expectedRevisionId: 202,
    expectedTranscriptionLicenseId: "cc-by-sa-4.0", rightsReview
  };
  const manifest = {
    schemaVersion: "1.0.0", datasetId: "wikimedia-wikisource",
    datasetVersion: "2026-12-09-test-seed", reviewPolicy: "assistant-ai-evidence-review",
    reviewAssurance: "assistant-ai-reviewed-not-human-or-legal-certification", pages: [page]
  };
  const sourceUrl = "https://ja.wikisource.org/wiki/吾輩は猫である";
  const sourceRecordId = "ws-ja-101-202";
  const row = {
    schemaVersion: "1.0.0", documentId: "wikimedia-wikisource-" + manifest.datasetVersion + "-" + sourceRecordId,
    datasetId: "wikimedia-wikisource", datasetVersion: manifest.datasetVersion,
    baseLanguage: "ja", languageTag: "ja", languageTagWasExplicit: true,
    title: page.title, creator: page.creator, sourceRecordId, sourceUrl,
    license: "cc-by-sa-4.0", attributionRequired: true,
    attribution: { creator: page.creator, title: page.title, sourceUrl, license: "cc-by-sa-4.0" },
    text, textSha256: createHash("sha256").update(text, "utf8").digest("hex"),
    wikisource: {
      sourceEdition: "ja", pageId: 101, revisionId: 202, canonicalTitle: page.pageTitle,
      contentModel: "wikitext", transcriptionLicense: "cc-by-sa-4.0",
      transcriptionLicenseEvidenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      workLicense: "public-domain", workLicenseEvidenceUrl: page.workLicenseEvidenceUrl,
      rightsReview,
      reviewedSourcePin: {
        expectedPageId: 101, expectedRevisionId: 202,
        expectedTranscriptionLicenseId: "cc-by-sa-4.0", status: "exact-match"
      }
    }
  };
  const report = {
    status: "prepared-external-candidates-not-independent-rights-certification",
    datasetId: manifest.datasetId, datasetVersion: manifest.datasetVersion,
    pagesPrepared: 1, languageCount: 1, targetBaseLanguageCount: 1,
    completeBaseLanguageCoverage: true, missingBaseLanguages: [],
    byLanguage: { ja: 1 }, licenseCounts: { "cc-by-sa-4.0": 1 },
    privacy: {
      sourceTextIncluded: false, individualDocumentIdsIncluded: false,
      individualHashesIncluded: false, directContactDetailsRetained: false
    },
    gates: { data30InventoryEffect: "none" }
  };
  return { manifest, row, report };
}

test("accepts only pinned, rights-reviewed, attributed Wikisource training records", () => {
  const { manifest, row, report } = fixture();
  const result = prepareWikisourceNeuralTrainingDocuments({
    rows: [row], report, manifest, targetVariantsByLanguage: { ja: ["ja"] },
    preparedFileSha256: "a".repeat(64)
  });
  assert.equal(result.documents.length, 1);
  assert.equal(result.documents[0].sourceId, "wikimedia-wikisource");
  assert.equal(result.documents[0].split, "train");
  assert.equal(result.documents[0].sampleLimit, 96);
  assert.equal(result.metadata.pages, 1);
  assert.equal(result.metadata.attributionRequiredDocuments, 1);
  assert.equal(result.metadata.attributions[0].license, "cc-by-sa-4.0");
  assert.equal(result.metadata.sourceTextPublished, false);
});

test("rejects changed text hashes, licenses, pins, missing attribution and non-private reports", () => {
  const base = fixture();
  const changedHash = structuredClone(base.row);
  changedHash.text += "altered";
  assert.throws(() => prepareWikisourceNeuralTrainingDocuments({
    rows: [changedHash], report: base.report, manifest: base.manifest,
    targetVariantsByLanguage: { ja: ["ja"] }
  }), /hash/u);

  const changedLicense = structuredClone(base.row);
  changedLicense.license = "unknown";
  assert.throws(() => prepareWikisourceNeuralTrainingDocuments({
    rows: [changedLicense], report: base.report, manifest: base.manifest,
    targetVariantsByLanguage: { ja: ["ja"] }
  }), /licencia/u);

  const changedPin = structuredClone(base.row);
  changedPin.wikisource.revisionId = 999;
  assert.throws(() => prepareWikisourceNeuralTrainingDocuments({
    rows: [changedPin], report: base.report, manifest: base.manifest,
    targetVariantsByLanguage: { ja: ["ja"] }
  }), /revisión fijada/u);

  const missingAttribution = structuredClone(base.row);
  missingAttribution.attribution = null;
  assert.throws(() => prepareWikisourceNeuralTrainingDocuments({
    rows: [missingAttribution], report: base.report, manifest: base.manifest,
    targetVariantsByLanguage: { ja: ["ja"] }
  }), /atribución/u);

  const leakedReport = structuredClone(base.report);
  leakedReport.privacy.sourceTextIncluded = true;
  assert.throws(() => prepareWikisourceNeuralTrainingDocuments({
    rows: [base.row], report: leakedReport, manifest: base.manifest,
    targetVariantsByLanguage: { ja: ["ja"] }
  }), /privacidad/u);
});
