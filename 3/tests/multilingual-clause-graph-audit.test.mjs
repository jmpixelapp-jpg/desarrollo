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
test("rejects oversized frame inventories before clause graph construction",()=>{const x=setup();assert.throws(()=>auditMultilingualClauseGraph({snapshot:x.s,frames:new Array(20_001),relations:[]}),/20\.000 marcos/u);});
test("rejects oversized relation inventories before graph traversal",()=>{const x=setup();assert.throws(()=>auditMultilingualClauseGraph({snapshot:x.s,frames:x.frames,relations:new Array(100_001)}),/100\.000 relaciones/u);});

test("cycle component ordering uses stable code-unit ordering",()=>{
 const x=setup("Ana dice que Luis canta y Marta responde.");
 const frames=[...x.frames,{...x.frames[0],annotationId:"c",propositionId:"p10"},{...x.frames[1],annotationId:"d",propositionId:"p3"}];
 const relations=[x.relation("r1","p2","p10"),x.relation("r2","p10","p2"),x.relation("r3","p3","p1"),x.relation("r4","p1","p3")];
 const r=auditMultilingualClauseGraph({snapshot:x.s,frames,relations});
 assert.deepEqual(r.cycles.map(c=>c.propositionIds[0]),["p1","p10"]);
});
