import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { stageOwnLanguageResource } from "../scripts/stage-own-language-resource.mjs";

const languages=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const timestamp="2026-11-30T20:00:00.000Z";
async function fixture(t,targetVariantTags=["es"]) {
  const areaRoot=await mkdtemp(join(tmpdir(),"own-language-stage-"));
  t.after(async()=>rm(areaRoot,{recursive:true,force:true}));
  const dataRoot=join(areaRoot,"data","own-language-packs");
  const packageRoot=join(dataRoot,"packages","es");
  await mkdir(packageRoot,{recursive:true});
  const registry={
    schemaVersion:"1.0.0",registryId:"OWN-LANGUAGE-PACKS-30",status:"tracking-only",
    requiredLanguageCount:30,
    packages:languages.map(baseLanguage=>({baseLanguage,manifestPath:"packages/"+baseLanguage+"/manifest.json"}))
  };
  await writeFile(join(dataRoot,"registry.json"),JSON.stringify(registry,null,2));
  const manifest={
    schemaVersion:"1.0.0",packageId:"own-es-linguistic-data",packageVersion:"0.0.0",
    baseLanguage:"es",displayName:"Español — paquete de datos propios",
    targetVariantTags,createdAt:timestamp,ownerReference:"project",resources:[]
  };
  await writeFile(join(packageRoot,"manifest.json"),JSON.stringify(manifest,null,2)+"\n");
  const inputPath=join(areaRoot,"fuente.txt");
  const sourceBytes=Buffer.from("Español — 中文 — العربية — தமிழ்\n","utf8");
  await writeFile(inputPath,sourceBytes);
  return {areaRoot,packageRoot,inputPath,sourceBytes};
}
function resourceInput(state,overrides={}) {
  return {
    areaRoot:state.areaRoot,language:"es",resourceId:"es-orthography-001",
    family:"orthography-unicode",inputPath:state.inputPath,format:"txt",
    languageTag:"es",variantTags:["es"],observedScripts:["Latn"],direction:"ltr",
    origin:"project-authored",rightsGrantReference:"rights-record:es-001",
    creatorReference:"team:language-data",sourceReference:"project-source:es-001",
    createdAt:timestamp,privacyStatus:"non-personal",...overrides
  };
}
test("copia los bytes multiescritura exactos, calcula SHA-256 y deja revisión pendiente",async t=>{
  const state=await fixture(t);
  const result=await stageOwnLanguageResource(resourceInput(state));
  assert.equal(result.status,"staged");
  assert.equal(result.baseLanguage,"es");
  assert.equal(result.reviewStatus,"pending");
  assert.equal(result.completenessStatus,"partial");
  assert.equal(result.gateGData30,"BLOCKED");
  assert.equal(result.packageVersion,"0.0.1");
  const staged=await readFile(join(state.packageRoot,result.relativePath));
  assert.deepEqual(staged,state.sourceBytes);
  assert.equal(result.byteLength,state.sourceBytes.byteLength);
  assert.equal(result.sha256,createHash("sha256").update(state.sourceBytes).digest("hex"));
  assert.deepEqual(await readFile(state.inputPath),state.sourceBytes);
  const manifest=JSON.parse(await readFile(join(state.packageRoot,"manifest.json"),"utf8"));
  assert.equal(manifest.packageVersion,"0.0.1");
  assert.equal(manifest.resources.length,1);
  assert.equal(manifest.resources[0].review.status,"pending");
  assert.equal(manifest.resources[0].rightsHolderReference,"project");
  assert.equal(manifest.resources[0].sha256,result.sha256);
  assert.deepEqual(await readdir(state.packageRoot),["manifest.json","resources"]);
});
test("rechaza origen de terceros sin cambiar manifiesto ni archivos",async t=>{
  const state=await fixture(t);
  const before=await readFile(join(state.packageRoot,"manifest.json"));
  await assert.rejects(stageOwnLanguageResource(resourceInput(state,{origin:"authorized-external"})),/project-authored o project-commissioned/);
  assert.deepEqual(await readFile(join(state.packageRoot,"manifest.json")),before);
  assert.deepEqual(await readdir(state.packageRoot),["manifest.json"]);
});
test("rechaza un corpus sin las tres particiones y no modifica manifiesto",async t=>{
  const state=await fixture(t);
  const before=await readFile(join(state.packageRoot,"manifest.json"));
  const records=[
    {schemaVersion:"1.0.0",documentId:"es-train",variantTag:"es",script:"Latn",direction:"ltr",genre:"narrative",sourceId:"source-train",sourceOwnerId:"owner-source-train",rightsGrantReference:"rights:001",sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["es"],rightsBasis:"author-owned",dataClassification:"owned-nonpersonal",piiDisposition:"none-identified",sourceAvailable:true,rightsStatus:"approved",rightsReviewReference:"rights-review-source-train",privacyStatus:"approved",privacyReviewReference:"privacy-review-source-train",goldReviewStatus:"pending",goldAdjudicated:false,partition:"development",text:"Texto original de entrenamiento."},
    {schemaVersion:"1.0.0",documentId:"es-validation",variantTag:"es",script:"Latn",direction:"ltr",genre:"dialogue",sourceId:"source-validation",sourceOwnerId:"owner-source-validation",rightsGrantReference:"rights:002",sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["es"],rightsBasis:"author-owned",dataClassification:"owned-nonpersonal",piiDisposition:"none-identified",sourceAvailable:true,rightsStatus:"approved",rightsReviewReference:"rights-review-source-validation",privacyStatus:"approved",privacyReviewReference:"privacy-review-source-validation",goldReviewStatus:"pending",goldAdjudicated:false,partition:"validation",text:"Texto original de validación."}
  ];
  await writeFile(state.inputPath,records.map(JSON.stringify).join("\n")+"\n");
  await assert.rejects(stageOwnLanguageResource(resourceInput(state,{
    resourceId:"es-literary-001",family:"literary-corpus",format:"jsonl"
  })),/variant-corpus-below-minimum/);
  assert.deepEqual(await readFile(join(state.packageRoot,"manifest.json")),before);
  assert.deepEqual(await readdir(state.packageRoot),["manifest.json"]);
});
test("no sobrescribe recursos existentes ni agrega un identificador duplicado",async t=>{
  const state=await fixture(t);
  await stageOwnLanguageResource(resourceInput(state));
  const before=await readFile(join(state.packageRoot,"manifest.json"));
  await assert.rejects(stageOwnLanguageResource(resourceInput(state)),/resourceId ya existe/);
  assert.deepEqual(await readFile(join(state.packageRoot,"manifest.json")),before);
  assert.deepEqual(await readdir(join(state.packageRoot,"resources")),["es-orthography-001.txt"]);
});
test("rechaza operaciones concurrentes cuando el lock del paquete ya existe",async t=>{
  const state=await fixture(t);
  await writeFile(join(state.packageRoot,"manifest.json.lock"),"held");
  await assert.rejects(stageOwnLanguageResource(resourceInput(state)),/bloqueado por otra operación/);
  assert.deepEqual(await readdir(state.packageRoot),["manifest.json","manifest.json.lock"]);
});
test("no incorpora gold sin aprobación doble y adjudicación de la revisión del paquete",async t=>{
  const state=await fixture(t);
  const records=[
    {schemaVersion:"1.0.0",documentId:"gold-train",variantTag:"es",script:"Latn",direction:"ltr",genre:"narrative",sourceId:"source-train",sourceOwnerId:"owner-source-train",rightsGrantReference:"rights:001",sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["es"],rightsBasis:"author-owned",dataClassification:"owned-nonpersonal",piiDisposition:"none-identified",sourceAvailable:true,rightsStatus:"approved",rightsReviewReference:"rights-review-source-train",privacyStatus:"approved",privacyReviewReference:"privacy-review-source-train",goldReviewStatus:"approved",goldReviewReference:"gold-review",goldReviewerReferences:["reviewer:a","reviewer:b"],goldAdjudicated:true,partition:"development",text:"Texto original gold de entrenamiento.",annotation:{type:"declarative"},annotationEvidenceReference:"review:001",adjudicationReference:"adjudication:001"},
    {schemaVersion:"1.0.0",documentId:"gold-validation",variantTag:"es",script:"Latn",direction:"ltr",genre:"dialogue",sourceId:"source-validation",sourceOwnerId:"owner-source-validation",rightsGrantReference:"rights:002",sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["es"],rightsBasis:"author-owned",dataClassification:"owned-nonpersonal",piiDisposition:"none-identified",sourceAvailable:true,rightsStatus:"approved",rightsReviewReference:"rights-review-source-validation",privacyStatus:"approved",privacyReviewReference:"privacy-review-source-validation",goldReviewStatus:"approved",goldReviewReference:"gold-review",goldReviewerReferences:["reviewer:a","reviewer:b"],goldAdjudicated:true,partition:"validation",text:"Texto original gold de validación.",annotation:{type:"interrogative"},annotationEvidenceReference:"review:002",adjudicationReference:"adjudication:002"},
    {schemaVersion:"1.0.0",documentId:"gold-test",variantTag:"es",script:"Latn",direction:"ltr",genre:"narrative",sourceId:"source-test",sourceOwnerId:"owner-source-test",rightsGrantReference:"rights:003",sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["es"],rightsBasis:"author-owned",dataClassification:"owned-nonpersonal",piiDisposition:"none-identified",sourceAvailable:true,rightsStatus:"approved",rightsReviewReference:"rights-review-source-test",privacyStatus:"approved",privacyReviewReference:"privacy-review-source-test",goldReviewStatus:"approved",goldReviewReference:"gold-review",goldReviewerReferences:["reviewer:a","reviewer:b"],goldAdjudicated:true,partition:"test",text:"Texto original gold de prueba.",annotation:{type:"exclamative"},annotationEvidenceReference:"review:003",adjudicationReference:"adjudication:003"}
  ];
  await writeFile(state.inputPath,records.map(JSON.stringify).join("\n")+"\n");
  await assert.rejects(stageOwnLanguageResource(resourceInput(state,{
    resourceId:"es-gold-001",family:"gold-evaluation",format:"jsonl"
  })),/requiere dos revisores|Gold exige/);
  assert.deepEqual(await readdir(state.packageRoot),["manifest.json","resources"]);
  assert.deepEqual(await readdir(join(state.packageRoot,"resources")),[]);
});


