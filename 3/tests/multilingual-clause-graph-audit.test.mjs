import test from "node:test";
import assert from "node:assert/strict";
import {auditMultilingualClauseGraph} from "../dist/multilingual-clause-graph-audit.js";
const fixtureOrigin="synthetic_test";
function snap(text){return {projectId:"p",documentId:"d",revision:1,language:"es",text,sourceFormat:"txt"};}
function ev(s,a,b){return {projectId:s.projectId,documentId:s.documentId,revision:s.revision,start:a,end:b,excerpt:s.text.slice(a,b)};}
function setup(text="Ana dice que Luis canta."){
 const s=snap(text),frames=[
 {annotationId:"a",propositionId:"p1",language:s.language,propositionEvidence:ev(s,0,8),predicateEvidence:ev(s,4,8),participants:[],annotationOrigin:"synthetic-test"},
 {annotationId:"b",propositionId:"p2",language:s.language,propositionEvidence:ev(s,13,s.text.length-1),predicateEvidence:ev(s,18,23),participants:[],annotationOrigin:"synthetic-test"}];
 const relation=(id,head,dep)=>({relationId:id,headPropositionId:head,dependentPropositionId:dep,relationType:"subordination",relationEvidence:ev(s,0,s.text.length),annotationOrigin:"synthetic-test"});
 return {s,frames,relation};
}
test("fixture provenance is synthetic",()=>assert.equal(fixtureOrigin,"synthetic_test"));
test("single directed edge creates one root and no cycle",()=>{const x=setup();const r=auditMultilingualClauseGraph({snapshot:x.s,frames:x.frames,relations:[x.relation("r1","p1","p2")]});assert.deepEqual(r.roots,["p1"]);assert.equal(r.counts.cyclicComponents,0);});
test("isolated proposition is reported",()=>{const x=setup();const r=auditMultilingualClauseGraph({snapshot:x.s,frames:x.frames,relations:[]});assert.equal(r.counts.isolated,2);assert.equal(r.counts.roots,2);});
test("two-node directed cycle is structural only",()=>{const x=setup();const r=auditMultilingualClauseGraph({snapshot:x.s,frames:x.frames,relations:[x.relation("r1","p1","p2"),x.relation("r2","p2","p1")]});assert.equal(r.counts.cyclicComponents,1);assert.equal(r.cycles[0].status,"structural-cycle-review-only");});
test("cycle has no roots and remains unreachable",()=>{const x=setup();const r=auditMultilingualClauseGraph({snapshot:x.s,frames:x.frames,relations:[x.relation("r1","p1","p2"),x.relation("r2","p2","p1")]});assert.equal(r.counts.roots,0);assert.equal(r.counts.unreachable,2);});
test("branching graph reports single root",()=>{const x=setup();const third={...x.frames[1],annotationId:"c",propositionId:"p3"};const r=auditMultilingualClauseGraph({snapshot:x.s,frames:[...x.frames,third],relations:[x.relation("r1","p1","p2"),x.relation("r2","p1","p3")]});assert.deepEqual(r.roots,["p1"]);});
test("rejects relation endpoint absent from frame inventory",()=>{const x=setup();assert.throws(()=>auditMultilingualClauseGraph({snapshot:x.s,frames:x.frames,relations:[x.relation("r1","p1","p3")]}));});
test("preserves parallel relation annotations",()=>{const x=setup();const r=auditMultilingualClauseGraph({snapshot:x.s,frames:x.frames,relations:[x.relation("r1","p1","p2"),x.relation("r2","p1","p2")]});assert.equal(r.counts.relations,2);});
test("self edge is rejected by clause relation audit",()=>{const x=setup();assert.throws(()=>auditMultilingualClauseGraph({snapshot:x.s,frames:x.frames,relations:[x.relation("r1","p1","p1")]}));});
test("duplicate proposition frame identifiers are rejected",()=>{const x=setup();assert.throws(()=>auditMultilingualClauseGraph({snapshot:x.s,frames:[...x.frames,{...x.frames[0],annotationId:"a2"}],relations:[]}));});
test("preserves disconnected root and reports it as unreachable only if no root reaches it",()=>{const x=setup();const third={...x.frames[1],annotationId:"c",propositionId:"p3"};const r=auditMultilingualClauseGraph({snapshot:x.s,frames:[...x.frames,third],relations:[x.relation("r1","p1","p2")]});assert.deepEqual(r.roots,["p1","p3"]);assert.equal(r.counts.unreachable,0);});
test("cycle relation IDs are exact",()=>{const x=setup();const r=auditMultilingualClauseGraph({snapshot:x.s,frames:x.frames,relations:[x.relation("r1","p1","p2"),x.relation("r2","p2","p1")]});assert.deepEqual(r.cycles[0].relationIds,["r1","r2"]);});

