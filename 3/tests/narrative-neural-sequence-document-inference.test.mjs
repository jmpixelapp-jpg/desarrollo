import test from "node:test";
import assert from "node:assert/strict";
import {
  NarrativeNeuralSequenceEngine,
  NARRATIVE_NEURAL_SEQUENCE_TASKS,
  classifyNarrativeDocumentWithSequenceEngine,
  scopeNarrativeContinuityToProject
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
function snapshot(documentId, text, revision=0, projectId="project-document-inference") {
  return Object.freeze({
    projectId, documentId, revision,
    language:"es", text, sourceFormat:"txt"
  });
}

test("scopes recurrent continuity to its project with collision-safe identifiers",()=>{
  const first=scopeNarrativeContinuityToProject("project-one","work:alpha");
  const second=scopeNarrativeContinuityToProject("project-two","work:alpha");
  const left=scopeNarrativeContinuityToProject("project::one","work");
  const right=scopeNarrativeContinuityToProject("project","one::work");
  assert.notEqual(first,second);
  assert.notEqual(left,right);
  assert.equal(first,JSON.stringify(["project-one","work:alpha"]));
  assert.throws(()=>scopeNarrativeContinuityToProject(" project","work"),/projectId/u);
  assert.throws(()=>scopeNarrativeContinuityToProject("project"," "),/continuityId/u);
});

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
    JSON.stringify(["project-document-inference","novel-001"]));
  assert.notDeepEqual(second.memoryState.hiddenState,
    engine.advanceMemory("Al amanecer Mara vuelve a la casa y habla con Luis.","es","es-ES",undefined,
      JSON.stringify(["project-document-inference","novel-001"])).hiddenState);
  assert.throws(()=>classifyNarrativeDocumentWithSequenceEngine({
    snapshot:snapshot("chapter-3","Mara continúa.",2),variant:"es-ES",engine,
    previousState:second.memoryState,threshold:0
  }),/continuityId explícito/u);
  assert.throws(()=>classifyNarrativeDocumentWithSequenceEngine({
    snapshot:snapshot("chapter-3","Mara continúa.",2,"another-project"),variant:"es-ES",engine,
    previousState:second.memoryState,continuityId:"novel-001",threshold:0
  }),/continuidad/u);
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
  const oversized="x".repeat(262145);
  assert.throws(()=>classifyNarrativeDocumentWithSequenceEngine({
    snapshot:snapshot("oversized",oversized),variant:"es-ES",engine
  }),/límite neuronal/u);
});
