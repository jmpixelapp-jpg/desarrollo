import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateLanguagePunctuationJsonl } from "../dist/language-punctuation-jsonl.js";
import { buildRegionalPunctuationDraft } from "../scripts/create-regional-punctuation-draft.mjs";

const languageCodes=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const traditionalChinese=new Set(["zh-Hant","zh-Hant-TW","zh-Hant-HK","zh-TW","zh-HK"]);
const additionalVariantCounts={en:4,zh:8,es:4,fr:3,de:3,ru:2,ja:1,pt:2,it:2,ar:4,ko:2,nl:2,hi:1,bn:2,ur:2,tr:1,pl:1,sv:2,fa:2,id:1,vi:1,el:2,he:1,uk:1,ro:2,cs:1,th:1,da:1,no:5,ta:3};
const sampleTypes=["statement","question","quotation","dialogue","number-date","ellipsis"];

function fixture() {
 const packages=languageCodes.map(baseLanguage=>({baseLanguage,manifestPath:baseLanguage+"/manifest.json"}));
 const manifests={};
 const baseSamples={};
 for(const code of languageCodes) {
  const tags=[code,...(code==="zh"?["zh-Hans","zh-Hant","zh-Hans-CN","zh-Hant-TW","zh-Hant-HK","zh-CN","zh-TW","zh-HK"]:Array.from({length:additionalVariantCounts[code]},(_,i)=>code+"-R"+(i+1)))];
  manifests[code]={baseLanguage:code,targetVariantTags:tags};
  const rows=sampleTypes.map((sampleType,i)=>({
   schemaVersion:"1.0.0",sampleId:code+"-base-"+i,languageTag:code,variantTag:code,
   observedScripts:["Latn"],direction:"ltr",sampleType,text:"Sample "+i+".",
   noteEs:"Nota original.",codePointCount:Array.from("Sample "+i+".").length,
   codePoints:Array.from("Sample "+i+".",ch=>"U+"+ch.codePointAt(0).toString(16).toUpperCase().padStart(4,"0")),
   authorship:"assistant-generated-original-sample",sourcePolicy:"no-third-party-dataset-used",
   reviewStatus:"pending-native-speaker-review",rightsReviewStatus:"pending-formal-human-confirmation"
  }));
  baseSamples[code]={text:rows.map(JSON.stringify).join("\n")+"\n"};
 }
 return {registry:{registryId:"OWN-LANGUAGE-PACKS-30",requiredLanguageCount:30,packages},manifests,baseSamples};
}

test("crea seis muestras tipográficas por variante compatible y excluye chino tradicional de fuente Hans",()=>{
 const result=buildRegionalPunctuationDraft(fixture());
 assert.equal(result.registry.additionalVariantCount,62);
 assert.equal(result.registry.excludedVariantCount,5);
 assert.equal(result.registry.totalSamples,62*6);
 assert.equal(result.files.reduce((sum,file)=>sum+file.sampleCount,0),result.registry.totalSamples);
 assert.equal(result.registry.packageIntegration,false);
 assert.equal(result.registry.empiricalStatus,"not-empirical-corpus");
 assert.ok(result.registry.variants.every(item=>item.lexicalOrEditorialDifferenceClaimed===false));
 assert.deepEqual(result.registry.exclusions.map(x=>x.variantTag),[...traditionalChinese]);
});

test("cada baseline derivada pasa el contrato punctuation y conserva todas las revisiones pendientes",()=>{
 const result=buildRegionalPunctuationDraft(fixture());
 for(const file of result.files) {
  const rows=file.text.trim().split("\n").map(JSON.parse);
  for(const item of result.registry.variants.filter(x=>file.languageCodes.includes(x.baseLanguage))) {
   const selected=rows.filter(row=>row.variantTag===item.variantTag);
   assert.equal(selected.length,6);
   const checked=validateLanguagePunctuationJsonl({
    text:selected.map(JSON.stringify).join("\n")+"\n",
    baseLanguage:item.baseLanguage,targetVariantTags:[item.variantTag]
   });
   assert.equal(checked.status,"valid",item.variantTag+" "+JSON.stringify(checked));
   assert.ok(selected.every(row=>row.reviewStatus==="pending-native-speaker-review"));
   assert.ok(selected.every(row=>row.rightsReviewStatus==="pending-formal-human-confirmation"));
  }
 }
});

