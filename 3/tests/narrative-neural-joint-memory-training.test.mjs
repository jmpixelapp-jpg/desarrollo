import test from "node:test";
import assert from "node:assert/strict";
import {
  NarrativeNeuralSequenceEngine,
  NARRATIVE_NEURAL_SEQUENCE_TASKS
} from "../dist/narrative-neural-stateful-sequence-engine.js";
import { trainNarrativeNeuralJointMemory, loadNarrativeNeuralJointMemory, NarrativeNeuralJointMemoryRetriever, selectNarrativeNeuralMemoryThreshold, summarizeNarrativeNeuralMemoryThresholdFrontier } from "../dist/narrative-neural-stateful-sequence-engine.js";
import { summarizeMemoryBudgetLanguageCoverage } from "../scripts/narrative-neural-memory-budget-sample.mjs";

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

function baseEncoderWithEnglish(){
  const examples=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap((task,taskIndex)=>
    ["es","en"].flatMap(language=>["signal-absent","signal-present"].map((label,labelIndex)=>{
      const sequenceIndex=taskIndex*4+(language==="en"?2:0)+labelIndex;
      const workId="joint-memory-multilocale-"+language+"-"+task;
      return {
        id:"joint-memory-multilocale-"+language+"-"+task+"-"+label,task,
        text:language==="es"
          ?"Mara conserva la llave y recuerda la promesa del relato "+sequenceIndex+"."
          :"Mara keeps the key and remembers the promise in the story "+sequenceIndex+".",
        label,language,variant:language==="es"?"es-ES":"en-US",
        annotation:{status:"synthetic-fixture",reviewerReferences:[]},
        provenance:{origin:"synthetic-test",sourceId:"joint-memory-multilocale-fixture",
          workId,release:"1.0.0",licenseId:"project-fixture",
          rightsVerified:false,purpose:"training",split:"train"},
        continuity:{continuityId:workId,sequenceIndex,sequenceOffset:sequenceIndex*96}
      };
    })));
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

function noAnswerRecord(index,split){
  const item=record(index,split);
  item.fragments[0].text="El barco cruza el océano mientras Luis recorre la costa.";
  item.fragments[0].answer=false;
  item.query.text="¿Quién construyó la torre del faro?";
  return item;
}

test("memory adaptation on a cloned encoder preserves the primary eight-head model",()=>{
  const primary=baseEncoder();
  const originalVersion=primary.encoderModelVersion;
  const memoryEncoder=NarrativeNeuralSequenceEngine.fromArtifact(primary.exportArtifact());
  const records=[
    ...Array.from({length:8},(_,index)=>record(index,"train")),
    record(8,"calibration"),record(9,"test")
  ];
  const result=trainNarrativeNeuralJointMemory(memoryEncoder,records,{
    retrieval:{epochs:1,learningRate:0.005,seed:301214,allowSyntheticTestData:true},
    encoder:{learningRate:0.001,gradientClipNorm:5,bpttTokens:256,allowSyntheticTestData:true}
  });
  assert.equal(result.encoder.encoderModelVersion===originalVersion,
    ["baseline","legacy-baseline"].includes(result.report.selectedEncoderStrategy),
    "El encoder intacto solo se conserva cuando gana la comparación de calibración.");
  assert.equal(primary.encoderModelVersion,originalVersion,
    "La adaptación de memoria no debe modificar el modelo principal.");
  assert.equal(primary.classificationHeadsCompatible,true,
    "Las ocho cabezas principales deben permanecer utilizables.");
});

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
  if(result.report.selectedEncoderStrategy==="adapted"){
    assert.equal(result.report.classificationHeads,"invalidated-requires-retraining");
    assert.equal(result.encoder.exportArtifact().headCompatibility,"requires-retraining");
    assert.equal(result.encoder.classificationHeadsCompatible,false);
    assert.throws(()=>result.encoder.predict("memory","Mara recuerda la llave.",0),
      /Las cabezas de clasificación quedaron invalidadas/u);
  }else{
    assert.equal(result.report.classificationHeads,"preserved-baseline");
    assert.equal(result.encoder.exportArtifact().headCompatibility,undefined);
    assert.equal(result.encoder.classificationHeadsCompatible,true);
    assert.doesNotThrow(()=>result.encoder.predict("memory","Mara recuerda la llave.",0));
  }
  assert.equal(result.report.trainingQueries,8);
  assert.equal(result.report.querywiseRanking.objective,"querywise-listwise-ranking-plus-abstention-bce-v1");
  assert.equal(result.report.querywiseRanking.trainingSplit,"train-only");
  assert.equal(result.report.querywiseRanking.queries,8);
  assert.equal(result.report.querywiseRanking.answerableQueries,8);
  assert.equal(result.report.querywiseRanking.unanswerableQueries,0);
  assert.ok(Number.isFinite(result.report.querywiseRanking.initialTrainingLoss));
  assert.ok(Number.isFinite(result.report.querywiseRanking.finalTrainingLoss));
  assert.ok(Number.isSafeInteger(result.report.querywiseRanking.estimatedMultiplyAccumulateOperations));
  assert.ok(result.report.encoderUpdate.rankingHeadEstimatedMultiplyAccumulateOperations>0);
  assert.equal(result.report.memoryPairRepresentation,"evidence-mean-query-interaction-v2");
  assert.equal(result.report.encoderUpdate.memoryPairRepresentation,"evidence-mean-query-interaction-v2");
  assert.equal(result.report.encoderUpdate.retrievalHeadInitialization,
    "transferred-memory-logit-difference-v1",
    "La adaptación query-wise debe conservar la señal útil de la cabeza de memoria preentrenada.");
  assert.equal(result.retrieval.exportArtifact().pairRepresentation,
    result.report.selectedEncoderStrategy==="legacy-baseline"
      ?"legacy-sequence-classifier-v1":"evidence-mean-query-interaction-v2");
  assert.equal(result.retrieval.exportArtifact().pairTokenWindow,256);
  assert.equal(result.retrieval.exportArtifact().training.encoderStrategy,result.report.selectedEncoderStrategy);
  if(result.report.selectedEncoderStrategy==="legacy-baseline"){
    assert.throws(()=>result.retrieval.score([0,0,0,0,0,0,0,0]),
      /baseline de clasificador secuencial puntúa pares completos/u);
  }
  const pooledFeatures=result.encoder.encodeMemoryPair(
    "Mara guarda la llave de bronce en el cajón cerrado. [QUERY] ¿Dónde guarda Mara la llave de bronce?",
    "es","es-ES",256);
  assert.equal(pooledFeatures.length,result.retrieval.exportArtifact().weights.length);
  assert.ok(pooledFeatures.every(Number.isFinite));
  assert.ok(pooledFeatures.every(value=>value>=-1&&value<=1),
    "query-conditioned interaction pooling must preserve bounded recurrent features");
  const alternateQueryFeatures=result.encoder.encodeMemoryPair(
    "Mara guarda la llave de bronce en el cajón cerrado. [QUERY] ¿Quién guarda la llave de bronce?",
    "es","es-ES",256);
  assert.ok(pooledFeatures.some((value,index)=>Math.abs(value-alternateQueryFeatures[index])>1e-9),
    "the same evidence must receive a query-conditioned representation when its question changes");
  assert.notDeepEqual(pooledFeatures,result.encoder.advanceMemory(
    "Mara guarda la llave de bronce en el cajón cerrado. [QUERY] ¿Dónde guarda Mara la llave de bronce?",
    "es","es-ES").hiddenState);
    assert.equal(result.report.encoderUpdate.querywiseBptt.objective,"querywise-listwise-ranking-bptt-v1");
  assert.equal(result.report.encoderUpdate.querywiseBptt.queries,8);
  assert.equal(result.report.encoderUpdate.querywiseBptt.answerableQueries,8);
  assert.equal(result.report.encoderUpdate.querywiseBptt.unanswerableQueries,0);
  assert.ok(result.report.encoderUpdate.queryTokensAvailable>=result.report.encoderUpdate.queryTokensRetained);
  assert.ok(result.report.encoderUpdate.queryTokenCoverage>0);
  assert.ok(result.report.encoderUpdate.evidenceTokensAvailable>=result.report.encoderUpdate.evidenceTokensRetained);
  assert.ok(result.report.encoderUpdate.evidenceTokenCoverage>0);
  assert.equal(result.report.encoderUpdate.estimatedMultiplyAccumulateOperations,
    result.report.encoderUpdate.bpttEstimatedMultiplyAccumulateOperations+
    result.report.encoderUpdate.rankingHeadEstimatedMultiplyAccumulateOperations);
  assert.equal(result.report.calibrationQueries,1);
  assert.equal(result.report.testQueries,1);
  assert.equal(result.report.calibrationThresholdFit,true);
  assert.equal(result.report.calibrationThresholdObjective,"maximum-no-answer-recall-subject-to-minimum-answerable-recall-v1");
  assert.equal(result.report.thresholdCalibration.objective,"maximum-no-answer-recall-subject-to-minimum-answerable-recall-v1");
  assert.equal(result.report.calibrationMetricsAreInSample,true);
  assert.equal(result.report.calibration.queries,1);
  assert.ok(Number.isFinite(result.report.calibration.balancedAccuracy));
  assert.ok(Number.isFinite(result.report.baselineCalibration.balancedAccuracy));
  assert.equal(result.report.encoderUpdate.sequences,8);
  assert.ok(result.report.encoderUpdate.supervisedStates>=16);
  assert.equal(result.report.encoderUpdate.bpttTokens,256);
  assert.ok(Number.isSafeInteger(result.report.encoderUpdate.estimatedMultiplyAccumulateOperations));
  assert.ok(result.report.encoderUpdate.estimatedMultiplyAccumulateOperations>0);
  assert.ok(Number.isFinite(result.report.encoderUpdate.meanGradientNorm));
  assert.ok(result.report.encoderUpdate.meanGradientNorm>0);
  assert.ok(Number.isFinite(result.report.encoderUpdate.maximumGradientNorm));
  assert.ok(result.report.encoderUpdate.maximumGradientNorm>0);
  assert.ok(Number.isFinite(result.report.initialRetrievalTrainingLoss));
  assert.ok(Number.isFinite(result.report.finalRetrievalTrainingLoss));
  assert.ok(result.report.finalRetrievalTrainingLoss<result.report.initialRetrievalTrainingLoss,
    "El fixture sintético debe demostrar una reducción efectiva de la pérdida de recuperación.");
  assert.equal(result.report.updatedEncoderModelVersion,result.encoder.encoderModelVersion);
  assert.equal(result.report.initialEncoderModelVersion===result.report.updatedEncoderModelVersion,
    ["baseline","legacy-baseline"].includes(result.report.selectedEncoderStrategy));
  assert.equal(result.retrieval.exportArtifact().encoderModelVersion,result.encoder.encoderModelVersion);
  const retrieved=result.retrieval.retrieve(result.encoder,"¿Dónde guarda Mara la llave de bronce?",[
    {id:"key",text:"Mara guarda la llave de bronce en el cajón cerrado."},
    {id:"road",text:"Luis camina por el sendero junto al río."}
  ],"es","es-ES");
  assert.equal(retrieved.ranked.length,2);
  assert.ok(retrieved.ranked.every(item=>Number.isFinite(item.score)&&item.score>=0&&item.score<=1));
  assert.equal(retrieved.ranked[0].id,"key");
  assert.equal(retrieved.abstained,!retrieved.answerable);
  const serializedEncoderArtifact=JSON.parse(JSON.stringify(result.encoder.exportArtifact()));
  const serializedRetrievalArtifact=JSON.parse(JSON.stringify(result.retrieval.exportArtifact()));
  const loaded=loadNarrativeNeuralJointMemory(serializedEncoderArtifact,serializedRetrievalArtifact);
  assert.equal(loaded.encoder.encoderModelVersion,result.encoder.encoderModelVersion);
  assert.equal(loaded.encoder.classificationHeadsCompatible,result.encoder.classificationHeadsCompatible);
  assert.equal(loaded.retrieval.exportArtifact().encoderModelVersion,result.encoder.encoderModelVersion);
  const loadedPrediction=loaded.retrieval.retrieve(loaded.encoder,"¿Dónde guarda Mara la llave de bronce?",[
    {id:"key",text:"Mara guarda la llave de bronce en el cajón cerrado."},
    {id:"road",text:"Luis camina por el sendero junto al río."}
  ],"es","es-ES");
  assert.equal(loadedPrediction.ranked[0].id,"key");
  assert.deepEqual(loadedPrediction.ranked.map(item=>({id:item.id,score:item.score})),
    retrieved.ranked.map(item=>({id:item.id,score:item.score})),
    "La recarga debe preservar exactamente el ranking y las puntuaciones del runtime exportado.");
  assert.equal(loadedPrediction.answerable,retrieved.answerable);
  assert.equal(loadedPrediction.abstained,retrieved.abstained);
  assert.equal(loadedPrediction.selectedId,retrieved.selectedId);
  assert.equal(loadedPrediction.noAnswerThreshold,retrieved.noAnswerThreshold);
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

test("query-wise memory ranking trains explicit no-answer groups and selects loss balance on calibration only",()=>{
  const records=[
    ...Array.from({length:2},(_,index)=>record(index,"train")),
    ...Array.from({length:6},(_,index)=>noAnswerRecord(index+2,"train")),
    record(8,"calibration"),noAnswerRecord(9,"calibration"),
    record(10,"test"),noAnswerRecord(11,"test")
  ];
  const result=trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    retrieval:{epochs:1,learningRate:0.005,seed:301214,allowSyntheticTestData:true,
      rankingEpochs:4,rankingLearningRate:0.001,unanswerableQueryWeightCandidates:[0.25,0.5,1,2]},
    encoder:{learningRate:0.001,gradientClipNorm:5,bpttTokens:256,allowSyntheticTestData:true}
  });
  assert.equal(result.report.querywiseRanking.trainingSplit,"train-only");
  assert.equal(result.report.querywiseRanking.queries,8);
  assert.equal(result.report.querywiseRanking.answerableQueries,2);
  assert.equal(result.report.querywiseRanking.unanswerableQueries,6);
  assert.equal(result.report.querywiseRanking.answerableQueryWeight,1);
  assert.equal(result.report.encoderUpdate.querywiseBptt.answerableQueryWeight,1);
  assert.equal(result.report.encoderUpdate.querywiseBptt.unanswerableQueryWeight,1/3,
    "El peso BPTT de no-respuesta debe equilibrar las 2 consultas respondibles frente a las 6 no respondibles.");
  assert.equal(result.report.querywiseRanking.candidateCount,9);
  assert.equal(result.report.querywiseRanking.candidates.length,9);
  assert.deepEqual(new Set(result.report.querywiseRanking.candidates.map(candidate=>candidate.encoderStrategy)),
    new Set(["baseline","adapted","legacy-baseline"]));
  assert.ok([0.25,0.5,1,2].includes(result.report.querywiseRanking.selectedUnanswerableQueryWeight));
  assert.ok(result.report.querywiseRanking.candidates.every(candidate=>
    Number.isFinite(candidate.calibrationMetrics.balancedAccuracy)&&
    candidate.calibrationThreshold>=0&&candidate.calibrationThreshold<=1));
  assert.equal(result.report.querywiseRanking.selectionSplit,"calibration-only");
  assert.equal(result.report.querywiseRanking.testUsedForSelection,false);
  assert.equal(result.report.querywiseRanking.selectionObjective,
    "one-standard-error-calibration-balanced-accuracy-prefers-simpler-encoder-v1");
  const selection=result.report.querywiseRanking.selectionDiagnostics;
  assert.equal(selection.standardErrorMethod,
    "plug-in-binomial-balanced-accuracy;threshold-fit-uncertainty-not-included");
  assert.ok(Number.isFinite(selection.bestCandidateStandardError));
  assert.ok(selection.selectedCandidateWithinOneStandardError);
  assert.ok(selection.eligibleCandidateCount>=1);
  assert.ok(selection.selectedCandidateBalancedAccuracy+1e-12>=selection.oneStandardErrorLowerBound);
  assert.equal(result.report.querywiseRanking.candidates.filter(candidate=>candidate.selectedByCalibration).length,1);
  assert.equal(result.report.querywiseRanking.candidates.find(candidate=>candidate.selectedByCalibration).encoderStrategy,
    result.report.selectedEncoderStrategy);
  assert.equal(result.report.calibrationThresholdFit,true);
  assert.equal(result.report.testMetricsUsedForSelection,false);
  assert.equal(result.report.calibration.queries,2);
  assert.equal(result.report.test.queries,2);
  assert.ok(Number.isSafeInteger(result.report.encoderUpdate.rankingHeadEstimatedMultiplyAccumulateOperations));
  assert.ok(result.report.encoderUpdate.rankingHeadEstimatedMultiplyAccumulateOperations>0);
});

