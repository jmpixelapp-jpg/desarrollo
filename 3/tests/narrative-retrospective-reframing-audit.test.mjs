import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeRetrospectiveReframing } from "../dist/index.js";

const snapshots=[
 {projectId:"reframing-project",documentId:"chapter-1",revision:1,language:"es",sourceFormat:"txt",text:"La puerta estaba abierta."},
 {projectId:"reframing-project",documentId:"chapter-4",revision:2,language:"es",sourceFormat:"txt",text:"Más tarde, Ana descubrió que la puerta había sido abierta desde fuera."}
];
const evidence=(snapshot,excerpt)=>{
 const start=snapshot.text.indexOf(excerpt);
 return {projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,start,end:start+excerpt.length,excerpt};
};
const anchor={eventId:"door-opened",evidence:evidence(snapshots[0],"La puerta estaba abierta.")};
const initial={interpretationId:"initial-reading",targetEventId:"door-opened",priorInterpretationId:"older-reading",relationKind:"reframes",chronologyOrder:10,status:"supported",evidence:evidence(snapshots[0],"La puerta estaba abierta.")};
const later={interpretationId:"later-discovery",targetEventId:"door-opened",priorInterpretationId:"initial-reading",relationKind:"reframes",chronologyOrder:40,status:"supported",evidence:evidence(snapshots[1],"Ana descubrió que la puerta había sido abierta desde fuera.")};

test("links a later reinterpretation to the same earlier event",()=>{
 const report=auditNarrativeRetrospectiveReframing({projectId:"reframing-project",snapshots,eventAnchors:[anchor],revisions:[initial,later]});
 assert.equal(report.counts.revisions,2);
 assert.equal(report.counts.linkedRevisions,1);
 assert.equal(report.findings.find(x=>x.interpretationId==="later-discovery").status,"linked-revision");
 assert.equal(report.findings.find(x=>x.interpretationId==="later-discovery").targetEventEvidence.documentId,"chapter-1");
});

test("keeps contradictions for human review and preserves ambiguity",()=>{
 const contradiction=auditNarrativeRetrospectiveReframing({projectId:"reframing-project",snapshots,eventAnchors:[anchor],revisions:[initial,{...later,relationKind:"contradicts"}]});
 assert.equal(contradiction.findings.find(x=>x.interpretationId==="later-discovery").status,"contradiction-requires-review");
 const ambiguous=auditNarrativeRetrospectiveReframing({projectId:"reframing-project",snapshots,eventAnchors:[anchor],revisions:[initial,{...later,status:"ambiguous"}]});
 assert.equal(ambiguous.findings.find(x=>x.interpretationId==="later-discovery").status,"ambiguous-revision");
});

test("detects missing links, wrong target and invalid declared order",()=>{
 const missing=auditNarrativeRetrospectiveReframing({projectId:"reframing-project",snapshots,eventAnchors:[],revisions:[later]});
 assert.equal(missing.findings[0].status,"target-event-not-found");
 const otherAnchor={eventId:"other-event",evidence:evidence(snapshots[0],"La puerta estaba abierta.")};
 const wrong=auditNarrativeRetrospectiveReframing({projectId:"reframing-project",snapshots,eventAnchors:[anchor,otherAnchor],revisions:[initial,{...later,priorInterpretationId:"initial-reading",targetEventId:"other-event"}]});
 assert.equal(wrong.findings.find(x=>x.interpretationId==="later-discovery").status,"target-event-mismatch");
 const missingPrior=auditNarrativeRetrospectiveReframing({projectId:"reframing-project",snapshots,eventAnchors:[anchor],revisions:[later]});
 assert.equal(missingPrior.findings[0].status,"prior-interpretation-not-found");
 const order=auditNarrativeRetrospectiveReframing({projectId:"reframing-project",snapshots,eventAnchors:[anchor],revisions:[initial,{...later,chronologyOrder:5}]});
 assert.equal(order.findings.find(x=>x.interpretationId==="later-discovery").status,"revision-order-invalid");
});

test("rejects evidence from a different snapshot revision",()=>{
 assert.throws(()=>auditNarrativeRetrospectiveReframing({projectId:"reframing-project",snapshots,eventAnchors:[anchor],revisions:[{...later,evidence:{...later.evidence,revision:99}}]}),/snapshot exacto/u);
});
