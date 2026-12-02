import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { DATA_URL, validateBatch } from "../scripts/verify-own-apology-gratitude-60.mjs";
const raw=await readFile(DATA_URL,"utf8");
test("cubre disculpa con reparación y agradecimiento en los 30 idiomas",()=>{
 assert.deepEqual(validateBatch(raw),{records:60,languages:30,apologies:30,gratitude:30,uniqueIds:60,uniqueSentences:60});
});
test("rechaza una marca de disculpa con offset incorrecto",()=>{
 const lines=raw.trimEnd().split(/\r?\n/u);const row=JSON.parse(lines[0]);row.speechActMarkerSpan.endUtf16-=1;lines[0]=JSON.stringify(row);
 assert.throws(()=>validateBatch(lines.join("\n")),/span UTF-16 distinto/u);
});
test("rechaza un beneficio agradecido con offset incorrecto",()=>{
 const lines=raw.trimEnd().split(/\r?\n/u);const i=lines.findIndex(x=>JSON.parse(x).sampleKind==="gratitude-for-assistance");const row=JSON.parse(lines[i]);row.recognizedBenefitSpan.startUtf16+=1;lines[i]=JSON.stringify(row);
 assert.throws(()=>validateBatch(lines.join("\n")),/span UTF-16 distinto/u);
});
test("rechaza IDs duplicados",()=>{
 const lines=raw.trimEnd().split(/\r?\n/u);const a=JSON.parse(lines[0]),b=JSON.parse(lines[1]);b.entryId=a.entryId;lines[1]=JSON.stringify(b);
 assert.throws(()=>validateBatch(lines.join("\n")),/IDs duplicados/u);
});
