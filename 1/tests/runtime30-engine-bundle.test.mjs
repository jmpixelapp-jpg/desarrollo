import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime30EngineBundle, analyzeWithRuntime30Engines } from "../dist/index.js";
import { trainRuntime30NeuralModel } from "../dist/runtime30-neural-engine.js";
import { trainRuntime30SpecialistCorpusProfiles } from "../dist/runtime30-specialist-corpus-training.js";
import { addCharacterNgramRecord, createCharacterNgramAccumulator, finalizeCharacterNgramModel } from "../scripts/train-character-ngram-profiles.mjs";
import { createHash } from "node:crypto";
import { LANGUAGE_CATALOG } from "../dist/language-catalog.js";

test("executes the integrated three-engine runtime for all 97 catalogued base and variant tags",async()=>{
 const iso6393={
  en:"eng",zh:"zho",es:"spa",fr:"fra",de:"deu",ru:"rus",ja:"jpn",pt:"por",it:"ita",
  ar:"ara",ko:"kor",nl:"nld",hi:"hin",bn:"ben",ur:"urd",tr:"tur",pl:"pol",sv:"swe",
  fa:"fas",id:"ind",vi:"vie",el:"ell",he:"heb",uk:"ukr",ro:"ron",cs:"ces",th:"tha",
  da:"dan",no:"nor",ta:"tam"
 };
 const accumulator=createCharacterNgramAccumulator();
 const trainingDocuments=LANGUAGE_CATALOG.map(language=>({
  sourceId:"variant-coverage-"+language.tag,
  languageTag:language.tag,
  text:"Unicode language sample "+language.tag+"; multilingual runtime context."
 }));
 for(const language of LANGUAGE_CATALOG){
  addCharacterNgramRecord(accumulator,{
   languageBase:language.tag,
   sourceLanguageCode:iso6393[language.tag],
   text:"Unicode language sample "+language.tag+"; multilingual runtime context.",
   source:"variant-coverage-"+language.tag,
   license:"project-owned"
  });
 }
 const profile=finalizeCharacterNgramModel(accumulator,{alpha:0.1,manifestSha256:"f".repeat(64)});
 const profileJson=JSON.stringify(profile,null,2)+"\n";
 const checkpoint=trainRuntime30NeuralModel(trainingDocuments,{
  authorizedSourceIds:new Set(trainingDocuments.map(document=>document.sourceId)),
  manifestSha256:"a".repeat(64),seed:30120626,epochs:1,embeddingSize:4,maxVocabulary:128
 });
 const bundle=createRuntime30EngineBundle({
  statistical:{profileJson,profileSha256:createHash("sha256").update(profileJson).digest("hex")},
  neuralCheckpoint:checkpoint
 });
 const tags=LANGUAGE_CATALOG.flatMap(language=>[language.tag,...language.variants]);
 assert.equal(tags.length,97);
 const baseTags=new Set(LANGUAGE_CATALOG.map(language=>language.tag));
 let exactNeuralLocales=0,baseFallbackLocales=0;
 for(const languageTag of tags){
  // Exercise the complete public layer surface for every exact catalogue tag.
  // This is runtime-contract coverage with synthetic fixtures, not linguistic
  // acceptance or proof that each regional tag has an independently trained model.
  const requestedLayers=[
   "orthography","morphology","syntax","semantics","grammatical-relations",
   "semantic-relations","pragmatics","idioms","cultural-pragmatics","ambiguity","integration"
  ];
  const result=await analyzeWithRuntime30Engines(bundle,{
   text:"Unicode sample",
   languageTag,
   requestedLayers
  });
  assert.equal(result.status,"complete",languageTag);
  assert.deepEqual(result.executedEngines,["statistical","neural","linguistic-specialist"],languageTag);
  assert.ok(result.responses.length===3,languageTag);
  assert.ok(result.evidence.every(item=>requestedLayers.includes(item.layer)),languageTag);
  const neural=result.evidence.find(item=>item.engine==="neural");
  assert.ok(neural,languageTag);
  if(baseTags.has(languageTag)) exactNeuralLocales++;
  else {
   baseFallbackLocales++;
   assert.ok(result.responses.find(item=>item.engine==="neural")?.diagnostics.some(item=>item.includes("base-language fallback")),languageTag);
  }
 }
 assert.equal(exactNeuralLocales,30);
 assert.equal(baseFallbackLocales,67);
});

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
 const profileJson=JSON.stringify(profile,null,2)+"\n";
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
