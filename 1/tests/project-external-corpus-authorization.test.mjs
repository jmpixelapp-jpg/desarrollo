import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  assertApprovedTestValidationSource,
  assertExternalTrainingDisabled,
  assertExternalCorpusOperationDisabled,
  EXTERNAL_CORPUS_POLICY_ID,
  LEGACY_REFERENCE_ONLY_POLICY_ID
} from "../scripts/external-corpus-policy.mjs";

test("owner permission authorizes statistical and private neural training from an expandable CC0/public-domain allowlist", async () => {
  const permission = await readFile(new URL("../../PROJECT_PERMISSIONS.md", import.meta.url), "utf8");
  const agent = await readFile(new URL("../../AGENTS.md", import.meta.url), "utf8");
  const evaluationPolicy = await readFile(new URL("../docs/RUNTIME30_AI_EVALUATION_POLICY.md", import.meta.url), "utf8");
  assert.equal(EXTERNAL_CORPUS_POLICY_ID, "OWNER-CC0-PD-TRAINING-2026-12-05");
  assert.equal(LEGACY_REFERENCE_ONLY_POLICY_ID, "OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03");
  for (const document of [permission, agent]) {
    assert.match(document, /OWNER-CC0-PD-TRAINING-2026-12-05/u);
    assert.match(document, /authorized-literature-sources-v1\.json/u);
    assert.match(document, /entrenamiento estadístico/u);
    assert.match(document, /entrenamiento (?:privado )?(?:de|del).*motor neuronal|motor neuronal propio/u);
    assert.match(document, /no versionar.*corpus bruto|No versionar.*corpus bruto/isu);
  }
  assert.match(permission, /perfiles (?:estadísticos )?privados derivados/u);
  assert.match(agent, /perfiles privados de hashes\/frecuencias/u);
  assert.match(permission, /No habrá validación humana externa obligatoria/u);
  assert.match(permission, /not-required.*not-in-scope/u);
  assert.match(agent, /asistente de IA.*evaluación lingüística/u);
  assert.match(evaluationPolicy, /no tendrá validación humana externa como requisito/u);
  assert.match(evaluationPolicy, /AI-evaluated/u);
  assert.doesNotMatch(permission, /La aceptación por idioma\/variante exige casos gold, dos hablantes competentes/u);
});

test("only exact allowlisted CC0/public-domain sources pass the test/validation source guard", () => {
  for (const source of [
    {sourceId:"cc0-sample",sourceType:"cc0",collectionLicense:"CC0-1.0"},
    {sourceId:"public-domain-sample",sourceType:"public-domain",workLicense:"Public domain"}
  ]) {
    assert.throws(() => assertApprovedTestValidationSource(source), {
      code:"SOURCE_NOT_ALLOWLISTED"
    });
  }
});

test("external model/profile training and generic corpus operations fail closed", () => {
  assert.throws(() => assertExternalTrainingDisabled("train n-gram profiles from external texts"), {
    code:"EXTERNAL_TRAINING_DISABLED"
  });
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

test("the expandable training registry covers all 30 languages and permitted source families", async () => {
  const registry = JSON.parse(await readFile(new URL("../data/external-corpus/authorized-literature-sources-v1.json", import.meta.url), "utf8"));
  const expected = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
  assert.equal(registry.policyId, EXTERNAL_CORPUS_POLICY_ID);
  assert.equal(registry.requiredLanguageCount, 30);
  assert.equal(registry.trainingAllowed, true);
  assert.equal(registry.modelCreationAllowed, true);
  assert.equal(registry.derivedProfileCreationAllowed, true);
  assert.equal(registry.productIncorporationAllowed, false);
  assert.equal(registry.derivedProfileUseInRuntimeAllowed, true);
  assert.equal(registry.rawTextPersistenceAllowed, false);
  assert.equal(registry.rawTextUploadedAllowed, false);
  assert.equal(registry.rawTextCommittedAllowed, false);
  assert.equal(registry.runtimeValidationAllowed, true);
  assert.deepEqual([...new Set(registry.sources.map(item => item.languageBase))], expected);
  assert.ok(registry.sources.length > 30);
  assert.equal(new Set(registry.sources.map(item => item.sourceId)).size, registry.sources.length);
  const types = registry.sources.reduce((map,item) => (map[item.sourceType]=(map[item.sourceType]??0)+1,map), {});
  assert.ok(types["cc0-repository-file"] > 75, "the CC0 source family must remain expandable beyond its initial batch");
  assert.equal(types["project-gutenberg"], 15);
  assert.equal(types["commons-public-domain-scan"], 1);
  assert.equal(types["common-voice-sentence-collector"], 31);
  assert.equal(new Set(registry.sources.filter(item=>item.sourceType==="common-voice-sentence-collector").map(item=>item.languageBase)).size, 30);
  for (const source of registry.sources.filter(item=>item.sourceType==="common-voice-sentence-collector")) {
    assert.equal(source.collectionLicense,"CC0-1.0");
    assert.equal(source.workLicense,"CC0-1.0");
    assert.equal(source.cc0Verified,true);
    assert.match(source.path,/^server\/data\/.+\/sentence-collector\.txt$/u);
    assert.equal(source.sourceCommit,"f7f266927a264bdaa0b4c9e495f8ab0bb4aba4b8");
  }
  for (const source of registry.sources) {
    assert.equal(assertApprovedTestValidationSource(source), true, source.languageBase);
  }
});

test("the owner source guard rejects CC-BY, unverified and out-of-list sources", async () => {
  const registry = JSON.parse(await readFile(new URL("../data/external-corpus/authorized-literature-sources-v1.json", import.meta.url), "utf8"));
  const cc0 = registry.sources.find(item => item.sourceType === "cc0-repository-file");
  assert.throws(() => assertApprovedTestValidationSource({...cc0,collectionLicense:"CC-BY-SA"}), {code:"SOURCE_LICENSE_DENIED"});
  assert.throws(() => assertApprovedTestValidationSource({...cc0,sourceCommit:"main"}), {code:"SOURCE_NOT_ALLOWLISTED"});
  const commonVoice = registry.sources.find(item => item.sourceType === "common-voice-sentence-collector");
  assert.throws(() => assertApprovedTestValidationSource({...commonVoice,languageBase:"es"}), {code:"SOURCE_NOT_ALLOWLISTED"});
  assert.throws(() => assertApprovedTestValidationSource({...commonVoice,locale:"xx"}), {code:"SOURCE_NOT_ALLOWLISTED"});
  assert.throws(() => assertApprovedTestValidationSource({sourceId:"not-listed",languageBase:"en",sourceType:"unknown"}), {code:"SOURCE_NOT_ALLOWLISTED"});
});
