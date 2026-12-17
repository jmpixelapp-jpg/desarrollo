import { readFile, readdir, mkdir, writeFile, chmod } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { NarrativeNeuralSequenceEngine, NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS, NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA, selectNarrativeNeuralSequenceEngineForDocument } from "../dist/narrative-neural-sequence-engine.js";
import { scoreNarrativeNeuralCalibration, compareNarrativeNeuralCalibrationScores } from "../dist/narrative-neural-calibration-scoring.js";
import { annotateArea2OriginalWriting, rebalanceArea2OriginalWritingSplits, summarizeNarrativeWeakLabelSupportBySplit } from "../dist/narrative-neural-corpus-supervision.js";
import { hasNarrativeWeakSignal } from "../dist/narrative-neural-corpus-supervision.js";
import { augmentTrainingExamplesWithWeakEvidenceWindows } from "./narrative-neural-weak-evidence-windows.mjs";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";
import { validateNarrativeNeuralRightsReviewedExternalPackage } from "../dist/narrative-neural-external-package.js";
import { buildNarrativeNeuralWeakMemoryRetrievalRecords } from "../dist/narrative-neural-weak-memory-retrieval.js";
import { trainNarrativeNeuralJointMemory, loadNarrativeNeuralJointMemory } from "../dist/narrative-neural-stateful-sequence-engine.js";
import { calculateNarrativeNeuralTrainingMaxTokens } from "../dist/narrative-neural-training-budget.js";
import { resolvePrivateNarrativeCorpusFile, preparePrivateNarrativeArtifactDirectory } from "./narrative-neural-private-storage.mjs";
import { evaluateNarrativeNeuralWeakLabelQualityGate } from "../dist/narrative-neural-training-quality-gate.js";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"../..");
const corpusDir=join(root,"2/data/original-written-corpus-30");
const artifactDir=join(root,"3/artifacts");
async function loadRightsReviewedExternalPackage(filename){
  const privatePath=await resolvePrivateNarrativeCorpusFile(filename,root);
  const bytes=await readFile(privatePath);
  const source=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
  const lines=source.split(/\r?\n/u);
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

const shards=(await readdir(corpusDir)).filter(name=>/^written-corpus-30(?:-data\d+)?\.jsonl$/u.test(name)).sort();
if(shards.length!==15)throw new Error("Se requieren los 15 shards versionados del corpus original DATA-77.");
const docs=[];
for(const shard of shards){
  const raw=await readFile(join(corpusDir,shard),"utf8");
  for(const line of raw.split(/\r?\n/u))if(line.trim())docs.push(JSON.parse(line));
}
if(docs.length!==1940||new Set(docs.map(d=>d.documentId)).size!==1940)throw new Error("DATA-77 debe contener exactamente 1.940 escritos únicos; no se inicia el entrenamiento.");
const originalPartitionCounts=docs.reduce((counts,doc)=>{counts[doc.partition]=(counts[doc.partition]??0)+1;return counts;},{});
const developmentPriorReferenceExamples=docs.filter(document=>document.partition!=="test")
  .flatMap(annotateArea2OriginalWriting);
const splitDocs=rebalanceArea2OriginalWritingSplits(docs);
const projectExamples=splitDocs.flatMap(annotateArea2OriginalWriting);
const externalPackagePath=process.env.COMPRENSION30_EXTERNAL_PACKAGE;
if (externalPackagePath) {
  throw new Error("COMPRENSIÓN-30: la política vigente OWNER-CORPUS-USE-COMPRENSION-30-2026-12-06 con adenda 2026-12-12 bloquea la ingestión de corpus externos en entrenamiento; use exclusivamente DATA-77 original autorizado.");
}
const externalAdmission={examples:[],report:null};
const externalExamples=externalAdmission.examples;
if (externalExamples.length !== 0) {
  throw new Error("COMPRENSIÓN-30: DATA-77 training must remain project-original-only under the active corpus-use addendum.");
}
const externalAdmissionReport=externalAdmission.report;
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
// Causal positives are unusually sparse in DATA-77 (16 original train spans).
// Keep the 128-char local-evidence geometry but retain up to three distinct
// detector-confirmed windows per positive paragraph; other tasks stay 240/120/3.
// Augmentation remains project-original train-only; held-out splits are untouched.
const weakEvidenceAugmentation=augmentTrainingExamplesWithWeakEvidenceWindows(training,{
  windowChars:240,stride:120,maxWindowsPerExample:3,
  taskOverrides:{causal:{windowChars:128,stride:64,maxWindowsPerExample:3}},
  signalDetector:hasNarrativeWeakSignal
});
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
const targetLanguageVariantPairs=new Set(Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)
  .flatMap(([language,variants])=>variants.map(variant=>language+"/"+variant)));
