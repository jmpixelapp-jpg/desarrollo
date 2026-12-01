import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildOwnWordSegmentationDraft, validateWordSegmentationDraftText } from "../scripts/create-own-word-segmentation-draft.mjs";

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");

async function repositoryInputs(){
 const master=JSON.parse(await readFile(resolve(ROOT,"data/own-language-packs/registry.json"),"utf8"));
 const manifests={};
 for(const entry of master.packages){
  manifests[entry.baseLanguage]=JSON.parse(await readFile(resolve(ROOT,"data/own-language-packs",entry.manifestPath),"utf8"));
 }
 return {registry:master,manifests};
}

test("crea dos sondas candidatas por cada una de las 97 variantes de 30 idiomas",async()=>{
 const {registry,manifests}=await repositoryInputs();
 const result=buildOwnWordSegmentationDraft({registry,manifests});
 assert.equal(result.registry.languageCount,30);
 assert.equal(result.registry.variantCount,97);
 assert.equal(result.registry.samplesPerVariant,2);
 assert.equal(result.registry.totalSamples,194);
 assert.equal(result.rows.length,194);
 assert.equal(result.registry.goldStatus,"not-gold");
 assert.equal(result.registry.empiricalCorpusStatus,"not-empirical-corpus");
 assert.equal(result.registry.packageIntegration,false);
 assert.equal(result.registry.gData30Effect,"none");
});

test("cada span candidato reconstruye texto y límites UTF-16 exactamente",async()=>{
 const {registry,manifests}=await repositoryInputs();
 const result=buildOwnWordSegmentationDraft({registry,manifests});
 const checked=validateWordSegmentationDraftText(result.text,result.registry,result.rows);
 assert.equal(checked.variantCount,97);
 assert.equal(checked.sampleCount,194);
 for(const row of checked.rows){
  assert.equal(row.text,row.segments.map(segment=>segment.text).join(""));
  for(const span of row.candidateWordSpans){
   assert.equal(row.text.slice(span.startUtf16,span.endUtf16),span.text);
  }
 }
});

test("no permite convertir una propuesta en gold ni alterar offsets",async()=>{
 const {registry,manifests}=await repositoryInputs();
 const result=buildOwnWordSegmentationDraft({registry,manifests});
 const altered=structuredClone(result.rows);
 altered[0].candidateWordBoundariesUtf16=[0,1];
 assert.throws(()=>validateWordSegmentationDraftText(
  altered.map(row=>JSON.stringify(row)).join("\n")+"\n",result.registry,altered
 ),/no coincide|reconstruyen|no coinciden/u);
 const fakeRegistry={...result.registry,goldStatus:"gold"};
 assert.throws(()=>validateWordSegmentationDraftText(result.text,fakeRegistry,result.rows),/borrador/u);
});

test("los archivos publicados coinciden con la generación reproducible y SHA-256",async()=>{
 const {registry,manifests}=await repositoryInputs();
 const expected=buildOwnWordSegmentationDraft({registry,manifests});
 const directory=resolve(ROOT,"data/own-language-packs/drafts/word-segmentation-97-v0.1.0");
 const source=await readFile(resolve(directory,"samples.jsonl"),"utf8");
 const published=JSON.parse(await readFile(resolve(directory,"registry.json"),"utf8"));
 assert.equal(source,expected.text);
 assert.deepEqual(published,expected.registry);
 assert.equal(Buffer.byteLength(source,"utf8"),published.dataFileByteLength);
 assert.equal(Buffer.from(source,"utf8").length,published.dataFileByteLength);
});
