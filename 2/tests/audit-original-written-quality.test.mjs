import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import {
  analyzeOriginalWrittenCorpusQuality,
  auditOriginalWrittenCorpusQuality,
  buildTokenShingles,
  jaccardSimilarity,
  tokenizeQualityText
} from "../scripts/audit-original-written-quality.mjs";

const fixtureCatalog = Object.freeze({
  baseLanguageCount: 1,
  targetVariantCount: 2,
  packages: new Map([
    ["en", Object.freeze({ baseLanguage: "en", targetVariantTags: ["en", "en-US"] })]
  ]),
  targets: Object.freeze([
    Object.freeze({ baseLanguage: "en", languageTag: "en" }),
    Object.freeze({ baseLanguage: "en", languageTag: "en-US" })
  ])
});

function row(overrides = {}) {
  return {
    schemaVersion: "1.0.0",
    datasetId: "AREA2-DATA119-QUALITY-FIXTURE",
    documentId: "quality-document-001",
    sourceId: "quality-source-001",
    baseLanguage: "en",
    variantTag: "en",
    family: "literary-corpus",
    genre: "original-test-prose",
    text: "A small archive preserved a detailed account of the winter market and the people who repaired its roof.",
    authorshipClass: "assistant-generated-original-project-writing",
    creatorReference: "assistant:openai-gpt-6",
    origin: "project-created",
    humanAuthored: false,
    thirdPartyContentUsed: false,
    translationSource: null,
    sharedSeedReference: null,
    goldStatus: "not-gold",
    productIntakeEligible: false,
    ...overrides
  };
}

function alphabeticWord(index) {
  let value = index + 1;
  let suffix = "";
  while (value > 0) {
    value -= 1;
    suffix = String.fromCharCode(97 + (value % 26)) + suffix;
    value = Math.floor(value / 26);
  }
  return "tok" + suffix + "end";
}

function longDistinctText(start, count = 80) {
  return Array.from({ length: count }, (_, index) => alphabeticWord(start + index)).join(" ");
}

test("tokeniza chino, japonés y tailandés con segmentación ICU word-like", () => {
  const probes = [
    ["zh", "我喜欢阅读不同的故事。"],
    ["ja", "私は図書館で物語を読みます。"],
    ["th", "ฉันชอบอ่านหนังสือในห้องสมุด"]
  ];
  for (const [languageTag, text] of probes) {
    const tokens = tokenizeQualityText(text, languageTag);
    assert.ok(tokens.length >= 2, languageTag + " debe producir más de una unidad word-like.");
    assert.ok(tokens.every(token => token.length > 0));
  }
});

test("construye shingles únicos y calcula Jaccard de forma simétrica", () => {
  const left = buildTokenShingles(["a", "b", "c", "d", "e", "f"], 3);
  const right = buildTokenShingles(["a", "b", "c", "x", "e", "f"], 3);
  assert.equal(left.size, 4);
  assert.equal(right.size, 4);
  assert.equal(jaccardSimilarity(left, right), jaccardSimilarity(right, left));
  assert.ok(jaccardSimilarity(left, right) > 0 && jaccardSimilarity(left, right) < 1);
  assert.equal(jaccardSimilarity(new Set(), new Set(["x"])), 0);
});

