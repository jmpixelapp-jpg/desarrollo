import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import { fileURLToPath } from "node:url";
import path from "node:path";
import {
  loadSourceRegistry,
  normalizeTatoebaSentence,
  parseOptions
} from "../scripts/acquire-tatoeba-corpus.mjs";

const AREA_DIRECTORY = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROOT_DIRECTORY = path.resolve(AREA_DIRECTORY, "..");

const [permissionText, agentText, registryText, readmeText, acquisitionCli, preparationCli, trainingCli, trainingWorkflow, commonVoiceImport, commonVoiceBatch, commonVoiceArchive, commonVoiceCatalogText] =
  await Promise.all([
    readFile(path.join(ROOT_DIRECTORY, "PROJECT_PERMISSIONS.md"), "utf8"),
    readFile(path.join(ROOT_DIRECTORY, "AGENTS.md"), "utf8"),
    readFile(path.join(AREA_DIRECTORY, "data/external-corpus/sources.json"), "utf8"),
    readFile(path.join(ROOT_DIRECTORY, "README.md"), "utf8"),
    readFile(path.join(AREA_DIRECTORY, "scripts/acquire-tatoeba-corpus.mjs"), "utf8"),
    readFile(path.join(AREA_DIRECTORY, "scripts/prepare-private-external-training-data.mjs"), "utf8"),
    readFile(path.join(AREA_DIRECTORY, "scripts/prepare-and-train-external-corpus-profiles.mjs"), "utf8"),
    readFile(path.join(ROOT_DIRECTORY, ".github/workflows/area-1-authorized-corpus-training.yml"), "utf8"),
    readFile(path.join(AREA_DIRECTORY, "scripts/import-common-voice-transcripts.mjs"), "utf8"),
    readFile(path.join(AREA_DIRECTORY, "scripts/import-common-voice-batch.mjs"), "utf8"),
    readFile(path.join(AREA_DIRECTORY, "scripts/extract-common-voice-train-from-archive.mjs"), "utf8"),
    readFile(path.join(AREA_DIRECTORY, "data/external-corpus/common-voice-v27-availability.json"), "utf8")
  ]);

const registry = JSON.parse(registryText);
const authorization = registry.projectOwnerAuthorization;
const tatoeba = registry.sources.find((source) => source.id === "tatoeba");

test("el permiso permanente del propietario autoriza entrenamiento lingüístico externo para los 30 idiomas", () => {
  assert.equal(authorization.decisionId, "OWNER-AUTH-EXT-CORPUS-2026-12-02");
  assert.equal(authorization.status, "active");
  for (const use of ["acquisition", "quality-audit", "cleaning-and-normalization", "training", "evaluation", "functional-testing"]) {
    assert.ok(authorization.allowedUses.includes(use), "falta uso autorizado: " + use);
  }
  assert.equal(authorization.dataOnly, true);
  assert.equal(authorization.thirdPartySourceCodeAllowed, false);
  assert.equal(authorization.thirdPartySoftwareOrRuntimeAllowed, false);
  assert.equal(authorization.thirdPartyPretrainedWeightsAllowed, false);
  assert.equal(authorization.ownershipClaimAllowed, false);
  assert.equal(authorization.provenanceRequired, true);
});

test("CC0 y CC BY están habilitadas; las restricciones incompatibles siguen bloqueadas", () => {
  assert.equal(authorization.licenseRules["CC0 1.0"], "allowed");
  assert.equal(authorization.licenseRules["public-domain-verified"], "allowed-with-evidence");
  assert.match(authorization.licenseRules["CC-BY"], /attribution/u);
  assert.match(authorization.licenseRules["CC-BY-SA"], /blocked/u);
  assert.match(authorization.licenseRules["CC-BY-NC"], /excluded/u);
  assert.match(authorization.licenseRules["CC-BY-ND"], /excluded/u);
  assert.match(authorization.licenseRules["unknown-or-unverified"], /blocked/u);
});

test("el permiso general no se reduce al adaptador local de pruebas CC0", () => {
  assert.equal(registry.testOnlyAuthorization.purpose, "runtime-functional-tests-only");
  assert.equal(registry.testOnlyAuthorization.modelTrainingAllowed, false);
  assert.match(registry.testOnlyAuthorization.scope, /no restringe el permiso general|does not restrict project-level training/iu);
  assert.match(permissionText, /No volver a interpretar el permiso como “solo pruebas”/u);
  assert.match(agentText, /No limitar el permiso general a pruebas/u);
  assert.match(readmeText, /El uso de corpus lingüísticos externos sí está autorizado/u);
});

test("Tatoeba registra CC0 y CC BY para usos lingüísticos con atribución", () => {
  assert.ok(tatoeba.licensesAllowed.includes("CC0 1.0"));
  assert.ok(tatoeba.licensesAllowed.includes("CC BY 2.0 FR"));
  assert.ok(tatoeba.projectOwnerAuthorizedUses.includes("training"));
  assert.ok(tatoeba.trainingLicensePolicy.requirements.includes("preserve contributor attribution for CC BY 2.0 FR"));
});

