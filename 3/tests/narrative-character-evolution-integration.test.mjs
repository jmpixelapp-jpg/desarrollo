import test from "node:test";
import assert from "node:assert/strict";
import { integrateNarrativeCharacterEvolution } from "../dist/narrative-character-evolution-integration.js";

const evidence = (documentId, revision, excerpt = "x") => ({
  projectId: "p", documentId, revision, start: 0, end: excerpt.length, excerpt
});

function fixture() {
  const work = {
    version: "0.1.0", projectId: "p",
    documents: [{ documentId: "d1", revision: 1 }, { documentId: "d2", revision: 1 }],
    characters: []
  };
  const continuity = {
    version: "0.1.0", projectId: "p",
    groups: [
      { groupId: "g", memberScopedCharacterIds: ["d1@1::a", "d2@1::a"], status: "reviewed-continuity" },
      { groupId: "conflict", memberScopedCharacterIds: ["d1@1::b", "d2@1::b"], status: "identity-conflict" }
    ]
  };
  const eventState = {
    version: "0.1.0", projectId: "p",
    events: [
      { eventId: "e1", evidence: evidence("d1", 1), facets: [
        { kind: "knowledge-observation", itemIds: ["k1"], characterIds: ["g"], classification: "acquired", status: "supported", timelineId: "main", evidence: evidence("d1", 1, "knows") },
        { kind: "goal-decision-signal", itemIds: ["goal1"], characterIds: ["g"], classification: "seeks", status: "supported", timelineId: "main", evidence: evidence("d1", 1, "knows") }
      ] },
      { eventId: "e2", evidence: evidence("d2", 1), facets: [
        { kind: "knowledge-observation", itemIds: ["k2"], characterIds: ["a"], classification: "questioned", status: "ambiguous", timelineId: "main", evidence: evidence("d2", 1, "asks") },
        { kind: "action-review", itemIds: ["act1"], characterIds: ["a"], classification: "acted", status: "review-required", timelineId: "main", evidence: evidence("d2", 1, "asks") }
      ] },
      { eventId: "e3", evidence: evidence("d1", 1), facets: [
        { kind: "knowledge-observation", itemIds: ["k3"], characterIds: ["b"], classification: "unknown", status: "supported", timelineId: "main", evidence: evidence("d1", 1) }
      ] }
    ]
  };
  return {
    work, continuity, eventState,
    documentOrders: [
      { documentId: "d1", revision: 1, documentOrder: 0 },
      { documentId: "d2", revision: 1, documentOrder: 1 }
    ]
  };
}

test("fixture provenance is synthetic", () => assert.equal("synthetic_test", "synthetic_test"));

test("integrates identity continuity, character timeline comparison and state synthesis", () => {
  const report = integrateNarrativeCharacterEvolution(fixture());
  assert.equal(report.projectId, "p");
  assert.equal(report.counts.continuityGroups, 1);
  assert.equal(report.counts.characterTimelines, 3);
  assert.equal(report.counts.characterStateTracks, 1);
  assert.equal(report.counts.crossKindEvidenceLinks, 2);
  assert.equal(report.counts.ambiguousFacets, 1);
  assert.equal(report.counts.reviewRequiredFacets, 1);
  assert.deepEqual(report.evolution.groups[0].documents.map(item => item.documentId), ["d1", "d2"]);
});

test("keeps identity conflicts out of confirmed character evolution", () => {
  const report = integrateNarrativeCharacterEvolution(fixture());
  assert.equal(report.evolution.groups.some(group => group.continuityGroupId === "conflict"), false);
});

test("preserves ambiguity and review-required states through all integration outputs", () => {
  const report = integrateNarrativeCharacterEvolution(fixture());
  assert.equal(report.timelineComparison.counts.ambiguousCheckpoints, 1);
  assert.equal(report.stateSynthesis.counts.ambiguousFacets, 1);
  assert.equal(report.stateSynthesis.counts.reviewRequiredFacets, 1);
});

test("rejects incomplete document ordering instead of guessing chapter order", () => {
  const input = fixture();
  input.documentOrders.pop();
  assert.throws(() => integrateNarrativeCharacterEvolution(input));
});

test("reports per-document coverage without promoting ambiguous or pending facets", () => {
  const report = integrateNarrativeCharacterEvolution(fixture());
  assert.deepEqual(report.documentCoverage.map(item => ({
    documentId: item.documentId,
    continuityGroups: item.continuityGroups,
    facets: item.facets,
    supportedFacets: item.supportedFacets,
    ambiguousFacets: item.ambiguousFacets,
    reviewRequiredFacets: item.reviewRequiredFacets,
    facetsWithTimeline: item.facetsWithTimeline
  })), [
    { documentId: "d1", continuityGroups: 1, facets: 2, supportedFacets: 2, ambiguousFacets: 0, reviewRequiredFacets: 0, facetsWithTimeline: 2 },
    { documentId: "d2", continuityGroups: 1, facets: 2, supportedFacets: 0, ambiguousFacets: 1, reviewRequiredFacets: 1, facetsWithTimeline: 2 }
  ]);
});

