import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime30EngineBundle, analyzeWithRuntime30Engines } from "../dist/index.js";
import { trainRuntime30NeuralModel } from "../dist/runtime30-neural-engine.js";
import { addCharacterNgramRecord, createCharacterNgramAccumulator, finalizeCharacterNgramModel } from "../scripts/train-character-ngram-profiles.mjs";
import { createHash } from "node:crypto";

test("constructs and runs all three project-owned engines from verified private assets",async()=>{
 const acc=createCharacterNgramAccumulator();
 for(const [languageBase,sourceLanguageCode,text] of [
  ["en","eng","the quiet garden glows beside the old stone wall"],
  ["es","spa","la casa tranquila brilla junto al muro de piedra"],
 ]) addCharacterNgramRecord(acc,{languageBase,sourceLanguageCode,text,source:"fixture",license:"project-owned"});
 const profile=finalizeCharacterNgramModel(acc,{alpha:0.1,manifestSha256:"a".repeat(64)});
 const profileJson=JSON.stringify(profile,null,2)+"\n";
 const profileSha256=createHash("sha256").update(profileJson).digest("hex");
 const checkpoint=trainRuntime30NeuralModel([
  {sourceId:"fixture-en",languageTag:"en",text:"the cat sleeps"},
  {sourceId:"fixture-es",languageTag:"es",text:"el gato duerme"},
 ],{authorizedSourceIds:new Set(["fixture-en","fixture-es"]),manifestSha256:"b".repeat(64),epochs:1,embeddingSize:4,maxVocabulary:32});
 const bundle=createRuntime30EngineBundle({
  statistical:{profileJson,profileSha256},
  neuralCheckpoint:checkpoint,
 });
 const result=await analyzeWithRuntime30Engines(bundle,{
  text:"the quiet garden",
  languageTag:"en",
  requestedLayers:["orthography","morphology","syntax","semantics"],
 });
 assert.equal(result.executedEngines.length,3);
 assert.ok(result.responses.some(item=>item.engine==="statistical"));
 assert.ok(result.responses.some(item=>item.engine==="neural"));
 assert.ok(result.responses.some(item=>item.engine==="linguistic-specialist"));
 assert.ok(result.evidence.some(item=>item.engine==="statistical"));
 assert.ok(result.evidence.some(item=>item.engine==="neural"));
});