test("query-wise ranking is invariant to test-label changes and never selects from test",()=>{
  const trainingAndCalibration=[
    ...Array.from({length:2},(_,index)=>record(index,"train")),
    ...Array.from({length:6},(_,index)=>noAnswerRecord(index+2,"train")),
    record(8,"calibration"),noAnswerRecord(9,"calibration")
  ];
  const testA=[record(10,"test"),noAnswerRecord(11,"test")];
  const testB=testA.map(item=>({
    ...item,
    fragments:item.fragments.map((fragment,index)=>({...fragment,
      text:"Contenido de prueba alterado sin cambiar la estructura de candidatos.",
      answer:index===0?!fragment.answer:fragment.answer
    }))
  }));
  const config={
    retrieval:{epochs:1,learningRate:0.005,seed:301214,allowSyntheticTestData:true,
      rankingEpochs:4,rankingLearningRate:0.001,
      rankingLearningRateCandidates:[0.0005,0.001,0.002,0.004],
      unanswerableQueryWeightCandidates:[0.25,0.5,1,2]},
    encoder:{learningRate:0.001,gradientClipNorm:5,bpttTokens:256,allowSyntheticTestData:true}
  };
  const first=trainNarrativeNeuralJointMemory(baseEncoder(),[...trainingAndCalibration,...testA],config);
  const second=trainNarrativeNeuralJointMemory(baseEncoder(),[...trainingAndCalibration,...testB],config);
  assert.deepEqual(second.retrieval.exportArtifact().weights,first.retrieval.exportArtifact().weights,
    "Cambiar únicamente test no puede cambiar los pesos seleccionados.");
  assert.equal(second.retrieval.exportArtifact().bias,first.retrieval.exportArtifact().bias);
  assert.equal(second.retrieval.exportArtifact().noAnswerThreshold,first.retrieval.exportArtifact().noAnswerThreshold,
    "El umbral se calibra sin consultar test.");
  assert.equal(second.report.querywiseRanking.selectedUnanswerableQueryWeight,
    first.report.querywiseRanking.selectedUnanswerableQueryWeight);
  assert.deepEqual(first.report.querywiseRanking.rankingLearningRateCandidates,[0.0005,0.001,0.002,0.004]);
  assert.equal(first.report.querywiseRanking.candidateCount,33);
  if(first.report.selectedEncoderStrategy==="legacy-baseline")
    assert.equal(first.report.querywiseRanking.selectedRankingLearningRate,null);
  else assert.ok([0.0005,0.001,0.002,0.004].includes(first.report.querywiseRanking.selectedRankingLearningRate));
  assert.equal(second.report.querywiseRanking.selectedRankingLearningRate,
    first.report.querywiseRanking.selectedRankingLearningRate);
  assert.equal(second.report.selectedEncoderStrategy,first.report.selectedEncoderStrategy,
    "Cambiar test no puede cambiar el codificador seleccionado.");
  assert.deepEqual(second.report.querywiseRanking.candidates.map(candidate=>candidate.calibrationMetrics),
    first.report.querywiseRanking.candidates.map(candidate=>candidate.calibrationMetrics));
  assert.deepEqual(second.report.querywiseRanking.candidates.map(candidate=>candidate.selectedByCalibration),
    first.report.querywiseRanking.candidates.map(candidate=>candidate.selectedByCalibration));
  assert.equal(first.report.testMetricsUsedForSelection,false);
  assert.equal(second.report.testMetricsUsedForSelection,false);
});

