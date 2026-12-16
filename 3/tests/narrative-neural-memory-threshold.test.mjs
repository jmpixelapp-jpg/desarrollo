import test from "node:test";
import assert from "node:assert/strict";
import { selectNarrativeNeuralMemoryThreshold } from "../dist/narrative-neural-stateful-sequence-engine.js";

test("memory threshold is invariant to answerable/no-answer prevalence",()=>{
  const rows=[
    {probability:0.95,answer:true},
    {probability:0.85,answer:true},
    {probability:0.75,answer:true},
    {probability:0.65,answer:true},
    {probability:0.55,answer:false},
    {probability:0.45,answer:false},
    {probability:0.35,answer:false},
    {probability:0.25,answer:false}
  ];
  const repeatedPositive=[...rows,...rows.filter(row=>row.answer),...rows.filter(row=>row.answer)];
  assert.notEqual(rows.filter(row=>row.answer).length/rows.length,
    repeatedPositive.filter(row=>row.answer).length/repeatedPositive.length);
  assert.equal(selectNarrativeNeuralMemoryThreshold(rows),
    selectNarrativeNeuralMemoryThreshold(repeatedPositive));
});

test("memory threshold rejects invalid probabilities and falls back for a one-class calibration set",()=>{
  assert.equal(selectNarrativeNeuralMemoryThreshold([]),0.5);
  assert.equal(selectNarrativeNeuralMemoryThreshold([{probability:0.9,answer:true}]),0.5);
  assert.throws(()=>selectNarrativeNeuralMemoryThreshold([{probability:1.1,answer:true}]),
    /probabilidades de calibración/u);
  assert.throws(()=>selectNarrativeNeuralMemoryThreshold([
    {probability:1.1,answer:true},{probability:0.1,answer:false}
  ]),/probabilidades de calibración/u);
});

test("memory threshold prioritizes balanced accuracy and breaks ties toward answerable recall",()=>{
  const rows=[
    {probability:0.9,answer:true},
    {probability:0.8,answer:true},
    {probability:0.7,answer:false},
    {probability:0.6,answer:false}
  ];
  const threshold=selectNarrativeNeuralMemoryThreshold(rows);
  assert.ok(threshold>=0.7&&threshold<=0.8);
});


test("memory threshold resolves equal balanced-accuracy ties toward positive recall",()=>{
  const rows=[
    {probability:0.1,answer:true},
    {probability:0.1,answer:false}
  ];
  // Threshold 0.1 predicts both positive (recall 1/0); threshold 0.5
  // predicts both negative (recall 0/1). Balanced accuracy ties at 0.5.
  assert.equal(selectNarrativeNeuralMemoryThreshold(rows),0.1);
});

test("memory threshold selection is deterministic and does not mutate calibration rows",()=>{
  const rows=[
    {probability:0.91,answer:true},
    {probability:0.72,answer:true},
    {probability:0.71,answer:false},
    {probability:0.22,answer:false}
  ];
  const before=structuredClone(rows);
  const first=selectNarrativeNeuralMemoryThreshold(rows);
  const second=selectNarrativeNeuralMemoryThreshold(rows);
  assert.equal(first,second);
  assert.deepEqual(rows,before);
});

test("memory threshold rejects malformed rows instead of silently defaulting",()=>{
  assert.throws(()=>selectNarrativeNeuralMemoryThreshold([null]),
    /probabilidades de calibración/u);
  assert.throws(()=>selectNarrativeNeuralMemoryThreshold([
    {probability:0.8,answer:"yes"}
  ]),/probabilidades de calibración/u);
});
