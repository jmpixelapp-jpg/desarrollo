import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeEventChains } from "../dist/index.js";
const synthetic_test={fixtureOrigin:"synthetic_test"};
const evidence=(doc,excerpt="evento")=>({projectId:"p",documentId:doc,revision:1,start:0,end:excerpt.length,excerpt});
const node=(id,doc)=>({eventId:id,evidence:evidence(doc),cooccurringEntityIds:[],incomingTemporalRelationIds:[],outgoingTemporalRelationIds:[],incomingCausalLinkIds:[],outgoingCausalLinkIds:[],impactIds:[],reviewStatus:"requires-human-review"});
const storyline={...synthetic_test,version:"0.1.0",projectId:"p",events:[node("a","doc-1"),node("b","doc-2"),node("c","doc-3")],temporalEdges:[
 {relationId:"t1",fromEventId:"a",toEventId:"b",relation:"after",status:"candidate",referenceEventCandidateIds:["a"],evidence:evidence("doc-2","después")},
 {relationId:"t2",fromEventId:"b",toEventId:"c",relation:"before",status:"ambiguous",referenceEventCandidateIds:["b"],evidence:evidence("doc-3","antes")},
 {relationId:"t3",fromEventId:"a",toEventId:"c",relation:"simultaneous",status:"candidate",referenceEventCandidateIds:["a"],evidence:evidence("doc-3","mientras")}
],causalEdges:[
 {linkId:"c1",causeEventId:"a",effectEventId:"b",relation:"causes",status:"supported",evidence:evidence("doc-1","causa")},
 {linkId:"c2",causeEventId:"b",effectEventId:"c",relation:"contributes-to",status:"ambiguous",evidence:evidence("doc-2","efecto")},
 {linkId:"c3",causeEventId:"a",effectEventId:"c",relation:"correlates-with",status:"supported",evidence:evidence("doc-1","correlación")}
]};
const run=(s=storyline)=>auditNarrativeEventChains({storyline:s});
test("orients after as reference-to-current",()=>{assert.deepEqual(run().temporalEdges[0].fromEventId,"a");assert.equal(run().temporalEdges[0].toEventId,"b");});
test("orients before as current-to-reference",()=>{const e=run().temporalEdges.find(x=>x.edgeId==="t2");assert.equal(e.fromEventId,"c");assert.equal(e.toEventId,"b");});
test("does not turn simultaneous into a directed edge",()=>{assert.equal(run().temporalEdges.some(x=>x.edgeId==="t3"),false);});
test("retains ambiguous temporal status",()=>{assert.equal(run().temporalEdges.find(x=>x.edgeId==="t2").status,"ambiguous");assert.equal(run().counts.ambiguousTemporalEdges,1);});
test("keeps correlation separate from causal edges",()=>{const r=run();assert.equal(r.causalEdges.some(x=>x.edgeId==="c3"),false);assert.equal(r.correlationEdges.length,1);});
test("records cross-document transitions from endpoint documents",()=>{const r=run();assert.equal(r.counts.crossDocumentTemporalEdges,2);assert.equal(r.counts.crossDocumentCausalEdges,2);});
test("reports branching without inventing paths",()=>{const r=run();assert.equal(r.nodes.find(x=>x.eventId==="b").temporalBranching,"converging");assert.equal(r.nodes.find(x=>x.eventId==="b").causalBranching,"single-path");});
test("rejects missing edge endpoints",()=>{const bad={...storyline,causalEdges:[{...storyline.causalEdges[0],effectEventId:"missing"}]};assert.throws(()=>run(bad),/Arista causal inválida/u);});


test("reports temporal directed cycles without treating them as confirmed chronology",()=>{
 const cyclic={...storyline,temporalEdges:[
  {relationId:"t-a-b",fromEventId:"a",toEventId:"b",relation:"after",status:"candidate",referenceEventCandidateIds:["a"],evidence:evidence("doc-2","después")},
  {relationId:"t-b-a",fromEventId:"b",toEventId:"a",relation:"after",status:"ambiguous",referenceEventCandidateIds:["b"],evidence:evidence("doc-1","antes")}
 ]};
 const report=run(cyclic);
 assert.equal(report.counts.temporalCycleComponents,1);
 assert.equal(report.counts.eventsInTemporalCycles,2);
 assert.deepEqual(report.temporalCycleComponents[0].eventIds,["a","b"]);
 assert.equal(report.temporalCycleComponents[0].status,"structural-cycle-review-only");
});
test("reports causal feedback cycles separately from temporal cycles",()=>{
 const cyclic={...storyline,causalEdges:[
  {linkId:"c-a-b",causeEventId:"a",effectEventId:"b",relation:"causes",status:"supported",evidence:evidence("doc-1","causa")},
  {linkId:"c-b-a",causeEventId:"b",effectEventId:"a",relation:"contributes-to",status:"ambiguous",evidence:evidence("doc-2","efecto")},
  {linkId:"c-a-c",causeEventId:"a",effectEventId:"c",relation:"correlates-with",status:"supported",evidence:evidence("doc-1","correlación")}
 ]};
 const report=run(cyclic);
 assert.equal(report.counts.causalCycleComponents,1);
 assert.equal(report.counts.eventsInCausalCycles,2);
 assert.equal(report.causalCycleComponents[0].edgeIds.length,2);
 assert.equal(report.temporalCycleComponents.length,0);
 assert.equal(report.causalCycleComponents[0].edgeIds.includes("c-a-c"),false);
});
test("reports self-loop annotations as review-only cycle components",()=>{
 const cyclic={...storyline,temporalEdges:[
  {relationId:"t-self",fromEventId:"a",toEventId:"a",relation:"after",status:"candidate",referenceEventCandidateIds:["a"],evidence:evidence("doc-1","después")}
 ]};
 const report=run(cyclic);
 assert.deepEqual(report.temporalCycleComponents[0].eventIds,["a"]);
 assert.deepEqual(report.temporalCycleComponents[0].edgeIds,["t-self"]);
});

