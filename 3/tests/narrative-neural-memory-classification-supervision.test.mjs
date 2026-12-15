import test from "node:test";
import assert from "node:assert/strict";
import { hasNarrativeWeakSignal } from "../dist/narrative-neural-corpus-supervision.js";
import { buildNarrativeNeuralWeakMemoryRetrievalRecords } from "../dist/narrative-neural-weak-memory-retrieval.js";
import {
  applyNarrativeNeuralMemoryClassificationWeakLabels,
  NARRATIVE_NEURAL_MEMORY_CLASSIFICATION_RULE_ID
} from "../dist/narrative-neural-memory-classification-supervision.js";

function example(workId,split,sequenceIndex,text){
  const purpose=split==="train"?"training":split==="calibration"?"calibration":"evaluation";
  return {
    id:"memory-head-"+workId+"-"+sequenceIndex,
    task:"memory",text,
    label:hasNarrativeWeakSignal("memory",text)?"signal-present":"signal-absent",
    language:"es",variant:"es-ES",
    provenance:{
      origin:"project-original",sourceId:"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",workId,
      release:"DATA-77-1940",licenseId:"project-created-internal",rightsVerified:true,
      purpose,split
    },
    continuity:{continuityId:workId,sequenceIndex,sequenceOffset:sequenceIndex*128}
  };
}
function splitExamples(split){
  return [
    example("anchor-work-"+split,split,0,"Mara guarda la llave de bronce en el cajón cerrado."),
    example("anchor-work-"+split,split,1,"Mara lleva la llave de bronce al archivo."),
    example("no-anchor-work-"+split,split,0,"El barco cruza el océano durante la noche."),
    example("no-anchor-work-"+split,split,1,"La tormenta termina al amanecer."),
    example("cue-only-work-"+split,split,0,"El barco cruza el océano durante la noche."),
    example("cue-only-work-"+split,split,1,"Mara recuerda el secreto al amanecer.")
  ];
}
const visibleContextWindow=Object.freeze({
  maxTokens:80,
  strategies:Object.freeze(["recent-tail-v1","global-plus-recent-v2"])
});
test("combines unique ordered lexical anchors with explicit memory cues in each isolated split",()=>{
  const source=["train","calibration","test"].flatMap(splitExamples);
  const retrieval=buildNarrativeNeuralWeakMemoryRetrievalRecords(source,{allowProjectOriginalWeakLabels:true});
  const result=applyNarrativeNeuralMemoryClassificationWeakLabels(source,retrieval.records,retrieval.report,visibleContextWindow);
  assert.deepEqual(retrieval.report.generatedBySplit,{train:3,calibration:3,test:3});
  assert.deepEqual(retrieval.report.answerableBySplit,{train:1,calibration:1,test:1});
  assert.deepEqual(retrieval.report.unanswerableBySplit,{train:2,calibration:2,test:2});
  assert.deepEqual(result.report.appliedBySplit,{train:3,calibration:3,test:3});
  assert.deepEqual(result.report.addedPositiveBySplit,{train:1,calibration:1,test:1});
  assert.deepEqual(result.report.visibleAnswerableAnchorsBySplit,{train:1,calibration:1,test:1});
  assert.deepEqual(result.report.unobservableAnswerableAnchorsBySplit,{train:0,calibration:0,test:0});
  assert.equal(result.report.anchorRuleId,"ordered-paragraph-idf-anchor-visible-in-exact-sampled-context-v7");
  assert.equal(result.report.contextWindow.maxTokens,80);
  assert.deepEqual(result.report.contextWindow.strategies,["recent-tail-v1","global-plus-recent-v2"]);
  assert.deepEqual(result.report.explicitCuePositiveBySplit,{train:1,calibration:1,test:1});
  assert.deepEqual(result.report.combinedPositiveBySplit,{train:2,calibration:2,test:2});
  assert.deepEqual(result.report.combinedNegativeBySplit,{train:1,calibration:1,test:1});

  const anchor=result.examples.find(x=>x.provenance.workId==="anchor-work-train"&&x.continuity.sequenceIndex===1);
  const noAnchor=result.examples.find(x=>x.provenance.workId==="no-anchor-work-train"&&x.continuity.sequenceIndex===1);
  const cueOnly=result.examples.find(x=>x.provenance.workId==="cue-only-work-train"&&x.continuity.sequenceIndex===1);
  assert.equal(anchor.label,"signal-present");
  assert.equal(noAnchor.label,"signal-absent");
  assert.equal(cueOnly.label,"signal-present");
  assert.equal(anchor.provenance.weakLabelRuleId,NARRATIVE_NEURAL_MEMORY_CLASSIFICATION_RULE_ID);
  assert.equal(noAnchor.provenance.weakLabelRuleId,NARRATIVE_NEURAL_MEMORY_CLASSIFICATION_RULE_ID);
  assert.equal(result.report.goldEvaluation,false);
  assert.equal(result.report.productionEligible,false);
  assert.equal(result.report.rawTextPublished,false);
  assert.equal(result.report.testUsedForGradientUpdates,false);
  assert.equal(result.report.splitIsolation,"source-work-and-split-preserved");
});

