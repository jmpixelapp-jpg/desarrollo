import { createHash } from "node:crypto";

/**
 * Strict receipt validation for fresh Tatoeba CC0 sentence exports.
 * The date label identifies the downloaded snapshot; acquiredAt proves the
 * private import was performed recently rather than reusing an old artifact.
 */
export const TATOEBA_MINIMUM_ADMITTED_VERSION = "2026-12-08";
export const DEFAULT_TATOEBA_RECEIPT_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;
export const TATOEBA_CC0_EXPORT_URL = "https://downloads.tatoeba.org/exports/sentences_CC0.csv";

function fail(message) {
  throw new Error("Tatoeba CC0 training receipt: " + message);
}

export function validateTatoebaTrainingReceipt(receipt, {
  now = Date.now(),
  maxAgeMs = DEFAULT_TATOEBA_RECEIPT_MAX_AGE_MS,
  minimumVersion = TATOEBA_MINIMUM_ADMITTED_VERSION
} = {}) {
  if (!receipt || typeof receipt !== "object" || Array.isArray(receipt)) {
    fail("el recibo debe ser un objeto.");
  }
  if (receipt.datasetId !== "tatoeba-cc0" ||
      typeof receipt.datasetVersion !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/u.test(receipt.datasetVersion)) {
    fail("falta el identificador o la versión diaria exacta del snapshot.");
  }
  const versionDate = Date.parse(receipt.datasetVersion + "T00:00:00.000Z");
  if (!Number.isFinite(versionDate) ||
      new Date(versionDate).toISOString().slice(0, 10) !== receipt.datasetVersion ||
      receipt.datasetVersion < minimumVersion) {
    fail("la versión no es una fecha válida admitida desde " + minimumVersion + ".");
  }
  const acquiredAt = typeof receipt.acquiredAt === "string" ? Date.parse(receipt.acquiredAt) : NaN;
  if (!Number.isFinite(acquiredAt) || new Date(acquiredAt).toISOString() !== receipt.acquiredAt) {
    fail("falta una fecha de adquisición ISO-8601 válida.");
  }
  if (!Number.isFinite(now) || !Number.isSafeInteger(maxAgeMs) || maxAgeMs <= 0 ||
      acquiredAt > now + 5 * 60 * 1000 || now - acquiredAt > maxAgeMs) {
    fail("el recibo está fuera de su ventana de frescura o contiene una fecha futura.");
  }
  if (versionDate > acquiredAt + 24 * 60 * 60 * 1000) {
    fail("la etiqueta del snapshot es posterior a la adquisición.");
  }
  const accepted = receipt.acceptedDocuments;
  const cc0Count = receipt.licenses?.["cc0-1.0"];
  if (!Number.isSafeInteger(accepted) || accepted <= 0 ||
      !Number.isSafeInteger(cc0Count) || cc0Count !== accepted) {
    fail("los documentos admitidos no coinciden con el conteo de licencia CC0.");
  }
  if (typeof receipt.sourceSha256 !== "string" || !/^[a-f0-9]{64}$/u.test(receipt.sourceSha256) ||
      !Number.isSafeInteger(receipt.sourceBytes) || receipt.sourceBytes <= 0) {
    fail("faltan el tamaño o SHA-256 del export oficial.");
  }
  if (receipt.downloadUrl !== TATOEBA_CC0_EXPORT_URL ||
      receipt.finalDownloadHost !== "downloads.tatoeba.org") {
    fail("el origen no coincide con el export oficial exclusivamente CC0.");
  }
  if (receipt.trainingOnly !== true || receipt.sourceTextIncludedInReport !== false ||
      receipt.audioIncluded !== false || receipt.speakerIdentifiersIncluded !== false ||
      receipt.demographicMetadataIncluded !== false) {
    fail("el recibo no confirma la separación de entrenamiento y las exclusiones de privacidad.");
  }
  return Object.freeze({
    datasetId: receipt.datasetId,
    datasetVersion: receipt.datasetVersion,
    acquiredAt: new Date(acquiredAt).toISOString(),
    acceptedDocuments: accepted,
    sourceSha256: receipt.sourceSha256,
    sourceBytes: receipt.sourceBytes,
    license: "CC0-1.0"
  });
}

/**
 * Validate each private prepared sentence against its exact Tatoeba source ID.
 * This check runs at the model boundary, after the receipt has been verified.
 */
export function validateTatoebaPreparedRecords(rows, receipt, targetTagsByLanguage) {
  if (!Array.isArray(rows) || rows.length === 0 ||
      !receipt || receipt.datasetId !== "tatoeba-cc0" ||
      !Number.isSafeInteger(receipt.acceptedDocuments) ||
      rows.length !== receipt.acceptedDocuments ||
      !targetTagsByLanguage || typeof targetTagsByLanguage !== "object") {
    fail("las filas preparadas no coinciden con el recibo o catálogo objetivo.");
  }
  const seenIds = new Set();
  for (let index = 0; index < rows.length; index += 1) {
    const item = rows[index];
    if (!item || item.datasetId !== "tatoeba-cc0" ||
        item.datasetVersion !== receipt.datasetVersion ||
        item.schemaVersion !== "1.0.0" ||
        item.license !== "cc0-1.0" ||
        item.textType !== "sentence" ||
        item.languageTag !== item.baseLanguage ||
        item.languageTagWasExplicit !== false ||
        !Array.isArray(targetTagsByLanguage[item.baseLanguage]) ||
        !targetTagsByLanguage[item.baseLanguage].includes(item.languageTag) ||
        item.audioIncluded !== false ||
        item.speakerMetadataIncluded !== false ||
        typeof item.sourceRecordId !== "string" ||
        !/^\d+$/u.test(item.sourceRecordId) ||
        item.documentId !== "tatoeba-cc0-" + receipt.datasetVersion + "-" + item.sourceRecordId ||
        item.sourceUrl !== "https://tatoeba.org/en/sentences/show/" + item.sourceRecordId ||
        typeof item.text !== "string" || item.text.trim().length === 0 ||
        typeof item.textSha256 !== "string" || !/^[a-f0-9]{64}$/u.test(item.textSha256) ||
        createHash("sha256").update(item.text, "utf8").digest("hex") !== item.textSha256) {
      fail("la fila " + (index + 1) + " no supera la procedencia CC0, el mapeo de idioma o la integridad SHA-256.");
    }
    if (seenIds.has(item.documentId)) {
      fail("hay IDs de frase Tatoeba duplicados.");
    }
    seenIds.add(item.documentId);
  }
  return true;
}
