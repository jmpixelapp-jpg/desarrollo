import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeStorylineContext } from "../dist/index.js";

function ev(documentId,excerpt,start){return {projectId:"p",documentId,revision:1,start,end:start+excerpt.length,excerpt};}
function fixture(){
 const a=ev("d1","ALICE ARRIVES",0),b=ev("d1","later BOB LEAVES",20),cue=ev("d1","later",20),impactEvidence=ev("d1","BOB",26);
 const temporal={id:"tr1",referenceEventId:"ne-1",referenceEventCandidateIds:["ne-1"],referenceSelectionStatus:"unique",currentEventId:"ne-2",relation:"after",status:"candidate",cue:{id:"cue1",kind:"temporal",value:"later",sentenceIndex:1,evidence:cue},referenceEventEvidence:a,currentEventEvidence:b};
 const eventGraph={version:"0.1.0",projectId:"p",eventCount:2,temporalRelationCount:1,ambiguousTemporalRelationCount:0,unresolvedTemporalRelationCount:0,entityCooccurrenceCount:2,ambiguousEntityCooccurrenceCount:0,events:[
  {eventId:"ne-1",evidence:a,participants:[{entityId:"alice",entityKind:"character",cooccurrenceStatus:"candidate",mentionEvidence:ev("d1","ALICE",0),semanticRole:"not-assessed"}],incomingTemporalRelations:[],outgoingTemporalRelations:[temporal],temporalStatus:"has-candidate-relations"},
  {eventId:"ne-2",evidence:b,participants:[{entityId:"bob",entityKind:"character",cooccurrenceStatus:"candidate",mentionEvidence:impactEvidence,semanticRole:"not-assessed"}],incomingTemporalRelations:[temporal],outgoingTemporalRelations:[],temporalStatus:"has-candidate-relations"}],limitations:[]};
 const causal={linkId:"c1",causeEventId:"ne-1",effectEventId:"ne-2",relation:"causes",status:"supported",evidence:ev("d1","CAUSED",37)};
 const impact={impactId:"i1",consequenceId:"con1",sourceCharacterId:"alice",targetCharacterId:"bob",impactKind:"harms",relation:"direct",parentImpactIds:[],chronologyOrder:2,status:"supported",evidence:impactEvidence};
 const consequences={version:"0.1.0",projectId:"p",events:[{eventId:"ne-1",evidence:a,causalEdgesAsCause:[causal],causalEdgesAsEffect:[],characterImpacts:[],impactChainIds:[],reviewStatus:"requires-human-review"},{eventId:"ne-2",evidence:b,causalEdgesAsCause:[],causalEdgesAsEffect:[causal],characterImpacts:[impact],impactChainIds:[],reviewStatus:"requires-human-review"}],supportedCausalEdgeCount:1,correlationEdgeCount:0,ambiguousCausalEdgeCount:0,characterImpactCount:1,ambiguousCharacterImpactCount:0,propagationChainCount:0,causalityAudit:{},consequenceAudit:{},limitations:[]};
 return {eventGraph,consequences};
}
test("assembles temporal and causal edges without conflating them",()=>{const r=buildNarrativeStorylineContext(fixture());assert.equal(r.counts.events,2);assert.equal(r.temporalEdges[0].relation,"after");assert.equal(r.causalEdges[0].relation,"causes");assert.equal(r.events.find(x=>x.eventId==="ne-2").incomingTemporalRelationIds[0],"tr1");assert.equal(r.events.find(x=>x.eventId==="ne-2").incomingCausalLinkIds[0],"c1");});
test("indexes characters separately as co-occurrences and impact endpoints",()=>{const r=buildNarrativeStorylineContext(fixture());const alice=r.characters.find(x=>x.characterId==="alice");const bob=r.characters.find(x=>x.characterId==="bob");assert.deepEqual(alice.cooccurringEventIds,["ne-1"]);assert.deepEqual(alice.sourceImpactIds,["i1"]);assert.deepEqual(bob.targetImpactIds,["i1"]);assert.equal(bob.identityStatus,"upstream-id-unverified");});
test("preserves ambiguous temporal edges and character impacts",()=>{const x=fixture();x.eventGraph.events[0].outgoingTemporalRelations[0]={...x.eventGraph.events[0].outgoingTemporalRelations[0],status:"ambiguous",referenceSelectionStatus:"ambiguous",referenceEventCandidateIds:["ne-1","ne-0"]};x.consequences.events[1].characterImpacts[0]={...x.consequences.events[1].characterImpacts[0],status:"ambiguous"};const r=buildNarrativeStorylineContext(x);assert.equal(r.counts.ambiguousTemporalEdges,1);assert.equal(r.counts.ambiguousCharacterImpacts,1);assert.equal(r.temporalEdges[0].status,"ambiguous");assert.equal(r.characterImpacts[0].status,"ambiguous");});
test("rejects missing event references and evidence mismatches",()=>{const x=fixture();x.consequences.events[0].causalEdgesAsCause[0]={...x.consequences.events[0].causalEdgesAsCause[0],effectEventId:"absent"};assert.throws(()=>buildNarrativeStorylineContext(x),/Extremos causales/u);const y=fixture();y.consequences.events[1].evidence={...y.consequences.events[1].evidence,excerpt:"altered"};assert.throws(()=>buildNarrativeStorylineContext(y),/evidencia distinta/u);});
test("rejects duplicate causal link and impact identifiers",()=>{const x=fixture();x.consequences.events[1].causalEdgesAsCause=[{...x.consequences.events[0].causalEdgesAsCause[0]}];assert.throws(()=>buildNarrativeStorylineContext(x),/linkId causal duplicado/u);const y=fixture();y.consequences.events[0].characterImpacts=[{...y.consequences.events[1].characterImpacts[0]}];assert.throws(()=>buildNarrativeStorylineContext(y),/impactId duplicado/u);});

