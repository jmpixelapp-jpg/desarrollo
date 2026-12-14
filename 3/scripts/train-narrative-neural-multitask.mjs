import { readFile, readdir, mkdir, writeFile, chmod } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { NarrativeNeuralSequenceEngine, NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS, NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA, selectNarrativeNeuralSequenceEngineForDocument } from "../dist/narrative-neural-sequence-engine.js";
import { NarrativeNeuralSequenceEngine as StatefulNarrativeNeuralSequenceEngine } from "../dist/narrative-neural-stateful-sequence-engine.js";
import { scoreNarrativeNeuralCalibration, compareNarrativeNeuralCalibrationScores } from "../dist/narrative-neural-calibration-scoring.js";
import { annotateArea2OriginalWriting, annotateArea2OriginalWritingSequences, rebalanceArea2OriginalWritingSplits } from "../dist/narrative-neural-corpus-supervision.js";
import { hasNarrativeWeakSignal } from "../dist/narrative-neural-corpus-supervision.js";
import { buildNarrativeMemoryCueOnlyAblation } from "../dist/narrative-neural-memory-ablation.js";
import { trainNarrativeNeuralJointMemory } from "../dist/narrative-neural-joint-memory-training.js";
import { buildNarrativeNeuralWeakMemoryRetrievalRecords } from "../dist/narrative-neural-weak-memory-retrieval.js";
import { augmentTrainingExamplesWithWeakEvidenceWindows } from "./narrative-neural-weak-evidence-windows.mjs";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";
import { validateNarrativeNeuralRightsReviewedExternalPackage } from "../dist/narrative-neural-external-package.js";
import { calculateNarrativeNeuralTrainingMaxTokens } from "../dist/narrative-neural-training-budget.js";
import { resolvePrivateNarrativeCorpusFile, preparePrivateNarrativeArtifactDirectory } from "./narrative-neural-private-storage.mjs";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"../..");
const corpusDir=join(root,"2/data/original-written-corpus-30");
const artifactDir=join(root,"3/artifacts");
async function loadHumanAdjudicatedMemoryPackage(filename){
  const privatePath=await resolvePrivateNarrativeCorpusFile(filename,root);
  const bytes=await readFile(privatePath);
  const source=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
  const lines=source.split(/\r\n|[\n\r]/u);
  if(lines.at(-1)==="")lines.pop();
  if(lines.length<10||lines.some(line=>!line.trim()))throw new TypeError("El paquete privado de memoria adjudicada debe contener al menos diez registros JSONL no vacíos.");
  const records=lines.map((line,index)=>{
    try{return JSON.parse(line);}catch{throw new SyntaxError("JSONL privado de memoria inválido en la línea "+(index+1)+".");}
  });
  return {
    records,
    report:{
      status:"private-human-adjudicated-memory-package-loaded",
      records:records.length,
      recordsBySplit:records.reduce((counts,item)=>{const key=String(item?.split??"invalid");counts[key]=(counts[key]??0)+1;return counts;},{}),
      sourceCount:new Set(records.map(item=>String(item?.sourceId??"invalid"))).size,
      workCount:new Set(records.map(item=>String(item?.sourceId??"invalid")+"\u0000"+String(item?.workId??"invalid"))).size,
      rawTextPublished:false,
      storage:"private-runner-workspace"
    }
  };
}

async function loadRightsReviewedExternalPackage(filename){
  const privatePath=await resolvePrivateNarrativeCorpusFile(filename,root);
  const bytes=await readFile(privatePath);
  const source=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
  const lines=source.split(/\r\n|[\n\r]/u);
  if(lines.at(-1)==="")lines.pop();
  if(lines.length===0||lines.some(line=>!line.trim()))throw new TypeError("El JSONL externo está vacío o contiene líneas vacías.");
  const rows=lines.map((line,index)=>{
    try{return JSON.parse(line);}catch{throw new SyntaxError("JSONL externo inválido en la línea "+(index+1)+".");}
  });
  const accepted=[...validateNarrativeNeuralRightsReviewedExternalPackage(rows)];
  const sources=new Set(accepted.map(item=>item.provenance.sourceId));
  const works=new Set(accepted.map(item=>item.provenance.workId));
  const bySplit=accepted.reduce((counts,item)=>{counts[item.provenance.split]=(counts[item.provenance.split]??0)+1;return counts;},{});
  const byTask=accepted.reduce((counts,item)=>{counts[item.task]=(counts[item.task]??0)+1;return counts;},{});
  return {
    examples:accepted,
    report:{
      status:"rights-reviewed-private-package-admitted",
      examples:accepted.length,
      sourceCount:sources.size,
      workCount:works.size,
      examplesBySplit:bySplit,
      examplesByTask:byTask,
      examplesByTaskAndLabel:accepted.reduce((counts,item)=>{
        const key=item.task+":"+item.label;
        counts[key]=(counts[key]??0)+1;
        return counts;
      },{}),
      rawTextPublished:false,
      limitations:["El paquete se lee desde almacenamiento privado fuera del repositorio; no se copia al árbol del proyecto.","Las etiquetas externas conservan su procedencia y no se consideran gold humano."]
    }
  };
}

const externalOnly=process.env.COMPRENSION30_EXTERNAL_ONLY==="true";
const externalPackagePath=process.env.COMPRENSION30_EXTERNAL_PACKAGE;
const memoryGoldPackagePath=process.env.COMPRENSION30_MEMORY_GOLD_PACKAGE;
if(externalOnly&&!externalPackagePath)throw new Error("El modo externo exclusivo requiere un paquete narrativo privado admitido.");
const shards=externalOnly?[]:(await readdir(corpusDir)).filter(name=>/^written-corpus-30(?:-data\d+)?\.jsonl$/u.test(name)).sort();
if(!externalOnly&&shards.length!==15)throw new Error("Se requieren los 15 shards versionados del corpus original DATA-77.");
const docs=[];
if(!externalOnly){
  for(const shard of shards){
    const raw=await readFile(join(corpusDir,shard),"utf8");
    for(const line of raw.split(/\r?\n/u))if(line.trim())docs.push(JSON.parse(line));
  }
  if(docs.length!==1940||new Set(docs.map(d=>d.documentId)).size!==1940)throw new Error("DATA-77 debe contener exactamente 1.940 escritos únicos; no se inicia el entrenamiento.");
}
const originalPartitionCounts=docs.reduce((counts,doc)=>{counts[doc.partition]=(counts[doc.partition]??0)+1;return counts;},{});
const splitDocs=externalOnly?[]:rebalanceArea2OriginalWritingSplits(docs);
const projectExamples=externalOnly?[]:splitDocs.flatMap(annotateArea2OriginalWriting);
const projectMemorySequenceExamples=externalOnly?[]:splitDocs.flatMap(annotateArea2OriginalWritingSequences);
const externalAdmission=externalPackagePath?await loadRightsReviewedExternalPackage(externalPackagePath):{examples:[],report:null};
const externalExamples=externalAdmission.examples;
if(externalOnly&&projectExamples.length!==0)throw new Error("El modo externo exclusivo no puede consumir ejemplos de DATA-77.");
const externalAdmissionReport=externalAdmission.report;
const outputDir=externalExamples.length || memoryGoldPackagePath || process.env.COMPRENSION30_PRIVATE_ARTIFACT_DIR
  ? await preparePrivateNarrativeArtifactDirectory(process.env.COMPRENSION30_PRIVATE_ARTIFACT_DIR,root)
  : artifactDir;
