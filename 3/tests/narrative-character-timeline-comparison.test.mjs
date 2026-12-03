import test from "node:test";
import assert from "node:assert/strict";
import { compareNarrativeCharacterTimelineLabels } from "../dist/narrative-character-timeline-comparison.js";
const fixtureOrigin="synthetic_test";
const ev=(documentId,revision)=>({projectId:"p",documentId,revision,start:0,end:1,excerpt:"x"});
function input(){return {evolution:{version:"0.1.0",projectId:"p",groups:[{continuityGroupId:"g",documents:[
 {documentId:"d1",revision:1,documentOrder:0,facets:[{eventId:"e1",documentId:"d1",revision:1,documentOrder:0,kind:"knowledge-observation",itemIds:["k1"],sourceCharacterIds:["a"],timelineId:"t",classification:"known",status:"supported",evidence:ev("d1",1)}]},
 {documentId:"d2",revision:1,documentOrder:1,facets:[{eventId:"e2",documentId:"d2",revision:1,documentOrder:1,kind:"knowledge-observation",itemIds:["k2"],sourceCharacterIds:["b"],timelineId:"t",classification:"unknown",status:"ambiguous",evidence:ev("d2",1)}]}
]}]}};}
test("fixture provenance is synthetic",()=>assert.equal(fixtureOrigin,"synthetic_test"));
test("1. compara checkpoints del mismo timeline y tipo",()=>{const r=compareNarrativeCharacterTimelineLabels(input());assert.equal(r.counts.transitions,1);});
test("2. diferencia etiquetas de clasificación sin inferir psicología",()=>{const r=compareNarrativeCharacterTimelineLabels(input());assert.equal(r.tracks[0].transitions[0].result,"both-labels-and-statuses-differ");assert.equal(r.tracks[0].transitions[0].comparison,"annotation-label-comparison-only");});
test("3. omite facetas sin timeline explícito",()=>{const x=input();delete x.evolution.groups[0].documents[0].facets[0].timelineId;const r=compareNarrativeCharacterTimelineLabels(x);assert.equal(r.counts.facetsWithoutTimelineId,1);});
test("4. conserva checkpoints ambiguos",()=>{const r=compareNarrativeCharacterTimelineLabels(input());assert.equal(r.counts.ambiguousCheckpoints,1);});
test("5. no mezcla tipos de faceta",()=>{const x=input();x.evolution.groups[0].documents[1].facets[0].kind="action-review";const r=compareNarrativeCharacterTimelineLabels(x);assert.equal(r.counts.tracks,2);assert.equal(r.counts.transitions,0);});
test("6. no mezcla grupos de identidad",()=>{const x=input();x.evolution.groups.push({...x.evolution.groups[0],continuityGroupId:"other"});const r=compareNarrativeCharacterTimelineLabels(x);assert.equal(r.counts.tracks,2);});
test("7. rechaza evidencia de otro documento",()=>{const x=input();x.evolution.groups[0].documents[1].facets[0].evidence=ev("d1",1);assert.throws(()=>compareNarrativeCharacterTimelineLabels(x));});
test("8. detecta etiquetas sin cambio",()=>{const x=input();const f=x.evolution.groups[0].documents[1].facets[0];f.classification="known";f.status="supported";const r=compareNarrativeCharacterTimelineLabels(x);assert.equal(r.counts.differingTransitions,0);});

test("9. rechaza evidencia de otro proyecto",()=>{const x=input();x.evolution.groups[0].documents[0].facets[0].evidence.projectId="other";assert.throws(()=>compareNarrativeCharacterTimelineLabels(x),/evidencia coherente/);});
test("10. rechaza offsets negativos y excerpts de longitud incorrecta",()=>{const x=input();x.evolution.groups[0].documents[0].facets[0].evidence.start=-1;assert.throws(()=>compareNarrativeCharacterTimelineLabels(x));const y=input();y.evolution.groups[0].documents[0].facets[0].evidence.excerpt="long";assert.throws(()=>compareNarrativeCharacterTimelineLabels(y));});
test("11. rechaza un orden editorial duplicado entre documentos distintos",()=>{const x=input();x.evolution.groups[0].documents[1].documentOrder=0;x.evolution.groups[0].documents[1].facets[0].documentOrder=0;assert.throws(()=>compareNarrativeCharacterTimelineLabels(x),/orden editorial/);});
test("12. rechaza timelineId vacío explícito",()=>{const x=input();x.evolution.groups[0].documents[0].facets[0].timelineId="";assert.throws(()=>compareNarrativeCharacterTimelineLabels(x),/timelineId/);});

test("13. devuelve evidencia como snapshot inmutable y desacoplado de la entrada",()=>{
 const x=input();
 const original=x.evolution.groups[0].documents[0].facets[0].evidence;
 const r=compareNarrativeCharacterTimelineLabels(x);
 const returned=r.tracks[0].checkpoints[0].evidence[0];
 assert.notEqual(returned,original);
 assert.ok(Object.isFrozen(returned));
 assert.ok(Object.isFrozen(r.tracks[0].checkpoints[0].evidence));
 original.excerpt="mutated";
 original.start=99;
 assert.equal(returned.excerpt,"x");
 assert.equal(returned.start,0);
});
