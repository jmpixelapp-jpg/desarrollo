import test from "node:test";
import assert from "node:assert/strict";
import { selectNarrativeNeuralRecallAwareThreshold } from "../dist/narrative-neural-sequence-engine.js";

test("sparse positive calibration abstains instead of overfitting a tiny minority",()=>{
  const rows=[
    {probability:0.21,positive:true},
    {probability:0.36,positive:true},
    {probability:0.20,positive:false},
    {probability:0.35,positive:false},
    {probability:0.40,positive:false}
  ];
  assert.equal(selectNarrativeNeuralRecallAwareThreshold(rows),1);
});

test("one-class calibration abstains instead of inventing a neutral decision boundary",()=>{
  assert.equal(selectNarrativeNeuralRecallAwareThreshold([
    {probability:0.9,positive:true},{probability:0.8,positive:true}
  ]),1);
  assert.equal(selectNarrativeNeuralRecallAwareThreshold([
    {probability:0.1,positive:false},{probability:0.2,positive:false}
  ]),1);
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
