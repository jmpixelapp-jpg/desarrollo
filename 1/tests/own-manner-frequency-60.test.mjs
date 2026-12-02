import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {DATA_URL,validateBatch} from "../scripts/verify-own-manner-frequency-60.mjs";
const raw=await readFile(DATA_URL,"utf8");
test("covers manner and event-frequency adverbials in all 30 languages",()=>{assert.deepEqual(validateBatch(raw),{records:60,languages:30,manner:30,eventFrequency:30,uniqueIds:60,uniqueSentences:60});});
test("rejects an incorrect UTF-16 manner-expression span",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const i=lines.findIndex(x=>JSON.parse(x).sampleKind==="manner-adverbial-modification");const r=JSON.parse(lines[i]);r.mannerExpressionSpan.endUtf16-=1;lines[i]=JSON.stringify(r);assert.throws(()=>validateBatch(lines.join("\n")),/UTF-16 span does not match/u);});
test("rejects an incorrect UTF-16 frequency-expression span",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const i=lines.findIndex(x=>JSON.parse(x).sampleKind==="event-frequency-adverbial");const r=JSON.parse(lines[i]);r.frequencyExpressionSpan.startUtf16+=1;lines[i]=JSON.stringify(r);assert.throws(()=>validateBatch(lines.join("\n")),/UTF-16 span does not match/u);});
test("rejects duplicate IDs",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const a=JSON.parse(lines[0]),b=JSON.parse(lines[1]);b.entryId=a.entryId;lines[1]=JSON.stringify(b);assert.throws(()=>validateBatch(lines.join("\n")),/duplicate IDs/u);});