test("stagea un corpus JSONL solo tras validar documentos, variantes, particiones y deriva sus contadores",async t=>{
  const state=await fixture(t);
  const records=[
    {schemaVersion:"1.0.0",documentId:"es-train",variantTag:"es",script:"Latn",direction:"ltr",genre:"narrative",sourceId:"source-train",sourceOwnerId:"owner-source-train",rightsGrantReference:"rights:001",sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["es"],rightsBasis:"author-owned",dataClassification:"owned-nonpersonal",piiDisposition:"none-identified",sourceAvailable:true,rightsStatus:"approved",rightsReviewReference:"rights-review-source-train",privacyStatus:"approved",privacyReviewReference:"privacy-review-source-train",goldReviewStatus:"pending",goldAdjudicated:false,partition:"development",text:"Una muestra narrativa original de entrenamiento."},
    {schemaVersion:"1.0.0",documentId:"es-validation",variantTag:"es",script:"Latn",direction:"ltr",genre:"dialogue",sourceId:"source-validation",sourceOwnerId:"owner-source-validation",rightsGrantReference:"rights:002",sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["es"],rightsBasis:"author-owned",dataClassification:"owned-nonpersonal",piiDisposition:"none-identified",sourceAvailable:true,rightsStatus:"approved",rightsReviewReference:"rights-review-source-validation",privacyStatus:"approved",privacyReviewReference:"privacy-review-source-validation",goldReviewStatus:"pending",goldAdjudicated:false,partition:"validation",text:"Una muestra dialogada original de validación."},
    {schemaVersion:"1.0.0",documentId:"es-test",variantTag:"es",script:"Latn",direction:"ltr",genre:"narrative",sourceId:"source-test",sourceOwnerId:"owner-source-test",rightsGrantReference:"rights:003",sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["es"],rightsBasis:"author-owned",dataClassification:"owned-nonpersonal",piiDisposition:"none-identified",sourceAvailable:true,rightsStatus:"approved",rightsReviewReference:"rights-review-source-test",privacyStatus:"approved",privacyReviewReference:"privacy-review-source-test",goldReviewStatus:"pending",goldAdjudicated:false,partition:"test",text:"Una muestra narrativa original reservada para prueba."}
  ];
  const original=Buffer.from(records.map(JSON.stringify).join("\n")+"\n","utf8");
  await writeFile(state.inputPath,original);
  const result=await stageOwnLanguageResource(resourceInput(state,{
    resourceId:"es-literary-001",family:"literary-corpus",format:"jsonl"
  }));
  assert.equal(result.status,"staged");
  assert.equal(result.reviewStatus,"pending");
  assert.equal(result.completenessStatus,"partial");
  assert.equal(result.missingFamilyVariantPairs,13);
  const manifest=JSON.parse(await readFile(join(state.packageRoot,"manifest.json"),"utf8"));
  const resource=manifest.resources[0];
  assert.equal(resource.languageTag,"es");
  assert.deepEqual(resource.variantTags,["es"]);
  assert.deepEqual(resource.observedScripts,["Latn"]);
  assert.equal(resource.direction,"ltr");
  assert.deepEqual(resource.corpusStats,{
    documentCount:3,independentSourceCount:3,genreCount:2,testDocumentCount:1
  });
  assert.deepEqual(await readFile(join(state.packageRoot,resource.relativePath)),original);
});

