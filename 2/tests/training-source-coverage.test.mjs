import test from "node:test";
import assert from "node:assert/strict";
import { summarizeTrainingSourceCoverage } from "../scripts/training-source-coverage.mjs";

const rows = [
  {text:"Hola mundo",language:"es",variant:"es-ES",split:"train",sourceId:"project-original"},
  {text:"Buenos días",language:"es",variant:"es-MX",split:"train",sourceId:"tatoeba-cc0"},
  {text:"Hello world",language:"en",variant:"en",split:"train",sourceId:"tatoeba-cc0"},
  {text:"日本語",language:"ja",variant:"ja",split:"train",sourceId:"wikimedia-wikisource"},
  {text:"Norsk tekst",language:"no",variant:"nb-NO",split:"train",sourceId:"project-original"}
];

test("accounts training volume and locale coverage independently by source",()=>{
  const report=summarizeTrainingSourceCoverage(rows);
  assert.equal(report.total.documents,5);
  assert.equal(report.total.unicodeCodePoints,46);
  assert.equal(report.sourceCount,3);
  assert.equal(report.bySource["tatoeba-cc0"].documents,2);
  assert.deepEqual(report.bySource["tatoeba-cc0"].baseLanguages,["en","es"]);
  assert.deepEqual(report.byBaseLanguage.es.exactVariantTags,["es-ES","es-MX"]);
  assert.equal(report.byExactVariant.ja.documents,1);\n  assert.equal(report.byExactVariant["nb-NO"].documents,1);
  assert.deepEqual(report.privacy,{sourceTextIncluded:false,documentIdsIncluded:false,hashesIncluded:false});
  assert.equal(JSON.stringify(report).includes("Hola mundo"),false);
});
test("rejects invalid provenance, locale tags and non-training partitions",()=>{
  assert.throws(()=>summarizeTrainingSourceCoverage([]),/al menos un documento/u);
  assert.throws(()=>summarizeTrainingSourceCoverage([{...rows[0],sourceId:""}]),/inválido/u);
  assert.throws(()=>summarizeTrainingSourceCoverage([{...rows[0],variant:"en-US"}]),/inválido/u);
  assert.throws(()=>summarizeTrainingSourceCoverage([{...rows[0],split:"test"}]),/inválido/u);
});
