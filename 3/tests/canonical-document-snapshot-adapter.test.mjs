import test from "node:test";
import assert from "node:assert/strict";
import { adaptCanonicalDocumentToLiterarySnapshot } from "../dist/index.js";

function model(overrides = {}) {
  const text = "Título\nAna llegó.";
  const rootId = "document/1:p/1:d/r1";
  const nodes = [
    { id: rootId, kind: "document", order: 0, childIds: ["heading-1", "paragraph-1"],
      sourceRange: { startUtf16: 0, endUtf16: text.length } },
    { id: "heading-1", kind: "heading", order: 1, parentId: rootId, childIds: [],
      sourceRange: { startUtf16: 0, endUtf16: 6, excerpt: "Título" } },
    { id: "paragraph-1", kind: "paragraph", order: 2, parentId: rootId, childIds: [],
      sourceRange: { startUtf16: 7, endUtf16: text.length } }
  ];
  return {
    schemaVersion: "1.0.0", contractVersion: "1.0.0", engineVersion: "0.1.0",
    status: "complete",
    identity: { projectId: "p", documentId: "d", revision: 1 },
    source: {
      fileName: "book.txt", sourceFormat: "txt", encoding: "utf-8", bom: "none",
      byteLength: 20, textLengthUtf16: text.length, lineCount: 2,
      offsetMap: { version: 1, encoding: "utf-8", bomLength: 0, byteLength: 20,
        textLengthUtf16: text.length, checkpointIntervalBytes: 256,
        checkpoints: [{ byteOffset: 0, utf16Offset: 0 },
          { byteOffset: 20, utf16Offset: text.length }] }
    },
    text,
    structure: { rootId, nodes, readingOrder: ["heading-1", "paragraph-1"] },
    integrity: { reconstructionExact: true, coveredUnitsUtf16: text.length,
      uncoveredUnitsUtf16: 0, nodeCount: 3, blockCount: 2,
      separatorCount: 0, listItemCount: 0 },
    issues: [], omittedIssues: 0,
    provenance: { reader: "readTextDocument", segmenter: "segmentTextDocument",
      segmenterVersion: "0.1.0" },
    ...overrides
  };
}
const adapt = (value, language = "es") =>
  adaptCanonicalDocumentToLiterarySnapshot({ model: value, language });

