import test from "node:test";
import assert from "node:assert/strict";
import { analyzeArea2WrittenCorpus } from "../scripts/analyze-area2-written-corpus.mjs";

const languages = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const variantRegistry = {
  requiredLanguageCount: 30,
  requiredVariantCount: 30,
  thirdPartyContentUsed: false,
  languages: languages.map(baseLanguage => ({ baseLanguage, targetVariantTags: [baseLanguage] }))
};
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
    language === "fr" ? "Mara ne vient pas." : language === "de" ? "Mara arbeitet nicht." : language === "it" ? "Luca non lavora." : language === "nl" ? "Mara werkt niet." : language === "sv" ? "Mara arbetar inte." : "texto de prueba";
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
  const report = analyzeArea2WrittenCorpus(records, manifest, variantRegistry);
  assert.equal(report.summary.documents, 30);
  assert.equal(report.summary.candidateAnalysisDocuments, 8);
  assert.equal(report.summary.abstainedDocuments, 22);
  assert.deepEqual(report.summary.supportedLanguages, ["en","es","pt","fr","de","it","nl","sv"]);
  assert.equal(report.summary.byLanguage.length, 30);
  assert.equal(report.documents.find(item => item.language === "fr").interpretation.status, "candidate-analysis-available");
  assert.equal(report.documents.find(item => item.language === "de").interpretation.status, "candidate-analysis-available");
  assert.equal(report.documents.find(item => item.language === "it").interpretation.status, "candidate-analysis-available");
  assert.equal(report.documents.find(item => item.language === "nl").interpretation.status, "candidate-analysis-available");
  assert.equal(report.documents.find(item => item.language === "sv").interpretation.status, "candidate-analysis-available");
  assert.equal(report.documents.find(item => item.language === "zh").interpretation.status, "abstained-unsupported-language");
  assert.equal(report.classification.humanReviewed, false);
  assert.equal(report.classification.gold, false);
  assert.equal(report.summary.byLanguage.reduce((sum, item) => sum + item.documents, 0), 30);
});

test("preserves source identity, source-text hashes, and exact evidence spans", () => {
  const report = analyzeArea2WrittenCorpus(languages.map(row), manifest, variantRegistry);
  const french = report.documents.find(item => item.language === "fr");
  assert.match(french.sourceTextSha256, /^[a-f0-9]{64}$/u);
  const finding = french.interpretation.findings[0];
  assert.equal(finding.predicateEvidence.excerpt, "vient");
  assert.ok(Number.isSafeInteger(finding.predicateEvidence.start));
  assert.ok(finding.predicateEvidence.end > finding.predicateEvidence.start);
});

test("rejects duplicate source/document IDs and manifest-count mismatches", () => {
  const records = languages.map(row);
  assert.throws(() => analyzeArea2WrittenCorpus([records[0], records[0], ...records.slice(2)], manifest, variantRegistry), /inválido|duplicado/u);
  assert.throws(() => analyzeArea2WrittenCorpus(records.slice(1), manifest, variantRegistry), /manifiesto|volumen/u);
});

test("rejects unsupported provenance claims and malformed language variants", () => {
  const records = languages.map(row);
  assert.throws(() => analyzeArea2WrittenCorpus(records.map((item, index) =>
    index === 0 ? { ...item, humanAuthored: true } : item
  ), manifest, variantRegistry), /inválido|procedencia/u);
  assert.throws(() => analyzeArea2WrittenCorpus(records.map((item, index) =>
    index === 0 ? { ...item, variantTag: "fr-FR" } : item
  ), manifest, variantRegistry), /inválido|procedencia/u);
});

test("uses the Area 2 target registry for non-prefix language mappings such as nb-NO to no", () => {
  const tags = languages.map(language => ({
    baseLanguage: language,
    targetVariantTags: language === "no" ? ["no", "nb-NO"] : [language]
  }));
  const registry = {
    requiredLanguageCount: 30,
    requiredVariantCount: 31,
    thirdPartyContentUsed: false,
    languages: tags
  };
  const rows = languages.map(row);
  rows.push({
    ...row("no"),
    documentId: "doc-no-nb",
    sourceId: "source-no-nb",
    variantTag: "nb-NO"
  });
  const expandedManifest = {
    ...manifest,
    documentCount: 31,
    variantCount: 31,
    documentsPerTag: 1,
    variantCoverage: { targetVariantCount: 31 }
  };
  const report = analyzeArea2WrittenCorpus(rows, expandedManifest, registry);
  assert.equal(report.summary.variantCount, 31);
  assert.ok(report.documents.some(item => item.variantTag === "nb-NO" && item.language === "no"));
});

