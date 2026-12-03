#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const DATA_PATH = new URL("../data/own-language-packs/drafts/own-regional-polite-service-requests-67-v0.1.0.jsonl", import.meta.url);
const SEED_PATH = new URL("../data/own-language-packs/drafts/own-regional-variant-seeds-67-v0.1.0.jsonl", import.meta.url);
const BATCH_ID = "OWN-REGIONAL-POLITE-SERVICE-REQUEST-67-2026-12-03";
const EXPECTED_TAGS = [
  "en-US","en-GB","en-CA","en-AU","zh-Hans","zh-Hant","zh-Hans-CN","zh-Hant-TW",
  "zh-Hant-HK","zh-CN","zh-TW","zh-HK","es-ES","es-MX","es-AR","es-419","fr-FR",
  "fr-CA","fr-BE","de-DE","de-AT","de-CH","ru-RU","ru-UA","ja-JP","pt-BR","pt-PT",
  "it-IT","it-CH","ar-EG","ar-SA","ar-MA","ar-AE","ko-KR","ko-KP","nl-NL","nl-BE",
  "hi-IN","bn-BD","bn-IN","ur-PK","ur-IN","tr-TR","pl-PL","sv-SE","sv-FI","fa-IR",
  "fa-AF","id-ID","vi-VN","el-GR","el-CY","he-IL","uk-UA","ro-RO","ro-MD","cs-CZ",
  "th-TH","da-DK","no-NO","ta-IN","ta-LK","ta-SG","nb","nb-NO","nn","nn-NO"
];
const RTL_TAGS = new Set(["ar-EG","ar-SA","ar-MA","ar-AE","ur-PK","ur-IN","fa-IR","fa-AF","he-IL"]);

function readJsonl(fileUrl) {
  const raw = fs.readFileSync(fileUrl, "utf8");
  if (!raw.endsWith("\n")) throw new Error("JSONL must end with a newline: " + fileUrl.pathname);
  return raw.trimEnd().split(/\r?\n/u).map(line => JSON.parse(line));
}

export function auditRegionalPoliteRequests(rows, seedRows) {
  const errors = [];
  const add = (message) => errors.push(message);
  if (!Array.isArray(rows) || rows.length !== 67) add("Expected exactly 67 regional request rows.");
  const expected = new Set(EXPECTED_TAGS);
  const seeds = new Map((Array.isArray(seedRows) ? seedRows : []).map(seed => [seed.languageTag, seed]));
  const seenTags = new Set();
  const seenIds = new Set();

  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || typeof row !== "object" || Array.isArray(row)) {
      add("A row is not an object.");
      continue;
    }
    if (row.batchId !== BATCH_ID) add("Unexpected batchId: " + String(row.entryId));
    if (!expected.has(row.languageTag)) add("Unexpected regional tag: " + String(row.languageTag));
    if (seenTags.has(row.languageTag)) add("Duplicate regional tag: " + String(row.languageTag));
    seenTags.add(row.languageTag);
    if (typeof row.entryId !== "string" || seenIds.has(row.entryId)) add("Duplicate or missing entryId.");
    else seenIds.add(row.entryId);
    const seed = seeds.get(row.languageTag);
    if (!seed) add("No canonical seed exists for " + String(row.languageTag));
    else {
      if (row.languageCode !== seed.languageCode || row.variantTag !== seed.languageTag) {
        add("Base or variant tag mismatch for " + String(row.languageTag));
      }
      if (JSON.stringify(row.scriptCodes) !== JSON.stringify(seed.scriptCodes)) {
        add("Script metadata mismatch for " + String(row.languageTag));
      }
      if (row.direction !== seed.direction) add("Direction mismatch for " + String(row.languageTag));
    }
    if (row.direction !== (RTL_TAGS.has(row.languageTag) ? "rtl" : "ltr")) {
      add("RTL/LTR expectation mismatch for " + String(row.languageTag));
    }
    if (row.family !== "pragmatics" || row.sampleKind !== "polite-service-request" ||
        row.speechAct !== "request" || row.conceptId !== "POLITE_BOOK_RESERVATION_REQUEST") {
      add("Speech-act classification mismatch for " + String(row.languageTag));
    }
    if (typeof row.sentence !== "string" || !row.sentence.length || row.sentence.trim() !== row.sentence) {
      add("Invalid sentence text for " + String(row.languageTag));
    }
    for (const key of ["politenessMarker","requestedAction","timeReference"]) {
      const span = row.spans?.[key];
      if (!span || !Number.isInteger(span.startUtf16) || !Number.isInteger(span.endUtf16) ||
          span.startUtf16 < 0 || span.endUtf16 <= span.startUtf16 ||
          span.endUtf16 > (row.sentence?.length ?? 0) ||
          row.sentence.slice(span.startUtf16, span.endUtf16) !== span.text) {
        add("Invalid UTF-16 " + key + " span for " + String(row.languageTag));
      }
    }
    if (row.annotationStatus !== "candidate" || row.packageIntegration !== false ||
        row.offsetUnit !== "utf16") add("Candidate/package status mismatch for " + String(row.languageTag));
    if (row.authorship?.status !== "assistant-authored-original-draft" ||
        row.authorship?.writtenDirectlyInTargetLanguage !== true ||
        row.authorship?.translatedFrom !== null || row.authorship?.externalTextCopied !== false ||
        row.sourcePolicy !== "no-third-party-dataset-used") {
      add("Authorship/provenance mismatch for " + String(row.languageTag));
    }
    if (row.review?.nativeSpeakerStatus !== "pending" ||
        row.review?.regionalUsageStatus !== "pending" ||
        row.review?.rightsStatus !== "pending-human-review" ||
        row.review?.privacyStatus !== "pending" ||
        row.review?.goldStatus !== "not-gold" ||
        row.review?.empiricalCorpusStatus !== "not-empirical-corpus") {
      add("Review status mismatch for " + String(row.languageTag));
    }
  }

  for (const tag of EXPECTED_TAGS) if (!seenTags.has(tag)) add("Missing regional tag: " + tag);
  return { ok: errors.length === 0, errors, rows: Array.isArray(rows) ? rows.length : 0, tags: seenTags.size };
}

function main() {
  const report = auditRegionalPoliteRequests(readJsonl(DATA_PATH), readJsonl(SEED_PATH));
  if (!report.ok) {
    process.stderr.write(report.errors.join("\n") + "\n");
    process.exitCode = 1;
    return;
  }
  process.stdout.write("PASS regional polite service requests: 67 rows; 67/67 locale tags; 3 exact UTF-16 spans per row; provenance/review gates preserved.\n");
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) main();
