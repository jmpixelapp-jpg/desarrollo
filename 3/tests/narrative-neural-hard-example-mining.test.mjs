import test from "node:test";
import assert from "node:assert/strict";
import { calculateNarrativeNeuralHardExampleWeights } from "../dist/narrative-neural-hard-example-mining.js";

test("upweights difficult examples only within the same task and label", () => {
  const weights = calculateNarrativeNeuralHardExampleWeights([
    {task:"memory",label:"signal-present",loss:0.1},
    {task:"memory",label:"signal-present",loss:0.4},
    {task:"memory",label:"signal-present",loss:1.6},
    {task:"causal",label:"signal-present",loss:0.2},
    {task:"causal",label:"signal-absent",loss:0.9}
  ]);
  assert.ok(weights[2] > weights[1]);
  assert.ok(weights[1] > weights[0]);
  assert.equal(weights[3],1);
  assert.equal(weights[4],1);
  assert.ok(weights.every(weight => weight >= 0.5 && weight <= 2));
});

test("is deterministic and keeps difficulty groups independent", () => {
  const rows = [
    {task:"character",label:"signal-present",loss:0.05},
    {task:"character",label:"signal-present",loss:0.5},
    {task:"character",label:"signal-present",loss:2.0},
    {task:"character",label:"signal-absent",loss:0.2},
    {task:"character",label:"signal-absent",loss:0.8}
  ];
  const first = calculateNarrativeNeuralHardExampleWeights(rows);
  const second = calculateNarrativeNeuralHardExampleWeights(rows);
  assert.deepEqual(first,second);
  assert.ok(first.every(weight => weight >= 0.5 && weight <= 2));
  const positiveMean = (first[0]+first[1]+first[2])/3;
  const negativeMean = (first[3]+first[4])/2;
  assert.ok(Math.abs(positiveMean-1)<0.15);
  assert.ok(Math.abs(negativeMean-1)<0.15);
});

test("rejects invalid losses and unsafe bounds", () => {
  assert.throws(() => calculateNarrativeNeuralHardExampleWeights([
    {task:"memory",label:"signal-present",loss:NaN}
  ]),/Pérdida/u);
  assert.throws(() => calculateNarrativeNeuralHardExampleWeights([
    {task:"memory",label:"signal-present",loss:-1}
  ]),/Pérdida/u);
  assert.throws(() => calculateNarrativeNeuralHardExampleWeights([
    {task:"memory",label:"signal-present",loss:0}
  ],{minWeight:0,maxWeight:2}),/Límites/u);
});