test("detecta casi-duplicación superficial entre tags regionales del mismo idioma", () => {
  const originalWords = Array.from({ length: 80 }, (_, index) => alphabeticWord(index));
  const revisedWords = [...originalWords];
  revisedWords[40] = alphabeticWord(500);
  const records = [
    row({ text: originalWords.join(" ") }),
    row({
      documentId: "quality-document-002",
      sourceId: "quality-source-002",
      variantTag: "en-US",
      text: revisedWords.join(" ")
    }),
    row({
      documentId: "quality-document-003",
      sourceId: "quality-source-003",
      text: longDistinctText(1000)
    })
  ];
  const report = analyzeOriginalWrittenCorpusQuality(records, {
    catalog: fixtureCatalog,
    requireCompleteCatalog: false
  });
  assert.equal(report.status, "diagnostic-complete");
  assert.equal(report.inventory.documentCount, 3);
  assert.equal(report.inventory.representedTagCount, 2);
  assert.equal(report.similarity.nearDuplicatePairs, 1);
  assert.equal(report.similarity.crossVariantNearDuplicatePairs, 1);
  assert.equal(report.similarity.strongSimilarityPairs, 0);
  assert.equal(report.similarity.byBaseLanguage[0].eligiblePairComparisons, 3);
  assert.equal(report.gateEffect, "none");
  assert.equal(report.provenance.humanAuthored, false);
  assert.equal(report.provenance.goldStatus, "not-gold");
  const serialized = JSON.stringify(report);
  assert.equal(serialized.includes("quality-document-001"), false);
  assert.equal(serialized.includes("quality-source-001"), false);
  assert.equal(serialized.includes(originalWords[0]), false);
  assert.equal(report.privacy.sourceTextIncluded, false);
  assert.equal(report.privacy.documentIdsIncluded, false);
  assert.equal(report.privacy.sourceIdsIncluded, false);
  assert.equal(report.privacy.individualTextHashesIncluded, false);
});

test("mide párrafos repetidos y señales de estructura sin reescribir el texto", () => {
  const paragraph = "The coastal archive recorded how residents repaired the old wooden bridge after the storm.";
  const text = paragraph + "\n\n" + paragraph + "\n\n" +
    "A separate committee later documented the inspection and reopening of the crossing.";
  const report = analyzeOriginalWrittenCorpusQuality([
    row({ text })
  ], {
    catalog: fixtureCatalog,
    requireCompleteCatalog: false
  });
  assert.equal(report.contentShape.documents, 1);
  assert.equal(report.contentShape.totalParagraphs, 3);
  assert.equal(report.qualityFindings.repeatedParagraphDocuments, 1);
  assert.equal(report.qualityFindings.singleParagraphDocuments, 0);
  assert.equal(report.interpretation, "diagnostic-only-not-a-linguistic-quality-or-plagiarism-verdict");
});

test("rechaza una declaración de autoría o procedencia incompatible con el corpus propio", () => {
  assert.throws(() => analyzeOriginalWrittenCorpusQuality([
    row({ humanAuthored: true })
  ], {
    catalog: fixtureCatalog,
    requireCompleteCatalog: false
  }), /procedencia incompatible en humanAuthored/u);
});

test("detiene el análisis antes de exceder el presupuesto de pares", () => {
  const records = [
    row({ text: longDistinctText(0) }),
    row({ documentId: "quality-document-002", sourceId: "quality-source-002", text: longDistinctText(100) }),
    row({ documentId: "quality-document-003", sourceId: "quality-source-003", text: longDistinctText(200) })
  ];
  assert.throws(() => analyzeOriginalWrittenCorpusQuality(records, {
    catalog: fixtureCatalog,
    requireCompleteCatalog: false,
    maxPairComparisons: 2
  }), /presupuesto de comparaciones/u);
});

test("audita el inventario real 30/97 y mantiene el resultado agregado y no vinculante", {
  skip: !existsSync(resolve("data/original-written-corpus-30"))
}, async t => {
  const report = await auditOriginalWrittenCorpusQuality({ writeReport: false });
  assert.equal(report.status, "diagnostic-complete");
  assert.equal(report.inventory.expectedBaseLanguageCount, 30);
  assert.equal(report.inventory.expectedTagCount, 97);
  assert.equal(report.inventory.representedBaseLanguageCount, 30);
  assert.equal(report.inventory.representedTagCount, 97);
  assert.equal(report.contentShape.documents, report.inventory.documentCount);
  assert.equal(report.byBaseLanguage.length, 30);
  assert.equal(report.byTag.length, 97);
  assert.ok(report.similarity.pairComparisons >= report.similarity.eligiblePairComparisons);
  assert.equal(report.gateEffect, "none");
  assert.equal(report.productIntakeEligible, false);
  assert.equal(report.privacy.sourceTextIncluded, false);
  assert.equal(report.privacy.documentIdsIncluded, false);
  assert.equal(report.privacy.sourceIdsIncluded, false);
  t.diagnostic("DATA-119: " + report.inventory.documentCount +
    " documentos; " + report.similarity.pairComparisons +
    " pares intralengua; " + report.similarity.nearDuplicatePairs +
    " pares candidatos a similitud alta; sin texto ni IDs en el informe.");
});


