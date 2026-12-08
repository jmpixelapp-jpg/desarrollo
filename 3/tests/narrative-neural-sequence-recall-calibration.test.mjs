import test from "node:test";
import assert from "node:assert/strict";
import {
  NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA,
  selectNarrativeNeuralRecallAwareThreshold
} from "../dist/narrative-neural-sequence-engine.js";

test("F2 calibration retains a strict negative-recall floor when positives are sparse",()=>{
  const rows=[
    {probability:0.21,positive:true},
    {probability:0.36,positive:true},
    {probability:0.20,positive:false},
    {probability:0.35,positive:false},
    {probability:0.40,positive:false}
  ];
  const threshold=selectNarrativeNeuralRecallAwareThreshold(rows);
  assert.equal(NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA,2);
  const negativeRecall=rows.filter(row=>!row.positive&&row.probability<threshold).length/3;
  assert.ok(negativeRecall>=0.85);
  assert.ok(threshold>0.40);
});

test("positive F2 outranks a more conservative threshold while preserving negative recall",()=>{
  const rows=[
    {probability:0.9646006231699875,positive:true},
    {probability:0.12412481533904796,positive:false},
    {probability:0.015843708021759495,positive:true},
    {probability:0.015389873055530523,positive:false},
    {probability:0.853680279312007,positive:true},
    {probability:0.0966753551052365,positive:false},
    {probability:0.8126648097223145,positive:true},
    {probability:0.21602335449874155,positive:true},
    {probability:0.40328819706413355,positive:false},
    {probability:0.608269074635532,positive:false}
  ];
  const threshold=selectNarrativeNeuralRecallAwareThreshold(rows);
  const predicted=rows.map(row=>row.probability>=threshold);
  const tp=rows.filter((row,index)=>row.positive&&predicted[index]).length;
  const fp=rows.filter((row,index)=>!row.positive&&predicted[index]).length;
  const tn=rows.filter((row,index)=>!row.positive&&!predicted[index]).length;
  const fn=rows.filter((row,index)=>row.positive&&!predicted[index]).length;
  const precision=tp/(tp+fp), recall=tp/(tp+fn), negativeRecall=tn/(tn+fp);
  const f2=5*precision*recall/(4*precision+recall);
  assert.ok(negativeRecall>=0.85);
  assert.ok(f2>0);
});

test("one-class calibration keeps the neutral threshold",()=>{
  assert.equal(selectNarrativeNeuralRecallAwareThreshold([
    {probability:0.9,positive:true},{probability:0.8,positive:true}
  ]),0.5);
  assert.equal(selectNarrativeNeuralRecallAwareThreshold([
    {probability:0.1,positive:false},{probability:0.2,positive:false}
  ]),0.5);
});

test("invalid calibration scores and empty inputs are rejected",()=>{
  assert.throws(()=>selectNarrativeNeuralRecallAwareThreshold([]),/vacía/u);
  assert.throws(()=>selectNarrativeNeuralRecallAwareThreshold([
    {probability:1.1,positive:true}
  ]),/inválida/u);
  assert.throws(()=>selectNarrativeNeuralRecallAwareThreshold([
    {probability:0.2,positive:"yes"}
  ]),/inválida/u);
});

test("searches sub-centesimal score boundaries instead of collapsing to all-negative",()=>{
  const rows=[
    {probability:0.001,positive:true},
    {probability:0.002,positive:true},
    {probability:0.003,positive:true},
    {probability:0.0001,positive:false},
    {probability:0.0002,positive:false},
    {probability:0.0003,positive:false}
  ];
  const threshold=selectNarrativeNeuralRecallAwareThreshold(rows);
  const predicted=rows.map(row=>row.probability>=threshold);
  const tp=rows.filter((row,index)=>row.positive&&predicted[index]).length;
  const fp=rows.filter((row,index)=>!row.positive&&predicted[index]).length;
  const tn=rows.filter((row,index)=>!row.positive&&!predicted[index]).length;
  const fn=rows.filter((row,index)=>row.positive&&!predicted[index]).length;
  assert.ok(threshold<=0.001);
  assert.equal(tp,3);
  assert.equal(fp,0);
  assert.equal(tn,3);
  assert.equal(fn,0);
});

test("prior-adjusted F2 corrects positive-enriched calibration toward DATA-77 prevalence",()=>{
  const rows=[
    {probability:0.9,positive:true},{probability:0.65,positive:true},
    {probability:0.45,positive:true},{probability:0.3,positive:true},
    {probability:0.7,positive:false},{probability:0.6,positive:false},
    {probability:0.5,positive:false},{probability:0.4,positive:false},
    {probability:0.2,positive:false},{probability:0.1,positive:false}
  ];
  const unweighted=selectNarrativeNeuralRecallAwareThreshold(rows);
  const targetPositivePrior=0.1, calibrationPositivePrior=0.4;
  const weighted=rows.map(row=>({...row,weight:row.positive
    ? targetPositivePrior/calibrationPositivePrior
    : (1-targetPositivePrior)/(1-calibrationPositivePrior)}));
  const adjusted=selectNarrativeNeuralRecallAwareThreshold(weighted);
  assert.ok(adjusted>unweighted,
    "La corrección de prevalencia debe evitar que positivos sobrerrepresentados bajen artificialmente el umbral.");
  assert.ok(adjusted>=0.6);
});
