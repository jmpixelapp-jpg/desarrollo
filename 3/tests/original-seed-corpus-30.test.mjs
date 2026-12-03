import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";

const corpusPath = new URL("../data/corpus-original-seed-30/corpus.jsonl", import.meta.url);
const manifestPath = new URL("../data/corpus-original-seed-30/manifest.json", import.meta.url);
const expectedLanguages = [
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
];

test("original seed corpus contains one separately authored text for each of 30 target languages", () => {
  const bytes = readFileSync(corpusPath);
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const records = bytes.toString("utf8").trimEnd().split("\n").map((line) => JSON.parse(line));
  assert.equal(records.length, 30);
  assert.equal(manifest.documentCount, 30);
  assert.equal(manifest.languageCount, 30);
  assert.deepEqual(records.map((record) => record.language).sort(), [...expectedLanguages].sort());
  assert.equal(new Set(records.map((record) => record.documentId)).size, 30);
  for (const record of records) {
    assert.equal(record.variantTag, record.language);
    assert.ok([...record.text].length >= 40, record.language);
    assert.equal(record.origin, "originally_composed_for_this_project");
    assert.equal(record.authorship, "assistant-authored; human ownership and linguistic review pending");
    assert.equal(record.thirdPartySource, false);
    assert.equal(record.translatedFromAnotherSeed, false);
    assert.equal(record.acquisitionStatus, "ORIGINAL_AUTHORED_UNREVIEWED");
    assert.equal(record.countsTowardVerifiedRealWorldCorpus, false);
  }
});

test("original seed corpus bytes match the pinned SHA-256 and manifest limitations", () => {
  const bytes = readFileSync(corpusPath);
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const digest = createHash("sha256").update(bytes).digest("hex");
  assert.equal(digest, manifest.sha256);
  assert.equal(manifest.acquisitionStatus, "ORIGINAL_AUTHORED_UNREVIEWED");
  assert.equal(manifest.verifiedRealWorldCorpusContribution, 0);
  assert.ok(manifest.notes.some((note) => /not observations or documents collected from the real world/u.test(note)));
});

const expansionPath = new URL("../data/corpus-original-seed-30/expansion-60.jsonl", import.meta.url);

test("expansion adds two original independent texts per base language without promoting empirical readiness", () => {
  const records = readFileSync(expansionPath, "utf8").trimEnd().split("\n").map((line) => JSON.parse(line));
  assert.equal(records.length, 60);
  assert.equal(new Set(records.map((record) => record.documentId)).size, 60);
  const counts = new Map();
  for (const record of records) {
    counts.set(record.language, (counts.get(record.language) ?? 0) + 1);
    assert.ok(record.documentId.endsWith("-002") || record.documentId.endsWith("-003"));
    assert.equal(record.variantTag, record.language);
    assert.ok([...record.text].length >= 40, record.language);
    assert.equal(record.origin, "originally_composed_for_this_project");
    assert.equal(record.authorship, "assistant-authored; human ownership and linguistic review pending");
    assert.equal(record.thirdPartySource, false);
    assert.equal(record.translatedFromAnotherSeed, false);
    assert.equal(record.acquisitionStatus, "ORIGINAL_AUTHORED_UNREVIEWED");
    assert.equal(record.countsTowardVerifiedRealWorldCorpus, false);
  }
  assert.equal(counts.size, 30);
  for (const count of counts.values()) assert.equal(count, 2);
});

const regionalExpansionPath = new URL("../data/corpus-original-seed-30/regional-expansion-20.jsonl", import.meta.url);

test("regional expansion contains 20 separately tagged original variant texts", () => {
  const records = readFileSync(regionalExpansionPath, "utf8").trimEnd().split("\n").map((line) => JSON.parse(line));
  const expectedTags = ["en-US","en-GB","en-CA","en-AU","zh-Hans","zh-Hant","zh-Hant-TW","zh-Hant-HK","es-ES","es-MX","es-AR","es-419","fr-FR","fr-CA","fr-BE","de-DE","de-AT","de-CH","ru-RU","ru-UA"];
  assert.equal(records.length, 20);
  assert.deepEqual(records.map((record) => record.variantTag).sort(), [...expectedTags].sort());
  assert.equal(new Set(records.map((record) => record.documentId)).size, 20);
  const baseLanguageByTag = new Map(Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)
    .flatMap(([baseLanguage, tags]) => tags.map((tag) => [tag, baseLanguage])));
  for (const record of records) {
    assert.equal(baseLanguageByTag.get(record.variantTag), record.language,
      "variant tag must map to the catalogued base language: " + record.variantTag);
    assert.ok([...record.text].length >= 40, record.variantTag);
    assert.equal(record.origin, "originally_composed_for_this_project");
    assert.equal(record.thirdPartySource, false);
    assert.equal(record.translatedFromAnotherSeed, false);
    assert.equal(record.acquisitionStatus, "ORIGINAL_AUTHORED_UNREVIEWED");
    assert.equal(record.countsTowardVerifiedRealWorldCorpus, false);
  }
});


const regionalExpansion47Path = new URL("../data/corpus-original-seed-30/regional-expansion-47.jsonl", import.meta.url);
const regionalExpansion47ManifestPath = new URL("../data/corpus-original-seed-30/regional-expansion-47.manifest.json", import.meta.url);

