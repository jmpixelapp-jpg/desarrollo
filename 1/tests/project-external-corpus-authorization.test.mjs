import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { loadSourceRegistry } from "../scripts/acquire-tatoeba-corpus.mjs";

const AREA_DIRECTORY = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROOT_DIRECTORY = path.resolve(AREA_DIRECTORY, "..");

const [
  permissionText,
  agentText,
  registryText,
  rootReadme,
  area1Readme,
  area2Readme,
  area3Readme,
  area1Policy,
  tatoebaImporter,
  commonVoiceImporter,
  commonVoiceArchiveImporter,
  commonVoiceDownloader,
  area2ExternalImporter,
  trainingWorkflow,
  windowsLauncher
] = await Promise.all([
  readFile(path.join(ROOT_DIRECTORY, "PROJECT_PERMISSIONS.md"), "utf8"),
  readFile(path.join(ROOT_DIRECTORY, "AGENTS.md"), "utf8"),
  readFile(path.join(AREA_DIRECTORY, "data/external-corpus/sources.json"), "utf8"),
  readFile(path.join(ROOT_DIRECTORY, "README.md"), "utf8"),
  readFile(path.join(AREA_DIRECTORY, "README.md"), "utf8"),
  readFile(path.join(ROOT_DIRECTORY, "2/README.md"), "utf8"),
  readFile(path.join(ROOT_DIRECTORY, "3/README.md"), "utf8"),
  readFile(path.join(AREA_DIRECTORY, "docs/EXTERNAL_CORPUS_TRAINING_POLICY.md"), "utf8"),
  readFile(path.join(AREA_DIRECTORY, "scripts/acquire-tatoeba-corpus.mjs"), "utf8"),
  readFile(path.join(AREA_DIRECTORY, "scripts/import-common-voice-transcripts.mjs"), "utf8"),
  readFile(path.join(AREA_DIRECTORY, "scripts/import-common-voice-archives.mjs"), "utf8"),
  readFile(path.join(AREA_DIRECTORY, "scripts/download-and-import-common-voice.mjs"), "utf8"),
  readFile(path.join(ROOT_DIRECTORY, "2/scripts/prepare-external-training-corpus.mjs"), "utf8"),
  readFile(path.join(ROOT_DIRECTORY, ".github/workflows/area-1-authorized-corpus-training.yml"), "utf8"),
  readFile(path.join(AREA_DIRECTORY, "ENTRENAR_30_IDIOMAS.bat"), "utf8")
]);

const registry = JSON.parse(registryText);
const permission = registry.projectOwnerAuthorization;
const sources = new Map(registry.sources.map((source) => [source.id, source]));

test("el permiso del propietario incluye todas las categorías solicitadas como referencia", () => {
  const expected = [
    "texts",
    "written-corpora",
    "dictionaries",
    "lexicons",
    "glossaries",
    "terminologies",
    "translations",
    "parallel-texts",
    "transcripts",
    "transcriptions",
    "annotations",
    "pretrained-model-documentation",
    "pretrained-model-weights-for-reference-only",
    "third-party-derived-resources-for-reference-only",
    "linguistic-profiles-for-reference-only"
  ];
  assert.equal(permission.status, "active");
  assert.equal(permission.decisionId, "OWNER-AUTH-EXT-CORPUS-2026-12-02");
  for (const resource of expected) {
    assert.ok(permission.authorizedResourceKinds.includes(resource), "falta categoría autorizada como referencia: " + resource);
  }
  assert.match(permissionText, /únicamente como referencia lícita/u);
  assert.match(permissionText, /desarrollo independiente/u);
  assert.match(permissionText, /Transcripciones/u);
  assert.match(permissionText, /Modelos y pesos preentrenados/u);
  assert.match(permissionText, /Recursos derivados y perfiles lingüísticos de terceros/u);
});

test("la autorización no permite copiar, entrenar, ajustar, redistribuir ni integrar materiales de terceros", () => {
  assert.deepEqual(permission.allowedUses, [
    "lawful-reference-consultation",
    "reading-and-study",
    "general-linguistic-pattern-observation",
    "source-comparison",
    "independent-original-development",
    "internal-evaluation-of-project-owned-components"
  ]);
  assert.equal(permission.internalReferenceAllowed, true);
  assert.equal(permission.copyingAllowed, false);
  assert.equal(permission.reproductionAllowed, false);
  assert.equal(permission.adaptationAllowed, false);
  assert.equal(permission.trainingAllowed, false);
  assert.equal(permission.fineTuningAllowed, false);
  assert.equal(permission.productIntegrationAllowed, false);
  assert.equal(permission.redistributionAllowed, false);
  assert.equal(permission.publicationAllowed, false);
  assert.equal(permission.thirdPartyPretrainedWeightsAllowed, false);
  assert.equal(permission.thirdPartyPretrainedWeightsReferenceAllowed, true);
  assert.equal(permission.derivedResourcesAndLinguisticProfilesAllowed, false);
  assert.equal(permission.derivedResourcesAndLinguisticProfilesReferenceOnly, true);
  assert.equal(permission.independentlyDevelopedResourcesAllowed, true);
  assert.equal(permission.ownershipClaimAllowed, false);
  assert.equal(permission.provenanceRequired, true);
  assert.equal(permission.noRepeatOwnerApprovalForCompatibleResources, true);
  assert.doesNotMatch(JSON.stringify(permission.allowedUses), /training|fine.?tuning|product-integration|redistribution/u);
});

