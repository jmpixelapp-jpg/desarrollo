import test from "node:test";
import assert from "node:assert/strict";
import { capNarrativeNeuralTrainingWeakNegatives, capExternalNarrativeWeakExamplesToProjectSupport } from "../dist/narrative-neural-training-sampling.js";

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
  rows.push(example({id:"positive-en-0",label:"signal-present",language:"en",variant:"en-US"}));
  rows.push(example({id:"positive-en-1",label:"signal-present",language:"en",variant:"en-US"}));
  rows.push(example({id:"positive-es-0",label:"signal-present",language:"es",variant:"es-ES"}));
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


test("caps external weak labels at project-original support per task and class",()=>{
  const project=[
    example({id:"project-causal-positive",task:"causal",label:"signal-present"}),
    example({id:"project-causal-negative",task:"causal",label:"signal-absent"}),
    example({id:"project-memory-positive",task:"memory",label:"signal-present"})
  ];
  const external=[];
  for(let i=0;i<8;i++)external.push({
    ...example({id:"external-causal-p-"+i,task:"causal",label:"signal-present",workId:"external-work-"+i}),
    provenance:{...example({id:"tmp",label:"signal-present"}).provenance,origin:"external-corpus",sourceId:"wikisource",workId:"external-work-"+i}
  });
  for(let i=0;i<7;i++)external.push({
    ...example({id:"external-causal-n-"+i,task:"causal",label:"signal-absent",workId:"external-work-"+i}),
    provenance:{...example({id:"tmp",label:"signal-absent"}).provenance,origin:"external-corpus",sourceId:"wikisource",workId:"external-work-"+i}
  });
  external.push({
    ...example({id:"external-memory-p",task:"memory",label:"signal-present"}),
    provenance:{...example({id:"tmp-memory",task:"memory",label:"signal-present"}).provenance,origin:"external-corpus",sourceId:"wikisource"}
  });
  const heldOut={
    ...example({id:"external-heldout",task:"causal",label:"signal-present"}),
    provenance:{...example({id:"tmp-heldout",label:"signal-present"}).provenance,origin:"external-corpus",sourceId:"wikisource",split:"test",purpose:"evaluation"}
  };
  external.push(heldOut);
  const result=capExternalNarrativeWeakExamplesToProjectSupport(external,project,{allowWeakLabels:true});
  assert.equal(result.report.externalTrainBefore,16);
  assert.equal(result.report.externalTrainAfter,3);
  assert.equal(result.report.externalTrainDropped,13);
  assert.equal(result.report.externalNonTrainPreserved,1);
  assert.equal(result.report.byTaskAndLabel["causal:signal-present"].after,1);
  assert.equal(result.report.byTaskAndLabel["causal:signal-absent"].after,1);
  assert.equal(result.report.byTaskAndLabel["memory:signal-present"].after,1);
  assert.ok(result.examples.some(row=>row.id==="external-heldout"));
  assert.equal(capExternalNarrativeWeakExamplesToProjectSupport(external,project,{allowWeakLabels:true}).examples.map(x=>x.id).join("|"),
    result.examples.map(x=>x.id).join("|"));
});


test("excludes heuristic external labels from semantic heads unless explicitly opted in",()=>{
  const project=[example({id:"project-p",task:"causal",label:"signal-present"})];
  const external=[
    {...example({id:"external-train",task:"causal",label:"signal-present"}),provenance:{
      ...example({id:"x",task:"causal",label:"signal-present"}).provenance,
      origin:"external-corpus",sourceId:"wikisource"
    }},
    {...example({id:"external-test",task:"causal",label:"signal-present"}),provenance:{
      ...example({id:"y",task:"causal",label:"signal-present"}).provenance,
      origin:"external-corpus",sourceId:"wikisource",split:"test",purpose:"evaluation"
    }}
  ];
  const result=capExternalNarrativeWeakExamplesToProjectSupport(external,project);
  assert.equal(result.report.semanticWeakLabelsEnabled,false);
  assert.equal(result.report.method,"external-weak-labels-excluded-from-semantic-classifier-v1");
  assert.equal(result.report.externalTrainAfter,0);
  assert.equal(result.report.externalTrainDropped,1);
  assert.equal(result.report.externalNonTrainPreserved,1);
  assert.deepEqual(result.examples.map(row=>row.id),["external-test"]);
});

test("drops weak negatives from an exact locale with no positive support",()=>{
  const rows=[
    example({id:"en-positive",label:"signal-present",language:"en",variant:"en-US"}),
    example({id:"en-negative-1",label:"signal-absent",language:"en",variant:"en-US"}),
    example({id:"en-negative-2",label:"signal-absent",language:"en",variant:"en-US"}),
    example({id:"es-negative-1",label:"signal-absent",language:"es",variant:"es-ES"}),
    example({id:"es-negative-2",label:"signal-absent",language:"es",variant:"es-ES"})
  ];
  const result=capNarrativeNeuralTrainingWeakNegatives(rows,3);
  assert.deepEqual(result.examples.map(row=>row.id),["en-positive","en-negative-1","en-negative-2"]);
  assert.equal(result.report.byTaskAndLocale["memory:es/es-ES"].after.absent,0);
  assert.equal(result.report.byTaskAndLocale["memory:es/es-ES"].negativesDropped,2);
  assert.equal(result.report.byTaskAndLocale["memory:en/en-US"].after.present,1);
});


test("caps external weak labels by exact locale support and never transfers another locale's budget",()=>{
  const project=[
    example({id:"project-es-positive",task:"causal",label:"signal-present",language:"es",variant:"es-ES"}),
    example({id:"project-es-negative",task:"causal",label:"signal-absent",language:"es",variant:"es-ES"})
  ];
  const external=[];
  for(const [language,variant] of [["en","en-US"],["es","es-ES"]]){
    for(let i=0;i<4;i++){
      const base=example({id:"external-"+language+"-"+i,task:"causal",label:"signal-present",language,variant,workId:language+"-work-"+i});
      external.push({...base,provenance:{...base.provenance,origin:"external-corpus",sourceId:"wikisource"}});
    }
  }
  const result=capExternalNarrativeWeakExamplesToProjectSupport(external,project,{allowWeakLabels:true});
  assert.equal(result.report.externalTrainAfter,1);
  assert.equal(result.report.byTaskLabelLocale["causal:signal-present:en/en-US"].after,0);
  assert.equal(result.report.byTaskLabelLocale["causal:signal-present:es/es-ES"].after,1);
  assert.ok(result.examples.every(row=>row.language==="es"&&row.variant==="es-ES"));
});
