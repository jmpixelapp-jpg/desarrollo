import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {DATA_URL,validateBatch} from "../scripts/verify-own-duration-deadline-60.mjs";
const raw=await readFile(DATA_URL,"utf8");
test("covers event duration and temporal deadlines in all 30 languages",()=>{assert.deepEqual(validateBatch(raw),{records:60,languages:30,duration:30,deadline:30,uniqueIds:60,uniqueSentences:60});});
test("rejects an altered duration-expression UTF-16 span",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const i=lines.findIndex(x=>JSON.parse(x).sampleKind==="event-duration-adverbial");const r=JSON.parse(lines[i]);r.durationExpressionSpan.endUtf16-=1;lines[i]=JSON.stringify(r);assert.throws(()=>validateBatch(lines.join("\n")),/UTF-16 span does not match/u);});
test("rejects an altered deadline-expression UTF-16 span",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const i=lines.findIndex(x=>JSON.parse(x).sampleKind==="temporal-deadline-adverbial");const r=JSON.parse(lines[i]);r.deadlineExpressionSpan.startUtf16+=1;lines[i]=JSON.stringify(r);assert.throws(()=>validateBatch(lines.join("\n")),/UTF-16 span does not match/u);});
test("rejects duplicate IDs",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const a=JSON.parse(lines[0]),b=JSON.parse(lines[1]);b.entryId=a.entryId;lines[1]=JSON.stringify(b);assert.throws(()=>validateBatch(lines.join("\n")),/duplicate IDs/u);});
