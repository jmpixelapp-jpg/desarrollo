import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  validateWikisourceNeuralTrainingRows,
  createWikisourceNeuralTrainingSegments
} from "../scripts/wikisource-neural-training-receipt.mjs";

const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");
const version = "2026-12-09-multilingual-wikisource-35-pages-30-languages-33-works";
const targetLanguages = { en: ["en", "en-US"], ta: ["ta"], zh: ["zh"] };
const aiRights = page => ({
  status: "approved",
  jurisdiction: "Brazil",
  reviewMethod: "assistant-ai-evidence-review",
  reviewerReference: "assistant-ai",
  reviewedAt: "2026-12-09",
  evidenceUrl: "https://en.wikisource.org/wiki/" + page,
  evidenceReference: "Pinned public-domain evidence and edition review for " + page,
  reviewBasis: "The work publication and edition history were checked against the cited source. The jurisdictional term and publication date support public-domain treatment; the transcription revision and its explicit license were checked separately. Any uncertainty is quarantined.",
  confidence: "high",
  assurance: "assistant-ai-reviewed-not-human-or-legal-certification"
});

function makeWork({ tag = "en", id = 100, text = "An open historical work with a verified public-domain publication and a separately reviewed transcription. " .repeat(3) } = {}) {
  const title = "Test_work_" + id;
  const sourceRecordId = "ws-en-" + id + "-" + (id + 100);
  const sourceUrl = "https://en.wikisource.org/wiki/" + title;
  const baseLanguage = "en";
  const variantReview = tag === baseLanguage ? null : {
    status: "approved",
    languageTag: tag,
    method: "assistant-ai-locale-evidence-review",
    reviewerReference: "assistant-ai",
    reviewedAt: "2026-12-09",
    evidenceUrl: sourceUrl,
    evidenceReference: "Exact edition and locale evidence for " + title,
    reviewBasis: "The exact source edition and page use the requested regional tag. The reviewed source text and regional metadata support this locale designation without relying on an inferred country or dialect.",
    confidence: "high",
    assurance: "assistant-ai-locale-reviewed-not-human-native-speaker-certification"
  };
  const row = {
    schemaVersion: "1.0.0",
    documentId: "wikimedia-wikisource-" + version + "-" + sourceRecordId,
    datasetId: "wikimedia-wikisource",
    datasetVersion: version,
    baseLanguage,
    languageTag: tag,
    languageTagWasExplicit: true,
    sourceLanguageCode: baseLanguage,
    sourceDateModified: "2026-12-09T10:00:00Z",
    textType: "document",
    collection: "wikisource-page-html-extract",
    title,
    creator: "Example Author",
    sourceRecordId,
    sourceUrl,
    license: "cc0-1.0",
    attributionRequired: false,
    attribution: null,
    textSha256: sha256(text),
    contactRedactions: { emailMatches: 0, phoneLikeMatches: 0, totalMatches: 0 },
    speakerMetadataIncluded: false,
    audioIncluded: false,
    text,
    wikisource: {
      pageId: id,
      revisionId: id + 100,
      revisionTimestamp: "2026-12-09T10:00:00Z",
      canonicalTitle: title,
      contentModel: "wikitext",
      platformLicenseTitle: "CC0 1.0",
      platformLicenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
      siteDefaultTranscriptionLicenseId: "cc0-1.0",
      transcriptionLicenseEvidenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
      workLicense: "public-domain",
      workLicenseEvidenceUrl: sourceUrl,
      transcriptionLicense: "cc0-1.0",
      transcriptionLicenseEvidence: "mediawiki-rest-page-license-metadata",
      rightsReview: aiRights(title),
      reviewedSourcePin: {
        expectedPageId: id,
        expectedRevisionId: id + 100,
        expectedTranscriptionLicenseId: "cc0-1.0",
        declaredTranscriptionLicenseId: null,
        status: "exact-match"
      },
      sourceEdition: "en",
      variantReview,
      variantReviewAssurance: tag === baseLanguage
        ? "not-applicable-base-tag"
        : "assistant-ai-locale-reviewed-not-human-native-speaker-certification",
      extractionMethod: "mediawiki-rest-html-to-plain-text",
      extractorVersion: "0.2.0",
      codePointCount: Array.from(text).length
    }
  };
  return row;
}

