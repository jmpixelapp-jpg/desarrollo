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

test("indexes verbal candidate overlaps for hundreds of predicate annotations",()=>{
 const count=500;
 const lines=Array.from({length:count},()=>"Ana va pan.");
 const text=lines.join(" ");
 const s=snap(text,"es");
 const annotations=lines.map((line,index)=>{
  const start=index*(line.length+1);
  const evidence=(a,b)=>ev(s,a,b);
  return {annotationId:"frame-"+index,propositionId:"proposition-"+index,language:"es",
   propositionEvidence:evidence(start,start+line.length),predicateEvidence:evidence(start+4,start+6),
   participants:[],annotationOrigin:"synthetic-test"};
 });
 const result=bridgeMultilingualVerbalCandidatesToFrames({snapshot:s,annotations});
 assert.equal(result.counts.annotations,count);
 assert.ok(result.links.length>=count);
 assert.equal(result.counts.links,result.links.length);
 assert.equal(result.counts.syntheticLinks,result.links.length);
 for(const link of result.links){
  assert.ok(link.candidateEvidence.start<link.predicateEvidence.end);
  assert.ok(link.predicateEvidence.start<link.candidateEvidence.end);
  assert.equal(text.slice(link.candidateEvidence.start,link.candidateEvidence.end),link.candidateEvidence.excerpt);
 }
});
