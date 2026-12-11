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
