import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { prepareOriginalFieldInvestigationSupplement30 } from "../scripts/prepare-original-field-investigation-supplement-30.mjs";

const DIR=dirname(fileURLToPath(import.meta.url));
const DATA=resolve(DIR,"../data/original-written-field-investigation-supplement-30/written-field-investigation-supplement-data103.jsonl");

test("DATA-103 contiene 30 investigaciones originales, tres párrafos y cobertura exacta de idiomas base",async()=>{
 const records=(await readFile(DATA,"utf8")).trimEnd().split("\n").map(JSON.parse);
 const catalog=await loadArea2SourceCorpusTargetCatalog();
 assert.equal(records.length,30);
 assert.equal(new Set(records.map(item=>item.baseLanguage)).size,30);
 assert.equal(new Set(records.map(item=>item.documentId)).size,30);
 assert.equal(new Set(records.map(item=>item.sourceId)).size,30);
 assert.equal(new Set(records.map(item=>item.text)).size,30);
 for(const language of catalog.packages.keys())assert.equal(records.filter(item=>item.baseLanguage===language).length,1,language);
 for(const item of records){
  assert.equal(item.variantTag,item.baseLanguage);
  const paragraphs=item.text.split(/\r?\n\s*\r?\n/u);
  assert.equal(paragraphs.length,3,item.baseLanguage);
  assert.ok(Array.from(item.text).length>=150,item.baseLanguage);
  assert.ok(paragraphs.every(p=>Array.from(p).length>=35),item.baseLanguage);
  assert.equal(item.humanAuthored,false);
  assert.equal(item.thirdPartyContentUsed,false);
  assert.equal(item.translationSource,null);
  assert.equal(item.sharedSeedReference,null);
  assert.equal(item.goldStatus,"not-gold");
 }
});

test("DATA-103 atraviesa acquireSourceText en los 30 idiomas y se deduplica contra DATA-30 y DATA-92–102",async(t)=>{
 const report=await prepareOriginalFieldInvestigationSupplement30({writeReport:false});
 assert.equal(report.languageCount,30);
 assert.equal(report.documentCount,30);
 assert.equal(report.completeDocuments,30);
 assert.equal(report.partialDocuments,0);
 assert.equal(report.uniqueDocumentIds,30);
 assert.equal(report.uniqueSourceIds,30);
 assert.equal(report.uniqueTexts,30);
 assert.equal(report.languages.length,30);
 assert.equal(report.languages.every(item=>item.documents===1&&item.completeDocuments===1),true);
 assert.equal(report.acquisitionSignals.scriptMismatches,0);
 assert.equal(report.acquisitionSignals.directionMismatches,0);
 assert.equal(report.privacy.sourceTextIncluded,false);
 assert.equal(report.privacy.documentIdsIncluded,false);
 assert.equal(report.gateEffect,"none");
 assert.equal(report.interpretation,"not-started");
 t.diagnostic("DATA-103 por idioma: "+JSON.stringify(report.languages.map(item=>({language:item.language,documents:item.documents,complete:item.completeDocuments,codePoints:item.codePoints,graphemes:item.graphemeClusters,textUnits:item.textUnits,unresolvedGraphemes:item.unresolvedGraphemes}))));
});