test("rejects duplicate regional tags and per-tag quota drift in the official registry", () => {
  const records = languages.map(row);
  const duplicateTags = variantRegistry.languages.map(item => ({ ...item, targetVariantTags: [...item.targetVariantTags] }));
  duplicateTags[1].targetVariantTags = ["en"];
  assert.throws(() => analyzeArea2WrittenCorpus(records, manifest, {
    ...variantRegistry,
    languages: duplicateTags
  }), /tags vacíos o duplicados/u);

  const quotaDrift = records.map((item, index) =>
    index === 1 ? { ...item, baseLanguage: "en", variantTag: "en" } : item
  );
  assert.throws(() => analyzeArea2WrittenCorpus(quotaDrift, manifest, variantRegistry), /cobertura de tags/u);
});

test("reports exact per-tag coverage and maps each tag to its registered base language", () => {
  const report = analyzeArea2WrittenCorpus(languages.map(row), manifest, variantRegistry);
  assert.equal(report.summary.variantCount, 30);
  assert.equal(report.summary.documentsPerVariantTag, 1);
  assert.equal(report.summary.byVariant.length, 30);
  for (const item of report.summary.byVariant) {
    assert.equal(item.documents, 1, item.variantTag);
    assert.equal(item.language, item.variantTag, item.variantTag);
  }
});

test("rejects missing family, genre, or partition metadata instead of emitting incomplete provenance", () => {
  const records = languages.map(row);
  for (const field of ["family", "genre", "partition"]) {
    const candidate = records.map((item, index) =>
      index === 0 ? { ...item, [field]: "  " } : item
    );
    assert.throws(() => analyzeArea2WrittenCorpus(candidate, manifest, variantRegistry), /inválido|procedencia/u, field);
  }
});

test("aggregates candidate and abstention coverage independently by genre, family, and partition", () => {
  const records = languages.map(row);
  records[0] = { ...records[0], genre: "incident-report", family: "structured-report-corpus", partition: "test" };
  records[1] = { ...records[1], genre: "incident-report", family: "structured-report-corpus", partition: "test" };
  const report = analyzeArea2WrittenCorpus(records, manifest, variantRegistry);
  const genre = report.summary.byGenre.find(item => item.genre === "incident-report");
  const family = report.summary.byFamily.find(item => item.family === "structured-report-corpus");
  const partition = report.summary.byPartition.find(item => item.partition === "test");
  for (const item of [genre, family, partition]) {
    assert.equal(item.documents, 2);
    assert.equal(item.candidateAnalysisDocuments, 1);
    assert.equal(item.abstainedDocuments, 1);
  }
  assert.equal(report.summary.byGenre.reduce((sum, item) => sum + item.documents, 0), 30);
  assert.equal(report.summary.byFamily.reduce((sum, item) => sum + item.documents, 0), 30);
  assert.equal(report.summary.byPartition.reduce((sum, item) => sum + item.documents, 0), 30);
});


test("reconciles candidate and abstention totals independently across every coverage dimension",()=>{
 const records=languages.map(row);
 const report=analyzeArea2WrittenCorpus(records,manifest,variantRegistry);
 const dimensions=[
  report.summary.byLanguage,
  report.summary.byGenre,
  report.summary.byFamily,
  report.summary.byPartition
 ];
 for(const rows of dimensions){
  assert.equal(rows.reduce((sum,item)=>sum+item.documents,0),report.summary.documents);
  assert.equal(rows.reduce((sum,item)=>sum+item.candidateAnalysisDocuments,0),report.summary.candidateAnalysisDocuments);
  assert.equal(rows.reduce((sum,item)=>sum+item.abstainedDocuments,0),report.summary.abstainedDocuments);
  for(const item of rows){
   assert.equal(item.documents,item.candidateAnalysisDocuments+item.abstainedDocuments);
  }
 }
});
