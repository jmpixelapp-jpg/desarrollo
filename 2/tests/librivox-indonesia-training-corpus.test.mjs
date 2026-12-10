import test from "node:test";
import assert from "node:assert/strict";
import {
  DATASET_ID, SOURCE_COMMIT,
  prepareLibriVoxIndonesiaRecords,
  validateLibriVoxIndonesiaRecords
} from "../scripts/prepare-librivox-indonesia-training-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";

const SHA = "a".repeat(64);
const csv = [
  "path,language,reader,sentence",
  '"train/indonesian/book/title_0001.mp3",ind,reader-secret,"Ini adalah sebuah kalimat bahasa Indonesia yang cukup panjang."',
  '"javanese/book/title_0002.mp3",jav,reader-secret,"Iki ukara nganggo basa Jawa sing dawa."',
  '"train/indonesian/book/title_0003.mp3",ind,reader-secret,"Ini adalah sebuah kalimat bahasa Indonesia yang cukup panjang."',
  '"train/indonesian/book/title_0004.mp3",ind,reader-secret,"Baris pertama, dengan koma"',
  ""
].join("\n");

async function catalog() { return loadArea2SourceCorpusTargetCatalog(); }

test("prepares only explicit Indonesian ISO-639-3 rows as exact id/id train-only records", async () => {
  const targets = await catalog();
  const prepared = prepareLibriVoxIndonesiaRecords(csv, targets, SHA);
  assert.equal(DATASET_ID, "librivox-indonesia");
  assert.equal(SOURCE_COMMIT, "5e44009");
  assert.equal(prepared.report.representedExactTagCount, 1);
  assert.deepEqual(prepared.report.representedExactTags, ["id"]);
  assert.equal(prepared.records.length, 2);
  assert.equal(prepared.report.excludedByReason.non_indonesian_language, 1);
  assert.equal(prepared.report.excludedByReason.duplicate, 1);
  assert.equal(prepared.records[0].baseLanguage, "id");
  assert.equal(prepared.records[0].languageTag, "id");
  assert.equal(prepared.records[0].sourceLanguageCode, "ind");
  assert.equal(prepared.records[0].sourceLanguageCodeSystem, "ISO-639-3");
  assert.match(prepared.records[0].languageMapping, /ind -> catalog ISO-639-1 id/u);
  assert.equal(prepared.records[0].repositoryContentLicense, "CC0-1.0");
  assert.equal(prepared.records[0].split, "train");
  assert.equal(prepared.records[0].speakerIdentifierRetained, false);
  assert.equal("reader" in prepared.records[0], false);
  assert.equal(validateLibriVoxIndonesiaRecords(prepared.records, prepared.report, targets), true);
});

test("rejects source paths that cannot be tied to the Indonesian subset", async () => {
  const targets = await catalog();
  const bad = csv.replaceAll("train/indonesian/book/", "other/book/");
  assert.throws(() => prepareLibriVoxIndonesiaRecords(bad, targets, SHA), /ningún registro indonesio/u);
});

test("rejects altered tags, split, provenance, text digests and non-train receipts", async () => {
  const targets = await catalog();
  const prepared = prepareLibriVoxIndonesiaRecords(csv, targets, SHA);
  assert.throws(() => validateLibriVoxIndonesiaRecords(
    prepared.records.map(row => ({ ...row, languageTag: "id-ID" })), prepared.report, targets
  ), /registro indonesio/u);
  assert.throws(() => validateLibriVoxIndonesiaRecords(
    prepared.records.map(row => ({ ...row, split: "test" })), prepared.report, targets
  ), /registro indonesio/u);
  assert.throws(() => validateLibriVoxIndonesiaRecords(
    prepared.records.map(row => ({ ...row, text: row.text + " alterado" })), prepared.report, targets
  ), /registro indonesio/u);
  assert.throws(() => validateLibriVoxIndonesiaRecords(prepared.records, {
    ...prepared.report, usage: { ...prepared.report.usage, evaluation: true }
  }, targets), /recibo de adquisición inválido/u);
});
