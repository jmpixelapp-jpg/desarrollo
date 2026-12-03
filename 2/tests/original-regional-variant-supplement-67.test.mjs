import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { prepareOriginalRegionalVariantSupplement67 } from "../scripts/prepare-original-regional-variant-supplement-67.mjs";

const DIR=dirname(fileURLToPath(import.meta.url));
const DATA=resolve(DIR,"../data/original-written-regional-field-supplement-30/written-regional-field-supplement-data104.jsonl");

test("DATA-104 contiene 67 escritos regionales originales, uno por tag no base",async()=>{
 const records=(await readFile(DATA,"utf8")).trimEnd().split("\n").map(JSON.parse);
 const catalog=await loadArea2SourceCorpusTargetCatalog();
 const expected=catalog.targets.filter(item=>item.languageTag!==item.baseLanguage);
 assert.equal(records.length,67);
 assert.equal(new Set(records.map(item=>item.variantTag)).size,67);
 assert.equal(new Set(records.map(item=>item.documentId)).size,67);
 assert.equal(new Set(records.map(item=>item.sourceId)).size,67);
 assert.equal(new Set(records.map(item=>item.text)).size,67);
 for(const target of expected) assert.equal(records.filter(item=>item.variantTag===target.languageTag&&item.baseLanguage===target.baseLanguage).length,1,target.languageTag);
 for(const item of records){
  assert.notEqual(item.variantTag,item.baseLanguage);
  const paragraphs=item.text.split(/\r?\n\s*\r?\n/u);
  assert.equal(paragraphs.length,3,item.variantTag);
  assert.ok(Array.from(item.text).length>=150,item.variantTag);
  assert.ok(paragraphs.every(p=>Array.from(p).length>=35),item.variantTag);
  assert.equal(item.variantWritingStatus,"original-variant-specific-draft");
  assert.equal(item.humanAuthored,false);
  assert.equal(item.thirdPartyContentUsed,false);
  assert.equal(item.translationSource,null);
  assert.equal(item.sharedSeedReference,null);
  assert.equal(item.goldStatus,"not-gold");
 }
});

test("DATA-104 adquiere los 67 tags regionales y deduplica contra DATA-30 y DATA-92–103",async(t)=>{
 const report=await prepareOriginalRegionalVariantSupplement67({writeReport:false});
 assert.equal(report.languageCount,30);
 assert.equal(report.variantCount,67);
 assert.equal(report.documentCount,67);
 assert.equal(report.completeDocuments,67);
 assert.equal(report.partialDocuments,0);
 assert.equal(report.uniqueDocumentIds,67);
 assert.equal(report.uniqueSourceIds,67);
 assert.equal(report.uniqueTexts,67);
 assert.equal(report.variants.length,67);
 assert.equal(report.variants.every(item=>item.documents===1&&item.completeDocuments===1),true);
 assert.equal(report.acquisitionSignals.scriptMismatches,0);
 assert.equal(report.acquisitionSignals.directionMismatches,0);
 assert.equal(report.privacy.sourceTextIncluded,false);
 assert.equal(report.privacy.documentIdsIncluded,false);
 assert.equal(report.gateEffect,"none");
 assert.equal(report.interpretation,"not-started");
 t.diagnostic("DATA-104 por variante: "+JSON.stringify(report.variants.map(item=>({language:item.language,variantTag:item.variantTag,complete:item.completeDocuments,codePoints:item.codePoints,graphemes:item.graphemeClusters,textUnits:item.textUnits,unresolvedGraphemes:item.unresolvedGraphemes}))));
});
