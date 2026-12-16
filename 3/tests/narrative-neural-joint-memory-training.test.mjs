import test from "node:test";
import assert from "node:assert/strict";
import {
  NarrativeNeuralSequenceEngine,
  NARRATIVE_NEURAL_SEQUENCE_TASKS
} from "../dist/narrative-neural-stateful-sequence-engine.js";
import { trainNarrativeNeuralJointMemory, loadNarrativeNeuralJointMemory, NarrativeNeuralJointMemoryRetriever } from "../dist/narrative-neural-stateful-sequence-engine.js";

function baseEncoder(){
  const examples=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap((task,taskIndex)=>
    ["signal-absent","signal-present"].map((label,labelIndex)=>{
      const sequenceIndex=taskIndex*2+labelIndex;
      return {
        id:"joint-memory-base-"+task+"-"+label,task,
        text:"Mara conserva la llave y recuerda la promesa del relato "+sequenceIndex+".",
        label,language:"es",variant:"es-ES",
        annotation:{status:"synthetic-fixture",reviewerReferences:[]},
        provenance:{origin:"synthetic-test",sourceId:"joint-memory-base-fixture",
          workId:"joint-memory-base-work",release:"1.0.0",licenseId:"project-fixture",
          rightsVerified:false,purpose:"training",split:"train"},
        continuity:{continuityId:"joint-memory-base-work",sequenceIndex,sequenceOffset:sequenceIndex*96}
      };
    }));
  return NarrativeNeuralSequenceEngine.train(examples,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,bpttTokens:32,
    epochs:1,learningRate:0.01,seed:301214,gradientClipNorm:100
  });
}
function record(index,split){
  const workId="joint-memory-"+split+"-work-"+index;
  return {
    queryId:"joint-memory-query-"+split+"-"+index,sourceId:"joint-memory-software-fixture",
    workId,language:"es",variant:"es-ES",continuityId:workId,split,
    origin:"synthetic-test",
    annotation:{status:"synthetic-fixture",queryEvidenceId:"query-evidence-"+index,reviewerReferences:[]},
    fragments:[
      {fragmentId:"fact-key-"+index,text:"Mara guarda la llave de bronce en el cajón cerrado.",
        sequenceIndex:0,candidate:true,evidenceId:"evidence-key-"+index,answer:true},
      {fragmentId:"fact-road-"+index,text:"Luis camina por el sendero junto al río.",
        sequenceIndex:1,sequenceOffset:64,candidate:true,evidenceId:"evidence-road-"+index,answer:false}
    ],
    query:{text:"¿Dónde guarda Mara la llave de bronce?",sequenceIndex:2,sourceSequenceIndex:1,sequenceOffset:128}
  };
}
test("joint retrieval training sends train-only fact/query gradients through recurrent BPTT and re-encodes",()=>{
  const records=[
    ...Array.from({length:8},(_,index)=>record(index,"train")),
    record(8,"calibration"),record(9,"test")
  ];
  const result=trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    retrieval:{epochs:8,learningRate:0.005,seed:301214,allowSyntheticTestData:true},
    encoder:{learningRate:0.001,gradientClipNorm:5,bpttTokens:256,allowSyntheticTestData:true}
  });
  assert.equal(result.report.status,"joint-retrieval-to-encoder-bptt-completed");
  assert.equal(result.report.labelQuality,"synthetic-fixture");
  assert.equal(result.report.test.labelQuality,"synthetic-fixture");
  assert.equal(result.report.goldEvaluation,false);
  assert.equal(result.report.productionEligible,false);
  assert.equal(result.report.classificationHeads,"invalidated-requires-retraining");
  assert.equal(result.encoder.exportArtifact().headCompatibility,"requires-retraining");
  assert.equal(result.encoder.classificationHeadsCompatible,false);
  assert.throws(()=>result.encoder.predict("memory","Mara recuerda la llave.",0),
    /Las cabezas de clasificación quedaron invalidadas/u);
  assert.equal(result.report.trainingQueries,8);
  assert.equal(result.report.calibrationQueries,1);
  assert.equal(result.report.testQueries,1);
  assert.equal(result.report.calibrationThresholdFit,true);
  assert.equal(result.report.calibrationMetricsAreInSample,true);
  assert.equal(result.report.calibration.queries,1);
  assert.ok(Number.isFinite(result.report.calibration.balancedAccuracy));
  assert.ok(Number.isFinite(result.report.baselineCalibration.balancedAccuracy));
  assert.equal(result.report.encoderUpdate.sequences,8);
  assert.ok(result.report.encoderUpdate.supervisedStates>=16);
  assert.equal(result.report.encoderUpdate.bpttTokens,256);
  assert.notEqual(result.report.initialEncoderModelVersion,result.report.updatedEncoderModelVersion);
  assert.equal(result.retrieval.exportArtifact().encoderModelVersion,result.encoder.encoderModelVersion);
  const retrieved=result.retrieval.retrieve(result.encoder,"¿Dónde guarda Mara la llave de bronce?",[
    {id:"key",text:"Mara guarda la llave de bronce en el cajón cerrado.",sourceWorkId:"runtime-work",sourceSplit:"test",sequenceIndex:0,sequenceOffset:0},
    {id:"road",text:"Luis camina por el sendero junto al río.",sourceWorkId:"runtime-work",sourceSplit:"test",sequenceIndex:0,sequenceOffset:64}
  ],"es","es-ES",{workId:"runtime-work",split:"test",sequenceIndex:1,sequenceOffset:128});
  assert.equal(retrieved.ranked.length,2);
  assert.ok(retrieved.ranked.every(item=>Number.isFinite(item.score)&&item.score>=0&&item.score<=1));
  assert.equal(retrieved.ranked[0].id,"key");
  assert.equal(retrieved.abstained,!retrieved.answerable);
  const loaded=loadNarrativeNeuralJointMemory(result.encoder.exportArtifact(),result.retrieval.exportArtifact());
  assert.equal(loaded.encoder.encoderModelVersion,result.encoder.encoderModelVersion);
  assert.equal(loaded.encoder.classificationHeadsCompatible,false);
  assert.equal(loaded.retrieval.exportArtifact().encoderModelVersion,result.encoder.encoderModelVersion);
  const loadedPrediction=loaded.retrieval.retrieve(loaded.encoder,"¿Dónde guarda Mara la llave de bronce?",[
    {id:"key",text:"Mara guarda la llave de bronce en el cajón cerrado.",sourceWorkId:"runtime-work",sourceSplit:"test",sequenceIndex:0,sequenceOffset:0},
    {id:"road",text:"Luis camina por el sendero junto al río.",sourceWorkId:"runtime-work",sourceSplit:"test",sequenceIndex:0,sequenceOffset:64}
  ],"es","es-ES",{workId:"runtime-work",split:"test",sequenceIndex:1,sequenceOffset:128});
  assert.equal(loadedPrediction.ranked[0].id,"key");
  const refreshExamples=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap((task,taskIndex)=>
    ["signal-absent","signal-present"].map((label,labelIndex)=>{
      const sequenceIndex=taskIndex*2+labelIndex;
      return {id:"joint-memory-head-refresh-"+task+"-"+label,task,
        text:"Mara conserva la llave y recuerda la promesa del relato "+sequenceIndex+".",
        label,language:"es",variant:"es-ES",
        provenance:{origin:"synthetic-test",sourceId:"joint-memory-head-refresh-fixture",
          workId:"joint-memory-head-refresh-work",release:"1.0.0",licenseId:"project-fixture",
          rightsVerified:false,purpose:"training",split:"train"},
        continuity:{continuityId:"joint-memory-head-refresh-work",sequenceIndex,sequenceOffset:sequenceIndex*96}};
    }));
  const refreshed=result.encoder.retrainClassificationHeads(refreshExamples,{allowSyntheticTestData:true,epochs:2,seed:301216});
  assert.equal(refreshed.engine.classificationHeadsCompatible,true);
  assert.equal(refreshed.engine.encoderModelVersion,result.encoder.encoderModelVersion);
  // Production training keeps the classifier encoder independent from the
  // jointly adapted retrieval encoder; head refresh must not inherit retrieval drift.
  const independentClassifier=baseEncoder();
  const independentRefresh=independentClassifier.retrainClassificationHeads(refreshExamples,{
    allowSyntheticTestData:true,epochs:2,seed:301217
  });
  assert.equal(independentRefresh.engine.encoderModelVersion,independentClassifier.encoderModelVersion);
  assert.notEqual(independentRefresh.engine.encoderModelVersion,result.encoder.encoderModelVersion);
  assert.equal(independentRefresh.report.encoderFrozen,true);
  const loadedAfterRefresh=loadNarrativeNeuralJointMemory(refreshed.engine.exportArtifact(),result.retrieval.exportArtifact());
  assert.equal(loadedAfterRefresh.encoder.classificationHeadsCompatible,true);
  assert.equal(loadedAfterRefresh.retrieval.exportArtifact().encoderModelVersion,loadedAfterRefresh.encoder.encoderModelVersion);
  const retrievedAfterRefresh=loadedAfterRefresh.retrieval.retrieve(loadedAfterRefresh.encoder,"¿Dónde guarda Mara la llave de bronce?",[
    {id:"key",text:"Mara guarda la llave de bronce en el cajón cerrado.",sourceWorkId:"runtime-work",sourceSplit:"test",sequenceIndex:0,sequenceOffset:0},
    {id:"road",text:"Luis camina por el sendero junto al río.",sourceWorkId:"runtime-work",sourceSplit:"test",sequenceIndex:0,sequenceOffset:64}
  ],"es","es-ES",{workId:"runtime-work",split:"test",sequenceIndex:1,sequenceOffset:128});
  assert.equal(retrievedAfterRefresh.ranked[0].id,"key");
  assert.throws(()=>loadNarrativeNeuralJointMemory(result.encoder.exportArtifact(),{
    ...result.retrieval.exportArtifact(),encoderModelVersion:"mismatched-memory-encoder"
  }),/versiones neuronales distintas/u);
  assert.ok(Number.isFinite(result.report.initialRetrievalTrainingLoss));
  assert.ok(Number.isFinite(result.report.finalRetrievalTrainingLoss));
  assert.ok(result.report.finalRetrievalTrainingLoss < result.report.initialRetrievalTrainingLoss,
    "La adaptación recurrente debe reducir la pérdida supervisada de recuperación.");
  assert.ok(result.report.encoderUpdate.meanGradientNorm>0);
  assert.equal(result.report.baselineTest.queries,1);
  assert.equal(result.report.test.queries,1);
  assert.ok(Number.isFinite(result.report.pairedTestDelta.negativeLogLikelihood));
  assert.ok(Number.isFinite(result.report.baselineNoAnswerThreshold));
  assert.ok(Number.isFinite(result.report.finalNoAnswerThreshold));
  for(const metric of ["queryAccuracy","balancedAccuracy","answerableRecall","answerableTop1Accuracy","meanReciprocalRank","noAnswerRecall"]){
    assert.equal(result.report.pairedTestDelta[metric],result.report.test[metric]-result.report.baselineTest[metric],
      "El delta pareado debe coincidir con el mismo holdout y la misma métrica: "+metric);
  }
  assert.equal(result.report.test.queries,1);
});
test("memory encoder honors the configured BPTT token budget and reports truncation",()=>{
  const model=baseEncoder();
  const longPositive=("Mara guarda la llave de bronce en el cajón cerrado. ").repeat(80);
  const longNegative=("Luis camina por el sendero junto al río. ").repeat(80);
  const adapted=model.trainMemoryPairAdapter([
    {text:longPositive,language:"es",variant:"es-ES",answer:true},
    {text:longNegative,language:"es",variant:"es-ES",answer:false}
  ],{epochs:1,bpttTokens:16,seed:301214});
  assert.equal(adapted.report.bpttTokens,16);
  assert.equal(adapted.report.truncatedSequences,2);
  assert.throws(()=>model.trainMemoryPairAdapter([
    {text:longPositive,language:"es",variant:"es-ES",answer:true},
    {text:longNegative,language:"es",variant:"es-ES",answer:false}
  ],{epochs:1,bpttTokens:8}),/Configuración de adaptación de memoria inválida/u);
});

