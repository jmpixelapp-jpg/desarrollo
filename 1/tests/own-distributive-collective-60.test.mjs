import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {DATA_URL,validateBatch} from "../scripts/verify-own-distributive-collective-60.mjs";
const raw=await readFile(DATA_URL,"utf8");
test("covers distributive and collective event readings across all 30 languages",()=>{assert.deepEqual(validateBatch(raw),{records:60,languages:30,distributive:30,collective:30,uniqueIds:60,uniqueSentences:60});});
test("rejects an altered distributive marker UTF-16 span",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const i=lines.findIndex(x=>JSON.parse(x).sampleKind==="distributive-event-reading");const r=JSON.parse(lines[i]);r.distributiveMarkerSpan.endUtf16-=1;lines[i]=JSON.stringify(r);assert.throws(()=>validateBatch(lines.join("\n")),/UTF-16 span does not match/u);});
test("rejects an altered collective marker UTF-16 span",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const i=lines.findIndex(x=>JSON.parse(x).sampleKind==="collective-event-reading");const r=JSON.parse(lines[i]);r.collectiveMarkerSpan.startUtf16+=1;lines[i]=JSON.stringify(r);assert.throws(()=>validateBatch(lines.join("\n")),/UTF-16 span does not match/u);});
test("rejects duplicate IDs",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const a=JSON.parse(lines[0]),b=JSON.parse(lines[1]);b.entryId=a.entryId;lines[1]=JSON.stringify(b);assert.throws(()=>validateBatch(lines.join("\n")),/duplicate IDs/u);});
