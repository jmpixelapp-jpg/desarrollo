import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  assertLicensedTrainingSource,
  assertExternalCorpusOperationDisabled,
  EXTERNAL_CORPUS_POLICY_ID,
  LEGACY_REFERENCE_ONLY_POLICY_ID
} from "../scripts/external-corpus-policy.mjs";

test("owner permission authorizes human corpora for DATA-30 and COMPRENSIÓN-30 validation", async () => {
  const permission = await readFile(new URL("../../PROJECT_PERMISSIONS.md", import.meta.url), "utf8");
  const agent = await readFile(new URL("../../AGENTS.md", import.meta.url), "utf8");
  assert.equal(EXTERNAL_CORPUS_POLICY_ID, "OWNER-AUTHORIZED-HUMAN-CORPUS-DATA30-2026-12-05");
  assert.equal(LEGACY_REFERENCE_ONLY_POLICY_ID, "OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03");
  for (const document of [permission, agent]) {
    assert.match(document, /OWNER-AUTHORIZED-HUMAN-CORPUS-DATA30-2026-12-05/u);
    assert.match(document, /autoriz[ae].*(adquirir|adquisición).*(procesar|procesamiento)/isu);
    assert.match(document, /dominio público|PD\/CC0|CC0/iu);
  }
  assert.match(permission, /DATA-30/iu);
  assert.match(permission, /COMPRENSIÓN-30/iu);
});

test("training requires separate source-specific approval beyond DATA-30 test permission", () => {
  for (const source of [
    {sourceId:"cc0-sample",sourceType:"cc0",collectionLicense:"CC0-1.0"},
    {sourceId:"public-domain-sample",sourceType:"public-domain",workLicense:"Public domain"}
  ]) {
    assert.throws(() => assertLicensedTrainingSource(source), {
      code:"EXTERNAL_CORPUS_TRAINING_REVIEW_REQUIRED"
    });
  }
});

test("legacy external adapters remain held only until their source-specific review is complete", () => {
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
      code:"EXTERNAL_CORPUS_SOURCE_REVIEW_REQUIRED"
    });
  }
});
