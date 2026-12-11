import test from "node:test";
import assert from "node:assert/strict";
import {
  interleaveWeightedSourceBuckets,
  normalizeSourceSampleWeights
} from "../scripts/weighted-source-sampling.mjs";

test("source sampling defaults to deterministic equal round-robin", () => {
  const sources = new Map([
    ["source-a", ["a1", "a2", "a3"]],
    ["source-b", ["b1", "b2", "b3"]]
  ]);
  assert.deepEqual(interleaveWeightedSourceBuckets(sources), [
    "a1", "b1", "a2", "b2", "a3", "b3"
  ]);
});

test("source weights reallocate a fixed sample budget without duplicating rows", () => {
  const sources = new Map([
    ["project-original", Array.from({ length: 20 }, (_, i) => "p" + i)],
    ["tatoeba-cc0", Array.from({ length: 20 }, (_, i) => "t" + i)]
  ]);
  const selected = interleaveWeightedSourceBuckets(sources, { "tatoeba-cc0": 4 })
    .slice(0, 10);
  assert.deepEqual(selected.filter(value => value.startsWith("t")).length, 8);
  assert.deepEqual(selected.filter(value => value.startsWith("p")).length, 2);
  assert.equal(new Set(selected).size, selected.length);
  assert.deepEqual(
    interleaveWeightedSourceBuckets(sources, { "tatoeba-cc0": 4 }).slice(0, 10),
    selected,
    "weighted interleave must remain deterministic"
  );
});

test("source weights are bounded positive integer multipliers", () => {
  assert.deepEqual(normalizeSourceSampleWeights({ "tatoeba-cc0": 4 }), {
    "tatoeba-cc0": 4
  });
  for (const invalid of [
    { "tatoeba-cc0": 0 },
    { "tatoeba-cc0": -1 },
    { "tatoeba-cc0": 1.5 },
    { "tatoeba-cc0": 9 },
    { "": 2 },
    []
  ]) {
    assert.throws(() => normalizeSourceSampleWeights(invalid));
  }
});
