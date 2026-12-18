import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeCausalChronologyBridge } from "../dist/index.js";
const chronology={version:"0.1.0",projectId:"p",eventIndex:[{eventId:"a",documentId:"d1"},{eventId:"b",documentId:"d2"},{eventId:"c",documentId:"d3"}],edges:[
{relationId:"t1",fromEventId:"a",toEventId:"b",fromDocumentId:"d1",toDocumentId:"d2",relation:"before",status:"candidate"},
{relationId:"t2",fromEventId:"c",toEventId:"b",fromDocumentId:"d3",toDocumentId:"d2",relation:"before",status:"ambiguous"}]};
const evidence=(documentId)=>({projectId:"p",documentId,revision:1,start:0,end:1,excerpt:"x"});
const causal={version:"0.1.0",projectId:"p",links:[
{linkId:"compatible",causeEventId:"a",effectEventId:"b",relation:"causes",status:"supported",causeEventEvidence:evidence("d1"),effectEventEvidence:evidence("d2")},
{linkId:"conflict",causeEventId:"b",effectEventId:"c",relation:"causes",status:"ambiguous",causeEventEvidence:evidence("d2"),effectEventEvidence:evidence("d3")},
{linkId:"correlation",causeEventId:"a",effectEventId:"c",relation:"correlates-with",status:"supported",causeEventEvidence:evidence("d1"),effectEventEvidence:evidence("d3")}]};
test("cross-checks direct temporal direction and preserves annotation status",()=>{const r=buildNarrativeCausalChronologyBridge({chronology,causalLinks:causal});assert.equal(r.counts.temporallyCompatible,1);assert.equal(r.counts.temporalConflicts,1);assert.equal(r.counts.correlations,1);assert.deepEqual(r.links[0].temporalStatuses,["candidate"]);});
test("rejects project and dangling-event mismatches",()=>{assert.throws(()=>buildNarrativeCausalChronologyBridge({chronology,causalLinks:{...causal,projectId:"q"}}),/proyectos distintos/u);assert.throws(()=>buildNarrativeCausalChronologyBridge({chronology,causalLinks:{...causal,links:[{...causal.links[0],causeEventId:"missing"}]}}),/evento ausente/u);});
test("rejects temporal endpoint document mismatch",()=>{assert.throws(()=>buildNarrativeCausalChronologyBridge({chronology:{...chronology,edges:[{...chronology.edges[0],fromDocumentId:"wrong"}]},causalLinks:causal}),/inconsistentes/u);});

test("orders cross-document causal links independently of host locale",()=>{
 const links=["ä","a","Z"].map(linkId=>({...causal.links[0],linkId}));
 const r=buildNarrativeCausalChronologyBridge({chronology,causalLinks:{...causal,links}});
 assert.deepEqual(r.links.map(link=>link.linkId),["Z","a","ä"]);
});

test("detects transitive temporal compatibility and conflict without promoting annotation status",()=>{
 const transitiveChronology={...chronology,edges:[
  {relationId:"path-1",fromEventId:"a",toEventId:"b",fromDocumentId:"d1",toDocumentId:"d2",relation:"before",status:"candidate"},
  {relationId:"path-2",fromEventId:"b",toEventId:"c",fromDocumentId:"d2",toDocumentId:"d3",relation:"before",status:"ambiguous"}
 ]};
 const transitiveCausal={...causal,links:[
  {linkId:"transitive-compatible",causeEventId:"a",effectEventId:"c",relation:"causes",status:"supported",causeEventEvidence:evidence("d1"),effectEventEvidence:evidence("d3")},
  {linkId:"transitive-conflict",causeEventId:"c",effectEventId:"a",relation:"causes",status:"ambiguous",causeEventEvidence:evidence("d3"),effectEventEvidence:evidence("d1")}
 ]};
 const r=buildNarrativeCausalChronologyBridge({chronology:transitiveChronology,causalLinks:transitiveCausal});
 const compatible=r.links.find(x=>x.linkId==="transitive-compatible");
 const conflict=r.links.find(x=>x.linkId==="transitive-conflict");
 assert.equal(compatible.temporalDirection,"cause-before-effect");
 assert.equal(compatible.temporalPathScope,"transitive");
 assert.equal(compatible.assessment,"temporally-compatible-annotation");
 assert.deepEqual(compatible.temporalStatuses,["candidate","ambiguous"]);
 assert.equal(conflict.temporalDirection,"effect-before-cause");
 assert.equal(conflict.temporalPathScope,"transitive");
 assert.equal(conflict.assessment,"temporal-conflict-review");
 assert.deepEqual(conflict.temporalStatuses,["candidate","ambiguous"]);
});
