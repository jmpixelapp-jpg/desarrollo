import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildUnicodeScriptProfileDataModule } from "../scripts/generate-unicode-script-profile-data.mjs";
import {
  getUnicodeScriptForCodePoint,
  isUnicodeLetterCodePoint,
  UNICODE_SCRIPT_PROPERTY_DATA_VERSION
} from "../dist/unicode-script-properties.js";
import {
  UNICODE_LETTER_CODE_POINT_COUNT,
  UNICODE_LETTER_CODE_POINT_RANGES,
  UNICODE_SCRIPT_PROFILE_DATA_VERSION,
  UNICODE_SUPPORTED_SCRIPT_CODE_POINT_COUNT,
  UNICODE_SUPPORTED_SCRIPT_CODE_POINT_RANGES
} from "../dist/unicode-script-profile-data.js";

const ROOT = resolve(fileURLToPath(new URL("../", import.meta.url)));
const UCD = resolve(ROOT, "data/reference/ucd/18.0.0");

function parseExpectedLetterRanges(source) {
  const ranges = [];
  let first = null;
  for (const raw of source.split(/\r?\n/u)) {
    if (!raw) continue;
    const fields = raw.split(";");
    const point = Number.parseInt(fields[0], 16);
    const name = fields[1];
    const category = fields[2];
    if (name.endsWith(", First>")) {
      first = { start: point, category, base: name.slice(0, -8) };
    } else if (name.endsWith(", Last>")) {
      assert.ok(first);
      assert.equal(name.slice(0, -7), first.base);
      assert.equal(category, first.category);
      if (category.startsWith("L")) ranges.push([first.start, point]);
      first = null;
    } else if (category.startsWith("L")) {
      ranges.push([point, point]);
    }
  }
  assert.equal(first, null);
  const merged = [];
  for (const [start, end] of ranges) {
    const last = merged.at(-1);
    if (last && start <= last[1] + 1) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}

function parseExpectedScriptRanges(source) {
  const codes = {
    Latin:"Latn",Cyrillic:"Cyrl",Greek:"Grek",Arabic:"Arab",Hebrew:"Hebr",
    Han:"Hani",Hiragana:"Hira",Katakana:"Kana",Hangul:"Hang",
    Devanagari:"Deva",Bengali:"Beng",Thai:"Thai",Tamil:"Taml"
  };
  const byScript = new Map();
  for (const raw of source.split(/\r?\n/u)) {
    const body = raw.split("#", 1)[0].trim();
    if (!body) continue;
    const [range, name] = body.split(";").map(x => x.trim());
    const code = codes[name];
    if (!code) continue;
    const [a, b = a] = range.split("..");
    const list = byScript.get(code) ?? [];
    list.push([Number.parseInt(a,16), Number.parseInt(b,16)]);
    byScript.set(code, list);
  }
  const result = [];
  for (const [code, rows] of byScript) {
    rows.sort((a,b)=>a[0]-b[0]);
    for (const [start,end] of rows) {
      const last=result.at(-1);
      if (last && last[2]===code && start<=last[1]+1) last[1]=Math.max(last[1],end);
      else result.push([start,end,code]);
    }
  }
  return result.sort((a,b)=>a[0]-b[0]);
}

test("las tablas generadas se reproducen exactamente desde Unicode 18.0.0", async () => {
  const [unicodeData, scripts, generated] = await Promise.all([
    readFile(resolve(UCD, "UnicodeData.txt"), "utf8"),
    readFile(resolve(UCD, "Scripts.txt"), "utf8"),
    readFile(resolve(ROOT, "src/unicode-script-profile-data.ts"), "utf8")
  ]);
  assert.equal(buildUnicodeScriptProfileDataModule({unicodeData,scripts}), generated);
  assert.equal(UNICODE_SCRIPT_PROFILE_DATA_VERSION, "18.0.0");
  assert.equal(UNICODE_SCRIPT_PROPERTY_DATA_VERSION, "18.0.0");
});

test("la tabla de letras cubre exactamente 158172 code points y 694 rangos UCD", async () => {
  const source = await readFile(resolve(UCD, "UnicodeData.txt"), "utf8");
  const expected = parseExpectedLetterRanges(source);
  assert.equal(UNICODE_LETTER_CODE_POINT_COUNT, 158172);
  assert.equal(UNICODE_LETTER_CODE_POINT_RANGES.length, 694);
  assert.deepEqual(UNICODE_LETTER_CODE_POINT_RANGES, expected);
  for (const [start,end] of expected) {
    assert.equal(isUnicodeLetterCodePoint(start), true);
    assert.equal(isUnicodeLetterCodePoint(end), true);
  }
  for (const point of [0x0030,0x0301,0x20dd,0x1f600,0xe000]) {
    assert.equal(isUnicodeLetterCodePoint(point), false);
  }
  assert.equal(isUnicodeLetterCodePoint(0x3400), true);
  assert.equal(isUnicodeLetterCodePoint(0x4e00), true);
  assert.equal(isUnicodeLetterCodePoint(0xac00), true);
  assert.equal(isUnicodeLetterCodePoint(0x20000), true);
});

test("las 13 escrituras usan exactamente los 249 rangos Script del UCD", async () => {
  const source = await readFile(resolve(UCD, "Scripts.txt"), "utf8");
  const expected = parseExpectedScriptRanges(source);
  assert.equal(UNICODE_SUPPORTED_SCRIPT_CODE_POINT_COUNT, 120541);
  assert.equal(UNICODE_SUPPORTED_SCRIPT_CODE_POINT_RANGES.length, 249);
  assert.deepEqual(UNICODE_SUPPORTED_SCRIPT_CODE_POINT_RANGES, expected);
  for (const [start,end,code] of expected) {
    assert.equal(getUnicodeScriptForCodePoint(start), code);
    assert.equal(getUnicodeScriptForCodePoint(end), code);
  }
  for (const [character,code] of [
    ["A","Latn"],["Ж","Cyrl"],["Ω","Grek"],["م","Arab"],["א","Hebr"],
    ["中","Hani"],["あ","Hira"],["カ","Kana"],["한","Hang"],["अ","Deva"],
    ["অ","Beng"],["ก","Thai"],["அ","Taml"]
  ]) {
    assert.equal(getUnicodeScriptForCodePoint(character.codePointAt(0)), code, character);
    assert.equal(isUnicodeLetterCodePoint(character.codePointAt(0)), true, character);
  }
  for(const value of ["😀","!"," ","́"]){
    assert.equal(getUnicodeScriptForCodePoint(value.codePointAt(0)), null, value);
  }
  assert.equal(getUnicodeScriptForCodePoint(0x2d30), null, "untracked but letter-bearing Tifinagh remains unclassified");
  assert.equal(isUnicodeLetterCodePoint(0x2d30), true);
});
