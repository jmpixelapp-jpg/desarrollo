import test from "node:test";
import assert from "node:assert/strict";
import { buildNeuralTrainingGapReport } from "../scripts/report-neural-training-gaps.mjs";

const languages = [
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
];
const languageVariants = Object.fromEntries(languages.map(language => [language, [language]]));
for (let index = 1; index <= 67; index += 1) {
  languageVariants.en.push("en-xv" + index);
}
const catalog = { languageVariants };
const key = JSON.stringify(["character","en","en","signal-present","train"]);
const validManifest = () => ({
  schemaVersion: "data30-neural-training-package/1.0.0",
  counts: {
    total: 1,
    byTask: { character: 1 },
    byLanguage: { en: 1 },
    byVariant: { en: 1 },
    bySplit: { train: 1 },
    byTaskLanguageVariant: { [JSON.stringify(["character","en","en"])]: 1 },
    byTaskSplit: { [JSON.stringify(["character","train"])]: 1 },
    byTaskLabel: { [JSON.stringify(["character","signal-present"])]: 1 },
    byTaskLanguageVariantSplit: { [JSON.stringify(["character","en","en","train"])]: 1 },
    byTaskLanguageVariantLabelSplit: {
      [key]: { examples: 1, independentWorks: 1 }
    }
  }
});

test("neural gap report reconciles granular examples with aggregate counters", () => {
  const report = buildNeuralTrainingGapReport(validManifest(), catalog);
  assert.equal(report.manifestIntegrity.aggregateCountsReconciled, true);
  assert.equal(report.manifestIntegrity.examplesReconciled, 1);
  assert.equal(report.manifestIntegrity.aggregateCountersPresent.length, 8);
  assert.equal(report.manifestIntegrity.aggregateCountersOmitted.length, 0);
  assert.equal(report.target.baseLanguages, 30);
  assert.equal(report.target.exactLanguageVariantPairs, 97);
  assert.equal(report.status, "coverage-gaps-found");
});

test("neural gap report rejects a stale total that differs from granular support", () => {
  const manifest = validManifest();
  manifest.counts.total = 2;
  assert.throws(
    () => buildNeuralTrainingGapReport(manifest, catalog),
    /counts.total no coincide/u
  );
});

test("neural gap report rejects task aggregates that do not reconcile", () => {
  const manifest = validManifest();
  manifest.counts.byTask = { dialogue: 1 };
  assert.throws(
    () => buildNeuralTrainingGapReport(manifest, catalog),
    /counts.byTask no concilia/u
  );
});

test("neural gap report rejects split aggregates that do not reconcile", () => {
  const manifest = validManifest();
  manifest.counts.bySplit = { test: 1 };
  assert.throws(
    () => buildNeuralTrainingGapReport(manifest, catalog),
    /counts.bySplit no concilia/u
  );
});

test("neural gap report rejects exact task/locale/split aggregate drift", () => {
  const manifest = validManifest();
  manifest.counts.byTaskLanguageVariantSplit = {
    [JSON.stringify(["character","en","en","test"])]: 1
  };
  assert.throws(
    () => buildNeuralTrainingGapReport(manifest, catalog),
    /counts.byTaskLanguageVariantSplit no concilia/u
  );
});

test("neural gap report remains compatible with valid legacy manifests containing granular counts only", () => {
  const manifest = validManifest();
  for (const key of [
    "byTask","byLanguage","byVariant","bySplit","byTaskLanguageVariant",
    "byTaskSplit","byTaskLabel","byTaskLanguageVariantSplit"
  ]) delete manifest.counts[key];
  const report = buildNeuralTrainingGapReport(manifest, catalog);
  assert.equal(report.manifestIntegrity.aggregateCountsReconciled, true);
  assert.equal(report.manifestIntegrity.examplesReconciled, 1);
  assert.equal(report.manifestIntegrity.aggregateCountersPresent.length, 0);
  assert.equal(report.manifestIntegrity.aggregateCountersOmitted.length, 8);
});
