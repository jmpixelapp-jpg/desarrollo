import test from "node:test";
import assert from "node:assert/strict";
import { auditCharacterConflictInteractions } from "../dist/index.js";
const text="El grupo inició el asedio. Mara desafió a Leo. Leo negoció la retirada. Mara abandonó la plaza. El conflicto terminó.";
const snapshot={projectId:"p",documentId:"d",revision:1,language:"es",sourceFormat:"txt",text};
function ev(part){const start=text.indexOf(part);assert.notEqual(start,-1);return{projectId:"p",documentId:"d",revision:1,start,end:start+part.length,excerpt:part};}
function ce(id,part,order,participants,over={}){return{conflictEventId:id,conflictId:"siege",timelineId:"main",eventKind:"developed",participantIds:participants,chronologyOrder:order,status:"supported",evidence:ev(part),...over};}
function ix(id,event,part,character,order,over={}){return{interactionId:id,conflictId:"siege",conflictEventId:event,characterId:character,timelineId:"main",interactionKind:"confronts",effect:"changes-conflict",chronologyOrder:order,status:"supported",evidence:ev(part),...over};}
function audit(conflictEvents,interactions){return auditCharacterConflictInteractions({requestId:"cross",snapshot,conflictEvents,interactions});}
test("summarizes character roles and linked relationship IDs",()=>{const r=audit([ce("c1","El grupo inició el asedio.",1,["mara","leo"])],[ix("i1","c1","Mara desafió a Leo.","mara",2,{interactionKind:"initiates",otherCharacterId:"leo",relationshipId:"r1"}),ix("i2","c1","Leo negoció la retirada.","leo",3,{interactionKind:"negotiates",effect:"changes-relationship",relationshipId:"r1"})]);assert.equal(r.indexedInteractions,2);assert.equal(r.summaries.length,2);const mara=r.summaries.find(x=>x.characterId==="mara");assert.equal(mara.initiated,1);assert.deepEqual(mara.otherCharacterIds,["leo"]);});
test("flags declared participant without interaction",()=>{const r=audit([ce("c1","El grupo inició el asedio.",1,["mara","leo"])],[ix("i1","c1","Mara desafió a Leo.","mara",2)]);assert.ok(r.signals.some(x=>x.reason==="conflict-participant-without-interaction-record"));});
test("flags conflict event without character interaction",()=>{const r=audit([ce("c1","El grupo inició el asedio.",1,["mara"])],[]);assert.ok(r.signals.some(x=>x.reason==="conflict-event-has-no-character-interaction"));});
test("flags interaction actor absent from participants",()=>{const r=audit([ce("c1","El grupo inició el asedio.",1,["mara"])],[ix("i1","c1","Mara desafió a Leo.","leo",2)]);assert.ok(r.signals.some(x=>x.reason==="interaction-character-not-listed-as-participant"));});
test("flags unknown or mismatched conflict event references",()=>{const r=audit([ce("c1","El grupo inició el asedio.",1,["mara"])],[ix("i1","missing","Mara desafió a Leo.","mara",2)]);assert.ok(r.signals.some(x=>x.reason==="interaction-references-unknown-conflict-event"));});
test("flags interaction after conflict resolution",()=>{const r=audit([ce("c1","El grupo inició el asedio.",1,["mara"]),ce("c2","El conflicto terminó.",4,["mara"],{eventKind:"resolved"})],[ix("i1","c2","Mara abandonó la plaza.","mara",5)]);assert.ok(r.signals.some(x=>x.reason==="interaction-chronology-after-conflict-resolution"));});
test("flags relationship change without relationship ID",()=>{const r=audit([ce("c1","El grupo inició el asedio.",1,["mara"])],[ix("i1","c1","Mara desafió a Leo.","mara",2,{effect:"changes-relationship"})]);assert.ok(r.signals.some(x=>x.reason==="relationship-change-without-relationship-reference"));});
test("flags explicit no-impact annotation for review",()=>{const r=audit([ce("c1","El grupo inició el asedio.",1,["mara"])],[ix("i1","c1","Mara desafió a Leo.","mara",2,{effect:"no-explicit-impact"})]);assert.ok(r.signals.some(x=>x.reason==="interaction-without-explicit-effect"));});
test("excludes ambiguous records",()=>{const r=audit([ce("c1","El grupo inició el asedio.",1,["mara"],{status:"ambiguous"})],[ix("i1","c1","Mara desafió a Leo.","mara",2,{status:"ambiguous"})]);assert.equal(r.indexedConflictEvents,0);assert.equal(r.indexedInteractions,0);assert.equal(r.excludedAmbiguousItems,2);});
test("validates exact snapshot evidence and duplicate ranges",()=>{assert.throws(()=>audit([ce("c1","El grupo inició el asedio.",1,["mara"],{evidence:{...ev("El grupo inició el asedio."),revision:2}})],[]),/evidencia no coincide/u);assert.throws(()=>audit([ce("c1","El grupo inició el asedio.",1,["mara"])],[ix("i1","c1","El grupo inició el asedio.","mara",2)]),/evidencia está duplicada/u);});
test("validates participant IDs and event/interactions enums",()=>{assert.throws(()=>audit([ce("c1","El grupo inició el asedio.",1,["mara","mara"])],[]),/participantId duplicado/u);assert.throws(()=>audit([ce("c1","El grupo inició el asedio.",1,["mara"],{eventKind:"bad"})],[]),/eventKind/u);assert.throws(()=>audit([ce("c1","El grupo inició el asedio.",1,["mara"])],[ix("i1","c1","Mara desafió a Leo.","mara",2,{interactionKind:"bad"})]),/interactionKind/u);});
test("validates self-links and duplicate interaction IDs",()=>{assert.throws(()=>audit([ce("c1","El grupo inició el asedio.",1,["mara"])],[ix("i1","c1","Mara desafió a Leo.","mara",2,{otherCharacterId:"mara"})]),/consigo mismo/u);assert.throws(()=>audit([ce("c1","El grupo inició el asedio.",1,["mara"])],[ix("i1","c1","Mara desafió a Leo.","mara",2),ix("i1","c1","Leo negoció la retirada.","mara",3)]),/interactionId duplicado/u);});
test("validates chronology and resource limits",()=>{assert.throws(()=>audit([ce("c1","El grupo inició el asedio.",1,["mara"]),ce("c2","Mara desafió a Leo.",1,["mara"])],[]),/chronologyOrder duplicado/u);assert.throws(()=>auditCharacterConflictInteractions({requestId:"x",snapshot:{...snapshot,text:"x".repeat(2_000_001)},conflictEvents:[],interactions:[]}),/2.000.000/u);assert.throws(()=>auditCharacterConflictInteractions({requestId:"x",snapshot,conflictEvents:Array(10_001).fill(null),interactions:[]}),/10.000/u);});
test("returns deterministic immutable reports",()=>{const es=[ce("c1","El grupo inició el asedio.",1,["mara"])],xs=[ix("i1","c1","Mara desafió a Leo.","mara",2)];const r=audit(es,xs);assert.deepEqual(r,audit(es,xs));assert.ok(Object.isFrozen(r));assert.ok(Object.isFrozen(r.summaries));assert.ok(Object.isFrozen(r.summaries[0].otherCharacterIds));assert.ok(Object.isFrozen(r.signals));});


test("rejects duplicate conflict event IDs across ambiguous and supported records",()=>{
 assert.throws(()=>audit([
  ce("same","El grupo inició el asedio.",1,["mara"],{status:"ambiguous"}),
  ce("same","El conflicto terminó.",2,["mara"])
 ],[]),/conflictEventId duplicado/u);
});

test("rejects duplicate interaction IDs across ambiguous and supported records",()=>{
 assert.throws(()=>audit([
  ce("c1","El grupo inició el asedio.",1,["mara"])
 ],[
  ix("same","c1","Mara desafió a Leo.","mara",2,{status:"ambiguous"}),
  ix("same","c1","Leo negoció la retirada.","leo",3)
 ]),/interactionId duplicado/u);
});
