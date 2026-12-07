import test from "node:test";
import assert from "node:assert/strict";
import {
  NarrativeNeuralSequenceEngine,
  NARRATIVE_NEURAL_SEQUENCE_TASKS,
  classifyNarrativeEvidenceWithSequenceContext,
  classifyNarrativeProjectWithSequenceContext
} from "../dist/index.js";

function example(id, task, label, workId=id) {
  return {
    id, task, text: "Narrativa: " + task + " " + label, label,
    language: "es", variant: "es-ES",
    provenance: {
      origin: "synthetic-test", sourceId: "sequence-context-fixture",
      workId, release: "1.0.0", licenseId: "project-fixture",
      rightsVerified: false, purpose: "training", split: "train"
    }
  };
}
const training = NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task => [
  example(task + "-a", task, "class-a"),
  example(task + "-b", task, "class-b")
]);

test("continues recurrent context from one chapter snapshot into the next", () => {
  const engine = NarrativeNeuralSequenceEngine.train(training, {
    allowSyntheticTestData: true, tokenSize: 24, hiddenSize: 12, maxTokens: 32, epochs: 2, seed: 101
  });
  const firstText = "Mara descubrió la carta.";
  const firstStart = firstText.indexOf("Mara");
  const first = classifyNarrativeEvidenceWithSequenceContext({
    snapshot: { projectId: "p", documentId: "chapter-1", revision: 1, language: "es", sourceFormat: "txt", text: firstText },
    engine, continuityId: "story-1",
    units: [{
      unitId: "chapter-1-character", task: "character",
      evidence: { projectId: "p", documentId: "chapter-1", revision: 1,
        start: firstStart, end: firstText.length, excerpt: firstText.slice(firstStart) }
    }]
  });
  const secondText = "Al día siguiente recordó la promesa.";
  const secondStart = secondText.indexOf("recordó");
  const second = classifyNarrativeEvidenceWithSequenceContext({
    snapshot: { projectId: "p", documentId: "chapter-2", revision: 1, language: "es", sourceFormat: "txt", text: secondText },
    engine, initialState: first.state, continuityId: "story-1",
    units: [{
      unitId: "chapter-2-memory", task: "memory",
      evidence: { projectId: "p", documentId: "chapter-2", revision: 1,
        start: secondStart, end: secondText.length, excerpt: secondText.slice(secondStart) }
    }]
  });
  assert.equal(first.state.chunksProcessed, 1);
  assert.equal(second.state.chunksProcessed, 2);
  assert.ok(second.state.processedTokens > first.state.processedTokens);
  assert.equal(second.results[0].status === "candidate" || second.results[0].status === "insufficient-evidence", true);
  assert.equal(second.productionEligible, false);
});

test("rejects evidence supplied out of narrative order", () => {
  const engine = NarrativeNeuralSequenceEngine.train(training, {
    allowSyntheticTestData: true, tokenSize: 24, hiddenSize: 12, maxTokens: 32, epochs: 1, seed: 102
  });
  const text = "Primero. Después.";
  const makeEvidence = (start, end) => ({
    projectId: "p", documentId: "d", revision: 1, start, end, excerpt: text.slice(start, end)
  });
  assert.throws(() => classifyNarrativeEvidenceWithSequenceContext({
    snapshot: { projectId: "p", documentId: "d", revision: 1, language: "es", sourceFormat: "txt", text },
    engine, continuityId: "story-1",
    units: [
      { unitId: "later", task: "event", evidence: makeEvidence(9, 17) },
      { unitId: "earlier", task: "event", evidence: makeEvidence(0, 7) }
    ]
  }), /orden narrativo ascendente/u);
});


test("prevents recurrent memory from crossing into a different story",()=>{
  const engine=NarrativeNeuralSequenceEngine.train(training,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:103
  });
  const state=engine.createInitialState("story-alpha");
  const text="El capítulo continúa.";
  assert.throws(()=>classifyNarrativeEvidenceWithSequenceContext({
    snapshot:{projectId:"p",documentId:"chapter-2",revision:1,language:"es",sourceFormat:"txt",text},
    engine,initialState:state,continuityId:"story-beta",units:[]
  }),/otra historia/u);
});


test("runs ordered complete-story inference across chapters and carries one recurrent state",()=>{
  const engine=NarrativeNeuralSequenceEngine.train(training,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:301209
  });
  const firstText="Mara encontró una carta en la estación.";
  const secondText="Al amanecer, ella recordó la advertencia.";
  const makeUnit=(documentId,text,needle,task)=>{
    const start=text.indexOf(needle);
    return {unitId:documentId+"-"+task,task,evidence:{
      projectId:"project-story",documentId,revision:1,start,end:text.length,excerpt:text.slice(start)
    }};
  };
  const report=classifyNarrativeProjectWithSequenceContext({
    engine,continuityId:"story-full",
    documents:[
      {sequenceIndex:0,snapshot:{projectId:"project-story",documentId:"chapter-1",revision:1,language:"es",sourceFormat:"txt",text:firstText},
       units:[makeUnit("chapter-1",firstText,"Mara","character"),makeUnit("chapter-1",firstText,"carta","event")]},
      {sequenceIndex:1,snapshot:{projectId:"project-story",documentId:"chapter-2",revision:1,language:"es",sourceFormat:"txt",text:secondText},
       units:[makeUnit("chapter-2",secondText,"recordó","memory")]}
    ]
  });
  assert.equal(report.documentCount,2);
  assert.equal(report.candidateCount+report.abstainedCount,3);
  assert.equal(report.documents[0].state.chunksProcessed,2);
  assert.equal(report.state.chunksProcessed,3);
  assert.equal(report.state.continuityId,"story-full");
  assert.equal(report.productionEligible,false);
});

test("rejects non-monotonic chapter order in complete-story inference",()=>{
  const engine=NarrativeNeuralSequenceEngine.train(training,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:301210
  });
  const snapshot={projectId:"p",documentId:"chapter",revision:1,language:"es",sourceFormat:"txt",text:"Texto."};
  assert.throws(()=>classifyNarrativeProjectWithSequenceContext({
    engine,continuityId:"story",
    documents:[
      {sequenceIndex:1,snapshot:{...snapshot,documentId:"chapter-2"},units:[]},
      {sequenceIndex:0,snapshot:{...snapshot,documentId:"chapter-1"},units:[]}
    ]
  }),/estrictamente ascendentes/u);
});
