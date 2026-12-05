import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { assertExternalCorpusOperationDisabled, EXTERNAL_CORPUS_POLICY_ID } from "../scripts/external-corpus-policy.mjs";
import { loadSourceRegistry } from "../scripts/acquire-tatoeba-corpus.mjs";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

const EXTERNAL_CORPUS_OPERATIONS = [
  "acquire-tatoeba-corpus.mjs", "audit-tatoeba-corpus.mjs",
  "prepare-private-external-training-data.mjs", "audit-external-corpus-quality.mjs",
  "prepare-external-training-manifest.mjs", "read-external-training-manifest.mjs",
  "train-character-ngram-profiles.mjs", "prepare-and-train-external-corpus-profiles.mjs",
  "import-common-voice-transcripts.mjs", "acquire-cldr-reference-data.mjs"
];

test("the reference-only owner policy blocks every external corpus operation", async () => {
  assert.equal(EXTERNAL_CORPUS_POLICY_ID, "OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03");
  for (const operation of [...EXTERNAL_CORPUS_OPERATIONS,
    "import-common-voice-batch.mjs", "download-and-import-common-voice.mjs",
    "prepare-ud-word-segmentation-profiles.mjs", "prepare-wikisource-training-corpus.mjs",
    "unknown-third-party-ingestion.mjs"
  ]) {
    assert.throws(() => assertExternalCorpusOperationDisabled(operation), {
      code: "EXTERNAL_CORPUS_OPERATION_DISABLED"
    });
  }
});

test("Tatoeba registry suspends all corpus use under the reference-only policy", async () => {
  const { registry, tatoeba } = await loadSourceRegistry();
  assert.equal(registry.authorization.currentPolicyId, "OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03");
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
  assert.ok(tatoeba.trainingLicensePolicy.requirements.includes("preserve contributor attribution for CC BY 2.0 FR"));
  assert.equal(tatoeba.languageCodes.length, 30);
});

test("package scripts expose the licensed Tatoeba pipeline and keep unrelated sources blocked", async () => {
  const area1 = JSON.parse(await read("../package.json"));
  assert.match(area1.scripts["acquire:tatoeba"], /acquire-tatoeba-corpus\.mjs/u);
  assert.match(area1.scripts["prepare:external-training-data"], /prepare-private-external-training-data\.mjs/u);
  assert.match(area1.scripts["audit:external-corpus-quality"], /audit-external-corpus-quality\.mjs/u);
  assert.match(area1.scripts["train:character-ngram-profiles"], /train-character-ngram-profiles\.mjs/u);
  assert.match(area1.scripts["prepare:and-train:external-profiles"], /prepare-and-train-external-corpus-profiles\.mjs/u);
  assert.match(area1.scripts["acquire:cldr-reference"], /external-corpus-policy-block\.mjs/u);
  assert.match(area1.scripts["import:common-voice"], /external-corpus-policy-block\.mjs/u);
});

test("Area 1 CI verifies regressions without acquiring or training on external corpora", async () => {
  const workflow = await read("../../.github/workflows/area-1-authorized-corpus-training.yml");
  assert.match(workflow, /no corpus acquisition/u);
  assert.match(workflow, /Type-check, compile and run all Area 1 regressions/u);
  assert.match(workflow, /Verify no corpus acquisition is invoked by this workflow/u);
  assert.doesNotMatch(workflow, /workflow_dispatch:/u);
  assert.doesNotMatch(workflow, /acquire-tatoeba-corpus\\.mjs|prepare-and-train-external-corpus-profiles\\.mjs/u);
});

test("legacy Area 2 Tatoeba intake remains disabled pending its own adapter review", async () => {
  const area2 = await read("../../.github/workflows/area2-external-corpus-intake.yml");
  assert.match(area2, /acquire-tatoeba-cc0:\s*\n\s+name:[^\n]*\n\s+if: false/u);
  const guard = await read("../scripts/external-corpus-policy-block.mjs");
  assert.match(guard, /OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03/u);
  assert.match(guard, /no license-aware source manifest was supplied/u);
});

test("Windows legacy launchers stop until migrated to the license-aware workflow", async () => {
  for (const path of ["../ENTRENAR_30_IDIOMAS.bat", "../ADQUIRIR_30_IDIOMAS.bat", "../REINTENTAR_UD_30_IDIOMAS.bat", "../VERIFICAR_TATOEBA_30.bat"]) {
    const launcher = await read(path);
    assert.match(launcher, /exit \/b 9/u);
    assert.doesNotMatch(launcher, /npm |node /iu);
  }
  const powershell = await read("../scripts/prepare-private-training-data.ps1");
  assert.match(powershell, /exit 9/u);
  assert.doesNotMatch(powershell, /npm |Invoke-WebRequest|Invoke-RestMethod/u);
});

test("Tatoeba acquisition code enforces per-sentence licenses and attribution", async () => {
  const source = await read("../scripts/acquire-tatoeba-corpus.mjs");
  assert.match(source, /const ALLOWED_LICENSES = Object\.freeze/u);
  assert.match(source, /CC0 1\.0/u);
  assert.match(source, /CC BY 2\.0 FR/u);
  assert.match(source, /preserve contributor attribution/u);
  assert.match(source, /license-not-allowed/u);
  assert.match(source, /attributionRequired/u);
});

test("external training manifest reader validates source, license, language, split and hashes", async () => {
  const reader = await read("../scripts/read-external-training-manifest.mjs");
  assert.match(reader, /TATOEBA_LICENSES/u);
  assert.match(reader, /fileSha256/u);
  assert.match(reader, /record\.licenseUrl/u);
  assert.match(reader, /record\.attributionRequired/u);
  assert.match(reader, /split !== "train"/u);
  assert.match(reader, /sourceLanguageCode/u);
});
