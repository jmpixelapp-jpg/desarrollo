import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { prepareOriginalCommunityArchiveNotes30 } from "../scripts/prepare-original-community-archive-notes-30.mjs";

const DIR=dirname(fileURLToPath(import.meta.url));
const INTEGRATED=resolve(DIR,"../data/original-written-community-archive-notes-30/community-archive-notes-data115.jsonl");
const STAGED_CJK=resolve(DIR,"../data/staged-community-archive-notes-cjk-30/community-archive-notes-cjk-data115-pending.jsonl");
const INTEGRATED_REGISTRY=resolve(DIR,"../data/original-written-community-archive-notes-30/registry.json");
const STAGED_REGISTRY=resolve(DIR,"../data/staged-community-archive-notes-cjk-30/registry.json");
const EXPECTED_SCRIPT=Object.freeze({
 en:"Latn",zh:"Hans",es:"Latn",fr:"Latn",de:"Latn",ru:"Cyrl",ja:"Jpan",
 pt:"Latn",it:"Latn",ar:"Arab",ko:"Kore",nl:"Latn",hi:"Deva",bn:"Beng",
 ur:"Arab",tr:"Latn",pl:"Latn",sv:"Latn",fa:"Arab",id:"Latn",vi:"Latn",
 el:"Grek",he:"Hebr",uk:"Cyrl",ro:"Latn",cs:"Latn",th:"Thai",da:"Latn",
 no:"Latn",ta:"Taml"
});
const RTL=new Set(["ar","ur","fa","he"]);
const CJK=["ja","th","zh"];

async function readRows(path){
 return (await readFile(path,"utf8")).trimEnd().split("\n").map(JSON.parse);
}

test("DATA-115 separa 27 textos integrables de tres CJK pendientes sin simular variantes",async()=>{
 const integrated=await readRows(INTEGRATED);
 const staged=await readRows(STAGED_CJK);
 const integratedRegistry=JSON.parse(await readFile(INTEGRATED_REGISTRY,"utf8"));
 const stagedRegistry=JSON.parse(await readFile(STAGED_REGISTRY,"utf8"));
 const rows=[...integrated,...staged];
 const catalog=await loadArea2SourceCorpusTargetCatalog();
 const expected=[...catalog.packages.keys()].sort();
 assert.equal(integrated.length,27);
 assert.equal(staged.length,3);
 assert.equal(rows.length,30);
 assert.equal(new Set(rows.map(row=>row.variantTag)).size,30);
 assert.equal(new Set(rows.map(row=>row.documentId)).size,30);
 assert.equal(new Set(rows.map(row=>row.sourceId)).size,30);
 assert.equal(new Set(rows.map(row=>row.text)).size,30);
 assert.deepEqual(rows.map(row=>row.variantTag).sort(),expected);
 assert.deepEqual(staged.map(row=>row.baseLanguage).sort(),CJK);
 assert.ok(integrated.every(row=>!CJK.includes(row.baseLanguage)));
 assert.equal(integratedRegistry.datasetId,"AREA2-DATA115-ORIGINAL-COMMUNITY-ARCHIVE-NOTES-30");
 assert.equal(integratedRegistry.documentCount,27);
 assert.equal(integratedRegistry.languageCount,27);
 assert.equal(integratedRegistry.provenance.humanAuthored,false);
 assert.equal(integratedRegistry.provenance.productIntakeEligible,false);
 assert.equal(integratedRegistry.separation.cjkDocumentsStaged,3);
 assert.equal(integratedRegistry.acquisition.documentsAcquired,30);
 assert.equal(stagedRegistry.documentCount,3);
 assert.deepEqual(stagedRegistry.targetTags,["zh","ja","th"]);
 assert.equal(stagedRegistry.status,"staged-pending-cjk-miner-source-registration");
 assert.equal(stagedRegistry.separation.globalOwnedWrittenInventoryIncluded,false);
 assert.equal(stagedRegistry.separation.cjkResidualMinerRegistered,false);
 assert.equal(stagedRegistry.provenance.humanAuthored,false);
 for(const row of rows){
  assert.equal(row.baseLanguage,row.variantTag);
  assert.equal(row.scriptTag,EXPECTED_SCRIPT[row.baseLanguage]);
  assert.equal(row.direction,RTL.has(row.baseLanguage)?"rtl":"ltr");
  const paragraphs=row.text.split(/\r?\n\s*\r?\n/u);
  assert.equal(paragraphs.length,3,row.variantTag);
  assert.ok(paragraphs.every(part=>Array.from(part).length>=45),row.variantTag);
  assert.equal(row.humanAuthored,false);
  assert.equal(row.thirdPartyContentUsed,false);
  assert.equal(row.translationSource,null);
  assert.equal(row.sharedSeedReference,null);
  assert.equal(row.goldStatus,"not-gold");
  assert.equal(row.productIntakeEligible,false);
  assert.equal(row.baseWritingStatus,"original-base-language-draft");
 }
});

test("DATA-115 adquiere 30/30, integra 27, deja CJK en staging y no eleva las puertas DATA-30",async t=>{
 const report=await prepareOriginalCommunityArchiveNotes30({writeReport:false});
 assert.equal(report.languageCount,30);
 assert.equal(report.targetTagCount,30);
 assert.equal(report.regionalVariantDocumentCount,0);
 assert.equal(report.documentCount,30);
 assert.equal(report.integratedDocumentCount,27);
 assert.equal(report.stagedCjkDocumentCount,3);
 assert.equal(report.stagingStatus,"pending-cjk-miner-source-registration");
 assert.equal(report.completeDocuments,30);
 assert.equal(report.partialDocuments,0);
 assert.equal(report.uniqueDocumentIds,30);
 assert.equal(report.uniqueSourceIds,30);
 assert.equal(report.uniqueTexts,30);
 assert.equal(report.languages.length,30);
 assert.equal(report.acquisition.scriptMismatches,0);
 assert.equal(report.acquisition.directionMismatches,0);
 assert.equal(report.globalInventoryLanguages,30);
 assert.equal(report.globalInventoryTags,97);
 assert.equal(report.globalInventoryDocuments,report.previousGlobalDocuments+27);
 assert.equal(report.privacy.sourceTextIncluded,false);
 assert.equal(report.privacy.sourceSurfacesIncluded,false);
 assert.equal(report.privacy.documentIdsIncluded,false);
 assert.equal(report.privacy.sourceIdsIncluded,false);
 assert.equal(report.privacy.individualTextHashesIncluded,false);
 assert.equal(report.gateEffect,"none");
 assert.equal(report.interpretation,"not-started");
 t.diagnostic("DATA-115: "+JSON.stringify({
  documents:report.completeDocuments+"/"+report.documentCount,
  integrated:report.integratedDocumentCount,
  stagedCjk:report.stagedCjkDocumentCount,
  stagingStatus:report.stagingStatus,
  globalInventory:report.globalInventoryDocuments,
  previous:report.previousGlobalDocuments,
  codePoints:report.acquisition.codePoints,
  graphemes:report.acquisition.graphemes,
  textUnits:report.acquisition.textUnits,
  unresolvedGraphemes:report.acquisition.unresolvedGraphemes,
  byLanguage:report.languages.map(item=>({
   language:item.language,corpusStatus:item.corpusStatus,documents:item.documents,
   codePoints:item.codePoints,graphemes:item.graphemes,
   textUnits:item.textUnits,unresolvedGraphemes:item.unresolvedGraphemes
  }))
 }));
});