test("joint query-wise ranking reserves the full candidate-sweep budget before encoder BPTT",()=>{
  const model=baseEncoder();
  const originalVersion=model.encoderModelVersion;
  const records=[
    record(0,"train"),record(1,"train"),
    record(2,"calibration"),noAnswerRecord(3,"calibration"),
    record(4,"test"),noAnswerRecord(5,"test")
  ];
  assert.throws(()=>trainNarrativeNeuralJointMemory(model,records,{
    retrieval:{epochs:1,learningRate:0.005,seed:301214,allowSyntheticTestData:true,
      rankingEpochs:4,rankingLearningRate:0.001,
      unanswerableQueryWeightCandidates:[0.25,0.5,1,2]},
    encoder:{learningRate:0.001,gradientClipNorm:5,bpttTokens:256,allowSyntheticTestData:true,
      maxEstimatedMultiplyAccumulateOperations:1}
  }),/COMPRENSION30_MEMORY_COMPUTE_BUDGET_EXCEEDED/u);
  assert.equal(model.encoderModelVersion,originalVersion,
    "El coste de BPTT más el barrido de cabezas debe rechazarse antes de mutar el encoder.");
});

test("memory pair BPTT enforces its operation cap before changing the encoder",()=>{
  const model=baseEncoder();
  const originalVersion=model.encoderModelVersion;
  assert.throws(()=>model.trainMemoryPairAdapter([
    {text:"Mara guarda la llave. [QUERY] ¿Dónde está?",language:"es",variant:"es-ES",answer:true},
    {text:"Luis camina junto al río. [QUERY] ¿Dónde está?",language:"es",variant:"es-ES",answer:false}
  ],{epochs:1,bpttTokens:32,maxEstimatedMultiplyAccumulateOperations:1}),
  /COMPRENSION30_MEMORY_COMPUTE_BUDGET_EXCEEDED/u);
  assert.equal(model.encoderModelVersion,originalVersion,
    "El rechazo por presupuesto debe ocurrir antes de cualquier actualización del codificador.");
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

test("memory pair sampler preserves query context when evidence and query are both long",()=>{
  const model=baseEncoder();
  const evidence=("Mara guarda la llave de bronce en el cajón cerrado. ").repeat(80);
  const query=("¿Dónde guarda Mara la llave de bronce y quién conoce el secreto? ").repeat(80);
  const result=model.trainMemoryPairAdapter([
    {text:evidence+" [QUERY] "+query,language:"es",variant:"es-ES",answer:true},
    {text:("Luis camina por el sendero junto al río. ").repeat(80)+" [QUERY] "+query,
      language:"es",variant:"es-ES",answer:false}
  ],{epochs:1,bpttTokens:64,seed:301217});
  assert.ok(result.report.queryTokensRetained>=result.report.evidenceTokensRetained,
    "query and evidence should receive balanced retained context under a shared token budget");
  assert.ok(result.report.queryTokensRetained<result.report.evidenceTokensRetained*1.8,
    "the sampler must not starve evidence by reserving two thirds of a saturated window for query tokens");
  assert.ok(result.report.queryTokenCoverage>0 && result.report.evidenceTokenCoverage>0,
    "both query and evidence must retain non-zero context under truncation");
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
  assert.ok(adapted.report.estimatedMultiplyAccumulateOperations>0);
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
  assert.ok(["baseline","adapted","legacy-baseline"].includes(result.report.selectedEncoderStrategy));
  const preservedEncoder=["baseline","legacy-baseline"].includes(result.report.selectedEncoderStrategy);
  assert.equal(result.report.classificationHeads,preservedEncoder?"preserved-baseline":"invalidated-requires-retraining");
  assert.equal(result.encoder.classificationHeadsCompatible,preservedEncoder);
  assert.equal(result.report.initialEncoderModelVersion===result.report.updatedEncoderModelVersion,preservedEncoder);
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

function localizedProjectWeakRecord(index,split,locale,answerable){
  const record=projectWeakRecord(index,split);
  const prefix=locale.language+"-"+split+"-"+index;
  record.queryId=prefix+"-query";
  record.annotation.queryEvidenceId=prefix+"-query-evidence";
  record.workId=prefix+"-work";
  record.continuityId=record.workId;
  record.language=locale.language;
  record.variant=locale.variant;
  record.fragments=record.fragments.map((fragment,fragmentIndex)=>({
    ...fragment,
    fragmentId:prefix+"-fragment-"+fragmentIndex,
    evidenceId:prefix+"-evidence-"+fragmentIndex,
    sourceWorkId:record.workId,
    sourceSplit:split,
    answer:answerable&&fragmentIndex===0
  }));
  return record;
}

test("memory retrieval reports class support and diagnostics for each exact language-variant pair",()=>{
  const locales=[{language:"es",variant:"es-ES"},{language:"en",variant:"en-US"}];
  const records=[];
  for(const locale of locales){
    for(let index=0;index<8;index++)
      records.push(localizedProjectWeakRecord(index,"train",locale,index%2===0));
    records.push(localizedProjectWeakRecord(8,"calibration",locale,true));
    records.push(localizedProjectWeakRecord(9,"calibration",locale,false));
    records.push(localizedProjectWeakRecord(10,"test",locale,true));
    records.push(localizedProjectWeakRecord(11,"test",locale,false));
  }
  const result=trainNarrativeNeuralJointMemory(baseEncoderWithEnglish(),records,{
    allowWeakLabels:true,
    retrieval:{epochs:2,learningRate:0.005,seed:301217,allowWeakLabels:true},
    encoder:{learningRate:0.001,gradientClipNorm:5,bpttTokens:256,positiveClassWeight:2,allowWeakLabels:true}
  });
  assert.equal(result.report.testMetricsUsedForSelection,false);
  assert.equal(result.report.encoderUpdate.positiveClassWeight,2);
  assert.equal(result.report.testLanguageVariantCoverage.targetLanguageVariantCount,97);
  assert.equal(result.report.testLanguageVariantCoverage.representedLanguageVariantCount,2);
  assert.equal(result.report.testLanguageVariantCoverage.missingLanguageVariantPairs.length,95);
  for(const key of ["en/en-US","es/es-ES"]){
    const metrics=result.report.testByLanguageVariant[key];
    const baseline=result.report.baselineTestByLanguageVariant[key];
    assert.equal(metrics.queries,2);
    assert.equal(metrics.answerableQueries,1);
    assert.equal(metrics.unanswerableQueries,1);
    assert.ok(Number.isFinite(metrics.balancedAccuracy));
    assert.ok(Number.isFinite(metrics.answerableRecall));
    assert.ok(Number.isFinite(metrics.noAnswerRecall));
    assert.equal(baseline.queries,2);
    assert.equal(baseline.answerableQueries+baseline.unanswerableQueries,baseline.queries);
  }
});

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
  assert.ok(["baseline","adapted","legacy-baseline"].includes(result.report.selectedEncoderStrategy));
  assert.equal(result.report.querywiseRanking.selectionSplit,"calibration-only");
  assert.equal(result.report.querywiseRanking.testUsedForSelection,false);
  assert.equal(result.report.querywiseRanking.candidateCount,3);
  assert.deepEqual(new Set(result.report.querywiseRanking.candidates.map(candidate=>candidate.encoderStrategy)),
    new Set(["baseline","adapted","legacy-baseline"]));
  assert.equal(result.report.updatedEncoderModelVersion,result.encoder.encoderModelVersion);
  assert.equal(retrievalArtifact.encoderModelVersion,result.encoder.encoderModelVersion);
  if(["baseline","legacy-baseline"].includes(result.report.selectedEncoderStrategy)){
    assert.equal(result.encoder.encoderModelVersion,result.report.initialEncoderModelVersion);
    assert.equal(result.report.classificationHeads,"preserved-baseline");
    assert.equal(result.encoder.classificationHeadsCompatible,true);
  }else{
    assert.notEqual(result.report.initialEncoderModelVersion,result.report.updatedEncoderModelVersion);
    assert.equal(result.report.classificationHeads,"invalidated-requires-retraining");
    assert.equal(result.encoder.classificationHeadsCompatible,false);
  }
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


test("joint memory training rejects cross-work distractors whose source split differs from the query",()=>{
  const records=[
    ...Array.from({length:8},(_,index)=>record(index,"train")),
    record(8,"calibration"),record(9,"test")
  ];
  records[0].fragments[1].sourceWorkId="independent-distractor-work";
  records[0].fragments[1].sourceSplit="test";
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    retrieval:{epochs:2,allowSyntheticTestData:true},
    encoder:{bpttTokens:256,allowSyntheticTestData:true}
  }),/pertenecer a su partición/u);
});

test("memory pair training applies a bounded positive-class weight and rejects invalid values",()=>{
  const pairs=[
    {text:"Mara remembers the brass key.",language:"es",variant:"es-ES",answer:true},
    {text:"Luis walks beside the river.",language:"es",variant:"es-ES",answer:false}
  ];
  const result=baseEncoder().trainMemoryPairAdapter(pairs,{
    epochs:1,seed:301218,positiveClassWeight:3
  });
  const unweighted=baseEncoder().trainMemoryPairAdapter(pairs,{
    epochs:1,seed:301218,positiveClassWeight:1
  });
  assert.equal(result.report.positiveClassWeight,3);
  assert.notDeepEqual(result.retrievalHead.weights,unweighted.retrievalHead.weights);
  assert.ok(Number.isFinite(result.report.finalLoss));
  assert.throws(()=>baseEncoder().trainMemoryPairAdapter(pairs,{
    epochs:1,positiveClassWeight:0
  }),/Configuración de adaptación de memoria inválida/u);
  assert.throws(()=>baseEncoder().trainMemoryPairAdapter(pairs,{
    epochs:1,positiveClassWeight:17
  }),/Configuración de adaptación de memoria inválida/u);
});


test("human-adjudicated memory supervision requires canonical original provenance and verified rights",()=>{
  const makeRecords=()=>{
    const records=[
      ...Array.from({length:8},(_,index)=>projectWeakRecord(index,"train")),
      projectWeakRecord(8,"calibration"),projectWeakRecord(9,"test")
    ];
    for(const record of records){
      record.annotation.status="human-adjudicated";
      record.annotation.reviewerReferences=["independent-reviewer-a","independent-reviewer-b"];
    }
    return records;
  };
  const options={
    retrieval:{epochs:2,allowWeakLabels:true},
    encoder:{bpttTokens:256,allowWeakLabels:true}
  };
  const missingRights=makeRecords();
  missingRights[0].rightsVerified=false;
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),missingRights,options),
    /procedencia original canónica, derechos verificados y licencia identificada/u);

  const missingLicense=makeRecords();
  missingLicense[0].licenseId="  ";
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),missingLicense,options),
    /procedencia original canónica, derechos verificados y licencia identificada/u);

  const nonCanonicalSource=makeRecords();
  nonCanonicalSource[0].sourceId="unverified-source";
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),nonCanonicalSource,options),
    /procedencia original canónica, derechos verificados y licencia identificada/u);

  const nonInternalLicense=makeRecords();
  nonInternalLicense[0].licenseId="CC-BY-SA-4.0";
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),nonInternalLicense,options),
    /procedencia original canónica, derechos verificados y licencia identificada/u);
});

