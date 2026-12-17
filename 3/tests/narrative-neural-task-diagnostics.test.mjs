import test from "node:test";
import assert from "node:assert/strict";
import { diagnoseNarrativeNeuralTask } from "../dist/index.js";

const metrics = overrides => ({
  examples: 2000, positiveSupport: 500, positiveTruePositive: 300, positivePredicted: 600,
  negativeSupport: 1500, negativeTruePositive: 1050, positivePrevalence: 0.25,
  positivePrecision: 0.5, positiveRecall: 0.6, positiveF1: 0.5454545454545454,
  precisionLift: 0.25, balancedAccuracy: 0.65, ...overrides
});

test("requires conservative 95% lower bounds before detecting weak-label signal",()=>{
  const result=diagnoseNarrativeNeuralTask(metrics());
  assert.equal(result.status,"weak-label-signal-above-chance");
  assert.equal(result.positiveSignalDetected,true);
  assert.equal(result.balancedAccuracyAboveChance,true);
  assert.ok(result.positivePrecisionLower95>0.25);
  assert.ok(result.balancedAccuracyLower95>0.5);
  assert.equal(result.confidenceLevel,0.95);
  assert.equal(result.labelQuality,"weak-label");
  assert.equal(result.humanGoldValidated,false);
  assert.equal(result.productionEligible,false);
});

test("does not mistake a tiny point-estimate lift for statistically supported signal",()=>{
  const precision=250/980,recall=0.5;
  const result=diagnoseNarrativeNeuralTask(metrics({
    positiveTruePositive:250,positivePredicted:980,negativeTruePositive:780,
    positivePrecision:precision,positiveRecall:recall,
    positiveF1:2*precision*recall/(precision+recall),
    precisionLift:precision-0.25,balancedAccuracy:0.51
  }));
  assert.equal(result.status,"no-reliable-positive-signal");
  assert.equal(result.positiveSignalDetected,false);
});

test("distinguishes precision lift from above-chance balanced accuracy",()=>{
  const result=diagnoseNarrativeNeuralTask(metrics({
    positiveTruePositive:200,positivePredicted:500,negativeTruePositive:930,
    positivePrecision:0.4,positiveRecall:0.4,positiveF1:0.4,
    precisionLift:0.15,balancedAccuracy:0.51
  }));
  assert.equal(result.status,"weak-label-positive-lift-only");
  assert.equal(result.positiveSignalDetected,true);
  assert.equal(result.balancedAccuracyAboveChance,false);
});

test("flags absent positive discrimination even when overall accuracy could be high",()=>{
  const result=diagnoseNarrativeNeuralTask(metrics({
    positiveTruePositive:0,positivePredicted:0,negativeTruePositive:1500,
    positivePrecision:0,positiveRecall:0,positiveF1:0,precisionLift:-0.25,
    balancedAccuracy:0.5
  }));
  assert.equal(result.status,"no-reliable-positive-signal");
  assert.equal(result.positiveSignalDetected,false);
});

test("rejects impossible or non-finite metric inputs",()=>{
  assert.throws(()=>diagnoseNarrativeNeuralTask(metrics({positiveSupport:2001})),/métricas de diagnóstico/u);
  assert.throws(()=>diagnoseNarrativeNeuralTask(metrics({balancedAccuracy:Number.NaN})),/métricas de diagnóstico/u);
});

test("rejects internally inconsistent prevalence, F1 and precision lift",()=>{
  assert.throws(()=>diagnoseNarrativeNeuralTask(metrics({positivePrevalence:0.2})),/internamente inconsistentes/u);
  assert.throws(()=>diagnoseNarrativeNeuralTask(metrics({positiveF1:0.9})),/internamente inconsistentes/u);
  assert.throws(()=>diagnoseNarrativeNeuralTask(metrics({precisionLift:0.1})),/internamente inconsistentes/u);
});


test("rejects inconsistent exact confusion counts instead of estimating fractional Wilson samples",()=>{
  assert.throws(()=>diagnoseNarrativeNeuralTask(metrics({positiveTruePositive:501})),/métricas de diagnóstico/u);
  assert.throws(()=>diagnoseNarrativeNeuralTask(metrics({positivePredicted:250})),/métricas de diagnóstico/u);
  assert.throws(()=>diagnoseNarrativeNeuralTask(metrics({negativeSupport:1499})),/métricas de diagnóstico/u);
});
