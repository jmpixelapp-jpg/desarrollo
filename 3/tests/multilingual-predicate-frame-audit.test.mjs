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
test("allows participant IDs to be reused in distinct predicate-frame annotations",()=>{const s=snap("Ana come pan. Ana come pan.");const first=ann(s);first.propositionEvidence=ev(s,0,13);const second={...ann(s),annotationId:"a2",propositionId:"p2",propositionEvidence:ev(s,14,27),predicateEvidence:ev(s,18,22),participants:[{participantId:"x1",role:"agent",expressionStatus:"expressed",evidence:ev(s,14,17)},{participantId:"x2",role:"patient",expressionStatus:"expressed",evidence:ev(s,23,26)}]};const r=auditMultilingualPredicateFrames({snapshots:[s],annotations:[first,second]});assert.equal(r.counts.expressed,4);assert.equal(r.findings.length,2);});

test("canonicalizes finding and participant order without mutating inputs",()=>{
 const s=snap("Ana come pan. Ana come pan.");
 const first=ann(s);first.propositionEvidence=ev(s,0,13);first.annotationId="zeta";first.propositionId="pz";
 const second={...ann(s),annotationId:"alfa",propositionId:"pa",propositionEvidence:ev(s,14,27),predicateEvidence:ev(s,18,22),participants:[{participantId:"x2",role:"patient",expressionStatus:"expressed",evidence:ev(s,23,26)},{participantId:"x1",role:"agent",expressionStatus:"expressed",evidence:ev(s,14,17)}]};
 const firstInput=[first,second];
 const forward=auditMultilingualPredicateFrames({snapshots:[s],annotations:firstInput});
 const reverse=auditMultilingualPredicateFrames({snapshots:[s],annotations:[second,first]});
 assert.deepEqual(forward,reverse);
 assert.deepEqual(forward.findings.map(x=>x.annotationId),["alfa","zeta"]);
 assert.deepEqual(forward.findings[0].participants.map(x=>x.participantId),["x1","x2"]);
 assert.deepEqual(firstInput.map(x=>x.annotationId),["zeta","alfa"]);
 assert.deepEqual(second.participants.map(x=>x.participantId),["x2","x1"]);
});

test("rejects evidence boundaries that split a supplementary Unicode character",()=>{
 const s=snap("😀Ana come pan.");const a=ann(s);
 a.propositionEvidence=ev(s,1,s.text.length);
 assert.throws(()=>auditMultilingualPredicateFrames({snapshots:[s],annotations:[a]}),/no coincide exactamente/u);
});

test("rejects predicate snapshots beyond the shared UTF-16 budget",()=>{
 const s=snapshot("x".repeat(2_000_001));
 assert.throws(()=>auditMultilingualPredicateFrames({snapshots:[s],annotations:[]}),/Snapshot inválido/u);
});
test("rejects excessive predicate frame and document inventories",()=>{
 const s=snapshot("Ana canta.");
 assert.throws(()=>auditMultilingualPredicateFrames({snapshots:Array.from({length:5_001},(_,i)=>({...s,documentId:"d"+i})),annotations:[]}),/5\.000 documentos/u);
 assert.throws(()=>auditMultilingualPredicateFrames({snapshots:[s],annotations:new Array(20_001)}),/20\.000 marcos/u);
});
test("caps aggregate participant annotations before mapping",()=>{
 const s=snapshot("Ana canta.");
 const annotation=(id,count)=>({annotationId:id,propositionId:id,language:s.language,propositionEvidence:ev(s,0,s.text.length),predicateEvidence:ev(s,4,9),participants:Array.from({length:count},(_,i)=>({participantId:"p"+i,role:"agent",expressionStatus:"unknown"})),annotationOrigin:"synthetic-test"});
 assert.throws(()=>auditMultilingualPredicateFrames({snapshots:[s],annotations:[annotation("a",50_000),annotation("b",50_001)]}),/100\.000 registros/u);
});