test("joint memory retrieval resolves tied scores deterministically by candidate ID",()=>{
  const model=baseEncoder();
  const head=new NarrativeNeuralJointMemoryRetriever({
    format:"comprension30-joint-narrative-memory",encoderModelVersion:model.encoderModelVersion,
    weights:new Array(8).fill(0),bias:0,noAnswerThreshold:0.5,
    training:{labelQuality:"synthetic-fixture",queries:2,supervision:"train-only"}
  });
  const result=head.retrieve(model,"Mara recuerda la llave.",[
    {id:"z-candidate",text:"Luis camina junto al río.",sourceWorkId:"runtime-tie-work",sourceSplit:"test",sequenceIndex:0,sequenceOffset:0},
    {id:"a-candidate",text:"El barco cruza el océano.",sourceWorkId:"runtime-tie-work",sourceSplit:"test",sequenceIndex:0,sequenceOffset:64}
  ],"es","es-ES",{workId:"runtime-tie-work",split:"test",sequenceIndex:1,sequenceOffset:128});
  assert.deepEqual(result.ranked.map(item=>item.id),["a-candidate","z-candidate"]);
});

test("joint retrieval training rejects external corpus even when rights evidence is supplied",()=>{
  const records=[
    ...Array.from({length:8},(_,index)=>record(index,"train")),
    record(8,"calibration"),record(9,"test")
  ];
  records[0].origin="external-corpus";
  records[0].rightsVerified=true;
  records[0].rightsEvidenceUrl="https://example.invalid/rights-fixture";
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    retrieval:{epochs:2,allowSyntheticTestData:true},
    encoder:{bpttTokens:256,allowSyntheticTestData:true}
  }),/El corpus externo está prohibido/u);
});
test("joint retrieval training rejects work leakage between train, calibration and test",()=>{
  const records=[
    ...Array.from({length:8},(_,index)=>record(index,"train")),
    record(8,"calibration"),record(9,"test")
  ];
  records[8].workId=records[0].workId;
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    retrieval:{epochs:2,allowSyntheticTestData:true},
    encoder:{bpttTokens:256,allowSyntheticTestData:true}
  }),/Fuga de obra train\/calibration/u);
});


