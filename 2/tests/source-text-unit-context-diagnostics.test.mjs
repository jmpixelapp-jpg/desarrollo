import test from "node:test";
import assert from "node:assert/strict";
import { diagnoseCjkResidualContexts } from "../dist/index.js";

function snapshot(language, documentId, text, overrides = {}) {
  return {
    projectId: "context-project",
    documentId,
    revision: 1,
    language,
    text,
    sourceFormat: "txt",
    ...overrides
  };
}

test("agrega residuos repetidos entre documentos sin publicar sus superficies ni IDs", () => {
  const first = snapshot("zh", "secret-doc-1", "日期彗星陌生词位置");
  const second = snapshot("zh", "secret-doc-2", "日期彗星陌生词位置");
  const report = diagnoseCjkResidualContexts([first, second]);

  assert.equal(report.documentCount, 2);
  assert.equal(report.completeDocuments, 2);
  assert.equal(report.partialDocuments, 0);
  assert.equal(report.status, "complete");
  assert.equal(report.languageMetrics.length, 1);
  assert.equal(report.languageMetrics[0].language, "zh");
  assert.equal(report.languageMetrics[0].documents, 2);
  assert.equal(report.languageMetrics[0].unresolvedRuns, 2);
  assert.equal(report.languageMetrics[0].recurrentResidualPatterns, 1);
  assert.equal(report.recurringResiduals.length, 1);
  assert.equal(report.recurringResiduals[0].documentFrequency, 2);
  assert.equal(report.recurringResiduals[0].occurrences, 2);
  assert.match(report.recurringResiduals[0].fingerprint, /^[a-f0-9]{64}$/);
  assert.equal(report.sourceTextIncluded, false);
  assert.equal(report.documentIdentifiersIncluded, false);

  const serialized = JSON.stringify(report);
  assert.equal(serialized.includes("彗星陌生词"), false);
  assert.equal(serialized.includes("secret-doc-1"), false);
  assert.equal(serialized.includes("secret-doc-2"), false);
});

test("compara contexto completo en chino, japonés y tailandés por clases de unidades", () => {
  const report = diagnoseCjkResidualContexts([
    snapshot("zh", "zh-1", "日期彗星陌生词位置"),
    snapshot("ja", "ja-1", "山中の物語"),
    snapshot("th", "th-1", "ตรวจดาวใหม่เวลา")
  ]);
  assert.deepEqual(report.languageMetrics.map(item => item.language), ["zh", "ja", "th"]);
  assert.ok(report.contextPatterns.some(item =>
    item.language === "zh" &&
    item.leftUnitKind === "lexicon-word-candidate" &&
    item.rightUnitKind === "lexicon-word-candidate"));
  assert.ok(report.contextPatterns.some(item =>
    item.language === "ja" &&
    item.leftUnitKind === "document-start" &&
    item.rightUnitKind === "lexicon-word-candidate"));
  assert.ok(report.contextPatterns.some(item =>
    item.language === "th" &&
    item.leftUnitKind === "lexicon-word-candidate" &&
    item.rightUnitKind === "lexicon-word-candidate"));
  assert.ok(report.languageMetrics.every(item =>
    item.processedCodePoints >= item.unresolvedCodePoints &&
    item.unresolvedCodePointPercent >= 0 && item.unresolvedCodePointPercent <= 100));
});

test("declara documentos parciales y limita el diagnóstico sin perder el estado", () => {
  const report = diagnoseCjkResidualContexts([
    snapshot("zh", "partial-1", "日期彗星陌生词位置")
  ], { maxCodePointsPerDocument: 2 });
  assert.equal(report.status, "partial");
  assert.equal(report.partialDocuments, 1);
  assert.equal(report.completeDocuments, 0);
  assert.ok(report.languageMetrics[0].processedCodePoints < Array.from("日期彗星陌生词位置").length);
});

test("rechaza idiomas ajenos, snapshots duplicados, objetos hostiles y límites inválidos", () => {
  assert.throws(() => diagnoseCjkResidualContexts([snapshot("en", "en-1", "hello")]), /solo admite zh, ja y th/);
  const duplicate = snapshot("ja", "same", "山中の物語");
  assert.throws(() => diagnoseCjkResidualContexts([duplicate, duplicate]), /snapshots duplicados/);
  assert.throws(() => diagnoseCjkResidualContexts([], { maxDocuments: 0 }), /maxDocuments/);
  assert.throws(() => diagnoseCjkResidualContexts([], { minDocumentFrequency: 0 }), /minDocumentFrequency/);
  const hostile = snapshot("zh", "hostile", "未知词");
  Object.defineProperty(hostile, "text", {
    enumerable: true,
    get() { throw new Error("no ejecutar"); }
  });
  assert.throws(() => diagnoseCjkResidualContexts([hostile]), /propiedad ausente o ejecutable/);
});
