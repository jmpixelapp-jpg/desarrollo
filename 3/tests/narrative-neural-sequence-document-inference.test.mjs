import test from "node:test";
import assert from "node:assert/strict";
import {
  NarrativeNeuralSequenceEngine,
  NARRATIVE_NEURAL_SEQUENCE_TASKS,
  classifyNarrativeDocumentWithSequenceEngine
} from "../dist/index.js";
import { scopeNarrativeContinuityToProject } from "../dist/narrative-neural-sequence-evidence-adapter.js";

test("scopes recurrent continuity IDs to a project without delimiter collisions", () => {
  const first = scopeNarrativeContinuityToProject("project-one", "work:alpha");
  const second = scopeNarrativeContinuityToProject("project-two", "work:alpha");
  const ambiguousLeft = scopeNarrativeContinuityToProject("project::one", "work");
  const ambiguousRight = scopeNarrativeContinuityToProject("project", "one::work");
  assert.notEqual(first, second);
  assert.notEqual(ambiguousLeft, ambiguousRight);
  assert.equal(first, JSON.stringify(["project-one", "work:alpha"]));
  assert.throws(() => scopeNarrativeContinuityToProject(" ", "work"), /projectId/u);
  assert.throws(() => scopeNarrativeContinuityToProject("project-one", " "), /continuityId/u);
});

function example(id, task, label, workId=id) {
  return {
    id, task, text:"Mara recuerda la carta y cambia su decisión: "+task+" "+label,
    label, language:"es", variant:"es-ES",
    provenance:{
      origin:"synthetic-test", sourceId:"document-adapter-fixture-v1", workId,
      release:"1.0.0", licenseId:"project-fixture", rightsVerified:false,
      purpose:"training", split:"train"
    }
  };
}
function model() {
  const rows=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    example(task+"-a",task,"class-a"), example(task+"-b",task,"class-b")
  ]);
  return NarrativeNeuralSequenceEngine.train(rows,{
    allowSyntheticTestData:true, tokenSize:24, hiddenSize:12, maxTokens:8, epochs:2, seed:9031
  });
}
function snapshot(documentId, text, revision=0) {
  return Object.freeze({
    projectId:"project-document-inference", documentId, revision,
    language:"es", text, sourceFormat:"txt"
  });
}

test("classifies a complete chapter with all eight heads and one shared recurrent pass",()=>{
  const engine=model();
  const chapter=Array.from({length:90},(_,index)=>
    "Mara recuerda la carta, enfrenta la consecuencia y vuelve al pueblo "+index+"."
  ).join(" ");
  const report=classifyNarrativeDocumentWithSequenceEngine({
    snapshot:snapshot("chapter-1",chapter), variant:"es-ES", engine, threshold:0
  });
  assert.deepEqual(Object.keys(report.predictions).sort(),[...NARRATIVE_NEURAL_SEQUENCE_TASKS].sort());
  assert.equal(report.abstainedCount,0);
  assert.equal(report.memoryState.chaptersSeen,1);
  assert.ok(report.memoryState.processedChunks>8);
  assert.equal(report.productionEligible,false);
  assert.ok(Object.isFrozen(report.predictions));
});

test("carries the shared state into the next chapter without resetting narrative memory",()=>{
  const engine=model();
  const first=classifyNarrativeDocumentWithSequenceEngine({
    snapshot:snapshot("chapter-1","Mara encuentra la carta y recuerda su promesa."),
    variant:"es-ES",engine,continuityId:"novel-001",threshold:0
  });
  const second=classifyNarrativeDocumentWithSequenceEngine({
    snapshot:snapshot("chapter-2","Al amanecer Mara vuelve a la casa y habla con Luis.",1),
    variant:"es-ES",engine,previousState:first.memoryState,continuityId:"novel-001",threshold:0
  });
  assert.equal(first.memoryState.chaptersSeen,1);
  assert.equal(second.memoryState.chaptersSeen,2);
  assert.equal(second.memoryState.continuityId,
    JSON.stringify(["project-document-inference", "novel-001"]));
  const otherProjectSnapshot = Object.freeze({
    ...snapshot("chapter-3", "Mara continues her journey."),
    projectId: "other-project"
  });
  assert.throws(() => classifyNarrativeDocumentWithSequenceEngine({
    snapshot: otherProjectSnapshot, variant: "es-ES", engine,
    previousState: second.memoryState, continuityId: "novel-001", threshold: 0
  }), /ContinuityId explícito distinto o ausente/u);
  assert.notDeepEqual(second.memoryState.hiddenState,
    engine.advanceMemory("Al amanecer Mara vuelve a la casa y habla con Luis.","es","es-ES").hiddenState);
  assert.throws(()=>classifyNarrativeDocumentWithSequenceEngine({
    snapshot:snapshot("unrelated-story","La otra narración comienza aquí."),
    variant:"es-ES",engine,previousState:first.memoryState,continuityId:"unrelated-story",threshold:0
  }),/otra obra|continuityId|ContinuityId/u);
  assert.throws(()=>classifyNarrativeDocumentWithSequenceEngine({
    snapshot:snapshot("chapter-3","Mara sigue su viaje."),
    variant:"es-ES",engine,previousState:second.memoryState,threshold:0
  }),/ContinuityId explícito/u);
});

test("requires an explicit exact variant and abstains for an untrained pair",()=>{
  const engine=model();
  assert.throws(()=>classifyNarrativeDocumentWithSequenceEngine({
    snapshot:snapshot("chapter-1","Mara vuelve a casa."),variant:" ",engine
  }),/variante BCP-47 exacta/u);
  const report=classifyNarrativeDocumentWithSequenceEngine({
    snapshot:snapshot("chapter-1","Mara vuelve a casa."),variant:"es-MX",engine,threshold:0
  });
  assert.equal(report.memoryState,undefined);
  assert.equal(report.abstainedCount,8);
  for(const prediction of Object.values(report.predictions)) {
    assert.equal(prediction.abstained,true);
    assert.equal(prediction.confidence,0);
  }
});

test("rejects a document beyond the recurrent model's hard input budget",()=>{
  const engine=model();
  const oversized="x".repeat(1_048_577);
  assert.throws(()=>classifyNarrativeDocumentWithSequenceEngine({
    snapshot:snapshot("oversized",oversized),variant:"es-ES",engine
  }),/límite neuronal/u);
});
