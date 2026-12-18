import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeNeuralWeakMemoryRetrievalRecords } from "../dist/narrative-neural-weak-memory-retrieval.js";

function example(workId,split,sequenceIndex,text,sequenceOffset=sequenceIndex*128){
  const purpose=split==="train"?"training":split==="calibration"?"calibration":"evaluation";
  return {
    id:"weak-memory-example-"+workId+"-"+sequenceIndex,task:"memory",text,label:"signal-absent",
    language:"es",variant:"es-ES",
    provenance:{origin:"external-corpus",sourceId:"weak-memory-generator-fixture",workId,
      canonicalWorkId:"canonical-"+workId,release:"fixture-release",licenseId:"CC0",
      rightsVerified:true,rightsEvidenceUrl:"https://example.invalid/rights",sequenceOrderKnown:true,
      purpose,split},
    continuity:{continuityId:workId,sequenceIndex,...(sequenceOffset===null?{}:{sequenceOffset})}
  };
}
test("weak memory generator emits one traceable lexical-anchor fact and a real distractor per split",()=>{
  const examples=[];
  for(const split of ["train","calibration","test"]){
    const workId="weak-memory-"+split+"-work";
    examples.push(
      example(workId,split,0,"Mara guarda la llave de bronce en el cajón cerrado.",0),
      example(workId,split,0,"El barco cruza el océano durante la noche.",128),
      example(workId,split,1,"Mara recuerda la llave de bronce al volver a casa.",0)
    );
  }
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples);
  assert.equal(result.records.length,3);
  assert.deepEqual(result.report.generatedBySplit,{train:1,calibration:1,test:1});
  assert.deepEqual(result.report.answerableBySplit,{train:1,calibration:1,test:1});
  assert.deepEqual(result.report.unanswerableBySplit,{train:0,calibration:0,test:0});
  for(const record of result.records){
    assert.equal(record.origin,"external-corpus");
    assert.equal(record.annotation.status,"weak-label");
    assert.equal(record.annotation.ruleId,"ordered-paragraph-idf-anchor-with-split-matched-distractor-v8");
    assert.equal(record.annotation.reviewerReferences.length,0);
    assert.equal(record.answerable,true);
    assert.equal(record.fragments.filter(x=>x.candidate).length,2);
    assert.equal(record.fragments.filter(x=>x.answer===true).length,1);
    assert.equal(record.query.sequenceIndex,1);
  }
  assert.equal(result.report.goldEvaluation,false);
  assert.equal(result.report.productionEligible,false);
  assert.equal(result.report.rawTextPublished,false);
  assert.equal(JSON.stringify(result.report).includes("Mara"),false);
});
test("weak memory generator marks no-answer queries and skips ambiguous lexical matches",()=>{
  const noAnswer=[
    example("no-answer-work","train",0,"El barco cruza el océano durante la noche.",0),
    example("no-answer-work","train",0,"La tormenta termina al amanecer.",128),
    example("no-answer-work","train",1,"El violinista ensaya una melodía nueva.",0)
  ];
  const ambiguous=[
    example("ambiguous-work","calibration",0,"Mara guarda la llave de bronce en su caja antigua.",0),
    example("ambiguous-work","calibration",0,"Mara esconde la llave de plata en su caja antigua.",128),
    example("ambiguous-work","calibration",1,"Mara recuerda la llave y la caja antigua cuando regresa.",0)
  ];
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords([...noAnswer,...ambiguous]);
  assert.equal(result.records.length,1);
  assert.equal(result.records[0].answerable,false);
  assert.equal(result.records[0].fragments.filter(x=>x.candidate).length,2);
  assert.equal(result.records[0].fragments.filter(x=>x.answer===true).length,0);
  assert.equal(result.report.ambiguousQueries,1);
});
test("weak memory generator refuses ordered spans without per-work rights evidence",()=>{
  const bad=example("bad-rights-work","train",0,"Mara guarda la llave de bronce.");
  bad.provenance.rightsVerified=false;
  assert.throws(()=>buildNarrativeNeuralWeakMemoryRetrievalRecords([bad]),
    /derechos revisados y evidencia HTTPS/u);
});


