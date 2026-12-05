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
const POLICY_ID = "OWNER-LICENSED-EXTERNAL-DATA-2026-12-04";
const TATOEBA_LICENSES = ["CC0 1.0", "CC BY 2.0 FR"];
const TATOEBA_LICENSE_AWARE_OPERATIONS = [
  "acquire-tatoeba-corpus.mjs",
  "audit-tatoeba-corpus.mjs",
  "prepare-private-external-training-data.mjs",
  "audit-external-corpus-quality.mjs",
  "prepare-external-training-manifest.mjs",
  "read-external-training-manifest.mjs",
  "train-character-ngram-profiles.mjs",
  "prepare-and-train-external-corpus-profiles.mjs"
];

test("la autorización vigente permite material externo solo cuando cada operación tiene licencia y revisión propias", async () => {
  const permission = await readFile(path.join(ROOT, "PROJECT_PERMISSIONS.md"), "utf8");
  const agent = await readFile(path.join(ROOT, "AGENTS.md"), "utf8");
  assert.equal(EXTERNAL_CORPUS_POLICY_ID, POLICY_ID);
  assert.match(permission, /Decisión vigente.*OWNER-LICENSED-EXTERNAL-DATA-2026-12-04/u);
  assert.match(permission, /la licencia.*cubra cada operación concreta/u);
  assert.match(permission, /revisión de procedencia y licencia es obligatoria por fuente/u);
  assert.match(agent, /Política vigente.*OWNER-LICENSED-EXTERNAL-DATA-2026-12-04/u);
  assert.match(agent, /Mantener manifiesto con rutas, hashes, licencia/u);
  assert.match(agent, /pipelines genéricos sin manifiesto de licencia pueden seguir bloqueados/u);
  assert.match(agent, /pipelines genéricos.*bloqueados/u);
});

test("la autorización no convierte una licencia de corpus en permiso universal de producto o redistribución", async () => {
  const permission = await readFile(path.join(ROOT, "PROJECT_PERMISSIONS.md"), "utf8");
  assert.match(permission, /Separar licencia del dataset, licencia de anotaciones y derechos de las obras/u);
  assert.match(permission, /usos autorizados por separado/u);
  assert.match(permission, /No presentar un corpus externo como creado por el proyecto/u);
  assert.match(permission, /[Ss]i la licencia es ambigua.*cuarentena/u);
});

test("Tatoeba usa el allowlist por frase CC0/CC BY y conserva las condiciones de procedencia", async () => {
  const { registry, tatoeba } = await loadSourceRegistry();
  assert.equal(registry.authorization.currentPolicyId, POLICY_ID);
  assert.equal(registry.authorization.externalDownloadAllowed, true);
  assert.equal(registry.authorization.externalImportAllowed, true);
  assert.equal(registry.authorization.trainingAllowed, true);
  assert.equal(registry.authorization.evaluationAllowed, true);
  assert.equal(registry.authorization.productIncorporationAuthorized, false);
  assert.equal(registry.authorization.redistributionAllowed, false);
  assert.deepEqual(tatoeba.licensesAllowed, TATOEBA_LICENSES);
  assert.deepEqual(tatoeba.trainingLicensePolicy.allowed, TATOEBA_LICENSES);
  assert.equal(tatoeba.projectOwnerTrainingAllowed, true);
  assert.equal(tatoeba.trainingLicensePolicy.projectOwnerTrainingAllowed, true);
  assert.match(tatoeba.trainingLicensePolicy.adapterStatus, /ACTIVE/u);
  assert.equal(tatoeba.productIncorporationAuthorized, false);
  assert.equal(tatoeba.redistributionAuthorized, false);
  assert.equal(tatoeba.audioIncluded, false);
  assert.equal(tatoeba.languageCodes.length, 30);
  const commonVoice = registry.sources.find((source) => source.id === "mozilla-common-voice");
  assert.ok(commonVoice, "the Common Voice source record must remain explicit");
  assert.deepEqual(commonVoice.licensesAllowed ?? [], []);
  assert.deepEqual(commonVoice.trainingLicensePolicy?.allowed ?? [], []);
  assert.equal(commonVoice.projectOwnerTrainingAllowed, false);
  assert.match(commonVoice.trainingLicensePolicy.adapterStatus, /SUSPENDED/u);
});

test("solo las operaciones enumeradas del adaptador Tatoeba evitan el hard stop; fuentes no revisadas siguen bloqueadas", () => {
  for (const operation of TATOEBA_LICENSE_AWARE_OPERATIONS) {
    assert.doesNotThrow(() => assertExternalCorpusOperationDisabled(operation), operation);
  }
  for (const operation of [
    "import-common-voice-transcripts.mjs",
    "import-common-voice-batch.mjs",
    "download-and-import-common-voice.mjs",
    "acquire-cldr-reference-data.mjs",
    "prepare-ud-word-segmentation-profiles.mjs",
    "prepare-wikisource-training-corpus.mjs",
    "unknown-third-party-ingestion.mjs"
  ]) {
    assert.throws(() => assertExternalCorpusOperationDisabled(operation), {
      code: "EXTERNAL_CORPUS_OPERATION_DISABLED"
    });
  }
});

test("los entrypoints genéricos de otros proveedores permanecen cerrados en package.json", async () => {
  const area1 = JSON.parse(await read("../package.json"));
  assert.match(area1.scripts["acquire:tatoeba"], /acquire-tatoeba-corpus\.mjs/u);
  assert.match(area1.scripts["prepare:external-training-data"], /prepare-private-external-training-data\.mjs/u);
  assert.match(area1.scripts["train:authorized-external-corpus"], /prepare-and-train-external-corpus-profiles\.mjs/u);
  assert.match(area1.scripts["import:common-voice"], /external-corpus-policy-block\.mjs/u);
});

test("el workflow de regresión de runtime no inicia por sí mismo una adquisición externa", async () => {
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
