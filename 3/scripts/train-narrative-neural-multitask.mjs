import { readFile, readdir, mkdir, writeFile, chmod } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { NarrativeNeuralSequenceEngine, NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS, NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA, selectNarrativeNeuralSequenceEngineForDocument, countNarrativeContinuityExamplesWithPrior } from "../dist/narrative-neural-sequence-engine.js";
import { scoreNarrativeNeuralCalibration, compareNarrativeNeuralCalibrationScores } from "../dist/narrative-neural-calibration-scoring.js";
import { diagnoseNarrativeNeuralTask } from "../dist/narrative-neural-task-diagnostics.js";
import { annotateArea2OriginalWriting, rebalanceArea2OriginalWritingSplits } from "../dist/narrative-neural-corpus-supervision.js";
import { hasNarrativeWeakSignal } from "../dist/narrative-neural-corpus-supervision.js";
import { augmentTrainingExamplesWithWeakEvidenceWindows } from "./narrative-neural-weak-evidence-windows.mjs";
import { summarizeNarrativeWeakSupervisionCoverage } from "./narrative-neural-supervision-coverage.mjs";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";
import { buildNarrativeNeuralWeakMemoryRetrievalRecords } from "../dist/narrative-neural-weak-memory-retrieval.js";
import { trainNarrativeNeuralJointMemory, loadNarrativeNeuralJointMemory } from "../dist/narrative-neural-stateful-sequence-engine.js";
import { calculateNarrativeNeuralTrainingMaxTokens } from "../dist/narrative-neural-training-budget.js";
import { preparePrivateNarrativeArtifactDirectory } from "./narrative-neural-private-storage.mjs";
import { loadLatestPrivateNeuralCheckpoint, savePrivateNeuralCheckpoint } from "./narrative-neural-checkpoint-store.mjs";
import { assertComprehension30NoExternalNarrativePackage } from "./narrative-neural-training-policy.mjs";
import { assessNarrativeNeuralCheckpointProvenance, fingerprintNarrativeNeuralModelArtifact, fingerprintNarrativeNeuralTrainingExamples } from "./narrative-neural-checkpoint-compatibility.mjs";

assertComprehension30NoExternalNarrativePackage();

