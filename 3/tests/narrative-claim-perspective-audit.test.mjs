import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeClaimsByPerspective } from "../dist/index.js";

const snapshot={projectId:"perspective-project",documentId:"chapter-1",revision:1,language:"es",sourceFormat:"txt",text:"La lámpara estaba encendida. Ana dijo que estaba apagada."};
const evidence=(excerpt)=>{
 const start=snapshot.text.indexOf(excerpt);
 return {projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,start,end:start+excerpt.length,excerpt};
};
const anchor={eventId:"lamp-state",evidence:evidence("La lámpara estaba encendida.")};
const claim=(claimId,overrides={})=>({
 claimId,propositionId:"lamp-lit",eventId:"lamp-state",perspectiveId:"ana",
 timelineId:"present",sourceId:"narrator",polarity:"affirmed",status:"supported",
 evidence:evidence("La lámpara estaba encendida."),...overrides
});
const audit=(claims,eventAnchors=[anchor])=>auditNarrativeClaimsByPerspective({
 projectId:"perspective-project",snapshots:[snapshot],eventAnchors,claims
});

test("flags opposite supported claims only within the same declared perspective and timeline",()=>{
 const report=audit([claim("a"),claim("b",{claimId:"b",polarity:"negated"})]);
 assert.equal(report.groups[0].status,"same-context-polarity-conflict");
 assert.equal(report.counts.sameContextConflicts,1);
});

test("keeps perspective and timeline variations separate from factual contradiction",()=>{
 const perspective=audit([claim("a"),claim("b",{claimId:"b",perspectiveId:"narrator",polarity:"negated"})]);
 assert.equal(perspective.groups[0].status,"perspective-variation");
 const timeline=audit([claim("a"),claim("b",{claimId:"b",timelineId:"past",polarity:"negated"})]);
 assert.equal(timeline.groups[0].status,"timeline-variation");
 const source=audit([claim("a"),claim("b",{claimId:"b",sourceId:"ana"})]);
 assert.equal(source.groups[0].status,"source-variation");
});

test("preserves ambiguous and uncertain claims without forcing a verdict",()=>{
 const ambiguous=audit([claim("a"),claim("b",{claimId:"b",status:"ambiguous",polarity:"negated"})]);
 assert.equal(ambiguous.groups[0].status,"ambiguous-claims");
 const uncertain=audit([claim("a"),claim("b",{claimId:"b",polarity:"uncertain"})]);
 assert.equal(uncertain.groups[0].status,"insufficient-context");
});

test("requires event anchors and exact evidence for every claim",()=>{
 assert.throws(()=>audit([claim("a")],[]),/acontecimiento no anclado/u);
 assert.throws(()=>audit([claim("a",{evidence:{...evidence("La lámpara estaba encendida."),revision:8}})],[anchor]),/snapshot exacto/u);
});

test("detects a proposition incorrectly bound to multiple events",()=>{
 const other={eventId:"other-event",evidence:evidence("La lámpara estaba encendida.")};
 const report=audit([claim("a"),claim("b",{claimId:"b",eventId:"other-event"})],[anchor,other]);
 assert.equal(report.groups[0].status,"event-binding-mismatch");
});
