import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { auditWikisourceManifestBalance } from "../scripts/audit-wikisource-manifest-balance.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const manifestPath = resolve(HERE, "../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json");
const languages = [
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
];

test("pinned Wikisource snapshot reports base-language coverage without claiming 97 variants", async () => {
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  const report = auditWikisourceManifestBalance(manifest, {
    expectedBaseLanguages: languages,
    minimumPagesPerLanguage: 2,
    minimumWorksPerLanguage: 2
  });

  assert.equal(manifest.datasetVersion, "2026-12-15-multilingual-wikisource-50-pages-39-works");
  assert.equal(report.pageCount, 50);
  assert.equal(report.uniqueWorkCount, 39);
  assert.equal(report.representedBaseLanguageCount, 30);
  assert.equal(report.status, "language-coverage-present-but-imbalanced");
  assert.equal(report.belowMinimumBaseLanguages.length, 20);
  assert.equal(report.belowMinimumWorksLanguages.length, 22);
  assert.equal(report.pagesByBaseLanguage.bn, 12);
  assert.equal(report.worksByBaseLanguage.bn, 3);
  assert.match(report.variantCoverage, /not-measured/u);
  assert.equal(report.optimizerConsumption, "not-measured");
  assert.equal(report.trainingAuthorization, false);

  const quality = manifest.pages.reduce((counts, page) => {
    const status = page.sourceTextQualityStatus ?? "not-recorded";
    counts[status] = (counts[status] ?? 0) + 1;
    return counts;
  }, {});
  assert.deepEqual(quality, {
    "not-recorded": 49,
    "unproofread-transcription": 1
  });
});
