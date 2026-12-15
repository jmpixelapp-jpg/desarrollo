import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateNarrativeNeuralWeakLabelQualityGate,
  NARRATIVE_NEURAL_QUALITY_GATE_TASKS
} from "../dist/narrative-neural-training-quality-gate.js";

function metrics({
  positiveTruePositive=8,
  negativeTruePositive=8,
  positiveSupport=10,
  negativeSupport=10,
  accuracy
}={}) {
  const examples=positiveSupport+negativeSupport;
  return {
    examples,
    accuracy:accuracy??(positiveTruePositive+negativeTruePositive)/examples,
    byLabel:{
      "signal-present":{support:positiveSupport,truePositive:positiveTruePositive},
      "signal-absent":{support:negativeSupport,truePositive:negativeTruePositive}
    }
  };
}
function allTasks(value) {
  return Object.fromEntries(NARRATIVE_NEURAL_QUALITY_GATE_TASKS.map(task=>[task,value]));
}

test("accepts all eight heads when positive recovery and balanced accuracy beat chance",()=>{
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(allTasks(metrics()));
  assert.equal(result.passed,true);
  assert.equal(result.tasksEvaluated,8);
  assert.deepEqual(result.failures,[]);
});

test("rejects high raw accuracy when a head predicts only the majority class",()=>{
  const rows=allTasks(metrics({
    positiveTruePositive:0,
    negativeTruePositive:90,
    positiveSupport:10,
    negativeSupport:90
  }));
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(rows);
  assert.equal(result.passed,false);
  assert.ok(result.failures.some(message=>message.startsWith("memory: recall positivo cero")));
  assert.ok(result.failures.some(message=>message.includes("balanced accuracy 0.5000")));
});

test("accepts a useful minority-class detector even when raw accuracy is below majority accuracy",()=>{
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(allTasks(metrics({
    positiveTruePositive:6,
    negativeTruePositive:70,
    positiveSupport:10,
    negativeSupport:90
  })));
  assert.equal(result.passed,true);
});

test("rejects chance-level balanced accuracy and incomplete task coverage",()=>{
  const rows=allTasks(metrics({positiveTruePositive:0,negativeTruePositive:10}));
  delete rows.coherence;
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(rows);
  assert.equal(result.passed,false);
  assert.ok(result.failures.some(message=>message.includes("balanced accuracy")));
  assert.ok(result.failures.some(message=>message.startsWith("coherence: faltan métricas")));
});

test("rejects inconsistent per-class counts instead of trusting aggregate accuracy",()=>{
  const rows=allTasks(metrics({accuracy:0.99}));
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(rows);
  assert.equal(result.passed,false);
  assert.ok(result.failures.some(message=>message.startsWith("character: exactitud agregada inconsistente")));
});
