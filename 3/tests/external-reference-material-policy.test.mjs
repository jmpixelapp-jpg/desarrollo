import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AREA_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = path.resolve(AREA_ROOT, "..");

async function read(relative) {
  return readFile(path.join(AREA_ROOT, relative), "utf8");
}

test("the historic 29-document third-party corpus is quarantined and not currently usable", async () => {
  const manifest = JSON.parse(await read("corpus/human/manifest.json"));
  assert.equal(manifest.policy.currentPolicyId, "OWNER-CORPUS-USE-COMPRENSION-30-2026-12-06");
  assert.match(manifest.policy.currentStatus, /new-sources-authorized/u);
  assert.equal(manifest.policy.externalTextUseAllowed, true);
  assert.equal(manifest.policy.newSourceModelTrainingAllowed, true);
  assert.equal(manifest.policy.newSourceEvaluationAllowed, true);
  assert.equal(manifest.policy.newSourceUseRequiresIndividualRightsReview, true);
  assert.equal(manifest.policy.historicalRecordUseAllowed, false);
  assert.equal(manifest.policy.sourceSpecificAuthorization.authorized, false);
  assert.equal(manifest.policy.sourceSpecificAuthorization.status, "historical-lot-quarantined");
  assert.equal(manifest.summary.historicalRecordCount, 29);
  assert.equal(manifest.summary.quarantinedRecordCount, 29);
  assert.equal(manifest.summary.currentlyUsableRecordCount, 0);
  assert.equal(manifest.summary.productEligibleRecordCount, 0);
  assert.equal(manifest.records.length, 29);
  for (const record of manifest.records) {
    assert.equal(record.currentStatus, "quarantined-historical-not-for-use");
    assert.equal(record.currentUseAllowed, false);
    assert.equal(record.authorizedForProcessing, false);
    assert.equal(record.authorizedForTesting, false);
    assert.equal(record.authorizedForEvaluation, false);
    assert.equal(record.authorizedForTraining, false);
    assert.equal(record.authorizedForProduct, false);
  }
});

test("old Area 3 acquisition instructions are superseded and no longer invite reuse", async () => {
  const authorization = await read("corpus/human/AUTORIZACION_PERMANENTE_FUENTES_PUBLICAS.md");
  const readme = await read("corpus/human/README.md");
  const inventory = await read("CORPUS_HUMANO_FUENTES_PUBLICAS.md");
  assert.match(authorization, /ESTADO HISTÓRICO/u);
  assert.match(authorization, /autorización general de COMPRENSIÓN-30/u);
  assert.match(authorization, /29 archivos concretos no se autorizan/u);
  assert.match(readme, /CUARENTENA HISTÓRICA — NO USAR NI PROCESAR/u);
  assert.match(readme, /corpus externos nuevos pueden utilizarse como datos de desarrollo/u);
  assert.match(readme, /Corpus activo utilizable: \*\*0\*\*/u);
  assert.match(inventory, /HISTÓRICO \/ CUARENTENA — NO EJECUTAR/u);
  assert.match(inventory, /corpus externos nuevos pueden utilizarse conforme a la política vigente/u);
});

test("historic reports are explicitly non-reusable and not valid current evaluation", async () => {
  const first = await read("corpus/human/ANALISIS_INICIAL_2026-12-03.md");
  const second = await read("corpus/human/ANALISIS_29_IDIOMAS_2026-12-03.md");
  for (const report of [first, second]) {
    assert.match(report, /HISTÓRICO \/ CUARENTENA — NO REUTILIZAR/u);
    assert.match(report, /no son métricas vigentes/u);
    assert.match(report, /no volver a ejecutar el análisis/iu);
  }
});

test("COMPRENSIÓN-30 consumes the newly authorized LitBank sample without touching the historical quarantine", async () => {
  const litbank = await read("scripts/evaluate-litbank-sample.mjs");
  const manifest = JSON.parse(await readFile(path.join(ROOT, "2/data/external-litbank/manifest.json"), "utf8"));
  assert.doesNotMatch(litbank, /assertExternalCorpusOperationDisabled/u);
  assert.ok(litbank.includes('readUtf8("chapter-1.txt")'));
  assert.equal(manifest.datasetLicense.id, "CC-BY-4.0");
  assert.equal(manifest.datasetLicense.attributionRequired, true);
  assert.equal(manifest.sourceWork.status, "public-domain-reviewed-for-Brazil-and-US");
  assert.equal(manifest.permittedUses.evaluation, "permitted under CC BY 4.0; alignment evaluator implemented");
  assert.equal(manifest.evaluationStatus, "pending-CI-and-task-contract-mapping");
});

test("Area 3 enables only the specifically admitted LitBank evaluation route", async () => {
  const pkg = JSON.parse(await read("package.json"));
  assert.ok(pkg.scripts["eval:litbank"].includes("evaluate-litbank-sample.mjs"));
  assert.ok(pkg.scripts["eval:storysparkqa"].includes("external-corpus-policy-block.mjs"));
  assert.ok(pkg.scripts["corpus:public-domain-audit"].includes("external-corpus-policy-block.mjs"));
  assert.ok(pkg.scripts["corpus:public-domain-analyze"].includes("external-corpus-policy-block.mjs"));
});

test("standalone Area 3 test runner excludes quarantined source readers and cross-area integration", async () => {
  const runner = await read("scripts/run-project-tests.mjs");
  assert.match(runner, /public-domain-human-corpus\.test\.mjs/u);
  assert.match(runner, /public-domain-human-corpus-full-analysis\.test\.mjs/u);
  assert.match(runner, /entry\.name === "integration"/u);
});

test("Area 3 has a separate new-source corpus grant while the historical 29-record lot stays quarantined", async () => {
  const permission = await readFile(path.join(ROOT, "PROJECT_PERMISSIONS.md"), "utf8");
  const agentRules = await readFile(path.join(ROOT, "AGENTS.md"), "utf8");
  const manifest = JSON.parse(await read("corpus/human/manifest.json"));
  assert.match(permission, /Ámbito.*exclusivamente RUNTIME-30/u);
  assert.match(agentRules, /las áreas 1 \(RUNTIME-30\), 2 \(DATA-30\) y 3 \(COMPRENSIÓN-30\) se desarrollan en paralelo/u);
  for (const document of [permission, agentRules]) {
    assert.match(document, /OWNER-CC0-PD-TRAINING-2026-12-05/u);
    
    assert.ok(document.includes("authorized-literature-sources-v1.json"));
    assert.match(document, /Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA/u);
  }
  assert.equal(manifest.policy.externalTextUseAllowed, true);
  assert.equal(manifest.policy.newSourceModelTrainingAllowed, true);
  assert.equal(manifest.policy.newSourceEvaluationAllowed, true);
  assert.equal(manifest.policy.sourceSpecificAuthorization.authorized, false);
  assert.equal(manifest.policy.sourceSpecificAuthorization.externalImportAllowed, false);
  assert.equal(manifest.policy.sourceSpecificAuthorization.modelTrainingAllowed, false);
  assert.equal(manifest.summary.currentlyUsableRecordCount, 0);
  assert.equal(manifest.summary.quarantinedRecordCount, 29);
});
