import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {loadArea2SourceCorpusTargetCatalog} from "../scripts/source-corpus-target-catalog.mjs";
import {prepareOriginalArgumentativeEssaySupplement30} from "../scripts/prepare-original-argumentative-essay-supplement-30.mjs";
const DIR=dirname(fileURLToPath(import.meta.url)),DATA=resolve(DIR,"../data/original-written-argumentative-essay-supplement-30/written-argumentative-essay-supplement-30-data97.jsonl");
test("DATA-97 contiene 97 ensayos argumentativos de dos párrafos para 30 idiomas y 97 tags",async()=>{
 const records=(await readFile(DATA,"utf8")).trimEnd().split("\n").map(JSON.parse);
 const catalog=await loadArea2SourceCorpusTargetCatalog(),targets=new Map(catalog.targets.map(x=>[x.languageTag,x]));
 assert.equal(records.length,97);assert.equal(new Set(records.map(x=>x.variantTag)).size,97);
 assert.equal(new Set(records.map(x=>x.documentId)).size,97);assert.equal(new Set(records.map(x=>x.sourceId)).size,97);
 assert.equal(new Set(records.map(x=>x.text)).size,97);assert.equal(new Set(records.map(x=>x.baseLanguage)).size,30);
 assert.equal(records.filter(x=>x.variantTag===x.baseLanguage).length,30);assert.equal(records.filter(x=>x.variantTag!==x.baseLanguage).length,67);
 for(const r of records){const target=targets.get(r.variantTag);assert.ok(target,r.variantTag);assert.equal(r.baseLanguage,target.baseLanguage);
  assert.equal(r.datasetId,"AREA2-DATA97-ORIGINAL-ARGUMENTATIVE-ESSAY-SUPPLEMENT");assert.equal(r.argumentFormat,"position-reason-counterpoint-and-practical-proposal");
  assert.equal(r.genre,r.variantTag===r.baseLanguage?"original-argumentative-essay-1":"original-variant-argumentative-essay-1");
  assert.equal(r.text.split(/\r?\n\s*\r?\n/).filter(x=>x.trim()).length,2);assert.ok(Array.from(r.text).length>=80);
  assert.equal(r.humanAuthored,false);assert.equal(r.thirdPartyContentUsed,false);assert.equal(r.goldStatus,"not-gold");
  assert.equal(r.productIntakeEligible,false);assert.equal(r.translationSource,null);assert.equal(r.sharedSeedReference,null);}
});
test("DATA-97 se adquiere en los 97 tags y se deduplica contra todos los inventarios anteriores",async t=>{
 const r=await prepareOriginalArgumentativeEssaySupplement30({writeReport:false});
 assert.equal(r.languageCount,30);assert.equal(r.variantCount,97);assert.equal(r.documentCount,97);
 assert.equal(r.baseDocumentCount,30);assert.equal(r.regionalVariantDocumentCount,67);assert.equal(r.uniqueTextCount,97);
 assert.equal(r.completeDocuments,97);assert.equal(r.partialDocuments,0);assert.equal(r.priorDocumentCount,2425);
 assert.equal(r.languages.length,30);assert.equal(r.variants.length,97);
 assert.equal(r.variants.every(x=>x.documents===1&&x.completeDocuments===1&&x.partialDocuments===0),true);
 assert.equal(r.acquisitionSignals.scriptMismatches,0);assert.equal(r.acquisitionSignals.directionMismatches,0);
 assert.equal(r.privacy.sourceTextIncluded,false);assert.equal(r.privacy.sourceSurfacesIncluded,false);assert.equal(r.privacy.documentIdsIncluded,false);
 assert.equal(r.gateEffect,"none");assert.equal(r.interpretation,"not-started");
 const lexicalDiagnostics=["zh","ja","th"].map(language=>{
  const item=r.languages.find(entry=>entry.language===language);
  assert.ok(item, "Falta diagnóstico para "+language);
  assert.ok(Number.isFinite(item.provisionalLexiconCandidates));
  assert.ok(Number.isFinite(item.unresolvedGraphemes));
  assert.ok(Number.isFinite(item.unresolvedGraphemesPercent));
  return {language,documents:item.documents,provisionalLexiconCandidates:item.provisionalLexiconCandidates,
   graphemeClusters:item.graphemeClusters,unresolvedGraphemes:item.unresolvedGraphemes,
   unresolvedGraphemesPercent:item.unresolvedGraphemesPercent};
 });
 t.diagnostic("Segmentación provisional (no equivale a reconocimiento semántico): "+JSON.stringify(lexicalDiagnostics));
 const json=JSON.stringify(r);for(const field of ['"documentId"','"sourceId"','"surface"','"sourceText"','"text"'])assert.equal(json.includes(field),false);
});