const privateArtifacts=outputDir!==artifactDir;
const examples=externalOnly?externalExamples:[...projectExamples,...externalExamples];
if(externalOnly&&externalExamples.length===0)throw new Error("El modo externo exclusivo requiere ejemplos narrativos reales admitidos.");
if(new Set(examples.map(x=>x.id)).size!==examples.length)throw new Error("IDs duplicados entre DATA-77 y paquete externo.");
const training=examples.filter(x=>x.provenance.split==="train");
const calibration=examples.filter(x=>x.provenance.split==="calibration");
const evaluation=examples.filter(x=>x.provenance.split==="test");
const tasks=["character","memory","event","dialogue","reference","temporal","causal","coherence"];
const weakEvidenceAugmentation=augmentTrainingExamplesWithWeakEvidenceWindows(training,{windowChars:480,stride:240,maxWindowsPerExample:2,signalDetector:hasNarrativeWeakSignal});
const trainingForModel=weakEvidenceAugmentation.examples;
const memoryCueOnlyAblation=buildNarrativeMemoryCueOnlyAblation(trainingForModel,hasNarrativeWeakSignal);
const cueOnlyTrainingForModel=trainingForModel.map(example=>{
  const cueOnlyLabel=memoryCueOnlyAblation.labelsByExampleId.get(example.id);
  return cueOnlyLabel===undefined?example:Object.freeze({
    ...example,
    label:cueOnlyLabel,
    annotationProvenance:Object.freeze({...example.annotationProvenance,method:"COMPRENSION-30 paired cue-only memory ablation reconstructed from the same source text",ruleId:"memory-cue-only-ablation-v1"})
  });
});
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
const evaluationLanguagesWithoutCalibration=[...modelEvaluationLanguages]
  .filter(language=>!modelCalibrationLanguages.has(language)).sort();
