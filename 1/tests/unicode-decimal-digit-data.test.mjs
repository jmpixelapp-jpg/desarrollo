import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildUnicodeDecimalDigitDataModule } from "../scripts/generate-unicode-decimal-digit-data.mjs";
import {
  isUnicodeDecimalDigitCodePoint,
  isUnicodeDecimalDigitSequence,
  UNICODE_DECIMAL_DIGIT_UNICODE_VERSION
} from "../dist/unicode-decimal-digit.js";
import { UNICODE_DECIMAL_DIGIT_CODE_POINT_RANGES } from "../dist/unicode-decimal-digit-data.js";

const ROOT = resolve(fileURLToPath(new URL("../", import.meta.url)));

test("tabla Nd se reproduce exactamente desde UnicodeData 18.0.0", async () => {
  const source = await readFile(resolve(ROOT, "data/reference/ucd/18.0.0/UnicodeData.txt"), "utf8");
  const existing = await readFile(resolve(ROOT, "src/unicode-decimal-digit-data.ts"), "utf8");
  assert.equal(buildUnicodeDecimalDigitDataModule(source), existing);
  assert.equal(UNICODE_DECIMAL_DIGIT_UNICODE_VERSION, "18.0.0");
});

test("los 770 code points Nd de Unicode 18.0.0 quedan cubiertos por 72 rangos ordenados", async () => {
  const source = await readFile(resolve(ROOT, "data/reference/ucd/18.0.0/UnicodeData.txt"), "utf8");
  const expected = [];
  for (const raw of source.split(/\r?\n/u)) {
    if (!raw) continue;
    const fields = raw.split(";");
    if (fields[2] === "Nd") expected.push(Number.parseInt(fields[0], 16));
  }
  const actual = [];
  let previousEnd = -1;
  for (const [start, end] of UNICODE_DECIMAL_DIGIT_CODE_POINT_RANGES) {
    assert.ok(start <= end);
    assert.ok(start > previousEnd);
    previousEnd = end;
    for (let point = start; point <= end; point++) actual.push(point);
  }
  assert.equal(UNICODE_DECIMAL_DIGIT_CODE_POINT_RANGES.length, 72);
  assert.equal(actual.length, 770);
  assert.deepEqual(actual, expected);
  for (const point of expected) assert.equal(isUnicodeDecimalDigitCodePoint(point), true);
});

test("Nd reconoce escrituras y planos suplementarios sin regex Unicode del host", () => {
  for (const value of [
    "123", "١٢٣", "۱۲۳", "१२३", "১২৩", "๑๒๓",
    "௧௨௩", "１２３", "𝟙𝟚𝟛", "𞥑𞥒𞥓"
  ]) assert.equal(isUnicodeDecimalDigitSequence(value), true, value);
  for (const value of ["", "Ⅳ", "²", "½", "①", "12a", "𝟙Ⅳ", "1️⃣"]) {
    assert.equal(isUnicodeDecimalDigitSequence(value), false, value);
  }
  for (const point of [-1, 0x110000, 1.5, Number.NaN]) {
    assert.equal(isUnicodeDecimalDigitCodePoint(point), false);
  }
});
