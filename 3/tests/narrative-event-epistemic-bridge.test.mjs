import test from "node:test";
import assert from "node:assert/strict";
import {integrateNarrativeEventEpistemicBridge} from "../dist/index.js";
const synthetic_test={fixtureOrigin:"synthetic_test"};
const evidence=(doc,start=0,excerpt="texto")=>({projectId:"p",documentId:doc,revision:1,start,end:start+excerpt.length,excerpt});
const ev=(id,doc,start=0)=>({eventId:id,evidence:evidence(doc,start),incomingTemporalEdgeIds:[],outgoingTemporalEdgeIds:[],incomingCausalEdgeIds:[],outgoingCausalEdgeIds:[]});
const entry=(id,g,doc,start=0,status="supported")=>({entryId:id,domain:"knowledge",continuityGroupId:g,sourceCharacterId:g,scopedCharacterId:doc+"@1::"+g,itemId:"secret",timelineId:"main",documentId:doc,revision:1,documentOrder:1,chronologyOrder:1,eventKind:"acquired",epistemicOrOriginKind:"fact",evidence:evidence(doc,start),sourceStatus:status,sequenceStatus:"ordered"});
const evolution={...synthetic_test,version:"0.1.0",projectId:"p",tracks:[{trackId:"t",continuityGroupId:"ana",domain:"knowledge",itemId:"secret",timelineId:"main",entries:[entry("k1","ana","d1"),entry("k2","ana","d2",5)]}]};
const trajectories={...synthetic_test,version:"0.2.0",projectId:"p",findings:[{findingId:"f",knowledgeId:"secret",timelineId:"main",status:"annotation-states-converge",checkpoints:[{leftEntryId:"k1",rightEntryId:"k2",leftEvidence:evidence("d1"),rightEvidence:evidence("d2",5),sameAnnotationState:true,comparable:true}]}]};
const chains={...synthetic_test,version:"0.1.0",projectId:"p",nodes:[ev("e1","d1"),ev("e2","d2",5)],temporalEdges:[],causalEdges:[]};
const run=(e=evolution,t=trajectories,c=chains)=>integrateNarrativeEventEpistemicBridge({evolution:e,trajectories:t,eventChains:c});
test("links only exact evidence spans",()=>{const r=run();assert.deepEqual(r.observations.map(x=>x.eventId),["e1","e2"]);});
test("connects knowledge observations to directed temporal and causal edge evidence",()=>{
 const c={...chains,
  nodes:[{...ev("e1","d1"),outgoingTemporalEdgeIds:["t1"],incomingTemporalEdgeIds:[],outgoingCausalEdgeIds:["c1"],incomingCausalEdgeIds:[]},{...ev("e2","d2",5),incomingTemporalEdgeIds:["t1"],incomingCausalEdgeIds:["c1"]}],
  temporalEdges:[{edgeId:"t1",fromEventId:"e1",toEventId:"e2",relation:"before",status:"candidate",evidence:evidence("d1",10,"temporal"),sourceDocumentId:"d1",targetDocumentId:"d2",crossDocument:true}],
  causalEdges:[{edgeId:"c1",fromEventId:"e1",toEventId:"e2",relation:"causes",status:"ambiguous",evidence:evidence("d2",10,"causal"),sourceDocumentId:"d1",targetDocumentId:"d2",crossDocument:true}]
 };
 const r=run(evolution,trajectories,c),left=r.observations.find(x=>x.eventId==="e1"),right=r.observations.find(x=>x.eventId==="e2");
 assert.deepEqual(left.temporalEdges.map(x=>[x.edgeId,x.direction,x.relation,x.status]),[["t1","outgoing","before","candidate"]]);
 assert.deepEqual(right.temporalEdges.map(x=>[x.edgeId,x.direction]),[["t1","incoming"]]);
 assert.deepEqual(left.causalEdges.map(x=>[x.edgeId,x.direction,x.relation,x.status]),[["c1","outgoing","causes","ambiguous"]]);
 assert.deepEqual(right.causalEdges.map(x=>[x.edgeId,x.direction]),[["c1","incoming"]]);
 assert.deepEqual(left.outgoingTemporalEdgeIds,["t1"]);
 assert.deepEqual(left.outgoingCausalEdgeIds,["c1"]);
});
test("retains ambiguous epistemic annotations",()=>{const e={...evolution,tracks:[{...evolution.tracks[0],entries:[entry("k1","ana","d1",0,"ambiguous")]}]};const r=run(e,trajectories,chains);assert.equal(r.observations[0].sourceStatus,"ambiguous");assert.equal(r.counts.ambiguousObservations,1);});
test("reports unmatched knowledge entries without interpreting absence",()=>{const c={...chains,nodes:[ev("e1","other")]};const r=run(evolution,trajectories,c);assert.equal(r.unmatchedEntryIds.length,2);});
test("does not compare valid knowledge entries when one has no matching event",()=>{const c={...chains,nodes:[ev("e1","d1")]};const r=run(evolution,trajectories,c);assert.equal(r.counts.trajectoryCheckpoints,1);assert.equal(r.comparisons.length,0);});
test("rejects project mismatch",()=>{assert.throws(()=>run(evolution,trajectories,{...chains,projectId:"other"}),/mismo proyecto/u);});
test("rejects duplicate event evidence spans",()=>{const c={...chains,nodes:[ev("e1","d1"),ev("e2","d1")]};assert.throws(()=>run(evolution,trajectories,c),/mismo tramo/u);});
test("rejects duplicate event IDs",()=>{const c={...chains,nodes:[ev("e1","d1"),ev("e1","d2",5)]};assert.throws(()=>run(evolution,trajectories,c),/eventId duplicado/u);});

