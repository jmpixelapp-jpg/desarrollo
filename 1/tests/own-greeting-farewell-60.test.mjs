import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {DATA_URL,validateBatch} from "../scripts/verify-own-greeting-farewell-60.mjs";
const raw=await readFile(DATA_URL,"utf8");
test("cubre saludos y despedidas en los 30 idiomas",()=>{assert.deepEqual(validateBatch(raw),{records:60,languages:30,greetings:30,farewells:30,uniqueIds:60,uniqueSentences:60});});
test("rechaza offsets UTF-16 incorrectos en la fórmula de saludo",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const i=lines.findIndex(x=>JSON.parse(x).sampleKind==="greeting-contact-opening");const r=JSON.parse(lines[i]);r.greetingFormulaSpan.endUtf16-=1;lines[i]=JSON.stringify(r);assert.throws(()=>validateBatch(lines.join("\n")),/span UTF-16 distinto/u);});
test("rechaza offsets UTF-16 incorrectos en el contacto futuro",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const i=lines.findIndex(x=>JSON.parse(x).sampleKind==="farewell-leave-taking");const r=JSON.parse(lines[i]);r.futureContactSpan.startUtf16+=1;lines[i]=JSON.stringify(r);assert.throws(()=>validateBatch(lines.join("\n")),/span UTF-16 distinto/u);});
test("rechaza IDs duplicados",()=>{const lines=raw.trimEnd().split(/\r?\n/u);const a=JSON.parse(lines[0]),b=JSON.parse(lines[1]);b.entryId=a.entryId;lines[1]=JSON.stringify(b);assert.throws(()=>validateBatch(lines.join("\n")),/IDs duplicados/u);});
