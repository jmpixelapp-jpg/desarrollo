import test from "node:test";
import assert from "node:assert/strict";
import {
  NarrativeNeuralSequenceEngine,
  NARRATIVE_NEURAL_SEQUENCE_TASKS
} from "../dist/narrative-neural-stateful-sequence-engine.js";
import { trainNarrativeNeuralJointMemory, loadNarrativeNeuralJointMemory } from "../dist/narrative-neural-stateful-sequence-engine.js";
import {
  selectNarrativeNeuralMemoryQueryDecision,buildNarrativeNeuralMemoryQueryFeatures,
  trainNarrativeNeuralMemoryQueryDecisionHead,scoreNarrativeNeuralMemoryQueryDecisionHead,
  evaluateNarrativeNeuralMemoryQueryDecisionByWorkCrossValidation,
  shouldAdoptNarrativeNeuralMemoryEncoderUpdate
} from "../dist/narrative-neural-joint-memory-training.js";

test("learns a train-only query head from candidate score distributions and count",()=>{
  const rows=[
    ...Array.from({length:24},(_,i)=>({split:"train",answer:true,scores:[0.82+(i%4)*0.02,0.12,0.08,0.04]})),
    ...Array.from({length:24},(_,i)=>({split:"train",answer:false,scores:[0.52+(i%4)*0.015,0.49,0.46,0.40,0.32,0.21]}))
  ];
  const head=trainNarrativeNeuralMemoryQueryDecisionHead(rows);
  assert.equal(head.training.fitSplit,"train");
  assert.equal(head.training.queries,48);
  assert.equal(head.training.answerableQueries,24);
  assert.equal(head.weights.length,9);
  assert.ok(head.training.finalLoss<head.training.initialLoss);
  const answerable=scoreNarrativeNeuralMemoryQueryDecisionHead(head,[0.88,0.12,0.08,0.04]);
  const unanswerable=scoreNarrativeNeuralMemoryQueryDecisionHead(head,[0.56,0.49,0.46,0.40,0.32,0.21]);
  assert.ok(answerable>unanswerable);
  assert.equal(buildNarrativeNeuralMemoryQueryFeatures([0.9,0.5]).length,9);
  const neuralFeatures=buildNarrativeNeuralMemoryQueryFeatures([0.8,0.9],[[1,2],[3,4]]);
  assert.equal(neuralFeatures.length,13);
  assert.deepEqual(neuralFeatures.slice(9),[3,4,2,3]);
  assert.throws(()=>trainNarrativeNeuralMemoryQueryDecisionHead([
    {split:"test",answer:true,scores:[0.9,0.2]},{split:"test",answer:false,scores:[0.4,0.3]},
    {split:"test",answer:true,scores:[0.8,0.1]},{split:"test",answer:false,scores:[0.5,0.4]}
  ]),/solo admite consultas.*train/u);
});

test("memory calibration enforces recall floors for answerable and no-answer queries",()=>{
  const calibration=[
    ...[0.10,0.16,0.20,0.23,0.28].map(probability=>({probability,margin:0.9,answer:true})),
    ...[0.01,0.03,0.08,0.11,0.15,0.18,0.22,0.35].map(probability=>({probability,margin:0.9,answer:false}))
  ];
  const selected=selectNarrativeNeuralMemoryQueryDecision(calibration,0.8,0.2);
  const returned=calibration.filter(row=>row.probability>=selected.noAnswerThreshold&&row.margin>=selected.marginThreshold);
  const answerable=calibration.filter(row=>row.answer);
  const unanswerable=calibration.filter(row=>!row.answer);
  const positiveRecall=returned.filter(row=>row.answer).length/answerable.length;
  const negativeRecall=unanswerable.filter(row=>!returned.includes(row)).length/unanswerable.length;
  assert.ok(positiveRecall>=0.8);
  assert.ok(negativeRecall>=0.2);
  assert.equal(selected.minimumAnswerableRecall,0.8);
  assert.equal(selected.status,"feasible");
  assert.equal(selected.constraintsSatisfied,true);
  assert.equal(selected.minimumUnanswerableRecall,0.2);
  assert.equal(selected.minimumUnanswerableRecall,0.2);
  assert.ok(selected.thresholdPairsEvaluated>0);
  assert.ok(selected.balancedAccuracy>=0.5);
  assert.throws(()=>selectNarrativeNeuralMemoryQueryDecision(calibration,1.1),/recall mínimo.*entre 0 y 1/u);
});

