import test from "node:test";
import assert from "node:assert/strict";
import {auditMultilingualPredicateFrames} from "../dist/multilingual-predicate-frame-audit.js";
const fixtureOrigin="synthetic_test";
function snap(text,language="es"){return {projectId:"p",documentId:"d",revision:1,language,text,sourceFormat:"txt"};}
function ev(s,a,b){return {projectId:s.projectId,documentId:s.documentId,revision:s.revision,start:a,end:b,excerpt:s.text.slice(a,b)};}
function ann(s){return {annotationId:"a1",propositionId:"p1",language:s.language,propositionEvidence:ev(s,0,s.text.length),predicateEvidence:ev(s,s.text.indexOf("come"),s.text.indexOf("come")+4),participants:[{participantId:"x1",role:"agent",expressionStatus:"expressed",evidence:ev(s,0,3)},{participantId:"x2",role:"patient",expressionStatus:"expressed",evidence:ev(s,9,13)}],annotationOrigin:"synthetic-test"};}
test("fixture origin is synthetic",()=>assert.equal(fixtureOrigin,"synthetic_test"));
test("validates an explicitly annotated predicate and participants",()=>{const s=snap("Ana come pan.");const r=auditMultilingualPredicateFrames({snapshots:[s],annotations:[ann(s)]});assert.equal(r.counts.expressed,2);assert.equal(r.findings[0].participants[0].role,"agent");});
test("keeps unexpressed and unknown arguments distinct",()=>{const s=snap("Ana come pan.");const a=ann(s);a.participants.push({participantId:"x3",role:"recipient",expressionStatus:"not-expressed"},{participantId:"x4",role:"beneficiary",expressionStatus:"unknown"});const r=auditMultilingualPredicateFrames({snapshots:[s],annotations:[a]});assert.equal(r.counts.notExpressed,1);assert.equal(r.counts.unknown,1);});
test("does not require a fixed participant order",()=>{const s=snap("Pan come Ana.");const a=ann(s);a.participants=[{participantId:"x1",role:"patient",expressionStatus:"expressed",evidence:ev(s,0,3)},{participantId:"x2",role:"agent",expressionStatus:"expressed",evidence:ev(s,9,12)}];assert.equal(auditMultilingualPredicateFrames({snapshots:[s],annotations:[a]}).counts.expressed,2);});
test("rejects predicate outside proposition span",()=>{const s=snap("Ana come pan.");const a=ann(s);a.propositionEvidence=ev(s,0,3);assert.throws(()=>auditMultilingualPredicateFrames({snapshots:[s],annotations:[a]}));});
test("rejects participant evidence not matching exact source",()=>{const s=snap("Ana come pan.");const a=ann(s);a.participants[0].evidence={...ev(s,0,3),excerpt:"Eva"};assert.throws(()=>auditMultilingualPredicateFrames({snapshots:[s],annotations:[a]}));});
test("rejects expressed participant without evidence",()=>{const s=snap("Ana come pan.");const a=ann(s);a.participants[0]={participantId:"x1",role:"agent",expressionStatus:"expressed"};assert.throws(()=>auditMultilingualPredicateFrames({snapshots:[s],annotations:[a]}));});
test("rejects evidence on an unexpressed participant",()=>{const s=snap("Ana come pan.");const a=ann(s);a.participants.push({participantId:"x3",role:"recipient",expressionStatus:"not-expressed",evidence:ev(s,0,3)});assert.throws(()=>auditMultilingualPredicateFrames({snapshots:[s],annotations:[a]}));});
test("supports another language without translating",()=>{const s=snap("Ana eats bread.","en");const a={annotationId:"a1",propositionId:"p1",language:"en",propositionEvidence:ev(s,0,s.text.length),predicateEvidence:ev(s,4,8),participants:[{participantId:"x1",role:"agent",expressionStatus:"expressed",evidence:ev(s,0,3)}],annotationOrigin:"synthetic-test"};assert.equal(auditMultilingualPredicateFrames({snapshots:[s],annotations:[a]}).counts.languages[0],"en");});
test("rejects duplicate participant identifiers",()=>{const s=snap("Ana come pan.");const a=ann(s);a.participants.push({...a.participants[0]});assert.throws(()=>auditMultilingualPredicateFrames({snapshots:[s],annotations:[a]}));});
test("rejects a language mismatch",()=>{const s=snap("Ana come pan.");const a=ann(s);a.language="en";assert.throws(()=>auditMultilingualPredicateFrames({snapshots:[s],annotations:[a]}));});

test("counts identical proposition IDs separately across different documents",()=>{
 const first=snap("Ana come pan.");
 const second={...snap("Ana eats bread.","en"),documentId:"d2"};
 const firstAnnotation=ann(first);
 const secondAnnotation={...ann(second),annotationId:"a2",predicateEvidence:ev(second,4,8),participants:ann(second).participants.map((p,i)=>({...p,participantId:"y"+(i+1)}))};
 const report=auditMultilingualPredicateFrames({
  snapshots:[first,second],annotations:[firstAnnotation,secondAnnotation]
 });
 assert.equal(report.counts.annotations,2);
 assert.equal(report.counts.propositions,2);
 assert.deepEqual(report.counts.languages,["en","es"]);
});

test("rejects duplicate proposition frames within the same document",()=>{
 const s=snap("Ana come pan.");
 const first=ann(s);
 const duplicate={...ann(s),annotationId:"a2"};
 assert.throws(()=>auditMultilingualPredicateFrames({
  snapshots:[s],annotations:[first,duplicate]
 }),/marco único/u);
});
