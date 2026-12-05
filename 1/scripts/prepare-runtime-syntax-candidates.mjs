#!/usr/bin/env node
/**
 * Converts project-authored syntax draft annotations to the runtime syntax-entry
 * shape for review only. It does not create a manifest or activate a runtime pack.
 */
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BASE_PATH = resolve(ROOT, "data/own-language-packs/drafts/own-original-morphology-syntax-120-v0.1.0.jsonl");
const REGIONAL_PATH = resolve(ROOT, "data/own-language-packs/drafts/own-regional-morphology-syntax-134-v0.1.0.jsonl");
export const OUTPUT_PATH = resolve(ROOT, "data/own-language-packs/drafts/own-syntax-runtime-candidates-127-v0.1.0.jsonl");
const LANGUAGES = Object.freeze([
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
]);
const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");

function fail(message) {
  throw new Error(message);
}

function parseJsonl(text, label) {
  if (typeof text !== "string" || !text.endsWith("\n")) fail(label + " must be UTF-8 JSONL ending in LF.");
  return text.slice(0, -1).split("\n").map((line, index) => {
    if (!line) fail(label + " contains a blank line at " + (index + 1));
    let value;
    try { value = JSON.parse(line); }
    catch { fail(label + " has invalid JSON at line " + (index + 1)); }
    if (!value || typeof value !== "object" || Array.isArray(value)) fail(label + " requires JSON objects.");
    return { line, lineNumber: index + 1, value };
  });
}

function isSurrogateBoundary(text, index) {
  return index === 0 || index === text.length ||
    !(text.charCodeAt(index - 1) >= 0xd800 && text.charCodeAt(index - 1) <= 0xdbff &&
      text.charCodeAt(index) >= 0xdc00 && text.charCodeAt(index) <= 0xdfff);
}

function validateSpan(sentence, span, label) {
  if (!span || typeof span !== "object" || Array.isArray(span) ||
      typeof span.text !== "string" || !span.text.length ||
      typeof span.role !== "string" || !span.role.trim() ||
      !Number.isSafeInteger(span.startUtf16) || !Number.isSafeInteger(span.endUtf16) ||
      span.startUtf16 < 0 || span.endUtf16 <= span.startUtf16 ||
      span.endUtf16 > sentence.length ||
      !isSurrogateBoundary(sentence, span.startUtf16) ||
      !isSurrogateBoundary(sentence, span.endUtf16) ||
      sentence.slice(span.startUtf16, span.endUtf16) !== span.text) {
    fail("Invalid UTF-16 source span: " + label);
  }
  return Object.freeze({
    text: span.text,
    role: span.role,
    startUtf16: span.startUtf16,
    endUtf16: span.endUtf16
  });
}

function validateSpanList(sentence, spans, label) {
  if (!Array.isArray(spans) || spans.length === 0) fail("Missing syntax spans: " + label);
  const checked = spans.map((span, index) => validateSpan(sentence, span, label + "/" + index))
    .sort((left, right) => left.startUtf16 - right.startUtf16 || right.endUtf16 - left.endUtf16);
  let previousEnd = -1;
  for (const span of checked) {
    // Nested constituents/clauses are valid; only crossing intervals are rejected.
    if (span.startUtf16 < previousEnd && span.endUtf16 > previousEnd) {
      fail("Crossing (non-nested) syntax spans: " + label);
    }
    previousEnd = Math.max(previousEnd, span.endUtf16);
  }
  return Object.freeze(checked);
}

function toRuntimeCandidate(row, sourceFileId) {
  if (row.schemaVersion !== "0.1.0" || row.family !== "syntax" ||
      typeof row.entryId !== "string" || !row.entryId ||
      typeof row.languageCode !== "string" || !LANGUAGES.includes(row.languageCode) ||
      typeof row.variantTag !== "string" || row.variantTag !== row.languageTag ||
      typeof row.sentence !== "string" || !row.sentence.trim() ||
      row.annotationStatus !== "candidate" || row.packageIntegration !== false ||
      row.sourcePolicy !== "no-third-party-dataset-used" ||
      row.authorship?.status !== "assistant-authored-original-draft" ||
      row.authorship?.externalTextCopied !== false ||
      row.review?.nativeSpeakerStatus !== "pending" ||
      row.review?.rightsStatus !== "pending-human-review" ||
      row.review?.goldStatus !== "not-gold" ||
      row.review?.empiricalCorpusStatus !== "not-empirical-corpus") {
    fail("Source entry is not a pending project-authored syntax draft: " + String(row?.entryId));
  }

  const runtimeCandidate = {
    schemaVersion: "1.0.0",
    entryId: row.entryId,
    variantTag: row.variantTag,
    sentence: row.sentence,
    ...(row.constituents === undefined ? {} : {
      constituents: validateSpanList(row.sentence, row.constituents, row.entryId + "/constituents")
    }),
    ...(row.clauses === undefined ? {} : {
      clauses: validateSpanList(row.sentence, row.clauses, row.entryId + "/clauses")
    }),
    ...(row.connector === undefined ? {} : {
      connector: validateSpan(row.sentence, row.connector, row.entryId + "/connector")
    }),
    ...(row.relation === undefined ? {} : { relation: row.relation }),
    ...(row.construction === undefined ? {} : { construction: row.construction })
  };

  if (!runtimeCandidate.constituents && !runtimeCandidate.clauses) {
    fail("Syntax draft has no runtime-supported constituent or clause annotation: " + row.entryId);
  }
  if (runtimeCandidate.connector && !runtimeCandidate.clauses) {
    fail("Connector is present without clause spans: " + row.entryId);
  }
  if (runtimeCandidate.clauses && !runtimeCandidate.relation) {
    fail("Clause spans require an explicit relation label: " + row.entryId);
  }

  return Object.freeze({
    recordType: "runtime-syntax-candidate",
    candidateSchemaVersion: "0.1.0",
    sourceFileId,
    sourceEntryId: row.entryId,
    sourceBatchId: row.batchId,
    languageCode: row.languageCode,
    languageTag: row.languageTag,
    variantTag: row.variantTag,
    scriptCodes: Object.freeze([...row.scriptCodes]),
    direction: row.direction,
    family: "syntax",
    sampleKind: row.sampleKind,
    sourcePolicy: row.sourcePolicy,
    sourceReview: Object.freeze({
      annotationStatus: row.annotationStatus,
      nativeSpeakerStatus: row.review.nativeSpeakerStatus,
      regionalUsageStatus: row.review.regionalUsageStatus ?? null,
      rightsStatus: row.review.rightsStatus,
      privacyStatus: row.review.privacyStatus,
      goldStatus: row.review.goldStatus,
      empiricalCorpusStatus: row.review.empiricalCorpusStatus
    }),
    authorship: Object.freeze({ ...row.authorship }),
    runtimeCandidate: Object.freeze(runtimeCandidate),
    packageIntegration: false,
    goldPromotion: false
  });
}