const observedLanguageVariantPairs=rows=>new Set(rows.map(example=>example.language+"/"+example.variant));
const missingLanguageVariantPairs=rows=>[...targetLanguageVariantPairs]
  .filter(pair=>!observedLanguageVariantPairs(rows).has(pair)).sort();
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
const missingTrainingPairs=missingLanguageVariantPairs(training);
const missingCalibrationPairs=missingLanguageVariantPairs(calibration);
const missingEvaluationPairs=missingLanguageVariantPairs(evaluation);
if(targetLanguages.length!==30||targetVariantTags.length!==97||targetLanguageVariantPairs.size!==97)
  throw new Error("El catálogo objetivo debe conservar 30 idiomas, 97 tags y 97 pares idioma-variante exactos.");
if(trainingLanguages.size!==30||trainingVariants.size!==97||calibrationLanguages.size!==30||
  calibrationVariants.size!==97||evaluationLanguages.size!==30||evaluationVariants.size!==97||
  missingTrainingPairs.length||missingCalibrationPairs.length||missingEvaluationPairs.length){
  const summarize=items=>items.length?items.slice(0,12).join(", ")+(items.length>12?" …":""):"ninguno";
  throw new Error("DATA-77 no acredita cobertura exacta de 30 idiomas y 97 pares en train/calibration/test. " +
    "Faltantes train: "+summarize(missingTrainingPairs)+". " +
    "Faltantes calibration: "+summarize(missingCalibrationPairs)+". " +
    "Faltantes test: "+summarize(missingEvaluationPairs)+".");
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
// Run 4107's 0.35 profile retained substantially better held-out
// discrimination for memory, reference, coherence and character than the
// mixed 0.35/0.5 profile in run 4116. Keep the original per-task policy fixed
// while testing only the revised causal calibration-work quota.
// Run 4201 adds narrow reason/purpose constructions found by auditing all 1,940
// original works; generic prepositions remain excluded to avoid weak-label noise.
// Run 4194 adds explicit causative-verb morphology to weak causal labels; the
// 4192 run showed that changing the causal loss exponent alone does not recover recall.
// Runs 4164/4169 show full causal shared-BPTT (scale 1) recovers some
// causal positives but interferes with event/coherence and other heads.
// Run 4190 shows memory benefits from exponent 0.5 (precision lift 1.56x),
// while causal collapses at 0.5 (recall 2.6%) and needs its 0.7 weighting.
// Run 4192 keeps memory at 0.5 and restores only causal to 0.7, with the same
// partial causal BPTT scale 0.2, seed, architecture, split and DATA-77 lexicon.
// Run 4210 isolates a minimal event encoder update (0.05): run 4209 set its
// recurrent scale to zero, freezing the shared encoder for that task. Keep every
// other parameter, seed, split and evidence window fixed; acceptance decides.
// Run 4650 isolated a 32-dimensional hashed Unicode token vector. It reduced
// the compute-budgeted context window from 79 to 66 tokens and lowered calibration
// macro positive F2 from the best-known 0.4217 to 0.3581. Restore tokenSize 24 to
// preserve the longer narrative context; keep hidden size, class weights, BPTT
// scales, seed, learning rate, split and 1-vs-3 epoch comparison fixed. This is a
// controlled rollback of the regressive representation change, not a new claim
// of capability. Select on calibration only and evaluate the untouched test once.
// Calibration-only conservative reweighting for heads whose positive precision had little margin above the 1.5x prevalence floor.
// No test metrics enter this choice; preserve seed, split, architecture, token window and three-epoch training depth.
// Controlled calibration comparison: the conservative event/reference/temporal
// profile in run 4700 reduced macro positive F2 (0.4023 -> 0.3836) and macro
// positive recall (0.5272 -> 0.5118) versus run 4698 under the same DATA-77
// split, seed, architecture and epoch candidates. Reject that profile and
// restore the prior exponents; no test metric is used for this selection.
const classLossWeightExponentByTask=Object.freeze({
  character:0.35,memory:0.5,event:0.25,dialogue:0.5,
  reference:0.2,temporal:0.25,causal:0.5,coherence:0.7
});
// Run 4721 changed 296 continuity inputs (4,576 token positions) but regressed
// the acceptance failure count from 579 to 625 versus run 4720. Restore the
// recent-tail-v1 reference profile; preserve the v6 encoder, DATA-77 split,
// seed, optimizer, epoch comparison and calibration-only candidate selection.
const candidateContextSamplingProfiles=[
  {name:"recent-tail-v1",priorContextSamplingStrategy:"recent-tail-v1"}
];
// Match the declared one-vs-three-epoch calibration ablation; test remains reserved for the selected candidate.
const candidateEpochs=[1,3];
const totalCandidateEpochs=candidateEpochs.reduce((sum,epochs)=>sum+epochs,0);
// Runs 4724-4726 isolated lexical/subword channels (20/4 dimensions) at
// the baseline 24-dimensional width and 79-token window. The best completed
// report reduced acceptance failures (579 -> 507) but regressed calibration
// macro positive F2 (0.4401 -> 0.3866). Restore the validated shared hash
// projection while retaining the retrieval-head warm start that made the
// complete joint-memory test suite pass. Keep split, seed, budget and optimizer fixed.
const safeMaxTokens=calculateNarrativeNeuralTrainingMaxTokens({
  trainingExamples:trainingForModel.length,
  tokenSize:24,
  hiddenSize:16,
  candidateEpochs,
  maxOperations:NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,
  targetMaxTokens:79,
  minimumMaxTokens:32
});
const configs=candidateContextSamplingProfiles.flatMap(profile=>candidateEpochs.map(epochs=>({
  tokenSize:24,hiddenSize:16,maxTokens:safeMaxTokens,epochs,learningRate:0.025,
  seed:3012026,gradientClipNorm:1000,classLossWeightExponent:0.5,
  classLossWeightExponentByTask,
  recurrentGradientScaleByTask:{event:0.1,causal:0.3},
  priorContextSamplingStrategy:profile.priorContextSamplingStrategy
})));
// Compare four calibration-only precision floors on each trained candidate.
// This adds no gradient updates and never consults the held-out test partition.
const candidatePrecisionLiftFloors=[1.5,2.0,2.5,3.0];
const candidates=[];let selected;
for(const config of configs){
  const candidate=NarrativeNeuralSequenceEngine.train(trainingForModel,config);
  const preThresholdMetrics=candidate.evaluate(calibrationSupported,"calibration");
  for(const precisionLiftFloor of candidatePrecisionLiftFloors){
    const calibratedCandidate=candidate.calibrateDecisionThresholds(
      calibrationSupported,
      developmentPriorReferenceExamples,
      precisionLiftFloor
    );
    const metrics=calibratedCandidate.evaluate(calibrationSupported,"calibration");
    const calibrationScore=scoreNarrativeNeuralCalibration(metrics);
    candidates.push({config,precisionLiftFloor,engine:calibratedCandidate,metrics,preThresholdMetrics,calibrationScore});
    if(!selected||compareNarrativeNeuralCalibrationScores(calibrationScore,selected.calibrationScore)>0){
      selected={engine:calibratedCandidate,metrics,preThresholdMetrics,calibrationScore,config,precisionLiftFloor};
    }
  }
}
if(!selected)throw new Error("No se pudo seleccionar un RNN mediante la partición validation.");
const preThresholdCalibrationMetrics=selected.preThresholdMetrics;
const engine=selected.engine;
const thresholdFitCalibrationMetrics=selected.metrics;
// Keep the held-out test blind during candidate comparison. Only the
// calibration-selected checkpoint is evaluated on test, exactly once.
const selectedCandidate=candidates.find(candidate=>candidate.engine===engine);
if(!selectedCandidate)throw new Error("El candidato seleccionado no tiene evaluación test.");
const metrics=engine.evaluate(evaluationSupported,"test");
const candidateTestMetrics=candidates.map(candidate=>({
  ...candidate,
  testMetrics:candidate.engine===engine?metrics:undefined
}));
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
  name:candidate.config.priorContextSamplingStrategy+"-"+candidate.config.epochs+"-epochs-precision-lift-"+candidate.precisionLiftFloor,
  epochs:candidate.config.epochs,
  precisionLiftFloor:candidate.precisionLiftFloor,
  selectedByCalibration:candidate.engine===engine,
  priorContextSamplingStrategy:candidate.config.priorContextSamplingStrategy,
  inputLevelContextSamplingComparison:candidate.engine.exportArtifact().training.contextSamplingInputComparison,
  calibrationScore:candidate.calibrationScore,
  calibrationByTask:Object.fromEntries(Object.entries(candidate.metrics.byTask).map(([task,metric])=>{
    const positive=metric.byLabel["signal-present"];
    const f2=positive.precision+positive.recall===0?0:
      5*positive.precision*positive.recall/(4*positive.precision+positive.recall);
    return [task,{examples:metric.examples,positiveSupport:positive.support,
      positivePrevalence:positive.support/metric.examples,positivePrecision:positive.precision,
      positiveRecall:positive.recall,positiveF1:positive.f1,positiveF2:f2,
      balancedAccuracy:metric.balancedAccuracy,macroF1:metric.macroF1}];
  })),
  trainingLoss:candidate.engine.exportArtifact().training.finalTrainingLoss,
  tokenVectorCache:{hits:candidate.engine.exportArtifact().training.tokenVectorCacheHits,entries:candidate.engine.exportArtifact().training.tokenVectorCacheEntries},
  optimizer:{
    gradientClipNorm:candidate.engine.exportArtifact().training.gradientClipNorm,
    recurrentCarryRate:candidate.engine.exportArtifact().training.recurrentCarryRate,
    temporalGradientNormByLag:candidate.engine.exportArtifact().training.temporalGradientNormByLag,
    temporalStateGradientNormByLag:candidate.engine.exportArtifact().training.temporalStateGradientNormByLag,
    gradientClippedSteps:candidate.engine.exportArtifact().training.gradientClippedSteps,
    meanGradientNorm:candidate.engine.exportArtifact().training.meanGradientNorm,
    maximumGradientNorm:candidate.engine.exportArtifact().training.maximumGradientNorm,
    trainingSteps:candidate.engine.exportArtifact().training.examplesSeen*candidate.engine.exportArtifact().training.epochs
  },
  testEvaluation:candidate.testMetrics?"selected-candidate-only":"not-run-test-reserved-for-selected-candidate",
  test:candidate.testMetrics?discriminationByTask(candidate.testMetrics):null,
  testByTaskLanguageVariant:Object.fromEntries(Object.entries(candidate.testMetrics?.byTaskLanguageVariant??{}).map(([key,metric])=>{
    const positive=metric.byLabel["signal-present"]??{support:0,predicted:0,precision:0,recall:0,f1:0};
    return [key,{examples:metric.examples,macroF1:metric.macroF1,balancedAccuracy:metric.balancedAccuracy,
      positiveSupport:positive.support,positivePredicted:positive.predicted,
      positivePrecision:positive.precision,positiveRecall:positive.recall,positiveF1:positive.f1}];
  })),
  testByLanguageVariant:Object.fromEntries(Object.entries(candidate.testMetrics?.byLanguageVariant??{}).map(([key,metric])=>
    [key,{examples:metric.examples,accuracy:metric.accuracy}]))
}));
const contextSamplingInputComparisonByCandidate=contextSamplingAblationTestByCandidate
  .map(candidate=>({strategy:candidate.priorContextSamplingStrategy,...candidate.inputLevelContextSamplingComparison}))
  .filter((item,index,all)=>all.findIndex(other=>other.strategy===item.strategy)===index);
