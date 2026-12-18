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
        sequenceIndex:1,candidate:true,evidenceId:"evidence-road-"+index,answer:false}
    ],
    query:{text:"¿Dónde guarda Mara la llave de bronce?",sequenceIndex:2}
  };
}
function unanswerableRecord(index,split){
  const item=record(index,split);
  return {...item,fragments:item.fragments.map(fragment=>({...fragment,answer:false}))};
}
test("joint retrieval training sends train-only fact/query gradients through recurrent BPTT and re-encodes",()=>{
  const records=[
    ...Array.from({length:8},(_,index)=>record(index,"train")),
    record(8,"calibration"),record(9,"test")
  ];
  const baselineEncoder=baseEncoder();
  const result=trainNarrativeNeuralJointMemory(baselineEncoder,records,{
    retrieval:{epochs:8,learningRate:0.005,seed:301214,allowSyntheticTestData:true},
    encoder:{learningRate:0.001,gradientClipNorm:5,bpttTokens:256,allowSyntheticTestData:true}
  });
  assert.equal(result.report.status,"joint-retrieval-to-encoder-bptt-completed");
  assert.equal(result.report.labelQuality,"synthetic-fixture");
  assert.equal(result.report.test.labelQuality,"synthetic-fixture");
  assert.equal(result.report.goldEvaluation,false);
  assert.equal(result.report.productionEligible,false);
  assert.equal(result.report.classificationHeads,"preserved-compatible");
  assert.equal(result.encoder.classificationHeadsCompatible,true);
  assert.ok(result.encoder.predict("memory","Mara recuerda la llave.",0).alternatives.length>0,
    "Al conservar el baseline, sus ocho cabezas deben seguir disponibles.");
  assert.equal(result.report.trainingQueries,8);
  assert.equal(result.report.calibrationQueries,1);
  assert.equal(result.report.testQueries,1);
  assert.equal(result.report.calibrationThresholdFit,true);
  assert.equal(result.report.calibrationMetricsAreInSample,true);
  assert.equal(result.report.minimumAnswerableRecall,0.5);
  assert.equal(result.report.thresholdPolicy,"calibration-only-query-level-logistic-head-max-balanced-accuracy-with-minimum-answerable-recall-0.5");
  assert.ok(result.report.calibration.answerableRecall>=0.5,
    "La calibración no debe elevar la abstención a costa de perder más de la mitad de las consultas respondibles.");
  assert.equal(result.report.calibration.queries,1);
  assert.equal(result.report.selectionEligible,false,
    "Una calibración con una sola clase de consulta no permite comparar candidato y baseline.");
  assert.equal(result.report.candidateAcceptedByCalibration,false,
    "El candidato no debe aceptarse cuando la calibración no contiene consultas respondibles y no respondibles.");
  assert.equal(result.report.selectionDecisionReason,
    "baseline-retained-calibration-lacks-answerable-or-unanswerable-query-class");
  assert.equal(result.report.selectedModelSource,"baseline-sequence-memory-classifier");
  assert.equal(result.encoder.encoderModelVersion,baselineEncoder.encoderModelVersion,
    "La selección sin evidencia suficiente debe conservar el codificador baseline.");
  assert.ok(Number.isFinite(result.report.calibration.balancedAccuracy));
  assert.ok(Number.isFinite(result.report.baselineCalibration.balancedAccuracy));
  assert.equal(result.report.encoderUpdate.sequences,8);
  assert.ok(result.report.encoderUpdate.supervisedStates>=16);
  assert.equal(result.report.encoderUpdate.bpttTokens,256);
  assert.ok(result.report.encoderUpdate.lexicalEmbeddingUpdatedBuckets>0,
    "La adaptación neuronal de recuperación debe actualizar embeddings léxicos.");
  assert.notEqual(result.report.initialEncoderModelVersion,result.report.updatedEncoderModelVersion);
  assert.equal(result.retrieval.exportArtifact().encoderModelVersion,result.encoder.encoderModelVersion);
  const retrieved=result.retrieval.retrieve(result.encoder,"¿Dónde guarda Mara la llave de bronce?",[
    {id:"key",text:"Mara guarda la llave de bronce en el cajón cerrado."},
    {id:"road",text:"Luis camina por el sendero junto al río."}
  ],"es","es-ES");
  assert.equal(retrieved.ranked.length,2);
  assert.ok(Number.isFinite(retrieved.answerabilityProbability)&&retrieved.answerabilityProbability>=0&&retrieved.answerabilityProbability<=1);
  assert.ok(retrieved.ranked.every(item=>Number.isFinite(item.score)&&item.score>=0&&item.score<=1));
  assert.equal(retrieved.ranked[0].id,"key");
  assert.equal(retrieved.abstained,!retrieved.answerable);
  const loaded=loadNarrativeNeuralJointMemory(result.encoder.exportArtifact(),result.retrieval.exportArtifact());
  assert.equal(loaded.encoder.encoderModelVersion,result.encoder.encoderModelVersion);
  assert.equal(loaded.encoder.classificationHeadsCompatible,true,
    "El artefacto restaurado debe conservar las cabezas porque la calibración rechazó el candidato y seleccionó el baseline.");
  assert.ok(loaded.encoder.predict("memory","Mara recuerda la llave.",0).alternatives.length>0,
    "Las ocho cabezas del baseline seleccionado deben seguir operativas después de restaurar el recuperador.");
  assert.equal(loaded.retrieval.exportArtifact().pairScorer,"sequence-memory-classifier");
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
  assert.equal(result.report.test.queries,1);
  assert.ok(Number.isFinite(result.report.test.negativeLogLikelihood));
  assert.ok(Number.isFinite(result.report.baselineNoAnswerThreshold));
  assert.ok(Number.isFinite(result.report.finalNoAnswerThreshold));
  assert.equal(result.report.testEvaluationProtocol.status,"selected-memory-model-only-single-pass");
  assert.equal(result.report.testEvaluationProtocol.split,"test");
  assert.equal(result.report.testEvaluationProtocol.candidateSelectionSplit,"calibration");
  assert.equal(result.report.testEvaluationProtocol.baselineAndCandidateTestMetricsComputed,false);
  assert.equal(result.report.testEvaluationProtocol.testUsedForSelection,false);
  assert.equal("baselineTest" in result.report,false);
  assert.equal("candidateTest" in result.report,false);
  assert.equal("pairedTestDelta" in result.report,false);
});

