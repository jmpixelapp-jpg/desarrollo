import test from "node:test";
import assert from "node:assert/strict";
import {auditMultilingualClauseRelations} from "../dist/multilingual-clause-relation-audit.js";
const fixtureOrigin="synthetic_test";
function snap(text){return {projectId:"p",documentId:"d",revision:1,language:"es",text,sourceFormat:"txt"};}
function ev(s,a,b){return {projectId:s.projectId,documentId:s.documentId,revision:s.revision,start:a,end:b,excerpt:s.text.slice(a,b)};}
function frames(s){const dep=s.text.indexOf("Luis"),head=s.text.indexOf("dice"),tail=s.text.indexOf("canta");return [{annotationId:"a",propositionId:"p1",language:s.language,propositionEvidence:ev(s,0,dep),predicateEvidence:ev(s,head,head+4),participants:[],annotationOrigin:"synthetic-test"},{annotationId:"b",propositionId:"p2",language:s.language,propositionEvidence:ev(s,dep,s.text.length-1),predicateEvidence:ev(s,tail,tail+5),participants:[],annotationOrigin:"synthetic-test"}];}
function relation(s,extra={}){return {relationId:"r1",headPropositionId:"p1",dependentPropositionId:"p2",relationType:"subordination",relationEvidence:ev(s,0,s.text.length),annotationOrigin:"synthetic-test",...extra};}
test("fixture provenance is synthetic",()=>assert.equal(fixtureOrigin,"synthetic_test"));
test("records subordination direction",()=>{const s=snap("Ana dice que Luis canta.");const r=auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s)]});assert.equal(r.relations[0].headPropositionId,"p1");assert.equal(r.relations[0].dependentPropositionId,"p2");});
test("records coordination without inferring it",()=>{const s=snap("Ana dice que Luis canta.");const r=auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s,{relationType:"coordination"})]});assert.equal(r.counts.coordination,1);});
test("supports relative clause label",()=>{const s=snap("Ana dice que Luis canta.");const r=auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s,{relationType:"relative"})]});assert.equal(r.counts.relative,1);});
test("supports conditional and causal labels separately",()=>{const s=snap("Ana dice que Luis canta.");const rs=[relation(s),relation(s,{relationId:"r2",relationType:"conditional"})];const r=auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:rs});assert.equal(r.counts.conditional,1);assert.equal(r.counts.subordination,1);});
test("verifies optional connective evidence",()=>{const s=snap("Ana dice que Luis canta.");const r=auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s,{connectiveEvidence:ev(s,9,10)})]});assert.equal(r.relations[0].connectiveEvidenceStatus,"verified");});
test("rejects connective outside relation evidence",()=>{const s=snap("Ana dice que Luis canta.");assert.throws(()=>auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s,{relationEvidence:ev(s,0,9),connectiveEvidence:ev(s,10,18)})]}));});
test("rejects mismatched revision",()=>{const s=snap("Ana dice que Luis canta.");assert.throws(()=>auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s,{relationEvidence:{...ev(s,0,9),revision:2}})]}));});
test("rejects unknown proposition endpoint",()=>{const s=snap("Ana dice que Luis canta.");assert.throws(()=>auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s,{dependentPropositionId:"missing"})]}));});
test("rejects self relation",()=>{const s=snap("Ana dice que Luis canta.");assert.throws(()=>auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s,{dependentPropositionId:"p1"})]}));});
test("rejects duplicate relation IDs",()=>{const s=snap("Ana dice que Luis canta.");assert.throws(()=>auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s),relation(s,{headPropositionId:"p2",dependentPropositionId:"p1"})]}));});
test("rejects duplicate proposition frames",()=>{const s=snap("Ana dice que Luis canta.");const fs=frames(s);fs.push({...fs[0],annotationId:"a2"});assert.throws(()=>auditMultilingualClauseRelations({snapshot:s,frames:fs,relations:[]}));});
test("does not infer causal relation from lexical evidence",()=>{const s=snap("Ana dice que Luis canta.");const r=auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s,{relationType:"other"})]});assert.equal(r.counts.causal,0);assert.equal(r.counts.other,1);});

test("requires relation evidence to span both predicate anchors",()=>{
 const s=snap("Ana dice que Luis canta."),fs=frames(s);
 assert.throws(()=>auditMultilingualClauseRelations({snapshot:s,frames:fs,relations:[relation(s,{relationEvidence:ev(s,4,23)})]}),/abarcar las dos proposiciones relacionadas completas/u);
});

test("keeps multiple relation hypotheses for the same proposition pair",()=>{
 const s=snap("Ana dice que Luis canta."),fs=frames(s);
 const r=auditMultilingualClauseRelations({snapshot:s,frames:fs,relations:[
  relation(s,{relationId:"r-sub",relationType:"subordination"}),
  relation(s,{relationId:"r-causal",relationType:"causal"})
 ]});
 assert.equal(r.relations.length,2);
 assert.deepEqual(new Set(r.relations.map(x=>x.relationType)),new Set(["subordination","causal"]));
 assert.equal(r.counts.syntheticRelations,2);
 assert.equal(r.counts.humanAuthoredRelations,0);
});
test("does not treat an exact connective span as proof of its relation label",()=>{
 const s=snap("Ana dice que Luis canta."),fs=frames(s);
 const connective=ev(s,9,12);
 const r=auditMultilingualClauseRelations({snapshot:s,frames:fs,relations:[
  relation(s,{connectiveEvidence:connective,relationType:"causal"})
 ]});
 assert.equal(r.relations[0].connectiveEvidenceStatus,"verified");
 assert.equal(r.relations[0].relationType,"causal");
 assert.equal(r.relations[0].connectiveEvidence.excerpt,"que");
 assert.ok(r.limitations.some(x=>/no se deducen causalidad/iu.test(x)));
});
test("counts human-authored relation provenance separately from synthetic fixtures",()=>{
 const s=snap("Ana dice que Luis canta.");
 const r=auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[
  relation(s,{annotationOrigin:"human-authored"})
 ]});
 assert.equal(r.counts.humanAuthoredRelations,1);
 assert.equal(r.counts.syntheticRelations,0);
});

test("rejects relation evidence boundaries that split a supplementary Unicode character",()=>{
 const s=snap("😀Ana dice que Luis canta."),fs=frames(s);
 assert.throws(()=>auditMultilingualClauseRelations({snapshot:s,frames:fs,relations:[relation(s,{relationEvidence:ev(s,1,s.text.length)})]}),/no coincide exactamente/u);
});
