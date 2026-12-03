import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {loadArea2SourceCorpusTargetCatalog} from "../scripts/source-corpus-target-catalog.mjs";
import {prepareOriginalObservationalMemoirSupplement30} from "../scripts/prepare-original-observational-memoir-supplement-30.mjs";

const DIR=dirname(fileURLToPath(import.meta.url));
const DATA=resolve(DIR,"../data/original-written-memoir-supplement-30/written-memoir-supplement-30-data99.jsonl");

test("DATA-99 contiene 97 memorias originales de tres párrafos en 30 idiomas y 97 tags",async()=>{
 const source=(await readFile(DATA,"utf8")).trimEnd().split("\n");
 const records=source.map(JSON.parse);
 const catalog=await loadArea2SourceCorpusTargetCatalog();
 const targets=new Map(catalog.targets.map(target=>[target.languageTag,target]));
 assert.equal(records.length,97);
 assert.equal(new Set(records.map(record=>record.variantTag)).size,97);
 assert.equal(new Set(records.map(record=>record.documentId)).size,97);
 assert.equal(new Set(records.map(record=>record.sourceId)).size,97);
 assert.equal(new Set(records.map(record=>record.text)).size,97);
 assert.equal(new Set(records.map(record=>record.baseLanguage)).size,30);
 assert.equal(records.filter(record=>record.variantTag===record.baseLanguage).length,30);
 assert.equal(records.filter(record=>record.variantTag!==record.baseLanguage).length,67);
 for(const record of records){
  const target=targets.get(record.variantTag);
  assert.ok(target,record.variantTag);
  assert.equal(record.baseLanguage,target.baseLanguage);
  assert.ok(typeof record.scriptTag==="string"&&record.scriptTag.length>0);
  assert.ok(record.direction==="ltr"||record.direction==="rtl");
  assert.equal(record.datasetId,"AREA2-DATA99-ORIGINAL-OBSERVATIONAL-MEMOIR-SUPPLEMENT");
  assert.equal(record.interviewFormat,"three-paragraph-first-person-observational-memoir");
  assert.equal(record.genre,record.variantTag===record.baseLanguage
   ?"original-observational-memoir-1":"original-variant-observational-memoir-1");
  const paragraphs=record.text.split(/\r?\n\s*\r?\n/);
  assert.equal(paragraphs.length,3);
  assert.ok(paragraphs.every(paragraph=>paragraph.split(/\r?\n/).length===1&&Array.from(paragraph).length>=20));
  assert.ok(Array.from(record.text).length>=150);
  assert.equal(record.humanAuthored,false);
  assert.equal(record.thirdPartyContentUsed,false);
  assert.equal(record.goldStatus,"not-gold");
  assert.equal(record.productIntakeEligible,false);
  assert.equal(record.translationSource,null);
  assert.equal(record.sharedSeedReference,null);
 }
});

test("DATA-99 se adquiere en los 97 tags y se deduplica contra los 2.619 escritos anteriores",async t=>{
 const report=await prepareOriginalObservationalMemoirSupplement30({writeReport:false});
 assert.equal(report.languageCount,30);
 assert.equal(report.variantCount,97);
 assert.equal(report.documentCount,97);
 assert.equal(report.baseDocumentCount,30);
 assert.equal(report.regionalVariantDocumentCount,67);
 assert.equal(report.uniqueTextCount,97);
 assert.equal(report.priorDocumentCount,2619);
 assert.equal(report.completeDocuments,97);
 assert.equal(report.partialDocuments,0);
 assert.equal(report.languages.length,30);
 assert.equal(report.variants.length,97);
 assert.equal(report.variants.every(item=>item.documents===1&&item.completeDocuments===1&&item.partialDocuments===0),true);
 assert.equal(report.acquisitionSignals.scriptMismatches,0);
 assert.equal(report.acquisitionSignals.directionMismatches,0);
 assert.equal(report.privacy.sourceTextIncluded,false);
 assert.equal(report.privacy.sourceSurfacesIncluded,false);
 assert.equal(report.privacy.documentIdsIncluded,false);
 assert.equal(report.gateEffect,"none");
 assert.equal(report.interpretation,"not-started");
 const diagnostics=["zh","ja","th"].map(language=>{
  const item=report.languages.find(entry=>entry.language===language);
  assert.ok(item,"Falta diagnóstico para "+language);
  assert.ok(Number.isFinite(item.provisionalLexiconCandidates));
  assert.ok(Number.isFinite(item.unresolvedGraphemes));
  assert.ok(Number.isFinite(item.unresolvedGraphemesPercent));
  return {language,documents:item.documents,provisionalLexiconCandidates:item.provisionalLexiconCandidates,
   graphemeClusters:item.graphemeClusters,unresolvedGraphemes:item.unresolvedGraphemes,
   unresolvedGraphemesPercent:item.unresolvedGraphemesPercent};
 });
 t.diagnostic("Segmentación provisional DATA-99 (no equivale a reconocimiento semántico): "+JSON.stringify(diagnostics));
 const json=JSON.stringify(report);
 for(const field of ['"documentId"','"sourceId"','"surface"','"sourceText"','"text"'])assert.equal(json.includes(field),false);
});
