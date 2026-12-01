import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { scanArea1Packages, ingestionExitCode, main } from "../scripts/ingest-own-language-data.mjs";
import { sha256Bytes } from "../dist/index.js";

const CODES=[
"en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
"tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
];
const TARGETS={
en:["en"],zh:["zh"],es:["es","es-ES","es-MX","es-AR","es-419"],fr:["fr"],
de:["de"],ru:["ru"],ja:["ja"],pt:["pt"],it:["it"],ar:["ar"],ko:["ko"],nl:["nl"],
hi:["hi"],bn:["bn"],ur:["ur"],tr:["tr"],pl:["pl"],sv:["sv"],fa:["fa"],id:["id"],
vi:["vi"],el:["el"],he:["he"],uk:["uk"],ro:["ro"],cs:["cs"],th:["th"],da:["da"],
no:["no","nb","nb-NO","nn","nn-NO","no-NO"],ta:["ta"]
};
const EXPECTED_VARIANT_COUNT=Object.values(TARGETS).reduce((sum,tags)=>sum+tags.length,0);

// Fixture sintética propia para probar el lector; no representa corpus empírico.
function corpusRows({rightsBasis = "author-owned"} = {}) {
  const base=(documentId,text,sourceId,owner,partition,genre)=>({
    schemaVersion:"1.0.0",documentId,variantTag:"es-ES",script:"Latn",direction:"ltr",genre,
    sourceId,sourceOwnerId:owner,rightsGrantReference:"grant:"+documentId,partition,text,
    sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["es"],
    rightsBasis,dataClassification:"owned-nonpersonal",
    piiDisposition:"none-identified",sourceAvailable:true,rightsStatus:"approved",
    rightsReviewReference:"rights:"+documentId,privacyStatus:"approved",
    privacyReviewReference:"privacy:"+documentId,goldReviewStatus:"pending",
    goldReviewerReferences:[],goldAdjudicated:false
  });
  return [
    base("es-doc-1","La primera historia comienza en una casa antigua.","es-source-1","owner-a","development","fiction"),
    base("es-doc-2","Una segunda crónica describe el viaje de una familia.","es-source-2","owner-b","validation","memoir"),
    base("es-doc-3","El tercer relato presenta un conflicto inesperado.","es-source-3","owner-a","test","fiction")
  ];
}
function makeManifest(code,tags,resources=[]) {
  return {
    schemaVersion:"1.0.0",packageId:"own-"+code+"-linguistic-data",packageVersion:"0.0.0",
    baseLanguage:code,displayName:code,targetVariantTags:tags,
    createdAt:"2026-11-30T00:00:00.000Z",ownerReference:"project",resources
  };
}
async function createArea1Root({withResource=false,wrongHash=false,rightsBasis="author-owned"}={}) {
  const root=await mkdtemp(join(tmpdir(),"ml-area1-ingest-"));
  const packages=[];
  for(const code of CODES){
    const tags=TARGETS[code], resourceList=[];
    if(withResource&&code==="es"){
      const jsonl=corpusRows({rightsBasis}).map(row=>JSON.stringify(row)).join("\n")+"\n";
      const bytes=Buffer.from(jsonl,"utf8");
      await mkdir(join(root,"data","own-language-packs","packages","es","resources"),{recursive:true});
      await writeFile(join(root,"data","own-language-packs","packages","es","resources","es-lit-001.jsonl"),bytes);
      resourceList.push({
        resourceId:"es-lit-001",family:"literary-corpus",relativePath:"resources/es-lit-001.jsonl",
        format:"jsonl",byteLength:bytes.byteLength,
        sha256:wrongHash?"0".repeat(64):sha256Bytes(bytes),languageTag:"es-ES",
        variantTags:["es-ES"],observedScripts:["Latn"],direction:"ltr",
        origin:"project-authored",rightsHolderReference:"project",
        rightsGrantReference:"grant:es-001",creatorReference:"creator:es-001",
        sourceReference:"source:es-001",createdAt:"2026-11-30T00:00:00.000Z",
        privacyStatus:"non-personal",
        review:{status:"pending",reviewerReferences:[],evidenceReference:"pending:human-review:es-lit-001"}
      });
    }
    const packageRoot=join(root,"data","own-language-packs","packages",code);
    await mkdir(packageRoot,{recursive:true});
    await writeFile(join(packageRoot,"manifest.json"),JSON.stringify(makeManifest(code,tags,resourceList),null,2));
    packages.push({baseLanguage:code,displayName:code,manifestPath:"packages/"+code+"/manifest.json"});
  }
  await mkdir(join(root,"data","own-language-packs"),{recursive:true});
  await writeFile(join(root,"data","own-language-packs","registry.json"),JSON.stringify({
    schemaVersion:"1.0.0",registryId:"OWN-LANGUAGE-PACKS-30",status:"tracking-only",
    requiredLanguageCount:30,packages
  },null,2));
  return root;
}

