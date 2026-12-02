import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { BASE_LANGUAGES, validateOwnDirectivesRequests60 } from "../scripts/verify-own-directives-requests-60.mjs";

const DATA = resolve(dirname(fileURLToPath(import.meta.url)),
  "../data/own-language-packs/drafts/own-original-directives-requests-60-v0.1.0.jsonl");
const source = await readFile(DATA, "utf8");

test("60 directive and polite-request drafts cover all 30 base languages", () => {
  const rows = validateOwnDirectivesRequests60(source);
  assert.equal(rows.length, 60);
  assert.equal(BASE_LANGUAGES.length, 30);
  assert.equal(rows.filter(row => row.sampleKind === "imperative-directive").length, 30);
  assert.equal(rows.filter(row => row.sampleKind === "polite-request").length, 30);
});

test("validator rejects a corrupted UTF-16 expression span", () => {
  const lines = source.trimEnd().split(String.fromCharCode(10));
  const row = JSON.parse(lines[0]);
  row.expression.startUtf16 += 1;
  lines[0] = JSON.stringify(row);
  assert.throws(() => validateOwnDirectivesRequests60(lines.join(String.fromCharCode(10)) + String.fromCharCode(10)),
    /incorrect UTF-16 substring/);
});

test("validator rejects duplicate entry IDs", () => {
  const lines = source.trimEnd().split(String.fromCharCode(10));
  const first = JSON.parse(lines[0]);
  const second = JSON.parse(lines[1]);
  second.entryId = first.entryId;
  lines[1] = JSON.stringify(second);
  assert.throws(() => validateOwnDirectivesRequests60(lines.join(String.fromCharCode(10)) + String.fromCharCode(10)),
    /entry IDs must be unique/);
});

test("validator rejects a missing language record", () => {
  const lines = source.trimEnd().split(String.fromCharCode(10));
  lines.pop();
  assert.throws(() => validateOwnDirectivesRequests60(lines.join(String.fromCharCode(10)) + String.fromCharCode(10)),
    /expected exactly 60/);
});
