import { createHash } from "node:crypto";

export const TATOEBA_CC0_EXPORT_URL = "https://downloads.tatoeba.org/exports/sentences_CC0.csv";
export const TATOEBA_CC0_MINIMUM_SNAPSHOT_LABEL = "2026-12-08";

function fail(message) {
  throw new TypeError("DATA-30 Tatoeba CC0: " + message);
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function sha256(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

/**
 * Validate a fresh official Tatoeba CC0 import receipt without pinning a
 * document count or checksum to an obsolete weekly snapshot. The exact
 * snapshot checksum and count remain bound to the prepared rows below.
 */
export function validateTatoebaCc0TrainingReceipt(receipt, expectedDatasetVersion) {
  if (!isPlainObject(receipt)) fail("el recibo debe ser un objeto JSON.");
  const version = receipt.datasetVersion;
  if (!isIsoDate(version) || version < TATOEBA_CC0_MINIMUM_SNAPSHOT_LABEL) {
    fail("se requiere un snapshot etiquetado con fecha ISO desde 2026-12-08.");
  }
  if (expectedDatasetVersion !== undefined && version !== expectedDatasetVersion) {
    fail("la versión del recibo no coincide con el snapshot solicitado.");
  }
  if (receipt.datasetId !== "tatoeba-cc0" ||
      receipt.datasetUrl !== TATOEBA_CC0_EXPORT_URL ||
      receipt.downloadUrl !== TATOEBA_CC0_EXPORT_URL ||
      receipt.finalDownloadHost !== "downloads.tatoeba.org") {
    fail("la procedencia no coincide con el export oficial CC0 de Tatoeba.");
  }
  if (!Number.isSafeInteger(receipt.sourceBytes) || receipt.sourceBytes <= 0 ||
      typeof receipt.sourceSha256 !== "string" || !/^[a-f0-9]{64}$/u.test(receipt.sourceSha256)) {
    fail("faltan tamaño y SHA-256 válidos del export descargado.");
  }
  if (!Number.isSafeInteger(receipt.acceptedDocuments) || receipt.acceptedDocuments <= 0 ||
      !Number.isSafeInteger(receipt.languageCount) || receipt.languageCount <= 0 ||
      receipt.languageCount > 30 ||
      !isPlainObject(receipt.licenses) ||
      Object.keys(receipt.licenses).length !== 1 ||
      receipt.licenses["cc0-1.0"] !== receipt.acceptedDocuments) {
    fail("los totales aceptados y el conteo CC0 no concilian.");
  }
  if (receipt.sourceTextIncludedInReport !== false ||
      receipt.audioIncluded !== false ||
      receipt.speakerIdentifiersIncluded !== false ||
      receipt.demographicMetadataIncluded !== false ||
      receipt.gateEffect !== "none" ||
      receipt.data30InventoryEffect !== "none" ||
      receipt.productCorpusEffect !== "none" ||
      receipt.auxiliaryProfileTrainingSkipped !== true) {
    fail("el recibo no demuestra separación, privacidad y omisión del perfil auxiliar redundante.");
  }
  if (!isPlainObject(receipt.languages) ||
      Object.keys(receipt.languages).length !== receipt.languageCount ||
      Object.values(receipt.languages).some(count => !Number.isSafeInteger(count) || count <= 0) ||
      Object.values(receipt.languages).reduce((sum, count) => sum + count, 0) !== receipt.acceptedDocuments) {
    fail("el desglose por idioma no concilia con los documentos aceptados.");
  }
  return Object.freeze({
    datasetId: receipt.datasetId,
    datasetVersion: version,
    license: "CC0-1.0",
    acceptedDocuments: receipt.acceptedDocuments,
    languageCount: receipt.languageCount,
    sourceBytes: receipt.sourceBytes,
    sourceSha256: receipt.sourceSha256
  });
}

/** Revalidate every private JSONL row against its receipt and exact base tag. */
export function validateTatoebaCc0TrainingRows(rows, receipt, targetLanguages) {
  const validatedReceipt = validateTatoebaCc0TrainingReceipt(receipt);
  if (!Array.isArray(rows) || rows.length !== validatedReceipt.acceptedDocuments) {
    fail("el número de registros preparados no coincide con el recibo.");
  }
  if (!isPlainObject(targetLanguages)) fail("falta el catálogo exacto de idiomas y tags.");
  const seenIds = new Set();
  const seenTexts = new Set();
  const byLanguage = new Map();

  for (const [index, row] of rows.entries()) {
    if (!isPlainObject(row) ||
        row.schemaVersion !== "1.0.0" ||
        row.datasetId !== "tatoeba-cc0" ||
        row.datasetVersion !== validatedReceipt.datasetVersion ||
        row.license !== "cc0-1.0" ||
        row.languageTagWasExplicit !== false ||
        typeof row.baseLanguage !== "string" ||
        row.languageTag !== row.baseLanguage ||
        !Object.hasOwn(targetLanguages, row.baseLanguage) ||
        !targetLanguages[row.baseLanguage].includes(row.languageTag) ||
        row.textType !== "sentence" ||
        row.collection !== "cc0-original-sentence" ||
        row.attributionRequired !== false ||
        row.attribution !== null ||
        row.audioIncluded !== false ||
        row.speakerMetadataIncluded !== false ||
        typeof row.sourceRecordId !== "string" ||
        !/^\d+$/u.test(row.sourceRecordId) ||
        row.documentId !== "tatoeba-cc0-" + validatedReceipt.datasetVersion + "-" + row.sourceRecordId ||
        row.sourceUrl !== "https://tatoeba.org/en/sentences/show/" + row.sourceRecordId ||
        typeof row.text !== "string" ||
        row.text.trim().length < 4 ||
        typeof row.textSha256 !== "string" ||
        sha256(row.text) !== row.textSha256) {
      fail("registro " + (index + 1) + " fuera del esquema CC0 o con procedencia/integridad inválida.");
    }

    if (seenIds.has(row.documentId)) fail("documentId duplicado en el preparado.");
    seenIds.add(row.documentId);
    const textKey = row.baseLanguage + "|" + row.textSha256;
    if (seenTexts.has(textKey)) fail("texto duplicado dentro del mismo idioma base.");
    seenTexts.add(textKey);
    byLanguage.set(row.baseLanguage, (byLanguage.get(row.baseLanguage) ?? 0) + 1);
  }

  const receiptLanguages = Object.keys(receipt.languages).sort();
  const rowLanguages = [...byLanguage.keys()].sort();
  if (receiptLanguages.join("|") !== rowLanguages.join("|")) {
    fail("los idiomas del preparado no coinciden con el recibo.");
  }
  for (const language of rowLanguages) {
    if (receipt.languages[language] !== byLanguage.get(language)) {
      fail("el conteo por idioma no coincide para " + language + ".");
    }
  }
  return Object.freeze({
    acceptedDocuments: rows.length,
    languageCount: byLanguage.size,
    representedBaseLanguages: rowLanguages,
    regionalTagsInferred: 0
  });
}
