import test from "node:test";
import assert from "node:assert/strict";
import { buildMassiveTrainingPlan } from "../scripts/run-data30-massive-neural-training.mjs";

test("MASSIVE plan connects the licensed acquisition output to the neural head", () => {
  const plan = buildMassiveTrainingPlan({ runId: "ci-massive", privateRoot: "/tmp/data30-private" });
  assert.match(plan.acquisition, /acquire-massive-1\.1-auxiliary\.mjs$/u);
  assert.match(plan.training, /train-massive-intent-neural-head\.mjs$/u);
  assert.equal(plan.inputPath, "/tmp/data30-private/massive-1.1/ci-massive/prepared-intent-slot-training.jsonl");
  assert.match(plan.acquisitionReportPath, /massive-1\.1-acquisition-report\.json$/u);
  assert.match(plan.trainingReportPath, /massive-1\.1-intent-neural-training-report\.json$/u);
  assert.match(plan.modelPath, /massive-1\.1-intent-neural-model\.json$/u);
});

test("MASSIVE plan rejects unsafe run IDs and missing private roots", () => {
  assert.throws(() => buildMassiveTrainingPlan({ runId: "../escape", privateRoot: "/tmp/private" }), /runId inválido/u);
  assert.throws(() => buildMassiveTrainingPlan({ runId: "safe", privateRoot: "" }), /privateRoot obligatorio/u);
});