test("Common Voice 27.0 aporta CC0 verificado para cubrir las brechas de Tatoeba", () => {
  const commonVoice = registry.sources.find((source) => source.id === "mozilla-common-voice");
  const catalog = JSON.parse(commonVoiceCatalogText);
  assert.equal(commonVoice.license, "CC0-1.0");
  assert.ok(commonVoice.projectOwnerAuthorizedUses.includes("training"));
  assert.ok(commonVoice.trainingLicensePolicy.allowed.includes("CC0-1.0"));
  assert.equal(catalog.release, "27.0");
  assert.equal(catalog.license, "CC0-1.0");
  assert.equal(catalog.verifiedPackageMatchCount, 27);
  assert.equal(catalog.packages.length, 27);
  for (const language of ["ko", "ur", "tr", "fa", "id", "vi", "el", "ro", "th", "ta"]) {
    assert.ok(catalog.packages.some((item) => item.languageBase === language), "falta paquete de " + language);
  }
  assert.match(commonVoiceImport, /Solo se admite CC0-1\.0/u);
  assert.match(commonVoiceImport, /ownerAuthorization\.allowedUses.*training|allowedUses\?\.includes\("training"\)/u);
  assert.equal((commonVoiceImport.match(/const ownerAuthorization =/gu) ?? []).length, 1);
  assert.match(commonVoiceImport, /speaker identifiers intentionally discarded/u);
  assert.match(commonVoiceBatch, /common-voice-v27-intake-manifest/u);
  assert.match(commonVoiceArchive, /train\.tsv/u);
  for (const cli of [commonVoiceImport, commonVoiceBatch, commonVoiceArchive]) {
    assert.doesNotMatch(cli, /DESACTIVADO: .*Common Voice/u);
    assert.match(cli, /main\(\)/u);
  }
});

test("la CLI conserva y emite atribución para cada registro CC BY", () => {
  const language = { base: "en", name: "English", iso639_3: "eng" };
  const queryUrl = buildQueryUrlForTest();
  const result = normalizeTatoebaSentence({
    id: 9384756,
    text: "A sentence used for a licensing regression test.",
    lang: "eng",
    license: "CC BY 2.0 FR",
    is_unapproved: false,
    owner: "Example Contributor"
  }, language, "2026-12-04T00:00:00.000Z", queryUrl);
  assert.equal(result.reason, null);
  assert.equal(result.record.license, "CC BY 2.0 FR");
  assert.equal(result.record.attributionRequired, true);
  assert.match(result.record.attributionText, /Example Contributor/u);
  assert.match(result.record.attributionText, /https:\/\/tatoeba\.org/u);
  assert.match(result.record.attributionText, /creativecommons\.org/u);
  assert.equal(result.record.trainingPurpose, "model-training-only");
});

test("la CLI Tatoeba habilita CC0 y CC BY por defecto y permite restringir a CC0", () => {
  assert.deepEqual(parseOptions(["--dry-run"]).licenses, ["CC0 1.0", "CC BY 2.0 FR"]);
  assert.deepEqual(parseOptions(["--dry-run", "--cc0-only"]).licenses, ["CC0 1.0"]);
});

test("los puntos de entrada de adquisición, preparación y entrenamiento están operativos", () => {
  assert.match(acquisitionCli, /main\(\)\.catch/u);
  assert.match(preparationCli, /main\(\)\.catch/u);
  assert.match(trainingCli, /main\(\)\.catch/u);
  assert.doesNotMatch(acquisitionCli, /DESACTIVADO: esta CLI histórica/u);
  assert.doesNotMatch(preparationCli, /solo se permite el preflight de lectura existente/u);
  assert.doesNotMatch(trainingCli, /DESACTIVADO: el entrenamiento con corpus externo/u);
  assert.match(trainingWorkflow, /prepare-and-train-external-corpus-profiles\.mjs/u);
  assert.match(trainingWorkflow, /live-authorized-linguistic-training-30/u);
  assert.doesNotMatch(trainingWorkflow, /upload-artifact/u);
});

function buildQueryUrlForTest() {
  return "https://api.tatoeba.org/v1/sentences?lang=eng&license=CC%20BY%202.0%20FR";
}

test("el ejecutor bloquea registros sin permiso global o sin licencia y atribución registradas", async () => {
  const loaded = await loadSourceRegistry();
  const directory = await mkdtemp(path.join(os.tmpdir(), "owner-corpus-authorization-"));
  try {
    const missingPermission = structuredClone(loaded.registry);
    delete missingPermission.projectOwnerAuthorization;
    const missingPermissionPath = path.join(directory, "missing-permission.json");
    await writeFile(missingPermissionPath, JSON.stringify(missingPermission), "utf8");
    await assert.rejects(
      () => loadSourceRegistry(missingPermissionPath),
      /permiso permanente y verificable del propietario/u
    );

    const missingAttribution = structuredClone(loaded.registry);
    missingAttribution.sources.find((source) => source.id === "tatoeba")
      .trainingLicensePolicy.requirements = [];
    const missingAttributionPath = path.join(directory, "missing-attribution.json");
    await writeFile(missingAttributionPath, JSON.stringify(missingAttribution), "utf8");
    await assert.rejects(
      () => loadSourceRegistry(missingAttributionPath),
      /falta la obligación de preservar atribución/u
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
