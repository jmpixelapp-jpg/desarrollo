import { readFile, readdir, mkdir, writeFile, chmod } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { NarrativeNeuralSequenceEngine, NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS, selectNarrativeNeuralSequenceEngineForDocument } from "../dist/narrative-neural-sequence-engine.js";
import { scoreNarrativeNeuralCalibration, compareNarrativeNeuralCalibrationScores } from "../dist/narrative-neural-calibration-scoring.js";
import { annotateArea2OriginalWriting, rebalanceArea2OriginalWritingSplits, hasNarrativeWeakSignal } from "../dist/narrative-neural-corpus-supervision.js";
import { augmentTrainingExamplesWithWeakEvidenceWindows } from "./narrative-neural-weak-evidence-windows.mjs";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";
import { validateNarrativeNeuralRightsReviewedExternalPackage } from "../dist/narrative-neural-external-package.js";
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
const splitDocs=rebalanceArea2OriginalWritingSplits(docs);
const projectExamplesBase=splitDocs.flatMap(annotateArea2OriginalWriting);
const projectAugmentation=augmentTrainingExamplesWithWeakEvidenceWindows(projectExamplesBase,{
  windowChars:480,stride:240,maxWindowsPerExample:2,signalDetector:hasNarrativeWeakSignal
});
const projectExamples=projectAugmentation.examples;
const externalPackagePath=process.env.COMPRENSION30_EXTERNAL_PACKAGE;
const externalAdmission=externalPackagePath?await loadRightsReviewedExternalPackage(externalPackagePath):{examples:[],report:null};
const externalExamples=externalAdmission.examples;
const externalAdmissionReport=externalAdmission.report;
const outputDir=externalExamples.length
  ? await preparePrivateNarrativeArtifactDirectory(process.env.COMPRENSION30_PRIVATE_ARTIFACT_DIR,root)
  : artifactDir;
const examples=[...projectExamples,...externalExamples];
if(new Set(examples.map(x=>x.id)).size!==examples.length)throw new Error("IDs duplicados entre DATA-77 y paquete externo.");
const training=examples.filter(x=>x.provenance.split==="train");
const calibration=examples.filter(x=>x.provenance.split==="calibration");
const evaluation=examples.filter(x=>x.provenance.split==="test");
const tasks=["character","memory","event","dialogue","reference","temporal","causal","coherence"];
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
const missingTrainingVariants=targetVariantTags.filter(tag=>!trainingVariants.has(tag));
if(targetLanguages.length!==30||targetVariantTags.length!==97)throw new Error("El catálogo objetivo debe conservar 30 idiomas y 97 tags.");
if(trainingLanguages.size!==30||trainingVariants.size<30||calibrationLanguages.size!==30||
  calibrationVariants.size!==97||evaluationLanguages.size!==30||evaluationVariants.size!==97){
  throw new Error("DATA-77 no acredita cobertura train/calibration/test de 30 idiomas y 97 tags.");
}
const candidateEpochs=[2,2,2];
const totalCandidateEpochs=candidateEpochs.reduce((sum,epochs)=>sum+epochs,0);
const maxTokensByBudget=Math.floor(NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS/(training.length*16*(24+16)*totalCandidateEpochs));
const safeMaxTokens=Math.min(96,maxTokensByBudget);
if(safeMaxTokens<32)throw new Error("El corpus combinado excede el presupuesto incluso con una ventana de 32 tokens; reducir ejemplos externos por obra.");
const configs=[0.85,1.0,1.25].map(classLossWeightExponent=>({
  tokenSize:24,hiddenSize:16,maxTokens:safeMaxTokens,epochs:2,learningRate:0.025,seed:3012026,
  classLossWeightExponent,classLossWeightMaxRatio:50
}));
const inferencePolicy={mode:"global-plus-window-max-v1",windowChars:480,windowStride:240,maxWindows:16};
const inferenceOptions={inferenceMode:inferencePolicy.mode,windowChars:inferencePolicy.windowChars,
  windowStride:inferencePolicy.windowStride,maxWindows:inferencePolicy.maxWindows};
