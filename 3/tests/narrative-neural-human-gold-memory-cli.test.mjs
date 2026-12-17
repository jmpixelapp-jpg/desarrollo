import test from "node:test";
import assert from "node:assert/strict";
import { chmod, link, mkdir, mkdtemp, readFile, rm, stat, symlink, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { NarrativeNeuralJointMemoryRetriever, NarrativeNeuralSequenceEngine, NARRATIVE_NEURAL_SEQUENCE_TASKS } from "../dist/index.js";

function trainingExample(id,task,label){
  return {id,task,text:"A character remembers the event and explains why it happened: "+id,
    label,language:"en",variant:"en-US",
    provenance:{origin:"project-original",sourceId:"gold-cli-training",workId:"train-"+id,
      release:"fixture-1",licenseId:"project-created-internal",rightsVerified:true,
      purpose:"training",split:"train"}};
}

function goldRecord(){
  return {
    queryId:"private-memory-gold-query",
    documentId:"private-memory-gold-document",
    provenance:{origin:"project-original",sourceId:"gold-memory-source",workId:"gold-memory-work",
      release:"gold-release-1",licenseId:"project-created-internal",rightsVerified:true,
      split:"test",purpose:"evaluation"},
    language:"en",variant:"en-US",
    query:{text:"Mara remembers the brass key when she returns home.",sequenceIndex:3},
    candidates:[
      {id:"gold-evidence-a",text:"Mara hides the brass key in the locked drawer.",sequenceIndex:0,
        sourceWorkId:"gold-memory-work",sourceSplit:"test"},
      {id:"gold-distractor",text:"The ship crosses the ocean during the night.",sequenceIndex:1,
        sourceWorkId:"gold-memory-work",sourceSplit:"test"},
      {id:"gold-evidence-b",text:"Mara puts the brass key inside the desk drawer.",sequenceIndex:2,
        sourceWorkId:"gold-memory-work",sourceSplit:"test"}
    ],
    annotations:[
      {annotatorId:"reviewer-a",annotatorType:"human",independent:true,decision:"gold-evidence-a"},
      {annotatorId:"reviewer-b",annotatorType:"human",independent:true,decision:"gold-evidence-a"}
    ]
  };
}

test("runs private memory human-gold evaluation without publishing source annotations",async t=>{
  const temporary=await mkdtemp(join(tmpdir(),"comprension30-memory-gold-cli-"));
  const artifacts=join(temporary,"private-artifacts");
  const goldPath=join(temporary,"memory-gold.jsonl");
  await mkdir(artifacts,{mode:0o700});
  t.after(async()=>rm(temporary,{recursive:true,force:true}));
  const training=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    trainingExample("train-"+task+"-a",task,"class-a"),
    trainingExample("train-"+task+"-b",task,"class-b")
  ]);
  const baseEncoder=NarrativeNeuralSequenceEngine.train(training,{tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:9902});
  const adapted=baseEncoder.trainMemoryPairAdapter([
    {text:"Mara hides the brass key. [QUERY] Mara remembers the brass key.",language:"en",variant:"en-US",answer:true},
    {text:"The ship crosses the ocean. [QUERY] Mara remembers the brass key.",language:"en",variant:"en-US",answer:false}
  ],{epochs:1,bpttTokens:16,seed:9903});
  const encoder=adapted.engine;
  const retriever=new NarrativeNeuralJointMemoryRetriever({
    format:"comprension30-joint-narrative-memory",encoderModelVersion:encoder.encoderModelVersion,
    weights:adapted.retrievalHead.weights,bias:adapted.retrievalHead.bias,noAnswerThreshold:0.5,
    training:{labelQuality:"human-adjudicated",queries:2,supervision:"train-only"}
  });
  const encoderPath=join(artifacts,"comprension30-neural-memory-encoder.json");
  const retrieverPath=join(artifacts,"comprension30-neural-memory-retriever.json");
  const gold=goldRecord();
  await writeFile(encoderPath,JSON.stringify(encoder.exportArtifact()),{mode:0o600});
  await writeFile(retrieverPath,JSON.stringify(retriever.exportArtifact()),{mode:0o600});
  await writeFile(goldPath,JSON.stringify(gold)+"\n",{mode:0o600});
  if(process.platform!=="win32"){
    await Promise.all([encoderPath,retrieverPath,goldPath].map(path=>chmod(path,0o600)));
  }
  const script=new URL("../scripts/evaluate-narrative-neural-human-gold.mjs",import.meta.url);
  const result=spawnSync(process.execPath,[script.pathname],{
    encoding:"utf8",env:{...process.env,COMPRENSION30_PRIVATE_ARTIFACT_DIR:artifacts,
      COMPRENSION30_MEMORY_GOLD_JSONL:goldPath}
  });
  assert.equal(result.status,0,result.stderr);
  const summary=JSON.parse(result.stdout);
  assert.equal(summary.goldEvaluation,true);
  assert.equal(summary.productionEligible,false);
  assert.equal(summary.labelQuality,"independent-human-gold");
  assert.equal(summary.submittedQueries,1);
  assert.equal(summary.evaluatedQueries,1);
  assert.equal(summary.distinctWorks,1);
  const reportPath=join(artifacts,"comprension30-neural-human-gold-memory-report.json");
  const report=JSON.parse(await readFile(reportPath,"utf8"));
  assert.equal(report.evaluatedQueries,1);
  if(process.platform!=="win32")assert.equal((await stat(reportPath)).mode&0o077,0);
  assert.equal(await readFile(goldPath,"utf8"),JSON.stringify(gold)+"\n");
  assert.equal(result.stdout.includes(gold.query.text),false);
  assert.equal(result.stdout.includes(gold.candidates[0].text),false);
  if(process.platform!=="win32"){
    const sentinelPath=join(temporary,"report-target-sentinel.txt");
    await writeFile(sentinelPath,"must-remain-untouched",{mode:0o600});
    await rm(reportPath);
    await symlink(sentinelPath,reportPath);
    const symlinkAttempt=spawnSync(process.execPath,[script.pathname],{
      encoding:"utf8",env:{...process.env,COMPRENSION30_PRIVATE_ARTIFACT_DIR:artifacts,
        COMPRENSION30_MEMORY_GOLD_JSONL:goldPath}
    });
    assert.notEqual(symlinkAttempt.status,0);
    assert.equal(await readFile(sentinelPath,"utf8"),"must-remain-untouched");
    await rm(reportPath);
    await writeFile(reportPath,"{}",{mode:0o600});
    const checkpointSentinel=join(temporary,"checkpoint-target-sentinel.txt");
    await writeFile(checkpointSentinel,"checkpoint-target-untouched",{mode:0o600});
    await rm(encoderPath);
    await symlink(checkpointSentinel,encoderPath);
    const checkpointSymlinkAttempt=spawnSync(process.execPath,[script.pathname],{
      encoding:"utf8",env:{...process.env,COMPRENSION30_PRIVATE_ARTIFACT_DIR:artifacts,
        COMPRENSION30_MEMORY_GOLD_JSONL:goldPath}
    });
    assert.notEqual(checkpointSymlinkAttempt.status,0);
    assert.equal(await readFile(checkpointSentinel,"utf8"),"checkpoint-target-untouched");
    await rm(encoderPath);
    await writeFile(encoderPath,JSON.stringify(encoder.exportArtifact()),{mode:0o600});
    await rm(goldPath);
    await symlink(checkpointSentinel,goldPath);
    const goldSymlinkAttempt=spawnSync(process.execPath,[script.pathname],{
      encoding:"utf8",env:{...process.env,COMPRENSION30_PRIVATE_ARTIFACT_DIR:artifacts,
        COMPRENSION30_MEMORY_GOLD_JSONL:goldPath}
    });
    assert.notEqual(goldSymlinkAttempt.status,0);
    assert.equal(await readFile(checkpointSentinel,"utf8"),"checkpoint-target-untouched");
    await rm(encoderPath);
    await writeFile(encoderPath,JSON.stringify(encoder.exportArtifact()),{mode:0o600});
    await rm(reportPath);
    const reportHardlinkSentinel=join(temporary,"report-hardlink-target.txt");
    await writeFile(reportHardlinkSentinel,"hardlink-target-untouched",{mode:0o600});
    await link(reportHardlinkSentinel,reportPath);
    const reportHardlinkAttempt=spawnSync(process.execPath,[script.pathname],{
      encoding:"utf8",env:{...process.env,COMPRENSION30_PRIVATE_ARTIFACT_DIR:artifacts,
        COMPRENSION30_MEMORY_GOLD_JSONL:goldPath}
    });
    assert.notEqual(reportHardlinkAttempt.status,0);
    assert.equal(await readFile(reportHardlinkSentinel,"utf8"),"hardlink-target-untouched");
    await rm(reportPath);
    await rm(encoderPath);
    await link(checkpointSentinel,encoderPath);
    const checkpointHardlinkAttempt=spawnSync(process.execPath,[script.pathname],{
      encoding:"utf8",env:{...process.env,COMPRENSION30_PRIVATE_ARTIFACT_DIR:artifacts,
        COMPRENSION30_MEMORY_GOLD_JSONL:goldPath}
    });
    assert.notEqual(checkpointHardlinkAttempt.status,0);
    assert.equal(await readFile(checkpointSentinel,"utf8"),"checkpoint-target-untouched");
    await rm(encoderPath);
    await writeFile(encoderPath,JSON.stringify(encoder.exportArtifact()),{mode:0o600});
    await rm(goldPath);
    const goldHardlinkSentinel=join(temporary,"gold-hardlink-target.txt");
    await writeFile(goldHardlinkSentinel,"gold-hardlink-target-untouched",{mode:0o600});
    await link(goldHardlinkSentinel,goldPath);
    const goldHardlinkAttempt=spawnSync(process.execPath,[script.pathname],{
      encoding:"utf8",env:{...process.env,COMPRENSION30_PRIVATE_ARTIFACT_DIR:artifacts,
        COMPRENSION30_MEMORY_GOLD_JSONL:goldPath}
    });
    assert.notEqual(goldHardlinkAttempt.status,0);
    assert.equal(await readFile(goldHardlinkSentinel,"utf8"),"gold-hardlink-target-untouched");
  }
});

test("fails closed when private memory gold inputs are missing",()=>{
  const script=new URL("../scripts/evaluate-narrative-neural-human-gold.mjs",import.meta.url);
  const result=spawnSync(process.execPath,[script.pathname],{
    encoding:"utf8",env:{...process.env,COMPRENSION30_PRIVATE_ARTIFACT_DIR:"",
      COMPRENSION30_MEMORY_GOLD_JSONL:""}
  });
  assert.notEqual(result.status,0);
  assert.match(result.stderr,/es obligatorio|no es válida/u);
});
