import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { buildNeuralCorpusPlans } from "../scripts/train-neural-external-corpus.mjs";

const sha = value => createHash("sha256").update(value).digest("hex");
const record = (id, language, text, overrides = {}) => ({
  schemaVersion: "1.0.0",
  documentId: "tatoeba-cc0-2026-12-07-" + id,
  datasetId: "tatoeba-cc0",
  datasetVersion: "2026-12-07",
  baseLanguage: language,
  languageTag: language,
  languageTagWasExplicit: false,
  sourceLanguageCode: language,
  textType: "sentence",
  sourceRecordId: id,
  sourceUrl: "https://downloads.tatoeba.org/exports/sentences_CC0.csv",
  license: "cc0-1.0",
  text,
  textSha256: sha(text),
  audioIncluded: false,
  speakerMetadataIncluded: false,
  ...overrides
});
const catalog = { packages: new Map([["en", {}], ["es", {}], ["ja", {}]]) };

test("separa train y holdout por idioma y mantiene solo CC0 Tatoeba", () => {
  const records = [];
  for (let i = 0; i < 30; i += 1) {
    records.push(record("en-" + i, "en", "The quick brown fox " + i));
    records.push(record("es-" + i, "es", "El zorro marrón rápido " + i));
  }
  records.push(record("ja-1", "ja", "猫が歩く"));
  const result = buildNeuralCorpusPlans(records, { datasetVersion: "2026-12-07", catalog });
  assert.deepEqual(result.representedLanguages, ["en", "es", "ja"]);
  for (const plan of result.plans) {
    assert.ok(plan.trainingDocuments.length > 0);
    const trainIds = new Set(plan.trainingDocuments.map(item => item.documentId));
    assert.ok(plan.evaluationDocuments.every(item => !trainIds.has(item.documentId)));
    assert.ok([...plan.trainingDocuments, ...plan.evaluationDocuments].every(item =>
      item.corpusClass === "external-authorized" && item.languageTag === plan.language
    ));
  }
});

test("rechaza registros no CC0, URL no oficial, hash incorrecto y tags regionales inferidos", () => {
  const invalid = [
    record("bad-license", "en", "some sentence", { license: "cc-by-4.0" }),
    record("bad-url", "en", "some other sentence", { sourceUrl: "https://example.com/file" }),
    record("bad-hash", "en", "another sentence", { textSha256: "0".repeat(64) }),
    record("regional", "es", "texto regional", { languageTag: "es-MX" })
  ];
  const result = buildNeuralCorpusPlans(invalid, { datasetVersion: "2026-12-07", catalog });
  assert.equal(result.plans.length, 0);
  assert.equal(result.rejectedRecords, 4);
});

test("deduplica texto normalizado dentro del idioma y aplica presupuesto", () => {
  const records = [
    record("one", "en", "Hello world"),
    record("two", "en", "HELLO WORLD"),
    record("three", "en", "Another sentence"),
    record("four", "en", "Yet another sentence")
  ];
  const result = buildNeuralCorpusPlans(records, {
    datasetVersion: "2026-12-07", catalog,
    maxDocumentsPerLanguage: 2, maxCodePointsPerLanguage: 100
  });
  assert.equal(result.duplicateTexts, 1);
  assert.ok(result.plans[0].selectedDocuments <= 2);
});