const candidates=[];let selected;
for(const config of configs){
  const trainedCandidate=NarrativeNeuralSequenceEngine.train(training,config);
  const thresholdCalibration=trainedCandidate.calibratePositiveDecisionThresholds(calibrationSupported,{
    minPositiveSupport:5,...inferenceOptions
  });
  const candidate=thresholdCalibration.engine;
  const metrics=candidate.evaluate(calibrationSupported,"calibration",inferenceOptions);
  const calibrationScore=scoreNarrativeNeuralCalibration(metrics);
  candidates.push({config,metrics,calibrationScore,thresholdCalibration});
  if(!selected||compareNarrativeNeuralCalibrationScores(calibrationScore,selected.calibrationScore)>0){
    selected={engine:candidate,metrics,calibrationScore,config,thresholdCalibration};
  }
}
if(!selected)throw new Error("No se pudo seleccionar un RNN mediante la partición validation.");
const engine=selected.engine;
const calibrationMetrics=selected.metrics;
const fullDocumentThresholdCalibration=engine.calibratePositiveDecisionThresholds(calibrationSupported,{
  minPositiveSupport:5,inferenceMode:"full-document"
});
const fullDocumentEngine=fullDocumentThresholdCalibration.engine;
const calibrationFullDocumentMetrics=fullDocumentEngine.evaluate(calibrationSupported,"calibration",{inferenceMode:"full-document"});
const metrics=engine.evaluate(evaluationSupported,"test",inferenceOptions);
const fullDocumentMetrics=fullDocumentEngine.evaluate(evaluationSupported,"test",{inferenceMode:"full-document"});
for(const task of tasks)if(!metrics.byTask[task]||metrics.byTask[task].examples===0)throw new Error("Evaluación vacía para "+task);
if(Object.keys(metrics.byLanguage).length!==30||Object.keys(metrics.byVariant).length!==trainingVariants.size)throw new Error("El test puntuado no cubre exactamente los pares idioma/variante entrenados.");
const unsupportedEvaluationPairs=[...new Set(evaluationUnsupported.map(x=>x.language+"/"+x.variant))].sort();
for(const pair of unsupportedEvaluationPairs){const [language,variant]=pair.split("/");if(selectNarrativeNeuralSequenceEngineForDocument([engine],language,variant)!==undefined)throw new Error("El motor no se abstiene ante la variante no entrenada "+pair);}
const exportedModel=engine.exportArtifact();
const model=Object.freeze({
  ...exportedModel,
  training:Object.freeze({...exportedModel.training,inferencePolicy:Object.freeze({...inferencePolicy})})
});
const externalSourceManifestsByWork=new Map();
for(const example of externalExamples){
  const rights=example.rightsManifest;
  const key=JSON.stringify([example.provenance.sourceId,example.provenance.workId]);
  let summary=externalSourceManifestsByWork.get(key);
  if(!summary){
    summary={
      sourceId:example.provenance.sourceId,workId:example.provenance.workId,
      provider:rights.provider,title:rights.title,titles:[],
      authorOrRightsholder:rights.authorOrRightsholder,
      sourceUrl:rights.sourceUrl,sourceUrls:[],sourceRecordKeys:new Set(),sourceRecordCount:0,sourcePins:[],
      release:rights.release,textLicenseId:rights.textLicenseId,
      annotationLicenseId:rights.annotationLicenseId,jurisdiction:rights.jurisdiction,
      checksumsSha256:[],attributionRequired:rights.attributionRequired,
      attributionTexts:[],attributionText:"",
      privacyReviewMethod:rights.privacyReview.method,
      privacyReviewAssurance:rights.privacyReview.assurance??null,
      privacyReviewConfidence:rights.privacyReview.confidence??null,
      privacyReviewBasis:rights.privacyReview.reviewBasis??null,
      rightsLayers:rights.rightsLayers.map(layer=>({
        layer:layer.layer,licenseId:layer.licenseId,
        attributionRequired:layer.attributionRequired===true,
        shareAlikeRequired:layer.shareAlikeRequired===true,
        evidenceUrl:layer.evidenceUrl??null,
        rightsReviewEvidenceUrl:layer.rightsReview?.evidenceUrl??null,
        rightsReviewerType:layer.rightsReview?.reviewerType??null,
        rightsReviewAssurance:layer.rightsReview?.assurance??null,
        rightsReviewConfidence:layer.rightsReview?.confidence??null,
        rightsReviewBasis:layer.rightsReview?.reviewBasis??null,
        platformEvidenceUrl:layer.platformVerification?.evidenceUrl??null,
        ownershipEvidenceUrl:layer.ownershipAttestation?.evidenceUrl??null,
        evidenceVerified:layer.platformVerification?.status==="exact-match" ||
          layer.rightsReview?.status==="approved" || layer.ownershipAttestation?.status==="project-owned"
      })),
      annotationMethod:example.annotationProvenance.method
    };
    externalSourceManifestsByWork.set(key,summary);
  }
  const sourceRecordId=example.provenance.sourceRecordId;
  if(typeof sourceRecordId!=="string"||!sourceRecordId)throw new Error("External source record identity missing from report.");
  if(!summary.sourceRecordKeys.has(sourceRecordId)){
    summary.sourceRecordKeys.add(sourceRecordId);
    if(!summary.sourceUrls.includes(rights.sourceUrl))summary.sourceUrls.push(rights.sourceUrl);
    summary.titles.push(rights.title);
    summary.checksumsSha256.push(rights.checksumSha256);
    summary.sourceRecordCount+=1;
    const transcription=rights.rightsLayers.find(layer=>layer.layer==="transcription");
    const pin=transcription?.platformVerification;
    summary.sourcePins.push({
      sourceUrl:rights.sourceUrl,title:rights.title,evidenceUrl:pin?.evidenceUrl,
      pageId:pin?.pageId,revisionId:pin?.revisionId,licenseId:pin?.licenseId,
      status:pin?.status,method:pin?.method
    });
    if(rights.attributionText)summary.attributionTexts.push(rights.attributionText);
    summary.attributionText=summary.attributionTexts.join(" | ");
  }
}
const externalSourceManifests=[...externalSourceManifestsByWork.values()].map(({sourceRecordKeys,...summary})=>summary);
const report={
  schemaVersion:"2.1.0",model:model.architecture,modelVersion:model.version,
  sourceDataset:externalExamples.length?"DATA-77 + AREA2-ADMITTED-EXTERNAL-NARRATIVE":"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
  sourceRelease:externalExamples.length?"DATA-77-1940 + external-manifest-pinned":"DATA-77-1940",
  externalExamples:externalExamples.length,
  externalSourceCount:new Set(externalExamples.map(x=>x.provenance.sourceId)).size,
  externalWorkCount:new Set(externalExamples.map(x=>x.provenance.workId)).size,
  externalAnnotationCounts:externalExamples.reduce((counts,x)=>{const status=x.annotationProvenance.status;counts[status]=(counts[status]??0)+1;return counts;},{}),
  externalExamplesByTask:externalExamples.reduce((counts,x)=>{counts[x.task]=(counts[x.task]??0)+1;return counts;},{}),
  externalExamplesBySplit:externalExamples.reduce((counts,x)=>{counts[x.provenance.split]=(counts[x.provenance.split]??0)+1;return counts;},{}),
  externalEvaluationExamples:externalExamples.filter(x=>x.provenance.split==="test").length,
  externalSourceManifests,
  externalAdmissionReport,
  documentsRead:docs.length,originalPartitionCounts,trainingSplitStrategy:"variant-stratified-development-validation-v2; final test partition preserved unchanged; positive project-original evidence windows augment train only",
  trainingDocuments:new Set(training.map(x=>x.provenance.workId)).size,calibrationDocuments:new Set(calibration.map(x=>x.provenance.workId)).size,
  evaluationDocuments:new Set(evaluation.map(x=>x.provenance.workId)).size,
  trainingExamples:training.length,calibrationExamples:calibration.length,evaluationExamples:evaluation.length,
  trainingEvidenceWindowExamples:projectAugmentation.addedExamples,
  trainingEvidenceWindowsByTask:projectAugmentation.byTask,
  trainingEvidenceWindowPolicy:projectAugmentation.policy,
  calibrationScoredExamples:calibrationSupported.length,evaluationScoredExamples:evaluationSupported.length,
  trainingComputeBudget:{maxOperations:NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS,selectedModelOperations:training.length*selected.config.maxTokens*selected.config.hiddenSize*(selected.config.tokenSize+selected.config.hiddenSize)*selected.config.epochs,hyperparameterSelectionOperations:training.length*selected.config.maxTokens*16*(24+16)*totalCandidateEpochs,maxTokens:selected.config.maxTokens,candidateEpochs},
  taskCounts:model.training.taskCounts,taskLabelCounts:model.training.labelCounts,trainingLoss:model.training.finalTrainingLoss,
  trainingAccuracyWeakLabels:model.training.trainingAccuracy,trainingAccuracyByTaskWeakLabels:model.training.trainingAccuracyByTask,
  selectedHyperparameters:selected.config,
  hyperparameterSelectionObjective:"macro-positive-F2 over tasks with at least five calibration positives; macro-task-balanced-F1 and macro-positive-recall tie-breakers, then macro-task-balanced-accuracy, macro-task-F1, macro-task-accuracy and micro-accuracy",
  classLossWeighting:{exponent:model.training.classLossWeightExponent,maxRatio:model.training.classLossWeightMaxRatio,weights:model.training.classLossWeights},
  positiveThresholdCalibration:{objective:selected.thresholdCalibration.report.objective,minPositiveSupport:selected.thresholdCalibration.report.minPositiveSupport,byTask:selected.thresholdCalibration.report.byTask,thresholds:model.training.positiveDecisionThresholds},
  selectedCalibrationScore:selected.calibrationScore,
  hyperparameterCandidates:candidates.map(x=>({config:x.config,calibrationAccuracyWeakLabels:x.metrics.accuracy,calibrationMacroTaskAccuracyWeakLabels:x.calibrationScore.macroTaskAccuracy,calibrationByTaskWeakLabels:x.metrics.byTask,calibrationByTaskLanguageVariantWeakLabels:x.metrics.byTaskLanguageVariant,positiveThresholdCalibration:x.thresholdCalibration.report})),
  inferencePolicy,
  fullDocumentThresholdCalibration:fullDocumentThresholdCalibration.report,
  calibrationAccuracyWeakLabels:calibrationMetrics.accuracy,calibrationByTaskWeakLabels:calibrationMetrics.byTask,
  calibrationByTaskFullDocumentWeakLabels:calibrationFullDocumentMetrics.byTask,
  calibrationByTaskLanguageVariantWeakLabels:calibrationMetrics.byTaskLanguageVariant,
  evaluationAccuracyWeakLabels:metrics.accuracy,evaluationByTaskWeakLabels:metrics.byTask,
  evaluationAccuracyFullDocumentWeakLabels:fullDocumentMetrics.accuracy,
  evaluationByTaskFullDocumentWeakLabels:fullDocumentMetrics.byTask,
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
    inferencePolicy, sampledTrainingExamples:model.training.sampledExamples,averageTokenCoverage:model.training.averageTokenCoverage,
    trainingWorkHashes:model.trainingWorkHashes.length},
  provenance:externalExamples.length?"mixed DATA-77 project-original and separately rights-reviewed external examples; annotation provenance remains separate":
    "project-created AI-assisted original writing; weak labels generated by versioned lexical rules",
  humanAuthored:externalExamples.length?null:false,
  humanAuthorshipDisclosure:externalExamples.length?"not-aggregated-across-mixed-sources":"project-original-ai-assisted",
  goldEvaluation:false,productionEligible:false,
  limitations:[
    "Las etiquetas DATA-77 son weak supervision léxica/estructural, no anotación humana ni gold.",
    "Las ventanas locales de evidencia son augmentación léxica débil solo en train; calibration/test siguen siendo etiquetas débiles y no se presentan como gold.",
    "La inferencia global-plus-window-max combina estado recurrente de documento y evidencia local; el pooling no demuestra comprensión narrativa ni sustituye gold humano.",
    "Validation se usa solo para selección de hiperparámetros; nunca entra al entrenamiento.",
    "Test se mantiene aislado por obra/documento y se evalúa una sola vez después de seleccionar el modelo.",
    "El entrenamiento cubre "+trainingVariants.size+"/"+targetVariantTags.length+" tags objetivo; los tags ausentes se abstienen aunque aparezcan en calibration/test.",
    "Las anotaciones externas requieren manifiesto de derechos por obra y procedencia de anotación independiente.",
    ...(externalAdmissionReport?.limitations??[]),
    ...(externalExamples.length?["Los ejemplos externos de LitBank son train-only; no se informan métricas de test externo para esa única obra."]:[]),
    "La arquitectura es una RNN Elman con BPTT y muestreo secuencial de documento; no es un transformer ni memoria ilimitada.",
    "Las métricas miden concordancia con etiquetas disponibles, no comprensión narrativa humana ni preparación para producción."
  ]
};
await mkdir(outputDir,{recursive:true,mode:externalExamples.length?0o700:0o755});
const modelPath=join(outputDir,"comprension30-neural-model.json");
const reportPath=join(outputDir,"comprension30-neural-training-report.json");
await writeFile(modelPath,JSON.stringify(model,null,2)+"\n",{mode:externalExamples.length?0o600:0o644});
await writeFile(reportPath,JSON.stringify(report,null,2)+"\n",{mode:externalExamples.length?0o600:0o644});
if(externalExamples.length){await chmod(modelPath,0o600);await chmod(reportPath,0o600);await chmod(outputDir,0o700);}
console.log(JSON.stringify({
  status:"trained-calibrated-and-evaluated",modelVersion:report.modelVersion,architecture:report.model,
  documents:docs.length,trainingExamples:training.length,calibrationExamples:calibration.length,evaluationExamples:evaluation.length,
  workSplitCounts:report.workSplitCounts,
  externalExamples:externalExamples.length,selectedHyperparameters:report.selectedHyperparameters,
  trainingLoss:report.trainingLoss,trainingAccuracyWeakLabels:report.trainingAccuracyWeakLabels,
  trainingAccuracyByTaskWeakLabels:report.trainingAccuracyByTaskWeakLabels,
  calibrationAccuracyWeakLabels:report.calibrationAccuracyWeakLabels,
  calibrationByTaskWeakLabels:report.calibrationByTaskWeakLabels,
  evaluationAccuracyWeakLabels:report.evaluationAccuracyWeakLabels,
  evaluationByTaskWeakLabels:report.evaluationByTaskWeakLabels,
  trainingCoverage:report.trainingCoverage,evaluationCoverage:report.evaluationCoverage
},null,2));
