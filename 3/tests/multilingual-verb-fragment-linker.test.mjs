import test from "node:test";
import assert from "node:assert/strict";
import {linkMultilingualVerbalFormsToFragments} from "../dist/multilingual-verb-fragment-linker.js";
const snap=(language,text)=>({projectId:"p",documentId:"doc",revision:2,language,text,sourceFormat:"txt"});
test("links verb-form candidates to both sides of a connective hypothesis",()=>{const r=linkMultilingualVerbalFormsToFragments(snap("en","She went home because he came late."));assert.ok(r.links.some(x=>x.side==="left"&&x.verbalCandidateIds.length));assert.ok(r.links.some(x=>x.side==="right"&&x.verbalCandidateIds.length));assert.ok(r.links.every(x=>x.status==="co-location-only-not-predicate-link"));});
test("does not invent a fragment relation in a sentence without cues",()=>{const r=linkMultilingualVerbalFormsToFragments(snap("en","She went home."));assert.equal(r.links.length,0);assert.ok(r.unassigned.length>0);});
test("keeps exact evidence spans and revision",()=>{const s=snap("es","Ella fue, y él vino.");const r=linkMultilingualVerbalFormsToFragments(s);for(const link of r.links){assert.equal(link.fragmentEvidence.revision,2);assert.equal(s.text.slice(link.fragmentEvidence.start,link.fragmentEvidence.end),link.fragmentEvidence.excerpt);for(const e of link.verbalEvidence)assert.equal(s.text.slice(e.start,e.end),e.excerpt);}});
test("preserves overlapping hypotheses instead of selecting a winner",()=>{const r=linkMultilingualVerbalFormsToFragments(snap("en","She went, and he came, but they left."));const ids=r.links.flatMap(x=>x.verbalCandidateIds);assert.ok(r.counts.fragmentHypotheses>=2);assert.ok(ids.length>=2);});
test("supports unspaced Chinese surface candidates conservatively",()=>{const r=linkMultilingualVerbalFormsToFragments(snap("zh","他去学校，然后回来。"));assert.ok(r.counts.verbalCandidates>=2);assert.ok(r.links.every(x=>x.status==="co-location-only-not-predicate-link"));});
test("reports accounting without treating links as unique syntax",()=>{const r=linkMultilingualVerbalFormsToFragments(snap("pt","Ela vai, porque ele vem."));assert.equal(r.counts.links,r.links.length);assert.equal(r.counts.unassignedVerbCandidates,r.unassigned.length);assert.ok(r.counts.linkedVerbCandidates<=r.counts.verbalCandidates);});
test("keeps source snapshot unchanged",()=>{const s=snap("fr","Elle va, mais il vient.");const before=s.text;linkMultilingualVerbalFormsToFragments(s);assert.equal(s.text,before);});
test("returns immutable top-level collections",()=>{const r=linkMultilingualVerbalFormsToFragments(snap("de","Sie geht, weil er kommt."));assert.ok(Object.isFrozen(r));assert.ok(Object.isFrozen(r.links));assert.ok(Object.isFrozen(r.unassigned));});

test("indexes verbal candidates by fragment span in long documents",()=>{
 const text=Array.from({length:400},()=>"She went home because he came late.").join(" ");
 const result=linkMultilingualVerbalFormsToFragments(snap("en",text));
 assert.ok(result.counts.verbalCandidates>=800);
 assert.ok(result.counts.fragmentHypotheses>=400);
 assert.ok(result.links.length>0);
 for(const link of result.links){
  assert.ok(link.verbalEvidence.length>0);
  for(const evidence of link.verbalEvidence){
   assert.ok(evidence.start>=link.fragmentEvidence.start);
   assert.ok(evidence.end<=link.fragmentEvidence.end);
   assert.equal(text.slice(evidence.start,evidence.end),evidence.excerpt);
  }
 }
 assert.equal(result.counts.links,result.links.length);
 assert.equal(result.counts.unassignedVerbCandidates,result.unassigned.length);
});