test("escribe referencias de revisión únicamente en el workspace privado, sin exponer textos", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "area2-data120-private-review-"));
  const dataRoot = resolve(root, "data");
  const privateRoot = resolve(root, ".private-source-intake");
  const corpusDir = resolve(dataRoot, "original-written-fixture");
  const sourceWords = Array.from({ length: 80 }, (_, index) => alphabeticWord(index));
  const changedWords = [...sourceWords];
  changedWords[40] = alphabeticWord(500);
  const first = row({ text: sourceWords.join(" ") });
  const second = row({
    documentId: "quality-document-002",
    sourceId: "quality-source-002",
    variantTag: "en-US",
    text: changedWords.join(" ")
  });
  const sourceText = first.text;
  try {
    await mkdir(corpusDir, { recursive: true });
    await writeFile(resolve(corpusDir, "fixture.jsonl"),
      JSON.stringify(first) + "\n" + JSON.stringify(second) + "\n", "utf8");
    const report = await auditOriginalWrittenCorpusQuality({
      dataRoot,
      catalog: fixtureCatalog,
      requireCompleteCatalog: false,
      privateFindingsRoot: privateRoot,
      privateFindingsPath: "reviews/data120-candidates.json",
      writeReport: false
    });
    assert.equal(report.similarity.nearDuplicatePairs, 1);
    assert.equal(report.privateReviewQueue.status, "written-private-only");
    assert.equal(report.privateReviewQueue.candidatePairCount, 1);
    assert.equal(report.privateReviewQueue.relativePath, "reviews/data120-candidates.json");
    assert.equal(report.privacy.documentIdsIncluded, false);
    const privateJson = await readFile(
      resolve(privateRoot, "reviews/data120-candidates.json"),
      "utf8"
    );
    const queue = JSON.parse(privateJson);
    assert.equal(queue.visibility, "local-private-ignored-by-git");
    assert.equal(queue.referencesContainText, false);
    assert.equal(queue.referencesContainTextHashes, false);
    assert.equal(queue.reviewStatus, "pending-human-review");
    assert.equal(queue.pairs.length, 1);
    assert.equal(queue.pairs[0].left.documentId, "quality-document-001");
    assert.equal(queue.pairs[0].right.documentId, "quality-document-002");
    assert.equal(queue.pairs[0].left.sourceId, "quality-source-001");
    assert.equal(queue.pairs[0].right.variantTag, "en-US");
    assert.equal(privateJson.includes(sourceText), false);
    assert.equal(privateJson.includes("quality-document-003"), false);
    await assert.rejects(
      auditOriginalWrittenCorpusQuality({
        dataRoot,
        catalog: fixtureCatalog,
        requireCompleteCatalog: false,
        privateFindingsRoot: privateRoot,
        privateFindingsPath: "reviews/data120-candidates.json",
        writeReport: false
      }),
      /ya existe; no se sobrescribe/u
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rechaza rutas que intenten sacar la cola privada del workspace ignorado", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "area2-data120-private-path-"));
  const privateRoot = resolve(root, ".private-source-intake");
  const dataRoot = resolve(root, "data");
  try {
    const corpusDir = resolve(dataRoot, "original-written-fixture");
    await mkdir(corpusDir, { recursive: true });
    await writeFile(resolve(corpusDir, "fixture.jsonl"), JSON.stringify(row()) + "\n", "utf8");
    await assert.rejects(
      auditOriginalWrittenCorpusQuality({
        dataRoot,
        catalog: fixtureCatalog,
        requireCompleteCatalog: false,
        privateFindingsRoot: privateRoot,
        privateFindingsPath: "../outside.json",
        writeReport: false
      }),
      /ruta relativa simple/u
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