test("regional expansion adds all 47 remaining variant tags as original unreviewed texts", () => {
  const records = readFileSync(regionalExpansion47Path, "utf8").trimEnd().split("\n").map((line) => JSON.parse(line));
  const manifest = JSON.parse(readFileSync(regionalExpansion47ManifestPath, "utf8"));
  const expectedTags = ["zh-Hans-CN","zh-CN","zh-TW","zh-HK","ja-JP","pt-BR","pt-PT","it-IT","it-CH","ar-EG","ar-SA","ar-MA","ar-AE","ko-KR","ko-KP","nl-NL","nl-BE","hi-IN","bn-BD","bn-IN","ur-PK","ur-IN","tr-TR","pl-PL","sv-SE","sv-FI","fa-IR","fa-AF","id-ID","vi-VN","el-GR","el-CY","he-IL","uk-UA","ro-RO","ro-MD","cs-CZ","th-TH","da-DK","no-NO","nb","nb-NO","nn","nn-NO","ta-IN","ta-LK","ta-SG"];
  assert.equal(records.length, 47);
  assert.equal(manifest.documentCount, 47);
  assert.equal(manifest.variantCount, 47);
  assert.deepEqual(records.map((record) => record.variantTag).sort(), [...expectedTags].sort());
  assert.deepEqual([...manifest.variantTags].sort(), [...expectedTags].sort());
  assert.equal(new Set(records.map((record) => record.documentId)).size, 47);
  const baseLanguageByTag = new Map(Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)
    .flatMap(([baseLanguage, tags]) => tags.map((tag) => [tag, baseLanguage])));
  for (const record of records) {
    assert.equal(baseLanguageByTag.get(record.variantTag), record.language,
      "variant tag must map to the catalogued base language: " + record.variantTag);
    assert.ok([...record.text].length >= 40, record.variantTag);
    assert.equal(record.origin, "originally_composed_for_this_project");
    assert.equal(record.authorship, "assistant-authored; human ownership and linguistic review pending");
    assert.equal(record.thirdPartySource, false);
    assert.equal(record.translatedFromAnotherSeed, false);
    assert.equal(record.acquisitionStatus, "ORIGINAL_AUTHORED_UNREVIEWED");
    assert.equal(record.countsTowardVerifiedRealWorldCorpus, false);
  }
  assert.equal(manifest.thirdPartyMaterialIncluded, false);
  assert.equal(manifest.verifiedRealWorldCorpusContribution, 0);
});


test("the combined authored seed datasets cover all 30 base languages and 97 target variant tags without identity or mapping collisions", () => {
  const readJsonl = (path) => readFileSync(new URL(path, import.meta.url), "utf8")
    .trimEnd().split(/\r?\n/u).map((line) => JSON.parse(line));
  const baseRecords = [
    ...readJsonl("../data/corpus-original-seed-30/corpus.jsonl"),
    ...readJsonl("../data/corpus-original-seed-30/expansion-60.jsonl")
  ];
  const regionalRecords = [
    ...readJsonl("../data/corpus-original-seed-30/regional-expansion-20.jsonl"),
    ...readJsonl("../data/corpus-original-seed-30/regional-expansion-47.jsonl")
  ];
  const allRecords = [...baseRecords, ...regionalRecords];
  const baseLanguages = Object.keys(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE);
  const expectedTags = baseLanguages.flatMap((language) =>
    TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[language]
  );
  const baseCounts = new Map();
  const regionalCounts = new Map();

  assert.equal(allRecords.length, 157);
  assert.equal(new Set(allRecords.map((record) => record.documentId)).size, allRecords.length,
    "document IDs must be globally unique across all four datasets");
  assert.equal(baseRecords.length, 90);
  assert.equal(regionalRecords.length, 67);
  assert.equal(new Set(expectedTags).size, expectedTags.length);
  assert.equal(expectedTags.length, 97);

  for (const record of baseRecords) {
    assert.equal(record.variantTag, record.language);
    baseCounts.set(record.language, (baseCounts.get(record.language) ?? 0) + 1);
  }
  assert.equal(baseCounts.size, 30);
  for (const language of baseLanguages) {
    assert.equal(baseCounts.get(language), 3, "expected three base texts for " + language);
  }

  for (const record of regionalRecords) {
    const expectedBase = baseLanguages.find((language) =>
      TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[language].includes(record.variantTag)
    );
    assert.ok(expectedBase, "unknown regional target tag: " + record.variantTag);
    assert.notEqual(record.variantTag, record.language,
      "regional records must retain a distinct target tag: " + record.variantTag);
    assert.equal(record.language, expectedBase,
      "regional tag must resolve through the official catalog: " + record.variantTag);
    regionalCounts.set(record.variantTag, (regionalCounts.get(record.variantTag) ?? 0) + 1);
  }
  assert.equal(regionalCounts.size, 67);
  for (const [tag, count] of regionalCounts) {
    assert.equal(count, 1, "each regional target tag must have exactly one authored fixture: " + tag);
  }

  for (const record of allRecords) {
    assert.ok(record.text.trim().length > 0, record.documentId);
    assert.equal(record.acquisitionStatus, "ORIGINAL_AUTHORED_UNREVIEWED");
    assert.equal(record.countsTowardVerifiedRealWorldCorpus, false);
    assert.equal(record.thirdPartySource, false);
    assert.equal(record.translatedFromAnotherSeed, false);
  }
});