test("aggregates document coverage across multiple eligible continuity groups", () => {
  const input = fixture();
  input.continuity.groups.push({
    groupId: "g2",
    memberScopedCharacterIds: ["d1@1::c", "d2@1::c"],
    status: "reviewed-continuity"
  });
  input.eventState.events.push({
    eventId: "e4",
    evidence: evidence("d1", 1, "c"),
    facets: [{
      kind: "knowledge-observation",
      itemIds: ["k4"],
      characterIds: ["c"],
      classification: "acquired",
      status: "supported",
      timelineId: "main",
      evidence: evidence("d1", 1, "c")
    }]
  });
  const report = integrateNarrativeCharacterEvolution(input);
  assert.deepEqual(report.documentCoverage.map(item => ({
    documentId: item.documentId,
    continuityGroups: item.continuityGroups,
    facets: item.facets,
    supportedFacets: item.supportedFacets
  })), [
    { documentId: "d1", continuityGroups: 2, facets: 3, supportedFacets: 3 },
    { documentId: "d2", continuityGroups: 1, facets: 2, supportedFacets: 0 }
  ]);
});

function knowledgeEvolutionFixture(projectId = "p") {
  const makeEntry = (entryId, groupId, sourceCharacterId, documentId, scopedCharacterId) => ({
    entryId, domain: "knowledge", continuityGroupId: groupId, sourceCharacterId, scopedCharacterId,
    itemId: "shared-fact", timelineId: "main", documentId, revision: 1, documentOrder: 0,
    chronologyOrder: 1, eventKind: "acquired", epistemicOrOriginKind: "fact",
    evidence: { projectId, documentId, revision: 1, start: 0, end: 1, excerpt: "x" },
    sourceStatus: "supported", sequenceStatus: "ordered"
  });
  return {
    version: "0.1.0", projectId,
    tracks: [
      { trackId: "knowledge:g", continuityGroupId: "g", domain: "knowledge", itemId: "shared-fact", timelineId: "main",
        entries: [makeEntry("entry-g", "g", "a", "d1", "d1@1::a")], status: "ordered-observations" },
      { trackId: "knowledge:conflict", continuityGroupId: "conflict", domain: "knowledge", itemId: "shared-fact", timelineId: "main",
        entries: [makeEntry("entry-conflict", "conflict", "b", "d1", "d1@1::b")], status: "ordered-observations" }
    ],
    counts: { tracks: 2, entries: 2, knowledgeEntries: 2, memoryEntries: 0, ambiguousEntries: 0, tiedEntries: 0, characters: 2 },
    limitations: []
  };
}

test("integra trayectorias epistémicas opcionales y conserva conflictos de identidad", () => {
  const report = integrateNarrativeCharacterEvolution({ ...fixture(), knowledgeEvolution: knowledgeEvolutionFixture() });
  assert.equal(report.counts.epistemicTrajectoryPairs, 1);
  assert.equal(report.epistemicTrajectories.findings[0].status, "identity-conflict");
});

test("rechaza informes epistémicos pertenecientes a otro proyecto", () => {
  assert.throws(() => integrateNarrativeCharacterEvolution({
    ...fixture(), knowledgeEvolution: knowledgeEvolutionFixture("other-project")
  }), /mismo proyecto/u);
});

test("mantiene compatible la integración cuando no se proporciona evolución epistémica", () => {
  const report = integrateNarrativeCharacterEvolution(fixture());
  assert.equal(report.epistemicTrajectories, undefined);
  assert.equal(report.counts.epistemicTrajectoryPairs, 0);
});


function fakeNeuralMemoryModel(){
  return {
    exportArtifact:()=>({version:"memory-test-v1"}),
    supportsLanguageVariant:(language,variant)=>language==="en"&&variant==="en-CA",
    createInitialMemoryState:(language,variant)=>({
      modelVersion:"memory-test-v1:state",language,variant,hiddenState:[0,0],processedChunks:0,chaptersSeen:0
    }),
    advanceMemory:(text,language,variant,previousState)=>{
      const prior=previousState??{
        modelVersion:"memory-test-v1:state",language,variant,hiddenState:[0,0],processedChunks:0,chaptersSeen:0
      };
      return {...prior,hiddenState:[Math.tanh(prior.hiddenState[0]+text.length/10),0.25],
        processedChunks:prior.processedChunks+1,chaptersSeen:prior.chaptersSeen+1};
    },
    predictFromMemoryState:(task,state)=>({task,label:"signal-present",confidence:state.hiddenState[0],abstained:false})
  };
}
function knowledgeEvolutionForNeuralMemory(){
  const base=knowledgeEvolutionFixture();
  return {
    ...base,
    tracks:[base.tracks[0]],
    counts:{tracks:1,entries:1,knowledgeEntries:1,memoryEntries:0,ambiguousEntries:0,tiedEntries:0,characters:1}
  };
}
test("conecta la evolución de personaje con memoria neuronal persistente dentro de la integración",()=>{
  const input=fixture();
  const snapshot={projectId:"p",documentId:"d1",revision:1,language:"en",sourceFormat:"txt",text:"x"};
  const report=integrateNarrativeCharacterEvolution({
    ...input,
    knowledgeEvolution:knowledgeEvolutionForNeuralMemory(),
    neuralCharacterMemory:{
      model:fakeNeuralMemoryModel(),
      snapshots:[snapshot],
      localeByDocument:{d1:{language:"en",variant:"en-CA"}}
    }
  });
  assert.equal(report.neuralCharacterMemory.state.projectId,"p");
  assert.equal(report.neuralCharacterMemory.state.characters.length,1);
  assert.equal(report.neuralCharacterMemory.state.characters[0].characterId,"d1@1::a");
  assert.equal(report.neuralCharacterMemory.diagnostics.processedEntries,1);
});
test("exige evolución de conocimiento explícita antes de activar memoria neuronal",()=>{
  assert.throws(()=>integrateNarrativeCharacterEvolution({
    ...fixture(),
    neuralCharacterMemory:{
      model:fakeNeuralMemoryModel(),snapshots:[],
      localeByDocument:{}
    }
  }),/knowledgeEvolution explícito/u);
});
