import test from "node:test";
import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { verifyLexiconV030Drafts } from "../scripts/verify-lexicon-v0.3-drafts.mjs";
test("30 borradores v0.3.0 íntegros y fuera de los manifiestos funcionales",async()=>{
 const result=await verifyLexiconV030Drafts();
 assert.deepEqual(result,{status:"verified-unregistered-draft",languageCount:30,draftFileCount:30,draftEntryCount:960,activeLexiconResourceCount:60,activeLexiconEntryCount:1440,activeDraftConceptOverlapCount:0,packageManifestVersion:"0.0.4",packageIntegration:false,punctuationResourceCount:30,punctuationReviewStatus:"pending"});
});


test("rechaza solapamiento de conceptos entre borrador 0.3.0 y paquete activo",async()=>{
 const areaRoot=resolve(dirname(fileURLToPath(import.meta.url)),"..");
 const sourceRoot=resolve(areaRoot,"data/own-language-packs");
 const temporaryParent=await mkdtemp(join(tmpdir(),"own-lexicon-v030-"));
 const packageRoot=join(temporaryParent,"own-language-packs");
 try{
  await cp(sourceRoot,packageRoot,{recursive:true});
  const manifestPath=join(packageRoot,"packages","en","manifest.json");
  const manifest=JSON.parse(await readFile(manifestPath,"utf8"));
  const core=manifest.resources.find(x=>x.family==="lexicon"&&x.resourceId.includes("core"));
  assert.ok(core);
  const resourcePath=join(packageRoot,"packages","en",core.relativePath);
  const activeRows=(await readFile(resourcePath,"utf8")).trimEnd().split("\n").map(JSON.parse);
  activeRows[0].conceptId="BREAD";
  const bytes=Buffer.from(activeRows.map(JSON.stringify).join("\n")+"\n","utf8");
  await writeFile(resourcePath,bytes);
  core.byteLength=bytes.byteLength;
  core.sha256=createHash("sha256").update(bytes).digest("hex");
  await writeFile(manifestPath,JSON.stringify(manifest,null,2)+"\n");
  await assert.rejects(
   verifyLexiconV030Drafts({packageRoot}),
   /solapamiento de conceptId del borrador con léxico activo/
  );
 }finally{
  await rm(temporaryParent,{recursive:true,force:true});
 }
});
