import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { prepareOriginalWaterInfrastructureFieldnotes30 } from "../scripts/prepare-original-water-infrastructure-fieldnotes-30.mjs";
import { runCjkResidualMiner } from "../scripts/mine-cjk-residual-candidates.mjs";

const DIR=dirname(fileURLToPath(import.meta.url));
const DATA=resolve(DIR,"../data/original-written-water-infrastructure-fieldnotes-30/water-infrastructure-fieldnotes-data107.jsonl");

test("DATA-107 contiene 30 escritos originales, uno por idioma base, sin variantes simuladas",async()=>{
 const records=(await readFile(DATA,"utf8")).trimEnd().split("\n").map(JSON.parse);
 const catalog=await loadArea2SourceCorpusTargetCatalog();
 const expected=[...catalog.packages.keys()].sort();
 assert.equal(records.length,30);
 assert.equal(new Set(records.map(item=>item.variantTag)).size,30);
 assert.equal(new Set(records.map(item=>item.documentId)).size,30);
 assert.equal(new Set(records.map(item=>item.sourceId)).size,30);
 assert.equal(new Set(records.map(item=>item.text)).size,30);
 assert.deepEqual(records.map(item=>item.variantTag).sort(),expected);
 for(const item of records){
  assert.equal(item.baseLanguage,item.variantTag);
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

test("DATA-107 atraviesa acquireSourceText en 30/30 y deduplica contra DATA-30 y DATA-92–105",async t=>{
 const report=await prepareOriginalWaterInfrastructureFieldnotes30({writeReport:false});
 assert.equal(report.languageCount,30);
 assert.equal(report.targetTagCount,30);
 assert.equal(report.baseDocumentCount,30);
 assert.equal(report.regionalVariantDocumentCount,0);
 assert.equal(report.documentCount,30);
 assert.equal(report.completeDocuments,30);
 assert.equal(report.partialDocuments,0);
 assert.equal(report.uniqueDocumentIds,30);
 assert.equal(report.uniqueSourceIds,30);
 assert.equal(report.uniqueTexts,30);
 assert.equal(report.tags.length,30);
 assert.equal(report.languages.length,30);
 assert.equal(report.acquisitionSignals.scriptMismatches,0);
 assert.equal(report.acquisitionSignals.directionMismatches,0);
 assert.equal(report.privacy.sourceTextIncluded,false);
 assert.equal(report.privacy.sourceSurfacesIncluded,false);
 assert.equal(report.privacy.documentIdsIncluded,false);
 assert.equal(report.gateEffect,"none");
 assert.equal(report.interpretation,"not-started");
 t.diagnostic("DATA-107 adquisición: "+JSON.stringify({
  complete:report.completeDocuments,partial:report.partialDocuments,
  prior:report.priorDocumentCount,codePoints:report.acquisitionSignals.codePoints,
  graphemes:report.acquisitionSignals.graphemeClusters,
  textUnits:report.acquisitionSignals.textUnits,
  unresolved:report.acquisitionSignals.unresolvedGraphemes,
  perLanguage:report.languages.map(item=>({language:item.language,documents:item.documents,unresolved:item.unresolvedGraphemes}))
 }));
});

test("DATA-107 amplía la minería CJK sin mezclar corpus externos ni activar inserción automática",async()=>{
 const report=await runCjkResidualMiner({writeReport:false});
 assert.equal(report.sourceDocumentCount,421);
 const byLanguage=Object.fromEntries(report.languages.map(item=>[item.language,item]));
 assert.equal(byLanguage.zh.documents,285);
 assert.equal(byLanguage.ja.documents,68);
 assert.equal(byLanguage.th.documents,68);
 assert.equal(report.sourceFiles.some(file=>file.path==="data/original-written-water-infrastructure-fieldnotes-30/water-infrastructure-fieldnotes-data107.jsonl"),true);
  assert.equal(report.sourceFiles.some(file=>file.path==="data/original-written-community-service-stories-30/community-service-stories-data110.jsonl"),true);
  assert.equal(report.sourceFiles.some(file=>file.path==="data/original-written-community-archive-restoration-notes-30/community-archive-restoration-notes-data136.jsonl"),true);
 assert.equal(report.policy.automaticLexiconInsertion,false);
 assert.equal(report.policy.manualReviewRequired,true);
 assert.equal(report.privacy.fullSourceTextIncluded,false);
 assert.equal(report.privacy.documentIdsIncluded,false);
});
