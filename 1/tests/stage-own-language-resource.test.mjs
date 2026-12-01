import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { stageOwnLanguageResource } from "../scripts/stage-own-language-resource.mjs";

const languages=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const timestamp="2026-11-30T20:00:00.000Z";
async function fixture(t) {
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
    targetVariantTags:["es"],createdAt:timestamp,ownerReference:"project",resources:[]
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
test("rechaza contadores insuficientes de corpus y no modifica manifiesto",async t=>{
  const state=await fixture(t);
  const before=await readFile(join(state.packageRoot,"manifest.json"));
  await assert.rejects(stageOwnLanguageResource(resourceInput(state,{
    resourceId:"es-literary-001",family:"literary-corpus",
    corpusStats:{documentCount:1,independentSourceCount:1,genreCount:1,testDocumentCount:0}
  })),/no cumple el contrato de datos|3 documentos/);
  assert.deepEqual(await readFile(join(state.packageRoot,"manifest.json")),before);
  assert.deepEqual(await readdir(join(state.packageRoot,"resources")),[]);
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
test("no incorpora gold sin aprobación doble y adjudicación",async t=>{
  const state=await fixture(t);
  await assert.rejects(stageOwnLanguageResource(resourceInput(state,{
    resourceId:"es-gold-001",family:"gold-evaluation",
    corpusStats:{documentCount:3,independentSourceCount:2,genreCount:2,testDocumentCount:1}
  })),/requiere dos revisores|Gold exige/);
  assert.deepEqual(await readdir(join(state.packageRoot,"resources")),[]);
});
