import test from "node:test";
import assert from "node:assert/strict";
import {buildMultilingualDocumentInterpretationLedger,buildMultilingualAnnotationCompletionQueue,reconcileMultilingualAnnotationSubmissions} from "../dist/multilingual-document-interpretation-ledger.js";
const base={projectId:"p",documentId:"d",revision:1};
const snapshot={...base,language:"es",text:"Ana abre la puerta.",sourceFormat:"txt"};
const ev=(start,end)=>({...base,start,end,excerpt:snapshot.text.slice(start,end)});
const proposition={propositionId:"prop1",propositionEvidence:ev(0,19),frame:{propositionId:"prop1",participants:[]},operatorPairs:[]};
const input=()=>({snapshot,clauseGraph:{version:"0.1.0",...base,language:"es",propositionIds:["prop1"],relations:[],roots:["prop1"],unreachablePropositionIds:[],isolatedPropositionIds:["prop1"],cycles:[],counts:{propositions:1,relations:0,roots:1,unreachable:0,isolated:1,cyclicComponents:0,propositionsInCycles:0}},
 entities:{version:"0.1.0",...base,propositionEntityLinks:[{mentionId:"m1",propositionId:"prop1",entityId:"e1",evidence:ev(0,3),annotationOrigin:"synthetic-test"}],counts:{mentions:1,entities:1,syntheticMentions:1,humanAuthoredMentions:0}},
 propositionFrames:{version:"0.1.0",...base,language:"es",propositions:[{...proposition,operatorPairs:[...proposition.operatorPairs]}],counts:{propositions:1,expressedParticipants:0,operatorPairs:0,propositionsWithOperatorPairs:0}},
 eventParticipants:{version:"0.1.0",...base,links:[],counts:{links:0,syntheticLinks:0,humanAuthoredLinks:0}},
 concordance:{version:"0.1.0",...base,language:"es",concordances:[],counts:{concordances:0,sameRoleLabels:0,differentRoleLabels:0}}});
test("assembles one proposition with its entity mention",()=>{const r=buildMultilingualDocumentInterpretationLedger(input());assert.equal(r.propositions.length,1);assert.equal(r.propositions[0].entityMentions.length,1);});
test("preserves clause graph roots and cycles",()=>{const x=input();x.clauseGraph.roots=["prop1"];x.clauseGraph.cycles=[{propositionIds:["prop1"],relationIds:["r1"],status:"structural-cycle-review-only"}];x.clauseGraph.counts.cyclicComponents=1;x.clauseGraph.counts.propositionsInCycles=1;const r=buildMultilingualDocumentInterpretationLedger(x);assert.equal(r.graph.cycles.length,1);});
test("rejects reports from another revision",()=>{const x=input();x.entities.revision=2;assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x));});
test("rejects frame graph inventory mismatch",()=>{const x=input();x.clauseGraph.propositionIds=[];assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x));});
test("rejects entity evidence not matching snapshot",()=>{const x=input();x.entities.propositionEntityLinks[0].evidence={...ev(0,3),excerpt:"ZZZ"};assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x));});
test("rejects event participant with unknown proposition",()=>{const x=input();x.eventParticipants.links=[{eventId:"e",propositionId:"missing",eventEvidence:ev(0,19),mentionEvidence:ev(0,3)}];assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x));});
test("rejects concordance with evidence outside snapshot",()=>{const x=input();x.concordance.concordances=[{propositionId:"prop1",mentionEvidence:{...ev(0,3),revision:4}}];assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x));});
test("retains operator pair count",()=>{const x=input();x.propositionFrames.propositions[0].operatorPairs=[{id:"op1"}];x.propositionFrames.counts.operatorPairs=1;x.propositionFrames.counts.propositionsWithOperatorPairs=1;const r=buildMultilingualDocumentInterpretationLedger(x);assert.equal(r.counts.operatorPairs,1);});
test("keeps synthetic provenance visible in aggregate counts",()=>{const r=buildMultilingualDocumentInterpretationLedger(input());assert.equal(r.counts.syntheticEntityMentions,1);assert.equal(r.counts.humanAuthoredEntityMentions,0);});
test("does not invent event participants when none are annotated",()=>{const r=buildMultilingualDocumentInterpretationLedger(input());assert.equal(r.propositions[0].eventParticipants.length,0);});

