import test from "node:test";
import assert from "node:assert/strict";
import {
  NarrativeNeuralSequenceEngine,
  NARRATIVE_NEURAL_SEQUENCE_TASKS
} from "../dist/narrative-neural-stateful-sequence-engine.js";
import { trainNarrativeNeuralJointMemory, loadNarrativeNeuralJointMemory } from "../dist/narrative-neural-stateful-sequence-engine.js";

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
        sequenceIndex:1,candidate:true,evidenceId:"evidence-road-"+index,answer:false}
    ],
    query:{text:"¿Dónde guarda Mara la llave de bronce?",sequenceIndex:2}
  };
}
test("joint retrieval training sends train-only fact/query gradients through recurrent BPTT and re-encodes",()=>{
  const records=[
    ...Array.from({length:8},(_,index)=>record(index,"train")),
    record(8,"calibration"),record(9,"test")
  ];
  const initialEncoder=baseEncoder();
  const initialCarryBias=[...initialEncoder.exportArtifact().recurrentCarryBias];
  const initialCarryInputWeights=initialEncoder.exportArtifact().recurrentCarryInputWeights.map(row=>[...row]);
  const result=trainNarrativeNeuralJointMemory(initialEncoder,records,{
    retrieval:{epochs:8,learningRate:0.005,seed:301214,allowSyntheticTestData:true},
    encoder:{learningRate:0.001,gradientClipNorm:5,bpttTokens:256,allowSyntheticTestData:true}
  });
  assert.equal(result.report.status,result.report.calibrationGate.passed?
    "joint-retrieval-to-encoder-bptt-completed":"joint-retrieval-to-encoder-bptt-rejected-calibration-non-regression");
  assert.equal(result.report.labelQuality,"synthetic-fixture");
  assert.equal(result.report.test.labelQuality,"synthetic-fixture");
  assert.equal(result.report.goldEvaluation,false);
  assert.equal(result.report.productionEligible,false);
  assert.equal(result.report.classificationHeads,"invalidated-requires-retraining");
  assert.equal(result.encoder.exportArtifact().headCompatibility,"requires-retraining");
  assert.equal(result.encoder.classificationHeadsCompatible,false);
  // Retrieval fine-tuning must not mutate the caller's eight-head classifier.
  assert.equal(initialEncoder.classificationHeadsCompatible,true);
  assert.notEqual(initialEncoder.exportArtifact().headCompatibility,"requires-retraining");
  assert.equal(initialEncoder.encoderModelVersion,result.report.initialEncoderModelVersion);
  assert.doesNotThrow(()=>initialEncoder.predict("memory","Mara recuerda la llave.",0));
  assert.throws(()=>result.encoder.predict("memory","Mara recuerda la llave.",0),
    /Las cabezas de clasificación quedaron invalidadas/u);
  assert.equal(result.report.trainingQueries,8);
  assert.equal(result.report.calibrationQueries,1);
  assert.equal(result.report.testQueries,1);
  assert.equal(result.report.baselineCalibration.queries,1);
  assert.equal(result.report.calibration.queries,1);
  assert.equal(result.report.calibrationGate.selectionSplit,"calibration-only");
  assert.equal(result.report.calibrationGate.testUsedForSelection,false);
  assert.equal(result.report.thresholdSelection.selectionSplit,"calibration-only");
  assert.equal(result.report.thresholdSelection.testUsedForSelection,false);
  assert.equal(result.report.thresholdSelection.method.includes("learning-rate-sweep"),true);
  assert.equal(result.report.thresholdSelection.selectionSplit,"calibration-only");
  assert.equal(result.report.thresholdSelection.encoderLearningRateCandidates.length,4);
  assert.equal(result.report.thresholdSelection.encoderCandidateDiagnostics.length,4);
  assert.ok(result.report.thresholdSelection.encoderLearningRateCandidates.every((rate,index,all)=>
    index===0||rate<all[index-1]));
  assert.ok(result.report.thresholdSelection.selectedEncoderLearningRate===null||
    result.report.thresholdSelection.encoderLearningRateCandidates.includes(
      result.report.thresholdSelection.selectedEncoderLearningRate));
  assert.ok(result.report.thresholdSelection.candidateThresholdCount>=1);
  assert.ok(result.report.thresholdSelection.feasibleThresholdCount>=0);
  assert.ok(result.report.thresholdSelection.feasibleThresholdCount<=
    result.report.thresholdSelection.candidateThresholdCount);
  assert.ok(Number.isFinite(result.report.calibrationGate.passed?1:0));
  assert.ok(["calibration-paired-non-regression-learning-rate-sweep",
    "calibration-query-positive-f2-negative-f1-fallback"].includes(result.report.thresholdSelection.method));
  assert.deepEqual(result.report.calibrationGate.nonRegressionMetrics,[
    "queryAccuracy","balancedAccuracy","answerableRecall","answerableTop1Accuracy","meanReciprocalRank","noAnswerRecall"
  ]);
  for(const metric of result.report.calibrationGate.nonRegressionMetrics){
    assert.ok(Number.isFinite(result.report.baselineCalibration[metric]));
    assert.ok(Number.isFinite(result.report.calibration[metric]));
    assert.equal(result.report.pairedCalibrationDelta[metric],
      result.report.calibration[metric]-result.report.baselineCalibration[metric]);
  }
  assert.equal(result.report.encoderUpdate.sequences,8);
  assert.equal(result.report.encoderUpdate.positivePairs,8);
  assert.equal(result.report.encoderUpdate.negativePairs,8);
  assert.equal(result.report.encoderUpdate.positiveLossWeight,1);
  assert.equal(result.report.encoderUpdate.negativeLossWeight,1);
  assert.equal(result.report.encoderUpdate.lossObjective,"class-balanced-binary-cross-entropy-v1");
  assert.ok(result.report.encoderUpdate.supervisedStates>=16);
  const updatedArtifact=result.encoder.exportArtifact();
  assert.equal(updatedArtifact.recurrentCarryBias.length,updatedArtifact.hiddenSize);
  assert.equal(updatedArtifact.recurrentCarryInputWeights.length,updatedArtifact.hiddenSize);
  assert.ok(updatedArtifact.recurrentCarryInputWeights.every(row=>row.every(value=>Number.isFinite(value)&&Math.abs(value)<=10)));
  assert.ok(Number.isFinite(updatedArtifact.training.recurrentCarryRate)&&updatedArtifact.training.recurrentCarryRate>0&&updatedArtifact.training.recurrentCarryRate<1);
  const carryBiasChanged=updatedArtifact.recurrentCarryBias.some((value,index)=>Math.abs(value-initialCarryBias[index])>1e-10);
  const carryInputChanged=updatedArtifact.recurrentCarryInputWeights.some((row,h)=>
    row.some((value,i)=>Math.abs(value-initialCarryInputWeights[h][i])>1e-10));
  assert.ok(carryBiasChanged||carryInputChanged,
    "El BPTT del recuperador debe actualizar las compuertas recurrentes.");
  assert.notEqual(result.report.initialEncoderModelVersion,result.report.updatedEncoderModelVersion);
  assert.equal(result.retrieval.exportArtifact().encoderModelVersion,result.encoder.encoderModelVersion);
  const retrieved=result.retrieval.retrieve(result.encoder,"¿Dónde guarda Mara la llave de bronce?",[
    {id:"key",text:"Mara guarda la llave de bronce en el cajón cerrado."},
    {id:"road",text:"Luis camina por el sendero junto al río."}
  ],"es","es-ES");
  assert.equal(retrieved.ranked.length,2);
  assert.ok(retrieved.ranked.every(item=>Number.isFinite(item.score)&&item.score>=0&&item.score<=1));
  assert.equal(retrieved.ranked[0].id,"key");
  assert.equal(retrieved.abstained,!retrieved.answerable);
  const loaded=loadNarrativeNeuralJointMemory(result.encoder.exportArtifact(),result.retrieval.exportArtifact());
  assert.equal(loaded.encoder.encoderModelVersion,result.encoder.encoderModelVersion);
  assert.equal(loaded.encoder.classificationHeadsCompatible,false);
  assert.equal(loaded.retrieval.exportArtifact().encoderModelVersion,result.encoder.encoderModelVersion);
  const loadedPrediction=loaded.retrieval.retrieve(loaded.encoder,"¿Dónde guarda Mara la llave de bronce?",[
    {id:"key",text:"Mara guarda la llave de bronce en el cajón cerrado."},
    {id:"road",text:"Luis camina por el sendero junto al río."}
  ],"es","es-ES");
  assert.equal(loadedPrediction.ranked[0].id,"key");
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
  assert.equal(result.report.test.queries,1);
});
test("joint retrieval training rejects external corpus without rights evidence",()=>{
  const records=[
    ...Array.from({length:8},(_,index)=>record(index,"train")),
    record(8,"calibration"),record(9,"test")
  ];
  records[0].origin="external-corpus";
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    retrieval:{epochs:2,allowSyntheticTestData:true},
    encoder:{bpttTokens:256,allowSyntheticTestData:true}
  }),/El corpus externo exige derechos verificados/u);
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
    queryId:"joint-weak-query-"+split+"-"+index,sourceId:"joint-weak-external-fixture",
    workId,language:"es",variant:"es-ES",continuityId:workId,split,
    origin:"external-corpus",rightsVerified:true,rightsEvidenceUrl:"https://example.invalid/rights-fixture",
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
  }),/supervisión débil externa requiere opt-in explícito/u);
  records[0].annotation.ruleId="";
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    allowWeakLabels:true,
    retrieval:{epochs:2,allowWeakLabels:true},
    encoder:{bpttTokens:256,allowWeakLabels:true}
  }),/supervisión débil externa requiere opt-in explícito y regla trazable/u);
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