test("learns and persists a separate train-only query-level answerability head",()=>{
  const records=[
    ...Array.from({length:4},(_,index)=>record(index,"train")),
    ...Array.from({length:4},(_,index)=>unanswerableRecord(index+4,"train")),
    record(20,"calibration"),unanswerableRecord(21,"calibration"),
    record(22,"test"),unanswerableRecord(23,"test")
  ];
  const result=trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    retrieval:{epochs:2,learningRate:0.005,seed:301220,allowSyntheticTestData:true},
    encoder:{learningRate:0.001,gradientClipNorm:5,bpttTokens:256,allowSyntheticTestData:true}
  });
  assert.equal(result.report.candidateRankingNonRegression,
    result.report.candidateCalibration.answerableTop1Accuracy>=result.report.baselineCalibration.answerableTop1Accuracy&&
    result.report.candidateCalibration.meanReciprocalRank>=result.report.baselineCalibration.meanReciprocalRank,
    "La protección de selección debe comparar top-1 y MRR sobre las mismas consultas de calibración.");
  assert.equal(result.report.candidateBalancedAccuracyImprovement,
    result.report.candidateCalibration.balancedAccuracy>=result.report.baselineCalibration.balancedAccuracy+0.005);
  assert.equal(result.report.candidateAcceptedByCalibration,
    result.report.selectionEligible&&result.report.candidateBalancedAccuracyImprovement&&result.report.candidateRankingNonRegression,
    "El candidato solo puede sustituir al baseline si mejora abstención sin degradar el ranking de evidencia.");
  const artifact=result.retrieval.exportArtifact();
  assert.equal(artifact.queryAnswerability.featureVersion,"neural-and-lexical-evidence-v3");
  assert.equal(artifact.queryAnswerability.means.length,10);
  assert.equal(artifact.queryAnswerability.scales.length,10);
  assert.equal(artifact.queryAnswerability.weights.length,10);
  assert.equal(artifact.queryAnswerability.training.examples,8);
  assert.equal(artifact.queryAnswerability.training.supervision,"train-only");
  assert.ok(Number.isFinite(artifact.queryAnswerability.training.loss));
  const loaded=loadNarrativeNeuralJointMemory(result.encoder.exportArtifact(),artifact);
  assert.throws(()=>loaded.retrieval.scoreQuery([0.8,0.4,0.2]),/requiere consulta y texto/u,
    "La cabeza v3 no debe degradar silenciosamente a características solo neuronales.");
  const prediction=loaded.retrieval.retrieve(loaded.encoder,"¿Dónde guarda Mara la llave?",[
    {id:"evidence",text:"Mara guarda la llave de bronce en el cajón cerrado."},
    {id:"distractor",text:"Luis camina por el sendero junto al río."}
  ],"es","es-ES");
  assert.ok(Number.isFinite(prediction.answerabilityProbability));
  assert.ok(prediction.answerabilityProbability>=0&&prediction.answerabilityProbability<=1);
  assert.equal(prediction.answerable,prediction.answerabilityProbability>=artifact.noAnswerThreshold);
  assert.equal(result.report.runtimeArtifactCompatibility,true);
  assert.equal(result.report.selectedEncoderModelVersion,result.encoder.encoderModelVersion);
  assert.equal(artifact.encoderModelVersion,result.encoder.encoderModelVersion);
  if(artifact.pairScorer==="sequence-memory-classifier"){
    assert.equal(result.encoder.classificationHeadsCompatible,true);
    const state=result.encoder.advanceMemory("Mara guarda la llave de bronce en el cajón cerrado. [QUERY] ¿Dónde guarda Mara la llave?", "es","es-ES");
    const expected=result.encoder.predictFromMemoryState("memory",state,0).alternatives
      .find(item=>item.label==="signal-present")?.probability;
    assert.ok(Number.isFinite(expected));
    assert.ok(Math.abs(result.retrieval.score(state.hiddenState)-expected)<1e-10,
      "El modo clasificador debe reproducir exactamente la posterior corregida por pesos de clase.");
  }else{
    assert.equal(artifact.pairScorer,"joint-retrieval-bptt");
    assert.equal(result.encoder.classificationHeadsCompatible,false);
  }
});

