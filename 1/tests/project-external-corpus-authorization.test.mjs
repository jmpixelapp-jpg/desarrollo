import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadSourceRegistry, parseOptions } from "../scripts/acquire-tatoeba-corpus.mjs";
import { assertExternalCorpusOperationDisabled, EXTERNAL_CORPUS_POLICY_ID } from "../scripts/external-corpus-policy.mjs";

const AREA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = path.resolve(AREA, "..");
const read = (p) => readFile(path.join(AREA, p), "utf8");

test("DATA-159 autoriza materiales externos para desarrollo, sujetos a derechos por recurso", async () => {
  const permission = await readFile(path.join(ROOT, "PROJECT_PERMISSIONS.md"), "utf8");
  const agent = await readFile(path.join(ROOT, "AGENTS.md"), "utf8");
  assert.equal(EXTERNAL_CORPUS_POLICY_ID, "OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03");
  assert.match(permission, /OWNER-LINGUISTIC-MATERIALS-DEVELOPMENT-2026-12-04/u);
  assert.match(permission, /DATA-159/u);
  assert.match(permission, /desarrollo práctico/u);
  assert.match(permission, /CC BY-SA/u);
  assert.match(permission, /por separado/u);
  assert.match(agent, /OWNER-LINGUISTIC-MATERIALS-DEVELOPMENT-2026-12-04/u);
  assert.match(agent, /DATA-185/u);
  assert.match(agent, /adaptadores heredados.*siguen bloqueados/isu);
});

test("DATA-185 is a source-specific development allowlist, not DATA-163 test-only", async () => {
  const catalog = JSON.parse(await read("../2/data/development-corpus/verified-development-source-catalog.json"));
  const packageJson = JSON.parse(await read("../2/package.json"));
  const adapter = await read("../2/scripts/acquire-authorized-development-corpus.mjs");
  assert.equal(catalog.catalogId, "AREA2-DATA185-OWNER-AUTHORIZED-LINGUISTIC-DEVELOPMENT-SOURCES");
  assert.equal(catalog.purpose, "internal-component-development");
  assert.equal(catalog.sources.length, 5);
  assert.equal(catalog.usePolicy.training, false);
  assert.equal(catalog.usePolicy.runtime, false);
  assert.equal(catalog.usePolicy.product, false);
  assert.equal(catalog.usePolicy.gold, false);
  assert.equal(catalog.usePolicy.redistribution, false);
  assert.match(packageJson.scripts["acquire:authorized-development-corpus"], /acquire-authorized-development-corpus\.mjs/u);
  assert.match(packageJson.scripts["audit:authorized-development-corpus"], /--audit-only/u);
  assert.match(adapter, /DATA-185/u);
  assert.match(adapter, /pinnedCommit/u);
  assert.match(adapter, /sha256/u);
  assert.match(adapter, /assessExpectedSourceScript/u);
  assert.match(adapter, /internal-component-development/u);
});

test("DATA-185 limita el uso externo a desarrollo de componentes y mantiene cerrados training/producto/gold", async () => {
  const permission = await readFile(path.join(ROOT, "PROJECT_PERMISSIONS.md"), "utf8");
  assert.match(permission, /desarrollo autorizado puede incluir adquisición, limpieza, validación/u);
  assert.match(permission, /Entrenamiento, ajuste, incorporación a runtime\/producto, publicación y redistribución requieren/u);
  assert.match(permission, /No habilita por sí solo entrenamiento, gold, runtime, producto ni redistribución/u);
  assert.match(permission, /Los textos externos no se presentan como obras propias/u);
  assert.match(permission, /No elevar G-DATA-30, G-EXTRACT-30 ni desbloquear COMPRENSIÓN-30/u);
});

test("el registro Tatoeba mantiene suspendidos descarga, importación, evaluación y entrenamiento", async () => {
  const { registry, tatoeba } = await loadSourceRegistry();
  assert.equal(registry.authorization.currentPolicyId, EXTERNAL_CORPUS_POLICY_ID);
  assert.equal(registry.authorization.externalDownloadAllowed, false);
  assert.equal(registry.authorization.externalImportAllowed, false);
  assert.equal(registry.authorization.trainingAllowed, false);
  assert.equal(registry.authorization.evaluationAllowed, false);
  assert.equal(registry.authorization.productIncorporationAuthorized, false);
  assert.equal(registry.authorization.redistributionAllowed, false);
  assert.deepEqual(tatoeba.licensesAllowed, []);
  assert.deepEqual(tatoeba.trainingLicensePolicy.allowed, []);
  assert.equal(tatoeba.projectOwnerTrainingAllowed, false);
  assert.match(tatoeba.trainingLicensePolicy.adapterStatus, /SUSPENDED/u);
  assert.equal(tatoeba.audioIncluded, false);
  assert.equal(tatoeba.languageCodes.length, 30);
});

test("el guard rechaza todos los entrypoints externos de adquisición y entrenamiento", () => {
  for (const operation of [
    "acquire-tatoeba-corpus.mjs", "audit-tatoeba-corpus.mjs",
    "prepare-private-external-training-data.mjs", "audit-external-corpus-quality.mjs",
    "prepare-external-training-manifest.mjs", "read-external-training-manifest.mjs",
    "train-character-ngram-profiles.mjs", "prepare-and-train-external-corpus-profiles.mjs",
    "import-common-voice-transcripts.mjs", "prepare-ud-word-segmentation-profiles.mjs"
  ]) {
    assert.throws(() => assertExternalCorpusOperationDisabled(operation), {
      code: "EXTERNAL_CORPUS_OPERATION_DISABLED"
    });
  }
});

test("los scripts del paquete conservan entrypoints bloqueados para operaciones externas", async () => {
  const area1 = JSON.parse(await read("package.json"));
  assert.match(area1.scripts["acquire:tatoeba"], /acquire-tatoeba-corpus\.mjs/u);
  assert.match(area1.scripts["prepare:external-training-data"], /prepare-private-external-training-data\.mjs/u);
  assert.match(area1.scripts["train:authorized-external-corpus"], /prepare-and-train-external-corpus-profiles\.mjs/u);
  assert.match(area1.scripts["import:common-voice"], /external-corpus-policy-block\.mjs/u);
});

test("el workflow de Area 1 ejecuta regresiones sin adquirir corpus externo", async () => {
  const workflow = await readFile(path.join(ROOT, ".github/workflows/area-1-authorized-corpus-training.yml"), "utf8");
  assert.match(workflow, /no corpus acquisition/u);
  assert.match(workflow, /Type-check, compile and run all Area 1 regressions/u);
  assert.match(workflow, /Verify no corpus acquisition is invoked by this workflow/u);
  assert.doesNotMatch(workflow, /workflow_dispatch:/u);
  assert.doesNotMatch(workflow, /acquire-tatoeba-corpus\.mjs|prepare-and-train-external-corpus-profiles\.mjs/u);
});

test("el CLI admite dry-run local sin adquirir texto externo", () => {
  const options = parseOptions(["--languages=en", "--dry-run"]);
  assert.equal(options.dryRun, true);
  assert.equal(options.help, false);
  assert.equal(options.languages.length, 1);
  assert.equal(options.languages[0], "en");
});

test("los launchers Windows antiguos siguen bloqueados hasta migrar al flujo con manifiesto", async () => {
  const launcher = await read("ENTRENAR_30_IDIOMAS.bat");
  assert.match(launcher, /exit \/b 9/u);
  assert.doesNotMatch(launcher, /npm |node /iu);
});
