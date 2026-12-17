import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  buildWikisourceNeuralTrainingPackage,
  resolveWikisourcePreparedInput,
  validateNativeWikisourceTrainingInput,
  COMPREHENSION30_WIKISOURCE_AREA3_BRIDGE_ENABLED
} from "../scripts/build-wikisource-neural-training-package.mjs";
import { validateRightsReview } from "../scripts/prepare-wikisource-training-corpus.mjs";

const bridgeBlocked=/transferencia de texto externo de DATA-30 a COMPRENSIÓN-30 está deshabilitada/u;
const hash = value => createHash("sha256").update(value, "utf8").digest("hex");
const text = "A sufficiently long public-domain transcription for native DATA-30 intake. ".repeat(4);
const spec = {
  baseLanguage: "en", languageTag: "en", sourceEdition: "en", pageTitle: "Example_Work",
  workLicense: "public-domain", workLicenseEvidenceUrl: "https://example.org/rights",
  expectedPageId: 17, expectedRevisionId: 29, expectedTranscriptionLicenseId: "cc-by-sa-4.0",
  rightsReview: {
    status: "approved", reviewMethod: "assistant-ai-evidence-review", jurisdiction: "Brazil",
    reviewerReference: "assistant-ai", reviewedAt: "2026-12-08",
    evidenceUrl: "https://example.org/evidence",
    evidenceReference: "Exact work and transcription evidence. ".repeat(4),
    confidence: "high", reviewBasis: "Reviewed basis. ".repeat(12)
  }
};
const manifest = {
  schemaVersion: "1.0.0", datasetId: "wikimedia-wikisource", datasetVersion: "test-snapshot-2026",
  reviewPolicy: "assistant-ai-evidence-review",
  reviewAssurance: "assistant-ai-reviewed-not-human-or-legal-certification",
  pages: [spec]
};
const row = {
  schemaVersion: "1.0.0", documentId: "ws-en-17-29",
  datasetId: "wikimedia-wikisource", datasetVersion: manifest.datasetVersion,
  baseLanguage: "en", languageTag: "en", languageTagWasExplicit: true,
  textType: "document", sourceUrl: "https://en.wikisource.org/wiki/Example_Work",
  license: "cc-by-sa-4.0", text, textSha256: hash(text),
  speakerMetadataIncluded: false, audioIncluded: false,
  wikisource: {
    pageId: 17, revisionId: 29, canonicalTitle: "Example Work", sourceEdition: "en",
    workLicense: "public-domain", workLicenseEvidenceUrl: spec.workLicenseEvidenceUrl,
    transcriptionLicense: "cc-by-sa-4.0",
    transcriptionLicenseEvidenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    rightsReview: validateRightsReview(spec.rightsReview, 1),
    reviewedSourcePin: {
      expectedPageId: 17, expectedRevisionId: 29,
      expectedTranscriptionLicenseId: "cc-by-sa-4.0", status: "exact-match"
    }
  }
};

test("the legacy Area 3 bridge remains disabled", async () => {
  assert.equal(COMPREHENSION30_WIKISOURCE_AREA3_BRIDGE_ENABLED, false);
  assert.throws(() => buildWikisourceNeuralTrainingPackage([row]), bridgeBlocked);
  await assert.rejects(() => resolveWikisourcePreparedInput("/must-not-read.jsonl"), bridgeBlocked);
});

test("the native staging path validates and retains DATA-30 records without an Area 3 conversion", () => {
  const result = validateNativeWikisourceTrainingInput([row], manifest);
  assert.equal(result.records[0], row);
  assert.equal(result.metadata.datasetId, "wikimedia-wikisource");
  assert.equal(result.metadata.admittedDocuments, 1);
  assert.equal(result.admittedDocuments, 1);
  assert.equal(result.metadata.split, "train-only");
});

test("the native staging path rejects a tampered record before writing it", () => {
  const tampered = { ...row, textSha256: "0".repeat(64) };
  assert.throws(() => validateNativeWikisourceTrainingInput([tampered], manifest), /SHA-256/u);
});
