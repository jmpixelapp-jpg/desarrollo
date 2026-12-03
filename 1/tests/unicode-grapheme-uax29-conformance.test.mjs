import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { auditGraphemeBoundaries } from "../dist/unicode-grapheme-audit.js";

const source = readFileSync(
  new URL("../data/reference/ucd/18.0.0/auxiliary/GraphemeBreakTest.txt", import.meta.url),
  "utf8"
);

function parseConformanceCase(line, caseNumber) {
  const fields = line.split("#", 1)[0].trim().split(/\s+/);
  let text = "";
  const expected = [0];
  for (let index = 0; index < fields.length; index += 2) {
    const marker = fields[index];
    if (marker !== "÷" && marker !== "×") {
      throw new Error("Marcador UAX #29 inválido en caso " + caseNumber);
    }
    if (marker === "÷" && text.length > expected[expected.length - 1]) {
      expected.push(text.length);
    }
    const scalar = fields[index + 1];
    if (scalar === undefined) {
      if (marker === "÷" && expected[expected.length - 1] !== text.length) expected.push(text.length);
      continue;
    }
    const codePoint = Number.parseInt(scalar, 16);
    if (!Number.isInteger(codePoint) || codePoint < 0 || codePoint > 0x10ffff) {
      throw new Error("Scalar Unicode inválido en caso " + caseNumber + ": " + scalar);
    }
    text += String.fromCodePoint(codePoint);
  }
  return { text, expected };
}

test("UAX #29 Unicode 18.0.0: los 853 casos oficiales coinciden exactamente", () => {
  const cases = source.split(/\r?\n/).filter(line => line.split("#", 1)[0].trim().length > 0);
  assert.equal(cases.length, 853);
  for (let index = 0; index < cases.length; index++) {
    const { text, expected } = parseConformanceCase(cases[index], index + 1);
    const result = auditGraphemeBoundaries({
      projectId: "unicode-conformance",
      documentId: "ucd-18.0.0",
      revision: 1,
      text
    });
    assert.equal(result.status, "complete", "caso " + (index + 1) + ": audit complete");
    assert.deepEqual(
      result.boundariesUtf16,
      expected,
      "caso " + (index + 1) + ": " + cases[index].split("#", 1)[0].trim()
    );
  }
});