test("recorre 30 manifiestos y todas las variantes declaradas en el fixture sin recursos",async()=>{
  const root=await createArea1Root();
  try {
    const result=await scanArea1Packages({area1Root:root,projectId:"project-test"});
    assert.equal(result.expectedLanguageCount,30);
    assert.equal(result.area1ManifestCount,30);
    assert.equal(result.expectedVariantCount,EXPECTED_VARIANT_COUNT);
    assert.equal(result.documentCount,0);
    assert.equal(result.corpusResourceCount,0);
    assert.equal(result.status,"empty");
    assert.equal(result.languages.length,30);
    assert.ok(result.languages.every(item=>item.status==="not-received"));
    assert.equal(result.variants.filter(item=>item.status==="not-received").length,result.expectedVariantCount);
    assert.equal(result.gateEffect,"none");
  } finally { await rm(root,{recursive:true,force:true}); }
});


test("expone familias de recursos aún no implementadas y evita declararlas como inventario vacío",async()=>{
  const root=await createArea1Root();
  try {
    const manifestPath=join(root,"data","own-language-packs","packages","es","manifest.json");
    const manifest=JSON.parse(await readFile(manifestPath,"utf8"));
    manifest.resources.push({
      resourceId:"es-narrative-morphology-001",
      family:"narrative-morphology",
      relativePath:"resources/private-narrative-morphology.jsonl",
      format:"jsonl",
      variantTags:["es-ES"],
      review:{status:"pending"},
      privateMarker:"CONTENT_MUST_NOT_ENTER_THE_REPORT"
    });
    await writeFile(manifestPath,JSON.stringify(manifest,null,2));
    const result=await scanArea1Packages({area1Root:root,projectId:"project-test"});
    assert.equal(result.status,"partial");
    assert.equal(result.corpusResourceCount,0);
    assert.equal(result.unhandledResourceCount,1);
    assert.deepEqual(result.unhandledResourceFamilies,{"narrative-morphology":1});
    assert.equal(result.unhandledResources.length,1);
    assert.deepEqual(result.unhandledResources[0],{
      baseLanguage:"es",
      resourceId:"es-narrative-morphology-001",
      family:"narrative-morphology",
      status:"unsupported-family",
      format:"jsonl",
      resourceReviewStatus:"pending",
      variantTags:["es-ES"]
    });
    const es=result.languages.find(item=>item.language==="es");
    assert.equal(es.unhandledResourceCount,1);
    assert.deepEqual(es.unhandledResourceFamilies,{"narrative-morphology":1});
    const esEs=result.variants.find(item=>item.languageTag==="es-ES");
    assert.equal(esEs.unhandledResourceCount,1);
    assert.deepEqual(esEs.unhandledResourceFamilies,{"narrative-morphology":1});
    const serialized=JSON.stringify(result);
    assert.equal(serialized.includes("CONTENT_MUST_NOT_ENTER_THE_REPORT"),false);
    assert.equal(serialized.includes("private-narrative-morphology.jsonl"),false);
    assert.equal(result.gateEffect,"none");
  } finally { await rm(root,{recursive:true,force:true}); }
});

