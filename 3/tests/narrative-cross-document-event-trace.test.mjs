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
test("retains source and target impact directions",()=>{const r=run();assert.deepEqual(r.relationTraces[0].leftContext.sourceImpactIds,["i1"]);assert.deepEqual(r.relationTraces[0].rightContext.targetImpactIds,["i2"]);});
test("traces structural cycles to event evidence",()=>{const r=run();assert.deepEqual(r.cycleTraces[0].eventIds,["e1","e2","e3"]);assert.equal(r.counts.cyclesWithEventContext,1);});
test("keeps missing event context explicit",()=>{const empty={...storyline,events:[],characterImpacts:[]};const r=run({storyline:empty});assert.equal(r.relationTraces[0].interpretation,"no-event-context-found");assert.equal(r.cycleTraces[0].interpretation,"structural-cycle-without-event-context");});
test("rejects project mismatch",()=>{assert.throws(()=>run({cycleAudit:{...cycles,projectId:"other"}}),/mismo proyecto/u);});
test("rejects impact pointing to absent event",()=>{const bad={...storyline,characterImpacts:[impact("bad","missing","a","b")]};assert.throws(()=>run({storyline:bad}),/Impacto storyline inválido/u);});
test("returns immutable trace collections",()=>{const r=run();assert.ok(Object.isFrozen(r));assert.ok(Object.isFrozen(r.relationTraces));assert.ok(Object.isFrozen(r.cycleTraces));});

test("indexes repeated entity contexts without duplicating one event's evidence",()=>{
 const repeated={...storyline,events:[ev("repeat",["a","a"],"d-repeat")],characterImpacts:[]};
 const report=run({storyline:repeated});
 assert.deepEqual(report.relationTraces[0].leftContext.eventIds,["repeat"]);
 assert.equal(report.relationTraces[0].leftContext.eventEvidence.length,1);
});
test("preserves large cross-document event contexts through the entity index",()=>{
 const extra=Array.from({length:1200},(_,i)=>ev("extra-"+i,["a"],"extra-doc-"+i));
 const report=run({storyline:{...storyline,events:[...storyline.events,...extra]}});
 assert.equal(report.relationTraces[0].leftContext.eventIds.length,1202);
 assert.equal(report.relationTraces[0].leftContext.eventEvidence.length,1202);
});