test("la colección del repositorio genera las 62 variantes compatibles y excluye las cinco Hant",async()=>{
 const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
 const registry=JSON.parse(await readFile(resolve(root,"data/own-language-packs/registry.json"),"utf8"));
 const sourceRoot=resolve(root,"data/own-language-packs/drafts/punctuation-typography-v0.1.0");
 const sourceRegistry=JSON.parse(await readFile(resolve(sourceRoot,"registry.json"),"utf8"));
 const sourceText=await readFile(resolve(sourceRoot,"samples.jsonl"),"utf8");
 assert.equal(sourceRegistry.totalSamples,180);
 const allRows=sourceText.trimEnd().split("\n").map(JSON.parse);
 const baseSamples={};
 for(const entry of registry.packages) {
  const selected=allRows.filter(row=>row.languageTag===entry.baseLanguage&&row.variantTag===entry.baseLanguage);
  assert.equal(selected.length,6);
  baseSamples[entry.baseLanguage]={text:selected.map(row=>JSON.stringify(row)).join("\n")+"\n"};
 }
 const manifests={};
 for(const entry of registry.packages) {
  manifests[entry.baseLanguage]=JSON.parse(await readFile(resolve(root,"data/own-language-packs",entry.manifestPath),"utf8"));
 }
 const result=buildRegionalPunctuationDraft({registry,manifests,baseSamples});
 assert.equal(result.registry.additionalVariantCount,62);
 assert.equal(result.registry.excludedVariantCount,5);
 assert.equal(result.registry.totalSamples,372);
 assert.equal(result.files.reduce((sum,file)=>sum+file.sampleCount,0),372);
 assert.deepEqual(result.registry.exclusions.map(x=>x.variantTag),[...traditionalChinese]);
});

test("los dos lotes publicados reproducen exactamente sus 372 muestras, el registro y sus SHA-256",async()=>{
 const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
 const baseRegistry=JSON.parse(await readFile(resolve(root,"data/own-language-packs/registry.json"),"utf8"));
 const sourceRoot=resolve(root,"data/own-language-packs/drafts/punctuation-typography-v0.1.0");
 const sourceText=await readFile(resolve(sourceRoot,"samples.jsonl"),"utf8");
 const rows=sourceText.trimEnd().split("\\n").map(JSON.parse);
 const manifests={},baseSamples={};
 for(const entry of baseRegistry.packages){
  const manifestPath=resolve(root,"data/own-language-packs",entry.manifestPath);
  manifests[entry.baseLanguage]=JSON.parse(await readFile(manifestPath,"utf8"));
  const selected=rows.filter(row=>row.languageTag===entry.baseLanguage&&row.variantTag===entry.baseLanguage);
  baseSamples[entry.baseLanguage]={text:selected.map(JSON.stringify).join("\\n")+"\\n"};
 }
 const expected=buildRegionalPunctuationDraft({registry:baseRegistry,manifests,baseSamples});
 const draftRoot=resolve(root,"data/own-language-packs/drafts/punctuation-regional-variants-67-v0.1.0");
 const published=JSON.parse(await readFile(resolve(draftRoot,"registry.json"),"utf8"));
 assert.deepEqual(published,expected.registry);
 for(const file of expected.files){
  const actual=await readFile(resolve(draftRoot,file.fileName),"utf8");
  assert.equal(actual,file.text,file.fileName+" debe coincidir con la generación reproducible");
 }
 assert.equal(published.additionalVariantCount,62);
 assert.equal(published.excludedVariantCount,5);
 assert.equal(published.totalSamples,372);
});