test("memory pair BPTT learns and persists lexical residual embeddings with global clipping",()=>{
  const model=baseEncoder();
  const before=model.exportArtifact().lexicalEmbeddingBuckets;
  const result=model.trainMemoryPairAdapter([
    {text:"Mara conserva la llave de bronce en el cajón cerrado. [QUERY] ¿Dónde está la llave?",language:"es",variant:"es-ES",answer:true},
    {text:"Luis camina por el sendero junto al río. [QUERY] ¿Dónde está la llave?",language:"es",variant:"es-ES",answer:false}
  ],{epochs:3,encoderLearningRate:0.01,retrievalLearningRate:0.01,bpttTokens:64,seed:301217});
  const after=result.engine.exportArtifact().lexicalEmbeddingBuckets;
  assert.ok(result.report.lexicalEmbeddingUpdatedBuckets>0);
  assert.ok(after.some((row,i)=>row.some((value,j)=>value!==(before?.[i]?.[j]??0))),
    "El BPTT de recuperación debe modificar residuos léxicos del codificador.");
  const restored=NarrativeNeuralSequenceEngine.fromArtifact(JSON.parse(JSON.stringify(result.engine.exportArtifact())));
  assert.equal(restored.memoryModelVersion,result.engine.memoryModelVersion);
  assert.equal(restored.classificationHeadsCompatible,false);
});

