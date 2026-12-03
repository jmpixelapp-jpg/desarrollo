import test from "node:test";
import assert from "node:assert/strict";
import { auditExternalTrainingCoverage } from "../scripts/audit-external-training-coverage.mjs";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";

test("mide la brecha real entre Tatoeba CC0 y Common Voice v27 para catálogo 30/97", async () => {
  const report = await auditExternalTrainingCoverage({ writeReport: false });
  const tatoeba = report.sources.find(item => item.datasetId === "tatoeba-cc0");
  const commonVoice = report.sources.find(item => item.datasetId === "mozilla-common-voice");
  assert.equal(report.target.baseLanguageCount, 30);
  assert.equal(report.target.targetVariantCount, 97);
  assert.equal(tatoeba.acceptedDocuments, 86952);
  assert.equal(tatoeba.rejectedDocuments, 475361);
  assert.equal(tatoeba.duplicateTexts, 0);
  assert.equal(tatoeba.sourceBytes, 41873338);
  assert.equal(tatoeba.representedLanguages, 20);
  assert.deepEqual(tatoeba.sentencesByBaseLanguage, {
    ar: 2, bn: 7151, cs: 4, da: 34, de: 46, el: 0, en: 41514, es: 37,
    fa: 0, fr: 14202, he: 27, hi: 57, id: 0, it: 19, ja: 2, ko: 0,
    nl: 50, no: 5, pl: 57, pt: 17, ro: 0, ru: 23126, sv: 208, ta: 0,
    th: 0, tr: 0, uk: 393, ur: 0, vi: 0, zh: 1
  });
  assert.equal(tatoeba.volumeStatusByBaseLanguage.en, "trained-provisional");
  assert.equal(tatoeba.volumeStatusByBaseLanguage.bn, "trained-provisional");
  assert.equal(tatoeba.volumeStatusByBaseLanguage.ja, "low-volume");
  assert.equal(tatoeba.volumeStatusByBaseLanguage.zh, "low-volume");
  assert.equal(tatoeba.volumeStatusByBaseLanguage.th, "absent");
  assert.equal(tatoeba.trainingEligibilityRule, "trainDocuments >= 10 && trainCodePoints >= 10000");
  assert.equal(tatoeba.modelEvaluation.status, "evaluated-provisional");
  assert.equal(tatoeba.modelEvaluation.overall.evaluatedDocuments, 8658);
  assert.equal(tatoeba.modelEvaluation.overall.correctTop1, 8492);
  assert.equal(tatoeba.modelEvaluation.overall.top1Accuracy, 0.980827);
  assert.equal(tatoeba.modelEvaluation.overall.macroAverageTop1Accuracy, 0.985904);
  assert.equal(tatoeba.modelEvaluation.byLanguage.bn.top1Accuracy, 1);
  assert.equal(tatoeba.modelEvaluation.byLanguage.en.top1Accuracy, 0.99902);
  assert.equal(tatoeba.modelEvaluation.byLanguage.fr.top1Accuracy, 1);
  assert.equal(tatoeba.modelEvaluation.byLanguage.ru.top1Accuracy, 0.930502);
  assert.equal(tatoeba.modelEvaluation.byLanguage.uk.top1Accuracy, 1);
  assert.equal(tatoeba.provisionalOnly, true);
  assert.equal(tatoeba.trainedLanguageCount, 5);
  assert.equal(tatoeba.lowVolumeLanguageCount, 15);
  assert.equal(tatoeba.absentLanguageCount, 10);
  assert.equal(tatoeba.trainedBaseLanguages.length + tatoeba.lowVolumeBaseLanguages.length +
    tatoeba.absentBaseLanguages.length, 30);
  assert.equal(commonVoice.importStatus, "awaiting-local-data-collective-download");
  assert.equal(commonVoice.acceptedDocuments, 0);
  assert.equal(commonVoice.representedLanguages, 0);
  assert.equal(commonVoice.missingLanguageCount, 30);
  assert.equal(commonVoice.missingTagCount, 97);
  assert.equal(commonVoice.missingBaseLanguages.length, 30);
  assert.equal(commonVoice.missingTargetTags.length, 97);
  assert.equal(report.summary.all30LanguageExternalCoverage, false);
  assert.equal(report.summary.readinessStatus, "incomplete");
  assert.ok(report.summary.sourcesNeedingCoverage.includes("tatoeba-cc0"));
  assert.ok(report.summary.sourcesNeedingCoverage.includes("mozilla-common-voice"));
  assert.equal(report.policy.externalSourcesTrainingOnly, true);
  assert.equal(report.policy.externalTextMergedIntoOriginalWrittenCorpus, false);
  assert.equal(report.privacy.sourceTextIncluded, false);
  assert.equal(report.privacy.sourceRecordIdsIncluded, false);
  assert.equal(report.privacy.sourceHashesIncluded, false);
});

test("the Tatoeba receipt partitions all 30 base languages without overlap", async () => {
  const realReport = await auditExternalTrainingCoverage({ writeReport: false });
  const tatoeba = realReport.sources.find(item => item.datasetId === "tatoeba-cc0");
  assert.equal(new Set([
    ...tatoeba.trainedBaseLanguages,
    ...tatoeba.lowVolumeBaseLanguages,
    ...tatoeba.absentBaseLanguages
  ]).size, 30);
});


test("rechaza un recibo agregado de Tatoeba cuyo recuento por idioma no suma al total", async () => {
  const original = JSON.parse(await readFile(
    resolve("reports/tatoeba-cc0-language-distribution-2026-12-03.json"), "utf8"
  ));
  original.acceptedSentencesByBaseLanguage.en += 1;
  const folder = await mkdtemp(resolve(tmpdir(), "area2-tatoeba-coverage-"));
  const tampered = resolve(folder, "tatoeba-report.json");
  try {
    await writeFile(tampered, JSON.stringify(original), "utf8");
    await assert.rejects(
      auditExternalTrainingCoverage({
        tatoebaDistributionReportPath: tampered,
        writeReport: false
      }),
      /recuentos Tatoeba por idioma no coinciden/
    );
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});


test("rechaza un recibo agregado que no pertenece al workflow de importación registrado", async () => {
  const original = JSON.parse(await readFile(
    resolve("reports/tatoeba-cc0-language-distribution-2026-12-03.json"), "utf8"
  ));
  original.workflowRunId += 1;
  const folder = await mkdtemp(resolve(tmpdir(), "area2-tatoeba-workflow-"));
  const tampered = resolve(folder, "tatoeba-report.json");
  try {
    await writeFile(tampered, JSON.stringify(original), "utf8");
    await assert.rejects(
      auditExternalTrainingCoverage({
        tatoebaDistributionReportPath: tampered,
        writeReport: false
      }),
      /no coincide con versión, workflow y licencia/
    );
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});
