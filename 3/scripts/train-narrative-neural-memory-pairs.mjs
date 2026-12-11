import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { NarrativeNeuralRelationPairEngine } from "../dist/narrative-neural-relation-pair-engine.js";

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../..");
const DATA=path.join(ROOT,"3/data/corpus-original-memory-pair-pilot-3");
const manifest=JSON.parse(await readFile(path.join(DATA,"manifest.json"),"utf8"));
const corpusBytes=await readFile(path.join(DATA,"memory-pairs.jsonl"));
const gitBlobSha=createHash("sha1").update("blob "+corpusBytes.length+"\0").update(corpusBytes).digest("hex");
function fail(message){throw new Error("DATA106 memory-pair training: "+message);}
if(manifest.datasetId!=="DATA106-MEMORY-PAIR-PILOT-3"||manifest.sourceId!=="DATA106-memory-pair-pilot-3"||
   manifest.release!=="1"||manifest.corpusGitBlobSha!==gitBlobSha)fail("manifest, release o Git blob SHA no coincide.");
if(manifest.rights?.status!=="project-owned-original"||manifest.rights?.rightsVerified!==true||
   manifest.authoring?.thirdPartyContentUsed!==false||manifest.authoring?.externalCorpusUsed!==false||
   manifest.authoring?.gold!==false)fail("procedencia o derechos no autorizan el conjunto sintético.");
const decoder=new TextDecoder("utf-8",{fatal:true});
const pairs=decoder.decode(corpusBytes).trim().split(/\r?\n/u).map(line=>JSON.parse(line));
const labels=manifest.relationLabels;
const languages=["en","es","pt"];
if(pairs.length!==720||manifest.counts?.totalPairs!==720||manifest.counts?.bySplit?.train!==540||
   manifest.counts?.bySplit?.test!==180)fail("recuento de pares inesperado.");
const ids=new Set(),workIds=new Set(),train=[],test=[],labelCounts={train:{},test:{}},languageCounts={train:{},test:{}};
const trainFamilies=manifest.split.trainTemplateFamilies,testFamilies=manifest.split.testTemplateFamilies;
for(const pair of pairs){
 if(!pair.id||ids.has(pair.id)||!pair.provenance?.workId||workIds.has(pair.provenance.workId))fail("id o workId duplicado.");
 ids.add(pair.id);workIds.add(pair.provenance.workId);
 if(pair.task!=="memory"||!labels.includes(pair.relationLabel)||!languages.includes(pair.language)||
    pair.variant!==pair.language||!pair.templateFamily||!pair.sourceEventText?.trim()||
    !pair.targetEventText?.trim()||pair.sourceEventText===pair.targetEventText)fail("par de memoria incompleto o fuera de esquema.");
 const split=pair.provenance.split,purpose=pair.provenance.purpose;
 if(!["train","test"].includes(split)||purpose!==(split==="train"?"training":"evaluation")||
    pair.provenance.origin!=="project-original"||pair.provenance.sourceId!==manifest.sourceId||
    pair.provenance.release!=="1"||pair.provenance.licenseId!=="project-owned-original"||
    pair.provenance.rightsVerified!==true)fail("procedencia por par inválida.");
 const allowed=split==="train"?trainFamilies[pair.language]:testFamilies[pair.language];
 if(!allowed.includes(pair.templateFamily))fail("familia de plantilla en partición incorrecta.");
 (split==="train"?train:test).push(pair);
 labelCounts[split][pair.relationLabel]=(labelCounts[split][pair.relationLabel]??0)+1;
 languageCounts[split][pair.language]=(languageCounts[split][pair.language]??0)+1;
}
if(train.length!==540||test.length!==180)fail("tamaños de partición incorrectos.");
for(const label of labels){
 if(labelCounts.train[label]!==90||labelCounts.test[label]!==30)fail("clase no balanceada: "+label);
}
for(const lang of languages){
 if(languageCounts.train[lang]!==180||languageCounts.test[lang]!==60)fail("cobertura lingüística incorrecta: "+lang);
 if(trainFamilies[lang].some(f=>testFamilies[lang].includes(f)))fail("fuga de familias de plantilla: "+lang);
}
const trainWorkIds=new Set(train.map(x=>x.provenance.workId));
if(test.some(x=>trainWorkIds.has(x.provenance.workId)))fail("fuga de obras entre train y test.");

