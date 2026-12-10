import { readFile, readdir, mkdir, writeFile, chmod } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { NarrativeNeuralSequenceEngine, NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS, NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA, selectNarrativeNeuralSequenceEngineForDocument } from "../dist/narrative-neural-sequence-engine.js";
import { scoreNarrativeNeuralCalibration, compareNarrativeNeuralCalibrationScores } from "../dist/narrative-neural-calibration-scoring.js";
import { annotateArea2OriginalWriting, rebalanceArea2OriginalWritingSplits } from "../dist/narrative-neural-corpus-supervision.js";
import { hasNarrativeWeakSignal } from "../dist/narrative-neural-corpus-supervision.js";
import { augmentTrainingExamplesWithWeakEvidenceWindows } from "./narrative-neural-weak-evidence-windows.mjs";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";
import { validateNarrativeNeuralRightsReviewedExternalPackage } from "../dist/narrative-neural-external-package.js";
import { buildHumanGoldNarrativeExamples } from "../dist/narrative-human-gold-training-adapter.js";
import { calculateNarrativeNeuralTrainingMaxTokens } from "../dist/narrative-neural-training-budget.js";
import { assessNarrativeHumanGoldLocaleCoverage } from "../dist/narrative-neural-human-gold-coverage.js";
import { capNarrativeNeuralTrainingWeakNegatives, capExternalNarrativeWeakExamplesToProjectSupport } from "../dist/narrative-neural-training-sampling.js";
import { resolvePrivateNarrativeCorpusFile, preparePrivateNarrativeArtifactDirectory } from "./narrative-neural-private-storage.mjs";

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

