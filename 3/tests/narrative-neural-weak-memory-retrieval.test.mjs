import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeNeuralWeakMemoryRetrievalRecords } from "../dist/narrative-neural-weak-memory-retrieval.js";

function example(workId,split,sequenceIndex,text,sequenceOffset=sequenceIndex*128){
  const purpose=split==="train"?"training":split==="calibration"?"calibration":"evaluation";
  return {
    id:"weak-memory-example-"+workId+"-"+sequenceIndex,task:"memory",text,label:"signal-absent",
    language:"es",variant:"es-ES",
    provenance:{origin:"synthetic-test",sourceId:"synthetic-test:weak-memory-generator-fixture",workId,
      release:"synthetic-fixture-v1",sequenceOrderKnown:true,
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
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples,{allowSyntheticTestFixtures:true});
  assert.equal(result.records.length,3);
  assert.deepEqual(result.report.generatedBySplit,{train:1,calibration:1,test:1});
  assert.deepEqual(result.report.answerableBySplit,{train:1,calibration:1,test:1});
  assert.deepEqual(result.report.unanswerableBySplit,{train:0,calibration:0,test:0});
  for(const record of result.records){
    assert.equal(record.origin,"synthetic-test");
    assert.equal(record.annotation.status,"synthetic-fixture");
    assert.equal(record.annotation.ruleId,"ordered-paragraph-idf-anchor-zero-overlap-distractor-v8");
    assert.equal(record.annotation.reviewerReferences.length,0);
    assert.equal(record.answerable,true);
    assert.equal(record.fragments.filter(x=>x.candidate).length,2);
    assert.equal(record.fragments.filter(x=>x.answer===true).length,1);
    assert.equal(record.query.sequenceIndex,2);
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
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords([...noAnswer,...ambiguous],{allowSyntheticTestFixtures:true});
  assert.equal(result.records.length,1);
  assert.equal(result.records[0].answerable,false);
  assert.equal(result.records[0].fragments.filter(x=>x.candidate).length,2);
  assert.equal(result.records[0].fragments.filter(x=>x.answer===true).length,0);
  assert.equal(result.report.ambiguousQueries,1);
});
test("weak memory generator refuses ordered spans without per-work rights evidence",()=>{
  const bad=projectExample("bad-rights-work","train",0,"Mara guarda la llave de bronce.");
  bad.provenance.rightsVerified=false;
  assert.throws(()=>buildNarrativeNeuralWeakMemoryRetrievalRecords([bad],{allowProjectOriginalWeakLabels:true}),
    /colección original del proyecto y derechos verificados/u);
});


test("weak memory generator requires offsets for same-index order but preserves later sequence order",()=>{
  const workId="weak-memory-no-offset-work";
  const examples=[
    example(workId,"train",0,"Mara guarda la llave de bronce.",null),
    example(workId,"train",0,"El barco cruza el océano.",null),
    example(workId,"train",1,"Mara recuerda la llave de bronce.",null)
  ];
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples,{allowSyntheticTestFixtures:true});
  assert.equal(result.records.length,1);
  assert.equal(result.records[0].answerable,true);
  assert.equal(result.records[0].query.sequenceIndex,2);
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
    allowSyntheticTestFixtures:true,maxQueriesPerSplit:{train:0,calibration:0,test:32}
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
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples,{allowSyntheticTestFixtures:true});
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
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples,{allowSyntheticTestFixtures:true});
  const record=result.records.find(item=>item.workId==="multi-anchor-work");
  assert.ok(record);
  assert.equal(record.answerable,true);
  assert.ok(record.fragments.find(fragment=>fragment.answer));
  assert.ok(record.fragments.every(fragment=>fragment.sourceWorkId!=="distractor-two-anchor-work"));
  assert.equal(record.annotation.ruleId,"ordered-paragraph-idf-anchor-zero-overlap-distractor-v8");
});


test("weak memory generator uses verified offsets to query a later span in the same sequence",()=>{
  const workId="same-chapter-memory-work";
  const examples=[
    example(workId,"train",0,"Mara guarda la llave de bronce en el cajón cerrado.",0),
    example(workId,"train",0,"Mara recuerda la llave de bronce al regresar.",128),
    example("same-chapter-distractor","train",0,"El barco cruza el océano durante la noche.",0)
  ];
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples,{allowSyntheticTestFixtures:true});
  assert.equal(result.records.length,1);
  assert.equal(result.records[0].answerable,true);
  assert.equal(result.records[0].query.sequenceIndex,1);
  assert.equal(result.records[0].query.sourceSequenceIndex,0);
  assert.equal(result.records[0].query.sequenceOffset,128);
  assert.equal(result.records[0].fragments[0].sequenceIndex,0);
  assert.equal(result.records[0].fragments[0].sequenceOffset,0);
});
test("weak memory generator fails closed for external corpus",()=>{
  const blocked=example("blocked-external-work","train",0,"Mara guarda la llave de bronce.");
  blocked.provenance.origin="external-corpus";
  assert.throws(()=>buildNarrativeNeuralWeakMemoryRetrievalRecords([blocked],{allowSyntheticTestFixtures:true}),
    /corpus externos están bloqueados por la política vigente/u);
});

