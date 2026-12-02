import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DATA_URL, validateBatch } from "../scripts/verify-own-phase-transitions-60.mjs";
const raw=await readFile(DATA_URL,"utf8");
test("covers all 30 base languages with freezing and melting examples",()=>{
  assert.deepEqual(validateBatch(raw),{records:60,languages:30,freezing:30,melting:30,uniqueIds:60,uniqueSentences:60,utf16Spans:"valid"});
});
test("all source, transition, result, time and location spans match UTF-16 slices",()=>{
  const rows=raw.trimEnd().split(/\r?\n/u).map(line=>JSON.parse(line));
  for(const x of rows)for(const key of ["sentenceSpan","sourceMaterialSpan","transitionPredicateSpan","resultStateSpan","temporalSpan","locationSpan"])
    assert.equal(x.sentence.slice(x[key].startUtf16,x[key].endUtf16),x[key].text,x.entryId+" "+key);
});
test("rejects a corrupted transition-predicate offset",()=>{
  const lines=raw.trimEnd().split(/\r?\n/u);const x=JSON.parse(lines[0]);x.transitionPredicateSpan.endUtf16--;lines[0]=JSON.stringify(x);
  assert.throws(()=>validateBatch(lines.join("\n")),/transitionPredicateSpan UTF-16 mismatch/u);
});
test("rejects duplicate identifiers",()=>{
  const lines=raw.trimEnd().split(/\r?\n/u);const x=JSON.parse(lines[1]);x.entryId=JSON.parse(lines[0]).entryId;lines[1]=JSON.stringify(x);
  assert.throws(()=>validateBatch(lines.join("\n")),/duplicate entryId/u);
});
test("rejects duplicate sentences across languages",()=>{
  const lines=raw.trimEnd().split(/\r?\n/u);const a=JSON.parse(lines[0]);const b=JSON.parse(lines[2]);b.sentence=a.sentence;b.sentenceSpan=a.sentenceSpan;lines[2]=JSON.stringify(b);
  assert.throws(()=>validateBatch(lines.join("\n")),/duplicate sentence/u);
});
test("rejects an unbalanced freezing and melting distribution",()=>{
  const lines=raw.trimEnd().split(/\r?\n/u);const x=JSON.parse(lines[0]);x.sampleKind="melting-phase-transition";x.semanticRole="depicts-solid-ice-changing-to-liquid-water";lines[0]=JSON.stringify(x);
  assert.throws(()=>validateBatch(lines.join("\n")),/expected one melting event for en/u);
});
test("rejects a change-of-phase record with the wrong semantic direction",()=>{
  const lines=raw.trimEnd().split(/\r?\n/u);const x=JSON.parse(lines[0]);x.semanticRole="depicts-solid-ice-changing-to-liquid-water";lines[0]=JSON.stringify(x);
  assert.throws(()=>validateBatch(lines.join("\n")),/depicts-liquid-water-changing-to-solid-ice/u);
});
test("rejects drafts claiming translation or third-party text reuse",()=>{
  const lines=raw.trimEnd().split(/\r?\n/u);const x=JSON.parse(lines[0]);x.authorship.translatedFrom="es";lines[0]=JSON.stringify(x);
  assert.throws(()=>validateBatch(lines.join("\n")),/null/u);
});
