import test from "node:test";
import assert from "node:assert/strict";
import { chmod, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { NarrativeNeuralSequenceEngine, NARRATIVE_NEURAL_SEQUENCE_TASKS } from "../dist/index.js";

function trainingExample(id,task,label){
  return {id,task,text:"A character remembers the event and explains why it happened: "+id,
    label,language:"en",variant:"en-US",
    provenance:{origin:"project-original",sourceId:"gold-cli-training",workId:"train-"+id,
      release:"fixture-1",licenseId:"project-created-internal",rightsVerified:true,
      purpose:"training",split:"train"}};
}

test("runs sequence human-gold evaluation from private checkpoint and JSONL without publishing source records",async t=>{
  const temporary=await mkdtemp(join(tmpdir(),"comprension30-sequence-gold-cli-"));
  const artifacts=join(temporary,"private-artifacts");
  const goldPath=join(temporary,"human-gold.jsonl");
  await import("node:fs/promises").then(fs=>fs.mkdir(artifacts,{mode:0o700}));
  t.after(async()=>rm(temporary,{recursive:true,force:true}));
  const training=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    trainingExample("train-"+task+"-a",task,"class-a"),
    trainingExample("train-"+task+"-b",task,"class-b")
  ]);
  const engine=NarrativeNeuralSequenceEngine.train(training,{tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:9901});
  const artifactPath=join(artifacts,"comprension30-neural-model.json");
  await writeFile(artifactPath,JSON.stringify(engine.exportArtifact()),{mode:0o600});
  const gold={documentId:"gold-document-1",example:{
    id:"gold-sequence-example-1",task:"memory",
    text:"Mara remembered the brass key before she returned home.",
    label:"class-a",language:"en",variant:"en-US",
    provenance:{origin:"project-original",sourceId:"gold-human-source",workId:"gold-human-work",
      release:"gold-release-1",licenseId:"project-created-internal",rightsVerified:true,
      purpose:"evaluation",split:"test"}
  },annotations:[
    {annotatorId:"reviewer-a",annotatorType:"human",independent:true,label:"class-a"},
    {annotatorId:"reviewer-b",annotatorType:"human",independent:true,label:"class-a"}
  ]};
  await writeFile(goldPath,JSON.stringify(gold)+"\n",{mode:0o600});
  if(process.platform!=="win32"){await chmod(goldPath,0o600);await chmod(artifactPath,0o600);}
  const script=new URL("../scripts/evaluate-narrative-neural-sequence-human-gold.mjs",import.meta.url);
  const result=spawnSync(process.execPath,[script.pathname],{
    encoding:"utf8",env:{...process.env,COMPRENSION30_PRIVATE_ARTIFACT_DIR:artifacts,
      COMPRENSION30_SEQUENCE_GOLD_JSONL:goldPath}
  });
  assert.equal(result.status,0,result.stderr);
  const summary=JSON.parse(result.stdout);
  assert.equal(summary.goldEvaluation,true);
  assert.equal(summary.productionEligible,false);
  assert.equal(summary.submittedRecords,1);
  assert.equal(summary.acceptedRecords,1);
  assert.equal(summary.engineMetrics.examples,1);
  assert.equal(summary.localeCoverage.targetLanguageVariantCount,97);
  const reportPath=join(artifacts,"comprension30-neural-human-gold-sequence-report.json");
  const report=JSON.parse(await readFile(reportPath,"utf8"));
  assert.equal(report.acceptedRecords,1);
  if(process.platform!=="win32")assert.equal((await stat(reportPath)).mode&0o077,0);
  assert.equal(await readFile(goldPath,"utf8"),JSON.stringify(gold)+"\n");
});

test("fails closed when the private gold input is missing",()=>{
  const result=spawnSync(process.execPath,[new URL("../scripts/evaluate-narrative-neural-sequence-human-gold.mjs",import.meta.url).pathname],{
    encoding:"utf8",env:{...process.env,COMPRENSION30_PRIVATE_ARTIFACT_DIR:"",COMPRENSION30_SEQUENCE_GOLD_JSONL:""}
  });
  assert.notEqual(result.status,0);
  assert.match(result.stderr,/es obligatorio|no es válida/u);
});