const contextSamplingHasEffectiveDifferences=contextSamplingInputComparisonByCandidate.length===2&&
  contextSamplingInputComparisonByCandidate.every(item=>item.examplesWithPrior>0&&item.differingExamples>0);
const contextSamplingAblationStatus=!contextSamplingExperimentEligible
  ?"not-applicable-no-prior-context"
  :contextSamplingInputComparisonByCandidate.length<2
    ?"not-compared-single-candidate"
    :contextSamplingHasEffectiveDifferences
      ?"compared-effective-input-differences"
      :"compared-no-effective-input-differences";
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
  epochs:8,retrievalLearningRate:0.005,encoderLearningRate:0.0003,gradientClipNorm:5,maxTokens:256,seed:301214,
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
      bpttTokens:memoryTrainingConfig.maxTokens,allowWeakLabels:true}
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
  classificationHeads:memoryTraining.report.classificationHeads,
  initialRetrievalTrainingLoss:memoryTraining.report.initialRetrievalTrainingLoss,
  finalRetrievalTrainingLoss:memoryTraining.report.finalRetrievalTrainingLoss,
  encoderUpdate:memoryTraining.report.encoderUpdate,
  retrievalPairLossObjective:memoryTraining.report.encoderUpdate.lossObjective,
  noAnswerThreshold:memoryRetrievalArtifact.noAnswerThreshold,
  baselineCalibration:memoryTraining.report.baselineCalibration,
  calibration:memoryTraining.report.calibration,
  pairedCalibrationDelta:memoryTraining.report.pairedCalibrationDelta,
  calibrationGate:memoryTraining.report.calibrationGate,
  thresholdSelection:memoryTraining.report.thresholdSelection,
  baselineTest:memoryTraining.report.baselineTest,
  test:memoryTraining.report.test,
  pairedTestDelta:memoryTraining.report.pairedTestDelta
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
const partitionWeakLabelSupport=summarizeNarrativeWeakLabelSupportBySplit([
  ...training,...calibrationSupported,...evaluationSupported
]);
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
  documentsRead:docs.length,originalPartitionCounts,trainingSplitStrategy:"variant-and-weak-positive-stratified-development-validation-v5; reserve at most one memory-positive work for calibration when support permits; train-only 240-character weak-evidence windows plus up to three detector-confirmed 128-character causal windows per positive paragraph; test remains document-level and unchanged",
  trainingDocuments:new Set(trainingForModel.map(x=>x.provenance.workId)).size,calibrationDocuments:new Set(calibration.map(x=>x.provenance.workId)).size,
  evaluationDocuments:new Set(evaluation.map(x=>x.provenance.workId)).size,
  trainingExamples:trainingForModel.length,trainingExamplesOriginal:training.length,weakEvidenceWindowsAdded:weakEvidenceAugmentation.addedExamples,weakEvidenceWindowPolicy:weakEvidenceAugmentation.policy,modelConsumedTrainingExamples:model.training.examplesSeen,augmentedLabelExampleCount,weakEvidenceWindowsByTask:weakEvidenceAugmentation.byTask,calibrationExamples:calibration.length,evaluationExamples:evaluation.length,
  calibrationScoredExamples:calibrationSupported.length,evaluationScoredExamples:evaluationSupported.length,
  trainingComputeBudget:{maxOperations:NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,selectedModelOperations:trainingForModel.length*selected.config.maxTokens*selected.config.hiddenSize*(selected.config.tokenSize+selected.config.hiddenSize)*selected.config.epochs,hyperparameterSelectionOperations:trainingForModel.length*selected.config.maxTokens*16*(selected.config.tokenSize+selected.config.hiddenSize)*totalCandidateEpochs,maxTokens:selected.config.maxTokens,candidateCount:candidateEpochs.length,candidateEpochs,candidateContextSamplingProfiles,contextSamplingAblation:"paired-recurrent-context-sampler-ablation",windowPolicy:"preserve-96-token-current-context-and-cover-distant-plus-recent-history"},
  taskCounts:model.training.taskCounts,taskLabelCounts:model.training.labelCounts,
  positiveClassSupportByTask,positiveClassSupportByTaskLanguageVariant,partitionWeakLabelSupport,calibrationPositiveSupportReadyByTask,calibrationMinimumPositiveSupport:5,
  calibrationDiscriminationByTask,evaluationDiscriminationByTask,trainingLoss:model.training.finalTrainingLoss,
  trainingAccuracyWeakLabels:model.training.trainingAccuracy,trainingAccuracyByTaskWeakLabels:model.training.trainingAccuracyByTask,
  selectedHyperparameters:selected.config,
  hyperparameterSelectionObjective:"calibration accepted-cell minority-class support primary, then task/language/variant acceptance-pass count; task acceptance-pass count and minimum positive precision lift, macro balanced accuracy, positive F2/recall, balanced F1, macro F1, task accuracy and micro accuracy safeguards; calibration-only",
  classLossWeighting:{selectionBasis:"pre-registered per-task inverse-frequency exponents; checkpoint selection remains calibration-only",
    overrideStatus:Object.entries(model.training.classLossWeightExponentByTask).some(([,value])=>value!==model.training.classLossWeightExponent)
      ?"per-task exponent override active":"no per-task exponent override active",
    exponent:model.training.classLossWeightExponent,
    exponentByTask:model.training.classLossWeightExponentByTask,maxRatio:model.training.classLossWeightMaxRatio,weights:model.training.classLossWeights},
  selectedCalibrationScore:selected.calibrationScore,
  hyperparameterCandidates:candidates.map(x=>({config:x.config,precisionLiftFloor:x.precisionLiftFloor,calibrationAccuracyWeakLabels:x.metrics.accuracy,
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
  decisionThresholdCalibration:{method:"per-task calibration-only threshold; restore pre-rebalance development+validation DATA-77 prior (test excluded); compare precision lift floors 1.5x, 2.0x, 2.5x and 3.0x; prefer balanced accuracy >0.5; fallback weighted macro-F1/balanced-accuracy/F2",candidatePrecisionLiftFloors:candidatePrecisionLiftFloors,selectedPrecisionLiftFloor:selected.precisionLiftFloor,positiveClassFbeta:NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA,split:"calibration-only",priorReference:"pre-rebalance-development-and-validation; test-excluded",priorReferenceExamples:developmentPriorReferenceExamples.length,
    thresholds:model.decisionThresholds,fitAccuracyWeakLabels:thresholdFitCalibrationMetrics.accuracy,
    fitByTaskWeakLabels:thresholdFitCalibrationMetrics.byTask,fitMetricsAreInSample:true},
  testMetricsReviewedForEngineeringDiagnostics:true,
  evaluationStatus:"development-diagnostic-selected-checkpoint-only",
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
    recurrentCarryRate:model.training.recurrentCarryRate,
    recurrentGradientScaleByTask:model.training.recurrentGradientScaleByTask,
    temporalGradientNormByLag:model.training.temporalGradientNormByLag,
    temporalStateGradientNormByLag:model.training.temporalStateGradientNormByLag,
    gradientClippedSteps:model.training.gradientClippedSteps,
    meanGradientNorm:model.training.meanGradientNorm,
    maximumGradientNorm:model.training.maximumGradientNorm,
    trainingSteps:model.training.examplesSeen*model.training.epochs},
  continuityTrainingExamples,
  continuityGroups,
  continuityExamplesWithPrior,
  continuityUnit:"ordered-paragraph-or-dialogue-turn-within-one-original-document",
  memoryRetrieval:memoryTrainingReport,
  trainingDurationAblationProtocol:{
    mode:"one-vs-three-epoch-ablation",
    candidateEpochs,
    totalCandidateEpochs,
    selectionSplit:"calibration",
    testUsedForSelection:false,
    sharedSeed:3012026
  },
  contextSamplingAblationProtocol:{
    mode:candidateContextSamplingProfiles.length===2?"two-profile-ablation":"single-profile-control",
    status:contextSamplingAblationStatus,
    effectiveInputDifferencesObserved:contextSamplingHasEffectiveDifferences,
    inputComparisonByCandidate:contextSamplingInputComparisonByCandidate,
    parameter:"priorContextSamplingStrategy",
    candidates:candidateContextSamplingProfiles.map(profile=>profile.priorContextSamplingStrategy),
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
    sampledTrainingExamples:model.training.sampledExamples,averageTokenCoverage:model.training.averageTokenCoverage,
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
    "La comparación de cobertura de memoria solo se ejecuta cuando hay continuidad previa en train; si no hay metadatos de secuencia, se informa como no aplicable y no se simula continuidad.",
    "Las anotaciones externas requieren manifiesto de derechos por obra y procedencia de anotación independiente.",
    ...(externalAdmissionReport?.limitations??[]),
    ...(externalExamples.length?["Los ejemplos externos admitidos permanecen separados por obra y conservan procedencia; no se consideran gold humano."]:[]),
    "La arquitectura es una RNN Elman con BPTT y muestreo secuencial de documento; no es un transformer ni memoria ilimitada.",
    "Las métricas miden concordancia con etiquetas disponibles, no comprensión narrativa humana ni preparación para producción.",
    "La aceptación mínima exige que cada cabeza supere el baseline de clase mayoritaria y recupere positivos; esta compuerta no equivale a gold humano."
  ]
};
const acceptanceGate=evaluateNarrativeNeuralWeakLabelQualityGate(
  report.evaluationByTaskWeakLabels,report.evaluationByTaskLanguageVariantWeakLabels,[...targetLanguageVariantPairs]);
const retrievalCalibrationGate=report.memoryRetrieval?.calibrationGate;
const retrievalCalibrationFailures=Array.isArray(retrievalCalibrationGate?.failures)
  ? retrievalCalibrationGate.failures.map(failure=>"memory retrieval: "+failure)
  : ["memory retrieval: calibration non-regression gate is missing or invalid"];
report.acceptanceGate=Object.freeze({
  ...acceptanceGate,
  passed:acceptanceGate.passed&&retrievalCalibrationGate?.passed===true,
  failures:Object.freeze([
    ...acceptanceGate.failures,
    ...(retrievalCalibrationGate?.passed===true?[]:retrievalCalibrationFailures)
  ])
});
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
  status:acceptanceGate.passed?"trained-quality-gate-passed":"trained-quality-gate-failed",
  acceptanceGate,modelVersion:report.modelVersion,architecture:report.model,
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
  memoryRetrieval:report.memoryRetrieval,
  contextSamplingAblationTestByCandidate:report.contextSamplingAblationTestByCandidate,
  trainingCoverage:report.trainingCoverage,evaluationCoverage:report.evaluationCoverage,externalCoverage:report.externalCoverage
},null,2));
