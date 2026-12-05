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
  {entryId:"prior-knowledge",domain:"knowledge",continuityGroupId:"g-ana",sourceCharacterId:"ana",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:2,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"ambiguous-memory",domain:"memory",continuityGroupId:"g-ana",sourceCharacterId:"ana",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:3,eventKind:"recalled",epistemicOrOriginKind:"remembered",sourceStatus:"ambiguous",sequenceStatus:"order-tie",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"later-knowledge",domain:"knowledge",continuityGroupId:"g-ana",sourceCharacterId:"ana",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:6,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"other-character",domain:"knowledge",continuityGroupId:"g-luis",sourceCharacterId:"luis",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:1,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"other-timeline",domain:"knowledge",continuityGroupId:"g-ana",sourceCharacterId:"ana",itemId:"secret",timelineId:"alternate",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:1,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"other-document",domain:"knowledge",continuityGroupId:"g-ana",sourceCharacterId:"ana",itemId:"secret",timelineId:"main",documentId:"chapter-2",revision:1,documentOrder:2,chronologyOrder:1,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-2","La alarma sonó.")}
 ]}]}};
 const report=synthesizeNarrativeEventInterpretation({work,characterArcs,characterKnowledgeContext});
 const decision=report.dossiers.find(x=>x.eventId==="e1").characterArcEntries[0];
 assert.deepEqual(decision.precedingKnowledgeContext.map(x=>x.entryId),["prior-knowledge","ambiguous-memory"]);
 assert.equal(decision.precedingKnowledgeContext[0].contextStatus,"earlier-ordered-observation");
 assert.equal(decision.precedingKnowledgeContext[1].contextStatus,"review-required");
 assert.equal(report.counts.eventsWithPrecedingKnowledgeContext,1);
 assert.equal(report.counts.precedingKnowledgeContextEntries,2);
 assert.equal(report.counts.ambiguousPrecedingKnowledgeContextEntries,1);
 assert.ok(report.dossiers.find(x=>x.eventId==="e1").reviewSignals.includes("character-decision-prior-knowledge-review-required"));
 assert.ok(report.limitations.some(x=>x.includes("no evidencia de motivo ni causa")));
});
test("attaches earlier same-character dialogue as decision context and preserves ambiguous turns",()=>{
 const contextualWork={...work,events:[event("e1","chapter-1","Antes. Ana abrió la puerta."),work.events[1]]};
 const characterArcs={projectId:"synthesis-project",dossiers:[{characterId:"ana",entries:[
  {annotationId:"decision-dialogue",kind:"decision",eventId:"e1",chronologyOrder:2,timelineId:"main",status:"supported",relationStatus:"unlinked",relatedAnnotationIds:[],evidence:evidence("chapter-1","Ana abrió la puerta.",7)}
 ]}]};
 const dialogueBridge={projectId:"synthesis-project",matches:[
  {utteranceId:"u-prior",utteranceEvidence:evidence("chapter-1","Antes."),speakerId:"ana",recipientId:"guard",timelineId:"main",eventKind:"statement",sourceStatus:"supported",resolutionStatus:"not-confirmed",eventCandidateIds:["e1"],matchStatus:"unique-containing-event"},
  {utteranceId:"u-ambiguous-prior",utteranceEvidence:evidence("chapter-1","Antes."),speakerId:"guard",recipientId:"ana",timelineId:"main",eventKind:"question",sourceStatus:"ambiguous",resolutionStatus:"not-confirmed",eventCandidateIds:["e1","e2"],matchStatus:"ambiguous-containing-events"},
  {utteranceId:"u-later",utteranceEvidence:evidence("chapter-1","Ana abrió la puerta.",7),speakerId:"ana",recipientId:"guard",timelineId:"main",eventKind:"statement",sourceStatus:"supported",resolutionStatus:"not-confirmed",eventCandidateIds:["e1"],matchStatus:"unique-containing-event"},
  {utteranceId:"u-other-character",utteranceEvidence:evidence("chapter-1","Antes."),speakerId:"luis",recipientId:"guard",timelineId:"main",eventKind:"statement",sourceStatus:"supported",resolutionStatus:"not-confirmed",eventCandidateIds:["e1"],matchStatus:"unique-containing-event"},
  {utteranceId:"u-other-timeline",utteranceEvidence:evidence("chapter-1","Antes."),speakerId:"ana",recipientId:"guard",timelineId:"alternate",eventKind:"statement",sourceStatus:"supported",resolutionStatus:"not-confirmed",eventCandidateIds:["e1"],matchStatus:"unique-containing-event"},
  {utteranceId:"u-other-document",utteranceEvidence:evidence("chapter-2","La alarma sonó."),speakerId:"ana",recipientId:"guard",timelineId:"main",eventKind:"statement",sourceStatus:"supported",resolutionStatus:"not-confirmed",eventCandidateIds:["e2"],matchStatus:"unique-containing-event"}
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
  {entryId:"knowledge:k1",domain:"knowledge",continuityGroupId:"continuity-ana",sourceCharacterId:"ana",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:2,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"memory:m1",domain:"memory",continuityGroupId:"continuity-ana",sourceCharacterId:"ana",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:3,eventKind:"recalled",epistemicOrOriginKind:"remembered",sourceStatus:"ambiguous",sequenceStatus:"order-tie",sourceEventId:"k1",sourceRelation:"transmitted",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"knowledge:other-revision",domain:"knowledge",continuityGroupId:"continuity-ana",sourceCharacterId:"ana",itemId:"secret",timelineId:"main",documentId:"chapter-1",revision:2,documentOrder:1,chronologyOrder:4,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:{...evidence("chapter-1","Ana abrió la puerta."),revision:2}},
  {entryId:"knowledge:other-document",domain:"knowledge",continuityGroupId:"continuity-ana",sourceCharacterId:"ana",itemId:"secret",timelineId:"main",documentId:"chapter-3",revision:1,documentOrder:2,chronologyOrder:1,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-3","La alarma sonó.")}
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

test("adds cross-document prior knowledge only with explicit editorial order and reviewed identity continuity",()=>{
 const characterArcs={projectId:"synthesis-project",dossiers:[{characterId:"ana",entries:[
  {annotationId:"decision-in-chapter-2",kind:"decision",eventId:"e2",chronologyOrder:1,timelineId:"main",status:"supported",relationStatus:"unlinked",relatedAnnotationIds:[],evidence:evidence("chapter-2","La alarma sonó.")}
 ]}]};
 const characterKnowledgeContext={projectId:"synthesis-project",evolution:{tracks:[{entries:[
  {entryId:"chapter-1-knowledge",domain:"knowledge",continuityGroupId:"continuity-ana",sourceCharacterId:"ana",itemId:"alarm-secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:9,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"chapter-1-ambiguous-memory",domain:"memory",continuityGroupId:"continuity-ana",sourceCharacterId:"ana",itemId:"alarm-secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:10,eventKind:"recalled",epistemicOrOriginKind:"remembered",sourceStatus:"ambiguous",sequenceStatus:"order-tie",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"other-identity",domain:"knowledge",continuityGroupId:"continuity-luis",sourceCharacterId:"ana",itemId:"alarm-secret",timelineId:"main",documentId:"chapter-1",revision:1,documentOrder:1,chronologyOrder:8,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-1","Ana abrió la puerta.")},
  {entryId:"later-chapter",domain:"knowledge",continuityGroupId:"continuity-ana",sourceCharacterId:"ana",itemId:"alarm-secret",timelineId:"main",documentId:"chapter-2",revision:1,documentOrder:2,chronologyOrder:2,eventKind:"acquired",epistemicOrOriginKind:"reported",sourceStatus:"supported",sequenceStatus:"ordered",evidence:evidence("chapter-2","La alarma sonó.")}
 ]}]}};
 const documentOrders=[{documentId:"chapter-1",revision:1,documentOrder:1},{documentId:"chapter-2",revision:1,documentOrder:2}];
 const characterContinuityBindings=[{characterId:"ana",continuityGroupId:"continuity-ana",status:"reviewed-continuity"}];
 const withoutReview=synthesizeNarrativeEventInterpretation({work,characterArcs,characterKnowledgeContext,documentOrders});
 assert.deepEqual(withoutReview.dossiers.find(x=>x.eventId==="e2").characterArcEntries[0].precedingKnowledgeContext,[]);
 const report=synthesizeNarrativeEventInterpretation({work,characterArcs,characterKnowledgeContext,documentOrders,characterContinuityBindings});
 const context=report.dossiers.find(x=>x.eventId==="e2").characterArcEntries[0].precedingKnowledgeContext;
 assert.deepEqual(context.map(x=>x.entryId),["chapter-1-knowledge","chapter-1-ambiguous-memory"]);
 assert.equal(context[0].contextStatus,"earlier-ordered-cross-document-observation");
 assert.equal(context[0].continuityGroupId,"continuity-ana");
 assert.equal(context[1].contextStatus,"review-required");
 assert.equal(report.counts.precedingKnowledgeContextEntries,2);
 assert.equal(report.counts.crossDocumentPrecedingKnowledgeContextEntries,1);
 assert.equal(report.counts.ambiguousPrecedingKnowledgeContextEntries,1);
 assert.ok(report.dossiers.find(x=>x.eventId==="e2").reviewSignals.includes("character-decision-prior-knowledge-review-required"));
});
test("rejects cross-document knowledge context bindings that are not reviewed or use duplicate editorial order",()=>{
 assert.throws(()=>synthesizeNarrativeEventInterpretation({work,documentOrders:[
  {documentId:"chapter-1",revision:1,documentOrder:1},{documentId:"chapter-2",revision:1,documentOrder:1}
 ]}),/orden editorial/u);
 assert.throws(()=>synthesizeNarrativeEventInterpretation({work,characterContinuityBindings:[
  {characterId:"ana",continuityGroupId:"continuity-ana",status:"identity-conflict"}
 ]}),/continuidad interdocumental/u);
});
