import test from "node:test";
import assert from "node:assert/strict";
import {auditMultilingualInterpretationCoverage} from "../dist/multilingual-interpretation-coverage-audit.js";
const ev=(start,end,excerpt="x")=>({projectId:"p",documentId:"d",revision:1,start,end,excerpt});
const ledger=(propositions,counts={})=>({version:"0.1.0",projectId:"p",documentId:"d",revision:1,language:"es",propositions,counts:{propositions:propositions.length,entityMentions:propositions.reduce((n,p)=>n+(p.entityMentions?.length??0),0),eventParticipants:propositions.reduce((n,p)=>n+(p.eventParticipants?.length??0),0),participantConcordances:propositions.reduce((n,p)=>n+(p.participantConcordances?.length??0),0),operatorPairs:propositions.reduce((n,p)=>n+(p.frame?.operatorPairs?.length??0),0),propositionsWithOperators:propositions.filter(p=>(p.frame?.operatorPairs?.length??0)>0).length,syntheticEntityMentions:propositions.reduce((n,p)=>n+(p.entityMentions??[]).filter(m=>m.annotationOrigin==="synthetic-test").length,0),
humanAuthoredEntityMentions:propositions.reduce((n,p)=>n+(p.entityMentions??[]).filter(m=>m.annotationOrigin==="human-authored").length,0),
syntheticEventParticipants:propositions.reduce((n,p)=>n+(p.eventParticipants??[]).filter(e=>e.annotationOrigins?.includes("synthetic-test")).length,0),
humanAuthoredEventParticipants:propositions.reduce((n,p)=>n+(p.eventParticipants??[]).filter(e=>e.annotationOrigins?.length>0&&e.annotationOrigins.every(o=>o==="human-authored")).length,0),...counts}});
const proposition=(id,overrides={})=>({propositionId:id,evidence:ev(0,1),frame:{frame:null,operatorPairs:[]},entityMentions:[],eventParticipants:[],clauseRelations:[],participantConcordances:[],...overrides});
test("reports empty channels as missing annotation, not semantic absence",()=>{const r=auditMultilingualInterpretationCoverage({ledger:ledger([proposition("p1")] )});assert.equal(r.counts.propositionsWithNoChannelAnnotations,1);assert.equal(r.propositions[0].channels["entity-mention"],"no-annotation");assert.ok(r.limitations.some(x=>x.includes("no indica ausencia")));});
test("counts per-channel annotation coverage independently",()=>{const r=auditMultilingualInterpretationCoverage({ledger:ledger([proposition("p1",{frame:{frame:{},operatorPairs:[{}]},entityMentions:[{annotationOrigin:"synthetic-test"},{annotationOrigin:"synthetic-test"}],clauseRelations:[{relationId:"r1"}]})])});assert.equal(r.channels["predicate-frame"].coverageRatio,1);assert.equal(r.channels["entity-mention"].annotationItems,2);assert.equal(r.channels["clause-relation"].annotatedPropositions,1);assert.equal(r.channels["event-participant"].unannotatedPropositions,1);});
test("distinguishes fully annotated, partially annotated and empty propositions",()=>{const full=proposition("full",{frame:{frame:{},operatorPairs:[{}]},entityMentions:[{annotationOrigin:"synthetic-test"}],eventParticipants:[{annotationOrigins:["synthetic-test"]}],clauseRelations:[{}],participantConcordances:[{}]});const partial=proposition("partial",{entityMentions:[{annotationOrigin:"synthetic-test"}]});const r=auditMultilingualInterpretationCoverage({ledger:ledger([full,partial,proposition("empty")])});assert.equal(r.counts.propositionsWithAllChannelsAnnotated,1);assert.equal(r.counts.propositionsWithPartialChannelAnnotations,1);assert.equal(r.counts.propositionsWithNoChannelAnnotations,1);});
test("deduplicates exact evidence spans but retains separate proposition coverage",()=>{const p1=proposition("p1",{entityMentions:[{evidence:ev(0,1),annotationOrigin:"synthetic-test"}]});const p2=proposition("p2",{entityMentions:[{evidence:ev(0,1),annotationOrigin:"synthetic-test"}]});const r=auditMultilingualInterpretationCoverage({ledger:ledger([p1,p2])});assert.equal(r.counts.distinctEvidenceSpans,1);assert.equal(r.counts.propositions,2);});
test("preserves relation IDs in deterministic order",()=>{const r=auditMultilingualInterpretationCoverage({ledger:ledger([proposition("p1",{clauseRelations:[{relationId:"z"},{relationId:"a"}]})])});assert.deepEqual(r.propositions[0].relationIds,["a","z"]);});
test("rejects duplicate proposition identifiers",()=>{assert.throws(()=>auditMultilingualInterpretationCoverage({ledger:ledger([proposition("p"),proposition("p")])}));});
test("handles empty document ledgers without division by zero",()=>{const r=auditMultilingualInterpretationCoverage({ledger:ledger([])});assert.equal(r.counts.propositions,0);assert.equal(r.channels["operator-pair"].coverageRatio,0);});

