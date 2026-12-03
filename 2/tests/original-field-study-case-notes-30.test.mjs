import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {loadArea2SourceCorpusTargetCatalog} from "../scripts/source-corpus-target-catalog.mjs";
import {prepareOriginalFieldStudyCaseNotes30} from "../scripts/prepare-original-field-study-case-notes-30.mjs";

const DIR=dirname(fileURLToPath(import.meta.url));
const DATA=resolve(DIR,"../data/original-written-field-case-supplement-30/written-field-case-supplement-30-data106.jsonl");

test("DATA-106 contiene 97 notas de caso originales de tres párrafos en 30 idiomas y 97 tags",async()=>{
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
  assert.equal(typeof record.documentId,"string");
  assert.ok(record.documentId.trim().length>0);
  assert.equal(typeof record.sourceId,"string");
  assert.ok(record.sourceId.trim().length>0);
  assert.ok(Number.isSafeInteger(record.revision)&&record.revision>=1);
  assert.ok(typeof record.scriptTag==="string"&&record.scriptTag.length>0);
  assert.ok(record.direction==="ltr"||record.direction==="rtl");
  assert.equal(record.datasetId,"AREA2-DATA106-ORIGINAL-FIELD-STUDY-CASE-NOTES");
  assert.equal(record.fieldCaseFormat,"three-paragraph-controlled-observation-case-note");
  assert.equal(record.genre,record.variantTag===record.baseLanguage
   ?"original-field-study-case-note-1":"original-variant-field-study-case-note-1");
  const paragraphs=record.text.split(/\r?\n\s*\r?\n/);
  assert.equal(paragraphs.length,3);
  assert.ok(paragraphs.every(paragraph=>paragraph.split(/\r?\n/).length===1&&Array.from(paragraph).length>=25));
  assert.ok(Array.from(record.text).length>=150);
  assert.equal(record.humanAuthored,false);
  assert.equal(record.thirdPartyContentUsed,false);
  assert.equal(record.goldStatus,"not-gold");
  assert.equal(record.productIntakeEligible,false);
  assert.equal(record.translationSource,null);
  assert.equal(record.sharedSeedReference,null);
 }
});

test("DATA-106 se adquiere en los 97 tags y se deduplica contra los 2.959 escritos anteriores",async t=>{
 const report=await prepareOriginalFieldStudyCaseNotes30({writeReport:false});
 assert.equal(report.languageCount,30);
 assert.equal(report.variantCount,97);
 assert.equal(report.documentCount,97);
 assert.equal(report.baseDocumentCount,30);
 assert.equal(report.regionalVariantDocumentCount,67);
 assert.equal(report.uniqueTextCount,97);
 assert.equal(report.priorDocumentCount,2959);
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
 t.diagnostic("Segmentación provisional DATA-106 (no equivale a reconocimiento semántico): "+JSON.stringify(diagnostics));
 const json=JSON.stringify(report);
 for(const field of ['"documentId"','"sourceId"','"surface"','"sourceText"','"text"'])assert.equal(json.includes(field),false);
});
