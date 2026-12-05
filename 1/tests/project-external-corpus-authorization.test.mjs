import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  assertLicensedTrainingSource,
  assertExternalCorpusOperationDisabled,
  EXTERNAL_CORPUS_POLICY_ID,
  LEGACY_REFERENCE_ONLY_POLICY_ID
} from "../scripts/external-corpus-policy.mjs";

test("owner permission grants narrowly allowlisted CC0/public-domain literature for RUNTIME-30", async () => {
  const permission = await readFile(new URL("../../PROJECT_PERMISSIONS.md", import.meta.url), "utf8");
  const agent = await readFile(new URL("../../AGENTS.md", import.meta.url), "utf8");
  assert.equal(EXTERNAL_CORPUS_POLICY_ID, "OWNER-CC0-PD-VERIFIED-TRAINING-2026-12-05");
  assert.equal(LEGACY_REFERENCE_ONLY_POLICY_ID, "OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03");
  for (const document of [permission,agent]) {
    assert.match(document, /OWNER-CC0-PD-VERIFIED-TRAINING-2026-12-05/u);
    assert.match(document, /authorized-literature-sources-v1\.json/u);
    assert.match(document, /CC BY-SA/u);
  }
  assert.match(permission,/dos (?:revisores|hablantes)/u);
  assert.match(permission,/adjudicaci[oó]n/u);
});
test("CC0 and public-domain labels do not authorize external corpus acquisition or training", () => {
  for (const source of [
    {sourceId:"cc0-sample",sourceType:"cc0",collectionLicense:"CC0-1.0"},
    {sourceId:"public-domain-sample",sourceType:"public-domain",workLicense:"Public domain"}
  ]) {
    assert.throws(() => assertLicensedTrainingSource(source), {
      code:"SOURCE_NOT_ALLOWLISTED"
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


test("the exact approved literature registry covers 30 distinct base languages and only permitted licence families", async () => {
  const registry = JSON.parse(await readFile(new URL("../data/external-corpus/authorized-literature-sources-v1.json", import.meta.url), "utf8"));
  const expected = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
  assert.equal(registry.policyId, EXTERNAL_CORPUS_POLICY_ID);
  assert.equal(registry.requiredLanguageCount,30);
  assert.deepEqual(registry.sources.map(item=>item.languageBase),expected);
  const types = registry.sources.reduce((map,item)=>(map[item.sourceType]=(map[item.sourceType]??0)+1,map),{});
  assert.deepEqual(types,{"cc0-repository-file":27,"project-gutenberg":2,"commons-public-domain-scan":1});
  for (const source of registry.sources) assert.equal(assertLicensedTrainingSource(source),true,source.languageBase);
});

test("the owner guard rejects CC-BY, unverified and out-of-list sources", async () => {
  const registry = JSON.parse(await readFile(new URL("../data/external-corpus/authorized-literature-sources-v1.json", import.meta.url), "utf8"));
  const cc0 = registry.sources.find(item=>item.sourceType==="cc0-repository-file");
  assert.throws(()=>assertLicensedTrainingSource({...cc0,collectionLicense:"CC-BY-SA"}),{code:"SOURCE_LICENSE_DENIED"});
  assert.throws(()=>assertLicensedTrainingSource({...cc0,sourceCommit:"main"}),{code:"SOURCE_NOT_ALLOWLISTED"});
  assert.throws(()=>assertLicensedTrainingSource({sourceId:"not-listed",languageBase:"en",sourceType:"unknown"}),{code:"SOURCE_NOT_ALLOWLISTED"});
});
