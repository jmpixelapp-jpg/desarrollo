import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { DATA_URL, validateBatch } from "../scripts/verify-own-reflexive-causative-60.mjs";
const raw=await readFile(DATA_URL,"utf8");
test("el lote contiene fenómenos reflexivos y causativos en los 30 idiomas",()=>{assert.deepEqual(validateBatch(raw),{records:60,languages:30,reflexive:30,causative:30,uniqueIds:60});});
test("rechaza un marcador reflexivo con offset alterado",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const row=JSON.parse(lines[0]);row.reflexiveMarker.startUtf16+=1;lines[0]=JSON.stringify(row);assert.throws(()=>validateBatch(lines.join("\n")),/span UTF-16 distinto/u);});
test("rechaza un marcador causativo con offset alterado",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const i=lines.findIndex(x=>JSON.parse(x).sampleKind==="causative-event");const row=JSON.parse(lines[i]);row.causativeMarker.endUtf16-=1;lines[i]=JSON.stringify(row);assert.throws(()=>validateBatch(lines.join("\n")),/span UTF-16 distinto/u);});
test("rechaza IDs duplicados",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const a=JSON.parse(lines[0]),b=JSON.parse(lines[1]);b.entryId=a.entryId;lines[1]=JSON.stringify(b);assert.throws(()=>validateBatch(lines.join("\n")),/IDs duplicados/u);});