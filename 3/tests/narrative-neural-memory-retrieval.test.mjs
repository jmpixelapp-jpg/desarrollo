import test from "node:test";
import assert from "node:assert/strict";
import { NarrativeMemoryRetrievalEngine, NARRATIVE_MEMORY_RETRIEVAL_ARCHITECTURE } from "../dist/index.js";

function group(queryId, workId, key, split="train", origin="synthetic-test") {
  const queryState=Array.from({length:4},(_,i)=>i===key?1:0);
  const candidates=Array.from({length:4},(_,i)=>({
    factId:queryId+"-fact-"+i,evidenceId:queryId+"-evidence-"+i,sequenceIndex:i,answer:i===key,
    factState:Array.from({length:4},(_,j)=>j===i?1:0)
  }));
  return {queryId,workId,sourceId:"retrieval-fixture-v1",language:"es",variant:"es-ES",
    querySequenceIndex:5,queryState,split,origin,encoderModelVersion:"rnn-fixture-v1",annotation:{status:"synthetic-fixture",queryEvidenceId:queryId+"-query-evidence",reviewerReferences:[]},candidates};
}
const train=Array.from({length:32},(_,i)=>group("train-q-"+i,"train-work-"+i,i%4));
const testGroups=Array.from({length:16},(_,i)=>group("test-q-"+i,"test-work-"+i,(i*3)%4,"test"));

test("trains a query-conditioned bilinear head to select the matching earlier fact among hard distractors",()=>{
  const model=NarrativeMemoryRetrievalEngine.train(train,{
    allowSyntheticTestData:true,hiddenSize:4,epochs:160,learningRate:0.08,seed:7781
  });
  const artifact=model.exportArtifact();
  assert.equal(artifact.architecture,NARRATIVE_MEMORY_RETRIEVAL_ARCHITECTURE);
  assert.equal(artifact.training.queryGroups,32);
  assert.ok(artifact.training.finalLoss<artifact.training.initialLoss);
  const metrics=model.evaluate(testGroups,"test");
  assert.equal(metrics.queries,16);
  assert.equal(metrics.accuracy,1);
  assert.equal(metrics.meanReciprocalRank,1);
  assert.equal(metrics.recallAtK["1"],1);
  assert.equal(metrics.coverage,1);
  const restored=NarrativeMemoryRetrievalEngine.fromArtifact(artifact);
  assert.throws(()=>restored.retrieve({...testGroups[0],encoderModelVersion:"different-rnn-checkpoint"}),
    /checkpoints recurrentes distintos|checkpoint recurrente entrenado/u);
  assert.deepEqual(restored.retrieve(testGroups[0]).ranked,model.retrieve(testGroups[0]).ranked);
});

test("rejects future facts, missing hard negatives, multiple gold answers and duplicate candidate IDs",()=>{
  const future={...train[0],candidates:train[0].candidates.map((candidate,index)=>
    index===0?{...candidate,sequenceIndex:5}:candidate)};
  assert.throws(()=>NarrativeMemoryRetrievalEngine.train([...train.slice(0,7),future],{
    allowSyntheticTestData:true,hiddenSize:4
  }),/no precede/u);
  const noNegative={...train[0],candidates:[train[0].candidates[0]]};
  assert.throws(()=>NarrativeMemoryRetrievalEngine.train([...train.slice(1,8),noNegative],{
    allowSyntheticTestData:true,hiddenSize:4
  }),/al menos dos/u);
  const multipleGold={...train[0],candidates:train[0].candidates.map(candidate=>({...candidate,answer:true}))};
  assert.throws(()=>NarrativeMemoryRetrievalEngine.train([...train.slice(1,8),multipleGold],{
    allowSyntheticTestData:true,hiddenSize:4
  }),/exactamente un hecho/u);
  const duplicate={...train[0],candidates:train[0].candidates.map(candidate=>({...candidate,factId:"duplicate"}))};
  assert.throws(()=>NarrativeMemoryRetrievalEngine.train([...train.slice(1,8),duplicate],{
    allowSyntheticTestData:true,hiddenSize:4
  }),/duplicado/u);
});

test("rejects train-test work leakage and refuses external corpus without a rights-package adapter",()=>{
  const model=NarrativeMemoryRetrievalEngine.train(train,{
    allowSyntheticTestData:true,hiddenSize:4,epochs:120,seed:7782
  });
  assert.throws(()=>model.evaluate([{...testGroups[0],workId:"train-work-0"}]),/Fuga de obra/u);
  const unadjudicated={...train[0],origin:"project-original"};
  assert.throws(()=>NarrativeMemoryRetrievalEngine.train([...train.slice(1),unadjudicated],{
    allowSyntheticTestData:true,hiddenSize:4
  }),/dos revisiones humanas independientes/u);
  const external={...train[0],origin:"external-corpus",rightsVerified:true,
    rightsEvidenceUrl:"https://example.org/rights"};
  assert.throws(()=>NarrativeMemoryRetrievalEngine.train([...train.slice(1),external],{
    allowSyntheticTestData:true,hiddenSize:4
  }),/adaptador de derechos revisados/u);
});

test("abstains when the retrieval confidence threshold exceeds the best candidate probability",()=>{
  const model=NarrativeMemoryRetrievalEngine.train(train,{
    allowSyntheticTestData:true,hiddenSize:4,epochs:120,seed:7783
  });
  const result=model.retrieve(testGroups[0],1);
  assert.equal(result.abstained,true);
  assert.equal(result.selectedFactId,null);
  assert.equal(result.ranked.length,4);
});
