import test from "node:test";
import assert from "node:assert/strict";
import {
  analyzeNarrativeComprehensionCandidates,
  analyzeNarrativeSignals,
  identifyNarrativeDialogueAttributionCandidates,
  scanMultilingualConnectiveCandidates,
  identifyNarrativeCausalCueLinkCandidates,
  identifyNarrativeTemporalRelationCandidates,
  linkNarrativeEventEntities,
  buildNarrativeEventContextGraph
} from "../dist/index.js";

function evidence(snapshot,needle,from=0){
  const start=snapshot.text.indexOf(needle,from);
  assert.notEqual(start,-1,"fixture evidence must exist: "+needle);
  return {projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,start,end:start+needle.length,excerpt:needle};
}

test("composes dialogue, event, temporal, entity and causal-cue evidence over a complete short narrative",()=>{
  const text="Mara corrió. El guardia gritó: «Detente». Más tarde, la puerta se abrió porque Mara volvió.";
  const snapshot={requestId:"whole-story",projectId:"whole-story-tests",documentId:"story-1",revision:1,language:"es",sourceFormat:"txt",text};
  const narrative=analyzeNarrativeSignals({requestId:"whole-story",snapshot});
  const dialogue=identifyNarrativeDialogueAttributionCandidates({snapshot,report:narrative});
  const connectives=scanMultilingualConnectiveCandidates(snapshot);
  const causal=identifyNarrativeCausalCueLinkCandidates({snapshot,narrative,connectives});
  const temporal=identifyNarrativeTemporalRelationCandidates(narrative);
  const entities=linkNarrativeEventEntities({report:narrative,entityMentions:[
    {entityId:"guardia",entityKind:"character",status:"supported",annotationOrigin:"synthetic-test",evidence:evidence(snapshot,"guardia")},
    {entityId:"puerta",entityKind:"object",status:"supported",annotationOrigin:"synthetic-test",evidence:evidence(snapshot,"puerta")}
  ]});
  const graph=buildNarrativeEventContextGraph({projectId:snapshot.projectId,temporal,entityLinks:entities});

  assert.equal(narrative.eventCandidates.length,3);
  assert.equal(dialogue.counts.uniquelyLinkedSpans,1);
  assert.equal(dialogue.candidates[0].speechEvidence.excerpt,"gritó");
  assert.equal(causal.counts.pairedCues,1);
  assert.equal(causal.candidates[0].causalDirection,"not-inferred");
  assert.ok(temporal.relations.length>=1);
  assert.ok(graph.eventCount>=2);
  assert.ok(graph.entityCooccurrenceCount>=2);
  assert.ok(graph.events.some(event=>event.participants.some(participant=>participant.entityId==="guardia")));
  assert.ok(graph.events.every(event=>event.participants.every(participant=>participant.semanticRole==="not-assessed")));
});


test("public orchestrator returns one coherent evidence-bound report for the whole story",()=>{
  const text="Mara corrió. El guardia gritó: «Detente». Más tarde, la puerta se abrió porque Mara volvió.";
  const snapshot={requestId:"whole-story-orchestrated",projectId:"whole-story-tests",documentId:"story-2",revision:1,language:"es",sourceFormat:"txt",text};
  const report=analyzeNarrativeComprehensionCandidates({requestId:snapshot.requestId,snapshot,entityMentions:[
    {entityId:"guardia",entityKind:"character",status:"supported",annotationOrigin:"synthetic-test",evidence:evidence(snapshot,"guardia")},
    {entityId:"puerta",entityKind:"object",status:"supported",annotationOrigin:"synthetic-test",evidence:evidence(snapshot,"puerta")}
  ]});
  assert.equal(report.version,"0.1.0");
  assert.equal(report.counts.eventCandidates,3);
  assert.equal(report.counts.quotedDialogueSpans,1);
  assert.equal(report.counts.causalEventPairCandidates,1);
  assert.ok(report.counts.temporalRelationCandidates>=1);
  assert.ok(report.counts.graphEvents>=2);
  assert.equal(report.causalCueLinks.candidates[0].causalDirection,"not-inferred");
});


test("orchestrator abstains from inventing character mentions when no upstream entities are supplied",()=>{
  const text="Mara corrió.";
  const snapshot={requestId:"no-entities",projectId:"whole-story-tests",documentId:"story-no-entities",revision:1,language:"es",sourceFormat:"txt",text};
  const report=analyzeNarrativeComprehensionCandidates({requestId:snapshot.requestId,snapshot});
  assert.equal(report.counts.eventCandidates,1);
  assert.equal(report.counts.entityEventLinks,0);
  assert.equal(report.counts.graphEvents,0);
  assert.equal(report.eventEntityLinks.links.length,0);
});


test("orchestrator connects upstream pronoun candidates to event and dialogue context without confirming identity",()=>{
  const text="Mara corrió y el guardia dijo: «Yo vuelvo».";
  const snapshot={requestId:"pronoun-dialogue",projectId:"whole-story-tests",documentId:"story-pronoun",revision:1,language:"es",sourceFormat:"txt",text};
  const mention=evidence(snapshot,"guardia");
  const pronoun=evidence(snapshot,"Yo");
  const report=analyzeNarrativeComprehensionCandidates({
    requestId:snapshot.requestId,snapshot,
    entityMentions:[{entityId:"guardia",entityKind:"character",status:"supported",annotationOrigin:"synthetic-test",evidence:mention}],
    pronounReferences:[{
      findingId:"pronoun-yo",role:"speaker",pronoun:"Yo",pronounEvidence:pronoun,
      candidates:[{entityId:"guardia",entityKind:"character",matchedForm:"guardia",matchType:"canonical-name",
        matchTypeVerification:"upstream-unverified",mentionEvidence:mention,distanceInUtf16:pronoun.start-mention.end,
        grammaticalCompatibility:"not-assessed"}],
      candidateStatus:"single-candidate",resolutionStatus:"not-confirmed",reviewStatus:"candidate"
    }],
    dialogueEvents:[{utteranceId:"utterance-1",speakerId:"guardia",recipientId:"Mara",timelineId:"scene-1",
      chronologyOrder:1,status:"supported",eventKind:"reference",evidence:evidence(snapshot,"Yo vuelvo")}]
  });
  assert.equal(report.counts.pronounReferences,1);
  assert.equal(report.counts.pronounEventContextItems,1);
  assert.equal(report.counts.pronounDialogueMatches,1);
  assert.equal(report.pronounEventContext.items[0].resolutionStatus,"not-confirmed");
  assert.equal(report.pronounEventContext.items[0].semanticRole,"not-assessed");
  assert.equal(report.pronounDialogueBridge.matches[0].resolutionStatus,"not-confirmed");
  assert.equal(report.pronounDialogueBridge.matches[0].participantCandidateMatch,true);
});
