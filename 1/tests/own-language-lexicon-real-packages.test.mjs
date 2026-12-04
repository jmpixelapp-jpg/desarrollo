import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {lstat,readFile,realpath} from "node:fs/promises";
import {dirname,relative,resolve,isAbsolute} from "node:path";
import {fileURLToPath} from "node:url";
import {validateLanguageDataPackageManifest} from "../dist/language-data-package.js";
import {processLanguageDocumentWithApprovedLexiconPackages} from "../dist/index.js";
import {validateLanguageLexiconJsonl,validateLanguageLexiconCollection} from "../dist/language-lexicon-jsonl.js";

const AREA_ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const DATA_ROOT=resolve(AREA_ROOT,"data/own-language-packs");
const LANGUAGES=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
function inside(root,path){const rel=relative(root,path);return rel!==""&&rel!==".."&&!rel.startsWith(".."+"/")&&!isAbsolute(rel);}

test("valida los recursos lexicon reales de los 30 paquetes y no expone sus entradas",async()=>{
 const registry=JSON.parse(await readFile(resolve(DATA_ROOT,"registry.json"),"utf8"));
 assert.equal(registry.registryId,"OWN-LANGUAGE-PACKS-30");
 assert.equal(registry.requiredLanguageCount,30);
 assert.equal(registry.packages.length,30);
 assert.deepEqual(registry.packages.map(x=>x.baseLanguage),LANGUAGES);
 let packageCount=0,resourceCount=0,entryCount=0,pendingResourceCount=0,runtimePackageCount=0;
 for(const item of registry.packages){
  const manifestPath=resolve(DATA_ROOT,item.manifestPath);
  assert.ok(inside(DATA_ROOT,manifestPath));
  const manifest=JSON.parse(await readFile(manifestPath,"utf8"));
  const validation=validateLanguageDataPackageManifest(manifest);
  assert.equal(validation.status,"valid","manifest "+item.baseLanguage);
  assert.equal(manifest.baseLanguage,item.baseLanguage);
  const packageRoot=dirname(manifestPath);
  const resources=manifest.resources.filter(x=>x.family==="lexicon");
  assert.ok(resources.length>=2,"expected core and expanded lexicon in "+item.baseLanguage);
  const groups=[];
  for(const resource of resources){
   assert.equal(resource.format,"jsonl");
   const assetPath=resolve(packageRoot,resource.relativePath);
   assert.ok(inside(packageRoot,assetPath));
   const info=await lstat(assetPath);
   assert.ok(info.isFile()&&!info.isSymbolicLink());
   assert.ok(inside(packageRoot,await realpath(assetPath)));
   const bytes=await readFile(assetPath);
   assert.equal(bytes.byteLength,resource.byteLength,"byteLength "+item.baseLanguage+"/"+resource.resourceId);
   assert.equal(createHash("sha256").update(bytes).digest("hex"),resource.sha256,"SHA-256 "+item.baseLanguage+"/"+resource.resourceId);
   const text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
   const result=validateLanguageLexiconJsonl({text,baseLanguage:item.baseLanguage,targetVariantTags:resource.variantTags});
   assert.equal(result.status,"valid","lexicon "+item.baseLanguage+"/"+resource.resourceId);
   if(result.status!=="valid")continue;
   if(resource.review.status==="approved")assert.equal(result.reviewStatus,"approved");
   if(resource.review.status!=="approved")pendingResourceCount++;
   groups.push({resourceId:resource.resourceId,entries:result.entries});
   resourceCount++;
   entryCount+=result.entryCount;
  }
  assert.equal(validateLanguageLexiconCollection(groups).status,"valid","duplicate entries in "+item.baseLanguage);

  // Exercise the actual RUNTIME-30 package adapter against every repository
  // manifest. The current resources are drafts: omit asset bytes deliberately
  // and verify that review-pending packages expose no lexicon rows.
  const runtimeResult=await processLanguageDocumentWithApprovedLexiconPackages({
   document:{
    projectId:"own-language-packages-runtime-30",
    documentId:"pending-"+item.baseLanguage,
    revision:1,
    fileName:item.baseLanguage+".txt",
    bytes:new TextEncoder().encode("Prueba sintética RUNTIME-30 "+item.baseLanguage),
    languageTag:item.baseLanguage
   },
   lexiconPackages:[{languageTag:item.baseLanguage,manifest,assets:[]}]
  });
  assert.ok(runtimeResult.document,"runtime document "+item.baseLanguage);
  assert.equal(runtimeResult.document.source.reconstructionExact,true,"exact reconstruction "+item.baseLanguage);
  assert.equal(runtimeResult.lexiconCoverage.declaredVariantCount,1,"declared locale "+item.baseLanguage);
  assert.equal(runtimeResult.lexiconCoverage.suppliedPackageCount,1,"supplied package "+item.baseLanguage);
  assert.equal(runtimeResult.lexiconCoverage.loadedPackageCount,0,"no pending package loaded "+item.baseLanguage);
  assert.equal(runtimeResult.lexiconCoverage.loadedEntryCount,0,"no pending entry leaked "+item.baseLanguage);
  assert.equal(runtimeResult.lexiconCoverage.allSuppliedPackagesLoaded,false,"pending package remains blocked "+item.baseLanguage);
  assert.equal(runtimeResult.lexiconCoverage.byVariant[0]?.languageTag,item.baseLanguage,"exact locale isolation "+item.baseLanguage);
  assert.equal(runtimeResult.lexiconCoverage.byVariant[0]?.status,"pending","review gate "+item.baseLanguage);
  assert.equal(runtimeResult.lexiconCoverage.byVariant[0]?.entryCount,0,"zero rows "+item.baseLanguage);
  assert.equal(runtimeResult.status,"partial","runtime reports blocked lexicon "+item.baseLanguage);
  runtimePackageCount++;
  packageCount++;
 }
 assert.equal(packageCount,30);
 assert.equal(runtimePackageCount,30,"all 30 real packages exercised through RUNTIME-30");
 assert.equal(resourceCount>=60,true);
 assert.equal(entryCount>=1440,true);
 assert.equal(pendingResourceCount>0,true);
});
