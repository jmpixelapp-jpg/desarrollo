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
    assert.equal(record.annotation.ruleId,"prior-context-unique-lexical-entity-recency-memory-cue-v8");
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
test("retrieval candidates include every ordered prior fragment, not only one distractor",()=>{
  const rows=[
    example("full-prior-candidate-set","train",0,"Mara esconde la llave bajo el puente antiguo.",0),
    example("full-prior-candidate-set","train",1,"La tormenta cubre el valle al amanecer.",128),
    example("full-prior-candidate-set","train",2,"Un carro cruza el camino junto al río.",256),
    example("full-prior-candidate-set","train",3,"Mara regresa al pueblo cuando cae la tarde.",384)
  ];
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(rows);
  assert.equal(result.records.length,2);
  const answerable=result.records.find(record=>record.query.sequenceIndex===3);
  assert.ok(answerable);
  assert.equal(answerable.fragments.filter(fragment=>fragment.candidate).length,3);
  assert.equal(answerable.fragments.filter(fragment=>fragment.answer===true).length,1);
  assert.deepEqual(answerable.fragments.filter(fragment=>fragment.candidate).map(fragment=>fragment.sequenceIndex),[0,1,2]);
  assert.equal(result.report.meanCandidatesPerQuery,2.5);
  assert.deepEqual(result.report.candidateCountDistribution,{"2":1,"3":1});
});
test("weak memory generator resolves one named-entity candidate for a later pronoun reference",()=>{
  const rows=[
    example("entity-reference-work","train",0,"Mara esconde la llave bajo el puente antiguo.",0),
    example("entity-reference-work","train",1,"La tormenta cubre el valle al amanecer.",128),
    example("entity-reference-work","train",2,"Ella regresó cuando amaneció.",256)
  ];
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(rows);
  assert.equal(result.records.length,1);
  assert.equal(result.records[0].answerable,true);
  assert.equal(result.records[0].fragments.find(fragment=>fragment.answer===true)?.text,
    "Mara esconde la llave bajo el puente antiguo.");
  assert.equal(result.records[0].annotation.ruleId,"prior-context-unique-lexical-entity-recency-memory-cue-v8");
});
test("weak memory generator links a repeated short proper name across prior and query fragments",()=>{
  const rows=[
    example("named-entity-overlap","train",0,"Mara esconde la llave bajo el puente antiguo.",0),
    example("named-entity-overlap","train",1,"La tormenta cubre el valle al amanecer.",128),
    example("named-entity-overlap","train",2,"Mara regresa al pueblo cuando cae la tarde.",256)
  ];
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(rows);
  assert.equal(result.records.length,1);
  assert.equal(result.records[0].answerable,true);
  assert.equal(result.records[0].fragments.find(fragment=>fragment.answer===true)?.text,
    "Mara esconde la llave bajo el puente antiguo.");
});
test("weak memory generator does not guess between repeated references to the same named entity",()=>{
  const rows=[
    example("ambiguous-name-overlap","train",0,"Mara guarda la llave bajo el puente antiguo.",0),
    example("ambiguous-name-overlap","train",1,"Mara vigila la puerta junto al río.",128),
    example("ambiguous-name-overlap","train",2,"Mara regresa al pueblo cuando cae la tarde.",256)
  ];
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(rows);
  assert.equal(result.records.length,0);
  assert.equal(result.report.ambiguousQueries,1);
});
test("weak memory generator uses the nearest prior named entity for a pronoun reference",()=>{
  const rows=[
    example("nearest-entity-reference","train",0,"Mara guarda la llave de bronce.",0),
    example("nearest-entity-reference","train",1,"Lucía vigila la puerta de madera.",128),
    example("nearest-entity-reference","train",2,"Ella regresó cuando amaneció.",256)
  ];
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(rows);
  assert.equal(result.records.length,1);
  assert.equal(result.records[0].answerable,true);
  assert.equal(result.records[0].fragments.find(fragment=>fragment.answer===true)?.text,
    "Lucía vigila la puerta de madera.");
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