test("memory thresholds search observed score boundaries and can separate close probabilities",()=>{
  const calibration=[
    ...[0.22,0.23,0.24,0.25,0.26].map(probability=>({probability,margin:0.9,answer:true})),
    ...[0.05,0.10,0.11,0.20,0.21,0.24].map(probability=>({probability,margin:0.9,answer:false}))
  ];
  const selected=selectNarrativeNeuralMemoryQueryDecision(calibration,0.8,0.2);
  const returned=calibration.filter(row=>row.probability>=selected.noAnswerThreshold&&row.margin>=selected.marginThreshold);
  const positives=calibration.filter(row=>row.answer);
  const negatives=calibration.filter(row=>!row.answer);
  const positiveRecall=returned.filter(row=>row.answer).length/positives.length;
  const negativeRecall=negatives.filter(row=>!returned.includes(row)).length/negatives.length;
  assert.equal(selected.noAnswerThreshold,0.22);
  assert.ok(positiveRecall>=0.8);
  assert.ok(negativeRecall>=0.2);
  assert.ok(selected.balancedAccuracy>0.85);
});

test("infeasible calibration returns a diagnostic-only threshold with measured recall deficits",()=>{
  const calibration=[
    {probability:0.5,margin:0.4,answer:true},
    {probability:0.5,margin:0.4,answer:true},
    {probability:0.5,margin:0.4,answer:false},
    {probability:0.5,margin:0.4,answer:false}
  ];
  const selected=selectNarrativeNeuralMemoryQueryDecision(calibration,0.8,0.2);
  assert.equal(selected.status,"infeasible-diagnostic-only");
  assert.equal(selected.constraintsSatisfied,false);
  assert.equal(selected.selectionMode,"minimum-normalized-recall-deficit-diagnostic");
  assert.equal(selected.calibrationQueries,4);
  assert.equal(selected.answerableRecall+selected.noAnswerRecall,1);
  assert.ok(selected.minimumNormalizedRecallRatio<1);
  assert.ok(Number.isFinite(selected.noAnswerThreshold));
  assert.ok(Number.isFinite(selected.marginThreshold));
});

test("query-level abstention calibration uses the top-two margin to reject confident but ambiguous candidates",()=>{
  const calibration=[
    {probability:0.82,margin:0.62,answer:true},
    {probability:0.78,margin:0.54,answer:true},
    {probability:0.76,margin:0.48,answer:true},
    {probability:0.87,margin:0.04,answer:false},
    {probability:0.84,margin:0.02,answer:false},
    {probability:0.80,margin:0.08,answer:false}
  ];
  const selected=selectNarrativeNeuralMemoryQueryDecision(calibration);
  assert.ok(selected.noAnswerThreshold>=0&&selected.noAnswerThreshold<=1);
  assert.ok(selected.marginThreshold>0.08&&selected.marginThreshold<=1);
  assert.equal(selected.calibrationQueries,6);
  assert.equal(selected.answerableQueries,3);
  assert.equal(selected.unanswerableQueries,3);
  assert.equal(selected.macroPositiveF2NegativeF1,1);
  assert.equal(selected.balancedAccuracy,1);
  assert.equal(selected.minimumAnswerableRecall,0.8);
});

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
  const result=trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    retrieval:{epochs:8,learningRate:0.005,seed:301214,allowSyntheticTestData:true},
    encoder:{learningRate:0.001,gradientClipNorm:5,bpttTokens:384,allowSyntheticTestData:true}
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
  assert.equal(result.report.encoderUpdate.sequences,8);
  assert.ok(result.report.encoderUpdate.supervisedStates>=16);
  assert.equal(result.report.encoderUpdate.bpttTokens,384);
  assert.ok(result.report.encoderUpdate.maximumSequenceTokens<=384);
  assert.ok(result.report.encoderUpdate.sequenceTokenSteps>=result.report.encoderUpdate.supervisedStates);
  assert.ok(result.report.encoderUpdate.estimatedOperations>0);
  assert.notEqual(result.report.initialEncoderModelVersion,result.report.updatedEncoderModelVersion);
  assert.equal(result.report.queryDecisionHead.fitSplit,"train");
  const retrievalArtifact=result.retrieval.exportArtifact();
  assert.equal(retrievalArtifact.queryDecisionHead.format,"comprension30-memory-query-decision-head-v2");
  assert.equal(retrievalArtifact.queryDecisionHead.featureNames.length,25);
  assert.equal(result.report.queryDecisionHead.training.queries,8);
  assert.equal(result.report.queryDecisionHead.training.mode,"single-class-prior");
  assert.equal(result.retrieval.exportArtifact().queryDecisionHead.training.mode,"single-class-prior");
  assert.equal(retrievalArtifact.queryDecisionHead.training.fitSplit,"train");
  const liveDecision=result.retrieval.retrieve(result.encoder,"¿Dónde guarda Mara la llave de bronce?",[
    {id:"answer",text:"Mara guarda la llave de bronce en el cajón cerrado."},
    {id:"distractor",text:"Luis camina por el sendero junto al río."}
  ],"es","es-ES");
  assert.ok(liveDecision.answerabilityProbability>=0&&liveDecision.answerabilityProbability<=1);
  assert.equal(liveDecision.answerable,liveDecision.answerabilityProbability>=retrievalArtifact.noAnswerThreshold);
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
  assert.equal(result.report.test.byLanguage.es.queries,1);
  assert.equal(result.report.test.byLanguageVariant["es/es-ES"].queries,1);
  assert.ok(Number.isFinite(result.report.pairedTestDelta.negativeLogLikelihood));
  assert.equal(result.report.test.queries,1);
});

