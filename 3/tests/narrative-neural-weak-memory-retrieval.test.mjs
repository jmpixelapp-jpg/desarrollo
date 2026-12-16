import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeNeuralWeakMemoryRetrievalRecords } from "../dist/narrative-neural-weak-memory-retrieval.js";

function example(workId,split,sequenceIndex,text,sequenceOffset=sequenceIndex*128){
  const purpose=split==="train"?"training":split==="calibration"?"calibration":"evaluation";
  return {
    id:"weak-memory-example-"+workId+"-"+sequenceIndex+"-"+(sequenceOffset===null?text:sequenceOffset),task:"memory",text,label:"signal-absent",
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
    assert.equal(record.annotation.ruleId,"ordered-paragraph-idf-anchor-with-split-matched-distractor-v6");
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
    example(workId,"train",1,"Mara recuerda la llave de bronce.",null),
    // The two-span path requires a distractor from another work in the
    // same split, language and variant; without it the generator skips query.
    example("weak-memory-no-offset-distractor","train",0,"El violinista ensaya una melodía nueva.",null)
  ];
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples);
  assert.equal(result.records.length,1);
  assert.equal(result.records[0].answerable,true);
  assert.equal(result.records[0].query.sequenceIndex,1);
  assert.equal(result.records[0].fragments.length,2);
  assert.equal(result.records[0].fragments.filter(fragment=>fragment.answer).length,1);
  assert.ok(result.records[0].fragments.some(fragment=>
    fragment.sourceWorkId==="weak-memory-no-offset-distractor"));
  assert.equal(result.report.crossWorkDistractorsBySplit.train,1);
});

test("weak memory identifiers remain unique when source and work IDs contain separators",()=>{
  const first=example("one","train",0,"Mara guarda la llave de bronce.",0);
  const firstQuery=example("one","train",1,"Mara recuerda la llave de bronce.",0);
  const firstDistractor=example("distractor-a","train",0,"El violinista ensaya una melodía nueva.",0);
  first.provenance.sourceId="source--work";
  firstQuery.provenance.sourceId="source--work";
  firstDistractor.provenance.sourceId="source--work";
  const second=example("work--one","train",0,"Lucía guarda el reloj antiguo.",0);
  const secondQuery=example("work--one","train",1,"Lucía recuerda el reloj antiguo.",0);
  const secondDistractor=example("distractor-b","train",0,"El pianista interpreta jazz moderno.",0);
  second.provenance.sourceId="source";
  secondQuery.provenance.sourceId="source";
  secondDistractor.provenance.sourceId="source";
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords([
    first,firstQuery,firstDistractor,second,secondQuery,secondDistractor
  ]);
  assert.equal(result.records.length,2);
  assert.equal(new Set(result.records.map(record=>record.queryId)).size,2);
  assert.equal(new Set(result.records.map(record=>record.annotation.queryEvidenceId)).size,2);
  assert.equal(new Set(result.records.flatMap(record=>record.fragments.map(fragment=>fragment.fragmentId))).size,4);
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
    maxQueriesPerSplit:{train:0,calibration:0,test:32}
  });
  assert.equal(result.records.length,20);
  assert.ok(result.records.some(record=>record.answerable===true));
  assert.ok(result.records.some(record=>record.answerable===false));
  assert.equal(result.report.answerableBySplit.test,10);
  assert.equal(result.report.unanswerableBySplit.test,10);
});


