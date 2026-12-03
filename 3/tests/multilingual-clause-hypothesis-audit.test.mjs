import test from "node:test";
import assert from "node:assert/strict";
import {auditMultilingualClauseHypotheses} from "../dist/multilingual-clause-hypothesis-audit.js";
function snapshot(text="Ana llegó porque llovía."){return {projectId:"p",documentId:"d",revision:1,language:"es",text,sourceFormat:"txt"};}
function evidence(s,start,end){return {projectId:s.projectId,documentId:s.documentId,revision:s.revision,start,end,excerpt:s.text.slice(start,end)};}
function fixture(s){const a=s.text.indexOf("Ana"),b=s.text.indexOf("llovía");return [
 {annotationId:"a",propositionId:"p1",language:"es",propositionEvidence:evidence(s,0,s.text.length),predicateEvidence:evidence(s,a,a+5),participants:[],annotationOrigin:"synthetic-test"},
 {annotationId:"b",propositionId:"p2",language:"es",propositionEvidence:evidence(s,b,s.text.length),predicateEvidence:evidence(s,b,b+6),participants:[],annotationOrigin:"synthetic-test"}
];}
function relation(s,overrides={}){return {relationId:"r1",headPropositionId:"p1",dependentPropositionId:"p2",relationType:"causal",relationEvidence:evidence(s,0,s.text.length),annotationOrigin:"synthetic-test",...overrides};}
test("keeps competing labels for the same ordered proposition pair",()=>{const s=snapshot();const r=auditMultilingualClauseHypotheses({snapshot:s,frames:fixture(s),relations:[relation(s),relation(s,{relationId:"r2",relationType:"temporal"})]});assert.equal(r.groups.length,1);assert.deepEqual(r.groups[0].relationTypes,["causal","temporal"]);assert.equal(r.groups[0].status,"competing-labels");assert.equal(r.counts.competingLabelGroups,1);});
test("does not treat repeated same-label annotations as competing labels",()=>{const s=snapshot();const r=auditMultilingualClauseHypotheses({snapshot:s,frames:fixture(s),relations:[relation(s),relation(s,{relationId:"r2"})]});assert.equal(r.groups[0].status,"repeated-same-label");assert.equal(r.counts.repeatedSameLabelGroups,1);});
test("exposes reciprocal directions without choosing one",()=>{const s=snapshot();const r=auditMultilingualClauseHypotheses({snapshot:s,frames:fixture(s),relations:[relation(s),relation(s,{relationId:"r2",headPropositionId:"p2",dependentPropositionId:"p1",relationType:"subordination"})]});assert.equal(r.directionConflicts.length,1);assert.deepEqual(r.directionConflicts[0].propositionIds,["p1","p2"]);assert.equal(r.directionConflicts[0].status,"reciprocal-direction-hypotheses-review-only");});
test("separates annotation provenance in aggregate counts",()=>{const s=snapshot();const r=auditMultilingualClauseHypotheses({snapshot:s,frames:fixture(s),relations:[relation(s,{annotationOrigin:"human-authored"})]});assert.equal(r.counts.humanAuthoredRelations,1);assert.equal(r.counts.syntheticRelations,0);});
test("preserves evidence spans and deterministic ordering",()=>{const s=snapshot();const r=auditMultilingualClauseHypotheses({snapshot:s,frames:fixture(s),relations:[relation(s,{relationId:"z"}),relation(s,{relationId:"a",relationType:"temporal"})]});assert.deepEqual(r.groups[0].relationIds,["a","z"]);assert.equal(r.groups[0].evidenceSpans.length,1);});
test("rejects invalid evidence through the underlying clause graph audit",()=>{const s=snapshot();assert.throws(()=>auditMultilingualClauseHypotheses({snapshot:s,frames:fixture(s),relations:[relation(s,{relationEvidence:{...evidence(s,0,s.text.length),excerpt:"wrong"}})]}));});

test("reports per-group provenance and distinct evidence counts without losing annotations",()=>{
 const s=snapshot();
 const r=auditMultilingualClauseHypotheses({snapshot:s,frames:fixture(s),relations:[
  relation(s,{relationId:"human-1",annotationOrigin:"human-authored"}),
  relation(s,{relationId:"synthetic-1"}),
  relation(s,{relationId:"human-2",annotationOrigin:"human-authored",relationEvidence:evidence(s,0,5)})
 ]});
 const group=r.groups[0];
 assert.equal(group.humanAuthoredRelationCount,2);
 assert.equal(group.syntheticRelationCount,1);
 assert.equal(group.distinctEvidenceSpanCount,2);
 assert.equal(group.relationIds.length,3);
});