test("rechaza contadores manuales que contradicen el JSONL",async t=>{
  const state=await fixture(t);
  const records=[
    {schemaVersion:"1.0.0",documentId:"es-train",variantTag:"es",script:"Latn",direction:"ltr",genre:"narrative",sourceId:"source-train",sourceOwnerId:"owner-source-train",rightsGrantReference:"rights:001",sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["es"],rightsBasis:"author-owned",dataClassification:"owned-nonpersonal",piiDisposition:"none-identified",sourceAvailable:true,rightsStatus:"approved",rightsReviewReference:"rights-review-source-train",privacyStatus:"approved",privacyReviewReference:"privacy-review-source-train",goldReviewStatus:"pending",goldAdjudicated:false,partition:"development",text:"Muestra original de entrenamiento."},
    {schemaVersion:"1.0.0",documentId:"es-validation",variantTag:"es",script:"Latn",direction:"ltr",genre:"dialogue",sourceId:"source-validation",sourceOwnerId:"owner-source-validation",rightsGrantReference:"rights:002",sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["es"],rightsBasis:"author-owned",dataClassification:"owned-nonpersonal",piiDisposition:"none-identified",sourceAvailable:true,rightsStatus:"approved",rightsReviewReference:"rights-review-source-validation",privacyStatus:"approved",privacyReviewReference:"privacy-review-source-validation",goldReviewStatus:"pending",goldAdjudicated:false,partition:"validation",text:"Muestra original de validación."},
    {schemaVersion:"1.0.0",documentId:"es-test",variantTag:"es",script:"Latn",direction:"ltr",genre:"narrative",sourceId:"source-test",sourceOwnerId:"owner-source-test",rightsGrantReference:"rights:003",sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["es"],rightsBasis:"author-owned",dataClassification:"owned-nonpersonal",piiDisposition:"none-identified",sourceAvailable:true,rightsStatus:"approved",rightsReviewReference:"rights-review-source-test",privacyStatus:"approved",privacyReviewReference:"privacy-review-source-test",goldReviewStatus:"pending",goldAdjudicated:false,partition:"test",text:"Muestra original reservada para prueba."}
  ];
  await writeFile(state.inputPath,records.map(JSON.stringify).join("\n")+"\n");
  await assert.rejects(stageOwnLanguageResource(resourceInput(state,{
    resourceId:"es-literary-002",family:"literary-corpus",format:"jsonl",
    corpusStats:{documentCount:99,independentSourceCount:99,genreCount:99,testDocumentCount:0}
  })),/contadores manuales no coinciden/);
  assert.deepEqual(await readdir(state.packageRoot),["manifest.json"]);
});


