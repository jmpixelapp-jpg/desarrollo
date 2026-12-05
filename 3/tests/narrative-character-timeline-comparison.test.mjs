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

test("9. rechaza evidencia de otro proyecto aunque el tramo coincida",()=>{const x=input();x.evolution.groups[0].documents[1].facets[0].evidence.projectId="other-project";assert.throws(()=>compareNarrativeCharacterTimelineLabels(x),/evidencia coherente/u);});
test("10. rechaza offsets negativos o vacíos antes de comparar checkpoints",()=>{const x=input();x.evolution.groups[0].documents[1].facets[0].evidence.start=-1;assert.throws(()=>compareNarrativeCharacterTimelineLabels(x),/evidencia coherente/u);});
test("11. valida también facetas sin timeline explícito",()=>{const x=input();const f=x.evolution.groups[0].documents[0].facets[0];delete f.timelineId;f.itemIds=[];assert.throws(()=>compareNarrativeCharacterTimelineLabels(x),/contrato de anotación/u);});

test("12. rechaza un projectId vacío antes de recorrer grupos",()=>{const x=input();x.evolution.projectId=" ";assert.throws(()=>compareNarrativeCharacterTimelineLabels(x),/projectId válido/u);});
test("13. rechaza revisiones documentales no positivas",()=>{const x=input();x.evolution.groups[0].documents[1].revision=0;assert.throws(()=>compareNarrativeCharacterTimelineLabels(x),/checkpoint documental/u);});
test("14. rechaza órdenes editoriales contradictorios para la misma revisión",()=>{const x=input();x.evolution.groups[0].documents.push({...x.evolution.groups[0].documents[0],documentOrder:7});assert.throws(()=>compareNarrativeCharacterTimelineLabels(x),/órdenes editoriales contradictorios/u);});
test("15. rechaza grupos sin identidad de continuidad",()=>{const x=input();x.evolution.groups[0].continuityGroupId=" ";assert.throws(()=>compareNarrativeCharacterTimelineLabels(x),/identidad documental válida/u);});
