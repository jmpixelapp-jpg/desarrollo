import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AREA_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
async function read(relative) {
  return readFile(path.join(AREA_ROOT, relative), "utf8");
}

test("the historic 29-document third-party corpus remains quarantined", async () => {
  const manifest = JSON.parse(await read("corpus/human/manifest.json"));
  assert.equal(manifest.policy.currentPolicyId, "OWNER-CORPUS-USE-COMPRENSION-30-2026-12-06");
  assert.equal(manifest.policy.externalTextUseAllowed, true);
  assert.equal(manifest.policy.newSourceModelTrainingAllowed, true);
  assert.equal(manifest.policy.newSourceEvaluationAllowed, true);
  assert.equal(manifest.policy.historicalRecordUseAllowed, false);
  assert.equal(manifest.summary.historicalRecordCount, 29);
  assert.equal(manifest.summary.quarantinedRecordCount, 29);
  assert.equal(manifest.summary.currentlyUsableRecordCount, 0);
  assert.equal(manifest.records.length, 29);
  for (const record of manifest.records) {
    assert.equal(record.currentUseAllowed, false);
    assert.equal(record.authorizedForProcessing, false);
    assert.equal(record.authorizedForTraining, false);
  }
});

test("old acquisition instructions are superseded by the current source-specific policy", async () => {
  const authorization = await read("corpus/human/AUTORIZACION_PERMANENTE_FUENTES_PUBLICAS.md");
  const readme = await read("corpus/human/README.md");
  const inventory = await read("CORPUS_HUMANO_FUENTES_PUBLICAS.md");
  assert.match(authorization, /ESTADO HISTÓRICO/u);
  assert.match(authorization, /autorización general de COMPRENSIÓN-30/u);
  assert.match(readme, /CUARENTENA HISTÓRICA — NO USAR NI PROCESAR/u);
  assert.match(readme, /corpus externos nuevos pueden utilizarse como datos de desarrollo/u);
  assert.match(inventory, /HISTÓRICO \/ CUARENTENA — NO EJECUTAR/u);
});

test("historic corpus reports cannot be reused as current evaluation", async () => {
  for (const relative of [
    "corpus/human/ANALISIS_INICIAL_2026-12-03.md",
    "corpus/human/ANALISIS_29_IDIOMAS_2026-12-03.md"
  ]) {
    const report = await read(relative);
    assert.match(report, /HISTÓRICO \/ CUARENTENA — NO REUTILIZAR/u);
    assert.match(report, /no son métricas vigentes/u);
  }
});

test("quarantined LitBank and StorySparkQA have no acquisition, evaluation or training entry points", async () => {
  const pkg = JSON.parse(await read("package.json"));
  const workflow = await read("../.github/workflows/comprension30-neural-training.yml");
  for (const relative of [
    "scripts/build-comprension30-external-examples.mjs",
    "scripts/evaluate-litbank-sample.mjs",
    "scripts/evaluate-storysparkqa-sample.mjs",
    "scripts/train-narrative-external-specialist.mjs"
  ]) {
    await assert.rejects(read(relative));
  }
  assert.equal(pkg.scripts["eval:litbank"], undefined);
  assert.equal(pkg.scripts["eval:storysparkqa"], undefined);
  assert.doesNotMatch(workflow, /external-litbank|evaluate-litbank|evaluate-storysparkqa|train-narrative-external-specialist/u);
});

test("Area 3 admits external corpora only through private per-layer rights-reviewed training", async () => {
  const pkg = JSON.parse(await read("package.json"));
  for (const scriptName of ["corpus:public-domain-audit", "corpus:public-domain-analyze"]) {
    assert.match(pkg.scripts[scriptName], /external-corpus-policy-block\.mjs/u);
  }
  assert.equal(pkg.scripts["neural:train-external-sequence"],
    "npm run build && node scripts/train-narrative-neural-sequence-from-external-package.mjs");
  const validator = await read("src/narrative-neural-external-package.ts");
  const engine = await read("src/narrative-neural-sequence-engine.ts");
  const runner = await read("scripts/train-narrative-neural-sequence-from-external-package.mjs");
  const baselineTrainer = await read("scripts/train-narrative-neural-multitask.mjs");
  assert.doesNotMatch(baselineTrainer, /COMPRENSION30_EXTERNAL_NARRATIVE_EXAMPLES_JSONL/u);
  assert.match(baselineTrainer, /const externalExamples=\[\]/u);
  assert.match(validator, /validateNarrativeNeuralRightsReviewedExternalPackage/u);
  assert.match(validator, /rightsLayers/u);
  assert.match(validator, /rightsReview/u);
  assert.match(validator, /commercialUse/u);
  assert.match(validator, /litbank/u);
  assert.match(validator, /story/u);
  assert.match(runner, /validateNarrativeNeuralRightsReviewedExternalPackage/u);
  assert.match(engine, /validateExternalExamples/u);
  assert.match(engine, /validateNarrativeNeuralRightsReviewedExternalPackage/u);
  assert.doesNotMatch(engine, /hasRightsReviewedExternalManifest/u);
  const trainingLicenseGate=validator.slice(
    validator.indexOf("const permittedTrainingLicense"),
    validator.indexOf("const permittedAnnotationLicense")
  );
  assert.match(trainingLicenseGate, /normalized.length > 0/u);
  assert.doesNotMatch(trainingLicenseGate, /normalized === "CC0-1.0"|normalized === "PUBLIC-DOMAIN"/u);
  assert.match(validator, /publicDomainClaimed/u);
  assert.match(validator, /brazilPublicDomain/u);
  const weakBuilder = await read("src/narrative-neural-external-weak-supervision.ts");
  assert.match(weakBuilder, /weak-not-human-gold/u);
  assert.match(weakBuilder, /project-owned-internal/u);
});