test("permite recibir corpus por variante en lotes separados sin reducir el alcance completo del paquete",async t=>{
  const state=await fixture(t,["es","es-MX"]);
  const makeRecords=(variantTag,prefix)=>[
    {schemaVersion:"1.0.0",documentId:prefix+"-development",variantTag,script:"Latn",direction:"ltr",genre:"narrative",sourceId:prefix+"-source-dev",sourceOwnerId:prefix+"-owner-a",rightsGrantReference:"rights:"+prefix+":dev",sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["es"],rightsBasis:"author-owned",dataClassification:"owned-nonpersonal",piiDisposition:"none-identified",sourceAvailable:true,rightsStatus:"approved",rightsReviewReference:"rights-review:"+prefix+":dev",privacyStatus:"approved",privacyReviewReference:"privacy-review:"+prefix+":dev",goldReviewStatus:"pending",goldAdjudicated:false,partition:"development",text:"Texto original de desarrollo "+prefix+"."},
    {schemaVersion:"1.0.0",documentId:prefix+"-validation",variantTag,script:"Latn",direction:"ltr",genre:"dialogue",sourceId:prefix+"-source-validation",sourceOwnerId:prefix+"-owner-b",rightsGrantReference:"rights:"+prefix+":validation",sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["es"],rightsBasis:"author-owned",dataClassification:"owned-nonpersonal",piiDisposition:"none-identified",sourceAvailable:true,rightsStatus:"approved",rightsReviewReference:"rights-review:"+prefix+":validation",privacyStatus:"approved",privacyReviewReference:"privacy-review:"+prefix+":validation",goldReviewStatus:"pending",goldAdjudicated:false,partition:"validation",text:"Texto original de validación "+prefix+"."},
    {schemaVersion:"1.0.0",documentId:prefix+"-test",variantTag,script:"Latn",direction:"ltr",genre:"narrative",sourceId:prefix+"-source-test",sourceOwnerId:prefix+"-owner-a",rightsGrantReference:"rights:"+prefix+":test",sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["es"],rightsBasis:"author-owned",dataClassification:"owned-nonpersonal",piiDisposition:"none-identified",sourceAvailable:true,rightsStatus:"approved",rightsReviewReference:"rights-review:"+prefix+":test",privacyStatus:"approved",privacyReviewReference:"privacy-review:"+prefix+":test",goldReviewStatus:"pending",goldAdjudicated:false,partition:"test",text:"Texto original de prueba "+prefix+"."}
  ];

  const firstInput=resourceInput(state,{
    resourceId:"es-literary-base-001",family:"literary-corpus",format:"jsonl",variantTags:["es"]
  });
  await writeFile(state.inputPath,Buffer.from(makeRecords("es","es-base").map(JSON.stringify).join("\n")+"\n","utf8"));
  const first=await stageOwnLanguageResource(firstInput);
  assert.equal(first.status,"staged");
  assert.equal(first.missingFamilyVariantPairs,27);
  let manifest=JSON.parse(await readFile(join(state.packageRoot,"manifest.json"),"utf8"));
  assert.deepEqual(manifest.targetVariantTags,["es","es-MX"]);
  assert.deepEqual(manifest.resources[0].variantTags,["es"]);

  const secondInput=resourceInput(state,{
    resourceId:"es-literary-mx-001",family:"literary-corpus",format:"jsonl",variantTags:["es-MX"]
  });
  await writeFile(state.inputPath,Buffer.from(makeRecords("es-MX","es-mx").map(JSON.stringify).join("\n")+"\n","utf8"));
  const second=await stageOwnLanguageResource(secondInput);
  assert.equal(second.status,"staged");
  assert.equal(second.missingFamilyVariantPairs,26);
  manifest=JSON.parse(await readFile(join(state.packageRoot,"manifest.json"),"utf8"));
  assert.equal(manifest.resources.length,2);
  assert.deepEqual(manifest.resources.map((item)=>item.variantTags),[["es"],["es-MX"]]);

  await assert.rejects(stageOwnLanguageResource(resourceInput(state,{
    resourceId:"es-literary-unrequested",family:"literary-corpus",format:"jsonl",variantTags:["es-AR"]
  })),/no pertenecen al alcance objetivo/);
  assert.equal(JSON.parse(await readFile(join(state.packageRoot,"manifest.json"),"utf8")).resources.length,2);
});