function weakRecord(index,split){
  const workId="joint-weak-memory-"+split+"-work";
  return {
    queryId:"joint-weak-query-"+split+"-"+index,
    workId,language:"es",variant:"es-ES",continuityId:workId,split,
    origin:"project-original",sourceId:"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",licenseId:"project-created-internal",rightsVerified:true,
    annotation:{status:"weak-label",ruleId:"prior-context-lexical-anchor-or-unique-entity-reference-v5",
      queryEvidenceId:"weak-query-evidence-"+split+"-"+index,reviewerReferences:[]},
    fragments:[
      {fragmentId:"weak-fact-key-"+split+"-"+index,text:"Mara guarda la llave de bronce en el cajón cerrado.",
        sequenceIndex:0,candidate:true,evidenceId:"weak-evidence-key-"+split+"-"+index,answer:true},
      {fragmentId:"weak-fact-road-"+split+"-"+index,text:"Luis camina por el sendero junto al río.",
        sequenceIndex:1,candidate:true,evidenceId:"weak-evidence-road-"+split+"-"+index,answer:false}
    ],
    query:{text:"Mara recuerda la llave de bronce.",sequenceIndex:2}
  };
}
test("weak-label retrieval jointly trains the encoder but never reports gold or production eligibility",()=>{
  const records=[
    ...Array.from({length:8},(_,index)=>weakRecord(index,"train")),
    weakRecord(8,"calibration"),weakRecord(9,"test")
  ];
  const result=trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    allowWeakLabels:true,
    retrieval:{epochs:8,learningRate:0.005,seed:301215,allowWeakLabels:true},
    encoder:{learningRate:0.001,gradientClipNorm:5,bpttTokens:256,allowWeakLabels:true}
  });
  assert.equal(result.report.labelQuality,"weak-label");
  assert.equal(result.report.goldEvaluation,false);
  assert.equal(result.report.productionEligible,false);
  assert.equal(result.report.weakLabelTrainingQueries,8);
  assert.equal(result.report.humanAdjudicatedTrainingQueries,0);
  assert.equal(result.retrieval.exportArtifact().training.labelQuality,"weak-label");
  assert.equal(result.report.test.labelQuality,"weak-label");
  assert.equal(result.report.test.goldEvaluation,false);
  assert.equal(result.report.classificationHeads,"invalidated-requires-retraining");
  assert.equal(result.encoder.exportArtifact().headCompatibility,"requires-retraining");
  assert.notEqual(result.report.initialEncoderModelVersion,result.report.updatedEncoderModelVersion);
  assert.ok(Number.isFinite(result.report.pairedTestDelta.negativeLogLikelihood));
});
test("weak-label retrieval requires all explicit opt-ins and traceable rules",()=>{
  const records=[
    ...Array.from({length:8},(_,index)=>weakRecord(index,"train")),
    weakRecord(8,"calibration"),weakRecord(9,"test")
  ];
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    retrieval:{epochs:2,allowWeakLabels:true},
    encoder:{bpttTokens:256,allowWeakLabels:true}
  }),/etiquetas débiles internas requieren opt-in explícito/u);
  records[0].annotation.ruleId="";
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    allowWeakLabels:true,
    retrieval:{epochs:2,allowWeakLabels:true},
    encoder:{bpttTokens:256,allowWeakLabels:true}
  }),/supervisión débil interna requiere procedencia original y regla trazable/u);
});

