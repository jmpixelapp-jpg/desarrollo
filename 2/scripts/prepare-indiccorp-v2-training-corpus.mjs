#!/usr/bin/env node
/**
 * DATA-30: pinned CC0 IndicCorpV2 5K subset importer.
 * Downloads only Bengali, Hindi, Tamil and Urdu files from an immutable
 * public GitHub mirror commit. The mirror's Git blob object IDs are pinned
 * and re-verified before any line is admitted to train-only data.
 * Raw texts remain in memory and are never written to public artifacts.
 */
import { createHash } from "node:crypto";

export const INDICCORP_V2_SOURCE_ID = "ai4bharat-indiccorp-v2-5k";
export const INDICCORP_V2_REPOSITORY = "rony0000013/indiccorpV2-5k";
export const INDICCORP_V2_COMMIT = "cc702752758fc4ee2c62ce0bdd1e7a0acbb8b0eb";
export const INDICCORP_V2_TREE_SHA = "ba983aa616ed26c2e59691043ad01b3cdb429e2f";
export const INDICCORP_V2_LICENSE = "cc0-1.0";
export const INDICCORP_V2_LANGUAGES = Object.freeze({
  bn: Object.freeze({
    englishName: "Bengali",
    path: "data/bn.txt",
    blobSha1: "44453952ab9d852e0b77c58cacc80743e0ca9f0a",
    sha256: "eced413651019efad07c9c81b70a5415de74fef82d64155ad2859456cb889618",
    sizeBytes: 4058137,
    ranges: [[0x0980, 0x09ff]]
  }),
  hi: Object.freeze({
    englishName: "Hindi",
    path: "data/hi.txt",
    blobSha1: "193ef6527a1e585bb97737669551f7f12be06cee",
    sha256: "021c824ed2354fbb4bf1779019f08f77019075a2acbe9dd699c8a06366a25964",
    sizeBytes: 3728240,
    ranges: [[0x0900, 0x097f]]
  }),
  ta: Object.freeze({
    englishName: "Tamil",
    path: "data/ta.txt",
    blobSha1: "add451e20840163999367063fdb89d5ddeca0128",
    sha256: "f1ad86eef9f50bd52747af7495168b38eea5115a639b7d768722b436049af9e1",
    sizeBytes: 4196409,
    ranges: [[0x0b80, 0x0bff]]
  }),
  ur: Object.freeze({
    englishName: "Urdu",
    path: "data/ur.txt",
    blobSha1: "735e700cfd5e6dc9f3bdb98427d2a4ae9ab15273",
    sha256: "19dcdf442f405ed98b23b4db2310f988543ed059269ed026f95a422bb07b2ba2",
    sizeBytes: 3033775,
    ranges: [[0x0600, 0x06ff], [0x0750, 0x077f], [0x08a0, 0x08ff], [0xfb50, 0xfdff], [0xfe70, 0xfeff]]
  })
});

const RAW_BASE = "https://raw.githubusercontent.com/" + INDICCORP_V2_REPOSITORY + "/" + INDICCORP_V2_COMMIT + "/";
const EXPECTED_NONEMPTY_LINES = 5000;
const MIN_CODEPOINTS = 80;
const MAX_CODEPOINTS = 12000;
const MIN_LANGUAGE_SCRIPT_CHARACTERS = 30;
const MIN_LANGUAGE_SCRIPT_RATIO = 0.35;
const MAX_FILE_BYTES = 8 * 1024 * 1024;

function invariant(value, message) {
  if (!value) throw new Error("IndicCorpV2-5K: " + message);
}

