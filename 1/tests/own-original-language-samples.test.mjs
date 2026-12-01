import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { validateOwnOriginalLanguageSamples, verifyOwnOriginalLanguageSamples } from "../scripts/verify-own-original-language-samples.mjs";

const DATA_PATH = resolve(dirname(fileURLToPath(import.meta.url)), "../data/own-language-packs/drafts/own-original-language-samples-30-v0.1.0.jsonl");

test("90 original language drafts cover each of the 30 base languages", async () => {
  const report = await verifyOwnOriginalLanguageSamples();
  assert.equal(report.languageCount, 30);
  assert.equal(report.sampleCount, 90);
  assert.equal(report.samplesPerLanguage, 3);
  assert.equal(report.allNativeReviewsPending, true);
  assert.equal(report.empiricalCorpusCount, 0);
  assert.match(report.sha256, /^[a-f0-9]{64}$/u);
});

test("JSONL rows are parseable and keep review states unapproved", async () => {
  const source = await readFile(DATA_PATH, "utf8");
  const rows = validateOwnOriginalLanguageSamples(source);
  assert.equal(rows.length, 90);
  assert.ok(rows.every((row) => row.review.rightsStatus === "pending-human-review"));
});

test("the validator rejects an incomplete language batch", async () => {
  const source = await readFile(DATA_PATH, "utf8");
  const lines = source.trimEnd().split("\n");
  assert.throws(() => validateOwnOriginalLanguageSamples(lines.slice(0, -1).join("\n")), /expected 90/u);
});