const seeds=[20261211,20261212,20261213];
const config={featureSize:64,hiddenSize:48,epochs:40,learningRate:0.025,maximumClassWeight:4};
let modelVersion="";
const runs=[];
for(const seed of seeds){
 const model=NarrativeNeuralRelationPairEngine.train(train,{...config,seed});
 const metrics=model.evaluate(test,"evaluation").memory;
 const byLanguageVariant=model.evaluateByLanguageVariant(test,"evaluation");
 const trainingPredictions=train.map(pair=>model.predict(pair.task,pair.sourceEventText,pair.targetEventText,pair.language,pair.variant));
 const trainingAccuracy=trainingPredictions.filter((prediction,index)=>prediction.label===train[index].relationLabel).length/train.length;
 const artifact=model.exportArtifact();
 modelVersion=artifact.version;
 const checkpointSha256=createHash("sha256").update(JSON.stringify(artifact)).digest("hex");
 const recalls=metrics.byLabel.recalls;
 runs.push({
  seed,trainingAccuracy,checkpointSha256,
  trainingExamples:artifact.trainingExamples,trainingWorkCount:artifact.trainingWorkCount,
  metrics,recalls,
  byLanguageVariant
 });
}
const mean=values=>values.reduce((sum,value)=>sum+value,0)/Math.max(1,values.length);
const avg={
 accuracy:mean(runs.map(x=>x.metrics.accuracy)),
 macroF1:mean(runs.map(x=>x.metrics.macroF1)),
 macroF2:mean(runs.map(x=>x.metrics.macroF2)),
 recallsPrecision:mean(runs.map(x=>x.recalls.precision)),
 recallsRecall:mean(runs.map(x=>x.recalls.recall)),
 recallsF1:mean(runs.map(x=>x.recalls.f1)),
 recallsF2:mean(runs.map(x=>x.recalls.f2)),
 recallsFalsePositive:mean(runs.map(x=>x.recalls.falsePositive)),
 recallsFalseNegative:mean(runs.map(x=>x.recalls.falseNegative))
};
const report={
 reportVersion:"1",
 modelVersion,
 datasetId:manifest.datasetId,
 corpusGitBlobSha:gitBlobSha,
 evaluationIndependent:true,
 evaluationSplitStrategy:manifest.split.strategy,
 goldEvaluation:false,
 humanReviewed:false,
 thirdPartyContentUsed:false,
 externalCorpusUsed:false,
 trainingPairs:train.length,
 testPairs:test.length,
 trainingWorkCount:trainWorkIds.size,
 labels,
 labelCounts,
 languageCounts,
 trainTemplateFamilies:trainFamilies,
 testTemplateFamilies:testFamilies,
 config,
 seeds:runs,
 meanTestMetrics:avg,
 majorityBaselineAccuracy:Math.max(...Object.values(labelCounts.train))/train.length,
 limitations:manifest.limitations
};
const outputDir=process.env.COMPRENSION30_PRIVATE_ARTIFACT_DIR;
if(!outputDir)fail("falta COMPRENSION30_PRIVATE_ARTIFACT_DIR.");
await mkdir(outputDir,{recursive:true});
await writeFile(path.join(outputDir,"comprension30-memory-pair-report.json"),JSON.stringify(report,null,2)+"\n",{mode:0o600});
console.log(JSON.stringify({datasetId:report.datasetId,trainingPairs:train.length,testPairs:test.length,meanTestMetrics:avg,majorityBaselineAccuracy:report.majorityBaselineAccuracy,checkpointHashes:runs.map(x=>x.checkpointSha256)},null,2));
