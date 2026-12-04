import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
async function read(path) { return readFile(resolve(root, path), "utf8"); }

test("DATA-162 records the owner-approved external writing scope narrowly", async () => {
  const policy = await read("docs/DATA_162_DATA30_COMPREHENSION_TEST_CORPUS_PERMISSION_AND_GUARDS.md");
  assert.match(policy, /pruebas técnicas de adquisición, preparación, extracción, observación, segmentación y trazabilidad/u);
  assert.match(policy, /validación posterior de COMPRENSIÓN-30/u);
  assert.match(policy, /dominio público verificable/u);
  assert.match(policy, /licencias que permitan las operaciones previstas/u);
  assert.match(policy, /obra original/u);
  assert.match(policy, /edición concreta/u);
  assert.match(policy, /transcripción/u);
  assert.match(policy, /idioma base y tag exacto/u);
});

test("DATA-162 cannot be interpreted as training, product, distribution or corpus ownership permission", async () => {
  const policy = await read("docs/DATA_162_DATA30_COMPREHENSION_TEST_CORPUS_PERMISSION_AND_GUARDS.md");
  for (const phrase of [
    "No autorizado por esta excepción",
    "entrenar, ajustar, destilar",
    "runtime",
    "producto",
    "redistribuirlos",
    "corpus propio",
    "material gold"
  ]) assert.ok(policy.includes(phrase), `DATA-162 must retain restriction: ${phrase}`);
});

test("DATA-162 requires private isolation and per-work traceability", async () => {
  const policy = await read("docs/DATA_162_DATA30_COMPREHENSION_TEST_CORPUS_PERMISSION_AND_GUARDS.md");
  assert.match(policy, /workspace privado de prueba, excluido de Git/u);
  assert.match(policy, /No publicar textos/u);
  assert.match(policy, /SHA-256/u);
  assert.match(policy, /licencia independiente de la traducción\/edición\/transcripción/u);
  assert.match(policy, /no descargarla ni procesarla/u);
});

test("DATA-162 is the only narrow exception referenced by the canonical owner policy", async () => {
  const permissions = await read("../PROJECT_PERMISSIONS.md");
  const agents = await read("../AGENTS.md");
  const legacyBroad = await read("docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md");
  assert.match(permissions, /excepción específica DATA-162/u);
  assert.match(permissions, /No se usa para entrenar o ajustar modelos/u);
  assert.match(agents, /DATA-162/u);
  assert.match(legacyBroad, /HISTÓRICO \/ SUPLANTADO — NO EJECUTAR/u);
});

test("DATA-163 reports the actual 19-of-30 baseline and never promotes candidates into acquisitions", async () => {
  const triage = await read("docs/DATA_163_DATA154_MISSING_LANGUAGE_TRIAGE_2026-12-04.md");
  assert.match(triage, /Escritos descargados realmente \| 19/u);
  assert.match(triage, /Idiomas base representados \| 19\/30/u);
  assert.match(triage, /Observaciones completas \| 17/u);
  assert.match(triage, /Observaciones parciales \| 2/u);
  for (const language of ["zh", "ru", "nl", "hi", "ur", "tr", "fa", "id", "he", "th", "ta"]) {
    assert.match(triage, new RegExp(`\\| ${language} \\|`, "u"), `${language} must have a triage row`);
  }
  assert.match(triage, /no incrementan el contador de adquisición/u);
  assert.match(triage, /candidato.*no adquirido/iu);
});

test("external candidate files and raw test texts stay outside Git-tracked production corpus", async () => {
  const rootIgnore = await read("../.gitignore");
  const areaIgnore = await read(".gitignore");
  assert.match(areaIgnore, /\.private-training-corpus\//u);
  assert.match(areaIgnore, /\.private-source-intake\//u);
  assert.ok(rootIgnore.length > 0);
});
