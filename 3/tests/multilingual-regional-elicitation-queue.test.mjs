import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";
import { MULTILINGUAL_LOCALE_REVIEW_PROFILES } from "../dist/multilingual-locale-review-catalog.js";

const file = new URL("../data/human-elicitation-prompts-regional/regionalization-work-items.jsonl", import.meta.url);
const rows = (await readFile(file, "utf8")).trim().split(String.fromCharCode(10)).map(line => JSON.parse(line));

test("la cola regional contiene exactamente las 97 variantes target", () => {
  const expected = Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)
    .flatMap(([language, tags]) => tags.map(variantTag => language + ":" + variantTag)).sort();
  const actual = rows.map(row => row.corpusLanguage + ":" + row.variantTag).sort();
  assert.equal(rows.length, 97);
  assert.deepEqual(actual, expected);
  assert.equal(new Set(rows.map(row => row.workItemId)).size, 97);
});

test("cada variante referencia un prompt base existente y la tarea coincide", async () => {
  const promptUrl = new URL("../data/human-elicitation-prompts-30/prompts.jsonl", import.meta.url);
  const baseRows = (await readFile(promptUrl, "utf8")).trim().split(String.fromCharCode(10)).map(line => JSON.parse(line));
  const byLanguage = new Map(baseRows.map(row => [row.language, row]));
  for (const row of rows) {
    const base = byLanguage.get(row.corpusLanguage);
    assert.ok(base, row.corpusLanguage);
    assert.equal(row.basePromptId, base.promptId, row.variantTag);
    assert.equal(row.baseTask, base.task, row.variantTag);
    assert.ok(MULTILINGUAL_LOCALE_REVIEW_PROFILES[row.variantTag], row.variantTag);
  }
});

test("ninguna adaptación regional se presenta como terminada, revisada o dato humano", () => {
  for (const row of rows) {
    assert.equal(row.variantPrompt, null, row.variantTag);
    assert.equal(row.status, "awaiting-regional-linguistic-adaptation", row.variantTag);
    assert.equal(row.independentLanguageReview, "not-started", row.variantTag);
    assert.equal(row.independentReviewersRequired, 2, row.variantTag);
    assert.equal(row.distinctAdjudicatorRequired, true, row.variantTag);
    assert.equal(row.countsAsHumanCorpus, false, row.variantTag);
    assert.equal(row.countsAsReadyRegionalPrompt, false, row.variantTag);
    assert.equal(row.thirdPartyMaterial, false, row.variantTag);
    assert.equal(row.adaptationAuthorship, "pending-project-authoring", row.variantTag);
  }
});

test("cada trabajo exige revisar normas reales sin inferirlas desde BCP-47", () => {
  for (const row of rows) {
    assert.ok(row.adaptationBrief.assessBeforeWriting.length >= 5, row.variantTag);
    assert.ok(row.adaptationBrief.prohibit.includes("inventing local norms from the BCP-47 tag"), row.variantTag);
    assert.ok(row.adaptationBrief.preserve.includes("privacy safeguards"), row.variantTag);
  }
});
