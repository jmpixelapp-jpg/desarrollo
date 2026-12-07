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

test("Area 3 consumes the admitted LitBank package while StorySparkQA remains held", async () => {
  const litbank = await read("scripts/evaluate-litbank-sample.mjs");
  const builder = await read("scripts/build-comprension30-external-examples.mjs");
  const storySpark = await read("scripts/evaluate-storysparkqa-sample.mjs");
  assert.match(litbank, /buildLitBankExternalExamples/u);
  assert.doesNotMatch(litbank, /assertExternalCorpusOperationDisabled/u);
  assert.match(builder, /2\/data\/external-litbank/u);
  assert.match(builder, /CC-BY-4\.0/u);
  assert.match(builder, /train-only/u);
  assert.match(builder, /StorySparkQA is held until per-section Project Gutenberg text verification/u);
  assert.doesNotMatch(storySpark, /assertExternalCorpusOperationDisabled/u);
  assert.match(storySpark, /evidence.status === "verified-per-section"/u);
  assert.match(storySpark, /evidence.sectionsVerified === sections/u);
  assert.match(storySpark, /evidence.mismatches === 0/u);
  const storyGate = storySpark.indexOf("assertStorySparkQaSourceVerified(manifest)");
  const storyDataRead = storySpark.indexOf('const csv = await readFile(', storyGate);
  assert.ok(storyGate >= 0 && storyDataRead > storyGate,
    "StorySparkQA must remain blocked before reading text until source alignment is verified");

});

test("Area 3 scripts enable only the specifically admitted LitBank source", async () => {
  const pkg = JSON.parse(await read("package.json"));
  for (const scriptName of ["corpus:public-domain-audit", "corpus:public-domain-analyze"]) {
    assert.match(pkg.scripts[scriptName], /external-corpus-policy-block\.mjs/u, scriptName);
  }
  assert.equal(pkg.scripts["eval:litbank"], "node scripts/evaluate-litbank-sample.mjs");
  assert.equal(pkg.scripts["eval:storysparkqa"], "npm run build && node scripts/evaluate-storysparkqa-sample.mjs");
});
