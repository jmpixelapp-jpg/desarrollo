import test from "node:test";
import assert from "node:assert/strict";
import {
  NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA,
  selectNarrativeNeuralRecallAwareThreshold
} from "../dist/narrative-neural-sequence-engine.js";

test("F2 calibration lowers the threshold to retain minority positive examples",()=>{
  const rows=[
    {probability:0.21,positive:true},
    {probability:0.36,positive:true},
    {probability:0.20,positive:false},
    {probability:0.35,positive:false},
    {probability:0.40,positive:false}
  ];
  const threshold=selectNarrativeNeuralRecallAwareThreshold(rows);
  assert.equal(NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA,2);
  assert.ok(threshold<=0.21);
  assert.equal(rows.filter(row=>row.positive&&row.probability>=threshold).length,2);
});

test("importance weights restore the project-original class prior during threshold selection",()=>{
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
  assert.ok(adjusted>=unweighted);
  assert.ok(adjusted>=0.6);
});

test("rejects non-positive importance weights",()=>{
  assert.throws(()=>selectNarrativeNeuralRecallAwareThreshold([
    {probability:0.2,positive:true,weight:0}
  ]),/inválida/u);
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
