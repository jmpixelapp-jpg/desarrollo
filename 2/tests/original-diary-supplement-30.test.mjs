import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { prepareOriginalDiarySupplement30 } from "../scripts/prepare-original-diary-supplement-30.mjs";

const DIR = dirname(fileURLToPath(import.meta.url));
const DATA_FILE = resolve(DIR, "../data/original-written-supplement-30/written-diary-supplement-30-data92.jsonl");
const PRIMARY_CODES = new Set(["nb", "nn"]);

function baseForTag(tag) {
  const primary = tag.split("-")[0].toLowerCase();
  return PRIMARY_CODES.has(primary) ? "no" : primary;
}

test("DATA-92 añade 97 diarios originales únicos y específicos para 30 idiomas y 97 tags", async () => {
  const records = (await readFile(DATA_FILE, "utf8")).trimEnd().split("\n").map(line => JSON.parse(line));
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const tags = new Set(catalog.targets.map(item => item.languageTag));
  assert.equal(records.length, 97);
  assert.equal(new Set(records.map(item => item.variantTag)).size, 97);
  assert.equal(new Set(records.map(item => item.documentId)).size, 97);
  assert.equal(new Set(records.map(item => item.sourceId)).size, 97);
  assert.equal(new Set(records.map(item => item.text)).size, 97);
  assert.equal(new Set(records.map(item => item.baseLanguage)).size, 30);
  assert.equal(records.filter(item => item.variantTag === item.baseLanguage).length, 30);
  assert.equal(records.filter(item => item.variantTag !== item.baseLanguage).length, 67);
  for (const item of records) {
    const target = catalog.targets.find(entry => entry.languageTag === item.variantTag);
    assert.ok(tags.has(item.variantTag), item.variantTag);
    assert.equal(item.baseLanguage, target.baseLanguage);
    assert.equal(baseForTag(item.variantTag), item.baseLanguage);
    assert.equal(item.schemaVersion, "1.0.0");
    assert.equal(item.datasetId, "AREA2-DATA92-ORIGINAL-DIARY-SUPPLEMENT");
    assert.equal(item.family, "literary-corpus");
    assert.equal(item.genre, item.variantTag === item.baseLanguage ? "original-diary-entry-3" : "original-variant-diary-entry-3");
    assert.equal(item.text.split(/\r?\n\s*\r?\n/).filter(part => part.trim()).length, 2, item.variantTag);
    assert.ok(Array.from(item.text).length >= 40, item.variantTag);
    assert.equal(item.humanAuthored, false);
    assert.equal(item.thirdPartyContentUsed, false);
    assert.equal(item.goldStatus, "not-gold");
    assert.equal(item.productIntakeEligible, false);
    assert.equal(item.translationSource, null);
    assert.equal(item.sharedSeedReference, null);
    if (item.variantTag !== item.baseLanguage) {
      assert.equal(item.variantWritingStatus, "original-variant-specific-draft");
    } else {
      assert.equal(Object.hasOwn(item, "variantWritingStatus"), false);
    }
  }
});

test("DATA-92 atraviesa acquireSourceText en los 97 tags sin texto fuente en el informe", async () => {
  const report = await prepareOriginalDiarySupplement30({ writeReport: false });
  assert.equal(report.languageCount, 30);
  assert.equal(report.variantCount, 97);
  assert.equal(report.documentCount, 97);
  assert.equal(report.baseDocumentCount, 30);
  assert.equal(report.regionalVariantDocumentCount, 67);
  assert.equal(report.uniqueTextCount, 97);
  assert.equal(report.completeDocuments, 97);
  assert.equal(report.partialDocuments, 0);
  assert.equal(report.languages.length, 30);
  assert.equal(report.variants.length, 97);
  assert.equal(report.variants.every(item => item.documents === 1 && item.completeDocuments === 1 && item.partialDocuments === 0), true);
  assert.equal(report.languages.reduce((sum, item) => sum + item.documents, 0), 97);
  assert.equal(report.languages.reduce((sum, item) => sum + item.codePoints, 0), report.acquisitionSignals.codePoints);
  assert.equal(report.languages.reduce((sum, item) => sum + item.graphemeClusters, 0), report.acquisitionSignals.graphemeClusters);
  assert.equal(report.acquisitionSignals.scriptMismatches, 0);
  assert.equal(report.acquisitionSignals.directionMismatches, 0);
  assert.equal(report.privacy.sourceTextIncluded, false);
  assert.equal(report.privacy.sourceSurfacesIncluded, false);
  assert.equal(report.privacy.documentIdsIncluded, false);
  assert.equal(report.gateEffect, "none");
  assert.equal(report.interpretation, "not-started");
  assert.equal(report.provenance.humanAuthored, false);
  assert.equal(report.provenance.thirdPartyContentUsed, false);
  assert.equal(report.provenance.goldStatus, "not-gold");
  const serialized = JSON.stringify(report);
  assert.equal(serialized.includes('"documentId"'), false);
  assert.equal(serialized.includes('"sourceId"'), false);
  assert.equal(serialized.includes('"surface"'), false);
  assert.equal(serialized.includes('"sourceText"'), false);
  assert.equal(serialized.includes('"text"'), false);
  console.log("DATA92_ORIGINAL_DIARY_SUPPLEMENT_SUMMARY " + JSON.stringify({
    languages: report.languageCount,
    variants: report.variantCount,
    documents: report.documentCount,
    baseDocuments: report.baseDocumentCount,
    regionalVariantDocuments: report.regionalVariantDocumentCount,
    completeDocuments: report.completeDocuments,
    partialDocuments: report.partialDocuments,
    codePoints: report.acquisitionSignals.codePoints,
    graphemeClusters: report.acquisitionSignals.graphemeClusters,
    textUnits: report.acquisitionSignals.textUnits,
    unresolvedGraphemes: report.acquisitionSignals.unresolvedGraphemes,
    unresolvedGraphemesPer1000: report.acquisitionSignals.unresolvedGraphemesPer1000Graphemes,
    unresolvedRuns: report.acquisitionSignals.unresolvedRuns,
    scriptMismatches: report.acquisitionSignals.scriptMismatches,
    directionMismatches: report.acquisitionSignals.directionMismatches
  }));
});
