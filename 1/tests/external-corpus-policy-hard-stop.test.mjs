import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { assertExternalCorpusOperationDisabled, EXTERNAL_CORPUS_POLICY_ID } from "../scripts/external-corpus-policy.mjs";
import { loadSourceRegistry } from "../scripts/acquire-tatoeba-corpus.mjs";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const LICENSED_TATOEBA_OPERATIONS = [
  "acquire-tatoeba-corpus.mjs", "audit-tatoeba-corpus.mjs",
  "prepare-private-external-training-data.mjs", "audit-external-corpus-quality.mjs",
  "prepare-external-training-manifest.mjs", "read-external-training-manifest.mjs",
  "train-character-ngram-profiles.mjs", "prepare-and-train-external-corpus-profiles.mjs"
];
const UNREVIEWED_OPERATIONS = [
  "import-common-voice-transcripts.mjs", "acquire-cldr-reference-data.mjs",
  "import-common-voice-batch.mjs", "download-and-import-common-voice.mjs",
  "prepare-ud-word-segmentation-profiles.mjs", "prepare-wikisource-training-corpus.mjs",
  "unknown-third-party-ingestion.mjs"
];

test("the licensed-source owner policy allowlists only the reviewed Tatoeba adapter", () => {
  assert.equal(EXTERNAL_CORPUS_POLICY_ID, "OWNER-LICENSED-EXTERNAL-DATA-2026-12-04");
  for (const operation of LICENSED_TATOEBA_OPERATIONS) {
    assert.doesNotThrow(() => assertExternalCorpusOperationDisabled(operation), operation);
  }
  for (const operation of UNREVIEWED_OPERATIONS) {
    assert.throws(() => assertExternalCorpusOperationDisabled(operation), {
      code: "EXTERNAL_CORPUS_OPERATION_DISABLED"
    });
  }
});

test("Tatoeba registry exposes only the per-sentence CC0/CC BY source-specific scope", async () => {
  const { registry, tatoeba } = await loadSourceRegistry();
  assert.equal(registry.authorization.currentPolicyId, "OWNER-LICENSED-EXTERNAL-DATA-2026-12-04");
  assert.equal(registry.authorization.externalDownloadAllowed, true);
  assert.equal(registry.authorization.externalImportAllowed, true);
  assert.equal(registry.authorization.trainingAllowed, true);
  assert.equal(registry.authorization.evaluationAllowed, true);
  assert.equal(registry.authorization.productIncorporationAuthorized, false);
  assert.equal(registry.authorization.redistributionAllowed, false);
  assert.deepEqual(tatoeba.licensesAllowed, ["CC0 1.0", "CC BY 2.0 FR"]);
  assert.deepEqual(tatoeba.trainingLicensePolicy.allowed, ["CC0 1.0", "CC BY 2.0 FR"]);
  assert.equal(tatoeba.projectOwnerTrainingAllowed, true);
  assert.match(tatoeba.trainingLicensePolicy.adapterStatus, /ACTIVE/u);
  assert.equal(tatoeba.audioIncluded, false);
  assert.equal(tatoeba.languageCodes.length, 30);
});

test("package scripts expose the source-specific Tatoeba pipeline and keep unrelated sources blocked", async () => {
  const area1 = JSON.parse(await read("../package.json"));
  assert.match(area1.scripts["acquire:tatoeba"], /acquire-tatoeba-corpus\.mjs/u);
  assert.match(area1.scripts["prepare:external-training-data"], /prepare-private-external-training-data\.mjs/u);
  assert.match(area1.scripts["audit:external-corpus-quality"], /audit-external-corpus-quality\.mjs/u);
  assert.match(area1.scripts["train:authorized-external-corpus"], /prepare-and-train-external-corpus-profiles\.mjs/u);
  assert.match(area1.scripts["prepare:and-train:external-profiles"], /prepare-and-train-external-corpus-profiles\.mjs/u);
  assert.match(area1.scripts["import:common-voice"], /external-corpus-policy-block\.mjs/u);
});

test("Area 1 CI verifies regressions without unexpectedly acquiring external corpora", async () => {
  const workflow = await read("../../.github/workflows/area-1-authorized-corpus-training.yml");
  assert.match(workflow, /no corpus acquisition/u);
  assert.match(workflow, /Type-check, compile and run all Area 1 regressions/u);
  assert.match(workflow, /Verify no corpus acquisition is invoked by this workflow/u);
  assert.doesNotMatch(workflow, /workflow_dispatch:/u);
  assert.doesNotMatch(workflow, /acquire-tatoeba-corpus\.mjs|prepare-and-train-external-corpus-profiles\.mjs/u);
});

test("legacy Area 2 generic intake remains disabled pending its own source-specific adapter", async () => {
  const area2 = await read("../../.github/workflows/area2-external-corpus-intake.yml");
  assert.match(area2, /acquire-tatoeba-cc0:\s*\n\s+name:[^\n]*\n\s+if: false/u);
  const guard = await read("../scripts/external-corpus-policy-block.mjs");
  assert.match(guard, /OWNER-LICENSED-EXTERNAL-DATA-2026-12-04/u);
  assert.match(guard, /no approved source-specific license-aware adapter/u);
});

test("Windows legacy launchers stop until migrated to a reviewed license-aware workflow", async () => {
  for (const path of ["../ENTRENAR_30_IDIOMAS.bat", "../ADQUIRIR_30_IDIOMAS.bat", "../REINTENTAR_UD_30_IDIOMAS.bat", "../VERIFICAR_TATOEBA_30.bat"]) {
    const launcher = await read(path);
    assert.match(launcher, /exit \/b 9/u);
    assert.doesNotMatch(launcher, /npm |node /iu);
  }
  const powershell = await read("../scripts/prepare-private-training-data.ps1");
  assert.match(powershell, /exit 9/u);
  assert.doesNotMatch(powershell, /npm |Invoke-WebRequest|Invoke-RestMethod/u);
});

test("Tatoeba acquisition entrypoint checks the allowlist before invoking the network-capable runner", async () => {
  const source = await read("../scripts/acquire-tatoeba-corpus.mjs");
  assert.match(source, /assertExternalCorpusOperationDisabled/u);
  assert.doesNotThrow(() => assertExternalCorpusOperationDisabled("acquire-tatoeba-corpus.mjs"));
  const main = source.indexOf("async function main()");
  const guard = source.indexOf('assertExternalCorpusOperationDisabled("acquire-tatoeba-corpus.mjs")', main);
  const run = source.indexOf("runAcquisition(options", main);
  assert.ok(main >= 0 && guard > main && run > guard, "the source-specific allowlist check must precede acquisition");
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
