import { createHash } from "node:crypto";

export const WIKISOURCE_TRAINING_DATASET_VERSION =
  "2026-12-09-multilingual-wikisource-35-pages-30-languages-33-works";
const ALLOWED_TRANSCRIPTION_LICENSES = new Set([
  "cc-by-sa-3.0", "cc-by-sa-4.0", "cc-by-3.0", "cc-by-4.0"
]);
const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");
const isHttps = value => {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
};
const validDate = value => typeof value === "string" &&
  /^\\d{4}-\\d{2}-\\d{2}$/u.test(value) &&
  !Number.isNaN(Date.parse(value + "T00:00:00Z")) &&
  new Date(value + "T00:00:00Z").toISOString().slice(0, 10) === value;

/**
 * Convert the exact, pinned Wikisource seed into train-only character-LM rows.
 * This validates the work-rights review and the separate transcription license;
 * it does not claim human review or legal certification.
 */
export function validateWikisourceNeuralTrainingRecords(rows, receipt, catalog) {
  if (!Array.isArray(rows) || !catalog || !Array.isArray(catalog.targets)) {
    throw new TypeError("Wikisource neural intake requires prepared rows and the exact target catalog.");
  }
  if (!receipt || receipt.datasetId !== "wikimedia-wikisource" ||
      receipt.datasetVersion !== WIKISOURCE_TRAINING_DATASET_VERSION ||
      receipt.status !== "prepared-external-candidates-not-independent-rights-certification" ||
      receipt.pagesPrepared !== 35 || receipt.languageCount !== 30 ||
      receipt.privacy?.sourceTextIncluded !== false ||
      receipt.privacy?.individualDocumentIdsIncluded !== false ||
      receipt.privacy?.individualHashesIncluded !== false) {
    throw new Error("Wikisource receipt does not match the reviewed 35-page/30-language pinned snapshot.");
  }
  if (rows.length !== receipt.pagesPrepared) {
    throw new Error("Wikisource prepared row count does not match the aggregate receipt.");
  }
  const expectedByLanguage = receipt.byLanguage;
  if (!expectedByLanguage || Object.keys(expectedByLanguage).length !== 30 ||
      Object.values(expectedByLanguage).reduce((sum, count) => sum + count, 0) !== rows.length) {
    throw new Error("Wikisource per-language receipt does not reconcile.");
  }
  const catalogPairs = new Set(catalog.targets.map(item => item.baseLanguage + "/" + item.languageTag));
  const seenIds = new Set();
  const seenPages = new Set();
  const seenText = new Set();
  const actualByLanguage = {};
  const documents = [];
  for (const [index, item] of rows.entries()) {
    const page = item?.wikisource;
    const pin = page?.reviewedSourcePin;
    const review = page?.rightsReview;
    const license = typeof item?.license === "string" ? item.license.toLowerCase() : "";
    const attributionExpected = ALLOWED_TRANSCRIPTION_LICENSES.has(license);
    if (item?.schemaVersion !== "1.0.0" || item.datasetId !== "wikimedia-wikisource" ||
        item.datasetVersion !== WIKISOURCE_TRAINING_DATASET_VERSION ||
        typeof item.documentId !== "string" || !item.documentId ||
        typeof item.baseLanguage !== "string" || item.languageTag !== item.baseLanguage ||
        item.sourceLanguageCode !== item.baseLanguage || item.languageTagWasExplicit !== true ||
        page?.sourceEdition !== item.baseLanguage ||
        !catalogPairs.has(item.baseLanguage + "/" + item.languageTag) ||
        typeof item.text !== "string" || Array.from(item.text).length < 120 ||
        sha256(item.text) !== item.textSha256 || !isHttps(item.sourceUrl) ||
        !ALLOWED_TRANSCRIPTION_LICENSES.has(license) ||
        item.attributionRequired !== attributionExpected ||
        !item.attribution || item.attribution.creator !== item.creator ||
        item.attribution.title !== item.title || item.attribution.sourceUrl !== item.sourceUrl ||
        item.attribution.license !== item.license ||
        item.speakerMetadataIncluded !== false || item.audioIncluded !== false ||
        !Number.isSafeInteger(page?.pageId) || page.pageId <= 0 ||
        !Number.isSafeInteger(page?.revisionId) || page.revisionId <= 0 ||
        pin?.status !== "exact-match" || pin.expectedPageId !== page.pageId ||
        pin.expectedRevisionId !== page.revisionId ||
        pin.expectedTranscriptionLicenseId !== license ||
        page.transcriptionLicense !== item.license ||
        page.workLicense !== "public-domain" || !isHttps(page.workLicenseEvidenceUrl) ||
        !ALLOWED_TRANSCRIPTION_LICENSES.has(page.transcriptionLicense) ||
        !isHttps(page.transcriptionLicenseEvidenceUrl) ||
        !["page-specific-dublin-core-license", "mediawiki-rest-page-license"].includes(page.transcriptionLicenseEvidence) ||
        !review || review.status !== "approved" ||
        review.reviewMethod !== "assistant-ai-evidence-review" ||
        review.jurisdiction !== "Brazil" || review.reviewerReference !== "assistant-ai" ||
        review.confidence !== "high" || !validDate(review.reviewedAt) ||
        !isHttps(review.evidenceUrl) ||
        typeof review.reviewBasis !== "string" || review.reviewBasis.trim().length < 80 ||
        typeof review.evidenceReference !== "string" || review.evidenceReference.trim().length < 80) {
      throw new Error("Wikisource rights, pin, license, attribution or integrity validation failed at row " + (index + 1) + ".");
    }
    const pageKey = item.baseLanguage + ":" + page.pageId;
    const textKey = item.baseLanguage + ":" + item.textSha256;
    if (seenIds.has(item.documentId) || seenPages.has(pageKey) || seenText.has(textKey)) {
      throw new Error("Wikisource contains duplicate document IDs, pinned pages or text.");
    }
    seenIds.add(item.documentId);
    seenPages.add(pageKey);
    seenText.add(textKey);
    actualByLanguage[item.baseLanguage] = (actualByLanguage[item.baseLanguage] ?? 0) + 1;
    documents.push({
      text: item.text,
      language: item.baseLanguage,
      variant: item.languageTag,
      split: "train",
      documentId: item.documentId,
      sourceId: "wikimedia-wikisource"
    });
  }
  for (const [language, expectedCount] of Object.entries(expectedByLanguage)) {
    if (!Number.isSafeInteger(expectedCount) || expectedCount <= 0 ||
        actualByLanguage[language] !== expectedCount) {
      throw new Error("Wikisource language receipt mismatch for " + language + ".");
    }
  }
  if (Object.keys(actualByLanguage).length !== 30) {
    throw new Error("Wikisource intake must represent exactly 30 base languages.");
  }
  return Object.freeze(documents);
}
