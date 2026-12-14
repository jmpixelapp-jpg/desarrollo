import { readFile, readdir, mkdir, writeFile, chmod } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { NarrativeNeuralSequenceEngine } from "../dist/narrative-neural-stateful-sequence-engine.js";
import {
  annotateArea2OriginalWriting,
  annotateArea2OriginalWritingSequences,
  rebalanceArea2OriginalWritingSplits
} from "../dist/narrative-neural-corpus-supervision.js";
import { buildNarrativeNeuralWeakMemoryRetrievalRecords } from "../dist/narrative-neural-weak-memory-retrieval.js";
import { trainNarrativeNeuralJointMemory } from "../dist/narrative-neural-joint-memory-training.js";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"../..");
const corpusDir=join(root,"2/data/original-written-corpus-30");
const shards=(await readdir(corpusDir)).filter(name=>
  /^written-corpus-30(?:-data\d+)?\.jsonl$/u.test(name)).sort();
if(shards.length!==15)throw new Error("El experimento requiere los 15 shards originales DATA-77; no se admite corpus externo.");
const documents=[];
for(const shard of shards){
  const source=await readFile(join(corpusDir,shard),"utf8");
  for(const line of source.split(/\r?\n/u))if(line.trim())documents.push(JSON.parse(line));
}
if(documents.length!==1940||new Set(documents.map(item=>item.documentId)).size!==1940){
  throw new Error("DATA-77 debe contener exactamente 1.940 documentos originales únicos.");
}
if(documents.some(item=>item.origin!=="project-created"||
  item.authorshipClass!=="assistant-generated-original-project-writing"||
  item.humanAuthored!==false||item.thirdPartyContentUsed!==false||item.goldStatus!=="not-gold")){
  throw new Error("El experimento solo admite escritura original del proyecto; no admite fuentes externas, terceros ni gold simulado.");
}
const splitDocuments=rebalanceArea2OriginalWritingSplits(documents);
const initialSequenceExamples=splitDocuments.flatMap(annotateArea2OriginalWritingSequences);
const initialTrainingPairs=new Set(splitDocuments.filter(item=>item.partition==="development")
  .map(item=>item.baseLanguage+"/"+item.variantTag));
const initialSupportedSequences=initialSequenceExamples.filter(item=>
  initialTrainingPairs.has(item.language+"/"+item.variant));
const initialMemory=buildNarrativeNeuralWeakMemoryRetrievalRecords(initialSupportedSequences,{
  maxPriorFragments:12,maxTokensPerSpan:96,
  maxQueriesPerSplit:{train:256,calibration:128,test:256},
  allowProjectOriginalWeakLabels:true
});
const existingCalibrationPositives=initialMemory.records.filter(record=>
  record.split==="calibration"&&record.answerable===true).length;
const trainingDocumentsByPair=new Map();
for(const item of splitDocuments.filter(item=>item.partition==="development")){
  const key=item.baseLanguage+"/"+item.variantTag;
  trainingDocumentsByPair.set(key,(trainingDocumentsByPair.get(key)??0)+1);
}
const targetCalibrationPositives=6;
const neededCalibrationPositives=Math.max(0,targetCalibrationPositives-existingCalibrationPositives);
const reservedCalibrationWorkIds=new Set(initialMemory.records
  .filter(record=>record.split==="train"&&record.answerable===true&&
    (trainingDocumentsByPair.get(record.language+"/"+record.variant)??0)>1)
  .slice(0,neededCalibrationPositives).map(record=>record.workId));
const memorySplitDocuments=splitDocuments.map(item=>
  reservedCalibrationWorkIds.has(item.documentId)?{...item,partition:"validation"}:item);
