import test from "node:test";
import assert from "node:assert/strict";
import {
  NarrativeNeuralSequenceEngine,
  NARRATIVE_NEURAL_SEQUENCE_TASKS,
  classifyNarrativeDocumentWithSequenceEngine
} from "../dist/index.js";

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
    snapshot:snapshot("chapter-1",chapter), variant:"es-ES", engine, memoryScopeId:"story-chapter-series", threshold:0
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
    variant:"es-ES",engine,memoryScopeId:"story-mara",threshold:0
  });
  const second=classifyNarrativeDocumentWithSequenceEngine({
    snapshot:snapshot("chapter-2","Al amanecer Mara vuelve a la casa y habla con Luis.",1),
    variant:"es-ES",engine,previousState:first.memoryState,memoryScopeId:"story-mara",threshold:0
  });
  assert.equal(first.memoryState.chaptersSeen,1);
  assert.equal(second.memoryState.chaptersSeen,2);
  assert.notDeepEqual(second.memoryState.hiddenState,
    engine.advanceMemory("Al amanecer Mara vuelve a la casa y habla con Luis.","es","es-ES").hiddenState);
});

test("document adapter requires and preserves one stable story identity",()=>{
  const engine=model();
  const first=classifyNarrativeDocumentWithSequenceEngine({
    snapshot:snapshot("chapter-a","Mara conserva la carta."),
    variant:"es-ES",engine,memoryScopeId:"series-mara",threshold:0
  });
  assert.equal(first.memoryState.memoryScopeId,"series-mara");
  assert.throws(()=>classifyNarrativeDocumentWithSequenceEngine({
    snapshot:snapshot("chapter-b","Mara lee la carta.",1),
    variant:"es-ES",engine,previousState:first.memoryState,memoryScopeId:"series-leo",threshold:0
  }),/identidad de obra no coincide/u);
  assert.throws(()=>classifyNarrativeDocumentWithSequenceEngine({
    snapshot:snapshot("chapter-b","Mara lee la carta.",1),
    variant:"es-ES",engine,previousState:first.memoryState,threshold:0
  }),/identidad estable de obra es obligatoria/u);
});

test("requires an explicit exact variant and abstains for an untrained pair",()=>{
  const engine=model();
  assert.throws(()=>classifyNarrativeDocumentWithSequenceEngine({
    snapshot:snapshot("chapter-1","Mara vuelve a casa."),variant:" ",engine,memoryScopeId:"story-mara"
  }),/variante BCP-47 exacta/u);
  const report=classifyNarrativeDocumentWithSequenceEngine({
    snapshot:snapshot("chapter-1","Mara vuelve a casa."),variant:"es-MX",engine,memoryScopeId:"story-mara",threshold:0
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
  const oversized="x".repeat(262145);
  assert.throws(()=>classifyNarrativeDocumentWithSequenceEngine({
    snapshot:snapshot("oversized",oversized),variant:"es-ES",engine,memoryScopeId:"story-oversized"
  }),/límite neuronal/u);
});