test("reports human and synthetic provenance from the actual annotations",()=>{const p=proposition("p",{entityMentions:[{annotationOrigin:"synthetic-test"},{annotationOrigin:"human-authored"}],eventParticipants:[{annotationOrigins:["human-authored"]},{annotationOrigins:["human-authored","synthetic-test"]}]});const r=auditMultilingualInterpretationCoverage({ledger:ledger([p])});assert.deepEqual(r.provenance.entityMentions,{synthetic:1,humanAuthored:1});assert.deepEqual(r.provenance.eventParticipants,{synthetic:1,humanAuthored:1});});
test("rejects malformed provenance counters",()=>{assert.throws(()=>auditMultilingualInterpretationCoverage({ledger:ledger([],{syntheticEntityMentions:-1})}));});

test("rejects aggregate counters that disagree with proposition annotations",()=>{
 const base=ledger([proposition("p1",{entityMentions:[{annotationOrigin:"synthetic-test"}]})]);
 assert.throws(()=>auditMultilingualInterpretationCoverage({ledger:{...base,counts:{...base.counts,entityMentions:0}}}));
 assert.throws(()=>auditMultilingualInterpretationCoverage({ledger:{...base,counts:{...base.counts,propositions:2}}}));
});
test("rejects missing aggregate counters rather than reporting partial integrity",()=>{
 const base=ledger([]);
 const {operatorPairs,...counts}=base.counts;
 assert.throws(()=>auditMultilingualInterpretationCoverage({ledger:{...base,counts}}));
});

test("rejects entity annotations without recognized provenance",()=>{
 for(const annotationOrigin of [undefined,"unknown",""]) {
  const mention=annotationOrigin===undefined?{}:{annotationOrigin};
  const p=proposition("p",{entityMentions:[mention]});
  assert.throws(()=>auditMultilingualInterpretationCoverage({ledger:ledger([p])}),/procedencia válida/u);
 }
});
test("rejects event participants with missing, unknown, empty or duplicate provenance",()=>{
 for(const annotationOrigins of [undefined,[],["unknown"],["human-authored","human-authored"]]) {
  const participant=annotationOrigins===undefined?{}:{annotationOrigins};
  const p=proposition("p",{eventParticipants:[participant]});
  assert.throws(()=>auditMultilingualInterpretationCoverage({ledger:ledger([p])}),/procedencia válida/u);
 }
});
test("rejects provenance aggregate counters forged independently of annotations",()=>{
 const entity=proposition("p",{entityMentions:[{annotationOrigin:"synthetic-test"}]});
 assert.throws(()=>auditMultilingualInterpretationCoverage({ledger:ledger([entity],{humanAuthoredEntityMentions:1,syntheticEntityMentions:0})}),/conteos agregados no coinciden/u);
 const event=proposition("e",{eventParticipants:[{annotationOrigins:["human-authored","synthetic-test"]}]});
 assert.throws(()=>auditMultilingualInterpretationCoverage({ledger:ledger([event],{syntheticEventParticipants:0,humanAuthoredEventParticipants:1})}),/conteos agregados no coinciden/u);
});