function projectWeakRecord(index,split){
  const workId="joint-project-weak-memory-"+split+"-work-"+index;
  return {
    queryId:"joint-project-weak-query-"+split+"-"+index,
    sourceId:"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",licenseId:"project-created-internal",
    workId,language:"es",variant:"es-ES",continuityId:workId,split,
    origin:"project-original",rightsVerified:true,
    annotation:{status:"weak-label",ruleId:"area2-original-ordered-sentence-fragmentation-v1",
      queryEvidenceId:"project-weak-query-evidence-"+split+"-"+index,reviewerReferences:[]},
    fragments:[
      {fragmentId:"project-weak-fact-key-"+split+"-"+index,text:"Mara guarda la llave de bronce en el cajón cerrado.",
        sequenceIndex:0,candidate:true,evidenceId:"project-weak-evidence-key-"+split+"-"+index,answer:true},
      {fragmentId:"project-weak-fact-road-"+split+"-"+index,text:"Luis camina por el sendero junto al río.",
        sequenceIndex:1,candidate:true,evidenceId:"project-weak-evidence-road-"+split+"-"+index,answer:false}
    ],
    query:{text:"Mara recuerda la llave de bronce.",sequenceIndex:2}
  };
}
test("project-original weak retrieval updates the recurrent encoder only with explicit weak-label opt-ins",()=>{
  const records=[
    ...Array.from({length:8},(_,index)=>projectWeakRecord(index,"train")),
    projectWeakRecord(8,"calibration"),projectWeakRecord(9,"test")
  ];
  const result=trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    allowWeakLabels:true,
    retrieval:{epochs:8,learningRate:0.005,seed:301216,allowWeakLabels:true},
    encoder:{learningRate:0.001,gradientClipNorm:5,bpttTokens:256,allowWeakLabels:true}
  });
  assert.equal(result.report.labelQuality,"weak-label");
  assert.equal(result.report.goldEvaluation,false);
  assert.equal(result.report.productionEligible,false);
  assert.equal(result.report.weakLabelTrainingQueries,8);
  assert.equal(result.report.humanAdjudicatedTrainingQueries,0);
  assert.equal(result.report.test.labelQuality,"weak-label");
  assert.equal(result.report.test.goldEvaluation,false);
  assert.ok(Number.isFinite(result.report.test.queryAccuracy));
  assert.ok(result.report.test.balancedAccuracy>=0&&result.report.test.balancedAccuracy<=1);
  assert.ok(result.report.test.answerableTop1Accuracy>=0&&result.report.test.answerableTop1Accuracy<=1);
  assert.ok(result.report.test.meanReciprocalRank>=0&&result.report.test.meanReciprocalRank<=1);
  const retrievalArtifact=result.retrieval.exportArtifact();
  assert.ok(Number.isFinite(retrievalArtifact.noAnswerThreshold));
  assert.ok(retrievalArtifact.noAnswerThreshold>=0&&retrievalArtifact.noAnswerThreshold<=1);
  assert.equal(result.report.finalNoAnswerThreshold,retrievalArtifact.noAnswerThreshold);
  assert.ok(Number.isFinite(result.report.baselineNoAnswerThreshold));
  assert.notEqual(result.report.initialEncoderModelVersion,result.report.updatedEncoderModelVersion);
});
test("project-original weak memory cannot escape the DATA-77 internal provenance gate",()=>{
  const records=[
    ...Array.from({length:8},(_,index)=>projectWeakRecord(index,"train")),
    projectWeakRecord(8,"calibration"),projectWeakRecord(9,"test")
  ];
  records[0].licenseId="CC-BY-SA-4.0";
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    allowWeakLabels:true,
    retrieval:{epochs:2,allowWeakLabels:true},
    encoder:{bpttTokens:256,allowWeakLabels:true}
  }),/etiquetas débiles internas requieren opt-in explícito/u);
});

