import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  validateWikisourceNeuralTrainingRecords,
  WIKISOURCE_TRAINING_DATASET_VERSION
} from "../scripts/wikisource-neural-training-adapter.mjs";

const languages = [
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
];
const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");
const evidence = "https://www.planalto.gov.br/ccivil_03/leis/l9610.htm";
const reviewBasis = "Reviewed the exact underlying public-domain work and the pinned Wikisource transcription edition. The source and author evidence were checked for Brazil; this is assistant-AI evidence review, not human review or legal certification.";
function row(language, index) {
  const text = (language + " verified source text ").repeat(12) + String(index);
  const title = "Pinned Wikisource text " + language + " " + index;
  const sourceUrl = "https://" + language + ".wikisource.org/wiki/Test_" + index;
  return {
    schemaVersion: "1.0.0",
    documentId: "wikimedia-wikisource-test-" + language + "-" + index,
    datasetId: "wikimedia-wikisource",
    datasetVersion: WIKISOURCE_TRAINING_DATASET_VERSION,
    baseLanguage: language,
    languageTag: language,
    languageTagWasExplicit: true,
    sourceLanguageCode: language,
    textType: "document",
    title,
    creator: "Test author",
    sourceUrl,
    license: "cc-by-sa-4.0",
    attributionRequired: true,
    attribution: { creator: "Test author", title, sourceUrl, license: "cc-by-sa-4.0" },
    text,
    textSha256: sha256(text),
    speakerMetadataIncluded: false,
    audioIncluded: false,
    wikisource: {
      pageId: 1000 + index,
      revisionId: 2000 + index,
      sourceEdition: language,
      transcriptionLicense: "cc-by-sa-4.0",
      transcriptionLicenseEvidence: "mediawiki-rest-page-license",
      transcriptionLicenseEvidenceUrl: sourceUrl,
      workLicense: "public-domain",
      workLicenseEvidenceUrl: sourceUrl,
      rightsReview: {
        status: "approved", reviewMethod: "assistant-ai-evidence-review",
        jurisdiction: "Brazil", reviewerReference: "assistant-ai",
        reviewedAt: "2026-12-09", evidenceUrl: evidence,
        evidenceReference: reviewBasis, reviewBasis, confidence: "high"
      },
      reviewedSourcePin: {
        expectedPageId: 1000 + index,
        expectedRevisionId: 2000 + index,
        expectedTranscriptionLicenseId: "cc-by-sa-4.0",
        status: "exact-match"
      }
    }
  };
}
function fixture() {
  const rows = languages.map((language, index) => row(language, index));
  rows.push(row("en", 30), row("es", 31), row("fr", 32), row("de", 33), row("zh", 34));
  const byLanguage = Object.fromEntries(languages.map(language => [language, rows.filter(item => item.baseLanguage === language).length]));
  return {
    rows,
    receipt: {
      datasetId: "wikimedia-wikisource",
      datasetVersion: WIKISOURCE_TRAINING_DATASET_VERSION,
      status: "prepared-external-candidates-not-independent-rights-certification",
      pagesPrepared: 35,
      languageCount: 30,
      byLanguage,
      privacy: {
        sourceTextIncluded: false,
        individualDocumentIdsIncluded: false,
        individualHashesIncluded: false
      }
    },
    catalog: { targets: languages.map(language => ({ baseLanguage: language, languageTag: language })) }
  };
}

test("validates exact Wikisource pins, rights layers and 35 train-only records across 30 languages", () => {
  const { rows, receipt, catalog } = fixture();
  const documents = validateWikisourceNeuralTrainingRecords(rows, receipt, catalog);
  assert.equal(documents.length, 35);
  assert.equal(new Set(documents.map(item => item.language)).size, 30);
  assert.ok(documents.every(item => item.split === "train" && item.sourceId === "wikimedia-wikisource"));
});

test("rejects a Wikisource page whose revision no longer matches its reviewed pin", () => {
  const { rows, receipt, catalog } = fixture();
  rows[0].wikisource.revisionId += 1;
  assert.throws(() => validateWikisourceNeuralTrainingRecords(rows, receipt, catalog), /validation failed/u);
});

test("rejects a non-approved transcription license", () => {
  const { rows, receipt, catalog } = fixture();
  rows[0].license = "cc-by-nc-4.0";
  assert.throws(() => validateWikisourceNeuralTrainingRecords(rows, receipt, catalog), /validation failed/u);
});

test("rejects a mismatched aggregate receipt", () => {
  const { rows, receipt, catalog } = fixture();
  receipt.languageCount = 29;
  assert.throws(() => validateWikisourceNeuralTrainingRecords(rows, receipt, catalog), /receipt/u);
});

test("rejects a regional tag that was not explicitly reviewed for the exact edition", () => {
  const { rows, receipt, catalog } = fixture();
  rows[0].languageTag = "en-GB";
  assert.throws(() => validateWikisourceNeuralTrainingRecords(rows, receipt, catalog), /validation failed/u);
});
