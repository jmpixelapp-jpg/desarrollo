import test from "node:test";
import assert from "node:assert/strict";
import {integrateMultilingualPredicateFrames} from "../dist/multilingual-proposition-frame-integration.js";
const fixtureOrigin="synthetic_test";
function snap(text,language="es"){return {projectId:"p",documentId:"d",revision:1,language,text,sourceFormat:"txt"};}
function ev(s,a,b){return {projectId:s.projectId,documentId:s.documentId,revision:s.revision,start:a,end:b,excerpt:s.text.slice(a,b)};}
function frame(s){const needle=s.language==="en"?"must not go":s.text.includes("puede venir")?"puede venir":"viene";const start=s.text.indexOf(needle);return {annotationId:"a1",propositionId:"p1",language:s.language,propositionEvidence:ev(s,0,s.text.length),predicateEvidence:ev(s,start,start+needle.length),participants:[{participantId:"agent1",role:"agent",expressionStatus:"expressed",evidence:ev(s,0,s.language==="en"?2:3)}],annotationOrigin:"synthetic-test"};}
test("fixture provenance is synthetic",()=>assert.equal(fixtureOrigin,"synthetic_test"));
test("joins predicate frame and negation-modality pair in one proposition",()=>{const s=snap("Ana no puede venir.");const r=integrateMultilingualPredicateFrames({snapshot:s,frames:[frame(s)]});assert.equal(r.counts.propositions,1);assert.equal(r.counts.operatorPairs,2);assert.equal(r.propositions[0].interpretationStatus,"not-interpreted");});
test("preserves agent role and source evidence",()=>{const s=snap("Ana no puede venir.");const r=integrateMultilingualPredicateFrames({snapshot:s,frames:[frame(s)]});assert.equal(r.propositions[0].frame.participants[0].role,"agent");assert.equal(r.propositions[0].frame.participants[0].evidence.excerpt,"Ana");});
test("does not resolve modality scope when order changes",()=>{const s=snap("Ana puede no venir.");const f=frame(s);f.predicateEvidence=ev(s,4,15);const r=integrateMultilingualPredicateFrames({snapshot:s,frames:[f]});assert.equal(r.propositions[0].operatorPairs[0].semanticScope,"unresolved");assert.equal(r.propositions[0].operatorPairs[0].textOrder,"modality-before-negation");});
test("keeps no-pair state conservative",()=>{const s=snap("Ana viene.");const f=frame(s);f.predicateEvidence=ev(s,4,9);const r=integrateMultilingualPredicateFrames({snapshot:s,frames:[f]});assert.equal(r.propositions[0].operatorStatus,"no-contained-pair-detected");});
test("supports English without translating",()=>{const s=snap("He must not go.","en");const f=frame(s);const r=integrateMultilingualPredicateFrames({snapshot:s,frames:[f]});assert.equal(r.language,"en");assert.equal(r.counts.operatorPairs,1);});
test("rejects duplicate proposition identifiers",()=>{const s=snap("Ana no puede venir.");const f=frame(s);assert.throws(()=>integrateMultilingualPredicateFrames({snapshot:s,frames:[f,{...f,annotationId:"a2"}]}));});
test("rejects participant evidence from another snapshot",()=>{const s=snap("Ana no puede venir.");const f=frame(s);f.participants[0].evidence={...f.participants[0].evidence,revision:2};assert.throws(()=>integrateMultilingualPredicateFrames({snapshot:s,frames:[f]}));});
test("rejects predicate evidence outside the proposition",()=>{const s=snap("Ana no puede venir.");const f=frame(s);f.propositionEvidence=ev(s,0,3);assert.throws(()=>integrateMultilingualPredicateFrames({snapshot:s,frames:[f]}));});
test("retains explicit unexpressed participants",()=>{const s=snap("Ana no puede venir.");const f=frame(s);f.participants.push({participantId:"patient1",role:"patient",expressionStatus:"not-expressed"});const r=integrateMultilingualPredicateFrames({snapshot:s,frames:[f]});assert.equal(r.counts.unexpressedParticipants,1);});
test("does not label synthetic frames as human authored",()=>{const s=snap("Ana no puede venir.");const r=integrateMultilingualPredicateFrames({snapshot:s,frames:[frame(s)]});assert.equal(r.counts.syntheticFrames,1);assert.equal(r.counts.humanAuthoredFrames,0);});

test("retains individual modality cues when no negation-modality pair exists",()=>{
 const s=snap("Ela pode entrar.","pt");
 const f=frame(s);f.predicateEvidence=ev(s,9,14);
 const r=integrateMultilingualPredicateFrames({snapshot:s,frames:[f]});
 const proposition=r.propositions[0];
 assert.equal(proposition.operatorPairs.length,0);
 assert.equal(proposition.operatorCueStatus,"modality-cue-only");
 const sameSpan=proposition.operatorCues.filter(cue=>cue.evidence.excerpt==="pode");
 assert.deepEqual(new Set(sameSpan.map(cue=>cue.kind)),new Set(["possibility","permission"]));
 assert.ok(sameSpan.every(cue=>cue.categoryAmbiguity==="cross-category-ambiguous"));
 assert.equal(r.counts.propositionsWithOperatorCues,1);
});
test("preserves individual negation and modality alternatives alongside cooccurrence pairs",()=>{
 const s=snap("Ela não pode sair.","pt");
 const f=frame(s);f.predicateEvidence=ev(s,13,17);
 const r=integrateMultilingualPredicateFrames({snapshot:s,frames:[f]});
 const proposition=r.propositions[0];
 assert.equal(proposition.operatorCueStatus,"negation-and-modality-cues-present");
 assert.ok(proposition.operatorCues.some(cue=>cue.kind==="negation"));
 assert.deepEqual(new Set(proposition.operatorCues.filter(cue=>cue.evidence.excerpt==="pode").map(cue=>cue.kind)),new Set(["possibility","permission"]));
 assert.equal(proposition.operatorPairs.length,2);
 assert.ok(proposition.operatorPairs.every(pair=>pair.semanticScope==="unresolved"));
});
