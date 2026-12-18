import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeWorkChronologySynthesis } from "../dist/index.js";

const ev = (documentId, eventId) => ({ eventId, evidence: { projectId: "p", documentId, revision: 1, start: 0, end: 1, excerpt: "x" } });
const work = { version: "0.1.0", projectId: "p", documents: [{documentId:"c1",revision:1},{documentId:"c2",revision:1}], events: [ev("c1","e1"),ev("c1","e2"),ev("c2","e3")], temporalEdges: [{relationId:"local-1",fromEventId:"e1",toEventId:"e2",relation:"before",status:"candidate",evidence:{projectId:"p",documentId:"c1",revision:1,start:0,end:1,excerpt:"x"}}] };
const cross = (relations) => ({ version:"0.1.0", projectId:"p", relations });
const edge = (relationId, fromEventId, toEventId, relation="before", fromDocumentId="c1", toDocumentId="c2") => ({ relationId,fromEventId,toEventId,relation,status:"candidate",fromDocumentId,toDocumentId,normalizedBeforeEdge: relation==="before"||relation==="after",evidence:{projectId:"p",documentId:fromDocumentId,revision:1,start:0,end:1,excerpt:"x"} });

test("combines within-chapter and cross-chapter temporal edges", () => {
 const report=buildNarrativeWorkChronologySynthesis({work,crossDocument:cross([edge("cross-1","e2","e3")])});
 assert.equal(report.counts.withinDocumentEdges,1); assert.equal(report.counts.crossDocumentEdges,1); assert.equal(report.counts.events,3);
 assert.deepEqual(report.eventIndex.find(x=>x.eventId==="e2").outgoingRelationIds,["cross-1"]);
});
test("detects a precedence cycle spanning multiple chapters", () => {
 const report=buildNarrativeWorkChronologySynthesis({work,crossDocument:cross([edge("cross-1","e2","e3"),edge("cross-2","e3","e1","before","c2","c1")])});
 assert.equal(report.counts.precedenceCycles,1); assert.ok(report.counts.eventsInCycles>=2);
});
test("does not treat interval relations as strict precedence", () => {
 const report=buildNarrativeWorkChronologySynthesis({work,crossDocument:cross([edge("overlap","e2","e3","overlaps")])});
 assert.equal(report.counts.precedenceCycles,0);
});
test("rejects project mismatch, absent events and mismatched document endpoints", () => {
 assert.throws(()=>buildNarrativeWorkChronologySynthesis({work,crossDocument:{...cross([]),projectId:"other"}}),/mismo proyecto/u);
 assert.throws(()=>buildNarrativeWorkChronologySynthesis({work,crossDocument:cross([edge("bad","e2","missing")])}),/evento ausente/u);
 assert.throws(()=>buildNarrativeWorkChronologySynthesis({work,crossDocument:cross([edge("bad","e2","e3","before","c1","c1")])}),/mismo documento/u);
});
test("returns immutable deterministic indexes and preserves ambiguity", () => {
 const report=buildNarrativeWorkChronologySynthesis({work,crossDocument:cross([{...edge("amb","e2","e3"),status:"ambiguous"}])});
 assert.equal(report.counts.ambiguousEdges,1); assert.ok(Object.isFrozen(report)); assert.ok(Object.isFrozen(report.edges)); assert.ok(Object.isFrozen(report.eventIndex));
});
test("orders chronology relations and event indexes by Unicode ordinal IDs",()=>{
 const docs=["ä","a","Z"].map(documentId=>({documentId,revision:1}));
 const events=docs.flatMap(d=>[ev(d.documentId,"event-"+d.documentId)]);
 const temporalEdges=docs.map(d=>({relationId:d.documentId,fromEventId:"event-"+d.documentId,toEventId:"event-"+d.documentId,relation:"contains",status:"candidate",evidence:{projectId:"p",documentId:d.documentId,revision:1,start:0,end:1,excerpt:"x"}}));
 const report=buildNarrativeWorkChronologySynthesis({work:{version:"0.1.0",projectId:"p",documents:docs,events,temporalEdges},crossDocument:cross([])});
 assert.deepEqual(report.edges.map(x=>x.relationId),["Z","a","ä"]);
 assert.deepEqual(report.eventIndex.map(x=>x.documentId),["Z","a","ä"]);
});

test("rejects malformed temporal relation IDs, labels and statuses at the synthesis boundary",()=>{
 assert.throws(()=>buildNarrativeWorkChronologySynthesis({work:{...work,temporalEdges:[{...work.temporalEdges[0],relationId:" "}]},crossDocument:cross([])}),/relationId/u);
 assert.throws(()=>buildNarrativeWorkChronologySynthesis({work:{...work,temporalEdges:[{...work.temporalEdges[0],relation:"invented"}]},crossDocument:cross([])}),/contrato admitido/u);
 assert.throws(()=>buildNarrativeWorkChronologySynthesis({work:{...work,temporalEdges:[{...work.temporalEdges[0],status:"confirmed"}]},crossDocument:cross([])}),/contrato admitido/u);
});
test("rejects temporal evidence with invalid offsets or excerpt length before publishing chronology",()=>{
 assert.throws(()=>buildNarrativeWorkChronologySynthesis({work:{...work,temporalEdges:[{...work.temporalEdges[0],evidence:{...work.temporalEdges[0].evidence,start:2,end:1}}]},crossDocument:cross([])}),/intervalo documental válido/u);
 assert.throws(()=>buildNarrativeWorkChronologySynthesis({work:{...work,temporalEdges:[{...work.temporalEdges[0],evidence:{...work.temporalEdges[0].evidence,excerpt:"wrong"}}]},crossDocument:cross([])}),/intervalo documental válido/u);
});