test("memory training never infers human-adjudicated quality from missing or mixed annotation labels",()=>{
  const records=[
    ...Array.from({length:8},(_,index)=>record(index,"train")),
    record(8,"calibration"),record(9,"test")
  ];
  delete records[0].annotation.status;
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    retrieval:{epochs:2,allowSyntheticTestData:true},
    encoder:{bpttTokens:256,allowSyntheticTestData:true}
  }),/única calidad explícita y reconocida/u);
  records[0].annotation.status="human-adjudicated";
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    retrieval:{epochs:2,allowSyntheticTestData:true},
    encoder:{bpttTokens:256,allowSyntheticTestData:true}
  }),/única calidad explícita y reconocida/u);
});

test("joint memory training rejects future fragments, duplicate candidates and unreviewed locale variants",()=>{
  const makeRecords=()=>[
    ...Array.from({length:8},(_,index)=>record(index,"train")),
    record(8,"calibration"),record(9,"test")
  ];
  const future=makeRecords();
  future[0].fragments[0].sequenceIndex=future[0].query.sequenceIndex;
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),future,{
    retrieval:{epochs:2,allowSyntheticTestData:true},
    encoder:{bpttTokens:256,allowSyntheticTestData:true}
  }),/anteriores a la consulta/u);
  const duplicate=makeRecords();
  duplicate[0].fragments[1].fragmentId=duplicate[0].fragments[0].fragmentId;
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),duplicate,{
    retrieval:{epochs:2,allowSyntheticTestData:true},
    encoder:{bpttTokens:256,allowSyntheticTestData:true}
  }),/fragmentos de memoria deben ser únicos/u);
  const crossWorkDistractor=makeRecords();
  crossWorkDistractor[0].fragments[1].sourceWorkId="independent-distractor-work";
  crossWorkDistractor[0].fragments[1].sourceSplit="train";
  crossWorkDistractor[0].fragments[1].sequenceIndex=99;
  assert.doesNotThrow(()=>trainNarrativeNeuralJointMemory(baseEncoder(),crossWorkDistractor,{
    retrieval:{epochs:2,allowSyntheticTestData:true},
    encoder:{bpttTokens:256,allowSyntheticTestData:true}
  }),"La cronología de un distractor de otra obra no es comparable con la consulta.");

  const locale=makeRecords();
  locale[0].variant="es-ES-x-unreviewed";
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),locale,{
    retrieval:{epochs:2,allowSyntheticTestData:true},
    encoder:{bpttTokens:256,allowSyntheticTestData:true}
  }),/pareja exacta idioma\/variante/u);
});

