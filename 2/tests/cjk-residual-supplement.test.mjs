import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {prepareCjkResidualSupplement} from "../scripts/prepare-cjk-residual-supplement.mjs";
const DIR=dirname(fileURLToPath(import.meta.url));
const DATA=resolve(DIR,"../data/original-written-cjk-residual-supplement-30/written-cjk-residual-supplement-data101.jsonl");
test("DATA-101 contiene tres escritos originales por idioma zh/ja/th",async()=>{
 const records=(await readFile(DATA,"utf8")).trimEnd().split("\n").map(JSON.parse);
 assert.equal(records.length,9);
 for(const language of ["zh","ja","th"])assert.equal(records.filter(r=>r.baseLanguage===language).length,3);
 assert.equal(new Set(records.map(r=>r.documentId)).size,9);
 assert.equal(new Set(records.map(r=>r.sourceId)).size,9);
 assert.equal(new Set(records.map(r=>r.text)).size,9);
 for(const r of records){
  assert.equal(r.variantTag,r.baseLanguage);
  assert.equal(r.text.split(/\r?\n\s*\r?\n/u).length,3);
  assert.ok(Array.from(r.text).length>=300);
  assert.equal(r.humanAuthored,false);
  assert.equal(r.thirdPartyContentUsed,false);
  assert.equal(r.goldStatus,"not-gold");
  assert.equal(r.translationSource,null);
  assert.equal(r.sharedSeedReference,null);
 }
});
test("DATA-101 adquiere nueve escritos y se deduplica contra DATA-30 y DATA-92 a DATA-100",async()=>{
 const report=await prepareCjkResidualSupplement({writeReport:false});
 assert.equal(report.languageCount,3);
 assert.equal(report.documentCount,9);
 assert.equal(report.completeDocuments,9);
 assert.equal(report.partialDocuments,0);
 assert.equal(report.uniqueDocumentIds,9);
 assert.equal(report.uniqueSourceIds,9);
 assert.equal(report.uniqueTexts,9);
 assert.equal(report.languages.length,3);
 assert.equal(report.languages.every(x=>x.documents===3&&x.completeDocuments===3),true);
 assert.equal(report.acquisitionSignals.scriptMismatches,0);
 assert.equal(report.acquisitionSignals.directionMismatches,0);
 assert.equal(report.privacy.sourceTextIncluded,false);
 assert.equal(report.gateEffect,"none");
 assert.equal(report.interpretation,"not-started");
});
