import test from "node:test";
import assert from "node:assert/strict";
import {LANGS,MAX_ALIGNED_SENTENCES,splitAlignedId,createTranslationExamples} from "../scripts/import-un-parallel-translation.mjs";

test("keeps the six official UN languages within the DATA-30 base catalog",()=>{
 assert.deepEqual(LANGS,["en","fr","es","ru","zh","ar"]);
 assert.equal(MAX_ALIGNED_SENTENCES,1200);
 assert.ok(Number.isSafeInteger(MAX_ALIGNED_SENTENCES));
 assert.ok(MAX_ALIGNED_SENTENCES>=120&&MAX_ALIGNED_SENTENCES<=10000);
});

test("assigns each aligned sentence deterministically to exactly one held-out split",()=>{
 const ids={train:null,dev:null,test:null};
 for(let i=0;i<10000&&Object.values(ids).some(x=>x===null);i++){
  const id="un-test-"+i;
  const split=splitAlignedId(id);
  if(ids[split]===null)ids[split]=id;
 }
 assert.ok(Object.values(ids).every(Boolean));
 assert.equal(new Set(Object.values(ids).map(splitAlignedId)).size,3);
 for(const [split,id] of Object.entries(ids))assert.equal(splitAlignedId(id),split);
 assert.throws(()=>splitAlignedId(""),/ID is required/);
});

test("creates all 30 directed aligned translation examples with source provenance and one shared split",()=>{
 const item={id:"un-row-42",sentences:Object.fromEntries(LANGS.map((tag,i)=>[tag,"sentence-"+tag+"-"+i]))};
 const rows=createTranslationExamples(item,"dev");
 assert.equal(rows.length,30);
 assert.ok(rows.every(row=>row.task==="translation"));
 assert.ok(rows.every(row=>row.provenance.split==="dev"));
 assert.ok(rows.every(row=>row.supervision.kind==="parallel-translation"));
 assert.ok(rows.every(row=>row.provenance.rightsBasis==="public-domain"));
 assert.equal(new Set(rows.map(row=>row.sourceLanguageTag+"->"+row.targetLanguageTag)).size,30);
 assert.ok(rows.every(row=>row.sourceLanguageTag!==row.targetLanguageTag));
 assert.throws(()=>createTranslationExamples(item,"invalid"),/Invalid aligned UN row/);
});
