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

test("new COMPRENSIÓN-30 narrative sources use their own source-specific admission gate", async () => {
  const litbank = await read("scripts/evaluate-litbank-sample.mjs");
  const storySpark = await read("scripts/evaluate-storysparkqa-sample.mjs");
  const sourcePolicy = await read("scripts/narrative-external-corpus-source-policy.mjs");
  assert.doesNotMatch(litbank, /assertExternalCorpusOperationDisabled/u);
  assert.doesNotMatch(storySpark, /assertExternalCorpusOperationDisabled/u);
  assert.match(litbank, /assertApprovedNarrativeCorpusSource\(manifest, "litbank"\)/u);
  assert.match(storySpark, /assertApprovedNarrativeCorpusSource\(manifest, "storysparkqa"\)/u);
  assert.match(sourcePolicy, /litbank-alice-chapter1-en/u);
  assert.match(sourcePolicy, /storysparkqa-peter-rabbit-en/u);
  assert.match(sourcePolicy, /sourceRevision/u);
  assert.match(sourcePolicy, /rightsEvidenceUrl/u);
});

test("generic historical corpus audit stays blocked while approved narrative source scripts are enabled", async () => {
  const pkg = JSON.parse(await read("package.json"));
  assert.match(pkg.scripts["corpus:public-domain-audit"], /external-corpus-policy-block\.mjs/u);
  assert.match(pkg.scripts["corpus:public-domain-analyze"], /external-corpus-policy-block\.mjs/u);
  assert.match(pkg.scripts["eval:litbank"], /evaluate-litbank-sample\.mjs/u);
  assert.match(pkg.scripts["eval:storysparkqa"], /evaluate-storysparkqa-sample\.mjs/u);
});
test("standalone Area 3 test runner excludes quarantined source readers and cross-area integration", async () => {
  const runner = await read("scripts/run-project-tests.mjs");
  assert.match(runner, /public-domain-human-corpus\.test\.mjs/u);
  assert.match(runner, /public-domain-human-corpus-full-analysis\.test\.mjs/u);
  assert.match(runner, /entry\.name === "integration"/u);
});

test("Area 3 new-source authorization does not release the quarantined historical 29-record lot", async () => {
  const permission = await readFile(path.join(ROOT, "PROJECT_PERMISSIONS.md"), "utf8");
  const agentRules = await readFile(path.join(ROOT, "AGENTS.md"), "utf8");
  const area3Policy = await read("docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md");
  const sourcePolicy = await read("scripts/narrative-external-corpus-source-policy.mjs");
  const manifest = JSON.parse(await read("corpus/human/manifest.json"));
  assert.match(permission, /Ámbito.*exclusivamente RUNTIME-30/u);
  assert.match(permission, /COMPRENSIÓN-30 — autorización específica del área/u);
  assert.match(agentRules, /las áreas 1 \(RUNTIME-30\), 2 \(DATA-30\) y 3 \(COMPRENSIÓN-30\) se desarrollan en paralelo/u);
  assert.match(area3Policy, /entrenamiento de componentes propios/u);
  assert.match(area3Policy, /LitBank/u);
  assert.match(area3Policy, /StorySparkQA/u);
  assert.match(sourcePolicy, /assertApprovedNarrativeCorpusSource/u);
  assert.equal(manifest.policy.externalTextUseAllowed, true);
  assert.equal(manifest.policy.newSourceModelTrainingAllowed, true);
  assert.equal(manifest.policy.newSourceEvaluationAllowed, true);
  assert.equal(manifest.policy.sourceSpecificAuthorization.authorized, false);
  assert.equal(manifest.policy.sourceSpecificAuthorization.externalImportAllowed, false);
  assert.equal(manifest.policy.sourceSpecificAuthorization.modelTrainingAllowed, false);
  assert.equal(manifest.summary.currentlyUsableRecordCount, 0);
  assert.equal(manifest.summary.quarantinedRecordCount, 29);
});