async function loadHumanGoldPackage(filename){
  const privatePath=await resolvePrivateNarrativeCorpusFile(filename,root);
  const bytes=await readFile(privatePath);
  const source=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
  let parsed;
  try{parsed=JSON.parse(source);}catch{throw new SyntaxError("El paquete human-gold privado no contiene JSON válido.");}
  const admitted=buildHumanGoldNarrativeExamples(parsed);
  return {examples:[...admitted.examples],report:admitted.report};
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
const splitDocs=rebalanceArea2OriginalWritingSplits(docs);
const projectExamples=splitDocs.flatMap(annotateArea2OriginalWriting);
const externalPackagePath=process.env.COMPRENSION30_EXTERNAL_PACKAGE;
const externalAdmission=externalPackagePath?await loadRightsReviewedExternalPackage(externalPackagePath):{examples:[],report:null};
const externalExamples=externalAdmission.examples;
const externalAdmissionReport=externalAdmission.report;
const humanGoldPackagePath=process.env.COMPRENSION30_HUMAN_GOLD_PACKAGE;
const humanGoldAdmission=humanGoldPackagePath
  ? await loadHumanGoldPackage(humanGoldPackagePath)
  : {examples:[],report:null};
const humanGoldExamples=humanGoldAdmission.examples;
const humanGoldAdmissionReport=humanGoldAdmission.report;
const outputDir=externalExamples.length || humanGoldExamples.length || process.env.COMPRENSION30_PRIVATE_ARTIFACT_DIR
  ? await preparePrivateNarrativeArtifactDirectory(process.env.COMPRENSION30_PRIVATE_ARTIFACT_DIR,root)
  : artifactDir;
const privateArtifacts=outputDir!==artifactDir;
// External text is admitted for the separate autoregressive language objective,
 // but heuristic narrative labels are excluded from semantic classifier training.
 // Keep this fail-closed guard so a future option change cannot silently promote
 // external weak labels into supervision for the eight narrative heads.
const externalWeakCap=capExternalNarrativeWeakExamplesToProjectSupport(
  externalExamples,projectExamples,{allowWeakLabels:false}
);
if(externalWeakCap.report.semanticWeakLabelsEnabled ||
   externalWeakCap.report.externalTrainAfter!==0 ||
   externalWeakCap.examples.some(example=>example.provenance?.origin==="external-corpus" &&
     example.provenance?.split==="train" && example.provenance?.purpose==="training")) {
  throw new Error("Las etiquetas heurísticas externas deben permanecer excluidas del clasificador semántico.");
}
const classifierExternalExamples=externalWeakCap.examples;
const examples=[...projectExamples,...classifierExternalExamples,...humanGoldExamples];
if(new Set(examples.map(x=>x.id)).size!==examples.length)throw new Error("IDs duplicados entre DATA-77 y paquete externo.");
const trainingSource=examples.filter(x=>x.provenance.split==="train");
const calibration=examples.filter(x=>x.provenance.split==="calibration");
const evaluation=examples.filter(x=>x.provenance.split==="test");
const tasks=["character","memory","event","dialogue","reference","temporal","causal","coherence"];
const trainingNegativeCap=capNarrativeNeuralTrainingWeakNegatives(trainingSource,3);
const training=trainingNegativeCap.examples;
const weakEvidenceAugmentation=augmentTrainingExamplesWithWeakEvidenceWindows(training,{windowChars:240,stride:120,maxWindowsPerExample:3,signalDetector:hasNarrativeWeakSignal});
const trainingForModel=weakEvidenceAugmentation.examples;
const sumCounts = counts => Object.values(counts).reduce((sum,count)=>sum+count,0);
if (training.length !== trainingSource.length - trainingNegativeCap.report.totalNegativesDropped ||
    trainingForModel.length !== training.length + weakEvidenceAugmentation.addedExamples) {
  throw new Error("El conteo de train seleccionado, negativos eliminados y ventanas añadidas no reconcilia.");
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
// Train-only capping preserves every positive, reduces false-absence weak
// labels across both DATA-77 and admitted external examples, and frees compute.
// Allocate the full bounded BPTT budget evenly across every candidate profile,
// retaining the full 96-token context where the shared budget allows it.
const candidateClassLossProfiles=[
  {name:"uniform-mild-0.5",classLossWeightExponent:0.5},
  {name:"rare-heads-1.25",classLossWeightExponent:0.5,
    classLossWeightExponentByTask:{character:1.25,memory:1.25,causal:1.25,coherence:1.25}},
  {name:"memory-causal-coherence-1.5",classLossWeightExponent:0.5,
    classLossWeightExponentByTask:{memory:1.5,causal:1.5,coherence:1.5}},
  {name:"memory-causal-focused-2.0",classLossWeightExponent:0.5,
    classLossWeightExponentByTask:{memory:2.0,causal:1.5}},
  {name:"positive-recovery-all-heads-1.5",classLossWeightExponent:1.5}
];
const maxTotalEpochsAtFullContext=Math.floor(
  NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS /
  (trainingForModel.length * 96 * 16 * (24 + 16))
);
const epochsPerCandidate=Math.max(1,Math.floor(maxTotalEpochsAtFullContext/candidateClassLossProfiles.length));
const candidateEpochs=candidateClassLossProfiles.map(()=>epochsPerCandidate);
const totalCandidateEpochs=candidateEpochs.reduce((sum,epochs)=>sum+epochs,0);
// The selected checkpoint is trained once more after the calibration sweep.
// Reserve its epochs in the same operation budget; candidate-only accounting
// silently overshoots the cap by one full training run.
const selectedModelEpochs=epochsPerCandidate;
const budgetedEpochs=[...candidateEpochs,selectedModelEpochs];
const totalBudgetedEpochs=budgetedEpochs.reduce((sum,epochs)=>sum+epochs,0);
const safeMaxTokens=calculateNarrativeNeuralTrainingMaxTokens({
  trainingExamples:trainingForModel.length,
  tokenSize:24,
  hiddenSize:16,
  candidateEpochs:budgetedEpochs,
  maxOperations:NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,
  targetMaxTokens:96,
  minimumMaxTokens:32
});
const configs=candidateClassLossProfiles.map((profile,index)=>({
  tokenSize:24,hiddenSize:16,maxTokens:safeMaxTokens,epochs:candidateEpochs[index],learningRate:0.025,
  seed:3012026,classLossWeightExponent:profile.classLossWeightExponent,
  ...(profile.classLossWeightExponentByTask
    ? {classLossWeightExponentByTask:profile.classLossWeightExponentByTask} : {})
}));
const candidates=[];let selected;
for(const config of configs){
  const candidate=NarrativeNeuralSequenceEngine.train(trainingForModel,config);
  const preThresholdMetrics=candidate.evaluate(calibrationSupported,"calibration");
  const calibratedCandidate=candidate.calibrateDecisionThresholds(
    calibrationSupported,
    trainingSource.filter(example=>example.provenance.origin==="project-original"&&
      (humanGoldAdmissionReport===null||example.provenance.sourceId!==humanGoldAdmissionReport.datasetId))
  );
  const metrics=calibratedCandidate.evaluate(calibrationSupported,"calibration");
  const calibrationScore=scoreNarrativeNeuralCalibration(metrics);
  candidates.push({config,metrics,preThresholdMetrics,calibrationScore});
  if(!selected||compareNarrativeNeuralCalibrationScores(calibrationScore,selected.calibrationScore)>0){
    selected={engine:calibratedCandidate,metrics,preThresholdMetrics,calibrationScore,config};
  }
}
if(!selected)throw new Error("No se pudo seleccionar un RNN mediante la partición validation.");
const preThresholdCalibrationMetrics=selected.preThresholdMetrics;
const engine=selected.engine;
const thresholdFitCalibrationMetrics=selected.metrics;
const metrics=engine.evaluate(evaluationSupported,"test");
const humanGoldEvaluationExamples=evaluationSupported.filter(example=>
  humanGoldAdmissionReport!==null&&example.provenance.sourceId===humanGoldAdmissionReport.datasetId);
const humanGoldEvaluationMetrics=humanGoldEvaluationExamples.length
  ? engine.evaluate(humanGoldEvaluationExamples,"test")
  : null;
const humanGoldEvaluationTaskSupport=Object.fromEntries(tasks.map(task=>{
  const rows=humanGoldEvaluationExamples.filter(example=>example.task===task);
  return [task,{
    examples:rows.length,
    positive:rows.filter(example=>example.label==="signal-present").length,
    negative:rows.filter(example=>example.label==="signal-absent").length
  }];
}));
const targetLocalePairs=Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)
  .flatMap(([language,variants])=>variants.map(variant=>language+"/"+variant)).sort();
const humanGoldLocaleCoverage=assessNarrativeHumanGoldLocaleCoverage(
  humanGoldEvaluationExamples,targetLocalePairs,tasks
);
const goldEvaluationComplete=humanGoldEvaluationExamples.length>0&&humanGoldLocaleCoverage.complete;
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
    positiveF2:positive.precision+positive.recall===0?0:
      5*positive.precision*positive.recall/(4*positive.precision+positive.recall),
    precisionLift:positive.precision-prevalence,
    balancedAccuracy:item.balancedAccuracy
  }];
}));
const calibrationDiscriminationByTask=discriminationByTask(thresholdFitCalibrationMetrics);
const evaluationDiscriminationByTask=discriminationByTask(metrics);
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
  trainingSource.filter(example=>example.provenance.origin==="project-original"&&
    (humanGoldAdmissionReport===null||example.provenance.sourceId!==humanGoldAdmissionReport.datasetId))
);
const humanGoldTrainingLabelCounts=countTrainingLabels(
  trainingSource.filter(example=>humanGoldAdmissionReport!==null&&
    example.provenance.sourceId===humanGoldAdmissionReport.datasetId)
);
const externalTrainingLabelCounts=countTrainingLabels(
   classifierExternalExamples.filter(example=>example.provenance.origin==="external-corpus"&&
    example.provenance.split==="train")
);
const expectedSourceTrainingLabelCounts={...projectOriginalTrainingLabelCounts};
for(const [key,count] of Object.entries(humanGoldTrainingLabelCounts)){
  expectedSourceTrainingLabelCounts[key]=(expectedSourceTrainingLabelCounts[key]??0)+count;
}
for(const [key,count] of Object.entries(externalTrainingLabelCounts)){
  expectedSourceTrainingLabelCounts[key]=(expectedSourceTrainingLabelCounts[key]??0)+count;
}
const observedTrainingLabelCounts=countTrainingLabels(trainingSource);
const selectedTrainingLabelCounts=countTrainingLabels(training);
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
const selectedLabelKeys=new Set([
  ...Object.keys(observedTrainingLabelCounts),
  ...Object.keys(selectedTrainingLabelCounts)
]);
for(const key of selectedLabelKeys){
  const sourceCount=observedTrainingLabelCounts[key]??0;
  const selectedCount=selectedTrainingLabelCounts[key]??0;
  const isPositive=key.endsWith(":signal-present");
  if(isPositive ? selectedCount!==sourceCount : selectedCount>sourceCount){
    throw new Error("El limitador alteró los positivos o añadió negativos en "+key+".");
  }
}
for(const [task,counts] of Object.entries(trainingNegativeCap.report.byTask)){
  if(counts.after.present!==counts.before.present ||
      counts.after.absent>counts.after.present*trainingNegativeCap.report.maxAbsentPerPresent){
    throw new Error("El cap combinado no conserva positivos o supera 3:1 en "+task+".");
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
  schemaVersion:"2.1.0",model:model.architecture,modelVersion:model.version,
  sourceDataset:externalExamples.length?"DATA-77 + AREA2-ADMITTED-EXTERNAL-NARRATIVE":"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
  sourceRelease:externalExamples.length?"DATA-77-1940 + external-manifest-pinned":"DATA-77-1940",
  externalExamples:externalExamples.length,
  externalWeakLabelsSelectedForClassifier:externalWeakCap.report.externalTrainAfter,
  externalWeakLabelsDroppedToPreventSupervisionDominance:externalWeakCap.report.externalTrainDropped,
  externalWeakLabelCap:externalWeakCap.report,
  externalSourceCount:new Set(externalExamples.map(x=>x.provenance.sourceId)).size,
  externalWorkCount:new Set(externalExamples.map(x=>x.provenance.workId)).size,
  externalAnnotationCounts:externalExamples.reduce((counts,x)=>{const status=x.annotationProvenance.status;counts[status]=(counts[status]??0)+1;return counts;},{}),
  externalExamplesByTask:externalExamples.reduce((counts,x)=>{counts[x.task]=(counts[x.task]??0)+1;return counts;},{}),
  externalTrainingExamplesByTaskAndLabel:externalTrainingLabelCounts,
  projectOriginalTrainingExamplesByTaskAndLabel:projectOriginalTrainingLabelCounts,
  humanGoldTrainingExamplesByTaskAndLabel:humanGoldTrainingLabelCounts,
  trainingSourceExamplesByTaskAndLabel:observedTrainingLabelCounts,
  selectedTrainingExamplesByTaskAndLabel:selectedTrainingLabelCounts,
  trainingExamplesByTaskAndLabel:selectedTrainingLabelCounts,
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
  humanGoldAdmissionReport,
  humanGoldExamplesBySplit:humanGoldExamples.reduce((counts,example)=>{
    counts[example.provenance.split]=(counts[example.provenance.split]??0)+1;return counts;
  },{}),
  humanGoldEvaluationTaskSupport,
  humanGoldLocaleCoverage,
  humanGoldEvaluationByTask:humanGoldEvaluationMetrics?.byTask??null,
  documentsRead:docs.length,originalPartitionCounts,trainingSplitStrategy:"variant-and-weak-positive-stratified-development-validation-v3; train-only exact-locale positive-supported weak-negative 3:1 cap with round-robin work selection; train-only original-text weak-evidence windows; calibration/test unchanged",
  weakLabelNegativeCap:trainingNegativeCap.report,
  trainingDocuments:new Set(trainingForModel.map(x=>x.provenance.workId)).size,calibrationDocuments:new Set(calibration.map(x=>x.provenance.workId)).size,
  evaluationDocuments:new Set(evaluation.map(x=>x.provenance.workId)).size,
  trainingExamples:trainingForModel.length,trainingExamplesOriginal:trainingSource.length,trainingExamplesAfterNegativeCap:training.length,
  weakLabelNegativesDropped:trainingNegativeCap.report.totalNegativesDropped,weakLabelTrainingSampling:trainingNegativeCap.report,
  weakEvidenceWindowsAdded:weakEvidenceAugmentation.addedExamples,modelConsumedTrainingExamples:model.training.examplesSeen,
  augmentedLabelExampleCount,weakEvidenceWindowsByTask:weakEvidenceAugmentation.byTask,calibrationExamples:calibration.length,evaluationExamples:evaluation.length,
  calibrationScoredExamples:calibrationSupported.length,evaluationScoredExamples:evaluationSupported.length,
  trainingComputeBudget:(()=>{
    const selectedModelOperations=trainingForModel.length*selected.config.maxTokens*selected.config.hiddenSize*(selected.config.tokenSize+selected.config.hiddenSize)*selected.config.epochs;
    const hyperparameterSelectionOperations=trainingForModel.length*selected.config.maxTokens*16*(24+16)*totalCandidateEpochs;
    const totalOperations=selectedModelOperations+hyperparameterSelectionOperations;
    if(!Number.isSafeInteger(totalOperations)||totalOperations>NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS){
      throw new Error("La selección más el reentrenamiento final exceden el presupuesto neuronal declarado.");
    }
    return {maxOperations:NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,selectedModelOperations,hyperparameterSelectionOperations,totalOperations,maxTokens:selected.config.maxTokens,candidateCount:candidateEpochs.length,candidateEpochs,selectedModelEpochs,budgetedEpochs,totalBudgetedEpochs,candidateClassLossProfiles,windowPolicy:"preserve-96-token-context-while-budgeting-candidate-sweep-and-final-refit"};
  })(),
  taskCounts:model.training.taskCounts,taskLabelCounts:model.training.labelCounts,
  positiveClassSupportByTask,positiveClassSupportByTaskLanguageVariant,calibrationPositiveSupportReadyByTask,calibrationMinimumPositiveSupport:5,
  calibrationDiscriminationByTask,evaluationDiscriminationByTask,trainingLoss:model.training.finalTrainingLoss,
  trainingAccuracyWeakLabels:model.training.trainingAccuracy,trainingAccuracyByTaskWeakLabels:model.training.trainingAccuracyByTask,
  selectedHyperparameters:selected.config,
  hyperparameterSelectionObjective:"minimum positive recall across character, memory, causal and coherence primary; macro rare-head positive recall, macro positive-class F2, macro balanced F1, macro balanced accuracy, overall positive recall, macro F1, macro-task accuracy and micro accuracy tie-breakers; calibration-only",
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
  calibrationAccuracyWeakLabels:preThresholdCalibrationMetrics.accuracy,
  calibrationByTaskWeakLabels:preThresholdCalibrationMetrics.byTask,
  calibrationByTaskLanguageVariantWeakLabels:preThresholdCalibrationMetrics.byTaskLanguageVariant,
  decisionThresholdCalibration:{method:"per-task 0.35 macro-F1 + 0.25 balanced accuracy + 0.40 positive F2; macro-F1, balanced accuracy, F2 and precision tie-breakers",positiveClassFbeta:NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA,split:"calibration-only",
    thresholds:model.decisionThresholds,fitAccuracyWeakLabels:thresholdFitCalibrationMetrics.accuracy,
    fitByTaskWeakLabels:thresholdFitCalibrationMetrics.byTask,fitMetricsAreInSample:true},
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
  sequence:{maxTokens:model.maxTokens,sampling:"uniform-ordered-document-wide",samplingVersion:"uniform-stride-v1",
    sampledTrainingExamples:model.training.sampledExamples,averageTokenCoverage:model.training.averageTokenCoverage,
    trainingWorkHashes:model.trainingWorkHashes.length},
  provenance:externalExamples.length?"mixed DATA-77 project-original and separately rights-reviewed external examples; annotation provenance remains separate":
    "project-created AI-assisted original writing; weak labels generated by versioned lexical rules",
  humanAuthored:externalExamples.length?null:false,
  humanAuthorshipDisclosure:externalExamples.length?"not-aggregated-across-mixed-sources":"project-original-ai-assisted",
  goldEvaluation:goldEvaluationComplete,productionEligible:false,
  limitations:[
    "Las etiquetas DATA-77 son weak supervision léxica/estructural, no anotación humana ni gold.",
    "Validation se usa solo para selección de hiperparámetros; nunca entra al entrenamiento.",
    "Test se mantiene aislado por obra/documento y se evalúa una sola vez después de seleccionar el modelo.",
    "El entrenamiento cubre "+trainingVariants.size+"/"+targetVariantTags.length+" tags objetivo; los tags ausentes se abstienen aunque aparezcan en calibration/test.",
    "Las anotaciones externas requieren manifiesto de derechos por obra y procedencia de anotación independiente.",
    ...(humanGoldExamples.length?["Las etiquetas human-gold provienen de doble anotación y adjudicación; solo se admiten con autorización de entrenamiento y evidencia declarada por el titular."]:["No se proporcionó paquete human-gold; la evaluación continúa siendo weak-label."]),
    ...(humanGoldEvaluationExamples.length&&!goldEvaluationComplete?["El conjunto human-gold de test no acredita ambas clases para las ocho tareas en cada una de las 97 parejas idioma/variante exactas; goldEvaluation permanece false."]:[]),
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
  trainingCoverage:report.trainingCoverage,evaluationCoverage:report.evaluationCoverage,externalCoverage:report.externalCoverage
},null,2));