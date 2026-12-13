import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  partitionNarrativeNeuralExternalExamplesByWork,
  assertNarrativeNeuralExternalTaskSupport,
  NARRATIVE_NEURAL_EXTERNAL_TASKS,
  NARRATIVE_NEURAL_EXTERNAL_WORK_SPLIT_VERSION
} from "../scripts/narrative-neural-external-work-split.mjs";

function examplesForWorks(count=20) {
  return Array.from({length:count},(_,index)=>[
    {
      id:"source-span-"+index+"-positive",text:"Licensed source span A "+index,label:"signal-present",
      task:"memory",language:"es",variant:"es-ES",
      provenance:{sourceId:"licensed-source",release:"edition-1",workId:"work-"+index,split:"train",purpose:"training"}
    },
    {
      id:"source-span-"+index+"-negative",text:"Licensed source span B "+index,label:"signal-absent",
      task:"memory",language:"es",variant:"es-ES",
      provenance:{sourceId:"licensed-source",release:"edition-1",workId:"work-"+index,split:"train",purpose:"training"}
    }
  ]).flat();
}

test("partitions complete external works deterministically into disjoint train/calibration/test splits",()=>{
  const input=examplesForWorks(20);
  const first=partitionNarrativeNeuralExternalExamplesByWork(input);
  const second=partitionNarrativeNeuralExternalExamplesByWork(input);
  assert.equal(first.report.version,NARRATIVE_NEURAL_EXTERNAL_WORK_SPLIT_VERSION);
  assert.deepEqual(first.report,second.report);
  assert.deepEqual(first.examples.map(x=>x.provenance.split),second.examples.map(x=>x.provenance.split));
  assert.deepEqual(first.report.worksBySplit,{train:14,calibration:3,test:3});
  assert.deepEqual(first.report.examplesBySplit,{train:28,calibration:6,test:6});
  assert.equal(first.report.noWorkCrossesPartitions,true);
  assert.equal(first.report.languageVariantUsedForAssignment,true);
  assert.deepEqual(first.report.languageVariantOverlap.calibrationWithTrain,["es/es-ES"]);
  assert.deepEqual(first.report.languageVariantOverlap.testWithTrain,["es/es-ES"]);
  const splitByWork=new Map();
  for(const example of first.examples){
    const split=splitByWork.get(example.provenance.workId);
    if(split!==undefined) assert.equal(example.provenance.split,split);
    else splitByWork.set(example.provenance.workId,example.provenance.split);
    assert.equal(example.provenance.purpose,
      example.provenance.split==="train"?"training":example.provenance.split==="calibration"?"calibration":"evaluation");
  }
  assert.equal(splitByWork.size,20);
});

test("whole-work split is independent of text and labels and preserves source example fields",()=>{
  const input=examplesForWorks(20);
  const first=partitionNarrativeNeuralExternalExamplesByWork(input);
  const changed=input.map((row,index)=>({...row,text:"Different text "+index,label:index%2?"x":"y"}));
  const second=partitionNarrativeNeuralExternalExamplesByWork(changed);
  assert.deepEqual(
    first.examples.map(x=>[x.id,x.provenance.workId,x.provenance.split]),
    second.examples.map(x=>[x.id,x.provenance.workId,x.provenance.split])
  );
  assert.equal(second.examples[0].text,"Different text 0");
  assert.equal(second.examples[0].label,"y");
  assert.equal(second.report.labelsUsedForAssignment,false);
  assert.equal(second.report.textUsedForAssignment,false);
  assert.equal(second.report.languageVariantUsedForAssignment,true);
});

test("rejects external packages with too few independent works or invalid work identity",()=>{
  assert.throws(()=>partitionNarrativeNeuralExternalExamplesByWork(examplesForWorks(9)),
    /diez obras independientes/u);
  assert.throws(()=>partitionNarrativeNeuralExternalExamplesByWork([
    {...examplesForWorks(10)[0],provenance:{...examplesForWorks(10)[0].provenance,workId:" "}}
  ]),/workId canónico/u);
  assert.throws(()=>partitionNarrativeNeuralExternalExamplesByWork([]),/paquete externo/u);
});

