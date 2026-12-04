import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { prepareOriginalOralHistorySupplement97 } from "../scripts/prepare-original-oral-history-supplement-97.mjs";
import { runCjkResidualMiner } from "../scripts/mine-cjk-residual-candidates.mjs";

const DIR=dirname(fileURLToPath(import.meta.url));
const DATA=resolve(DIR,"../data/original-written-oral-history-supplement-30/written-oral-history-supplement-data105.jsonl");

test("DATA-105 contiene 97 relatos originales y cubre exactamente 30 tags base + 67 regionales",async()=>{
 const records=(await readFile(DATA,"utf8")).trimEnd().split("\n").map(JSON.parse);
 const catalog=await loadArea2SourceCorpusTargetCatalog();
 const expected=new Map(catalog.targets.map(item=>[item.languageTag,item.baseLanguage]));
 assert.equal(records.length,97);
 assert.equal(new Set(records.map(item=>item.variantTag)).size,97);
 assert.equal(new Set(records.map(item=>item.documentId)).size,97);
 assert.equal(new Set(records.map(item=>item.sourceId)).size,97);
 assert.equal(new Set(records.map(item=>item.text)).size,97);
 assert.equal(records.filter(item=>item.variantTag===item.baseLanguage).length,30);
 assert.equal(records.filter(item=>item.variantTag!==item.baseLanguage).length,67);
 for(const [tag,language] of expected){
  const item=records.find(record=>record.variantTag===tag);
  assert.ok(item,tag);assert.equal(item.baseLanguage,language,tag);
 }
 for(const item of records){
  const paragraphs=item.text.split(/\r?\n\s*\r?\n/u);
  assert.equal(paragraphs.length,3,item.variantTag);
  assert.ok(Array.from(item.text).length>=150,item.variantTag);
  assert.ok(paragraphs.every(p=>Array.from(p).length>=35),item.variantTag);
  assert.equal(item.humanAuthored,false);
  assert.equal(item.thirdPartyContentUsed,false);
  assert.equal(item.translationSource,null);
  assert.equal(item.sharedSeedReference,null);
  assert.equal(item.goldStatus,"not-gold");
  assert.equal(item.productIntakeEligible,false);
 }
});

test("DATA-105 atraviesa acquireSourceText en 97/97, deduplica y no expone manuscritos",async(t)=>{
 const report=await prepareOriginalOralHistorySupplement97({writeReport:false});
 assert.equal(report.languageCount,30);
 assert.equal(report.targetTagCount,97);
 assert.equal(report.baseDocumentCount,30);
 assert.equal(report.regionalVariantDocumentCount,67);
 assert.equal(report.documentCount,97);
 assert.equal(report.completeDocuments,97);
 assert.equal(report.partialDocuments,0);
 assert.equal(report.uniqueDocumentIds,97);
 assert.equal(report.uniqueSourceIds,97);
 assert.equal(report.uniqueTexts,97);
 assert.equal(report.tags.length,97);
 assert.equal(report.languages.length,30);
 assert.equal(report.acquisitionSignals.scriptMismatches,0);
 assert.equal(report.acquisitionSignals.directionMismatches,0);
 assert.equal(report.privacy.sourceTextIncluded,false);
 assert.equal(report.privacy.sourceSurfacesIncluded,false);
 assert.equal(report.privacy.documentIdsIncluded,false);
 assert.equal(report.gateEffect,"none");
 assert.equal(report.interpretation,"not-started");
 t.diagnostic("DATA-105 adquisición: "+JSON.stringify({
  complete:report.completeDocuments,partial:report.partialDocuments,
  prior:report.priorDocumentCount,codePoints:report.acquisitionSignals.codePoints,
  graphemes:report.acquisitionSignals.graphemeClusters,textUnits:report.acquisitionSignals.textUnits,
  unresolved:report.acquisitionSignals.unresolvedGraphemes,
  perLanguage:report.languages.map(item=>({language:item.language,documents:item.documents,unresolved:item.unresolvedGraphemes}))
 }));
});

test("la minería CJK incorpora DATA-105/107/110/136 con partición documental y sin auto-inserción léxica",async()=>{
 const report=await runCjkResidualMiner({writeReport:false});
 assert.equal(report.sourceDocumentCount,421);
 const byLanguage=Object.fromEntries(report.languages.map(item=>[item.language,item]));
 assert.equal(byLanguage.zh.documents,285);
 assert.equal(byLanguage.ja.documents,68);
 assert.equal(byLanguage.th.documents,68);
 assert.equal(report.policy.automaticLexiconInsertion,false);
 assert.equal(report.policy.manualReviewRequired,true);
 assert.equal(report.privacy.fullSourceTextIncluded,false);
 assert.equal(report.privacy.documentIdsIncluded,false);
});