test("rejects entity aggregate counts that disagree with source rows",()=>{
 const x=input();x.entities.counts.mentions=2;
 assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/contadores o identificadores/);
});
test("rejects duplicate entity mention identifiers at ledger boundary",()=>{
 const x=input();x.entities.propositionEntityLinks.push({...x.entities.propositionEntityLinks[0],entityId:"e2"});
 x.entities.counts.mentions=2;x.entities.counts.entities=2;x.entities.counts.syntheticMentions=2;
 assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/contadores o identificadores/);
});
test("rejects operator aggregate counts that disagree with proposition rows",()=>{
 const x=input();x.propositionFrames.propositions[0].operatorPairs=[{id:"op1"}];
 assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/contadores de marcos/);
});
test("rejects event participant aggregate counts that disagree with source rows",()=>{
 const x=input();x.eventParticipants.counts.links=1;
 assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/contadores de participantes/);
});
test("rejects concordance aggregate counts that disagree with source rows",()=>{
 const x=input();x.concordance.counts.concordances=1;
 assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/contadores de concordancia/);
});
test("rejects duplicate clause relation identifiers before ledger composition",()=>{
 const x=input();x.clauseGraph.relations=[{relationId:"r1"},{relationId:"r1"}];x.clauseGraph.counts.relations=2;
 assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/identificadores de relaciones/);
});

test("reports missing annotation channels per proposition without filling them",()=>{
 const r=buildMultilingualDocumentInterpretationLedger(input());
 const p=r.propositions[0];
 assert.deepEqual(p.annotationCoverage,{predicateFrame:true,entityMentions:true,eventParticipants:false,clauseRelations:false,participantConcordances:false,operatorPairs:false,operatorCues:false});
 assert.deepEqual(p.missingAnnotationChannels,["event-participants","clause-relations","participant-concordances","operator-pairs","operator-cues"]);
});
test("reports explicitly present operator and clause channels",()=>{
 const x=input();
 x.propositionFrames.propositions[0].operatorPairs=[{id:"op1"}];
 x.propositionFrames.propositions[0].operatorCues=[{id:"cue1"}];
 x.propositionFrames.counts.operatorPairs=1;
 x.propositionFrames.counts.propositionsWithOperatorPairs=1;
 x.clauseGraph.relations=[{relationId:"r1",headPropositionId:"prop1",dependentPropositionId:"prop1",relationEvidence:ev(0,3)}];
 x.clauseGraph.counts.relations=1;
 const r=buildMultilingualDocumentInterpretationLedger(x);
 const p=r.propositions[0];
 assert.equal(p.annotationCoverage.operatorPairs,true);
 assert.equal(p.annotationCoverage.operatorCues,true);
 assert.equal(p.annotationCoverage.clauseRelations,true);
 assert.ok(!p.missingAnnotationChannels.includes("operator-pairs"));
 assert.ok(!p.missingAnnotationChannels.includes("clause-relations"));
});

test("summarizes annotation coverage across the document without treating gaps as negative findings",()=>{
 const r=buildMultilingualDocumentInterpretationLedger(input());
 assert.deepEqual(r.coverage,{propositions:1,fullyAnnotatedPropositions:0,propositionsWithMissingChannels:1,
  channels:{predicateFrame:1,entityMentions:1,eventParticipants:0,clauseRelations:0,participantConcordances:0,operatorPairs:0,operatorCues:0}});
});
test("counts a proposition as fully annotated only when every channel is present",()=>{
 const x=input();
 x.eventParticipants.links=[{eventId:"ev1",propositionId:"prop1",eventEvidence:ev(4,8),mentionEvidence:ev(0,3),annotationOrigins:["human-authored"]}];
 x.eventParticipants.counts.links=1;
 x.eventParticipants.counts.syntheticLinks=0;
 x.eventParticipants.counts.humanAuthoredLinks=1;
 x.clauseGraph.relations=[{relationId:"r1",headPropositionId:"prop1",dependentPropositionId:"prop1",relationEvidence:ev(8,11)}];x.clauseGraph.counts.relations=1;
 x.concordance.concordances=[{propositionId:"prop1",mentionEvidence:ev(0,3),roleLabelComparison:"same-label"}];
 x.concordance.counts.concordances=1;x.concordance.counts.sameRoleLabels=1;
 x.propositionFrames.propositions[0].operatorPairs=[{id:"op1"}];
 x.propositionFrames.propositions[0].operatorCues=[{id:"cue1"}];
 x.propositionFrames.counts.operatorPairs=1;x.propositionFrames.counts.propositionsWithOperatorPairs=1;
 const r=buildMultilingualDocumentInterpretationLedger(x);
 assert.equal(r.coverage.fullyAnnotatedPropositions,1);
 assert.equal(r.coverage.propositionsWithMissingChannels,0);
});

