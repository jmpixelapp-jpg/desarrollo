import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { verifyPunctuationTypographyDrafts } from "../scripts/verify-punctuation-typography-drafts.mjs";

const areaRoot = fileURLToPath(new URL("..",import.meta.url));

test("verifica 180 muestras tipográficas originales distribuidas en 30 idiomas",async()=>{
 const report=await verifyPunctuationTypographyDrafts();
 assert.equal(report.status,"STAGED_PENDING_REVIEW");
 assert.equal(report.languageCount,30);
 assert.equal(report.sampleCount,180);
 assert.equal(report.samplesPerLanguage,6);
 assert.equal(report.packageRegisteredCount,30);
 assert.equal(report.registeredSampleCount,180);
 assert.equal(report.approvedSampleCount,0);
 assert.equal(report.runtimeIntegratedSampleCount,0);
 assert.equal(report.empiricalCorpusContribution,0);
 assert.equal(report.readyOfflinePackageCount,0);
 assert.equal(report.gData30,"BLOCKED");
 assert.equal(report.gateEffect,"none");
 assert.ok(report.languages.every(x=>x.status==="package-integrity-verified-pending-review"&&x.runtimeIntegrated===false));
});

test("rechaza alteración de bytes aunque el JSONL continúe siendo texto válido",async()=>{
 const tempRoot=await mkdtemp(resolve(tmpdir(),"punctuation-drafts-"));
 try{
  const relative="data/own-language-packs/drafts/punctuation-typography-v0.1.0";
  const destination=resolve(tempRoot,relative);
  await mkdir(destination,{recursive:true});
  for(const name of ["registry.json","samples.jsonl"])await writeFile(resolve(destination,name),await readFile(resolve(areaRoot,relative,name)));
  const dataPath=resolve(destination,"samples.jsonl");
  const bytes=await readFile(dataPath);
  await writeFile(dataPath,Buffer.concat([bytes,Buffer.from(" ","utf8")]));
  await assert.rejects(verifyPunctuationTypographyDrafts({areaRoot:tempRoot}),/byteLength del archivo general no coincide/);
 }finally{
  await rm(tempRoot,{recursive:true,force:true});
 }
});
