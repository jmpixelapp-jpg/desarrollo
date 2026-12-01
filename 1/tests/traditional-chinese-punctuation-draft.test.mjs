import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateLanguagePunctuationJsonl } from "../dist/language-punctuation-jsonl.js";
import { buildTraditionalChinesePunctuationDraft } from "../scripts/create-traditional-chinese-punctuation-draft.mjs";

const tags=["zh-Hant","zh-Hant-TW","zh-Hant-HK","zh-TW","zh-HK"];
const traditionalEvidence=["遠","鐘","鑰","邊","寫","東","側","經","開","湯","說","條","記","錄","為","動"];
test("crea seis muestras originales en escritura tradicional para las cinco variantes Hant",()=>{
 const result=buildTraditionalChinesePunctuationDraft();
 assert.equal(result.registry.variantCount,5);
 assert.equal(result.registry.totalSamples,30);
 assert.equal(result.rows.length,30);
 assert.equal(result.registry.writingSystem,"Hant");
 assert.equal(result.registry.observedScripts[0],"Hani");
 assert.equal(result.registry.regionalOrEditorialDifferenceClaimed,false);
 assert.equal(result.registry.empiricalStatus,"not-empirical-corpus");
 assert.equal(result.registry.packageIntegration,false);
 assert.ok(result.rows.every(row=>row.languageTag==="zh"&&row.observedScripts.includes("Hani")));
 assert.ok(result.rows.every(row=>row.authorship==="assistant-generated-original-sample"));
 assert.ok(result.rows.every(row=>row.reviewStatus==="pending-native-speaker-review"));
 assert.ok(result.rows.every(row=>row.rightsReviewStatus==="pending-formal-human-confirmation"));
 assert.ok(result.rows.every(row=>traditionalEvidence.some(ch=>row.text.includes(ch))));
});
test("cada variante Hant cumple los seis tipos del contrato de puntuación",()=>{
 const {rows}=buildTraditionalChinesePunctuationDraft();
 for(const variantTag of tags){
  const subset=rows.filter(row=>row.variantTag===variantTag);
  const checked=validateLanguagePunctuationJsonl({
   text:subset.map(row=>JSON.stringify(row)).join("\n")+"\n",
   baseLanguage:"zh",targetVariantTags:[variantTag]
  });
  assert.equal(checked.status,"valid",variantTag+" "+JSON.stringify(checked));
  assert.equal(checked.sampleCount,6);
 }
});
test("los 30 registros publicados coinciden con la generación y el SHA-256 declarado",async()=>{
 const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
 const result=buildTraditionalChinesePunctuationDraft();
 const dir=resolve(root,"data/own-language-packs/drafts/punctuation-traditional-chinese-v0.1.0");
 const published=JSON.parse(await readFile(resolve(dir,"registry.json"),"utf8"));
 const actual=await readFile(resolve(dir,"samples.jsonl"),"utf8");
 assert.deepEqual(published,result.registry);
 assert.equal(actual,result.text);
 assert.equal(Buffer.byteLength(actual,"utf8"),published.dataFileByteLength);
 assert.equal(published.dataFileSha256,result.registry.dataFileSha256);
});