test("class-balances retrieval pair gradients when each query has multiple negative distractors",()=>{
  const records=[
    ...Array.from({length:8},(_,index)=>{
      const item=projectWeakRecord(index,"train");
      item.fragments.push(
        {fragmentId:"project-weak-extra-a-"+index,text:"Luis deja el abrigo junto a la ventana abierta.",
          sequenceIndex:0,candidate:true,evidenceId:"project-weak-extra-a-evidence-"+index,answer:false,sourceWorkId:"project-weak-extra-a-"+index,sourceSplit:"train"},
        {fragmentId:"project-weak-extra-b-"+index,text:"El tren cruza el puente al amanecer.",
          sequenceIndex:0,candidate:true,evidenceId:"project-weak-extra-b-evidence-"+index,answer:false,sourceWorkId:"project-weak-extra-b-"+index,sourceSplit:"train"}
      );
      return item;
    }),
    projectWeakRecord(8,"calibration"),projectWeakRecord(9,"test")
  ];
  const result=trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    allowWeakLabels:true,
    retrieval:{epochs:4,learningRate:0.005,seed:301217,allowWeakLabels:true},
    encoder:{learningRate:0.001,gradientClipNorm:5,bpttTokens:256,allowWeakLabels:true}
  });
  const update=result.report.encoderUpdate;
  assert.equal(update.positivePairs,8);
  assert.equal(update.negativePairs,24);
  assert.equal(update.lossObjective,"class-balanced-binary-cross-entropy-v1");
  assert.equal(update.positiveLossWeight,2);
  assert.ok(Math.abs(update.negativeLossWeight-2/3)<1e-12);
  assert.ok(Number.isFinite(result.report.initialRetrievalTrainingLoss));
  assert.ok(Number.isFinite(result.report.finalRetrievalTrainingLoss));
  assert.ok(update.meanGradientNorm>0);
  assert.equal(result.report.goldEvaluation,false);
  assert.equal(result.report.productionEligible,false);
});