test("rejects checkpoint entry IDs that do not match their evidence",()=>{const t={...trajectories,findings:[{...trajectories.findings[0],checkpoints:[{...trajectories.findings[0].checkpoints[0],leftEntryId:"forged-entry"}]}]};assert.throws(()=>run(evolution,t,chains),/no corresponde a sus IDs de entrada|entrada de conocimiento inexistente/u);});
test("rejects checkpoint evidence swapped between valid entry IDs",()=>{const t={...trajectories,findings:[{...trajectories.findings[0],checkpoints:[{...trajectories.findings[0].checkpoints[0],leftEvidence:evidence("d2",5)}]}]};assert.throws(()=>run(evolution,t,chains),/no corresponde a sus IDs de entrada/u);});
test("rejects checkpoints for a different knowledge item or timeline",()=>{const t={...trajectories,findings:[{...trajectories.findings[0],knowledgeId:"other-item"}]};assert.throws(()=>run(evolution,t,chains),/conocimiento y línea temporal/u);});

test("indexes unmatched checkpoint evidence for large knowledge histories",()=>{
 const count=1500;
 const entries=Array.from({length:count},(_,i)=>entry("history-"+i,"ana","history-"+i,0));
 const e={...evolution,tracks:[{...evolution.tracks[0],entries}]};
 const checkpoints=Array.from({length:count},(_,i)=>({
  leftEntryId:"missing-left-"+i,rightEntryId:"missing-right-"+i,
  leftEvidence:evidence("unmatched-left-"+i),rightEvidence:evidence("unmatched-right-"+i),
  sameAnnotationState:false,comparable:false
 }));
 const trajectory={...trajectories,findings:[{...trajectories.findings[0],checkpoints}]};
 const report=run(e,trajectory,chains);
 assert.equal(report.counts.knowledgeEntries,count);
 assert.equal(report.counts.trajectoryCheckpoints,count);
 assert.equal(report.counts.eventComparisons,0);
 assert.equal(report.unmatchedEntryIds.length,count);
});

test("links memory observations to exact event evidence and preserves source-event resolution",()=>{
 const memoryEntry={...entry("m1","ana","d1"),domain:"memory",itemId:"memory-1",eventKind:"recalled",epistemicOrOriginKind:"told-by-other",sourceEventId:"origin-event",sourceEventResolution:"linked-ambiguous"};
 const e={...evolution,tracks:[...evolution.tracks,{trackId:"memory-track",continuityGroupId:"ana",domain:"memory",itemId:"memory-1",timelineId:"main",entries:[memoryEntry]}]};
 const r=run(e,trajectories,chains);
 const memory=r.observations.find(o=>o.domain==="memory");
 assert.equal(memory.eventId,"e1");
 assert.equal(memory.sourceEventId,"origin-event");
 assert.equal(memory.sourceEventResolution,"linked-ambiguous");
 assert.equal(r.counts.memoryEntries,1);
 assert.equal(r.counts.matchedMemoryObservations,1);
 assert.equal(r.counts.ambiguousMemoryOrigins,1);
 assert.equal(r.counts.knowledgeEntries,2);
});
test("keeps external unresolved memory origins distinct from linked events",()=>{
 const memoryEntry={...entry("m1","ana","d1"),domain:"memory",itemId:"memory-1",sourceEventId:"external",sourceEventResolution:"external-unresolved"};
 const e={...evolution,tracks:[...evolution.tracks,{trackId:"memory-track",continuityGroupId:"ana",domain:"memory",itemId:"memory-1",timelineId:"main",entries:[memoryEntry]}]};
 const r=run(e,trajectories,chains);
 assert.equal(r.observations.find(o=>o.domain==="memory").sourceEventResolution,"external-unresolved");
 assert.equal(r.counts.unresolvedMemoryOrigins,1);
});

