import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  observeNarrativeQuoteBoundaries,
  observeNarrativeNumericSequences,
  observeNarrativeSourceSurface,
  segmentNarrativeGraphemes
} from "../dist/index.js";

const TEST_DIRECTORY = dirname(fileURLToPath(import.meta.url));
const REGISTRY_PATH = resolve(
  TEST_DIRECTORY,
  "../data/assistant-generated-corpus-pilot/registry.json"
);

async function loadVariantRecords() {
  const registry = JSON.parse(await readFile(REGISTRY_PATH, "utf8"));
  assert.equal(registry.languages.length, 30);
  const records = registry.languages.flatMap(language =>
    language.variantTags.map(variantTag => ({
      language: language.baseLanguage,
      variantTag
    }))
  );
  assert.equal(records.length, 97);
  assert.equal(new Set(records.map(item => item.variantTag)).size, 97);
  return records;
}

function makeSnapshot(language, variantTag, label, text) {
  return {
    projectId: "area2-own-boundary-regressions",
    documentId: variantTag + "-" + label,
    revision: 0,
    language,
    text,
    sourceFormat: "txt"
  };
}

function assertExactPendingTail(text, result, label) {
  assert.equal(result.status, "partial", label + " debe declarar partial");
  assert.ok(result.unprocessedRange, label + " debe informar la cola");
  assert.equal(
    result.processedTextUnits,
    result.unprocessedRange.start,
    label + " no puede declarar procesado el rango pendiente"
  );
  assert.ok(result.unprocessedRange.start >= 0, label + " debe usar un offset no negativo");
  assert.ok(result.unprocessedRange.start < result.unprocessedRange.end, label + " debe dejar una cola no vacía");
  assert.equal(result.unprocessedRange.end, text.length, label + " debe preservar hasta el final");
  assert.equal(
    text.slice(result.unprocessedRange.start, result.unprocessedRange.end),
    text.slice(result.processedTextUnits),
    label + " debe conservar la cola literal"
  );
}

test("preserva límites CRLF, variation selector, ZWJ, RI e Indic en las 97 variantes", async () => {
  const records = await loadVariantRecords();
  const cases = [
    { label: "crlf", text: "X\r\nY", maxCodePoints: 2, prefix: "X", tail: "\r\nY" },
    { label: "variation-selector", text: "X✈️Y", maxCodePoints: 2, prefix: "X", tail: "✈️Y" },
    { label: "zwj", text: "X👩‍🚀Y", maxCodePoints: 2, prefix: "X", tail: "👩‍🚀Y" },
    { label: "regional-indicator", text: "X🇧🇷Y", maxCodePoints: 2, prefix: "X", tail: "🇧🇷Y" },
    { label: "indic-linker", text: "Xक्षY", maxCodePoints: 3, prefix: "X", tail: "क्षY" }
  ];

  for (const record of records) {
    for (const item of cases) {
      const result = segmentNarrativeGraphemes(
        makeSnapshot(record.language, record.variantTag, item.label, item.text),
        { maxCodePoints: item.maxCodePoints }
      );
      assertExactPendingTail(item.text, result, record.variantTag + "/" + item.label);
      assert.equal(result.clusters.length, 1, record.variantTag + "/" + item.label);
      assert.equal(result.clusters[0].start, 0, record.variantTag + "/" + item.label);
      assert.equal(result.clusters[0].end, item.prefix.length, record.variantTag + "/" + item.label);
      assert.equal(result.clusters[0].surface, item.prefix, record.variantTag + "/" + item.label);
      assert.equal(
        item.text.slice(result.unprocessedRange.start),
        item.tail,
        record.variantTag + "/" + item.label
      );
      assert.equal(
        item.text.slice(result.clusters[0].start, result.clusters[0].end),
        result.clusters[0].surface,
        record.variantTag + "/" + item.label
      );
    }
  }
});