const originalExamples=memorySplitDocuments.flatMap(annotateArea2OriginalWriting);
const allSequenceExamples=memorySplitDocuments.flatMap(annotateArea2OriginalWritingSequences);
const originalTrainingExamples=originalExamples.filter(item=>item.provenance.split==="train");
const trainingPairs=new Set(originalTrainingExamples.map(item=>item.language+"/"+item.variant));
const supportedExamples=allSequenceExamples.filter(item=>trainingPairs.has(item.language+"/"+item.variant));
const supportedTraining=supportedExamples.filter(item=>item.provenance.split==="train");
const supportedCalibration=supportedExamples.filter(item=>item.provenance.split==="calibration");
const supportedTest=supportedExamples.filter(item=>item.provenance.split==="test");
const encoderTrainingExamples=[...originalTrainingExamples,...supportedTraining];
const languages=new Set(originalTrainingExamples.map(item=>item.language));
if(languages.size!==30||trainingPairs.size<30||trainingPairs.size!==initialTrainingPairs.size){
  throw new Error("La calibración de memoria no puede reducir la cobertura exacta de pares idioma-variante entrenables.");
}
const workCounts=split=>new Set(split.map(item=>item.provenance.workId)).size;
const labelCoverage=Object.fromEntries(
  ["character","memory","event","dialogue","reference","temporal","causal","coherence"].map(task=>{
    const rows=encoderTrainingExamples.filter(item=>item.task===task);
    return [task,{examples:rows.length,positive:rows.filter(item=>item.label==="signal-present").length,
      negative:rows.filter(item=>item.label==="signal-absent").length}];
  })
);
for(const [task,count] of Object.entries(labelCoverage)){
  if(count.positive===0||count.negative===0)throw new Error("Cobertura de clases débil insuficiente para "+task+".");
}
const config={
  tokenSize:24,hiddenSize:16,maxTokens:96,bpttTokens:192,
  epochs:1,learningRate:0.025,seed:301214,gradientClipNorm:100,
  classLossWeightExponent:0.5
};
const initialEncoder=NarrativeNeuralSequenceEngine.train(encoderTrainingExamples,config);
const generated=buildNarrativeNeuralWeakMemoryRetrievalRecords(supportedExamples,{
  maxPriorFragments:12,maxTokensPerSpan:96,
  maxQueriesPerSplit:{train:256,calibration:128,test:256},
  allowProjectOriginalWeakLabels:true
});
const memoryRecords=generated.records;
const memoryCounts=Object.fromEntries(["train","calibration","test"].map(split=>[
  split,memoryRecords.filter(item=>item.split===split).length
]));
const memoryClasses=Object.fromEntries(["train","calibration","test"].map(split=>[split,{
  answerable:memoryRecords.filter(item=>item.split===split&&item.answerable===true).length,
  unanswerable:memoryRecords.filter(item=>item.split===split&&item.answerable===false).length
}]));
const memoryPreflight={memoryQueries:memoryCounts,memoryClasses,weakMemoryGeneration:generated.report};
console.log(JSON.stringify({stage:"project-original-memory-preflight",
memoryCalibrationSelection:{requestedAnswerableQueries:targetCalibrationPositives,
  preexistingAnswerableCalibrationQueries:existingCalibrationPositives,movedWorks:reservedCalibrationWorkIds.size},
sequenceExamples:{
  train:supportedTraining.length,calibration:supportedCalibration.length,test:supportedTest.length
},...memoryPreflight},null,2));
if(memoryRecords.length<10||memoryCounts.train<8||memoryClasses.calibration.answerable<5||
  ["train","calibration","test"].some(split=>memoryClasses[split].answerable===0||memoryClasses[split].unanswerable===0)){
  throw new Error("La memoria débil no produjo ambas clases y consultas suficientes en train/calibration/test.");
}
const joint=trainNarrativeNeuralJointMemory(initialEncoder,memoryRecords,{
  allowWeakLabels:true,
  retrieval:{epochs:400,learningRate:0.3,seed:301215,allowWeakLabels:true},
  encoder:{learningRate:0.05,gradientClipNorm:5,bpttTokens:2048,allowWeakLabels:true}
});
const report={
  schemaVersion:"1.0.0",
  status:"completed-project-original-weak-memory-experiment",
  sourceDataset:"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
  sourceRelease:"DATA-77-1940",
  documents:documents.length,
  externalCorpusUsed:false,
  thirdPartyContentUsed:false,
  humanAuthored:false,
  goldEvaluation:false,
  productionEligible:false,
  checkpointPromoted:false,
  trainingCoverage:{
    baseLanguages:languages.size,exactLanguageVariantPairs:trainingPairs.size,
    regionalVariantPairsTrained:[...trainingPairs].filter(pair=>{
      const [language,variant]=pair.split("/");
      return language!==variant;
    }).length,
    note:"Solo se entrenan pares idioma-variante que ya pertenecen a la partición train; los tags sin entrenamiento siguen fuera del codificador."
  },
  memoryCalibrationSelection:{
    strategy:"reserve-train-only-positive-works-for-heldout-memory-calibration-v1",
    requestedAnswerableQueries:targetCalibrationPositives,
    preexistingAnswerableCalibrationQueries:existingCalibrationPositives,
    movedWorks:reservedCalibrationWorkIds.size,
    testWorksMoved:0
  },
  sequenceExamples:{
    total:allSequenceExamples.length,
    supported: supportedExamples.length,
    encoderTrainingExamples:encoderTrainingExamples.length,
    originalDocumentTrainingExamples:originalTrainingExamples.length,
    sequenceTrainingExamples:supportedTraining.length,
    train:supportedTraining.length,calibration:supportedCalibration.length,test:supportedTest.length,
    works:{train:workCounts(supportedTraining),calibration:workCounts(supportedCalibration),test:workCounts(supportedTest)}
  },
  weakClassificationLabelCoverage:labelCoverage,
  weakMemoryGeneration:generated.report,
  memoryQueries:memoryCounts,
  memoryClasses,
  encoderTraining:{
    modelVersion:initialEncoder.exportArtifact().version,
    architecture:initialEncoder.exportArtifact().architecture,
    config,
    training:initialEncoder.exportArtifact().training
  },
  jointMemory:{
    labelQuality:joint.report.labelQuality,
    trainingQueries:joint.report.trainingQueries,
    calibrationQueries:joint.report.calibrationQueries,
    testQueries:joint.report.testQueries,
    initialRetrievalTrainingLoss:joint.report.initialRetrievalTrainingLoss,
    finalRetrievalTrainingLoss:joint.report.finalRetrievalTrainingLoss,
    baselineNoAnswerThreshold:joint.report.baselineNoAnswerThreshold,
    finalNoAnswerThreshold:joint.report.finalNoAnswerThreshold,
    baselineCalibration:joint.report.baselineCalibration,
    baselineTest:joint.report.baselineTest,
    calibration:joint.report.calibration,
    test:joint.report.test,
    pairedTestDelta:joint.report.pairedTestDelta,
    encoderUpdate:joint.report.encoderUpdate,
    classificationHeads:joint.report.classificationHeads,
    goldEvaluation:joint.report.goldEvaluation,
    productionEligible:joint.report.productionEligible,
    limitations:joint.report.limitations
  },
  finalEncoderModelVersion:joint.encoder.encoderModelVersion,
  retrievalEncoderModelVersion:joint.retrieval.exportArtifact().encoderModelVersion,
  limitations:[
    "Toda la supervisión narrativa y de recuperación es weak-label generada por reglas; no equivale a anotación humana.",
    "El test mide concordancia con etiquetas débiles en obras no usadas para entrenar; no demuestra comprensión humana.",
    "El entrenamiento cubre los 30 pares base disponibles; no acredita entrenamiento de las 67 variantes regionales.",
    "El ajuste del codificador invalida las cabezas de clasificación; requieren reentrenamiento independiente antes de cualquier integración.",
    "El checkpoint es experimental y no se promueve a producción."
  ]
};
const outputDir=resolve(process.env.COMPRENSION30_MEMORY_EXPERIMENT_OUTPUT_DIR||
  join(tmpdir(),"comprension30-project-original-memory-"+process.pid));
