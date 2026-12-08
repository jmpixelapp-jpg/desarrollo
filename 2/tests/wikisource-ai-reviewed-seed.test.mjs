import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("DATA-148 Spanish seed is pinned to one exact assistant-reviewed public-domain work", async () => {
  const manifest = JSON.parse(await readFile(new URL("../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json", import.meta.url), "utf8"));
  assert.equal(manifest.datasetId, "wikimedia-wikisource");
  assert.equal(manifest.pages.length, 1);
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
});