test("honors BPTT horizons above 256 tokens and reports the actual recurrent path",()=>{
  const history=Array.from({length:300},()=>"palabra").join(" ");
  const pairs=[
    {text:history+" Mara guarda la llave de bronce.",language:"es",variant:"es-ES",answer:true},
    {text:history+" Luis cruza el puente junto al río.",language:"es",variant:"es-ES",answer:false}
  ];
  const extended=baseEncoder().trainMemoryPairAdapter(pairs,{
    epochs:1,encoderLearningRate:0.0001,retrievalLearningRate:0.001,gradientClipNorm:5,bpttTokens:512,seed:301217
  });
  assert.equal(extended.report.bpttTokens,512);
  assert.ok(extended.report.maximumSequenceTokens>256);
  assert.equal(extended.report.truncatedSequences,0);
  assert.ok(extended.report.sequenceTokenSteps>512);
  assert.ok(extended.report.estimatedOperations>0);

  const bounded=baseEncoder().trainMemoryPairAdapter(pairs,{
    epochs:1,encoderLearningRate:0.0001,retrievalLearningRate:0.001,gradientClipNorm:5,bpttTokens:64,seed:301217
  });
  assert.equal(bounded.report.maximumSequenceTokens,64);
  assert.equal(bounded.report.truncatedSequences,2);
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
  assert.equal(result.report.encoderSelection.calibrationGateApplied,true);
  assert.equal(result.report.updatedEncoderModelVersion,result.encoder.encoderModelVersion);
  assert.equal(result.report.classificationHeads,
    result.encoder.classificationHeadsCompatible?"compatible":"invalidated-requires-retraining");
  if(result.report.encoderSelection.selected==="adapted"){
    assert.notEqual(result.report.initialEncoderModelVersion,result.report.updatedEncoderModelVersion);
  }else{
    assert.equal(result.report.initialEncoderModelVersion,result.report.updatedEncoderModelVersion);
  }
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
  assert.equal(result.report.finalMarginThreshold,retrievalArtifact.marginThreshold);
  assert.ok(Number.isFinite(retrievalArtifact.marginThreshold));
  assert.ok(retrievalArtifact.marginThreshold>=0&&retrievalArtifact.marginThreshold<=1);
  assert.equal(result.report.thresholdSelection.selectionSplit,"calibration");
  assert.equal(result.report.thresholdSelection.testUsedForSelection,false);
  assert.equal(result.report.calibration.queries,result.report.calibrationQueries);
  assert.ok(Number.isFinite(result.report.calibration.balancedAccuracy));
  assert.ok(Number.isFinite(result.report.baselineMarginThreshold));
  assert.ok(Number.isFinite(result.report.baselineNoAnswerThreshold));
  assert.equal(result.report.encoderSelection.calibrationGateApplied,true);
  assert.equal(result.report.encoderSelection.selected,"baseline",
    "A single-class calibration split cannot authorize a recurrent representation change.");
  assert.equal(result.report.thresholdSelection.selected.status,result.report.thresholdSelection.baseline.status);
  const preservedState=result.encoder.advanceMemory(
    "Mara guarda la llave de bronce en el cajón cerrado. [QUERY] Mara recuerda la llave de bronce.",
    "es","es-ES");
  const preservedPrediction=result.encoder.predictFromMemoryState("memory",preservedState,0);
  const preservedProbability=preservedPrediction.alternatives.find(item=>item.label==="signal-present").probability;
  assert.ok(Math.abs(result.retrieval.score(preservedState.hiddenState)-preservedProbability)<1e-10,
    "Baseline retrieval head must exactly preserve the original memory posterior.");
  assert.equal(result.report.updatedEncoderModelVersion,result.encoder.encoderModelVersion);
  assert.equal(result.retrieval.exportArtifact().training.encoderSelection,"baseline");
  const baselineLoaded=loadNarrativeNeuralJointMemory(result.encoder.exportArtifact(),result.retrieval.exportArtifact());
  assert.equal(baselineLoaded.encoder.classificationHeadsCompatible,true,
    "A rejected adaptation must remain loadable with its intact multitask heads.");
  if(result.report.encoderSelection.selected==="adapted"){
    assert.notEqual(result.report.initialEncoderModelVersion,result.report.updatedEncoderModelVersion);
  }else{
    assert.equal(result.report.initialEncoderModelVersion,result.report.updatedEncoderModelVersion);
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


test("calibration gate rejects a recurrent update that regresses either safeguard",()=>{
  const baseline={status:"feasible",macroPositiveF2NegativeF1:0.55,balancedAccuracy:0.57};
  assert.equal(shouldAdoptNarrativeNeuralMemoryEncoderUpdate(baseline,
    {status:"feasible",macroPositiveF2NegativeF1:0.54,balancedAccuracy:0.58}),false);
  assert.equal(shouldAdoptNarrativeNeuralMemoryEncoderUpdate(baseline,
    {status:"feasible",macroPositiveF2NegativeF1:0.56,balancedAccuracy:0.56}),false);
  assert.equal(shouldAdoptNarrativeNeuralMemoryEncoderUpdate(baseline,
    {status:"feasible",macroPositiveF2NegativeF1:0.56,balancedAccuracy:0.58}),true);
  assert.equal(shouldAdoptNarrativeNeuralMemoryEncoderUpdate(baseline,
    {status:"infeasible-diagnostic-only",macroPositiveF2NegativeF1:0.60,balancedAccuracy:0.60}),false);
});

test("calibration gate rejects non-recall regressions even when baseline misses a recall floor",()=>{
  const infeasibleBaseline={status:"infeasible-diagnostic-only",macroPositiveF2NegativeF1:0.55,balancedAccuracy:0.57};
  assert.equal(shouldAdoptNarrativeNeuralMemoryEncoderUpdate(infeasibleBaseline,
    {status:"feasible",macroPositiveF2NegativeF1:0.54,balancedAccuracy:0.58}),false);
  assert.equal(shouldAdoptNarrativeNeuralMemoryEncoderUpdate(infeasibleBaseline,
    {status:"feasible",macroPositiveF2NegativeF1:0.56,balancedAccuracy:0.56}),false);
});

test("calibration gate accepts an exactly non-regressing feasible candidate",()=>{
  const baseline={status:"infeasible-diagnostic-only",macroPositiveF2NegativeF1:0.55,balancedAccuracy:0.57};
  const candidate={status:"feasible",macroPositiveF2NegativeF1:0.55,balancedAccuracy:0.57};
  assert.equal(shouldAdoptNarrativeNeuralMemoryEncoderUpdate(baseline,candidate),true);
});

test("calibration gate permits a feasible candidate to replace an infeasible baseline",()=>{
  assert.equal(shouldAdoptNarrativeNeuralMemoryEncoderUpdate(
    {status:"infeasible-diagnostic-only",macroPositiveF2NegativeF1:0.2,balancedAccuracy:0.4},
    {status:"feasible",macroPositiveF2NegativeF1:0.3,balancedAccuracy:0.55}),true);
});


test("memory encoder selection uses work-grouped out-of-fold calibration without work leakage",()=>{
  const rows=Array.from({length:6},(_,work)=>Array.from({length:6},(_,index)=>({
    workId:"work-"+work,answer:index<3,
    probability:index<3?0.86+(index%2)*0.03:0.12+(index%2)*0.04,
    margin:1
  }))).flat();
  const result=evaluateNarrativeNeuralMemoryQueryDecisionByWorkCrossValidation(rows,0.8,0.2,3);
  assert.equal(result.status,"feasible");
  assert.equal(result.selectionSplit,"calibration");
  assert.equal(result.testUsedForSelection,false);
  assert.equal(result.foldsRequested,3);
  assert.equal(result.foldsEvaluated,3);
  assert.equal(result.workCount,6);
  assert.deepEqual([...result.workCountByFold].sort(),[2,2,2]);
  assert.deepEqual([...result.queryCountByFold].sort((a,b)=>a-b),[12,12,12]);
  assert.equal(result.answerableRecall,1);
  assert.equal(result.noAnswerRecall,1);
  assert.equal(result.balancedAccuracy,1);
});
test("work-fold assignment distributes uneven work sizes across all three folds",()=>{
  const rows=Array.from({length:9},(_,work)=>Array.from({length:4+(work%3)*2},(_,index)=>({
    workId:"uneven-work-"+work,answer:index<(4+(work%3)*2)/2,
    probability:index<(4+(work%3)*2)/2?0.88:0.12,margin:1
  }))).flat();
  const result=evaluateNarrativeNeuralMemoryQueryDecisionByWorkCrossValidation(rows,0.8,0.2,3);
  assert.equal(result.foldsEvaluated,3);
  assert.deepEqual([...result.workCountByFold].sort(),[3,3,3]);
  assert.ok(result.queryCountByFold.every(count=>count>0));
});
test("work-grouped calibration is diagnostic-only when there are too few independent works",()=>{
  const rows=Array.from({length:8},(_,index)=>({
    workId:"single-work",answer:index<4,probability:index<4?0.9:0.1,margin:1
  }));
  const result=evaluateNarrativeNeuralMemoryQueryDecisionByWorkCrossValidation(rows,0.8,0.2,3);
  assert.equal(result.status,"infeasible-diagnostic-only");
  assert.equal(result.reason,"insufficient-work-groups");
  assert.equal(result.foldsEvaluated,0);
});
test("work-grouped calibration rejects missing work identity",()=>{
  assert.throws(()=>evaluateNarrativeNeuralMemoryQueryDecisionByWorkCrossValidation([
    {answer:true,probability:0.9,margin:1,workId:""}
  ]),/Filas de cross-validation de memoria inválidas/u);
});


test("evaluates every held-out work fold even when its calibration threshold is infeasible",()=>{
  const rows=Array.from({length:6},(_,work)=>Array.from({length:6},(_,index)=>({
    workId:"infeasible-threshold-work-"+work,
    answer:index<3,
    probability:0.5,
    margin:1
  }))).flat();
  const result=evaluateNarrativeNeuralMemoryQueryDecisionByWorkCrossValidation(rows,0.8,0.2,3);
  assert.equal(result.status,"infeasible-diagnostic-only");
  assert.equal(result.reason,"fold-threshold-infeasible");
  assert.equal(result.foldsRequested,3);
  assert.equal(result.foldsEvaluated,3);
  assert.equal(result.foldsWithFeasibleThreshold,0);
  assert.equal(result.queries,36);
  assert.equal(result.answerableQueries,18);
  assert.equal(result.unanswerableQueries,18);
  assert.equal(result.balancedAccuracy,0.5);
});


test("class-balances the memory-pair objective when each query contributes three negatives per positive",()=>{
  const records=[
    ...Array.from({length:8},(_,index)=>{
      const item=projectWeakRecord(index,"train");
      item.fragments.push(
        {fragmentId:"project-weak-extra-a-"+index,text:"Luis deja el abrigo junto a la ventana abierta.",
          sequenceIndex:2,candidate:true,evidenceId:"project-weak-extra-a-evidence-"+index,answer:false},
        {fragmentId:"project-weak-extra-b-"+index,text:"El tren cruza el puente al amanecer.",
          sequenceIndex:3,candidate:true,evidenceId:"project-weak-extra-b-evidence-"+index,answer:false}
      );
      return item;
    }),
    projectWeakRecord(8,"calibration"),projectWeakRecord(9,"test")
  ];
  const result=trainNarrativeNeuralJointMemory(baseEncoder(),records,{
    allowWeakLabels:true,
    retrieval:{epochs:4,learningRate:0.005,seed:301218,allowWeakLabels:true},
    encoder:{learningRate:0.001,gradientClipNorm:5,bpttTokens:256,allowWeakLabels:true}
  });
  const update=result.report.encoderUpdate;
  assert.equal(update.positivePairs,8);
  assert.equal(update.negativePairs,24);
  assert.equal(update.lossObjective,"class-balanced-binary-cross-entropy-v1");
  assert.equal(update.positiveLossWeight,2);
  assert.ok(Math.abs(update.negativeLossWeight-2/3)<1e-12);
  assert.ok(Math.abs(update.positivePairs*update.positiveLossWeight-
    update.negativePairs*update.negativeLossWeight)<1e-9);
  assert.ok(Number.isFinite(result.report.initialRetrievalTrainingLoss));
  assert.ok(Number.isFinite(result.report.finalRetrievalTrainingLoss));
  assert.ok(update.meanGradientNorm>0);
  assert.equal(result.report.goldEvaluation,false);
  assert.equal(result.report.productionEligible,false);
});