function makeReport(rows) {
  const byLanguage = { en: 0, ta: 0, zh: 0 };
  const byTargetTag = { en: 0, "en-US": 0, ta: 0, zh: 0 };
  const licenseCounts = {};
  for (const row of rows) {
    byLanguage[row.baseLanguage] += 1;
    byTargetTag[row.languageTag] += 1;
    licenseCounts[row.license] = (licenseCounts[row.license] ?? 0) + 1;
  }
  return {
    status: "prepared-external-candidates-not-independent-rights-certification",
    datasetId: "wikimedia-wikisource",
    datasetVersion: version,
    pagesPrepared: rows.length,
    languageCount: Object.values(byLanguage).filter(count => count > 0).length,
    targetBaseLanguageCount: 3,
    byLanguage,
    byTargetTag,
    licenseCounts,
    regionalVariantCoverage: { targetTagCount: 4 },
    privacy: {
      sourceTextIncluded: false,
      individualDocumentIdsIncluded: false,
      individualHashesIncluded: false
    },
    gates: { data30InventoryEffect: "none", comprehension30Enabled: false }
  };
}

test("DATA-30 admits exact pinned Wikisource works only after separate rights and transcription checks", () => {
  const rows = [makeWork({ id: 101 }), makeWork({ tag: "en-US", id: 102, text: "A distinct regional edition with its own reviewed wording and preserved public-domain and transcription provenance. ".repeat(3) })];
  const report = makeReport(rows);
  const result = validateWikisourceNeuralTrainingRows(rows, report, targetLanguages);
  assert.equal(result.acceptedWorks, 2);
  assert.equal(result.representedBaseLanguageCount, 1);
  assert.deepEqual(result.representedExactTags, ["en", "en-US"]);
  assert.deepEqual(result.licenseCounts, { "cc0-1.0": 2 });
});

test("DATA-30 refuses altered text, mismatched edition pins, unlicensed work and missing regional review", () => {
  const base = makeWork({ id: 110 });
  const tampered = structuredClone(base);
  tampered.text = tampered.text + "altered";
  assert.throws(() => validateWikisourceNeuralTrainingRows(
    [tampered], makeReport([tampered]), targetLanguages
  ), /integridad/u);

  const badPin = structuredClone(base);
  badPin.wikisource.reviewedSourcePin.expectedRevisionId += 1;
  assert.throws(() => validateWikisourceNeuralTrainingRows(
    [badPin], makeReport([badPin]), targetLanguages
  ), /edición|integridad/u);

  const badLicense = structuredClone(base);
  badLicense.wikisource.workLicense = "cc-by-nc-4.0";
  assert.throws(() => validateWikisourceNeuralTrainingRows(
    [badLicense], makeReport([badLicense]), targetLanguages
  ), /licencia|integridad/u);

  const regional = makeWork({ tag: "en-US", id: 111 });
  regional.wikisource.variantReview = null;
  assert.throws(() => validateWikisourceNeuralTrainingRows(
    [regional], makeReport([regional]), targetLanguages
  ), /tag regional exacto/u);
});

test("DATA-30 rejects a Wikisource report whose language/tag/license totals do not reconcile", () => {
  const rows = [makeWork({ id: 120 })];
  const report = makeReport(rows);
  report.byTargetTag.en = 0;
  assert.throws(() => validateWikisourceNeuralTrainingRows(rows, report, targetLanguages), /totales/u);
});

test("DATA-30 segments long Wikisource works into bounded train-only windows with work provenance", () => {
  const row = makeWork({ id: 130, text: "文".repeat(9000) });
  const segments = createWikisourceNeuralTrainingSegments([row], {
    maxCodePointsPerSegment: 2048,
    maxSegmentsPerWork: 4,
    sampleLimit: 96
  });
  assert.equal(segments.length, 4);
  assert.ok(segments.every(segment => Array.from(segment.text).length <= 2048));
  assert.ok(segments.every(segment => segment.split === "train"));
  assert.ok(segments.every(segment => segment.sourceId === "wikimedia-wikisource"));
  assert.ok(segments.every(segment => segment.sourceWorkId === row.documentId));
  assert.ok(segments.every(segment => segment.sampleLimit === 96));
  assert.equal(new Set(segments.map(segment => segment.documentId)).size, 4);
});
