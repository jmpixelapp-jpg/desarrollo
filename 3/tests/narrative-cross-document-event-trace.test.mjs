import test from "node:test";
import assert from "node:assert/strict";
import { traceNarrativeReferenceRelationsAcrossEvents } from "../dist/index.js";
const ev=(id,entities,doc=id)=>({eventId:id,evidence:{projectId:"p",documentId:doc,revision:1,start:0,end:6,excerpt:"evento"},cooccurringEntityIds:entities});
const impact=(id,event,source,target)=>({impactId:id,eventId:event,sourceCharacterId:source,targetCharacterId:target,impactKind:"change",relation:"affects",parentImpactIds:[],status:"supported",evidence:{projectId:"p",documentId:"impact-doc",revision:1,start:0,end:6,excerpt:"impact"}});
const storyline={version:"0.1.0",projectId:"p",events:[ev("e1",["a"],"d1"),ev("e2",["b"],"d2"),ev("e3",["a","b"],"d3")],characterImpacts:[impact("i1","e1","a","c"),impact("i2","e2","c","b")],temporalEdges:[],causalEdges:[],characters:[],counts:{},limitations:[]};
const relations={version:"0.1.0",projectId:"p",comparisons:[{entityPair:["a","b"],claimIds:["c1","c2"],documentIds:["d1","d2"],relationKinds:["kinship","alliance"],directions:["forward"],annotationStatuses:["supported"],signals:["relation-kind-variation"],reviewStatus:"annotation-variation-requires-review-not-proven-contradiction"}],counts:{},limitations:[]};
const cycles={version:"0.1.0",projectId:"p",cycles:[{entityIds:["a","b"],claimIds:["c1","c2"],cycleKind:"directed-cycle",reviewStatus:"structural-cycle-not-semantic-contradiction"}],reciprocalPatterns:[],counts:{},limitations:[]};
const run=(overrides={})=>traceNarrativeReferenceRelationsAcrossEvents({storyline,relationComparison:relations,cycleAudit:cycles,...overrides});
test("links relation endpoints to exact-ID event contexts",()=>{const r=run();assert.deepEqual(r.relationTraces[0].leftContext.eventIds,["e1","e3"]);assert.deepEqual(r.relationTraces[0].rightContext.eventIds,["e2","e3"]);});
test("reports shared event IDs without inferring a relationship",()=>{const r=run();assert.deepEqual(r.relationTraces[0].sharedEventIds,["e3"]);assert.equal(r.relationTraces[0].interpretation,"cross-document-context-linked-review-required");});
test("distinguishes shared co-occurrence from an event linked only by an impact",()=>{
 const indirect={...storyline,events:[ev("e1",["a"],"d1"),ev("e2",["b"],"d2")],characterImpacts:[impact("i1","e1","a","b")]};
 const report=run({storyline:indirect});
 const trace=report.relationTraces[0];
 assert.deepEqual(trace.leftContext.cooccurringEventIds,["e1"]);
 assert.deepEqual(trace.rightContext.cooccurringEventIds,["e2"]);
 assert.deepEqual(trace.rightContext.impactEventIds,["e1"]);
 assert.deepEqual(trace.sharedEventIds,["e1"]);
 assert.deepEqual(trace.sharedCooccurrenceEventIds,[]);
});

test("retains source and target impact directions",()=>{const r=run();assert.deepEqual(r.relationTraces[0].leftContext.sourceImpactIds,["i1"]);assert.deepEqual(r.relationTraces[0].rightContext.targetImpactIds,["i2"]);});
test("traces structural cycles to event evidence",()=>{const r=run();assert.deepEqual(r.cycleTraces[0].eventIds,["e1","e2","e3"]);assert.equal(r.counts.cyclesWithEventContext,1);});
test("keeps missing event context explicit",()=>{const empty={...storyline,events:[],characterImpacts:[]};const r=run({storyline:empty});assert.equal(r.relationTraces[0].interpretation,"no-event-context-found");assert.equal(r.cycleTraces[0].interpretation,"structural-cycle-without-event-context");});
test("rejects project mismatch",()=>{assert.throws(()=>run({cycleAudit:{...cycles,projectId:"other"}}),/mismo proyecto/u);});
test("rejects impact pointing to absent event",()=>{const bad={...storyline,characterImpacts:[impact("bad","missing","a","b")]};assert.throws(()=>run({storyline:bad}),/Impacto storyline inválido/u);});
test("returns immutable trace collections",()=>{const r=run();assert.ok(Object.isFrozen(r));assert.ok(Object.isFrozen(r.relationTraces));assert.ok(Object.isFrozen(r.cycleTraces));});

