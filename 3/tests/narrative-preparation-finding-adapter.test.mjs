import test from "node:test";
import assert from "node:assert/strict";
import { adaptNarrativePreparationReportToEditorialFindings, adaptEditorialFindingsForGlobalCoherence } from "../dist/index.js";
const text="La llave apareció bajo la mesa. Años después, abrió la cámara secreta. El secreto quedó parcialmente explicado.";
const snapshot={projectId:"p",documentId:"d",revision:4,language:"es",sourceFormat:"txt",text};
function ev(excerpt){const start=text.indexOf(excerpt);assert.notEqual(start,-1);return{projectId:"p",documentId:"d",revision:4,start,end:start+excerpt.length,excerpt};}
function signal(reason,extra={}){return{reason,threadId:"secret-thread",beatIds:["setup-key","payoff-open"],evidence:[ev("La llave apareció bajo la mesa."),ev("Años después, abrió la cámara secreta.")],...extra};}
function convert(signals){return adaptNarrativePreparationReportToEditorialFindings({auditId:"preparation-audit",snapshot,report:{indexedBeats:2,indexedThreads:1,setupCount:1,payoffCount:1,excludedAmbiguousBeats:0,preparedPayoffCount:0,intentionalSurpriseCount:0,unknownPreparationCount:0,resolvedSetupCount:0,ongoingSetupCount:0,intentionallyOpenSetupCount:0,unknownSetupCount:0,signals,limitations:[]}});}
test("maps explicitly unprepared payoff to plot coherence review",()=>{const f=convert([signal("payoff-marked-without-preparation")]).findings[0];assert.equal(f.value.domain,"plot");assert.equal(f.value.category,"plot-coherence");assert.equal(f.value.severity,"major");});
test("maps payoff before linked setup as informational temporal signal",()=>{const f=convert([signal("payoff-precedes-linked-setup")]).findings[0];assert.equal(f.value.domain,"continuity");assert.equal(f.value.category,"temporal-continuity");assert.equal(f.value.severity,"info");});
test("maps setup awaiting payoff as informational open thread",()=>{const f=convert([signal("setup-awaiting-payoff")]).findings[0];assert.equal(f.value.category,"open-thread");assert.equal(f.value.severity,"info");});
test("maps partial payoff without claiming an unsatisfactory ending",()=>{const f=convert([signal("payoff-only-partially-resolves-setup")]).findings[0];assert.equal(f.value.category,"plot-coherence");assert.equal(f.value.severity,"minor");assert.match(f.value.impact,/resolución parcial/u);});
test("preserves thread, beat identifiers and every evidence fragment",()=>{const f=convert([signal("payoff-only-partially-resolves-setup")]).findings[0];assert.match(f.value.impact,/secret-thread/u);assert.match(f.value.impact,/payoff-open, setup-key/u);assert.equal(f.evidence.length,2);assert.equal(f.evidence[0].excerpt,"La llave apareció bajo la mesa.");});
test("converts all four supported signal types only as candidate and unreviewed",()=>{const reasons=["payoff-marked-without-preparation","payoff-precedes-linked-setup","setup-awaiting-payoff","payoff-only-partially-resolves-setup","payoff-linked-setup-outside-thread"];const r=convert(reasons.map(x=>signal(x)));assert.equal(r.findings.length,4);assert.ok(r.findings.every(x=>x.status==="candidate"&&x.value.reviewState==="unreviewed"));});
test("skips unknown signals, missing evidence and missing beat identifiers",()=>{const r=convert([signal("not-a-reason"),signal("setup-awaiting-payoff",{evidence:[]}),signal("payoff-precedes-linked-setup",{beatIds:[]})]);assert.equal(r.skippedSignalCount,3);assert.equal(r.findings.length,0);});
test("rejects evidence from a different snapshot revision",()=>{assert.throws(()=>convert([signal("payoff-precedes-linked-setup",{evidence:[{...ev("La llave apareció bajo la mesa."),revision:5}]})]));});
test("does not treat an intentionally-open setup as an abandonment signal",()=>{const r=convert([]);assert.equal(r.findings.length,0);assert.equal(r.convertedSignalCount,0);});
test("does not promote unreviewed candidates into global coherence",()=>{const findings=convert([signal("payoff-marked-without-preparation")]).findings;const result=adaptEditorialFindingsForGlobalCoherence(snapshot,findings.map(finding=>({auditId:"preparation-audit",finding,subjectIds:["secret-thread"]})));assert.equal(result.observations.length,0);assert.equal(result.skippedFindings[0].reason,"not-supported");});
test("returns deterministic immutable findings",()=>{const a=convert([signal("setup-awaiting-payoff")]),b=convert([signal("setup-awaiting-payoff")]);assert.deepEqual(a,b);assert.ok(Object.isFrozen(a.findings));assert.ok(Object.isFrozen(a.findings[0]));assert.ok(Object.isFrozen(a.findings[0].evidence));});


test("reports partial coverage when a source signal is omitted and preserves source limitations", () => {
  const result = adaptNarrativePreparationReportToEditorialFindings({ auditId: "coverage-audit", snapshot,
    report: { signals: [null], limitations: ["Límite declarado por la auditoría fuente"] } });
  assert.equal(result.status, "partial");
  assert.equal(result.skippedSignalCount, 1);
  assert.ok(result.limitations.includes("Límite declarado por la auditoría fuente"));
  assert.deepEqual(result.warnings, []);
  assert.ok(result.omissions.some(item => item.includes("omitió 1")));
});

test("rejects malformed source limitation metadata", () => {
  assert.throws(() => adaptNarrativePreparationReportToEditorialFindings({ auditId: "coverage-audit", snapshot,
    report: { signals: [], limitations: ["", 42] } }), /report.limitations/u);
});

test("marks coverage partial when the source excluded ambiguous material", () => {
  const result = adaptNarrativePreparationReportToEditorialFindings({ auditId: "coverage-audit", snapshot,
    report: { signals: [], limitations: [], excludedAmbiguousBeats: 1 } });
  assert.equal(result.status, "partial");
});


test("maps a cross-thread setup reference as informational continuity review", () => {
  const finding = convert([signal("payoff-linked-setup-outside-thread")]).findings[0];
  assert.equal(finding.value.domain, "continuity");
  assert.equal(finding.value.category, "temporal-continuity");
  assert.equal(finding.value.severity, "info");
  assert.match(finding.value.explanation, /otro hilo narrativo/u);
});
