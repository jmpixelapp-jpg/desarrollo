import test from "node:test";
import assert from "node:assert/strict";
import { understandMultilingualDocument } from "../dist/multilingual-document-understanding.js";
import { understandMultilingualProject } from "../dist/multilingual-project-understanding.js";

const base={projectId:"p",documentId:"d",revision:1};
const snapshot={...base,language:"es",text:"Ana abre la puerta.",sourceFormat:"txt"};
const ev=(start,end)=>({...base,start,end,excerpt:snapshot.text.slice(start,end)});
const semanticAnnotations=()=>({
 clauseGraph:{version:"0.1.0",...base,language:"es",propositionIds:["prop1"],relations:[],
  roots:["prop1"],unreachablePropositionIds:[],isolatedPropositionIds:["prop1"],cycles:[],
  counts:{propositions:1,relations:0,roots:1,unreachable:0,isolated:1,cyclicComponents:0,propositionsInCycles:0}},
 entities:{version:"0.1.0",...base,propositionEntityLinks:[{
  mentionId:"m1",propositionId:"prop1",entityId:"ana",evidence:ev(0,3),annotationOrigin:"synthetic-test"
 }],counts:{mentions:1,entities:1,syntheticMentions:1,humanAuthoredMentions:0}},
 propositionFrames:{version:"0.1.0",...base,language:"es",propositions:[{
  propositionId:"prop1",propositionEvidence:ev(0,19),frame:{propositionId:"prop1",participants:[]},operatorPairs:[]
 }],counts:{propositions:1,expressedParticipants:0,operatorPairs:0,propositionsWithOperatorPairs:0}},
 eventParticipants:{version:"0.1.0",...base,links:[],counts:{links:0,eventEntityLinks:0,entityDependencyLinks:0,unmatchedEventLinks:0,unmatchedDependencyLinks:0,ambiguousLinks:0,syntheticLinks:0,humanAuthoredLinks:0}},
 concordance:{version:"0.1.0",...base,language:"es",concordances:[],
  counts:{concordances:0,eventParticipants:0,expressedFrameParticipants:0,unmatchedEventParticipants:0,unmatchedFrameParticipants:0,ambiguousConcordances:0,sameRoleLabels:0,differentRoleLabels:0,syntheticConcordances:0,humanAuthoredConcordances:0}}
});

test("adds the audited proposition/entity/frame ledger to the full-document report when supplied",()=>{
 const report=understandMultilingualDocument(snapshot,{semanticAnnotations:semanticAnnotations()});
 assert.ok(report.interpretationLedger);
 assert.equal(report.interpretationLedger.propositions.length,1);
 assert.equal(report.interpretationLedger.propositions[0].entityMentions.length,1);
 assert.equal(report.interpretationLedger.counts.syntheticEntityMentions,1);
 assert.equal(report.counts.annotatedPropositions,1);
 assert.equal(report.counts.annotatedEntityMentions,1);
 assert.equal(report.counts.annotatedEventParticipants,0);
});

test("does not invent a semantic ledger when no audited annotations are supplied",()=>{
 const report=understandMultilingualDocument(snapshot);
 assert.equal(report.interpretationLedger,undefined);
 assert.equal(report.counts.annotatedPropositions,0);
});

test("rejects an annotation ledger from another document revision",()=>{
 const bundle=semanticAnnotations();
 bundle.entities.revision=2;
 assert.throws(()=>understandMultilingualDocument(snapshot,{semanticAnnotations:bundle}),
  /mismo snapshot|revisión|proyecto/u);
});

test("carries audited semantic ledgers into project-level document results",()=>{
 const report=understandMultilingualProject({projectId:"p",documents:[{
  snapshot,semanticAnnotations:semanticAnnotations()
 }]});
 assert.equal(report.counts.annotatedDocuments,1);
 assert.equal(report.counts.annotatedPropositions,1);
 assert.equal(report.documents[0].interpretationLedger.propositions[0].entityMentions[0].entityId,"ana");
});

test("rejects inconsistent upstream aggregate counters instead of publishing a misleading ledger",()=>{
 const bundle=semanticAnnotations();
 bundle.entities.counts.mentions=2;
 assert.throws(()=>understandMultilingualDocument(snapshot,{semanticAnnotations:bundle}),/Contador inconsistente en menciones de entidad/u);
});