test("weak memory generator preserves verified source order when intra-chapter offsets are absent",()=>{
  const workId="weak-memory-no-offset-work";
  const examples=[
    example(workId,"train",0,"Mara guarda la llave de bronce.",null),
    example(workId,"train",0,"El barco cruza el océano.",null),
    example(workId,"train",1,"Mara recuerda la llave de bronce.",null)
  ];
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples);
  assert.equal(result.records.length,1);
  assert.equal(result.records[0].answerable,true);
  assert.equal(result.records[0].query.sequenceIndex,1);
});

function projectExample(workId,split,sequenceIndex,text,sequenceOffset=sequenceIndex*128){
  const purpose=split==="train"?"training":split==="calibration"?"calibration":"evaluation";
  return {
    id:"project-memory-example-"+workId+"-"+sequenceIndex,task:"memory",text,label:"signal-absent",
    language:"es",variant:"es-ES",
    provenance:{origin:"project-original",sourceId:"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",workId,
      release:"DATA-77-1940",licenseId:"project-created-internal",rightsVerified:true,
      sequenceOrderKnown:true,purpose,split},
    continuity:{continuityId:workId,sequenceIndex,sequenceOffset}
  };
}
test("two-span works use a same-split cross-work distractor without leaking positive evidence",()=>{
  const examples=[
    projectExample("cross-work-a","train",0,"Mara guarda la llave de bronce.",0),
    projectExample("cross-work-a","train",1,"Mara recuerda la llave de bronce al regresar.",128),
    projectExample("cross-work-b","train",0,"El barco cruza el océano durante la noche.",0),
    projectExample("cross-work-b","train",1,"El violinista ensaya una melodía nueva.",128)
  ];
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples,{allowProjectOriginalWeakLabels:true});
  assert.equal(result.records.length,2);
  const answerable=result.records.find(record=>record.answerable);
  const unanswerable=result.records.find(record=>!record.answerable);
  assert.ok(answerable);
  assert.ok(unanswerable);
  assert.equal(answerable.fragments.find(fragment=>fragment.answer).sourceWorkId,answerable.workId);
  assert.ok(answerable.fragments.some(fragment=>fragment.sourceWorkId!==answerable.workId));
  assert.ok(answerable.fragments.every(fragment=>fragment.sourceSplit==="train"));
  assert.ok(unanswerable.fragments.every(fragment=>fragment.sourceSplit==="train"));
  for(const record of result.records){
    assert.ok(record.fragments.every(fragment=>fragment.sourceOrigin===record.origin));
    assert.ok(record.fragments.every(fragment=>fragment.sourceId===record.sourceId));
  }
  assert.equal(result.report.crossWorkDistractorsBySplit.train,2);
});
test("project-original weak retrieval is opt-in, work-separated, rights-scoped and never gold",()=>{
  const examples=[];
  for(const split of ["train","calibration","test"]){
    const workId="project-memory-"+split;
    examples.push(
      projectExample(workId,split,0,"Mara guarda la llave de bronce en el cajón cerrado.",0),
      projectExample(workId,split,1,"El barco cruza el océano durante la noche.",128),
      projectExample(workId,split,2,"Mara recuerda la llave de bronce al volver a casa.",256)
    );
  }
  assert.equal(buildNarrativeNeuralWeakMemoryRetrievalRecords(examples).records.length,0);
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples,{allowProjectOriginalWeakLabels:true});
  assert.equal(result.records.length,3);
  for(const record of result.records){
    assert.equal(record.origin,"project-original");
    assert.equal(record.sourceId,"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS");
    assert.equal(record.licenseId,"project-created-internal");
    assert.equal(record.rightsVerified,true);
    assert.equal(record.annotation.status,"weak-label");
    assert.equal(record.annotation.reviewerReferences.length,0);
    assert.equal(record.answerable,true);
  }
  assert.equal(result.report.goldEvaluation,false);
  assert.equal(result.report.productionEligible,false);
  assert.equal(result.report.rawTextPublished,false);
});
test("deduplicates task-labeled paragraphs before generating one ordered memory query",()=>{
  const workId="multi-task-paragraph-work";
  const paragraphs=[
    "Mara guarda la llave de bronce en el cajón cerrado.",
    "El barco cruza el océano durante la noche.",
    "Mara recuerda la llave de bronce al volver a casa."
  ];
  const examples=paragraphs.flatMap((text,sequenceIndex)=>["character","memory","event","dialogue","reference","temporal","causal","coherence"].map(task=>({
    ...projectExample(workId,"train",sequenceIndex,text,sequenceIndex*128),
    id:"multi-task-"+task+"-"+sequenceIndex,task
  })));
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples,{allowProjectOriginalWeakLabels:true});
  assert.equal(result.records.length,1);
  assert.equal(result.records[0].answerable,true);
  assert.equal(result.records[0].fragments.length,2);
  assert.equal(result.report.generatedBySplit.train,1);
});
test("project-original weak retrieval rejects any noncanonical or unverified internal source",()=>{
  const bad=projectExample("bad-project-memory","train",0,"Mara guarda la llave de bronce.");
  bad.provenance.licenseId="CC-BY-SA";
  assert.throws(()=>buildNarrativeNeuralWeakMemoryRetrievalRecords([bad],{allowProjectOriginalWeakLabels:true}),
    /colección original del proyecto/u);
});