test("CC0, dominio público y licencias Creative Commons no amplían el permiso interno", () => {
  for (const key of ["CC0-1.0", "CC0 1.0", "public-domain-verified", "CC-BY", "CC-BY-SA", "CC-BY-NC", "CC-BY-ND"]) {
    assert.match(permission.licenseRules[key], /reference-only/u);
  }
  assert.match(permissionText, /CC0 y dominio público se pueden consultar como referencia/u);
  assert.match(permissionText, /no sustituye el permiso del titular/u);
  assert.match(permissionText, /No eludir controles técnicos/u);
});

test("el registro identifica Tatoeba y Common Voice como catálogos de referencia, no como pipelines autorizados", () => {
  for (const id of ["tatoeba", "mozilla-common-voice"]) {
    const source = sources.get(id);
    assert.ok(source, "falta fuente " + id);
    assert.match(source.status, /reference-catalog-only/u);
    assert.equal(source.projectOwnerTrainingAllowed, false);
    assert.equal(source.trainingLicensePolicy.projectOwnerTrainingAllowed, false);
    assert.ok(source.projectOwnerAuthorizedUses.includes("lawful-reference-consultation"));
    assert.ok(!source.projectOwnerAuthorizedUses.includes("training"));
    assert.match(source.trainingLicensePolicy.adapterStatus, /SUSPENDED/u);
  }
});

test("las tres áreas y los agentes reciben la misma instrucción de referencia-only", () => {
  for (const text of [agentText, rootReadme, area1Readme, area2Readme, area3Readme, area1Policy]) {
    assert.match(text, /referencia/u);
    assert.match(text, /independiente/u);
    assert.doesNotMatch(text, /permite incorporar al producto textos, corpus/iu);
  }
  assert.match(agentText, /No copiar/u);
  assert.match(rootReadme, /No copiar/u);
  assert.match(area2Readme, /no se importa, copia, entrena/u);
  assert.match(area3Readme, /no se copian, entrenan ni incorporan/iu);
});

test("los ejecutores externos bloquean adquisición, importación y entrenamiento real", () => {
  assert.match(tatoebaImporter, /assertExternalCorpusOperationDisabled\("acquire-tatoeba-corpus\.mjs"\)/u);
  assert.match(tatoebaImporter, /assertExternalCorpusOperationDisabled\("acquire-tatoeba-corpus\.mjs"\)/u);
  assert.match(commonVoiceImporter, /assertExternalCorpusOperationDisabled\("import-common-voice-transcripts\.mjs"\)/u);
  assert.match(commonVoiceArchiveImporter, /assertExternalCorpusOperationDisabled\("import-common-voice-archives\.mjs"\)/u);
  assert.match(commonVoiceDownloader, /assertExternalCorpusOperationDisabled\("download-and-import-common-voice"\)/u);
  assert.match(area2ExternalImporter, /DISABLED: the current owner permission allows lawful reference consultation/u);
  assert.match(trainingWorkflow, /if: false/u);
  assert.match(windowsLauncher, /OPERACION BLOQUEADA POR LA POLITICA VIGENTE/u);
});

test("la excepción CC0 de pruebas en memoria anterior está supersedida", () => {
  assert.equal(registry.testOnlyAuthorization.status, "superseded-by-reference-only-policy");
  assert.deepEqual(registry.testOnlyAuthorization.acceptedLicenses, []);
  assert.equal(registry.testOnlyAuthorization.externalDownloadAllowed, false);
  assert.equal(registry.testOnlyAuthorization.externalImportAllowed, false);
  assert.equal(registry.testOnlyAuthorization.inMemoryExternalTextTestsAllowed, false);
  assert.match(registry.testOnlyAuthorization.scope, /superseded by the latest owner instruction/u);
  assert.match(permissionText, /La excepción anterior del adaptador CC0 de pruebas en memoria queda revocada/u);
});

test("el catálogo de referencia es legible sin habilitar entrenamiento", async () => {
  const { registry, tatoeba } = await loadSourceRegistry();
  assert.equal(registry.projectOwnerAuthorization.currentPolicyId, "OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03");
  assert.equal(registry.projectOwnerAuthorization.internalReferenceAllowed, true);
  assert.equal(registry.projectOwnerAuthorization.trainingAllowed, false);
  assert.equal(tatoeba.trainingAuthorized, false);
  assert.equal(tatoeba.productIncorporationAuthorized, false);
});

test("el CLI operativo de Tatoeba rechaza incluso el dry-run bajo la política vigente", () => {
  const script = path.join(AREA_DIRECTORY, "scripts", "acquire-tatoeba-corpus.mjs");
  const result = spawnSync(process.execPath, [script, "--languages=en", "--dry-run"], {
    encoding: "utf8",
    timeout: 5000
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /BLOCKED BY PROJECT POLICY/u);
});
