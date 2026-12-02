import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { DATA_URL, validateBatch } from "../scripts/verify-own-vocative-direct-quotation-60.mjs";
const raw=await readFile(DATA_URL,"utf8");
test("cubre vocativo y cita directa en los 30 idiomas",()=>{
 assert.deepEqual(validateBatch(raw),{records:60,languages:30,vocatives:30,directQuotations:30,uniqueIds:60,uniqueSentences:60});
});
test("rechaza un vocativo con offset incorrecto",()=>{
 const lines=raw.trimEnd().split(/\r?\n/u);const row=JSON.parse(lines[0]);row.vocativeSpan.startUtf16+=1;lines[0]=JSON.stringify(row);
 assert.throws(()=>validateBatch(lines.join("\n")),/span UTF-16 distinto/u);
});
test("rechaza una cita directa con offset incorrecto",()=>{
 const lines=raw.trimEnd().split(/\r?\n/u);const i=lines.findIndex(x=>JSON.parse(x).sampleKind==="direct-speech-quotation");const row=JSON.parse(lines[i]);row.quotationSpan.endUtf16-=1;lines[i]=JSON.stringify(row);
 assert.throws(()=>validateBatch(lines.join("\n")),/span UTF-16 distinto/u);
});
test("rechaza IDs duplicados",()=>{
 const lines=raw.trimEnd().split(/\r?\n/u);const a=JSON.parse(lines[0]),b=JSON.parse(lines[1]);b.entryId=a.entryId;lines[1]=JSON.stringify(b);
 assert.throws(()=>validateBatch(lines.join("\n")),/IDs duplicados/u);
});