test("creates deterministic annotation tasks from proposition coverage gaps",()=>{
 const ledger=buildMultilingualDocumentInterpretationLedger(input());
 const queue=buildMultilingualAnnotationCompletionQueue(ledger);
 assert.equal(queue.counts.total,5);
 assert.equal(queue.tasks.length,5);
 assert.equal(queue.tasks[0].propositionId,"prop1");
 assert.equal(queue.tasks[0].status,"annotation-needed");
 assert.equal(queue.tasks[0].reason,"channel-not-present-in-source-reports");
 assert.deepEqual(queue.counts.byChannel,{"entity-mentions":0,"event-participants":1,"clause-relations":1,"participant-concordances":1,"operator-pairs":1,"operator-cues":1});
 assert.deepEqual(queue.tasks.map(t=>t.channel),["clause-relations","event-participants","operator-cues","operator-pairs","participant-concordances"]);
 assert.equal(queue.tasks[0].evidence.excerpt,snapshot.text);
});
test("does not create annotation tasks for a fully covered proposition",()=>{
 const x=input();
 x.eventParticipants.links=[{eventId:"ev1",propositionId:"prop1",eventEvidence:ev(4,8),mentionEvidence:ev(0,3),annotationOrigins:["human-authored"]}];
 x.eventParticipants.counts.links=1;x.eventParticipants.counts.humanAuthoredLinks=1;
 x.clauseGraph.relations=[{relationId:"r1",headPropositionId:"prop1",dependentPropositionId:"prop1",relationEvidence:ev(8,11)}];x.clauseGraph.counts.relations=1;
 x.concordance.concordances=[{propositionId:"prop1",mentionEvidence:ev(0,3),roleLabelComparison:"same-label"}];
 x.concordance.counts.concordances=1;x.concordance.counts.sameRoleLabels=1;
 x.propositionFrames.propositions[0].operatorPairs=[{id:"op1"}];
 x.propositionFrames.propositions[0].operatorCues=[{id:"cue1"}];
 x.propositionFrames.counts.operatorPairs=1;x.propositionFrames.counts.propositionsWithOperatorPairs=1;
 const queue=buildMultilingualAnnotationCompletionQueue(buildMultilingualDocumentInterpretationLedger(x));
 assert.equal(queue.counts.total,0);
 assert.deepEqual(queue.tasks,[]);
});
test("rejects duplicate proposition IDs in a manually altered ledger",()=>{
 const ledger=buildMultilingualDocumentInterpretationLedger(input());
 assert.throws(()=>buildMultilingualAnnotationCompletionQueue({...ledger,propositions:[...ledger.propositions,...ledger.propositions]}),/IDs de proposición/);
});

test("rejects completion queues when missing channels contradict the coverage map",()=>{
 const ledger=buildMultilingualDocumentInterpretationLedger(input());
 const p=ledger.propositions[0];
 const altered={...ledger,propositions:[{...p,missingAnnotationChannels:[]}]};
 assert.throws(()=>buildMultilingualAnnotationCompletionQueue(altered),/no coinciden con la cobertura/);
});
test("rejects completion queues with incomplete channel coverage maps",()=>{
 const ledger=buildMultilingualDocumentInterpretationLedger(input());
 const p=ledger.propositions[0];
 const coverage={...p.annotationCoverage};delete coverage.operatorCues;
 const altered={...ledger,propositions:[{...p,annotationCoverage:coverage}]};
 assert.throws(()=>buildMultilingualAnnotationCompletionQueue(altered),/valores booleanos/);
});

