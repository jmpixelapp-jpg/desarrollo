import test from "node:test";
import assert from "node:assert/strict";
import {bridgeMultilingualPropositionsToEntities} from "../dist/multilingual-proposition-entity-bridge.js";
import {auditMultilingualClauseGraph} from "../dist/multilingual-clause-graph-audit.js";
const fixtureOrigin="synthetic_test";
function setup(){
 const snapshot={projectId:"p",documentId:"d",revision:1,language:"es",text:"Ana dice que Luis canta."};
 const ev=(a,b)=>({projectId:"p",documentId:"d",revision:1,start:a,end:b,excerpt:snapshot.text.slice(a,b)});
 const frames=[
  {annotationId:"a",propositionId:"p1",language:"es",propositionEvidence:ev(0,8),predicateEvidence:ev(4,8),participants:[],annotationOrigin:"synthetic-test"},
  {annotationId:"b",propositionId:"p2",language:"es",propositionEvidence:ev(13,23),predicateEvidence:ev(18,23),participants:[],annotationOrigin:"synthetic-test"}];
 const graph=auditMultilingualClauseGraph({snapshot,frames,relations:[]});
 const mention=(id,p,e,a,b)=>({mentionId:id,propositionId:p,entityId:e,evidence:ev(a,b),annotationOrigin:"synthetic-test"});
 return {snapshot,frames,graph,mention};
}
test("fixture provenance is synthetic",()=>assert.equal(fixtureOrigin,"synthetic_test"));
test("empty mentions produce an empty report",()=>{const x=setup();const r=bridgeMultilingualPropositionsToEntities({...x,mentions:[]});assert.equal(r.counts.mentions,0);});
test("links explicit entity ID to exact mention",()=>{const x=setup();const r=bridgeMultilingualPropositionsToEntities({...x,mentions:[x.mention("m1","p1","e1",0,3)]});assert.equal(r.propositionEntityLinks[0].entityLinkStatus,"explicit-id-only");});
test("same explicit ID across propositions is surfaced without identity inference",()=>{const x=setup();const r=bridgeMultilingualPropositionsToEntities({...x,mentions:[x.mention("m1","p1","e1",0,3),x.mention("m2","p2","e1",13,17)]});assert.deepEqual(r.crossPropositionEntityIds,["e1"]);});
test("distinct IDs remain distinct",()=>{const x=setup();const r=bridgeMultilingualPropositionsToEntities({...x,mentions:[x.mention("m1","p1","e1",0,3),x.mention("m2","p2","e2",13,17)]});assert.equal(r.counts.entities,2);assert.equal(r.counts.entitiesAcrossMultiplePropositions,0);});
test("rejects mention span outside proposition span",()=>{const x=setup();assert.throws(()=>bridgeMultilingualPropositionsToEntities({...x,mentions:[x.mention("m1","p1","e1",13,17)]}));});
test("rejects evidence from another revision",()=>{const x=setup();const m=x.mention("m1","p1","e1",0,3);m.evidence.revision=2;assert.throws(()=>bridgeMultilingualPropositionsToEntities({...x,mentions:[m]}));});
test("rejects evidence excerpt mismatch",()=>{const x=setup();const m=x.mention("m1","p1","e1",0,3);m.evidence.excerpt="Eva";assert.throws(()=>bridgeMultilingualPropositionsToEntities({...x,mentions:[m]}));});
test("rejects unknown proposition",()=>{const x=setup();assert.throws(()=>bridgeMultilingualPropositionsToEntities({...x,mentions:[x.mention("m1","p9","e1",0,3)]}));});
test("rejects duplicate mention IDs",()=>{const x=setup();assert.throws(()=>bridgeMultilingualPropositionsToEntities({...x,mentions:[x.mention("m1","p1","e1",0,3),x.mention("m1","p2","e1",13,17)]}));});
test("rejects graph from another revision",()=>{const x=setup();assert.throws(()=>bridgeMultilingualPropositionsToEntities({...x,graph:{...x.graph,revision:2},mentions:[]}));});
test("counts annotation provenance separately",()=>{const x=setup();const m=x.mention("m1","p1","e1",0,3);m.annotationOrigin="human-authored";const r=bridgeMultilingualPropositionsToEntities({...x,mentions:[m]});assert.equal(r.counts.humanAuthoredMentions,1);assert.equal(r.counts.syntheticMentions,0);});

test("rejects proposition entity evidence that splits a supplementary Unicode character",()=>{
 const x=setup();x.snapshot.text="😀"+x.snapshot.text;
 const m=x.mention("m1","p1","e1",1,4);
 assert.throws(()=>bridgeMultilingualPropositionsToEntities({...x,mentions:[m]}),/no coincide exactamente/u);
});
test("rejects oversized proposition entity snapshots and collections",()=>{
 const x=setup();x.snapshot.text="x".repeat(2_000_001);
 assert.throws(()=>bridgeMultilingualPropositionsToEntities({...x,mentions:[]}),/2\.000\.000/u);
});

test("rejects graph proposition inventories beyond the bridge budget",()=>{
 const x=setup();const graph={...x.graph,propositionIds:new Array(20_001).fill("p1")};
 assert.throws(()=>bridgeMultilingualPropositionsToEntities({...x,graph,mentions:[]}),/20\.000/u);
});
test("orders entity contexts by stable code-unit identity",()=>{
 const x=setup();const mentions=[x.mention("m1","p1","z",0,3),x.mention("m2","p1","A",0,3),x.mention("m3","p1","a",0,3)];
 const r=bridgeMultilingualPropositionsToEntities({...x,mentions});
 assert.deepEqual(r.entityContexts.map(v=>v.entityId),["A","a","z"]);
});
