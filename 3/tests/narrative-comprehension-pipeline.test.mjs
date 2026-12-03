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
  buildNarrativeEventContextGraph,
  buildNarrativeCharacterEventTrajectories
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


test("orchestrator composes cross-document character continuity from explicit editorial sequence",()=>{
  const firstText="La viajera corrió al puerto.";
  const secondText="La capitana corrió al puerto.";
  const first={requestId:"continuity-1",projectId:"continuity-project",documentId:"chapter-1",revision:1,language:"es",sourceFormat:"txt",text:firstText};
  const second={requestId:"continuity-2",projectId:"continuity-project",documentId:"chapter-2",revision:1,language:"es",sourceFormat:"txt",text:secondText};
  const report=analyzeNarrativeComprehensionCandidates({
    requestId:second.requestId,snapshot:second,
    continuityDocuments:[
      {snapshot:first,entityMentions:[{entityId:"character-7",entityKind:"character",status:"supported",evidence:evidence(first,"viajera")}]},
      {snapshot:second,entityMentions:[
        {entityId:"character-7",entityKind:"character",status:"supported",annotationOrigin:"unspecified",evidence:evidence(second,"capitana")},
        {entityId:"unresolved-ambiguous",entityKind:"character",status:"ambiguous",evidence:evidence(second,"puerto")}
      ]}
    ]
  });
  assert.equal(report.counts.continuityDocuments,2);
  assert.equal(report.counts.recurringCharacters,1);
  assert.equal(report.documentContinuity.recurringCharacters[0].entityId,"character-7");
  assert.equal(report.documentContinuity.recurringCharacters[0].identityStatus,"upstream-id-unverified");
  assert.deepEqual(report.documentContinuity.recurringCharacters[0].observedForms,["viajera","capitana"]);
  assert.deepEqual(report.documentContinuity.recurringCharacters[0].occurrences.map(item=>item.annotationOrigin),["unspecified","unspecified"]);
  assert.throws(()=>analyzeNarrativeComprehensionCandidates({
    requestId:"invalid-provenance",snapshot:second,
    continuityDocuments:[{snapshot:second,entityMentions:[{
      entityId:"character-invalid",entityKind:"character",status:"supported",
      annotationOrigin:"guessed",evidence:evidence(second,"capitana")
    }]}]
  }),/procedencia/);
  assert.equal(report.documentContinuity.excludedAmbiguousMentions,1);
  assert.equal(report.continuityEventLinks.length,2);
  assert.equal(report.counts.continuityEventLinks,3);
  assert.equal(report.counts.characterEventTrajectories,1);
  assert.equal(report.counts.trajectoryEventLinks,2);
  assert.equal(report.characterEventTrajectories.length,1);
  const trajectory=report.characterEventTrajectories[0];
  assert.equal(trajectory.entityId,"character-7");
  assert.equal(trajectory.identityStatus,"upstream-id-unverified");
  assert.equal(trajectory.documentOccurrences.length,2);
  assert.equal(trajectory.eventLinkCount,2);
  assert.equal(trajectory.candidateEventLinkCount,2);
  assert.equal(trajectory.ambiguousEventLinkCount,0);
  assert.equal(trajectory.documentsWithoutEventLink,0);
  assert.deepEqual(trajectory.documentOccurrences.map(item=>item.annotationOrigin),["unspecified","unspecified"]);
  assert.ok(trajectory.documentOccurrences.every(item=>item.eventLinks.every(link=>link.semanticRole==="not-assessed")));
  const incompleteTrajectory=buildNarrativeCharacterEventTrajectories({continuity:report.documentContinuity,eventLinks:[report.continuityEventLinks[1]]})[0];
  assert.equal(incompleteTrajectory.documentsWithoutEventLink,1);
  assert.equal(incompleteTrajectory.eventLinkCount,1);
  assert.throws(()=>buildNarrativeCharacterEventTrajectories({continuity:report.documentContinuity,eventLinks:[report.continuityEventLinks[0],report.continuityEventLinks[0]]}),/único/);
  assert.throws(()=>buildNarrativeCharacterEventTrajectories({continuity:report.documentContinuity,eventLinks:[{...report.continuityEventLinks[0],revision:2}]}),/revisión/);
  const corruptedReport={...report.continuityEventLinks[0].report,links:report.continuityEventLinks[0].report.links.map(link=>({...link,eventEvidence:{...link.eventEvidence,documentId:"chapter-2"}}))};
  assert.throws(()=>buildNarrativeCharacterEventTrajectories({continuity:report.documentContinuity,eventLinks:[{documentId:"chapter-1",revision:1,report:corruptedReport}]}),/fuera del proyecto/);
  const malformedEvidenceReport={...report.continuityEventLinks[0].report,links:report.continuityEventLinks[0].report.links.map(link=>({...link,eventEvidence:{...link.eventEvidence,excerpt:"x"}}))};
  assert.throws(()=>buildNarrativeCharacterEventTrajectories({continuity:report.documentContinuity,eventLinks:[{documentId:"chapter-1",revision:1,report:malformedEvidenceReport}]}),/fuera del proyecto/);
  const firstLinks=report.continuityEventLinks[0].report.links;
  const secondLinks=report.continuityEventLinks[1].report.links;
  assert.ok(firstLinks.some(link=>link.entityId==="character-7"&&link.status==="candidate"));
  assert.ok(secondLinks.some(link=>link.entityId==="character-7"&&link.status==="candidate"));
  assert.ok(secondLinks.some(link=>link.entityId==="unresolved-ambiguous"&&link.status==="ambiguous"));
  assert.ok(report.continuityEventLinks.every(item=>item.report.links.every(link=>
    link.eventEvidence.documentId===item.documentId&&link.mentionEvidence.documentId===item.documentId
  )));
  assert.ok(report.continuityEventLinks.every(item=>item.report.links.every(link=>link.semanticRole==="not-assessed")));
  assert.ok(report.continuityEventLinks.every(item=>item.report.links.every(link=>link.annotationOrigin==="unspecified")));
  const secondNarrative=analyzeNarrativeSignals({requestId:"continuity-graph",snapshot:second});
  const continuityGraph=buildNarrativeEventContextGraph({
    projectId:second.projectId,
    temporal:identifyNarrativeTemporalRelationCandidates(secondNarrative),
    entityLinks:report.continuityEventLinks[1].report
  });
  assert.equal(continuityGraph.unspecifiedEntityCooccurrenceCount,2);
  assert.equal(continuityGraph.humanAuthoredEntityCooccurrenceCount,0);
  assert.equal(continuityGraph.syntheticEntityCooccurrenceCount,0);
});

