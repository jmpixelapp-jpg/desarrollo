import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { addCharacterNgramRecord, createCharacterNgramAccumulator, finalizeCharacterNgramModel } from "../scripts/train-character-ngram-profiles.mjs";
import { Runtime30CharacterNgramStatisticalEngine } from "../dist/runtime30-statistical-engine.js";

function makeProfile(){
 const acc=createCharacterNgramAccumulator();
 for(const [languageBase,sourceLanguageCode,text] of [
  ["en","eng","the quiet garden glows beside the old stone wall"],
  ["en","eng","the small lantern rests beside the garden gate"],
  ["es","spa","la casa tranquila brilla junto al muro de piedra"],
  ["es","spa","una pequeña lámpara descansa junto a la puerta"],
 ]) addCharacterNgramRecord(acc,{languageBase,sourceLanguageCode,text,source:"project-owned-fixture",license:"project-owned"});
 const profile=finalizeCharacterNgramModel(acc,{alpha:0.1,manifestSha256:"a".repeat(64)});
 const profileJson=JSON.stringify(profile,null,2)+"\n";
 return {profileJson,profileSha256:createHash("sha256").update(profileJson).digest("hex")};
}

test("adapts the verified statistical profile to the common engine contract",async()=>{
 const {profileJson,profileSha256}=makeProfile();
 const engine=new Runtime30CharacterNgramStatisticalEngine({profileJson,profileSha256});
 const result=await engine.analyze({text:"the quiet garden glows beside the old stone wall",languageTag:"en",requestedLayers:["orthography"]});
 assert.equal(result.engine,"statistical");
 assert.equal(result.evidence[0]?.layer,"orthography");
 assert.equal(result.evidence[0]?.status,"candidate");
 assert.equal(result.evidence[0]?.sourceKind,"authorized-statistical-profile");
 assert.equal(result.evidence[0]?.payload.languageAssignmentProduced,false);
 assert.deepEqual(result.evidence[0]?.payload.requestedLanguage,{baseLanguage:"en",rank:1,logLikelihoodScore:result.evidence[0]?.payload.candidates[0]?.logLikelihoodScore,includedInCandidateSet:true});
 assert.match(result.evidence[0]?.scoreMeaning??"",/not a probability/);
});

test("uses adjacent same-locale document context for fragment orthographic scoring without returning raw context",async()=>{
 const {profileJson,profileSha256}=makeProfile();
 const engine=new Runtime30CharacterNgramStatisticalEngine({profileJson,profileSha256});
 const before="A quiet garden stood behind ";
 const target="the old stone wall";
 const after=" beside the house.";
 const result=await engine.analyze({
  text:target,contextBefore:before,contextAfter:after,
  languageTag:"en",requestedLayers:["orthography"]
 });
 const context=result.evidence[0]?.payload.contextualScoring;
 assert.deepEqual(context,{
  used:true,
  contextBeforeLengthUtf16:before.length,
  targetLengthUtf16:target.length,
  contextAfterLengthUtf16:after.length,
  totalScoredLengthUtf16:before.length+target.length+after.length,
  policy:"both adjacent contexts contribute to orthographic likelihood; no raw context is returned",
 });
 assert.equal(JSON.stringify(result).includes(before),false);
 assert.equal(JSON.stringify(result).includes(after),false);
});

test("does not perform orthographic scoring when the layer was not requested",async()=>{
 const {profileJson,profileSha256}=makeProfile();
 const engine=new Runtime30CharacterNgramStatisticalEngine({profileJson,profileSha256});
 const result=await engine.analyze({text:"the key",languageTag:"en",requestedLayers:["semantics"]});
 assert.equal(result.evidence.length,0);
 assert.match(result.diagnostics[0]??"",/was not requested/);
});

test("rejects a checkpoint/profile digest mismatch at construction",()=>{
 const {profileJson}=makeProfile();
 assert.throws(()=>new Runtime30CharacterNgramStatisticalEngine({profileJson,profileSha256:"f".repeat(64)}),/Statistical profile rejected/);
});

test("resolves a regional request to its base-language evidence without assigning a locale",async()=>{
 const {profileJson,profileSha256}=makeProfile();
 const engine=new Runtime30CharacterNgramStatisticalEngine({profileJson,profileSha256});
 const result=await engine.analyze({text:"the quiet garden glows beside the old stone wall",languageTag:"en-GB",requestedLayers:["orthography"]});
 const requested=result.evidence[0]?.payload.requestedLanguage;
 assert.equal(requested.baseLanguage,"en");
 assert.equal(requested.includedInCandidateSet,true);
 assert.equal(typeof requested.rank,"number");
 assert.equal(result.evidence[0]?.payload.languageAssignmentProduced,false);
});

test("assigns a distinct evidence identifier to repeated analyses with identical text",async()=>{
 const {profileJson,profileSha256}=makeProfile();
 const engine=new Runtime30CharacterNgramStatisticalEngine({profileJson,profileSha256});
 const input={text:"the quiet garden glows beside the old stone wall",languageTag:"en",requestedLayers:["orthography"]};
 const first=await engine.analyze(input);
 const second=await engine.analyze(input);
 assert.notEqual(first.evidence[0]?.evidenceId,second.evidence[0]?.evidenceId);
});


test("abstains for unsupported and non-canonical language tags instead of silently scoring",async()=>{
 const {profileJson,profileSha256}=makeProfile();
 const engine=new Runtime30CharacterNgramStatisticalEngine({profileJson,profileSha256});
 for(const languageTag of ["xx","EN-us","es-CO"]) {
  const result=await engine.analyze({text:"the quiet garden",languageTag,requestedLayers:["orthography"]});
  assert.equal(result.evidence.length,0);
  assert.match(result.diagnostics.join(" "),/not an exact catalogued RUNTIME-30 tag/);
 }
});