test("joint memory rejects same-work evidence that occurs after its query",()=>{
  const records=[
    ...Array.from({length:8},(_,index)=>record(index,"train")),
    record(8,"calibration"),record(9,"test")
  ];
  records[0].fragments[0].sequenceIndex=3;
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    retrieval:{epochs:2,allowSyntheticTestData:true},
    encoder:{bpttTokens:256,allowSyntheticTestData:true}
  }),/debe preceder temporalmente a la consulta/u);
});
test("joint memory rejects duplicate fragment or evidence identities within a query",()=>{
  const records=[
    ...Array.from({length:8},(_,index)=>record(index,"train")),
    record(8,"calibration"),record(9,"test")
  ];
  records[0].fragments[1].fragmentId=records[0].fragments[0].fragmentId;
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    retrieval:{epochs:2,allowSyntheticTestData:true},
    encoder:{bpttTokens:256,allowSyntheticTestData:true}
  }),/IDs de fragmento y evidencia deben ser únicos/u);
});


test("joint retrieval training rejects fragment and evidence identifiers reused across queries",()=>{
  const duplicateFragmentRecords=[
    ...Array.from({length:8},(_,index)=>record(index,"train")),
    record(8,"calibration"),record(9,"test")
  ];
  duplicateFragmentRecords[1].fragments[0].fragmentId=duplicateFragmentRecords[0].fragments[0].fragmentId;
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),duplicateFragmentRecords,{
    retrieval:{epochs:2,allowSyntheticTestData:true},
    encoder:{bpttTokens:256,allowSyntheticTestData:true}
  }),/IDs de fragmento y evidencia deben ser únicos en todo el conjunto/u);

  const duplicateEvidenceRecords=[
    ...Array.from({length:8},(_,index)=>record(index,"train")),
    record(8,"calibration"),record(9,"test")
  ];
  duplicateEvidenceRecords[1].fragments[0].evidenceId=duplicateEvidenceRecords[0].fragments[0].evidenceId;
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),duplicateEvidenceRecords,{
    retrieval:{epochs:2,allowSyntheticTestData:true},
    encoder:{bpttTokens:256,allowSyntheticTestData:true}
  }),/IDs de fragmento y evidencia deben ser únicos en todo el conjunto/u);
});


