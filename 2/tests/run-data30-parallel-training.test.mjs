import test from "node:test";
import assert from "node:assert/strict";
import { createParallelTaskPlan } from "../scripts/run-data30-parallel-training.mjs";

test("parallel plan keeps the neural and CC0 source pipelines independent", () => {
  const plan = createParallelTaskPlan("2026-12-10");
  assert.deepEqual(plan.map(task => task.id), ["massive-neural", "tatoeba-cc0"]);
  assert.deepEqual(plan[0].steps[1], ["scripts/train-massive-intent-neural-head.mjs", "--locale-weighting=hierarchical"]);
  assert.equal(plan[1].steps[0].includes("2026-12-10"), true);
});

test("parallel plan rejects unsafe dataset version labels", () => {
  assert.throws(() => createParallelTaskPlan("../latest"), /YYYY-MM-DD/);
  assert.throws(() => createParallelTaskPlan("2026-99-99"), /YYYY-MM-DD/);
});
