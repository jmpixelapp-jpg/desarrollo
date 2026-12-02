import test from "node:test";import assert from "node:assert/strict";import {readFile} from "node:fs/promises";import {DATA_URL,validateBatch} from "../scripts/verify-own-aspect-progressive-habitual-60.mjs";
const raw=await readFile(DATA_URL,"utf8");
test("covers 30 languages and 60 unique samples",()=>assert.deepEqual(validateBatch(raw),{records:60,languages:30,progressive:30,habitual:30,uniqueIds:60,uniqueSentences:60}));
test("rejects a damaged sentence span",()=>{const a=raw.trimEnd().split(/\r?\n/u);const x=JSON.parse(a[0]);x.sentenceSpan.endUtf16--;a[0]=JSON.stringify(x);assert.throws(()=>validateBatch(a.join("\n")),/UTF-16 mismatch/u)});
test("rejects a damaged participant span",()=>{const a=raw.trimEnd().split(/\r?\n/u);const x=JSON.parse(a[0]);x.participantGroupSpan.startUtf16++;a[0]=JSON.stringify(x);assert.throws(()=>validateBatch(a.join("\n")),/UTF-16 mismatch/u)});
test("rejects a damaged predicate span",()=>{const a=raw.trimEnd().split(/\r?\n/u);const x=JSON.parse(a[0]);x.predicateSpan.endUtf16--;a[0]=JSON.stringify(x);assert.throws(()=>validateBatch(a.join("\n")),/UTF-16 mismatch/u)});
test("rejects a damaged aspect cue span",()=>{const a=raw.trimEnd().split(/\r?\n/u);const x=JSON.parse(a[0]);x.aspectCueSpan.endUtf16--;a[0]=JSON.stringify(x);assert.throws(()=>validateBatch(a.join("\n")),/UTF-16 mismatch/u)});
test("rejects duplicated identifiers",()=>{const a=raw.trimEnd().split(/\r?\n/u);const x=JSON.parse(a[1]),y=JSON.parse(a[0]);x.entryId=y.entryId;a[1]=JSON.stringify(x);assert.throws(()=>validateBatch(a.join("\n")),/duplicate entryId/u)});
