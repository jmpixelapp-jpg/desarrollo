import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { auditRegionalPoliteRequests } from "../scripts/verify-own-regional-polite-service-requests-67.mjs";

const dataUrl = new URL("../data/own-language-packs/drafts/own-regional-polite-service-requests-67-v0.1.0.jsonl", import.meta.url);
const seedUrl = new URL("../data/own-language-packs/drafts/own-regional-variant-seeds-67-v0.1.0.jsonl", import.meta.url);
const verifierUrl = new URL("../scripts/verify-own-regional-polite-service-requests-67.mjs", import.meta.url);
const parseJsonl = async (url) => (await readFile(url, "utf8")).trim().split(/\r?\n/u).map(JSON.parse);
const rows = await parseJsonl(dataUrl);
const seeds = await parseJsonl(seedUrl);

test("produces exactly one polite service request for each of the 67 regional tags", () => {
  const report = auditRegionalPoliteRequests(rows, seeds);
  assert.equal(report.ok, true, report.errors.join("\n"));
  assert.equal(report.rows, 67);
  assert.equal(report.tags, 67);
  assert.equal(new Set(rows.map(row => row.entryId)).size, 67);
});

test("all annotated pragmatics spans are exact UTF-16 slices", () => {
  for (const row of rows) {
    for (const key of ["politenessMarker","requestedAction","timeReference"]) {
      const span = row.spans[key];
      assert.ok(Number.isInteger(span.startUtf16), row.languageTag + " " + key);
      assert.ok(Number.isInteger(span.endUtf16), row.languageTag + " " + key);
      assert.equal(row.sentence.slice(span.startUtf16,span.endUtf16),span.text,row.languageTag + " " + key);
    }
  }
});

test("regional tags retain canonical base language, script and text direction", () => {
  for (const row of rows) {
    const seed = seeds.find(item => item.languageTag === row.languageTag);
    assert.ok(seed, row.languageTag);
    assert.equal(row.languageCode,seed.languageCode);
    assert.deepEqual(row.scriptCodes,seed.scriptCodes);
    assert.equal(row.direction,seed.direction);
  }
});

test("content remains assistant-authored candidate material pending regional and native review", () => {
  for (const row of rows) {
    assert.equal(row.annotationStatus,"candidate");
    assert.equal(row.authorship.status,"assistant-authored-original-draft");
    assert.equal(row.authorship.writtenDirectlyInTargetLanguage,true);
    assert.equal(row.authorship.translatedFrom,null);
    assert.equal(row.authorship.externalTextCopied,false);
    assert.equal(row.sourcePolicy,"no-third-party-dataset-used");
    assert.equal(row.review.nativeSpeakerStatus,"pending");
    assert.equal(row.review.regionalUsageStatus,"pending");
    assert.equal(row.review.rightsStatus,"pending-human-review");
    assert.equal(row.review.privacyStatus,"pending");
    assert.equal(row.review.goldStatus,"not-gold");
    assert.equal(row.review.empiricalCorpusStatus,"not-empirical-corpus");
    assert.equal(row.packageIntegration,false);
  }
});

test("standalone verifier accepts the published 67-variant batch", () => {
  const result=spawnSync(process.execPath,[fileURLToPath(verifierUrl)],{encoding:"utf8"});
  assert.equal(result.status,0,result.stderr||result.stdout);
  assert.match(result.stdout,/PASS regional polite service requests: 67 rows; 67\/67 locale tags/u);
});

test("auditor rejects a missing tag, duplicated ID and corrupted span", () => {
  const corrupted=structuredClone(rows);
  corrupted.pop();
  corrupted[0].entryId=corrupted[1].entryId;
  corrupted[1].spans.politenessMarker.endUtf16++;
  const report=auditRegionalPoliteRequests(corrupted,seeds);
  assert.equal(report.ok,false);
  assert.ok(report.errors.some(error=>error.includes("Expected exactly 67")));
  assert.ok(report.errors.some(error=>error.includes("Duplicate or missing entryId")));
  assert.ok(report.errors.some(error=>error.includes("Invalid UTF-16 politenessMarker")));
});
