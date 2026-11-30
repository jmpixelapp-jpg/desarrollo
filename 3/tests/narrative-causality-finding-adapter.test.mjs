import test from "node:test";
import assert from "node:assert/strict";
import { adaptNarrativeCausalityReportToEditorialFindings, adaptEditorialFindingsForGlobalCoherence } from "../dist/index.js";
const text="La tormenta destruyó el puente. El pueblo quedó aislado. La médica llegó por el camino viejo.";
const snapshot={projectId:"p",documentId:"d",revision:3,language:"es",sourceFormat:"txt",text};
function evidence(excerpt){const start=text.indexOf(excerpt);assert.notEqual(start,-1);return{projectId:"p",documentId:"d",revision:3,start,end:start+excerpt.length,excerpt};}
function signal(reason,extra={}){return{reason,eventIds:["storm","isolation"],linkId:"link-1",relation:"causes",evidence:[evidence("La tormenta destruyó el puente."),evidence("El pueblo quedó aislado.")],...extra};}
function report(signals){return{indexedEvents:2,indexedLinks:1,excludedAmbiguousEvents:0,excludedAmbiguousLinks:0,causalLinkCount:1,correlationLinkCount:0,independentEventCount:0,unknownAssessmentCount:0,signals,limitations:["Anotaciones de origen."]};}
function convert(signals){return adaptNarrativeCausalityReportToEditorialFindings({auditId:"causality-audit",snapshot,report:report(signals)});}
test("converts a causal event without an identified cause into a candidate",()=>{const f=convert([signal("effect-marked-without-identified-cause",{eventIds:["isolation"],linkId:undefined,relation:undefined,evidence:[evidence("El pueblo quedó aislado.")]})]).findings[0];assert.equal(f.status,"candidate");assert.equal(f.value.reviewState,"unreviewed");assert.equal(f.value.category,"causality");});
test("maps a causal link pointing forward in time to temporal continuity",()=>{const f=convert([signal("causal-link-points-forward-in-time")]).findings[0];assert.equal(f.value.domain,"continuity");assert.equal(f.value.category,"temporal-continuity");assert.equal(f.value.severity,"major");});
test("maps unknown or unsupported causal relations without claiming a confirmed defect",()=>{const f=convert([signal("causal-link-unverified-or-unknown",{relation:"unknown"})]).findings[0];assert.equal(f.status,"candidate");assert.equal(f.value.category,"causality");assert.match(f.value.impact,/unknown/u);});
test("preserves event identifiers, link identity, relation and all evidence fragments",()=>{const f=convert([signal("causal-link-points-forward-in-time")]).findings[0];assert.match(f.value.impact,/isolation, storm/u);assert.match(f.value.impact,/link-1/u);assert.match(f.value.impact,/causes/u);assert.equal(f.evidence.length,2);assert.equal(f.evidence[0].excerpt,"La tormenta destruyó el puente.");});
test("maps all supported signal reasons to controlled categories",()=>{const reasons=["effect-marked-without-identified-cause","causal-link-points-forward-in-time","causal-link-unverified-or-unknown"];const r=convert(reasons.map(x=>signal(x)));assert.equal(r.findings.length,3);assert.deepEqual(r.findings.map(x=>x.value.category),["causality","temporal-continuity","causality"]);assert.ok(r.findings.every(x=>x.status==="candidate"));});
test("skips unsupported reasons and signals without evidence",()=>{const r=convert([signal("unknown-reason"),signal("causal-link-unverified-or-unknown",{evidence:[]})]);assert.equal(r.findings.length,0);assert.equal(r.skippedSignalCount,2);});
test("rejects evidence from a different document revision",()=>{assert.throws(()=>convert([signal("causal-link-points-forward-in-time",{evidence:[{...evidence("La tormenta destruyó el puente."),revision:4}]})]),/no coincide/u);});
test("does not promote candidates into global coherence observations",()=>{const r=convert([signal("causal-link-points-forward-in-time")]);const global=adaptEditorialFindingsForGlobalCoherence(snapshot,r.findings.map(finding=>({auditId:"causality-audit",finding,subjectIds:["storm","isolation"]})));assert.equal(global.observations.length,0);assert.equal(global.skippedFindings[0].reason,"not-supported");});
test("returns deterministic immutable results",()=>{const a=convert([signal("causal-link-unverified-or-unknown")]),b=convert([signal("causal-link-unverified-or-unknown")]);assert.deepEqual(a,b);assert.ok(Object.isFrozen(a.findings));assert.ok(Object.isFrozen(a.findings[0]));assert.ok(Object.isFrozen(a.findings[0].evidence));});


test("reports partial coverage when a source signal is omitted and preserves source limitations", () => {
  const result = adaptNarrativeCausalityReportToEditorialFindings({ auditId: "coverage-audit", snapshot,
    report: { signals: [null], limitations: ["Límite declarado por la auditoría fuente"] } });
  assert.equal(result.status, "partial");
  assert.equal(result.skippedSignalCount, 1);
  assert.ok(result.limitations.includes("Límite declarado por la auditoría fuente"));
  assert.deepEqual(result.warnings, []);
  assert.ok(result.omissions.some(item => item.includes("omitió 1")));
});

test("rejects malformed source limitation metadata", () => {
  assert.throws(() => adaptNarrativeCausalityReportToEditorialFindings({ auditId: "coverage-audit", snapshot,
    report: { signals: [], limitations: ["", 42] } }), /report.limitations/u);
});

test("marks coverage partial when the source excluded ambiguous material", () => {
  const result = adaptNarrativeCausalityReportToEditorialFindings({ auditId: "coverage-audit", snapshot,
    report: { signals: [], limitations: [], excludedAmbiguousEvents: 1 } });
  assert.equal(result.status, "partial");
});