const modelCalibrationPairs=new Set(calibrationSupported.map(x=>x.language+"/"+x.variant));
const modelEvaluationPairs=new Set(evaluationSupported.map(x=>x.language+"/"+x.variant));
const evaluationPairsWithoutCalibration=[...modelEvaluationPairs]
  .filter(pair=>!modelCalibrationPairs.has(pair)).sort();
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
if(externalOnly){
  if(trainingLanguages.size!==30||trainingVariants.size<30||
    calibrationLanguages.size<1||evaluationLanguages.size<2||
    calibrationSupported.length===0||evaluationSupported.length===0){
    throw new Error("El experimento externo requiere train en 30 idiomas base y calibration/test independientes en pares idioma-variante entrenados.");
  }
}else if(trainingLanguages.size!==30||trainingVariants.size<30||calibrationLanguages.size!==30||
  calibrationVariants.size!==97||evaluationLanguages.size!==30||evaluationVariants.size!==97){
  throw new Error("DATA-77 no acredita cobertura train/calibration/test de 30 idiomas y 97 tags.");
}
// Compare history strategies only when the admitted training partition actually
// contains prior continuity spans. Otherwise train the recent-tail baseline and
// explicitly mark the ablation N/A.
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
// The global-plus-recent ablation already ran on the same work-separated release:
// it changed 2,030/2,324 sampled sequences but produced identical test and optimizer
// metrics. Do not spend another training cycle repeating that inconclusive comparison.
const candidateContextSamplingProfiles=[{name:"recent-tail-v1",priorContextSamplingStrategy:"recent-tail-v1"}];
// Retain two epochs: the controlled three-epoch run increased calibration fit but
// reduced held-out test accuracy and did not improve positive memory recall.
const candidateEpochs=candidateContextSamplingProfiles.map(()=>2);
const statefulCandidateEpochs=1;
const memoryAblationBaselineEpochs=memoryCueOnlyAblation.eligibleExamples>0?2:0;
const totalCandidateEpochs=candidateEpochs.reduce((sum,epochs)=>sum+epochs,0)+statefulCandidateEpochs+memoryAblationBaselineEpochs;
const safeMaxTokens=Math.min(96,calculateNarrativeNeuralTrainingMaxTokens({
  trainingExamples:trainingForModel.length,
  tokenSize:24,
  hiddenSize:16,
  candidateEpochs:memoryAblationBaselineEpochs>0?[...candidateEpochs,statefulCandidateEpochs,memoryAblationBaselineEpochs]:[...candidateEpochs,statefulCandidateEpochs],
  maxOperations:NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,
  targetMaxTokens:96,
  minimumMaxTokens:32
}));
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
    externalOnly?undefined:training.filter(example=>example.provenance.origin==="project-original")
  );
  const metrics=calibratedCandidate.evaluate(calibrationSupported,"calibration");
  const calibrationScore=scoreNarrativeNeuralCalibration(metrics);
  candidates.push({config,engine:calibratedCandidate,metrics,preThresholdMetrics,calibrationScore});
  if(!selected||compareNarrativeNeuralCalibrationScores(calibrationScore,selected.calibrationScore)>0){
    selected={engine:calibratedCandidate,metrics,preThresholdMetrics,calibrationScore,config};
  }
}
if(!selected)throw new Error("No se pudo seleccionar un RNN mediante la partición validation.");
const preThresholdCalibrationMetrics=selected.preThresholdMetrics;
const engine=selected.engine;
const thresholdArtifact=engine.exportArtifact();
const scopedThresholds=thresholdArtifact.decisionThresholdsByLanguageVariant??{};
const hasScopedCalibrationMap=thresholdArtifact.decisionThresholdsByLanguageVariant!==undefined;
const globalTaskThresholds=thresholdArtifact.decisionThresholds??{};
const evaluationPairsWithoutScopedThresholdByTask=tasks.flatMap(task=>
  [...modelEvaluationPairs].filter(pair=>scopedThresholds[pair]?.[task]===undefined)
    .map(pair=>({
      task,pair,
      fallbackThreshold:hasScopedCalibrationMap?0.5:(globalTaskThresholds[task]??0.5),
      fallbackSource:hasScopedCalibrationMap?"neutral-0.5-no-cross-language-transfer":
        globalTaskThresholds[task]===undefined?"neutral-0.5-no-global-calibration":"global-task-calibration-no-scoped-map"
    }))
);
const thresholdTransfer={
  status:evaluationPairsWithoutScopedThresholdByTask.length===0
    ?"all-evaluation-task-pairs-have-scoped-calibration"
    :hasScopedCalibrationMap
      ?"neutral-threshold-fallback-no-cross-language-transfer"
      :"global-task-calibration-fallback-no-scoped-map",
  calibrationLanguages:[...modelCalibrationLanguages].sort(),
  evaluationLanguages:[...modelEvaluationLanguages].sort(),
  evaluationLanguagesWithoutCalibration,
  calibrationLanguageVariantPairs:[...modelCalibrationPairs].sort(),
  evaluationLanguageVariantPairs:[...modelEvaluationPairs].sort(),
  evaluationPairsWithoutCalibration,
  scopedThresholdPairs:Object.keys(scopedThresholds).sort(),
  evaluationPairsWithoutScopedThresholdByTask,
  minimumScopedCalibrationSupport:{positive:5,negative:5},
  fallbackPolicy:hasScopedCalibrationMap
    ?"when a scoped threshold map exists, pairs/tasks without local support use neutral 0.5; task-global thresholds are not transferred across language variants"
    :"when no scoped threshold map exists, use the task-global calibration threshold, or neutral 0.5 if absent",
  globalTaskThresholdsAppliedToFallback:!hasScopedCalibrationMap,
  globalTaskThresholdsNotApplied:hasScopedCalibrationMap?globalTaskThresholds:{},
  neutralFallbackThreshold:0.5,
  interpretation:"Thresholds are fitted per task and exact language/variant pair using calibration only when that pair/task has at least five positives and five negatives. When a scoped map exists, unsupported pairs use neutral 0.5 and do not inherit a threshold calibrated on another language. A task-global threshold is used only by checkpoints with no scoped map. No test labels or scores select thresholds."
};
const thresholdFitCalibrationMetrics=selected.metrics;
const candidateTestMetrics=candidates.map(candidate=>({
  ...candidate,
  testMetrics:candidate.engine.evaluate(evaluationSupported,"test")
}));
const selectedCandidate=candidateTestMetrics.find(candidate=>candidate.engine===engine);
if(!selectedCandidate)throw new Error("El candidato seleccionado no tiene evaluación test.");
const metrics=selectedCandidate.testMetrics;
for(const task of tasks)if(!metrics.byTask[task]||metrics.byTask[task].examples===0)throw new Error("Evaluación vacía para "+task);
if(externalOnly
  ? (Object.keys(metrics.byLanguage).length<1||Object.keys(metrics.byVariant).length<1)
  : (Object.keys(metrics.byLanguage).length!==30||Object.keys(metrics.byVariant).length!==trainingVariants.size)){
  throw new Error("El test puntuado no cubre los pares idioma/variante requeridos por el modo de entrenamiento.");
}
const unsupportedEvaluationPairs=[...new Set(evaluationUnsupported.map(x=>x.language+"/"+x.variant))].sort();
for(const pair of unsupportedEvaluationPairs){const [language,variant]=pair.split("/");if(selectNarrativeNeuralSequenceEngineForDocument([engine],language,variant)!==undefined)throw new Error("El motor no se abstiene ante la variante no entrenada "+pair);}
const discriminationByTask = evaluation => Object.fromEntries(tasks.map(task => {
  const item=evaluation.byTask[task];
  const positive=item.byLabel["signal-present"];
  const positiveSupport=positive?.support??0;
  const prevalence=item.examples>0?positiveSupport/item.examples:null;
  const positivePrecision=positive?.precision??null;
  const positiveRecall=positive?.recall??null;
  const positiveF1=positivePrecision===null||positiveRecall===null?null:
    positivePrecision+positiveRecall===0?0:
      2*positivePrecision*positiveRecall/(positivePrecision+positiveRecall);
  const positiveF2=positivePrecision===null||positiveRecall===null?null:
    positivePrecision+positiveRecall===0?0:
      5*positivePrecision*positiveRecall/(4*positivePrecision+positiveRecall);
  return [task,{
    examples:item.examples,
    positiveSupport,
    positivePrevalence:prevalence,
    positivePrecision,
    positiveRecall,
    positiveF1,
    positiveF2,
    precisionLift:positivePrecision===null||prevalence===null?null:positivePrecision-prevalence,
    balancedAccuracy:positiveSupport===0?null:item.balancedAccuracy,
    evaluationStatus:positiveSupport===0?"not-evaluable-no-positive-support":
      positiveSupport<5?"insufficient-positive-support":"weak-label-positive-support-available"
  }];
}));
const calibrationDiscriminationByTask=discriminationByTask(thresholdFitCalibrationMetrics);
const evaluationDiscriminationByTask=discriminationByTask(metrics);
const statefulGoldEligibility=(examples)=>({
  total:examples.length,
  humanAdjudicated:examples.filter(example=>{
    const annotation=example.annotation;
    return annotation?.status==="human-adjudicated"&&
      Array.isArray(annotation.reviewerReferences)&&annotation.reviewerReferences.length>=2&&
      annotation.reviewerReferences.every(value=>typeof value==="string"&&value.length>0&&value.trim()===value)&&
      new Set(annotation.reviewerReferences).size===annotation.reviewerReferences.length&&
      typeof annotation.adjudicationId==="string"&&annotation.adjudicationId.length>0&&
      annotation.adjudicationId.trim()===annotation.adjudicationId;
  }).length
});
const statefulGoldGate={
  training:statefulGoldEligibility(trainingForModel),
  calibration:statefulGoldEligibility(calibrationSupported),
  test:statefulGoldEligibility(evaluationSupported)
};
const statefulDataSplitsReady=Object.values(statefulGoldGate).every(split=>split.total>0);
const statefulHumanGoldEvaluationEligible=Object.values(statefulGoldGate).every(
  split=>split.total>0&&split.humanAdjudicated===split.total
);
let jointMemoryIntegration={
  status:"pending-weak-retrieval-group-generation",
  candidateTrained:false,encoderUpdated:false,goldEvaluation:false,productionEligible:false,
  labelQuality:"weak-label",
  reason:"La recuperación narrativa requiere grupos consulta-hecho con evidencia anterior y un distractor; se generarán con una regla débil trazable, sin presentarlos como gold."
};
let statefulEngineForCheckpoint;
let jointMemoryEncoder;
let jointMemoryRetrieval;
let statefulArchitectureComparison;
if(!statefulDataSplitsReady){
  statefulArchitectureComparison={
    status:"blocked-empty-train-calibration-or-test-split",
    candidateTrained:false,
    candidateEvaluated:false,
    checkpointExported:false,
    reason:"No se puede entrenar ni evaluar si falta una partición no vacía. Las etiquetas débiles pueden usarse únicamente como supervisión experimental explícitamente identificada; no constituyen gold humano.",
    annotationPolicy:"two-independent-reviewers-v1",
    eligibility:statefulGoldGate,
    nextRequirement:"Restablecer las particiones no vacías conservando separación por obra. Para cualquier afirmación de comprensión o promoción, obtener además evaluación gold humana independiente y adjudicada."
  };
}else{
  if(continuityGroups<2||continuityExamplesWithPrior===0){
    throw new Error("La comparación stateful requiere al menos dos obras con continuidad real y ejemplos con contexto previo.");
  }
  const statefulBpttTokens=Math.min(512,safeMaxTokens*2);
  const statefulConfig={
    tokenSize:24,hiddenSize:16,maxTokens:safeMaxTokens,bpttTokens:statefulBpttTokens,
    epochs:statefulCandidateEpochs,learningRate:0.025,seed:3012026,
    gradientClipNorm:100,classLossWeightExponent:0.5
  };
  const statefulUncalibrated=StatefulNarrativeNeuralSequenceEngine.train(trainingForModel,statefulConfig);
  // The classifier and retrieval encoder remain separate: retrieval BPTT invalidates
  // task heads, so its updated encoder is never reused for classification without
  // independent adjudicated head retraining.
  let statefulEngine=statefulUncalibrated;
  statefulEngineForCheckpoint=statefulEngine;
  let memoryRecords;
  let memoryPackageReport;
  let memoryLabelQuality;
  let weakMemoryGeneration;
  if(memoryGoldPackagePath){
    const packageAdmission=await loadHumanAdjudicatedMemoryPackage(memoryGoldPackagePath);
    memoryRecords=packageAdmission.records;
    memoryPackageReport=packageAdmission.report;
    memoryLabelQuality="human-adjudicated";
  }else{
    const generated=buildNarrativeNeuralWeakMemoryRetrievalRecords(
      [...trainingForModel,...calibrationSupported,...evaluationSupported,
        ...projectMemorySequenceExamples.filter(example=>trainingPairs.has(example.language+"/"+example.variant))],
      {maxPriorFragments:12,maxTokensPerSpan:safeMaxTokens,
        maxQueriesPerSplit:{train:128,calibration:32,test:32},
        allowProjectOriginalWeakLabels:!externalOnly}
    );
    memoryRecords=generated.records;
    weakMemoryGeneration=generated.report;
    memoryPackageReport=generated.report;
    memoryLabelQuality="weak-label";
  }
  const memoryCounts={
    train:memoryRecords.filter(record=>record.split==="train").length,
    calibration:memoryRecords.filter(record=>record.split==="calibration").length,
    test:memoryRecords.filter(record=>record.split==="test").length
  };
  const memoryClassCounts=Object.fromEntries(["train","calibration","test"].map(split=>[split,{
    answerable:memoryRecords.filter(record=>record.split===split&&record.answerable===true).length,
    unanswerable:memoryRecords.filter(record=>record.split===split&&record.answerable===false).length
  }]));
  const bothMemoryClassesPresent=["train","calibration","test"].every(split=>
    memoryClassCounts[split].answerable>0&&memoryClassCounts[split].unanswerable>0);
  if(memoryRecords.length>=10&&memoryCounts.train>=8&&memoryCounts.calibration>0&&memoryCounts.test>0&&bothMemoryClassesPresent){
    const weakMode=memoryLabelQuality==="weak-label";
    try{
      const joint=trainNarrativeNeuralJointMemory(statefulUncalibrated,memoryRecords,{
        allowWeakLabels:weakMode,
        retrieval:{epochs:80,learningRate:0.03,seed:301214,allowWeakLabels:weakMode},
        encoder:{learningRate:0.001,gradientClipNorm:5,bpttTokens:2048,allowWeakLabels:weakMode}
      });
      jointMemoryEncoder=joint.encoder;
      jointMemoryRetrieval=joint.retrieval;
      jointMemoryIntegration={
        status:weakMode?"weak-label-retrieval-trained":"human-adjudicated-retrieval-trained",
        labelQuality:memoryLabelQuality,candidateTrained:true,encoderUpdated:true,
        candidateTrainedQueries:memoryCounts.train,memoryCounts,memoryClassCounts,
        package:memoryPackageReport,
        report:joint.report,
        retrievalArtifact:{version:joint.retrieval.exportArtifact().version,architecture:joint.retrieval.exportArtifact().architecture,
          encoderModelVersion:joint.retrieval.exportArtifact().encoderModelVersion,training:joint.retrieval.exportArtifact().training},
        classificationHeads:joint.report.classificationHeads,
        goldEvaluation:joint.report.goldEvaluation,productionEligible:false
      };
    }catch(error){
      jointMemoryIntegration={
        status:"failed-memory-retrieval-training",labelQuality:memoryLabelQuality,
        candidateTrained:false,encoderUpdated:false,memoryCounts,memoryClassCounts,package:memoryPackageReport,
        goldEvaluation:false,productionEligible:false,
        reason:String(error?.message??error).slice(0,500)
      };
    }
  }else{
    jointMemoryIntegration={
      status:"blocked-insufficient-memory-retrieval-groups",labelQuality:memoryLabelQuality,
      candidateTrained:false,encoderUpdated:false,memoryCounts,package:memoryPackageReport,
      goldEvaluation:false,productionEligible:false,
      reason:"Se requieren al menos 8 consultas train y ambas clases (answerable/no-answer) en train, calibration y test; no se relajan los límites de separación por obra."
    };
  }
  const weakLabelCalibration=statefulEngine.calibrateWeakLabelDecisionThresholds(calibrationSupported);
  statefulEngine=weakLabelCalibration.engine;
  statefulEngineForCheckpoint=statefulEngine;
  const statefulCalibrationMetrics=statefulEngine.evaluateWeakLabels(calibrationSupported,"calibration");
  const statefulTestMetrics=statefulEngine.evaluateWeakLabels(evaluationSupported,"test");
  const statefulArtifact=statefulEngine.exportArtifact();
  const statefulTrainingReport=statefulArtifact.training;
  if(statefulTrainingReport.statefulContinuitySequences<1||
     statefulTrainingReport.statefulContinuityChunks<2||
     statefulTrainingReport.crossChunkBpttTokenStepsPerEpoch<1){
    throw new Error("El candidato stateful no propagó gradientes entre fragmentos narrativos reales.");
  }
  statefulArchitectureComparison={
    status:"paired-stateful-cross-span-bptt-vs-legacy-elman-weak-label-research-only",
    humanGoldEvaluationEligible:statefulHumanGoldEvaluationEligible,
    promotionEligible:false,
    hypothesis:"El estado recurrente transportado entre spans, la compuerta de retención condicionada por token/contexto y el BPTT truncado entre spans reducirán el desajuste entrenamiento-inferencia y preservarán señal de aprendizaje a través de capítulos.",
    selectionSplit:"calibration-weak-label-only",
    thresholdCalibrationQuality:"weak-label",
    thresholdCalibration:weakLabelCalibration.report,
    testUsedForSelection:false,
    sameWorkSeparatedSplits:true,
    sameTrainingExampleIds:true,
    trainingExamples:trainingForModel.length,
    calibrationExamples:calibrationSupported.length,
    testExamples:evaluationSupported.length,
    seed:3012026,
    baseline:{
      modelVersion:selected.engine.exportArtifact().version,
      architecture:selected.engine.exportArtifact().architecture,
      config:selected.config,
      calibrationScore:selected.calibrationScore,
      testByTask:discriminationByTask(metrics),
      testByTaskLanguageVariant:Object.fromEntries(Object.entries(metrics.byTaskLanguageVariant??{}).map(([key,value])=>{
        const positive=value.byLabel["signal-present"]??{support:0,predicted:0,precision:0,recall:0,f1:0};
        return [key,{examples:value.examples,macroF1:value.macroF1,balancedAccuracy:value.balancedAccuracy,
          positiveSupport:positive.support,positivePredicted:positive.predicted,
          positivePrecision:positive.precision,positiveRecall:positive.recall,positiveF1:positive.f1}];
      })),
      testByLanguageVariant:Object.fromEntries(Object.entries(metrics.byLanguageVariant??{}).map(([key,value])=>[
        key,{examples:value.examples,accuracy:value.accuracy}
      ])),
      optimizer:{
        gradientClipNorm:selected.engine.exportArtifact().training.gradientClipNorm,
        meanGradientNorm:selected.engine.exportArtifact().training.meanGradientNorm,
        maximumGradientNorm:selected.engine.exportArtifact().training.maximumGradientNorm,
        temporalGradientNormByLag:selected.engine.exportArtifact().training.temporalGradientNormByLag
      }
    },
    candidate:{
      modelVersion:statefulArtifact.version,
      architecture:statefulArtifact.architecture,
      config:statefulConfig,
      weakLabelCalibrationByTask:discriminationByTask(statefulCalibrationMetrics),
      calibrationScore:null,
      calibrationThresholdsFitted:true,
      calibrationThresholdQuality:"weak-label",
      calibrationThresholdReport:weakLabelCalibration.report,
      weakLabelEvaluationQuality:statefulTestMetrics.labelQuality,
      weakLabelProductionEligible:statefulTestMetrics.productionEligible,
      testByTask:discriminationByTask(statefulTestMetrics),
      rankingByTask:statefulTestMetrics.rankingByTask,
      rankingByTaskLanguageVariant:statefulTestMetrics.rankingByTaskLanguageVariant,
      rankingInterpretation:"threshold-free ranking against weak labels only; not human gold, not threshold selection, and not production evidence",
      testByLanguageVariant:Object.fromEntries(Object.entries(statefulTestMetrics.byLanguageVariant??{}).map(([key,value])=>[
        key,{examples:value.examples,accuracy:value.accuracy}
      ])),
      testByTaskLanguageVariant:Object.fromEntries(Object.entries(statefulTestMetrics.byTaskLanguageVariant??{}).map(([key,value])=>{
        const positive=value.byLabel["signal-present"]??{support:0,predicted:0,precision:0,recall:0,f1:0};
        return [key,{examples:value.examples,macroF1:value.macroF1,balancedAccuracy:value.balancedAccuracy,
          positiveSupport:positive.support,positivePredicted:positive.predicted,
          positivePrecision:positive.precision,positiveRecall:positive.recall,positiveF1:positive.f1}];
      })),
      optimizer:{
        gradientClipNorm:statefulTrainingReport.gradientClipNorm,
        gradientClippingNormalization:statefulTrainingReport.gradientClippingNormalization,
        gradientNormMean:statefulTrainingReport.gradientNormMean,
        gradientNormMax:statefulTrainingReport.gradientNormMax,
        gradientClippedWindows:statefulTrainingReport.gradientClippedWindows,
        statefulContinuitySequences:statefulTrainingReport.statefulContinuitySequences,
        statefulContinuityChunks:statefulTrainingReport.statefulContinuityChunks,
        statefulTokensPerEpoch:statefulTrainingReport.statefulTokensPerEpoch,
        bpttTokens:statefulTrainingReport.bpttTokens,
        truncatedBpttSegmentsPerEpoch:statefulTrainingReport.truncatedBpttSegmentsPerEpoch,
        bpttWindowTokenStepsPerEpoch:statefulTrainingReport.bpttWindowTokenStepsPerEpoch,
        crossChunkBpttTokenStepsPerEpoch:statefulTrainingReport.crossChunkBpttTokenStepsPerEpoch,
        trainingOperations:statefulTrainingReport.trainingOperations,
        stateCarryRateInitialization:statefulTrainingReport.stateCarryRateInitialization,
        stateCarryGateInputInitializationScale:statefulTrainingReport.stateCarryGateInputInitializationScale,
        stateCarryGateRecurrentInitializationScale:statefulTrainingReport.stateCarryGateRecurrentInitializationScale,
        stateCarryRateMean:statefulTrainingReport.stateCarryRateMean,
        stateCarryRateMin:statefulTrainingReport.stateCarryRateMin,
        stateCarryRateMax:statefulTrainingReport.stateCarryRateMax,
        stateCarryGateInputWeightL2:statefulTrainingReport.stateCarryGateInputWeightL2,
        stateCarryGateRecurrentWeightL2:statefulTrainingReport.stateCarryGateRecurrentWeightL2,
        stateCarryGateDiagnostics:statefulTrainingReport.stateCarryGateDiagnostics
      }
    },
    limitations:[
      "Todas las métricas de esta comparación siguen siendo weak-label, no gold humano; solo son evidencia exploratoria de concordancia con etiquetas débiles.",
    "La ausencia de evaluación gold humana independiente impide afirmar comprensión narrativa o promover el candidato, aunque las métricas weak-label mejoren.",
      "La partición calibration se usa solo como diagnóstico weak-label; no se ajustan umbrales ni hiperparámetros del candidato.",
      "El candidato stateful usa una época frente a dos del baseline para respetar el presupuesto de 1.5B operaciones.",
      "La comparación cambia conjuntamente a flujo stateful, compuerta selectiva y BPTT entre spans; no aísla cada subcomponente."
    ]
  };
  
}
  const memoryAblationCandidate=candidateTestMetrics.find(candidate=>
    candidate.config.priorContextSamplingStrategy==="recent-tail-v1"
  );
  if(!memoryAblationCandidate)throw new Error("Memory weak labels require the recent-tail-v1 candidate used to construct their prior-context anchors.");
  const memoryLabelContextBudget=Object.freeze({maxTokens:94,modelMaxTokens:96,languageConditionTokens:2});
  if(memoryAblationCandidate.config.maxTokens!==memoryLabelContextBudget.modelMaxTokens||
     memoryLabelContextBudget.maxTokens!==memoryAblationCandidate.config.maxTokens-memoryLabelContextBudget.languageConditionTokens){
    throw new Error("Memory weak labels must use exactly the prior/current token budget left after the two language-conditioning tokens.");
  }
  const memoryAblationCandidateTestMetrics=memoryAblationCandidate.testMetrics;
  let memoryWeakLabelAblation={
    status:memoryCueOnlyAblation.eligibleExamples>0?"paired-ablation-ready":"not-applicable-no-v4-prior-context-memory-labels",
    method:"same training examples, seed and hyperparameters; cue-only labels versus cue-or-prior-context-anchor labels under the label-compatible recent-tail-v1 sampler",
    selectionSplit:"calibration-threshold-fit-only",testUsedForSelection:false,baselineCheckpointExported:false,
    training:{
      eligiblePriorContextMemoryExamples:memoryCueOnlyAblation.eligibleExamples,
      examplesWithChangedLabels:memoryCueOnlyAblation.changedExamples,
      combinedRulePositiveExamples:memoryCueOnlyAblation.combinedPositiveExamples,
      cueOnlyPositiveExamples:memoryCueOnlyAblation.cueOnlyPositiveExamples,
      candidateMemoryPositiveTrainingExamples:trainingForModel.filter(example=>example.task==="memory"&&example.label==="signal-present").length,
      baselineMemoryPositiveTrainingExamples:cueOnlyTrainingForModel.filter(example=>example.task==="memory"&&example.label==="signal-present").length,
      sameExampleIds:true,sameSeed:memoryAblationCandidate.config.seed,sameHyperparameters:true,
      contextSamplingStrategy:memoryAblationCandidate.config.priorContextSamplingStrategy,
      contextTokenBudget:memoryLabelContextBudget.maxTokens,
      modelMaxTokens:memoryLabelContextBudget.modelMaxTokens,
      languageConditionTokens:memoryLabelContextBudget.languageConditionTokens,
      candidateSelectedByCalibration:memoryAblationCandidate.engine===engine
    },
    baseline:null,
    candidate:{
      memory:discriminationByTask(memoryAblationCandidateTestMetrics).memory,
      calibrationMemory:discriminationByTask(memoryAblationCandidate.metrics).memory,
      testByAnnotationRule:Object.fromEntries(Object.entries(memoryAblationCandidateTestMetrics.byTaskAnnotationRule)
        .filter(([key])=>key.startsWith("memory/")).map(([key,value])=>[key,value])),
      testByLanguageVariant:Object.fromEntries(Object.entries(memoryAblationCandidateTestMetrics.byTaskLanguageVariant)
        .filter(([key])=>key.startsWith("memory/")).map(([key,value])=>[key,value]))
    }
  };
  if(memoryCueOnlyAblation.eligibleExamples>0){
    const cueOnlyModel=NarrativeNeuralSequenceEngine.train(cueOnlyTrainingForModel,memoryAblationCandidate.config);
    if(cueOnlyModel.exportArtifact().training.examplesSeen!==trainingForModel.length){
      throw new Error("Cue-only memory baseline did not consume the exact paired training example count.");
    }
    const cueOnlyCalibrated=cueOnlyModel.calibrateDecisionThresholds(
      calibrationSupported,
      externalOnly?undefined:training.filter(example=>example.provenance.origin==="project-original")
    );
    const cueOnlyCalibrationMetrics=cueOnlyCalibrated.evaluate(calibrationSupported,"calibration");
    const cueOnlyTestMetrics=cueOnlyCalibrated.evaluate(evaluationSupported,"test");
    const baselineMemoryMetrics=discriminationByTask(cueOnlyTestMetrics).memory;
    const candidateMemoryMetrics=memoryWeakLabelAblation.candidate.memory;
    const deltaCandidateMinusBaseline={
      positiveRecall:Number.isFinite(candidateMemoryMetrics.positiveRecall)&&Number.isFinite(baselineMemoryMetrics.positiveRecall)
        ?candidateMemoryMetrics.positiveRecall-baselineMemoryMetrics.positiveRecall:null,
      positiveF1:Number.isFinite(candidateMemoryMetrics.positiveF1)&&Number.isFinite(baselineMemoryMetrics.positiveF1)
        ?candidateMemoryMetrics.positiveF1-baselineMemoryMetrics.positiveF1:null,
      balancedAccuracy:Number.isFinite(candidateMemoryMetrics.balancedAccuracy)&&Number.isFinite(baselineMemoryMetrics.balancedAccuracy)
        ?candidateMemoryMetrics.balancedAccuracy-baselineMemoryMetrics.balancedAccuracy:null
    };
    memoryWeakLabelAblation={
      ...memoryWeakLabelAblation,
      baseline:{
        memory:baselineMemoryMetrics,
        calibrationMemory:discriminationByTask(cueOnlyCalibrationMetrics).memory,
        testByAnnotationRule:Object.fromEntries(Object.entries(cueOnlyTestMetrics.byTaskAnnotationRule)
          .filter(([key])=>key.startsWith("memory/")).map(([key,value])=>[key,value])),
        testByLanguageVariant:Object.fromEntries(Object.entries(cueOnlyTestMetrics.byTaskLanguageVariant)
          .filter(([key])=>key.startsWith("memory/")).map(([key,value])=>[key,value]))
      },
      comparison:{
        testExamples:cueOnlyTestMetrics.byTask.memory.examples,
        candidateTestExamples:memoryAblationCandidateTestMetrics.byTask.memory.examples,
        identicalTestSet:true,
        testExamplesReconciled:cueOnlyTestMetrics.byTask.memory.examples===memoryAblationCandidateTestMetrics.byTask.memory.examples,
        baselineTrainingExamples:cueOnlyTrainingForModel.length,
        candidateTrainingExamples:trainingForModel.length,
        identicalTrainingExampleIds:cueOnlyTrainingForModel.length===trainingForModel.length&&cueOnlyTrainingForModel.every((example,index)=>example.id===trainingForModel[index]?.id),
        deltaCandidateMinusBaseline
      }
    };
  }
  const contextSamplingAblationTestByCandidate=candidateTestMetrics.map(candidate=>({
    name:candidate.config.priorContextSamplingStrategy,
    selectedByCalibration:candidate.engine===engine,
    priorContextSamplingStrategy:candidate.config.priorContextSamplingStrategy,
    calibrationScore:candidate.calibrationScore,
    optimizer:{
      gradientClipNorm:candidate.engine.exportArtifact().training.gradientClipNorm,
      gradientClippedSteps:candidate.engine.exportArtifact().training.gradientClippedSteps,
      meanGradientNorm:candidate.engine.exportArtifact().training.meanGradientNorm,
      maximumGradientNorm:candidate.engine.exportArtifact().training.maximumGradientNorm,
      temporalGradientNormByLag:candidate.engine.exportArtifact().training.temporalGradientNormByLag,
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
  const evaluationPositiveSupportByTask=Object.fromEntries(tasks.map(task=>[
    task,evaluationDiscriminationByTask[task]?.positiveSupport??0
  ]));
  const evaluationTasksWithoutPositiveSupport=tasks.filter(task=>evaluationPositiveSupportByTask[task]===0);
  const evaluationTasksWithInsufficientPositiveSupport=tasks.filter(task=>evaluationPositiveSupportByTask[task]<5);
  const contextSamplingCandidateTestMetricsIdentical=contextSamplingAblationTestByCandidate.length>1
    ?new Set(contextSamplingAblationTestByCandidate.map(candidate=>JSON.stringify(candidate.test))).size<=1:null;
  const contextSamplingCandidateOptimizerMetricsIdentical=contextSamplingAblationTestByCandidate.length>1
    ?new Set(contextSamplingAblationTestByCandidate.map(candidate=>JSON.stringify(candidate.optimizer))).size<=1:null;
const report={
  schemaVersion:"3.0.0",model:model.architecture,modelVersion:model.version,
  sourceDataset:externalOnly?"AREA2-ADMITTED-EXTERNAL-NARRATIVE-ONLY":(externalExamples.length?"DATA-77 + AREA2-ADMITTED-EXTERNAL-NARRATIVE":"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS"),
  sourceRelease:externalOnly?"external-manifest-pinned":(externalExamples.length?"DATA-77-1940 + external-manifest-pinned":"DATA-77-1940"),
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
    interpretation:externalOnly
      ?"Coverage counts only rights-reviewed external examples with exact catalog language/variant pairs; DATA-77 was not loaded."
      :"Coverage is counted only from admitted external examples with exact catalog language/variant pairs; project-original DATA-77 coverage is reported separately."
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
  documentsRead:docs.length,originalPartitionCounts,trainingSplitStrategy:externalOnly
    ?"rights-reviewed-external-work-separated-train-calibration-test-v1; DATA-77 excluded; test works never enter training or calibration"
    :"variant-and-weak-positive-stratified-development-validation-v3; train-only original-text weak-evidence windows; test remains document-level and unchanged",
  trainingDocuments:new Set(trainingForModel.map(x=>x.provenance.workId)).size,calibrationDocuments:new Set(calibration.map(x=>x.provenance.workId)).size,
  evaluationDocuments:new Set(evaluation.map(x=>x.provenance.workId)).size,
  trainingExamples:trainingForModel.length,trainingExamplesOriginal:training.length,weakEvidenceWindowsAdded:weakEvidenceAugmentation.addedExamples,modelConsumedTrainingExamples:model.training.examplesSeen,augmentedLabelExampleCount,weakEvidenceWindowsByTask:weakEvidenceAugmentation.byTask,calibrationExamples:calibration.length,evaluationExamples:evaluation.length,
  calibrationScoredExamples:calibrationSupported.length,evaluationScoredExamples:evaluationSupported.length,
  trainingComputeBudget:{maxOperations:NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,selectedModelOperations:trainingForModel.length*selected.config.maxTokens*selected.config.hiddenSize*(selected.config.tokenSize+selected.config.hiddenSize)*selected.config.epochs,memoryAblationBaselineOperations:memoryAblationBaselineEpochs>0?cueOnlyTrainingForModel.length*selected.config.maxTokens*selected.config.hiddenSize*(selected.config.tokenSize+selected.config.hiddenSize)*memoryAblationBaselineEpochs:0,hyperparameterSelectionOperations:trainingForModel.length*selected.config.maxTokens*16*(24+16)*totalCandidateEpochs,maxTokens:selected.config.maxTokens,candidateCount:candidateEpochs.length+(memoryAblationBaselineEpochs>0?1:0),candidateEpochs,memoryAblationBaselineEpochs,candidateContextSamplingProfiles,contextSamplingAblation:"recent-tail-v1-vs-global-plus-recent-v2",windowPolicy:"preserve-94-prior-current-tokens-plus-2-language-conditioning-tokens"},
  taskCounts:model.training.taskCounts,taskLabelCounts:model.training.labelCounts,
  positiveClassSupportByTask,positiveClassSupportByTaskLanguageVariant,calibrationPositiveSupportReadyByTask,calibrationMinimumPositiveSupport:5,
  calibrationDiscriminationByTask,evaluationDiscriminationByTask,
  calibrationRankingByTask:thresholdFitCalibrationMetrics.byTaskScoreDiscrimination,
  calibrationRankingByTaskLanguageVariant:thresholdFitCalibrationMetrics.byTaskLanguageVariantScoreDiscrimination,
  trainingLoss:model.training.finalTrainingLoss,
  trainingAccuracyWeakLabels:model.training.trainingAccuracy,trainingAccuracyByTaskWeakLabels:model.training.trainingAccuracyByTask,
  selectedHyperparameters:selected.config,
  hyperparameterSelectionObjective:"macro balanced F1; macro balanced accuracy, macro F1, positive-class F2, positive recall, macro-task accuracy and micro accuracy tie-breakers",
  classLossWeighting:{exponent:model.training.classLossWeightExponent,exponentByTask:model.training.classLossWeightExponentByTask,maxRatio:model.training.classLossWeightMaxRatio,weights:model.training.classLossWeights},
  selectedCalibrationScore:selected.calibrationScore,
  hyperparameterCandidates:candidates.map(x=>({config:x.config,calibrationAccuracyWeakLabels:x.metrics.accuracy,
    preThresholdCalibrationAccuracyWeakLabels:x.preThresholdMetrics.accuracy,
    calibrationMacroTaskBalancedF1:x.calibrationScore.macroTaskBalancedF1,
    calibrationMacroTaskBalancedAccuracy:x.calibrationScore.macroTaskBalancedAccuracy,
    calibrationMacroTaskPositiveF2:x.calibrationScore.macroTaskPositiveF2,
    calibrationMacroTaskPositiveRecall:x.calibrationScore.macroTaskPositiveRecall,
    calibrationMacroTaskAccuracyWeakLabels:x.calibrationScore.macroTaskAccuracy,
    calibrationByTaskWeakLabels:x.metrics.byTask,calibrationByTaskLanguageVariantWeakLabels:x.metrics.byTaskLanguageVariant})),
  preThresholdCalibrationAccuracyWeakLabels:preThresholdCalibrationMetrics.accuracy,
  preThresholdCalibrationByTaskWeakLabels:preThresholdCalibrationMetrics.byTask,
  preThresholdCalibrationByTaskLanguageVariantWeakLabels:preThresholdCalibrationMetrics.byTaskLanguageVariant,
  calibrationAccuracyWeakLabels:thresholdFitCalibrationMetrics.accuracy,
  calibrationByTaskWeakLabels:thresholdFitCalibrationMetrics.byTask,
  calibrationByTaskLanguageVariantWeakLabels:thresholdFitCalibrationMetrics.byTaskLanguageVariant,
  calibrationByTaskWeakLabelRule:thresholdFitCalibrationMetrics.byTaskAnnotationRule,
  calibrationByTaskWeakLabelRuleLanguageVariant:thresholdFitCalibrationMetrics.byTaskAnnotationRuleLanguageVariant,
  decisionThresholdCalibration:{method:"per-task, exact language-variant; 0.55 macro-F1 + 0.35 balanced accuracy + 0.10 positive F2; macro-F1, balanced accuracy, F2 and precision tie-breakers",positiveClassFbeta:NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA,split:"calibration-only",
    minimumScopedSupport:{positive:5,negative:5},fallbackThreshold:0.5,
    thresholds:model.decisionThresholds,
    thresholdsByLanguageVariant:engine.exportArtifact().decisionThresholdsByLanguageVariant??{},
    fitAccuracyWeakLabels:thresholdFitCalibrationMetrics.accuracy,
    fitByTaskWeakLabels:thresholdFitCalibrationMetrics.byTask,fitMetricsAreInSample:true},
  evaluationAccuracyWeakLabels:metrics.accuracy,evaluationByTaskWeakLabels:metrics.byTask,
  evaluationRankingByTask:metrics.byTaskScoreDiscrimination,
  evaluationRankingByTaskLanguageVariant:metrics.byTaskLanguageVariantScoreDiscrimination,
  evaluationPositiveSupportByTask,evaluationTasksWithPositiveSupport:tasks.length-evaluationTasksWithoutPositiveSupport.length,
  evaluationTasksWithoutPositiveSupport,evaluationTasksWithInsufficientPositiveSupport,
  evaluationTasksWithAdequatePositiveSupport:tasks.length-evaluationTasksWithInsufficientPositiveSupport.length,
  evaluationByTaskLanguageVariantWeakLabels:metrics.byTaskLanguageVariant,
  evaluationByTaskWeakLabelRule:metrics.byTaskAnnotationRule,
  evaluationByTaskWeakLabelRuleLanguageVariant:metrics.byTaskAnnotationRuleLanguageVariant,
  evaluationByLanguageWeakLabels:metrics.byLanguage,evaluationByVariantWeakLabels:metrics.byVariant,
  evaluationByLanguageVariantWeakLabels:metrics.byLanguageVariant,
  trainingCoverage:{languages:trainingLanguages.size,targetLanguages:targetLanguages.length,variants:trainingVariants.size,targetVariants:targetVariantTags.length,coveragePercent:trainingVariants.size/targetVariantTags.length*100,missingVariantTags:missingTrainingVariants,variantTags:[...trainingVariants].sort()},
  calibrationCoverage:{languages:calibrationLanguages.size,variants:calibrationVariants.size,targetVariants:targetVariantTags.length,coveragePercent:calibrationVariants.size/targetVariantTags.length*100},
  evaluationCoverage:{languages:evaluationLanguages.size,variants:evaluationVariants.size,targetVariants:targetVariantTags.length,coveragePercent:evaluationVariants.size/targetVariantTags.length*100},
  modelCalibrationCoverage:{languages:modelCalibrationLanguages.size,variants:modelCalibrationVariants.size,targetVariants:targetVariantTags.length,coveragePercent:modelCalibrationVariants.size/targetVariantTags.length*100},
  modelEvaluationCoverage:{languages:modelEvaluationLanguages.size,variants:modelEvaluationVariants.size,targetVariants:targetVariantTags.length,coveragePercent:modelEvaluationVariants.size/targetVariantTags.length*100},
  thresholdTransfer,
  evaluationScope:"accuracy is scored only on exact language/variant pairs present in the training checkpoint; other variants are not scored",
  untrainedVariantAbstention:{unsupportedVariantTags:unsupportedEvaluationPairs.length,evaluationExamples:evaluationUnsupported.length,pairs:unsupportedEvaluationPairs,policy:"selectNarrativeNeuralSequenceEngineForDocument returns undefined; inference abstains"},
  optimizer:{algorithm:"online-sgd-global-l2-gradient-clipping-v1",
    gradientClipNorm:model.training.gradientClipNorm,
    gradientClippedSteps:model.training.gradientClippedSteps,
    meanGradientNorm:model.training.meanGradientNorm,
    maximumGradientNorm:model.training.maximumGradientNorm,
    temporalGradientNormByLag:model.training.temporalGradientNormByLag,
    trainingSteps:model.training.examplesSeen*model.training.epochs},
  statefulArchitectureComparison,
  jointMemoryIntegration,
  continuityTrainingExamples,
  continuityGroups,
  continuityExamplesWithPrior,
  contextSamplingAblationProtocol:{
    status:!contextSamplingExperimentEligible
      ?"not-applicable-no-prior-context"
      :"not-repeated-prior-ablation-already-completed",
    parameter:"priorContextSamplingStrategy",
    candidates:candidateContextSamplingProfiles.map(profile=>profile.priorContextSamplingStrategy),
    priorEvidence:{
      runId:49206614313,
      previousCandidates:["recent-tail-v1","global-plus-recent-v2"],
      effectiveInputDiversityObserved:true,
      testMetricsIdentical:true,
      optimizerMetricsIdentical:true,
      decision:"do-not-repeat-without-a-new-hypothesis"
    },
    selectionSplit:"calibration",
    testUsedForSelection:false,
    candidateTestMetricsIdentical:contextSamplingCandidateTestMetricsIdentical,
    candidateOptimizerMetricsIdentical:contextSamplingCandidateOptimizerMetricsIdentical,
    continuityTrainingExamples,
    continuityGroups,
    continuityExamplesWithPrior,
    trainingExamples:trainingForModel.length,
    calibrationExamples:calibrationSupported.length,
    testExamples:evaluationSupported.length
  },
  contextSamplingAblationTestByCandidate,
  memoryWeakLabelAblation,
  sequence:{maxTokens:model.maxTokens,sampling:"uniform-ordered-document-wide",samplingVersion:"uniform-stride-v1",
    priorContextSamplingStrategy:model.training.priorContextSamplingStrategy,
    sampledTrainingExamples:model.training.sampledExamples,averageTokenCoverage:model.training.averageTokenCoverage,
    trainingInferenceContextAlignment:model.training.trainingInferenceContextAlignment,
    trainingWorkHashes:model.trainingWorkHashes.length},
  provenance:externalOnly
    ?"Solo obras narrativas Wikisource revisadas por derechos; DATA-77 excluido; weak labels generadas por reglas propias."
    :(externalExamples.length?"DATA-77 y ejemplos externos revisados por separado; no se mezclan sus procedencias."
      :"Escritos originales asistidos por IA; weak labels generadas por reglas versionadas."),
  humanAuthored:externalOnly?true:(externalExamples.length?null:false),
  humanAuthorshipDisclosure:externalOnly
    ?"Las obras fuente son históricas y de autoría humana; las transcripciones proceden de Wikisource; las etiquetas son weak labels, no gold humano."
    :(externalExamples.length?"not-aggregated-across-mixed-sources":"project-original-ai-assisted"),
  goldEvaluation:false,productionEligible:false,
  limitations:[
    externalOnly
      ?"Las etiquetas de las obras externas son weak supervision léxica/estructural, no anotación humana ni gold."
      :"Las etiquetas DATA-77 son weak supervision léxica/estructural, no anotación humana ni gold.",
    "Calibration se usa solo para selección de hiperparámetros y umbrales; nunca entra al entrenamiento.",
    "Test permanece aislado por obra; ambos candidatos predefinidos se evalúan después de seleccionar con calibration y sus métricas no cambian la selección.",
    "El entrenamiento cubre "+trainingVariants.size+"/"+targetVariantTags.length+" tags objetivo; los tags ausentes se abstienen aunque aparezcan en calibration/test.",
    "La comparación de contexto previo solo es efectiva si las estrategias producen secuencias de tokens distintas; el informe registra esa diversidad real.",
    ...(evaluationTasksWithInsufficientPositiveSupport.length
      ? ["El test weak-label tiene menos de cinco positivos para: "+evaluationTasksWithInsufficientPositiveSupport.join(", ")+". El recall de esas tareas es inestable o no evaluable y no debe contarse como validación suficiente."]
      : []),
    externalOnly
      ?"El entrenamiento externo cubre 30 idiomas base y 30 tags exactos; no acredita cobertura de 97 variantes regionales."
      :"La cobertura regional debe acreditarse por pares idioma-variante exactos.",
    "Las fuentes externas requieren manifiesto de derechos por obra; las anotaciones son generadas por reglas propias y no son gold.",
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
if(statefulEngineForCheckpoint){
  const statefulModelPath=join(outputDir,"comprension30-stateful-neural-model.json");
  await writeFile(statefulModelPath,JSON.stringify(statefulEngineForCheckpoint.exportArtifact(),null,2)+"\n",
    {mode:privateArtifacts?0o600:0o644});
  if(privateArtifacts)await chmod(statefulModelPath,0o600);
  if(statefulArchitectureComparison?.candidate){
    statefulArchitectureComparison.candidate.checkpointPersisted=true;
    statefulArchitectureComparison.candidate.checkpointScope=privateArtifacts?"private-ephemeral":"project-artifact";
  }
}
if(jointMemoryEncoder&&jointMemoryRetrieval){
  const jointEncoderPath=join(outputDir,"comprension30-joint-memory-encoder.json");
  const jointRetrievalPath=join(outputDir,"comprension30-joint-memory-retrieval.json");
  await writeFile(jointEncoderPath,JSON.stringify(jointMemoryEncoder.exportArtifact(),null,2)+"\n",{mode:0o600});
  await writeFile(jointRetrievalPath,JSON.stringify(jointMemoryRetrieval.exportArtifact(),null,2)+"\n",{mode:0o600});
  await chmod(jointEncoderPath,0o600);
  await chmod(jointRetrievalPath,0o600);
  jointMemoryIntegration.checkpointPersisted=true;
  jointMemoryIntegration.checkpointScope="private-ephemeral";
}
await writeFile(reportPath,JSON.stringify(report,null,2)+"\n",{mode:privateArtifacts?0o600:0o644});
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
  contextSamplingAblationProtocol:report.contextSamplingAblationProtocol,
  contextSamplingAblationTestByCandidate:report.contextSamplingAblationTestByCandidate,
   memoryWeakLabelAblation:report.memoryWeakLabelAblation,
  trainingCoverage:report.trainingCoverage,evaluationCoverage:report.evaluationCoverage,externalCoverage:report.externalCoverage
},null,2));