test("memory pair BPTT preserves query tokens when long evidence spans exceed the token budget",()=>{
  const model=baseEncoder();
  const query="consultaexclusiva ".repeat(12);
  const evidence="Mara conserva una llave antigua junto al río y recuerda la historia. ".repeat(90);
  const result=model.trainMemoryPairAdapter([
    {text:evidence+" [QUERY] "+query,language:"es",variant:"es-ES",answer:true},
    {text:"Luis camina por el sendero junto al río. [QUERY] "+query,language:"es",variant:"es-ES",answer:false}
  ],{epochs:2,bpttTokens:64,seed:301216});
  assert.ok(result.report.truncatedSequences>0);
  assert.ok(result.report.queryTokensAvailable>0);
  assert.equal(result.report.queryTokenCoverage,1,
    "La consulta corta debe conservarse completa aunque el fragmento de evidencia sea largo.");
  assert.equal(result.report.queryTokensRetained,result.report.queryTokensAvailable);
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
    {id:"z-candidate",text:"Luis camina junto al río."},
    {id:"a-candidate",text:"El barco cruza el océano."}
  ],"es","es-ES");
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
  assert.equal(result.report.classificationHeads,"preserved-compatible");
  assert.equal(result.encoder.classificationHeadsCompatible,true);
  assert.notEqual(result.report.initialEncoderModelVersion,result.report.updatedEncoderModelVersion);
  assert.equal(result.report.testEvaluationProtocol.status,"selected-memory-model-only-single-pass");
  assert.equal("pairedTestDelta" in result.report,false);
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
  if(retrievalArtifact.queryAnswerability){
    assert.equal(retrievalArtifact.queryAnswerability.featureVersion,"neural-and-lexical-evidence-v3");
     assert.equal(retrievalArtifact.queryAnswerability.weights.length,10);
    assert.equal(retrievalArtifact.queryAnswerability.training.supervision,"train-only");
    assert.equal(retrievalArtifact.queryAnswerability.training.examples,8);
    assert.ok(retrievalArtifact.queryAnswerability.training.loss>=0);
    assert.ok(retrievalArtifact.queryAnswerability.weights.every(Number.isFinite));
  }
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


test("continues the jointly adapted memory encoder and retrieval head from a compatible checkpoint",()=>{
  const baseline=baseEncoder();
  const priorAdaptation=baseline.trainMemoryPairAdapter([
    {text:"Mara conserva la llave de bronce en el cajón. [QUERY] ¿Dónde está la llave?",language:"es",variant:"es-ES",answer:true},
    {text:"Luis camina por el sendero junto al río. [QUERY] ¿Dónde está la llave?",language:"es",variant:"es-ES",answer:false}
  ],{epochs:2,encoderLearningRate:0.001,retrievalLearningRate:0.005,bpttTokens:64,seed:301222});
  const priorEncoder=priorAdaptation.engine.exportArtifact();
  const priorRetriever={format:"comprension30-joint-narrative-memory",encoderModelVersion:priorAdaptation.engine.encoderModelVersion,
    weights:priorAdaptation.retrievalHead.weights,bias:priorAdaptation.retrievalHead.bias,noAnswerThreshold:0.5,
    pairScorer:"joint-retrieval-bptt",training:{labelQuality:"synthetic-fixture",queries:2,supervision:"train-only"}};
  const records=[...Array.from({length:4},(_,i)=>record(i,"train")),
    ...Array.from({length:4},(_,i)=>unanswerableRecord(i+4,"train")),
    record(20,"calibration"),unanswerableRecord(21,"calibration"),record(22,"test"),unanswerableRecord(23,"test")];
  const continued=trainNarrativeNeuralJointMemory(baseline,records,{initialEncoderArtifact:priorEncoder,initialRetrievalArtifact:priorRetriever,
    retrieval:{epochs:2,learningRate:0.005,seed:301223,allowSyntheticTestData:true},
    encoder:{learningRate:0.001,gradientClipNorm:5,bpttTokens:64,allowSyntheticTestData:true}});
  assert.equal(continued.report.warmStartedFromCheckpoint,true);
  assert.equal(continued.report.initialRetrievalHeadUsed,true);
  assert.equal(continued.report.initialEncoderModelVersion,priorAdaptation.engine.encoderModelVersion);
  assert.notEqual(continued.report.updatedEncoderModelVersion,priorAdaptation.engine.encoderModelVersion);
  assert.equal(continued.retrieval.exportArtifact().encoderModelVersion,continued.encoder.encoderModelVersion);
  assert.ok(Number.isFinite(continued.report.finalRetrievalTrainingLoss));
});