test("joint memory rejects incomplete language, source and annotation identity before training",()=>{
  const invalidCases=[
    {mutate:rows=>{rows[0].language=" ";}},
    {mutate:rows=>{rows[0].variant="";}},
    {mutate:rows=>{rows[0].sourceId="";}},
    {mutate:rows=>{rows[0].annotation=null;}},
    {mutate:rows=>{rows[0].annotation.status="unreviewed";}}
  ];
  for(const invalidCase of invalidCases){
    const rows=[
      ...Array.from({length:8},(_,index)=>record(index,"train")),
      record(8,"calibration"),record(9,"test")
    ];
    invalidCase.mutate(rows);
    assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),rows,{
      retrieval:{epochs:2,allowSyntheticTestData:true},
      encoder:{bpttTokens:256,allowSyntheticTestData:true}
    }),/Consulta de memoria inválida o incompleta/u);
  }
});

test("joint memory rejects blank source-work identity and invalid fragment split metadata",()=>{
  const cases=[
    rows=>{rows[0].fragments[0].sourceWorkId="   ";},
    rows=>{rows[0].fragments[0].sourceSplit="validation";}
  ];
  for(const mutate of cases){
    const rows=[
      ...Array.from({length:8},(_,index)=>record(index,"train")),
      record(8,"calibration"),record(9,"test")
    ];
    mutate(rows);
    assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),rows,{
      retrieval:{epochs:2,allowSyntheticTestData:true},
      encoder:{bpttTokens:256,allowSyntheticTestData:true}
    }),/Fragmentos de memoria inválidos/u);
  }
});

test("joint memory rejects non-canonical whitespace around record and candidate identifiers",()=>{
  for(const mutate of [
    rows=>{rows[0].queryId=" "+rows[0].queryId;},
    rows=>{rows[0].fragments[0].fragmentId=" "+rows[0].fragments[0].fragmentId;},
    rows=>{rows[0].fragments[0].evidenceId=rows[0].fragments[0].evidenceId+" ";}
  ]){
    const rows=[
      ...Array.from({length:8},(_,index)=>record(index,"train")),
      record(8,"calibration"),record(9,"test")
    ];
    mutate(rows);
    assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),rows,{
      retrieval:{epochs:2,allowSyntheticTestData:true},
      encoder:{bpttTokens:256,allowSyntheticTestData:true}
    }),/Consulta de memoria inválida o incompleta|Fragmentos de memoria inválidos/u);
  }
});

