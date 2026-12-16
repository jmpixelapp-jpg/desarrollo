import { readFile, readdir, mkdir, writeFile, chmod } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { NarrativeNeuralSequenceEngine, NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS, NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA, selectNarrativeNeuralSequenceEngineForDocument } from "../dist/narrative-neural-sequence-engine.js";
import { scoreNarrativeNeuralCalibration, compareNarrativeNeuralCalibrationScores } from "../dist/narrative-neural-calibration-scoring.js";
import { diagnoseNarrativeNeuralTask } from "../dist/narrative-neural-task-diagnostics.js";
import { annotateArea2OriginalWriting, rebalanceArea2OriginalWritingSplits } from "../dist/narrative-neural-corpus-supervision.js";
import { hasNarrativeWeakSignal } from "../dist/narrative-neural-corpus-supervision.js";
import { augmentTrainingExamplesWithWeakEvidenceWindows } from "./narrative-neural-weak-evidence-windows.mjs";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";
import { buildNarrativeNeuralWeakMemoryRetrievalRecords } from "../dist/narrative-neural-weak-memory-retrieval.js";
import { trainNarrativeNeuralJointMemory, loadNarrativeNeuralJointMemory } from "../dist/narrative-neural-stateful-sequence-engine.js";
import { calculateNarrativeNeuralTrainingMaxTokens } from "../dist/narrative-neural-training-budget.js";
import { preparePrivateNarrativeArtifactDirectory } from "./narrative-neural-private-storage.mjs";
import { assertComprehension30NoExternalNarrativePackage } from "./narrative-neural-training-policy.mjs";

assertComprehension30NoExternalNarrativePackage();

const root=resolve(dirname(fileURLToPath(import.meta.url)),"../..");
const corpusDir=join(root,"2/data/original-written-corpus-30");
const artifactDir=join(root,"3/artifacts");
const shards=(await readdir(corpusDir)).filter(name=>/^written-corpus-30(?:-data\d+)?\.jsonl$/u.test(name)).sort();
if(shards.length!==15)throw new Error("Se requieren los 15 shards versionados del corpus original DATA-77.");
const docs=[];
for(const shard of shards){
  const raw=await readFile(join(corpusDir,shard),"utf8");
  for(const line of raw.split(/\r?\n/u))if(line.trim())docs.push(JSON.parse(line));
}
if(docs.length!==1940||new Set(docs.map(d=>d.documentId)).size!==1940)throw new Error("DATA-77 debe contener exactamente 1.940 escritos únicos; no se inicia el entrenamiento.");
const originalPartitionCounts=docs.reduce((counts,doc)=>{counts[doc.partition]=(counts[doc.partition]??0)+1;return counts;},{});
const splitDocs=rebalanceArea2OriginalWritingSplits(docs);
const projectExamples=splitDocs.flatMap(annotateArea2OriginalWriting);
const externalExamples=[];
const externalAdmissionReport=null;
const outputDir=externalExamples.length || process.env.COMPRENSION30_PRIVATE_ARTIFACT_DIR
  ? await preparePrivateNarrativeArtifactDirectory(process.env.COMPRENSION30_PRIVATE_ARTIFACT_DIR,root)
  : artifactDir;
const privateArtifacts=outputDir!==artifactDir;
const examples=[...projectExamples,...externalExamples];
if(new Set(examples.map(x=>x.id)).size!==examples.length)throw new Error("IDs duplicados entre DATA-77 y paquete externo.");
const training=examples.filter(x=>x.provenance.split==="train");
const calibration=examples.filter(x=>x.provenance.split==="calibration");
const evaluation=examples.filter(x=>x.provenance.split==="test");
const tasks=["character","memory","event","dialogue","reference","temporal","causal","coherence"];
const weakEvidenceAugmentation=augmentTrainingExamplesWithWeakEvidenceWindows(training,{windowChars:160,stride:80,maxWindowsPerExample:2,signalDetector:hasNarrativeWeakSignal});
const trainingForModel=weakEvidenceAugmentation.examples;
const sumCounts = counts => Object.values(counts).reduce((sum,count)=>sum+count,0);
if (trainingForModel.length !== training.length + weakEvidenceAugmentation.addedExamples) {
  throw new Error("El total de ejemplos fuente + ventanas de evidencia no coincide con el paquete de entrenamiento.");
}
const trainingWorks=new Set(training.map(x=>x.provenance.workId));
const calibrationWorks=new Set(calibration.map(x=>x.provenance.workId));
const evaluationWorks=new Set(evaluation.map(x=>x.provenance.workId));
if(training.length===0||calibration.length===0||evaluation.length===0)throw new Error("Las tres particiones deben contener ejemplos.");
for(const work of calibrationWorks)if(trainingWorks.has(work))throw new Error("Fuga train/calibration por obra: "+work);
for(const work of evaluationWorks)if(trainingWorks.has(work)||calibrationWorks.has(work))throw new Error("Fuga train/test o calibration/test por obra: "+work);

const trainingPairs=new Set(training.map(x=>x.language+"/"+x.variant));
const calibrationSupported=calibration.filter(x=>trainingPairs.has(x.language+"/"+x.variant));
const evaluationSupported=evaluation.filter(x=>trainingPairs.has(x.language+"/"+x.variant));
const evaluationUnsupported=evaluation.filter(x=>!trainingPairs.has(x.language+"/"+x.variant));
if(!calibrationSupported.length||!evaluationSupported.length)throw new Error("No hay holdout suficiente en pares idioma/variante entrenados.");
for(const task of tasks){
  const trainLabels=new Set(training.filter(x=>x.task===task).map(x=>x.label));
  const calibrationExamples=calibrationSupported.filter(x=>x.task===task);
  const calibrationLabels=new Set(calibrationExamples.map(x=>x.label));
  const testLabels=new Set(evaluationSupported.filter(x=>x.task===task).map(x=>x.label));
  if(trainLabels.size<2||calibrationExamples.length===0||testLabels.size===0||
    [...calibrationLabels,...testLabels].some(label=>!trainLabels.has(label))){
    throw new Error("Cobertura train/calibration/test insuficiente en variantes entrenadas para "+task+"; no se emite checkpoint.");
  }
}
const trainingLanguages=new Set(training.map(x=>x.language));
const trainingVariants=new Set(training.map(x=>x.variant));
const calibrationLanguages=new Set(calibration.map(x=>x.language));
const calibrationVariants=new Set(calibration.map(x=>x.variant));
const evaluationLanguages=new Set(evaluation.map(x=>x.language));
const evaluationVariants=new Set(evaluation.map(x=>x.variant));
const modelCalibrationLanguages=new Set(calibrationSupported.map(x=>x.language));
const modelCalibrationVariants=new Set(calibrationSupported.map(x=>x.variant));
const modelEvaluationLanguages=new Set(evaluationSupported.map(x=>x.language));
const modelEvaluationVariants=new Set(evaluationSupported.map(x=>x.variant));
const targetLanguages=Object.keys(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE);
const targetVariantTags=[...new Set(Object.values(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE).flat())].sort();
const externalLanguageVariantCounts=externalExamples.reduce((counts,example)=>{
  const key=example.language+"/"+example.variant;
  counts[key]=(counts[key]??0)+1;
  return counts;
},{});
const externalTaskLanguageVariantCounts=externalExamples.reduce((counts,example)=>{
  const key=example.task+"/"+example.language+"/"+example.variant;
  counts[key]=(counts[key]??0)+1;
  return counts;
},{});
const externalPairs=new Set(Object.keys(externalLanguageVariantCounts));
const externalLanguages=[...new Set([...externalPairs].map(pair=>pair.split("/")[0]))].sort();
const externalVariantTags=[...new Set([...externalPairs].map(pair=>pair.slice(pair.indexOf("/")+1)))].sort();
const missingExternalLanguages=targetLanguages.filter(language=>!externalLanguages.includes(language));
const missingExternalVariantTags=targetVariantTags.filter(tag=>!externalVariantTags.includes(tag));
for(const example of externalExamples){
  const allowed=TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[example.language];
  if(!allowed||!allowed.includes(example.variant)){
    throw new Error("El paquete externo contiene un par idioma-variante fuera del catálogo exacto: "+example.language+"/"+example.variant);
  }
}
const missingTrainingVariants=targetVariantTags.filter(tag=>!trainingVariants.has(tag));
if(targetLanguages.length!==30||targetVariantTags.length!==97)throw new Error("El catálogo objetivo debe conservar 30 idiomas y 97 tags.");
if(trainingLanguages.size!==30||trainingVariants.size<30||calibrationLanguages.size!==30||
  calibrationVariants.size!==97||evaluationLanguages.size!==30||evaluationVariants.size!==97){
  throw new Error("DATA-77 no acredita cobertura train/calibration/test de 30 idiomas y 97 tags.");
}
// DATA-77 consists of independent writings. Only compare history strategies
// when the admitted training partition actually contains prior continuity spans.
// Otherwise train the recent-tail baseline and explicitly mark the ablation N/A.
const continuityTrainingExamples=trainingForModel.filter(example=>example.continuity).length;
const continuityGroups=new Set(trainingForModel.filter(example=>example.continuity)
  .map(example=>example.continuity.continuityId)).size;
