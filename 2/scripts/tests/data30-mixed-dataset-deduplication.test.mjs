import test from "node:test";
import assert from "node:assert/strict";
import { createExampleDeduplicator, exampleFingerprint } from "../build-data30-mixed-nine-task-dataset.mjs";

function row(overrides = {}) {
  return {
    task: "generation",
    sourceLanguageTag: "es-MX",
    targetLanguageTag: "es-MX",
    inputText: "El café está aquí.",
    targetText: "La casa azul.",
    provenance: { sourceId: "source-a", documentId: "a".repeat(64) },
    ...overrides
  };
}

test("example fingerprint normalizes NFC and whitespace without collapsing distinct tags or tasks", () => {
  const a = row({ inputText: "cafe\u0301  aquí", targetText: "La casa\nazul." });
  const b = row({ inputText: "café aquí", targetText: "La casa azul." });
  assert.equal(exampleFingerprint(a), exampleFingerprint(b));
  assert.notEqual(exampleFingerprint(a), exampleFingerprint(row({ targetLanguageTag: "es-ES" })));
  assert.notEqual(exampleFingerprint(a), exampleFingerprint(row({ task: "context" })));
});

test("deduplication preserves holdout copies before dev and training and records collisions", () => {
  const dedupe = createExampleDeduplicator();
  const shared = row();
  assert.equal(dedupe.keep(shared, "test"), true);
  assert.equal(dedupe.keep(row({ provenance: { sourceId: "source-b", documentId: "b".repeat(64) } }), "dev"), false);
  assert.equal(dedupe.keep(row({ provenance: { sourceId: "source-c", documentId: "c".repeat(64) } }), "train"), false);
  assert.equal(dedupe.keep(row({ targetText: "Otra respuesta." }), "train"), true);
  assert.equal(dedupe.keep(row({ targetText: "Otra respuesta." }), "train"), false);
  const summary = dedupe.summary();
  assert.deepEqual(summary.splitPriority, ["test", "dev", "train"]);
  assert.equal(summary.uniqueExampleFingerprints, 2);
  assert.equal(summary.duplicatesDropped, 3);
  assert.equal(summary.bySplit.dev.crossSplitDuplicates, 1);
  assert.equal(summary.bySplit.train.crossSplitDuplicates, 1);
  assert.equal(summary.bySplit.train.sameSplitDuplicates, 1);
  assert.equal(summary.bySplit.test.kept, 1);
});

test("deduplicator rejects unknown split names and invalid rows", () => {
  const dedupe = createExampleDeduplicator();
  assert.throws(() => dedupe.keep(row(), "validation"), /Split DATA-30 inválido/u);
  assert.throws(() => exampleFingerprint({ task: "invalid" }), /ejemplo DATA-30 inválido/u);
});