test("external-only trainer entrypoint parses without executing or loading corpora",()=>{
  const script=fileURLToPath(new URL("../scripts/train-narrative-neural-multitask.mjs",import.meta.url));
  const result=spawnSync(process.execPath,["--check",script],{encoding:"utf8"});
  assert.equal(result.status,0,result.stderr||result.stdout);
});

test("external-only mode stops before reading DATA-77 when no admitted external package is supplied",()=>{
  const projectRoot=fileURLToPath(new URL("../",import.meta.url));
  const script=fileURLToPath(new URL("../scripts/train-narrative-neural-multitask.mjs",import.meta.url));
  const env={...process.env,COMPRENSION30_EXTERNAL_ONLY:"true",COMPRENSION30_EXTERNAL_PACKAGE:""};
  const result=spawnSync(process.execPath,[script],{cwd:projectRoot,env,encoding:"utf8"});
  assert.notEqual(result.status,0);
  assert.match(result.stderr,/COMPRENSION30_EXTERNAL_ONLY requiere COMPRENSION30_EXTERNAL_PACKAGE/u);
  assert.doesNotMatch(result.stderr,/DATA-77 debe contener exactamente|written-corpus-30/u);
});

function completeBinaryTaskWorks(count=20) {
  return Array.from({length:count},(_,index)=>
    NARRATIVE_NEURAL_EXTERNAL_TASKS.flatMap(task=>[
      ...["signal-present","signal-absent"].map(label=>({
        id:task+"-"+label+"-"+index,
        text:"Reviewed source evidence for "+task+" "+label+" "+index,
        task,label,language:"es",variant:"es-ES",
        provenance:{sourceId:"licensed-source",release:"edition-1",workId:"story-"+index,split:"train",purpose:"training"}
      }))
    ])
  ).flat(2);
}

test("requires binary label support from independent works in all eight tasks and every split",()=>{
  const partition=partitionNarrativeNeuralExternalExamplesByWork(completeBinaryTaskWorks(20));
  const report=assertNarrativeNeuralExternalTaskSupport(partition.examples);
  assert.equal(report.tasks,8);
  assert.deepEqual(report.minimumDistinctWorksPerLabelBySplit,{train:2,calibration:1,test:1});
  for(const task of NARRATIVE_NEURAL_EXTERNAL_TASKS){
    assert.deepEqual(report.byTask[task],{
      train:{"signal-present":14,"signal-absent":14},
      calibration:{"signal-present":3,"signal-absent":3},
      test:{"signal-present":3,"signal-absent":3}
    });
  }
});

test("rejects external-only task support when a binary class is missing from one split",()=>{
  const partition=partitionNarrativeNeuralExternalExamplesByWork(completeBinaryTaskWorks(20));
  const missing=partition.examples.filter(example=>
    !(example.task==="causal"&&example.label==="signal-present"&&example.provenance.split==="test"));
  assert.throws(()=>assertNarrativeNeuralExternalTaskSupport(missing),
    /causal\/test\/signal-present/u);
});

test("rejects fabricated support that repeats one train work for a class",()=>{
  const partition=partitionNarrativeNeuralExternalExamplesByWork(completeBinaryTaskWorks(20));
  const positiveTrain=partition.examples.filter(example=>
    example.task==="memory"&&example.label==="signal-present"&&example.provenance.split==="train");
  const keepWork=positiveTrain[0].provenance.workId;
  const rows=partition.examples.filter(example=>
    !(example.task==="memory"&&example.label==="signal-present"&&example.provenance.split==="train"&&
      example.provenance.workId!==keepWork));
  assert.throws(()=>assertNarrativeNeuralExternalTaskSupport(rows),
    /memory\/train\/signal-present/u);
});
