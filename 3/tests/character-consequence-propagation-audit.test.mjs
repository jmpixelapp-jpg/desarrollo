import test from "node:test";
import assert from "node:assert/strict";
import { auditCharacterConsequencePropagation } from "../dist/index.js";
const text="Ada traicionó a Bruno. Bruno perdió su empleo. Cora expulsó a Diego. Diego protegió a Elena. Elena abandonó la ciudad. Fabio ayudó a Gina. Gina cambió de objetivo. Hugo perdió la alianza. Irene rompió el pacto. Julia defendió a Kira.";
const snapshot={projectId:"p",documentId:"d",revision:1,language:"es",sourceFormat:"txt",text};
function ev(part){const start=text.indexOf(part);assert.notEqual(start,-1);return{projectId:"p",documentId:"d",revision:1,start,end:start+part.length,excerpt:part};}
function impact(id,part,from,to,order,over={}){return{impactId:id,consequenceId:"cons-"+id,sourceEventId:"event-"+id,sourceCharacterId:from,targetCharacterId:to,timelineId:"main",impactKind:"harms",relation:"direct",parentImpactIds:[],chronologyOrder:order,status:"supported",evidence:ev(part),...over};}
function audit(impacts){return auditCharacterConsequencePropagation({requestId:"propagation",snapshot,impacts});}
test("builds a multi-character consequence chain",()=>{const r=audit([impact("i1","Ada traicionó a Bruno.","ada","bruno",1),impact("i2","Bruno perdió su empleo.","bruno","cora",2,{parentImpactIds:["i1"],relation:"indirect",impactKind:"triggers-action"}),impact("i3","Cora expulsó a Diego.","cora","diego",3,{parentImpactIds:["i2"],relation:"indirect",impactKind:"changes-relationship"})]);assert.equal(r.indexedImpacts,3);assert.equal(r.indexedChains,1);assert.equal(r.chains[0].depth,2);assert.deepEqual(r.chains[0].characterIds,["ada","bruno","cora","diego"]);});
test("summarizes incoming and outgoing effects per character",()=>{const r=audit([impact("i1","Ada traicionó a Bruno.","ada","bruno",1),impact("i2","Bruno perdió su empleo.","bruno","cora",2,{impactKind:"benefits",parentImpactIds:["i1"]})]);const bruno=r.summaries.find(x=>x.characterId==="bruno");assert.equal(bruno.incomingImpactCount,1);assert.equal(bruno.outgoingImpactCount,1);assert.equal(bruno.harms,1);assert.deepEqual(bruno.distinctSources,["ada"]);});
test("supports branching consequences from one affected character",()=>{const r=audit([impact("i1","Ada traicionó a Bruno.","ada","bruno",1),impact("i2","Bruno perdió su empleo.","bruno","cora",2,{parentImpactIds:["i1"]}),impact("i3","Cora expulsó a Diego.","bruno","diego",3,{parentImpactIds:["i1"]})]);assert.equal(r.indexedChains,1);assert.equal(r.chains[0].terminalImpactIds.length,2);});
test("flags a parent reference that does not exist",()=>{const r=audit([impact("i1","Ada traicionó a Bruno.","ada","bruno",1,{parentImpactIds:["absent"]})]);assert.ok(r.signals.some(x=>x.reason==="impact-references-missing-parent"));});
test("does not mislabel an ambiguous parent as a missing reference",()=>{const r=audit([impact("i0","Ada traicionó a Bruno.","ada","bruno",1,{status:"ambiguous"}),impact("i1","Bruno perdió su empleo.","bruno","cora",2,{parentImpactIds:["i0"]})]);assert.equal(r.excludedAmbiguousImpacts,1);assert.ok(!r.signals.some(x=>x.reason==="impact-references-missing-parent"));});
test("rejects propagation across timelines",()=>{const r=audit([impact("i1","Ada traicionó a Bruno.","ada","bruno",1),impact("i2","Bruno perdió su empleo.","bruno","cora",2,{parentImpactIds:["i1"],timelineId:"alternate"})]);assert.ok(r.signals.some(x=>x.reason==="impact-chain-crosses-timeline"));assert.equal(r.indexedChains,0);});
test("flags a chain whose intermediary character identity does not match",()=>{const r=audit([impact("i1","Ada traicionó a Bruno.","ada","bruno",1),impact("i2","Bruno perdió su empleo.","cora","diego",2,{parentImpactIds:["i1"]})]);assert.ok(r.signals.some(x=>x.reason==="impact-chain-crosses-character-identity"));assert.equal(r.indexedChains,0);});
test("treats equal parent and child chronology as unordered rather than a temporal inversion",()=>{
  const r=audit([
    impact("parent","Ada traicionó a Bruno.","ada","bruno",2),
    impact("child","Bruno perdió su empleo.","bruno","cora",2,{parentImpactIds:["parent"]})
  ]);
  assert.ok(r.signals.some(x=>x.reason==="impact-parent-chronology-unordered"));
  assert.ok(!r.signals.some(x=>x.reason==="impact-parent-is-not-chronologically-earlier"));
  assert.equal(r.indexedChains,0);
  assert.ok(r.limitations.some(x=>/mismo chronologyOrder/u.test(x)));
});
test("flags a parent that is not chronologically earlier",()=>{const r=audit([impact("i1","Ada traicionó a Bruno.","ada","bruno",2),impact("i2","Bruno perdió su empleo.","bruno","cora",1,{parentImpactIds:["i1"]})]);assert.ok(r.signals.some(x=>x.reason==="impact-parent-is-not-chronologically-earlier"));assert.equal(r.indexedChains,0);});
test("detects cycles independently from chronology validation",()=>{const r=audit([impact("i1","Ada traicionó a Bruno.","ada","bruno",1,{parentImpactIds:["i2"]}),impact("i2","Bruno perdió su empleo.","bruno","ada",2,{parentImpactIds:["i1"]})]);assert.ok(r.signals.some(x=>x.reason==="impact-graph-cycle"));});
test("flags unclassified impact and self-impact",()=>{const r=audit([impact("i1","Ada traicionó a Bruno.","ada","ada",1,{impactKind:"unknown",relation:"unknown"})]);assert.ok(r.signals.some(x=>x.reason==="impact-effect-unclassified"));assert.ok(r.signals.some(x=>x.reason==="impact-source-and-target-are-same-character"));});
test("excludes ambiguous impacts from metrics and chains",()=>{const r=audit([impact("i1","Ada traicionó a Bruno.","ada","bruno",1,{status:"ambiguous"})]);assert.equal(r.indexedImpacts,0);assert.equal(r.excludedAmbiguousImpacts,1);assert.equal(r.chains.length,0);});
test("validates exact evidence and duplicate evidence ranges",()=>{assert.throws(()=>audit([impact("i1","Ada traicionó a Bruno.","ada","bruno",1,{evidence:{...ev("Ada traicionó a Bruno."),revision:9}})]),/evidencia no coincide/u);assert.throws(()=>audit([impact("i1","Ada traicionó a Bruno.","ada","bruno",1),impact("i2","Ada traicionó a Bruno.","ada","cora",2)]),/evidencia está duplicada/u);});
test("validates IDs, parent arrays, enums and duplicate impact IDs",()=>{assert.throws(()=>audit([impact("i1","Ada traicionó a Bruno.","ada","bruno",1,{parentImpactIds:["i1"]})]),/autorreferencia/u);assert.throws(()=>audit([impact("i1","Ada traicionó a Bruno.","ada","bruno",1,{impactKind:"bad"})]),/impactKind/u);assert.throws(()=>audit([impact("i1","Ada traicionó a Bruno.","ada","bruno",1),impact("i1","Bruno perdió su empleo.","bruno","cora",2)]),/impactId duplicado/u);});
test("enforces limits and returns immutable deterministic output",()=>{assert.throws(()=>auditCharacterConsequencePropagation({requestId:"x",snapshot:{...snapshot,text:"x".repeat(2_000_001)},impacts:[]}),/2.000.000/u);assert.throws(()=>auditCharacterConsequencePropagation({requestId:"x",snapshot,impacts:Array(10_001).fill(null)}),/10.000/u);const data=[impact("i1","Ada traicionó a Bruno.","ada","bruno",1)];const r=audit(data);assert.deepEqual(r,audit(data));assert.ok(Object.isFrozen(r));assert.ok(Object.isFrozen(r.chains));assert.ok(Object.isFrozen(r.summaries[0].distinctSources));assert.ok(Object.isFrozen(r.signals));});
test("rejects duplicate impact IDs when one record is ambiguous and another is supported",()=>{
 const ambiguous=impact("same-id","Ada traicionó a Bruno.","ada","bruno",1,{status:"ambiguous"});
 const supported=impact("same-id","Bruno perdió su empleo.","bruno","cora",2);
 assert.throws(()=>audit([ambiguous,supported]),/impactId duplicado/u);
});
test("rejects duplicate impact IDs across two ambiguous records",()=>{
 const first=impact("same-id","Ada traicionó a Bruno.","ada","bruno",1,{status:"ambiguous"});
 const second=impact("same-id","Bruno perdió su empleo.","bruno","cora",2,{status:"ambiguous"});
 assert.throws(()=>audit([first,second]),/impactId duplicado/u);
});
