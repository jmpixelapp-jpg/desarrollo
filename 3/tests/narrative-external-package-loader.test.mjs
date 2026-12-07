import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm,symlink,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {loadRightsReviewedNarrativePackage} from "../scripts/narrative-external-package-loader.mjs";

const REPOSITORY_ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../..");
function validItem(){
 const permissions={download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:false};
 const layer=(name,licenseId)=>({layer:name,licenseId,evidenceUrl:"https://example.org/rights/"+name,
  rightsReview:{status:"approved",reviewerReference:"fixture-review-"+name,reviewedAt:"2026-12-06",
   method:"fixture-only independent rights-layer review",jurisdiction:"Brazil and US",
   evidenceUrl:"https://example.org/rights/"+name},
  permissions:{...permissions},attributionRequired:false});
 return {
  id:"external-event-en-001",task:"event",text:"The traveller opened the gate and entered the city.",
  label:"signal-present",language:"en",variant:"en-US",
  provenance:{origin:"external-corpus",sourceId:"wikisource-work-001",workId:"work-001",
   release:"revision-123",licenseId:"public-domain",rightsVerified:true,
   rightsEvidenceUrl:"https://example.org/rights/work-001",jurisdiction:"Brazil and US",
   purpose:"training",split:"train"},
  continuity:{continuityId:"work-001",sequenceIndex:0,sequenceOffset:12},
  rightsManifest:{provider:"Wikisource",title:"Example public-domain story",authorOrRightsholder:"Public-domain author",
   sourceUrl:"https://example.org/work-001",release:"revision-123",retrievedAt:"2026-12-06T12:00:00Z",
   checksumSha256:"a".repeat(64),textLicenseId:"public-domain",annotationLicenseId:"CC0-1.0",
   jurisdiction:"Brazil and US",rightsLayers:[
    layer("text","public-domain"),layer("underlying-work","public-domain"),
    layer("transcription","CC0-1.0"),layer("annotation","CC0-1.0")],
   permissions:{download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:true},
   privacyReview:{status:"approved",reviewerReference:"fixture-privacy-review",reviewedAt:"2026-12-06",
    evidenceUrl:"https://example.org/privacy",method:"fixture-only privacy review"},
   retention:"private-90-days",accessControl:"restricted-private-runner",
   attributionRequired:false},
  variantReview:{status:"approved",reviewerReference:"fixture-variant-review",reviewedAt:"2026-12-06",
   method:"fixture-only locale review",evidenceUrl:"https://example.org/variant"},
  annotationProvenance:{status:"weak",method:"fixture-only weak label",licenseId:"CC0-1.0",
   rightsVerified:true,rightsEvidenceUrl:"https://example.org/rights/annotation",
   reviewerReference:"fixture-annotation-review",reviewedAt:"2026-12-06"}
 };
}
test("loads only rights-reviewed private narrative examples and returns aggregate provenance",async()=>{
 const directory=await mkdtemp(path.join(tmpdir(),"comprension30-external-"));
 try{
  const filename=path.join(directory,"examples.jsonl");
  await writeFile(filename,JSON.stringify(validItem())+"\n",{encoding:"utf8",mode:0o600});
  const loaded=await loadRightsReviewedNarrativePackage(filename,{repositoryRoot:REPOSITORY_ROOT});
  assert.equal(loaded.examples.length,1);
  assert.equal(loaded.report.status,"rights-reviewed-external-narrative-package-admitted");
  assert.equal(loaded.report.records,1);
  assert.equal(loaded.report.sourceCount,1);
  assert.equal(loaded.report.workCount,1);
  assert.equal(loaded.report.taskCounts.event,1);
  assert.equal(loaded.report.splitCounts.train,1);
  assert.equal(loaded.report.rawTextLogged,false);
 }finally{await rm(directory,{recursive:true,force:true});}
});
test("rejects an external package stored inside the repository",async()=>{
 await assert.rejects(()=>loadRightsReviewedNarrativePackage(
  path.join(REPOSITORY_ROOT,"3","private-external-examples.jsonl"),{repositoryRoot:REPOSITORY_ROOT}
 ),/fuera del repositorio/u);
});
test("rejects a package reached through a parent symlink into the repository",async()=>{
 const directory=await mkdtemp(path.join(tmpdir(),"comprension30-parent-symlink-"));
 try{
  const linkedDirectory=path.join(directory,"linked-repository");
  await symlink(REPOSITORY_ROOT,linkedDirectory,"dir");
  await assert.rejects(()=>loadRightsReviewedNarrativePackage(
   path.join(linkedDirectory,"3","package.json"),{repositoryRoot:REPOSITORY_ROOT}
  ),/fuera del repositorio/u);
 }finally{await rm(directory,{recursive:true,force:true});}
});
test("rejects an unreviewed or non-canonical external example",async()=>{
 const directory=await mkdtemp(path.join(tmpdir(),"comprension30-invalid-"));
 try{
  const filename=path.join(directory,"examples.jsonl");
  const invalid=validItem();
  invalid.rightsManifest.rightsLayers[0].rightsReview=undefined;
  await writeFile(filename,JSON.stringify(invalid)+"\n",{encoding:"utf8",mode:0o600});
  await assert.rejects(()=>loadRightsReviewedNarrativePackage(filename,{repositoryRoot:REPOSITORY_ROOT}),/derechos por capa|rights-layer|rights review|derechos/i);
  const invalidTag=validItem();invalidTag.variant="en-ZZ";
  await writeFile(filename,JSON.stringify(invalidTag)+"\n",{encoding:"utf8",mode:0o600});
  await assert.rejects(()=>loadRightsReviewedNarrativePackage(filename,{repositoryRoot:REPOSITORY_ROOT}),/tag de idioma\/variante/iu);
 }finally{await rm(directory,{recursive:true,force:true});}
});
test("missing external package is an explicit empty admission, not an implicit source claim",async()=>{
 const loaded=await loadRightsReviewedNarrativePackage(undefined,{repositoryRoot:REPOSITORY_ROOT});
 assert.deepEqual(loaded.examples,[]);
 assert.equal(loaded.report,null);
});
