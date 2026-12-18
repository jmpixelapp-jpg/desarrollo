import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateNarrativeNeuralMemoryAgainstIndependentHumanGold,
  NarrativeNeuralJointMemoryRetriever,
  NarrativeNeuralSequenceEngine,
  NARRATIVE_NEURAL_SEQUENCE_TASKS
} from "../dist/index.js";

function example(id,task,label,workId){
  return {id,task,text:"A character remembers the event and explains why it happened: "+id,label,
    language:"en",variant:"en-US",
    provenance:{origin:"project-original",sourceId:"memory-gold-fixture",workId,release:"fixture-1",
      licenseId:"project-created-internal",rightsVerified:true,purpose:"training",split:"train"}};
}
function engine(seed=731){
  const examples=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    example("train-"+task+"-a",task,"class-a","train-"+task+"-a"),
    example("train-"+task+"-b",task,"class-b","train-"+task+"-b")
  ]);
  return NarrativeNeuralSequenceEngine.train(examples,{tokenSize:16,hiddenSize:8,maxTokens:8,epochs:1,seed});
}
function retriever(model,threshold=0.5){
  return new NarrativeNeuralJointMemoryRetriever({
    format:"comprension30-joint-narrative-memory",encoderModelVersion:model.encoderModelVersion,
    weights:new Array(8).fill(0),bias:0,noAnswerThreshold:threshold,
    training:{labelQuality:"human-adjudicated",queries:2,supervision:"train-only"}
  });
}
function record(id,workId,decisions,adjudication){
  return {
    queryId:id,documentId:"doc-"+workId,
    provenance:{origin:"project-original",sourceId:"gold-memory-source",workId,release:"gold-release-1",
      licenseId:"project-created-internal",rightsVerified:true,split:"test",purpose:"evaluation"},
    language:"en",variant:"en-US",
    query:{text:"Mara remembers the brass key when she returns home.",sequenceIndex:3},
    candidates:[
      {id:"a-evidence",text:"Mara hides the brass key in the locked drawer.",sequenceIndex:0,sourceWorkId:workId,sourceSplit:"test"},
      {id:"b-distractor",text:"The ship crosses the ocean during the night.",sequenceIndex:1,sourceWorkId:workId,sourceSplit:"test"},
      {id:"c-evidence",text:"Mara puts the brass key inside the desk drawer.",sequenceIndex:2,sourceWorkId:workId,sourceSplit:"test"}
    ],
    annotations:[
      {annotatorId:"reviewer-a",annotatorType:"human",independent:true,decision:decisions[0]},
      {annotatorId:"reviewer-b",annotatorType:"human",independent:true,decision:decisions[1]}
    ],
    ...(adjudication?{adjudication}: {})
  };
}

