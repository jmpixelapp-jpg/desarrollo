import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {DATA_URL,validateBatch} from "../scripts/verify-own-character-role-change-60.mjs";
const raw=await readFile(DATA_URL,"utf8");
test("covers initial and replacement roles in all 30 languages",()=>{assert.deepEqual(validateBatch(raw),{records:60,languages:30,initialRoles:30,replacementRoles:30,linkedRoleTimelines:30,uniqueIds:60,uniqueExamples:60,verifiedUtf16Spans:180});});
test("rejects a modified role evidence span",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const i=lines.findIndex(x=>JSON.parse(x).sampleKind==="replacement-role");const r=JSON.parse(lines[i]);r.roleEvidenceSpan.endUtf16-=1;lines[i]=JSON.stringify(r);assert.throws(()=>validateBatch(lines.join("\n")),/UTF-16 span does not match/u);});
test("rejects a replacement without the prior role link",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const i=lines.findIndex(x=>JSON.parse(x).sampleKind==="replacement-role");const r=JSON.parse(lines[i]);r.priorRoleId="unrelated-role";lines[i]=JSON.stringify(r);assert.throws(()=>validateBatch(lines.join("\n")),/strictEqual|AssertionError/u);});
test("rejects duplicate entry IDs",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const a=JSON.parse(lines[0]),b=JSON.parse(lines[1]);b.entryId=a.entryId;lines[1]=JSON.stringify(b);assert.throws(()=>validateBatch(lines.join("\n")),/duplicate IDs/u);});
