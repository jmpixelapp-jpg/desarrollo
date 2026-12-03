import test from "node:test";
import assert from "node:assert/strict";
import {auditMultilingualGoldAnnotationDisagreements} from "../dist/multilingual-gold-disagreement-audit.js";
const annotation=(id,reviewer,label,overrides={})=>({annotationId:id,recordId:"es-001",reviewUnitId:"unit-1",language:"es",variantTag:"es-MX",task:"semantic-role",spanStartUtf16:0,spanEndUtf16:4,label,rationale:"contexto",annotatorReference:reviewer,guidelineVersion:"gold-v1",...overrides});
test("detects disagreement between independent reviewers without selecting a label",()=>{const r=auditMultilingualGoldAnnotationDisagreements({annotations:[annotation("a","reviewer-a","agent"),annotation("b","reviewer-b","patient")]});assert.equal(r.reviewUnits[0].agreementState,"reviewer-disagreement");assert.deepEqual(r.reviewUnits[0].labels,["agent","patient"]);assert.equal(r.counts.reviewerDisagreement,1);});
test("reports agreement only after two distinct annotator references",()=>{const r=auditMultilingualGoldAnnotationDisagreements({annotations:[annotation("a","reviewer-a","agent"),annotation("b","reviewer-b","agent")]});assert.equal(r.reviewUnits[0].agreementState,"reviewer-agreement");});
test("does not count duplicate submissions by one annotator as independent agreement",()=>{const r=auditMultilingualGoldAnnotationDisagreements({annotations:[annotation("a","reviewer-a","agent"),annotation("b","reviewer-a","agent")]});assert.equal(r.reviewUnits[0].independentAnnotatorCount,1);assert.equal(r.reviewUnits[0].agreementState,"insufficient-independent-judgments");});
test("keeps different spans and review scopes in separate units",()=>{const r=auditMultilingualGoldAnnotationDisagreements({annotations:[annotation("a","reviewer-a","agent"),annotation("b","reviewer-b","patient",{spanStartUtf16:5,spanEndUtf16:9}),annotation("c","reviewer-c","agent",{variantTag:"es-AR"})]});assert.equal(r.counts.reviewUnits,3);});
test("rejects duplicate annotation identifiers",()=>{assert.throws(()=>auditMultilingualGoldAnnotationDisagreements({annotations:[annotation("a","r1","x"),annotation("a","r2","y")]}));});
test("rejects malformed spans and missing reviewer references",()=>{assert.throws(()=>auditMultilingualGoldAnnotationDisagreements({annotations:[annotation("a","","x")]}));assert.throws(()=>auditMultilingualGoldAnnotationDisagreements({annotations:[annotation("b","r1","x",{spanEndUtf16:0})]}));});
test("returns a stable empty report",()=>{const r=auditMultilingualGoldAnnotationDisagreements({annotations:[]});assert.equal(r.counts.reviewUnits,0);assert.equal(r.counts.reviewerDisagreement,0);});

test("surfaces conflicting labels from one annotator separately from inter-reviewer disagreement",()=>{
 const r=auditMultilingualGoldAnnotationDisagreements({annotations:[
  annotation("a","reviewer-a","agent"),annotation("b","reviewer-a","patient")
 ]});
 const unit=r.reviewUnits[0];
 assert.equal(unit.agreementState,"insufficient-independent-judgments");
 assert.equal(unit.hasWithinAnnotatorLabelConflict,true);
 assert.deepEqual(unit.conflictingAnnotatorReferences,["reviewer-a"]);
 assert.equal(unit.independentAnnotatorCount,1);
});
test("does not flag within-annotator conflict when each reviewer is internally consistent",()=>{
 const r=auditMultilingualGoldAnnotationDisagreements({annotations:[
  annotation("a","reviewer-a","agent"),annotation("b","reviewer-b","patient")
 ]});
 assert.equal(r.reviewUnits[0].hasWithinAnnotatorLabelConflict,false);
 assert.deepEqual(r.reviewUnits[0].conflictingAnnotatorReferences,[]);
});
