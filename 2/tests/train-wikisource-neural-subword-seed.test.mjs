import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  validateWikisourceTrainingInputs, trainWikisourceNeuralSubwordSeed
} from "../scripts/train-wikisource-neural-subword-seed.mjs";
import {
  trainMultilingualSubwordTokenizer, encodeMultilingualSubwordText,
  decodeMultilingualSubwordTokens
} from "../scripts/multilingual-subword-tokenizer.mjs";

const languages = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const manifest = {
  schemaVersion: "1.0.0",
  datasetId: "wikimedia-wikisource",
  datasetVersion: "2026-12-09-multilingual-wikisource-35-pages-30-languages-33-works",
  reviewPolicy: "assistant-ai-evidence-review",
  reviewAssurance: "assistant-ai-reviewed-not-human-or-legal-certification",
  pages: languages.map((language, index) => ({
    baseLanguage: language, languageTag: language, sourceEdition: language,
    expectedPageId: index + 1, expectedRevisionId: index + 101,
    expectedTranscriptionLicenseId: "cc-by-sa-4.0"
  }))
};
const records = languages.map((language, index) => {
  const text = ("DATA-30 multilingual public-domain training text " + language + " — ").repeat(12);
  const page = manifest.pages[index];
  return {
    datasetId: "wikimedia-wikisource", datasetVersion: manifest.datasetVersion,
    sourceRecordId: "wikisource-" + language, baseLanguage: language, languageTag: language,
    textType: "document", text, textSha256: createHash("sha256").update(text, "utf8").digest("hex"),
    sourceUrl: "https://" + language + ".wikisource.org/wiki/Test",
    license: "cc-by-sa-4.0", attributionRequired: true,
    wikisource: {
      sourceEdition: language, pageId: page.expectedPageId, revisionId: page.expectedRevisionId,
      workLicense: "public-domain", transcriptionLicense: "cc-by-sa-4.0",
      reviewedSourcePin: {
        expectedPageId: page.expectedPageId, expectedRevisionId: page.expectedRevisionId,
        expectedTranscriptionLicenseId: page.expectedTranscriptionLicenseId, status: "exact-match"
      },
      rightsReview: {
        status: "approved", reviewMethod: "assistant-ai-evidence-review",
        reviewerReference: "assistant-ai", confidence: "high",
        assurance: "assistant-ai-reviewed-not-human-or-legal-certification"
      }
    }
  };
});
const acquisitionReport = {
  status: "prepared-external-candidates-not-independent-rights-certification",
  pagesPrepared: 30, languageCount: 30,
  privacy: { sourceTextIncluded: false, individualDocumentIdsIncluded: false, individualHashesIncluded: false }
};

test("accepts only exact-pinned, hashed, rights-reviewed documents covering 30 base languages", () => {
  const result = validateWikisourceTrainingInputs({ manifest, acquisitionReport, records });
  assert.equal(result.documents.length, 30);
  assert.equal(result.languages.length, 30);
  assert.equal(result.licenseCounts["cc-by-sa-4.0"], 30);
});

test("rejects a changed source hash, revision pin, or missing base language", () => {
  const changedHash = records.map((item, index) => index === 0 ? { ...item, textSha256: "0".repeat(64) } : item);
  assert.throws(() => validateWikisourceTrainingInputs({ manifest, acquisitionReport, records: changedHash }), /SHA-256/u);
  const changedPin = records.map((item, index) => index === 0
    ? { ...item, wikisource: { ...item.wikisource, revisionId: 999 } } : item);
  assert.throws(() => validateWikisourceTrainingInputs({ manifest, acquisitionReport, records: changedPin }), /no coincide exactamente/u);
  assert.throws(() => validateWikisourceTrainingInputs({
    manifest: { ...manifest, pages: manifest.pages.slice(1) },
    acquisitionReport: { ...acquisitionReport, pagesPrepared: 29, languageCount: 29 },
    records: records.slice(1)
  }), /30 idiomas base exactos/u);
});

test("trains the experimental causal subword Transformer without claiming held-out comprehension", () => {
  const result = trainWikisourceNeuralSubwordSeed(
    { manifest, acquisitionReport, records },
    {
      maxVocabulary: 300, maxMergeOperations: 10, maxPerLanguage: 2,
      model: {
        embeddingSize: 4, hiddenSize: 8, contextLength: 2, epochs: 1,
        maxSamples: 120, perDocumentLimit: 4, perLocaleSampleLimit: 4, seed: 19
      }
    }
  );
  assert.match(result.model.architecture, /causal-self-attention/u);
  assert.ok(result.model.training.samples >= 100);
  assert.ok(result.model.training.lossByEpoch.every(Number.isFinite));
  assert.equal(result.report.baseLanguageCount, 30);
  assert.equal(result.report.generationChecks.length, 30);
  assert.equal(result.report.evaluation.heldOutEvaluation, false);
  assert.equal(result.report.comprehensionClaim, false);
  assert.equal(result.report.productionEligible, false);
});


test("tokenizer replaces long sequences without argument-spread stack overflow and remains lossless", () => {
  const text = "ab".repeat(100_000);
  const tokenizer = trainMultilingualSubwordTokenizer(
    [{ text, language: "en", variant: "en" }],
    { maxVocabulary: 300, maxMergeOperations: 1, minPairFrequency: 2 }
  );
  const encoded = encodeMultilingualSubwordText(tokenizer, text, { addSpecialTokens: false });
  assert.equal(decodeMultilingualSubwordTokens(tokenizer, encoded), text);
  assert.equal(tokenizer.merges.length, 1);
});