test("adapts canonical identity, exact text and caller-supplied language", () => {
  const result = adapt(model());
  assert.equal(result.status, "complete");
  assert.deepEqual(result.snapshot, {
    projectId: "p", documentId: "d", revision: 1, language: "es",
    text: "Título\nAna llegó.", sourceFormat: "txt"
  });
  assert.equal(result.languageSource, "caller");
  assert.equal(result.contractVersion, "1.0.0");
});
test("preserves canonical reading order and creates exact UTF-16 evidence", () => {
  const result = adapt(model());
  assert.deepEqual(result.structure.readingOrder, ["heading-1", "paragraph-1"]);
  const heading = result.structure.nodes.find(node => node.id === "heading-1");
  assert.equal(heading.evidence.excerpt, "Título");
  assert.equal(heading.evidence.start, 0);
  assert.equal(heading.evidence.end, 6);
  assert.equal(result.snapshot.text.slice(heading.evidence.start, heading.evidence.end), "Título");
});
test("does not infer language from the file name or manuscript", () => {
  assert.throws(() => adaptCanonicalDocumentToLiterarySnapshot({ model: model() }), /language/u);
});
test("rejects unsupported canonical schema and contract versions", () => {
  assert.throws(() => adapt(model({ schemaVersion: "2.0.0" })), /versión/u);
  assert.throws(() => adapt(model({ contractVersion: "2.0.0" })), /versión/u);
});
test("rejects mismatched text length and offset map", () => {
  const value = model();
  value.source.textLengthUtf16 += 1;
  assert.throws(() => adapt(value), /source o mapa de offsets/u);
});
test("rejects node excerpts that do not match the original text", () => {
  const value = model();
  value.structure.nodes[1].sourceRange.excerpt = "Texto alterado";
  assert.throws(() => adapt(value), /excerpt/u);
});
test("rejects offsets that split a UTF-16 surrogate pair", () => {
  const value = model();
  const text = "A😀B";
  value.text = text;
  value.source.textLengthUtf16 = text.length;
  value.source.offsetMap.textLengthUtf16 = text.length;
  value.source.offsetMap.checkpoints = [
    { byteOffset: 0, utf16Offset: 0 },
    { byteOffset: 20, utf16Offset: text.length }
  ];
  value.integrity.coveredUnitsUtf16 = text.length;
  value.structure.nodes[0].sourceRange = { startUtf16: 0, endUtf16: text.length };
  value.structure.nodes[1].sourceRange = { startUtf16: 2, endUtf16: 3 };
  assert.throws(() => adapt(value), /offset UTF-16/u);
});
test("rejects nonreciprocal parent and child references", () => {
  const value = model();
  value.structure.nodes[1].parentId = "missing-parent";
  assert.throws(() => adapt(value), /parentId\/childIds/u);
});
test("preserves partial source status, warnings and omissions", () => {
  const value = model({
    status: "partial",
    integrity: { reconstructionExact: false, coveredUnitsUtf16: 10,
      uncoveredUnitsUtf16: 7, nodeCount: 3, blockCount: 2,
      separatorCount: 0, listItemCount: 0 },
    issues: [{ code: "partial", severity: "warning", message: "Segmentación parcial",
      line: 1, offset: 0 }],
    omittedIssues: 2
  });
  const result = adapt(value, "pt");
  assert.equal(result.status, "partial");
  assert.ok(result.warnings.some(message => message.includes("Segmentación parcial")));
  assert.equal(result.omissions.length, 1);
  assert.equal(result.snapshot.language, "pt");
});
test("rejects duplicate or unknown reading-order references", () => {
  assert.throws(() => adapt(model({
    structure: { ...model().structure, readingOrder: ["heading-1", "heading-1"] }
  })), /readingOrder/u);
});
test("returns deterministic frozen output without mutating the source model", () => {
  const value = model();
  const before = structuredClone(value);
  const first = adapt(value), second = adapt(value);
  assert.deepEqual(first, second);
  assert.deepEqual(value, before);
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.snapshot));
  assert.ok(Object.isFrozen(first.structure.nodes));
  assert.ok(Object.isFrozen(first.structure.nodes[1].evidence));
});

test("rejects non-plain objects and accessor-backed canonical records", () => {
  const inherited = model();
  Object.setPrototypeOf(inherited, { injected: true });
  assert.throws(() => adapt(inherited), /modelo|version|versión/u);
  const accessor = model();
  Object.defineProperty(accessor.identity, "projectId", {
    enumerable: true, get() { throw new Error("getter must not run"); }
  });
  assert.throws(() => adapt(accessor), /identity/u);
});
test("rejects unpaired UTF-16 surrogates in canonical source text", () => {
  const value = model();
  value.text = "\uD800";
  value.source.textLengthUtf16 = 1;
  value.source.offsetMap.textLengthUtf16 = 1;
  value.source.offsetMap.checkpoints = [
    { byteOffset: 0, utf16Offset: 0 },
    { byteOffset: 20, utf16Offset: 1 }
  ];
  value.integrity.coveredUnitsUtf16 = 1;
  value.integrity.uncoveredUnitsUtf16 = 0;
  assert.throws(() => adapt(value), /sustitutos Unicode inválidos/u);
});
test("requires the canonical root node to cover the complete source text", () => {
  const value = model();
  value.structure.nodes[0].sourceRange.endUtf16 -= 1;
  assert.throws(() => adapt(value), /texto completo/u);
});
test("rejects negative structural integrity counters", () => {
  const value = model();
  value.integrity.blockCount = -1;
  assert.throws(() => adapt(value), /integrity/u);
});
