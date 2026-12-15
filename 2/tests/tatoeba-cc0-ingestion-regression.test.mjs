import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  parseTatoebaCc0Tsv,
  prepareExternalTrainingRecords,
  reconstructTatoebaCc0Snapshot
} from "../scripts/prepare-external-training-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";

const sha256 = value => createHash("sha256").update(value).digest("hex");
const catalog = await loadArea2SourceCorpusTargetCatalog();

test("Tatoeba CC0 parser preserves multilingual Unicode and literal quotation marks", () => {
  const tsv = [
    '10001\teng\tHe said "hello" before leaving.\t2026-12-01',
    "10002\tcmn\t这是一句中文测试。\t2026-12-01",
    "10003\tben\tএটি একটি বাংলা বাক্য।\t2026-12-01",
    "10004\ttam\tஇது ஒரு தமிழ் வாக்கியம்.\t2026-12-01"
  ].join("\n");
  const rows = parseTatoebaCc0Tsv(tsv, { datasetVersion: "2026-12-01" });
  assert.equal(rows.length, 4);
  assert.equal(rows[0].text, 'He said "hello" before leaving.');
  assert.equal(rows[1].language, "cmn");
  assert.equal(rows[2].language, "ben");
  assert.equal(rows[3].language, "tam");
  assert.ok(rows.every(row => row.license === "CC0-1.0"));
  assert.ok(rows.every(row => row.sourceUrl.startsWith("https://tatoeba.org/")));
});

test("Tatoeba preparation maps ISO-639-3 codes to the exact 30-language registry without inventing variants", () => {
  const rows = parseTatoebaCc0Tsv([
    "11001\teng\tA short English source sentence.\t2026-12-01",
    "11002\tcmn\t这是另一句中文测试。\t2026-12-01",
    "11003\tben\tএটি আরেকটি বাংলা বাক্য।\t2026-12-01",
    "11004\ttam\tஇது மற்றொரு தமிழ் வாக்கியம்.\t2026-12-01"
  ].join("\n"), { datasetVersion: "2026-12-01" });
  const result = prepareExternalTrainingRecords(rows, {
    datasetId: "tatoeba-cc0", datasetVersion: "2026-12-01", catalog
  });
  assert.equal(result.accepted.length, 4);
  assert.equal(result.report.acceptedDocuments, 4);
  assert.equal(result.report.licenses["cc0-1.0"], 4);
  assert.deepEqual(result.accepted.map(row => row.baseLanguage), ["en", "zh", "bn", "ta"]);
  assert.deepEqual(result.accepted.map(row => row.languageTag), ["en", "zh", "bn", "ta"]);
  assert.ok(result.accepted.every(row => row.languageTagWasExplicit === false));
});

test("Tatoeba preparation excludes duplicate text within a language but retains identical text across languages", () => {
  const rows = parseTatoebaCc0Tsv([
    "12001\teng\tA sentence shared by two records.\t2026-12-01",
    "12002\teng\tA sentence shared by two records.\t2026-12-01",
    "12003\tspa\tA sentence shared by two records.\t2026-12-01"
  ].join("\n"), { datasetVersion: "2026-12-01" });
  const result = prepareExternalTrainingRecords(rows, {
    datasetId: "tatoeba-cc0", datasetVersion: "2026-12-01", catalog
  });
  assert.equal(result.accepted.length, 2);
  assert.equal(result.duplicates.length, 1);
  assert.equal(result.report.duplicateTexts, 1);
  assert.deepEqual(result.accepted.map(row => row.baseLanguage), ["en", "es"]);
});

test("Tatoeba snapshot reconstruction is byte-pinned and rejects digest drift", () => {
  const before = "13001\teng\tBefore the snapshot cutoff.\t2026-12-05 06:09:59\n";
  const boundary = "13002\tspa\tAt the snapshot cutoff.\t2026-12-05 06:10:00\n";
  const after = "13003\teng\tAfter the snapshot cutoff.\t2026-12-05 06:10:01\n";
  const expected = before + boundary;
  const options = {
    snapshotDate: "2026-12-05",
    snapshotTimestamp: "2026-12-05T06:10:00.000Z",
    expectedSha256: sha256(expected),
    expectedBytes: Buffer.byteLength(expected, "utf8")
  };
  const result = reconstructTatoebaCc0Snapshot(before + boundary + after, options);
  assert.equal(result.text, expected);
  assert.equal(result.includedRows, 2);
  assert.equal(result.excludedRows, 1);
  assert.equal(result.status, "reconstructed-exact-pinned-snapshot-from-current-official-cc0-export");
  assert.throws(() => reconstructTatoebaCc0Snapshot(before + boundary + after, {
    ...options, expectedSha256: "0".repeat(64)
  }), /cannot be reconstructed exactly/u);
});

test("Tatoeba parser fails closed on duplicate IDs, malformed columns and empty source text", () => {
  assert.throws(() => parseTatoebaCc0Tsv([
    "14001\teng\tFirst source sentence.\t2026-12-01",
    "14001\teng\tSecond source sentence.\t2026-12-01"
  ].join("\n"), { datasetVersion: "2026-12-01" }), /ID duplicado/u);
  assert.throws(() => parseTatoebaCc0Tsv("14002\teng\tMissing date.", {
    datasetVersion: "2026-12-01"
  }), /cuatro campos TSV/u);
  assert.throws(() => parseTatoebaCc0Tsv("14003\teng\t\t2026-12-01", {
    datasetVersion: "2026-12-01"
  }), /campos obligatorios inválidos/u);
});
