import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const workflowPath = resolve(dirname(fileURLToPath(import.meta.url)),
  "../../.github/workflows/comprension30-neural-training.yml");
const workflow = await readFile(workflowPath, "utf8");
const trainerPath = resolve(dirname(fileURLToPath(import.meta.url)), "../scripts/train-narrative-neural-multitask.mjs");
const trainer = await readFile(trainerPath, "utf8");

test("public repositories may train ephemerally without exposing checkpoint secrets", () => {
  const privacyStart = workflow.indexOf("name: Determine repository privacy");
  const privacyEnd = workflow.indexOf("name: Configure encrypted checkpoint persistence", privacyStart);
  assert.ok(privacyStart >= 0 && privacyEnd > privacyStart);
  const privacyStep = workflow.slice(privacyStart, privacyEnd);
  assert.ok(privacyStep.includes('echo "private=false"'));
  assert.equal(privacyStep.includes("COMPRENSION30_CHECKPOINT_KEY"), false,
    "A public-repository job must not receive the checkpoint secret.");
  assert.ok(workflow.includes("if: ${{ steps.repository-privacy.outputs.private == 'true' }}"));
  assert.ok(workflow.includes('if [ -z "${COMPRENSION30_CHECKPOINT_KEY:-}" ]; then'));
  assert.ok(workflow.includes('echo "mode=ephemeral-no-checkpoint-key"'));
  const gatedKey = "COMPRENSION30_CHECKPOINT_KEY: ${{ steps.restore-checkpoint.outputs.enabled == 'true' && secrets.COMPRENSION30_CHECKPOINT_KEY || '' }}";
  assert.equal(workflow.split(gatedKey).length - 1, 2,
    "The trainer and report verifier receive the key only after private persistence is enabled.");
});

test("encrypted checkpoint restore and upload require the private persistence gate", () => {
  assert.ok(workflow.includes("id: restore-checkpoint"));
  assert.ok(workflow.includes("if: ${{ steps.repository-privacy.outputs.private == 'true' }}"));
  assert.ok(workflow.includes("- name: Publish encrypted neural checkpoint\n        if: ${{ steps.restore-checkpoint.outputs.enabled == 'true' }}"));
  assert.ok(workflow.includes("name: comprension30-neural-checkpoint-encrypted"));
  assert.ok(workflow.includes('rm -rf -- "$RUNNER_TEMP/comprension30-private"'));
  assert.ok(workflow.includes("if: ${{ always() }}"));
});

test("public workflow publishes only aggregate reports, never model or memory weight files", () => {
  const reportUpload = workflow.slice(workflow.indexOf("name: Publish aggregate report only"));
  assert.ok(reportUpload.includes("path: ${{ runner.temp }}/comprension30-private/comprension30-neural-training-report.json"));
  assert.equal(reportUpload.includes("comprension30-neural-model.json"), false);
  assert.equal(reportUpload.includes("comprension30-neural-memory-encoder.json"), false);
  assert.equal(reportUpload.includes("comprension30-neural-memory-retriever.json"), false);
});

test("the workflow provenance gate validates the trainer's stateful truncated-BPTT optimizer", () => {
  assert.ok(workflow.includes('report.optimizer.algorithm !== "ordered-window-sgd-global-l2-gradient-clipping-truncated-bptt-v1"'));
  assert.ok(workflow.includes('report.recurrentStatePolicy !== "stateful-tbptt-between-spans"'));
  assert.ok(workflow.includes("report.statefulBpttWindowSpans !== 4"));
  assert.ok(workflow.includes("report.statefulBpttWindows !== report.optimizer.trainingSteps"));
  assert.equal(workflow.includes('report.optimizer.algorithm !== "online-sgd-global-l2-gradient-clipping-v1"'), false,
    "The report validator must not reject the stateful TBPTT optimizer that the trainer actually runs.");
});

test("the aggregate report preserves the memory-selection evidence required by provenance validation", () => {
  for (const field of [
    "baselineQueryAnswerabilitySource",
    "previousQueryAnswerabilityPreserved",
    "candidateBalancedAccuracyImprovement",
    "candidateRankingNonRegression",
    "selectionDecisionReason"
  ]) {
    assert.ok(trainer.includes(field + ":memoryTraining.report." + field),
      "The trainer report projection must retain " + field + ".");
  }
});
