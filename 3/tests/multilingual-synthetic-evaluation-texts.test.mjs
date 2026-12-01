import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";

const samplesUrl = new URL("../data/synthetic-evaluation-texts-30/samples.jsonl", import.meta.url);
const queueUrl = new URL("../data/synthetic-regional-evaluation-work-queue-97/work-items.jsonl", import.meta.url);
const samples = (await readFile(samplesUrl, "utf8")).trimEnd().split(/\r?\n/u).map(line => JSON.parse(line));
const queue = (await readFile(queueUrl, "utf8")).trimEnd().split(/\r?\n/u).map(line => JSON.parse(line));

test("hay exactamente un texto sintético original para cada uno de los 30 idiomas base", () => {
  const languages = Object.keys(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE).sort();
  assert.equal(samples.length, 30);
  assert.deepEqual(samples.map(row => row.language).sort(), languages);
  assert.equal(new Set(samples.map(row => row.sampleId)).size, 30);
  assert.ok(samples.every(row => typeof row.text === "string" && row.text.trim().length >= 80));
});

test("cada muestra identifica autoría sintética y nunca se presenta como dato humano o validado", () => {
  for (const row of samples) {
    assert.equal(row.variantScope, "base-language-only");
    assert.equal(row.materialClass, "project-authored-synthetic-evaluation-text");
    assert.equal(row.authorship, "assistant-authored-original-synthetic-text");
    assert.equal(row.independentLanguageReview, "pending");
    assert.equal(row.linguisticAssessment, "not-assessed");
    assert.equal(row.expectedResult, "awaiting-independent-specialist-review");
    assert.equal(row.synthetic, true);
    assert.equal(row.countsAsHumanCorpus, false);
    assert.equal(row.countsAsValidatedLanguageExample, false);
    assert.equal(row.countsAsApprovedGuideline, false);
    assert.equal(row.thirdPartyMaterial, false);
    assert.equal(row.translatedFromSharedSeed, false);
    assert.equal(row.createdForProject, true);
    assert.equal(row.reviewDimensions.length, 8);
  }
});

test("cola regional cubre exactamente las 97 variantes y no copia texto base como adaptación", () => {
  const expected = Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)
    .flatMap(([language, tags]) => tags.map(variantTag => language + "|" + variantTag)).sort();
  const actual = queue.map(row => row.language + "|" + row.variantTag).sort();
  assert.equal(queue.length, 97);
  assert.deepEqual(actual, expected);
  assert.equal(new Set(queue.map(row => row.workItemId)).size, 97);
  for (const row of queue) {
    assert.equal(row.regionalText, null);
    assert.equal(row.adaptationStatus, "awaiting-specialist-regional-adaptation");
    assert.equal(row.independentReviewersRequired, 2);
    assert.equal(row.adjudicatorRequiredOnDisagreement, true);
    assert.equal(row.independentLanguageReview, "pending");
    assert.equal(row.countsAsHumanCorpus, false);
    assert.equal(row.countsAsValidatedLanguageExample, false);
    assert.equal(row.countsAsApprovedGuideline, false);
    assert.equal(row.thirdPartyMaterial, false);
    assert.equal(row.translatedFromSharedSeed, false);
    assert.equal(row.createdForProject, true);
  }
});
