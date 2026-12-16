import { chmod, lstat, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { NarrativeNeuralSequenceEngine } from "../dist/narrative-neural-sequence-engine.js";
import { evaluateNarrativeNeuralAgainstIndependentHumanGold } from "../dist/narrative-neural-human-gold-evaluation.js";
import {
  preparePrivateNarrativeArtifactDirectory,
  resolvePrivateNarrativeCorpusFile
} from "./narrative-neural-private-storage.mjs";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"../..");
const artifactDirectory=await preparePrivateNarrativeArtifactDirectory(
  process.env.COMPRENSION30_PRIVATE_ARTIFACT_DIR,root
);
const goldPath=await resolvePrivateNarrativeCorpusFile(
  process.env.COMPRENSION30_SEQUENCE_GOLD_JSONL,root
);

async function readPrivateJson(filename){
  const path=join(artifactDirectory,filename);
  const metadata=await lstat(path);
  if(metadata.isSymbolicLink()||!metadata.isFile()||
    (process.platform!=="win32"&&(metadata.mode&0o077)!==0)){
    throw new TypeError("El checkpoint neuronal debe ser un archivo regular con permisos privados 0600.");
  }
  return JSON.parse(await readFile(path,"utf8"));
}

const [artifact,goldText]=await Promise.all([
  readPrivateJson("comprension30-neural-model.json"),
  readFile(goldPath,"utf8")
]);
const records=goldText.split(/\r?\n/u).filter(line=>line.trim()).map((line,index)=>{
  try{return JSON.parse(line);}
  catch{throw new SyntaxError("Registro JSONL gold inválido en la línea "+(index+1)+".");}
});
const engine=NarrativeNeuralSequenceEngine.fromArtifact(artifact);
const report=evaluateNarrativeNeuralAgainstIndependentHumanGold(engine,records);
const outputPath=join(artifactDirectory,"comprension30-neural-human-gold-sequence-report.json");
await writeFile(outputPath,JSON.stringify(report,null,2)+"\n",{mode:0o600});
await chmod(outputPath,0o600);
console.log(JSON.stringify({
  reportPath:outputPath,
  goldEvaluation:report.goldEvaluation,
  productionEligible:report.productionEligible,
  submittedRecords:report.submittedRecords,
  acceptedRecords:report.acceptedRecords,
  excludedRecords:report.excludedRecords,
  unresolvedDisagreements:report.unresolvedDisagreements,
  adjudicatedDisagreements:report.adjudicatedDisagreements,
  agreementByTask:report.agreementByTask,
  narrativeCoverage:report.narrativeCoverage,
  localeCoverage:report.localeCoverage,
  engineMetrics:report.engineMetrics,
  limitations:report.limitations
},null,2));
