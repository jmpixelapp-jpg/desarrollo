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

test("9. rechaza projectId vacío",()=>{const x=input();x.evolution.projectId=" ";assert.throws(()=>synthesizeNarrativeCharacterState(x),/projectId válido/u);});
test("10. rechaza revisión documental no positiva",()=>{const x=input();x.evolution.groups[0].documents[0].revision=0;assert.throws(()=>synthesizeNarrativeCharacterState(x),/checkpoint documental/u);});
test("11. rechaza itemIds vacíos incluso si no hay timeline",()=>{const x=input();const f=x.evolution.groups[0].documents[0].facets[0];delete f.timelineId;f.itemIds=[];assert.throws(()=>synthesizeNarrativeCharacterState(x),/contrato de anotación/u);});
test("12. rechaza sourceCharacterIds vacíos",()=>{const x=input();x.evolution.groups[0].documents[0].facets[0].sourceCharacterIds=[];assert.throws(()=>synthesizeNarrativeCharacterState(x),/contrato de anotación/u);});
test("13. rechaza timelineId vacío explícito",()=>{const x=input();x.evolution.groups[0].documents[0].facets[0].timelineId=" ";assert.throws(()=>synthesizeNarrativeCharacterState(x),/contrato de anotación/u);});
test("14. rechaza órdenes editoriales contradictorios",()=>{const x=input();x.evolution.groups[0].documents.push({...x.evolution.groups[0].documents[0],documentOrder:8});assert.throws(()=>synthesizeNarrativeCharacterState(x),/órdenes editoriales contradictorios/u);});

test("15. rechaza grupos de continuidad duplicados",()=>{const x=input();x.evolution.groups.push({...x.evolution.groups[0]});assert.throws(()=>synthesizeNarrativeCharacterState(x),/continuityGroupId duplicado/u);});
test("16. rechaza checkpoints duplicados de documento y revisión",()=>{const x=input();x.evolution.groups[0].documents.push({...x.evolution.groups[0].documents[0]});assert.throws(()=>synthesizeNarrativeCharacterState(x),/Checkpoint documental duplicado/u);});
test("17. rechaza itemIds duplicados",()=>{const x=input();x.evolution.groups[0].documents[0].facets[0].itemIds=["k","k"];assert.throws(()=>synthesizeNarrativeCharacterState(x),/contrato de anotación/u);});
test("18. rechaza sourceCharacterIds duplicados",()=>{const x=input();x.evolution.groups[0].documents[0].facets[0].sourceCharacterIds=["a","a"];assert.throws(()=>synthesizeNarrativeCharacterState(x),/contrato de anotación/u);});
