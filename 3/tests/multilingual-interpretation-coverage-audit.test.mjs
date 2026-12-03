import test from "node:test";
import assert from "node:assert/strict";
import {auditMultilingualInterpretationCoverage} from "../dist/multilingual-interpretation-coverage-audit.js";
const ev=(start,end,excerpt="x")=>({projectId:"p",documentId:"d",revision:1,start,end,excerpt});
const ledger=(propositions,counts={})=>({version:"0.1.0",projectId:"p",documentId:"d",revision:1,language:"es",propositions,counts:{propositions:propositions.length,entityMentions:propositions.reduce((n,p)=>n+(p.entityMentions?.length??0),0),eventParticipants:propositions.reduce((n,p)=>n+(p.eventParticipants?.length??0),0),participantConcordances:propositions.reduce((n,p)=>n+(p.participantConcordances?.length??0),0),operatorPairs:propositions.reduce((n,p)=>n+(p.frame?.operatorPairs?.length??0),0),propositionsWithOperators:propositions.filter(p=>(p.frame?.operatorPairs?.length??0)>0).length,syntheticEntityMentions:0,humanAuthoredEntityMentions:0,syntheticEventParticipants:0,humanAuthoredEventParticipants:0,...counts}});
const proposition=(id,overrides={})=>({propositionId:id,evidence:ev(0,1),frame:{frame:null,operatorPairs:[]},entityMentions:[],eventParticipants:[],clauseRelations:[],participantConcordances:[],...overrides});
test("reports empty channels as missing annotation, not semantic absence",()=>{const r=auditMultilingualInterpretationCoverage({ledger:ledger([proposition("p1")] )});assert.equal(r.counts.propositionsWithNoChannelAnnotations,1);assert.equal(r.propositions[0].channels["entity-mention"],"no-annotation");assert.ok(r.limitations.some(x=>x.includes("no indica ausencia")));});
test("counts per-channel annotation coverage independently",()=>{const r=auditMultilingualInterpretationCoverage({ledger:ledger([proposition("p1",{frame:{frame:{},operatorPairs:[{}]},entityMentions:[{},{}],clauseRelations:[{relationId:"r1"}]})])});assert.equal(r.channels["predicate-frame"].coverageRatio,1);assert.equal(r.channels["entity-mention"].annotationItems,2);assert.equal(r.channels["clause-relation"].annotatedPropositions,1);assert.equal(r.channels["event-participant"].unannotatedPropositions,1);});
test("distinguishes fully annotated, partially annotated and empty propositions",()=>{const full=proposition("full",{frame:{frame:{},operatorPairs:[{}]},entityMentions:[{}],eventParticipants:[{}],clauseRelations:[{}],participantConcordances:[{}]});const partial=proposition("partial",{entityMentions:[{}]});const r=auditMultilingualInterpretationCoverage({ledger:ledger([full,partial,proposition("empty")])});assert.equal(r.counts.propositionsWithAllChannelsAnnotated,1);assert.equal(r.counts.propositionsWithPartialChannelAnnotations,1);assert.equal(r.counts.propositionsWithNoChannelAnnotations,1);});
test("deduplicates exact evidence spans but retains separate proposition coverage",()=>{const p1=proposition("p1",{entityMentions:[{evidence:ev(0,1)}]});const p2=proposition("p2",{entityMentions:[{evidence:ev(0,1)}]});const r=auditMultilingualInterpretationCoverage({ledger:ledger([p1,p2])});assert.equal(r.counts.distinctEvidenceSpans,1);assert.equal(r.counts.propositions,2);});
test("preserves relation IDs in deterministic order",()=>{const r=auditMultilingualInterpretationCoverage({ledger:ledger([proposition("p1",{clauseRelations:[{relationId:"z"},{relationId:"a"}]})])});assert.deepEqual(r.propositions[0].relationIds,["a","z"]);});
test("rejects duplicate proposition identifiers",()=>{assert.throws(()=>auditMultilingualInterpretationCoverage({ledger:ledger([proposition("p"),proposition("p")])}));});
test("handles empty document ledgers without division by zero",()=>{const r=auditMultilingualInterpretationCoverage({ledger:ledger([])});assert.equal(r.counts.propositions,0);assert.equal(r.channels["operator-pair"].coverageRatio,0);});

test("reports human and synthetic provenance separately without mixing them",()=>{const r=auditMultilingualInterpretationCoverage({ledger:ledger([], {syntheticEntityMentions:3,humanAuthoredEntityMentions:2,syntheticEventParticipants:4,humanAuthoredEventParticipants:1})});assert.deepEqual(r.provenance.entityMentions,{synthetic:3,humanAuthored:2});assert.deepEqual(r.provenance.eventParticipants,{synthetic:4,humanAuthored:1});});
test("rejects malformed provenance counters",()=>{assert.throws(()=>auditMultilingualInterpretationCoverage({ledger:ledger([],{syntheticEntityMentions:-1})}));});

test("rejects aggregate counters that disagree with proposition annotations",()=>{
 const base=ledger([proposition("p1",{entityMentions:[{}]})]);
 assert.throws(()=>auditMultilingualInterpretationCoverage({ledger:{...base,counts:{...base.counts,entityMentions:0}}}));
 assert.throws(()=>auditMultilingualInterpretationCoverage({ledger:{...base,counts:{...base.counts,propositions:2}}}));
});
test("rejects missing aggregate counters rather than reporting partial integrity",()=>{
 const base=ledger([]);
 const {operatorPairs,...counts}=base.counts;
 assert.throws(()=>auditMultilingualInterpretationCoverage({ledger:{...base,counts}}));
});

test("rejects provenance counters that do not match entity and event annotations",()=>{
 const entity=proposition("entity",{entityMentions:[{annotationOrigin:"synthetic-test"}]});
 const entityLedger=ledger([entity]);
 assert.equal(entityLedger.counts.syntheticEntityMentions,0);
 assert.throws(()=>auditMultilingualInterpretationCoverage({ledger:entityLedger}),/conteos agregados no coinciden/u);
 const event=proposition("event",{eventParticipants:[{annotationOrigins:["human-authored","synthetic-test"]}]});
 const eventLedger=ledger([event]);
 assert.throws(()=>auditMultilingualInterpretationCoverage({ledger:eventLedger}),/conteos agregados no coinciden/u);
});
test("accepts provenance counters when they exactly match ledger annotations",()=>{
 const entity=proposition("entity",{entityMentions:[{annotationOrigin:"human-authored"},{annotationOrigin:"synthetic-test"}]});
 const event=proposition("event",{eventParticipants:[{annotationOrigins:["human-authored"]},{annotationOrigins:["human-authored","synthetic-test"]}]});
 const value=ledger([entity,event],{syntheticEntityMentions:1,humanAuthoredEntityMentions:1,syntheticEventParticipants:1,humanAuthoredEventParticipants:1});
 const report=auditMultilingualInterpretationCoverage({ledger:value});
 assert.deepEqual(report.provenance.entityMentions,{synthetic:1,humanAuthored:1});
 assert.deepEqual(report.provenance.eventParticipants,{synthetic:1,humanAuthored:1});
});
