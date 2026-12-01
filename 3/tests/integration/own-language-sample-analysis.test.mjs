import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeStyleMetrics } from "../../dist/index.js";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const samplesPath = resolve(repoRoot, "1/data/own-language-packs/drafts/own-original-language-samples-30-v0.1.0.jsonl");
const expectedLanguages = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];

test("interprets original synthetic sample drafts from all 30 base languages through Area 3", async () => {
  const source = await readFile(samplesPath, "utf8");
  const rows = source.trim().split(/\r?\n/u).map(line => JSON.parse(line));
  assert.equal(rows.length, 90);
  const byLanguage = new Map();
  const results = [];
  for (const row of rows) {
    const result = analyzeStyleMetrics({
      requestId: "sprint-48h-" + row.sampleId,
      projectId: "motor-literario-48h-delivery",
      documentId: row.sampleId,
      revision: 1,
      language: row.languageCode,
      sourceFormat: "txt",
      text: row.text
    });
    assert.equal(result.status, "complete", row.sampleId);
    assert.ok(result.data.characterUnits > 0, row.sampleId);
    assert.ok(result.data.wordCount > 0, row.sampleId);
    byLanguage.set(row.languageCode, (byLanguage.get(row.languageCode) ?? 0) + 1);
    results.push({ sampleId: row.sampleId, language: row.languageCode, wordCount: result.data.wordCount });
  }
  assert.deepEqual([...byLanguage.keys()].sort(), [...expectedLanguages].sort());
  for (const language of expectedLanguages) assert.equal(byLanguage.get(language), 3, language);
  assert.equal(results.length, 90);
});
