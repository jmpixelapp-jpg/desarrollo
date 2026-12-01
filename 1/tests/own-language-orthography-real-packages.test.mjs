import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {lstat,readFile,realpath} from "node:fs/promises";
import {dirname,relative,resolve,isAbsolute} from "node:path";
import {fileURLToPath} from "node:url";
import {validateLanguageDataPackageManifest} from "../dist/language-data-package.js";
import {validateLanguageOrthographyJsonl,validateLanguageOrthographyCollection} from "../dist/language-orthography-jsonl.js";
const AREA_ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const DATA_ROOT=resolve(AREA_ROOT,"data/own-language-packs");
const LANGUAGES=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
function inside(root,path){const r=relative(root,path);return r!==""&&r!==".."&&!r.startsWith(".."+"/")&&!isAbsolute(r);}
test("valida los 180 ejemplos Unicode propios de los 30 paquetes sin imprimir su contenido",async()=>{
 const registry=JSON.parse(await readFile(resolve(DATA_ROOT,"registry.json"),"utf8"));
 assert.equal(registry.packages.length,30);
 assert.deepEqual(registry.packages.map(x=>x.baseLanguage),LANGUAGES);
 let sampleCount=0,resourceCount=0,pendingCount=0;
 for(const item of registry.packages){
  const manifestPath=resolve(DATA_ROOT,item.manifestPath);assert.ok(inside(DATA_ROOT,manifestPath));
  const manifest=JSON.parse(await readFile(manifestPath,"utf8"));
  assert.equal(validateLanguageDataPackageManifest(manifest).status,"valid");
  const packageRoot=dirname(manifestPath);
  const resources=manifest.resources.filter(x=>x.family==="orthography-unicode");
  assert.equal(resources.length,1,"un recurso orthography por idioma: "+item.baseLanguage);
  const groups=[];
  for(const resource of resources){
   assert.equal(resource.format,"jsonl");
   const asset=resolve(packageRoot,resource.relativePath);assert.ok(inside(packageRoot,asset));
   const info=await lstat(asset);assert.ok(info.isFile()&&!info.isSymbolicLink());assert.ok(inside(packageRoot,await realpath(asset)));
   const bytes=await readFile(asset);assert.equal(bytes.byteLength,resource.byteLength);
   assert.equal(createHash("sha256").update(bytes).digest("hex"),resource.sha256);
   const text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
   const result=validateLanguageOrthographyJsonl({text,baseLanguage:item.baseLanguage,targetVariantTags:resource.variantTags});
   assert.equal(result.status,"valid","orthography "+item.baseLanguage);
   if(result.status!=="valid")continue;
   if(resource.review.status==="approved")assert.equal(result.reviewStatus,"approved");
   else pendingCount++;
   groups.push({resourceId:resource.resourceId,samples:result.samples});
   sampleCount+=result.sampleCount;resourceCount++;
  }
  assert.equal(validateLanguageOrthographyCollection(groups).status,"valid");
 }
 assert.equal(resourceCount,30);assert.equal(sampleCount,180);assert.equal(pendingCount,30);
});
