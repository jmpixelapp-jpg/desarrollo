import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { deriveLegacyWikisourceWorkSplitLock, parsePreparedWikisourceJsonl } from "../scripts/derive-wikisource-legacy-work-splits.mjs";

const legacyVersion = "2026-12-09-multilingual-wikisource-35-pages-30-languages-33-works";
const currentVersion = "2026-12-14-bn-borodidi-devdas-61-pages-30-languages-35-works";
const languages = ["ar","bn","cs","de","el","en","es","fa","fr","hi","hr","hu","id","it","ja","ko","la","ml","mr","nl","pl","pt","ru","sa","ta","th","tr","uk","ur","zh"];

function workId(language, creator, title) {
  const key = [language, creator.normalize("NFC").toLowerCase(), title.toLowerCase()].join("|");
  return "wikisource-work-" + createHash("sha256").update(key, "utf8").digest("hex").slice(0, 24);
}

function preparedRecord(pageId, language, title, creator, text) {
  return {
    schemaVersion: "1.0.0",
    datasetId: "wikimedia-wikisource",
    datasetVersion: currentVersion,
    documentId: "doc-" + pageId,
    sourceRecordId: "source-" + pageId,
    baseLanguage: language,
    languageTag: language,
    languageTagWasExplicit: true,
    sourceLanguageCode: language,
    sourceLanguageName: language,
    sourceEdition: language,
    title,
    creator,
    sourceUrl: "https://" + language + ".wikisource.org/wiki/" + encodeURIComponent(title),
    license: "cc-by-sa-4.0",
    text,
    textSha256: createHash("sha256").update(text, "utf8").digest("hex"),
    contactRedactions: { emailMatches: 0, phoneLikeMatches: 0, totalMatches: 0 },
    wikisource: {
      pageId,
      revisionId: pageId + 1000,
      revisionTimestamp: "2026-12-01T00:00:00Z",
      canonicalTitle: title,
      contentModel: "wikitext",
      platformLicenseTitle: "CC BY-SA 4.0",
      platformLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      siteDefaultTranscriptionLicenseId: "cc-by-sa-4.0",
      transcriptionLicenseEvidenceUrl: "https://wikisource.org/wiki/Help:Copyright",
      workLicense: "public-domain",
      workLicenseEvidenceUrl: "https://" + language + ".wikisource.org/wiki/" + encodeURIComponent(title),
      transcriptionLicense: "cc-by-sa-4.0",
      transcriptionLicenseEvidence: "wiki-site-default-only",
      rightsReview: {
        status: "approved",
        reviewMethod: "assistant-ai-evidence-review",
        jurisdiction: "Brazil",
        assurance: "assistant-ai-evidence-review-not-human-legal-certification",
        reviewerReference: "assistant-ai",
        confidence: "high",
        reviewBasis: "Pinned legacy rights-reviewed source fixture with explicit public-domain and CC BY-SA evidence reviewed for the Brazilian copyright term.",
        reviewedAt: "2026-12-01",
        evidenceUrl: "https://www.planalto.gov.br/ccivil_03/leis/l9610.htm"
      },
      reviewedSourcePin: {
        expectedPageId: pageId,
        expectedRevisionId: pageId + 1000,
        expectedTranscriptionLicenseId: "cc-by-sa-4.0",
        declaredTranscriptionLicenseId: null,
        status: "exact-match"
      },
      sourceEdition: language,
      variantReview: null,
      variantReviewAssurance: "not-applicable-base-tag",
      extractionMethod: "test-fixture"
    }
  };
}

test("parses one JSON record per prepared JSONL line with LF, CRLF, or bare CR separators", () => {
  const expected = [{ pageId: 1 }, { pageId: 2 }, { pageId: 3 }];
  const records = expected.map(item => JSON.stringify(item));
  for (const separator of ["\n", "\r\n", "\r"]) {
    assert.deepEqual(parsePreparedWikisourceJsonl(records.join(separator)), expected);
  }
  assert.deepEqual(parsePreparedWikisourceJsonl("\r\n" + records.join("\r") + "\r\n"), expected);
});

test("derives privacy-safe pinned split lock from the original 35-page release", () => {
  const records = [];
  let pageId = 1;
  const add = (language, title, creator, length, pages = 1) => {
    for (let page = 0; page < pages; page++) {
      const pageTitle = pages > 1 ? title + ", chapter " + (page === 0 ? "I" : "II") : title;
      records.push(preparedRecord(pageId++, language, pageTitle, creator,
        ("Narrative text with events and character continuity. ").repeat(Math.ceil(length / 55)).slice(0, length)));
    }
  };
  add("ja", "Japanese calibration candidate", "Natsume Soseki", 10000);
  add("ja", "Japanese train work", "Akutagawa", 1000);
  add("th", "Thai test work", "Sunthorn Phu", 7000);
  add("th", "Thai train work", "Sunthorn Phu", 1000);
  add("zh", "Chinese test work", "Author Z", 9000);
  add("zh", "Chinese train work", "Author Z", 1000);
  for (const language of languages.filter(language => !["ja","th","zh"].includes(language))) {
    add(language, "Single work " + language, "Author " + language, 800, ["ar","bn"].includes(language) ? 2 : 1);
  }
  assert.equal(records.length, 35);
  const legacyManifest = {
    schemaVersion: "1.0.0",
    datasetVersion: legacyVersion,
    pages: records.map(record => ({ expectedPageId: record.wikisource.pageId }))
  };
  const preferredCalibrationWorkId = workId("ja", "Natsume Soseki", "Japanese calibration candidate");
  const currentManifest = {
    schemaVersion: "1.1.0",
    datasetVersion: currentVersion,
    splitPolicy: { strategy: "pinned-work-splits-v1", preferredCalibrationWorkId }
  };
  const report = deriveLegacyWikisourceWorkSplitLock(records, legacyManifest, currentManifest);
  assert.equal(report.status, "legacy-work-split-lock-derived");
  assert.equal(report.sourceRecords, 35);
  assert.equal(report.works, 33);
  assert.equal(report.pinnedWorkCount, 33);
  assert.deepEqual(report.worksBySplit, { train: 30, calibration: 1, test: 2 });
  assert.deepEqual(report.heldOutLanguages, ["th","zh"]);
  assert.equal(report.calibrationWorkId, preferredCalibrationWorkId);
  assert.equal(report.rawTextIncluded, false);
  assert.equal(Object.keys(report.pinnedWorkSplits).length, 33);
  assert.equal(report.pageAssignments.length, 35);
  assert.equal(new Set(report.pageAssignments.map(item => item.pageId)).size, 35);
  assert.ok(report.pageAssignments.every(item => Number.isSafeInteger(item.pageId)));
  assert.equal("text" in report, false);
});
