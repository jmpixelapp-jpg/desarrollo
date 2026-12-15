import test from "node:test";
import assert from "node:assert/strict";
import {
  buildNarrativeNeuralGoldReviewQueue,
  adjudicateNarrativeNeuralGoldReviewItem,
  assertNarrativeNeuralGoldReviewUsage,
  applyNarrativeNeuralGoldReviewsToExamples
} from "../dist/narrative-neural-gold-review-queue.js";

function example({id,split="train",task="memory",label="signal-present",language="es",variant="es-ES",
  origin="project-original",rightsVerified=true,purpose}={}) {
  const workId="work-"+id;
  return {
    id,task,text:"Mara recuerda la llave y la promesa anterior en el capítulo.",
    label,language,variant,annotation:{ruleId:"fixture-weak-rule-v1"},
    provenance:{origin,sourceId:"DATA-77:"+id,workId,release:"DATA-77",licenseId:"project-original",
      rightsVerified,purpose:purpose??(split==="train"?"training":split==="calibration"?"calibration":"evaluation"),split}
  };
}
function sampleExamples(){
  return [
    example({id:"train-pos",split:"train",label:"signal-present"}),
    example({id:"train-neg",split:"train",label:"signal-absent"}),
    example({id:"cal-pos",split:"calibration",label:"signal-present"}),
    example({id:"cal-neg",split:"calibration",label:"signal-absent"}),
    example({id:"test-pos",split:"test",label:"signal-present"}),
    example({id:"test-neg",split:"test",label:"signal-absent"})
  ];
}
const decision=(reviewerId,label)=>({reviewerId,label,evidenceStartCodePoint:0,evidenceEndCodePoint:12,reviewedAt:"2026-12-15T12:00:00.000Z"});

test("builds deterministic split-safe queue without copying source text",()=>{
  const first=buildNarrativeNeuralGoldReviewQueue(sampleExamples(),{perLabelPerTaskVariantSplit:1,seed:77});
  const second=buildNarrativeNeuralGoldReviewQueue(sampleExamples(),{perLabelPerTaskVariantSplit:1,seed:77});
  assert.equal(first.schemaVersion,"1.0.0");
  assert.equal(first.datasetId,"DATA-77");
  assert.equal(first.rawTextIncluded,false);
  assert.equal(first.testSplitTrainingAllowed,false);
  assert.equal(first.items.length,6);
  assert.deepEqual(first.items.map(item=>item.queueItemId),second.items.map(item=>item.queueItemId));
  for(const item of first.items){
    assert.equal("text" in item,false);
    assert.equal(item.sourceTextHash.length,64);
    assert.equal(item.reviewStatus,"pending");
    assert.equal(item.adjudicatedLabel,null);
    assert.equal(item.trainingEligibleAfterAdjudication,false);
    assert.equal(item.usage,item.split==="train"?"training-gold-candidate":
      item.split==="calibration"?"calibration-gold-only":"independent-evaluation-only");
  }
});

test("rejects external, synthetic, unverified and split-purpose-mismatched examples",()=>{
  assert.throws(()=>buildNarrativeNeuralGoldReviewQueue([example({id:"external",origin:"external-corpus"})]),
    /DATA-77 original/u);
  assert.throws(()=>buildNarrativeNeuralGoldReviewQueue([example({id:"synthetic",origin:"synthetic-test"})]),
    /DATA-77 original/u);
  assert.throws(()=>buildNarrativeNeuralGoldReviewQueue([example({id:"unverified",rightsVerified:false})]),
    /DATA-77 original/u);
  assert.throws(()=>buildNarrativeNeuralGoldReviewQueue([example({id:"wrong-purpose",split:"test",purpose:"training"})]),
    /finalidad no coincide/u);
});

test("requires two independent reviewers and gates training by original split",()=>{
  const queue=buildNarrativeNeuralGoldReviewQueue(sampleExamples());
  const trainItem=queue.items.find(item=>item.split==="train");
  const completed=adjudicateNarrativeNeuralGoldReviewItem(trainItem,
    decision("reviewer-a",trainItem.weakLabel),decision("reviewer-b",trainItem.weakLabel));
  assert.equal(completed.reviewStatus,"complete");
  assert.equal(completed.adjudicatedLabel,trainItem.weakLabel);
  assert.equal(completed.trainingEligibleAfterAdjudication,true);
  assert.doesNotThrow(()=>assertNarrativeNeuralGoldReviewUsage(completed,"training"));
  assert.throws(()=>assertNarrativeNeuralGoldReviewUsage(completed,"calibration"),/solo gold de calibration/iu);
  assert.throws(()=>adjudicateNarrativeNeuralGoldReviewItem(trainItem,
    decision("same-reviewer",trainItem.weakLabel),decision("same-reviewer",trainItem.weakLabel)),
    /dos personas independientes/u);
});

test("requires independent adjudication for disagreements and keeps test gold evaluation-only",()=>{
  const queue=buildNarrativeNeuralGoldReviewQueue(sampleExamples());
  const testItem=queue.items.find(item=>item.split==="test");
  const a=decision("reviewer-a","signal-present"),b=decision("reviewer-b","signal-absent");
  assert.throws(()=>adjudicateNarrativeNeuralGoldReviewItem(testItem,a,b),/requieren adjudicación/u);
  const completed=adjudicateNarrativeNeuralGoldReviewItem(testItem,a,b,decision("adjudicator","signal-present"));
  assert.equal(completed.independentEvaluationEligible,true);
  assert.equal(completed.trainingEligibleAfterAdjudication,false);
  assert.doesNotThrow(()=>assertNarrativeNeuralGoldReviewUsage(completed,"evaluation"));
  assert.throws(()=>assertNarrativeNeuralGoldReviewUsage(completed,"training"),/calibration\\/test/u);
});

test("applies adjudicated gold only to its original train/calibration/test partition",()=>{
  const examples=sampleExamples();
  const queue=buildNarrativeNeuralGoldReviewQueue(examples);
  const reviewed={...queue,items:queue.items.map(item=>adjudicateNarrativeNeuralGoldReviewItem(item,
    decision("reviewer-a-"+item.exampleId,item.weakLabel),
    decision("reviewer-b-"+item.exampleId,item.weakLabel)))};
  const applied=applyNarrativeNeuralGoldReviewsToExamples(examples,reviewed);
  assert.equal(applied.appliedItems,6);
  assert.equal(applied.pendingReviewItems,0);
  assert.equal(applied.training.length,2);
  assert.equal(applied.calibration.length,2);
  assert.equal(applied.evaluation.length,2);
  assert.ok(applied.training.every(item=>item.provenance.split==="train"&&item.goldReview));
  assert.ok(applied.calibration.every(item=>item.provenance.split==="calibration"));
  assert.ok(applied.evaluation.every(item=>item.provenance.split==="test"));
});

test("rejects gold application when source text or original provenance changed",()=>{
  const examples=sampleExamples();
  const queue=buildNarrativeNeuralGoldReviewQueue(examples);
  const reviewed={...queue,items:queue.items.map(item=>adjudicateNarrativeNeuralGoldReviewItem(item,
    decision("reviewer-a-"+item.exampleId,item.weakLabel),
    decision("reviewer-b-"+item.exampleId,item.weakLabel)))};
  const tampered=examples.map(item=>item.id===reviewed.items[0].exampleId
    ? {...item,text:item.text+" texto alterado"}:item);
  assert.throws(()=>applyNarrativeNeuralGoldReviewsToExamples(tampered,reviewed),/texto original cambió/u);
});
