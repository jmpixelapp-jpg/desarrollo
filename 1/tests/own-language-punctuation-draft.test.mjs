import test from "node:test";import assert from "node:assert/strict";import {createHash} from "node:crypto";import {readFile} from "node:fs/promises";import {resolve} from "node:path";import {fileURLToPath} from "node:url";
import {validateLanguagePunctuationJsonl} from "../dist/language-punctuation-jsonl.js";
const ROOT=resolve(fileURLToPath(new URL("..",import.meta.url)),"data/own-language-packs/drafts/punctuation-typography-v0.1.0");
const LANGUAGES=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
test("valida las 180 muestras de puntuación originales de los 30 idiomas",async()=>{
 const registry=JSON.parse(await readFile(resolve(ROOT,"registry.json"),"utf8"));
 const bytes=await readFile(resolve(ROOT,registry.dataFile));
 assert.equal(registry.status,"unregistered-draft");
 assert.equal(registry.packageIntegration,false);
 assert.equal(registry.candidateFamily,"punctuation-typography");
 assert.equal(registry.sourcePolicy,"no-third-party-dataset-used");
 assert.equal(registry.languageCount,30);
 assert.equal(registry.totalSamples,180);
 assert.equal(bytes.byteLength,registry.dataFileByteLength);
 assert.equal(createHash("sha256").update(bytes).digest("hex"),registry.dataFileSha256);
 const text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
 const rows=text.trimEnd().split("\n").map(JSON.parse);
 assert.equal(rows.length,180);
 assert.deepEqual(registry.languageOrder,LANGUAGES);
 for(let i=0;i<LANGUAGES.length;i++){
  const language=LANGUAGES[i];
  const group=rows.filter(x=>x.languageTag===language);
  const descriptor=registry.languages[i];
  assert.equal(group.length,6,language);
  assert.equal(descriptor.sampleCount,6,language);
  assert.deepEqual(group.map(x=>x.sampleId),descriptor.sampleIds,language);
  const result=validateLanguagePunctuationJsonl({text:group.map(JSON.stringify).join("\n")+"\n",baseLanguage:language,targetVariantTags:[language]});
  assert.equal(result.status,"valid",language);
  if(result.status!=="valid")continue;
  assert.equal(result.sampleCount,6);
  assert.equal(result.reviewStatus,"pending");
  assert.equal(result.rightsReviewStatus,"pending");
  assert.ok(result.samples.every(x=>x.authorship==="assistant-generated-original-sample"));
  assert.ok(result.samples.every(x=>x.sourcePolicy==="no-third-party-dataset-used"));
  assert.ok(result.samples.every(x=>x.reviewStatus==="pending-native-speaker-review"));
  assert.ok(result.samples.every(x=>x.rightsReviewStatus==="pending-formal-human-confirmation"));
  assert.equal(result.samples.reduce((n,x)=>n+x.codePointCount,0),group.reduce((n,x)=>n+x.codePointCount,0));
 }
});