test("reconciles submitted evidence while keeping review status pending",()=>{
 const queue=buildMultilingualAnnotationCompletionQueue(buildMultilingualDocumentInterpretationLedger(input()));
 const task=queue.tasks[0];
 const progress=reconcileMultilingualAnnotationSubmissions(queue,[{
  taskId:task.taskId,annotationId:"ann-1",annotatorReference:"reviewer-a",evidence:ev(0,3)
 }]);
 const submitted=progress.tasks.find(t=>t.taskId===task.taskId);
 assert.equal(submitted.status,"evidence-submitted-awaiting-review");
 assert.equal(submitted.submissionCount,1);
 assert.deepEqual(submitted.annotatorReferences,["reviewer-a"]);
 assert.deepEqual(submitted.submissions,[{annotationId:"ann-1",annotatorReference:"reviewer-a",evidence:ev(0,3)}]);
 assert.equal(progress.counts.tasksAwaitingReview,1);
 assert.equal(progress.counts.tasksAwaitingAnnotation,4);
});
test("rejects annotation evidence outside its proposition context",()=>{
 const queue=buildMultilingualAnnotationCompletionQueue(buildMultilingualDocumentInterpretationLedger(input()));
 const task=queue.tasks[0];
 const narrowed={...queue,tasks:queue.tasks.map(item=>item.taskId===task.taskId?{...item,evidence:ev(5,19)}:item)};
 assert.throws(()=>reconcileMultilingualAnnotationSubmissions(narrowed,[{
  taskId:task.taskId,annotationId:"ann-outside",annotatorReference:"reviewer-a",evidence:ev(0,3)
 }]),/no coincide exactamente/u);
});
test("rejects submission receipts for unknown tasks and duplicate annotation IDs",()=>{
 const queue=buildMultilingualAnnotationCompletionQueue(buildMultilingualDocumentInterpretationLedger(input()));
 const task=queue.tasks[0];
 assert.throws(()=>reconcileMultilingualAnnotationSubmissions(queue,[{
  taskId:"unknown",annotationId:"ann-1",annotatorReference:"reviewer-a",evidence:ev(0,3)
 }]),/sin tarea correspondiente/u);
 assert.throws(()=>reconcileMultilingualAnnotationSubmissions(queue,[
  {taskId:task.taskId,annotationId:"ann-1",annotatorReference:"reviewer-a",evidence:ev(0,3)},
  {taskId:task.taskId,annotationId:"ann-1",annotatorReference:"reviewer-b",evidence:ev(4,8)}
 ]),/annotationId duplicado/u);
 const progress=reconcileMultilingualAnnotationSubmissions(queue,[
  {taskId:task.taskId,annotationId:"ann-b",annotatorReference:"reviewer-b",evidence:ev(4,8)},
  {taskId:task.taskId,annotationId:"ann-a",annotatorReference:"reviewer-a",evidence:ev(0,3)}
 ]);
 assert.deepEqual(progress.tasks.find(t=>t.taskId===task.taskId).submissions.map(s=>s.annotationId),["ann-a","ann-b"]);
});

test("rejects fractional UTF-16 offsets in submitted evidence",()=>{
 const queue=buildMultilingualAnnotationCompletionQueue(buildMultilingualDocumentInterpretationLedger(input()));
 const task=queue.tasks[0];
 assert.throws(()=>reconcileMultilingualAnnotationSubmissions(queue,[{
  taskId:task.taskId,annotationId:"ann-fractional",annotatorReference:"reviewer-a",
  evidence:{...ev(0,3),start:0.5,end:3.5}
 }]),/no coincide exactamente/u);
});
test("rejects proposition context whose span length disagrees with its excerpt",()=>{
 const ledger=buildMultilingualDocumentInterpretationLedger(input());
 const proposition=ledger.propositions[0];
 assert.throws(()=>buildMultilingualAnnotationCompletionQueue({...ledger,propositions:[{
  ...proposition,evidence:{...proposition.evidence,end:proposition.evidence.end-1}
 }]}),/evidencia o los canales pendientes/u);
});

test("rejects clause graph aggregate counters that disagree with source collections",()=>{
 const x=input();x.clauseGraph.counts.roots=0;
 assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/contadores del grafo de cláusulas/u);
});
test("rejects duplicate proposition IDs in the clause graph even when frame cardinality matches",()=>{
 const x=input();x.clauseGraph.propositionIds=["prop1","prop1"];
 x.clauseGraph.counts.propositions=2;
 assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/IDs de nodos, raíces y subconjuntos/u);
});
test("rejects graph cycle metrics that undercount unique propositions in cycles",()=>{
 const x=input();x.clauseGraph.cycles=[{propositionIds:["prop1"],relationIds:["r1"],status:"structural-cycle-review-only"}];
 x.clauseGraph.counts.cyclicComponents=1;x.clauseGraph.counts.propositionsInCycles=0;
 assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/contadores del grafo de cláusulas/u);
});

