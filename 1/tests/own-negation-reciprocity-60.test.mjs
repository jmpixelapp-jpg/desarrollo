import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { DATA_URL, validateBatch } from "../scripts/verify-own-negation-reciprocity-60.mjs";
const raw=await readFile(DATA_URL,"utf8");
test("el lote cubre negación y reciprocidad en los 30 idiomas",()=>{assert.deepEqual(validateBatch(raw),{records:60,languages:30,clausalNegation:30,reciprocalEvents:30,uniqueIds:60});});
test("rechaza un marcador de negación desplazado",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const row=JSON.parse(lines[0]);row.negationMarker.startUtf16+=1;lines[0]=JSON.stringify(row);assert.throws(()=>validateBatch(lines.join("\n")),/span UTF-16 distinto/u);});
test("rechaza un marcador recíproco desplazado",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const i=lines.findIndex(x=>JSON.parse(x).sampleKind==="reciprocal-event");const row=JSON.parse(lines[i]);row.reciprocalMarker.endUtf16-=1;lines[i]=JSON.stringify(row);assert.throws(()=>validateBatch(lines.join("\n")),/span UTF-16 distinto/u);});
test("rechaza IDs duplicados",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const a=JSON.parse(lines[0]),b=JSON.parse(lines[1]);b.entryId=a.entryId;lines[1]=JSON.stringify(b);assert.throws(()=>validateBatch(lines.join("\n")),/IDs duplicados/u);});