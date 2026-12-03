#!/usr/bin/env node
import fs from "node:fs";
import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";

const DATA_URL = new URL("../data/own-language-packs/drafts/own-original-event-overlap-interruption-60-v0.1.0.jsonl", import.meta.url);
const BATCH_ID = "OWN-BASE-EVENT-OVERLAP-INTERRUPTION-60-2026-12-03";
const LANGUAGES = [
  "en","zh","es","fr","de","ru","ja","pt","it","ar",
  "ko","nl","hi","bn","ur","tr","pl","sv","fa","id",
  "vi","el","he","uk","ro","cs","th","da","no","ta"
];
const RTL_LANGUAGES = new Set(["ar","fa","he","ur"]);
const SCRIPT_BY_LANGUAGE = {
  en:["Latn"], zh:["Hani"], es:["Latn"], fr:["Latn"], de:["Latn"],
  ru:["Cyrl"], ja:["Hani","Hira","Kana"], pt:["Latn"], it:["Latn"],
  ar:["Arab"], ko:["Hang","Hani"], nl:["Latn"], hi:["Deva"], bn:["Beng"],
  ur:["Arab"], tr:["Latn"], pl:["Latn"], sv:["Latn"], fa:["Arab"],
  id:["Latn"], vi:["Latn"], el:["Grek"], he:["Hebr"], uk:["Cyrl"],
  ro:["Latn"], cs:["Latn"], th:["Thai"], da:["Latn"], no:["Latn"], ta:["Taml"]
};

