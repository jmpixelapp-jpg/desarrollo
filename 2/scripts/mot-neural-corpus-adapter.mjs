#!/usr/bin/env node
/**
 * DATA-225 — MOT v1.11 adapter.
 * Input is decoded JSON from the pinned release; only VOA article records are train-only.
 * The source work is asserted public domain by MOT; collection attribution is CC BY 4.0.
 */
import { createHash } from "node:crypto";

export const MOT_RELEASE = Object.freeze({
  repository: "https://github.com/bltlab/mot",
  releaseTag: "v1.11",
  releaseId: 217453338,
  releasePublishedAt: "2025-05-08",
  collectionLicense: "CC-BY-4.0",
  sourceWorkRights: "public-domain",
  citation: "Palen-Michel, Kim & Lignos (2022), Multilingual Open Text Release 1, LREC 2022, https://aclanthology.org/2022.lrec-1.224/"
});

export const MOT_ARCHIVES = Object.freeze({
  ell: { assetId: 253029013, name: "ell_gr_voanews.tgz", bytes: 43205160, language: "el", hosts: ["gr.voanews.com"] },
  fas: { assetId: 253029045, name: "fas_ir_voanews.tgz", bytes: 384135156, language: "fa", hosts: ["ir.voanews.com"] },
  ind: { assetId: 253029082, name: "ind_voaindonesia.tgz", bytes: 287744924, language: "id", hosts: ["voaindonesia.com"] },
  kor: { assetId: 253029128, name: "kor_voakorea.tgz", bytes: 343095260, language: "ko", hosts: ["voakorea.com"] },
  tha: { assetId: 253029248, name: "tha_voathai.tgz", bytes: 60610755, language: "th", hosts: ["voathai.com"] },
  tur: { assetId: 253029272, name: "tur_amerikaninsesi.tgz", bytes: 219280046, language: "tr", hosts: ["amerikaninsesi.com"] },
  urd: { assetId: 253029314, name: "urd_urduvoa.tgz", bytes: 267439194, language: "ur", hosts: ["urduvoa.com"] },
  vie: { assetId: 253029320, name: "vie_voatiengviet.tgz", bytes: 356287673, language: "vi", hosts: ["voatiengviet.com"] }
});

const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");
const isPlain = value => value !== null && typeof value === "object" && !Array.isArray(value);
const isHttps = value => {
  try { const u = new URL(value); return u.protocol === "https:" && !u.username && !u.password; }
  catch { return false; }
};
const aliases = Object.freeze({
  ell:"el", fas:"fa", ind:"id", kor:"ko", tha:"th", tur:"tr", urd:"ur", vie:"vi",
  eng:"en", fra:"fr", cmn:"zh", spa:"es", por:"pt", rus:"ru"
});

function fail(message) { throw new Error("DATA-225 MOT: " + message); }

function flattenParagraphs(value) {
  if (!Array.isArray(value)) return "";
  const parts = [];
  for (const item of value) {
    if (typeof item === "string") parts.push(item);
    else if (Array.isArray(item)) {
      for (const nested of item) if (typeof nested === "string") parts.push(nested);
    }
  }
  return parts.join("\n\n").replace(/\r\n?/gu, "\n").trim();
}