test("exige declarar explícitamente las variantes que cubre cada JSONL",async t=>{
  const state=await fixture(t);
  const input=resourceInput(state,{
    resourceId:"es-literary-no-scope",family:"literary-corpus",format:"jsonl"
  });
  delete input.variantTags;
  await assert.rejects(stageOwnLanguageResource(input),/requieren --variant-tags explícito/);
  assert.deepEqual(await readdir(state.packageRoot),["manifest.json"]);
});

function lexiconRows(prefix="batch"){return Array.from({length:16},(_,i)=>({schemaVersion:"1.0.0",entryId:prefix+"-"+i,conceptId:"STAGE_"+String(i).padStart(3,"0"),languageTag:"es",variantTag:"es",lemma:"término "+i,partOfSpeech:"noun",glossEs:"glosa "+i,definitionEs:"definición "+i,authorship:"assistant-generated-original-draft",sourcePolicy:"no-third-party-dataset-used",reviewStatus:"pending-native-speaker-review"}));}
test("staging valida y preserva el JSONL léxico",async t=>{const s=await fixture(t);await writeFile(s.inputPath,lexiconRows().map(JSON.stringify).join("\n")+"\n");const r=await stageOwnLanguageResource(resourceInput(s,{resourceId:"es-lex-new",family:"lexicon",format:"jsonl"}));assert.equal(r.status,"staged");assert.equal(r.reviewStatus,"pending");const m=JSON.parse(await readFile(join(s.packageRoot,"manifest.json"),"utf8"));assert.deepEqual(await readFile(join(s.packageRoot,m.resources[0].relativePath)),await readFile(s.inputPath));});
test("staging rechaza menos de 16 entradas léxicas",async t=>{const s=await fixture(t);await writeFile(s.inputPath,lexiconRows().slice(0,15).map(JSON.stringify).join("\n")+"\n");await assert.rejects(stageOwnLanguageResource(resourceInput(s,{resourceId:"es-lex-short",family:"lexicon",format:"jsonl"})),/variant-entry-count-below-minimum/);assert.deepEqual(await readdir(s.packageRoot),["manifest.json"]);});
test("staging rechaza conceptos duplicados entre archivos lexicon",async t=>{const s=await fixture(t);await writeFile(s.inputPath,lexiconRows("first").map(JSON.stringify).join("\n")+"\n");await stageOwnLanguageResource(resourceInput(s,{resourceId:"es-lex-a",family:"lexicon",format:"jsonl"}));const old=await readFile(join(s.packageRoot,"manifest.json"));const rows=lexiconRows("second");rows[0].conceptId="STAGE_000";await writeFile(s.inputPath,rows.map(JSON.stringify).join("\n")+"\n");await assert.rejects(stageOwnLanguageResource(resourceInput(s,{resourceId:"es-lex-b",family:"lexicon",format:"jsonl"})),/lote duplica/);assert.deepEqual(await readFile(join(s.packageRoot,"manifest.json")),old);});

