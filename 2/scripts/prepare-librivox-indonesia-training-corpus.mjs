#!/usr/bin/env node
/**
 * DATA-30 train-only intake for the CC0 LibriVox Indonesia transcripts.
 * Only rows with source code "id" (ISO-639-1) are admitted as catalog language "id".
 * Other Indonesian-region languages are excluded, never relabeled as Indonesian.
 * Speaker identifiers and audio are never retained.
 */
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPOSITORY_ROOT = resolve(HERE, "../..");
export const DATASET_ID = "librivox-indonesia";
export const DATASET_VERSION = "1.0.0";
export const SOURCE_REPOSITORY = "https://huggingface.co/datasets/indonesian-nlp/librivox-indonesia";
export const SOURCE_COMMIT = "5e44009";
export const SOURCE_URL = SOURCE_REPOSITORY + "/resolve/" + SOURCE_COMMIT + "/data/metadata_train.csv.gz";
export const EXPECTED_METADATA_SHA256 = "075516a8d1b97550570e0d4c006aa30da2d6b55856e35d0cef65d2ca28e867fe";
export const PRIVATE_ROOT = resolve(process.env.DATA30_LIBRIVOX_INDONESIA_PRIVATE_ROOT || resolve(REPOSITORY_ROOT, "../.data30-librivox-indonesia-private"));
const MAX_COMPRESSED_BYTES = 8 * 1024 * 1024;
const MAX_TEXT_CODEPOINTS = 10000;
const CONTACT_PATTERN = /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|(?:\+\d{1,3}[\s().-]*)?(?:\d[\s().-]*){9,}/u;
const HEX_256 = /^[a-f0-9]{64}$/u;

