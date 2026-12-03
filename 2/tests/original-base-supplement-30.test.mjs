import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { prepareOriginalBaseSupplement30 } from "../scripts/prepare-original-base-supplement-30.mjs";

const DIR=dirname(fileURLToPath(import.meta.url));
const DATA=resolve(DIR,"../data/original-written-base-supplement-30/written-base-supplement-30-data100.jsonl");

test("DATA-100 contiene 30 relatos originales, tres párrafos y cobertura exacta de idiomas base",async()=>{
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
  assert.equal(item.text.split(/\r?\n\s*\r?\n/u).length,3);
  assert.ok(Array.from(item.text).length>=150);
  assert.equal(item.humanAuthored,false);
  assert.equal(item.thirdPartyContentUsed,false);
  assert.equal(item.translationSource,null);
  assert.equal(item.sharedSeedReference,null);
  assert.equal(item.goldStatus,"not-gold");
 }
});

test("DATA-100 atraviesa acquireSourceText en los 30 idiomas y se deduplica frente a DATA-30 y DATA-92–99",async(t)=>{
 const report=await prepareOriginalBaseSupplement30({writeReport:false});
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
 const perLanguage=report.languages.map(item=>({
  language:item.language,documents:item.documents,complete:item.completeDocuments,
  codePoints:item.codePoints,graphemes:item.graphemeClusters,textUnits:item.textUnits,
  provisionalLexiconCandidates:item.provisionalLexiconCandidates,
  unresolvedGraphemes:item.unresolvedGraphemes,
  unresolvedPer1000:item.unresolvedGraphemesPer1000Graphemes
 }));
 t.diagnostic("DATA-100 por idioma (métricas del observador; no certifican naturalidad nativa): "+JSON.stringify({
  complete:report.completeDocuments,partial:report.partialDocuments,
  scriptMismatches:report.acquisitionSignals.scriptMismatches,
  directionMismatches:report.acquisitionSignals.directionMismatches,
  codePoints:report.acquisitionSignals.codePoints,
  graphemes:report.acquisitionSignals.graphemeClusters,
  textUnits:report.acquisitionSignals.textUnits,
  unresolvedGraphemes:report.acquisitionSignals.unresolvedGraphemes,
  languages:perLanguage
 }));
});