test("retains the previous jointly trained memory retriever when a warm-start candidate is rejected",()=>{
  const originalEncoder=baseEncoder();
  const originalAdaptation=originalEncoder.trainMemoryPairAdapter([
    {text:"Mara guarda la llave de bronce en el cajón cerrado. [QUERY] ¿Dónde guarda Mara la llave?",language:"es",variant:"es-ES",answer:true},
    {text:"Luis camina por el sendero junto al río. [QUERY] ¿Dónde guarda Mara la llave?",language:"es",variant:"es-ES",answer:false}
  ],{epochs:2,encoderLearningRate:0.01,retrievalLearningRate:0.01,bpttTokens:64,seed:301229});
  const previousEncoderArtifact=originalAdaptation.engine.exportArtifact();
  const previousRetrievalArtifact={
    format:"comprension30-joint-narrative-memory",
    encoderModelVersion:originalAdaptation.engine.encoderModelVersion,
    weights:[...originalAdaptation.retrievalHead.weights],
    bias:originalAdaptation.retrievalHead.bias,
    noAnswerThreshold:0.5,
    pairScorer:"joint-retrieval-bptt",
    queryAnswerability:{
      featureVersion:"max-second-margin-mean-v1",
      means:[0.31,0.22,0.09,0.18],
      scales:[0.12,0.11,0.08,0.1],
      weights:[0.4,-0.2,0.7,0.1],
      bias:-0.15,
      training:{examples:8,epochs:3,learningRate:0.01,l2:0.001,loss:0.42,supervision:"train-only"}
    },
    training:{labelQuality:"synthetic-fixture",queries:2,supervision:"train-only"}
  };
  const records=[
    ...Array.from({length:8},(_,index)=>record(index,"train")),
    record(20,"calibration"),
    record(21,"test")
  ];
  const result=trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    initialEncoderArtifact:previousEncoderArtifact,
    initialRetrievalArtifact:previousRetrievalArtifact,
    retrieval:{epochs:2,learningRate:0.005,seed:301230,allowSyntheticTestData:true},
    encoder:{learningRate:0.001,gradientClipNorm:5,bpttTokens:256,allowSyntheticTestData:true}
  });
  assert.equal(result.report.candidateAcceptedByCalibration,false,
    "La calibración de una sola clase debe rechazar la nueva adaptación.");
  assert.equal(result.report.selectedModelSource,"previous-joint-memory-checkpoint");
  assert.equal(result.encoder.encoderModelVersion,originalAdaptation.engine.encoderModelVersion);
  assert.equal(result.retrieval.exportArtifact().pairScorer,"joint-retrieval-bptt");
  assert.deepEqual(result.retrieval.exportArtifact().weights,previousRetrievalArtifact.weights);
  assert.equal(result.retrieval.exportArtifact().bias,previousRetrievalArtifact.bias);
  assert.equal(result.retrieval.exportArtifact().encoderModelVersion,previousRetrievalArtifact.encoderModelVersion);
  assert.deepEqual(result.retrieval.exportArtifact().queryAnswerability,previousRetrievalArtifact.queryAnswerability,
    "El rollback debe conservar también la cabeza de abstención aprendida en el checkpoint.");
  assert.equal(result.report.baselineQueryAnswerabilitySource,"previous-joint-memory-checkpoint");
  assert.equal(result.report.previousQueryAnswerabilityPreserved,true);
  assert.equal(result.report.testEvaluationProtocol.selectedModelSource,"previous-joint-memory-checkpoint");
});


