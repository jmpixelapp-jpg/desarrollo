import test from "node:test";
import assert from "node:assert/strict";
import {
  NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA,
  selectNarrativeNeuralRecallAwareThreshold
} from "../dist/narrative-neural-sequence-engine.js";

test("recall-aware calibration recovers minority positives at a lower threshold",()=>{
  const threshold=selectNarrativeNeuralRecallAwareThreshold([
    {probability:0.21,positive:true},
    {probability:0.36,positive:true},
    {probability:0.20,positive:false},
    {probability:0.35,positive:false},
    {probability:0.40,positive:false}
  ]);
  assert.equal(NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA,2);
  assert.ok(threshold<=0.21, "the selected threshold should retain both positive calibration examples");
  const recall=[0.21,0.36].filter(probability=>probability>=threshold).length/2;
  assert.equal(recall,1);
});

test("recall-aware calibration remains defined for one-class calibration data",()=>{
  assert.equal(selectNarrativeNeuralRecallAwareThreshold([
    {probability:0.9,positive:true},{probability:0.8,positive:true}
  ]),0.5);
  assert.equal(selectNarrativeNeuralRecallAwareThreshold([
    {probability:0.1,positive:false},{probability:0.2,positive:false}
  ]),0.5);
});

test("recall-aware calibration rejects invalid probabilities and empty input",()=>{
  assert.throws(()=>selectNarrativeNeuralRecallAwareThreshold([]),/vacía/u);
  assert.throws(()=>selectNarrativeNeuralRecallAwareThreshold([
    {probability:1.1,positive:true}
  ]),/inválida/u);
});