test("resolves a memory source-event reference to its exact event-chain node without promoting ambiguity",()=>{
 const origin={...entry("knowledge:origin","ana","d1",0,"ambiguous"),entryId:"knowledge:origin"};
 const recall={...entry("memory:recall","ana","d2",5),domain:"memory",itemId:"memory-1",eventKind:"recalled",sourceEventId:"origin",sourceEventResolution:"linked-ambiguous"};
 const e={...evolution,tracks:[
  evolution.tracks[0],
  {trackId:"origin-track",continuityGroupId:"ana",domain:"knowledge",itemId:"secret",timelineId:"main",entries:[origin]},
  {trackId:"memory-track",continuityGroupId:"ana",domain:"memory",itemId:"memory-1",timelineId:"main",entries:[recall]}
 ]};
 const r=run(e,trajectories,chains);
 const observation=r.observations.find(o=>o.domain==="memory");
 assert.equal(observation.sourceEventChainEventId,"e1");
 assert.equal(observation.sourceEventEntryId,"knowledge:origin");
 assert.equal(observation.sourceEventDomain,"knowledge");
 assert.equal(observation.sourceEventResolution,"linked-ambiguous");
 assert.equal(r.counts.memoryOriginsWithSourceEvent,1);
 assert.equal(r.counts.memoryOriginsLinkedToNarrativeEvent,1);
 assert.equal(r.counts.memoryOriginsWithoutNarrativeEvent,0);
});
test("reports memory source-event references whose origin has no exact event-chain evidence",()=>{
 const recall={...entry("memory:recall","ana","d2",5),domain:"memory",itemId:"memory-1",sourceEventId:"origin",sourceEventResolution:"linked-supported"};
 const e={...evolution,tracks:[...evolution.tracks,{trackId:"memory-track",continuityGroupId:"ana",domain:"memory",itemId:"memory-1",timelineId:"main",entries:[recall]}]};
 const r=run(e,trajectories,chains);
 assert.equal(r.counts.memoryOriginsWithSourceEvent,1);
 assert.equal(r.counts.memoryOriginsLinkedToNarrativeEvent,0);
 assert.equal(r.counts.memoryOriginsWithoutNarrativeEvent,1);
});

test("counts a linked source event even when the memory observation itself has no event node",()=>{
 const origin={...entry("knowledge:origin","ana","d1"),entryId:"knowledge:origin"};
 const recall={...entry("memory:recall","ana","unmatched-memory-document"),domain:"memory",itemId:"memory-1",sourceEventId:"origin",sourceEventResolution:"linked-supported"};
 const e={...evolution,tracks:[
  evolution.tracks[0],
  {trackId:"origin-track",continuityGroupId:"ana",domain:"knowledge",itemId:"secret",timelineId:"main",entries:[origin]},
  {trackId:"memory-track",continuityGroupId:"ana",domain:"memory",itemId:"memory-1",timelineId:"main",entries:[recall]}
 ]};
 const r=run(e,trajectories,chains);
 assert.equal(r.counts.memoryOriginsWithSourceEvent,1);
 assert.equal(r.counts.memoryOriginsLinkedToNarrativeEvent,1);
 assert.equal(r.counts.memoryOriginsWithoutNarrativeEvent,0);
 assert.deepEqual(r.unmatchedEntryIds,["memory:recall"]);
});

