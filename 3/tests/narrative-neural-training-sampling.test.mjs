import test from "node:test";
import assert from "node:assert/strict";
import { capNarrativeNeuralTrainingWeakNegatives } from "../dist/narrative-neural-training-sampling.js";

function example({id,task="memory",label,language="en",variant="en-US",workId=id}={}) {
  return {
    id,task,text:"Project-authored example "+id,label,language,variant,
    provenance:{
      origin:"project-original",sourceId:"fixture-original",workId,release:"fixture-v1",
      licenseId:"project-created-internal",rightsVerified:true,
      purpose:"training",split:"train"
    }
  };
}

test("retains every positive and caps combined weak negatives at 3:1 per task",()=>{
  const rows=[];
  for(let i=0;i<3;i++)rows.push(example({
    id:"positive-"+i,label:"signal-present",
    language:i===2?"es":"en",variant:i===2?"es-ES":"en-US"
  }));
  for(let i=0;i<40;i++)rows.push(example({
    id:"negative-"+i,label:"signal-absent",
    language:i%5===0?"es":"en",
    variant:i%5===0?"es-ES":"en-US",
    workId:"work-"+(i%12)
  }));
  const result=capNarrativeNeuralTrainingWeakNegatives(rows,3);
  const selected=result.examples;
  assert.equal(selected.filter(row=>row.label==="signal-present").length,3);
  assert.equal(selected.filter(row=>row.label==="signal-absent").length,9);
  assert.equal(result.report.totalNegativesDropped,31);
  assert.equal(result.report.byTask.memory.negativeToPositiveRatioAfter,3);
  assert.equal(result.report.scope,"train-only");
  assert.equal(result.report.method,"deterministic-task-locale-cross-task-hard-negative-round-robin-3-to-1-v3");
});

test("round-robins negatives over locale pairs and works before taking second rows",()=>{
  const rows=[];
  for(const [language,variant] of [["en","en-US"],["es","es-ES"],["fr","fr-FR"],["de","de-DE"]]){
    rows.push(example({id:"p-"+language,label:"signal-present",language,variant}));
    for(let work=0;work<4;work++)for(let i=0;i<4;i++)rows.push(example({
      id:language+"-"+work+"-"+i,label:"signal-absent",language,variant,
      workId:language+"-work-"+work
    }));
  }
  const selected=capNarrativeNeuralTrainingWeakNegatives(rows,3).examples;
  const negatives=selected.filter(row=>row.label==="signal-absent");
  assert.equal(negatives.length,12);
  for(const [language] of [["en"],["es"],["fr"],["de"]]){
    assert.ok(negatives.some(row=>row.language===language),
      "La pareja exacta "+language+" debe conservar negativos.");
  }
  const repeated=capNarrativeNeuralTrainingWeakNegatives(rows,3).examples.map(row=>row.id);
  assert.deepEqual(repeated,selected.map(row=>row.id));
});

test("caps each task independently without deleting a task's rare positives",()=>{
  const rows=[];
  for(const task of ["character","memory","event","dialogue","reference","temporal","causal","coherence"]){
    for(let i=0;i<2;i++)rows.push(example({id:task+"-p-"+i,task,label:"signal-present"}));
    for(let i=0;i<20;i++)rows.push(example({id:task+"-n-"+i,task,label:"signal-absent"}));
  }
  const result=capNarrativeNeuralTrainingWeakNegatives(rows,3);
  assert.equal(result.examples.filter(row=>row.label==="signal-present").length,16);
  for(const task of ["character","memory","event","dialogue","reference","temporal","causal","coherence"]){
    assert.equal(result.report.byTask[task].after.present,2);
    assert.equal(result.report.byTask[task].after.absent,6);
    assert.equal(result.report.byTask[task].negativeToPositiveRatioAfter,3);
  }
});

