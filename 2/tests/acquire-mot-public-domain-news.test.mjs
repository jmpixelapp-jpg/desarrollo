import test from "node:test";
import assert from "node:assert/strict";
import { assertArea2ExternalDatasetAllowed } from "../scripts/external-training-source-policy.mjs";
import { classifyExternalLicense, mapExternalLanguage, prepareExternalTrainingRecords } from "../scripts/prepare-external-training-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";

test("MOT v1.11 is admitted only under the source-specific article-only training policy", () => {
  const result = assertArea2ExternalDatasetAllowed("mot-voa-news", "training", { datasetVersion: "v1.11" });
  assert.equal(result.release, "v1.11");
  assert.equal(result.license, "CC BY 4.0");
  assert.equal(result.attributionRequired, true);
  assert.throws(() => assertArea2ExternalDatasetAllowed("mot-voa-news", "training", { datasetVersion: "v1.10" }), /pinned v1.11/);
  assert.throws(() => assertArea2ExternalDatasetAllowed("mot-voa-news", "redistribution", { datasetVersion: "v1.11" }), /outside its approved/);
});

test("MOT CC BY 4.0 records require explicit attribution mode", () => {
  assert.equal(classifyExternalLicense("CC BY 4.0").status, "blocked");
  const approved = classifyExternalLicense("CC BY 4.0", { allowAttribution: true });
  assert.equal(approved.status, "approved");
  assert.equal(approved.licenseId, "cc-by-4.0");
  assert.equal(approved.attributionRequired, true);
});

test("MOT ISO-639-3 language codes map only to DATA-30 base languages", async () => {
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  for (const [code, base] of [["ben", "bn"], ["ell", "el"], ["fra", "fr"], ["kor", "ko"], ["tha", "th"]]) {
    const mapped = mapExternalLanguage(code, catalog);
    assert.equal(mapped.baseLanguage, base);
    assert.equal(mapped.languageTag, base);
    assert.equal(mapped.exactTag, false);
  }
});

test("MOT document preparation preserves CC BY attribution and never infers a regional tag", async () => {
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const rows = [{
    sourceRecordId: "mot-test-0001",
    sourceUrl: "https://www.voabangla.com/a/test-article/123.html",
    language: "ben",
    license: "CC BY 4.0",
    creator: "Voice of America; MOT corpus creators",
    title: "পরীক্ষামূলক সংবাদ",
    text: "বাংলা ভাষার একটি দীর্ঘ সংবাদ প্রতিবেদন। ".repeat(20),
    collection: "MOT-v1.11:ben_voabangla.tgz:article-paragraphs",
    sourceDateModified: "2022-01-01T00:00:00Z"
  }];
  const result = prepareExternalTrainingRecords(rows, {
    datasetId: "mot-voa-news", datasetVersion: "v1.11", allowAttribution: true, catalog
  });
  assert.equal(result.accepted.length, 1);
  const record = result.accepted[0];
  assert.equal(record.license, "cc-by-4.0");
  assert.equal(record.attributionRequired, true);
  assert.equal(record.languageTag, "bn");
  assert.equal(record.languageTagWasExplicit, false);
  assert.equal(record.textType, "document");
  assert.equal(record.attribution.sourceUrl, rows[0].sourceUrl);
  assert.equal(record.attribution.license, "cc-by-4.0");
});
