import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildOwnSentenceSegmentationDraft, validateOwnSentenceSegmentationDraft } from "../scripts/create-own-sentence-segmentation-draft.mjs";

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
async function repositoryInputs(){
 const registry=JSON.parse(await readFile(resolve(ROOT,"data/own-language-packs/registry.json"),"utf8"));
 const manifests={};
 for(const entry of registry.packages)manifests[entry.baseLanguage]=JSON.parse(await readFile(resolve(ROOT,"data/own-language-packs",entry.manifestPath),"utf8"));
 return {registry,manifests};
}

test("crea dos muestras y cuatro spans candidatos por cada una de las 97 variantes",async()=>{
 const {registry,manifests}=await repositoryInputs();
 const result=buildOwnSentenceSegmentationDraft({registry,manifests});
 assert.equal(result.registry.languageCount,30);
 assert.equal(result.registry.variantCount,97);
 assert.equal(result.registry.totalSamples,194);
 assert.equal(result.registry.totalCandidateSentenceSpans,388);
 assert.equal(result.rows.length,194);
 assert.equal(result.registry.goldStatus,"not-gold");
 assert.equal(result.registry.empiricalCorpusStatus,"not-empirical-corpus");
 assert.equal(result.registry.packageIntegration,false);
 assert.equal(result.registry.gData30Effect,"none");
});

test("las muestras reconstruyen el texto y conservan spans y separadores UTF-16 exactos",async()=>{
 const {registry,manifests}=await repositoryInputs();
 const result=buildOwnSentenceSegmentationDraft({registry,manifests});
 const checked=validateOwnSentenceSegmentationDraft(result.text,result.registry,result.rows);
 assert.equal(checked.variantCount,97);
 assert.equal(checked.sampleCount,194);
 assert.equal(checked.sentenceSpanCount,388);
 for(const row of result.rows){
  assert.equal(row.text,row.segments.map(x=>x.text).join(""));
  for(const span of row.candidateSentenceSpans){
   assert.equal(row.text.slice(span.startUtf16,span.endUtf16),span.text);
  }
 }
});

test("mantiene Hant separado de Hans y registra Thai sin afirmación de frontera definitiva",async()=>{
 const {registry,manifests}=await repositoryInputs();
 const result=buildOwnSentenceSegmentationDraft({registry,manifests});
 const hans=result.rows.find(x=>x.variantTag==="zh-Hans");
 const hant=result.rows.find(x=>x.variantTag==="zh-Hant");
 const thai=result.rows.find(x=>x.baseLanguage==="th");
 assert.ok(hans&&hant&&thai);
 assert.notEqual(hans.text,hant.text);
 assert.ok(hant.scriptCodes.includes("Hani"));
 assert.equal(hant.writingSystem,"Hant");
 assert.ok(thai.candidateSentenceSpans.length===2);
 assert.ok(thai.segments.some(x=>x.kind==="separator"));
 assert.equal(thai.sentenceBoundaryReviewStatus,"pending-native-speaker-review");
 assert.equal(thai.sentenceBoundaryMethod,"assistant-authored-manual-boundary-candidate");
});

test("rechaza offsets alterados y evita cualquier promoción a gold",async()=>{
 const {registry,manifests}=await repositoryInputs();
 const result=buildOwnSentenceSegmentationDraft({registry,manifests});
 const altered=structuredClone(result.rows);
 altered[0].candidateSentenceSpans[0].endUtf16+=1;
 assert.throws(()=>validateOwnSentenceSegmentationDraft(
  altered.map(row=>JSON.stringify(row)).join("\n")+"\n",result.registry,altered
 ),/offset|spans|frontera/u);
 assert.throws(()=>validateOwnSentenceSegmentationDraft(result.text,{...result.registry,goldStatus:"gold"},result.rows),/borrador/u);
});

test("el archivo publicado y el índice coinciden exactamente con la generación determinista",async()=>{
 const {registry,manifests}=await repositoryInputs();
 const expected=buildOwnSentenceSegmentationDraft({registry,manifests});
 const directory=resolve(ROOT,"data/own-language-packs/drafts/sentence-segmentation-97-v0.1.0");
 const source=await readFile(resolve(directory,"samples.jsonl"),"utf8");
 const published=JSON.parse(await readFile(resolve(directory,"registry.json"),"utf8"));
 const actualRows=source.trimEnd().split("\\n").map(line=>JSON.parse(line));
 assert.deepEqual(actualRows,expected.rows);
 assert.deepEqual(published,expected.registry);
 assert.equal(actualRows.length,194);
 assert.equal(Buffer.byteLength(source,"utf8"),published.dataFileByteLength);
});
