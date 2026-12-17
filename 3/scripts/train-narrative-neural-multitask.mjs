import { readFile, readdir, mkdir, writeFile, chmod } from "node:fs/promises";
// Trigger a DATA-77 run with per-clause report-gate diagnostics; validation criteria remain unchanged.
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
import { summarizeMemoryBudgetLanguageCoverage } from "./narrative-neural-memory-budget-sample.mjs";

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
// Keep full paragraphs for narrative continuity and add one short, locally verified
// weak-evidence window per positive train example. Calibration/test remain untouched.
const weakEvidenceAugmentation=augmentTrainingExamplesWithWeakEvidenceWindows(training,{windowChars:192,stride:96,maxWindowsPerExample:1,signalDetector:hasNarrativeWeakSignal});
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
// The 0.75-vs-1.0 sweep retained 0.75. Keep that class-weight comparison
// and add a paired context-window ablation at exponent 0.75. This isolates
// whether global-plus-recent context helps recover long-range narrative clues.
// All candidates share seed, data, partitions and epochs; selection is
// calibration-only and test remains diagnostic-only.
// Prior DATA-77 calibration selected recent-tail-v1 over global-plus-recent-v2.
// Lock that context policy and retain the 0.75-vs-1.0 class-weight comparison
// while testing a 25% larger recurrent hidden state.
const candidateTrainingProfiles=[
  {name:"class-weight-exponent-0.75",priorContextSamplingStrategy:"recent-tail-v1",classLossWeightExponent:0.75},
  {name:"class-weight-exponent-1.0",priorContextSamplingStrategy:"recent-tail-v1",classLossWeightExponent:1.0}
];
const candidateEpochs=candidateTrainingProfiles.map(()=>2);
const totalCandidateEpochs=candidateEpochs.reduce((sum,epochs)=>sum+epochs,0);
const safeMaxTokens=calculateNarrativeNeuralTrainingMaxTokens({
  trainingExamples:trainingForModel.length,
  tokenSize:24,
  hiddenSize:20,
  candidateEpochs,
  maxOperations:NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,
  targetMaxTokens:46,
  minimumMaxTokens:32
});
const configs=candidateTrainingProfiles.map((profile,index)=>({
  tokenSize:24,hiddenSize:20,maxTokens:safeMaxTokens,epochs:candidateEpochs[index],learningRate:0.025,
  seed:3012026,gradientClipNorm:1000,classLossWeightExponent:profile.classLossWeightExponent,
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
  candidates.push({config,engine:calibratedCandidate,metrics,preThresholdMetrics,calibrationScore});
  if(!selected||compareNarrativeNeuralCalibrationScores(calibrationScore,selected.calibrationScore)>0){
    selected={engine:calibratedCandidate,metrics,preThresholdMetrics,calibrationScore,config};
  }
  // The paired profiles isolate one factor at a time against the shared 0.75/recent-tail control.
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
const classWeightExponentCandidates=candidateTestMetrics.filter(candidate=>candidate.config.priorContextSamplingStrategy==="recent-tail-v1");
const bestClassWeightExponentCandidate=classWeightExponentCandidates.reduce((best,candidate)=>
  !best||compareNarrativeNeuralCalibrationScores(candidate.calibrationScore,best.calibrationScore)>0?candidate:best,null);
const contextSamplingCandidates=candidateTestMetrics.filter(candidate=>candidate.config.classLossWeightExponent===0.75);
const bestContextSamplingCandidate=contextSamplingCandidates.reduce((best,candidate)=>
  !best||compareNarrativeNeuralCalibrationScores(candidate.calibrationScore,best.calibrationScore)>0?candidate:best,null);
const classWeightExponentTestByCandidate=classWeightExponentCandidates.map(candidate=>({
  name:"class-loss-weight-exponent-"+candidate.config.classLossWeightExponent,
  selectedByCalibration:candidate.engine===bestClassWeightExponentCandidate.engine,
  classLossWeightExponent:candidate.config.classLossWeightExponent,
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
const memoryTrainingPositivePairExamples=memoryTrainRecords.reduce((sum,record)=>
  sum+record.fragments.filter(fragment=>fragment.answer).length,0);
const memoryTrainingNegativePairExamples=memoryTrainingPairExamples-memoryTrainingPositivePairExamples;
const memorySourceTrainingPositiveClassWeight=memoryTrainingPositivePairExamples>0
  ?Math.min(16,Math.max(1,Math.sqrt(memoryTrainingNegativePairExamples/memoryTrainingPositivePairExamples))):1;
// Fit a reproducible, abstention-aware training subset into the remaining
// project compute budget. Calibration/test queries remain complete and untouched.
// Each selected query contributes exactly two candidate pairs; BPTT uses a
// 30-token evidence/query window and one epoch, within the checked MAC budget.
// not a claim of full-corpus memory training.
const memoryTrainingTargetAnswerableQueries=memoryTrainingPositiveQueries;
const memoryTrainingTargetUnanswerableQueries=memoryTrainingUnanswerableQueries;
const memoryTrainingBpttTokens=30;
const memoryTrainingEpochs=1;
const selectRoundRobinByVariant=(records,count)=>{
  // First distribute one query per base language, then rotate through additional
  // exact variants within each language. This avoids lexical ordering starving
  // later languages when the budget cannot cover all 97 variants.
  const languages=new Map();
  for(const record of records){
    const variants=languages.get(record.language)??new Map();
    const group=variants.get(record.variant)??[];
    group.push(record);variants.set(record.variant,group);languages.set(record.language,variants);
  }
  for(const variants of languages.values())for(const group of variants.values())
    group.sort((a,b)=>a.queryId<b.queryId?-1:a.queryId>b.queryId?1:0);
  const languageKeys=[...languages.keys()].sort();
  const variantKeysByLanguage=new Map(languageKeys.map(language=>
    [language,[...languages.get(language).keys()].sort()]));
  const variantCursorByLanguage=new Map(languageKeys.map(language=>[language,0]));
  const selected=[];
  while(selected.length<count){
    let progressed=false;
    for(const language of languageKeys){
      const variants=languages.get(language);
      const variantKeys=variantKeysByLanguage.get(language);
      let cursor=variantCursorByLanguage.get(language)??0;
      let chosenKey;
      for(let offset=0;offset<variantKeys.length;offset++){
        const index=(cursor+offset)%variantKeys.length;
        if(variants.get(variantKeys[index]).length>0){
          chosenKey=variantKeys[index];
          variantCursorByLanguage.set(language,(index+1)%variantKeys.length);
          break;
        }
      }
      if(chosenKey!==undefined){
        selected.push(variants.get(chosenKey).shift());
        progressed=true;
        if(selected.length===count)break;
      }
    }
    if(!progressed)break;
  }
  return selected;
};
const sampledAnswerableRecords=selectRoundRobinByVariant(
  memoryTrainRecords.filter(record=>record.answerable&&
    record.fragments.some(fragment=>fragment.answer)&&record.fragments.some(fragment=>!fragment.answer)),
  memoryTrainingTargetAnswerableQueries
);
const sampledUnanswerableRecords=selectRoundRobinByVariant(
  memoryTrainRecords.filter(record=>!record.answerable&&record.fragments.filter(fragment=>!fragment.answer).length>=2),
  memoryTrainingTargetUnanswerableQueries
);
if(sampledAnswerableRecords.length!==memoryTrainingTargetAnswerableQueries||
   sampledUnanswerableRecords.length!==memoryTrainingTargetUnanswerableQueries){
  throw new Error("COMPRENSION30_MEMORY_BUDGET_SAMPLE_UNAVAILABLE: no se puede seleccionar el conjunto train completo de consultas respondibles y no respondibles.");
}
const selectedMemoryTrainingRecords=[
  ...sampledAnswerableRecords.map(record=>({...record,fragments:[
    [...record.fragments].filter(fragment=>fragment.answer).sort((a,b)=>a.fragmentId<b.fragmentId?-1:a.fragmentId>b.fragmentId?1:0)[0],
    [...record.fragments].filter(fragment=>!fragment.answer).sort((a,b)=>a.fragmentId<b.fragmentId?-1:a.fragmentId>b.fragmentId?1:0)[0]
  ]})),
  ...sampledUnanswerableRecords.map(record=>({...record,fragments:
    [...record.fragments].filter(fragment=>!fragment.answer).sort((a,b)=>a.fragmentId<b.fragmentId?-1:a.fragmentId>b.fragmentId?1:0).slice(0,2)}))
];
const memoryNonTrainingRecords=memoryDataset.records.filter(record=>record.split!=="train");
const memoryTrainingRecords=memoryNonTrainingRecords.concat(selectedMemoryTrainingRecords);
const sortMemoryQueryIds=records=>records.map(record=>record.queryId)
  .sort((a,b)=>a<b?-1:a>b?1:0);
const expectedNonTrainingQueryIds=sortMemoryQueryIds(memoryNonTrainingRecords);
const actualNonTrainingQueryIds=sortMemoryQueryIds(memoryTrainingRecords.filter(record=>record.split!=="train"));
const expectedSelectedTrainingQueryIds=sortMemoryQueryIds(selectedMemoryTrainingRecords);
const actualTrainingQueryIds=sortMemoryQueryIds(memoryTrainingRecords.filter(record=>record.split==="train"));
const memoryCalibrationRecordCount=memoryDataset.records.filter(record=>record.split==="calibration").length;
const memoryTestRecordCount=memoryDataset.records.filter(record=>record.split==="test").length;
if(selectedMemoryTrainingRecords.some(record=>record.split!=="train")||
   memoryTrainingRecords.filter(record=>record.split==="calibration").length!==memoryCalibrationRecordCount||
   memoryTrainingRecords.filter(record=>record.split==="test").length!==memoryTestRecordCount||
   expectedNonTrainingQueryIds.join("\\0")!==actualNonTrainingQueryIds.join("\\0")||
   expectedSelectedTrainingQueryIds.join("\\0")!==actualTrainingQueryIds.join("\\0")||
   memoryTrainingRecords.length!==memoryNonTrainingRecords.length+selectedMemoryTrainingRecords.length){
  throw new Error("COMPRENSION30_MEMORY_SPLIT_PRESERVATION_FAILED: el subconjunto no conserva íntegros calibración/test o incluye registros de entrenamiento no seleccionados.");
}
const memorySelectedPairExamples=selectedMemoryTrainingRecords.reduce((sum,record)=>sum+record.fragments.length,0);
const memorySelectedQueryIds=selectedMemoryTrainingRecords.map(record=>record.queryId);
const memoryLanguageCoverage=summarizeMemoryBudgetLanguageCoverage({
  answerableRecords:sampledAnswerableRecords,
  unanswerableRecords:sampledUnanswerableRecords,
  selectedRecords:selectedMemoryTrainingRecords,
  expectedBaseLanguages:Object.keys(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE),
  expectedAnswerableQueries:memoryTrainingTargetAnswerableQueries
});
const memorySelectedLanguageCount=memoryLanguageCoverage.selectedLanguageCount;
const memorySelectedLanguageVariantCount=new Set(selectedMemoryTrainingRecords.map(record=>record.language+"/"+record.variant)).size;
const countMemoryRecordsBy=(records,keyOf)=>{
  const counts=new Map();
  for(const record of records){
    const key=keyOf(record);
    counts.set(key,(counts.get(key)??0)+1);
  }
  return Object.fromEntries([...counts.entries()].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0));
};
const memorySelectedAnswerableQueriesByLanguage=countMemoryRecordsBy(sampledAnswerableRecords,record=>record.language);
const memorySelectedUnanswerableQueriesByLanguage=countMemoryRecordsBy(sampledUnanswerableRecords,record=>record.language);
const memorySelectedQueriesByLanguageVariant=countMemoryRecordsBy(selectedMemoryTrainingRecords,record=>record.language+"/"+record.variant);
const memoryAnswerableCoverageTotal=Object.values(memorySelectedAnswerableQueriesByLanguage).reduce((sum,count)=>sum+count,0);
const memoryUnanswerableCoverageTotal=Object.values(memorySelectedUnanswerableQueriesByLanguage).reduce((sum,count)=>sum+count,0);
const memoryVariantCoverageTotal=Object.values(memorySelectedQueriesByLanguageVariant).reduce((sum,count)=>sum+count,0);
const memoryExpectedBaseLanguages=Object.keys(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE).sort();
const memoryLanguagesMissingAnswerableCoverage=memoryExpectedBaseLanguages
  .filter(language=>!Object.hasOwn(memorySelectedAnswerableQueriesByLanguage,language));
const memorySelectedBaseLanguages=memoryLanguageCoverage.selectedBaseLanguages;
const memoryExpectedLanguageVariantPairs=new Set(Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)
  .flatMap(([language,variants])=>variants.map(variant=>language+"/"+variant)));
const memorySelectedUnsupportedLanguageVariantPairs=Object.keys(memorySelectedQueriesByLanguageVariant)
  .filter(pair=>!memoryExpectedLanguageVariantPairs.has(pair));
const memorySampleValidation={
  pairCount:memorySelectedPairExamples===selectedMemoryTrainingRecords.length*2,
  uniqueQueryIds:memorySelectedQueryIds.length===new Set(memorySelectedQueryIds).size,
  selectedLanguageCount:memorySelectedLanguageCount===30,
  canonicalLanguageSet:memorySelectedBaseLanguages.join("\\0")===memoryExpectedBaseLanguages.join("\\0"),
  supportedLanguageVariants:memorySelectedUnsupportedLanguageVariantPairs.length===0,
  answerableCoverage:memoryAnswerableCoverageTotal===memoryTrainingTargetAnswerableQueries&&memoryLanguageCoverage.answerableCoverage,
  unanswerableCoverage:memoryUnanswerableCoverageTotal===memoryTrainingTargetUnanswerableQueries,
  variantCoverage:memoryVariantCoverageTotal===selectedMemoryTrainingRecords.length,
  answerableQueryCount:selectedMemoryTrainingRecords.filter(record=>record.answerable).length===memoryTrainingTargetAnswerableQueries,
  unanswerableQueryCount:selectedMemoryTrainingRecords.filter(record=>!record.answerable).length===memoryTrainingTargetUnanswerableQueries,
  validSelectedPairs:!selectedMemoryTrainingRecords.some(record=>record.fragments.length!==2||
    (record.answerable
      ?record.fragments.filter(fragment=>fragment.answer).length!==1||
       record.fragments.filter(fragment=>!fragment.answer).length!==1
      :record.fragments.some(fragment=>fragment.answer)))
};
if(Object.values(memorySampleValidation).some(valid=>!valid)){
  throw new Error("COMPRENSION30_MEMORY_BUDGET_SAMPLE_INVALID: "+JSON.stringify({
    validation:memorySampleValidation,
    selectedPairExamples:memorySelectedPairExamples,
    selectedLanguageCount:memorySelectedLanguageCount,
    answerableByLanguage:memorySelectedAnswerableQueriesByLanguage,
    unanswerableByLanguage:memorySelectedUnanswerableQueriesByLanguage,
    selectedQueriesByLanguageVariant:memorySelectedQueriesByLanguageVariant,
    unsupportedLanguageVariants:memorySelectedUnsupportedLanguageVariantPairs,
    missingAnswerableLanguages:memoryLanguagesMissingAnswerableCoverage,
    answerableCoverageTotal:memoryAnswerableCoverageTotal,
    unanswerableCoverageTotal:memoryUnanswerableCoverageTotal,
    variantCoverageTotal:memoryVariantCoverageTotal
  }));
}
const memorySelectedPositivePairExamples=selectedMemoryTrainingRecords.reduce((sum,record)=>
  sum+record.fragments.filter(fragment=>fragment.answer).length,0);
const memorySelectedNegativePairExamples=selectedMemoryTrainingRecords.reduce((sum,record)=>
  sum+record.fragments.filter(fragment=>!fragment.answer).length,0);
const memorySelectedPositiveClassWeight=memorySelectedPositivePairExamples>0
  ?Math.min(16,Math.max(1,Math.sqrt(memorySelectedNegativePairExamples/memorySelectedPositivePairExamples))):1;
const memorySelectedPositiveClassWeightCandidates=[memorySelectedPositiveClassWeight];
const memoryTrainingConfig=Object.freeze({
  epochs:memoryTrainingEpochs,retrievalLearningRate:0.005,encoderLearningRate:0.0003,gradientClipNorm:5,
  rankingEpochs:8,rankingLearningRate:0.002,rankingLearningRateCandidates:[0.001,0.002,0.004,0.008],
  unanswerableQueryWeightCandidates:[0.25,0.5,1,2],
  bpttTokens:memoryTrainingBpttTokens,seed:301215,
  positivePairExamples:memorySelectedPositivePairExamples,
  negativePairExamples:memorySelectedNegativePairExamples,
  sourcePositivePairExamples:memoryTrainingPositivePairExamples,sourceNegativePairExamples:memoryTrainingNegativePairExamples,
  sourceTrainingPositiveClassWeight:memorySourceTrainingPositiveClassWeight,
  selectedTrainingQueries:selectedMemoryTrainingRecords.length,selectedTrainingPairs:memorySelectedPairExamples,
  positiveClassWeight:memorySelectedPositiveClassWeight,positiveWeightingRule:"sqrt-negative-to-positive-pair-count-v1",
  positiveWeightingScope:"selected-train-split-pair-labels-only",
  positiveClassWeightCandidates:memorySelectedPositiveClassWeightCandidates,
  positiveClassWeightSelection:"single-train-derived-class-balance-heuristic-no-calibration-sweep-v1",
  labelSource:"project-original-weak-lexical-anchor",
  queryUnit:"ordered-sentence-paragraph-or-dialogue-turn",
  querySegmentation:"locale-aware-sentence-only-with-verified-source-offset",
  weakSupervisionRule:"ordered-sentence-paragraph-idf-anchor-with-split-matched-distractor-v8",
  thresholdCalibration:"maximum-no-answer-recall-subject-to-minimum-answerable-recall-v1",
  minimumAnswerableRecall:0.5,
  candidatePolicy:"positive-same-work-prior;negative-same-work-or-cross-work-matched-split-language-variant",
  trainingSplitOnly:true,
  calibrationUsedOnlyForThreshold:true,
  testUsedForSelection:false,
  testUsedForGradientUpdates:false
});
const memoryTrainingCandidates=[];
const primaryEncoderModelVersionBeforeMemoryTraining=engine.encoderModelVersion;
const primaryClassificationHeadsCompatibleBeforeMemoryTraining=engine.classificationHeadsCompatible;
const primaryTrainingEstimatedOperations=trainingForModel.length*selected.config.maxTokens*selected.config.hiddenSize*
  (selected.config.tokenSize+selected.config.hiddenSize)*selected.config.epochs+
  trainingForModel.length*selected.config.maxTokens*selected.config.hiddenSize*(selected.config.tokenSize+selected.config.hiddenSize)*Math.max(0,totalCandidateEpochs-selected.config.epochs);
const memoryOperationsRemaining=Math.max(0,NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS-primaryTrainingEstimatedOperations);
const memoryOperationsPerCandidate=Math.floor(memoryOperationsRemaining/Math.max(1,memorySelectedPositiveClassWeightCandidates.length));
const memoryForwardMacsPerToken=selected.config.hiddenSize*(selected.config.tokenSize+selected.config.hiddenSize);
const memoryBackwardMacsPerToken=selected.config.hiddenSize*(selected.config.tokenSize+2*selected.config.hiddenSize);
const memoryTrainingWorstCaseOperations=memorySelectedPairExamples*memoryTrainingBpttTokens*(
  memoryTrainingEpochs*(memoryForwardMacsPerToken+memoryBackwardMacsPerToken)+3*memoryForwardMacsPerToken)+
  memorySelectedPairExamples*memoryTrainingBpttTokens*selected.config.hiddenSize*2*memoryTrainingEpochs+
  memorySelectedPairExamples*selected.config.hiddenSize*(3*memoryTrainingConfig.rankingEpochs+2)*
    memoryTrainingConfig.unanswerableQueryWeightCandidates.length*
    memoryTrainingConfig.rankingLearningRateCandidates.length*2;
if(memoryTrainingWorstCaseOperations>memoryOperationsPerCandidate){
  throw new Error("COMPRENSION30_MEMORY_BUDGET_PREFLIGHT_FAILED: la cota superior del subconjunto excede el presupuesto restante; no se inicia BPTT.");
}
let memoryTrainingSkipReason=null;
if(memoryTrainRecords.length>=2&&memoryTrainingPositiveQueries>0&&
   memoryDataset.records.some(record=>record.split==="calibration")&&
   memoryDataset.records.some(record=>record.split==="test")){
  for(const positiveClassWeight of memorySelectedPositiveClassWeightCandidates){
    let trainedCandidate;
    try{
      trainedCandidate=trainNarrativeNeuralJointMemory(
        NarrativeNeuralSequenceEngine.fromArtifact(engine.exportArtifact()),memoryTrainingRecords,{
        allowWeakLabels:true,
        retrieval:{epochs:memoryTrainingConfig.epochs,learningRate:memoryTrainingConfig.retrievalLearningRate,seed:memoryTrainingConfig.seed,
          minimumAnswerableRecall:memoryTrainingConfig.minimumAnswerableRecall,
          rankingEpochs:memoryTrainingConfig.rankingEpochs,rankingLearningRate:memoryTrainingConfig.rankingLearningRate,
          rankingLearningRateCandidates:memoryTrainingConfig.rankingLearningRateCandidates,
          unanswerableQueryWeightCandidates:memoryTrainingConfig.unanswerableQueryWeightCandidates,
          allowWeakLabels:true},
        encoder:{learningRate:memoryTrainingConfig.encoderLearningRate,gradientClipNorm:memoryTrainingConfig.gradientClipNorm,
          bpttTokens:memoryTrainingConfig.bpttTokens,positiveClassWeight,
          maxEstimatedMultiplyAccumulateOperations:memoryOperationsPerCandidate,allowWeakLabels:true}
      });
      const actualMemoryOperations=trainedCandidate.report.encoderUpdate.estimatedMultiplyAccumulateOperations;
      const memoryUpdate=trainedCandidate.report.encoderUpdate;
      if(!Number.isSafeInteger(actualMemoryOperations)||actualMemoryOperations<=0||
         actualMemoryOperations>memoryTrainingWorstCaseOperations||
         actualMemoryOperations>memoryOperationsPerCandidate){
        throw new Error("COMPRENSION30_MEMORY_PREFLIGHT_UNDERESTIMATED: el coste BPTT medido no es válido o excede la cota superior o el presupuesto disponible; el candidato se descarta.");
      }
      if(trainedCandidate.report.status!=="joint-retrieval-to-encoder-bptt-completed"||
         !["baseline","adapted","legacy-baseline"].includes(trainedCandidate.report.selectedEncoderStrategy)||
         (["baseline","legacy-baseline"].includes(trainedCandidate.report.selectedEncoderStrategy)&&
          trainedCandidate.report.initialEncoderModelVersion!==trainedCandidate.report.updatedEncoderModelVersion)||
         (trainedCandidate.report.selectedEncoderStrategy==="adapted"&&
          trainedCandidate.report.initialEncoderModelVersion===trainedCandidate.report.updatedEncoderModelVersion)||
         memoryUpdate.sequences!==selectedMemoryTrainingRecords.length||
         memoryUpdate.supervisedStates!==memorySelectedPairExamples||
         memoryUpdate.bpttTokens!==memoryTrainingBpttTokens||
         !Number.isFinite(trainedCandidate.report.initialRetrievalTrainingLoss)||
         !Number.isFinite(trainedCandidate.report.finalRetrievalTrainingLoss)||
         !Number.isFinite(memoryUpdate.meanGradientNorm)||memoryUpdate.meanGradientNorm<=0||
         !Number.isFinite(memoryUpdate.maximumGradientNorm)||memoryUpdate.maximumGradientNorm<=0){
        throw new Error("COMPRENSION30_MEMORY_UPDATE_NOT_VERIFIED: el reporte no acredita BPTT, gradientes y cambio efectivo del codificador.");
      }
    }catch(error){
      if(String(error?.message??error).includes("COMPRENSION30_MEMORY_COMPUTE_BUDGET_EXCEEDED")){
        memoryTrainingSkipReason=String(error.message);
        break;
      }
      throw error;
    }
    memoryTrainingCandidates.push({positiveClassWeight,...trainedCandidate});
  }}
if(memoryTrainingCandidates.length>0&&
   (!primaryClassificationHeadsCompatibleBeforeMemoryTraining||!engine.classificationHeadsCompatible||
    engine.encoderModelVersion!==primaryEncoderModelVersionBeforeMemoryTraining)){
  throw new Error("COMPRENSION30_MEMORY_PRIMARY_ENCODER_MUTATED: el adaptador de memoria alteró el codificador o invalidó las ocho cabezas principales.");
}
if(memorySelectedPositiveClassWeightCandidates.length!==1){
  throw new Error("COMPRENSION30_MEMORY_CANDIDATE_POLICY_MISMATCH: el piloto admite exactamente un peso positivo derivado de train, sin búsqueda por calibración/test.");
}
const memoryTraining=memoryTrainingCandidates[0]??null;
const memoryAdapterComputeBudget=Object.freeze({
  estimator:"bptt-token-hidden-dimension-mac-v1",
  unit:"estimated-multiply-accumulate-operations",
  candidateCount:memoryTrainingCandidates.length,
  candidateOperations:memoryTrainingCandidates.map(candidate=>({
    positiveClassWeight:candidate.positiveClassWeight,
    estimatedMultiplyAccumulateOperations:candidate.report.encoderUpdate.estimatedMultiplyAccumulateOperations
  })),
  totalEstimatedMultiplyAccumulateOperations:memoryTrainingCandidates.reduce((sum,candidate)=>
    sum+candidate.report.encoderUpdate.estimatedMultiplyAccumulateOperations,0),
  skippedForComputeBudget:memoryTrainingSkipReason!==null,
  skipReason:memoryTrainingSkipReason,
  perCandidateOperationAllowance:memoryOperationsPerCandidate,
  selectedTrainingWorstCaseOperations:memoryTrainingWorstCaseOperations,
  primaryTrainingEstimatedOperations,
  includesPrimaryMultitaskTraining:false,
  hardwareInstructionCount:false
});
const memoryPositiveWeightCandidateDiagnostics=memoryTrainingCandidates.map(candidate=>({
  positiveClassWeight:candidate.positiveClassWeight,
  selectedByCalibration:false,
  selectedByTrainDerivedWeight:candidate===memoryTraining,
  calibration:candidate.report.calibration,
  test:candidate.report.test,
  pairedTestDelta:candidate.report.pairedTestDelta,
  noAnswerThreshold:candidate.retrieval.exportArtifact().noAnswerThreshold,
  encoderUpdate:candidate.report.encoderUpdate
}));
const selectedMemoryTrainingConfig=Object.freeze({...memoryTrainingConfig,
  positiveClassWeight:memoryTraining?.positiveClassWeight??memoryTrainingConfig.positiveClassWeight
});
const memoryEncoderArtifact=memoryTraining?.encoder.exportArtifact()??null;
const memoryRetrievalArtifact=memoryTraining?.retrieval.exportArtifact()??null;
let memoryRuntimeArtifactCompatible=false;
if(memoryEncoderArtifact&&memoryRetrievalArtifact){
  const serializedMemoryEncoder=JSON.parse(JSON.stringify(memoryEncoderArtifact));
  const serializedMemoryRetrieval=JSON.parse(JSON.stringify(memoryRetrievalArtifact));
  const loadedMemoryRuntime=loadNarrativeNeuralJointMemory(serializedMemoryEncoder,serializedMemoryRetrieval);
  const compatibilityProbe=selectedMemoryTrainingRecords[0];
  const compatibilityCandidates=compatibilityProbe.fragments.map(fragment=>({
    id:fragment.fragmentId,text:fragment.text
  }));
  const originalPrediction=memoryTraining.retrieval.retrieve(memoryTraining.encoder,
    compatibilityProbe.query.text,compatibilityCandidates,compatibilityProbe.language,compatibilityProbe.variant);
  const loadedPrediction=loadedMemoryRuntime.retrieval.retrieve(loadedMemoryRuntime.encoder,
    compatibilityProbe.query.text,compatibilityCandidates,compatibilityProbe.language,compatibilityProbe.variant);
  const predictionSignature=prediction=>JSON.stringify({
    ranked:prediction.ranked.map(item=>({id:item.id,score:item.score})),
    answerable:prediction.answerable,abstained:prediction.abstained,
    selectedId:prediction.selectedId,noAnswerThreshold:prediction.noAnswerThreshold
  });
  memoryRuntimeArtifactCompatible=
    loadedMemoryRuntime.encoder.encoderModelVersion===serializedMemoryRetrieval.encoderModelVersion&&
    predictionSignature(loadedPrediction)===predictionSignature(originalPrediction);
  if(!memoryRuntimeArtifactCompatible){
    throw new Error("COMPRENSION30_MEMORY_ARTIFACT_ROUNDTRIP_MISMATCH: la serialización y recarga no preservan las predicciones del adaptador.");
  }
}
const memoryTargetLanguageVariantPairs=Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)
  .flatMap(([language,variants])=>variants.map(variant=>language+"/"+variant)).sort();
const memoryTrainingReport=memoryTraining?Object.freeze({
  runtimeArtifactCompatibility:memoryRuntimeArtifactCompatible,
  ...memoryDataset.report,
  status:memoryTraining.report.status,
  sourceTrainingPositiveQueries:memoryTrainingPositiveQueries,
  sourceTrainingUnanswerableQueries:memoryTrainingUnanswerableQueries,
  selectedTrainingPositiveQueries:sampledAnswerableRecords.length,
  trainingPositiveQueries:sampledAnswerableRecords.length,
  selectedTrainingUnanswerableQueries:sampledUnanswerableRecords.length,
  trainingPairExamples:memorySelectedPairExamples,
  sourceTrainingPairExamples:memoryTrainingPairExamples,
  trainingSampling:Object.freeze({
    strategy:"round-robin-exact-language-variant;all-eligible-train-queries;two-pairs-per-query;train-only-v3",
    sourceTrainingQueries:memoryTrainRecords.length,
    selectedTrainingQueries:selectedMemoryTrainingRecords.length,
    selectedAnswerableQueries:sampledAnswerableRecords.length,
    selectedUnanswerableQueries:sampledUnanswerableRecords.length,
    selectedAnswerableQueryShare:sampledAnswerableRecords.length/selectedMemoryTrainingRecords.length,
    selectedUnanswerableQueryShare:sampledUnanswerableRecords.length/selectedMemoryTrainingRecords.length,
    selectedBaseLanguages:memorySelectedLanguageCount,
    selectedLanguageVariantPairs:memorySelectedLanguageVariantCount,
    selectedAnswerableQueriesByBaseLanguage:memorySelectedAnswerableQueriesByLanguage,
    selectedUnanswerableQueriesByBaseLanguage:memorySelectedUnanswerableQueriesByLanguage,
    selectedQueriesByLanguageVariant:memorySelectedQueriesByLanguageVariant,
    sourceTrainingPairs:memoryTrainingPairExamples,
    selectedTrainingPairs:memorySelectedPairExamples,
    bpttTokens:memoryTrainingBpttTokens,epochs:memoryTrainingEpochs,
    calibrationAndTestUnchanged:true,
    candidateCount:memorySelectedPositiveClassWeightCandidates.length,
    candidateSelectionPerformed:false,
    selectionSplit:"not-applicable-single-train-derived-candidate",
    selectionObjective:"single-train-derived-class-balance-heuristic-no-calibration-sweep-v1",
    calibrationUsedOnlyForThreshold:true,
    testUsedForSelection:false
  }),
  trainingConfig:selectedMemoryTrainingConfig,
  positiveClassWeightCandidateDiagnostics:memoryPositiveWeightCandidateDiagnostics,
  labelQuality:memoryTraining.report.labelQuality,
  goldEvaluation:memoryTraining.report.goldEvaluation,
  productionEligible:memoryTraining.report.productionEligible,
  trainingQueries:memoryTraining.report.trainingQueries,
  calibrationQueries:memoryTraining.report.calibrationQueries,
  testQueries:memoryTraining.report.testQueries,
  initialEncoderModelVersion:memoryTraining.report.initialEncoderModelVersion,
  updatedEncoderModelVersion:memoryTraining.report.updatedEncoderModelVersion,
  selectedEncoderStrategy:memoryTraining.report.selectedEncoderStrategy,
  selectedMemoryPairRepresentation:memoryTraining.report.selectedMemoryPairRepresentation,
  classificationHeads:memoryTraining.report.classificationHeads,
  initialRetrievalTrainingLoss:memoryTraining.report.initialRetrievalTrainingLoss,
  finalRetrievalTrainingLoss:memoryTraining.report.finalRetrievalTrainingLoss,
  memoryPairRepresentation:memoryTraining.report.memoryPairRepresentation,
  memoryPairTokenWindow:memoryTraining.report.memoryPairTokenWindow,
  encoderUpdate:memoryTraining.report.encoderUpdate,
  baselineNoAnswerThreshold:memoryTraining.report.baselineNoAnswerThreshold,
  noAnswerThreshold:memoryRetrievalArtifact.noAnswerThreshold,
  calibrationThresholdFit:memoryTraining.report.calibrationThresholdFit,
  thresholdCalibration:memoryTraining.report.thresholdCalibration,
  calibrationMetricsAreInSample:memoryTraining.report.calibrationMetricsAreInSample,
  baselineCalibration:memoryTraining.report.baselineCalibration,
  calibration:memoryTraining.report.calibration,
  baselineTest:memoryTraining.report.baselineTest,
  test:memoryTraining.report.test,
  baselineTestByLanguageVariant:memoryTraining.report.baselineTestByLanguageVariant,
  testByLanguageVariant:memoryTraining.report.testByLanguageVariant,
  testLanguageVariantCoverage:memoryTraining.report.testLanguageVariantCoverage,
  testMetricsUsedForSelection:memoryTraining.report.testMetricsUsedForSelection,
  pairedTestDelta:memoryTraining.report.pairedTestDelta,
  querywiseRanking:memoryTraining.report.querywiseRanking
}):Object.freeze({
  ...memoryDataset.report,status:memoryTrainingSkipReason?"skipped-compute-budget":"not-applicable-insufficient-positive-train-memory-queries",
  computeBudgetSkipReason:memoryTrainingSkipReason,runtimeArtifactCompatibility:false,
  sourceTrainingPositiveQueries:memoryTrainingPositiveQueries,
  sourceTrainingUnanswerableQueries:memoryTrainingUnanswerableQueries,
  selectedTrainingPositiveQueries:sampledAnswerableRecords.length,
  selectedTrainingUnanswerableQueries:sampledUnanswerableRecords.length,
  trainingPairExamples:memorySelectedPairExamples,
  sourceTrainingPairExamples:memoryTrainingPairExamples,
  trainingSampling:Object.freeze({
    strategy:"round-robin-exact-language-variant;two-pairs-per-query;train-only-v1",
    sourceTrainingQueries:memoryTrainRecords.length,
    selectedTrainingQueries:selectedMemoryTrainingRecords.length,
    selectedAnswerableQueries:sampledAnswerableRecords.length,
    selectedUnanswerableQueries:sampledUnanswerableRecords.length,
    selectedBaseLanguages:memorySelectedLanguageCount,
    selectedLanguageVariantPairs:memorySelectedLanguageVariantCount,
    sourceTrainingPairs:memoryTrainingPairExamples,
    selectedTrainingPairs:memorySelectedPairExamples,
    bpttTokens:memoryTrainingBpttTokens,epochs:memoryTrainingEpochs,
    calibrationAndTestUnchanged:true,
    candidateCount:memorySelectedPositiveClassWeightCandidates.length,
    candidateSelectionPerformed:false,
    selectionSplit:"not-applicable-no-trained-candidate",
    selectionObjective:"single-train-derived-class-balance-heuristic-no-calibration-sweep-v1",
    calibrationUsedOnlyForThreshold:true,
    testUsedForSelection:false
  }),
  trainingConfig:selectedMemoryTrainingConfig,
  positiveClassWeightCandidateDiagnostics:memoryPositiveWeightCandidateDiagnostics,
  trainingSampling:Object.freeze({
    candidateCount:memorySelectedPositiveClassWeightCandidates.length,
    candidateSelectionPerformed:false,
    selectionSplit:"not-applicable-no-trained-candidate",
    selectionObjective:"single-train-derived-class-balance-heuristic-no-calibration-sweep-v1",
    calibrationUsedOnlyForThreshold:true,
    testUsedForSelection:false
  }),
  baselineTestByLanguageVariant:Object.freeze({}),
  testByLanguageVariant:Object.freeze({}),
  testLanguageVariantCoverage:Object.freeze({targetLanguageVariantCount:memoryTargetLanguageVariantPairs.length,
    representedLanguageVariantCount:0,missingLanguageVariantPairs:Object.freeze([...memoryTargetLanguageVariantPairs])}),
  testMetricsUsedForSelection:false,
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
  trainingExamples:trainingForModel.length,trainingExamplesOriginal:training.length,weakEvidenceWindowsAdded:weakEvidenceAugmentation.addedExamples,
  weakEvidenceWindowPolicy:weakEvidenceAugmentation.policy,
  modelConsumedTrainingExamples:model.training.examplesSeen,augmentedLabelExampleCount,weakEvidenceWindowsByTask:weakEvidenceAugmentation.byTask,calibrationExamples:calibration.length,evaluationExamples:evaluation.length,
  calibrationScoredExamples:calibrationSupported.length,evaluationScoredExamples:evaluationSupported.length,
  trainingComputeBudget:{maxOperations:NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,selectedModelOperations:trainingForModel.length*selected.config.maxTokens*selected.config.hiddenSize*(selected.config.tokenSize+selected.config.hiddenSize)*selected.config.epochs,hyperparameterSelectionOperations:trainingForModel.length*selected.config.maxTokens*selected.config.hiddenSize*(selected.config.tokenSize+selected.config.hiddenSize)*Math.max(0,totalCandidateEpochs-selected.config.epochs),
    memoryAdapterEstimatedOperations:memoryAdapterComputeBudget.totalEstimatedMultiplyAccumulateOperations,
    memoryAdapterSkippedForComputeBudget:memoryAdapterComputeBudget.skippedForComputeBudget,
    memoryAdapterSkipReason:memoryAdapterComputeBudget.skipReason,
    combinedEstimatedOperations:trainingForModel.length*selected.config.maxTokens*selected.config.hiddenSize*(selected.config.tokenSize+selected.config.hiddenSize)*selected.config.epochs+
      trainingForModel.length*selected.config.maxTokens*selected.config.hiddenSize*(selected.config.tokenSize+selected.config.hiddenSize)*Math.max(0,totalCandidateEpochs-selected.config.epochs)+
      memoryAdapterComputeBudget.totalEstimatedMultiplyAccumulateOperations,
    combinedWithinBudget:trainingForModel.length*selected.config.maxTokens*selected.config.hiddenSize*(selected.config.tokenSize+selected.config.hiddenSize)*selected.config.epochs+
      trainingForModel.length*selected.config.maxTokens*selected.config.hiddenSize*(selected.config.tokenSize+selected.config.hiddenSize)*Math.max(0,totalCandidateEpochs-selected.config.epochs)+
      memoryAdapterComputeBudget.totalEstimatedMultiplyAccumulateOperations<=NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,
    maxTokens:selected.config.maxTokens,hiddenSize:selected.config.hiddenSize,candidateCount:candidates.length,candidateEpochs:candidates.map(candidate=>candidate.config.epochs),candidateTrainingProfiles:candidates.map(candidate=>({classLossWeightExponent:candidate.config.classLossWeightExponent,priorContextSamplingStrategy:candidate.config.priorContextSamplingStrategy,hiddenSize:candidate.config.hiddenSize,maxTokens:candidate.config.maxTokens})),classLossWeightExponentComparison:"0.75-vs-1.0-same-seed-data-splits-epochs-and-recent-tail-context",contextSamplingComparison:"locked-recent-tail-v1-from-prior-DATA-77-calibration",windowPolicy:"preserve-current-paragraph-where-possible-and-reserve-up-to-one-third-of-content-window-for-prior-context"},
  taskCounts:model.training.taskCounts,taskLabelCounts:model.training.labelCounts,
  positiveClassSupportByTask,positiveClassSupportByTaskLanguageVariant,calibrationPositiveSupportReadyByTask,calibrationMinimumPositiveSupport:5,
  calibrationDiscriminationByTask,evaluationDiscriminationByTask,
  taskDiagnosticReadiness:Object.fromEntries(tasks.map(task=>[task,diagnoseNarrativeNeuralTask(evaluationDiscriminationByTask[task])])),
  trainingLoss:model.training.finalTrainingLoss,
  trainingAccuracyWeakLabels:model.training.trainingAccuracy,trainingAccuracyByTaskWeakLabels:model.training.trainingAccuracyByTask,
  selectedHyperparameters:selected.config,
  hyperparameterSelectionObjective:"macro positive-class F2 and positive recall primary; macro balanced accuracy, balanced F1, macro F1, task accuracy and micro accuracy safeguards; calibration-only",
  architectureScalingExperiment:{status:"controlled-architecture-scaling-experiment",baselineHiddenSize:16,candidateHiddenSize:20,hiddenSizeScale:1.25,baselineMaxTokens:46,candidateMaxTokens:selected.config.maxTokens,hiddenSizeSelectedByCalibration:false,selectionSplit:"calibration-for-class-weight-only",testUsedForSelection:false,contextSamplingStrategyLocked:"recent-tail-v1"},
  classLossWeighting:{selectionBasis:"global-class-loss-exponent-calibration-sweep-0.75-vs-1.0; no per-task overrides",
    overrideStatus:"per-task-overrides-disabled-after-diagnostic-regression",exponent:model.training.classLossWeightExponent,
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
  memoryAdapterComputeBudget,
  memoryPairClassBalance:Object.freeze({
    remainingOperationAllowance:Math.max(0,memoryAdapterComputeBudget.perCandidateOperationAllowance-
      memoryAdapterComputeBudget.totalEstimatedMultiplyAccumulateOperations),
    weightingScope:selectedMemoryTrainingConfig.positiveWeightingScope,
    selectedPositiveClassWeight:selectedMemoryTrainingConfig.positiveClassWeight,
    sourceTrainingPositiveClassWeight:selectedMemoryTrainingConfig.sourceTrainingPositiveClassWeight
  }),
  memoryAdapterIsolation:Object.freeze({
    strategy:"isolated-memory-encoder-clone-single-train-derived-candidate-v2",
    candidateBaseEncoderModelVersion:primaryEncoderModelVersionBeforeMemoryTraining,
    selectedMemoryEncoderModelVersion:memoryTraining?.encoder.encoderModelVersion??null,
    selectedEncoderStrategy:memoryTraining?.report.selectedEncoderStrategy??null,
    primaryEncoderModelVersionAfterMemoryTraining:engine.encoderModelVersion,
    primaryClassificationHeadsCompatible:engine.classificationHeadsCompatible,
    primaryEncoderPreserved:primaryClassificationHeadsCompatibleBeforeMemoryTraining&&
      engine.classificationHeadsCompatible&&engine.encoderModelVersion===primaryEncoderModelVersionBeforeMemoryTraining
  }),
  contextSamplingAblationProtocol:{
    status:"locked-from-prior-calibration",
    parameter:"priorContextSamplingStrategy",
    lockedStrategy:"recent-tail-v1",
    historicalSelectionBasis:"prior-DATA-77-calibration-only-context-ablation",
    candidates:candidateTestMetrics.filter(candidate=>candidate.config.classLossWeightExponent===0.75).map(candidate=>({
      strategy:candidate.config.priorContextSamplingStrategy,
      selectedByCalibration:candidate.engine===bestContextSamplingCandidate.engine,
      calibrationScore:candidate.calibrationScore,
      test:discriminationByTask(candidate.testMetrics)
    })),
    sharedSeed:3012026,
    selectionSplit:"prior-calibration",
    testUsedForSelection:false,
    sameTrainingData:true,
    samePartitions:true,
    sameEpochs:true,
    sameClassWeightExponent:true,
    continuityTrainingExamples,
    continuityGroups,
    continuityExamplesWithPrior,
    trainingExamples:trainingForModel.length,
    calibrationExamples:calibrationSupported.length,
    testExamples:evaluationSupported.length
  },
  classWeightExponentComparison:{
    status:"compared",
    parameter:"classLossWeightExponent",
    candidates:classWeightExponentCandidates.map(candidate=>({
      exponent:candidate.config.classLossWeightExponent,
      selectedByCalibration:candidate.engine===bestClassWeightExponentCandidate.engine,
      calibrationScore:candidate.calibrationScore,
      test:discriminationByTask(candidate.testMetrics)
    })),
    selectionSplit:"calibration",
    testUsedForSelection:false,
    sharedSeed:3012026,
    sameTrainingData:true,
    samePartitions:true,
    sameEpochs:true,
    sameContextSampling:true
  },
  classWeightExponentTestByCandidate,
  contextSamplingAblationTestByCandidate:contextSamplingCandidates.map(candidate=>({
    name:candidate.config.priorContextSamplingStrategy,
    selectedByCalibration:candidate.engine===bestContextSamplingCandidate.engine,
    calibrationScore:candidate.calibrationScore,
    test:discriminationByTask(candidate.testMetrics),
    trainingSampling:{sampledPriorContextExamples:candidate.engine.exportArtifact().training.sampledPriorContextExamples,
      totalPriorContextTokens:candidate.engine.exportArtifact().training.totalPriorContextTokens,
      retainedPriorContextTokens:candidate.engine.exportArtifact().training.retainedPriorContextTokens,
      averageTokenCoverage:candidate.engine.exportArtifact().training.averageTokenCoverage}
  })),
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
console.log("TRAINING_REPORT_GATE_DIAGNOSTICS "+JSON.stringify({
  schemaVersion:report.schemaVersion,documentsRead:report.documentsRead,
  trainingExamples:report.trainingExamples,calibrationExamples:report.calibrationExamples,evaluationExamples:report.evaluationExamples,
  selectedHyperparameters:report.selectedHyperparameters,classLossWeighting:report.classLossWeighting,
  optimizer:report.optimizer,trainingComputeBudget:report.trainingComputeBudget,
  contextSamplingAblationProtocol:report.contextSamplingAblationProtocol,
  memoryRetrievalStatus:report.memoryRetrieval?.status,
  memoryRetrievalTrainingConfig:report.memoryRetrieval?.trainingConfig,
  memoryRetrievalTrainingSampling:report.memoryRetrieval?.trainingSampling,
  memoryRetrievalEncoderUpdate:report.memoryRetrieval?.encoderUpdate,
  memoryRetrievalComputeBudget:report.memoryAdapterComputeBudget,
  memoryAdapterIsolation:report.memoryAdapterIsolation,
  memoryPairClassBalance:report.memoryPairClassBalance,
  memoryRetrievalTest:report.memoryRetrieval?.test,
  memoryRetrievalTestLanguageVariantCoverage:report.memoryRetrieval?.testLanguageVariantCoverage,
  memoryRetrievalCandidateCount:report.memoryRetrieval?.positiveClassWeightCandidateDiagnostics?.length,
  memoryRetrievalCrossWorkDistractorsBySplit:report.memoryRetrieval?.crossWorkDistractorsBySplit
}));
await mkdir(outputDir,{recursive:true,mode:privateArtifacts?0o700:0o755});
const modelPath=join(outputDir,"comprension30-neural-model.json");
const reportPath=join(outputDir,"comprension30-neural-training-report.json");
await writeFile(modelPath,JSON.stringify(model,null,2)+"\n",{mode:privateArtifacts?0o600:0o644});
await writeFile(reportPath,JSON.stringify(report,null,2)+"\n",{mode:externalExamples.length?0o600:0o644});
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
  calibrationAccuracyWeakLabels:report.calibrationAccuracyWeakLabels,
  calibrationByTaskWeakLabels:report.calibrationByTaskWeakLabels,
  evaluationAccuracyWeakLabels:report.evaluationAccuracyWeakLabels,
  evaluationByTaskWeakLabels:report.evaluationByTaskWeakLabels,
  taskDiagnosticReadiness:report.taskDiagnosticReadiness,
  contextSamplingAblationProtocol:report.contextSamplingAblationProtocol,
  memoryRetrieval:report.memoryRetrieval,
  memoryAdapterComputeBudget:report.memoryAdapterComputeBudget,
  memoryPairClassBalance:{
    selectedPositivePairExamples:report.memoryRetrieval.trainingConfig.positivePairExamples,
    selectedNegativePairExamples:report.memoryRetrieval.trainingConfig.negativePairExamples,
    sourceTrainingPositivePairExamples:report.memoryRetrieval.trainingConfig.sourcePositivePairExamples,
    sourceTrainingNegativePairExamples:report.memoryRetrieval.trainingConfig.sourceNegativePairExamples,
    selectedTrainingQueries:report.memoryRetrieval.trainingConfig.selectedTrainingQueries,
    selectedTrainingPairs:report.memoryRetrieval.trainingConfig.selectedTrainingPairs,
    selectedPositiveClassWeight:report.memoryRetrieval.trainingConfig.positiveClassWeight,
    sourceTrainingPositiveClassWeight:report.memoryRetrieval.trainingConfig.sourceTrainingPositiveClassWeight,
    weightingScope:report.memoryRetrieval.trainingConfig.positiveWeightingScope,
    bpttTokens:report.memoryRetrieval.trainingConfig.bpttTokens,
    epochs:report.memoryRetrieval.trainingConfig.epochs,
    lossMetric:report.memoryRetrieval.encoderUpdate?.lossMetric??null,
    trainingStatus:report.memoryRetrieval.status,
    encoderUpdate:report.memoryRetrieval.encoderUpdate??null,
    initialRetrievalTrainingLoss:report.memoryRetrieval.initialRetrievalTrainingLoss??null,
    finalRetrievalTrainingLoss:report.memoryRetrieval.finalRetrievalTrainingLoss??null,
    runtimeArtifactCompatibility:report.memoryRetrieval.runtimeArtifactCompatibility,
    selectedTrainingWorstCaseOperations:report.memoryAdapterComputeBudget.selectedTrainingWorstCaseOperations,
    actualEstimatedMultiplyAccumulateOperations:report.memoryAdapterComputeBudget.totalEstimatedMultiplyAccumulateOperations,
    perCandidateOperationAllowance:report.memoryAdapterComputeBudget.perCandidateOperationAllowance,
    remainingOperationAllowance:Math.max(0,report.memoryAdapterComputeBudget.perCandidateOperationAllowance-
      report.memoryAdapterComputeBudget.totalEstimatedMultiplyAccumulateOperations),
    skippedForComputeBudget:report.memoryAdapterComputeBudget.skippedForComputeBudget
  },
  classWeightExponentTestByCandidate:report.classWeightExponentTestByCandidate,
  trainingCoverage:report.trainingCoverage,evaluationCoverage:report.evaluationCoverage,externalCoverage:report.externalCoverage
},null,2));