test("indexes one entity across distinct events without duplicating event evidence",()=>{
 const repeated={...storyline,events:[ev("repeat",["a"],"d-repeat"),ev("repeat-2",["a"],"d-repeat-2")],characterImpacts:[]};
 const report=run({storyline:repeated});
 assert.deepEqual(report.relationTraces[0].leftContext.eventIds,["repeat","repeat-2"]);
 assert.equal(report.relationTraces[0].leftContext.eventEvidence.length,2);
});
test("preserves large cross-document event contexts through the entity index",()=>{
 const extra=Array.from({length:1200},(_,i)=>ev("extra-"+i,["a"],"extra-doc-"+i));
 const report=run({storyline:{...storyline,events:[...storyline.events,...extra]}});
 assert.equal(report.relationTraces[0].leftContext.eventIds.length,1202);
 assert.equal(report.relationTraces[0].leftContext.eventEvidence.length,1202);
});

test("rejects malformed character impacts before indexing them",()=>{
 for(const badImpact of [null,{...impact("bad","e1","a","b"),sourceCharacterId:" a "},{...impact("bad","e1","a","b"),parentImpactIds:["x","x"]},{...impact("bad","e1","a","b"),status:"unknown"}]) {
  const bad={...storyline,characterImpacts:[badImpact]};
  assert.throws(()=>run({storyline:bad}),/Impacto storyline inválido/u);
 }
});
test("rejects malformed entity pairs and duplicate claim IDs",()=>{
 const malformed={...relations,comparisons:[{...relations.comparisons[0],entityPair:["a"," a "]}]};
 assert.throws(()=>run({relationComparison:malformed}),/Comparación de relación mal formada/u);
 const duplicate={...relations,comparisons:[{...relations.comparisons[0],claimIds:["c1","c1"]}]};
 assert.throws(()=>run({relationComparison:duplicate}),/Comparación de relación mal formada/u);
});
test("rejects invalid event entity IDs and cycle members",()=>{
 const badEvent={...storyline,events:[{...storyline.events[0],cooccurringEntityIds:["a"," a "]}]};
 assert.throws(()=>run({storyline:badEvent}),/Evento storyline inválido/u);
 const badCycle={...cycles,cycles:[{...cycles.cycles[0],entityIds:["a"," a "]}]};
 assert.throws(()=>run({cycleAudit:badCycle}),/Ciclo de referencias mal formado/u);
});
test("rejects evidence excerpts split across Unicode surrogate pairs",()=>{
 const badEvent={...storyline,events:[{...storyline.events[0],evidence:{...storyline.events[0].evidence,excerpt:"\uDE00",end:1}}]};
 assert.throws(()=>run({storyline:badEvent}),/Evento storyline inválido/u);
});

test("intersects large event contexts with stable exact-ID ordering",()=>{
 const events=[
  ...Array.from({length:3000},(_,i)=>ev("left-"+String(i).padStart(4,"0"),["a"],"left-doc-"+i)),
  ...Array.from({length:3000},(_,i)=>ev("right-"+String(i).padStart(4,"0"),["b"],"right-doc-"+i)),
  ...Array.from({length:3000},(_,i)=>ev("shared-"+String(i).padStart(4,"0"),["a","b"],"shared-doc-"+i))
 ];
 const report=run({storyline:{...storyline,events,characterImpacts:[]}});
 assert.equal(report.relationTraces[0].leftContext.eventIds.length,6000);
 assert.equal(report.relationTraces[0].rightContext.eventIds.length,6000);
 assert.deepEqual(report.relationTraces[0].sharedEventIds,
  Array.from({length:3000},(_,i)=>"shared-"+String(i).padStart(4,"0")));
 assert.equal(report.cycleTraces[0].eventIds.length,9000);
 assert.equal(report.cycleTraces[0].evidence.length,9000);
});

