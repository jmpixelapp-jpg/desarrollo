import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateRegionalVariantSupplement, verifyRegionalVariantSupplement } from "../scripts/verify-own-regional-variant-supplement.mjs";
const DATA=resolve(dirname(fileURLToPath(import.meta.url)),"../data/own-language-packs/drafts/own-regional-variant-supplement-134-v0.1.0.jsonl");
test("134 original supplement texts cover two sample kinds for all 67 regional tags",async()=>{
 const r=await verifyRegionalVariantSupplement();assert.equal(r.variantCount,67);assert.equal(r.rowCount,134);assert.equal(r.languageCount,30);assert.equal(r.nativeReviewPending,true);assert.equal(r.empiricalCorpusCount,0);assert.match(r.sha256,/^[a-f0-9]{64}$/u);
});
test("every regional variant has one micro-narrative and one dialogue with review pending",async()=>{
 const rows=validateRegionalVariantSupplement(await readFile(DATA,"utf8"));assert.equal(rows.length,134);assert.ok(rows.every(x=>x.review.regionalUsageStatus==="pending"));
});
test("the validator rejects an incomplete regional supplement",async()=>{
 const source=await readFile(DATA,"utf8");const lines=source.trimEnd().split("\n");assert.throws(()=>validateRegionalVariantSupplement(lines.slice(0,-1).join("\n")),/exactly 134 rows/u);
});
