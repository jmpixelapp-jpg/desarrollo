import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { assertExternalCorpusOperationDisabled, EXTERNAL_CORPUS_POLICY_ID, LEGACY_REFERENCE_ONLY_POLICY_ID } from "../scripts/external-corpus-policy.mjs";
import { loadSourceRegistry } from "../scripts/acquire-tatoeba-corpus.mjs";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("owner permission enables the dedicated literature trainer while generic adapters remain blocked", () => {
  assert.equal(EXTERNAL_CORPUS_POLICY_ID, "OWNER-CC0-PD-TRAINING-2026-12-05");
  assert.equal(LEGACY_REFERENCE_ONLY_POLICY_ID, "OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03");
  for (const operation of [
    "acquire-tatoeba-corpus.mjs","audit-tatoeba-corpus.mjs",
    "prepare-private-external-training-data.mjs","train-character-ngram-profiles.mjs",
    "prepare-and-train-external-corpus-profiles.mjs","import-common-voice-transcripts.mjs",
    "prepare-ud-word-segmentation-profiles.mjs"
  ]) assert.throws(() => assertExternalCorpusOperationDisabled(operation), { code:"EXTERNAL_CORPUS_OPERATION_DISABLED" });
});

test("the historical Tatoeba registry remains independently suspended", async () => {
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
  assert.equal(tatoeba.languageCodes.length, 30);
});

test("the dedicated real-text workflow trains every individually verified registry work and never uploads source texts", async () => {
  const workflow = await read("../../.github/workflows/area-1-runtime30-licensed-literature-training.yml");
  assert.match(workflow, /acquire all individually verified CC0\/public-domain works and train all own engines/u);
  assert.match(workflow, /train:approved-literature-runtime30/u);
  assert.doesNotMatch(workflow, /upload-artifact|source text.*upload|raw-text.*artifact/u);
  assert.match(workflow, /rm -rf "\$TEMP_TRAINING_DIR"/u);
});

test("legacy Windows launchers stay stopped", async () => {
  for (const path of ["../ENTRENAR_30_IDIOMAS.bat","../ADQUIRIR_30_IDIOMAS.bat","../REINTENTAR_UD_30_IDIOMAS.bat","../VERIFICAR_TATOEBA_30.bat"]) {
    const launcher = await read(path);
    assert.match(launcher, /exit \/b 9/u);
    assert.doesNotMatch(launcher, /npm |node /iu);
  }
});
