import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";

const DIMENSIONS = [
  "naturalness", "orthography", "grammar", "lexicalFit",
  "pragmatics", "regionalFit", "originality", "privacy"
];

test("la cola de rúbricas cubre exactamente las 97 variantes y 30 idiomas", async () => {
  const source = await readFile(new URL("../data/locale-quality-rubric-work-items-97/rubric-work-items.jsonl", import.meta.url), "utf8");
  const rows = source.trimEnd().split(/\r?\n/u).map(line => JSON.parse(line));
  const expected = Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)
    .flatMap(([language, tags]) => tags.map(variantTag => language + "|" + variantTag)).sort();
  const actual = rows.map(row => row.language + "|" + row.variantTag).sort();
  assert.equal(rows.length, 97);
  assert.deepEqual(actual, expected);
  assert.equal(new Set(rows.map(row => row.workItemId)).size, 97);
  assert.equal(new Set(rows.map(row => row.language)).size, 30);
});

test("cada variante tiene ocho dimensiones, evidencia requerida y estado pendiente", async () => {
  const source = await readFile(new URL("../data/locale-quality-rubric-work-items-97/rubric-work-items.jsonl", import.meta.url), "utf8");
  const rows = source.trimEnd().split(/\r?\n/u).map(line => JSON.parse(line));
  for (const row of rows) {
    assert.equal(row.scope, "exact-bcp47-variant-only");
    assert.deepEqual(row.checks.map(check => check.dimension), DIMENSIONS);
    assert.ok(row.checks.every(check => check.question && check.languageSpecificInvestigation && check.requiredEvidence));
    assert.equal(row.independentHumanReview, "pending");
    assert.equal(row.status, "awaiting-specialist-authored-guideline");
    assert.equal(row.countsAsApprovedGuideline, false);
    assert.equal(row.countsAsHumanCorpus, false);
    assert.equal(row.thirdPartyMaterial, false);
    assert.equal(row.createdForProject, true);
  }
});

test("la cola no propaga aprobaciones entre variantes ni reduce la exigencia de originalidad y privacidad", async () => {
  const source = await readFile(new URL("../data/locale-quality-rubric-work-items-97/rubric-work-items.jsonl", import.meta.url), "utf8");
  const rows = source.trimEnd().split(/\r?\n/u).map(line => JSON.parse(line));
  for (const row of rows) {
    for (const dimension of ["originality", "privacy"]) {
      const check = row.checks.find(item => item.dimension === dimension);
      assert.match(check.decisionRule, /pass obligatorio/u);
    }
  }
  assert.equal(rows.filter(row => row.status !== "awaiting-specialist-authored-guideline").length, 0);
});