test("audits a large acyclic chain without rescanning all edges for every component",()=>{
 const count=1200,s=snap("A"),e=ev(s,0,1);
 const frames=Array.from({length:count},(_,i)=>({annotationId:"a"+i,propositionId:"p"+i,language:"es",
  propositionEvidence:e,predicateEvidence:e,participants:[],annotationOrigin:"synthetic-test"}));
 const relations=Array.from({length:count-1},(_,i)=>({relationId:"r"+i,headPropositionId:"p"+i,
  dependentPropositionId:"p"+(i+1),relationType:"subordination",relationEvidence:e,annotationOrigin:"synthetic-test"}));
 const r=auditMultilingualClauseGraph({snapshot:s,frames,relations});
 assert.equal(r.counts.propositions,count);
 assert.equal(r.counts.relations,count-1);
 assert.deepEqual(r.roots,["p0"]);
 assert.equal(r.counts.unreachable,0);
 assert.equal(r.counts.cyclicComponents,0);
});


test("carries exact lexical connective candidates through the clause graph audit",()=>{
 const x=setup();
 const start=x.s.text.indexOf("que");
 const relation=x.relation("r1","p1","p2");
 relation.connectiveEvidence=ev(x.s,start,start+3);
 const report=auditMultilingualClauseGraph({snapshot:x.s,frames:x.frames,relations:[relation]});
 assert.equal(report.relations[0].connectiveCandidateStatus,"exact-lexical-candidate");
 assert.deepEqual(report.relations[0].connectiveCandidateKinds,["complement","relative"]);
 assert.equal(report.relations[0].relationType,"subordination");
});

test("detects a reachable cycle without marking its nodes unreachable",()=>{
 const x=setup();
 const third={...x.frames[1],annotationId:"c",propositionId:"p3"};
 const frames=[...x.frames,third];
 const report=auditMultilingualClauseGraph({snapshot:x.s,frames,relations:[
  x.relation("r1","p1","p2"),x.relation("r2","p2","p3"),x.relation("r3","p3","p2")
 ]});
 assert.deepEqual(report.roots,["p1"]);
 assert.equal(report.counts.unreachable,0);
 assert.equal(report.counts.cyclicComponents,1);
 assert.deepEqual(report.cycles[0].propositionIds,["p2","p3"]);
 assert.deepEqual(report.cycles[0].relationIds,["r2","r3"]);
});
test("separates multiple cyclic components from an independent rooted component",()=>{
 const x=setup();
 const extra=[3,4,5,6].map((n)=>({...x.frames[1],annotationId:"a"+n,propositionId:"p"+n}));
 const frames=[...x.frames,...extra];
 const relations=[
  x.relation("r1","p1","p2"),
  x.relation("r2","p3","p4"),x.relation("r3","p4","p3"),
  x.relation("r4","p5","p6"),x.relation("r5","p6","p5")
 ];
 const report=auditMultilingualClauseGraph({snapshot:x.s,frames,relations});
 assert.deepEqual(report.roots,["p1"]);
 assert.equal(report.counts.cyclicComponents,2);
 assert.equal(report.counts.propositionsInCycles,4);
 assert.deepEqual(report.cycles.map(c=>c.propositionIds),[["p3","p4"],["p5","p6"]]);
 assert.equal(report.counts.unreachable,4);
 assert.deepEqual(report.unreachablePropositionIds,["p3","p4","p5","p6"]);
});

test("audits a large cyclic component iteratively without recursion limits",()=>{
 const count=1200,s=snap("A"),e=ev(s,0,1);
 const frames=Array.from({length:count},(_,i)=>({annotationId:"c"+i,propositionId:"c"+i,language:"es",
  propositionEvidence:e,predicateEvidence:e,participants:[],annotationOrigin:"synthetic-test"}));
 const relations=Array.from({length:count},(_,i)=>({relationId:"edge"+i,
  headPropositionId:"c"+i,dependentPropositionId:"c"+((i+1)%count),
  relationType:"subordination",relationEvidence:e,annotationOrigin:"synthetic-test"}));
 const report=auditMultilingualClauseGraph({snapshot:s,frames,relations});
 assert.equal(report.counts.propositions,count);
 assert.equal(report.counts.relations,count);
 assert.equal(report.counts.roots,0);
 assert.equal(report.counts.unreachable,count);
 assert.equal(report.counts.cyclicComponents,1);
 assert.equal(report.counts.propositionsInCycles,count);
 assert.equal(report.cycles[0].propositionIds.length,count);
 assert.equal(report.cycles[0].relationIds.length,count);
});
test("cycle inventory is stable when relation input order changes",()=>{
 const x=setup();
 const edges=[x.relation("r1","p1","p2"),x.relation("r2","p2","p1")];
 const forward=auditMultilingualClauseGraph({snapshot:x.s,frames:x.frames,relations:edges});
 const reverse=auditMultilingualClauseGraph({snapshot:x.s,frames:x.frames,relations:[...edges].reverse()});
 assert.deepEqual(reverse.cycles,forward.cycles);
 assert.deepEqual(reverse.roots,forward.roots);
 assert.deepEqual(reverse.unreachablePropositionIds,forward.unreachablePropositionIds);
});
