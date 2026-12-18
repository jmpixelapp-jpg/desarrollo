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

test("public repositories are blocked before training because private encrypted persistence is mandatory", () => {
  const privacyStart = workflow.indexOf("name: Determine repository privacy");
  const privacyEnd = workflow.indexOf("name: Configure encrypted checkpoint persistence", privacyStart);
  assert.ok(privacyStart >= 0 && privacyEnd > privacyStart);
  const privacyStep = workflow.slice(privacyStart, privacyEnd);
  assert.ok(privacyStep.includes('echo "private=false"'));
  assert.equal(privacyStep.includes("COMPRENSION30_CHECKPOINT_KEY"), false,
    "A public-repository job must never receive the checkpoint secret.");
  assert.ok(privacyStep.includes("exit 1"),
    "A public repository must stop before the training step.");
  assert.equal(privacyStep.includes("ephemeral training"), false);
  assert.ok(workflow.includes("if: ${{ steps.repository-privacy.outputs.private == 'true' }}"));
  const keyStep = workflow.slice(privacyEnd, workflow.indexOf("name: Train, calibrate", privacyEnd));
  assert.ok(keyStep.includes('if [ -z "${COMPRENSION30_CHECKPOINT_KEY:-}" ]; then'));
  assert.ok(keyStep.includes("mode=blocked-no-checkpoint-key"));
  assert.ok(keyStep.includes("exit 1"),
    "A missing encryption key must stop training rather than silently run ephemerally.");
  const gatedKey = "COMPRENSION30_CHECKPOINT_KEY: ${{ steps.restore-checkpoint.outputs.enabled == 'true' && secrets.COMPRENSION30_CHECKPOINT_KEY || '' }}";
  assert.equal(workflow.split(gatedKey).length - 1, 2,
    "The trainer and report verifier receive the key only after private persistence is enabled.");
});

test("the standalone trainer rejects missing encryption and private artifact directories before reading DATA-77", () => {
  const keyGuard = trainer.indexOf("La persistencia cifrada es obligatoria");
  const privateDirectoryGuard = trainer.indexOf("Se requieren directorios privados");
  const corpusRead = trainer.indexOf("const shards=");
  assert.ok(keyGuard >= 0 && privateDirectoryGuard >= 0 && corpusRead > 0);
  assert.ok(keyGuard < corpusRead);
  assert.ok(privateDirectoryGuard < corpusRead);
});
test("encrypted checkpoint restore and upload require the private persistence gate", () => {
  assert.ok(workflow.includes("id: restore-checkpoint"));
  assert.ok(workflow.includes("if: ${{ steps.repository-privacy.outputs.private == 'true' }}"));
  assert.ok(workflow.includes("- name: Publish encrypted neural checkpoint\n        if: ${{ steps.restore-checkpoint.outputs.enabled == 'true' }}"));
  assert.ok(workflow.includes("name: comprension30-neural-checkpoint-encrypted"));
  assert.ok(workflow.includes('rm -rf -- "$RUNNER_TEMP/comprension30-private"'));
  assert.ok(workflow.includes("if: ${{ always() }}"));
});

test("the private workflow publishes only aggregate reports alongside encrypted checkpoint artifacts, never plaintext weights", () => {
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

test("training provenance requires a saved encrypted checkpoint and private report permissions", () => {
  assert.ok(trainer.includes('status:"encrypted-checkpoint-saved",weightsPersisted:true'));
  assert.ok(workflow.includes('report.checkpointPersistence?.status !== "encrypted-checkpoint-saved"'));
  assert.ok(workflow.includes("report.checkpointPersistence?.weightsPersisted !== true"));
  assert.ok(trainer.includes('writeFile(reportPath,JSON.stringify(report,null,2)+"\\n",{mode:privateArtifacts?0o600:0o644})'));
});