test("ingiere JSONL staged de Área 1 y reporta extracción sin publicar textos",async()=>{
  const root=await createArea1Root({withResource:true});
  try {
    const result=await scanArea1Packages({area1Root:root,projectId:"project-test"});
    assert.equal(result.area1ManifestCount,30);
    assert.equal(result.expectedLanguageCount,30);
    assert.equal(result.documentCount,3);
    assert.equal(result.corpusResourceCount,1);
    assert.equal(result.pendingCorpusResourceCount,1);
    assert.equal(result.approvedCorpusResourceCount,0);
    const es=result.languages.find(item=>item.language==="es");
    assert.equal(es.status,"partial");
    assert.deepEqual(es.receivedVariants,["es-ES"]);
    assert.ok(es.missingVariants.includes("es-MX"));
    const esEs=result.variants.find(item=>item.languageTag==="es-ES");
    assert.equal(esEs.status,"observed");
    assert.equal(esEs.documentCount,3);
    assert.equal(esEs.pendingResourceCount,1);
    assert.equal(esEs.approvedResourceCount,0);
    assert.ok(esEs.families["literary-corpus"]===3);
    assert.ok(result.variants.filter(item=>item.language!=="es").every(item=>item.status==="not-received"));
    const serialized=JSON.stringify(result);
    assert.equal(serialized.includes("La primera historia"),false);
    assert.equal(serialized.includes("Una segunda crónica"),false);
    assert.equal(result.gateEffect,"none");
  } finally { await rm(root,{recursive:true,force:true}); }
});

test("rechaza permisos directos de terceros durante el escaneo local del recurso",async()=>{
  const root=await createArea1Root({withResource:true,rightsBasis:"direct-permission"});
  try {
    const result=await scanArea1Packages({area1Root:root,projectId:"project-test"});
    assert.equal(result.documentCount,0);
    const resource=result.resources.find(item=>item.resourceId==="es-lit-001");
    assert.equal(resource.status,"blocked");
    assert.match(resource.error,/titularidad original del proyecto/);
    assert.equal(result.approvedCorpusResourceCount,0);
    assert.equal(result.gateEffect,"none");
  } finally { await rm(root,{recursive:true,force:true}); }
});

test("bloquea un recurso cuyo hash de manifiesto no coincide con los bytes locales",async()=>{
  const root=await createArea1Root({withResource:true,wrongHash:true});
  try {
    const result=await scanArea1Packages({area1Root:root,projectId:"project-test"});
    assert.equal(result.documentCount,0);
    const resource=result.resources.find(item=>item.resourceId==="es-lit-001");
    assert.equal(resource.status,"blocked");
    assert.match(resource.error,/SHA-256/);
    assert.equal(result.approvedCorpusResourceCount,0);
  } finally { await rm(root,{recursive:true,force:true}); }
});


test("mapea estados de adquisición a códigos CLI fail-closed",()=>{
  assert.equal(ingestionExitCode("observed"),0);
  assert.equal(ingestionExitCode("blocked"),2);
  assert.equal(ingestionExitCode("empty"),3);
  assert.equal(ingestionExitCode("partial"),4);
  assert.equal(ingestionExitCode("unexpected"),5);
});

test("el CLI conserva el informe pero devuelve error cuando no recibió corpus",async()=>{
  const root=await createArea1Root();
  const output=join(root,"private-report","empty-report.json");
  try {
    const exitCode=await main([
      "--area1-root",root,"--project-id","project-test","--output",output
    ]);
    const report=JSON.parse(await readFile(output,"utf8"));
    assert.equal(exitCode,3);
    assert.equal(report.status,"empty");
    assert.equal(report.cliExitCode,3);
    assert.equal(report.expectedLanguageCount,30);
    assert.equal(report.expectedVariantCount,EXPECTED_VARIANT_COUNT);
    assert.equal(report.documentCount,0);
    assert.equal(report.gateEffect,"none");
  } finally { await rm(root,{recursive:true,force:true}); }
});

test("el CLI devuelve estado parcial cuando falta cobertura aunque procese una variante",async()=>{
  const root=await createArea1Root({withResource:true});
  const output=join(root,"private-report","partial-report.json");
  try {
    const exitCode=await main([
      "--area1-root",root,"--project-id","project-test","--output",output
    ]);
    const report=JSON.parse(await readFile(output,"utf8"));
    assert.equal(exitCode,4);
    assert.equal(report.status,"partial");
    assert.equal(report.cliExitCode,4);
    assert.equal(report.documentCount,3);
    assert.equal(report.approvedCorpusResourceCount,0);
    assert.equal(report.expectedLanguageCount,30);
    assert.equal(report.expectedVariantCount,EXPECTED_VARIANT_COUNT);
    assert.equal(report.gateEffect,"none");
  } finally { await rm(root,{recursive:true,force:true}); }
});
