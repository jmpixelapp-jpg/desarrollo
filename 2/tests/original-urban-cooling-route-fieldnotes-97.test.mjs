import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { prepareOriginalUrbanCoolingRouteFieldnotes97 } from "../scripts/prepare-original-urban-cooling-route-fieldnotes-97.mjs";
import { runCjkResidualMiner } from "../scripts/mine-cjk-residual-candidates.mjs";

const DIR=dirname(fileURLToPath(import.meta.url));
const DATA=resolve(DIR,"../data/original-written-urban-cooling-route-fieldnotes-97/urban-cooling-route-fieldnotes-data135.jsonl");
const DATASET_ID="AREA2-DATA135-ORIGINAL-URBAN-ECOLOGY-EXPLAINERS-97";

test("DATA-135 contiene 97 explicadores originales únicos con cobertura exacta 30/97",async()=>{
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
  assert.ok(item,tag);
  assert.equal(item.baseLanguage,language,tag);
 }
 for(const item of records){
  const paragraphs=item.text.split(/\r?\n\s*\r?\n/u);
  assert.equal(item.schemaVersion,"1.0.0",item.variantTag);
  assert.equal(item.datasetId,DATASET_ID,item.variantTag);
  assert.equal(item.family,"literary-corpus",item.variantTag);
  assert.equal(item.genre,"original-urban-cooling-route-fieldnote-135",item.variantTag);
  assert.equal(paragraphs.length,3,item.variantTag);
  assert.ok(Array.from(item.text).length>=150,item.variantTag);
  assert.ok(paragraphs.every(paragraph=>Array.from(paragraph).length>=35),item.variantTag);
  assert.equal(item.humanAuthored,false,item.variantTag);
  assert.equal(item.thirdPartyContentUsed,false,item.variantTag);
  assert.equal(item.translationSource,null,item.variantTag);
  assert.equal(item.sharedSeedReference,null,item.variantTag);
  assert.equal(item.goldStatus,"not-gold",item.variantTag);
  assert.equal(item.productIntakeEligible,false,item.variantTag);
  assert.equal(item.authorshipClass,"assistant-generated-original-project-writing",item.variantTag);
  assert.equal(item.origin,"project-created",item.variantTag);
  assert.equal(item.direction,["ar","ur","fa","he"].includes(item.baseLanguage)?"rtl":"ltr",item.variantTag);
 }
});

test("DATA-135 atraviesa acquireSourceText en 97/97, deduplica contra DATA-30 y DATA-92–107, y no publica superficies",async t=>{
 const report=await prepareOriginalUrbanCoolingRouteFieldnotes97({writeReport:false});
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
 assert.equal(report.priorDocumentCount,2989);
 assert.equal(report.acquisitionSignals.scriptMismatches,0);
 assert.equal(report.acquisitionSignals.directionMismatches,0);
 assert.equal(report.privacy.sourceTextIncluded,false);
 assert.equal(report.privacy.sourceSurfacesIncluded,false);
 assert.equal(report.privacy.documentIdsIncluded,false);
 assert.equal(report.privacy.individualTextHashesIncluded,false);
 assert.equal(report.provenance.humanAuthored,false);
 assert.equal(report.provenance.thirdPartyContentUsed,false);
 assert.equal(report.provenance.goldStatus,"not-gold");
 assert.equal(report.gateEffect,"none");
 assert.equal(report.interpretation,"not-started");
 t.diagnostic("DATA-135 acquisition: "+JSON.stringify({
  complete:report.completeDocuments,
  partial:report.partialDocuments,
  prior:report.priorDocumentCount,
  codePoints:report.acquisitionSignals.codePoints,
  graphemes:report.acquisitionSignals.graphemeClusters,
  textUnits:report.acquisitionSignals.textUnits,
  unresolvedGraphemes:report.acquisitionSignals.unresolvedGraphemes,
  unresolvedRuns:report.acquisitionSignals.unresolvedRuns,
  byLanguage:report.languages.map(item=>({
   language:item.language,
   documents:item.documents,
   complete:item.completeDocuments,
   codePoints:item.codePoints,
   graphemes:item.graphemeClusters,
   textUnits:item.textUnits,
   unresolvedGraphemes:item.unresolvedGraphemes,
   unresolvedRuns:item.unresolvedRuns
  }))
 }));
});

test("DATA-135 integra sus trece escritos CJK en la minería train/holdout sin auto-inserción léxica",async()=>{
 const report=await runCjkResidualMiner({writeReport:false});
 assert.equal(report.sourceDocumentCount,428);
 const byLanguage=Object.fromEntries(report.languages.map(item=>[item.language,item]));
 assert.equal(byLanguage.zh.documents,292);
 assert.equal(byLanguage.ja.documents,68);
 assert.equal(byLanguage.th.documents,68);
 assert.equal(report.sourceFiles.some(file=>file.path==="data/original-written-urban-cooling-route-fieldnotes-97/urban-cooling-route-fieldnotes-data135.jsonl"),true);
 assert.equal(report.policy.automaticLexiconInsertion,false);
 assert.equal(report.policy.manualReviewRequired,true);
 assert.equal(report.privacy.fullSourceTextIncluded,false);
 assert.equal(report.privacy.documentIdsIncluded,false);
});
