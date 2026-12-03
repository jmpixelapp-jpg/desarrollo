import test from "node:test";
import assert from "node:assert/strict";
import { auditExternalTrainingCoverage } from "../scripts/audit-external-training-coverage.mjs";

test("mide la brecha real entre Tatoeba CC0 y Common Voice v27 para catálogo 30/97", async () => {
  const report = await auditExternalTrainingCoverage({ writeReport: false });
  const tatoeba = report.sources.find(item => item.datasetId === "tatoeba-cc0");
  const commonVoice = report.sources.find(item => item.datasetId === "mozilla-common-voice");
  assert.equal(report.target.baseLanguageCount, 30);
  assert.equal(report.target.targetVariantCount, 97);
  assert.equal(tatoeba.acceptedDocuments, 86952);
  assert.equal(tatoeba.representedLanguages, 20);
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
