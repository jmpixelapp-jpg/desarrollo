import test from "node:test";
import assert from "node:assert/strict";
import { buildWikisourceAcquisitionPriorityQueue } from "../scripts/build-wikisource-acquisition-priority-queue.mjs";

const languages = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];

function report() {
  const pagesByBaseLanguage = Object.fromEntries(languages.map(code => [code, 1]));
  const worksByBaseLanguage = Object.fromEntries(languages.map(code => [code, 1]));
  pagesByBaseLanguage.bn = 11;
  worksByBaseLanguage.bn = 2;
  pagesByBaseLanguage.cs = 2;
  pagesByBaseLanguage.uk = 2;
  worksByBaseLanguage.cs = 1;
  worksByBaseLanguage.uk = 1;
  return {
    datasetId: "wikimedia-wikisource",
    datasetVersion: "fixture-2026-12-15",
    expectedBaseLanguageCount: 30,
    representedBaseLanguageCount: 30,
    pageCount: 42,
    uniqueWorkCount: 31,
    pagesByBaseLanguage,
    worksByBaseLanguage
  };
}

test("prioritizes independent-work deficits ahead of page-only deficits", () => {
  const result = buildWikisourceAcquisitionPriorityQueue(report());
  assert.equal(result.queue.length, 30);
  assert.equal(result.languagesNeedingIndependentWorks, 29);
  assert.equal(result.languagesNeedingPages, 27);
  assert.equal(result.queue[0].baseLanguage, "en");
  assert.equal(result.queue.find(item => item.baseLanguage === "bn").status, "minimums-met");
  assert.equal(result.queue.find(item => item.baseLanguage === "cs").additionalWorksToFloor, 1);
  assert.equal(result.queue.find(item => item.baseLanguage === "cs").additionalPagesToFloor, 0);
  assert.match(result.semantics.acquisition, /planning-only/u);
  assert.match(result.semantics.regionalVariants, /not inferred/u);
});

test("rejects missing, negative, fractional and impossible counts", () => {
  const invalid = report();
  invalid.worksByBaseLanguage.ta = undefined;
  assert.throws(() => buildWikisourceAcquisitionPriorityQueue(invalid), /conteos ausentes o inválidos/u);
  const negative = report();
  negative.pagesByBaseLanguage.ta = -1;
  assert.throws(() => buildWikisourceAcquisitionPriorityQueue(negative), /conteos ausentes o inválidos/u);
  const fractional = report();
  fractional.worksByBaseLanguage.ta = 0.5;
  assert.throws(() => buildWikisourceAcquisitionPriorityQueue(fractional), /conteos ausentes o inválidos/u);
  const impossible = report();
  impossible.worksByBaseLanguage.ta = 2;
  assert.throws(() => buildWikisourceAcquisitionPriorityQueue(impossible), /obras no pueden superar/u);
});

test("rejects a report for a different language catalog", () => {
  assert.throws(() => buildWikisourceAcquisitionPriorityQueue({
    expectedBaseLanguageCount: 29,
    representedBaseLanguageCount: 29,
    pagesByBaseLanguage: {},
    worksByBaseLanguage: {}
  }), /no coincide/u);
});

test("rejects a malformed expected language catalog", () => {
  const duplicateCatalog = [...languages];
  duplicateCatalog[29] = duplicateCatalog[28];
  assert.throws(() => buildWikisourceAcquisitionPriorityQueue(report(), {
    expectedBaseLanguages: duplicateCatalog
  }), /30 códigos base únicos/u);
});

test("ranks the largest independent-work deficit before smaller deficits", () => {
  const source = report();
  source.pagesByBaseLanguage.en = 0;
  source.worksByBaseLanguage.en = 0;
  source.representedBaseLanguageCount = 29;
  source.pageCount -= 1;
  source.uniqueWorkCount -= 1;
  source.pagesByBaseLanguage.zh = 1;
  source.worksByBaseLanguage.zh = 1;
  const result = buildWikisourceAcquisitionPriorityQueue(source);
  const english = result.queue.findIndex(item => item.baseLanguage === "en");
  const chinese = result.queue.findIndex(item => item.baseLanguage === "zh");
  assert.ok(english < chinese);
  assert.equal(result.queue[english].additionalWorksToFloor, 2);
  assert.equal(result.queue[chinese].additionalWorksToFloor, 1);
});

test("rejects aggregate totals that disagree with per-language counts", () => {
  const wrongPageTotal = report();
  wrongPageTotal.pageCount += 1;
  assert.throws(() => buildWikisourceAcquisitionPriorityQueue(wrongPageTotal),
    /suma de páginas/u);
  const wrongWorkTotal = report();
  wrongWorkTotal.uniqueWorkCount += 1;
  assert.throws(() => buildWikisourceAcquisitionPriorityQueue(wrongWorkTotal),
    /suma de obras/u);
});

test("rejects extra language keys that could hide a malformed report", () => {
  const extraLanguage = report();
  extraLanguage.pagesByBaseLanguage.xx = 0;
  assert.throws(() => buildWikisourceAcquisitionPriorityQueue(extraLanguage),
    /exactamente los 30 idiomas/u);
});

test("rejects a represented-language count inconsistent with page counts", () => {
  const inconsistent = report();
  inconsistent.representedBaseLanguageCount = 29;
  assert.throws(() => buildWikisourceAcquisitionPriorityQueue(inconsistent),
    /idiomas representados/u);
});

test("rejects more independent works than pages", () => {
  const impossible = report();
  impossible.uniqueWorkCount = impossible.pageCount + 1;
  assert.throws(() => buildWikisourceAcquisitionPriorityQueue(impossible),
    /obras no puede superar/u);
});
