import { createHash } from "node:crypto";
import { validateRightsReview, validateVariantReview } from "./prepare-wikisource-training-corpus.mjs";

const ALLOWED_WORK_LICENSES = new Set(["public-domain", "cc0-1.0"]);
const ALLOWED_TRANSCRIPTION_LICENSES = new Set([
  "cc0-1.0", "cc-by-3.0", "cc-by-4.0", "cc-by-sa-3.0", "cc-by-sa-4.0"
]);

function fail(message) {
  throw new TypeError("DATA-30 Wikisource neural training: " + message);
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isHttps(value) {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}

function isIsoDateTime(value) {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

function sha256(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

/**
 * Revalidate the private Wikisource receipt and every prepared page before
 * allowing text into neural training. Work rights and transcription rights
 * remain distinct; regional tags require their own exact-tag attestation.
 */
export function validateWikisourceNeuralTrainingRows(rows, report, targetLanguages) {
  if (!Array.isArray(rows) || rows.length === 0) fail("se requiere un JSONL de obras revisadas no vacío.");
  if (!isPlainObject(report) || report.status !== "prepared-external-candidates-not-independent-rights-certification" ||
      report.datasetId !== "wikimedia-wikisource" || typeof report.datasetVersion !== "string" ||
      !Number.isSafeInteger(report.pagesPrepared) || report.pagesPrepared !== rows.length ||
      !isPlainObject(targetLanguages) || !isPlainObject(report.byLanguage) ||
      !isPlainObject(report.byTargetTag) || !isPlainObject(report.licenseCounts)) {
    fail("el recibo de adquisición no coincide con el esquema de Wikisource revisado.");
  }
  const expectedLanguages = Object.keys(targetLanguages).sort();
  const expectedTags = Object.values(targetLanguages).flat().sort();
  if (report.targetBaseLanguageCount !== expectedLanguages.length ||
      report.regionalVariantCoverage?.targetTagCount !== expectedTags.length ||
      Object.keys(report.byLanguage).sort().join("|") !== expectedLanguages.join("|") ||
      Object.keys(report.byTargetTag).sort().join("|") !== expectedTags.join("|")) {
    fail("el recibo no cubre exactamente el catálogo declarado 30/97.");
  }
  if (report.privacy?.sourceTextIncluded !== false ||
      report.privacy?.individualDocumentIdsIncluded !== false ||
      report.privacy?.individualHashesIncluded !== false ||
      report.gates?.data30InventoryEffect !== "none" ||
      report.gates?.comprehension30Enabled !== false) {
    fail("el recibo no conserva privacidad y separación del corpus original.");
  }

  const seenIds = new Set();
  const seenPages = new Set();
  const seenTextHashes = new Set();
  const byLanguage = Object.fromEntries(expectedLanguages.map(language => [language, 0]));
  const byTag = Object.fromEntries(expectedTags.map(tag => [tag, 0]));
  const byLicense = {};
  const languageSet = new Set();

  for (const [index, row] of rows.entries()) {
    const number = index + 1;
    const ws = row?.wikisource;
    if (!isPlainObject(row) || !isPlainObject(ws) ||
        row.schemaVersion !== "1.0.0" ||
        row.datasetId !== "wikimedia-wikisource" ||
        row.datasetVersion !== report.datasetVersion ||
        row.textType !== "document" ||
        row.collection !== "wikisource-page-html-extract" ||
        typeof row.baseLanguage !== "string" ||
        !Object.hasOwn(targetLanguages, row.baseLanguage) ||
        typeof row.languageTag !== "string" ||
        !targetLanguages[row.baseLanguage].includes(row.languageTag) ||
        row.languageTagWasExplicit !== true ||
        typeof row.text !== "string" || Array.from(row.text).length < 120 ||
        typeof row.textSha256 !== "string" || sha256(row.text) !== row.textSha256 ||
        ws.codePointCount !== Array.from(row.text).length ||
        typeof row.documentId !== "string" || typeof row.sourceRecordId !== "string" ||
        typeof row.sourceUrl !== "string" || !isHttps(row.sourceUrl) ||
        typeof row.title !== "string" || !row.title.trim() ||
        typeof row.creator !== "string" || !row.creator.trim() ||
        !Number.isSafeInteger(ws.pageId) || ws.pageId <= 0 ||
        !Number.isSafeInteger(ws.revisionId) || ws.revisionId <= 0 ||
        !isIsoDateTime(ws.revisionTimestamp) ||
        ws.contentModel !== "wikitext" ||
        typeof ws.sourceEdition !== "string" || !/^[a-z][a-z0-9-]{0,24}$/u.test(ws.sourceEdition) ||
        !ALLOWED_WORK_LICENSES.has(ws.workLicense) ||
        !isHttps(ws.workLicenseEvidenceUrl) ||
        !ALLOWED_TRANSCRIPTION_LICENSES.has(row.license) ||
        ws.transcriptionLicense !== row.license ||
        !isHttps(ws.transcriptionLicenseEvidenceUrl) ||
        !isPlainObject(ws.reviewedSourcePin) ||
        ws.reviewedSourcePin.status !== "exact-match" ||
        ws.reviewedSourcePin.expectedPageId !== ws.pageId ||
        ws.reviewedSourcePin.expectedRevisionId !== ws.revisionId ||
        typeof ws.reviewedSourcePin.expectedTranscriptionLicenseId !== "string" ||
        ws.reviewedSourcePin.expectedTranscriptionLicenseId.toLowerCase() !== row.license.toLowerCase()) {
      fail("la obra " + number + " incumple esquema, procedencia, revisión de edición o integridad.");
    }

    const sourceHost = new URL(row.sourceUrl).hostname;
    const editionPrimary = ws.sourceEdition.split("-")[0];
    const editionBaseLanguage = editionPrimary === "nb" || editionPrimary === "nn" ? "no" : editionPrimary;
    if (sourceHost !== ws.sourceEdition + ".wikisource.org" ||
        editionBaseLanguage !== row.baseLanguage ||
        row.sourceLanguageCode !== row.baseLanguage ||
        row.sourceRecordId !== "ws-" + ws.sourceEdition + "-" + ws.pageId + "-" + ws.revisionId ||
        row.documentId !== "wikimedia-wikisource-" + report.datasetVersion + "-" + row.sourceRecordId) {
      fail("la obra " + number + " no concilia URL, edición, pageId, revisionId e identidad.");
    }

    const rightsAttestation = validateRightsReview(ws.rightsReview, number);
    if (ws.rightsReview.assurance !== rightsAttestation.assurance) {
      fail("la obra " + number + " no conserva la garantía de su revisión de derechos.");
    }
    if (row.languageTag === row.baseLanguage) {
      if (ws.variantReview !== null || ws.variantReviewAssurance !== "not-applicable-base-tag") {
        fail("la obra " + number + " declara una revisión regional para un tag base o mezcla sus garantías.");
      }
    } else {
      const variantAttestation = validateVariantReview(ws.variantReview, row.languageTag, number);
      if (ws.variantReview.assurance !== variantAttestation.assurance ||
          ws.variantReviewAssurance !== variantAttestation.assurance) {
        fail("la obra " + number + " no conserva la garantía exacta de la revisión regional.");
      }
    }

    const attributionRequired = row.license.startsWith("cc-by-");
    if (row.attributionRequired !== attributionRequired) {
      fail("la obra " + number + " no concilia el deber de atribución con la licencia de transcripción.");
    }
    if (attributionRequired) {
      if (!isPlainObject(row.attribution) ||
          row.attribution.creator !== row.creator ||
          row.attribution.title !== row.title ||
          row.attribution.sourceUrl !== row.sourceUrl ||
          row.attribution.license !== row.license) {
        fail("la obra " + number + " no conserva los campos de atribución.");
      }
    } else if (row.attribution !== null) {
      fail("la obra " + number + " contiene atribución inesperada para una licencia sin atribución.");
    }

    const pageKey = ws.sourceEdition + ":" + ws.pageId + ":" + ws.revisionId;
    if (seenIds.has(row.documentId) || seenPages.has(pageKey)) {
      fail("la obra " + number + " duplica un documentId o una página/revisión.");
    }
    if (seenTextHashes.has(row.baseLanguage + ":" + row.textSha256)) {
      fail("la obra " + number + " duplica texto dentro del mismo idioma base.");
    }
    seenIds.add(row.documentId);
    seenPages.add(pageKey);
    seenTextHashes.add(row.baseLanguage + ":" + row.textSha256);
    byLanguage[row.baseLanguage] += 1;
    byTag[row.languageTag] += 1;
    byLicense[row.license] = (byLicense[row.license] ?? 0) + 1;
    languageSet.add(row.baseLanguage);
  }

  if (report.languageCount !== languageSet.size ||
      report.pagesPrepared !== rows.length ||
      expectedLanguages.some(language => (report.byLanguage[language] ?? 0) !== byLanguage[language]) ||
      expectedTags.some(tag => (report.byTargetTag[tag] ?? 0) !== byTag[tag]) ||
      Object.entries(byLicense).some(([license, count]) => report.licenseCounts[license] !== count) ||
      Object.entries(report.licenseCounts).some(([license, count]) => byLicense[license] !== count) ||
      Object.values(byLanguage).reduce((sum, count) => sum + count, 0) !== rows.length ||
      Object.values(byTag).reduce((sum, count) => sum + count, 0) !== rows.length) {
    fail("los totales del recibo por idioma, variante y licencia no concilian con las obras.");
  }

  return Object.freeze({
    datasetVersion: report.datasetVersion,
    acceptedWorks: rows.length,
    representedBaseLanguages: [...languageSet].sort(),
    representedBaseLanguageCount: languageSet.size,
    representedExactTags: Object.entries(byTag).filter(([, count]) => count > 0).map(([tag]) => tag).sort(),
    licenseCounts: byLicense,
    sourceSha256: null
  });
}

/**
 * Limit the amount of long-form text presented to a small model while
 * preserving provenance and sampling windows from across each reviewed work.
 */
export function createWikisourceNeuralTrainingSegments(rows, {
  maxCodePointsPerSegment = 2048,
  maxSegmentsPerWork = 4,
  sampleLimit = 96
} = {}) {
  if (!Array.isArray(rows) || !Number.isSafeInteger(maxCodePointsPerSegment) ||
      maxCodePointsPerSegment < 256 || maxCodePointsPerSegment > 16384 ||
      !Number.isSafeInteger(maxSegmentsPerWork) || maxSegmentsPerWork < 1 || maxSegmentsPerWork > 8 ||
      !Number.isSafeInteger(sampleLimit) || sampleLimit < 1 || sampleLimit > 256) {
    fail("los límites de segmentación están fuera de rango.");
  }
  const output = [];
  for (const row of rows) {
    const points = Array.from(row.text.normalize("NFC"));
    const segmentCount = Math.min(maxSegmentsPerWork, Math.max(1, Math.ceil(points.length / maxCodePointsPerSegment)));
    const segmentLength = Math.min(maxCodePointsPerSegment, Math.ceil(points.length / segmentCount));
    for (let part = 0; part < segmentCount; part += 1) {
      const start = segmentCount === 1
        ? 0
        : Math.floor(part * (points.length - segmentLength) / (segmentCount - 1));
      const text = points.slice(start, start + segmentLength).join("");
      if (!text.trim()) continue;
      output.push({
        text,
        language: row.baseLanguage,
        variant: row.languageTag,
        split: "train",
        documentId: row.documentId + "#segment-" + String(part + 1).padStart(2, "0"),
        sourceWorkId: row.documentId,
        sourceRecordId: row.sourceRecordId,
        sourceId: "wikimedia-wikisource",
        sampleLimit,
        segmentIndex: part + 1,
        segmentCount,
        sourceCodePointStart: start,
        sourceCodePointEnd: start + Array.from(text).length
      });
    }
  }
  return output;
}
