import test from "node:test";
import assert from "node:assert/strict";
import { NarrativeCharacterKnowledgeLedger } from "../dist/index.js";
const rec=(overrides={})=>({id:"k1",workId:"story",characterId:"mara",propositionId:"door-open",
  proposition:"La puerta está abierta.",stance:"knows",acquiredAtSequenceIndex:2,evidenceSequenceIndex:1,
  evidenceId:"span-1",channel:"witnessed",confidence:0.95,...overrides});
test("time-bounds what a character can know",()=>{
 const l=new NarrativeCharacterKnowledgeLedger([rec()]);
 assert.equal(l.knowledgeAt("story","mara",1).length,0);
 assert.equal(l.knowledgeAt("story","mara",2).length,1);
});
test("rejects future evidence and unattributed reported knowledge",()=>{
 assert.throws(()=>new NarrativeCharacterKnowledgeLedger([rec({evidenceSequenceIndex:3})]),/Fuga temporal/u);
 assert.throws(()=>new NarrativeCharacterKnowledgeLedger([rec({channel:"told"})]),/sourceCharacterId/u);
 assert.doesNotThrow(()=>new NarrativeCharacterKnowledgeLedger([rec({channel:"told",sourceCharacterId:"ana"})]));
});
test("preserves belief opposition as history without treating a later revision as unresolved",()=>{
 const l=new NarrativeCharacterKnowledgeLedger([
  rec({id:"first",stance:"believes"}),
  rec({id:"later",stance:"rejects",acquiredAtSequenceIndex:5,evidenceSequenceIndex:4,evidenceId:"span-2",channel:"read"})
 ]);
 assert.equal(l.conflictsAt("story",3).length,0);
 assert.equal(l.conflictsAt("story",5).length,0);
 const history=l.oppositionHistoryAt("story",5);
 assert.equal(history.length,1);assert.equal(history[0].status,"historical-opposition");
 assert.equal(history[0].earlier.id,"first");assert.equal(history[0].later.id,"later");
 assert.equal(l.knowledgeAt("story","mara",5).length,2);
});
test("does not conflate distinct characters' perspectives",()=>{
 const l=new NarrativeCharacterKnowledgeLedger([rec(),rec({id:"ana",characterId:"ana",stance:"rejects"})]);
 assert.equal(l.conflictsAt("story",2).length,0);
});
test("append is immutable and IDs/proposition identities are stable",()=>{
 const l=new NarrativeCharacterKnowledgeLedger([rec()]);
 const next=l.append(rec({id:"k2",acquiredAtSequenceIndex:3,evidenceSequenceIndex:3,evidenceId:"span-3",channel:"inferred"}));
 assert.equal(l.size,1);assert.equal(next.size,2);assert.ok(Object.isFrozen(next.all()[0]));
 assert.throws(()=>l.append(rec()),/duplicado/u);
 assert.throws(()=>new NarrativeCharacterKnowledgeLedger([rec(),rec({id:"k2",proposition:"Cerrada."})]),/propositionId/u);
});
test("validates confidence and canonical narrative indices",()=>{
 assert.throws(()=>new NarrativeCharacterKnowledgeLedger([rec({confidence:1.1})]),/confianza/u);
 assert.throws(()=>new NarrativeCharacterKnowledgeLedger([rec({acquiredAtSequenceIndex:-1})]),/índice narrativo/u);
});

test("projects the latest knowledge state without deleting earlier history",()=>{
 const l=new NarrativeCharacterKnowledgeLedger([
  rec({id:"initial",stance:"believes",acquiredAtSequenceIndex:1,evidenceSequenceIndex:1}),
  rec({id:"revision",stance:"rejects",acquiredAtSequenceIndex:4,evidenceSequenceIndex:3,evidenceId:"span-4",channel:"read"}),
  rec({id:"other",propositionId:"window-open",proposition:"La ventana está abierta.",acquiredAtSequenceIndex:2,evidenceSequenceIndex:2,evidenceId:"span-2",channel:"witnessed"})
 ]);
 assert.deepEqual(l.stateAt("story","mara",1).map(x=>x.id),["initial"]);
 assert.deepEqual(l.stateAt("story","mara",3).map(x=>x.id),["initial","other"]);
 assert.deepEqual(l.stateAt("story","mara",4).map(x=>x.id),["revision","other"]);
 assert.equal(l.knowledgeAt("story","mara",4).length,3);
});
test("retains simultaneous competing attributions in a state projection",()=>{
 const l=new NarrativeCharacterKnowledgeLedger([
  rec({id:"knows",stance:"knows",acquiredAtSequenceIndex:3,evidenceSequenceIndex:2}),
  rec({id:"rejects",stance:"rejects",acquiredAtSequenceIndex:3,evidenceSequenceIndex:3,evidenceId:"span-3",channel:"read"})
 ]);
 assert.deepEqual(l.stateAt("story","mara",3).map(x=>x.id),["knows","rejects"]);
 assert.equal(l.conflictsAt("story",3).length,1);
});

test("a later correction resolves the current conflict but preserves both historical oppositions",()=>{
 const l=new NarrativeCharacterKnowledgeLedger([
  rec({id:"believes",stance:"believes",acquiredAtSequenceIndex:1,evidenceSequenceIndex:1}),
  rec({id:"rejects",stance:"rejects",acquiredAtSequenceIndex:3,evidenceSequenceIndex:2,evidenceId:"span-2",channel:"read"}),
  rec({id:"knows-again",stance:"knows",acquiredAtSequenceIndex:6,evidenceSequenceIndex:5,evidenceId:"span-3",channel:"witnessed"})
 ]);
 assert.equal(l.conflictsAt("story",2).length,0);
 assert.equal(l.conflictsAt("story",4).length,0);
 assert.equal(l.conflictsAt("story",6).length,0);
 const history=l.oppositionHistoryAt("story",6);
 assert.equal(history.length,2);
 assert.deepEqual(history.map(item=>[item.earlier.id,item.later.id]),[
  ["believes","rejects"],["rejects","knows-again"]
 ]);
 assert.equal(l.stateAt("story","mara",6).find(x=>x.propositionId==="door-open").id,"knows-again");
});
