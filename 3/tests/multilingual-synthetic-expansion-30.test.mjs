import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const languages = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const path = new URL("../data/synthetic-expansion-30/batch-001.jsonl", import.meta.url);

const records = (await readFile(path, "utf8")).trim().split(/\r?\n/u).map(line => JSON.parse(line));

test("adds exactly 60 original synthetic texts across all 30 target languages", () => {
  assert.equal(records.length, 60);
  assert.deepEqual([...new Set(records.map(record => record.language))].sort(), [...languages].sort());
  for (const language of languages) {
    const scoped = records.filter(record => record.language === language);
    assert.equal(scoped.length, 2, language);
    assert.deepEqual(scoped.map(record => record.task).sort(), ["community-coordination","procedural-explanation"]);
  }
});

test("all added texts are original project-authored fixtures, never human corpus", () => {
  const ids = new Set();
  for (const record of records) {
    assert.ok(!ids.has(record.sampleId), record.sampleId);
    ids.add(record.sampleId);
    assert.ok(Array.from(record.text).length >= 40, record.sampleId);
    assert.equal(record.variantScope, "base-language-only");
    assert.equal(record.materialClass, "project-authored-synthetic-expansion-text");
    assert.equal(record.authorship, "assistant-authored-original-synthetic-text");
    assert.equal(record.independentLanguageReview, "pending");
    assert.equal(record.linguisticAssessment, "not-assessed");
    assert.equal(record.countsAsHumanCorpus, false);
    assert.equal(record.countsAsValidatedLanguageExample, false);
    assert.equal(record.countsAsApprovedGuideline, false);
    assert.equal(record.thirdPartyMaterial, false);
    assert.equal(record.translatedFromSharedSeed, false);
    assert.equal(record.createdForProject, true);
    assert.equal(record.synthetic, true);
  }
});
