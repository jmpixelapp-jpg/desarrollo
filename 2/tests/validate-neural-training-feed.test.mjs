import test from "node:test";
import assert from "node:assert/strict";
import { validateNeuralFeedRows, validateNeuralFeedCatalog } from "../scripts/validate-neural-training-feed.mjs";

const languages=["ar","bn","cs","da","de","el","en","es","fa","fr","he","hi","id","it","ja","ko","nl","no","pl","pt","ro","ru","sv","ta","th","tr","uk","ur","vi","zh"];
const languageVariants={};
for(let i=0;i<languages.length;i++){
  const language=languages[i], count=i<7?4:i<20?3:0;
  languageVariants[language]=[language,...["US","GB","CA","AU"].slice(0,count).map(region=>language+"-"+region)];
}
const catalog={languageVariants};
const pairs=validateNeuralFeedCatalog(catalog);
assert.equal(pairs.size,97);
const row=(overrides={})=>{
  const base={id:"ex-1",task:"event",text:"The door opened.",label:"signal-present",language:"en",variant:"en",provenance:{origin:"project-original",sourceId:"project-writing",workId:"work-1",release:"v1",licenseId:"project-owned-internal",rightsVerified:true,purpose:"training",split:"train"}};
  const x=overrides.example??{};
  return {schemaVersion:"data30-neural-feed-example/1.0.0",example:{...base,...x,provenance:{...base.provenance,...(x.provenance??{})}},evidence:{start:4,end:8,text:"door",...(overrides.evidence??{})},annotationProvenance:{status:"weak",method:"assistant-ai-evidence-review",licenseId:"project-owned-internal",rightsVerified:true,rightsEvidenceUrl:"https://example.org/annotation-rights",reviewerReference:"assistant-ai",reviewedAt:"2026-12-08",...(overrides.annotationProvenance??{})}};
};

test("accepts evidence-backed original and preserves the engine example",()=>{
 const result=validateNeuralFeedRows([row()],pairs);
 assert.equal(result.counts.total,1);assert.equal(result.counts.bySplit.train,1);assert.equal(result.workCount,1);
 assert.equal(result.output.train[0].id,"ex-1");
});
test("rejects evidence spans that do not match the exact UTF-16 source slice",()=>{
 assert.throws(()=>validateNeuralFeedRows([row({evidence:{text:"window"}})],pairs),/span de evidencia/u);
});
test("rejects unregistered exact language-variant pairs",()=>{
 assert.throws(()=>validateNeuralFeedRows([row({example:{variant:"en-ZZ"}})],pairs),/par idioma-variante/u);
});
test("rejects same-work leakage across train and test",()=>{
 const second=row({example:{id:"ex-2",provenance:{workId:"work-1",purpose:"evaluation",split:"test"}}});
 assert.throws(()=>validateNeuralFeedRows([row(),second],pairs),/fuga entre particiones/u);
});
test("rejects duplicate IDs and synthetic calibration data",()=>{
 assert.throws(()=>validateNeuralFeedRows([row(),row()],pairs),/id duplicado/u);
 const synthetic=row({example:{provenance:{origin:"synthetic-test",sourceId:"synthetic",workId:"synthetic-work",rightsVerified:false,purpose:"calibration",split:"calibration"}}});
 assert.throws(()=>validateNeuralFeedRows([synthetic],pairs),/datos sintéticos/u);
});
test("allows different works in separate partitions",()=>{
 const second=row({example:{id:"ex-2",provenance:{workId:"work-2",purpose:"evaluation",split:"test"}}});
 const result=validateNeuralFeedRows([row(),second],pairs);
 assert.equal(result.counts.bySplit.train,1);assert.equal(result.counts.bySplit.test,1);
});
test("rejects catalog drift from 30 languages and 97 exact pairs",()=>{
 const broken=structuredClone(catalog);broken.languageVariants.en.pop();
 assert.throws(()=>validateNeuralFeedCatalog(broken),/97 pares/u);
});