test("indexes storyline adjacency for a large manuscript without repeated global scans",()=>{
 const count=1400;
 const evidence=i=>ev("long-document","x",i*2);
 const events=Array.from({length:count},(_,i)=>({
  eventId:"event-"+i,evidence:evidence(i),participants:[],
  incomingTemporalRelations:[],outgoingTemporalRelations:[],temporalStatus:"no-temporal-link"
 }));
 const bridgeEvents=Array.from({length:count},(_,i)=>({
  eventId:"event-"+i,evidence:evidence(i),
  causalEdgesAsCause:i<count-1?[{
   linkId:"cause-"+i,causeEventId:"event-"+i,effectEventId:"event-"+(i+1),
   relation:"causes",status:"supported",evidence:evidence(i)
  }]:[],
  causalEdgesAsEffect:[],
  characterImpacts:[{
   impactId:"impact-"+i,sourceCharacterId:"character-"+(i%20),
   targetCharacterId:"character-"+((i+1)%20),impactKind:"changes",
   relation:"direct",parentImpactIds:[],status:"supported",evidence:evidence(i)
  }]
 }));
 const report=buildNarrativeStorylineContext({
  eventGraph:{projectId:"p",events},
  consequences:{projectId:"p",events:bridgeEvents}
 });
 assert.equal(report.events.length,count);
 assert.equal(report.causalEdges.length,count-1);
 assert.equal(report.characterImpacts.length,count);
 const first=report.events.find(x=>x.eventId==="event-0");
 const middle=report.events.find(x=>x.eventId==="event-700");
 const last=report.events.find(x=>x.eventId==="event-1399");
 assert.equal(first.outgoingCausalLinkIds[0],"cause-0");
 assert.equal(first.incomingCausalLinkIds.length,0);
 assert.equal(middle.incomingCausalLinkIds[0],"cause-699");
 assert.equal(middle.outgoingCausalLinkIds[0],"cause-700");
 assert.equal(middle.impactIds[0],"impact-700");
 assert.equal(last.incomingCausalLinkIds[0],"cause-1398");
 assert.equal(last.outgoingCausalLinkIds.length,0);
});


