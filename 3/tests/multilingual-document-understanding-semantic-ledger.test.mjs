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
  propositionId:"prop1",propositionEvidence:ev(0,snapshot.text.length),frame:{propositionId:"prop1",participants:[]},operatorPairs:[],operatorCues:[]
 }],counts:{propositions:1,expressedParticipants:0,operatorPairs:0,propositionsWithOperatorPairs:0}},
 eventParticipants:{version:"0.1.0",...base,links:[],counts:{links:0,eventEntityLinks:0,entityDependencyLinks:0,unmatchedEventLinks:0,unmatchedDependencyLinks:0,ambiguousLinks:0,syntheticLinks:0,humanAuthoredLinks:0}},
 concordance:{version:"0.1.0",...base,language:"es",concordances:[],
  counts:{concordances:0,eventParticipants:0,expressedFrameParticipants:0,unmatchedEventParticipants:0,unmatchedFrameParticipants:0,ambiguousConcordances:0,sameRoleLabels:0,differentRoleLabels:0,syntheticConcordances:0,humanAuthoredConcordances:0}}
});

test("adds the audited proposition/entity/frame ledger to the full-document report when supplied",()=>{
 const report=understandMultilingualDocument(snapshot,{semanticAnnotations:semanticAnnotations()});
 assert.ok(report.interpretationLedger);
 assert.equal(report.interpretationStatus,"audited-annotation-ledger-composed-review-pending");
 assert.equal(report.interpretationLedger.propositions.length,1);
 assert.equal(report.interpretationLedger.propositions[0].entityMentions.length,1);
 assert.equal(report.interpretationLedger.counts.syntheticEntityMentions,1);
 assert.equal(report.counts.annotatedPropositions,1);
 assert.equal(report.counts.annotatedEntityMentions,1);
 assert.equal(report.counts.annotatedEventParticipants,0);
 assert.equal(report.counts.fullyAnnotatedPropositions,0);
 assert.equal(report.counts.propositionsWithMissingChannels,1);
 assert.equal(report.counts.annotationCompletionTasks,5);
 assert.equal(report.annotationCompletionQueue.counts.total,5);
 assert.equal(report.annotationCompletionQueue.counts.byChannel["event-participants"],1);
 assert.equal(report.annotationCompletionQueue.counts.byChannel["operator-cues"],1);
 assert.ok(report.annotationCompletionQueue.tasks.every(task=>task.status==="annotation-needed" && task.evidence.documentId==="d" && task.evidence.revision===1));
 assert.ok(report.interpretationLedger.propositions[0].missingAnnotationChannels.includes("event-participants"));
});

test("does not invent a semantic ledger when no audited annotations are supplied",()=>{
 const report=understandMultilingualDocument(snapshot);
 assert.equal(report.interpretationLedger,undefined);
 assert.equal(report.interpretationStatus,"surface-evidence-collected-semantic-resolution-pending");
 assert.equal(report.counts.annotatedPropositions,0);
 assert.equal(report.counts.propositionsWithMissingChannels,0);
 assert.equal(report.annotationCompletionQueue,undefined);
 assert.equal(report.counts.annotationCompletionTasks,0);
});

test("rejects an annotation ledger from another document revision",()=>{
 const bundle=semanticAnnotations();
 bundle.entities.revision=2;
 assert.throws(()=>understandMultilingualDocument(snapshot,{semanticAnnotations:bundle}),
  /mismo snapshot|revisión|proyecto/u);
});

test("carries audited semantic ledgers into project-level document results and aggregates real coverage",()=>{
 const second={...snapshot,documentId:"d2",revision:2,text:"Luis espera."};
 const report=understandMultilingualProject({projectId:"p",documents:[
  {snapshot,semanticAnnotations:semanticAnnotations()},
  {snapshot:second}
 ]});
 assert.equal(report.counts.annotatedDocuments,1);
 assert.equal(report.counts.annotatedPropositions,1);
 assert.equal(report.counts.annotatedEntityMentions,1);
 assert.equal(report.counts.annotatedEntities,1);
 assert.equal(report.counts.annotatedEventParticipants,0);
 assert.equal(report.counts.annotationCompletionTasks,5);
 assert.equal(report.counts.annotationTasksByChannel["event-participants"],1);
 assert.equal(report.counts.annotationTasksByChannel["operator-cues"],1);
 assert.equal(report.documents[0].annotationCompletionQueue.tasks.length,5);
 assert.equal(report.documents[0].interpretationLedger.propositions[0].entityMentions[0].entityId,"ana");
 assert.equal(report.documents[1].interpretationLedger,undefined);
});

test("rejects inconsistent upstream aggregate counters instead of publishing a misleading ledger",()=>{
 const bundle=semanticAnnotations();
 bundle.entities.counts.mentions=2;
 assert.throws(()=>understandMultilingualDocument(snapshot,{semanticAnnotations:bundle}),
  /contadores o identificadores de menciones de entidad no coinciden/u);
});

test("rejects clause graph nodes that refer to another snapshot instead of merging their evidence",()=>{
 const bundle=semanticAnnotations();
 bundle.clauseGraph.documentId="other-document";
 assert.throws(()=>understandMultilingualDocument(snapshot,{semanticAnnotations:bundle}),/mismo snapshot/u);
});

test("preserves absent operator and annotation channels without filling them",()=>{
 const report=understandMultilingualDocument(snapshot,{semanticAnnotations:semanticAnnotations()});
 const proposition=report.interpretationLedger.propositions[0];
 assert.equal(proposition.annotationCoverage.predicateFrame,true);
 assert.equal(proposition.annotationCoverage.entityMentions,true);
 assert.equal(proposition.annotationCoverage.eventParticipants,false);
 assert.equal(proposition.annotationCoverage.operatorCues,false);
 assert.equal(report.interpretationLedger.coverage.channels.entityMentions,1);
 assert.equal(report.interpretationLedger.coverage.channels.eventParticipants,0);
 assert.ok(proposition.missingAnnotationChannels.includes("clause-relations"));
 assert.ok(proposition.missingAnnotationChannels.includes("operator-cues"));
});