test("joint memory rejects non-canonical source and annotation provenance strings",()=>{
  for(const mutate of [
    rows=>{rows[0].fragments[0].sourceWorkId=" source-work ";rows[0].fragments[0].sourceSplit="train";},
    rows=>{rows[0].annotation.status="weak-label";rows[0].annotation.ruleId=" weak-rule ";},
    rows=>{rows[0].annotation.reviewerReferences=[" reviewer-1 "];rows[0].annotation.status="human-adjudicated";}
  ]){
    const rows=[
      ...Array.from({length:8},(_,index)=>record(index,"train")),
      record(8,"calibration"),record(9,"test")
    ];
    mutate(rows);
    assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),rows,{
      allowWeakLabels:true,
      retrieval:{epochs:2,allowSyntheticTestData:true,allowWeakLabels:true},
      encoder:{bpttTokens:256,allowSyntheticTestData:true,allowWeakLabels:true}
    }),/Fragmentos de memoria inválidos|regla trazable|referencias de revisión/u);
  }
});

test("joint memory requires fragment source work and split metadata as a pair",()=>{
  for(const mutate of [
    rows=>{rows[0].fragments[0].sourceWorkId="declared-source-work";},
    rows=>{rows[0].fragments[0].sourceSplit="train";}
  ]){
    const rows=[
      ...Array.from({length:8},(_,index)=>record(index,"train")),
      record(8,"calibration"),record(9,"test")
    ];
    mutate(rows);
    assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),rows,{
      retrieval:{epochs:2,allowSyntheticTestData:true},
      encoder:{bpttTokens:256,allowSyntheticTestData:true}
    }),/Fragmentos de memoria inválidos/u);
  }
});

test("joint memory requires traceable reviewer references for human-adjudicated labels",()=>{
  const rows=[
    ...Array.from({length:8},(_,index)=>record(index,"train")),
    record(8,"calibration"),record(9,"test")
  ];
  rows[0].annotation.status="human-adjudicated";
  rows[0].annotation.reviewerReferences=[];
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),rows,{
    retrieval:{epochs:2,allowSyntheticTestData:true},
    encoder:{bpttTokens:256,allowSyntheticTestData:true}
  }),/anotación humana exige al menos una referencia de revisión/u);
});

test("joint memory rejects duplicate query identities across partitions",()=>{
  const rows=[
    ...Array.from({length:8},(_,index)=>record(index,"train")),
    record(8,"calibration"),record(9,"test")
  ];
  rows[8].queryId=rows[0].queryId;
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),rows,{
    retrieval:{epochs:2,allowSyntheticTestData:true},
    encoder:{bpttTokens:256,allowSyntheticTestData:true}
  }),/ID de consulta duplicado/u);
});

test("joint memory retriever rejects hidden states with invalid dimensions or non-finite values",()=>{
  const rows=[
    ...Array.from({length:8},(_,index)=>record(index,"train")),
    record(8,"calibration"),record(9,"test")
  ];
  const result=trainNarrativeNeuralJointMemory(baseEncoder(),rows,{
    retrieval:{epochs:2,allowSyntheticTestData:true},
    encoder:{bpttTokens:256,allowSyntheticTestData:true}
  });
  const size=result.retrieval.exportArtifact().weights.length;
  assert.throws(()=>result.retrieval.score(Array(size-1).fill(0)),/no coincide con la dimensión/u);
  assert.throws(()=>result.retrieval.score([...Array(size-1).fill(0),Number.NaN]),/no coincide con la dimensión/u);
  assert.throws(()=>result.retrieval.score([...Array(size-1).fill(0),Number.POSITIVE_INFINITY]),/no coincide con la dimensión/u);
});

test("joint memory retriever rejects blank candidate IDs and language identities",()=>{
  const rows=[
    ...Array.from({length:8},(_,index)=>record(index,"train")),
    record(8,"calibration"),record(9,"test")
  ];
  const result=trainNarrativeNeuralJointMemory(baseEncoder(),rows,{
    retrieval:{epochs:2,allowSyntheticTestData:true},
    encoder:{bpttTokens:256,allowSyntheticTestData:true}
  });
  const encoder=result.encoder;
  assert.throws(()=>result.retrieval.retrieve(encoder,"query",[
    {id:" ",text:"candidate"}
  ],"es","es-ES"),/identidad lingüística o candidatos/u);
  assert.throws(()=>result.retrieval.retrieve(encoder,"query",[
    {id:"candidate",text:"candidate"}
  ]," ","es-ES"),/identidad lingüística o candidatos/u);
});