test("evaluates candidate ranking, answerability and abstention against independent human memory gold",()=>{
  const model=engine(),head=retriever(model);
  const records=[
    record("query-consensus","work-consensus",["a-evidence","a-evidence"]),
    record("query-no-answer","work-no-answer",["no-answer","no-answer"]),
    record("query-unresolved","work-unresolved",["a-evidence","no-answer"]),
    record("query-adjudicated","work-adjudicated",["a-evidence","no-answer"],{
      adjudicatorId:"reviewer-c",adjudicatorType:"human",decision:"c-evidence",
      rationale:"The third candidate gives the clearest evidence for the remembered key."
    })
  ];
  const report=evaluateNarrativeNeuralMemoryAgainstIndependentHumanGold(model,head,records);
  assert.equal(report.goldEvaluation,true);
  assert.equal(report.productionEligible,false);
  assert.equal(report.labelQuality,"independent-human-gold");
  assert.equal(report.submittedQueries,4);
  assert.equal(report.evaluatedQueries,3);
  assert.equal(report.excludedQueries,1);
  assert.equal(report.unresolvedDisagreements,1);
  assert.equal(report.adjudicatedDisagreements,1);
  assert.equal(report.exactQueryAccuracy,1/3);
  assert.equal(report.answerableRecall,1);
  assert.equal(report.noAnswerRecall,0);
  assert.equal(report.balancedAccuracy,0.5);
  assert.equal(report.answerableTop1Accuracy,0.5);
  assert.equal(report.meanReciprocalRank,2/3);
  assert.equal(report.reviewerAgreement,0.5);
  assert.equal(report.distinctDocuments,4);
  assert.equal(report.distinctWorks,4);
  assert.equal(report.distinctSources,1);
  assert.equal(report.distinctAnnotators,2);
  assert.equal(report.distinctAdjudicators,1);
  assert.equal(report.byLanguageVariant["en/en-US"].submitted,4);
  assert.equal(report.byLanguageVariant["en/en-US"].evaluated,3);
  assert.equal(report.byLanguageVariant["en/en-US"].exactQueryAccuracy,1/3);
  assert.equal(report.byLanguageVariant["en/en-US"].answerableRecall,1);
  assert.equal(report.byLanguageVariant["en/en-US"].noAnswerRecall,0);
  assert.equal(report.byLanguageVariant["en/en-US"].balancedAccuracy,0.5);
  assert.equal(report.byLanguageVariant["en/en-US"].answerableTop1Accuracy,0.5);
  assert.equal(report.byLanguageVariant["en/en-US"].meanReciprocalRank,2/3);
});

test("rejects synthetic, external, train-split, cross-work and out-of-order memory gold",()=>{
  const model=engine(),head=retriever(model);
  const base=record("query-invalid","work-invalid",["a-evidence","a-evidence"]);
  assert.throws(()=>evaluateNarrativeNeuralMemoryAgainstIndependentHumanGold(model,head,[{
    ...base,provenance:{...base.provenance,origin:"external-corpus"}
  }]),/procedencia original interna/u);
  assert.throws(()=>evaluateNarrativeNeuralMemoryAgainstIndependentHumanGold(model,head,[{
    ...base,provenance:{...base.provenance,split:"train"}
  }]),/partición test/u);
  assert.throws(()=>evaluateNarrativeNeuralMemoryAgainstIndependentHumanGold(model,head,[{
    ...base,candidates:base.candidates.map((candidate,index)=>index?candidate:{...candidate,sourceWorkId:"another-work"})
  }]),/fragmentos previos, únicos y de la misma obra/u);
  assert.throws(()=>evaluateNarrativeNeuralMemoryAgainstIndependentHumanGold(model,head,[{
    ...base,candidates:base.candidates.map(candidate=>({...candidate,sequenceIndex:2}))
  }]),/fragmentos previos, únicos y de la misma obra/u);
  assert.throws(()=>evaluateNarrativeNeuralMemoryAgainstIndependentHumanGold(model,head,[{
    ...base,annotations:[base.annotations[0],{...base.annotations[1],annotatorId:"reviewer-a"}]
  }]),/dos personas humanas distintas/u);
});

test("rejects mismatched encoder artifacts and unsupported locale variants",()=>{
  const model=engine(),head=retriever(model);
  const incompatible=engine(732);
  assert.throws(()=>evaluateNarrativeNeuralMemoryAgainstIndependentHumanGold(incompatible,head,[
    record("query-version","work-version",["a-evidence","a-evidence"])
  ]),/misma versión/u);
  const base=record("query-locale","work-locale",["a-evidence","a-evidence"]);
  assert.throws(()=>evaluateNarrativeNeuralMemoryAgainstIndependentHumanGold(model,head,[{
    ...base,variant:"en-GB-x-unreviewed"
  }]),/pareja exacta idioma\/variante/u);
});

test("fails closed when every gold query is unresolved",()=>{
  const model=engine(),head=retriever(model);
  const unresolved=record("query-only-unresolved","work-only-unresolved",["a-evidence","no-answer"]);
  assert.throws(()=>evaluateNarrativeNeuralMemoryAgainstIndependentHumanGold(model,head,[unresolved]),
    /No hay consultas gold evaluables/u);
});