test("preserva citas anidadas y deja la siguiente frontera pendiente en las 97 variantes", async () => {
  const records = await loadVariantRecords();
  const text = "«exterior “interior” cierre» y “final”";
  const closingInnerQuote = text.indexOf("”");

  for (const record of records) {
    const snapshot = makeSnapshot(record.language, record.variantTag, "nested-quotes", text);
    const complete = observeNarrativeQuoteBoundaries(snapshot);
    assert.equal(complete.status, "complete", record.variantTag);
    assert.equal(complete.maximumNestingDepth, 2, record.variantTag);
    assert.equal(complete.quotedSpans.length, 3, record.variantTag);
    assert.ok(complete.quotedSpans.some(span =>
      span.depth === 1 && span.content === "interior"
    ), record.variantTag);
    assert.ok(complete.quotedSpans.every(span =>
      text.slice(span.start, span.end) === span.surface
    ), record.variantTag);

    const limited = observeNarrativeQuoteBoundaries(snapshot, { maxQuoteMarks: 2 });
    assertExactPendingTail(text, limited, record.variantTag + "/nested-quote-budget");
    assert.equal(limited.processedTextUnits, closingInnerQuote, record.variantTag);
    assert.equal(limited.quotedSpans.length, 0, record.variantTag);
    assert.equal(limited.openCandidates.length, 2, record.variantTag);
    assert.deepEqual(
      limited.openCandidates.map(candidate => candidate.openingDelimiter),
      ["«", "“"],
      record.variantTag
    );
    assert.ok(limited.openCandidates.every(candidate =>
      candidate.status === "open-at-budget" &&
      candidate.observedEnd === limited.processedTextUnits
    ), record.variantTag);
    assert.equal(text.slice(limited.unprocessedRange.start), "” cierre» y “final”", record.variantTag);
    assert.ok(limited.delimiters.every(delimiter =>
      delimiter.end <= limited.processedTextUnits &&
      text.slice(delimiter.start, delimiter.end) === delimiter.surface
    ), record.variantTag);
  }
});

test("agrupa separadores numéricos y preserva el tercer candidato en las 97 variantes", async () => {
  const records = await loadVariantRecords();
  const text = "12/٣٤ ５６ 7/8/9";

  for (const record of records) {
    const snapshot = makeSnapshot(record.language, record.variantTag, "multiple-numbers", text);
    const complete = observeNarrativeNumericSequences(snapshot);
    assert.equal(complete.status, "complete", record.variantTag);
    assert.deepEqual(
      complete.candidates.map(candidate => candidate.surface),
      ["12/٣٤", "５６", "7/8/9"],
      record.variantTag
    );
    assert.ok(complete.candidates.every(candidate =>
      text.slice(candidate.start, candidate.end) === candidate.surface
    ), record.variantTag);

    const limited = observeNarrativeNumericSequences(snapshot, { maxCandidates: 2 });
    assertExactPendingTail(text, limited, record.variantTag + "/numeric-budget");
    assert.deepEqual(
      limited.candidates.map(candidate => candidate.surface),
      ["12/٣٤", "５６"],
      record.variantTag
    );
    assert.equal(limited.unprocessedRange.start, text.indexOf("7/8/9"), record.variantTag);
    assert.equal(text.slice(limited.unprocessedRange.start), "7/8/9", record.variantTag);
  }
});

test("limita la lectura escalar de textos largos sin perder offsets después de un emoji", async () => {
  const records = await loadVariantRecords();
  const text = "A😀B " + "x".repeat(4096) + " “cola final”";

  for (const record of records) {
    const result = observeNarrativeSourceSurface(
      makeSnapshot(record.language, record.variantTag, "long-scalar-budget", text),
      { maxCodePoints: 2 }
    );
    assert.equal(result.status, "partial", record.variantTag);
    assert.equal(result.counts.codePoints, 2, record.variantTag);
    assert.equal(result.counts.utf16Units, 3, record.variantTag);
    assert.deepEqual(
      result.observations.map(item => [item.start, item.end, item.surface]),
      [[0, 1, "A"], [1, 3, "😀"]],
      record.variantTag
    );
    assert.ok(result.unprocessedRange, record.variantTag);
    assert.equal(result.unprocessedRange.end, text.length, record.variantTag);
    assert.equal(result.processedTextUnits, result.unprocessedRange.start, record.variantTag);
    assert.ok(result.unprocessedRange.start <= 3, record.variantTag);
  }
});

test("respeta un presupuesto pequeño en un documento largo conservando el grafema completo", async () => {
  const records = await loadVariantRecords();
  const text = ("A\u0301B C ").repeat(512);

  for (const record of records) {
    const result = segmentNarrativeGraphemes(
      makeSnapshot(record.language, record.variantTag, "long-grapheme-budget", text),
      { maxGraphemes: 3 }
    );
    assertExactPendingTail(text, result, record.variantTag + "/long-grapheme-budget");
    assert.equal(result.clusters.length, 3, record.variantTag);
    assert.deepEqual(
      result.clusters.map(cluster => cluster.surface),
      ["A\u0301", "B", " "],
      record.variantTag
    );
    assert.ok(result.clusters.every(cluster =>
      text.slice(cluster.start, cluster.end) === cluster.surface
    ), record.variantTag);
  }
});
