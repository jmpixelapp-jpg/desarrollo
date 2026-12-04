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
  assert.equal(manifest.policy.currentPolicyId, "OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03");
  assert.equal(manifest.policy.currentStatus, "quarantined-historical-reference-metadata-only");
  assert.equal(manifest.policy.externalTextUseAllowed, false);
  assert.equal(manifest.policy.standingUserAuthorization.authorized, false);
  assert.equal(
    manifest.policy.standingUserAuthorization.status,
    "superseded-by-OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03"
  );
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
  assert.match(authorization, /SUPLANTADA — CUARENTENA — NO EJECUTAR/u);
  assert.match(authorization, /quedó \*\*supersedida\*\*/u);
  assert.match(authorization, /no se autoriza seguir buscando\/descargando/u);
  assert.match(readme, /CUARENTENA HISTÓRICA — NO USAR NI PROCESAR/u);
  assert.match(readme, /Corpus activo utilizable: \*\*0\*\*/u);
  assert.match(inventory, /HISTÓRICO \/ CUARENTENA — NO EJECUTAR/u);
  assert.match(inventory, /Resultados históricos no reutilizables/u);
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

test("Area 3 corpus audit/analyze functions hard-stop before reading quarantined text", async () => {
  const analyze = await read("scripts/analyze-public-domain-human-corpus.mjs");
  const audit = await read("scripts/audit-public-domain-human-corpus.mjs");
  for (const source of [analyze, audit]) {
    assert.match(source, /function assertExternalCorpusOperationDisabled/u);
    assert.match(source, /BLOCKED BY PROJECT POLICY/u);
    assert.match(source, /OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03/u);
    assert.match(source, /assertExternalCorpusOperationDisabled\(/u);
  }
});

test("Area 3 package scripts block source-text audit and analysis, and the global suite skips historic corpus readers", async () => {
  const pkg = JSON.parse(await read("package.json"));
  assert.match(pkg.scripts["corpus:public-domain-audit"], /external-corpus-policy-block\.mjs/u);
  assert.match(pkg.scripts["corpus:public-domain-analyze"], /external-corpus-policy-block\.mjs/u);
  assert.match(pkg.scripts.test, /scripts\/run-project-tests\.mjs/u);
  const runner = await read("scripts/run-project-tests.mjs");
  assert.match(runner, /public-domain-human-corpus\.test\.mjs/u);
  assert.match(runner, /public-domain-human-corpus-full-analysis\.test\.mjs/u);
});

test("the standalone Area 3 test runner excludes quarantined source readers and cross-area integration", async () => {
  const runner = await read("scripts/run-project-tests.mjs");
  assert.match(runner, /public-domain-human-corpus\.test\.mjs/u);
  assert.match(runner, /entry\.name === "integration"/u);
  assert.match(runner, /if \(entry\.isDirectory\(\)\)/u);
});

test("root owner policy says third-party materials are reference-only for independent development", async () => {
  const permission = await readFile(path.join(ROOT, "PROJECT_PERMISSIONS.md"), "utf8");
  const agentRules = await readFile(path.join(ROOT, "AGENTS.md"), "utf8");
  assert.match(permission, /OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03/u);
  assert.match(permission, /únicamente como referencia lícita/u);
  assert.match(permission, /No se usa para entrenar o ajustar modelos/iu);
  assert.match(agentRules, /OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03/u);
  assert.match(agentRules, /fixtures originales o sintéticos/u);
});
