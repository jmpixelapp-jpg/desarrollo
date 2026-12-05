import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { assertLicensedTrainingSource, assertExternalCorpusOperationDisabled, EXTERNAL_CORPUS_POLICY_ID, LEGACY_REFERENCE_ONLY_POLICY_ID } from "../scripts/external-corpus-policy.mjs";
import { loadSourceRegistry } from "../scripts/acquire-tatoeba-corpus.mjs";

test("owner permission authorizes only pinned CC0/public-domain literature training", async () => {
  const permission = await readFile(new URL("../../PROJECT_PERMISSIONS.md", import.meta.url), "utf8");
  const agent = await readFile(new URL("../../AGENTS.md", import.meta.url), "utf8");
  assert.equal(EXTERNAL_CORPUS_POLICY_ID, "OWNER-CC0-PD-VERIFIED-TRAINING-2026-12-05");
  assert.equal(LEGACY_REFERENCE_ONLY_POLICY_ID, "OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03");
  assert.match(permission, /entrenar perfiles estadísticos privados/u);
  assert.match(permission, /No se acepta CC BY, CC BY-SA, CC BY-NC, CC BY-ND/u);
  assert.match(agent, /OWNER-CC0-PD-VERIFIED-TRAINING-2026-12-05/u);
});

test("CC0, Project Gutenberg public domain and Indonesian statutory public domain each require proof", () => {
  const cc0 = {
    sourceId:"fixture-en",languageBase:"en",sourceType:"cc0-repository-file",
    collectionLicense:"CC0-1.0",workLicense:"Public domain in the United States",publicDomainVerified:true,
    sourceRepo:"tideswellgroup/multilingual-classics-markdown",sourceCommit:"9b46e42725b2a7409d057eed93498682a3801099",
    path:"books/en/sample.md",licenseProofUrl:"https://github.com/tideswellgroup/multilingual-classics-markdown/blob/main/LICENSE-CONTENT.md"
  };
  assert.equal(assertLicensedTrainingSource(cc0), true);
  assert.throws(() => assertLicensedTrainingSource({...cc0,collectionLicense:"CC-BY-SA"}), {code:"SOURCE_LICENSE_DENIED"});
  assert.throws(() => assertLicensedTrainingSource({...cc0,sourceCommit:"main"}), {code:"SOURCE_NOT_ALLOWLISTED"});
  assert.equal(assertLicensedTrainingSource({
    sourceId:"ro",languageBase:"ro",sourceType:"project-gutenberg",workLicense:"Public domain in the USA",
    rightsJurisdiction:"United States",ebookId:64597,authorDeathYear:1912,expectedLanguage:"Romanian",
    sourceUrl:"https://www.gutenberg.org/cache/epub/64597/pg64597.txt",rightsProofUrl:"https://www.gutenberg.org/ebooks/64597"
  }), true);
  assert.equal(assertLicensedTrainingSource({
    sourceId:"id",languageBase:"id",sourceType:"commons-public-domain-scan",workLicense:"Public domain in Indonesia",
    rightsJurisdiction:"Indonesia",publicationYear:1918,authorDeathYear:1941,
    sourceUrl:"https://upload.wikimedia.org/wikipedia/commons/3/33/Si_Djamin_dan_si_Djohan.pdf",
    rightsProofUrl:"https://commons.wikimedia.org/wiki/File:Si_Djamin_dan_si_Djohan.pdf",
    authorProofUrl:"https://id.wikisource.org/wiki/Pengarang:Merari_Siregar",
    lawProofUrl:"https://www.wipo.int/wipolex/en/legislation/details/15600",
    pdfPageRange:{from:15,to:45},ocrLanguage:"ind"
  }), true);
  assert.throws(() => assertLicensedTrainingSource({sourceId:"bad",languageBase:"en",sourceType:"unknown"}), {code:"SOURCE_NOT_ALLOWLISTED"});
});

test("Tatoeba and Common Voice broad legacy adapters remain blocked", () => {
  for (const operation of ["acquire-tatoeba-corpus.mjs","prepare-private-external-training-data.mjs",
    "train-character-ngram-profiles.mjs","prepare-and-train-external-corpus-profiles.mjs",
    "import-common-voice-transcripts.mjs","prepare-ud-word-segmentation-profiles.mjs"]) {
    assert.throws(() => assertExternalCorpusOperationDisabled(operation), {code:"EXTERNAL_CORPUS_OPERATION_DISABLED"});
  }
});

test("source allowlist has exactly 30 distinct base language codes", async () => {
  const registry = JSON.parse(await readFile(new URL("../data/external-corpus/authorized-literature-sources-v1.json", import.meta.url), "utf8"));
  const expected = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
  assert.equal(registry.registryId,"RUNTIME-30-LICENSED-LITERATURE-2026-12-05");
  assert.equal(registry.policyId,EXTERNAL_CORPUS_POLICY_ID);
  assert.deepEqual(registry.sources.map(item=>item.languageBase),expected);
  assert.equal(new Set(registry.sources.map(item=>item.sourceId)).size,30);
  for (const source of registry.sources) assert.doesNotThrow(()=>assertLicensedTrainingSource(source),source.languageBase);
});

test("the new authorized training workflow uploads only the derived model and report", async () => {
  const workflow = await readFile(new URL("../../.github/workflows/area-1-licensed-literature-training.yml", import.meta.url), "utf8");
  assert.match(workflow,/train:licensed-literature-profiles/u);
  assert.match(workflow,/actions/upload-artifact@v4/u);
  assert.match(workflow,/runtime-30-licensed-character-ngram-profile.json/u);
  assert.match(workflow,/runtime-30-licensed-literature-training-report.json/u);
  assert.doesNotMatch(workflow,/books/**|.jsonl/u);
});