test("ambiguous anchors are excluded and retain only the original explicit-cue label",()=>{
  const source=[
    example("ambiguous-work","calibration",0,"Mara guarda la llave de bronce en su caja antigua."),
    example("ambiguous-work","calibration",1,"Mara esconde la llave de plata en su caja antigua."),
    example("ambiguous-work","calibration",2,"Mara encuentra la llave en su caja antigua."),
    example("ambiguous-distractor","calibration",0,"El barco cruza el océano durante la noche."),
    example("ambiguous-distractor","calibration",1,"La tormenta termina al amanecer.")
  ];
  const retrieval=buildNarrativeNeuralWeakMemoryRetrievalRecords(source,{allowProjectOriginalWeakLabels:true});
  const result=applyNarrativeNeuralMemoryClassificationWeakLabels(source,retrieval.records,retrieval.report,visibleContextWindow);
  assert.equal(retrieval.report.ambiguousQueries,1);
  const ambiguous=result.examples.find(x=>x.provenance.workId==="ambiguous-work"&&x.continuity.sequenceIndex===2);
  assert.equal(ambiguous.label,"signal-absent");
  assert.equal(ambiguous.provenance.weakLabelRuleId,undefined);
  assert.equal(result.report.appliedBySplit.calibration,2);
  assert.equal(result.report.ambiguousQueries,1);
});


test("rejects full-history anchors that are not present in the exact recent-tail window",()=>{
  const source=[
    example("distant-work","train",0,"Mara guarda la llave de bronce dentro del archivo antiguo."),
    example("distant-work","train",1,"El barco cruza el océano durante la noche."),
    example("distant-work","train",2,"La tormenta termina al amanecer."),
    example("distant-work","train",3,"Mara lleva la llave de bronce hasta la estación."),
    ...splitExamples("train")
  ];
  const retrieval=buildNarrativeNeuralWeakMemoryRetrievalRecords(source,{allowProjectOriginalWeakLabels:true});
  const target=retrieval.records.find(record=>record.workId==="distant-work"&&record.query.sequenceIndex===3);
  assert.ok(target,"Debe existir una consulta tardía con ancla previa única.");
  assert.equal(target.answerable,true);
  const narrow=applyNarrativeNeuralMemoryClassificationWeakLabels(source,retrieval.records,retrieval.report,{
    maxTokens:12,strategies:["recent-tail-v1"]
  });
  const narrowExample=narrow.examples.find(item=>item.provenance.workId==="distant-work"&&item.continuity.sequenceIndex===3);
  assert.equal(narrowExample.label,"signal-absent");
  assert.equal(narrow.report.visibleAnswerableAnchorsBySplit.train,0);
  assert.equal(narrow.report.unobservableAnswerableAnchorsBySplit.train,2);

  const wide=applyNarrativeNeuralMemoryClassificationWeakLabels(source,retrieval.records,retrieval.report,{
    maxTokens:80,strategies:["recent-tail-v1","global-plus-recent-v2"]
  });
  const wideExample=wide.examples.find(item=>item.provenance.workId==="distant-work"&&item.continuity.sequenceIndex===3);
  assert.equal(wideExample.label,"signal-present");
  assert.equal(wide.report.visibleAnswerableAnchorsBySplit.train,2);
  assert.equal(wide.report.unobservableAnswerableAnchorsBySplit.train,0);
});

test("rejects retrieval annotations that are not project-original or use an unknown rule",()=>{
  const source=splitExamples("train");
  const retrieval=buildNarrativeNeuralWeakMemoryRetrievalRecords(source,{allowProjectOriginalWeakLabels:true});
  const external=structuredClone(retrieval.records);
  external[0].origin="external-corpus";
  assert.throws(()=>applyNarrativeNeuralMemoryClassificationWeakLabels(source,external,retrieval.report),
    /supervisión débil original del proyecto/u);
  const unknown=structuredClone(retrieval.records);
  unknown[0].annotation.ruleId="unversioned-rule";
  assert.throws(()=>applyNarrativeNeuralMemoryClassificationWeakLabels(source,unknown,retrieval.report),
    /regla de anclaje léxico/u);
});


test("memory classification joins retrieval labels to the exact queried span, not the following span",()=>{
  const source=splitExamples("train");
  const retrieval=buildNarrativeNeuralWeakMemoryRetrievalRecords(source,{allowProjectOriginalWeakLabels:true});
  const shifted=structuredClone(retrieval.records);
  shifted[0].query.sequenceIndex+=1;
  assert.throws(()=>applyNarrativeNeuralMemoryClassificationWeakLabels(source,shifted,retrieval.report),
    /no coincide con un span de origen/u);
});