function invariant(value, message) {
  if (!value) throw new TypeError("DATA-30 LibriVox Indonesia: " + message);
}
function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}
function parseCsv(input) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (quoted) {
      if (ch === '"' && input[i + 1] === '"') { field += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"' && field.length === 0) quoted = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n") { row.push(field.replace(/\r$/u, "")); rows.push(row); row = []; field = ""; }
    else field += ch;
  }
  invariant(!quoted, "CSV contiene un campo entrecomillado sin cerrar.");
  if (field.length || row.length) { row.push(field.replace(/\r$/u, "")); rows.push(row); }
  invariant(rows.length >= 2, "CSV sin filas de entrenamiento.");
  const headers = rows.shift().map(value => value.replace(/^\\uFEFF/u, "").trim());
  invariant(new Set(headers).size === headers.length && headers.includes("path") &&
    headers.includes("language") && headers.includes("sentence"),
  "CSV sin columnas path/language/sentence inequívocas.");
  return rows.filter(values => values.some(value => value !== "")).map(values =>
    Object.fromEntries(headers.map((key, index) => [key, values[index] ?? ""])));
}
function exactIndonesianTarget(catalog) {
  invariant(Array.isArray(catalog?.targets), "falta el catálogo 30/97.");
  const matches = catalog.targets.filter(item => item.baseLanguage === "id" && item.languageTag === "id");
  invariant(matches.length === 1, "el catálogo no contiene el par exacto id/id.");
  return matches[0];
}
export function prepareLibriVoxIndonesiaRecords(csvText, catalog, archiveSha256) {
  invariant(typeof csvText === "string" && csvText.length > 0, "CSV vacío.");
  invariant(HEX_256.test(archiveSha256 ?? ""), "falta SHA-256 del archivo fuente.");
  const target = exactIndonesianTarget(catalog);
  const rows = parseCsv(csvText);
  const accepted = [], excluded = { non_indonesian_language: 0, empty_or_short: 0, oversized: 0, contact_data: 0, duplicate: 0, invalid_source_path: 0 };
  const seen = new Set();
  let totalCodePoints = 0;
  for (const row of rows) {
    if (row.language !== "ind") { excluded.non_indonesian_language += 1; continue; }
    if (!/^(?:librivox-indonesia\/)?indonesian\/[A-Za-z0-9._/-]+\.mp3$/u.test(row.path ?? "") || row.path.split("/").some(part => part === "." || part === "..")) {
      excluded.invalid_source_path += 1; continue;
    }
    const text = String(row.sentence ?? "").normalize("NFC").replace(/\s+/gu, " ").trim();
    const length = Array.from(text).length;
    if (length < 16) { excluded.empty_or_short += 1; continue; }
    if (length > MAX_TEXT_CODEPOINTS) { excluded.oversized += 1; continue; }
    if (CONTACT_PATTERN.test(text)) { excluded.contact_data += 1; continue; }
    const textSha256 = sha256(Buffer.from(text, "utf8"));
    if (seen.has(textSha256)) { excluded.duplicate += 1; continue; }
    seen.add(textSha256);
    accepted.push({
      schemaVersion: "data30-librivox-indonesia-training-example/1.0.0",
      datasetId: DATASET_ID,
      datasetVersion: DATASET_VERSION,
      sourceRepository: SOURCE_REPOSITORY,
      sourceCommit: SOURCE_COMMIT,
      sourceArchiveSha256: archiveSha256,
      documentId: "librivox-id-" + sha256(row.path).slice(0, 28),
      sourcePath: row.path,
      sourceLanguageCode: "ind",
      sourceLanguageCodeSystem: "ISO-639-3",
      baseLanguage: target.baseLanguage,
      languageTag: target.languageTag,
      languageTagWasExplicit: true,
      languageMapping: "dataset ISO-639-3 ind -> catalog ISO-639-1 id; no regional variant inference",
      repositoryContentLicense: "CC0-1.0",
      sourceWorkOrigin: "LibriVox public-domain audiobook transcript",
      textOrigin: "human-authored-public-domain-book; machine-aligned-transcription",
      syntheticText: false,
      speakerIdentifierRetained: false,
      audioRetained: false,
      sourceTextSha256: textSha256,
      textCodePoints: length,
      split: "train",
      purpose: "generative-character-model-training-only",
      trainingOnly: true,
      text
    });
    totalCodePoints += length;
  }
  invariant(accepted.length > 0, "ningún registro indonesio superó los filtros. Diagnóstico no sensible: " + JSON.stringify({ sourceLanguageCounts: Object.fromEntries([...new Set(rows.map(row => row.language))].sort().map(code => [code, rows.filter(row => row.language === code).length])), sourcePathSamples: rows.slice(0, 5).map(row => ({ language: row.language, path: row.path })), excluded }));
  const report = {
    schemaVersion: "data30-librivox-indonesia-preparation-report/1.0.0",
    status: "prepared-train-only-external-text",
    datasetId: DATASET_ID,
    datasetVersion: DATASET_VERSION,
    sourceRepository: SOURCE_REPOSITORY,
    sourceCommit: SOURCE_COMMIT,
    sourceUrl: SOURCE_URL,
    sourceArchiveSha256: archiveSha256,
    sourceRows: rows.length,
    acceptedDocuments: accepted.length,
    excludedRows: Object.values(excluded).reduce((sum, value) => sum + value, 0),
    excludedByReason: excluded,
    representedBaseLanguages: ["id"],
    representedBaseLanguageCount: 1,
    representedExactTags: ["id"],
    representedExactTagCount: 1,
    totalTextCodePoints: totalCodePoints,
    licensing: { datasetLicense: "CC0-1.0", sourceWorks: "public-domain LibriVox books", independentLegalReview: false },
    quality: { humanNativeSpeakerGold: false, transcriptAlignmentIndependentlyVerified: false },
    usage: { trainOnly: true, calibration: false, evaluation: false, narrativeGold: false, ownedCorpus: false, productRuntime: false },
    privacy: { rawTextInReport: false, audioRetained: false, speakerIdentifiersRetained: false, contactDataScreened: true }
  };
  return { records: accepted, report };
}
export function validateLibriVoxIndonesiaRecords(records, report, catalog) {
  invariant(Array.isArray(records) && records.length > 0, "faltan registros preparados.");
  exactIndonesianTarget(catalog);
  invariant(report?.schemaVersion === "data30-librivox-indonesia-preparation-report/1.0.0" &&
    report.status === "prepared-train-only-external-text" && report.datasetId === DATASET_ID &&
    report.datasetVersion === DATASET_VERSION && report.sourceCommit === SOURCE_COMMIT &&
    HEX_256.test(report.sourceArchiveSha256 ?? "") && report.acceptedDocuments === records.length &&
    report.representedExactTags?.length === 1 && report.representedExactTags[0] === "id" &&
    report.usage?.trainOnly === true && report.usage?.calibration === false &&
    report.usage?.evaluation === false && report.usage?.narrativeGold === false &&
    report.privacy?.audioRetained === false && report.privacy?.speakerIdentifiersRetained === false,
  "recibo de adquisición inválido o uso fuera de train-only.");
  const ids = new Set();
  for (const row of records) {
    invariant(row?.datasetId === DATASET_ID && row.sourceCommit === SOURCE_COMMIT &&
      row.sourceArchiveSha256 === report.sourceArchiveSha256 && row.repositoryContentLicense === "CC0-1.0" &&
      row.sourceLanguageCode === "ind" && row.baseLanguage === "id" && row.languageTag === "id" &&
      row.languageTagWasExplicit === true && row.syntheticText === false &&
      row.speakerIdentifierRetained === false && row.audioRetained === false &&
      row.split === "train" && row.trainingOnly === true && typeof row.text === "string" &&
      HEX_256.test(row.sourceTextSha256 ?? "") && sha256(Buffer.from(row.text, "utf8")) === row.sourceTextSha256,
    "registro indonesio alterado o fuera del alcance autorizado.");
    invariant(!ids.has(row.documentId), "identificador de documento duplicado.");
    ids.add(row.documentId);
  }
  return true;
}
async function downloadSource() {
  const response = await fetch(SOURCE_URL, { signal: AbortSignal.timeout(120000) });
  invariant(response.ok, "descarga HTTP fallida: " + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  invariant(bytes.length > 0 && bytes.length <= MAX_COMPRESSED_BYTES, "tamaño CSV comprimido fuera de límites.");
  invariant(sha256(bytes) === EXPECTED_METADATA_SHA256, "SHA-256 del metadata CSV no coincide con la revisión fijada.");
  return bytes;
}
async function main() {
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const bytes = await downloadSource();
  const csvText = new TextDecoder("utf-8", { fatal: true }).decode(gunzipSync(bytes));
  const prepared = prepareLibriVoxIndonesiaRecords(csvText, catalog, sha256(bytes));
  validateLibriVoxIndonesiaRecords(prepared.records, prepared.report, catalog);
  await mkdir(PRIVATE_ROOT, { recursive: true, mode: 0o700 });
  const preparedPath = resolve(PRIVATE_ROOT, "prepared-training.jsonl");
  const reportPath = resolve(PRIVATE_ROOT, "preparation-report.json");
  await writeFile(preparedPath, prepared.records.map(row => JSON.stringify(row)).join("\n") + "\n", { mode: 0o600 });
  await writeFile(reportPath, JSON.stringify(prepared.report, null, 2) + "\n", { mode: 0o600 });
  if (process.env.GITHUB_OUTPUT) {
    const fs = await import("node:fs/promises");
    await fs.appendFile(process.env.GITHUB_OUTPUT, "prepared_path=" + preparedPath + "\nreport_path=" + reportPath + "\n");
  }
  console.log(JSON.stringify({ status: prepared.report.status, documents: prepared.records.length,
    sourceRows: prepared.report.sourceRows, language: "id", license: "CC0-1.0",
    archiveSha256: prepared.report.sourceArchiveSha256, rawTextPublished: false }, null, 2));
}
if (import.meta.url === new URL(process.argv[1], "file:").href) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
