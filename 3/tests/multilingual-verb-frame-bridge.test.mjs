import test from "node:test";
import assert from "node:assert/strict";
import {bridgeMultilingualVerbalCandidatesToFrames} from "../dist/multilingual-verb-frame-bridge.js";
const snap=(text,language="es")=>({projectId:"p",documentId:"d",revision:2,language,text,sourceFormat:"txt"});
const ev=(s,a,b)=>({projectId:s.projectId,documentId:s.documentId,revision:s.revision,start:a,end:b,excerpt:s.text.slice(a,b)});
function frame(s,{predicateStart=s.text.indexOf("va"),predicateEnd=predicateStart+2,annotationId="a1",propositionId="p1",origin="synthetic-test"}={}){return {annotationId,propositionId,language:s.language,propositionEvidence:ev(s,0,s.text.length),predicateEvidence:ev(s,predicateStart,predicateEnd),participants:[{participantId:annotationId+"-agent",role:"agent",expressionStatus:"expressed",evidence:ev(s,0,3)},{participantId:annotationId+"-patient",role:"patient",expressionStatus:"expressed",evidence:ev(s,7,10)}],annotationOrigin:origin};}
test("aligns a verbal surface candidate with an explicitly annotated predicate",()=>{const s=snap("Ana va pan.");const r=bridgeMultilingualVerbalCandidatesToFrames({snapshot:s,annotations:[frame(s)]});assert.ok(r.links.some(x=>x.match==="exact-span"));assert.equal(r.links[0].status,"annotation-alignment-only-not-predicate-validation");});
test("copies participant annotation without predicting grammatical roles",()=>{const s=snap("Ana va pan.");const r=bridgeMultilingualVerbalCandidatesToFrames({snapshot:s,annotations:[frame(s)]});assert.deepEqual(r.links[0].participants.map(x=>x.role),["agent","patient"]);});
test("preserves synthetic annotation provenance",()=>{const s=snap("Ana va pan.");const r=bridgeMultilingualVerbalCandidatesToFrames({snapshot:s,annotations:[frame(s)]});assert.equal(r.counts.syntheticLinks,1);assert.equal(r.counts.humanAuthoredLinks,0);});
test("reports candidates without an annotated predicate overlap",()=>{const s=snap("Ana va pan.");const f=frame(s,{predicateStart:0,predicateEnd:3});const r=bridgeMultilingualVerbalCandidatesToFrames({snapshot:s,annotations:[f]});assert.ok(r.unmatchedCandidateIds.length>0);assert.deepEqual(r.unmatchedAnnotationIds,["a1"]);});
test("retains multiple overlaps instead of selecting one annotation",()=>{const s=snap("Ana va pan.");const r=bridgeMultilingualVerbalCandidatesToFrames({snapshot:s,annotations:[frame(s),frame(s,{annotationId:"a2",propositionId:"p2"})]});assert.ok(r.links.length>=2);});
test("rejects annotation evidence that does not match source text",()=>{const s=snap("Ana va pan.");const f=frame(s);f.predicateEvidence={...f.predicateEvidence,excerpt:"bebe"};assert.throws(()=>bridgeMultilingualVerbalCandidatesToFrames({snapshot:s,annotations:[f]}));});
test("supports English snapshot and retains exact UTF-16 offsets",()=>{const s=snap("Ana went bread.","en");const f={annotationId:"a1",propositionId:"p1",language:"en",propositionEvidence:ev(s,0,s.text.length),predicateEvidence:ev(s,4,8),participants:[{participantId:"x",role:"agent",expressionStatus:"expressed",evidence:ev(s,0,3)}],annotationOrigin:"synthetic-test"};const r=bridgeMultilingualVerbalCandidatesToFrames({snapshot:s,annotations:[f]});for(const l of r.links)assert.equal(s.text.slice(l.candidateEvidence.start,l.candidateEvidence.end),l.candidateEvidence.excerpt);});
test("rejects duplicate participant identifiers through frame audit",()=>{const s=snap("Ana va pan.");const f=frame(s);f.participants.push({...f.participants[0]});assert.throws(()=>bridgeMultilingualVerbalCandidatesToFrames({snapshot:s,annotations:[f]}));});
test("empty annotations do not invent participant or predicate links",()=>{const s=snap("Ana va pan.");const r=bridgeMultilingualVerbalCandidatesToFrames({snapshot:s,annotations:[]});assert.equal(r.links.length,0);assert.equal(r.counts.annotations,0);});
test("counts unique annotations rather than overlapping candidate links",()=>{
 const s=snap("Ana puede ir.");
 const annotation=frame(s,{predicateStart:0,predicateEnd:s.text.length});
 const r=bridgeMultilingualVerbalCandidatesToFrames({snapshot:s,annotations:[annotation]});
 assert.ok(r.links.length>=2);
 assert.equal(r.counts.annotationsWithParticipants,1);
});

