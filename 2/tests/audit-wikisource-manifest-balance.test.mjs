import test from "node:test";
import assert from "node:assert/strict";
import { auditWikisourceManifestBalance } from "../scripts/audit-wikisource-manifest-balance.mjs";

const languages = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
function page(baseLanguage, index) {
  return {
    baseLanguage, languageTag: baseLanguage, sourceEdition: baseLanguage,
    pageTitle: "Work-" + index,
    expectedPageId: index + 1, expectedRevisionId: index + 100,
    rightsReview: { status: "approved", reviewMethod: "assistant-ai-evidence-review" }
  };
}

test("reports language imbalance without treating base-language pages as 97 variants", () => {
  const pages = languages.map((language, index) => page(language, index));
  pages.push(page("bn", 40), page("bn", 41));
  const report = auditWikisourceManifestBalance({
    datasetId: "wikimedia-wikisource", datasetVersion: "release-2026-12-15", pages
  }, { expectedBaseLanguages: languages });
  assert.equal(report.pageCount, 32);
  assert.equal(report.representedBaseLanguageCount, 30);
  assert.equal(report.pagesByBaseLanguage.bn, 3);
  assert.equal(report.belowMinimumBaseLanguages.length, 29);
  assert.equal(report.status, "language-coverage-present-but-imbalanced");
  assert.match(report.variantCoverage, /not-measured/u);
  assert.equal(report.optimizerConsumption, "not-measured");
  assert.equal(report.trainingAuthorization, false);
});

test("identifies absent base languages and does not mislabel coverage as complete", () => {
  const report = auditWikisourceManifestBalance({
    pages: languages.slice(0, 29).map((language, index) => page(language, index))
  }, { expectedBaseLanguages: languages });
  assert.equal(report.status, "language-coverage-incomplete");
  assert.deepEqual(report.missingBaseLanguages, ["ta"]);
});

test("rejects regional tags without exact review and unpinned pages", () => {
  const regional = page("en", 0);
  regional.languageTag = "en-US";
  assert.throws(() => auditWikisourceManifestBalance({ pages: [regional] }, {
    expectedBaseLanguages: languages
  }), /tags regionales/u);
  const unpinned = page("en", 0);
  delete unpinned.expectedRevisionId;
  assert.throws(() => auditWikisourceManifestBalance({ pages: [unpinned] }, {
    expectedBaseLanguages: languages
  }), /pins/u);
});

test("requires exactly 30 unique base-language targets", () => {
  assert.throws(() => auditWikisourceManifestBalance({ pages: [page("en", 0)] }, {
    expectedBaseLanguages: languages.slice(1)
  }), /30 idiomas/u);
});


test("rejects duplicate page and revision pins instead of inflating language coverage", () => {
  const duplicatePage = page("en", 0);
  duplicatePage.expectedPageId = 1;
  duplicatePage.expectedRevisionId = 101;
  assert.throws(() => auditWikisourceManifestBalance({ pages: [page("en", 0), duplicatePage] }, {
    expectedBaseLanguages: languages
  }), /pin de página duplicado/u);

  const duplicateRevision = page("en", 1);
  duplicateRevision.expectedRevisionId = 100;
  assert.throws(() => auditWikisourceManifestBalance({ pages: [page("en", 0), duplicateRevision] }, {
    expectedBaseLanguages: languages
  }), /pin de revisión duplicado/u);
});


test("counts Wikisource chapter subpages as one work, not independent works", () => {
  const first = page("cs", 0);
  first.pageTitle = "Babička/I";
  const second = page("cs", 1);
  second.pageTitle = "Babička/II";
  const report = auditWikisourceManifestBalance({ pages: [first, second] }, {
    expectedBaseLanguages: languages
  });
  assert.equal(report.pageCount, 2);
  assert.equal(report.uniqueWorkCount, 1);
  assert.equal(report.worksByBaseLanguage.cs, 1);
  assert.equal(report.belowMinimumWorksLanguages.length, 30);
  assert.match(report.workGrouping, /subpages\/chapters count as one work/u);
});


test("committed Wikisource balance receipt matches the pinned real manifest", async () => {
  const manifest = JSON.parse(await (await import("node:fs/promises")).readFile(
    new URL("../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json", import.meta.url), "utf8"
  ));
  const committed = JSON.parse(await (await import("node:fs/promises")).readFile(
    new URL("../reports/wikisource-manifest-language-balance.json", import.meta.url), "utf8"
  ));
  const audited = auditWikisourceManifestBalance(manifest, { expectedBaseLanguages: languages });
  assert.deepEqual(committed, audited);
  assert.equal(audited.pageCount, 50);
  assert.equal(audited.uniqueWorkCount, 39);
  assert.equal(audited.representedBaseLanguageCount, 30);
  assert.equal(audited.belowMinimumBaseLanguages.length, 20);
  assert.equal(audited.belowMinimumWorksLanguages.length, 22);
  assert.equal(audited.trainingAuthorization, false);
});
