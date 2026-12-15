import { chmod, lstat, readFile, writeFile } from "node:fs/promises";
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
  const metadata=await lstat(path);
  if(metadata.isSymbolicLink()||!metadata.isFile()||
    (process.platform!=="win32"&&(metadata.mode&0o077)!==0)){
    throw new TypeError("El checkpoint neuronal debe ser un archivo regular con permisos privados 0600.");
  }
  return JSON.parse(await readFile(path,"utf8"));
}

const [encoderArtifact,retrievalArtifact,goldText]=await Promise.all([
  readPrivateArtifact("comprension30-neural-memory-encoder.json"),
  readPrivateArtifact("comprension30-neural-memory-retriever.json"),
  readFile(goldPath,"utf8")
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
await writeFile(outputPath,JSON.stringify(report,null,2)+"\n",{mode:0o600});
await chmod(outputPath,0o600);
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
