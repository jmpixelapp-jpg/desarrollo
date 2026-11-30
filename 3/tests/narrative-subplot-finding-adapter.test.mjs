import test from "node:test";
import assert from "node:assert/strict";
import { adaptNarrativeSubplotReportToEditorialFindings, adaptEditorialFindingsForGlobalCoherence } from "../dist/index.js";
const text="La carta anunció el misterio. La investigación se detuvo. El misterio volvió a abrirse. La verdad salió a la luz. Una nueva pista apareció.";
const snapshot={projectId:"p",documentId:"d",revision:5,language:"es",sourceFormat:"txt",text};
function ev(excerpt){const start=text.indexOf(excerpt);assert.notEqual(start,-1);return{projectId:"p",documentId:"d",revision:5,start,end:start+excerpt.length,excerpt};}
function signal(reason,extra={}){return{reason,threadId:"mystery-arc",timelineId:"main",threadKind:"mystery",eventIds:["event-a","event-b"],evidence:[ev("La carta anunció el misterio."),ev("El misterio volvió a abrirse.")],...extra};}
function convert(signals){return adaptNarrativeSubplotReportToEditorialFindings({auditId:"subplot-audit",snapshot,report:{indexedEvents:4,indexedThreads:1,excludedAmbiguousEvents:0,summaries:[],signals,limitations:[]}});}
test("maps a thread paused at the end of a complete document as informational open thread",()=>{const f=convert([signal("thread-paused-at-document-end")]).findings[0];assert.equal(f.value.category,"open-thread");assert.equal(f.value.severity,"info");assert.equal(f.status,"candidate");});
test("maps explicit abandonment as information for human review, not a confirmed defect",()=>{const f=convert([signal("thread-explicitly-abandoned")]).findings[0];assert.equal(f.value.category,"open-thread");assert.equal(f.value.severity,"info");assert.equal(f.value.reviewState,"unreviewed");});
test("maps resumption after resolution to plot coherence review",()=>{const f=convert([signal("thread-resumed-after-resolution")]).findings[0];assert.equal(f.value.domain,"continuity");assert.equal(f.value.category,"plot-coherence");});
test("maps reopening after abandonment to plot coherence review",()=>{const f=convert([signal("thread-reopened-after-abandonment")]).findings[0];assert.equal(f.value.category,"plot-coherence");assert.equal(f.value.severity,"moderate");});
test("preserves thread identity, timeline, kind, event identifiers and all evidence",()=>{const f=convert([signal("thread-reopened-after-abandonment")]).findings[0];assert.match(f.value.impact,/mystery-arc/u);assert.match(f.value.impact,/main/u);assert.match(f.value.impact,/mystery/u);assert.match(f.value.impact,/event-a, event-b/u);assert.equal(f.evidence.length,2);});
test("converts all four signal reasons only as candidate and unreviewed",()=>{const reasons=["thread-paused-at-document-end","thread-explicitly-abandoned","thread-resumed-after-resolution","thread-reopened-after-abandonment"];const r=convert(reasons.map(x=>signal(x)));assert.equal(r.findings.length,4);assert.ok(r.findings.every(x=>x.status==="candidate"&&x.value.reviewState==="unreviewed"));});
test("skips unsupported signals, missing evidence and missing event identifiers",()=>{const r=convert([signal("unknown"),signal("thread-explicitly-abandoned",{evidence:[]}),signal("thread-resumed-after-resolution",{eventIds:[]})]);assert.equal(r.skippedSignalCount,3);assert.equal(r.findings.length,0);});
test("rejects evidence from another snapshot revision",()=>{assert.throws(()=>convert([signal("thread-paused-at-document-end",{evidence:[{...ev("La carta anunció el misterio."),revision:6}]})]));});
test("does not manufacture warnings for intentionally-open or unknown states",()=>{const r=convert([]);assert.equal(r.findings.length,0);assert.equal(r.convertedSignalCount,0);});
test("does not promote unreviewed candidates into global coherence",()=>{const findings=convert([signal("thread-explicitly-abandoned")]).findings;const result=adaptEditorialFindingsForGlobalCoherence(snapshot,findings.map(finding=>({auditId:"subplot-audit",finding,subjectIds:["mystery-arc"]})));assert.equal(result.observations.length,0);assert.equal(result.skippedFindings[0].reason,"not-supported");});
test("returns deterministic immutable results",()=>{const a=convert([signal("thread-paused-at-document-end")]),b=convert([signal("thread-paused-at-document-end")]);assert.deepEqual(a,b);assert.ok(Object.isFrozen(a.findings));assert.ok(Object.isFrozen(a.findings[0]));assert.ok(Object.isFrozen(a.findings[0].evidence));});


test("reports partial coverage when a source signal is omitted and preserves source limitations", () => {
  const result = adaptNarrativeSubplotReportToEditorialFindings({ auditId: "coverage-audit", snapshot,
    report: { signals: [null], limitations: ["Límite declarado por la auditoría fuente"] } });
  assert.equal(result.status, "partial");
  assert.equal(result.skippedSignalCount, 1);
  assert.ok(result.limitations.includes("Límite declarado por la auditoría fuente"));
  assert.deepEqual(result.warnings, []);
  assert.ok(result.omissions.some(item => item.includes("omitió 1")));
});

test("rejects malformed source limitation metadata", () => {
  assert.throws(() => adaptNarrativeSubplotReportToEditorialFindings({ auditId: "coverage-audit", snapshot,
    report: { signals: [], limitations: ["", 42] } }), /report.limitations/u);
});

test("marks coverage partial when the source excluded ambiguous material", () => {
  const result = adaptNarrativeSubplotReportToEditorialFindings({ auditId: "coverage-audit", snapshot,
    report: { signals: [], limitations: [], excludedAmbiguousEvents: 1 } });
  assert.equal(result.status, "partial");
});