test("keeps a task's negatives when no positive exists instead of dividing by zero",()=>{
  const rows=[];
  for(let i=0;i<5;i++)rows.push(example({
    id:"memory-negative-only-"+i,
    task:"memory",
    label:"signal-absent",
    workId:"memory-negative-only-work-"+i
  }));
  for(let i=0;i<2;i++)rows.push(example({
    id:"event-positive-"+i,
    task:"event",
    label:"signal-present",
    workId:"event-positive-work-"+i
  }));
  for(let i=0;i<10;i++)rows.push(example({
    id:"event-negative-"+i,
    task:"event",
    label:"signal-absent",
    workId:"event-negative-work-"+i
  }));
  const result=capNarrativeNeuralTrainingWeakNegatives(rows,3);
  assert.equal(result.report.byTask.memory.after.present,0);
  assert.equal(result.report.byTask.memory.after.absent,5);
  assert.equal(result.report.byTask.memory.negativeToPositiveRatioAfter,null);
  assert.equal(result.report.byTask.event.after.present,2);
  assert.equal(result.report.byTask.event.after.absent,6);
  assert.equal(result.examples.filter(row=>row.task==="memory").length,5);
});

test("rejects calibration/test leakage, duplicate IDs and invalid labels",()=>{
  const base=example({id:"base",label:"signal-present"});
  assert.throws(()=>capNarrativeNeuralTrainingWeakNegatives([{
    ...base,provenance:{...base.provenance,split:"calibration",purpose:"calibration"}
  }]),/exclusivamente ejemplos de la partición train/u);
  assert.throws(()=>capNarrativeNeuralTrainingWeakNegatives([base,base]),/duplicado/u);
  assert.throws(()=>capNarrativeNeuralTrainingWeakNegatives([{
    ...base,label:"uncertain"
  }]),/Etiqueta débil/u);
});


test("does not let a locale with zero positive support consume another locale's negative budget",()=>{
  const rows=[
    example({id:"positive-en",label:"signal-present",language:"en",variant:"en-US"}),
    ...Array.from({length:3},(_,i)=>example({
      id:"negative-en-"+i,label:"signal-absent",language:"en",variant:"en-US"
    })),
    ...Array.from({length:20},(_,i)=>example({
      id:"negative-pt-"+i,label:"signal-absent",language:"pt",variant:"pt-BR"
    }))
  ];
  const result=capNarrativeNeuralTrainingWeakNegatives(rows,3);
  const selected=result.examples.filter(row=>row.label==="signal-absent");
  assert.equal(selected.length,3);
  assert.ok(selected.every(row=>row.language==="en"&&row.variant==="en-US"));
  assert.equal(result.report.byTask.memory.after.present,1);
  assert.equal(result.report.byTask.memory.after.absent,3);
  assert.equal(result.report.totalNegativesDropped,20);
});

test("does not alter the caller's examples or their original order",()=>{
  const rows=[
    example({id:"p1",label:"signal-present"}),
    example({id:"n1",label:"signal-absent"}),
    example({id:"p2",label:"signal-present"}),
    example({id:"n2",label:"signal-absent"})
  ];
  const before=JSON.stringify(rows);
  const result=capNarrativeNeuralTrainingWeakNegatives(rows,1);
  assert.equal(JSON.stringify(rows),before);
  assert.deepEqual(result.examples.map(row=>row.id),["p1","n1","p2","n2"].filter(id=>
    result.examples.some(row=>row.id===id)));
});

test("prioritizes cue-conflicting hard negatives while preserving locale and work round-robin",()=>{
  const rows=[
    example({id:"positive",label:"signal-present",workId:"positive-work"}),
    ...["a","b"].flatMap(work=>[
      example({id:work+"-easy-1",label:"signal-absent",workId:work+"-work"}),
      example({id:work+"-hard",label:"signal-absent",workId:work+"-work"}),
      example({id:work+"-easy-2",label:"signal-absent",workId:work+"-work"})
    ])
  ];
  const score=row=>row.id.endsWith("-hard")?10:0;
  const first=capNarrativeNeuralTrainingWeakNegatives(rows,3,{hardNegativeScore:score});
  const selected=first.examples.filter(row=>row.label==="signal-absent");
  assert.ok(selected.some(row=>row.id==="a-hard"));
  assert.ok(selected.some(row=>row.id==="b-hard"));
  assert.equal(selected.length,3);
  assert.deepEqual(
    capNarrativeNeuralTrainingWeakNegatives(rows,3,{hardNegativeScore:score}).examples.map(row=>row.id),
    first.examples.map(row=>row.id)
  );
});

test("rejects invalid hard-negative scores",()=>{
  const rows=[
    example({id:"positive-score",label:"signal-present"}),
    example({id:"negative-score",label:"signal-absent"})
  ];
  assert.throws(()=>capNarrativeNeuralTrainingWeakNegatives(rows,3,{
    hardNegativeScore:()=>Number.NaN
  }),/finita y no negativa/u);
});
