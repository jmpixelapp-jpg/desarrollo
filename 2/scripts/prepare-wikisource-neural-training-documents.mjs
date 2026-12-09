import { createHash } from "node:crypto";

const SOURCE_ID = "wikimedia-wikisource";
const ALLOWED_LICENSES = new Set(["cc0-1.0", "cc-by-3.0", "cc-by-4.0", "cc-by-sa-3.0", "cc-by-sa-4.0"]);
const ATTRIBUTION_LICENSES = new Set(["cc-by-3.0", "cc-by-4.0", "cc-by-sa-3.0", "cc-by-sa-4.0"]);

function invariant(value, message) {
  if (!value) throw new Error("DATA-30 Wikisource training adapter: " + message);
}
function isHttps(value) {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}
function normalizeTitle(value) {
  return String(value ?? "").replaceAll("_", " ").replace(/\s+/gu, " ").trim();
}
function normalizeLicense(value) {
  return String(value ?? "").trim().toLowerCase().replace(/[\s_]+/gu, "-");
}
function sha256(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function prepareWikisourceNeuralTrainingDocuments({
  rows, report, manifest, targetVariantsByLanguage, preparedFileSha256
}) {
  invariant(Array.isArray(rows) && rows.length > 0, "el JSONL preparado está vacío.");
  invariant(manifest?.schemaVersion === "1.0.0" &&
    manifest.datasetId === SOURCE_ID &&
    typeof manifest.datasetVersion === "string" &&
    manifest.reviewPolicy === "assistant-ai-evidence-review" &&
    manifest.reviewAssurance === "assistant-ai-reviewed-not-human-or-legal-certification" &&
    Array.isArray(manifest.pages) && manifest.pages.length > 0,
  "el manifiesto de páginas revisadas no es válido.");
  invariant(report?.status === "prepared-external-candidates-not-independent-rights-certification" &&
    report.datasetId === SOURCE_ID && report.datasetVersion === manifest.datasetVersion &&
    report.pagesPrepared === manifest.pages.length &&
    report.completeBaseLanguageCoverage === true &&
    report.privacy?.sourceTextIncluded === false &&
    report.privacy?.individualDocumentIdsIncluded === false &&
    report.privacy?.individualHashesIncluded === false &&
    report.privacy?.directContactDetailsRetained === false &&
    report.gates?.data30InventoryEffect === "none",
  "el recibo agregado no acredita el mismo conjunto privado, cobertura y límites de privacidad.");

  const expectedLanguages = Object.keys(targetVariantsByLanguage ?? {}).sort();
  invariant(expectedLanguages.length > 0 && report.languageCount === expectedLanguages.length &&
    report.targetBaseLanguageCount === expectedLanguages.length,
  "la cobertura base del recibo no coincide con el catálogo 30/97.");
  const expectedByLanguage = Object.fromEntries(expectedLanguages.map(language => [language, 0]));
  const expectedByLicense = {};
  const expectedPages = new Map();
  for (const page of manifest.pages) {
    invariant(page.baseLanguage === page.languageTag && page.sourceEdition === page.baseLanguage &&
      targetVariantsByLanguage[page.baseLanguage]?.includes(page.languageTag),
    "cada página debe estar fijada a un tag base del catálogo objetivo.");
    invariant(page.workLicense === "public-domain" && isHttps(page.workLicenseEvidenceUrl),
      "la obra debe tener evidencia HTTPS de dominio público.");
    const license = normalizeLicense(page.expectedTranscriptionLicenseId);
    invariant(ALLOWED_LICENSES.has(license), "la licencia de transcripción está fuera de la lista permitida.");
    invariant(page.rightsReview?.status === "approved" &&
      page.rightsReview.reviewMethod === "assistant-ai-evidence-review" &&
      page.rightsReview.jurisdiction === "Brazil" &&
      page.rightsReview.reviewerReference === "assistant-ai" &&
      page.rightsReview.confidence === "high" &&
      typeof page.rightsReview.reviewBasis === "string" && page.rightsReview.reviewBasis.length >= 80 &&
      isHttps(page.rightsReview.evidenceUrl) &&
      typeof page.rightsReview.evidenceReference === "string" && page.rightsReview.evidenceReference.length >= 80,
    "falta revisión asistida por IA y evidencia por obra; no se acepta una certificación humana implícita.");
    const key = page.sourceEdition + ":" + page.expectedPageId + ":" + page.expectedRevisionId;
    invariant(!expectedPages.has(key), "el manifiesto contiene una página/revisión duplicada.");
    expectedPages.set(key, page);
    expectedByLanguage[page.baseLanguage] += 1;
    expectedByLicense[license] = (expectedByLicense[license] ?? 0) + 1;
  }
  invariant(expectedLanguages.every(language => expectedByLanguage[language] > 0),
    "el manifiesto no cubre los 30 idiomas base.");
  for (const language of expectedLanguages) {
    invariant(report.byLanguage?.[language] === expectedByLanguage[language],
      "el recibo agregado no coincide con el manifiesto para " + language + ".");
  }
  invariant(JSON.stringify(Object.fromEntries(Object.entries(report.licenseCounts ?? {}).sort())) ===
    JSON.stringify(Object.fromEntries(Object.entries(expectedByLicense).sort())),
  "los conteos de licencias del recibo no coinciden con el manifiesto.");

  const seen = new Set();
  const documents = [];
  const attributions = [];
  const byLanguage = Object.fromEntries(expectedLanguages.map(language => [language, 0]));
  const byLicense = {};
  for (const row of rows) {
    invariant(row?.datasetId === SOURCE_ID && row.datasetVersion === manifest.datasetVersion &&
      row.languageTagWasExplicit === true &&
      targetVariantsByLanguage[row.baseLanguage]?.includes(row.languageTag) &&
      row.baseLanguage === row.languageTag,
    "registro fuera del dataset/version/tag base aprobado.");
    const source = row.wikisource;
    invariant(source && source.sourceEdition === row.baseLanguage &&
      Number.isSafeInteger(source.pageId) && source.pageId > 0 &&
      Number.isSafeInteger(source.revisionId) && source.revisionId > 0 &&
      source.contentModel === "wikitext",
    "faltan los pins de página/revisión o el modelo wikitext.");
    const key = source.sourceEdition + ":" + source.pageId + ":" + source.revisionId;
    const page = expectedPages.get(key);
    invariant(page && !seen.has(key), "la fila no corresponde a una revisión fijada o está duplicada.");
    seen.add(key);
    invariant(normalizeTitle(source.canonicalTitle) === normalizeTitle(page.pageTitle) &&
      normalizeLicense(row.license) === normalizeLicense(page.expectedTranscriptionLicenseId) &&
      normalizeLicense(source.transcriptionLicense) === normalizeLicense(page.expectedTranscriptionLicenseId),
    "título canónico o licencia de transcripción no coincide con el pin revisado.");
    invariant(source.workLicense === page.workLicense &&
      source.workLicenseEvidenceUrl === page.workLicenseEvidenceUrl &&
      isHttps(source.transcriptionLicenseEvidenceUrl) &&
      source.reviewedSourcePin?.status === "exact-match" &&
      source.reviewedSourcePin.expectedPageId === page.expectedPageId &&
      source.reviewedSourcePin.expectedRevisionId === page.expectedRevisionId &&
      normalizeLicense(source.reviewedSourcePin.expectedTranscriptionLicenseId) === normalizeLicense(page.expectedTranscriptionLicenseId),
    "la evidencia de derechos o el pin de revisión no coincide.");
    const rights = source.rightsReview;
    invariant(rights?.status === "approved" &&
      rights.reviewMethod === "assistant-ai-evidence-review" &&
      rights.jurisdiction === "Brazil" &&
      rights.reviewerReference === "assistant-ai" &&
      rights.confidence === "high" &&
      isHttps(rights.evidenceUrl) &&
      typeof rights.evidenceReference === "string" && rights.evidenceReference.length >= 80,
    "la fila no conserva su revisión asistida por IA; no se presupone revisión humana o certificación legal.");
    invariant(typeof row.text === "string" && Array.from(row.text).length >= 120 &&
      /^[a-f0-9]{64}$/u.test(row.textSha256 ?? "") && sha256(row.text) === row.textSha256,
    "el texto está vacío, es demasiado corto o su hash no coincide.");
    invariant(typeof row.sourceUrl === "string" && isHttps(row.sourceUrl) &&
      new URL(row.sourceUrl).hostname === page.sourceEdition + ".wikisource.org",
    "la URL de origen no corresponde a la edición Wikisource fijada.");
    const attributionRequired = ATTRIBUTION_LICENSES.has(normalizeLicense(row.license));
    invariant(row.attributionRequired === attributionRequired,
      "la obligación de atribución no coincide con la licencia.");
    if (attributionRequired) {
      invariant(row.attribution &&
        row.attribution.creator === row.creator &&
        row.attribution.title === row.title &&
        row.attribution.sourceUrl === row.sourceUrl &&
        normalizeLicense(row.attribution.license) === normalizeLicense(row.license),
      "falta atribución completa de autor, obra, URL y licencia.");
    }
    invariant(typeof row.sourceRecordId === "string" && row.sourceRecordId ===
      "ws-" + page.sourceEdition + "-" + page.expectedPageId + "-" + page.expectedRevisionId,
    "el ID de origen no coincide con la página y revisión fijadas.");
    invariant(row.documentId === SOURCE_ID + "-" + manifest.datasetVersion + "-" + row.sourceRecordId,
      "documentId no conserva dataset, versión y pin de origen.");

    documents.push({
      text: row.text, language: row.baseLanguage, variant: row.languageTag, split: "train",
      documentId: row.documentId, sourceId: SOURCE_ID, sampleLimit: 96
    });
    byLanguage[row.baseLanguage] += 1;
    const license = normalizeLicense(row.license);
    byLicense[license] = (byLicense[license] ?? 0) + 1;
    attributions.push({
      sourceRecordId: row.sourceRecordId, creator: row.creator, title: row.title,
      sourceUrl: row.sourceUrl, license, attributionRequired,
      sourceEdition: page.sourceEdition, pageId: source.pageId, revisionId: source.revisionId
    });
  }
  invariant(seen.size === expectedPages.size && rows.length === expectedPages.size,
    "faltan páginas revisadas o existen filas adicionales.");
  invariant(JSON.stringify(Object.fromEntries(Object.entries(byLanguage).sort())) ===
    JSON.stringify(Object.fromEntries(Object.entries(expectedByLanguage).sort())),
  "la distribución por idioma de las filas no coincide con el manifiesto.");
  invariant(JSON.stringify(Object.fromEntries(Object.entries(byLicense).sort())) ===
    JSON.stringify(Object.fromEntries(Object.entries(expectedByLicense).sort())),
  "la distribución por licencia de las filas no coincide con el manifiesto.");

  return {
    documents,
    metadata: {
      datasetId: SOURCE_ID, datasetVersion: manifest.datasetVersion, trainingOnly: true,
      pages: documents.length, languageCount: expectedLanguages.length,
      documentsByLanguage: byLanguage, licenseCounts: byLicense,
      attributionRequiredDocuments: attributions.filter(item => item.attributionRequired).length,
      attributions, preparedFileSha256: preparedFileSha256 ?? null,
      sourceTextPublished: false, rightsAssurance: manifest.reviewAssurance,
      regionalVariantCoverage: "base-language-only; no 97-variant claim"
    }
  };
}