test("rejects graph adjacency IDs that disagree with temporal edge endpoints",()=>{
 const edge={edgeId:"t1",fromEventId:"e1",toEventId:"e2",relation:"before",status:"candidate",evidence:evidence("d1",10,"temporal"),sourceDocumentId:"d1",targetDocumentId:"d2",crossDocument:true};
 const inconsistent={...chains,nodes:[
  {...ev("e1","d1"),outgoingTemporalEdgeIds:[]},
  {...ev("e2","d2",5),incomingTemporalEdgeIds:["t1"]}
 ],temporalEdges:[edge]};
 assert.throws(()=>run(evolution,trajectories,inconsistent),/adyacencia temporal declarada/u);
});
test("rejects orphaned and duplicate temporal or causal adjacency references",()=>{
 const orphaned={...chains,nodes:[{...ev("e1","d1"),outgoingCausalEdgeIds:["missing"]},ev("e2","d2",5)]};
 assert.throws(()=>run(evolution,trajectories,orphaned),/adyacencia causal declarada/u);
 const duplicate={...chains,temporalEdges:[
  {edgeId:"same",fromEventId:"e1",toEventId:"e2",relation:"before",status:"candidate",evidence:evidence("d1",10,"temporal"),sourceDocumentId:"d1",targetDocumentId:"d2",crossDocument:true},
  {edgeId:"same",fromEventId:"e1",toEventId:"e2",relation:"before",status:"candidate",evidence:evidence("d1",20,"temporal2"),sourceDocumentId:"d1",targetDocumentId:"d2",crossDocument:true}
 ]};
 assert.throws(()=>run(evolution,trajectories,duplicate),/edgeId temporal ausente o duplicado/u);
});

test("validates high-degree event adjacency without quadratic membership scans",()=>{
 const count=1500;
 const temporalEdges=Array.from({length:count},(_,index)=>({
  edgeId:"temporal-"+index,fromEventId:"e1",toEventId:"e2",relation:"before",
  status:"candidate",evidence:evidence("d1",100+index,"edge-"+index),
  sourceDocumentId:"d1",targetDocumentId:"d2",crossDocument:true
 }));
 const c={...chains,nodes:[
  {...ev("e1","d1"),outgoingTemporalEdgeIds:temporalEdges.map(edge=>edge.edgeId)},
  {...ev("e2","d2",5),incomingTemporalEdgeIds:temporalEdges.map(edge=>edge.edgeId)}
 ],temporalEdges};
 const report=run(evolution,trajectories,c);
 assert.equal(report.observations.find(item=>item.eventId==="e1").temporalEdges.length,count);
 assert.equal(report.observations.find(item=>item.eventId==="e2").temporalEdges.length,count);
});

test("rejects edge metadata that contradicts endpoint documents",()=>{
 const edge={edgeId:"t1",fromEventId:"e1",toEventId:"e2",relation:"before",status:"candidate",
  evidence:evidence("d1",10,"temporal"),sourceDocumentId:"d1",targetDocumentId:"d2",crossDocument:true};
 const base={...chains,nodes:[
  {...ev("e1","d1"),outgoingTemporalEdgeIds:["t1"]},
  {...ev("e2","d2",5),incomingTemporalEdgeIds:["t1"]}
 ],temporalEdges:[edge]};
 assert.throws(()=>run(evolution,trajectories,{...base,temporalEdges:[{...edge,crossDocument:false}]}),
  /Metadatos, evidencia o estado/u);
 assert.throws(()=>run(evolution,trajectories,{...base,temporalEdges:[{...edge,targetDocumentId:"d1"}]}),
  /Metadatos, evidencia o estado/u);
 assert.throws(()=>run(evolution,trajectories,{...base,temporalEdges:[{...edge,evidence:evidence("foreign",10,"temporal")}]}),
  /Metadatos, evidencia o estado/u);
});
test("keeps correlation outside causal bridge edges",()=>{
 const edge={edgeId:"c1",fromEventId:"e1",toEventId:"e2",relation:"correlates-with",status:"candidate",
  evidence:evidence("d1",10,"correlation"),sourceDocumentId:"d1",targetDocumentId:"d2",crossDocument:true};
 const c={...chains,nodes:[
  {...ev("e1","d1"),outgoingCausalEdgeIds:["c1"]},
  {...ev("e2","d2",5),incomingCausalEdgeIds:["c1"]}
 ],causalEdges:[edge]};
 assert.throws(()=>run(evolution,trajectories,c),/Relación causal no admitida/u);
});
