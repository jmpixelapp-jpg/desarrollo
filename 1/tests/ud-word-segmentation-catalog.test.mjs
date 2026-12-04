import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const catalogPath = path.resolve(
  testDirectory,
  "../data/external-corpus/word-segmentation-candidates.json"
);
const catalog = JSON.parse(await readFile(catalogPath, "utf8"));

test("registra cinco fuentes con límites de variante explícitos y commits fijados", () => {
  assert.equal(catalog.schemaVersion, "ud-word-segmentation-source-catalog/1.0.0");
  assert.equal(catalog.sources.length, 5);
  assert.deepEqual(
    catalog.sources.map(item => item.languageBase),
    ["zh", "zh", "ja", "vi", "th"]
  );
  assert.deepEqual(
    catalog.sources.map(item => item.variantTag),
    ["zh-Hant", "zh-Hans", "ja-JP", "vi-VN", "th-TH"]
  );
  for (const item of catalog.sources) {
    assert.match(item.repositoryCommit, /^[a-f0-9]{40}$/u);
    assert.match(item.repositoryUrl, /^https:\/\/github\.com\/UniversalDependencies\//u);
    assert.match(item.treebankPageUrl, /^https:\/\/universaldependencies\.org\/treebanks\//u);
  }
});

test("separa estrictamente train, dev y test en todos los corpus", () => {
  for (const item of catalog.sources) {
    assert.match(item.trainFile, /-train\.conllu$/u);
    assert.match(item.devFile, /-dev\.conllu$/u);
    assert.match(item.testFile, /-test\.conllu$/u);
    assert.equal(new Set([item.trainFile, item.devFile, item.testFile]).size, 3);
    assert.ok(!item.trainFile.includes("dev"));
    assert.ok(!item.trainFile.includes("test"));
  }
  assert.equal(catalog.policy.trainingPartition, "train");
  assert.equal(catalog.policy.developmentPartition, "dev");
  assert.equal(catalog.policy.testPartition, "test");
  assert.equal(catalog.policy.devAndTestMayEnterTraining, false);
});

test("registra licencias y atribución sin ocultar requisitos ShareAlike", () => {
  for (const item of catalog.sources) {
    assert.equal(item.license, "CC BY-SA 4.0");
    assert.equal(item.licenseFilePath, "LICENSE.txt");
    assert.equal(item.licenseUrl, "https://creativecommons.org/licenses/by-sa/4.0/");
  }
  assert.equal(catalog.policy.attributionRequired, true);
  assert.equal(catalog.policy.shareAlikeRequired, true);
  assert.equal(catalog.policy.modelDistributionRequiresLicenseReview, true);
  assert.equal(catalog.policy.underlyingTextRightsReviewRequired, true);
});

test("mantiene corpus externos separados de los paquetes lingüísticos propios", () => {
  assert.equal(catalog.purpose, "external-training-only");
  assert.equal(catalog.policy.rawCorpusTextMayBeStoredInRepository, false);
  assert.equal(catalog.policy.externalRowsMayBeMergedIntoOwnLanguagePackages, false);
  assert.equal(catalog.policy.status, "catalogued-not-acquired");
});
