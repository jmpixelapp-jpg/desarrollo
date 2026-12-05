import test from "node:test";
import assert from "node:assert/strict";
import { synthesizeNarrativeEventInterpretation } from "../dist/index.js";

const evidence=(documentId,excerpt,start=0)=>({projectId:"synthesis-project",documentId,revision:1,start,end:start+excerpt.length,excerpt});
const event=(eventId,documentId,excerpt,start=0,previous=null,next=null)=>({
 eventId,evidence:evidence(documentId,excerpt,start),sourceOrder:start,sourceDocumentOrder:start,
 previousSourceEventId:previous,nextSourceEventId:next,cooccurringEntityIds:["ana"],
 incomingTemporalRelationIds:[],outgoingTemporalRelationIds:[],incomingCausalLinkIds:[],
 outgoingCausalLinkIds:[],impactIds:[],reviewStatus:"requires-human-review"
});
const work={
 version:"0.1.0",projectId:"synthesis-project",
 documents:[{documentId:"chapter-1",revision:1,language:"es",eventIds:["e1"]},{documentId:"chapter-2",revision:1,language:"es",eventIds:["e2"]}],
 events:[event("e1","chapter-1","Ana abrió la puerta."),event("e2","chapter-2","La alarma sonó.",0,"e1")],
 temporalEdges:[{relationId:"t1",fromEventId:"e1",toEventId:"e2",relation:"before",status:"candidate",referenceEventCandidateIds:[],evidence:evidence("chapter-1","Ana abrió la puerta.")}],
 causalEdges:[{linkId:"c1",causeEventId:"e1",effectEventId:"e2",relation:"causes",status:"supported",evidence:evidence("chapter-1","Ana abrió la puerta.")}],
 characterImpacts:[{impactId:"i1",eventId:"e1",sourceCharacterId:"ana",targetCharacterId:"guard",impactKind:"action",relation:"opened",parentImpactIds:[],status:"supported",evidence:evidence("chapter-1","Ana abrió la puerta.")}],
 characters:[],counts:{documents:2,events:2,temporalEdges:1,causalEdges:1,correlationEdges:0,characterImpacts:1,characters:0},limitations:[]
};

test("builds event-centred dossiers with temporal, causal and character impact traceability",()=>{
 const report=synthesizeNarrativeEventInterpretation({work});
 const first=report.dossiers.find(x=>x.eventId==="e1");
 const second=report.dossiers.find(x=>x.eventId==="e2");
 assert.deepEqual(first.outgoingTemporalRelations,["t1"]);
 assert.deepEqual(first.outgoingCausalLinks,["c1"]);
 assert.deepEqual(first.characterImpacts,["i1"]);
 assert.deepEqual(first.cooccurringEntityIds,["ana"]);
 assert.deepEqual(second.incomingCausalLinks,["c1"]);
 assert.equal(report.counts.eventsWithCausalContext,2);
 assert.ok(Object.isFrozen(first.cooccurringEntityIds));
});

test("attaches dialogue, perspective and retrospective context without promoting ambiguity",()=>{
 const report=synthesizeNarrativeEventInterpretation({
  work,
  dialogueBridge:{projectId:"synthesis-project",matches:[
   {utteranceId:"u1",utteranceEvidence:evidence("chapter-1","Ana abrió la puerta."),speakerId:"ana",recipientId:"guard",timelineId:"main",eventKind:"question",sourceStatus:"supported",resolutionStatus:"not-confirmed",eventCandidateIds:["e1"],matchStatus:"unique-containing-event"},
   {utteranceId:"u2",utteranceEvidence:evidence("chapter-1","Ana abrió la puerta."),speakerId:"guard",recipientId:"ana",timelineId:"main",eventKind:"answer",sourceStatus:"ambiguous",resolutionStatus:"not-confirmed",eventCandidateIds:["e1","e2"],matchStatus:"ambiguous-containing-events"}
  ]},
  dialogueExchanges:{projectId:"synthesis-project",findings:[{answerUtteranceId:"u2",questionUtteranceId:"u1",answerDocumentId:"chapter-1",questionDocumentId:"chapter-1",status:"participants-mismatch",answerEvidence:evidence("chapter-1","Ana abrió la puerta."),questionEvidence:evidence("chapter-1","Ana abrió la puerta."),explanation:"Participantes no coinciden"}]},
  perspectiveClaims:{projectId:"synthesis-project",groups:[
   {propositionId:"door",eventIds:["e1"],status:"same-context-polarity-conflict"}
  ]},
  retrospectiveReframing:{projectId:"synthesis-project",findings:[
   {interpretationId:"rev1",targetEventId:"e1",status:"contradiction-requires-review"}
  ]}
 });
 const dossier=report.dossiers.find(x=>x.eventId==="e1");
 assert.deepEqual(dossier.dialogueUtterances,["u1"]);
 assert.deepEqual(dossier.ambiguousDialogueUtterances,["u2"]);
 assert.deepEqual(dossier.dialogueTurns.map(turn=>({id:turn.utteranceId,speaker:turn.speakerId,recipient:turn.recipientId,kind:turn.eventKind,status:turn.matchStatus})),[
  {id:"u1",speaker:"ana",recipient:"guard",kind:"question",status:"unique-containing-event"},
  {id:"u2",speaker:"guard",recipient:"ana",kind:"answer",status:"ambiguous-containing-events"}
 ]);
 assert.ok(Object.isFrozen(dossier.dialogueTurns));
 assert.deepEqual(dossier.dialogueExchangeFindings.map(x=>x.roleInExchange),["answer","question"]);
 assert.ok(dossier.reviewSignals.includes("dialogue-exchange-review-required"));
 assert.equal(dossier.dialogueTurns[1].resolutionStatus,"not-confirmed");
 assert.deepEqual(dossier.propositionGroups,["door"]);
 assert.deepEqual(dossier.retrospectiveInterpretations,["rev1"]);
 assert.ok(dossier.reviewSignals.includes("same-context-claim-conflict"));
 assert.ok(dossier.reviewSignals.includes("retrospective-contradiction-review"));
});

