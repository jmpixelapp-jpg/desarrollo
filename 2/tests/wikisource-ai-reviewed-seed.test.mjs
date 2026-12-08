import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("DATA-148 Spanish seed is pinned to one exact assistant-reviewed public-domain work", async () => {
  const manifest = JSON.parse(await readFile(new URL("../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json", import.meta.url), "utf8"));
  assert.equal(manifest.datasetId, "wikimedia-wikisource");
  assert.equal(manifest.pages.length, 6);
  const page = manifest.pages[0];
  assert.equal(page.baseLanguage, "es");
  assert.equal(page.languageTag, "es");
  assert.equal(page.sourceEdition, "es");
  assert.equal(page.expectedPageId, 130629);
  assert.equal(page.expectedRevisionId, 1264639);
  assert.equal(page.workLicense, "public-domain");
  assert.equal(page.expectedTranscriptionLicenseId, "cc-by-sa-4.0");
  assert.equal(page.rightsReview.reviewMethod, "assistant-ai-evidence-review");
  assert.equal(page.rightsReview.reviewerReference, "assistant-ai");
  assert.equal(page.rightsReview.confidence, "high");
  assert.ok(page.rightsReview.reviewBasis.length >= 80);
  assert.equal("variantReview" in page, false);
  const german = manifest.pages[1];
  assert.equal(german.baseLanguage, "de");
  assert.equal(german.languageTag, "de");
  assert.equal(german.sourceEdition, "de");
  assert.equal(german.expectedPageId, 1543);
  assert.equal(german.expectedRevisionId, 3790310);
  assert.equal(german.workLicense, "public-domain");
  assert.equal(german.expectedTranscriptionLicenseId, "cc-by-sa-4.0");
  assert.equal(german.rightsReview.reviewMethod, "assistant-ai-evidence-review");
  assert.equal(german.rightsReview.reviewerReference, "assistant-ai");
  assert.equal(german.rightsReview.confidence, "high");
  const expected = [
    { language: "en", pageId: 8987, revisionId: 15399108, license: "cc-by-sa-4.0" },
    { language: "fr", pageId: 2612296, revisionId: 7060042, license: "cc-by-sa-4.0" },
    { language: "it", pageId: 1352, revisionId: 3857646, license: "cc-by-sa-4.0" },
    { language: "pt", pageId: 1333, revisionId: 509045, license: "cc-by-sa-4.0" }
  ];
  for (const [index, spec] of expected.entries()) {
    const page = manifest.pages[index + 2];
    assert.equal(page.baseLanguage, spec.language);
    assert.equal(page.languageTag, spec.language);
    assert.equal(page.expectedPageId, spec.pageId);
    assert.equal(page.expectedRevisionId, spec.revisionId);
    assert.equal(page.expectedTranscriptionLicenseId, spec.license);
    assert.equal(page.rightsReview.reviewMethod, "assistant-ai-evidence-review");
    assert.equal(page.rightsReview.reviewerReference, "assistant-ai");
    assert.equal(page.rightsReview.confidence, "high");
  }
});
