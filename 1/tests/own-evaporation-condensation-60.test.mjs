import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DATA_URL, validateBatch } from "../scripts/verify-own-evaporation-condensation-60.mjs";
const raw=await readFile(DATA_URL,"utf8");
test("covers all 30 base languages with evaporation and condensation examples",()=>{
  assert.deepEqual(validateBatch(raw),{records:60,languages:30,evaporation:30,condensation:30,uniqueIds:60,uniqueSentences:60,utf16Spans:"valid"});
});
test("source, transition, result, time and location spans match exact UTF-16 slices",()=>{
  const rows=raw.trimEnd().split(/\r?\n/u).map(line=>JSON.parse(line));
  for(const x of rows)for(const key of ["sentenceSpan","sourceMaterialSpan","transitionPredicateSpan","resultStateSpan","temporalSpan","locationSpan"])
    assert.equal(x.sentence.slice(x[key].startUtf16,x[key].endUtf16),x[key].text,x.entryId+" "+key);
});
test("rejects a corrupted transition-predicate offset",()=>{
  const lines=raw.trimEnd().split(/\r?\n/u);const x=JSON.parse(lines[0]);x.transitionPredicateSpan.endUtf16--;lines[0]=JSON.stringify(x);
  assert.throws(()=>validateBatch(lines.join("\n")),/transitionPredicateSpan UTF-16 mismatch/u);
});
test("rejects duplicate entry identifiers",()=>{
  const lines=raw.trimEnd().split(/\r?\n/u);const x=JSON.parse(lines[1]);x.entryId=JSON.parse(lines[0]).entryId;lines[1]=JSON.stringify(x);
  assert.throws(()=>validateBatch(lines.join("\n")),/duplicate entryId/u);
});
test("rejects duplicate sentences across different languages",()=>{
  const lines=raw.trimEnd().split(/\r?\n/u);const a=JSON.parse(lines[0]);const b=JSON.parse(lines[2]);b.sentence=a.sentence;b.sentenceSpan=a.sentenceSpan;lines[2]=JSON.stringify(b);
  assert.throws(()=>validateBatch(lines.join("\n")),/duplicate sentence/u);
});
test("rejects per-language imbalance while preserving global totals",()=>{
  const lines=raw.trimEnd().split(/\r?\n/u);const x=JSON.parse(lines[0]);x.languageCode="zh";x.languageTag="zh";x.variantTag="zh";lines[0]=JSON.stringify(x);
  assert.throws(()=>validateBatch(lines.join("\n")),/expected one evaporation event for en/u);
});
test("rejects an evaporation event with the wrong transition direction",()=>{
  const lines=raw.trimEnd().split(/\r?\n/u);const x=JSON.parse(lines[0]);x.semanticRole="depicts-water-vapor-changing-to-liquid-droplets";lines[0]=JSON.stringify(x);
  assert.throws(()=>validateBatch(lines.join("\n")),/depicts-liquid-water-changing-to-water-vapor/u);
});
test("rejects drafts marked as translations or third-party reuse",()=>{
  const lines=raw.trimEnd().split(/\r?\n/u);const x=JSON.parse(lines[0]);x.authorship.translatedFrom="es";lines[0]=JSON.stringify(x);
  assert.throws(()=>validateBatch(lines.join("\n")),/null/u);
});
