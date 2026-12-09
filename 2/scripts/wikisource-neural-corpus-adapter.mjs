#!/usr/bin/env node
/**
 * DATA-30 adapter for exact, rights-reviewed Wikisource revisions.
 * Converts already-prepared private documents into train-only neural examples.
 * It never adds source text to project-owned DATA-30 inventory or evaluation.
 */
import { createHash } from "node:crypto";

const ALLOWED_TRANSCRIPTION_LICENSES = new Set(["cc0-1.0", "cc-by-3.0", "cc-by-4.0", "cc-by-sa-3.0", "cc-by-sa-4.0"]);
const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");
function invariant(value, message) {
  if (!value) throw new Error("DATA-30 Wikisource neural adapter: " + message);
}
function plain(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function isHttps(value) {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}

/**
 * @param {{rows: object[], receipt: object, manifest: object, expectedLanguages: string[]}} input
 * @returns {{documents: object[], summary: object}}
 */
export function prepareWikisourceNeuralTrainingDocuments({ rows, receipt, manifest, expectedLanguages }) {
  invariant(Array.isArray(rows) && rows.length > 0, "no hay documentos Wikisource preparados.");
  invariant(plain(receipt) && receipt.datasetId === "wikimedia-wikisource" &&
    receipt.status === "prepared-external-candidates-not-independent-rights-certification" &&
    Number.isSafeInteger(receipt.pagesPrepared) && receipt.pagesPrepared === rows.length &&
    Number.isSafeInteger(receipt.languageCount), "el recibo de adquisición no coincide con los documentos.");
  invariant(plain(manifest) && manifest.schemaVersion === "1.0.0" &&
    manifest.datasetId === "wikimedia-wikisource" && typeof manifest.datasetVersion === "string" &&
    manifest.reviewPolicy === "assistant-ai-evidence-review" &&
    manifest.reviewAssurance === "assistant-ai-reviewed-not-human-or-legal-certification" &&
    Array.isArray(manifest.pages) && manifest.pages.length === rows.length,
    "el manifiesto de páginas fijadas no coincide con el lote preparado.");
  invariant(Array.isArray(expectedLanguages) && expectedLanguages.length === 30 &&
    new Set(expectedLanguages).size === 30, "se requiere el catálogo de los 30 idiomas base.");
  invariant(receipt.datasetVersion === manifest.datasetVersion, "la versión del recibo y el manifiesto difieren.");

  const expectedByLanguage = {};
  const pageByRevision = new Map();
  for (const page of manifest.pages) {
    invariant(plain(page) && typeof page.baseLanguage === "string" &&
      page.languageTag === page.baseLanguage && typeof page.sourceEdition === "string" &&
      page.sourceEdition === page.baseLanguage &&
      Number.isSafeInteger(page.expectedPageId) && Number.isSafeInteger(page.expectedRevisionId) &&
      typeof page.expectedTranscriptionLicenseId === "string" &&
      page.workLicense === "public-domain" && isHttps(page.workLicenseEvidenceUrl) &&
      plain(page.rightsReview) && page.rightsReview.status === "approved" &&
      page.rightsReview.reviewMethod === "assistant-ai-evidence-review" &&
      page.rightsReview.reviewerReference === "assistant-ai" &&
      page.rightsReview.confidence === "high" &&
      typeof page.rightsReview.reviewBasis === "string" && page.rightsReview.reviewBasis.trim().length >= 80 &&
      typeof page.rightsReview.evidenceReference === "string" && page.rightsReview.evidenceReference.trim().length >= 80 &&
      isHttps(page.rightsReview.evidenceUrl),
      "el manifiesto contiene una página sin evidencia de derechos o pin exacto.");
    const key = page.sourceEdition + ":" + page.expectedPageId + ":" + page.expectedRevisionId;
    invariant(!pageByRevision.has(key), "el manifiesto repite una revisión exacta.");
    pageByRevision.set(key, page);
    expectedByLanguage[page.baseLanguage] = (expectedByLanguage[page.baseLanguage] ?? 0) + 1;
  }
  invariant(expectedLanguages.every(language => expectedByLanguage[language] > 0) &&
    Object.keys(expectedByLanguage).length === 30,
    "el manifiesto no contiene cobertura de todos los idiomas base.");

  const seenDocuments = new Set();
  const seenRevisions = new Set();
  const seenTextHashes = new Set();
  const licenseCounts = {};
  const documents = [];
  for (const [index, row] of rows.entries()) {
    invariant(plain(row) && row.datasetId === "wikimedia-wikisource" &&
      row.datasetVersion === manifest.datasetVersion && row.textType === "document" &&
      row.collection === "wikisource-page-html-extract" &&
      row.languageTagWasExplicit === true && row.sourceLanguageCode === row.baseLanguage &&
      row.languageTag === row.baseLanguage && expectedLanguages.includes(row.baseLanguage),
      "el documento " + (index + 1) + " no conserva su idioma base explícito.");
    const metadata = row.wikisource;
    invariant(plain(metadata) && metadata.sourceEdition === row.baseLanguage &&
      Number.isSafeInteger(metadata.pageId) && Number.isSafeInteger(metadata.revisionId) &&
      metadata.reviewedSourcePin?.status === "exact-match" &&
      metadata.reviewedSourcePin.expectedPageId === metadata.pageId &&
      metadata.reviewedSourcePin.expectedRevisionId === metadata.revisionId &&
      metadata.reviewedSourcePin.expectedTranscriptionLicenseId === row.license,
      "el documento " + (index + 1) + " no conserva los pins exactos de página y revisión.");
    const key = metadata.sourceEdition + ":" + metadata.pageId + ":" + metadata.revisionId;
    const page = pageByRevision.get(key);
    invariant(page && page.baseLanguage === row.baseLanguage &&
      page.languageTag === row.languageTag &&
      page.expectedTranscriptionLicenseId === row.license &&
      page.title === row.title && page.creator === row.creator,
      "el documento " + (index + 1) + " no coincide con el manifiesto revisado.");
    invariant(row.wikisource.workLicense === "public-domain" &&
      row.wikisource.rightsReview?.status === page.rightsReview.status &&
      row.wikisource.rightsReview?.reviewMethod === page.rightsReview.reviewMethod &&
      row.wikisource.rightsReview?.reviewerReference === page.rightsReview.reviewerReference &&
      row.wikisource.rightsReview?.confidence === page.rightsReview.confidence &&
      row.wikisource.rightsReview?.jurisdiction === page.rightsReview.jurisdiction.trim() &&
      row.wikisource.rightsReview?.reviewBasis === page.rightsReview.reviewBasis.trim() &&
      row.wikisource.rightsReview?.evidenceUrl === page.rightsReview.evidenceUrl &&
      row.wikisource.rightsReview?.evidenceReference === page.rightsReview.evidenceReference.trim() &&
      row.wikisource.rightsReview?.reviewedAt === page.rightsReview.reviewedAt &&
      row.wikisource.rightsReview?.assurance === manifest.reviewAssurance &&
      row.wikisource.workLicenseEvidenceUrl === page.workLicenseEvidenceUrl &&
      isHttps(row.wikisource.transcriptionLicenseEvidenceUrl),
      "el documento " + (index + 1) + " perdió la separación entre derechos de obra y revisión IA.");
    const expectedSourceUrl = "https://" + page.sourceEdition + ".wikisource.org/wiki/" + encodeURIComponent(page.pageTitle.replace(/ /gu, "_"));
    invariant(ALLOWED_TRANSCRIPTION_LICENSES.has(row.license) &&
      row.wikisource.transcriptionLicense === row.license &&
      row.sourceUrl === expectedSourceUrl &&
      row.sourceRecordId === "ws-" + page.sourceEdition + "-" + page.expectedPageId + "-" + page.expectedRevisionId &&
      row.documentId === "wikimedia-wikisource-" + manifest.datasetVersion + "-" + row.sourceRecordId &&
      isHttps(row.sourceUrl),
      "el documento " + (index + 1) + " tiene licencia de transcripción o URL no admitida.");
    invariant(typeof row.text === "string" && Array.from(row.text).length >= 120 &&
      row.textSha256 === sha256(row.text),
      "el documento " + (index + 1) + " tiene texto vacío, corto o hash incorrecto.");
    invariant(typeof row.documentId === "string" && row.documentId.length > 0 &&
      typeof row.sourceRecordId === "string" && row.sourceRecordId.length > 0,
      "el documento " + (index + 1) + " carece de procedencia estable.");
    invariant(!seenDocuments.has(row.documentId) && !seenRevisions.has(key),
      "hay documentos o revisiones duplicadas.");
    const hashKey = row.baseLanguage + ":" + row.textSha256;
    invariant(!seenTextHashes.has(hashKey), "hay texto duplicado dentro del mismo idioma.");
    seenDocuments.add(row.documentId);
    seenRevisions.add(key);
    seenTextHashes.add(hashKey);
    licenseCounts[row.license] = (licenseCounts[row.license] ?? 0) + 1;
    const attributionRequired = row.license.startsWith("cc-by");
    invariant(row.attributionRequired === attributionRequired &&
      (!attributionRequired || (plain(row.attribution) &&
        row.attribution.creator === row.creator && row.attribution.title === row.title &&
        row.attribution.sourceUrl === row.sourceUrl && row.attribution.license === row.license)),
      "el documento " + (index + 1) + " no conserva atribución/share-alike cuando corresponde.");
    documents.push({
      text: row.text,
      language: row.baseLanguage,
      variant: row.languageTag,
      split: "train",
      documentId: row.documentId,
      sourceId: "wikimedia-wikisource",
      sampleLimit: 96
    });
  }
  invariant(Object.keys(expectedByLanguage).length === receipt.languageCount &&
    Object.entries(expectedByLanguage).every(([language, count]) => receipt.byLanguage?.[language] === count),
    "los conteos por idioma del recibo no coinciden con el manifiesto.");
  invariant(JSON.stringify(Object.fromEntries(Object.entries(licenseCounts).sort())) ===
    JSON.stringify(Object.fromEntries(Object.entries(receipt.licenseCounts ?? {}).sort())),
    "los conteos de licencias no coinciden con el recibo.");
  return {
    documents,
    summary: {
      datasetId: "wikimedia-wikisource",
      datasetVersion: manifest.datasetVersion,
      documents: documents.length,
      languageCount: expectedLanguages.length,
      licenseCounts,
      trainingOnly: true,
      sourceTextPublished: false,
      humanRightsCertification: false,
      assistantAiRightsReview: true
    }
  };
}
