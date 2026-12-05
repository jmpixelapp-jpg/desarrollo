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