test("class-stratified sampling does not let early no-answer works crowd out later answerable works",()=>{
  const examples=[];
  for(let index=0;index<40;index++){
    const workId="a-no-answer-work-"+String(index).padStart(2,"0");
    examples.push(
      example(workId,"test",0,"El barco cruza el océano durante la noche.",0),
      example(workId,"test",1,"La tormenta termina al amanecer.",128),
      example(workId,"test",2,"El violinista ensaya una melodía nueva.",256)
    );
  }
  for(let index=0;index<10;index++){
    const workId="z-answerable-work-"+String(index).padStart(2,"0");
    examples.push(
      example(workId,"test",0,"Mara guarda la llave de bronce en el cajón cerrado.",0),
      example(workId,"test",1,"El barco cruza el océano durante la noche.",128),
      example(workId,"test",2,"Mara recuerda la llave de bronce al volver a casa.",256)
    );
  }
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples,{
    maxQueriesPerSplit:{train:0,calibration:0,test:32}
  });
  assert.equal(result.records.length,20);
  assert.ok(result.records.some(record=>record.answerable===true));
  assert.ok(result.records.some(record=>record.answerable===false));
  assert.equal(result.report.answerableBySplit.test,10);
  assert.equal(result.report.unanswerableBySplit.test,10);
});


test("weak memory generator abstains when a two-span query shares only one lexical anchor",()=>{
  const examples=[
    example("single-anchor-work","train",0,"Mara cruza el jardín al amanecer.",0),
    example("single-anchor-work","train",1,"Mara regresa antes del anochecer.",128),
    example("single-anchor-distractor","train",0,"El barco permanece junto al faro.",0)
  ];
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples);
  assert.equal(result.records.length,0);
  assert.equal(result.report.ambiguousQueries,1);
  assert.equal(result.report.generatedBySplit.train,0);
});

test("weak memory generator keeps multi-anchor evidence and excludes distractors with two or more anchors",()=>{
  const examples=[
    example("multi-anchor-work","train",0,"Mara guarda la llave de bronce en el cajón.",0),
    example("multi-anchor-work","train",1,"Mara recuerda la llave de bronce al regresar.",128),
    example("distractor-two-anchor-work","train",0,"Mara encuentra una llave de plata.",0),
    example("distractor-clean-work","train",0,"El barco cruza el océano.",0)
  ];
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples);
  const record=result.records.find(item=>item.workId==="multi-anchor-work");
  assert.ok(record);
  assert.equal(record.answerable,true);
  assert.ok(record.fragments.find(fragment=>fragment.answer));
  assert.ok(record.fragments.every(fragment=>fragment.sourceWorkId!=="distractor-two-anchor-work"));
  assert.equal(record.annotation.ruleId,"ordered-paragraph-idf-anchor-with-split-matched-distractor-v8");
});


