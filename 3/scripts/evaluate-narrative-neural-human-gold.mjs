import { constants } from "node:fs";
import { lstat, open } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadNarrativeNeuralJointMemory } from "../dist/narrative-neural-stateful-sequence-engine.js";
import { evaluateNarrativeNeuralMemoryAgainstIndependentHumanGold } from "../dist/narrative-neural-human-gold-memory-evaluation.js";
import {
  preparePrivateNarrativeArtifactDirectory,
  resolvePrivateNarrativeCorpusFile
} from "./narrative-neural-private-storage.mjs";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"../..");
const artifactDirectory=await preparePrivateNarrativeArtifactDirectory(
  process.env.COMPRENSION30_PRIVATE_ARTIFACT_DIR,root
);
const goldPath=await resolvePrivateNarrativeCorpusFile(
  process.env.COMPRENSION30_MEMORY_GOLD_JSONL,root
);

async function readPrivateArtifact(filename){
  const path=join(artifactDirectory,filename);
  const flags=constants.O_RDONLY|(process.platform!=="win32"?(constants.O_NOFOLLOW??0):0);
  const handle=await open(path,flags);
  try{
    const metadata=await handle.stat();
    if(!metadata.isFile()||(process.platform!=="win32"&&((metadata.mode&0o077)!==0||metadata.nlink!==1))){
      throw new TypeError("El checkpoint neuronal debe ser un archivo regular con permisos privados 0600.");
    }
    return JSON.parse(await handle.readFile("utf8"));
  }finally{
    await handle.close();
  }
}

async function readPrivateGoldCorpus(path){
  const flags=constants.O_RDONLY|(process.platform!=="win32"?(constants.O_NOFOLLOW??0):0);
  const handle=await open(path,flags);
  try{
    const metadata=await handle.stat();
    if(!metadata.isFile()||metadata.size<2||metadata.size>512*1024*1024||
      (process.platform!=="win32"&&((metadata.mode&0o077)!==0||metadata.nlink!==1))){
      throw new TypeError("El corpus gold debe ser un archivo regular, privado y de hasta 512 MiB.");
    }
    return await handle.readFile("utf8");
  }finally{
    await handle.close();
  }
}

const [encoderArtifact,retrievalArtifact,goldText]=await Promise.all([
  readPrivateArtifact("comprension30-neural-memory-encoder.json"),
  readPrivateArtifact("comprension30-neural-memory-retriever.json"),
  readPrivateGoldCorpus(goldPath)
]);
const goldRecords=goldText.split(/\r?\n/u).filter(line=>line.trim()).map((line,index)=>{
  try{return JSON.parse(line);}
  catch{throw new SyntaxError("Registro JSONL gold inválido en la línea "+(index+1)+".");}
});
const runtime=loadNarrativeNeuralJointMemory(encoderArtifact,retrievalArtifact);
const report=evaluateNarrativeNeuralMemoryAgainstIndependentHumanGold(
  runtime.encoder,runtime.retrieval,goldRecords
);
const outputPath=join(artifactDirectory,"comprension30-neural-human-gold-memory-report.json");
try{
  const existing=await lstat(outputPath);
  if(existing.isSymbolicLink()||!existing.isFile()||
    (process.platform!=="win32"&&((existing.mode&0o077)!==0||existing.nlink!==1))){
    throw new TypeError("El informe gold existente debe ser un archivo regular con permisos privados 0600.");
  }
}catch(error){
  if(error?.code!=="ENOENT")throw error;
}
const outputFlags=constants.O_WRONLY|constants.O_CREAT|
  (process.platform!=="win32"?(constants.O_NOFOLLOW??0):0);
const outputHandle=await open(outputPath,outputFlags,0o600);
try{
  const outputMetadata=await outputHandle.stat();
  if(!outputMetadata.isFile()||(process.platform!=="win32"&&outputMetadata.nlink!==1)){
    throw new TypeError("El informe gold debe ser un archivo regular sin enlaces duros.");
  }
  await outputHandle.truncate(0);
  await outputHandle.writeFile(JSON.stringify(report,null,2)+"\n");
  await outputHandle.chmod(0o600);
}finally{
  await outputHandle.close();
}
console.log(JSON.stringify({
  reportPath:outputPath,
  goldEvaluation:report.goldEvaluation,
  productionEligible:report.productionEligible,
  labelQuality:report.labelQuality,
  submittedQueries:report.submittedQueries,
  evaluatedQueries:report.evaluatedQueries,
  excludedQueries:report.excludedQueries,
  unresolvedDisagreements:report.unresolvedDisagreements,
  adjudicatedDisagreements:report.adjudicatedDisagreements,
  exactQueryAccuracy:report.exactQueryAccuracy,
  answerableRecall:report.answerableRecall,
  noAnswerRecall:report.noAnswerRecall,
  balancedAccuracy:report.balancedAccuracy,
  answerableTop1Accuracy:report.answerableTop1Accuracy,
  meanReciprocalRank:report.meanReciprocalRank,
  reviewerAgreement:report.reviewerAgreement,
  answerableQueries:report.answerableQueries,
  noAnswerQueries:report.noAnswerQueries,
  distinctDocuments:report.distinctDocuments,
  distinctWorks:report.distinctWorks,
  distinctSources:report.distinctSources,
  distinctAnnotators:report.distinctAnnotators,
  distinctAdjudicators:report.distinctAdjudicators,
  byLanguageVariant:report.byLanguageVariant,
  limitations:report.limitations
},null,2));
