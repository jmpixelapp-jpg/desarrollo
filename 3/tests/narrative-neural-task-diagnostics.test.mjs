import test from "node:test";
import assert from "node:assert/strict";
import { diagnoseNarrativeNeuralTask, summarizeNarrativeNeuralWorkSupport } from "../dist/index.js";

const metrics = overrides => ({
  examples: 1000, positiveSupport: 200, positivePrevalence: 0.2,
  positivePrecision: 0.3, positiveRecall: 0.4, positiveF1: 0.342857,
  precisionLift: 0.1, balancedAccuracy: 0.6, ...overrides
});

test("counts independent source works without inflating support from duplicate windows",()=>{
  const rows=[
    {task:"causal",label:"signal-present",provenance:{sourceId:"source-a",workId:"work-a",release:"1"}},
    {task:"causal",label:"signal-present",provenance:{sourceId:"source-a",workId:"work-a",release:"1"}},
    {task:"causal",label:"signal-absent",provenance:{sourceId:"source-a",workId:"work-a",release:"1"}},
    {task:"causal",label:"signal-absent",provenance:{sourceId:"source-a",workId:"work-b",release:"1"}},
    {task:"temporal",label:"signal-present",provenance:{sourceId:"source-a",workId:"work-c",release:"1"}}
  ];
  const result=summarizeNarrativeNeuralWorkSupport(rows);
  assert.deepEqual(result,{
    causal:{totalWorks:2,positiveWorks:1,negativeWorks:2},
    temporal:{totalWorks:1,positiveWorks:1,negativeWorks:0}
  });
  assert.equal(Object.isFrozen(result),true);
  assert.equal(Object.isFrozen(result.causal),true);
});
test("counts same workId from distinct source catalogs as separate independent works",()=>{
  const rows=[
    {task:"causal",label:"signal-present",provenance:{sourceId:"source-a",workId:"shared",release:"1"}},
    {task:"causal",label:"signal-present",provenance:{sourceId:"source-b",workId:"shared",release:"1"}},
    {task:"causal",label:"signal-absent",provenance:{sourceId:"source-a",workId:"negative-a",release:"1"}},
    {task:"causal",label:"signal-absent",provenance:{sourceId:"source-a",workId:"negative-b",release:"1"}}
  ];
  assert.deepEqual(summarizeNarrativeNeuralWorkSupport(rows).causal,
    {totalWorks:4,positiveWorks:2,negativeWorks:2});
});

test("requires complete source-scoped provenance for independent-work counts",()=>{
  assert.throws(()=>summarizeNarrativeNeuralWorkSupport([
    {task:"causal",label:"signal-present",provenance:{workId:"missing-source-release"}}
  ]),/sourceId\/workId\/release/u);
});

test("identifies weak-label positive signal above chance without claiming gold readiness",()=>{
  const result=diagnoseNarrativeNeuralTask(metrics());
  assert.equal(result.status,"weak-label-signal-above-chance");
  assert.equal(result.positiveSignalDetected,true);
  assert.equal(result.balancedAccuracyAboveChance,true);
  assert.equal(result.labelQuality,"weak-label");
  assert.equal(result.humanGoldValidated,false);
  assert.equal(result.productionEligible,false);
});

test("distinguishes precision lift from above-chance balanced accuracy",()=>{
  const result=diagnoseNarrativeNeuralTask(metrics({balancedAccuracy:0.5}));
  assert.equal(result.status,"weak-label-positive-lift-only");
  assert.equal(result.positiveSignalDetected,true);
  assert.equal(result.balancedAccuracyAboveChance,false);
});

test("flags absent positive discrimination even when overall accuracy could be high",()=>{
  const result=diagnoseNarrativeNeuralTask(metrics({
    positivePrecision:0.1,positiveRecall:0,positiveF1:0,precisionLift:-0.1,
    balancedAccuracy:0.5
  }));
  assert.equal(result.status,"no-reliable-positive-signal");
  assert.equal(result.positiveSignalDetected,false);
});

test("rejects impossible or non-finite metric inputs",()=>{
  assert.throws(()=>diagnoseNarrativeNeuralTask(metrics({positiveSupport:1001})),/métricas de diagnóstico/u);
  assert.throws(()=>diagnoseNarrativeNeuralTask(metrics({balancedAccuracy:Number.NaN})),/métricas de diagnóstico/u);
});

test("rejects a precision lift inconsistent with precision and prevalence",()=>{
  assert.throws(()=>diagnoseNarrativeNeuralTask(metrics({precisionLift:0.25})),/métricas de diagnóstico/u);
});

test("does not call a small-sample point estimate above chance statistically reliable",()=>{
  const result=diagnoseNarrativeNeuralTask(metrics({
    examples:100,positiveSupport:20,positivePrevalence:0.2,
    positivePrecision:0.3,positiveRecall:0.4,positiveF1:0.342857,
    precisionLift:0.1,balancedAccuracy:0.6
  }));
  assert.equal(result.positiveSignalDetected,true);
  assert.equal(result.balancedAccuracyAboveChance,false);
  assert.equal(result.status,"weak-label-positive-lift-only");
  assert.ok(result.balancedAccuracyLower95Approx<0.5);
});
test("rejects an impossible balanced-accuracy and class-recall combination",()=>{
  assert.throws(()=>diagnoseNarrativeNeuralTask(metrics({positiveRecall:0.9,balancedAccuracy:0.2})),
    /exactitud balanceada/u);
});

test("rejects prevalence and positive F1 inconsistent with support and class metrics",()=>{
  assert.throws(()=>diagnoseNarrativeNeuralTask(metrics({positivePrevalence:0.3,precisionLift:0})),
    /prevalencia o F1 positivo/u);
  assert.throws(()=>diagnoseNarrativeNeuralTask(metrics({positiveF1:0.9})),
    /prevalencia o F1 positivo/u);
});