test("preserves original storyline order when cycle evidence is retrieved by indexed event IDs",()=>{
 const ordered={...storyline,events:[ev("z-event",["a"],"doc-z"),ev("a-event",["b"],"doc-a"),ev("m-event",["a","b"],"doc-m")],characterImpacts:[]};
 const report=run({storyline:ordered});
 assert.deepEqual(report.cycleTraces[0].eventIds,["a-event","m-event","z-event"]);
 assert.deepEqual(report.cycleTraces[0].evidence.map(item=>item.documentId),["doc-z","doc-a","doc-m"]);
});
test("reuses endpoint event indexes across repeated relation comparisons",()=>{
 const repeated={...relations,comparisons:Array.from({length:100},(_,index)=>({...relations.comparisons[0],claimIds:["claim-"+index]}))};
 const report=run({relationComparison:repeated});
 assert.equal(report.relationTraces.length,100);
 for(const trace of report.relationTraces) assert.deepEqual(trace.sharedEventIds,["e3"]);
});

test("expone aristas temporales y causales con dirección y estado upstream",()=>{
 const linked={...storyline,
  temporalEdges:[{relationId:"t1",fromEventId:"e1",toEventId:"e3",relation:"before",status:"candidate",referenceEventCandidateIds:["e1"],evidence:{projectId:"p",documentId:"temporal-doc",revision:1,start:0,end:9,excerpt:"antes que"}}],
  causalEdges:[{linkId:"c1",causeEventId:"e1",effectEventId:"e3",relation:"causes",status:"ambiguous",evidence:{projectId:"p",documentId:"causal-doc",revision:1,start:0,end:7,excerpt:"provocó"}}]
 };
 const report=run({storyline:linked});
 assert.deepEqual(report.temporalTraces.map(x=>[x.fromEventId,x.toEventId,x.status]),[["e1","e3","candidate"]]);
 assert.deepEqual(report.causalTraces.map(x=>[x.causeEventId,x.effectEventId,x.status]),[["e1","e3","ambiguous"]]);
 assert.equal(report.counts.temporalTraces,1);
 assert.equal(report.counts.causalTraces,1);
});
test("rechaza aristas temporales o causales con extremos ausentes",()=>{
 const badTemporal={...storyline,temporalEdges:[{relationId:"t1",fromEventId:"missing",toEventId:"e3",relation:"before",status:"candidate",referenceEventCandidateIds:[],evidence:{projectId:"p",documentId:"d",revision:1,start:0,end:1,excerpt:"x"}}]};
 assert.throws(()=>run({storyline:badTemporal}),/Relación temporal storyline inválida/u);
 const badCausal={...storyline,causalEdges:[{linkId:"c1",causeEventId:"e1",effectEventId:"missing",relation:"causes",status:"supported",evidence:{projectId:"p",documentId:"d",revision:1,start:0,end:1,excerpt:"x"}}]};
 assert.throws(()=>run({storyline:badCausal}),/Relación causal storyline inválida/u);
});


test("rejects temporal and causal self-relations instead of emitting invalid traces",()=>{
 const temporal={...storyline,temporalEdges:[{relationId:"self-time",fromEventId:"e1",toEventId:"e1",relation:"before",status:"candidate",evidence:ev("e1",["a"]).evidence}]};
 assert.throws(()=>run({storyline:temporal}),/Relación temporal storyline inválida/u);
 const causal={...storyline,causalEdges:[{linkId:"self-cause",causeEventId:"e1",effectEventId:"e1",relation:"causes",status:"supported",evidence:ev("e1",["a"]).evidence}]};
 assert.throws(()=>run({storyline:causal}),/Relación causal storyline inválida/u);
});

test("rejects duplicate co-occurring entity IDs instead of silently normalizing them",()=>{
 const duplicate={...storyline,events:[ev("e1",["a","a"],"d1")]};
 assert.throws(()=>run({storyline:duplicate}),/Evento storyline inválido/u);
});