test("joint memory validates source offsets for candidates in the query's same sequence",()=>{
  const records=[...Array.from({length:8},(_,index)=>record(index,"train")),record(8,"calibration"),record(9,"test")];
  records[0].fragments[1].sequenceOffset=160;
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    retrieval:{epochs:2,allowSyntheticTestData:true},
    encoder:{bpttTokens:256,allowSyntheticTestData:true}
  }),/anteriores a la consulta según índice y offset/u);
});


test("runtime joint retrieval rejects future, cross-work, cross-split and unordered same-position evidence",()=>{
  const model=baseEncoder();
  const head=new NarrativeNeuralJointMemoryRetriever({
    format:"comprension30-joint-narrative-memory",encoderModelVersion:model.encoderModelVersion,
    weights:new Array(8).fill(0),bias:0,noAnswerThreshold:0.5,
    training:{labelQuality:"synthetic-fixture",queries:2,supervision:"train-only"}
  });
  const queryPosition={workId:"chronology-work",split:"test",sequenceIndex:2,sequenceOffset:128};
  const candidate={id:"prior",text:"Mara guarda la llave de bronce.",sourceWorkId:"chronology-work",sourceSplit:"test",sequenceIndex:1,sequenceOffset:64};
  assert.equal(head.retrieve(model,"¿Dónde está la llave?",[candidate],"es","es-ES",queryPosition).ranked.length,1);
  assert.throws(()=>head.retrieve(model,"¿Dónde está la llave?",[
    {...candidate,sequenceIndex:3,sequenceOffset:192}
  ],"es","es-ES",queryPosition),/estrictamente anterior/u);
  assert.throws(()=>head.retrieve(model,"¿Dónde está la llave?",[
    {...candidate,sourceWorkId:"another-work"}
  ],"es","es-ES",queryPosition),/misma obra y partición/u);
  assert.throws(()=>head.retrieve(model,"¿Dónde está la llave?",[
    {...candidate,sourceSplit:"train"}
  ],"es","es-ES",queryPosition),/misma obra y partición/u);
  assert.throws(()=>head.retrieve(model,"¿Dónde está la llave?",[
    {...candidate,sequenceIndex:2,sequenceOffset:undefined}
  ],"es","es-ES",queryPosition),/estrictamente anterior/u);
  assert.throws(()=>head.retrieve(model,"¿Dónde está la llave?",[
    {...candidate,sequenceIndex:2,sequenceOffset:128}
  ],"es","es-ES",queryPosition),/estrictamente anterior/u);
});