test("weak memory generator preserves non-contiguous query sequence indexes exactly",()=>{
  const workId="non-contiguous-memory-sequence";
  const examples=[
    projectExample(workId,"train",4,"Mara guarda la llave de bronce.",0),
    projectExample(workId,"train",11,"Mara recuerda la llave de bronce al regresar.",128),
    projectExample("non-contiguous-distractor","train",0,"El violinista ensaya una melodía nueva.",0)
  ];
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples,{allowProjectOriginalWeakLabels:true});
  assert.equal(result.records.length,1);
  assert.equal(result.records[0].query.sequenceIndex,11);
  assert.ok(result.records[0].fragments.every(fragment=>fragment.sequenceIndex<result.records[0].query.sequenceIndex));
});
test("weak memory IDs remain unique across language variants of the same work and paragraph",()=>{
  const workId="parallel-variant-memory-work";
  const base=projectExample(workId,"train",0,"Mara guarda la llave de bronce.",0);
  const later=projectExample(workId,"train",1,"Mara recuerda la llave de bronce al regresar.",128);
  const variants=["es-ES","es-MX"];
  const examples=variants.flatMap(variant=>[
    {...base,id:base.id+"-"+variant,variant},
    {...later,id:later.id+"-"+variant,variant},
    {...projectExample("parallel-variant-distractor","train",0,"El violinista ensaya una melodía nueva.",0),
      id:"parallel-variant-distractor-"+variant,variant}
  ]);
  const result=buildNarrativeNeuralWeakMemoryRetrievalRecords(examples,{allowProjectOriginalWeakLabels:true});
  assert.equal(result.records.length,2);
  assert.equal(new Set(result.records.map(record=>record.queryId)).size,2);
  assert.equal(new Set(result.records.flatMap(record=>record.fragments.map(fragment=>fragment.fragmentId))).size,4);
});


test("weak memory generator rejects invalid intra-sequence offsets and empty language identities",()=>{
  for(const sequenceOffset of [Number.NaN,Number.POSITIVE_INFINITY,-1,1.5,Number.MAX_SAFE_INTEGER+1]){
    const invalid=example("invalid-sequence-offset-work","train",0,"Mara guarda la llave de bronce.",sequenceOffset);
    assert.throws(()=>buildNarrativeNeuralWeakMemoryRetrievalRecords([invalid]),
      /desplazamiento de secuencia debe ser un entero seguro no negativo/u);
  }
  const emptyLanguage=example("empty-language-work","train",0,"Mara guarda la llave de bronce.");
  emptyLanguage.language=" ";
  assert.throws(()=>buildNarrativeNeuralWeakMemoryRetrievalRecords([emptyLanguage]),
    /identidad lingüística de memoria requiere idioma y variante no vacíos/u);
  const emptyVariant=example("empty-variant-work","train",0,"Mara guarda la llave de bronce.");
  emptyVariant.variant="";
  assert.throws(()=>buildNarrativeNeuralWeakMemoryRetrievalRecords([emptyVariant]),
    /identidad lingüística de memoria requiere idioma y variante no vacíos/u);
});

test("weak memory generator rejects duplicate input IDs and noncanonical provenance identities",()=>{
  const duplicate=[example("same-id-work","train",0,"Mara guarda la llave de bronce."),
    {...example("same-id-work","train",1,"Mara encuentra la llave de bronce."),id:"weak-memory-example-same-id-work-0"}];
  assert.throws(()=>buildNarrativeNeuralWeakMemoryRetrievalRecords(duplicate),/ID de ejemplo de memoria duplicado/u);
  const malformed=example("canonical-work","train",0,"Mara guarda la llave de bronce.");
  malformed.provenance.workId=" canonical-work ";
  malformed.continuity.continuityId=" canonical-work ";
  assert.throws(()=>buildNarrativeNeuralWeakMemoryRetrievalRecords([malformed]),/procedencia e identidad de continuidad deben ser canónicas/u);
  const badLocale=example("canonical-locale-work","train",0,"Mara guarda la llave de bronce.");
  badLocale.language=" es ";
  assert.throws(()=>buildNarrativeNeuralWeakMemoryRetrievalRecords([badLocale]),/idioma y variante canónicos/u);
});

test("weak memory generator rejects a source work reused across data partitions",()=>{
  const train=example("partition-leak-work","train",0,"Mara guarda la llave de bronce.");
  const evaluation=example("partition-leak-work","test",1,"Mara encuentra la llave de bronce.");
  evaluation.id="weak-memory-example-partition-leak-work-test-1";
  assert.throws(()=>buildNarrativeNeuralWeakMemoryRetrievalRecords([train,evaluation]),
    /Fuga de obra entre particiones en generador de memoria/u);
});