test("orchestrator rejects cross-document continuity sequences that omit the current snapshot",()=>{
  const current={requestId:"continuity-current",projectId:"continuity-project",documentId:"current",revision:2,language:"es",sourceFormat:"txt",text:"Mara volvió."};
  const other={requestId:"continuity-other",projectId:"continuity-project",documentId:"other",revision:1,language:"es",sourceFormat:"txt",text:"Mara llegó."};
  assert.throws(()=>analyzeNarrativeComprehensionCandidates({
    requestId:current.requestId,snapshot:current,
    continuityDocuments:[{snapshot:other,entityMentions:[]}]
  }),/incluir el snapshot actual/);
});


test("full orchestrator preserves negated, hypothetical and interrogative event status",()=>{
  const cases=[
    ["es","Mara no abrió la puerta.","ambiguous"],
    ["es","Si Mara abre la puerta.","hypothetical"],
    ["en","Did Mara open the door?","question"]
  ];
  for(const [language,text,status] of cases){
    const snapshot={requestId:"epistemic-"+language,projectId:"epistemic-pipeline",documentId:"doc-"+language,revision:1,language,sourceFormat:"txt",text};
    const report=analyzeNarrativeComprehensionCandidates({requestId:snapshot.requestId,snapshot});
    assert.equal(report.counts.eventCandidates,1,text);
    assert.equal(report.narrative.eventCandidates[0].status,status,text);
    assert.ok(report.narrative.eventCandidates[0].predicateSignals.length>0,text);
    assert.equal(report.counts.entityEventLinks,0,text);
  }
});

test("continuity sequence must match current project and language as well as document revision",()=>{
  const current={requestId:"continuity-current-language",projectId:"continuity-project",documentId:"current",revision:2,language:"es",sourceFormat:"txt",text:"Mara volvió."};
  const mismatched={...current,language:"pt"};
  assert.throws(()=>analyzeNarrativeComprehensionCandidates({
    requestId:current.requestId,snapshot:current,
    continuityDocuments:[{snapshot:mismatched,entityMentions:[]}]
  }),/incluir el snapshot actual/);
});
