import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  assertLicensedTrainingSource,
  assertExternalCorpusOperationDisabled,
  EXTERNAL_CORPUS_POLICY_ID,
  LEGACY_REFERENCE_ONLY_POLICY_ID
} from "../scripts/external-corpus-policy.mjs";

test("owner permission is reference-only and explicitly excludes external corpus use", async () => {
  const permission = await readFile(new URL("../../PROJECT_PERMISSIONS.md", import.meta.url), "utf8");
  const agent = await readFile(new URL("../../AGENTS.md", import.meta.url), "utf8");
  assert.equal(EXTERNAL_CORPUS_POLICY_ID, "OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03");
  assert.equal(LEGACY_REFERENCE_ONLY_POLICY_ID, EXTERNAL_CORPUS_POLICY_ID);
  for (const document of [permission, agent]) {
    assert.match(document, /OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03/u);
    assert.match(document, /consulta.*referencia/iu);
    assert.match(document, /No autoriza.*descargar.*importar.*copiar.*almacenar.*procesar/isu);
  }
  assert.match(permission, /NO autoriza.*evaluación.*entrenamiento/isu);
});

test("CC0 and public-domain labels do not authorize external corpus acquisition or training", () => {
  for (const source of [
    {sourceId:"cc0-sample",sourceType:"cc0",collectionLicense:"CC0-1.0"},
    {sourceId:"public-domain-sample",sourceType:"public-domain",workLicense:"Public domain"}
  ]) {
    assert.throws(() => assertLicensedTrainingSource(source), {
      code:"EXTERNAL_CORPUS_OPERATION_DISABLED"
    });
  }
});

test("all third-party corpus operations fail closed", () => {
  for (const operation of [
    "acquire-tatoeba-corpus.mjs",
    "prepare-private-external-training-data.mjs",
    "train-character-ngram-profiles.mjs",
    "prepare-and-train-external-corpus-profiles.mjs",
    "import-common-voice-transcripts.mjs",
    "prepare-ud-word-segmentation-profiles.mjs",
    "evaluate-litbank-sample.mjs",
    "evaluate-storysparkqa-sample.mjs"
  ]) {
    assert.throws(() => assertExternalCorpusOperationDisabled(operation), {
      code:"EXTERNAL_CORPUS_OPERATION_DISABLED"
    });
  }
});
