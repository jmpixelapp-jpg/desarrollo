import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateNarrativeNeuralWeakLabelQualityGate,
  NARRATIVE_NEURAL_QUALITY_GATE_TASKS
} from "../dist/narrative-neural-training-quality-gate.js";

function metrics({positiveTruePositive=3,accuracy=0.8,positiveSupport=10,negativeSupport=10}={}) {
  return {
    examples:positiveSupport+negativeSupport,
    accuracy,
    byLabel:{
      "signal-present":{support:positiveSupport,truePositive:positiveTruePositive},
      "signal-absent":{support:negativeSupport,truePositive:negativeSupport-2}
    }
  };
}
function allTasks(value) {
  return Object.fromEntries(NARRATIVE_NEURAL_QUALITY_GATE_TASKS.map(task=>[task,value]));
}

test("accepts only when all eight heads beat majority baseline and recover positives",()=>{
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(allTasks(metrics()));
  assert.equal(result.passed,true);
  assert.equal(result.tasksEvaluated,8);
  assert.deepEqual(result.failures,[]);
});

test("rejects a head with zero positive recall even when overall accuracy is high",()=>{
  const rows=allTasks(metrics({positiveTruePositive:0,accuracy:0.9}));
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(rows);
  assert.equal(result.passed,false);
  assert.ok(result.failures.some(message=>message.startsWith("memory: recall positivo cero")));
});

test("rejects majority-only accuracy and missing task coverage",()=>{
  const rows=allTasks(metrics({accuracy:0.5}));
  delete rows.coherence;
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(rows);
  assert.equal(result.passed,false);
  assert.ok(result.failures.some(message=>message.startsWith("character: no supera el baseline")));
  assert.ok(result.failures.some(message=>message.startsWith("coherence: faltan métricas")));
});
