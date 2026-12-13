import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { validateNeuralFeedRows, validateNeuralFeedCatalog } from "../scripts/validate-neural-training-feed.mjs";

const canonicalTargets=JSON.parse(await readFile(new URL("../data/source-corpus-intake/target-registry.json",import.meta.url),"utf8"));
const languageVariants=Object.fromEntries(canonicalTargets.languages.map(item=>[item.baseLanguage,item.targetVariantTags]));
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
test("reports task, label, exact locale and split support without conflating coverage",()=>{
 const second=row({example:{id:"ex-2",task:"dialogue",label:"signal-absent",language:"pt",variant:"pt-BR",provenance:{workId:"work-2",split:"test",purpose:"evaluation"}}});
 const result=validateNeuralFeedRows([row(),second],pairs);
 assert.equal(result.counts.byTaskSplit[JSON.stringify(["event","train"])],1);
 assert.equal(result.counts.byTaskSplit[JSON.stringify(["dialogue","test"])],1);
 assert.equal(result.counts.byTaskLabel[JSON.stringify(["event","signal-present"])],1);
 assert.equal(result.counts.byTaskLanguageVariantSplit[JSON.stringify(["dialogue","pt","pt-BR","test"])],1);
 assert.equal(result.counts.byTaskSplit[JSON.stringify(["event","test"])],undefined);
});
test("counts independent works for every task, locale, label and split",()=>{
 const sameWork=row({example:{id:"ex-2",provenance:{workId:"work-1"}}});
 const secondWork=row({example:{id:"ex-3",provenance:{workId:"work-2"}}});
 const result=validateNeuralFeedRows([row(),sameWork,secondWork],pairs);
 const support=result.counts.byTaskLanguageVariantLabelSplit[
  JSON.stringify(["event","en","en","signal-present","train"])
 ];
 assert.deepEqual(support,{examples:3,independentWorks:2});
});
test("scopes independent work identity by origin, source and release",()=>{
 const secondSource=row({example:{id:"ex-2",provenance:{sourceId:"independent-provider",workId:"work-1"}}});
 const result=validateNeuralFeedRows([row(),secondSource],pairs);
 const support=result.counts.byTaskLanguageVariantLabelSplit[
  JSON.stringify(["event","en","en","signal-present","train"])
 ];
 assert.deepEqual(support,{examples:2,independentWorks:2});
 assert.equal(result.workCount,2);
});

test("retains external rights and variant attestations on examples for the neural engine",()=>{
 const external=row({example:{language:"en",variant:"en-US",provenance:{origin:"external-corpus",sourceId:"litbank",workId:"litbank-work",release:"v1",licenseId:"CC-BY-4.0",rightsVerified:true,rightsEvidenceUrl:"https://example.org/work-rights"}}});
 external.rightsManifest={
  provider:"LitBank",title:"Sample work",authorOrRightsholder:"Author",sourceUrl:"https://example.org/work",
  release:"v1",retrievedAt:"2026-12-08T00:00:00Z",checksumSha256:"0".repeat(64),textLicenseId:"CC-BY-4.0",
  annotationLicenseId:"project-owned-internal",jurisdiction:"US",
  permissions:{download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:true},
  privacyReview:{status:"approved",reviewerReference:"assistant-ai",reviewedAt:"2026-12-08",evidenceUrl:"https://example.org/privacy",method:"documented-privacy-review"},
  retention:"90 days",accessControl:"private-runner",attributionRequired:true,attributionText:"Author, Sample work, CC BY 4.0",
  rightsLayers:[
   {layer:"underlying-work",licenseId:"CC-BY-4.0",evidenceUrl:"https://example.org/work-rights",permissions:{training:true,processing:true}},
   {layer:"annotation",licenseId:"project-owned-internal",evidenceUrl:"https://example.org/annotation-rights",permissions:{training:true,processing:true}}
  ]
 };
 external.variantReview={status:"approved",reviewerReference:"assistant-ai-locale-review",reviewedAt:"2026-12-08",method:"assistant-ai-evidence-review-not-human-native-certification",evidenceUrl:"https://example.org/edition"};
 const result=validateNeuralFeedRows([external],pairs);
 assert.equal(result.output.train[0].rightsManifest.provider,"LitBank");
 assert.equal(result.output.train[0].variantReview.reviewerReference,"assistant-ai-locale-review");
 assert.equal(result.output.train[0].annotationProvenance.reviewerReference,"assistant-ai");
});
test("rejects text beyond the neural engine UTF-16 input limit",()=>{
 const longText="x".repeat(16385);
 const long=row({example:{text:longText},evidence:{start:0,end:1,text:"x"}});
 assert.throws(()=>validateNeuralFeedRows([long],pairs),/16.384 unidades UTF-16/u);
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
