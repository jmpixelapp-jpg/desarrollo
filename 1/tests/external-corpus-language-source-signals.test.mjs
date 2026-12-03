import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const matrixUrl = new URL("../data/external-corpus/language-source-signals-2026-12-03.json", import.meta.url);
const sourcesUrl = new URL("../data/external-corpus/sources.json", import.meta.url);

async function loadJson(url) {
  return JSON.parse(await readFile(url, "utf8"));
}

test("la matriz de evidencia externa contiene exactamente los 30 idiomas objetivo", async () => {
  const [matrix, sourceRegistry] = await Promise.all([loadJson(matrixUrl), loadJson(sourcesUrl)]);
  const targetCodes = sourceRegistry.sources.find((item) => item.id === "tatoeba").languageCodes.map((item) => item.base).sort();
  const matrixCodes = matrix.languages.map((item) => item.languageBase).sort();

  assert.equal(matrix.schemaVersion, "external-corpus-language-source-signals/1.0.0");
  assert.equal(matrix.targetLanguageCount, 30);
  assert.equal(matrix.languages.length, 30);
  assert.equal(new Set(matrixCodes).size, 30);
  assert.deepEqual(matrixCodes, targetCodes);
});

test("la nueva muestra temporal de Tatoeba cubre 30/30 con licencias auditadas y sin persistencia", async () => {
  const matrix = await loadJson(matrixUrl);
  const sampled = matrix.languages.filter((item) => item.tatoeba.sampleRecords === 1);
  const cc0 = sampled.filter((item) => item.tatoeba.license === "CC0 1.0");
  const by = sampled.filter((item) => item.tatoeba.license === "CC BY 2.0 FR");
  const persian = matrix.languages.find((item) => item.languageBase === "fa");

  assert.equal(matrix.evidence.tatoeba.workflowRun, "47001114883");
  assert.equal(matrix.evidence.tatoeba.sampleLimitPerLanguage, 1);
  assert.equal(matrix.evidence.tatoeba.languagesWithSamples, 30);
  assert.deepEqual(matrix.evidence.tatoeba.languagesWithoutRecords, []);
  assert.equal(sampled.length, 30);
  assert.equal(cc0.length, 20);
  assert.equal(by.length, 10);
  assert.equal(persian.tatoeba.sampleRecords, 1);
  assert.equal(persian.tatoeba.sourceLanguageCode, "pes");
  assert.equal(persian.tatoeba.license, "CC BY 2.0 FR");
  assert.equal(matrix.evidence.tatoeba.acquisitionErrorCount, 0);
  assert.equal(matrix.evidence.tatoeba.auditStatus, "pass");
  assert.equal(matrix.evidence.tatoeba.auditIssueCount, 0);
  assert.equal(matrix.evidence.tatoeba.retention, "runner-temp-only");
  assert.equal(sampled.every((item) => item.tatoeba.persisted === false), true);
});

