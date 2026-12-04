import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { auditCjkResidualPatterns } from "../scripts/audit-cjk-residual-patterns.mjs";

const REAL_DATA_ROOT = resolve("data");
const REAL_CJK_ROOT = resolve(REAL_DATA_ROOT, "original-written-corpus-30");

async function withWorkspace(run, text = "😀  龘靐齉爩龘靐齉爩。") {
  const root = await mkdtemp(resolve(tmpdir(), "area2-cjk-residual-audit-"));
  try {
    const dataRoot = resolve(root, "data");
    const folder = resolve(dataRoot, "original-written-cjk-fixture");
    await mkdir(folder, { recursive: true });
    const record = {
      schemaVersion: "1.0.0",
      datasetId: "AREA2-CJK-RESIDUAL-AUDIT-FIXTURE",
      documentId: "private-cjk-document-fixture",
      sourceId: "private-cjk-source-fixture",
      baseLanguage: "zh",
      variantTag: "zh-Hans",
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
    const simplified = report.byTag.find(item => item.tag === "zh-Hans");
    assert.ok(simplified);
    assert.equal(simplified.documents, 1);
    assert.equal(simplified.unresolvedRuns, zh.unresolvedRuns);
    assert.equal(simplified.unresolvedGraphemes, zh.unresolvedGraphemes);
    assert.equal(simplified.sourceOffsets.mismatches, 0);
    assert.equal(report.byTag.reduce((sum, item) => sum + item.documents, 0), 1);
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
  assert.equal(report.cjkDocumentCount, 421);
  assert.equal(report.languages.find(item => item.language === "zh").documents, 285);
  assert.equal(report.languages.find(item => item.language === "ja").documents, 68);
  assert.equal(report.languages.find(item => item.language === "th").documents, 68);
  assert.ok(report.languages.every(item => item.partialDocuments === 0));
  assert.ok(report.languages.every(item => item.sourceOffsets.mismatches === 0));
  assert.ok(report.languages.every(item => item.unresolvedRuns > 0));
  assert.ok(report.languages.every(item => item.sourceOffsets.exactMatches === item.sourceOffsets.checkedRuns));
  assert.equal(report.byTag.length, 13);
  assert.equal(report.byTag.reduce((sum, item) => sum + item.documents, 0), 421);
  assert.ok(report.byTag.every(item => item.partialDocuments === 0));
  assert.ok(report.byTag.every(item => item.sourceOffsets.mismatches === 0));
  assert.ok(report.byTag.every(item => item.sourceOffsets.exactMatches === item.sourceOffsets.checkedRuns));
  assert.ok(report.byTag.every(item => item.documents > 0));
  assert.ok(report.languages.every(item =>
    item.icuWordTiling.fullyTiledRuns + item.icuWordTiling.partiallyTiledRuns +
    item.icuWordTiling.uncoveredRuns === item.unresolvedRuns
  ));
  assert.ok(report.languages.every(item =>
    Object.values(item.graphemeCategories).reduce((sum, value) => sum + value, 0) === item.unresolvedGraphemes
  ));
  t.diagnostic("CJK por tag: " + JSON.stringify(report.byTag.map(item => ({
    tag: item.tag,
    documents: item.documents,
    unresolvedRuns: item.unresolvedRuns,
    unresolvedGraphemes: item.unresolvedGraphemes,
    unresolvedPer1000Graphemes: item.unresolvedPer1000Graphemes,
    repeatedResidualShapes: item.repeatedResidualShapes
  }))));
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

test("DATA-139 agrega spans ICU y tramos residuales en barrido indexado sin reconstruir listas por tramo", async () => {
  const repetitions = 4_000;
  const sourceText = "😀" + "未知!".repeat(repetitions);
  await withWorkspace(async (dataRoot, text) => {
    const unresolvedRuns = [];
    const icuWordSegments = [];
    for (let index = 0; index < repetitions; index += 1) {
      const start = 2 + index * 3;
      unresolvedRuns.push({ start, end: start + 2, surface: "未知" });
      icuWordSegments.push({ start, end: start + 2 });
    }
    const report = await auditCjkResidualPatterns({
      dataRoot,
      writeReport: false,
      observe: () => ({ status: "complete", unresolvedRuns, icuWordSegments })
    });
    const zh = report.languages.find(item => item.language === "zh");
    assert.equal(text.length, sourceText.length);
    assert.equal(zh.unresolvedRuns, repetitions);
    assert.equal(zh.sourceOffsets.mismatches, 0);
    assert.equal(zh.icuWordTiling.candidateSegments, repetitions);
    assert.equal(zh.icuWordTiling.fullyTiledRuns, repetitions);
    assert.equal(zh.icuWordTiling.partiallyTiledRuns, 0);
    assert.equal(zh.icuWordTiling.uncoveredRuns, 0);
    assert.equal(zh.icuWordTiling.coveredUtf16Units, repetitions * 2);
    const zhTag = report.byTag.find(item => item.tag === "zh-Hans");
    assert.equal(zhTag.icuWordTiling.fullyTiledRuns, repetitions);
  }, sourceText);
});