import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateOwnLanguageContentBatch120, verifyOwnLanguageContentBatch120 } from "../scripts/verify-own-language-content-batch-120.mjs";

const DATA_PATH=resolve(dirname(fileURLToPath(import.meta.url)),"../data/own-language-packs/drafts/own-original-language-content-120-v0.2.0.jsonl");

test("120 textos nuevos cubren cuatro clases en cada uno de los 30 idiomas",async()=>{
 const result=await verifyOwnLanguageContentBatch120();
 assert.equal(result.languageCount,30);
 assert.equal(result.recordCount,120);
 assert.equal(result.recordsPerLanguage,4);
 assert.equal(result.nativeReviewPending,true);
 assert.equal(result.empiricalCorpusCount,0);
 assert.equal(result.approvedResourceCount,0);
 assert.match(result.sha256,/^[a-f0-9]{64}$/u);
});

test("los registros usan IDs nuevos y conservan su estado de borrador",async()=>{
 const rows=validateOwnLanguageContentBatch120(await readFile(DATA_PATH,"utf8"));
 assert.equal(rows.length,120);
 assert.ok(rows.every(row=>Number(row.sampleId.slice(-3))>=4));
 assert.ok(rows.every(row=>row.authorship.translatedFrom===null));
 assert.ok(rows.every(row=>row.review.goldStatus==="not-gold"));
});

test("el validador rechaza filas duplicadas",async()=>{
 const source=await readFile(DATA_PATH,"utf8");
 const first=source.trimEnd().split("\n")[0];
 assert.throws(()=>validateOwnLanguageContentBatch120(source+first+"\n"),/expected exactly 120|unique/u);
});

test("el validador rechaza un lote incompleto",async()=>{
 const rows=(await readFile(DATA_PATH,"utf8")).trimEnd().split("\n");
 assert.throws(()=>validateOwnLanguageContentBatch120(rows.slice(0,-1).join("\n")),/expected exactly 120/u);
});
