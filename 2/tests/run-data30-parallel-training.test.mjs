import test from "node:test";
import assert from "node:assert/strict";
import { createParallelTaskPlan } from "../scripts/run-data30-parallel-training.mjs";

test("parallel plan keeps the neural and CC0 source pipelines independent", () => {
  const plan = createParallelTaskPlan("2026-12-10");
  assert.deepEqual(plan.map(task => task.id), ["massive-neural", "tatoeba-cc0", "wikisource-neural-subword"]);
  assert.deepEqual(plan[0].steps[1], ["scripts/train-massive-intent-neural-head.mjs", "--locale-weighting=hierarchical-shrinkage", "--locale-variant-exponent=0.25"]);
  assert.equal(plan[1].steps[0].at(-1), "2026-12-10");
  assert.deepEqual(plan[2].steps[0], ["scripts/run-wikisource-pinned-public-seed.mjs", "--report", ".private-training-corpus/wikisource-report.json"]);
  assert.deepEqual(plan[2].steps[1], ["scripts/train-wikisource-neural-subword-seed.mjs"]);
});

test("parallel plan rejects unsafe dataset version labels", () => {
  assert.throws(() => createParallelTaskPlan("../latest"), /YYYY-MM-DD/);
  assert.throws(() => createParallelTaskPlan("2026-99-99"), /YYYY-MM-DD/);
});