test("rejects multiple candidate IDs for the same narrative sequence position",()=>{
  const model=engine(),head=retriever(model);
  const base=record("query-position-duplicate","work-position-duplicate",["a-evidence","a-evidence"]);
  assert.throws(()=>evaluateNarrativeNeuralMemoryAgainstIndependentHumanGold(model,head,[{
    ...base,candidates:base.candidates.map((candidate,index)=>index===2?{...candidate,sequenceIndex:1}:candidate)
  }]),/fragmentos previos, únicos y de la misma obra/u);
});

test("rejects duplicate normalized candidate evidence",()=>{
  const model=engine(),head=retriever(model);
  const base=record("query-duplicate-candidate","work-duplicate-candidate",["a-evidence","a-evidence"]);
  assert.throws(()=>evaluateNarrativeNeuralMemoryAgainstIndependentHumanGold(model,head,[{
    ...base,candidates:base.candidates.map((candidate,index)=>index===1?{...candidate,text:"\tMARA\u00a0HIDES THE BRASS KEY IN THE LOCKED DRAWER.\t"}:candidate)
  }]),/fragmentos previos, únicos y de la misma obra/u);
});

test("requires a substantive human rationale for adjudication",()=>{
  const model=engine(),head=retriever(model);
  const base=record("query-short-rationale","work-short-rationale",["a-evidence","no-answer"],{
    adjudicatorId:"reviewer-c",adjudicatorType:"human",decision:"a-evidence",rationale:"because"
  });
  assert.throws(()=>evaluateNarrativeNeuralMemoryAgainstIndependentHumanGold(model,head,[base]),
    /tercera persona y una decisión/u);
});


test("rejects duplicate normalized queries within the same work",()=>{
  const model=engine(),head=retriever(model);
  const first=record("query-duplicate-a","work-duplicate-query",["a-evidence","a-evidence"]);
  const second=record("query-duplicate-b","work-duplicate-query",["a-evidence","a-evidence"]);
  second.query={...second.query,text:"MARA\u00a0REMEMBERS the brass key when she returns home."};
  assert.throws(()=>evaluateNarrativeNeuralMemoryAgainstIndependentHumanGold(model,head,[first,second]),
    /Consulta gold duplicada tras normalizar/u);
});

test("reserves no-answer exclusively for abstention decisions",()=>{
  const model=engine(),head=retriever(model);
  const base=record("query-reserved-id","work-reserved-id",["a-evidence","a-evidence"]);
  assert.throws(()=>evaluateNarrativeNeuralMemoryAgainstIndependentHumanGold(model,head,[{
    ...base,candidates:base.candidates.map((candidate,index)=>index===0?{...candidate,id:"no-answer"}:candidate)
  }]),/fragmentos previos, únicos y de la misma obra/u);
});


test("reports locale-specific denominators without inventing a missing-class recall",()=>{
 const model=engine(),head=retriever(model);
 const answerable=record("query-locale-answerable","work-locale-answerable",["a-evidence","a-evidence"]);
 const noAnswer=record("query-locale-no-answer","work-locale-no-answer",["no-answer","no-answer"]);
 const report=evaluateNarrativeNeuralMemoryAgainstIndependentHumanGold(model,head,[answerable,noAnswer]);
 const locale=report.byLanguageVariant["en/en-US"];
 assert.equal(locale.submitted,2);
 assert.equal(locale.evaluated,2);
 assert.equal(locale.answerable,1);
 assert.equal(locale.noAnswer,1);
 assert.equal(locale.answerableRecall,1);
 assert.equal(locale.noAnswerRecall,0);
 assert.equal(locale.balancedAccuracy,0.5);
 assert.equal(locale.exactQueryAccuracy,0.5);
 assert.equal(locale.answerableTop1Accuracy,1);
 assert.equal(locale.meanReciprocalRank,1);
});