test("rejects temporal edge evidence from a document outside both event endpoints",()=>{
 const bad={...storyline,temporalEdges:[
  {relationId:"orphan-time",fromEventId:"a",toEventId:"b",relation:"after",status:"candidate",referenceEventCandidateIds:["a"],evidence:evidence("unrelated-doc","después")}
 ]};
 assert.throws(()=>run(bad),/Arista temporal inválida/u);
});
test("rejects causal edge evidence whose revision matches neither endpoint",()=>{
 const bad={...storyline,causalEdges:[
  {linkId:"stale-cause",causeEventId:"a",effectEventId:"b",relation:"causes",status:"supported",evidence:{...evidence("doc-1","causa"),revision:7}}
 ]};
 assert.throws(()=>run(bad),/Arista causal inválida/u);
});

test("rejects non-canonical event, temporal relation and causal link identifiers",()=>{
 const paddedEvent={...storyline,events:[{...storyline.events[0],eventId:" a "}]};
 assert.throws(()=>run(paddedEvent),/Nodo de acontecimiento inválido/u);
 const paddedTemporal={...storyline,temporalEdges:[
  {...storyline.temporalEdges[0],relationId:" t1 "}
 ]};
 assert.throws(()=>run(paddedTemporal),/Arista temporal inválida/u);
 const paddedCausal={...storyline,causalEdges:[
  {...storyline.causalEdges[0],linkId:" c1 "}
 ]};
 assert.throws(()=>run(paddedCausal),/Arista causal inválida/u);
});

test("audits a long acyclic event chain iteratively without inventing cycles",()=>{
 const size=2500;
 const events=Array.from({length:size},(_,i)=>node("event-"+i,"doc-"+i));
 const temporalEdges=Array.from({length:size-1},(_,i)=>({
  relationId:"time-"+i,fromEventId:"event-"+i,toEventId:"event-"+(i+1),
  relation:"after",status:"candidate",referenceEventCandidateIds:["event-"+i],
  evidence:evidence("doc-"+i,"después")
 }));
 const report=run({...storyline,events,temporalEdges,causalEdges:[]});
 assert.equal(report.nodes.length,size);
 assert.equal(report.temporalEdges.length,size-1);
 assert.equal(report.counts.temporalCycleComponents,0);
 assert.equal(report.counts.eventsInTemporalCycles,0);
 assert.equal(report.nodes.find(item=>item.eventId==="event-0").temporalBranching,"single-path");
});


test("indexes temporal and causal adjacency across a long event chain",()=>{
 const size=1800;
 const events=Array.from({length:size},(_,i)=>node("event-"+i,"doc-"+Math.floor(i/30)));
 const temporalEdges=Array.from({length:size-1},(_,i)=>({
  relationId:"time-"+i,fromEventId:"event-"+i,toEventId:"event-"+(i+1),
  relation:"after",status:"candidate",referenceEventCandidateIds:["event-"+i],
  evidence:evidence("doc-"+Math.floor((i+1)/30),"después")
 }));
 const causalEdges=Array.from({length:size-1},(_,i)=>({
  linkId:"cause-"+i,causeEventId:"event-"+i,effectEventId:"event-"+(i+1),
  relation:"causes",status:"supported",
  evidence:evidence("doc-"+Math.floor(i/30),"porque")
 }));
 const report=run({...storyline,events,temporalEdges,causalEdges});
 assert.equal(report.nodes.length,size);
 assert.equal(report.temporalEdges.length,size-1);
 assert.equal(report.causalEdges.length,size-1);
 const middle=report.nodes.find(x=>x.eventId==="event-900");
 assert.equal(middle.incomingTemporalEdgeIds.length,1);
 assert.equal(middle.outgoingTemporalEdgeIds.length,1);
 assert.equal(middle.incomingCausalEdgeIds.length,1);
 assert.equal(middle.outgoingCausalEdgeIds.length,1);
});

test("rejects temporal relation evidence from an obsolete endpoint revision",()=>{
 const stale={...storyline,temporalEdges:[{
  ...storyline.temporalEdges[0],
  evidence:{...storyline.temporalEdges[0].evidence,revision:2}
 }]};
 assert.throws(()=>run(stale),/Arista temporal inválida/u);
});

test("rejects event evidence excerpts that split a Unicode surrogate pair",()=>{
 for(const excerpt of ["\\uDE00","\\uD83D"]) {
  const bad={...storyline,events:[{...storyline.events[0],evidence:{...evidence("doc-1",excerpt)}}],temporalEdges:[],causalEdges:[]};
  assert.throws(()=>run(bad),/Nodo de acontecimiento inválido/u);
 }
});
test("rejects non-canonical and duplicate co-occurring entity identifiers",()=>{
 for(const cooccurringEntityIds of [["entity"," entity"],["entity","entity"],[""]]) {
  const bad={...storyline,events:[{...storyline.events[0],cooccurringEntityIds}],temporalEdges:[],causalEdges:[]};
  assert.throws(()=>run(bad),/Nodo de acontecimiento inválido/u);
 }
});
test("rejects document identifiers with surrounding whitespace in event evidence",()=>{
 const bad={...storyline,events:[{...storyline.events[0],evidence:{...evidence("doc-1"),documentId:" doc-1 "}}],temporalEdges:[],causalEdges:[]};
 assert.throws(()=>run(bad),/Nodo de acontecimiento inválido/u);
});
