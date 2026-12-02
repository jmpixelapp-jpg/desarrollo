import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DATA30_LANGUAGES, DATA30_DOCUMENT_COUNT, prepareWrittenCorpus30 } from "../scripts/prepare-written-corpus-30.mjs";

const DIR = dirname(fileURLToPath(import.meta.url));
const CORPUS = resolve(DIR, "../data/original-written-corpus-30/written-corpus-30.jsonl");

test("DATA-30 contiene cuatro géneros de escritos originales distintos por cada uno de los 30 idiomas", async () => {
  const text = await readFile(CORPUS, "utf8");
  const records = text.trimEnd().split("\n").map(line => JSON.parse(line));
  assert.equal(records.length, DATA30_DOCUMENT_COUNT);
  assert.deepEqual([...new Set(records.map(item => item.baseLanguage))], DATA30_LANGUAGES);
  assert.equal(new Set(records.map(item => item.documentId)).size, 120);
  assert.equal(new Set(records.map(item => item.sourceId)).size, 120);
  assert.equal(new Set(records.map(item => item.text)).size, 120);
  for (const code of DATA30_LANGUAGES) {
    const group = records.filter(item => item.baseLanguage === code);
    assert.equal(group.length, 4, code);
    for (const genre of ["original-short-prose","original-dialogue","original-description","original-letter"]) {
      assert.equal(group.filter(item => item.genre === genre).length, 1, code + " " + genre);
    }
    assert.equal(group.filter(item => item.family === "literary-corpus").length, 3, code);
    assert.equal(group.filter(item => item.family === "dialogue-corpus").length, 1, code);
    assert.ok(group.every(item => item.variantTag === code), code);
  }
  assert.ok(records.every(item => item.humanAuthored === false));
  assert.ok(records.every(item => item.thirdPartyContentUsed === false));
  assert.ok(records.every(item => item.goldStatus === "not-gold"));
  assert.ok(records.every(item => item.productIntakeEligible === false));
});

test("los 120 escritos atraviesan el observador integrado sin filtrar el texto fuente", async () => {
  const report = await prepareWrittenCorpus30({ writeReport: false });
  console.log("DATA-30_ACQUISITION_SUMMARY " + JSON.stringify({
    languages: report.languageCount,
    documents: report.documentCount,
    uniqueTexts: report.uniqueTextCount,
    literary: report.literaryCount,
    dialogues: report.dialogueCount,
    genres: report.genreCounts,
    completeDocuments: report.completeDocuments,
    partialDocuments: report.partialDocuments,
    processedTextUnits: report.documents.reduce((sum, item) => sum + item.processedTextUnits, 0),
    scriptMismatches: report.documents.filter(item => item.scriptFit === "mismatch").length,
    directionMismatches: report.documents.filter(item => item.directionFit === "mismatch").length,
    processedTextUnits: report.documents.reduce((sum, item) => sum + item.processedTextUnits, 0)
  }));
  assert.equal(report.languageCount, 30);
  assert.equal(report.documentCount, 120);
  assert.equal(report.uniqueTextCount, 120);
  assert.equal(report.literaryCount, 90);
  assert.equal(report.dialogueCount, 30);
  assert.equal(report.documents.length, 120);
  assert.ok(report.documents.every(item => item.sha256.length === 64 && item.utf8Bytes > 0 && item.codePoints > 0));
  assert.ok(report.documents.every(item => item.status === "complete"));
  assert.ok(report.documents.every(item => item.scriptFit !== "mismatch"));
  assert.ok(report.documents.every(item => item.directionFit !== "mismatch"));
  assert.deepEqual(report.genreCounts, {
    "original-short-prose": 30,
    "original-dialogue": 30,
    "original-description": 30,
    "original-letter": 30
  });
  assert.ok(report.languages.every(item => item.documents === 4 && item.literary === 3 && item.dialogue === 1));
  assert.equal(report.privacy.sourceTextIncluded, false);
  assert.equal(report.privacy.sourceSurfacesIncluded, false);
  assert.equal(report.gateEffect, "none");
});
