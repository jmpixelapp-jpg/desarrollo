import test from "node:test";
import assert from "node:assert/strict";
import { sampleNarrativeContextTokens, sampleNarrativeSequenceTokens } from "../dist/index.js";

const words = (prefix, count, start = 1) =>
  Array.from({ length: count }, (_, index) => prefix + (start + index)).join(" ");

test("keeps recent prior-chapter evidence when the current chapter exceeds the full token window", () => {
  const prior = words("priorword", 40);
  const current = words("currentword", 120);
  const selected = sampleNarrativeContextTokens(prior, current, 12, "en");

  assert.equal(selected.length, 12);
  assert.deepEqual(selected.slice(0, 4), ["priorword37", "priorword38", "priorword39", "priorword40"]);
  assert.equal(selected[4], "currentword1");
  assert.equal(selected.at(-1), "currentword120");
  assert.ok(selected.every(token => token.startsWith("priorword") || token.startsWith("currentword")));
});

test("uses the whole window for current-chapter text when no prior context exists", () => {
  const current = words("currentword", 30);
  assert.deepEqual(
    sampleNarrativeContextTokens("", current, 10, "en"),
    sampleNarrativeSequenceTokens(current, 10, "en")
  );
});

test("allocates unused current-chapter budget to the tail of prior context", () => {
  const prior = words("priorword", 20);
  const current = words("currentword", 5);
  const selected = sampleNarrativeContextTokens(prior, current, 12, "en");

  assert.equal(selected.length, 12);
  assert.deepEqual(selected.slice(0, 7), [
    "priorword14", "priorword15", "priorword16", "priorword17",
    "priorword18", "priorword19", "priorword20"
  ]);
  assert.deepEqual(selected.slice(7), [
    "currentword1", "currentword2", "currentword3", "currentword4", "currentword5"
  ]);
});

test("respects the minimum two-token context window with prior evidence", () => {
  const selected = sampleNarrativeContextTokens(
    "priorword1 priorword2",
    "currentword1 currentword2 currentword3",
    2,
    "en"
  );
  assert.equal(selected.length, 2);
  assert.equal(selected[0], "priorword2");
  assert.equal(selected[1], "currentword3");
});