await mkdir(outputDir,{recursive:true,mode:0o700});
const files={
  report:join(outputDir,"project-original-memory-report.json"),
  encoder:join(outputDir,"project-original-memory-encoder.json"),
  retrieval:join(outputDir,"project-original-memory-retrieval.json")
};
await writeFile(files.report,JSON.stringify(report,null,2)+"\n",{mode:0o600});
await writeFile(files.encoder,JSON.stringify(joint.encoder.exportArtifact(),null,2)+"\n",{mode:0o600});
await writeFile(files.retrieval,JSON.stringify(joint.retrieval.exportArtifact(),null,2)+"\n",{mode:0o600});
for(const file of Object.values(files))await chmod(file,0o600);
await chmod(outputDir,0o700);
console.log(JSON.stringify({status:report.status,outputDir,files:Object.keys(files),
  documents:report.documents,trainingCoverage:report.trainingCoverage,
  sequenceExamples:report.sequenceExamples,weakMemoryGeneration:report.weakMemoryGeneration,
  memoryQueries:report.memoryQueries,memoryClasses:report.memoryClasses,
  baselineNoAnswerThreshold:joint.report.baselineNoAnswerThreshold,
  finalNoAnswerThreshold:joint.report.finalNoAnswerThreshold,
  initialRetrievalTrainingLoss:joint.report.initialRetrievalTrainingLoss,
  finalRetrievalTrainingLoss:joint.report.finalRetrievalTrainingLoss,
  baselineTest:joint.report.baselineTest,candidateTest:joint.report.test,
  pairedTestDelta:joint.report.pairedTestDelta,
  encoderUpdate:joint.report.encoderUpdate,
  goldEvaluation:false,productionEligible:false,checkpointPromoted:false},null,2));
