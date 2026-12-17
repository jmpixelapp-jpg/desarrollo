import test from "node:test";
import assert from "node:assert/strict";
import {
  NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA,
  selectNarrativeNeuralRecallAwareThreshold
} from "../dist/narrative-neural-sequence-engine.js";

test("small calibration samples keep the neutral threshold without confidence-backed precision lift",()=>{
  const rows=[
    {probability:0.21,positive:true},
    {probability:0.36,positive:true},
    {probability:0.20,positive:false},
    {probability:0.35,positive:false},
    {probability:0.40,positive:false}
  ];
  const threshold=selectNarrativeNeuralRecallAwareThreshold(rows);
  assert.equal(NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA,2);
  assert.equal(threshold,0.5);
});

test("one-class calibration keeps the neutral threshold",()=>{
  assert.equal(selectNarrativeNeuralRecallAwareThreshold([
    {probability:0.9,positive:true},{probability:0.8,positive:true}
  ]),0.5);
  assert.equal(selectNarrativeNeuralRecallAwareThreshold([
    {probability:0.1,positive:false},{probability:0.2,positive:false}
  ]),0.5);
});

test("does not treat all-positive prevalence matching as positive discrimination",()=>{
  const rows=[
    {probability:0.1,positive:true},
    {probability:0.2,positive:true},
    {probability:0.8,positive:false},
    {probability:0.9,positive:false}
  ];
  assert.equal(selectNarrativeNeuralRecallAwareThreshold(rows),0.5);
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
test("searches observed low-probability boundaries when rare positives are genuinely separable",()=>{
  const rows=[
    {probability:0.001,positive:true},
    {probability:0.002,positive:true},
    ...Array.from({length:8},(_,index)=>({probability:0.0001+index*0.0001,positive:false}))
  ];
  const threshold=selectNarrativeNeuralRecallAwareThreshold(rows);
  assert.ok(threshold>0.0008&&threshold<=0.001);
  assert.equal(rows.filter(row=>row.positive&&row.probability>=threshold).length,2);
  assert.equal(rows.filter(row=>!row.positive&&row.probability>=threshold).length,0);
});


test("prior-adjusted calibration does not promote a weak precision lift without confidence support",()=>{
  const rows=[
    {probability:0.9,positive:true},{probability:0.65,positive:true},
    {probability:0.45,positive:true},{probability:0.3,positive:true},
    {probability:0.7,positive:false},{probability:0.6,positive:false},
    {probability:0.5,positive:false},{probability:0.4,positive:false},
    {probability:0.2,positive:false},{probability:0.1,positive:false}
  ];
  const targetPositivePrior=0.1, calibrationPositivePrior=0.4;
  const weighted=rows.map(row=>({...row,weight:row.positive
    ? targetPositivePrior/calibrationPositivePrior
    : (1-targetPositivePrior)/(1-calibrationPositivePrior)}));
  const adjusted=selectNarrativeNeuralRecallAwareThreshold(weighted);
  assert.equal(adjusted,0.9,
    "Only the highly precise boundary has enough effective support to clear the confidence guard.");
});

test("confidence guard accepts a clearly separated positive class with sufficient support",()=>{
  const rows=[
    ...Array.from({length:20},()=>({probability:0.9,positive:true})),
    ...Array.from({length:80},()=>({probability:0.1,positive:false}))
  ];
  const threshold=selectNarrativeNeuralRecallAwareThreshold(rows);
  assert.equal(threshold,0.5);
  assert.equal(rows.filter(row=>row.positive&&row.probability>=threshold).length,20);
  assert.equal(rows.filter(row=>!row.positive&&row.probability>=threshold).length,0);
});

test("rejects invalid importance weights during threshold calibration",()=>{
  assert.throws(()=>selectNarrativeNeuralRecallAwareThreshold([
    {probability:0.2,positive:true,weight:0},
    {probability:0.8,positive:false}
  ]),/inválida/u);
});
