import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildOwnRegionalLexiconDraft } from "../scripts/create-own-regional-lexicon-draft.mjs";
import { validateLanguageLexiconJsonl } from "../dist/language-lexicon-jsonl.js";

const concepts = [
  ["HOME","casa","noun"],["WATER","agua","noun"],["TREE","árbol","noun"],["RIVER","río","noun"],
  ["BOOK","libro","noun"],["WRITE","escribir","verb"],["READ","leer","verb"],["NIGHT","noche","noun"],
  ["FRIEND","amigo","noun"],["LIGHT","luz","noun"],["ROAD","camino","noun"],["MEMORY","memoria","noun"],
  ["RAIN","lluvia","noun"],["WINDOW","ventana","noun"],["VOICE","voz","noun"],["JOURNEY","viaje","noun"]
];
const languageCodes = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const families = [
  "orthography-unicode","grapheme-segmentation","word-segmentation","sentence-segmentation",
  "lexicon","morphology","syntax","punctuation-typography","names-transliteration",
  "regional-variation","literary-corpus","dialogue-corpus","gold-evaluation","ocr-reference"
];

function fixture() {
  const packages = languageCodes.map((baseLanguage)=>({baseLanguage,manifestPath:"unused"}));
  let remaining=67;
  const manifests={};
  const sourceTexts={};
  for(let i=0;i<packages.length;i++){
    const code=packages[i].baseLanguage;
    const additional=Math.min(i<7?3:2,remaining);
    remaining-=additional;
    const tags=[code,...Array.from({length:additional},(_,n)=>code+"-R"+(n+1))];
    manifests[code]={baseLanguage:code,targetVariantTags:tags,resources:[]};
    const rows=concepts.map(([conceptId,glossEs,partOfSpeech],n)=>({
      schemaVersion:"1.0.0",entryId:code+"-"+n,conceptId,languageTag:code,variantTag:code,
      lemma:"lemma-"+code+"-"+n,partOfSpeech,glossEs,definitionEs:"definición original "+n,
      authorship:"project-original-ai-assisted-draft",sourcePolicy:"no-third-party-dataset-used",
      reviewStatus:"pending-native-speaker-review"
    }));
    sourceTexts[code]={text:rows.map(JSON.stringify).join("\n")+"\n",resourceId:"core-"+code};
  }
  assert.equal(remaining,0);
  return {registry:{registryId:"OWN-LANGUAGE-PACKS-30",requiredLanguageCount:30,packages},manifests,sourceTexts};
}

test("crea 16 conceptos para cada una de las 67 variantes no-base sin afirmar regionalismos",()=>{
  const result=buildOwnRegionalLexiconDraft(fixture());
  assert.equal(result.registry.baseLanguageCount,30);
  assert.equal(result.registry.variantCount,67);
  assert.equal(result.registry.totalRecords,1072);
  assert.equal(result.files.reduce((s,f)=>s+f.recordCount,0),1072);
  assert.equal(result.registry.regionalFormDifferenceClaimed,false);
  assert.equal(result.registry.empiricalStatus,"not-empirical-corpus");
  assert.ok(result.registry.variants.every(v=>v.regionalFormDifferenceClaimed===false));
  assert.ok(result.files.every(f=>f.sha256.length===64&&f.byteLength>0));
});

test("los datos generados pasan el contrato léxico por variante y conservan revisión pendiente",()=>{
  const result=buildOwnRegionalLexiconDraft(fixture());
  const all=result.files.flatMap(f=>f.content.trim().split("\n").map(JSON.parse));
  assert.equal(all.length,1072);
  assert.ok(all.every(x=>x.authorship==="assistant-generated-original-draft"));
  assert.ok(all.every(x=>x.reviewStatus==="pending-native-speaker-review"));
  assert.ok(all.every(x=>x.sourcePolicy==="no-third-party-dataset-used"));
  for(const variant of result.registry.variants){
    const rows=all.filter(x=>x.variantTag===variant.variantTag);
    assert.equal(rows.length,16);
    assert.equal(new Set(rows.map(x=>x.conceptId)).size,16);
    const checked=validateLanguageLexiconJsonl({
      text:rows.map(JSON.stringify).join("\n")+"\n",
      baseLanguage:variant.baseLanguage,
      targetVariantTags:[variant.variantTag]
    });
    assert.equal(checked.status,"valid",variant.variantTag+" debe cumplir el contrato léxico: "+JSON.stringify(checked));
  }
});

test("la adquisición real del repositorio aporta exactamente 67 variantes y 1072 registros",async()=>{
  const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
  const registry=JSON.parse(await readFile(resolve(root,"data/own-language-packs/registry.json"),"utf8"));
  const manifests={};
  const sourceTexts={};
  for(const entry of registry.packages){
    const manifestPath=resolve(root,"data/own-language-packs",entry.manifestPath);
    const manifest=JSON.parse(await readFile(manifestPath,"utf8"));
    manifests[entry.baseLanguage]=manifest;
    const candidate=manifest.resources.find(r=>r.family==="lexicon"&&r.format==="jsonl"&&r.variantTags.length===1&&r.variantTags[0]===entry.baseLanguage&&r.resourceId.includes("core"));
    assert.ok(candidate,"falta léxico base "+entry.baseLanguage);
    sourceTexts[entry.baseLanguage]={
      text:await readFile(resolve(dirname(manifestPath),candidate.relativePath),"utf8"),
      resourceId:candidate.resourceId
    };
  }
  const result=buildOwnRegionalLexiconDraft({registry,manifests,sourceTexts});
  assert.equal(result.registry.variantCount,67);
  assert.equal(result.registry.totalRecords,1072);
  assert.deepEqual(result.registry.variants.map(v=>v.variantTag),registry.packages.flatMap(p=>manifests[p.baseLanguage].targetVariantTags.filter(t=>t!==p.baseLanguage)));
});

test("los dos lotes publicados coinciden byte por byte con la generación reproducible y sus hashes",async()=>{
  const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
  const registryPath=resolve(root,"data/own-language-packs/drafts/lexicon-regional-67-v0.1.0/registry.json");
  const published=JSON.parse(await readFile(registryPath,"utf8"));
  const base=JSON.parse(await readFile(resolve(root,"data/own-language-packs/registry.json"),"utf8"));
  const manifests={};
  const sourceTexts={};
  for(const entry of base.packages){
    const manifestPath=resolve(root,"data/own-language-packs",entry.manifestPath);
    const manifest=JSON.parse(await readFile(manifestPath,"utf8"));
    manifests[entry.baseLanguage]=manifest;
    const source=manifest.resources.find(r=>r.family==="lexicon"&&r.format==="jsonl"&&r.variantTags.length===1&&r.variantTags[0]===entry.baseLanguage&&r.resourceId.includes("core"));
    assert.ok(source,"falta léxico core "+entry.baseLanguage);
    sourceTexts[entry.baseLanguage]={text:await readFile(resolve(dirname(manifestPath),source.relativePath),"utf8"),resourceId:source.resourceId};
  }
  const expected=buildOwnRegionalLexiconDraft({registry:base,manifests,sourceTexts});
  assert.deepEqual(published,expected.registry);
  for(const file of expected.files){
    const actual=await readFile(resolve(root,"data/own-language-packs/drafts/lexicon-regional-67-v0.1.0",file.fileName),"utf8");
    assert.equal(actual,file.content,file.fileName+" no coincide con salida reproducible");
  }
});