test("el lote Tatoeba de gran volumen preparó 58.574 registros verificados en 30 idiomas", async () => {
  const matrix = await loadJson(matrixUrl);
  const large = matrix.evidence.tatoeba.largeScaleEndToEnd;

  assert.equal(large.workflowRun, "47020370054");
  assert.equal(large.status, "prepared-and-reader-verified");
  assert.equal(large.maxPerLanguage, 2000);
  assert.equal(large.targetLanguages, 30);
  assert.equal(large.recordsAcquired, 58574);
  assert.equal(large.languagesWithData, 30);
  assert.deepEqual(large.languagesWithoutData, []);
  assert.equal(large.acquisitionErrors, 0);
  assert.equal(Object.keys(large.recordsByLanguage).length, 30);
  assert.equal(Object.values(large.recordsByLanguage).reduce((a,b) => a+b, 0), 58574);
  assert.equal(large.recordsByLanguage.fa, 2000);
  assert.equal(large.recordsByLanguage.ta, 574);
  assert.equal(large.languages.find((item) => item.languageBase === "fa").sourceLanguageCode, "pes");
  assert.equal(large.auditStatus, "pass");
  assert.equal(large.auditIssueCount, 0);
  assert.equal(large.auditedRecords, 58574);
  assert.equal(large.manifestStatus, "ready");
  assert.equal(large.manifestFileCount, 30);
  assert.equal(large.manifestTotalRecords, 58574);
  assert.equal(large.readerStatus, "consumed");
  assert.equal(large.recordsRead, 58574);
  assert.equal(large.readerFileCount, 30);
  assert.equal(large.verifiedBytes, 65007922);
  assert.equal(large.manifestSha256, "954352edc73811c0b98aa7e93059e0a00dd5e2e9fe8565e9cb5a6b1d877e9d12");
  assert.equal(large.readerSha256, large.manifestSha256);
  assert.deepEqual(large.recordsByLicense, {"CC BY 2.0 FR":49617,"CC0 1.0":8957});
  assert.deepEqual(large.recordsBySource, {tatoeba:58574});
  assert.deepEqual(large.skippedRecordsByReason, {"potential-contact-information":4});
  assert.equal(large.retention, "runner-temporary-storage-only");
  assert.equal(large.storedInRepository, false);
  assert.equal(large.uploadedAsArtifact, false);
  assert.equal(large.localPersistenceAchieved, false);
  assert.equal(large.trainingExecuted, false);
  assert.equal(matrix.training.externalDataPersistedInRepository, false);
  assert.equal(matrix.training.modelTrainingExecuted, false);
  assert.equal(matrix.languages.every((item) => Number.isInteger(item.tatoeba.largeScaleRecords)), true);
  assert.equal(matrix.languages.find((item) => item.languageBase === "ta").tatoeba.largeScaleRecords, 574);
});

test("Common Voice distingue 27 locales exactos de cuatro variantes regionales", async () => {
  const matrix = await loadJson(matrixUrl);
  const exact = matrix.languages.filter((item) => item.commonVoice.exactBaseLocalePackage);
  const regional = matrix.languages.flatMap((item) => item.commonVoice.regionalCandidates);

  assert.equal(exact.length, 27);
  assert.equal(regional.length, 4);
  assert.deepEqual(regional.map((item) => item.locale).sort(), ["sv-SE", "zh-CN", "zh-HK", "zh-TW"]);
  assert.deepEqual(
    exact.map((item) => item.languageBase).sort(),
    matrix.languages.filter((item) => item.commonVoice.exactBaseLocalePackage).map((item) => item.languageBase).sort()
  );
  assert.equal(exact.every((item) => item.commonVoice.downloaded === false), true);
  assert.equal(matrix.evidence.commonVoice.workflowRun, "47051714428");
  assert.equal(matrix.evidence.commonVoice.reviewedAt, "2026-12-03");
  assert.equal(matrix.evidence.commonVoice.catalogReportedTotal, 410);
  assert.equal(matrix.evidence.commonVoice.apiItemsRead, 410);
  assert.equal(matrix.evidence.commonVoice.downloadedPackageCount, 0);
});

