import test from "node:test";
import assert from "node:assert/strict";
import { analyzeMultilingualTextIntegrity } from "../dist/multilingual-text-integrity.js";

function input(text, overrides = {}) {
  return {
    requestId: "integrity-test",
    projectId: "project-fixture",
    documentId: "document-fixture",
    revision: 1,
    language: "es",
    sourceFormat: "txt",
    text,
    ...overrides
  };
}

test("counts UTF-16 units and Unicode scalar values separately", () => {
  const result = analyzeMultilingualTextIntegrity(input("A😀B"));
  assert.equal(result.data.utf16Length, 4);
  assert.equal(result.data.unicodeScalarCount, 3);
  assert.equal(result.data.hasUnpairedSurrogate, false);
});

test("reports decomposed text without normalizing or mutating it", () => {
  const text = "Cafe\u0301";
  const result = analyzeMultilingualTextIntegrity(input(text));
  assert.equal(result.data.normalization.status, "normalization-would-change-text");
  assert.equal(result.data.normalization.changed, true);
  assert.equal(text, "Cafe\u0301");
});

test("detects isolated high and low surrogates with original UTF-16 offsets", () => {
  const text = "a\ud800b\udc00";
  const result = analyzeMultilingualTextIntegrity(input(text));
  const findings = result.data.findings.filter(item => item.kind === "unpaired-surrogate");
  assert.equal(findings.length, 2);
  assert.deepEqual(findings.map(item => [item.start, item.end]), [[1, 2], [3, 4]]);
  assert.equal(result.data.hasUnpairedSurrogate, true);
  assert.equal(result.data.unicodeScalarCount, 2);
});

test("distinguishes bidi controls, invisible format characters and forbidden controls", () => {
  const result = analyzeMultilingualTextIntegrity(input("عربي\u200f نص\u200b\u0000"));
  assert.equal(result.data.findingCounts["bidirectional-control"], 1);
  assert.equal(result.data.findingCounts["invisible-format-character"], 1);
  assert.equal(result.data.findingCounts["forbidden-control"], 1);
});

test("reports replacement characters as possible lossy decoding evidence", () => {
  const result = analyzeMultilingualTextIntegrity(input("texto\ufffd"));
  assert.equal(result.data.findingCounts["replacement-character"], 1);
});

test("reports mixed newline conventions without rewriting line endings", () => {
  const text = "uno\r\ndos\ntres\rcuatro";
  const result = analyzeMultilingualTextIntegrity(input(text));
  assert.deepEqual(result.data.newlineStyles, ["LF", "CRLF", "CR"]);
  assert.equal(text, "uno\r\ndos\ntres\rcuatro");
});

test("keeps legitimate tabs and line breaks outside forbidden-control findings", () => {
  const result = analyzeMultilingualTextIntegrity(input("línea uno\n\tlínea dos\r\ntercera línea"));
  assert.equal(result.data.findingCounts["forbidden-control"], 0);
  assert.deepEqual(result.data.newlineStyles, ["CRLF", "LF"]);
});

test("rejects invalid inputs and oversized text", () => {
  assert.throws(() => analyzeMultilingualTextIntegrity(input("x", { requestId: " " })), /requestId/u);
  assert.throws(() => analyzeMultilingualTextIntegrity(input("x".repeat(2_000_001))), /límite/u);
});
