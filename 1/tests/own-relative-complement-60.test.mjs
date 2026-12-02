import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { BASE_LANGUAGES, validateOwnRelativeComplement60 } from "../scripts/verify-own-relative-complement-60.mjs";
const DATA = resolve(dirname(fileURLToPath(import.meta.url)), "../data/own-language-packs/drafts/own-original-relative-complement-60-v0.1.0.jsonl");
const source = await readFile(DATA, "utf8");

test("60 relative and clausal-complement drafts cover all 30 base languages", () => {
  const rows = validateOwnRelativeComplement60(source);
  assert.equal(rows.length, 60);
  assert.equal(BASE_LANGUAGES.length, 30);
  assert.equal(rows.filter(row => row.sampleKind === "relative-clause").length, 30);
  assert.equal(rows.filter(row => row.sampleKind === "clausal-complement").length, 30);
});
test("validator rejects a corrupted relative-clause span", () => {
  const lines = source.trimEnd().split(String.fromCharCode(10));
  const row = JSON.parse(lines[0]);
  row.relativeClause.startUtf16 += 1;
  lines[0] = JSON.stringify(row);
  assert.throws(() => validateOwnRelativeComplement60(lines.join(String.fromCharCode(10)) + String.fromCharCode(10)), /incorrect UTF-16 substring/);
});
test("validator rejects a missing language record", () => {
  const lines = source.trimEnd().split(String.fromCharCode(10));
  lines.pop();
  assert.throws(() => validateOwnRelativeComplement60(lines.join(String.fromCharCode(10)) + String.fromCharCode(10)), /expected exactly 60/);
});
test("validator rejects an invalid postposed complementizer order", () => {
  const lines = source.trimEnd().split(String.fromCharCode(10));
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "clausal-complement" && JSON.parse(line).complementizerPosition === "postposed");
  const row = JSON.parse(lines[index]);
  row.complementizer.startUtf16 = 0;
  row.complementizer.endUtf16 = 1;
  row.complementizer.text = row.sentence.slice(0, 1);
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateOwnRelativeComplement60(lines.join(String.fromCharCode(10)) + String.fromCharCode(10)), /postposed complementizer must follow/);
});
