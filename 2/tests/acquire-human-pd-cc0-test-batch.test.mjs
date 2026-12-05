import assert from "node:assert/strict";
import test from "node:test";
import {
  loadApprovedBatchPlan,
  selectApprovedBatchSamples
} from "../scripts/acquire-human-pd-cc0-test-batch.mjs";

test("DATA-30 batch plan resolves the currently approved human-source acquisition adapters", async () => {
  const plan = await loadApprovedBatchPlan();
  assert.equal(plan.length, 7);
  assert.equal(new Set(plan.map(item => item.sampleId)).size, 7);
  assert.deepEqual(
    [...new Set(plan.map(item => item.baseLanguage))].sort(),
    ["en", "es", "fr", "it", "pt", "sv", "ta"]
  );
  assert.equal(plan.filter(item => item.adapter === "wikisource").length, 1);
  assert.equal(plan.filter(item => item.adapter === "github").length, 5);
  assert.equal(plan.filter(item => item.adapter === "litteraturbanken").length, 1);
});

test("DATA-30 batch selector accepts all approved sources or one exact allowlisted sample", async () => {
  const plan = await loadApprovedBatchPlan();
  assert.equal(selectApprovedBatchSamples(plan, "all").length, 7);
  assert.deepEqual(
    selectApprovedBatchSamples(plan, "ta-arignan-cc0").map(item => item.sampleId),
    ["ta-arignan-cc0"]
  );
  assert.deepEqual(
    selectApprovedBatchSamples(plan, "sv-jerusalem-i-lagerlof-1901-cc0").map(item => item.adapter),
    ["litteraturbanken"]
  );
  assert.throws(
    () => selectApprovedBatchSamples(plan, "arbitrary-url-or-source"),
    /no está en los catálogos verificados/u
  );
});
