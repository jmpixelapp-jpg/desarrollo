import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime30EngineBundle, analyzeWithRuntime30Engines } from "../dist/index.js";
import { trainRuntime30NeuralModel } from "../dist/runtime30-neural-engine.js";
import { trainRuntime30SpecialistCorpusProfiles } from "../dist/runtime30-specialist-corpus-training.js";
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


test("wires the private specialist pretraining checkpoint through the public three-engine bundle",async()=>{
 const acc=createCharacterNgramAccumulator();
 addCharacterNgramRecord(acc,{languageBase:"en",sourceLanguageCode:"eng",text:"the quiet garden glows beside the old stone wall",source:"fixture",license:"project-owned"});
 const profile=finalizeCharacterNgramModel(acc,{alpha:0.1,manifestSha256:"c".repeat(64)});
 const profileJson=JSON.stringify(profile,null,2)+"\\n";
 const checkpoint=trainRuntime30NeuralModel([
  {sourceId:"fixture-en",languageTag:"en",text:"the cat sleeps"},
 ],{authorizedSourceIds:new Set(["fixture-en"]),manifestSha256:"d".repeat(64),epochs:1,embeddingSize:4,maxVocabulary:32});
 const specialistCorpusPretraining=trainRuntime30SpecialistCorpusProfiles([
  {sourceId:"authorized-fixture-en",languageTag:"en",text:"The quiet cat follows the old road."},
  {sourceId:"authorized-fixture-en-2",languageTag:"en",text:"The old road follows the quiet river."},
 ]);
 const bundle=createRuntime30EngineBundle({
  statistical:{profileJson,profileSha256:createHash("sha256").update(profileJson).digest("hex")},
  neuralCheckpoint:checkpoint,
  specialistCorpusPretraining,
  specialistCorpusPretrainingSha256:"e".repeat(64),
 });
 const result=await analyzeWithRuntime30Engines(bundle,{
  text:"The quiet cat follows the old road.",
  languageTag:"en",
  requestedLayers:["morphology","syntax","semantics"],
 });
 const specialist=result.responses.find(item=>item.engine==="linguistic-specialist");
 assert.ok(specialist);
 const distributional=specialist.evidence.filter(item=>item.sourceKind==="authorized-statistical-profile");
 assert.equal(distributional.length,3);
 assert.ok(distributional.every(item=>item.status==="candidate"||item.status==="abstained"));
 assert.ok(distributional.every(item=>item.provenance.includes("checkpoint-sha256:"+"e".repeat(64))));
});