export function buildRuntimeSyntaxCandidateBatch({ baseText, regionalText }) {
  const base = parseJsonl(baseText, "base morphology/syntax draft");
  const regional = parseJsonl(regionalText, "regional morphology/syntax draft");
  if (base.length !== 120 || regional.length !== 134) {
    fail("Expected exactly 120 base and 134 regional source entries.");
  }
  const files = [
    { id: "base", text: baseText, rows: base },
    { id: "regional", text: regionalText, rows: regional }
  ];
  const candidates = [];
  const seenIds = new Set();
  for (const file of files) {
    const fileHash = sha256(file.text);
    for (const item of file.rows) {
      if (item.value.family !== "syntax") continue;
      const candidate = toRuntimeCandidate(item.value, file.id);
      const id = file.id + "/" + item.value.entryId;
      if (seenIds.has(id)) fail("Duplicate syntax candidate ID: " + id);
      seenIds.add(id);
      candidates.push(Object.freeze({
        ...candidate,
        sourceFileSha256: fileHash,
        sourceEntrySha256: sha256(item.line),
        sourceLineNumber: item.lineNumber
      }));
    }
  }

  const baseCandidates = candidates.filter(item => item.sourceFileId === "base");
  const regionalCandidates = candidates.filter(item => item.sourceFileId === "regional");
  const baseCodes = new Set(baseCandidates.map(item => item.languageCode));
  const regionalTags = new Set(regionalCandidates.map(item => item.variantTag));
  if (baseCandidates.length !== 60 || regionalCandidates.length !== 67 || baseCodes.size !== 30 ||
      regionalTags.size !== 67) {
    fail("Syntax candidate coverage mismatch: expected 60 base, 67 regional, 30 languages and 67 variants.");
  }
  for (const code of LANGUAGES) {
    if (baseCandidates.filter(item => item.languageCode === code).length !== 2) {
      fail("Expected exactly two base syntax candidates for " + code);
    }
  }

  const text = candidates.map(item => JSON.stringify(item)).join("\n") + "\n";
  return Object.freeze({
    candidates: Object.freeze(candidates),
    text,
    report: Object.freeze({
      status: "candidate-only-not-runtime-ready",
      candidateCount: candidates.length,
      baseCandidateCount: baseCandidates.length,
      regionalCandidateCount: regionalCandidates.length,
      baseLanguageCount: baseCodes.size,
      regionalVariantCount: regionalTags.size,
      sourcePolicy: "project-original-drafts-only",
      nativeSpeakerReviewsPending: candidates.length,
      rightsReviewsPending: candidates.length,
      goldCount: 0,
      packageIntegration: false,
      runtimeActivationAllowed: false,
      outputSha256: sha256(text)
    })
  });
}

export async function prepareRuntimeSyntaxCandidates(options = {}) {
  const [baseText, regionalText] = await Promise.all([
    readFile(BASE_PATH, "utf8"),
    readFile(REGIONAL_PATH, "utf8")
  ]);
  const built = buildRuntimeSyntaxCandidateBatch({ baseText, regionalText });
  if (options.write === true) {
    await writeFile(OUTPUT_PATH, built.text, "utf8");
    return Object.freeze({ ...built.report, outputPath: OUTPUT_PATH, written: true });
  }
  if (options.check === true) {
    const existing = await readFile(OUTPUT_PATH, "utf8");
    if (existing !== built.text) fail("Committed syntax runtime candidate file is stale; run prepare:runtime-syntax-candidates.");
    return Object.freeze({ ...built.report, outputPath: OUTPUT_PATH, written: false, verified: true });
  }
  return built;
}

const invoked = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  const result = await prepareRuntimeSyntaxCandidates({
    write: process.argv.includes("--write"),
    check: process.argv.includes("--check")
  });
  console.log(JSON.stringify(result.report ?? result, null, 2));
}