test("validates and defensively freezes persisted query-answerability parameters",()=>{
  const queryAnswerability={
    featureVersion:"max-second-margin-mean-v1",
    means:[0.31,0.22,0.09,0.18],
    scales:[0.12,0.11,0.08,0.1],
    weights:[0.4,-0.2,0.7,0.1],
    bias:-0.15,
    training:{examples:8,epochs:3,learningRate:0.01,l2:0.001,loss:0.42,supervision:"train-only"}
  };
  const artifact={
    format:"comprension30-joint-narrative-memory",
    encoderModelVersion:"memory-fixture-v1",
    weights:[0.2,-0.1,0.3],
    bias:0.05,
    noAnswerThreshold:0.5,
    pairScorer:"joint-retrieval-bptt",
    queryAnswerability,
    training:{labelQuality:"synthetic-fixture",queries:8,supervision:"train-only"}
  };
  const retriever=new NarrativeNeuralJointMemoryRetriever(artifact);
  queryAnswerability.means[0]=999;
  queryAnswerability.scales[0]=0;
  queryAnswerability.weights[0]=999;
  queryAnswerability.training.examples=0;
  const saved=retriever.exportArtifact();
  assert.equal(saved.queryAnswerability.means[0],0.31);
  assert.equal(saved.queryAnswerability.scales[0],0.12);
  assert.equal(saved.queryAnswerability.weights[0],0.4);
  assert.equal(saved.queryAnswerability.training.examples,8);
  assert.ok(Object.isFrozen(saved.queryAnswerability));
  assert.ok(Object.isFrozen(saved.queryAnswerability.means));
  assert.ok(Object.isFrozen(saved.queryAnswerability.scales));
  assert.ok(Object.isFrozen(saved.queryAnswerability.weights));
  assert.throws(()=>new NarrativeNeuralJointMemoryRetriever({
    ...artifact,queryAnswerability:{...saved.queryAnswerability,scales:[0,0.11,0.08,0.1]}
  }),/Artefacto de recuperación neuronal inválido/u);
  assert.throws(()=>new NarrativeNeuralJointMemoryRetriever({
    ...artifact,queryAnswerability:{...saved.queryAnswerability,weights:[0.4,Number.NaN,0.7,0.1]}
  }),/Artefacto de recuperación neuronal inválido/u);
  assert.throws(()=>new NarrativeNeuralJointMemoryRetriever({
    ...artifact,queryAnswerability:{...saved.queryAnswerability,featureVersion:"unknown-features"}
  }),/Artefacto de recuperación neuronal inválido/u);
  assert.throws(()=>new NarrativeNeuralJointMemoryRetriever({
    ...artifact,queryAnswerability:{...saved.queryAnswerability,training:{...saved.queryAnswerability.training,supervision:"test-and-train"}}
  }),/Artefacto de recuperación neuronal inválido/u);
});