test("joint runtime retrieval rejects sparse candidate arrays",()=>{
  const model=baseEncoder();
  const head=new NarrativeNeuralJointMemoryRetriever({
    format:"comprension30-joint-narrative-memory",encoderModelVersion:model.encoderModelVersion,
    weights:new Array(8).fill(0),bias:0,noAnswerThreshold:0.5,
    training:{labelQuality:"synthetic-fixture",queries:2,supervision:"train-only"}
  });
  const sparse=new Array(2);
  sparse[0]={id:"sparse-first",text:"Mara guarda la llave de bronce.",sourceWorkId:"runtime-sparse-work",
    sourceSplit:"test",sequenceIndex:0,sequenceOffset:32};
  assert.throws(()=>head.retrieve(model,"¿Dónde está la llave?",sparse,"es","es-ES",
    {workId:"runtime-sparse-work",split:"test",sequenceIndex:1,sequenceOffset:64}),/evidencia única/u);
});
test("joint runtime retrieval rejects blank locale and work context",()=>{
  const model=baseEncoder();
  const head=new NarrativeNeuralJointMemoryRetriever({
    format:"comprension30-joint-narrative-memory",encoderModelVersion:model.encoderModelVersion,
    weights:new Array(8).fill(0),bias:0,noAnswerThreshold:0.5,
    training:{labelQuality:"synthetic-fixture",queries:2,supervision:"train-only"}
  });
  const candidate={id:"valid-context",text:"Mara guarda la llave de bronce.",sourceWorkId:"runtime-context-work",
    sourceSplit:"test",sequenceIndex:0,sequenceOffset:32};
  const position={workId:"runtime-context-work",split:"test",sequenceIndex:1,sequenceOffset:64};
  assert.throws(()=>head.retrieve(model,"¿Dónde está la llave?",[candidate]," ","es-ES",position),/idioma y la variante/u);
  assert.throws(()=>head.retrieve(model,"¿Dónde está la llave?",[candidate],"es"," ",position),/idioma y la variante/u);
  assert.throws(()=>head.retrieve(model,"¿Dónde está la llave?",[candidate],"es","es-ES",{...position,workId:"  "}),/posición cronológica/u);
});
test("joint runtime retrieval rejects duplicate chronological candidate positions",()=>{
  const model=baseEncoder();
  const head=new NarrativeNeuralJointMemoryRetriever({
    format:"comprension30-joint-narrative-memory",encoderModelVersion:model.encoderModelVersion,
    weights:new Array(8).fill(0),bias:0,noAnswerThreshold:0.5,
    training:{labelQuality:"synthetic-fixture",queries:2,supervision:"train-only"}
  });
  const candidates=[
    {id:"duplicate-a",text:"Mara guarda la llave de bronce.",sourceWorkId:"runtime-duplicate-work",sourceSplit:"test",sequenceIndex:0,sequenceOffset:32},
    {id:"duplicate-b",text:"Mara encuentra la llave de bronce.",sourceWorkId:"runtime-duplicate-work",sourceSplit:"test",sequenceIndex:0,sequenceOffset:32}
  ];
  assert.throws(()=>head.retrieve(model,"¿Dónde está la llave?",candidates,"es","es-ES",{
    workId:"runtime-duplicate-work",split:"test",sequenceIndex:1,sequenceOffset:64
  }),/evidencia única, de la misma obra y partición/u);
});