const continuityExamplesWithPrior=trainingForModel.filter(example=>{
  const current=example.continuity;
  if(!current)return false;
  return trainingForModel.some(other=>{
    const prior=other.continuity;
    if(!prior||prior.continuityId!==current.continuityId||other===example)return false;
    return prior.sequenceIndex<current.sequenceIndex ||
      (prior.sequenceIndex===current.sequenceIndex&&current.sequenceOffset!==undefined&&
       prior.sequenceOffset!==undefined&&prior.sequenceOffset<current.sequenceOffset);
  });
}).length;
const contextSamplingExperimentEligible=continuityExamplesWithPrior>0;
// Keep the established global exponent after the per-task override experiment
// reduced macro-F1 and balanced accuracy. Only checkpoint/threshold selection
// changes in this iteration, and those decisions use calibration data only.
const candidateContextSamplingProfiles=contextSamplingExperimentEligible
  ? [
      {name:"recent-tail-v1",priorContextSamplingStrategy:"recent-tail-v1"},
      {name:"global-plus-recent-v2",priorContextSamplingStrategy:"global-plus-recent-v2"}
    ]
  : [{name:"recent-tail-v1",priorContextSamplingStrategy:"recent-tail-v1"}];
const candidateEpochs=candidateContextSamplingProfiles.map(()=>2);
const totalCandidateEpochs=candidateEpochs.reduce((sum,epochs)=>sum+epochs,0);
const safeMaxTokens=calculateNarrativeNeuralTrainingMaxTokens({
  trainingExamples:trainingForModel.length,
  tokenSize:24,
  hiddenSize:16,
  candidateEpochs,
  maxOperations:NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,
  targetMaxTokens:96,
  minimumMaxTokens:32
});
const configs=candidateContextSamplingProfiles.map((profile,index)=>({
  tokenSize:24,hiddenSize:16,maxTokens:safeMaxTokens,epochs:candidateEpochs[index],learningRate:0.025,
  seed:3012026,gradientClipNorm:1000,classLossWeightExponent:0.5,
  priorContextSamplingStrategy:profile.priorContextSamplingStrategy,
  ...(profile.classLossWeightExponentByTask
    ? {classLossWeightExponentByTask:profile.classLossWeightExponentByTask} : {})
}));
const candidates=[];let selected;
for(const config of configs){
  const candidate=NarrativeNeuralSequenceEngine.train(trainingForModel,config);
  const preThresholdMetrics=candidate.evaluate(calibrationSupported,"calibration");
  const calibratedCandidate=candidate.calibrateDecisionThresholds(
    calibrationSupported,
    training.filter(example=>example.provenance.origin==="project-original")
  );
  const metrics=calibratedCandidate.evaluate(calibrationSupported,"calibration");
  const calibrationScore=scoreNarrativeNeuralCalibration(metrics);
  const trainingSampling=calibratedCandidate.exportArtifact().training;
  candidates.push({config,engine:calibratedCandidate,metrics,preThresholdMetrics,calibrationScore});
  if(!selected||compareNarrativeNeuralCalibrationScores(calibrationScore,selected.calibrationScore)>0){
    selected={engine:calibratedCandidate,metrics,preThresholdMetrics,calibrationScore,config};
  }
  // The global-plus-recent ablation is informative only if the control
  // actually truncates prior history. Otherwise both strategies receive the
  // same complete context and the second training run is a no-op comparison.
  if(config.priorContextSamplingStrategy==="recent-tail-v1" &&
      trainingSampling.sampledPriorContextExamples===0) break;
}
if(!selected)throw new Error("No se pudo seleccionar un RNN mediante la partición validation.");
const preThresholdCalibrationMetrics=selected.preThresholdMetrics;
const engine=selected.engine;
const thresholdFitCalibrationMetrics=selected.metrics;
const candidateTestMetrics=candidates.map(candidate=>({
  ...candidate,
  testMetrics:candidate.engine.evaluate(evaluationSupported,"test")
}));
const selectedCandidate=candidateTestMetrics.find(candidate=>candidate.engine===engine);
if(!selectedCandidate)throw new Error("El candidato seleccionado no tiene evaluación test.");
const metrics=selectedCandidate.testMetrics;
for(const task of tasks)if(!metrics.byTask[task]||metrics.byTask[task].examples===0)throw new Error("Evaluación vacía para "+task);
if(Object.keys(metrics.byLanguage).length!==30||Object.keys(metrics.byVariant).length!==trainingVariants.size)throw new Error("El test puntuado no cubre exactamente los pares idioma/variante entrenados.");
const unsupportedEvaluationPairs=[...new Set(evaluationUnsupported.map(x=>x.language+"/"+x.variant))].sort();
for(const pair of unsupportedEvaluationPairs){const [language,variant]=pair.split("/");if(selectNarrativeNeuralSequenceEngineForDocument([engine],language,variant)!==undefined)throw new Error("El motor no se abstiene ante la variante no entrenada "+pair);}
const discriminationByTask = evaluation => Object.fromEntries(tasks.map(task => {
  const item=evaluation.byTask[task];
  const positive=item.byLabel["signal-present"];
  const prevalence=positive.support/item.examples;
  return [task,{
    examples:item.examples,
    positiveSupport:positive.support,
    positivePrevalence:prevalence,
    positivePrecision:positive.precision,
    positiveRecall:positive.recall,
    positiveF1:positive.precision+positive.recall===0?0:
      2*positive.precision*positive.recall/(positive.precision+positive.recall),
    positiveF2:positive.precision+positive.recall===0?0:
      5*positive.precision*positive.recall/(4*positive.precision+positive.recall),
    precisionLift:positive.precision-prevalence,
    balancedAccuracy:item.balancedAccuracy
  }];
}));
const calibrationDiscriminationByTask=discriminationByTask(thresholdFitCalibrationMetrics);
const evaluationDiscriminationByTask=discriminationByTask(metrics);
const contextSamplingAblationTestByCandidate=candidateTestMetrics.map(candidate=>({
  name:candidate.config.priorContextSamplingStrategy,
  selectedByCalibration:candidate.engine===engine,
  priorContextSamplingStrategy:candidate.config.priorContextSamplingStrategy,
  calibrationScore:candidate.calibrationScore,
  trainingSampling:{
    sampledExamples:candidate.engine.exportArtifact().training.sampledExamples,
    sampledPriorContextExamples:candidate.engine.exportArtifact().training.sampledPriorContextExamples,
    sampledCurrentTextExamples:candidate.engine.exportArtifact().training.sampledCurrentTextExamples,
    totalPriorContextTokens:candidate.engine.exportArtifact().training.totalPriorContextTokens,
    retainedPriorContextTokens:candidate.engine.exportArtifact().training.retainedPriorContextTokens,
    averageTokenCoverage:candidate.engine.exportArtifact().training.averageTokenCoverage
  },
  optimizer:{
    gradientClipNorm:candidate.engine.exportArtifact().training.gradientClipNorm,
    gradientClippedSteps:candidate.engine.exportArtifact().training.gradientClippedSteps,
    meanGradientNorm:candidate.engine.exportArtifact().training.meanGradientNorm,
    maximumGradientNorm:candidate.engine.exportArtifact().training.maximumGradientNorm,
    trainingSteps:candidate.engine.exportArtifact().training.examplesSeen*candidate.engine.exportArtifact().training.epochs
  },
  test:discriminationByTask(candidate.testMetrics),
  testByTaskLanguageVariant:Object.fromEntries(Object.entries(candidate.testMetrics.byTaskLanguageVariant).map(([key,metric])=>{
    const positive=metric.byLabel["signal-present"]??{support:0,predicted:0,precision:0,recall:0,f1:0};
    return [key,{examples:metric.examples,macroF1:metric.macroF1,balancedAccuracy:metric.balancedAccuracy,
      positiveSupport:positive.support,positivePredicted:positive.predicted,
      positivePrecision:positive.precision,positiveRecall:positive.recall,positiveF1:positive.f1}];
  })),
  testByLanguageVariant:Object.fromEntries(Object.entries(candidate.testMetrics.byLanguageVariant).map(([key,metric])=>
    [key,{examples:metric.examples,accuracy:metric.accuracy}]))
}));
// Build and train a separate recurrent retrieval model from ordered paragraphs
// in DATA-77. It uses project-original weak labels only; test/calibration works
// remain disjoint and are never used to update recurrent weights.
const memoryDataset=buildNarrativeNeuralWeakMemoryRetrievalRecords(projectExamples,{
  allowProjectOriginalWeakLabels:true
});
const memoryTrainRecords=memoryDataset.records.filter(record=>record.split==="train");
const memoryTrainingPositiveQueries=memoryTrainRecords.filter(record=>record.answerable).length;
const memoryTrainingUnanswerableQueries=memoryTrainRecords.filter(record=>!record.answerable).length;
const memoryTrainingPairExamples=memoryTrainRecords.reduce((sum,record)=>sum+record.fragments.length,0);
const memoryTrainingConfig=Object.freeze({
  epochs:8,retrievalLearningRate:0.005,encoderLearningRate:0.0001,gradientClipNorm:5,bpttTokens:256,seed:301214,
  labelSource:"project-original-weak-lexical-anchor",
  queryUnit:"ordered-paragraph-or-dialogue-turn",
  thresholdCalibration:"query-level-positive-f2-negative-f1",
  candidatePolicy:"positive-same-work-prior;negative-same-work-or-cross-work-matched-split-language-variant",
  trainingSplitOnly:true,
  calibrationUsedOnlyForThreshold:true,testUsedForGradientUpdates:false
});
let memoryTraining=null;
if(memoryTrainRecords.length>=2&&memoryTrainingPositiveQueries>0&&
   memoryDataset.records.some(record=>record.split==="calibration")&&
   memoryDataset.records.some(record=>record.split==="test")){
  memoryTraining=trainNarrativeNeuralJointMemory(engine,memoryDataset.records,{
    allowWeakLabels:true,
    retrieval:{epochs:memoryTrainingConfig.epochs,learningRate:memoryTrainingConfig.retrievalLearningRate,seed:memoryTrainingConfig.seed,allowWeakLabels:true},
    encoder:{learningRate:memoryTrainingConfig.encoderLearningRate,gradientClipNorm:memoryTrainingConfig.gradientClipNorm,
      bpttTokens:memoryTrainingConfig.bpttTokens,allowWeakLabels:true}
  });
}
let memoryClassificationRefresh=null;
let memoryClassificationEngine=null;
let memoryClassificationTest=null;
let memoryClassificationCalibration=null;
let memoryHeadTrainingExamples=null;
if(memoryTraining){
  // The generic memory label stream has only ten positive examples in this
  // DATA-77 split. Replace that head's supervision with train-only query /
  // candidate evidence pairs generated from the same original works.
  const sourceByWork=new Map(projectExamples.filter(example=>example.provenance.origin==="project-original")
    .map(example=>[example.provenance.workId,example]));
  const buildMemoryPairHeadExamples=(records,split,purpose)=>records.flatMap(record=>{
    // A single example must never merge candidate text from one work with a
    // query from another: retain same-work evidence pairs only.
    const sameWorkFragments=record.fragments.filter(fragment=>(fragment.sourceWorkId??record.workId)===record.workId);
    return sameWorkFragments.map(fragment=>{
      const sourceWorkId=fragment.sourceWorkId??record.workId;
      const source=sourceByWork.get(sourceWorkId);
      if(!source)throw new Error("No existe procedencia original para memoria "+split+": "+sourceWorkId);
      return {
        id:"memory-pair-head:"+split+":"+record.queryId+":"+fragment.fragmentId,
        task:"memory",
        text:fragment.text+" [QUERY] "+record.query.text,
        label:fragment.answer?"signal-present":"signal-absent",
        language:record.language,variant:record.variant,
        provenance:{
          origin:"project-original",sourceId:source.provenance.sourceId,workId:sourceWorkId,
          release:source.provenance.release,licenseId:source.provenance.licenseId,
          rightsVerified:source.provenance.rightsVerified,rightsEvidenceUrl:source.provenance.rightsEvidenceUrl,
          purpose,split
        }
      };
    });
  });
  const memoryPairHeadExamples=buildMemoryPairHeadExamples(memoryTrainRecords,"train","training");
  const memoryPairCalibrationExamples=buildMemoryPairHeadExamples(
    memoryDataset.records.filter(record=>record.split==="calibration"),"calibration","calibration");
  const memoryPairTestExamples=buildMemoryPairHeadExamples(
    memoryDataset.records.filter(record=>record.split==="test"),"test","evaluation");
  for(const [name,rows] of [["train",memoryPairHeadExamples],["calibration",memoryPairCalibrationExamples],["test",memoryPairTestExamples]]){
    if(!rows.some(example=>example.label==="signal-present")||!rows.some(example=>example.label==="signal-absent")){
      throw new Error("La memoria necesita pares positivos y negativos originales en "+name+".");
    }
  }
  memoryHeadTrainingExamples=[
    ...trainingForModel.filter(example=>example.task!=="memory"),
    ...memoryPairHeadExamples
  ];
  const memoryPairLabelCounts=memoryPairHeadExamples.reduce((counts,example)=>{
    const key=example.task+":"+example.label;counts[key]=(counts[key]??0)+1;return counts;
  },{});
  const calibrationForHeadRefresh=[
    ...calibrationSupported.filter(example=>example.task!=="memory"),
    ...memoryPairCalibrationExamples
  ];
  const testForHeadRefresh=[
    ...evaluationSupported.filter(example=>example.task!=="memory"),
    ...memoryPairTestExamples
  ];
  // Keep the retrieval encoder isolated from the eight-head classifier encoder.
  // Joint retrieval BPTT updates memoryTraining.encoder; reusing it for classification
  // silently changes all seven frozen heads' representations. Refresh memory on the
  // original classifier encoder so seven task predictions remain byte-for-byte stable.
  const baselineHeadRefreshTest=engine.evaluate(testForHeadRefresh,"test");
  const memoryClassWeightCandidates=[];
  for(const exponent of [0.5,0.75,1.0]){
    const refreshed=engine.retrainClassificationHeads(memoryHeadTrainingExamples,{
      epochs:12,learningRate:0.02,gradientClipNorm:5,seed:301215,resetTasks:["memory"],
      skipTasks:["character","event","dialogue","reference","temporal","causal","coherence"],
      epochsByTask:{memory:12},learningRateByTask:{memory:0.02},
      classLossWeightExponentByTask:{memory:exponent}
    });
    const calibrated=refreshed.engine.calibrateDecisionThresholds(
      calibrationForHeadRefresh,memoryHeadTrainingExamples,["memory"]
    );
    const calibrationMetrics=calibrated.evaluate(calibrationForHeadRefresh,"calibration");
    const calibrationScore=scoreNarrativeNeuralCalibration(calibrationMetrics);
    memoryClassWeightCandidates.push({exponent,refreshed,engine:calibrated,calibrationMetrics,calibrationScore});
  }
  const selectedMemoryClassWeight=memoryClassWeightCandidates.reduce((best,candidate)=>
    !best||compareNarrativeNeuralCalibrationScores(candidate.calibrationScore,best.calibrationScore)>0
      ?candidate:best,undefined);
  if(!selectedMemoryClassWeight)throw new Error("No se pudo seleccionar el peso de clase de memoria con calibration.");
  const refreshed=selectedMemoryClassWeight.refreshed;
  memoryClassificationEngine=selectedMemoryClassWeight.engine;
  memoryClassificationCalibration=selectedMemoryClassWeight.calibrationMetrics;
  memoryClassificationTest=memoryClassificationEngine.evaluate(testForHeadRefresh,"test");
  const nonMemoryTasks=tasks.filter(task=>task!=="memory");
  let nonMemoryPredictionParityExamples=0;
  for(const example of testForHeadRefresh){
    if(example.task==="memory")continue;
    const before=engine.predict(example.task,example.text);
    const after=memoryClassificationEngine.predict(example.task,example.text);
    if(JSON.stringify(before)!==JSON.stringify(after)){
      throw new Error("La actualización de memoria alteró una predicción individual de "+example.task+".");
    }
    nonMemoryPredictionParityExamples++;
  }
  if(nonMemoryPredictionParityExamples<=0){
    throw new Error("No existen predicciones individuales para verificar la paridad de las siete tareas.");
  }
  if(memoryClassificationEngine.encoderModelVersion!==engine.encoderModelVersion||
      nonMemoryTasks.some(task=>
        memoryClassificationTest.byTask[task].accuracy!==baselineHeadRefreshTest.byTask[task].accuracy||
        memoryClassificationTest.byTask[task].macroF1!==baselineHeadRefreshTest.byTask[task].macroF1||
        memoryClassificationTest.byTask[task].balancedAccuracy!==baselineHeadRefreshTest.byTask[task].balancedAccuracy||
        (memoryClassificationTest.byTask[task].byLabel["signal-present"]?.recall??0)!==
          (baselineHeadRefreshTest.byTask[task].byLabel["signal-present"]?.recall??0))){
    throw new Error("El refresco de memoria alteró el encoder o las métricas de una tarea no objetivo.");
  }
  if(memoryTraining.encoder.encoderModelVersion===memoryClassificationEngine.encoderModelVersion){
    throw new Error("La recuperación y el clasificador deben conservar encoders independientes.");
  }
  memoryClassificationRefresh=Object.freeze({
    status:"completed",encoderFrozen:refreshed.report.encoderFrozen,
    classificationEncoderUnchanged:true,retrievalEncoderIsolated:true,
    nonMemoryPredictionParity:true,nonMemoryPredictionParityExamples,
    classificationEncoderModelVersion:memoryClassificationEngine.encoderModelVersion,
    retrievalEncoderModelVersion:memoryTraining.encoder.encoderModelVersion,
    training:refreshed.report,
    classLossWeightSelection:Object.freeze({
      split:"calibration-only",
      candidates:memoryClassWeightCandidates.map(candidate=>({
        exponent:candidate.exponent,
        macroTaskPositiveF2:candidate.calibrationScore.macroTaskPositiveF2,
        macroTaskPositiveRecall:candidate.calibrationScore.macroTaskPositiveRecall,
        macroTaskBalancedAccuracy:candidate.calibrationScore.macroTaskBalancedAccuracy,
        memoryPositivePrecision:candidate.calibrationMetrics.byTask.memory.byLabel["signal-present"].precision,
        memoryPositiveRecall:candidate.calibrationMetrics.byTask.memory.byLabel["signal-present"].recall,
        memoryMacroF1:candidate.calibrationMetrics.byTask.memory.macroF1,
        memoryBalancedAccuracy:candidate.calibrationMetrics.byTask.memory.balancedAccuracy
      })),
      selectedExponent:selectedMemoryClassWeight.exponent,
      selectedArtifactExponent:memoryClassificationEngine.exportArtifact().training.classLossWeightExponentByTask.memory,
      testUsedForSelection:false
    }),
    memoryPairTrainingExamples:memoryPairHeadExamples.length,
    memoryPairCalibrationExamples:memoryPairCalibrationExamples.length,
    memoryPairTestExamples:memoryPairTestExamples.length,
    memoryPairCrossWorkPairsExcluded:memoryTrainingPairExamples-memoryPairHeadExamples.length,
    memoryPairLabelCounts,
    memoryPairLanguageVariants:[...new Set(memoryPairHeadExamples.map(example=>example.language+"/"+example.variant))].sort(),
    memoryPairLanguageCount:new Set(memoryPairHeadExamples.map(example=>example.language)).size,
    memoryPairVariantCount:new Set(memoryPairHeadExamples.map(example=>example.language+"/"+example.variant)).size,
    memoryHeadSupervision:"project-original-train-same-work-query-candidate-pairs",
    memoryPairSameWorkOnly:true,
    thresholdsCalibratedOn:"calibration-only",
    thresholdsCalibratedTasks:["memory"],
    calibrationByTask:memoryClassificationCalibration.byTask,
    calibrationScore:scoreNarrativeNeuralCalibration(memoryClassificationCalibration),
    calibrationMetricsAreInSample:true,
    testUsedForTraining:false,testUsedForThresholdSelection:false,
    baselineTestByTask:baselineHeadRefreshTest.byTask,
    refreshedTestByTask:memoryClassificationTest.byTask,
    pairedDeltaByTask:Object.fromEntries(tasks.map(task=>[task,{
      accuracy:memoryClassificationTest.byTask[task].accuracy-baselineHeadRefreshTest.byTask[task].accuracy,
      macroF1:memoryClassificationTest.byTask[task].macroF1-baselineHeadRefreshTest.byTask[task].macroF1,
      balancedAccuracy:memoryClassificationTest.byTask[task].balancedAccuracy-baselineHeadRefreshTest.byTask[task].balancedAccuracy,
      positiveRecall:(memoryClassificationTest.byTask[task].byLabel["signal-present"]?.recall??0)-
        (baselineHeadRefreshTest.byTask[task].byLabel["signal-present"]?.recall??0)
    }]))
  });
}
// The retrieval artifact must stay paired with its jointly adapted encoder. The
// separately refreshed classification checkpoint retains the original classifier encoder.
const memoryEncoderArtifact=memoryTraining?.encoder.exportArtifact()??null;
const memoryClassifierArtifact=memoryClassificationEngine?.exportArtifact()??null;
const memoryRetrievalArtifact=memoryTraining?.retrieval.exportArtifact()??null;
let memoryRuntimeArtifactCompatible=false;
if(memoryEncoderArtifact&&memoryRetrievalArtifact){
  const loadedMemoryRuntime=loadNarrativeNeuralJointMemory(memoryEncoderArtifact,memoryRetrievalArtifact);
  memoryRuntimeArtifactCompatible=loadedMemoryRuntime.encoder.encoderModelVersion===memoryRetrievalArtifact.encoderModelVersion;
}
const memoryTrainingReport=memoryTraining?Object.freeze({
  runtimeArtifactCompatibility:memoryRuntimeArtifactCompatible,
  ...memoryDataset.report,
  status:memoryTraining.report.status,
  trainingPositiveQueries:memoryTrainingPositiveQueries,
  trainingUnanswerableQueries:memoryTrainingUnanswerableQueries,
  trainingPairExamples:memoryTrainingPairExamples,
  trainingConfig:memoryTrainingConfig,
  labelQuality:memoryTraining.report.labelQuality,
  goldEvaluation:memoryTraining.report.goldEvaluation,
  productionEligible:memoryTraining.report.productionEligible,
  trainingQueries:memoryTraining.report.trainingQueries,
  calibrationQueries:memoryTraining.report.calibrationQueries,
  testQueries:memoryTraining.report.testQueries,
  initialEncoderModelVersion:memoryTraining.report.initialEncoderModelVersion,
  updatedEncoderModelVersion:memoryTraining.report.updatedEncoderModelVersion,
  classificationHeads:memoryTraining.report.classificationHeads,
  classificationHeadRefresh:memoryClassificationRefresh,
  initialRetrievalTrainingLoss:memoryTraining.report.initialRetrievalTrainingLoss,
  finalRetrievalTrainingLoss:memoryTraining.report.finalRetrievalTrainingLoss,
  encoderUpdate:memoryTraining.report.encoderUpdate,
  baselineNoAnswerThreshold:memoryTraining.report.baselineNoAnswerThreshold,
  noAnswerThreshold:memoryRetrievalArtifact.noAnswerThreshold,
  calibrationThresholdFit:memoryTraining.report.calibrationThresholdFit,
  calibrationMetricsAreInSample:memoryTraining.report.calibrationMetricsAreInSample,
  baselineCalibration:memoryTraining.report.baselineCalibration,
  calibration:memoryTraining.report.calibration,
  baselineTest:memoryTraining.report.baselineTest,
  test:memoryTraining.report.test,
  pairedTestDelta:memoryTraining.report.pairedTestDelta
}):Object.freeze({
  ...memoryDataset.report,status:"not-applicable-insufficient-positive-train-memory-queries",runtimeArtifactCompatibility:false,classificationHeadRefresh:{status:"not-run-insufficient-memory-training"},
  trainingPositiveQueries:memoryTrainingPositiveQueries,
  trainingUnanswerableQueries:memoryTrainingUnanswerableQueries,
  trainingPairExamples:memoryTrainingPairExamples,
  trainingConfig:memoryTrainingConfig,
  labelQuality:"weak-label",goldEvaluation:false,productionEligible:false
});
const model=engine.exportArtifact();
// Reconcile source-level train labels with the labels actually consumed by the
// neural engine. External weak labels must never disappear silently between
// rights admission, split selection, and model fitting.
const countTrainingLabels=rows=>rows.reduce((counts,example)=>{
  const key=example.task+":"+example.label;
  counts[key]=(counts[key]??0)+1;
  return counts;
},{});
const projectOriginalTrainingLabelCounts=countTrainingLabels(
  training.filter(example=>example.provenance.origin==="project-original")
);
const externalTrainingLabelCounts=countTrainingLabels(
  externalExamples.filter(example=>example.provenance.origin==="external-corpus"&&
    example.provenance.split==="train")
);
const expectedSourceTrainingLabelCounts={...projectOriginalTrainingLabelCounts};
for(const [key,count] of Object.entries(externalTrainingLabelCounts)){
  expectedSourceTrainingLabelCounts[key]=(expectedSourceTrainingLabelCounts[key]??0)+count;
}
const observedTrainingLabelCounts=countTrainingLabels(training);
const augmentedTrainingLabelCounts=countTrainingLabels(trainingForModel);
const augmentedLabelExampleCount = sumCounts(augmentedTrainingLabelCounts);
if (augmentedLabelExampleCount !== trainingForModel.length) {
  throw new Error("El inventario de etiquetas no coincide con el total de ejemplos aumentados.");
}
const weakWindowLabelCounts=countTrainingLabels(
  trainingForModel.filter(example=>example.id.includes(":weak-window:"))
);
const sourceLabelKeys=new Set([
  ...Object.keys(expectedSourceTrainingLabelCounts),
  ...Object.keys(observedTrainingLabelCounts)
]);
for(const key of sourceLabelKeys){
  const expected=expectedSourceTrainingLabelCounts[key]??0;
  const observed=observedTrainingLabelCounts[key]??0;
  if(expected!==observed){
    throw new Error("Discrepancia de etiquetas fuente train por tarea/clase en "+key+
      ": esperado="+expected+", split="+observed+
      ". No se publica un checkpoint con ejemplos externos omitidos o reclasificados.");
  }
}
const consumedLabelKeys=new Set([
  ...Object.keys(augmentedTrainingLabelCounts),
  ...Object.keys(model.training.labelCounts)
]);
for(const key of consumedLabelKeys){
  const augmented=augmentedTrainingLabelCounts[key]??0;
  const consumed=model.training.labelCounts[key]??0;
  if(augmented!==consumed){
    throw new Error("Discrepancia entre ejemplos aumentados y motor por tarea/clase en "+key+
      ": ventanas="+augmented+", motor="+consumed+
      ". No se publica un checkpoint con ejemplos omitidos o reclasificados.");
  }
}
if(weakEvidenceAugmentation.addedExamples!==Object.values(weakWindowLabelCounts).reduce((sum,count)=>sum+count,0)){
  throw new Error("El total de ventanas de evidencia no coincide con el inventario por tarea/clase.");
}
if (model.training.examplesSeen !== trainingForModel.length ||
    sumCounts(model.training.labelCounts) !== trainingForModel.length ||
    sumCounts(augmentedTrainingLabelCounts) !== trainingForModel.length) {
  throw new Error("El motor no consumió exactamente todos los ejemplos aumentados reconciliados.");
}
const positiveClassSupportByTask=Object.fromEntries(tasks.map(task=>[task,{
  trainingPositive:trainingForModel.filter(x=>x.task===task&&x.label==="signal-present").length,
  trainingPositiveOriginal:training.filter(x=>x.task===task&&x.label==="signal-present").length,
  trainingNegative:trainingForModel.filter(x=>x.task===task&&x.label==="signal-absent").length,
  calibrationPositive:calibrationSupported.filter(x=>x.task===task&&x.label==="signal-present").length,
  evaluationPositive:evaluationSupported.filter(x=>x.task===task&&x.label==="signal-present").length
}]));
const positiveClassSupportByTaskLanguageVariant=Object.fromEntries(tasks.flatMap(task=>{
  const pairs=[...new Set([...training,...calibrationSupported,...evaluationSupported]
    .filter(example=>example.task===task)
    .map(example=>example.language+"/"+example.variant))].sort();
  return pairs.map(pair=>{
    const [language,variant]=pair.split("/");
    const summarize=rows=>{
      const selected=rows.filter(example=>example.task===task&&example.language===language&&example.variant===variant);
      return {
        total:selected.length,
        positive:selected.filter(example=>example.label==="signal-present").length,
        negative:selected.filter(example=>example.label==="signal-absent").length
      };
    };
    return [task+"/"+pair,{
      training:summarize(trainingForModel),
      calibration:summarize(calibrationSupported),
      evaluation:summarize(evaluationSupported)
    }];
  });
}));
const calibrationPositiveSupportReadyByTask=Object.fromEntries(tasks.map(task=>[
  task,calibrationSupported.filter(example=>example.task===task&&example.label==="signal-present").length>=5
]));
const report={
  schemaVersion:"2.5.0",model:model.architecture,modelVersion:model.version,
  sourceDataset:externalExamples.length?"DATA-77 + AREA2-ADMITTED-EXTERNAL-NARRATIVE":"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
  sourceRelease:externalExamples.length?"DATA-77-1940 + external-manifest-pinned":"DATA-77-1940",
  externalExamples:externalExamples.length,
  externalSourceCount:new Set(externalExamples.map(x=>x.provenance.sourceId)).size,
  externalWorkCount:new Set(externalExamples.map(x=>x.provenance.workId)).size,
  externalAnnotationCounts:externalExamples.reduce((counts,x)=>{const status=x.annotationProvenance.status;counts[status]=(counts[status]??0)+1;return counts;},{}),
  externalExamplesByTask:externalExamples.reduce((counts,x)=>{counts[x.task]=(counts[x.task]??0)+1;return counts;},{}),
  externalTrainingExamplesByTaskAndLabel:externalTrainingLabelCounts,
  projectOriginalTrainingExamplesByTaskAndLabel:projectOriginalTrainingLabelCounts,
  trainingExamplesByTaskAndLabel:observedTrainingLabelCounts,
  augmentedTrainingExamplesByTaskAndLabel:augmentedTrainingLabelCounts,
  weakEvidenceWindowsAdded:weakEvidenceAugmentation.addedExamples,
  weakEvidenceWindowsByTaskAndLabel:weakWindowLabelCounts,
  externalExamplesByTaskAndLabel:externalExamples.reduce((counts,x)=>{
    const key=x.task+":"+x.label;
    counts[key]=(counts[key]??0)+1;
    return counts;
  },{}),
  externalExamplesBySplit:externalExamples.reduce((counts,x)=>{counts[x.provenance.split]=(counts[x.provenance.split]??0)+1;return counts;},{}),
  externalExamplesByLanguageVariant:externalLanguageVariantCounts,
  externalExamplesByTaskLanguageVariant:externalTaskLanguageVariantCounts,
  externalCoverage:{
    targetBaseLanguages:targetLanguages.length,
    representedBaseLanguages:externalLanguages.length,
    representedLanguages:externalLanguages,
    missingBaseLanguages:missingExternalLanguages,
    targetVariantTags:targetVariantTags.length,
    representedExactVariantTags:externalVariantTags.length,
    representedVariantTags:externalVariantTags,
    missingVariantTags:missingExternalVariantTags,
    representedExactLanguageVariantPairs:externalPairs.size,
    coveragePercentByExactVariantTag:targetVariantTags.length
      ? externalVariantTags.length/targetVariantTags.length*100 : 0,
    interpretation:"Coverage is counted only from admitted external examples with exact catalog language/variant pairs; project-original DATA-77 coverage is reported separately."
  },
  externalEvaluationExamples:externalExamples.filter(x=>x.provenance.split==="test").length,
  externalSourceManifests:[...new Map(externalExamples.map(x=>[JSON.stringify([x.provenance.sourceId,x.provenance.workId]),{
    sourceId:x.provenance.sourceId,workId:x.provenance.workId,provider:x.rightsManifest.provider,
    title:x.rightsManifest.title,authorOrRightsholder:x.rightsManifest.authorOrRightsholder,
    sourceUrl:x.rightsManifest.sourceUrl,release:x.rightsManifest.release,
    textLicenseId:x.rightsManifest.textLicenseId,annotationLicenseId:x.rightsManifest.annotationLicenseId,
    checksumSha256:x.rightsManifest.checksumSha256,attributionRequired:x.rightsManifest.attributionRequired,
    attributionText:x.rightsManifest.attributionText,privacyReviewMethod:x.rightsManifest.privacyReview.method,
    annotationMethod:x.annotationProvenance.method
  }])).values()],
  externalAdmissionReport,
  documentsRead:docs.length,originalPartitionCounts,trainingSplitStrategy:"variant-and-weak-positive-stratified-development-validation-v3; train-only original-text weak-evidence windows; test remains document-level and unchanged",
  trainingDocuments:new Set(trainingForModel.map(x=>x.provenance.workId)).size,calibrationDocuments:new Set(calibration.map(x=>x.provenance.workId)).size,
  evaluationDocuments:new Set(evaluation.map(x=>x.provenance.workId)).size,
  trainingExamples:trainingForModel.length,trainingExamplesOriginal:training.length,weakEvidenceWindowsAdded:weakEvidenceAugmentation.addedExamples,modelConsumedTrainingExamples:model.training.examplesSeen,augmentedLabelExampleCount,weakEvidenceWindowsByTask:weakEvidenceAugmentation.byTask,calibrationExamples:calibration.length,evaluationExamples:evaluation.length,
  calibrationScoredExamples:calibrationSupported.length,evaluationScoredExamples:evaluationSupported.length,
  trainingComputeBudget:{maxOperations:NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,selectedModelOperations:trainingForModel.length*selected.config.maxTokens*selected.config.hiddenSize*(selected.config.tokenSize+selected.config.hiddenSize)*selected.config.epochs,hyperparameterSelectionOperations:trainingForModel.length*selected.config.maxTokens*16*(24+16)*totalCandidateEpochs,maxTokens:selected.config.maxTokens,candidateCount:candidates.length,candidateEpochs:candidates.map(candidate=>candidate.config.epochs),candidateContextSamplingProfiles:candidates.map(candidate=>candidate.config.priorContextSamplingStrategy),contextSamplingAblation:"recent-tail-v1-vs-global-plus-recent-v2-only-when-prior-context-is-truncated",windowPolicy:"preserve-current-paragraph-where-possible-and-reserve-up-to-one-third-of-content-window-for-prior-context"},
  taskCounts:model.training.taskCounts,taskLabelCounts:model.training.labelCounts,
  positiveClassSupportByTask,positiveClassSupportByTaskLanguageVariant,calibrationPositiveSupportReadyByTask,calibrationMinimumPositiveSupport:5,
  calibrationDiscriminationByTask,evaluationDiscriminationByTask,
  taskDiagnosticReadiness:Object.fromEntries(tasks.map(task=>[task,diagnoseNarrativeNeuralTask(evaluationDiscriminationByTask[task])])),
  trainingLoss:model.training.finalTrainingLoss,
  trainingAccuracyWeakLabels:model.training.trainingAccuracy,trainingAccuracyByTaskWeakLabels:model.training.trainingAccuracyByTask,
  selectedHyperparameters:selected.config,
  hyperparameterSelectionObjective:"macro positive-class F2 and positive recall primary; macro balanced accuracy, balanced F1, macro F1, task accuracy and micro accuracy safeguards; calibration-only",
  classLossWeighting:{selectionBasis:"global-baseline-exponent-0.5; per-task-overrides-reverted-after-diagnostic-regression",
    overrideStatus:"disabled-after-lower-macro-f1-and-balanced-accuracy",exponent:model.training.classLossWeightExponent,
    exponentByTask:model.training.classLossWeightExponentByTask,maxRatio:model.training.classLossWeightMaxRatio,weights:model.training.classLossWeights},
  selectedCalibrationScore:selected.calibrationScore,
  hyperparameterCandidates:candidates.map(x=>({config:x.config,calibrationAccuracyWeakLabels:x.metrics.accuracy,
    preThresholdCalibrationAccuracyWeakLabels:x.preThresholdMetrics.accuracy,
    calibrationMacroTaskBalancedF1:x.calibrationScore.macroTaskBalancedF1,
    calibrationMacroTaskBalancedAccuracy:x.calibrationScore.macroTaskBalancedAccuracy,
    calibrationMacroTaskPositiveF2:x.calibrationScore.macroTaskPositiveF2,
    calibrationMacroTaskPositiveRecall:x.calibrationScore.macroTaskPositiveRecall,
    calibrationMacroTaskAccuracyWeakLabels:x.calibrationScore.macroTaskAccuracy,
    calibrationByTaskWeakLabels:x.metrics.byTask,calibrationByTaskLanguageVariantWeakLabels:x.metrics.byTaskLanguageVariant})),
  calibrationAccuracyWeakLabels:preThresholdCalibrationMetrics.accuracy,
  calibrationByTaskWeakLabels:preThresholdCalibrationMetrics.byTask,
  calibrationByTaskLanguageVariantWeakLabels:preThresholdCalibrationMetrics.byTaskLanguageVariant,
  decisionThresholdCalibration:{method:"per-task calibration-only recall-aware F2; macro-F1 and balanced accuracy safeguards; ties prefer recall",positiveClassFbeta:NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA,split:"calibration-only",
    thresholds:model.decisionThresholds,fitAccuracyWeakLabels:thresholdFitCalibrationMetrics.accuracy,
    fitByTaskWeakLabels:thresholdFitCalibrationMetrics.byTask,fitMetricsAreInSample:true},
  testMetricsReviewedForEngineeringDiagnostics:true,
  evaluationStatus:"development-diagnostic-not-final-independent-holdout",
  evaluationAccuracyWeakLabels:metrics.accuracy,evaluationByTaskWeakLabels:metrics.byTask,
  evaluationByTaskLanguageVariantWeakLabels:metrics.byTaskLanguageVariant,
  evaluationByLanguageWeakLabels:metrics.byLanguage,evaluationByVariantWeakLabels:metrics.byVariant,
  evaluationByLanguageVariantWeakLabels:metrics.byLanguageVariant,
  trainingCoverage:{languages:trainingLanguages.size,targetLanguages:targetLanguages.length,variants:trainingVariants.size,targetVariants:targetVariantTags.length,coveragePercent:trainingVariants.size/targetVariantTags.length*100,missingVariantTags:missingTrainingVariants,variantTags:[...trainingVariants].sort()},
  calibrationCoverage:{languages:calibrationLanguages.size,variants:calibrationVariants.size,targetVariants:targetVariantTags.length,coveragePercent:calibrationVariants.size/targetVariantTags.length*100},
  evaluationCoverage:{languages:evaluationLanguages.size,variants:evaluationVariants.size,targetVariants:targetVariantTags.length,coveragePercent:evaluationVariants.size/targetVariantTags.length*100},
  modelCalibrationCoverage:{languages:modelCalibrationLanguages.size,variants:modelCalibrationVariants.size,targetVariants:targetVariantTags.length,coveragePercent:modelCalibrationVariants.size/targetVariantTags.length*100},
  modelEvaluationCoverage:{languages:modelEvaluationLanguages.size,variants:modelEvaluationVariants.size,targetVariants:targetVariantTags.length,coveragePercent:modelEvaluationVariants.size/targetVariantTags.length*100},
  evaluationScope:"accuracy is scored only on exact language/variant pairs present in the training checkpoint; other variants are not scored",
  untrainedVariantAbstention:{unsupportedVariantTags:unsupportedEvaluationPairs.length,evaluationExamples:evaluationUnsupported.length,pairs:unsupportedEvaluationPairs,policy:"selectNarrativeNeuralSequenceEngineForDocument returns undefined; inference abstains"},
  optimizer:{algorithm:"online-sgd-global-l2-gradient-clipping-v1",
    gradientClipNorm:model.training.gradientClipNorm,
    gradientClippedSteps:model.training.gradientClippedSteps,
    meanGradientNorm:model.training.meanGradientNorm,
    maximumGradientNorm:model.training.maximumGradientNorm,
    trainingSteps:model.training.examplesSeen*model.training.epochs},
  continuityTrainingExamples,
  continuityGroups,
  continuityExamplesWithPrior,
  continuityUnit:"ordered-paragraph-or-dialogue-turn-within-one-original-document",
  memoryRetrieval:memoryTrainingReport,
  contextSamplingAblationProtocol:{
    status:candidates.length>1?"compared":contextSamplingExperimentEligible?"not-applicable-no-prior-context-truncation":"not-applicable-no-prior-context",
    parameter:"priorContextSamplingStrategy",
    candidates:candidates.map(candidate=>candidate.config.priorContextSamplingStrategy),
    sharedSeed:3012026,
    selectionSplit:"calibration",
    testUsedForSelection:false,
    continuityTrainingExamples,
    continuityGroups,
    continuityExamplesWithPrior,
    trainingExamples:trainingForModel.length,
    calibrationExamples:calibrationSupported.length,
    testExamples:evaluationSupported.length
  },
  contextSamplingAblationTestByCandidate,
  sequence:{maxTokens:model.maxTokens,sampling:"uniform-ordered-document-wide",samplingVersion:"uniform-stride-v1",
    priorContextSamplingStrategy:model.training.priorContextSamplingStrategy,
    sampledTrainingExamples:model.training.sampledExamples,
    sampledPriorContextExamples:model.training.sampledPriorContextExamples,
    sampledCurrentTextExamples:model.training.sampledCurrentTextExamples,
    totalPriorContextTokens:model.training.totalPriorContextTokens,
    retainedPriorContextTokens:model.training.retainedPriorContextTokens,
    averageTokenCoverage:model.training.averageTokenCoverage,
    trainingWorkHashes:model.trainingWorkHashes.length},
  provenance:externalExamples.length?"mixed DATA-77 project-original and separately rights-reviewed external examples; annotation provenance remains separate":
    "project-created AI-assisted original writing; weak labels generated by versioned lexical rules",
  humanAuthored:externalExamples.length?null:false,
  humanAuthorshipDisclosure:externalExamples.length?"not-aggregated-across-mixed-sources":"project-original-ai-assisted",
  goldEvaluation:false,productionEligible:false,
  limitations:[
    "Las etiquetas DATA-77 son weak supervision léxica/estructural, no anotación humana ni gold.",
    "Validation se usa solo para selección de hiperparámetros; nunca entra al entrenamiento.",
    "Test se mantiene aislado por obra/documento y se evalúa una sola vez después de seleccionar el modelo.",
    "El entrenamiento cubre "+trainingVariants.size+"/"+targetVariantTags.length+" tags objetivo; los tags ausentes se abstienen aunque aparezcan en calibration/test.",
    "La memoria recurrente se entrena con fragmentos ordenados por párrafo dentro de cada escrito original; esto no equivale a continuidad entre capítulos de una obra extensa.",
    "La recuperación narrativa usa etiquetas débiles de anclaje léxico entre párrafos; no es adjudicación humana ni gold.",
    "La cabeza de recuperación adapta un codificador separado y deja invalidadas sus cabezas de clasificación originales; las ocho cabezas base permanecen en el modelo multitarea independiente.",
    "La ablación de muestreo solo se ejecuta si la estrategia de control realmente trunca contexto previo; el informe contabiliza por separado tokens y ejemplos previos retenidos y truncados.",
    "Las anotaciones externas requieren manifiesto de derechos por obra y procedencia de anotación independiente.",
    ...(externalAdmissionReport?.limitations??[]),
    ...(externalExamples.length?["Los ejemplos externos admitidos permanecen separados por obra y conservan procedencia; no se consideran gold humano."]:[]),
    "La arquitectura es una RNN Elman con BPTT y muestreo secuencial de documento; no es un transformer ni memoria ilimitada.",
    "Las métricas miden concordancia con etiquetas disponibles, no comprensión narrativa humana ni preparación para producción."
  ]
};
await mkdir(outputDir,{recursive:true,mode:privateArtifacts?0o700:0o755});
const modelPath=join(outputDir,"comprension30-neural-model.json");
const reportPath=join(outputDir,"comprension30-neural-training-report.json");
await writeFile(modelPath,JSON.stringify(model,null,2)+"\n",{mode:privateArtifacts?0o600:0o644});
await writeFile(reportPath,JSON.stringify(report,null,2)+"\n",{mode:externalExamples.length?0o600:0o644});
if(memoryEncoderArtifact&&memoryRetrievalArtifact){
  const memoryEncoderPath=join(outputDir,"comprension30-neural-memory-encoder.json");
  const memoryRetrievalPath=join(outputDir,"comprension30-neural-memory-retriever.json");
  const memoryClassifierPath=join(outputDir,"comprension30-neural-memory-classifier.json");
  await writeFile(memoryEncoderPath,JSON.stringify(memoryEncoderArtifact,null,2)+"\n",{mode:privateArtifacts?0o600:0o644});
  await writeFile(memoryRetrievalPath,JSON.stringify(memoryRetrievalArtifact,null,2)+"\n",{mode:privateArtifacts?0o600:0o644});
  if(memoryClassifierArtifact)await writeFile(memoryClassifierPath,JSON.stringify(memoryClassifierArtifact,null,2)+"\n",{mode:privateArtifacts?0o600:0o644});
  if(privateArtifacts){
    await chmod(memoryEncoderPath,0o600);await chmod(memoryRetrievalPath,0o600);
    if(memoryClassifierArtifact)await chmod(memoryClassifierPath,0o600);
  }
}
if(privateArtifacts){await chmod(modelPath,0o600);await chmod(reportPath,0o600);await chmod(outputDir,0o700);}
console.log(JSON.stringify({
  status:"trained-calibrated-and-evaluated",modelVersion:report.modelVersion,architecture:report.model,
  documents:docs.length,trainingExamples:report.trainingExamples,trainingExamplesOriginal:report.trainingExamplesOriginal,
  weakEvidenceWindowsAdded:report.weakEvidenceWindowsAdded,modelConsumedTrainingExamples:report.modelConsumedTrainingExamples,
  calibrationExamples:report.calibrationExamples,evaluationExamples:report.evaluationExamples,
  externalExamples:externalExamples.length,selectedHyperparameters:report.selectedHyperparameters,
  trainingLoss:report.trainingLoss,trainingAccuracyWeakLabels:report.trainingAccuracyWeakLabels,
  trainingAccuracyByTaskWeakLabels:report.trainingAccuracyByTaskWeakLabels,
  calibrationAccuracyWeakLabels:report.calibrationAccuracyWeakLabels,
  calibrationByTaskWeakLabels:report.calibrationByTaskWeakLabels,
  evaluationAccuracyWeakLabels:report.evaluationAccuracyWeakLabels,
  evaluationByTaskWeakLabels:report.evaluationByTaskWeakLabels,
  taskDiagnosticReadiness:report.taskDiagnosticReadiness,
  contextSamplingAblationProtocol:report.contextSamplingAblationProtocol,
  memoryRetrieval:report.memoryRetrieval,
  contextSamplingAblationTestByCandidate:report.contextSamplingAblationTestByCandidate,
  trainingCoverage:report.trainingCoverage,evaluationCoverage:report.evaluationCoverage,externalCoverage:report.externalCoverage
},null,2));