test("returns unmatched identifiers in canonical order regardless of annotation input order",()=>{
 const s=snap("Ana va pan.");
 const a=frame(s,{predicateStart:0,predicateEnd:3,annotationId:"zeta"});
 const b=frame(s,{predicateStart:0,predicateEnd:3,annotationId:"alfa"});
 const first=bridgeMultilingualVerbalCandidatesToFrames({snapshot:s,annotations:[a,b]});
 const second=bridgeMultilingualVerbalCandidatesToFrames({snapshot:s,annotations:[b,a]});
 assert.deepEqual(first.unmatchedAnnotationIds,second.unmatchedAnnotationIds);
 assert.deepEqual(first.unmatchedCandidateIds,second.unmatchedCandidateIds);
 assert.deepEqual(first.unmatchedAnnotationIds,[...first.unmatchedAnnotationIds].sort());
});

test("canonicalizes participant order without mutating annotation input",()=>{
 const s=snap("Ana va pan.");
 const firstFrame=frame(s);
 const secondFrame=frame(s);
 secondFrame.participants=[...secondFrame.participants].reverse();
 const first=bridgeMultilingualVerbalCandidatesToFrames({snapshot:s,annotations:[firstFrame]});
 const second=bridgeMultilingualVerbalCandidatesToFrames({snapshot:s,annotations:[secondFrame]});
 assert.deepEqual(first.links[0].participants,second.links[0].participants);
 assert.deepEqual(first.links[0].participants.map(x=>x.participantId),["a1-agent","a1-patient"]);
 assert.deepEqual(secondFrame.participants.map(x=>x.participantId),["a1-patient","a1-agent"]);
});

test("reports participant expression states once per audited frame, not once per overlapping candidate link",()=>{
 const s=snap("Ana puede ir.","es");
 const f={annotationId:"frame-counts",propositionId:"proposition-counts",language:"es",propositionEvidence:ev(s,0,s.text.length),predicateEvidence:ev(s,4,9),annotationOrigin:"synthetic-test",
  participants:[
   {participantId:"agent",role:"agent",expressionStatus:"expressed",evidence:ev(s,0,3)},
   {participantId:"patient",role:"patient",expressionStatus:"not-expressed"},
   {participantId:"unknown",role:"other",expressionStatus:"unknown"}
  ]};
 const r=bridgeMultilingualVerbalCandidatesToFrames({snapshot:s,annotations:[f]});
 assert.ok(r.links.length>=1);
 assert.deepEqual({participants:r.counts.participants,expressed:r.counts.expressedParticipants,notExpressed:r.counts.notExpressedParticipants,unknown:r.counts.unknownParticipants},
  {participants:3,expressed:1,notExpressed:1,unknown:1});
});

test("returns participant and evidence snapshots detached from mutable annotations",()=>{
 const s=snap("Ana va pan.");
 const annotation=frame(s);
 const r=bridgeMultilingualVerbalCandidatesToFrames({snapshot:s,annotations:[annotation]});
 const link=r.links[0];
 const original=annotation.participants[0].evidence;
 const returned=link.participants.find(x=>x.participantId==="a1-agent").evidence;
 assert.notEqual(returned,original);
 assert.ok(Object.isFrozen(returned));
 assert.ok(Object.isFrozen(link.participants));
 original.excerpt="mutated";
 assert.equal(returned.excerpt,"Ana");
});
