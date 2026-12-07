import test from "node:test";
import assert from "node:assert/strict";
import {
  NarrativeNeuralSequenceEngine,NARRATIVE_NEURAL_SEQUENCE_TASKS,
  InMemoryNarrativeNeuralSequenceMemoryRepository,NarrativeNeuralSequenceMemorySession,
} from "../dist/index.js";

const tasks=NARRATIVE_NEURAL_SEQUENCE_TASKS;
function engine(){
  const examples=tasks.flatMap(task=>[
    {id:task+"-a",task,text:"La historia contiene evidencia de "+task+" A.",label:"a",language:"es",variant:"es-ES",
      provenance:{origin:"synthetic-test",sourceId:"memory-session-fixture",workId:"work-"+task+"-a",release:"1",
        licenseId:"test-only",rightsVerified:false,purpose:"training",split:"train"}},
    {id:task+"-b",task,text:"La historia contiene evidencia distinta de "+task+" B.",label:"b",language:"es",variant:"es-ES",
      provenance:{origin:"synthetic-test",sourceId:"memory-session-fixture",workId:"work-"+task+"-b",release:"1",
        licenseId:"test-only",rightsVerified:false,purpose:"training",split:"train"}}
  ]);
  return NarrativeNeuralSequenceEngine.train(examples,{allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:3012});
}
function snapshot(documentId,text,narrativeId="novel-1"){
  return {projectId:"memory-session-project",documentId,revision:1,language:"es",variantTag:"es-ES",
    narrativeId,text,sourceFormat:"txt"};
}
test("loads and persists recurrent state across chapters of one narrative",async()=>{
  const model=engine(),repository=new InMemoryNarrativeNeuralSequenceMemoryRepository();
  const session=new NarrativeNeuralSequenceMemorySession(repository,[model]);
  const first=await session.analyzeChapter(snapshot("chapter-1","Mara encontró una carta y recordó su promesa."));
  const second=await session.analyzeChapter(snapshot("chapter-2","Al amanecer regresó a la casa."));
  assert.equal(first.neuralMemoryState?.chaptersSeen,1);
  assert.equal(second.neuralMemoryState?.chaptersSeen,2);
  assert.ok(second.neuralMemoryState.processedChunks>first.neuralMemoryState.processedChunks);
  const other=await session.analyzeChapter(snapshot("other-chapter-1","Mara comenzó otra historia.","novel-2"));
  assert.equal(other.neuralMemoryState?.chaptersSeen,1);
});
test("reset isolates a restarted story from its previous hidden state",async()=>{
  const model=engine(),repository=new InMemoryNarrativeNeuralSequenceMemoryRepository();
  const session=new NarrativeNeuralSequenceMemorySession(repository,[model]);
  const first=await session.analyzeChapter(snapshot("chapter-1","Mara recordó la promesa."));
  assert.equal(first.neuralMemoryState?.chaptersSeen,1);
  await session.reset(snapshot("chapter-2","", "novel-1"));
  const restarted=await session.analyzeChapter(snapshot("chapter-2","Mara volvió a casa."));
  assert.equal(restarted.neuralMemoryState?.chaptersSeen,1);
});
test("memory repository rejects impossible recurrent values and inconsistent progress counters",async()=>{
  const repository=new InMemoryNarrativeNeuralSequenceMemoryRepository();
  const model=engine();
  const state=model.advanceMemory("Mara volvió a casa.","es","es-ES");
  const key={projectId:"p",narrativeId:"n",modelVersion:model.memoryModelVersion,language:"es",variant:"es-ES"};
  const invalidState={...state,hiddenState:state.hiddenState.map((value,index)=>index===0?1.25:value)};
  await assert.rejects(()=>repository.save(key,invalidState),/no coincide/u);
  const invalidCounters={...state,processedChunks:0,chaptersSeen:2};
  await assert.rejects(()=>repository.save(key,invalidCounters),/no coincide/u);
  await repository.save(key,state);
  const stored=await repository.load(key);
  assert.equal(stored?.chaptersSeen,1);
});
test("memory repository rejects a state saved under another model or variant key",async()=>{
  const repository=new InMemoryNarrativeNeuralSequenceMemoryRepository();
  const model=engine();
  const state=model.advanceMemory("Mara volvió a casa.","es","es-ES");
  const key={projectId:"p",narrativeId:"n",modelVersion:model.memoryModelVersion,language:"es",variant:"es-ES"};
  await repository.save(key,state);
  await assert.rejects(()=>repository.save({...key,variant:"es-MX"},state),/no coincide/u);
});