function orthographyRows(prefix="batch"){
 const types=["base-script","distinctive-letter-sequence","combining-or-composition-sample","punctuation-sample","digit-sample","mixed-script-sample"];
 const texts=["á","ñ ç","é / e\u0301","«texto?»","0123456789","Español ABC 123"];
 return types.map((sampleType,i)=>{const text=texts[i];const codePoints=Array.from(text,char=>"U+"+char.codePointAt(0).toString(16).toUpperCase().padStart(4,"0"));return {schemaVersion:"1.0.0",sampleId:prefix+"-"+i,languageTag:"es",variantTag:"es",sampleType,text,codePoints,codePointCount:codePoints.length,noteEs:"Muestra original de prueba.",authorship:"assistant-generated-original-sample",sourcePolicy:"no-third-party-dataset-used",reviewStatus:"pending-native-speaker-review"};});
}
test("staging valida codePoints Unicode y preserva los bytes de ortografía",async t=>{const s=await fixture(t);await writeFile(s.inputPath,orthographyRows().map(JSON.stringify).join("\n")+"\n");const r=await stageOwnLanguageResource(resourceInput(s,{resourceId:"es-orthography-new",family:"orthography-unicode",format:"jsonl"}));assert.equal(r.status,"staged");const m=JSON.parse(await readFile(join(s.packageRoot,"manifest.json"),"utf8"));assert.deepEqual(await readFile(join(s.packageRoot,m.resources[0].relativePath)),await readFile(s.inputPath));});
test("staging rechaza puntos de código falsos antes de escribir recursos",async t=>{const s=await fixture(t);const rows=orthographyRows();rows[0].codePoints[0]="U+0062";await writeFile(s.inputPath,rows.map(JSON.stringify).join("\n")+"\n");await assert.rejects(stageOwnLanguageResource(resourceInput(s,{resourceId:"es-orthography-bad",family:"orthography-unicode",format:"jsonl"})),/code-point-mismatch/);assert.deepEqual(await readdir(s.packageRoot),["manifest.json"]);});
test("staging impide repetir tipos de muestra entre recursos de una variante",async t=>{const s=await fixture(t);await writeFile(s.inputPath,orthographyRows("one").map(JSON.stringify).join("\n")+"\n");await stageOwnLanguageResource(resourceInput(s,{resourceId:"es-orthography-one",family:"orthography-unicode",format:"jsonl"}));const previous=await readFile(join(s.packageRoot,"manifest.json"));await writeFile(s.inputPath,orthographyRows("two").map(JSON.stringify).join("\n")+"\n");await assert.rejects(stageOwnLanguageResource(resourceInput(s,{resourceId:"es-orthography-two",family:"orthography-unicode",format:"jsonl"})),/duplica IDs o tipos de muestra/);assert.deepEqual(await readFile(join(s.packageRoot,"manifest.json")),previous);});

