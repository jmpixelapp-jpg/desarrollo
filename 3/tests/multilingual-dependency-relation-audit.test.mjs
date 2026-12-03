import test from "node:test";
import assert from "node:assert/strict";
import {auditMultilingualDependencyRelations} from "../dist/multilingual-dependency-relation-audit.js";
const fixtureOrigin="synthetic_test";
function snap(text){return {projectId:"p",documentId:"d",revision:1,language:"es",text,sourceFormat:"txt"};}
function ev(s,a,b){return {projectId:s.projectId,documentId:s.documentId,revision:s.revision,start:a,end:b,excerpt:s.text.slice(a,b)};}
function frame(s){return {annotationId:"f1",propositionId:"p1",language:s.language,propositionEvidence:ev(s,0,s.text.length),predicateEvidence:ev(s,4,8),participants:[{participantId:"agent",role:"agent",expressionStatus:"expressed",evidence:ev(s,0,3)},{participantId:"patient",role:"patient",expressionStatus:"expressed",evidence:ev(s,s.text.lastIndexOf(" ")+1,s.text.length-(s.text.endsWith(".")?1:0))},{participantId:"implicit",role:"recipient",expressionStatus:"not-expressed"}],annotationOrigin:"synthetic-test"};}
function rel(id,participant,fn,voice="active"){return {relationId:id,propositionId:"p1",participantId:participant,syntacticFunction:fn,voice,annotationOrigin:"synthetic-test"};}
test("fixture provenance is synthetic",()=>assert.equal(fixtureOrigin,"synthetic_test"));
test("keeps syntactic subject distinct from semantic agent",()=>{const s=snap("Ana come pan.");const r=auditMultilingualDependencyRelations({snapshot:s,frames:[frame(s)],relations:[rel("r1","patient","subject")]});assert.equal(r.relations[0].participantRole,"patient");assert.equal(r.relations[0].syntacticFunction,"subject");});
test("represents passive agent without relabeling semantic role",()=>{const s=snap("Ana fue vista.");const f=frame(s);f.participants[0].role="experiencer";const r=auditMultilingualDependencyRelations({snapshot:s,frames:[f],relations:[rel("r1","agent","passive-agent","passive")]});assert.equal(r.relations[0].voice,"passive");assert.equal(r.relations[0].participantRole,"experiencer");});
test("supports a subject with unknown voice",()=>{const s=snap("Ana llegó.");const r=auditMultilingualDependencyRelations({snapshot:s,frames:[frame(s)],relations:[rel("r1","agent","subject","unknown")]});assert.equal(r.counts.voiceUnknown,1);});
test("preserves unexpressed participant without textual evidence",()=>{const s=snap("Ana come pan.");const r=auditMultilingualDependencyRelations({snapshot:s,frames:[frame(s)],relations:[rel("r1","implicit","indirect-object")]});assert.equal(r.relations[0].participantExpressionStatus,"not-expressed");assert.equal(r.relations[0].participantEvidence,undefined);});
test("verifies optional relation marker evidence",()=>{const s=snap("Ana come pan.");const r=auditMultilingualDependencyRelations({snapshot:s,frames:[frame(s)],relations:[{...rel("r1","agent","subject"),relationEvidence:ev(s,4,8)}]});assert.equal(r.relations[0].relationEvidenceStatus,"verified");});
test("rejects relation evidence from another revision",()=>{const s=snap("Ana come pan.");assert.throws(()=>auditMultilingualDependencyRelations({snapshot:s,frames:[frame(s)],relations:[{...rel("r1","agent","subject"),relationEvidence:{...ev(s,4,8),revision:2}}]}));});
test("rejects participant not in referenced frame",()=>{const s=snap("Ana come pan.");assert.throws(()=>auditMultilingualDependencyRelations({snapshot:s,frames:[frame(s)],relations:[rel("r1","missing","subject")]}));});
test("rejects proposition without frame",()=>{const s=snap("Ana come pan.");assert.throws(()=>auditMultilingualDependencyRelations({snapshot:s,frames:[frame(s)],relations:[{...rel("r1","agent","subject"),propositionId:"other"}]}));});
test("rejects duplicate relation identifiers",()=>{const s=snap("Ana come pan.");assert.throws(()=>auditMultilingualDependencyRelations({snapshot:s,frames:[frame(s)],relations:[rel("r1","agent","subject"),rel("r1","patient","direct-object")]}));});
test("supports multiple syntactic functions without forcing voice inference",()=>{const s=snap("Ana come pan.");const r=auditMultilingualDependencyRelations({snapshot:s,frames:[frame(s)],relations:[rel("r1","agent","subject"),rel("r2","patient","direct-object","unknown")]});assert.equal(r.counts.relations,2);assert.equal(r.counts.voiceUnknown,1);});
test("rejects duplicate participant IDs through frame audit",()=>{const s=snap("Ana come pan.");const f=frame(s);f.participants.push({...f.participants[0]});assert.throws(()=>auditMultilingualDependencyRelations({snapshot:s,frames:[f],relations:[]}));});

test("rejects relation marker outside proposition evidence",()=>{const s=snap("Ana come pan.");const f=frame(s);f.propositionEvidence=ev(s,0,3);assert.throws(()=>auditMultilingualDependencyRelations({snapshot:s,frames:[f],relations:[{...rel("r1","agent","subject"),relationEvidence:ev(s,4,8)}]}));});
test("rejects duplicate proposition IDs instead of silently selecting the last predicate frame",()=>{
 const s=snap("Ana come pan.");
 const first=frame(s);
 const second={...frame(s),annotationId:"f2",participants:frame(s).participants.map((p,i)=>({...p,participantId:"second-"+i}))};
 assert.throws(()=>auditMultilingualDependencyRelations({snapshot:s,frames:[first,second],relations:[rel("r1","agent","subject")]}),/propositionId ambiguo/u);
});
test("counts participants within proposition scope and deduplicates repeated links",()=>{
 const s=snap("Ana come pan.");
 const first=frame(s);
 const second={...frame(s),annotationId:"f2",propositionId:"p2"};
 const relations=[
  rel("r1","agent","subject"),
  rel("r2","implicit","indirect-object"),
  rel("r3","implicit","oblique"),
  {...rel("r4","agent","subject"),propositionId:"p2"}
 ];
 const r=auditMultilingualDependencyRelations({snapshot:s,frames:[first,second],relations});
 assert.equal(r.counts.participantsLinked,3);
 assert.equal(r.counts.unexpressedParticipantsLinked,1);
});


test("canonicalizes dependency findings independently of relation input order",()=>{
 const s=snap("Ana come pan.");
 const relations=[rel("r-z","patient","direct-object"),rel("r-a","agent","subject"),rel("r-m","implicit","indirect-object")];
 const forward=auditMultilingualDependencyRelations({snapshot:s,frames:[frame(s)],relations});
 const reverse=auditMultilingualDependencyRelations({snapshot:s,frames:[frame(s)],relations:[...relations].reverse()});
 assert.deepEqual(reverse.relations,forward.relations);
 assert.deepEqual(forward.relations.map(x=>x.relationId),["r-a","r-m","r-z"]);
});