test("la matriz del 3 de diciembre registra el top-up Tamil/Urdu sin contar los datos temporales como persistidos", async () => {
  const matrix = await loadJson(matrixUrl);
  const topUp = matrix.evidence.tatoeba.focusedTopUp;

  assert.equal(matrix.reviewedAt, "2026-12-03");
  assert.equal(topUp.workflowRun, "47051331615");
  assert.equal(topUp.status, "prepared-and-trained-requested-languages");
  assert.equal(topUp.targetLanguages, 2);
  assert.equal(topUp.recordsAcquired, 3414);
  assert.deepEqual(topUp.recordsByLanguage, {ta:574,ur:2840});
  assert.equal(topUp.languagesWithData, 2);
  assert.deepEqual(topUp.languagesWithoutData, []);
  assert.equal(topUp.acquisitionErrors, 0);
  assert.equal(topUp.auditStatus, "pass-with-coverage-gaps");
  assert.equal(topUp.auditIssueCount, 0);
  assert.equal(topUp.auditedRecords, 3414);
  assert.equal(topUp.readerStatus, "consumed");
  assert.equal(topUp.recordsRead, 3414);
  assert.deepEqual(topUp.recordsByLanguageRead, {ta:574,ur:2840});
  assert.equal(topUp.trainedProfileStatus, "trained");
  assert.equal(topUp.recordsUsedForProfileTraining, 3414);
  assert.deepEqual(topUp.recordsByLanguageTrained, {ta:574,ur:2840});
  assert.match(topUp.profileSha256, /^[a-f0-9]{64}$/u);
  assert.equal(topUp.neuralModelTrained, false);
  assert.equal(topUp.retention, "runner-temporary-storage-only");
  assert.equal(topUp.storedInRepository, false);
  assert.equal(topUp.uploadedAsArtifact, false);
  assert.equal(topUp.localPersistenceAchieved, false);
  for (const [code,count] of Object.entries(topUp.recordsByLanguage)) {
    const language = matrix.languages.find((item) => item.languageBase === code);
    assert.equal(language.tatoeba.focusedTopUpRecords, count);
    assert.equal(language.tatoeba.focusedTopUpPersisted, false);
  }
  assert.equal(matrix.training.statisticalProfileTrainingExecuted, true);
  assert.equal(matrix.training.statisticalProfileTrainingPersisted, false);
  assert.equal(matrix.training.neuralModelTrained, false);
});

test("la validación end-to-end consumió 3000 registros verificados sin persistir corpus ni entrenar", async () => {
  const matrix = await loadJson(matrixUrl);
  const e2e = matrix.evidence.tatoeba.endToEnd;

  assert.equal(e2e.workflowRun, "47001787296");
  assert.equal(e2e.status, "end-to-end-reader-verified");
  assert.equal(e2e.maxPerLanguage, 100);
  assert.equal(e2e.targetLanguages, 30);
  assert.equal(e2e.recordsAcquired, 3000);
  assert.equal(e2e.languagesWithData, 30);
  assert.deepEqual(e2e.languagesWithoutData, []);
  assert.equal(e2e.acquisitionErrors, 0);
  assert.equal(e2e.auditStatus, "pass");
  assert.equal(e2e.auditIssueCount, 0);
  assert.equal(e2e.auditedRecords, 3000);
  assert.equal(e2e.manifestStatus, "ready");
  assert.equal(e2e.manifestFileCount, 30);
  assert.equal(e2e.manifestTotalRecords, 3000);
  assert.equal(e2e.readerStatus, "consumed");
  assert.equal(e2e.recordsRead, 3000);
  assert.equal(e2e.readerFileCount, 30);
  assert.equal(e2e.verifiedBytes, 3272900);
  assert.equal(e2e.recordsPerLanguage, 100);
  assert.deepEqual(e2e.recordsByLicense, {"CC0 1.0":956,"CC BY 2.0 FR":2044});
  assert.equal(e2e.manifestSha256, "c4ddb3c766dc4b77bb5b2656ddddcfa2afab7d86774263adc92ac074e1e55a9e");
  assert.equal(e2e.retention, "runner-temporary-storage-only");
  assert.equal(e2e.storedInRepository, false);
  assert.equal(e2e.uploadedAsArtifact, false);
  assert.equal(e2e.trainingExecuted, false);
  assert.equal(matrix.training.externalDataPersistedInRepository, false);
  assert.equal(matrix.training.commonVoiceDownloaded, false);
  assert.equal(matrix.training.modelTrainingExecuted, false);
  assert.equal(matrix.languages.find((item) => item.languageBase === "fa").commonVoice.exactBaseLocalePackage, true);
  assert.equal(matrix.languages.find((item) => item.languageBase === "fa").combinedSourceSignal, true);
});
