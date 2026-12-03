import test from "node:test";
import assert from "node:assert/strict";
import { analyzeArea2WrittenCorpus } from "../scripts/analyze-area2-written-corpus.mjs";

const languages = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const manifest = {
  datasetId: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
  languageCount: 30,
  documentCount: 30,
  variantCount: 30,
  documentsPerTag: 1,
  variantCoverage: { targetVariantCount: 30 },
  languages,
  corpusFiles: ["written-corpus-30.jsonl"],
  provenance: {
    authorshipClass: "assistant-generated-original-project-writing",
    humanAuthored: false,
    thirdPartyContentUsed: false,
    goldStatus: "not-gold"
  }
};
function row(language, index) {
  const text = language === "en" ? "Mara did not leave." :
    language === "es" ? "Mara no llegó." :
    language === "pt" ? "Mara não chegou." :
    language === "fr" ? "Mara ne vient pas." : "texto de prueba";
  return {
    schemaVersion: "1.0.0",
    datasetId: manifest.datasetId,
    documentId: "doc-" + language,
    sourceId: "source-" + language,
    baseLanguage: language,
    variantTag: language,
    family: "literary-corpus",
    genre: "original-short-prose",
    partition: "development",
    revision: 0,
    text,
    authorshipClass: "assistant-generated-original-project-writing",
    humanAuthored: false,
    thirdPartyContentUsed: false,
    goldStatus: "not-gold"
  };
}

test("runs the interpreter over all 30 base-language documents and explicitly abstains on 26", () => {
  const records = languages.map(row);
  const report = analyzeArea2WrittenCorpus(records, manifest);
  assert.equal(report.summary.documents, 30);
  assert.equal(report.summary.candidateAnalysisDocuments, 4);
  assert.equal(report.summary.abstainedDocuments, 26);
  assert.deepEqual(report.summary.supportedLanguages, ["en","es","pt","fr"]);
  assert.equal(report.summary.byLanguage.length, 30);
  assert.equal(report.documents.find(item => item.language === "fr").interpretation.status, "candidate-analysis-available");
  assert.equal(report.documents.find(item => item.language === "zh").interpretation.status, "abstained-unsupported-language");
  assert.equal(report.classification.humanReviewed, false);
  assert.equal(report.classification.gold, false);
  assert.equal(report.summary.byLanguage.reduce((sum, item) => sum + item.documents, 0), 30);
});

test("preserves source identity, source-text hashes, and exact evidence spans", () => {
  const report = analyzeArea2WrittenCorpus(languages.map(row), manifest);
  const french = report.documents.find(item => item.language === "fr");
  assert.match(french.sourceTextSha256, /^[a-f0-9]{64}$/u);
  const finding = french.interpretation.findings[0];
  assert.equal(finding.predicateEvidence.excerpt, "vient");
  assert.ok(Number.isSafeInteger(finding.predicateEvidence.start));
  assert.ok(finding.predicateEvidence.end > finding.predicateEvidence.start);
});

test("rejects duplicate source/document IDs and manifest-count mismatches", () => {
  const records = languages.map(row);
  assert.throws(() => analyzeArea2WrittenCorpus([records[0], records[0], ...records.slice(2)], manifest), /inválido|duplicado/u);
  assert.throws(() => analyzeArea2WrittenCorpus(records.slice(1), manifest), /manifiesto|volumen/u);
});

test("rejects unsupported provenance claims and malformed language variants", () => {
  const records = languages.map(row);
  assert.throws(() => analyzeArea2WrittenCorpus(records.map((item, index) =>
    index === 0 ? { ...item, humanAuthored: true } : item
  ), manifest), /inválido|procedencia/u);
  assert.throws(() => analyzeArea2WrittenCorpus(records.map((item, index) =>
    index === 0 ? { ...item, variantTag: "fr-FR" } : item
  ), manifest), /inválido|procedencia/u);
});