test("rejects graph roots and subsets that reference absent propositions",()=>{
 const x=input();x.clauseGraph.roots=["missing"];x.clauseGraph.counts.roots=1;
 assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/referirse a proposiciones existentes/u);
});


test("rejects annotation evidence that splits a UTF-16 surrogate pair",()=>{
 const context={...base,start:0,end:4,excerpt:"A😀B"};
 const queue={projectId:"p",documentId:"d",revision:1,tasks:[{taskId:"emoji-task",propositionId:"prop-emoji",channel:"entity-mentions",evidence:context,status:"annotation-needed",reason:"channel-not-present-in-source-reports"}]};
 for(const [start,end,excerpt] of [[1,2,"\uD83D"],[2,3,"\uDE00"]]){
  assert.throws(()=>reconcileMultilingualAnnotationSubmissions(queue,[{taskId:"emoji-task",annotationId:"bad-"+start,annotatorReference:"reviewer-a",evidence:{...base,start,end,excerpt}}]),/no coincide exactamente/);
 }
 const valid=reconcileMultilingualAnnotationSubmissions(queue,[{taskId:"emoji-task",annotationId:"valid-emoji",annotatorReference:"reviewer-a",evidence:{...base,start:1,end:3,excerpt:"😀"}}]);
 assert.equal(valid.counts.submissions,1);
 assert.equal(valid.tasks[0].status,"evidence-submitted-awaiting-review");
});


test("labels frame plus entity mentions as partial rather than fully integrated annotations",()=>{
 const r=buildMultilingualDocumentInterpretationLedger(input());
 assert.equal(r.propositions[0].annotationState,"frame-plus-entity-mentions");
 assert.equal(r.propositions[0].annotationCoverage.entityMentions,true);
 assert.equal(r.propositions[0].annotationCoverage.eventParticipants,false);
});
test("distinguishes a frame-only proposition from a proposition with event participants",()=>{
 const x=input();
 x.entities.propositionEntityLinks=[];x.entities.counts={mentions:0,entities:0,syntheticMentions:0,humanAuthoredMentions:0};
 const bare=buildMultilingualDocumentInterpretationLedger(x);
 assert.equal(bare.propositions[0].annotationState,"frame-only");
 const y=input();
 y.entities.propositionEntityLinks=[];y.entities.counts={mentions:0,entities:0,syntheticMentions:0,humanAuthoredMentions:0};
 y.eventParticipants.links=[{eventId:"ev1",propositionId:"prop1",eventEvidence:ev(4,8),mentionEvidence:ev(0,3),annotationOrigins:["human-authored"]}];
 y.eventParticipants.counts={links:1,syntheticLinks:0,humanAuthoredLinks:1};
 const eventOnly=buildMultilingualDocumentInterpretationLedger(y);
 assert.equal(eventOnly.propositions[0].annotationState,"frame-plus-event-participants");
});
test("classifies structural and multi-channel coverage without implying completeness",()=>{
 const x=input();
 x.entities.propositionEntityLinks=[];x.entities.counts={mentions:0,entities:0,syntheticMentions:0,humanAuthoredMentions:0};
 x.propositionFrames.propositions[0].operatorCues=[{id:"cue1"}];
 const structural=buildMultilingualDocumentInterpretationLedger(x);
 assert.equal(structural.propositions[0].annotationState,"frame-plus-structural-channels");
 const y=input();
 y.eventParticipants.links=[{eventId:"ev1",propositionId:"prop1",eventEvidence:ev(4,8),mentionEvidence:ev(0,3),annotationOrigins:["human-authored"]}];
 y.eventParticipants.counts={links:1,syntheticLinks:0,humanAuthoredLinks:1};
 const mixed=buildMultilingualDocumentInterpretationLedger(y);
 assert.equal(mixed.propositions[0].annotationState,"frame-plus-multiple-channels");
 assert.ok(mixed.propositions[0].missingAnnotationChannels.includes("participant-concordances"));
 assert.equal(mixed.coverage.fullyAnnotatedPropositions,0);
});