function sha256(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function gitBlobSha1(bytes) {
  invariant(bytes instanceof Uint8Array, "Git blob hashing requires UTF-8 bytes.");
  const header = Buffer.from("blob " + bytes.byteLength + "\0", "utf8");
  return createHash("sha1").update(header).update(bytes).digest("hex");
}

export function verifyIndicCorpV2PinnedFileBytes(bytes, spec) {
  invariant(bytes instanceof Uint8Array, "source file verification requires bytes.");
  invariant(Number.isSafeInteger(spec?.sizeBytes) &&
    spec.sizeBytes > 0 && spec.sizeBytes <= MAX_FILE_BYTES &&
    bytes.byteLength === spec.sizeBytes,
  "source file size does not match the immutable manifest.");
  invariant(/^[a-f0-9]{40}$/u.test(spec.blobSha1 ?? ""),
    "immutable manifest Git blob SHA-1 is malformed.");
  invariant(/^[a-f0-9]{64}$/u.test(spec.sha256 ?? ""),
    "immutable manifest SHA-256 is malformed.");
  const blobSha1 = gitBlobSha1(bytes);
  invariant(blobSha1 === spec.blobSha1,
    "Git blob SHA-1 does not match the immutable source manifest.");
  const sourceFileSha256 = createHash("sha256").update(bytes).digest("hex");
  invariant(sourceFileSha256 === spec.sha256,
    "SHA-256 does not match the immutable source manifest.");
  return { bytes, blobSha1, sourceFileSha256 };
}

function inRanges(character, ranges) {
  const point = character.codePointAt(0);
  return ranges.some(([start, end]) => point >= start && point <= end);
}

function hasDirectContactData(text) {
  return /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/u.test(text) ||
    /(?:\+\d{1,3}[\s().-]*)?(?:\d[\s().-]*){9,}/u.test(text);
}

function summarizeScript(text, ranges) {
  let letters = 0;
  let scriptLetters = 0;
  for (const character of text) {
    if (!/\p{L}/u.test(character)) continue;
    letters += 1;
    if (inRanges(character, ranges)) scriptLetters += 1;
  }
  return {
    letters,
    scriptLetters,
    ratio: scriptLetters / Math.max(1, letters)
  };
}

/**
 * Validate and deterministically subsample one pinned, one-line-per-document
 * language file. The caller supplies only the four allowed language codes.
 */
export function prepareIndicCorpV2LanguageRecords(content, {
  language,
  sourceBlobSha1,
  sourceFileSha256,
  maxDocumentsPerLanguage = 4096,
  expectedNonemptyLines = EXPECTED_NONEMPTY_LINES
} = {}) {
  const spec = INDICCORP_V2_LANGUAGES[language];
  invariant(spec, "unsupported Indic language: " + String(language));
  invariant(typeof content === "string" && content.length > 0, "empty source file.");
  invariant(/^[a-f0-9]{40}$/u.test(sourceBlobSha1 ?? ""), "invalid pinned Git blob SHA-1.");
  invariant(/^[a-f0-9]{64}$/u.test(sourceFileSha256 ?? ""), "invalid source file SHA-256.");
  invariant(Number.isSafeInteger(maxDocumentsPerLanguage) &&
    maxDocumentsPerLanguage >= 32 && maxDocumentsPerLanguage <= EXPECTED_NONEMPTY_LINES,
    "maxDocumentsPerLanguage must be between 32 and 5000.");
  invariant(Number.isSafeInteger(expectedNonemptyLines) &&
    expectedNonemptyLines >= maxDocumentsPerLanguage && expectedNonemptyLines <= 5000,
    "expectedNonemptyLines outside the supported range.");
  invariant(!content.startsWith("\uFEFF"), "UTF-8 BOM is not admitted.");

  const lines = content.split(/\r?\n/u);
  const nonempty = [];
  for (let index = 0; index < lines.length; index += 1) {
    const text = lines[index].normalize("NFC").trim();
    if (!text) continue;
    nonempty.push({ lineNumber: index + 1, text });
  }
  invariant(nonempty.length === expectedNonemptyLines,
    "expected " + expectedNonemptyLines + " non-empty source lines, received " + nonempty.length + ".");

  const seenHashes = new Set();
  const eligible = [];
  const rejected = {
    shortOrLong: 0,
    wrongScript: 0,
    directContactData: 0,
    duplicateText: 0
  };
  for (const row of nonempty) {
    const codepoints = Array.from(row.text);
    if (codepoints.length < MIN_CODEPOINTS || codepoints.length > MAX_CODEPOINTS) {
      rejected.shortOrLong += 1;
      continue;
    }
    if (hasDirectContactData(row.text)) {
      rejected.directContactData += 1;
      continue;
    }
    const script = summarizeScript(row.text, spec.ranges);
    if (script.scriptLetters < MIN_LANGUAGE_SCRIPT_CHARACTERS ||
        script.ratio < MIN_LANGUAGE_SCRIPT_RATIO) {
      rejected.wrongScript += 1;
      continue;
    }
    const textSha256 = sha256(row.text);
    if (seenHashes.has(textSha256)) {
      rejected.duplicateText += 1;
      continue;
    }
    seenHashes.add(textSha256);
    const selectionKey = sha256(INDICCORP_V2_COMMIT + "|" + language + "|" +
      row.lineNumber + "|" + textSha256);
    eligible.push({
      selectionKey,
      lineNumber: row.lineNumber,
      text: row.text,
      textSha256
    });
  }
  invariant(eligible.length >= 128,
    language + " has fewer than 128 usable unique documents after deterministic quality checks.");

  eligible.sort((left, right) => left.selectionKey.localeCompare(right.selectionKey));
  const selected = eligible.slice(0, maxDocumentsPerLanguage);
  const sourceUrl = "https://github.com/" + INDICCORP_V2_REPOSITORY + "/blob/" +
    INDICCORP_V2_COMMIT + "/" + spec.path;
  const documents = selected.map(row => {
    const sourceRecordId = sha256(INDICCORP_V2_SOURCE_ID + "|" + INDICCORP_V2_COMMIT +
      "|" + language + "|" + row.lineNumber + "|" + row.textSha256);
    return {
      datasetId: INDICCORP_V2_SOURCE_ID,
      datasetVersion: INDICCORP_V2_COMMIT,
      upstreamDatasetId: "ai4bharat/IndicCorpV2",
      license: INDICCORP_V2_LICENSE,
      sourceId: INDICCORP_V2_SOURCE_ID,
      sourceRecordId,
      documentId: sourceRecordId,
      sourceUrl,
      sourceCommitSha: INDICCORP_V2_COMMIT,
      sourcePath: spec.path,
      sourceBlobSha1,
      sourceFileSha256,
      sourceLineNumber: row.lineNumber,
      textSha256: row.textSha256,
      language,
      variant: language,
      split: "train",
      sampleLimit: 8,
      text: row.text
    };
  });

  return {
    documents,
    report: {
      language,
      englishName: spec.englishName,
      license: INDICCORP_V2_LICENSE,
      sourcePath: spec.path,
      sourceBlobSha1,
      sourceFileSha256,
      sourceFileBytes: new TextEncoder().encode(content).byteLength,
      sourceNonemptyLines: nonempty.length,
      candidateDocumentsAfterQuality: eligible.length,
      preparedDocuments: documents.length,
      rejected,
      exactVariantPolicy: "base-language-tag-only-no-regional-inference",
      split: "train"
    }
  };
}

async function fetchPinnedBytes(fetchImpl, spec) {
  const url = RAW_BASE + spec.path;
  const response = await fetchImpl(url, {
    redirect: "follow",
    headers: { "User-Agent": "DATA-30-IndicCorpV2-5K/1.0" },
    signal: AbortSignal.timeout(120_000)
  });
  if (!response.ok || !response.body) {
    throw Object.assign(new Error("IndicCorpV2-5K: source file download failed for " + spec.path +
      " with HTTP " + response.status + "."), { status: response.status });
  }
  const finalUrl = new URL(response.url || url);
  invariant(finalUrl.protocol === "https:" &&
    ["raw.githubusercontent.com", "github.com"].includes(finalUrl.hostname) &&
    !finalUrl.username && !finalUrl.password,
  "source file redirected to a non-approved host.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  try {
    return verifyIndicCorpV2PinnedFileBytes(bytes, spec);
  } catch (error) {
    throw new Error("IndicCorpV2-5K: pinned bytes rejected for " + spec.path + ": " +
      (error instanceof Error ? error.message.replace(/^IndicCorpV2-5K:\s*/u, "") : "integrity failure"));
  }
}

export async function prepareIndicCorpV2TrainingCorpus({
  fetchImpl = fetch,
  maxDocumentsPerLanguage = 1024
} = {}) {
  // Avoid the mutable GitHub REST metadata API: it is rate-limited and
  // returned HTTP 403 during a real Actions training run. The commit SHA,
  // tree SHA and paths are pinned as source provenance; the raw URL is bound
  // to the immutable commit, and downloaded bytes are checked against the
  // exact Git blob SHA-1, byte size and independent SHA-256. Any mismatch
  // fails closed; no API token is needed.
  invariant(/^[a-f0-9]{40}$/u.test(INDICCORP_V2_COMMIT) &&
    /^[a-f0-9]{40}$/u.test(INDICCORP_V2_TREE_SHA),
  "immutable source commit/tree manifest is malformed.");

  const documents = [];
  const files = {};
  for (const [language, spec] of Object.entries(INDICCORP_V2_LANGUAGES)) {
    invariant(typeof spec.path === "string" &&
      /^[a-f0-9]{40}$/u.test(spec.blobSha1) &&
      /^[a-f0-9]{64}$/u.test(spec.sha256) &&
      Number.isSafeInteger(spec.sizeBytes) && spec.sizeBytes > 0,
    "invalid immutable source manifest entry for " + language);
    const downloaded = await fetchPinnedBytes(fetchImpl, spec);
    let content;
    try {
      content = new TextDecoder("utf-8", { fatal: true }).decode(downloaded.bytes);
    } catch {
      throw new Error("IndicCorpV2-5K: invalid UTF-8 in " + spec.path + ".");
    }
    const prepared = prepareIndicCorpV2LanguageRecords(content, {
      language,
      sourceBlobSha1: downloaded.blobSha1,
      sourceFileSha256: downloaded.sourceFileSha256,
      maxDocumentsPerLanguage
    });
    documents.push(...prepared.documents);
    files[language] = prepared.report;
  }

  const languages = [...new Set(documents.map(item => item.language))].sort();
  invariant(languages.length === 4 &&
    ["bn", "hi", "ta", "ur"].every(language => languages.includes(language)),
  "the training batch must cover Bengali, Hindi, Tamil and Urdu.");

  return {
    documents,
    report: {
      status: "pinned-cc0-indiccorp-v2-5k-train-only-prepared",
      datasetId: INDICCORP_V2_SOURCE_ID,
      upstreamDatasetId: "ai4bharat/IndicCorpV2",
      datasetVersion: INDICCORP_V2_COMMIT,
      sourceTreeSha: INDICCORP_V2_TREE_SHA,
      integrityVerification: "immutable-commit-path-blob-sha1-size-sha256;tree-sha-pinned-provenance",
      repository: INDICCORP_V2_REPOSITORY,
      license: INDICCORP_V2_LICENSE,
      targetLanguages: languages,
      trainingDocumentsPrepared: documents.length,
      trainingDocumentsPreparedByLanguage: Object.fromEntries(
        languages.map(language => [language, documents.filter(item => item.language === language).length])
      ),
      files,
      sourceTextIncluded: false,
      documentIdsIncluded: false,
      perDocumentHashesIncluded: false,
      evaluationUse: false,
      data30InventoryEffect: "none",
      productRuntimeIntake: false
    }
  };
}
