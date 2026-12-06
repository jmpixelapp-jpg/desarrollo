import { readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { NarrativeNeuralSequenceEngine } from "../dist/narrative-neural-sequence-engine.js";
import { validateNarrativeNeuralExternalPackage } from "../dist/narrative-neural-external-package.js";

const inputPath=process.env.COMPRENSION30_EXTERNAL_NARRATIVE_EXAMPLES_JSONL;
if(!inputPath){
  console.log(JSON.stringify({status:"skipped",reason:"No per-work approved external package path was supplied."}));
  process.exit(0);
}
const raw=await readFile(resolve(inputPath),"utf8");
const examples=validateNarrativeNeuralExternalPackage(raw.split(/\r?\n/u).filter(line=>line.trim()).map(line=>JSON.parse(line)));
if(examples.some(x=>x.rightsManifest.permissions.commercialUse!==true||
  x.rightsManifest.permissions.redistribution!==true)){
  throw new Error("El especialista integrado exige permiso explícito de uso comercial y redistribución del modelo.");
}
const training=examples.filter(x=>x.provenance.split==="train"&&x.provenance.purpose==="training");
const calibration=examples.filter(x=>x.provenance.split==="calibration"&&x.provenance.purpose==="calibration");
const evaluation=examples.filter(x=>x.provenance.split==="test"&&x.provenance.purpose==="evaluation");
const tasks=["character","memory","event","dialogue","reference","temporal","causal","coherence"];
const works=xs=>new Set(xs.map(x=>x.provenance.workId));
if(works(training).size<8)throw new Error("El especialista externo requiere al menos ocho obras distintas en train.");
for(const task of tasks){
  const train=training.filter(x=>x.task===task),cal=calibration.filter(x=>x.task===task),test=evaluation.filter(x=>x.task===task);
  const labels=new Set(train.map(x=>x.label));
  if(labels.size<2||new Set(works(train)).size<2||cal.length===0||test.length===0||
    [...cal,...test].some(x=>!labels.has(x.label))){
    throw new Error("Cobertura externa train/calibration/test insuficiente para "+task+".");
  }
}
const trainWorks=works(training),calWorks=works(calibration),testWorks=works(evaluation);
for(const work of calWorks)if(trainWorks.has(work))throw new Error("Fuga train/calibration por obra: "+work);
for(const work of testWorks)if(trainWorks.has(work)||calWorks.has(work))throw new Error("Fuga train/test o calibration/test por obra: "+work);
const configs=[
  {tokenSize:24,hiddenSize:16,maxTokens:96,epochs:2,learningRate:0.025,seed:301206},
  {tokenSize:24,hiddenSize:16,maxTokens:96,epochs:4,learningRate:0.025,seed:301206},
  {tokenSize:24,hiddenSize:16,maxTokens:96,epochs:6,learningRate:0.025,seed:301206}
];
const candidates=[];let selected;
for(const config of configs){
  const engine=NarrativeNeuralSequenceEngine.train(training,config);
  const metrics=engine.evaluate(calibration,"calibration");
  candidates.push({config,metrics});
  if(!selected||metrics.accuracy>selected.metrics.accuracy)selected={engine,metrics,config};
}
if(!selected)throw new Error("No se pudo calibrar el especialista externo.");
const metrics=selected.engine.evaluate(evaluation,"test");
for(const task of tasks)if(!metrics.byTask[task]||metrics.byTask[task].examples===0)throw new Error("Test externo vacío para "+task);
const model=selected.engine.exportArtifact();
const annotationCounts=examples.reduce((out,x)=>{
  const key=x.annotationProvenance.status+":"+x.task;out[key]=(out[key]??0)+1;return out;
},{});
const sourceWorks=[...new Map(examples.map(x=>[x.provenance.workId,{
  sourceId:x.provenance.sourceId,workId:x.provenance.workId,release:x.provenance.release,
  title:x.rightsManifest.title,authorOrRightsholder:x.rightsManifest.authorOrRightsholder,
  textLicenseId:x.rightsManifest.textLicenseId,annotationLicenseId:x.rightsManifest.annotationLicenseId,
  sourceUrl:x.rightsManifest.sourceUrl,checksumSha256:x.rightsManifest.checksumSha256,
  permissions:x.rightsManifest.permissions,privacyReview:x.rightsManifest.privacyReview,
  retention:x.rightsManifest.retention,accessControl:x.rightsManifest.accessControl,
  attributionRequired:x.rightsManifest.attributionRequired,attributionText:x.rightsManifest.attributionText??null,
  variantReview:x.variantReview??null,annotationProvenance:x.annotationProvenance
}])).values()];
const report={
  schemaVersion:"1.0.0",status:"trained-calibrated-and-evaluated-external-specialist",
  modelVersion:model.version,architecture:model.architecture,
  trainingExamples:training.length,calibrationExamples:calibration.length,evaluationExamples:evaluation.length,
  trainingWorks:trainWorks.size,calibrationWorks:calWorks.size,evaluationWorks:testWorks.size,
  trainingLoss:model.training.finalTrainingLoss,trainingAccuracy:model.training.trainingAccuracy,
  trainingAccuracyByTask:model.training.trainingAccuracyByTask,
  sequence:{maxTokens:model.maxTokens,sampledExamples:model.training.sampledExamples,
    averageTokenCoverage:model.training.averageTokenCoverage,truncatedExamples:model.training.truncatedExamples},
  selectedHyperparameters:selected.config,
  calibrationAccuracy:selected.metrics.accuracy,calibrationByTask:selected.metrics.byTask,
  evaluationAccuracy:metrics.accuracy,evaluationByTask:metrics.byTask,
  evaluationByLanguage:metrics.byLanguage,evaluationByVariant:metrics.byVariant,
  languages:model.training.languages,variants:model.training.variants,
  annotationCounts,sourceWorks,
  humanGoldEvaluation:false,productionEligible:false,
  limitations:[
    "La admisión requiere rightsManifest por obra, privacidad aprobada y licencias independientes para texto/anotación.",
    "La separación train/calibration/test se realiza por obra, nunca por fragmentos de una misma obra.",
    "Las métricas se interpretan según annotationProvenance; no se declaran gold humano sin evidencia específica.",
    "El modelo especialista solo se aplica a idiomas y tags exactos incluidos en su entrenamiento."
  ]
};
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const output=join(root,"artifacts");
await mkdir(output,{recursive:true});
await writeFile(join(output,"comprension30-external-neural-model.json"),JSON.stringify(model,null,2)+"\n");
await writeFile(join(output,"comprension30-external-neural-training-report.json"),JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({
  status:report.status,modelVersion:report.modelVersion,trainingExamples:report.trainingExamples,
  calibrationExamples:report.calibrationExamples,evaluationExamples:report.evaluationExamples,
  works:{train:report.trainingWorks,calibration:report.calibrationWorks,test:report.evaluationWorks},
  trainingAccuracy:report.trainingAccuracy,calibrationAccuracy:report.calibrationAccuracy,evaluationAccuracy:report.evaluationAccuracy,
  languages:report.languages,variants:report.variants
},null,2));