test("weak memory query evidence identifiers remain unique for multiple spans in one sequence",()=>{
  const workId="same-chapter-multiple-query-work";
  const examples=[
    example(workId,"train",0,"Mara guarda la llave de bronce en el sótano.",0),
    example(workId,"train",0,"Mara recuerda la llave de bronce al regresar.",128),
    example(workId,"train",0,"Elena esconde el compás de plata tras la cortina.",256),
    example("same-chapter-multiple-distractor","train",0,"El barco cruza el océano durante la noche.",0)
  ];
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples,{allowSyntheticTestFixtures:true});
  assert.equal(result.records.length,2);
  assert.equal(new Set(result.records.map(record=>record.queryId)).size,2);
  assert.equal(new Set(result.records.map(record=>record.annotation.queryEvidenceId)).size,2);
});

test("weak memory generator abstains when same-sequence source offsets are incomplete",()=>{
  const workId="mixed-offset-memory-work";
  const first=example(workId,"train",0,"Mara guarda la llave de bronce.",0);
  const second=example(workId,"train",0,"Mara recuerda la llave de bronce.",null);
  const distractor=example("mixed-offset-distractor","train",0,"El barco cruza el océano.",0);
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords([first,second,distractor],{allowSyntheticTestFixtures:true});
  assert.equal(result.records.length,0);
});

test("two-span positive memory requires a zero-overlap cross-work distractor",()=>{
  const examples=[
    example("strict-two-span-work","train",0,"Mara guarda la llave de bronce en el cajón cerrado.",0),
    example("strict-two-span-work","train",1,"Mara recuerda la llave de bronce al volver a casa.",128),
    example("one-anchor-distractor","train",0,"Mara encuentra un reloj antiguo.",0),
    example("zero-anchor-distractor","train",0,"El barco cruza el océano durante la noche.",0)
  ];
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples,{allowSyntheticTestFixtures:true});
  const record=result.records.find(item=>item.workId==="strict-two-span-work");
  assert.ok(record);
  assert.ok(record.fragments.some(fragment=>fragment.sourceWorkId==="zero-anchor-distractor"));
  assert.ok(record.fragments.every(fragment=>fragment.sourceWorkId!=="one-anchor-distractor"));
});
test("multi-span positive memory never labels a one-anchor prior as a negative distractor",()=>{
  const workId="strict-multi-span-work";
  const examples=[
    example(workId,"train",0,"Mara guarda la llave de bronce en el cajón cerrado.",0),
    example(workId,"train",1,"Mara encuentra un reloj antiguo.",128),
    example(workId,"train",2,"El barco cruza el océano durante la noche.",256),
    example(workId,"train",3,"Mara recuerda la llave de bronce al volver a casa.",384)
  ];
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples,{allowSyntheticTestFixtures:true});
  const record=result.records.find(item=>item.workId===workId&&item.query.text.includes("recuerda"));
  assert.ok(record);
  assert.ok(record.fragments.some(fragment=>fragment.text.includes("barco cruza")));
  assert.ok(record.fragments.every(fragment=>!fragment.text.includes("reloj antiguo")));
});
test("multi-span positive memory abstains if every available distractor shares an anchor",()=>{
  const workId="no-clean-distractor-work";
  const examples=[
    example(workId,"train",0,"Mara guarda la llave de bronce en el cajón cerrado.",0),
    example(workId,"train",1,"Mara encuentra un reloj antiguo.",128),
    example(workId,"train",2,"Mara recuerda la llave de bronce al volver a casa.",256)
  ];
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples,{allowSyntheticTestFixtures:true});
  assert.equal(result.records.some(item=>item.workId===workId&&item.query.text.includes("recuerda")),false);
});

test("weak memory generator rejects synthetic fixtures without explicit opt-in",()=>{
  const fixture=example("synthetic-opt-in-work","train",0,"Mara guarda la llave de bronce.");
  assert.throws(()=>buildNarrativeNeuralWeakMemoryRetrievalRecords([fixture]),
    /fixtures sintéticos requieren opt-in explícito/u);
});
