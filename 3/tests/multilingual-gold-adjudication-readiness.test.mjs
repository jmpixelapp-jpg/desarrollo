import test from "node:test";
import assert from "node:assert/strict";
import {auditMultilingualGoldAnnotationDisagreements} from "../dist/multilingual-gold-disagreement-audit.js";
import {buildMultilingualGoldAdjudicationReadinessQueue} from "../dist/multilingual-gold-adjudication-readiness.js";
const row=(id,reviewer,label)=>({annotationId:id,recordId:"es-001",reviewUnitId:"unit-1",language:"es",variantTag:"es-MX",task:"semantic-role",spanStartUtf16:0,spanEndUtf16:4,label,rationale:"contexto",annotatorReference:reviewer,guidelineVersion:"gold-v1"});
const report=rows=>auditMultilingualGoldAnnotationDisagreements({annotations:rows});
test("queues a new independent judgment when only one reviewer is present",()=>{const q=buildMultilingualGoldAdjudicationReadinessQueue({report:report([row("a","r1","agent")])});assert.equal(q.items[0].nextStep,"collect-independent-judgment");assert.equal(q.counts.collectIndependentJudgment,1);});
test("routes disagreement to human adjudication and preserves every label",()=>{const q=buildMultilingualGoldAdjudicationReadinessQueue({report:report([row("a","r1","agent"),row("b","r2","patient")])});assert.equal(q.items[0].nextStep,"human-adjudication-required");assert.deepEqual(q.items[0].observedLabels,["agent","patient"]);});
test("does not treat reviewer agreement as gold",()=>{const q=buildMultilingualGoldAdjudicationReadinessQueue({report:report([row("a","r1","agent"),row("b","r2","agent")])});assert.equal(q.items[0].agreementState,"reviewer-agreement");assert.equal(q.items[0].nextStep,"human-adjudication-required");});
test("returns deterministic empty queue",()=>{const q=buildMultilingualGoldAdjudicationReadinessQueue({report:report([])});assert.equal(q.items.length,0);assert.equal(q.counts.items,0);});
test("rejects duplicated review units in malformed reports",()=>{const r=report([row("a","r1","agent")]);assert.throws(()=>buildMultilingualGoldAdjudicationReadinessQueue({report:{...r,reviewUnits:[...r.reviewUnits,...r.reviewUnits]}}));});

test("rejects malformed source references and duplicate labels in readiness reports",()=>{
 const r=report([row("a","r1","agent"),row("b","r2","patient")]);
 const unit=r.reviewUnits[0];
 assert.throws(()=>buildMultilingualGoldAdjudicationReadinessQueue({report:{...r,reviewUnits:[{...unit,annotationIds:["a","a"]}]}}));
 assert.throws(()=>buildMultilingualGoldAdjudicationReadinessQueue({report:{...r,reviewUnits:[{...unit,labels:["agent","agent"]}]}}));
});
test("rejects agreement states inconsistent with independent judgments",()=>{
 const r=report([row("a","r1","agent")]);
 assert.throws(()=>buildMultilingualGoldAdjudicationReadinessQueue({report:{...r,reviewUnits:[{...r.reviewUnits[0],agreementState:"reviewer-agreement"}]}}));
});

test("preserves same-annotator label conflicts separately from reviewer disagreement",()=>{
 const q=buildMultilingualGoldAdjudicationReadinessQueue({report:report([
  row("a","r1","agent"),row("b","r1","patient"),row("c","r2","patient")
 ])});
 assert.equal(q.items[0].agreementState,"reviewer-disagreement");
 assert.deepEqual(q.items[0].conflictingAnnotatorReferences,["r1"]);
 assert.equal(q.items[0].hasWithinAnnotatorLabelConflict,true);
 assert.deepEqual(q.items[0].observedLabels,["agent","patient"]);
});
test("rejects readiness conflict references that are absent from the annotator panel",()=>{
 const r=report([row("a","r1","agent"),row("b","r2","patient")]);
 assert.throws(()=>buildMultilingualGoldAdjudicationReadinessQueue({report:{...r,
  reviewUnits:[{...r.reviewUnits[0],conflictingAnnotatorReferences:["r3"],hasWithinAnnotatorLabelConflict:true}]
 }}),/Unidad de revisión incompleta/u);
});
