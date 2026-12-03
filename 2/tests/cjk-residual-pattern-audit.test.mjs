import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { auditCjkResidualPatterns } from "../scripts/audit-cjk-residual-patterns.mjs";

const REAL_DATA_ROOT = resolve("data");
const REAL_CJK_ROOT = resolve(REAL_DATA_ROOT, "original-written-corpus-30");

async function withWorkspace(run) {
  const root = await mkdtemp(resolve(tmpdir(), "area2-cjk-residual-audit-"));
  try {
    const dataRoot = resolve(root, "data");
    const folder = resolve(dataRoot, "original-written-cjk-fixture");
    await mkdir(folder, { recursive: true });
    const text = "😀  龘靐齉爩龘靐齉爩。";
    const record = {
      schemaVersion: "1.0.0",
      datasetId: "AREA2-CJK-RESIDUAL-AUDIT-FIXTURE",
      documentId: "private-cjk-document-fixture",
      sourceId: "private-cjk-source-fixture",
      baseLanguage: "zh",
      revision: 0,
      text
    };
    await writeFile(resolve(folder, "fixture.jsonl"), JSON.stringify(record) + "\n", "utf8");
    await run(dataRoot, text);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

test("audita offsets UTF-16 después de un prefijo astral y no publica superficies ni IDs", async () => {
  await withWorkspace(async (dataRoot, sourceText) => {
    const report = await auditCjkResidualPatterns({ dataRoot, writeReport: false });
    const zh = report.languages.find(item => item.language === "zh");
    assert.equal(report.cjkDocumentCount, 1);
    assert.equal(zh.documents, 1);
    assert.equal(zh.sourceOffsets.mismatches, 0);
    assert.equal(zh.sourceOffsets.checkedRuns, zh.unresolvedRuns);
    assert.ok(zh.unresolvedGraphemes > 0);
    assert.equal(report.privacy.sourceTextIncluded, false);
    assert.equal(report.privacy.unresolvedSurfacesIncluded, false);
    assert.equal(report.privacy.documentIdsIncluded, false);
    assert.equal(report.privacy.sourceIdsIncluded, false);
    const serialized = JSON.stringify(report);
    assert.equal(serialized.includes(sourceText), false);
    assert.equal(serialized.includes("private-cjk-document-fixture"), false);
    assert.equal(serialized.includes("private-cjk-source-fixture"), false);
  });
});

test("audita el corpus CJK real y separa métricas por zh/ja/th", {
  skip: !existsSync(REAL_CJK_ROOT)
}, async t => {
  const report = await auditCjkResidualPatterns({ writeReport: false });
  assert.equal(report.cjkDocumentCount, 415);
  assert.equal(report.languages.find(item => item.language === "zh").documents, 283);
  assert.equal(report.languages.find(item => item.language === "ja").documents, 66);
  assert.equal(report.languages.find(item => item.language === "th").documents, 66);
  assert.ok(report.languages.every(item => item.partialDocuments === 0));
  assert.ok(report.languages.every(item => item.sourceOffsets.mismatches === 0));
  assert.ok(report.languages.every(item => item.unresolvedRuns > 0));
  assert.ok(report.languages.every(item => item.sourceOffsets.exactMatches === item.sourceOffsets.checkedRuns));
  assert.ok(report.languages.every(item =>
    item.icuWordTiling.fullyTiledRuns + item.icuWordTiling.partiallyTiledRuns +
    item.icuWordTiling.uncoveredRuns === item.unresolvedRuns
  ));
  assert.ok(report.languages.every(item =>
    Object.values(item.graphemeCategories).reduce((sum, value) => sum + value, 0) === item.unresolvedGraphemes
  ));
  t.diagnostic(JSON.stringify(report.languages.map(item => ({
    language: item.language,
    documents: item.documents,
    unresolvedRuns: item.unresolvedRuns,
    unresolvedGraphemes: item.unresolvedGraphemes,
    unresolvedPer1000Graphemes: item.unresolvedPer1000Graphemes,
    maxRunGraphemes: item.maxRunGraphemes,
    lengthBins: item.runsByGraphemeLength,
    scripts: item.scripts,
    wordBoundaryAlignment: item.wordBoundaryAlignment,
    icuWordTiling: item.icuWordTiling,
    repeatedResidualShapes: item.repeatedResidualShapes
  }))));
});