export function prepareMotArticleRecords(records, {
  archiveLanguage,
  archiveName,
  archiveSha256,
  datasetVersion = "v1.11",
  minCodePoints = 500,
  maxBytes = 2 * 1024 * 1024
} = {}) {
  if (!Array.isArray(records)) throw new TypeError("MOT JSON records must be an array.");
  if (!Object.hasOwn(MOT_ARCHIVES, archiveLanguage)) fail("archiveLanguage is not in the pinned 8-language selection.");
  const pin = MOT_ARCHIVES[archiveLanguage];
  if (archiveName !== pin.name || typeof archiveSha256 !== "string" || !/^[a-f0-9]{64}$/u.test(archiveSha256)) {
    fail("archive name or SHA-256 receipt does not match the selected release asset.");
  }
  if (datasetVersion !== "v1.11") fail("only the pinned v1.11 release is accepted.");
  const documents = [];
  const rejected = Object.create(null);
  const seenIds = new Set();
  const seenTexts = new Set();
  const reject = reason => { rejected[reason] = (rejected[reason] ?? 0) + 1; };

  for (const [index, row] of records.entries()) {
    if (!isPlain(row)) { reject("invalid-json-record"); continue; }
    if (row.content_type !== "article") { reject("non-article-content-type"); continue; }
    if (typeof row.filename !== "string" || !row.filename || row.filename.length > 2048) {
      reject("missing-filename"); continue;
    }
    const sourceUrl = row.url;
    if (!isHttps(sourceUrl)) { reject("missing-or-invalid-source-url"); continue; }
    const sourceHost = new URL(sourceUrl).hostname.toLowerCase();
    if (!pin.hosts.some(host => sourceHost === host || sourceHost.endsWith("." + host))) {
      reject("source-host-outside-voice-of-america"); continue;
    }
    const siteCode = typeof row.site_language === "string" ? row.site_language.toLowerCase() : "";
    const predicted = typeof row.predicted_language === "string" ? row.predicted_language.toLowerCase() : "";
    const normalized = aliases[siteCode] ?? siteCode;
    if (normalized !== pin.language || (predicted && (aliases[predicted] ?? predicted) !== pin.language)) {
      reject("language-metadata-mismatch"); continue;
    }
    const text = flattenParagraphs(row.paragraphs);
    const codePoints = Array.from(text).length;
    if (codePoints < minCodePoints) { reject("article-too-short-or-empty"); continue; }
    if (Buffer.byteLength(text, "utf8") > maxBytes) { reject("article-over-size-limit"); continue; }
    const title = typeof row.title === "string" ? row.title.trim() : "";
    const authors = Array.isArray(row.authors) ? row.authors.filter(x => typeof x === "string" && x.trim()).map(x => x.trim()) : [];
    if (!title || authors.length === 0) { reject("missing-title-or-author-attribution"); continue; }
    const excludedBylines = ["AP", "Associated Press", "AFP", "Agence France-Presse", "Reuters"];
    if (authors.some(author => excludedBylines.some(byline => author.includes(byline))) || /^AP\s|^AFP\s/u.test(title)) {
      reject("excluded-syndicated-byline"); continue;
    }
    const key = pin.language + ":" + sha256(text);
    if (seenTexts.has(key)) { reject("duplicate-text-in-language"); continue; }
    const documentId = "mot-v1.11-" + archiveLanguage + "-" + sha256(row.filename + "|" + sourceUrl).slice(0, 24);
    if (seenIds.has(documentId)) { reject("duplicate-document-id"); continue; }
    seenTexts.add(key); seenIds.add(documentId);
    documents.push({
      schemaVersion: "1.0.0",
      datasetId: "multilingual-open-text",
      datasetVersion,
      releaseId: MOT_RELEASE.releaseId,
      archiveName,
      archiveLanguage,
      archiveSha256,
      documentId,
      sourceRecordId: row.filename,
      sourceUrl,
      sourceHost,
      title,
      creator: authors.join("; "),
      authors,
      language: siteCode,
      baseLanguage: pin.language,
      languageTag: pin.language,
      languageTagWasExplicit: false,
      text,
      textSha256: sha256(text),
      textType: "document",
      contentType: "article",
      sourceWorkLicense: "public-domain",
      collectionLicense: "cc-by-4.0",
      attributionRequired: true,
      attribution: {
        creator: authors.join("; "),
        title,
        sourceUrl,
        collection: "Multilingual Open Text (MOT) v1.11",
        collectionLicense: "CC BY 4.0",
        citation: MOT_RELEASE.citation
      },
      datasetUrl: MOT_RELEASE.repository,
      split: "train",
      sampleLimit: 96
    });
  }
  return {
    documents,
    summary: {
      datasetId: "multilingual-open-text",
      datasetVersion,
      releaseId: MOT_RELEASE.releaseId,
      archiveName,
      archiveLanguage,
      archiveSha256,
      acceptedDocuments: documents.length,
      rejectedByReason: rejected,
      trainingOnly: true,
      collectionLicense: "CC-BY-4.0",
      sourceWorkRights: "public-domain-as-declared-by-MOT",
      rawTextPublished: false,
      languageTagIsBaseFallback: true
    }
  };
}
