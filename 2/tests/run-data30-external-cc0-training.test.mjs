import test from "node:test";
import assert from "node:assert/strict";
import { buildData30ExternalTrainingPlan, classifyPreparedCorpusState, DATASET_VERSION } from "../scripts/run-data30-external-cc0-training.mjs";

test("el plan usa exclusivamente la exportación oficial Tatoeba CC0 fijada", () => {
  const plan = buildData30ExternalTrainingPlan({
    runId: "ci-smoke-30",
    privateRoot: "/tmp/data30-private",
    artifactRoot: "/tmp/data30-artifacts"
  });
  assert.equal(DATASET_VERSION, "2026-12-08");
  assert.equal(plan.datasetVersion, DATASET_VERSION);
  assert.ok(plan.acquisition.args.includes("download-tatoeba-cc0"));
  assert.ok(plan.acquisition.args.includes("--skip-profile"));
  assert.ok(plan.acquisition.args.includes("2026-12-08"));
  assert.match(plan.preparedPath, /tatoeba-cc0/);
  assert.match(plan.reportPath, /preparation-report\.json$/u);
  assert.match(plan.artifactDirectory, /data30-neural-ci-smoke-30$/u);
});

test("el entrenador recibe corpus y recibo separados y conserva los artefactos fuera del repo", () => {
  const plan = buildData30ExternalTrainingPlan({
    runId: "safe-run",
    privateRoot: "/private/corpus",
    artifactRoot: "/private/artifacts"
  });
  assert.ok(plan.training.args.some(value => value.endsWith("train-neural-character-language-model.mjs")));
  assert.equal(plan.training.environment.COMPRENSION30_TATOEBA_PREPARED, plan.preparedPath);
  assert.equal(plan.training.environment.COMPRENSION30_TATOEBA_REPORT, plan.reportPath);
  assert.equal(plan.training.environment.COMPRENSION30_PRIVATE_ARTIFACT_DIR, plan.artifactDirectory);
});

test("el plan rechaza identificadores inseguros", () => {
  assert.throws(() => buildData30ExternalTrainingPlan({
    runId: "../escape", privateRoot: "/tmp/private", artifactRoot: "/tmp/artifacts"
  }), /runId inválido/u);
});

test("el orquestador reutiliza solo corpus completo y bloquea estados parciales", () => {
  assert.equal(classifyPreparedCorpusState(false, false), "missing");
  assert.equal(classifyPreparedCorpusState(true, true), "complete");
  assert.throws(() => classifyPreparedCorpusState(true, false), /corpus Tatoeba está incompleto/u);
  assert.throws(() => classifyPreparedCorpusState(false, true), /corpus Tatoeba está incompleto/u);
});
