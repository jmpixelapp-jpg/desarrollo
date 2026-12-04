import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { prepareOriginalCommunityServiceStories30 } from "../scripts/prepare-original-community-service-stories-30.mjs";
import { auditOwnedWrittenCorpus } from "../scripts/audit-owned-written-corpus.mjs";

const DIR=dirname(fileURLToPath(import.meta.url));
const DATA=resolve(DIR,"../data/original-written-community-service-stories-30/community-service-stories-data110.jsonl");

test("DATA-110 aporta 30 escritos originales con escenarios distintos y sin semilla traducida",async()=>{
 const bytes=await readFile(DATA);
 const records=bytes.toString("utf8").trimEnd().split("\n").map(JSON.parse);
 const catalog=await loadArea2SourceCorpusTargetCatalog();
 const languages=[...catalog.packages.keys()];
 assert.equal(records.length,30);
 assert.equal(new Set(records.map(item=>item.baseLanguage)).size,30);
 assert.equal(new Set(records.map(item=>item.variantTag)).size,30);
 assert.equal(new Set(records.map(item=>item.documentId)).size,30);
 assert.equal(new Set(records.map(item=>item.sourceId)).size,30);
 assert.equal(new Set(records.map(item=>item.text)).size,30);
 assert.deepEqual(records.map(item=>item.baseLanguage),languages);
 for(const item of records){
  const paragraphs=item.text.split(/\r?\n\s*\r?\n/u);
  assert.equal(item.baseLanguage,item.variantTag);
  assert.equal(paragraphs.length,3,item.baseLanguage);
  assert.ok(Array.from(item.text).length>=180,item.baseLanguage);
  assert.ok(paragraphs.every(p=>Array.from(p).length>=35),item.baseLanguage);
  assert.equal(item.humanAuthored,false);
  assert.equal(item.thirdPartyContentUsed,false);
  assert.equal(item.translationSource,null);
  assert.equal(item.sharedSeedReference,null);
  assert.equal(item.goldStatus,"not-gold");
  assert.equal(item.productIntakeEligible,false);
  assert.equal(item.baseWritingStatus,"original-base-language-draft");
 }
});

test("DATA-110 atraviesa el extractor real en 30/30 y la auditoría global no detecta colisiones",async t=>{
 const bytes=await readFile(DATA);
 const report=await prepareOriginalCommunityServiceStories30({writeReport:false});
 assert.equal(report.languageCount,30);
 assert.equal(report.targetTagCount,30);
 assert.equal(report.documentCount,30);
 assert.equal(report.completeDocuments,30);
 assert.equal(report.partialDocuments,0);
 assert.equal(report.uniqueDocumentIds,30);
 assert.equal(report.uniqueSourceIds,30);
 assert.equal(report.uniqueTexts,30);
 assert.equal(report.languages.length,30);
 assert.equal(report.languages.every(item=>item.documents===1&&item.completeDocuments===1&&item.partialDocuments===0),true);
 assert.equal(report.acquisitionSignals.scriptMismatches,0);
 assert.equal(report.acquisitionSignals.directionMismatches,0);
 assert.equal(report.acquisitionSignals.orthographicMarkCoverage.status,"complete");
 assert.equal(report.acquisitionSignals.orthographicMarkCoverage.rtlPartialDocuments,0);
 assert.equal(report.acquisitionSignals.orthographicMarkCoverage.indicPartialDocuments,0);
 assert.equal(report.acquisitionSignals.rtlOrthographicMarks.byStatus.complete,4);
 assert.equal(report.acquisitionSignals.rtlOrthographicMarks.byStatus.notApplicable,26);
 assert.equal(report.acquisitionSignals.indicOrthographicMarks.byStatus.complete,3);
 assert.equal(report.acquisitionSignals.indicOrthographicMarks.byStatus.notApplicable,27);
 for(const key of ["rtlOrthographicMarks","indicOrthographicMarks"]){
  const total=report.acquisitionSignals[key];
  assert.equal(Object.values(total.byStatus).reduce((sum,value)=>sum+value,0),30,key);
  assert.equal(total.byStatus.unavailable,0,key);
  assert.equal(total.byStatus.partial,0,key);
  assert.equal(total.attachedMarkCount+total.unattachedMarkCount,total.markCount,key);
  assert.equal(Object.values(total.familyCounts).reduce((sum,value)=>sum+value,0),total.markCount,key);
  for(const language of report.languages){
   assert.equal(Object.values(language[key].byStatus).reduce((sum,value)=>sum+value,0),1,key+":"+language.language);
   assert.equal(language[key].byStatus.unavailable,0,key+":"+language.language);
   assert.equal(language[key].attachedMarkCount+language[key].unattachedMarkCount,language[key].markCount);
   assert.equal(Object.values(language[key].familyCounts).reduce((sum,value)=>sum+value,0),language[key].markCount);
  }
 }
 assert.equal(report.languages.find(item=>item.language==="ar").rtlOrthographicMarks.byStatus.complete,1);
 assert.equal(report.languages.find(item=>item.language==="hi").indicOrthographicMarks.byStatus.complete,1);
 assert.equal(report.languages.find(item=>item.language==="en").rtlOrthographicMarks.byStatus.notApplicable,1);
 assert.equal(report.datasetSha256,createHash("sha256").update(bytes).digest("hex"));
 assert.equal(report.globalDocumentsAfterBatch,report.priorGlobalDocuments+30);
 assert.equal(report.privacy.sourceTextIncluded,false);
 assert.equal(report.privacy.sourceSurfacesIncluded,false);
 assert.equal(report.privacy.documentIdsIncluded,false);
 assert.equal(report.privacy.sourceIdsIncluded,false);
 assert.equal(report.privacy.textHashesIncluded,false);
 assert.equal(report.gateEffect,"none");
 assert.equal(report.interpretation,"not-started");
 const audit=await auditOwnedWrittenCorpus({writeReport:false,acquireDocuments:false});
 assert.equal(audit.status,"passed");
 assert.equal(audit.totalDocuments,report.globalDocumentsAfterBatch);
 assert.equal(audit.uniqueTexts,audit.totalDocuments);
 t.diagnostic("DATA-110 adquisición: "+JSON.stringify({
  complete:report.completeDocuments,partial:report.partialDocuments,
  prior:report.priorGlobalDocuments,global:report.globalDocumentsAfterBatch,
  datasetSha256:report.datasetSha256,datasetBytes:report.datasetBytes,
  codePoints:report.acquisitionSignals.codePoints,
  graphemes:report.acquisitionSignals.graphemeClusters,
  textUnits:report.acquisitionSignals.textUnits,
  unresolved:report.acquisitionSignals.unresolvedGraphemes,
  scriptMismatches:report.acquisitionSignals.scriptMismatches,
  directionMismatches:report.acquisitionSignals.directionMismatches,
  perLanguage:report.languages.map(item=>({language:item.language,documents:item.documents,complete:item.completeDocuments,unresolved:item.unresolvedGraphemes}))
 }));
});