test("validates v2 query-answerability dimensions without breaking v1 artifacts",()=>{
  const base={
    format:"comprension30-joint-narrative-memory",
    encoderModelVersion:"query-head-v2-fixture",
    weights:[0.2,-0.1,0.3],
    bias:0.05,
    noAnswerThreshold:0.5,
    pairScorer:"joint-retrieval-bptt",
    training:{labelQuality:"synthetic-fixture",queries:8,supervision:"train-only"}
  };
  const training={examples:8,epochs:3,learningRate:0.01,l2:0.001,loss:0.42,supervision:"train-only"};
  const v2={
    featureVersion:"max-second-margin-mean-dispersion-count-v2",
    means:[0.31,0.22,0.09,0.18,0.04,1.1],
    scales:[0.12,0.11,0.08,0.1,0.03,0.2],
    weights:[0.4,-0.2,0.7,0.1,-0.3,0.2],
    bias:-0.15,
    training
  };
  const loaded=new NarrativeNeuralJointMemoryRetriever({...base,queryAnswerability:v2});
  assert.equal(loaded.exportArtifact().queryAnswerability.weights.length,6);
  assert.ok(loaded.scoreQuery([0.8,0.4,0.2])>=0&&loaded.scoreQuery([0.8,0.4,0.2])<=1);
  for(const field of ["means","scales","weights"]){
    const invalid={...v2,[field]:v2[field].slice(0,4)};
    assert.throws(()=>new NarrativeNeuralJointMemoryRetriever({...base,queryAnswerability:invalid}),
      /Artefacto de recuperación neuronal inválido/u);
  }
  const legacy={
    featureVersion:"max-second-margin-mean-v1",
    means:[0.31,0.22,0.09,0.18],
    scales:[0.12,0.11,0.08,0.1],
    weights:[0.4,-0.2,0.7,0.1],
    bias:-0.15,
    training
  };
  const legacyLoaded=new NarrativeNeuralJointMemoryRetriever({...base,queryAnswerability:legacy});
  assert.equal(legacyLoaded.exportArtifact().queryAnswerability.featureVersion,"max-second-margin-mean-v1");
  assert.equal(legacyLoaded.exportArtifact().queryAnswerability.weights.length,4);
  assert.ok(legacyLoaded.scoreQuery([0.8,0.4,0.2])>=0&&legacyLoaded.scoreQuery([0.8,0.4,0.2])<=1);
});

test("class-balances query abstention using training labels only",()=>{
  const records=[
    ...Array.from({length:2},(_,index)=>record(index,"train")),
    ...Array.from({length:6},(_,index)=>unanswerableRecord(index+20,"train")),
    record(40,"calibration"),unanswerableRecord(41,"calibration"),
    ...Array.from({length:6},(_,index)=>record(index+50,"test")),
    unanswerableRecord(60,"test")
  ];
  const result=trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    retrieval:{epochs:2,learningRate:0.005,seed:301221,allowSyntheticTestData:true},
    encoder:{learningRate:0.001,gradientClipNorm:5,bpttTokens:256,allowSyntheticTestData:true}
  });
  const head=result.retrieval.exportArtifact().queryAnswerability;
  assert.equal(head.training.examples,8);
  assert.equal(head.training.positiveClassWeight,2);
  assert.ok(Math.abs(head.training.negativeClassWeight-(2/3))<1e-12);
  assert.equal(head.training.supervision,"train-only");
});

test("v3 abstention head uses deterministic lexical evidence at inference",()=>{
  const head={
    featureVersion:"neural-and-lexical-evidence-v3",
    means:new Array(10).fill(0),
    scales:new Array(10).fill(1),
    weights:[0,0,0,0,0,0,4,0,0,0],
    bias:0,
    training:{examples:8,epochs:10,learningRate:0.08,l2:0.02,loss:0.4,supervision:"train-only"}
  };
  const retriever=new NarrativeNeuralJointMemoryRetriever({
    format:"comprension30-joint-narrative-memory",
    encoderModelVersion:"lexical-v3-fixture",
    weights:[0.2,-0.1,0.3],
    bias:0.05,
    noAnswerThreshold:0.5,
    queryAnswerability:head,
    training:{labelQuality:"synthetic-fixture",queries:8,supervision:"train-only"}
  });
  const query="Mara recuerda la llave de bronce";
  const supported=retriever.scoreQuery([0.4,0.3],query,[
    "Mara guarda la llave de bronce en el cajón.",
    "Luis camina junto al río."
  ]);
  const reordered=retriever.scoreQuery([0.4,0.3],query,[
    "Luis camina junto al río.",
    "Mara guarda la llave de bronce en el cajón."
  ]);
  const unsupported=retriever.scoreQuery([0.4,0.3],query,[
    "Luis camina junto al río.",
    "El tren cruza el puente."
  ]);
  assert.ok(supported>unsupported,"La cobertura léxica debe aportar evidencia explícita a la cabeza v3.");
  assert.equal(supported,reordered,"El resumen de cobertura debe ser invariante al orden de candidatos.");
});
