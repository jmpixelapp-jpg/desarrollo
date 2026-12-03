import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  normalizeUnicodeCanonical,
  UNICODE_NORMALIZATION_DATA_VERSION
} from "../dist/unicode-canonical-normalization.js";
import { buildUnicodeNormalizationDataModule } from "../scripts/generate-unicode-normalization-data.mjs";
import { CANONICAL_DECOMPOSITION_ENTRIES, COMBINING_CLASS_ENTRIES, CANONICAL_COMPOSITION_ENTRIES } from "../dist/unicode-normalization-data.js";
import { normalizeUnicodeCanonical as normalizeFromPublicIndex, UNICODE_NORMALIZATION_DATA_VERSION as publicNormalizationVersion } from "../dist/index.js";

const root = new URL("../data/reference/ucd/18.0.0/", import.meta.url);
const [unicodeData, compositionExclusions, derivedNormalizationProps, normalizationTest] = await Promise.all([
  readFile(new URL("UnicodeData.txt", root), "utf8"),
  readFile(new URL("CompositionExclusions.txt", root), "utf8"),
  readFile(new URL("DerivedNormalizationProps.txt", root), "utf8"),
  readFile(new URL("NormalizationTest.txt", root), "utf8")
]);

function parseSequence(value) {
  const points = value.trim() === "" ? [] : value.trim().split(/\s+/u).map(item => Number.parseInt(item, 16));
  return String.fromCodePoint(...points);
}

function conformanceRows(source) {
  return source.split(/\r?\n/u).flatMap((raw, index) => {
    const line = raw.split("#", 1)[0].trim();
    if (!line || !line.includes(";")) return [];
    const columns = line.split(";").map(value => value.trim());
    assert.ok(columns.length >= 5, "NormalizationTest line " + (index + 1) + " has five columns");
    return [{
      line: index + 1,
      c1: parseSequence(columns[0]),
      c2: parseSequence(columns[1]),
      c3: parseSequence(columns[2]),
      c4: parseSequence(columns[3]),
      c5: parseSequence(columns[4])
    }];
  });
}


test("todas las tablas NFC/NFD y sus filas son inmutables en runtime", () => {
  for (const table of [CANONICAL_DECOMPOSITION_ENTRIES, COMBINING_CLASS_ENTRIES, CANONICAL_COMPOSITION_ENTRIES]) {
    assert.equal(Object.isFrozen(table), true);
    assert.ok(table.every(entry => Object.isFrozen(entry)));
  }
  assert.ok(CANONICAL_DECOMPOSITION_ENTRIES.every(entry => Object.isFrozen(entry[1])));
});

test("el normalizador canónico propio está fijado a Unicode 18.0.0", () => {
  assert.equal(UNICODE_NORMALIZATION_DATA_VERSION, "18.0.0");
  assert.match(compositionExclusions.split(/\r?\n/u, 1)[0], /CompositionExclusions-18\.0\.0/u);
  assert.match(derivedNormalizationProps.split(/\r?\n/u, 1)[0], /DerivedNormalizationProps-18\.0\.0/u);
  assert.match(normalizationTest.split(/\r?\n/u, 1)[0], /NormalizationTest-18\.0\.0/u);
});

test("NFC/NFD compone y descompone Hangul y caracteres latinos sin cambiar compatibilidad", () => {
  assert.equal(normalizeUnicodeCanonical("e\u0301", "NFC"), "é");
  assert.equal(normalizeUnicodeCanonical("é", "NFD"), "e\u0301");
  assert.equal(normalizeUnicodeCanonical("\u1100\u1161\u11a8", "NFC"), "각");
  assert.equal(normalizeUnicodeCanonical("각", "NFD"), "\u1100\u1161\u11a8");
  assert.equal(normalizeUnicodeCanonical("ﬁ", "NFC"), "ﬁ", "NFC must not apply compatibility folding");
  assert.equal(normalizeUnicodeCanonical("①", "NFC"), "①", "NFC must preserve circled digits");
  assert.equal(normalizeUnicodeCanonical("\u212b", "NFC"), "Å");
});

test("canonical ordering is stable and composition respects blocking", () => {
  assert.equal(normalizeUnicodeCanonical("a\u0315\u0300", "NFD"), "a\u0300\u0315");
  assert.equal(normalizeUnicodeCanonical("A\u0305\u0301", "NFC"), "A\u0305\u0301");
  const value = "o\u031b\u0300\u05ae";
  assert.equal(normalizeUnicodeCanonical(normalizeUnicodeCanonical(value, "NFC"), "NFC"),
    normalizeUnicodeCanonical(value, "NFC"));
  assert.equal(normalizeUnicodeCanonical(normalizeUnicodeCanonical(value, "NFD"), "NFD"),
    normalizeUnicodeCanonical(value, "NFD"));
});

test("Unicode NormalizationTest 18.0.0 completo: 20.171 filas NFC/NFD", () => {
  const rows = conformanceRows(normalizationTest);
  assert.equal(rows.length, 20171);
  for (const row of rows) {
    const context = "NormalizationTest.txt:" + row.line;
    assert.equal(normalizeUnicodeCanonical(row.c1, "NFC"), row.c2, context + " NFC(c1)");
    assert.equal(normalizeUnicodeCanonical(row.c2, "NFC"), row.c2, context + " NFC(c2)");
    assert.equal(normalizeUnicodeCanonical(row.c3, "NFC"), row.c2, context + " NFC(c3)");
    assert.equal(normalizeUnicodeCanonical(row.c4, "NFC"), row.c4, context + " NFC(c4)");
    assert.equal(normalizeUnicodeCanonical(row.c5, "NFC"), row.c4, context + " NFC(c5)");
    assert.equal(normalizeUnicodeCanonical(row.c1, "NFD"), row.c3, context + " NFD(c1)");
    assert.equal(normalizeUnicodeCanonical(row.c2, "NFD"), row.c3, context + " NFD(c2)");
    assert.equal(normalizeUnicodeCanonical(row.c3, "NFD"), row.c3, context + " NFD(c3)");
    assert.equal(normalizeUnicodeCanonical(row.c4, "NFD"), row.c5, context + " NFD(c4)");
    assert.equal(normalizeUnicodeCanonical(row.c5, "NFD"), row.c5, context + " NFD(c5)");
  }
});

test("los recursos generados se reproducen exactamente desde los UCD versionados", async () => {
  const generated = buildUnicodeNormalizationDataModule({
    unicodeData,
    compositionExclusions,
    derivedNormalizationProps
  });
  const current = await readFile(new URL("../src/unicode-normalization-data.ts", import.meta.url), "utf8");
  assert.equal(current.replace(/\r\n/gu, "\n"), generated);
});


test("la API pública exporta el normalizador canónico propio", () => {
  assert.equal(publicNormalizationVersion, "18.0.0");
  assert.equal(normalizeFromPublicIndex("e" + String.fromCodePoint(0x0301), "NFC"), "é");
  assert.equal(normalizeFromPublicIndex("각", "NFD"), String.fromCodePoint(0x1100, 0x1161, 0x11a8));
});