test("weak-memory pools never mix external and project-original provenance even when source/work identifiers collide",()=>{
  const sourceId="AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS";
  const externalMain=[
    example("external-main","train",0,"Mara guarda la llave de bronce.",0),
    example("external-main","train",1,"Mara recuerda la llave de bronce al regresar.",128)
  ];
  const projectMain=[
    projectExample("shared-work","train",0,"Lucía conserva el mapa antiguo.",0),
    projectExample("shared-work","train",1,"Lucía vuelve a consultar el mapa antiguo.",128)
  ];
  const externalDistractor=example("external-distractor","train",0,"El barco cruza el océano.",0);
  const projectDistractor=projectExample("project-distractor","train",0,"El violinista ensaya una melodía.",0);
  for(const item of [...externalMain,externalDistractor])item.provenance.sourceId=sourceId;
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(
    [...externalMain,...projectMain,externalDistractor,projectDistractor],
    {allowProjectOriginalWeakLabels:true}
  );
  const external=result.records.find(record=>record.origin==="external-corpus");
  const project=result.records.find(record=>record.origin==="project-original");
  assert.ok(external);
  assert.ok(project);
  assert.equal(external.origin,"external-corpus");
  assert.equal(project.origin,"project-original");
  assert.ok(external.fragments.every(fragment=>fragment.sourceWorkId!=="project-distractor"));
  assert.ok(project.fragments.every(fragment=>fragment.sourceWorkId!=="external-distractor"));
  assert.ok(external.fragments.every(fragment=>fragment.sourceSplit==="train"));
  assert.ok(project.fragments.every(fragment=>fragment.sourceSplit==="train"));
});

test("weak-memory query identities remain unique across exact language variants",()=>{
  const examples=[];
  for(const variant of ["es-ES","es-MX"]){
    const a0=example("same-work-a","train",0,"Mara guarda la llave de bronce.",0);
    const a1=example("same-work-a","train",1,"Mara recuerda la llave de bronce.",128);
    const b0=example("same-work-b","train",0,"El barco cruza el océano.",0);
    const b1=example("same-work-b","train",1,"El barco recuerda el océano durante la noche.",128);
    for(const item of [a0,a1,b0,b1])item.variant=variant;
    examples.push(a0,a1,b0,b1);
  }
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples);
  assert.equal(result.records.length,4);
  assert.equal(new Set(result.records.map(record=>record.queryId)).size,4);
  assert.deepEqual(new Set(result.records.map(record=>record.variant)),new Set(["es-ES","es-MX"]));
});


test("memory report exposes per-split prevalence and work concentration without leaking text or using test for selection",()=>{
  const examples=[];
  for(let index=0;index<3;index++){
    const workId="diagnostic-positive-"+index;
    examples.push(
      projectExample(workId,"train",0,"Mara guarda la llave de bronce en el cajón cerrado.",0),
      projectExample(workId,"train",1,"Mara recuerda la llave de bronce al volver a casa.",128)
    );
  }
  examples.push(projectExample("diagnostic-train-distractor","train",0,
    "El satélite observa galaxias lejanas durante la misión.",0));
  const negativeWork="diagnostic-negative";
  examples.push(
    projectExample(negativeWork,"test",0,"El barco cruza el océano durante la noche.",0),
    projectExample(negativeWork,"test",1,"El violinista ensaya una melodía nueva.",128),
    projectExample("diagnostic-test-distractor","test",0,"La montaña conserva nieve durante el invierno.",0)
  );
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples,{allowProjectOriginalWeakLabels:true});
  const train=result.report.splitDiagnostics.train;
  const test=result.report.splitDiagnostics.test;
  assert.equal(train.queries,3);
  assert.equal(train.answerablePrevalence,1);
  assert.equal(train.distinctWorks,3);
  assert.equal(test.queries,1);
  assert.equal(test.answerablePrevalence,0);
  assert.equal(test.answerablePrevalenceDeltaVsTrain,-1);
  assert.equal(test.workPrevalenceRange.minimum,0);
  assert.equal(result.report.testUsedForSelection,false);
  assert.equal(JSON.stringify(result.report).includes("Mara"),false);
});