test("joint memory chronology accepts earlier sentences in the same source paragraph by offset and rejects future sentences",()=>{
  const makeRecords=()=>{
    const records=[
      ...Array.from({length:8},(_,index)=>projectWeakRecord(index,"train")),
      projectWeakRecord(8,"calibration"),projectWeakRecord(9,"test")
    ];
    for(const item of records){
      item.query.sequenceIndex=0;
      item.query.sequenceOffset=100;
      item.fragments[0].sequenceIndex=0;
      item.fragments[0].sequenceOffset=10;
      item.fragments[1].sequenceIndex=0;
      item.fragments[1].sequenceOffset=40;
    }
    return records;
  };
  const options={
    allowWeakLabels:true,
    retrieval:{epochs:2,allowWeakLabels:true},
    encoder:{bpttTokens:256,allowWeakLabels:true}
  };
  const valid=makeRecords();
  assert.doesNotThrow(()=>trainNarrativeNeuralJointMemory(baseEncoder(),valid,options),
    "An earlier sentence in the same paragraph is valid evidence when its verified source offset precedes the query.");

  const future=makeRecords();
  future[0].fragments[0].sequenceOffset=100;
  assert.throws(()=>trainNarrativeNeuralJointMemory(baseEncoder(),future,options),
    /índice y el offset de origen/u);
});

