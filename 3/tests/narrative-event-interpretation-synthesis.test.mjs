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

test("rejects reports from another project and causal links to missing events",()=>{
 assert.throws(()=>synthesizeNarrativeEventInterpretation({work,dialogueExchanges:{projectId:"other",findings:[]}}),/mismo proyecto/u);
 assert.throws(()=>synthesizeNarrativeEventInterpretation({work,dialogueBridge:{projectId:"other",matches:[]}}),/mismo proyecto/u);
 assert.throws(()=>synthesizeNarrativeEventInterpretation({work,crossDocumentCausalLinks:{projectId:"synthesis-project",links:[{causeEventId:"missing",effectEventId:"e1"}]}}),/acontecimiento ausente/u);
});
