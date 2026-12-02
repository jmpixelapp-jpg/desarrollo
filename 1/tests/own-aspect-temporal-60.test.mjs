import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { BASE_LANGUAGES, validateOwnAspectTemporal60 } from "../scripts/verify-own-aspect-temporal-60.mjs";
const DATA=resolve(dirname(fileURLToPath(import.meta.url)),"../data/own-language-packs/drafts/own-original-aspect-temporal-60-v0.1.0.jsonl");
const source=await readFile(DATA,"utf8");
test("60 original draft records cover aspect and temporal sequence in all 30 base languages",()=>{
 const rows=validateOwnAspectTemporal60(source);assert.equal(rows.length,60);assert.equal(BASE_LANGUAGES.length,30);
 assert.equal(rows.filter(x=>x.sampleKind==="verbal-aspect-ongoing").length,30);
 assert.equal(rows.filter(x=>x.sampleKind==="temporal-reference-sequence").length,30);
});
test("validator rejects corrupted UTF-16 offsets",()=>{
 const lines=source.trimEnd().split("\n");const row=JSON.parse(lines[0]);row.aspectMarkers[0].startUtf16+=1;lines[0]=JSON.stringify(row);
 assert.throws(()=>validateOwnAspectTemporal60(lines.join("\n")+"\n"),/wrong UTF-16 span/);
});
test("validator rejects a missing language record",()=>{
 const lines=source.trimEnd().split("\n");lines.pop();assert.throws(()=>validateOwnAspectTemporal60(lines.join("\n")+"\n"),/expected exactly 60/);
});
