import test from "node:test";
import assert from "node:assert/strict";
import { synthesizeNarrativeCharacterState } from "../dist/narrative-character-state-synthesis.js";
const fixtureOrigin="synthetic_test";
const ev=(documentId,revision,start=0,excerpt="x")=>({projectId:"p",documentId,revision,start,end:start+excerpt.length,excerpt});
function input(){return {evolution:{version:"0.1.0",projectId:"p",groups:[{continuityGroupId:"g",documents:[
 {documentId:"d1",revision:1,documentOrder:0,facets:[
 {eventId:"e1",documentId:"d1",revision:1,documentOrder:0,kind:"knowledge-observation",itemIds:["k"],sourceCharacterIds:["a"],timelineId:"t",classification:"known",status:"supported",evidence:ev("d1",1)},
 {eventId:"e1",documentId:"d1",revision:1,documentOrder:0,kind:"action-review",itemIds:["a1"],sourceCharacterIds:["a"],timelineId:"t",classification:"performed",status:"review-required",evidence:ev("d1",1)},
 {eventId:"e2",documentId:"d1",revision:1,documentOrder:0,kind:"character-impact",itemIds:["i"],sourceCharacterIds:["a","b"],timelineId:"t",classification:"affects",status:"ambiguous",evidence:ev("d1",1,2,"yy")}
 ]},
 {documentId:"d2",revision:1,documentOrder:1,facets:[{eventId:"e3",documentId:"d2",revision:1,documentOrder:1,kind:"goal-decision-signal",itemIds:["g1"],sourceCharacterIds:["a"],timelineId:"t",classification:"decides",status:"supported",evidence:ev("d2",1)}]}
]}]}};}
test("fixture provenance is synthetic",()=>assert.equal(fixtureOrigin,"synthetic_test"));
test("1. conserva facetas separadas por tipo",()=>{const r=synthesizeNarrativeCharacterState(input());assert.equal(r.counts.facets,4);assert.equal(r.tracks[0].checkpoints[0].facetsByKind["knowledge-observation"].length,1);});
test("2. enlaza tipos solo por evidencia exacta",()=>{const r=synthesizeNarrativeCharacterState(input());assert.equal(r.counts.crossKindEvidenceLinks,1);assert.deepEqual(r.tracks[0].checkpoints[0].evidenceLinks[0].facetKinds,["action-review","knowledge-observation"]);});
test("3. no enlaza tramos solapados pero diferentes",()=>{const x=input();x.evolution.groups[0].documents[0].facets[1].evidence=ev("d1",1,0,"xy");const r=synthesizeNarrativeCharacterState(x);assert.equal(r.counts.crossKindEvidenceLinks,0);});
test("4. conserva estados ambiguos y pendientes",()=>{const r=synthesizeNarrativeCharacterState(input());assert.equal(r.counts.ambiguousFacets,1);assert.equal(r.counts.reviewRequiredFacets,1);});
test("5. no combina timelines diferentes",()=>{const x=input();x.evolution.groups[0].documents[0].facets[1].timelineId="other";const r=synthesizeNarrativeCharacterState(x);assert.equal(r.counts.tracks,2);});
test("6. omite y contabiliza timeline ausente",()=>{const x=input();delete x.evolution.groups[0].documents[0].facets[0].timelineId;const r=synthesizeNarrativeCharacterState(x);assert.equal(r.counts.facetsWithoutTimelineId,1);assert.equal(r.counts.facets,3);});
test("7. rechaza evidencia de otro documento",()=>{const x=input();x.evolution.groups[0].documents[1].facets[0].evidence=ev("d1",1);assert.throws(()=>synthesizeNarrativeCharacterState(x));});
test("8. la ausencia de una dimensión no crea una faceta",()=>{const x=input();x.evolution.groups[0].documents[1].facets[0].kind="action-review";const r=synthesizeNarrativeCharacterState(x);assert.equal(r.tracks[0].checkpoints[1].facetsByKind["knowledge-observation"].length,0);assert.equal(r.counts.facets,4);});

test("9. rechaza evidencia de otro proyecto y offsets inválidos",()=>{const x=input();x.evolution.groups[0].documents[0].facets[0].evidence.projectId="other";assert.throws(()=>synthesizeNarrativeCharacterState(x));const y=input();y.evolution.groups[0].documents[0].facets[0].evidence.start=-1;assert.throws(()=>synthesizeNarrativeCharacterState(y));});
test("10. rechaza facetas con tipo o estado desconocido",()=>{const x=input();x.evolution.groups[0].documents[0].facets[0].kind="emotion-guessed";assert.throws(()=>synthesizeNarrativeCharacterState(x));const y=input();y.evolution.groups[0].documents[0].facets[0].status="confirmed";assert.throws(()=>synthesizeNarrativeCharacterState(y));});
test("11. rechaza timelineId vacío explícito",()=>{const x=input();x.evolution.groups[0].documents[0].facets[0].timelineId="";assert.throws(()=>synthesizeNarrativeCharacterState(x),/timelineId/);});
test("12. rechaza orden editorial duplicado entre documentos",()=>{const x=input();x.evolution.groups[0].documents[1].documentOrder=0;x.evolution.groups[0].documents[1].facets[0].documentOrder=0;assert.throws(()=>synthesizeNarrativeCharacterState(x),/orden editorial/);});

test("13. devuelve facetas como snapshots inmutables y desacoplados de la entrada",()=>{
 const x=input();const original=x.evolution.groups[0].documents[0].facets[0];
 const r=synthesizeNarrativeCharacterState(x);
 const returned=r.tracks[0].checkpoints[0].facetsByKind["knowledge-observation"][0];
 assert.notEqual(returned,original);
 assert.notEqual(returned.evidence,original.evidence);
 assert.notEqual(returned.itemIds,original.itemIds);
 assert.ok(Object.isFrozen(returned));
 assert.ok(Object.isFrozen(returned.evidence));
 assert.ok(Object.isFrozen(returned.itemIds));
 assert.ok(Object.isFrozen(returned.sourceCharacterIds));
 original.itemIds.push("mutated-after-report");
 original.evidence.excerpt="z";
 assert.deepEqual(returned.itemIds,["k"]);
 assert.equal(returned.evidence.excerpt,"x");
});
