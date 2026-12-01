import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const root = new URL("../data/corpus-original-seed-30/", import.meta.url);
const packages = [
  { file: "corpus.jsonl", manifest: "manifest.json", count: 30, variants: 30 },
  { file: "expansion-60.jsonl", manifest: "expansion-60.manifest.json", count: 60, variants: 30 },
  { file: "regional-expansion-20.jsonl", manifest: "regional-expansion-20.manifest.json", count: 20, variants: 20 },
  { file: "regional-expansion-47.jsonl", manifest: "regional-expansion-47.manifest.json", count: 47, variants: 47 }
];

function readJsonl(file) {
  return readFileSync(new URL(file, root), "utf8")
    .trimEnd()
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

test("all seed packages remain explicitly non-empirical and project-authored", () => {
  const allRecords = [];
  for (const item of packages) {
    const records = readJsonl(item.file);
    const manifest = JSON.parse(readFileSync(new URL(item.manifest, root), "utf8"));
    assert.equal(records.length, item.count, item.file);
    assert.equal(manifest.documentCount, item.count, item.manifest);
    assert.equal(manifest.verifiedRealWorldCorpusContribution, 0, item.manifest);
    assert.equal(new Set(records.map((record) => record.documentId)).size, records.length, item.file);
    assert.equal(new Set(records.map((record) => record.variantTag)).size, item.variants, item.file);
    for (const record of records) {
      assert.equal(record.origin, "originally_composed_for_this_project", record.documentId);
      assert.match(record.authorship, /assistant-authored/u, record.documentId);
      assert.equal(record.thirdPartySource, false, record.documentId);
      assert.equal(record.translatedFromAnotherSeed, false, record.documentId);
      assert.equal(record.acquisitionStatus, "ORIGINAL_AUTHORED_UNREVIEWED", record.documentId);
      assert.equal(record.countsTowardVerifiedRealWorldCorpus, false, record.documentId);
    }
    allRecords.push(...records);
  }
  assert.equal(allRecords.length, 157);
  assert.equal(new Set(allRecords.map((record) => record.documentId)).size, 157);
  const baseLanguageCodes = new Set(allRecords.map((record) => record.language).filter((code) => code !== "nb" && code !== "nn"));
  assert.equal(baseLanguageCodes.size, 30);
  assert.equal(new Set(allRecords.map((record) => record.language)).size, 32);
  assert.equal(new Set(allRecords.map((record) => record.variantTag)).size, 97);
});

test("base seed manifest SHA-256 matches its exact JSONL bytes", () => {
  const bytes = readFileSync(new URL("corpus.jsonl", root));
  const manifest = JSON.parse(readFileSync(new URL("manifest.json", root), "utf8"));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), manifest.sha256);
});