function punctuationRows(prefix="batch"){
 const types=["statement","question","quotation","dialogue","number-date","ellipsis"];
 const texts=["La tarde llegó en silencio.","¿Has visto la llave?","Ella escribió: «La puerta está abierta».","«Espera aquí», dijo Ana, «volveré pronto».","El registro contiene 1.250,75 unidades para 2026-12-01.","«Pensé que la luz se movía…» Se detuvo."];
 return types.map((sampleType,i)=>{const text=texts[i];const codePoints=Array.from(text,ch=>"U+"+ch.codePointAt(0).toString(16).toUpperCase().padStart(4,"0"));return {schemaVersion:"1.0.0",sampleId:prefix+"-"+i,languageTag:"es",variantTag:"es",observedScripts:["Latn"],direction:"ltr",sampleType,text,noteEs:"Muestra original para prueba técnica; revisión normativa pendiente.",codePointCount:codePoints.length,codePoints,authorship:"assistant-generated-original-sample",sourcePolicy:"no-third-party-dataset-used",reviewStatus:"pending-native-speaker-review",rightsReviewStatus:"pending-formal-human-confirmation"};});
}
test("staging valida y conserva el JSONL de punctuation-typography",async t=>{
 const state=await fixture(t);await writeFile(state.inputPath,punctuationRows().map(JSON.stringify).join("\n")+"\n");
 const result=await stageOwnLanguageResource(resourceInput(state,{resourceId:"es-punctuation-new",family:"punctuation-typography",format:"jsonl"}));
 assert.equal(result.status,"staged");assert.equal(result.reviewStatus,"pending");
 const manifest=JSON.parse(await readFile(join(state.packageRoot,"manifest.json"),"utf8"));
 assert.deepEqual(await readFile(join(state.packageRoot,manifest.resources[0].relativePath)),await readFile(state.inputPath));
});
test("staging impide aprobar punctuation con derechos pendientes",async t=>{
 const state=await fixture(t);const rows=punctuationRows();
 for(const row of rows){row.reviewStatus="approved-native-speaker-review";row.reviewerReferences=["native:a","native:b"];row.reviewEvidenceReference="review:linguistic";row.reviewedAt="2026-12-01T12:00:00.000Z";}
 await writeFile(state.inputPath,rows.map(JSON.stringify).join("\n")+"\n");
 await assert.rejects(stageOwnLanguageResource(resourceInput(state,{resourceId:"es-punctuation-approved",family:"punctuation-typography",format:"jsonl",reviewStatus:"approved",reviewerReferences:["reviewer:a","reviewer:b"],reviewedAt:"2026-12-01T12:00:00.000Z",reviewEvidenceReference:"manifest:review"})),/revisión lingüística o de derechos siga pendiente/);
 assert.deepEqual(await readdir(state.packageRoot),["manifest.json"]);
});
test("staging bloquea repetir clases punctuation en otro recurso del paquete",async t=>{
 const state=await fixture(t);await writeFile(state.inputPath,punctuationRows("first").map(JSON.stringify).join("\n")+"\n");
 await stageOwnLanguageResource(resourceInput(state,{resourceId:"es-punctuation-first",family:"punctuation-typography",format:"jsonl"}));
 const before=await readFile(join(state.packageRoot,"manifest.json"));
 await writeFile(state.inputPath,punctuationRows("second").map(JSON.stringify).join("\n")+"\n");
 await assert.rejects(stageOwnLanguageResource(resourceInput(state,{resourceId:"es-punctuation-second",family:"punctuation-typography",format:"jsonl"})),/duplica IDs o clases de muestra/);
 assert.deepEqual(await readFile(join(state.packageRoot,"manifest.json")),before);
});
