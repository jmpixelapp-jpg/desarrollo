import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const matrixUrl = new URL("../data/external-corpus/language-source-signals-2026-12-02.json", import.meta.url);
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
  assert.equal(matrix.evidence.commonVoice.catalogReportedTotal, 410);
  assert.equal(matrix.evidence.commonVoice.apiItemsRead, 410);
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