export function auditEventRelations(rows) {
  const errors = [];
  const add = (message) => errors.push(message);
  if (!Array.isArray(rows)) return {ok:false,errors:["Expected a JSONL row array."]};
  if (rows.length !== 60) add("Expected exactly 60 rows.");
  const ids = new Set();
  const sentences = new Set();
  const byLanguage = new Map();
  let overlapCount = 0;
  let interruptionCount = 0;
  for (const row of rows) {
    if (!row || typeof row !== "object" || Array.isArray(row)) {
      add("A row is not an object.");
      continue;
    }
    if (row.batchId !== BATCH_ID) add("Unexpected batchId: " + String(row.entryId));
    if (!LANGUAGES.includes(row.languageCode)) add("Unexpected language: " + String(row.languageCode));
    if (row.languageTag !== row.languageCode || row.variantTag !== row.languageCode) {
      add("Base language tags do not match: " + String(row.entryId));
    }
    if (JSON.stringify(row.scriptCodes) !== JSON.stringify(SCRIPT_BY_LANGUAGE[row.languageCode])) {
      add("Script metadata mismatch: " + String(row.entryId));
    }
    const expectedDirection = RTL_LANGUAGES.has(row.languageCode) ? "rtl" : "ltr";
    if (row.direction !== expectedDirection) add("Direction mismatch: " + String(row.entryId));
    if (row.family !== "event-temporal-relations") add("Unexpected family: " + String(row.entryId));
    if (typeof row.sentence !== "string" || row.sentence.length === 0 || row.sentence.trim() !== row.sentence) {
      add("Invalid sentence text: " + String(row.entryId));
    }
    if (typeof row.entryId !== "string" || ids.has(row.entryId)) add("Duplicate or missing entryId: " + String(row.entryId));
    else ids.add(row.entryId);
    if (typeof row.sentence === "string" && sentences.has(row.languageCode + "\u0000" + row.sentence)) {
      add("Duplicate sentence in language: " + String(row.entryId));
    } else if (typeof row.sentence === "string") {
      sentences.add(row.languageCode + "\u0000" + row.sentence);
    }
    if (row.sampleKind === "simultaneous-event-overlap" &&
        row.conceptId === "SIMULTANEOUS_EVENT_OVERLAP" &&
        row.relationType === "simultaneous-overlap") {
      overlapCount++;
      for (const key of ["backgroundEvent","concurrentEvent","temporalMarker"]) {
        const span = row.spans?.[key];
        if (!span || !Number.isInteger(span.startUtf16) || !Number.isInteger(span.endUtf16) ||
            span.startUtf16 < 0 || span.endUtf16 <= span.startUtf16 ||
            span.endUtf16 > row.sentence.length ||
            row.sentence.slice(span.startUtf16,span.endUtf16) !== span.text) {
          add("Invalid " + key + " UTF-16 span: " + String(row.entryId));
        }
      }
    } else if (row.sampleKind === "ongoing-event-interruption" &&
               row.conceptId === "ONGOING_EVENT_INTERRUPTION" &&
               row.relationType === "ongoing-event-interruption") {
      interruptionCount++;
      for (const key of ["ongoingEvent","interruptingEvent","interruptionCue"]) {
        const span = row.spans?.[key];
        if (!span || !Number.isInteger(span.startUtf16) || !Number.isInteger(span.endUtf16) ||
            span.startUtf16 < 0 || span.endUtf16 <= span.startUtf16 ||
            span.endUtf16 > row.sentence.length ||
            row.sentence.slice(span.startUtf16,span.endUtf16) !== span.text) {
          add("Invalid " + key + " UTF-16 span: " + String(row.entryId));
        }
      }
    } else {
      add("Unknown relation/sample kind: " + String(row.entryId));
    }
    if (row.annotationStatus !== "candidate" ||
        row.packageIntegration !== false ||
        row.offsetUnit !== "utf16") add("Draft/package integration status mismatch: " + String(row.entryId));
    if (row.authorship?.status !== "assistant-authored-original-draft" ||
        row.authorship?.writtenDirectlyInTargetLanguage !== true ||
        row.authorship?.translatedFrom !== null ||
        row.authorship?.externalTextCopied !== false ||
        row.sourcePolicy !== "no-third-party-dataset-used") {
      add("Authorship/provenance mismatch: " + String(row.entryId));
    }
    if (row.review?.nativeSpeakerStatus !== "pending" ||
        row.review?.rightsStatus !== "pending-human-review" ||
        row.review?.privacyStatus !== "pending" ||
        row.review?.goldStatus !== "not-gold" ||
        row.review?.empiricalCorpusStatus !== "not-empirical-corpus") {
      add("Review status mismatch: " + String(row.entryId));
    }
    const current = byLanguage.get(row.languageCode) ?? [];
    current.push(row.conceptId);
    byLanguage.set(row.languageCode,current);
  }
  if (overlapCount !== 30) add("Expected 30 simultaneous-overlap rows; found " + overlapCount + ".");
  if (interruptionCount !== 30) add("Expected 30 interruption rows; found " + interruptionCount + ".");
  if (byLanguage.size !== 30) add("Expected 30 base languages; found " + byLanguage.size + ".");
  for (const language of LANGUAGES) {
    const concepts = byLanguage.get(language) ?? [];
    if (concepts.length !== 2 ||
        concepts.filter(value => value === "SIMULTANEOUS_EVENT_OVERLAP").length !== 1 ||
        concepts.filter(value => value === "ONGOING_EVENT_INTERRUPTION").length !== 1) {
      add("Expected one row of each event relation for " + language + ".");
    }
  }
  return {ok:errors.length===0,errors,rows:rows.length,languages:byLanguage.size,overlapCount,interruptionCount};
}

function main() {
  const raw = fs.readFileSync(DATA_URL,"utf8");
  assert.ok(raw.endsWith("\n"),"JSONL must end with a newline.");
  const rows = raw.trimEnd().split(/\r?\n/u).map(line=>JSON.parse(line));
  const report = auditEventRelations(rows);
  if (!report.ok) {
    process.stderr.write(report.errors.join("\n")+"\n");
    process.exitCode = 1;
    return;
  }
  process.stdout.write("PASS event overlap/interruption: 60 rows; 30/30 languages; 30 simultaneous overlaps; 30 ongoing-event interruptions; UTF-16/provenance checks passed.\n");
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) main();