const checkpointKey=process.env.COMPRENSION30_CHECKPOINT_KEY;
const checkpointDir=process.env.COMPRENSION30_CHECKPOINT_DIR;
if(typeof checkpointKey!=="string"||!checkpointKey.trim())throw new Error("La persistencia cifrada es obligatoria: falta COMPRENSION30_CHECKPOINT_KEY; se cancela el entrenamiento para evitar pesos efímeros.");
if(!process.env.COMPRENSION30_PRIVATE_ARTIFACT_DIR||!checkpointDir)throw new Error("Se requieren directorios privados de artefactos y checkpoint antes del entrenamiento.");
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
let previousCheckpoint=null;
let checkpointLoadStatus=checkpointKey?"no-previous-checkpoint":"disabled-no-encryption-key";
if(checkpointKey){
  // Fail closed when checkpoint files exist but none can be authenticated or
  // restored. Silently starting from random weights would destroy continuity
  // and could be mistaken for a resumed training run.
  previousCheckpoint=await loadLatestPrivateNeuralCheckpoint(checkpointDir,checkpointKey,root);
  if(previousCheckpoint)checkpointLoadStatus="encrypted-checkpoint-loaded";
}
const examples=[...projectExamples,...externalExamples];
if(new Set(examples.map(x=>x.id)).size!==examples.length)throw new Error("IDs duplicados entre DATA-77 y paquete externo.");
const training=examples.filter(x=>x.provenance.split==="train");
const calibration=examples.filter(x=>x.provenance.split==="calibration");
const evaluation=examples.filter(x=>x.provenance.split==="test");
const tasks=["character","memory","event","dialogue","reference","temporal","causal","coherence"];
// Rare positive tasks (memory/event/causal/coherence) have sparse source support.
// Keep augmentation strictly within train works, but retain up to four spatially
// distributed local-evidence windows per positive paragraph to expose more contexts.
const weakEvidenceAugmentation=augmentTrainingExamplesWithWeakEvidenceWindows(training,{windowChars:120,stride:60,maxWindowsPerExample:4,signalDetector:hasNarrativeWeakSignal});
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
// Share the BPTT reconstruction rules, including insertion-ordered stable span IDs.
const continuityExamplesWithPrior=countNarrativeContinuityExamplesWithPrior(trainingForModel);
const contextSamplingExperimentEligible=continuityExamplesWithPrior>0;
// Hold the calibration-selected 0.65 rare-positive weighting fixed and isolate
// prior-context sampling. Candidates share data, seed, architecture, epochs,
// token budget and loss weights; only the history sampler changes.
const rarePositiveTasks=tasks.filter(task=>{
  const rows=trainingForModel.filter(example=>example.task===task);
  const positive=rows.filter(example=>example.label==="signal-present").length;
  return rows.length>0&&positive/rows.length<=0.15;
});
const rarePositiveTaskExponents65=Object.fromEntries(tasks.map(task=>[
  task,rarePositiveTasks.includes(task)?0.65:0.5
]));
const rarePositiveTaskExponents75=Object.fromEntries(tasks.map(task=>[
  task,rarePositiveTasks.includes(task)?0.75:0.5
]));
const candidateTrainingProfiles=[
  {name:"rare-positive-task-weighting-0.65-recent-tail-v3",priorContextSamplingStrategy:"recent-tail-v1",
    classLossWeightExponentByTask:rarePositiveTaskExponents65},
  {name:"rare-positive-task-weighting-0.75-recent-tail-v4",priorContextSamplingStrategy:"recent-tail-v1",
    classLossWeightExponentByTask:rarePositiveTaskExponents75}
];
const candidateEpochs=candidateTrainingProfiles.map(()=>2);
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
const configs=candidateTrainingProfiles.map((profile,index)=>({
  trainingProfileName:profile.name,
  tokenSize:24,hiddenSize:16,maxTokens:safeMaxTokens,epochs:candidateEpochs[index],learningRate:0.025,
  seed:3012026,gradientClipNorm:1000,classLossWeightExponent:0.5,
  statefulBpttWindowSpans:4,
  priorContextSamplingStrategy:profile.priorContextSamplingStrategy,
  ...(profile.classLossWeightExponentByTask
    ? {classLossWeightExponentByTask:profile.classLossWeightExponentByTask} : {})
}));
let initialModelArtifact;
let checkpointCompatibility="not-applicable";
let checkpointCompatibilityDetails=null;
if(previousCheckpoint){
  try{
    NarrativeNeuralSequenceEngine.fromArtifact(previousCheckpoint.bundle.model);
    const prior=previousCheckpoint.bundle.model;
    const expectedLabels=Object.fromEntries(tasks.map(task=>[
      task,[...new Set(trainingForModel.filter(example=>example.task===task).map(example=>example.label))].sort()
    ]));
    const compatibleDimensions=prior.tokenSize===24&&prior.hiddenSize===16&&prior.maxTokens===safeMaxTokens;
    const compatibleHeads=tasks.every(task=>
      JSON.stringify(prior.heads?.[task]?.labels??[])===JSON.stringify(expectedLabels[task]));
    const provenance=assessNarrativeNeuralCheckpointProvenance({
      bundle:previousCheckpoint.bundle,
      trainingExamples:training,
      sourceDataset:"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
      sourceRelease:"DATA-77-1940"
    });
    checkpointCompatibilityDetails=provenance.reasons;
    if(compatibleDimensions&&compatibleHeads&&provenance.compatible){
      initialModelArtifact=prior;
      checkpointCompatibility="compatible-warm-start";
    }else{
      checkpointCompatibility=provenance.compatible
        ?"incompatible-checkpoint-rejected"
        :"incompatible-data-provenance-rejected";
    }
  }catch(error){
    checkpointCompatibility="invalid-checkpoint-rejected";
    console.error("COMPRENSIÓN-30: checkpoint incompatible; se entrenará desde cero. "+
      (error instanceof Error?error.message:String(error)));
  }
}
const candidates=[];let selected;
for(const config of configs){
  const candidate=NarrativeNeuralSequenceEngine.train(trainingForModel,{
    ...config,...(initialModelArtifact?{initialArtifact:initialModelArtifact}:{})
  });
  const preThresholdMetrics=candidate.evaluate(calibrationSupported,"calibration");
  const calibratedCandidate=candidate.calibrateDecisionThresholds(
    calibrationSupported,
    training.filter(example=>example.provenance.origin==="project-original")
  );
  const metrics=calibratedCandidate.evaluate(calibrationSupported,"calibration");
  const calibrationScore=scoreNarrativeNeuralCalibration(metrics);
  candidates.push({config,engine:calibratedCandidate,metrics,preThresholdMetrics,calibrationScore});
  if(!selected||compareNarrativeNeuralCalibrationScores(calibrationScore,selected.calibrationScore)>0){
    selected={engine:calibratedCandidate,metrics,preThresholdMetrics,calibrationScore,config};
  }
  // Candidates differ only in rare-positive class-loss exponent; context is held fixed at recent-tail-v1.
}
if(!selected)throw new Error("No se pudo seleccionar un RNN mediante la partición validation.");
const candidateCalibrationScore=selected.calibrationScore;
let checkpointSelection={
  status:initialModelArtifact?"warm-start-candidate-selected":"fresh-training",
  checkpointLoadStatus,checkpointCompatibility,
  checkpointCompatibilityReasons:checkpointCompatibilityDetails??[],
  previousModelVersion:initialModelArtifact?.version??null,
  selectedModelVersion:initialModelArtifact?.version??null,
  candidateCalibrationScore
};
if(initialModelArtifact){
  const previousEngine=NarrativeNeuralSequenceEngine.fromArtifact(initialModelArtifact);
  // Compare the restored baseline and every new candidate under the same
  // calibration protocol. Reusing stale checkpoint thresholds biases the
  // comparison against a valid prior model when calibration distributions move.
  const previousCalibratedEngine=previousEngine.calibrateDecisionThresholds(
    calibrationSupported,
    training.filter(example=>example.provenance.origin==="project-original")
  );
  const previousPreThresholdMetrics=previousEngine.evaluate(calibrationSupported,"calibration");
  const previousMetrics=previousCalibratedEngine.evaluate(calibrationSupported,"calibration");
  const previousScore=scoreNarrativeNeuralCalibration(previousMetrics);
  checkpointSelection={...checkpointSelection,
    previousCalibrationScore:previousScore,
    previousPreThresholdCalibrationAccuracyWeakLabels:previousPreThresholdMetrics.accuracy,
    previousThresholdCalibration:{
      applied:true,
      method:"per-task-calibration-only-recall-aware-f2-with-macro-f1-and-balanced-accuracy-safeguards",
      split:"calibration",
      testUsedForSelection:false,
      thresholds:previousCalibratedEngine.exportArtifact().decisionThresholds
    },
    comparisonProtocol:"both-prior-checkpoint-and-new-candidates-recalibrated-on-identical-calibration-split"
  };
  if(compareNarrativeNeuralCalibrationScores(previousScore,candidateCalibrationScore)>0){
    selected={...selected,engine:previousCalibratedEngine,metrics:previousMetrics,
      preThresholdMetrics:previousPreThresholdMetrics,calibrationScore:previousScore};
    checkpointSelection={...checkpointSelection,status:"previous-checkpoint-retained",
      selectedModelVersion:initialModelArtifact.version,
      decision:"new-candidate-regressed-on-calibration-after-symmetric-threshold-calibration"};
  }else{
    checkpointSelection={...checkpointSelection,selectedModelVersion:selected.engine.exportArtifact().version,
      decision:"new-candidate-not-worse-on-calibration-after-symmetric-threshold-calibration"};
  }
}
const preThresholdCalibrationMetrics=selected.preThresholdMetrics;
const engine=selected.engine;
const thresholdFitCalibrationMetrics=selected.metrics;
// The test partition is a one-shot final evaluation. Candidate selection and
// checkpoint retention use calibration only; never score unselected candidates on test.
const metrics=engine.evaluate(evaluationSupported,"test");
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
const trainingProfileEvaluationByCandidate=candidates.map(candidate=>({
  name:candidate.config.trainingProfileName,
  selectedByCalibration:candidate.engine===engine,
  priorContextSamplingStrategy:candidate.config.priorContextSamplingStrategy,
  recurrentStatePolicy:candidate.engine.exportArtifact().training.recurrentStatePolicy,
  languageConditioningPolicy:candidate.engine.exportArtifact().training.languageConditioningPolicy,
  statefulBpttWindowSpans:candidate.engine.exportArtifact().training.statefulBpttWindowSpans,
  statefulBpttWindows:candidate.engine.exportArtifact().training.statefulBpttWindows,
  classLossWeightExponentByTask:candidate.config.classLossWeightExponentByTask??null,
  calibrationScore:candidate.calibrationScore,
  calibration:discriminationByTask(candidate.metrics),
  preThresholdCalibration:discriminationByTask(candidate.preThresholdMetrics),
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
    trainingSteps:candidate.engine.exportArtifact().training.recurrentStatePolicy==="stateful-tbptt-between-spans"
      ?candidate.engine.exportArtifact().training.statefulBpttWindows
      :candidate.engine.exportArtifact().training.examplesSeen*candidate.engine.exportArtifact().training.epochs
  }
}));
const contextSamplingAblationTestByCandidate=[];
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
  epochs:8,retrievalLearningRate:0.005,encoderLearningRate:0.0003,gradientClipNorm:5,bpttTokens:256,seed:301214,
  labelSource:"project-original-weak-lexical-anchor",
  queryUnit:"ordered-paragraph-or-dialogue-turn",
  thresholdCalibration:"query-level-logistic-head-balanced-accuracy-with-minimum-answerable-recall-0.5",
  candidatePolicy:"positive-same-work-prior;negative-same-work-or-cross-work-matched-split-language-variant",
  trainingSplitOnly:true,
  calibrationUsedOnlyForThreshold:true,testUsedForGradientUpdates:false
});
let memoryWarmStart=null;
if(previousCheckpoint?.bundle.memoryEncoder&&previousCheckpoint?.bundle.memoryRetriever){
  try{
    const priorMemoryRuntime=loadNarrativeNeuralJointMemory(previousCheckpoint.bundle.memoryEncoder,previousCheckpoint.bundle.memoryRetriever);
    if(previousCheckpoint.bundle.memoryRetriever.pairScorer==="joint-retrieval-bptt"&&!priorMemoryRuntime.encoder.classificationHeadsCompatible){
      memoryWarmStart={encoderArtifact:previousCheckpoint.bundle.memoryEncoder,retrievalArtifact:previousCheckpoint.bundle.memoryRetriever};
    }
  }catch(error){
    console.error("COMPRENSIÓN-30: checkpoint de memoria no compatible; se conserva el baseline de memoria. "+
      (error instanceof Error?error.message:String(error)));
  }
}
let memoryTraining=null;
if(memoryTrainRecords.length>=2&&memoryTrainingPositiveQueries>0&&
   memoryDataset.records.some(record=>record.split==="calibration")&&
   memoryDataset.records.some(record=>record.split==="test")){
  memoryTraining=trainNarrativeNeuralJointMemory(engine,memoryDataset.records,{
    allowWeakLabels:true,
    ...(memoryWarmStart?{initialEncoderArtifact:memoryWarmStart.encoderArtifact,initialRetrievalArtifact:memoryWarmStart.retrievalArtifact}:{}),
    retrieval:{epochs:memoryTrainingConfig.epochs,learningRate:memoryTrainingConfig.retrievalLearningRate,seed:memoryTrainingConfig.seed,allowWeakLabels:true},
    encoder:{learningRate:memoryTrainingConfig.encoderLearningRate,gradientClipNorm:memoryTrainingConfig.gradientClipNorm,
      bpttTokens:memoryTrainingConfig.bpttTokens,allowWeakLabels:true}
  });
}
const memoryEncoderArtifact=memoryTraining?.encoder.exportArtifact()??null;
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
  warmStartedFromCheckpoint:memoryTraining.report.warmStartedFromCheckpoint,
  initialRetrievalHeadUsed:memoryTraining.report.initialRetrievalHeadUsed,
  baselineQueryAnswerabilitySource:memoryTraining.report.baselineQueryAnswerabilitySource,
  previousQueryAnswerabilityPreserved:memoryTraining.report.previousQueryAnswerabilityPreserved,
  selectedEncoderModelVersion:memoryTraining.report.selectedEncoderModelVersion,
  selectedEncoderClassificationHeadsCompatible:memoryTraining.report.selectedEncoderClassificationHeadsCompatible,
  candidateAcceptedByCalibration:memoryTraining.report.candidateAcceptedByCalibration,
  candidateBalancedAccuracyImprovement:memoryTraining.report.candidateBalancedAccuracyImprovement,
  candidateRankingNonRegression:memoryTraining.report.candidateRankingNonRegression,
  selectionDecisionReason:memoryTraining.report.selectionDecisionReason,
  selectionEligible:memoryTraining.report.selectionEligible,
  selectionSplit:memoryTraining.report.selectionSplit,
  testUsedForSelection:memoryTraining.report.testUsedForSelection,
  selectedModelSource:memoryTraining.report.selectedModelSource,
  selectedPairScorer:memoryTraining.report.selectedPairScorer,
  classificationHeads:memoryTraining.report.classificationHeads,
  initialRetrievalTrainingLoss:memoryTraining.report.initialRetrievalTrainingLoss,
  finalRetrievalTrainingLoss:memoryTraining.report.finalRetrievalTrainingLoss,
  encoderUpdate:memoryTraining.report.encoderUpdate,
  baselineNoAnswerThreshold:memoryTraining.report.baselineNoAnswerThreshold,
  finalNoAnswerThreshold:memoryTraining.report.finalNoAnswerThreshold,
  selectedNoAnswerThreshold:memoryTraining.report.selectedNoAnswerThreshold,
  noAnswerThreshold:memoryRetrievalArtifact.noAnswerThreshold,
  calibrationThresholdFit:memoryTraining.report.calibrationThresholdFit,
  calibrationMetricsAreInSample:memoryTraining.report.calibrationMetricsAreInSample,
  thresholdPolicy:memoryTraining.report.thresholdPolicy,
  minimumAnswerableRecall:memoryTraining.report.minimumAnswerableRecall,
  queryAnswerabilityTraining:memoryTraining.report.queryAnswerabilityTraining,
  baselineCalibration:memoryTraining.report.baselineCalibration,
  candidateCalibration:memoryTraining.report.candidateCalibration,
  calibration:memoryTraining.report.calibration,
  test:memoryTraining.report.test,
  testEvaluationProtocol:memoryTraining.report.testEvaluationProtocol
}):Object.freeze({
  ...memoryDataset.report,status:"not-applicable-insufficient-positive-train-memory-queries",runtimeArtifactCompatibility:false,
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
const weakSupervisionCoverageByTask=summarizeNarrativeWeakSupervisionCoverage({
  training,calibration,evaluation
});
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
  schemaVersion:"2.6.0",model:model.architecture,modelVersion:model.version,
  modelFingerprint:engine.memoryModelVersion,checkpointSelection,
  testEvaluationProtocol:{
    status:"selected-model-only-single-pass",
    split:"test",
    evaluatedModelVersion:engine.exportArtifact().version,
    candidateSelectionSplit:"calibration",
    candidateTestMetricsComputed:false,
    testUsedForSelection:false
  },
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
  weakEvidenceWindowDiagnostics:weakEvidenceAugmentation.diagnostics,
  weakEvidenceWindowPolicy:weakEvidenceAugmentation.policy,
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
  trainingComputeBudget:{maxOperations:NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,selectedModelOperations:trainingForModel.length*selected.config.maxTokens*selected.config.hiddenSize*(2*selected.config.tokenSize+selected.config.hiddenSize)*selected.config.epochs,hyperparameterSelectionOperations:trainingForModel.length*selected.config.maxTokens*16*(2*24+16)*totalCandidateEpochs,maxTokens:selected.config.maxTokens,candidateCount:candidates.length,candidateEpochs:candidates.map(candidate=>candidate.config.epochs),candidateTrainingProfiles:candidates.map(candidate=>candidate.config.trainingProfileName),contextSamplingAblation:"held-fixed-recent-tail-after-run-5247-no-measurable-difference",windowPolicy:"preserve-current-paragraph-where-possible-and-reserve-up-to-one-third-of-content-window-for-prior-context"},
  taskCounts:model.training.taskCounts,taskLabelCounts:model.training.labelCounts,
  weakSupervisionCoverageByTask,
  positiveClassSupportByTask,positiveClassSupportByTaskLanguageVariant,calibrationPositiveSupportReadyByTask,calibrationMinimumPositiveSupport:5,
  calibrationDiscriminationByTask,evaluationDiscriminationByTask,
  taskDiagnosticReadiness:Object.fromEntries(tasks.map(task=>[task,diagnoseNarrativeNeuralTask(evaluationDiscriminationByTask[task])])),
  trainingLoss:model.training.finalTrainingLoss,
  trainingAccuracyWeakLabels:model.training.trainingAccuracy,trainingAccuracyByTaskWeakLabels:model.training.trainingAccuracyByTask,
  lexicalEmbeddingTraining:{
    representation:"hashed-unicode-ngram-plus-trainable-residual-v1",
    bucketCount:model.lexicalEmbeddingBuckets?.length??0,
    updatedBuckets:model.training.lexicalEmbeddingUpdatedBuckets,
    nonZeroBuckets:model.lexicalEmbeddingBuckets?.filter(row=>row.some(value=>value!==0)).length??0,
    updatesIncludedInGlobalGradientClipping:true
  },
  selectedHyperparameters:selected.config,
  hyperparameterSelectionObjective:"macro positive-class F2 and positive recall primary; macro balanced accuracy, balanced F1, macro F1, task accuracy and micro accuracy safeguards; calibration-only",
  classLossWeighting:{selectionBasis:"rare-positive-task-weighting-0.65-vs-0.75-calibration-only-comparison",
    comparisonBaselineExponent:0.65,comparisonExperimentExponent:0.75,
    globalFallbackExponent:model.training.classLossWeightExponent,
    selectedTaskExponent:model.training.classLossWeightExponentByTask?.[rarePositiveTasks[0]]??model.training.classLossWeightExponent,
    selectionSplit:"calibration",testUsedForSelection:false,
    experimentDisposition:"selected-by-calibration",
    overrideStatus:"enabled-for-rare-positive-tasks",exponent:model.training.classLossWeightExponent,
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
  optimizer:{algorithm:model.training.recurrentStatePolicy==="stateful-tbptt-between-spans"
      ?"ordered-window-sgd-global-l2-gradient-clipping-truncated-bptt-v1"
      :"online-sgd-global-l2-gradient-clipping-v1",
    gradientClipNorm:model.training.gradientClipNorm,
    gradientClippedSteps:model.training.gradientClippedSteps,
    meanGradientNorm:model.training.meanGradientNorm,
    maximumGradientNorm:model.training.maximumGradientNorm,
    trainingSteps:model.training.recurrentStatePolicy==="stateful-tbptt-between-spans"
      ?model.training.statefulBpttWindows
      :model.training.examplesSeen*model.training.epochs},
  continuityTrainingExamples,
  continuityGroups,
  continuityExamplesWithPrior,
  continuityUnit:"ordered-paragraph-or-dialogue-turn-within-one-original-document",
  recurrentStatePolicy:model.training.recurrentStatePolicy,
  languageConditioningPolicy:model.training.languageConditioningPolicy,
  statefulBpttWindowSpans:model.training.statefulBpttWindowSpans,
  statefulBpttWindows:model.training.statefulBpttWindows,
  memoryRetrieval:memoryTrainingReport,
  contextSamplingAblationProtocol:{
    status:"held-fixed-after-run-5247-no-measurable-difference",
    parameter:"priorContextSamplingStrategy",candidates:["recent-tail-v1"],
    sharedSeed:3012026,selectionSplit:"previous-calibration",testUsedForSelection:false,
    previousAblationRun:5247,previousSelectedStrategy:"recent-tail-v1",
    previousCalibrationScoresIdentical:true,currentExperimentContextHeldFixed:true,
    continuityTrainingExamples,continuityGroups,continuityExamplesWithPrior,
    trainingExamples:trainingForModel.length,calibrationExamples:calibrationSupported.length,
    testExamples:evaluationSupported.length
  },
  taskSpecificPositiveWeightingExperiment:{
    status:"calibration-only-candidate-comparison",
    trainingPositivePrevalenceThreshold:0.15,baselineExponent:0.65,targetedExponent:0.75,
    targetedTasks:rarePositiveTasks,selectionSplit:"calibration",previousSelectionRun:5244,
    previousSelectedExponent:0.65,testUsedForSelection:false,
    acceptanceObjective:"existing-macro-positive-F2-and-balanced-accuracy-safeguards"
  },
  trainingProfileEvaluationByCandidate,
  contextSamplingAblationTestByCandidate:[],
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
if(checkpointKey){
  const savedCheckpoint=await savePrivateNeuralCheckpoint(checkpointDir,{
    schemaVersion:"1.0.0",
    model,
    memoryEncoder:memoryEncoderArtifact,
    memoryRetriever:memoryRetrievalArtifact,
    metadata:{
      modelVersion:model.version,modelFingerprint:engine.memoryModelVersion,
      modelSha256:fingerprintNarrativeNeuralModelArtifact(model),architecture:model.architecture,
      sourceDataset:report.sourceDataset,sourceRelease:report.sourceRelease,
      dataProvenance:{
        documentsRead:report.documentsRead,trainingExamples:report.trainingExamples,
        calibrationExamples:report.calibrationExamples,evaluationExamples:report.evaluationExamples,
        externalExamples:report.externalExamples,trainingWorkHashes:model.trainingWorkHashes,
        trainingFingerprint:fingerprintNarrativeNeuralTrainingExamples(training)
      },
      gitCommit:process.env.GITHUB_SHA??null,workflowRunId:process.env.GITHUB_RUN_ID??null,
      calibrationScore:report.selectedCalibrationScore,
      selectedHyperparameters:report.selectedHyperparameters,
      checkpointSelection:report.checkpointSelection,
      trainingExamples:report.trainingExamples,createdAt:new Date().toISOString(),
      memoryRetrievalStatus:memoryTrainingReport.status
    }
  },checkpointKey,root);
  report.checkpointPersistence={status:"encrypted-checkpoint-saved",weightsPersisted:true,...savedCheckpoint};
}else{
  report.checkpointPersistence={status:"disabled-no-encryption-key",weightsPersisted:false};
}
await mkdir(outputDir,{recursive:true,mode:privateArtifacts?0o700:0o755});
const modelPath=join(outputDir,"comprension30-neural-model.json");
const reportPath=join(outputDir,"comprension30-neural-training-report.json");
await writeFile(modelPath,JSON.stringify(model,null,2)+"\n",{mode:privateArtifacts?0o600:0o644});
await writeFile(reportPath,JSON.stringify(report,null,2)+"\n",{mode:privateArtifacts?0o600:0o644});
if(memoryEncoderArtifact&&memoryRetrievalArtifact){
  const memoryEncoderPath=join(outputDir,"comprension30-neural-memory-encoder.json");
  const memoryRetrievalPath=join(outputDir,"comprension30-neural-memory-retriever.json");
  await writeFile(memoryEncoderPath,JSON.stringify(memoryEncoderArtifact,null,2)+"\n",{mode:privateArtifacts?0o600:0o644});
  await writeFile(memoryRetrievalPath,JSON.stringify(memoryRetrievalArtifact,null,2)+"\n",{mode:privateArtifacts?0o600:0o644});
  if(privateArtifacts){await chmod(memoryEncoderPath,0o600);await chmod(memoryRetrievalPath,0o600);}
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
  lexicalEmbeddingTraining:report.lexicalEmbeddingTraining,
  trainingComputeBudget:report.trainingComputeBudget,
  calibrationAccuracyWeakLabels:report.calibrationAccuracyWeakLabels,
  calibrationByTaskWeakLabels:report.calibrationByTaskWeakLabels,
  evaluationAccuracyWeakLabels:report.evaluationAccuracyWeakLabels,
  evaluationByTaskWeakLabels:report.evaluationByTaskWeakLabels,
  taskDiagnosticReadiness:report.taskDiagnosticReadiness,
  taskSpecificPositiveWeightingExperiment:report.taskSpecificPositiveWeightingExperiment,
  contextSamplingAblationProtocol:report.contextSamplingAblationProtocol,
  memoryRetrieval:report.memoryRetrieval,
  trainingProfileEvaluationByCandidate:report.trainingProfileEvaluationByCandidate,
  trainingCoverage:report.trainingCoverage,evaluationCoverage:report.evaluationCoverage,externalCoverage:report.externalCoverage
},null,2));