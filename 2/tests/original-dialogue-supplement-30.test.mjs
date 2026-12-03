import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {loadArea2SourceCorpusTargetCatalog} from "../scripts/source-corpus-target-catalog.mjs";
import {prepareOriginalDialogueSupplement30} from "../scripts/prepare-original-dialogue-supplement-30.mjs";
const DIR=dirname(fileURLToPath(import.meta.url));
const DATA=resolve(DIR,"../data/original-written-dialogue-supplement-30/written-dialogue-supplement-30-data93.jsonl");
test("DATA-93 contiene un diálogo independiente por cada uno de los 97 tags",async()=>{
 const records=(await readFile(DATA,"utf8")).trimEnd().split("\n").map(JSON.parse);
 const catalog=await loadArea2SourceCorpusTargetCatalog(),targets=new Map(catalog.targets.map(x=>[x.languageTag,x]));
 assert.equal(records.length,97);assert.equal(new Set(records.map(x=>x.variantTag)).size,97);
 assert.equal(new Set(records.map(x=>x.documentId)).size,97);assert.equal(new Set(records.map(x=>x.sourceId)).size,97);
 assert.equal(new Set(records.map(x=>x.text)).size,97);assert.equal(new Set(records.map(x=>x.baseLanguage)).size,30);
 assert.equal(records.filter(x=>x.variantTag===x.baseLanguage).length,30);assert.equal(records.filter(x=>x.variantTag!==x.baseLanguage).length,67);
 for(const r of records){const t=targets.get(r.variantTag);assert.ok(t,r.variantTag);assert.equal(r.baseLanguage,t.baseLanguage);
  assert.equal(r.family,"dialogue-corpus");assert.equal(r.genre,r.variantTag===r.baseLanguage?"original-dialogue-entry-4":"original-variant-dialogue-entry-4");
  assert.equal(r.text.split(/\r?\n\s*\r?\n/).filter(x=>x.trim()).length,2);assert.ok(Array.from(r.text).length>=40);
  assert.equal(r.humanAuthored,false);assert.equal(r.thirdPartyContentUsed,false);assert.equal(r.goldStatus,"not-gold");
  assert.equal(r.productIntakeEligible,false);assert.equal(r.translationSource,null);assert.equal(r.sharedSeedReference,null);}
});
test("DATA-93 se adquiere en 97 tags y el informe no expone textos",async()=>{
 const r=await prepareOriginalDialogueSupplement30({writeReport:false});
 assert.equal(r.languageCount,30);assert.equal(r.variantCount,97);assert.equal(r.documentCount,97);
 assert.equal(r.baseDocumentCount,30);assert.equal(r.regionalVariantDocumentCount,67);assert.equal(r.uniqueTextCount,97);
 assert.equal(r.completeDocuments,97);assert.equal(r.partialDocuments,0);assert.equal(r.languages.length,30);assert.equal(r.variants.length,97);
 assert.equal(r.variants.every(x=>x.documents===1&&x.completeDocuments===1&&x.partialDocuments===0),true);
 assert.equal(r.acquisitionSignals.scriptMismatches,0);assert.equal(r.acquisitionSignals.directionMismatches,0);
 assert.equal(r.privacy.sourceTextIncluded,false);assert.equal(r.privacy.sourceSurfacesIncluded,false);assert.equal(r.privacy.documentIdsIncluded,false);
 assert.equal(r.gateEffect,"none");assert.equal(r.interpretation,"not-started");
 const serialized=JSON.stringify(r);for(const field of ['"documentId"','"sourceId"','"surface"','"sourceText"','"text"'])assert.equal(serialized.includes(field),false);
});
