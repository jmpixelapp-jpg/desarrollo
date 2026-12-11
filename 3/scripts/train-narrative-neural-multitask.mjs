import { createHash } from "node:crypto";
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
import { calculateNarrativeNeuralTrainingMaxTokens } from "../dist/narrative-neural-training-budget.js";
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


const DATA105_DIR=join(root,"2/data/original-written-oral-history-supplement-30");
const DATA105_REGISTRY_GIT_BLOB_SHA="7a242f342a3fda2a0f33147b64e3423a954cff44";
const DATA105_JSONL_GIT_BLOB_SHA="788a76c99930307c817ae880ab66ad1609250075";
function gitBlobSha(source){
  const bytes=Buffer.from(source,"utf8");
  return createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
}
async function loadData105TrainingDocuments(coreDocs){
  const registryRaw=await readFile(join(DATA105_DIR,"registry.json"),"utf8");
  const sourceRaw=await readFile(join(DATA105_DIR,"written-oral-history-supplement-data105.jsonl"),"utf8");
  if(gitBlobSha(registryRaw)!==DATA105_REGISTRY_GIT_BLOB_SHA ||
     gitBlobSha(sourceRaw)!==DATA105_JSONL_GIT_BLOB_SHA){
    throw new Error("DATA-105 registry o JSONL no coincide con los pins Git blob revisados.");
  }
  const registry=JSON.parse(registryRaw);
  const ci=registry.validation?.ciValidation;
  if(registry.datasetId!=="AREA2-DATA105-ORIGINAL-ORAL-HISTORY-SUPPLEMENT-30-97" ||
     registry.documentCount!==97 || registry.languageCount!==30 || registry.targetTagCount!==97 ||
     registry.provenance?.authorshipClass!=="assistant-generated-original-project-writing" ||
     registry.provenance?.humanAuthored!==false || registry.provenance?.thirdPartyContentUsed!==false ||
     registry.provenance?.goldStatus!=="not-gold" || registry.provenance?.productIntakeEligible!==false ||
     registry.gateEffect!=="none" || registry.interpretation!=="not-started" ||
     ci?.status!=="success" || ci.completeDocuments!==97 || ci.partialDocuments!==0 ||
     ci.scriptMismatches!==0 || ci.directionMismatches!==0){
    throw new Error("DATA-105 no supera el registro de procedencia, adquisición y estado de derechos esperado.");
  }
  const lines=sourceRaw.split(/\r?\n/u);
  if(lines.at(-1)==="")lines.pop();
  if(lines.length!==97 || lines.some(line=>!line.trim())) throw new Error("DATA-105 debe contener 97 filas JSONL completas.");
  const rows=lines.map((line,index)=>{
    try{return JSON.parse(line);}catch{throw new SyntaxError("DATA-105 JSON inválido en línea "+(index+1)+".");}
  });
  const ids=new Set(),sources=new Set(),texts=new Set();
  for(const document of rows){
    const tags=TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[document.baseLanguage];
    if(document.datasetId!==registry.datasetId ||
       document.authorshipClass!=="assistant-generated-original-project-writing" ||
       document.creatorReference!=="assistant:openai-gpt-6" ||
       document.origin!=="project-created" || document.humanAuthored!==false ||
       document.thirdPartyContentUsed!==false || document.goldStatus!=="not-gold" ||
       document.productIntakeEligible!==false || document.translationSource!==null ||
       document.sharedSeedReference!==null || document.partition!=="development" ||
       !Array.isArray(tags) || !tags.includes(document.variantTag) ||
       typeof document.text!=="string" || !document.text.trim() ||
       document.text.split(/\r?\n\s*\r?\n/u).filter(value=>value.trim()).length!==3 ||
       ids.has(document.documentId) || sources.has(document.sourceId) || texts.has(document.text)){
      throw new Error("DATA-105 contiene un documento con metadatos, partición, estructura o unicidad inválidos.");
    }
    ids.add(document.documentId);sources.add(document.sourceId);texts.add(document.text);
  }
  const unresolved=Object.entries(registry.acquisitionSignals?.unresolvedByLanguage??{})
    .filter(([,count])=>count>0).map(([language])=>language).sort();
  if(JSON.stringify(unresolved)!==JSON.stringify(["ja","th","zh"])){
    throw new Error("DATA-105 presenta idiomas con señales de escritura sin resolver distintas de zh/ja/th; se bloquea la ingesta.");
  }
  const excludedLanguages=new Set(unresolved);
  const expectedTags=Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)
    .filter(([language])=>!excludedLanguages.has(language))
    .flatMap(([,tags])=>tags);
  const trainingDocs=rows.filter(document=>!excludedLanguages.has(document.baseLanguage));
  const actualTags=trainingDocs.map(document=>document.variantTag);
  if(trainingDocs.length!==84 || rows.length-trainingDocs.length!==13 ||
     new Set(actualTags).size!==84 || expectedTags.length!==84 ||
     expectedTags.some(tag=>!actualTags.includes(tag)) || actualTags.some(tag=>!expectedTags.includes(tag))){
    throw new Error("DATA-105 no acredita cobertura exacta de los 84 tags no-CJK admitidos.");
  }
  const coreIds=new Set(coreDocs.map(document=>document.documentId));
  const coreSources=new Set(coreDocs.map(document=>document.sourceId));
  const coreTexts=new Set(coreDocs.map(document=>document.text));
  for(const document of trainingDocs){
    if(coreIds.has(document.documentId)||coreSources.has(document.sourceId)||coreTexts.has(document.text)){
      throw new Error("Fuga o duplicado entre DATA-77 y DATA-105: "+document.documentId);
    }
  }
  return Object.freeze({
    documents:Object.freeze(trainingDocs),
    report:Object.freeze({
      datasetId:registry.datasetId,registryGitBlobSha:DATA105_REGISTRY_GIT_BLOB_SHA,
      corpusGitBlobSha:DATA105_JSONL_GIT_BLOB_SHA,documents:trainingDocs.length,
      targetTags:new Set(actualTags).size,languages:new Set(trainingDocs.map(document=>document.baseLanguage)).size,
      excludedDocuments:rows.length-trainingDocs.length,excludedLanguages:[...excludedLanguages],
      trainingOnly:true,humanAuthored:false,gold:false,thirdPartyContentUsed:false,
      calibrationAndTestModified:false
    })
  });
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
const data105=await loadData105TrainingDocuments(docs);
const data105Examples=data105.documents.flatMap(annotateArea2OriginalWriting);
const data105TaskExamples=data105Examples.filter(example=>example.task==="memory"||example.task==="causal").map(example=>({...example,freezeEncoder:true}));
const projectExamples=[...splitDocs.flatMap(annotateArea2OriginalWriting),...data105TaskExamples];
const externalPackagePath=process.env.COMPRENSION30_EXTERNAL_PACKAGE;
const externalAdmission=externalPackagePath?await loadRightsReviewedExternalPackage(externalPackagePath):{examples:[],report:null};
const externalExamples=externalAdmission.examples;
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
const baseTraining=training.filter(example=>example.freezeEncoder!==true);
const frozenSupplementalTraining=training.filter(example=>example.freezeEncoder===true);
const weakEvidenceAugmentation=augmentTrainingExamplesWithWeakEvidenceWindows(baseTraining,{windowChars:480,stride:240,maxWindowsPerExample:2,signalDetector:hasNarrativeWeakSignal});
const trainingForModel=[...weakEvidenceAugmentation.examples,...frozenSupplementalTraining];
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
// Spend the existing compute budget on a small, calibration-selected sweep.
// Each candidate gets two complete passes; the lower exponents test whether the
// previous positive-class overprediction came from overly aggressive weighting.
// Only calibration selects the candidate; the held-out test is never consulted.
// External examples increase training support, but one global weighting
// exponent trades recall between common and rare narrative heads. Keep the
// 96-token context and compare uniform mild weighting with a task-specific
// profile that strengthens only character, memory, causality and coherence.
// Calibration alone chooses between the two equal-compute candidates.
const candidateEpochs=[2,2];
const candidateClassLossProfiles=[
  {name:"uniform-mild-0.5",classLossWeightExponent:0.5},
  {name:"rare-heads-2.0",classLossWeightExponent:0.5,
    classLossWeightExponentByTask:{character:2,memory:2,causal:2,coherence:2}}
];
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
    training.filter(example=>example.provenance.origin==="project-original")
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
  schemaVersion:"2.1.0",model:model.architecture,modelVersion:model.version,
  sourceDataset:externalExamples.length?"DATA-77 + DATA-105 + AREA2-ADMITTED-EXTERNAL-NARRATIVE":"DATA-77 + DATA-105 (84 non-CJK training-only documents)",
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
  documentsRead:docs.length,supplementalDocumentsRead:data105.documents.length,supplementalTraining:{...data105.report,trainingTasks:["memory","causal"],encoderFrozen:true,fineTuningEpochs:1,fineTuningLearningRate:0.01,fineTuningClassLossWeightExponent:0.5,weakEvidenceWindowsApplied:false,examplesAdded:data105TaskExamples.length,examplesByTask:{memory:data105TaskExamples.filter(example=>example.task==="memory").length,causal:data105TaskExamples.filter(example=>example.task==="causal").length}},originalPartitionCounts,trainingSplitStrategy:"variant-and-weak-positive-stratified-development-validation-v3; weak-evidence windows on base training only; DATA-105 head-only fine-tuning; test remains document-level and unchanged",
  trainingDocuments:new Set(trainingForModel.map(x=>x.provenance.workId)).size,calibrationDocuments:new Set(calibration.map(x=>x.provenance.workId)).size,
  evaluationDocuments:new Set(evaluation.map(x=>x.provenance.workId)).size,
  trainingExamples:trainingForModel.length,trainingExamplesOriginal:training.length,weakEvidenceWindowsAdded:weakEvidenceAugmentation.addedExamples,modelConsumedTrainingExamples:model.training.examplesSeen,augmentedLabelExampleCount,weakEvidenceWindowsByTask:weakEvidenceAugmentation.byTask,calibrationExamples:calibration.length,evaluationExamples:evaluation.length,
  calibrationScoredExamples:calibrationSupported.length,evaluationScoredExamples:evaluationSupported.length,
  trainingComputeBudget:{maxOperations:NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,selectedModelOperations:trainingForModel.length*selected.config.maxTokens*selected.config.hiddenSize*(selected.config.tokenSize+selected.config.hiddenSize)*selected.config.epochs,hyperparameterSelectionOperations:trainingForModel.length*selected.config.maxTokens*16*(24+16)*totalCandidateEpochs,maxTokens:selected.config.maxTokens,candidateCount:candidateEpochs.length,candidateEpochs,candidateClassLossProfiles,windowPolicy:"weak-evidence-windows-on-base-training-only; DATA-105 head-only fine-tuning without windows"},
  taskCounts:model.training.taskCounts,taskLabelCounts:model.training.labelCounts,
  positiveClassSupportByTask,positiveClassSupportByTaskLanguageVariant,calibrationPositiveSupportReadyByTask,calibrationMinimumPositiveSupport:5,
  calibrationDiscriminationByTask,evaluationDiscriminationByTask,trainingLoss:model.training.finalTrainingLoss,headFineTuning:{encoderFrozen:true,examples:model.training.encoderFrozenExamples,examplesByTask:model.training.encoderFrozenExamplesByTask,epochs:model.training.headFineTuningEpochs,loss:model.training.headFineTuningLoss,learningRate:model.training.headFineTuningLearningRate,classLossWeightExponent:model.training.headFineTuningClassLossWeightExponent,taskCounts:model.training.headFineTuningTaskCounts,labelCounts:model.training.headFineTuningLabelCounts,taskLossWeights:model.training.headFineTuningTaskLossWeights,classLossWeights:model.training.headFineTuningClassLossWeights,baseWeightingExamples:model.training.weightingExamples},
  trainingAccuracyWeakLabels:model.training.trainingAccuracy,trainingAccuracyByTaskWeakLabels:model.training.trainingAccuracyByTask,
  selectedHyperparameters:selected.config,
  hyperparameterSelectionObjective:"macro positive-class F2; macro balanced F1, macro balanced accuracy, macro F1, positive recall, macro-task accuracy and micro accuracy tie-breakers",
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
  decisionThresholdCalibration:{method:"per-task 0.55 macro-F1 + 0.35 balanced accuracy + 0.10 positive F2; calibration precision floors memory=0.20/causal=0.15 with max-precision fallback",minimumPositivePrecisionByTask:{memory:0.20,causal:0.15},precisionFloorMetByTask:{memory:thresholdFitCalibrationMetrics.byTask.memory.byLabel["signal-present"].precision>=0.20,causal:thresholdFitCalibrationMetrics.byTask.causal.byLabel["signal-present"].precision>=0.15},positiveClassFbeta:NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA,split:"calibration-only",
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
  goldEvaluation:false,productionEligible:false,
  limitations:[
    "Las etiquetas DATA-77 son weak supervision léxica/estructural, no anotación humana ni gold.",
    "DATA-105 aporta 84 escritos originales asistidos por IA en 27 idiomas/84 tags solo al ajuste de cabezas memory/causal con encoder compartido congelado; se excluyen zh/ja/th por señales de grafemas sin resolver y no se usa como calibration/test/gold.",
    "Validation se usa solo para selección de hiperparámetros; nunca entra al entrenamiento.",
    "Test se mantiene aislado por obra/documento y se evalúa una sola vez después de seleccionar el modelo.",
    "El entrenamiento cubre "+trainingVariants.size+"/"+targetVariantTags.length+" tags objetivo; los tags ausentes se abstienen aunque aparezcan en calibration/test.",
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