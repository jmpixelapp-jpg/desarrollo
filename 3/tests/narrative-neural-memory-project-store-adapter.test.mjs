import test from "node:test";
import assert from "node:assert/strict";
import {
  ProjectStoreNarrativeNeuralSequenceMemoryRepository,
  NarrativeNeuralSequenceEngine,
  NarrativeNeuralSequenceMemorySession,
  NARRATIVE_NEURAL_SEQUENCE_TASKS,
} from "../dist/index.js";

const keyBase = { projectId: "durable-project", narrativeId: "novel-1", language: "es", variant: "es-ES" };
function makeStore() {
  const records = new Map();
  const id = value => JSON.stringify([value.projectId,value.narrativeId,value.modelVersion,value.language,value.variant]);
  return {
    records,
    async loadNarrativeNeuralSequenceMemory(k) {
      const value = records.get(id(k));
      return value ? structuredClone(value) : undefined;
    },
    async saveNarrativeNeuralSequenceMemoryIfUnchanged(record, expectedGeneration) {
      const current = records.get(id(record));
      if (current?.generation !== expectedGeneration) throw new Error("Conflicto CAS");
      records.set(id(record), structuredClone(record));
    },
    async deleteNarrativeNeuralSequenceMemoryIfUnchanged(k, expectedGeneration) {
      const current = records.get(id(k));
      if (!current && expectedGeneration === undefined) return;
      if (!current || current.generation !== expectedGeneration) throw new Error("Conflicto CAS");
      records.delete(id(k));
    }
  };
}
function model() {
  const examples = NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task => [
    {id:task+"-a",task,text:"Mara recuerda una promesa. "+task+" A",label:"a",language:"es",variant:"es-ES",
      provenance:{origin:"synthetic-test",sourceId:"durable-memory-fixture",workId:task+"-a",release:"1",
        licenseId:"fixture",rightsVerified:false,purpose:"training",split:"train"}},
    {id:task+"-b",task,text:"Mara cumple una promesa. "+task+" B",label:"b",language:"es",variant:"es-ES",
      provenance:{origin:"synthetic-test",sourceId:"durable-memory-fixture",workId:task+"-b",release:"1",
        licenseId:"fixture",rightsVerified:false,purpose:"training",split:"train"}}
  ]);
  return NarrativeNeuralSequenceEngine.train(examples,{allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:1207});
}
function snapshot(documentId,text) {
  return {projectId:keyBase.projectId,documentId,revision:1,language:"es",variantTag:"es-ES",
    narrativeId:keyBase.narrativeId,text,sourceFormat:"txt"};
}

test("ProjectStore adapter persists chapter memory across new session instances without storing manuscript text", async () => {
  const store = makeStore();
  const firstModel = model();
  const key = { ...keyBase, modelVersion: firstModel.memoryModelVersion };
  const firstRepository = new ProjectStoreNarrativeNeuralSequenceMemoryRepository(store, () => 100);
  const firstSession = new NarrativeNeuralSequenceMemorySession(firstRepository,[firstModel]);
  const first = await firstSession.analyzeChapter(snapshot("chapter-1","Mara recordó la promesa."));
  assert.equal(first.neuralMemoryState.chaptersSeen,1);
  assert.equal((await firstRepository.load(key)).generation,1);

  const secondRepository = new ProjectStoreNarrativeNeuralSequenceMemoryRepository(store, () => 200);
  const secondSession = new NarrativeNeuralSequenceMemorySession(secondRepository,[model()]);
  const second = await secondSession.analyzeChapter(snapshot("chapter-2","Mara cumplió la promesa."));
  assert.equal(second.neuralMemoryState.chaptersSeen,2);
  const saved = await secondRepository.load(key);
  assert.equal(saved.generation,2);
  assert.ok(!Object.hasOwn(store.records.values().next().value,"text"));
});

test("ProjectStore adapter rejects stale generations and requires read-before-reset", async () => {
  const store = makeStore();
  const trainedModel = model();
  const key = { ...keyBase, modelVersion: trainedModel.memoryModelVersion };
  const repository = new ProjectStoreNarrativeNeuralSequenceMemoryRepository(store, () => 300);
  const initial = {
    modelVersion:key.modelVersion,language:key.language,variant:key.variant,
    hiddenState:[0.1,0.2],processedChunks:1,chaptersSeen:1
  };
  await repository.save(key,initial);
  const stale = await repository.load(key);
  await repository.save(key,{...initial,hiddenState:[0.3,0.4],processedChunks:2,chaptersSeen:2},stale);
  await assert.rejects(repository.save(key,{...initial,hiddenState:[0.5,0.6],processedChunks:2,chaptersSeen:2},stale),/Conflicto CAS/u);
  await assert.rejects(repository.delete(key),/estado leído/u);
  const current = await repository.load(key);
  await repository.delete(key,current);
  assert.equal(await repository.load(key),undefined);
});


test("durable repository rejects impossible recurrent vectors and inconsistent progress counters", async () => {
  const store = makeStore();
  const trainedModel = model();
  const key = { ...keyBase, modelVersion: trainedModel.memoryModelVersion };
  const repository = new ProjectStoreNarrativeNeuralSequenceMemoryRepository(store, () => 400);
  const valid = {
    modelVersion:key.modelVersion,language:key.language,variant:key.variant,
    hiddenState:[0.1,0.2],processedChunks:2,chaptersSeen:1
  };
  for (const invalid of [
    {...valid,hiddenState:[1.01,0.2]},
    {...valid,hiddenState:[Number.NaN,0.2]},
    {...valid,processedChunks:0},
    {...valid,processedChunks:1,chaptersSeen:2},
    {...valid,chaptersSeen:Number.MAX_SAFE_INTEGER},
    {...valid,generation:0}
  ]) {
    await assert.rejects(repository.save(key,invalid),RangeError);
  }
  await repository.save(key,valid);
  assert.equal((await repository.load(key)).processedChunks,2);
});

test("durable repository rejects corrupted records returned by the backing store", async () => {
  const trainedModel = model();
  const key = { ...keyBase, modelVersion: trainedModel.memoryModelVersion };
  for (const patch of [
    {hiddenState:[-1.2,0.1]},
    {processedChunks:0},
    {processedChunks:1,chaptersSeen:2},
    {updatedAt:Number.NaN}
  ]) {
    const store = makeStore();
    const id = JSON.stringify([key.projectId,key.narrativeId,key.modelVersion,key.language,key.variant]);
    store.records.set(id,{
      ...key,generation:1,hiddenState:[0.1,0.2],processedChunks:2,chaptersSeen:1,updatedAt:100,...patch
    });
    const repository = new ProjectStoreNarrativeNeuralSequenceMemoryRepository(store);
    await assert.rejects(repository.load(key),RangeError);
  }
});
