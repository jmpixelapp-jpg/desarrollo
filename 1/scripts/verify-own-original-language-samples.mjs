import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const CODES = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const KINDS = ["descriptive-prose","micro-narrative","two-turn-dialogue"];
const RTL = new Set(["ar","ur","fa","he"]);
const EXPECTED_SCRIPTS = {
  en:["Latn"], zh:["Hans"], es:["Latn"], fr:["Latn"], de:["Latn"], ru:["Cyrl"],
  ja:["Hani","Hira","Kana"], pt:["Latn"], it:["Latn"], ar:["Arab"], ko:["Hang"],
  nl:["Latn"], hi:["Deva"], bn:["Beng"], ur:["Arab"], tr:["Latn"], pl:["Latn"],
  sv:["Latn"], fa:["Arab"], id:["Latn"], vi:["Latn"], el:["Grek"], he:["Hebr"],
  uk:["Cyrl"], ro:["Latn"], cs:["Latn"], th:["Thai"], da:["Latn"], no:["Latn"], ta:["Taml"]
};
const DATA_PATH = resolve(dirname(fileURLToPath(import.meta.url)), "../data/own-language-packs/drafts/own-original-language-samples-30-v0.1.0.jsonl");

export function validateOwnOriginalLanguageSamples(source) {
  assert.equal(typeof source, "string");
  const newline = String.fromCharCode(10);
  const carriageReturn = String.fromCharCode(13);
  const rows = source.split(newline)
    .map((line) => line.endsWith(carriageReturn) ? line.slice(0, -1) : line)
    .filter((line) => line.length > 0)
    .map((line, index) => {
      let value;
      try { value = JSON.parse(line); } catch (error) { throw new Error(`invalid JSONL at line ${index + 1}: ${String(error)}`); }
      assert.equal(value.schemaVersion, "0.1.0");
      assert.match(value.sampleId, /^[a-z]{2}-00[1-3]$/u);
      assert.ok(CODES.includes(value.languageCode), `unexpected language: ${value.languageCode}`);
      assert.equal(value.languageTag, value.languageCode);
      assert.deepEqual(value.scriptCodes, EXPECTED_SCRIPTS[value.languageCode]);
      assert.equal(value.direction, RTL.has(value.languageCode) ? "rtl" : "ltr");
      assert.ok(KINDS.includes(value.sampleKind));
      assert.ok(typeof value.topic === "string" && value.topic.length > 0);
      assert.ok(typeof value.text === "string" && value.text.trim().length >= 20);
      assert.equal(value.authorship.status, "assistant-authored-original-draft");
      assert.equal(value.authorship.writtenSpecificallyFor, "Motor Literario");
      assert.equal(value.authorship.translatedFrom, null);
      assert.equal(value.authorship.externalTextCopied, false);
      assert.equal(value.review.nativeSpeakerStatus, "pending");
      assert.equal(value.review.rightsStatus, "pending-human-review");
      assert.equal(value.review.privacyStatus, "pending");
      assert.equal(value.review.goldStatus, "not-gold");
      assert.equal(value.review.empiricalCorpusStatus, "not-empirical-corpus");
      return value;
    });
  assert.equal(rows.length, 90, "expected 90 original draft samples");
  assert.equal(new Set(rows.map((row) => row.sampleId)).size, 90, "sample IDs must be unique");
  for (const code of CODES) {
    const group = rows.filter((row) => row.languageCode === code);
    assert.equal(group.length, 3, `${code} must contain exactly 3 drafts`);
    assert.deepEqual(new Set(group.map((row) => row.sampleKind)), new Set(KINDS));
    assert.equal(new Set(group.map((row) => row.text)).size, 3);
  }
  return rows;
}

export async function verifyOwnOriginalLanguageSamples() {
  const bytes = await readFile(DATA_PATH);
  const rows = validateOwnOriginalLanguageSamples(bytes.toString("utf8"));
  return {
    languageCount: CODES.length,
    sampleCount: rows.length,
    samplesPerLanguage: 3,
    kindsPerLanguage: KINDS,
    byteLength: bytes.byteLength,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    allNativeReviewsPending: rows.every((row) => row.review.nativeSpeakerStatus === "pending"),
    empiricalCorpusCount: 0
  };
}

const invokedDirectly = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) console.log(JSON.stringify(await verifyOwnOriginalLanguageSamples(), null, 2));