test("projects character decisions, state changes and consequences into their exact event dossiers",()=>{
 const characterArcs={projectId:"synthesis-project",dossiers:[
  {characterId:"ana",entries:[
   {annotationId:"decision-1",kind:"decision",eventId:"e1",chronologyOrder:1,timelineId:"main",status:"supported",relationStatus:"linked",relatedAnnotationIds:["change-1"],evidence:evidence("chapter-1","Ana abrió la puerta.")},
   {annotationId:"change-1",kind:"state-change",eventId:"e1",chronologyOrder:2,timelineId:"main",status:"supported",relationStatus:"linked",relatedAnnotationIds:["decision-1"],evidence:evidence("chapter-1","Ana abrió la puerta.")},
   {annotationId:"consequence-1",kind:"consequence",eventId:"e2",chronologyOrder:3,timelineId:"main",status:"ambiguous",relationStatus:"ambiguous",relatedAnnotationIds:[],evidence:evidence("chapter-2","La alarma sonó.")}
  ]}
 ]};
 const report=synthesizeNarrativeEventInterpretation({work,characterArcs});
 const first=report.dossiers.find(x=>x.eventId==="e1");
 const second=report.dossiers.find(x=>x.eventId==="e2");
 assert.deepEqual(first.characterArcEntries.map(x=>[x.annotationId,x.characterId,x.kind]),[
  ["decision-1","ana","decision"],["change-1","ana","state-change"]
 ]);
 assert.equal(second.characterArcEntries[0].status,"ambiguous");
 assert.equal(report.counts.eventsWithCharacterArcEntries,2);
 assert.equal(report.counts.eventsWithCharacterDecisions,1);
 assert.equal(report.counts.eventsWithCharacterConsequences,1);
 assert.equal(report.counts.eventsWithAmbiguousCharacterArcEntries,1);
});
test("adds earlier same-document knowledge and memory as candidate context for character decisions",()=>{
 const characterArcs={projectId:"synthesis-project",dossiers:[{characterId:"ana",entries:[
  {annotationId:"decision-context",kind:"decision",eventId:"e1",chronologyOrder:5,timelineId:"main",status:"supported",relationStatus:"unlinked",relatedAnnotationIds:[],evidence:evidence("chapter-1","Ana abrió la puerta.")}
 ]}]};
 const characterKnowledgeContext={projectId:"synthesis-project",evolution:{tracks:[{entries:[
  {entryId:"prior-chapter-knowledge",domain:"knowledge",continuityGroupId:"g-ana",continuityStatus:"reviewed-continuity",sourceCharacterId:"ana",scopedCharacterId:"chapter-0@1::ana",itemId:"secret",timelineId:"main",documentId:"chapter-0",revision:1,documentOrder:0,chronologyOrder:99,eventKind:"acquired",epistemicOrOriginKind:"fact",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-0","Ana conocía el secreto.")},
  {entryId:"foreign-character-reused-group",domain:"knowledge",continuityGroupId:"g-ana",continuityStatus:"reviewed-continuity",sourceCharacterId:"luis",scopedCharacterId:"chapter-0@1::luis",itemId:"secret",timelineId:"main",documentId:"chapter-0",revision:1,documentOrder:0,chronologyOrder:98,eventKind:"acquired",epistemicOrOriginKind:"fact",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-0","Ana conocía el secreto.")},
  {entryId:"memory-baseline",domain:"memory",continuityGroupId:"g-ana",continuityStatus:"reviewed-continuity",sourceCharacterId:"ana",scopedCharacterId:"chapter-1@1::ana",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:0,eventKind:"recalled",epistemicOrOriginKind:"fact",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"baseline-knowledge",domain:"knowledge",continuityGroupId:"g-ana",continuityStatus:"reviewed-continuity",sourceCharacterId:"ana",scopedCharacterId:"chapter-1@1::ana",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:1,eventKind:"acquired",epistemicOrOriginKind:"fact",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"midpoint-knowledge",domain:"knowledge",continuityGroupId:"g-ana",continuityStatus:"reviewed-continuity",sourceCharacterId:"ana",scopedCharacterId:"chapter-1@1::ana",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:1.5,eventKind:"corroborated",epistemicOrOriginKind:"fact",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"same-time-knowledge",domain:"knowledge",continuityGroupId:"g-ana",continuityStatus:"reviewed-continuity",sourceCharacterId:"ana",scopedCharacterId:"chapter-1@1::ana",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:2,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"prior-knowledge",domain:"knowledge",continuityGroupId:"g-ana",continuityStatus:"reviewed-continuity",sourceCharacterId:"ana",scopedCharacterId:"chapter-1@1::ana",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:2,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceId:"source-luis",sourceRelation:"contradicted",sourceEventId:"e-disclosure",sourceChain:["source-luis","e-disclosure"],sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"ambiguous-memory",domain:"memory",continuityGroupId:"g-ana",continuityStatus:"reviewed-continuity",sourceCharacterId:"ana",scopedCharacterId:"chapter-1@1::ana",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:3,eventKind:"recalled",epistemicOrOriginKind:"fact",sourceStatus:"ambiguous",sequenceStatus:"order-tie",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"ambiguous-contradiction",domain:"knowledge",continuityGroupId:"g-ana",continuityStatus:"reviewed-continuity",sourceCharacterId:"ana",scopedCharacterId:"chapter-1@1::ana",itemId:"rumor",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:4,eventKind:"revised",epistemicOrOriginKind:"reported",sourceRelation:"contradicted",sourceStatus:"ambiguous",sequenceStatus:"order-tie",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"later-knowledge",domain:"knowledge",continuityGroupId:"g-ana",continuityStatus:"reviewed-continuity",sourceCharacterId:"ana",scopedCharacterId:"chapter-1@1::ana",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:6,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"other-character",domain:"knowledge",continuityGroupId:"g-luis",sourceCharacterId:"luis",scopedCharacterId:"chapter-1@1::luis",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:1,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"wrong-scoped-identity",domain:"knowledge",continuityGroupId:"g-ana",continuityStatus:"reviewed-continuity",sourceCharacterId:"ana",scopedCharacterId:"chapter-1@1::ana-alias",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:1,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"other-timeline",domain:"knowledge",continuityGroupId:"g-ana",continuityStatus:"reviewed-continuity",sourceCharacterId:"ana",scopedCharacterId:"chapter-1@1::ana",itemId:"secret",timelineId:"alternate",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:1,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"other-document",domain:"knowledge",continuityGroupId:"g-ana",continuityStatus:"reviewed-continuity",sourceCharacterId:"ana",scopedCharacterId:"chapter-2@1::ana",itemId:"secret",timelineId:"main",documentId:"chapter-2",revision:1,documentOrder:2,chronologyOrder:1,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-2","La alarma sonó.")}
 ]}]}};
 const report=synthesizeNarrativeEventInterpretation({work,characterArcs,characterKnowledgeContext});
 const decision=report.dossiers.find(x=>x.eventId==="e1").characterArcEntries[0];
 assert.deepEqual(decision.precedingKnowledgeContext.map(x=>x.entryId),["prior-chapter-knowledge","memory-baseline","baseline-knowledge","midpoint-knowledge","same-time-knowledge","prior-knowledge","ambiguous-memory","ambiguous-contradiction"]);
 assert.equal(decision.precedingKnowledgeContext[0].contextStatus,"earlier-ordered-observation");
 assert.equal(decision.precedingKnowledgeContext[0].continuityStatus,"reviewed-continuity");
 assert.equal(decision.precedingKnowledgeContext[0].declaredContradictionStatus,"no-declared-contradiction");
 assert.equal(decision.precedingKnowledgeContext[5].declaredContradictionStatus,"declared-against-prior-observation");
 assert.deepEqual(decision.precedingKnowledgeContext[5].relatedPriorEntryIds,["baseline-knowledge","midpoint-knowledge","prior-chapter-knowledge"]);
 assert.ok(!decision.precedingKnowledgeContext[5].relatedPriorEntryIds.includes("foreign-character-reused-group"));
 assert.equal(decision.precedingKnowledgeContext[5].contextStatus,"earlier-ordered-observation");
 assert.equal(decision.precedingKnowledgeContext[5].scopedCharacterId,"chapter-1@1::ana");
 assert.equal(decision.precedingKnowledgeContext[5].sourceRelation,"contradicted");
 assert.equal(decision.precedingKnowledgeContext[5].itemStateAtDecision,"review-required");
 assert.equal(decision.precedingKnowledgeContext[5].sourceEventId,"e-disclosure");
 assert.deepEqual(decision.precedingKnowledgeContext[5].sourceChain,["source-luis","e-disclosure"]);
 assert.equal(decision.precedingKnowledgeContext[3].contextStatus,"review-required");
 assert.equal(decision.precedingKnowledgeContext[4].declaredContradictionStatus,"review-required");
 assert.deepEqual(decision.precedingKnowledgeContext[4].relatedPriorEntryIds,[]);
 assert.equal(report.counts.eventsWithPrecedingKnowledgeContext,1);
 assert.equal(report.counts.precedingKnowledgeContextEntries,8);
 assert.equal(report.counts.ambiguousPrecedingKnowledgeContextEntries,2);
 assert.ok(report.dossiers.find(x=>x.eventId==="e1").reviewSignals.includes("character-decision-prior-knowledge-review-required"));
 assert.ok(report.limitations.some(x=>x.includes("no evidencia de motivo ni causa")));
 const conflictedKnowledgeContext={...characterKnowledgeContext,evolution:{tracks:characterKnowledgeContext.evolution.tracks.map(track=>({entries:track.entries.map(item=>item.continuityGroupId==="g-ana"?{...item,continuityStatus:"identity-conflict"}:item)}))}};
 const conflictedReport=synthesizeNarrativeEventInterpretation({work,characterArcs,characterKnowledgeContext:conflictedKnowledgeContext});
 const conflictedDecision=conflictedReport.dossiers.find(x=>x.eventId==="e1").characterArcEntries[0];
 assert.ok(!conflictedDecision.precedingKnowledgeContext.some(item=>item.entryId==="prior-chapter-knowledge"));
 assert.ok(conflictedDecision.precedingKnowledgeContext.some(item=>item.entryId==="baseline-knowledge"));
});
test("indexes preceding dialogue by event, timeline and participant without cross-context leakage",()=>{
 const contextualWork={...work,events:[event("e1","chapter-1","Antes. Ana abrió la puerta.") ]};
 const characterArcs={projectId:"synthesis-project",dossiers:[{characterId:"ana",entries:[
  {annotationId:"decision-indexed-dialogue",kind:"decision",eventId:"e1",chronologyOrder:10,timelineId:"main",status:"supported",relationStatus:"unlinked",relatedAnnotationIds:[],evidence:evidence("chapter-1","Ana abrió la puerta.",7)}
 ]}]};
 const matches=Array.from({length:1200},(_,i)=>({utteranceId:"noise-"+i,utteranceEvidence:evidence("chapter-1","Antes."),speakerId:"other-"+i,recipientId:"guard",timelineId:"main",eventKind:"disclosure",sourceStatus:"supported",resolutionStatus:"not-confirmed",eventCandidateIds:["e1"],matchStatus:"unique-containing-event"}));
 matches.push({utteranceId:"relevant-prior",utteranceEvidence:evidence("chapter-1","Antes."),speakerId:"ana",recipientId:"guard",timelineId:"main",eventKind:"disclosure",sourceStatus:"supported",resolutionStatus:"not-confirmed",eventCandidateIds:["e1"],matchStatus:"unique-containing-event"});
 matches.push({utteranceId:"other-timeline",utteranceEvidence:evidence("chapter-1","Antes."),speakerId:"ana",recipientId:"guard",timelineId:"alternate",eventKind:"disclosure",sourceStatus:"supported",resolutionStatus:"not-confirmed",eventCandidateIds:["e1"],matchStatus:"unique-containing-event"});
 const report=synthesizeNarrativeEventInterpretation({work:contextualWork,characterArcs,dialogueBridge:{projectId:"synthesis-project",matches}});
 const decision=report.dossiers[0].characterArcEntries[0];
 assert.deepEqual(decision.precedingDialogueContext.map(turn=>turn.utteranceId),["relevant-prior"]);
});

test("links a dialogue turn to later character knowledge only with explicit transmitted provenance",()=>{
 const contextualWork={...work,events:[event("e1","chapter-1","Antes. Ana abrió la puerta.") ]};
 const characterArcs={projectId:"synthesis-project",dossiers:[{characterId:"ana",entries:[
  {annotationId:"decision-transfer",kind:"decision",eventId:"e1",chronologyOrder:5,timelineId:"main",status:"supported",relationStatus:"unlinked",relatedAnnotationIds:[],evidence:evidence("chapter-1","Ana abrió la puerta.",7)}
 ]}]};
 const dialogueBridge={projectId:"synthesis-project",matches:[
  {utteranceId:"u-transfer",utteranceEvidence:evidence("chapter-1","Antes."),speakerId:"luis",recipientId:"ana",timelineId:"main",eventKind:"disclosure",sourceStatus:"supported",resolutionStatus:"not-confirmed",eventCandidateIds:["e1"],matchStatus:"unique-containing-event"},
  {utteranceId:"u-other-project",utteranceEvidence:{...evidence("chapter-1","Antes."),projectId:"other-project"},speakerId:"luis",recipientId:"ana",timelineId:"main",eventKind:"disclosure",sourceStatus:"supported",resolutionStatus:"not-confirmed",eventCandidateIds:["e1"],matchStatus:"unique-containing-event"},
  {utteranceId:"u-other-revision",utteranceEvidence:{...evidence("chapter-1","Antes."),revision:2},speakerId:"luis",recipientId:"ana",timelineId:"main",eventKind:"disclosure",sourceStatus:"supported",resolutionStatus:"not-confirmed",eventCandidateIds:["e1"],matchStatus:"unique-containing-event"}
 ]};
 const entry=(entryId,overrides={})=>({entryId,domain:"knowledge",continuityGroupId:"g-ana",continuityStatus:"reviewed-continuity",sourceCharacterId:"ana",scopedCharacterId:"chapter-1@1::ana",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:3,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",sourceEventId:"e1",sourceRelation:"transmitted",evidence:evidence("chapter-1","Dato.",2),...overrides});
 const characterKnowledgeContext={projectId:"synthesis-project",evolution:{tracks:[{entries:[entry("valid-transfer"),entry("wrong-source",{sourceEventId:"elsewhere"}),entry("ambiguous-transfer",{entryId:"ambiguous-transfer",sourceStatus:"ambiguous"}),entry("other-timeline",{entryId:"other-timeline",timelineId:"alternate"})]}]}};
 const report=synthesizeNarrativeEventInterpretation({work:contextualWork,characterArcs,dialogueBridge,characterKnowledgeContext});
 const decision=report.dossiers[0].characterArcEntries[0];
 assert.deepEqual(decision.dialogueKnowledgeTransferContext.map(x=>x.knowledgeEntryId),["valid-transfer","ambiguous-transfer"]);
 assert.equal(decision.dialogueKnowledgeTransferContext[0].contextStatus,"explicit-supported-transfer");
 assert.equal(decision.dialogueKnowledgeTransferContext[1].contextStatus,"review-required");
 assert.equal(report.counts.explicitDialogueKnowledgeTransferLinks,2);
});

test("carries an explicitly transmitted fact from an earlier event into a later decision",()=>{
 const contextualWork={...work,documents:[{documentId:"chapter-1",revision:1,language:"es",eventIds:["e-disclosure","e-decision"]}],events:[event("e-disclosure","chapter-1","Luis avisó a Ana.",0),event("e-decision","chapter-1","Ana cerró la puerta.",50,"e-disclosure")],temporalEdges:[],causalEdges:[],characterImpacts:[],counts:{documents:1,events:2,temporalEdges:0,causalEdges:0,correlationEdges:0,characterImpacts:0,characters:0}};
 const characterArcs={projectId:"synthesis-project",dossiers:[{characterId:"ana",entries:[
  {annotationId:"decision-later-event",kind:"decision",eventId:"e-decision",chronologyOrder:8,timelineId:"main",status:"supported",relationStatus:"unlinked",relatedAnnotationIds:[],evidence:evidence("chapter-1","Ana cerró la puerta.",50)}
 ]}]};
 const dialogueBridge={projectId:"synthesis-project",matches:[
  {utteranceId:"u-earlier-event",utteranceEvidence:evidence("chapter-1","Luis avisó a Ana.",0),speakerId:"luis",recipientId:"ana",timelineId:"main",eventKind:"disclosure",sourceStatus:"supported",resolutionStatus:"not-confirmed",eventCandidateIds:["e-disclosure"],matchStatus:"unique-containing-event"}
 ]};
 const knowledgeEntry={entryId:"knowledge-between-events",domain:"knowledge",continuityGroupId:"g-ana",continuityStatus:"reviewed-continuity",sourceCharacterId:"ana",scopedCharacterId:"chapter-1@1::ana",itemId:"alarm-code",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:5,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",sourceEventId:"e-disclosure",sourceRelation:"transmitted",evidence:evidence("chapter-1","Ana recibió el código.",20)};
 const tooLate={...knowledgeEntry,entryId:"knowledge-after-decision",chronologyOrder:9,evidence:evidence("chapter-1","Ana cerró la puerta.",50)};
 const characterKnowledgeContext={projectId:"synthesis-project",evolution:{tracks:[{entries:[knowledgeEntry,tooLate]}]}};
 const report=synthesizeNarrativeEventInterpretation({work:contextualWork,characterArcs,dialogueBridge,characterKnowledgeContext});
 const decision=report.dossiers.find(x=>x.eventId==="e-decision").characterArcEntries[0];
 assert.deepEqual(decision.dialogueKnowledgeTransferContext.map(x=>x.knowledgeEntryId),["knowledge-between-events"]);
 assert.equal(decision.dialogueKnowledgeTransferContext[0].sourceEventId,"e-disclosure");
});

test("does not elevate transfer context on an ambiguous decision",()=>{
 const contextualWork={...work,documents:[{documentId:"chapter-1",revision:1,language:"es",eventIds:["e-disclosure","e-decision"]}],events:[event("e-disclosure","chapter-1","Luis avisó a Ana.",0),event("e-decision","chapter-1","Ana cerró la puerta.",50,"e-disclosure")],temporalEdges:[],causalEdges:[],characterImpacts:[],counts:{documents:1,events:2,temporalEdges:0,causalEdges:0,correlationEdges:0,characterImpacts:0,characters:0}};
 const characterArcs={projectId:"synthesis-project",dossiers:[{characterId:"ana",entries:[
  {annotationId:"decision-later-event",kind:"decision",eventId:"e-decision",chronologyOrder:8,timelineId:"main",status:"ambiguous",relationStatus:"unlinked",relatedAnnotationIds:[],evidence:evidence("chapter-1","Ana cerró la puerta.",50)}
 ]}]};
 const dialogueBridge={projectId:"synthesis-project",matches:[
  {utteranceId:"u-earlier-event",utteranceEvidence:evidence("chapter-1","Luis avisó a Ana.",0),speakerId:"luis",recipientId:"ana",timelineId:"main",eventKind:"disclosure",sourceStatus:"supported",resolutionStatus:"not-confirmed",eventCandidateIds:["e-disclosure"],matchStatus:"unique-containing-event"}
 ]};
 const knowledgeEntry={entryId:"knowledge-between-events",domain:"knowledge",continuityGroupId:"g-ana",continuityStatus:"reviewed-continuity",sourceCharacterId:"ana",scopedCharacterId:"chapter-1@1::ana",itemId:"alarm-code",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:5,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",sourceEventId:"e-disclosure",sourceRelation:"transmitted",evidence:evidence("chapter-1","Ana recibió el código.",20)};
 const tooLate={...knowledgeEntry,entryId:"knowledge-after-decision",chronologyOrder:9,evidence:evidence("chapter-1","Ana cerró la puerta.",50)};
 const characterKnowledgeContext={projectId:"synthesis-project",evolution:{tracks:[{entries:[knowledgeEntry,tooLate]}]}};
 const report=synthesizeNarrativeEventInterpretation({work:contextualWork,characterArcs,dialogueBridge,characterKnowledgeContext});
 const decision=report.dossiers.find(x=>x.eventId==="e-decision").characterArcEntries[0];
 assert.deepEqual(decision.dialogueKnowledgeTransferContext,[]);
});


test("attaches earlier same-character dialogue as decision context and preserves ambiguous turns",()=>{
 const contextualWork={...work,events:[event("e1","chapter-1","Antes. Ana abrió la puerta."),work.events[1]]};
 const characterArcs={projectId:"synthesis-project",dossiers:[{characterId:"ana",entries:[
  {annotationId:"decision-dialogue",kind:"decision",eventId:"e1",chronologyOrder:2,timelineId:"main",status:"supported",relationStatus:"unlinked",relatedAnnotationIds:[],evidence:evidence("chapter-1","Ana abrió la puerta.",7)}
 ]}]};
 const dialogueBridge={projectId:"synthesis-project",matches:[
  {utteranceId:"u-prior",utteranceEvidence:evidence("chapter-1","Antes."),speakerId:"ana",recipientId:"guard",timelineId:"main",eventKind:"disclosure",sourceStatus:"supported",resolutionStatus:"not-confirmed",eventCandidateIds:["e1"],matchStatus:"unique-containing-event"},
  {utteranceId:"u-ambiguous-prior",utteranceEvidence:evidence("chapter-1","Antes."),speakerId:"guard",recipientId:"ana",timelineId:"main",eventKind:"question",sourceStatus:"ambiguous",resolutionStatus:"not-confirmed",eventCandidateIds:["e1","e2"],matchStatus:"ambiguous-containing-events"},
  {utteranceId:"u-later",utteranceEvidence:evidence("chapter-1","Ana abrió la puerta.",7),speakerId:"ana",recipientId:"guard",timelineId:"main",eventKind:"disclosure",sourceStatus:"supported",resolutionStatus:"not-confirmed",eventCandidateIds:["e1"],matchStatus:"unique-containing-event"},
  {utteranceId:"u-other-character",utteranceEvidence:evidence("chapter-1","Antes."),speakerId:"luis",recipientId:"guard",timelineId:"main",eventKind:"disclosure",sourceStatus:"supported",resolutionStatus:"not-confirmed",eventCandidateIds:["e1"],matchStatus:"unique-containing-event"},
  {utteranceId:"u-other-timeline",utteranceEvidence:evidence("chapter-1","Antes."),speakerId:"ana",recipientId:"guard",timelineId:"alternate",eventKind:"disclosure",sourceStatus:"supported",resolutionStatus:"not-confirmed",eventCandidateIds:["e1"],matchStatus:"unique-containing-event"},
  {utteranceId:"u-other-document",utteranceEvidence:evidence("chapter-2","La alarma sonó."),speakerId:"ana",recipientId:"guard",timelineId:"main",eventKind:"disclosure",sourceStatus:"supported",resolutionStatus:"not-confirmed",eventCandidateIds:["e2"],matchStatus:"unique-containing-event"}
 ]};
 const report=synthesizeNarrativeEventInterpretation({work:contextualWork,characterArcs,dialogueBridge});
 const decision=report.dossiers.find(x=>x.eventId==="e1").characterArcEntries[0];
 assert.deepEqual(decision.precedingDialogueContext.map(x=>x.utteranceId),["u-ambiguous-prior","u-prior"]);
 assert.equal(decision.precedingDialogueContext[0].contextStatus,"review-required");
 assert.equal(decision.precedingDialogueContext[1].contextStatus,"preceding-supported-dialogue");
 assert.equal(report.counts.eventsWithPrecedingDialogueContext,1);
 assert.equal(report.counts.precedingDialogueContextTurns,2);
 assert.equal(report.counts.ambiguousPrecedingDialogueContextTurns,1);
 assert.ok(report.dossiers.find(x=>x.eventId==="e1").reviewSignals.includes("character-decision-prior-dialogue-review-required"));
 assert.ok(report.limitations.some(x=>x.includes("precedencia no demuestra influencia")));
});
test("does not project character arc annotations with mismatched project, document, revision or out-of-event evidence",()=>{
 const invalid={projectId:"synthesis-project",dossiers:[{characterId:"ana",entries:[
  {annotationId:"wrong-doc",kind:"decision",eventId:"e1",chronologyOrder:1,timelineId:"main",status:"supported",relationStatus:"linked",relatedAnnotationIds:[],evidence:evidence("chapter-2","La alarma sonó.")},
  {annotationId:"outside-span",kind:"consequence",eventId:"e1",chronologyOrder:2,timelineId:"main",status:"supported",relationStatus:"linked",relatedAnnotationIds:[],evidence:evidence("chapter-1","fragmento ajeno")}
 ]}]};
 const report=synthesizeNarrativeEventInterpretation({work,characterArcs:invalid});
 assert.deepEqual(report.dossiers.find(x=>x.eventId==="e1").characterArcEntries,[]);
});
test("links character decisions to annotated consequences only when both endpoints and causal edge are explicit",()=>{
 const characterArcs={projectId:"synthesis-project",dossiers:[{characterId:"ana",entries:[
  {annotationId:"decision-causes-alarm",kind:"decision",eventId:"e1",chronologyOrder:1,timelineId:"main",status:"supported",relationStatus:"linked",relatedAnnotationIds:["alarm-consequence"],evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {annotationId:"alarm-consequence",kind:"consequence",eventId:"e2",chronologyOrder:2,timelineId:"main",status:"supported",relationStatus:"linked",relatedAnnotationIds:["decision-causes-alarm"],evidence:evidence("chapter-2","La alarma sonó.")}
 ]}]};
 const supported=synthesizeNarrativeEventInterpretation({work,characterArcs});
 const dossier=supported.dossiers.find(x=>x.eventId==="e1");
 assert.equal(dossier.characterDecisionConsequenceLinks.length,1);
 assert.equal(dossier.characterDecisionConsequenceLinks[0].causalStatus,"annotated-supported");
 assert.equal(dossier.characterDecisionConsequenceLinks[0].causalLinkId,"c1");
 assert.equal(dossier.characterDecisionConsequenceLinks[0].consequenceEventId,"e2");
 assert.equal(supported.counts.eventsWithDecisionConsequenceLinks,1);
 assert.equal(supported.counts.eventsWithAnnotatedDecisionConsequenceCausality,1);
 assert.equal(supported.counts.decisionConsequenceLinksWithoutExplicitCausality,0);
 const ambiguousWork={...work,causalEdges:[{...work.causalEdges[0],status:"ambiguous"}]};
 const ambiguous=synthesizeNarrativeEventInterpretation({work:ambiguousWork,characterArcs});
 assert.equal(ambiguous.dossiers.find(x=>x.eventId==="e1").characterDecisionConsequenceLinks[0].causalStatus,"annotated-ambiguous");
 assert.ok(ambiguous.dossiers.find(x=>x.eventId==="e1").reviewSignals.includes("character-decision-consequence-causality-review-required"));
 const noEdge=synthesizeNarrativeEventInterpretation({work:{...work,causalEdges:[]},characterArcs});
 assert.equal(noEdge.dossiers.find(x=>x.eventId==="e1").characterDecisionConsequenceLinks[0].causalStatus,"no-explicit-causal-edge");
 assert.equal(noEdge.counts.decisionConsequenceLinksWithoutExplicitCausality,1);
});
test("does not link decision-consequence annotations when the consequence evidence is outside its event",()=>{
 const characterArcs={projectId:"synthesis-project",dossiers:[{characterId:"ana",entries:[
  {annotationId:"decision-invalid-target",kind:"decision",eventId:"e1",chronologyOrder:1,timelineId:"main",status:"supported",relationStatus:"linked",relatedAnnotationIds:["invalid-consequence"],evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {annotationId:"invalid-consequence",kind:"consequence",eventId:"e2",chronologyOrder:2,timelineId:"main",status:"supported",relationStatus:"linked",relatedAnnotationIds:[],evidence:evidence("chapter-2","texto ajeno")}
 ]}]};
 const report=synthesizeNarrativeEventInterpretation({work,characterArcs});
 assert.deepEqual(report.dossiers.find(x=>x.eventId==="e1").characterDecisionConsequenceLinks,[]);
});
test("rejects reports from another project and causal links to missing events",()=>{
 assert.throws(()=>synthesizeNarrativeEventInterpretation({work,dialogueExchanges:{projectId:"other",findings:[]}}),/mismo proyecto/u);
 assert.throws(()=>synthesizeNarrativeEventInterpretation({work,dialogueBridge:{projectId:"other",matches:[]}}),/mismo proyecto/u);
 assert.throws(()=>synthesizeNarrativeEventInterpretation({work,crossDocumentCausalLinks:{projectId:"synthesis-project",links:[{causeEventId:"missing",effectEventId:"e1"}]}}),/acontecimiento ausente/u);
});


test("projects knowledge and memory observations only into exact containing event evidence",()=>{
 const characterKnowledgeContext={projectId:"synthesis-project",evolution:{tracks:[{entries:[
  {entryId:"knowledge:k1",domain:"knowledge",continuityGroupId:"continuity-ana",sourceCharacterId:"ana",scopedCharacterId:"chapter-1@1::ana",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:2,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"memory:m1",domain:"memory",continuityGroupId:"continuity-ana",sourceCharacterId:"ana",scopedCharacterId:"chapter-1@1::ana",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:3,eventKind:"recalled",epistemicOrOriginKind:"fact",sourceStatus:"ambiguous",sequenceStatus:"order-tie",sourceEventId:"k1",sourceRelation:"transmitted",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"knowledge:other-revision",domain:"knowledge",continuityGroupId:"continuity-ana",sourceCharacterId:"ana",scopedCharacterId:"chapter-1@2::ana",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:2,documentOrder:1,chronologyOrder:4,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:{...evidence("chapter-1","Ana abrió la puerta."),revision:2}},
  {entryId:"knowledge:other-document",domain:"knowledge",continuityGroupId:"continuity-ana",sourceCharacterId:"ana",scopedCharacterId:"chapter-3@1::ana",itemId:"secret",timelineId:"main",documentId:"chapter-3",revision:1,documentOrder:2,chronologyOrder:1,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-3","La alarma sonó.")}
 ]}] }};
 const report=synthesizeNarrativeEventInterpretation({work,characterKnowledgeContext});
 const first=report.dossiers.find(x=>x.eventId==="e1");
 const second=report.dossiers.find(x=>x.eventId==="e2");
 assert.deepEqual(first.knowledgeObservations.map(x=>x.entryId),["knowledge:k1","memory:m1"]);
 assert.equal(first.knowledgeObservations[1].sourceEventId,"k1");
 assert.equal(first.incomingCausalLinks.length,0);
 assert.ok(first.reviewSignals.includes("character-knowledge-observation-ambiguous"));
 assert.ok(first.reviewSignals.includes("character-knowledge-observation-order-tie"));
 assert.deepEqual(second.knowledgeObservations,[]);
 assert.equal(report.counts.eventsWithKnowledgeObservations,1);
 assert.equal(report.counts.eventsWithAmbiguousKnowledgeObservations,1);
 assert.equal(report.counts.eventsWithTiedKnowledgeObservations,1);
 assert.ok(Object.isFrozen(first.knowledgeObservations));
});

test("rejects character knowledge context from another project",()=>{
 assert.throws(()=>synthesizeNarrativeEventInterpretation({work,characterKnowledgeContext:{projectId:"other",evolution:{tracks:[]}}}),/mismo proyecto/u);
});


test("projects indirect reference-chain claims only when the matched endpoint evidence is contained in the event",()=>{
 const matched={projectId:"synthesis-project",documentId:"chapter-1",revision:1,start:0,end:"Ana abrió la puerta.".length,excerpt:"Ana abrió la puerta."};
 const related={projectId:"synthesis-project",documentId:"chapter-3",revision:1,start:0,end:4,excerpt:"Luis"};
 const endpoint={entityId:"entity-b",scopedCharacterId:"luis@1",documentId:"chapter-3",revision:1,continuityGroupId:"group-luis",continuityStatus:"reviewed-continuity"};
 const referenceChainContext={projectId:"synthesis-project",items:[
  {findingId:"ref-ambiguous",candidateEntityId:"entity-a",pronounDocumentId:"chapter-1",candidateContextDocuments:["chapter-1","chapter-3"],relatedDocumentIds:["chapter-1","chapter-3"],chainContextStatus:"ambiguous-indirect-claims",resolutionStatus:"not-confirmed",linkedIndirectClaims:[
   {claimId:"claim-ambiguous",annotationId:"annotation-1",relationKind:"role-association",annotationStatus:"ambiguous",resolutionStatus:"not-confirmed",matchedEndpoint:"source",matchedEntityId:"entity-a",matchedDocumentId:"chapter-1",matchedContinuityStatus:"reviewed-continuity",relatedEndpoint:endpoint,sourceEvidence:matched,targetEvidence:related,evidencePairVerified:true,evidenceDocumentRelation:"cross-document"}
  ]},
  {findingId:"ref-conflict",candidateEntityId:"entity-a",pronounDocumentId:"chapter-1",candidateContextDocuments:["chapter-1","chapter-3"],relatedDocumentIds:["chapter-1","chapter-3"],chainContextStatus:"identity-conflict-context",resolutionStatus:"not-confirmed",linkedIndirectClaims:[
   {claimId:"claim-conflict",annotationId:"annotation-2",relationKind:"event-participant",annotationStatus:"supported",resolutionStatus:"not-confirmed",matchedEndpoint:"source",matchedEntityId:"entity-a",matchedDocumentId:"chapter-1",matchedContinuityStatus:"identity-conflict",relatedEndpoint:endpoint,sourceEvidence:matched,targetEvidence:related,evidencePairVerified:true,evidenceDocumentRelation:"cross-document"}
  ]}
 ]};
 const report=synthesizeNarrativeEventInterpretation({work,referenceChainContext});
 const first=report.dossiers.find(x=>x.eventId==="e1");
 const second=report.dossiers.find(x=>x.eventId==="e2");
 assert.deepEqual(first.referenceChainFindings.map(x=>x.claimId),["claim-ambiguous","claim-conflict"]);
 assert.equal(first.referenceChainFindings[0].resolutionStatus,"not-confirmed");
 assert.ok(first.reviewSignals.includes("indirect-reference-annotation-ambiguous"));
 assert.ok(first.reviewSignals.includes("indirect-reference-identity-conflict"));
 assert.deepEqual(second.referenceChainFindings,[]);
 assert.equal(report.counts.eventsWithReferenceChainContext,1);
 assert.equal(report.counts.eventsWithAmbiguousReferenceChainClaims,1);
 assert.equal(report.counts.eventsWithIdentityConflictReferenceChains,1);
 assert.ok(Object.isFrozen(first.referenceChainFindings));
});

test("rejects reference-chain context from another project",()=>{
 assert.throws(()=>synthesizeNarrativeEventInterpretation({work,referenceChainContext:{projectId:"other",items:[]}}),/mismo proyecto/u);
});


test("indexes temporal and causal relationships across a large document without losing event-local links",()=>{
 const size=300;
 const events=Array.from({length:size},(_,index)=>event(
  `scale-event-${index}`,"chapter-1",`Evento narrativo ${index}.`,index*24,
  index>0?`scale-event-${index-1}`:null,index<size-1?`scale-event-${index+1}`:null
 ));
 const temporalEdges=Array.from({length:size-1},(_,index)=>({
  relationId:`scale-temporal-${index}`,fromEventId:`scale-event-${index}`,
  toEventId:`scale-event-${index+1}`,relation:"before",status:"candidate",
  referenceEventCandidateIds:[],evidence:evidence("chapter-1",`Evento narrativo ${index}.`,index*24)
 }));
 const causalEdges=Array.from({length:size-1},(_,index)=>({
  linkId:`scale-causal-${index}`,causeEventId:`scale-event-${index}`,
  effectEventId:`scale-event-${index+1}`,relation:"causes",status:"supported",
  evidence:evidence("chapter-1",`Evento narrativo ${index}.`,index*24)
 }));
 const largeWork={...work,events,temporalEdges,causalEdges,characterImpacts:[]};
 const report=synthesizeNarrativeEventInterpretation({work:largeWork});
 assert.equal(report.dossiers.length,size);
 assert.deepEqual(report.dossiers[0].outgoingTemporalRelations,["scale-temporal-0"]);
 assert.deepEqual(report.dossiers[0].outgoingCausalLinks,["scale-causal-0"]);
 assert.deepEqual(report.dossiers[size-1].incomingTemporalRelations,[`scale-temporal-${size-2}`]);
 assert.deepEqual(report.dossiers[size-1].incomingCausalLinks,[`scale-causal-${size-2}`]);
 assert.equal(report.counts.eventsWithCausalContext,size);
});


test("indexes indirect reference-chain claims by document revision across a large narrative",()=>{
 const size=300;
 const events=Array.from({length:size},(_,index)=>event(
  `reference-scale-event-${index}`,"chapter-1",`Acontecimiento narrativo ${index}.`,index*32,
  index>0?`reference-scale-event-${index-1}`:null,
  index<size-1?`reference-scale-event-${index+1}`:null
 ));
 const related={projectId:"synthesis-project",documentId:"chapter-3",revision:1,start:0,end:4,excerpt:"Luis"};
 const referenceChainContext={projectId:"synthesis-project",items:Array.from({length:size},(_,index)=>{
  const matched=evidence("chapter-1",`Acontecimiento narrativo ${index}.`,index*32);
  const endpoint={entityId:`entity-${index}`,scopedCharacterId:`character-${index}`,documentId:"chapter-3",revision:1,continuityGroupId:`continuity-${index}`,continuityStatus:"reviewed-continuity"};
  return {
   findingId:`reference-finding-${index}`,candidateEntityId:`entity-${index}`,
   pronounDocumentId:"chapter-1",candidateContextDocuments:["chapter-1","chapter-3"],
   relatedDocumentIds:["chapter-1","chapter-3"],chainContextStatus:"linked-indirect-claims",
   resolutionStatus:"not-confirmed",
   linkedIndirectClaims:[{
    claimId:`reference-claim-${index}`,annotationId:`reference-annotation-${index}`,
    relationKind:"role-association",annotationStatus:"supported",resolutionStatus:"not-confirmed",
    matchedEndpoint:"source",matchedEntityId:`entity-${index}`,matchedDocumentId:"chapter-1",
    matchedContinuityStatus:"reviewed-continuity",relatedEndpoint:endpoint,
    sourceEvidence:matched,targetEvidence:related,evidencePairVerified:true,
    evidenceDocumentRelation:"cross-document"
   }]
  };
 })};
 const largeWork={...work,events,temporalEdges:[],causalEdges:[],characterImpacts:[]};
 const report=synthesizeNarrativeEventInterpretation({work:largeWork,referenceChainContext});
 assert.equal(report.dossiers.length,size);
 for(let index=0;index<size;index++){
  const dossier=report.dossiers.find(item=>item.eventId===`reference-scale-event-${index}`);
  assert.deepEqual(dossier.referenceChainFindings.map(item=>item.claimId),[`reference-claim-${index}`]);
  assert.equal(dossier.referenceChainFindings[0].resolutionStatus,"not-confirmed");
 }
 assert.equal(report.counts.eventsWithReferenceChainContext,size);
 assert.equal(report.counts.eventsWithIdentityConflictReferenceChains,0);
});


test("indexes prior knowledge by character and timeline without leaking other tracks into decisions",()=>{
 const decisionOrder=50;
 const entries=Array.from({length:1200},(_,index)=>{
  const matching=index<60;
  const characterId=matching?"ana":`character-${index%17}`;
  const timelineId=matching?"main":`timeline-${index%9}`;
  const chronologyOrder=matching?index:index%80;
  return {
   entryId:`scale-knowledge-${index}`,domain:index%2?"knowledge":"memory",
   continuityGroupId:`continuity-${characterId}`,sourceCharacterId:characterId,
   itemId:`item-${index}`,timelineId,documentId:"chapter-1",revision:1,
   documentOrder:index,chronologyOrder,eventKind:"acquired",epistemicOrOriginKind:"reported",
   sourceStatus:index%11===0?"ambiguous":"supported",
   sequenceStatus:index%13===0?"order-tie":"ordered",
   evidence:evidence("chapter-1","Ana abrió la puerta.")
  };
 });
 const characterArcs={projectId:"synthesis-project",dossiers:[{characterId:"ana",entries:[
  {annotationId:"decision-scale",kind:"decision",eventId:"e1",chronologyOrder:decisionOrder,
   timelineId:"main",status:"supported",relationStatus:"unlinked",relatedAnnotationIds:[],
   evidence:evidence("chapter-1","Ana abrió la puerta.")}
 ]}]};
 const characterKnowledgeContext={projectId:"synthesis-project",evolution:{tracks:[{entries}]}};
 const report=synthesizeNarrativeEventInterpretation({work,characterArcs,characterKnowledgeContext});
 const decision=report.dossiers.find(item=>item.eventId==="e1").characterArcEntries[0];
 assert.equal(decision.precedingKnowledgeContext.length,50);
 assert.ok(decision.precedingKnowledgeContext.every(item=>item.chronologyOrder<decisionOrder));
 assert.ok(decision.precedingKnowledgeContext.every(item=>item.contextStatus==="earlier-ordered-observation"||item.contextStatus==="review-required"));
 assert.equal(new Set(decision.precedingKnowledgeContext.map(item=>item.entryId)).size,50);
});


test("recovers supported dialogue from an earlier event in the same document before a later character decision",()=>{
 const sameDocumentWork={
  ...work,
  documents:[{documentId:"chapter-1",revision:1,language:"es",eventIds:["earlier-event","decision-event"]}],
  events:[
   event("earlier-event","chapter-1","El guardia avisó a Ana.",0),
   event("decision-event","chapter-1","Ana decidió entrar.",40)
  ],
  temporalEdges:[],causalEdges:[],characterImpacts:[]
 };
 const characterArcs={projectId:"synthesis-project",dossiers:[{characterId:"ana",entries:[
  {annotationId:"later-decision",kind:"decision",eventId:"decision-event",chronologyOrder:5,timelineId:"main",
   status:"supported",relationStatus:"unlinked",relatedAnnotationIds:[],evidence:evidence("chapter-1","Ana decidió entrar.",40)}
 ]}]};
 const dialogueBridge={projectId:"synthesis-project",matches:[
  {utteranceId:"earlier-supported-turn",utteranceEvidence:evidence("chapter-1","El guardia avisó a Ana.",0),
   speakerId:"guard",recipientId:"ana",timelineId:"main",eventKind:"warning",sourceStatus:"supported",
   resolutionStatus:"not-confirmed",eventCandidateIds:["earlier-event"],matchStatus:"unique-containing-event"},
  {utteranceId:"other-timeline-turn",utteranceEvidence:evidence("chapter-1","El guardia avisó a Ana.",0),
   speakerId:"guard",recipientId:"ana",timelineId:"alternate",eventKind:"warning",sourceStatus:"supported",
   resolutionStatus:"not-confirmed",eventCandidateIds:["earlier-event"],matchStatus:"unique-containing-event"},
  {utteranceId:"ambiguous-prior-turn",utteranceEvidence:evidence("chapter-1","El guardia quizá avisó a Ana.",10),
   speakerId:"guard",recipientId:"ana",timelineId:"main",eventKind:"warning",sourceStatus:"ambiguous",
   resolutionStatus:"not-confirmed",eventCandidateIds:["earlier-event","decision-event"],matchStatus:"ambiguous-containing-events"},
  {utteranceId:"unrelated-character-turn",utteranceEvidence:evidence("chapter-1","Luis habló con Marta.",22),
   speakerId:"luis",recipientId:"marta",timelineId:"main",eventKind:"statement",sourceStatus:"supported",
   resolutionStatus:"not-confirmed",eventCandidateIds:["earlier-event"],matchStatus:"unique-containing-event"},
  {utteranceId:"overlapping-decision-turn",utteranceEvidence:evidence("chapter-1","Ana seguía hablando.",38),
   speakerId:"ana",recipientId:"guard",timelineId:"main",eventKind:"statement",sourceStatus:"supported",
   resolutionStatus:"not-confirmed",eventCandidateIds:["decision-event"],matchStatus:"unique-containing-event"},
  {utteranceId:"other-revision-turn",utteranceEvidence:{...evidence("chapter-1","El guardia avisó.",0),revision:2},
   speakerId:"guard",recipientId:"ana",timelineId:"main",eventKind:"warning",sourceStatus:"supported",
   resolutionStatus:"not-confirmed",eventCandidateIds:["earlier-event"],matchStatus:"unique-containing-event"},
  {utteranceId:"other-project-turn",utteranceEvidence:{...evidence("chapter-1","El guardia avisó.",0),projectId:"other-project"},
   speakerId:"guard",recipientId:"ana",timelineId:"main",eventKind:"warning",sourceStatus:"supported",
   resolutionStatus:"not-confirmed",eventCandidateIds:["earlier-event"],matchStatus:"unique-containing-event"}
 ]};
 const report=synthesizeNarrativeEventInterpretation({work:sameDocumentWork,characterArcs,dialogueBridge});
 const decision=report.dossiers.find(x=>x.eventId==="decision-event").characterArcEntries[0];
 assert.deepEqual(decision.precedingDialogueContext.map(turn=>turn.utteranceId),[
  "earlier-supported-turn","ambiguous-prior-turn"
 ]);
 assert.equal(decision.precedingDialogueContext[0].contextStatus,"preceding-supported-dialogue");
 assert.equal(decision.precedingDialogueContext[1].contextStatus,"review-required");
 assert.equal(decision.precedingDialogueContext[1].sourceStatus,"ambiguous");
 assert.equal(report.counts.precedingDialogueContextTurns,1);
 assert.equal(report.counts.ambiguousPrecedingDialogueContextTurns,1);
});


test("preserves parallel causal annotations and does not hide an ambiguous competing edge",()=>{
 const characterArcs={projectId:"synthesis-project",dossiers:[{characterId:"ana",entries:[
  {annotationId:"decision-parallel",kind:"decision",eventId:"e1",chronologyOrder:1,timelineId:"main",
   status:"supported",relationStatus:"linked",relatedAnnotationIds:["consequence-parallel"],
   evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {annotationId:"consequence-parallel",kind:"consequence",eventId:"e2",chronologyOrder:3,timelineId:"main",
   status:"supported",relationStatus:"linked",relatedAnnotationIds:[],
   evidence:evidence("chapter-2","La alarma sonó.")}
 ]}]};
 const parallelWork={...work,causalEdges:[
  {linkId:"causal-supported",causeEventId:"e1",effectEventId:"e2",relation:"causes",
   status:"supported",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {linkId:"causal-ambiguous",causeEventId:"e1",effectEventId:"e2",relation:"contributes-to",
   status:"ambiguous",evidence:evidence("chapter-2","La alarma sonó.")}
 ]};
 const report=synthesizeNarrativeEventInterpretation({work:parallelWork,characterArcs});
 const link=report.dossiers.find(item=>item.eventId==="e1").characterDecisionConsequenceLinks[0];
 assert.equal(link.causalStatus,"annotated-ambiguous");
 assert.deepEqual(link.causalLinkIds,["causal-supported","causal-ambiguous"]);
 assert.equal(link.causalEvidences.length,2);
 assert.equal(link.causalLinkId,"causal-supported");
});


test("rejects duplicate character and annotation identifiers instead of silently overwriting arc context",()=>{
 const duplicateAnnotationArcs={projectId:"synthesis-project",dossiers:[{
  characterId:"ana",entries:[
   {annotationId:"same-annotation",eventId:"e1"},
   {annotationId:"same-annotation",eventId:"e2"}
  ]
 }]};
 assert.throws(
  ()=>synthesizeNarrativeEventInterpretation({work,characterArcs:duplicateAnnotationArcs}),
  /annotationId duplicados/
 );
 const duplicateCharacterArcs={projectId:"synthesis-project",dossiers:[
  {characterId:"ana",entries:[]},{characterId:"ana",entries:[]}
 ]};
 assert.throws(
  ()=>synthesizeNarrativeEventInterpretation({work,characterArcs:duplicateCharacterArcs}),
  /dossiers duplicados/
 );
});


test("rejects orphan event references in dialogue and perspective annotations",()=>{
 const dialogueBridge={projectId:"synthesis-project",matches:[{
  utteranceId:"orphan-turn",eventCandidateIds:["missing-event"]
 }]};
 assert.throws(
  ()=>synthesizeNarrativeEventInterpretation({work,dialogueBridge}),
  /turno de diálogo apunta a un acontecimiento ausente/
 );
 const perspectiveClaims={projectId:"synthesis-project",groups:[{
  eventIds:["missing-event"]
 }]};
 assert.throws(
  ()=>synthesizeNarrativeEventInterpretation({work,perspectiveClaims}),
  /grupo de perspectiva apunta a un acontecimiento ausente/
 );
});

test("rejects duplicate dialogue utterance identifiers before building event context",()=>{
 const dialogueBridge={projectId:"synthesis-project",matches:[
  {utteranceId:"same-turn",eventCandidateIds:[]},
  {utteranceId:"same-turn",eventCandidateIds:[]}
 ]};
 assert.throws(
  ()=>synthesizeNarrativeEventInterpretation({work,dialogueBridge}),
  /utteranceId duplicados/
 );
});


test("rejects broken event-graph endpoints and temporal reference candidates",()=>{
 const brokenTemporal={...work,temporalEdges:[{
  ...work.temporalEdges[0],toEventId:"missing-event"
 }]};
 assert.throws(
  ()=>synthesizeNarrativeEventInterpretation({work:brokenTemporal}),
  /relación temporal referencia un acontecimiento ausente/
 );
 const brokenCandidate={...work,temporalEdges:[{
  ...work.temporalEdges[0],referenceEventCandidateIds:["missing-event"]
 }]};
 assert.throws(
  ()=>synthesizeNarrativeEventInterpretation({work:brokenCandidate}),
  /relación temporal referencia un acontecimiento ausente/
 );
 const brokenCausal={...work,causalEdges:[{
  ...work.causalEdges[0],causeEventId:"missing-event"
 }]};
 assert.throws(
  ()=>synthesizeNarrativeEventInterpretation({work:brokenCausal}),
  /vínculo causal interno referencia un acontecimiento ausente/
 );
 const brokenImpact={...work,characterImpacts:[{
  ...work.characterImpacts[0],eventId:"missing-event"
 }]};
 assert.throws(
  ()=>synthesizeNarrativeEventInterpretation({work:brokenImpact}),
  /impacto de personaje referencia un acontecimiento ausente/
 );
});

test("rejects duplicate identifiers in temporal, causal and character-impact edges",()=>{
 const duplicateTemporal={...work,temporalEdges:[
  ...work.temporalEdges,{...work.temporalEdges[0],fromEventId:"e2"}
 ]};
 assert.throws(
  ()=>synthesizeNarrativeEventInterpretation({work:duplicateTemporal}),
  /relaciones temporales contiene identificadores duplicados/
 );
 const duplicateCausal={...work,causalEdges:[
  ...work.causalEdges,{...work.causalEdges[0],causeEventId:"e2"}
 ]};
 assert.throws(
  ()=>synthesizeNarrativeEventInterpretation({work:duplicateCausal}),
  /vínculos causales contiene identificadores duplicados/
 );
 const duplicateImpact={...work,characterImpacts:[
  ...work.characterImpacts,{...work.characterImpacts[0],targetCharacterId:"ana"}
 ]};
 assert.throws(
  ()=>synthesizeNarrativeEventInterpretation({work:duplicateImpact}),
  /impactos de personajes contiene identificadores duplicados/
 );
});


test("does not attach stale-offset knowledge or reference claims whose quoted text differs from the event",()=>{
 const staleExcerpt="Mara cerró la ventana.";
 const staleEvidence={...evidence("chapter-1",staleExcerpt),start:0,end:staleExcerpt.length};
 const characterKnowledgeContext={projectId:"synthesis-project",evolution:{tracks:[{entries:[{
  entryId:"stale-knowledge",domain:"knowledge",continuityGroupId:"g-ana",
  sourceCharacterId:"ana",scopedCharacterId:"chapter-1@1::ana",itemId:"secret",
  timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,
  chronologyOrder:1,eventKind:"acquired",epistemicOrOriginKind:"fact",
  sourceStatus:"supported",sequenceStatus:"ordered",evidence:staleEvidence
 }]}]}};
 const related=evidence("chapter-3","Luis");
 const referenceChainContext={projectId:"synthesis-project",items:[{
  findingId:"stale-reference",candidateEntityId:"ana",pronounDocumentId:"chapter-1",
  candidateContextDocuments:["chapter-1","chapter-3"],relatedDocumentIds:["chapter-1","chapter-3"],
  chainContextStatus:"ambiguous-indirect-claims",resolutionStatus:"not-confirmed",
  linkedIndirectClaims:[{
   claimId:"stale-claim",annotationId:"stale-annotation",relationKind:"role-association",
   annotationStatus:"ambiguous",resolutionStatus:"not-confirmed",matchedEndpoint:"source",
   matchedEntityId:"ana",matchedDocumentId:"chapter-1",matchedContinuityStatus:"reviewed-continuity",
   relatedEndpoint:{entityId:"luis",scopedCharacterId:"luis@1",documentId:"chapter-3",revision:1,
    continuityGroupId:"g-luis",continuityStatus:"reviewed-continuity"},
   sourceEvidence:staleEvidence,targetEvidence:related,evidencePairVerified:true,
   evidenceDocumentRelation:"cross-document"
  }]
 }]};
 const report=synthesizeNarrativeEventInterpretation({work,characterKnowledgeContext,referenceChainContext});
 const first=report.dossiers.find(x=>x.eventId==="e1");
 assert.deepEqual(first.knowledgeObservations,[]);
 assert.deepEqual(first.referenceChainFindings,[]);
 assert.equal(report.counts.eventsWithKnowledgeObservations,0);
 assert.equal(report.counts.eventsWithReferenceChainContext,0);
});


test("marks prior knowledge as forgotten when a supported forgetting event precedes the decision",()=>{
 const characterArcs={projectId:"synthesis-project",dossiers:[{characterId:"ana",entries:[
  {annotationId:"decision-after-forgetting",kind:"decision",eventId:"e1",chronologyOrder:5,timelineId:"main",status:"supported",relationStatus:"unlinked",relatedAnnotationIds:[],evidence:evidence("chapter-1","Ana abrió la puerta.")}
 ]}]};
 const characterKnowledgeContext={projectId:"synthesis-project",evolution:{tracks:[{entries:[
  {entryId:"secret-acquired",domain:"knowledge",continuityGroupId:"g-ana",continuityStatus:"reviewed-continuity",sourceCharacterId:"ana",scopedCharacterId:"chapter-1@1::ana",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:1,eventKind:"acquired",epistemicOrOriginKind:"fact",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"secret-forgotten",domain:"knowledge",continuityGroupId:"g-ana",continuityStatus:"reviewed-continuity",sourceCharacterId:"ana",scopedCharacterId:"chapter-1@1::ana",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:4,eventKind:"forgotten",epistemicOrOriginKind:"fact",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")}
 ]}]}};
 const report=synthesizeNarrativeEventInterpretation({work,characterArcs,characterKnowledgeContext});
 const decision=report.dossiers.find(x=>x.eventId==="e1").characterArcEntries[0];
 const acquired=decision.precedingKnowledgeContext.find(x=>x.entryId==="secret-acquired");
 const forgotten=decision.precedingKnowledgeContext.find(x=>x.entryId==="secret-forgotten");
 assert.equal(acquired.itemStateAtDecision,"forgotten-before-decision");
 assert.equal(acquired.itemStateEvidenceEntryId,"secret-forgotten");
 assert.equal(acquired.itemEpistemicStateAtDecision,"fact");
 assert.equal(forgotten.itemStateAtDecision,"forgotten-before-decision");
 assert.equal(forgotten.itemEpistemicStateAtDecision,"fact");
});


test("keeps rumor epistemic status distinct from established fact at decision time",()=>{
 const characterArcs={projectId:"synthesis-project",dossiers:[{characterId:"ana",entries:[
  {annotationId:"decision-on-rumor",kind:"decision",eventId:"e1",chronologyOrder:5,timelineId:"main",status:"supported",relationStatus:"unlinked",relatedAnnotationIds:[],evidence:evidence("chapter-1","Ana abrió la puerta.")}
 ]}]};
 const characterKnowledgeContext={projectId:"synthesis-project",evolution:{tracks:[{entries:[
  {entryId:"rumor-source",domain:"knowledge",continuityGroupId:"g-ana",continuityStatus:"reviewed-continuity",sourceCharacterId:"ana",scopedCharacterId:"chapter-1@1::ana",itemId:"hidden-king",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:2,eventKind:"acquired",epistemicOrOriginKind:"rumor",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")}
 ]}]}};
 const report=synthesizeNarrativeEventInterpretation({work,characterArcs,characterKnowledgeContext});
 const decision=report.dossiers.find(x=>x.eventId==="e1").characterArcEntries[0];
 const rumor=decision.precedingKnowledgeContext.find(x=>x.entryId==="rumor-source");
 assert.equal(rumor.itemStateAtDecision,"observed-before-decision");
 assert.equal(rumor.itemEpistemicStateAtDecision,"rumor");
});
