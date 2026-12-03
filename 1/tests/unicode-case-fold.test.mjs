import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { foldUnicodeCase, UNICODE_CASE_FOLD_DATA_VERSION } from "../dist/unicode-case-fold.js";
import { DEFAULT_CASE_FOLD_ENTRIES, TURKIC_CASE_FOLD_OVERRIDES } from "../dist/unicode-case-fold-data.js";
import { buildUnicodeCaseFoldDataModule } from "../scripts/generate-unicode-case-fold-data.mjs";

const source = await readFile(new URL("../data/reference/ucd/18.0.0/CaseFolding.txt", import.meta.url), "utf8");

function rowsFor(source) {
  return source.split(/\r?\n/u).flatMap(raw => {
    const line = raw.split("#", 1)[0].trim();
    if (!line) return [];
    const [codePoint, status, mapping] = line.split(";").map(value => value.trim());
    return [{
      codePoint: Number.parseInt(codePoint, 16),
      status,
      mapping: String.fromCodePoint(...mapping.split(/\s+/u).map(value => Number.parseInt(value, 16)))
    }];
  });
}

test("las tablas de mapeo son inmutables en tiempo de ejecución", () => {
  assert.equal(Object.isFrozen(DEFAULT_CASE_FOLD_ENTRIES), true);
  assert.equal(Object.isFrozen(TURKIC_CASE_FOLD_OVERRIDES), true);
  assert.ok(DEFAULT_CASE_FOLD_ENTRIES.every(entry => Object.isFrozen(entry)));
  assert.ok(TURKIC_CASE_FOLD_OVERRIDES.every(entry => Object.isFrozen(entry)));
});

test("Unicode Full Case Folding está fijado a UCD 18.0.0", () => {
  assert.equal(UNICODE_CASE_FOLD_DATA_VERSION, "18.0.0");
  assert.match(source.split(/\r?\n/u, 1)[0], /CaseFolding-18\.0\.0/u);
});

test("los mapeos completos C/F oficiales coinciden para cada punto de código", () => {
  const fullRows = rowsFor(source).filter(row => row.status === "C" || row.status === "F");
  const expected = new Map();
  for (const row of fullRows) {
    const previous = expected.get(row.codePoint);
    if (previous?.status === "F" && row.status === "C") continue;
    expected.set(row.codePoint, row);
  }
  assert.equal(expected.size, 1606);
  for (const [codePoint, row] of expected) {
    const input = String.fromCodePoint(codePoint);
    assert.equal(foldUnicodeCase(input), row.mapping.normalize("NFC"),
      "U+" + codePoint.toString(16).toUpperCase());
  }
});

test("los dos overrides Turkic T se aplican solo en el modo turco", () => {
  const rows = rowsFor(source).filter(row => row.status === "T");
  assert.equal(rows.length, 2);
  const expected = new Map(rows.map(row => [row.codePoint, row.mapping.normalize("NFC")]));
  for (const [codePoint, mapping] of expected) {
    const input = String.fromCodePoint(codePoint);
    assert.equal(foldUnicodeCase(input, "turkic"), mapping);
  }
  assert.equal(foldUnicodeCase("I"), "i");
  assert.equal(foldUnicodeCase("I", "turkic"), "ı");
  assert.equal(foldUnicodeCase("İ"), "i\u0307");
  assert.equal(foldUnicodeCase("İ", "turkic"), "i");
});

test("full folding cubre expansión alemana, sigma, ligaduras y equivalencia canónica", () => {
  assert.equal(foldUnicodeCase("Straße"), "strasse");
  assert.equal(foldUnicodeCase("STRAẞE"), "strasse");
  assert.equal(foldUnicodeCase("ΟΣ"), "οσ");
  assert.equal(foldUnicodeCase("οσ"), "οσ");
  assert.equal(foldUnicodeCase("ﬃ"), "ffi");
  assert.equal(foldUnicodeCase("e\u0301"), "é");
  assert.equal(foldUnicodeCase("IŞIK", "turkic"), "ışık");
});

test("el generador reproduce exactamente las tablas versionadas", async () => {
  const generated = buildUnicodeCaseFoldDataModule(source);
  const current = await readFile(new URL("../src/unicode-case-fold-data.ts", import.meta.url), "utf8");
  assert.equal(current.replace(/\r\n/gu, "\n"), generated);
});


test("el modo runtime rechaza cualquier política de folding no admitida", () => {
  assert.throws(() => foldUnicodeCase("I", "unknown"), RangeError);
  assert.throws(() => foldUnicodeCase("I", null), RangeError);
});

test("Full Case Folding funciona sin la API de normalización del host", () => {
  const descriptor = Object.getOwnPropertyDescriptor(String.prototype, "normalize");
  assert.ok(descriptor);
  assert.equal(descriptor.configurable, true);
  try {
    Object.defineProperty(String.prototype, "normalize", { ...descriptor, value: undefined });
    assert.equal(foldUnicodeCase("e\u0301"), "é");
    assert.equal(foldUnicodeCase("IŞIK", "turkic"), "ışık");
    assert.equal(foldUnicodeCase("Straße"), "strasse");
  } finally {
    Object.defineProperty(String.prototype, "normalize", descriptor);
  }
});
