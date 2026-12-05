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

test("el permiso del propietario autoriza entrenamiento y evaluación condicionados por licencia", async () => {
  const permission = await readFile(path.join(ROOT, "PROJECT_PERMISSIONS.md"), "utf8");
  const agent = await readFile(path.join(ROOT, "AGENTS.md"), "utf8");
  assert.equal(EXTERNAL_CORPUS_POLICY_ID, "OWNER-LICENSED-EXTERNAL-DATA-2026-12-04");
  assert.match(permission, /OWNER-LICENSED-EXTERNAL-DATA-2026-12-04/u);
  assert.ok(permission.includes("entrenamiento y/o evaluación"));
  assert.match(permission, /Revisión obligatoria por fuente/u);
  assert.match(permission, /CC BY 4\.0/u);
  assert.match(agent, /OWNER-LICENSED-EXTERNAL-DATA-2026-12-04/u);
  assert.ok(agent.includes("entrenamiento y/o evaluación"));
});

test("la política distingue permisos de descarga, entrenamiento, evaluación y redistribución", async () => {
  const permission = await readFile(path.join(ROOT, "PROJECT_PERMISSIONS.md"), "utf8");
  assert.match(permission, /descargar, almacenar, procesar/u);
  assert.match(permission, /CC BY-NC/u);
  assert.match(permission, /CC BY-ND/u);
  assert.match(permission, /No eludir/u);
});

test("el registro Tatoeba permite únicamente CC0 1.0 y CC BY 2.0 FR con atribución", async () => {
  const { registry, tatoeba } = await loadSourceRegistry();
  assert.equal(registry.authorization.currentPolicyId, EXTERNAL_CORPUS_POLICY_ID);
  assert.equal(registry.authorization.trainingAllowed, true);
  assert.equal(registry.authorization.evaluationAllowed, true);
  assert.equal(registry.authorization.productIncorporationAuthorized, false);
  assert.equal(registry.authorization.redistributionAllowed, false);
  assert.deepEqual([...tatoeba.licensesAllowed].sort(), ["CC BY 2.0 FR", "CC0 1.0"]);
  assert.deepEqual([...tatoeba.trainingLicensePolicy.allowed].sort(), ["CC BY 2.0 FR", "CC0 1.0"]);
  assert.equal(tatoeba.projectOwnerTrainingAllowed, true);
  assert.equal(tatoeba.audioIncluded, false);
  assert.ok(tatoeba.trainingLicensePolicy.requirements.includes("preserve contributor attribution for CC BY 2.0 FR"));
  assert.equal(tatoeba.languageCodes.length, 30);
});

test("el registro de Tatoeba conserva el alcance de texto, procedencia y 30 códigos", async () => {
  const source = await read("../data/external-corpus/sources.json");
  const registry = JSON.parse(source);
  const tatoeba = registry.sources.find(item => item.id === "tatoeba");
  assert.equal(tatoeba.audioIncluded, false);
  assert.equal(tatoeba.languageCodes.length, 30);
  assert.equal(tatoeba.trainingLicensePolicy.allowed.length, 2);
  assert.match(tatoeba.trainingLicensePolicy.adapterStatus, /ACTIVE/u);
});

test("solo los entrypoints Tatoeba con auditoría de licencia están permitidos", () => {
  const allowed = [
    "acquire-tatoeba-corpus.mjs","audit-tatoeba-corpus.mjs",
    "prepare-private-external-training-data.mjs","audit-external-corpus-quality.mjs",
    "prepare-external-training-manifest.mjs","read-external-training-manifest.mjs",
    "train-character-ngram-profiles.mjs","prepare-and-train-external-corpus-profiles.mjs"
  ];
  for (const operation of allowed) assert.doesNotThrow(() => assertExternalCorpusOperationDisabled(operation));
  for (const operation of ["import-common-voice-transcripts.mjs","acquire-cldr-reference-data.mjs","prepare-wikisource-training-corpus.mjs"]) {
    assert.throws(() => assertExternalCorpusOperationDisabled(operation), { code: "EXTERNAL_CORPUS_OPERATION_DISABLED" });
  }
});

test("el workflow de entrenamiento está activo y publica solo resultados agregados", async () => {
  const workflow = await readFile(path.join(ROOT, ".github/workflows/area-1-authorized-corpus-training.yml"), "utf8");
  assert.match(workflow, /license-verified Tatoeba/u);
  assert.doesNotMatch(workflow, /train-linguistic-profiles:\s*\n\s+if: false/u);
  assert.match(workflow, /cc0_only/u);
  assert.match(workflow, /CC BY/u);
  assert.match(workflow, /Publish aggregate results only; do not upload corpora or model files/u);
  assert.match(workflow, /Corpus\/modelos subidos como artefactos: no/u);
});

test("el CLI admite dry-run local sin adquirir texto externo", () => {
  const options = parseOptions(["--languages=en", "--dry-run"]);
  assert.equal(options.dryRun, true);
  assert.equal(options.help, false);
  assert.equal(options.languages.length, 1);
  assert.equal(options.languages[0], "en");
});

test("los launchers Windows antiguos siguen bloqueados hasta migrar al flujo con manifiesto", async () => {
  const launcher = await read("../ENTRENAR_30_IDIOMAS.bat");
  assert.match(launcher, /exit \/b 9/u);
  assert.doesNotMatch(launcher, /npm |node /iu);
});
