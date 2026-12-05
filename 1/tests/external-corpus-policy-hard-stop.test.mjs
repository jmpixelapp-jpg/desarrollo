import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { assertExternalCorpusOperationDisabled, EXTERNAL_CORPUS_POLICY_ID } from "../scripts/external-corpus-policy.mjs";
import { loadSourceRegistry } from "../scripts/acquire-tatoeba-corpus.mjs";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

const LICENSED_TATOEBA_OPERATIONS = [
  "acquire-tatoeba-corpus.mjs",
  "audit-tatoeba-corpus.mjs",
  "prepare-private-external-training-data.mjs",
  "audit-external-corpus-quality.mjs",
  "prepare-external-training-manifest.mjs",
  "read-external-training-manifest.mjs",
  "train-character-ngram-profiles.mjs",
  "prepare-and-train-external-corpus-profiles.mjs"
];

test("the owner policy allows only the Tatoeba pipeline with per-record CC0/CC BY checks", async () => {
  assert.equal(EXTERNAL_CORPUS_POLICY_ID, "OWNER-LICENSED-EXTERNAL-DATA-2026-12-04");
  for (const operation of LICENSED_TATOEBA_OPERATIONS) {
    assert.doesNotThrow(() => assertExternalCorpusOperationDisabled(operation), operation);
  }
  for (const operation of [
    "acquire-cldr-reference-data.mjs",
    "import-common-voice-transcripts.mjs",
    "import-common-voice-batch.mjs",
    "download-and-import-common-voice.mjs",
    "prepare-ud-word-segmentation-profiles.mjs",
    "prepare-wikisource-training-corpus.mjs",
    "unknown-third-party-ingestion.mjs"
  ]) {
    assert.throws(() => assertExternalCorpusOperationDisabled(operation), { code: "EXTERNAL_CORPUS_OPERATION_DISABLED" });
  }
});

test("Tatoeba registry explicitly permits only CC0 1.0 and CC BY 2.0 FR for text", async () => {
  const { registry, tatoeba } = await loadSourceRegistry();
  assert.equal(registry.authorization.currentPolicyId, "OWNER-LICENSED-EXTERNAL-DATA-2026-12-04");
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

test("authorized Area 1 workflow can run and still publishes aggregate metadata only", async () => {
  const training = await read("../../.github/workflows/area-1-authorized-corpus-training.yml");
  assert.match(training, /RUNTIME-30 — authorized external corpus linguistic training/u);
  assert.doesNotMatch(training, /train-linguistic-profiles:\s*\n\s+if: false/u);
  assert.match(training, /cc0_only/u);
  assert.match(training, /CC BY/u);
  assert.match(training, /Publish aggregate results only; do not upload corpora or model files/u);
  assert.match(training, /Corpus\/modelos subidos como artefactos: no/u);
});

test("historical Area 2 external corpora remain disabled until their own license-aware adapters are reviewed", async () => {
  const area2 = await read("../../.github/workflows/area2-external-corpus-intake.yml");
  assert.match(area2, /acquire-tatoeba-cc0:\s*\n\s+name:[^\n]*\n\s+if: false/u);
  const guard = await read("../scripts/external-corpus-policy-block.mjs");
  assert.match(guard, /OWNER-LICENSED-EXTERNAL-DATA-2026-12-04/u);
  assert.match(guard, /no license-aware source manifest was supplied/u);
});

test("Windows legacy launchers remain blocked until migrated to the licensed pipeline", async () => {
  for (const path of ["../ENTRENAR_30_IDIOMAS.bat", "../ADQUIRIR_30_IDIOMAS.bat", "../REINTENTAR_UD_30_IDIOMAS.bat", "../VERIFICAR_TATOEBA_30.bat"]) {
    const launcher = await read(path);
    assert.match(launcher, /exit \/b 9/u);
    assert.doesNotMatch(launcher, /npm |node /iu);
  }
  const powershell = await read("../scripts/prepare-private-training-data.ps1");
  assert.match(powershell, /exit 9/u);
  assert.doesNotMatch(powershell, /npm |Invoke-WebRequest|Invoke-RestMethod/u);
});

test("Tatoeba acquisition code preserves attribution and excludes unknown/problem licenses", async () => {
  const source = await read("../scripts/acquire-tatoeba-corpus.mjs");
  assert.match(source, /CC0 1\.0/u);
  assert.match(source, /CC BY 2\.0 FR/u);
  assert.match(source, /preserve contributor attribution/u);
  assert.match(source, /license-not-allowed/u);
  assert.match(source, /attributionRequired/u);
  assert.match(source, /const ALLOWED_LICENSES = Object.freeze/u);
  assert.match(source, /CC BY 2\\.0 FR/u);
});

test("external training manifest reader validates per-record source, license, language, split and hashes", async () => {
  const reader = await read("../scripts/read-external-training-manifest.mjs");
  assert.match(reader, /TATOEBA_LICENSES/u);
  assert.match(reader, /fileSha256/u);
  assert.match(reader, /record\.licenseUrl/u);
  assert.match(reader, /record\.attributionRequired/u);
  assert.match(reader, /split !== "train"/u);
  assert.match(reader, /sourceLanguageCode/u);
});