test("memory budget language coverage accepts 29 answerable languages when combined sample covers all 30",()=>{
  const languages=Array.from({length:30},(_,index)=>"lang-"+String(index).padStart(2,"0"));
  const answerableRecords=Array.from({length:120},(_,index)=>({
    language:languages[index%29]
  }));
  const unanswerableRecords=languages.slice(0,29).map(language=>({language}));
  const selectedRecords=[...answerableRecords,...unanswerableRecords,{language:languages[29]}];
  const coverage=summarizeMemoryBudgetLanguageCoverage({
    answerableRecords,unanswerableRecords,selectedRecords,
    expectedBaseLanguages:languages,expectedAnswerableQueries:120
  });
  assert.equal(coverage.selectedLanguageCount,30);
  assert.equal(coverage.answerableLanguageCount,29);
  assert.equal(coverage.canonicalLanguageSet,true);
  assert.equal(coverage.answerableCoverage,true);
  assert.deepEqual(coverage.selectedBaseLanguages,languages);
});

test("memory abstention calibration reports the maximum no-answer recall under its evidence floor",()=>{
  const rows=[
    {probability:0.2,answer:true},
    {probability:0.3,answer:true},
    {probability:0.05,answer:false},
    {probability:0.1,answer:false}
  ];
  const frontier=summarizeNarrativeNeuralMemoryThresholdFrontier(rows,0.5);
  assert.equal(frontier.status,"compared");
  assert.equal(frontier.minimumAnswerableRecall,0.5);
  assert.ok(frontier.feasibleThresholdCount>0);
  assert.equal(frontier.maximumNoAnswerRecallAtAnswerableFloor,1);
  assert.ok(frontier.thresholdForMaximumNoAnswerRecall<=0.2);
  assert.ok(frontier.answerableRecallAtMaximumNoAnswerRecall>=0.5);
  const insufficient=summarizeNarrativeNeuralMemoryThresholdFrontier([
    {probability:0.2,answer:true},{probability:0.1,answer:true}
  ],0.5);
  assert.equal(insufficient.status,"insufficient-class-support");
  assert.equal(insufficient.maximumNoAnswerRecallAtAnswerableFloor,null);
});

test("memory abstention calibration enforces a minimum answerable-recall floor",()=>{
  const rows=[
    {probability:0.2,answer:true},
    {probability:0.3,answer:true},
    {probability:0.05,answer:false},
    {probability:0.1,answer:false}
  ];
  const threshold=selectNarrativeNeuralMemoryThreshold(rows,0.5);
  const answerableRecall=rows.filter(row=>row.answer&&row.probability>=threshold).length/2;
  const noAnswerRecall=rows.filter(row=>!row.answer&&row.probability<threshold).length/2;
  assert.ok(threshold<=0.3,"the selected threshold must retain at least half of answerable evidence");
  assert.ok(answerableRecall>=0.5);
  assert.equal(noAnswerRecall,1);
  assert.throws(()=>selectNarrativeNeuralMemoryThreshold(rows,1.01),/recall mínimo de evidencia/u);
});
