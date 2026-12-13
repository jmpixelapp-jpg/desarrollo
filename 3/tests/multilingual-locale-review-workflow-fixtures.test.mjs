import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { assessMultilingualLinguisticReviews } from "../dist/multilingual-linguistic-review.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";

const fixtureUrl = new URL("../data/locale-review-workflow-fixtures-97/review-workflow-fixtures.jsonl", import.meta.url);
const fixtures = (await readFile(fixtureUrl, "utf8")).trimEnd().split(/\r?\n/u).map(line => JSON.parse(line));

test("776 fixtures sintéticos cubren exactamente ocho escenarios para cada una de las 97 variantes", () => {
  const expected = Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)
    .flatMap(([language, tags]) => tags.map(variantTag => language + "|" + variantTag)).sort();
  const actual = [...new Set(fixtures.map(row => row.language + "|" + row.variantTag))].sort();
  assert.equal(fixtures.length, 776);
  assert.deepEqual(actual, expected);
  assert.equal(new Set(fixtures.map(row => row.fixtureId)).size, 776);
  for (const key of expected) {
    assert.equal(fixtures.filter(row => row.language + "|" + row.variantTag === key).length, 8, key);
  }
});

test("cada fixture ejecuta el evaluador real y coincide con el estado y decisión esperados", () => {
  for (const fixture of fixtures) {
    const result = assessMultilingualLinguisticReviews(fixture.reviews.map(review => ({ ...review, responseSha256: "a".repeat(64) })));
    assert.equal(result.status, fixture.expected.status, fixture.fixtureId);
    assert.equal(result.decision, fixture.expected.decision, fixture.fixtureId);
    assert.equal(result.countsAsHumanCorpus, false, fixture.fixtureId);
    assert.equal(result.admittedToCorpus, false, fixture.fixtureId);
    if (fixture.expected.reason) {
      assert.ok(result.reasons.includes(fixture.expected.reason), fixture.fixtureId + ": " + result.reasons.join(","));
    }
  }
});

test("fixtures son sintéticos, no contienen respuestas ni ejemplos lingüísticos certificados", () => {
  for (const fixture of fixtures) {
    assert.equal(fixture.synthetic, true);
    assert.equal(fixture.fixtureOnly, true);
    assert.equal(fixture.containsHumanResponse, false);
    assert.equal(fixture.containsSourceText, false);
    assert.equal(fixture.countsAsHumanCorpus, false);
    assert.equal(fixture.countsAsValidatedLanguageExample, false);
    assert.equal(fixture.countsAsApprovedGuideline, false);
    assert.equal(fixture.thirdPartyMaterial, false);
    assert.equal(fixture.scope, "exact-bcp47-variant-only");
  }
});
