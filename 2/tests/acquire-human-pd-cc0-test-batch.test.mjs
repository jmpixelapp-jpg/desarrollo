import assert from "node:assert/strict";
import test from "node:test";
import {
  loadApprovedBatchPlan,
  selectApprovedBatchSamples
} from "../scripts/acquire-human-pd-cc0-test-batch.mjs";

const EXPECTED_BASE_LANGUAGES = Object.freeze([
  "ar","bn","cs","de","el","en","es","fa","fr","he","hi","it","ja","ko",
  "nl","no","pl","pt","ru","sv","ta","th","tr","uk","ur","vi","zh"
]);

test("DATA-30 batch plan includes 27 currently approved human-source samples across 27 base languages", async () => {
  const plan = await loadApprovedBatchPlan();
  assert.equal(plan.length, 27);
  assert.equal(new Set(plan.map(item => item.sampleId)).size, 27);
  assert.deepEqual(
    [...new Set(plan.map(item => item.baseLanguage))].sort(),
    EXPECTED_BASE_LANGUAGES
  );
  assert.equal(plan.filter(item => item.adapter === "wikisource").length, 1);
  assert.equal(plan.filter(item => item.adapter === "github").length, 25);
  assert.equal(plan.filter(item => item.adapter === "litteraturbanken").length, 1);
});

test("DATA-30 batch selector supports every configured sample and one exact allowlisted identifier", async () => {
  const plan = await loadApprovedBatchPlan();
  assert.equal(selectApprovedBatchSamples(plan, "all").length, 27);
  assert.deepEqual(
    selectApprovedBatchSamples(plan, "ta-arignan-cc0").map(item => item.sampleId),
    ["ta-arignan-cc0"]
  );
  assert.deepEqual(
    selectApprovedBatchSamples(plan, "sv-jerusalem-i-lagerlof-1901-cc0").map(item => item.adapter),
    ["litteraturbanken"]
  );
  assert.deepEqual(
    selectApprovedBatchSamples(plan, "ar-hayy-ibn-yaqzan-1175-pd-cc0").map(item => item.baseLanguage),
    ["ar"]
  );
  assert.throws(
    () => selectApprovedBatchSamples(plan, "arbitrary-url-or-source"),
    /no está en los catálogos verificados/u
  );
});