test("exposes source reading order separately from temporal and causal relations",()=>{
 const x=fixture();
 const later=ev("d1","LATER EVENT",60),secondDocument=ev("d2","NEW DOCUMENT",0);
 x.eventGraph.events.push({
  eventId:"ne-3",evidence:later,participants:[],incomingTemporalRelations:[],
  outgoingTemporalRelations:[],temporalStatus:"no-temporal-link"
 },{
  eventId:"ne-4",evidence:secondDocument,participants:[],incomingTemporalRelations:[],
  outgoingTemporalRelations:[],temporalStatus:"no-temporal-link"
 });
 x.consequences.events.push({
  eventId:"ne-3",evidence:later,causalEdgesAsCause:[],causalEdgesAsEffect:[],
  characterImpacts:[]
 },{
  eventId:"ne-4",evidence:secondDocument,causalEdgesAsCause:[],causalEdgesAsEffect:[],
  characterImpacts:[]
 });
 x.eventGraph.events.reverse();
 const r=buildNarrativeStorylineContext(x);
 const byId=id=>r.events.find(event=>event.eventId===id);
 assert.deepEqual(r.events.map(event=>event.eventId),["ne-1","ne-2","ne-3","ne-4"]);
 assert.equal(byId("ne-1").sourceOrder,1);
 assert.equal(byId("ne-2").sourceOrder,2);
 assert.equal(byId("ne-3").sourceOrder,3);
 assert.equal(byId("ne-4").sourceOrder,4);
 assert.equal(byId("ne-1").sourceDocumentOrder,1);
 assert.equal(byId("ne-3").sourceDocumentOrder,3);
 assert.equal(byId("ne-4").sourceDocumentOrder,1);
 assert.equal(byId("ne-2").previousSourceEventId,"ne-1");
 assert.equal(byId("ne-2").nextSourceEventId,"ne-3");
 assert.equal(byId("ne-3").nextSourceEventId,null);
 assert.equal(byId("ne-4").previousSourceEventId,null);
 assert.equal(byId("ne-2").incomingTemporalRelationIds[0],"tr1");
 assert.equal(byId("ne-2").incomingCausalLinkIds[0],"c1");
});

test("orders temporal and causal links by source event order, not identifier",()=>{
 const x=fixture();
 const secondTemporal={...x.eventGraph.events[0].outgoingTemporalRelations[0],id:"a-tr",referenceEventId:"ne-2",referenceEventCandidateIds:["ne-2"],currentEventId:"ne-1",referenceEventEvidence:ev("d1","later BOB LEAVES",20),currentEventEvidence:ev("d1","ALICE ARRIVES",0),cue:{...x.eventGraph.events[0].outgoingTemporalRelations[0].cue,evidence:ev("d1","ALICE",0)}};
 x.eventGraph.events[1].outgoingTemporalRelations=[secondTemporal];
 x.consequences.events[1].causalEdgesAsCause=[{linkId:"a-cause",causeEventId:"ne-2",effectEventId:"ne-1",relation:"causes",status:"supported",evidence:ev("d1","BOB",26)}];
 const result=buildNarrativeStorylineContext(x);
 assert.deepEqual(result.temporalEdges.map(edge=>edge.relationId),["tr1","a-tr"]);
 assert.deepEqual(result.causalEdges.map(edge=>edge.linkId),["c1","a-cause"]);
});

test("rejects oversized event inventories before building global indexes",()=>{
 const x=fixture();
 x.eventGraph.events=Array.from({length:20_001},(_,i)=>({eventId:"event-"+i}));
 assert.throws(()=>buildNarrativeStorylineContext(x),/límite de 20.000 eventos/u);
});
test("rejects oversized relation inventories before building adjacency maps",()=>{
 const x=fixture();
 x.eventGraph.events[0].outgoingTemporalRelations=[];
 x.consequences.events[0].causalEdgesAsCause=Array.from({length:50_001},(_,i)=>({linkId:"link-"+i}));
 assert.throws(()=>buildNarrativeStorylineContext(x),/límite de 50.000 relaciones/u);
});
