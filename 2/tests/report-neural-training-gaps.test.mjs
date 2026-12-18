import test from "node:test";
import assert from "node:assert/strict";
import { buildNeuralTrainingGapReport } from "../scripts/report-neural-training-gaps.mjs";

function makeCatalog() {
  const languageVariants = {};
  for (let index = 0; index < 30; index += 1) {
    const language = String.fromCharCode(97 + Math.floor(index / 26)) + String.fromCharCode(97 + (index % 26));
    languageVariants[language] = [language, language + "-AA", language + "-BB"];
    if (index < 7) languageVariants[language].push(language + "-CC");
  }
  return { schemaVersion: "1.0.0", languageVariants };
}
function makeManifest(support = {}) {
  return {
    schemaVersion: "data30-neural-training-package/1.0.0",
    counts: { total: Object.values(support).reduce((sum, value) => sum + value.examples, 0),
      byTaskLanguageVariantLabelSplit: support }
  };
}

test("builds a privacy-safe exact 30/97 task-label-split gap matrix", () => {
  const catalog = makeCatalog();
  const support = {
    [JSON.stringify(["event", "aa", "aa", "signal-present", "train"])]: {
      examples: 2, independentWorks: 2
    },
    [JSON.stringify(["event", "aa", "aa", "signal-absent", "train"])]: {
      examples: 1, independentWorks: 1
    }
  };
  const report = buildNeuralTrainingGapReport(makeManifest(support), catalog);
  assert.equal(report.target.baseLanguages, 30);
  assert.equal(report.target.exactLanguageVariantPairs, 97);
  assert.equal(report.support.expectedCells, 97 * 8 * 2 * 3);
  assert.equal(report.support.completeCells, 1);
  assert.equal(report.support.incompleteCells, report.support.expectedCells - 1);
  assert.equal(report.status, "coverage-gaps-found");
  const eventGap = report.gaps.find(item => item.language === "aa" && item.variant === "aa" &&
    item.task === "event" && item.label === "signal-absent" && item.split === "train");
  assert.ok(eventGap);
  assert.equal(eventGap.examples, 1);
  assert.equal(report.privacy.sourceTextIncluded, false);
  assert.equal(report.privacy.recordIdsIncluded, false);
  assert.equal(report.privacy.sourceUrlsIncluded, false);
  assert.equal(report.privacy.documentHashesIncluded, false);
  assert.equal(JSON.stringify(report).includes("private text"), false);
});

test("does not treat examples from one work as independent-work coverage", () => {
  const catalog = makeCatalog();
  const support = {
    [JSON.stringify(["memory", "aa", "aa", "signal-present", "train"])]: {
      examples: 20, independentWorks: 1
    }
  };
  const report = buildNeuralTrainingGapReport(makeManifest(support), catalog);
  const gap = report.gaps.find(item =>
    item.language === "aa" && item.variant === "aa" && item.task === "memory" &&
    item.label === "signal-present" && item.split === "train");
  assert.equal(gap.examples, 20);
  assert.equal(gap.independentWorks, 1);
  assert.equal(gap.missingExamples, 0);
  assert.equal(gap.missingIndependentWorks, 1);
  assert.equal(gap.complete, false);
});


test("ranks acquisition deficits by exact language-variant pair", () => {
  const catalog = makeCatalog();
  const support = {
    [JSON.stringify(["event", "aa", "aa", "signal-present", "train"])]: {
      examples: 2, independentWorks: 2
    },
    [JSON.stringify(["event", "aa", "aa-AA", "signal-present", "train"])]: {
      examples: 1, independentWorks: 1
    }
  };
  const report = buildNeuralTrainingGapReport(makeManifest(support), catalog);
  const expectedLocales = Object.keys(catalog.languageVariants).flatMap(language =>
    catalog.languageVariants[language].map(variant => language + "|" + variant)
  ).sort();
  assert.deepEqual(Object.keys(report.byExactLocale), expectedLocales);
  assert.equal(report.byExactLocale["aa|aa"].expectedCells, 8 * 2 * 3);
  assert.equal(report.byExactLocale["aa|aa-AA"].expectedCells, 8 * 2 * 3);
  assert.ok(report.byExactLocale["aa|aa-AA"].missingExamples >
    report.byExactLocale["aa|aa"].missingExamples);
  assert.equal(report.byExactLocale["aa|aa-AA"].completeCells, 0);
  assert.equal(report.localeAcquisitionPriority.length, 97);
  const priorityForRegionalVariant = report.localeAcquisitionPriority.find(item => item.exactLocale === "aa|aa-AA");
  const priorityForBaseVariant = report.localeAcquisitionPriority.find(item => item.exactLocale === "aa|aa");
  assert.ok(report.localeAcquisitionPriority.indexOf(priorityForRegionalVariant) <
    report.localeAcquisitionPriority.indexOf(priorityForBaseVariant));
  assert.ok(priorityForRegionalVariant.incompleteCells > priorityForBaseVariant.incompleteCells);
  assert.equal(priorityForRegionalVariant.language, "aa");
  assert.equal(priorityForRegionalVariant.variant, "aa-AA");
  assert.equal(report.trainAcquisitionPriority.length, 97);
  assert.equal(report.heldOutEvaluationPriority.length, 97);
  const trainRegional = report.trainAcquisitionPriority.find(item => item.exactLocale === "aa|aa-AA");
  const trainBase = report.trainAcquisitionPriority.find(item => item.exactLocale === "aa|aa");
  assert.ok(trainRegional.incompleteCells > trainBase.incompleteCells);
  const heldOutRegional = report.heldOutEvaluationPriority.find(item => item.exactLocale === "aa|aa-AA");
  const heldOutBase = report.heldOutEvaluationPriority.find(item => item.exactLocale === "aa|aa");
  assert.equal(heldOutRegional.incompleteCells, heldOutBase.incompleteCells);
  assert.deepEqual(Object.keys(heldOutRegional.bySplit).sort(), ["calibration", "test"]);
  assert.equal(trainRegional.bySplit.train.expectedCells, 16);
});

test("rejects incomplete manifests, invalid thresholds and unregistered locale cells", () => {
  const catalog = makeCatalog();
  assert.throws(() => buildNeuralTrainingGapReport({ schemaVersion: "wrong", counts: {} }, catalog), /manifiesto agregado/u);
  assert.throws(() => buildNeuralTrainingGapReport(makeManifest(), catalog, { minimumExamples: 0 }), /minimumExamples/u);
  const invalid = {
    [JSON.stringify(["event", "zz", "zz", "signal-present", "train"])]: {
      examples: 2, independentWorks: 2
    }
  };
  assert.throws(() => buildNeuralTrainingGapReport(makeManifest(invalid), catalog), /entrada de soporte agregada inválida/u);
});
