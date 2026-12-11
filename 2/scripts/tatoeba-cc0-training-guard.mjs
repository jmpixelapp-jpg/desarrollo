import { createHash } from "node:crypto";
import { parseTatoebaCc0Tsv, mapExternalLanguage } from "./prepare-external-training-corpus.mjs";
import { assertArea2ExternalDatasetAllowed } from "./external-training-source-policy.mjs";

export const TATOEBA_CC0_EXPORT_URL = "https://downloads.tatoeba.org/exports/sentences_CC0.csv";
export const TATOEBA_MAX_RECEIPT_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");
const fail = message => { throw new TypeError("DATA-30 Tatoeba training guard: " + message); };
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);

function hasLikelyDirectPersonalData(text) {
  return /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/u.test(text) ||
    /(?:\+\d{1,3}[\s().-]*)?(?:\d[\s().-]*){9,}/u.test(text);
}

/**
 * Revalidate a newly retrieved official CC0 export at the neural-training
 * boundary. The raw export bytes, aggregate receipt and prepared rows must
 * reconcile; base-language labels are never promoted to regional variants.
 */
export function validateTatoebaCc0TrainingReceipt({
  receipt,
  rawBytes,
  rows,
  targetVariantTagsByLanguage,
  catalog,
  now = Date.now(),
  maxReceiptAgeMs = TATOEBA_MAX_RECEIPT_AGE_MS
}) {
  if (!isRecord(receipt) || receipt.datasetId !== "tatoeba-cc0") {
    fail("missing or unexpected dataset identity.");
  }
  const policy = assertArea2ExternalDatasetAllowed("tatoeba-cc0", "text-import", {
    datasetVersion: receipt.datasetVersion
  });
  if (policy.license !== "CC0-1.0" || receipt.licenses?.["cc0-1.0"] === undefined) {
    fail("the admitted source is not the official CC0-only export.");
  }
  if (receipt.datasetUrl !== TATOEBA_CC0_EXPORT_URL ||
      receipt.downloadUrl !== TATOEBA_CC0_EXPORT_URL ||
      receipt.finalDownloadHost !== "downloads.tatoeba.org") {
    fail("the source URL or final download host is not the official Tatoeba export.");
  }
  if (!receipt.retrievedAt || !Number.isFinite(Date.parse(receipt.retrievedAt)) ||
      !Number.isFinite(now) || !Number.isFinite(maxReceiptAgeMs) || maxReceiptAgeMs <= 0) {
    fail("a valid retrieval timestamp is required.");
  }
  const retrievedAt = Date.parse(receipt.retrievedAt);
  const age = now - retrievedAt;
  if (age < 0 || age > maxReceiptAgeMs) {
    fail("the source receipt is future-dated or older than the permitted freshness window.");
  }
  if (!(rawBytes instanceof Uint8Array) || rawBytes.byteLength <= 0 ||
      receipt.sourceBytes !== rawBytes.byteLength ||
      !/^[a-f0-9]{64}$/u.test(receipt.sourceSha256 ?? "") ||
      createHash("sha256").update(rawBytes).digest("hex") !== receipt.sourceSha256) {
    fail("the private raw export byte count or SHA-256 does not match its receipt.");
  }
  if (receipt.sourceTextIncludedInReport !== false ||
      receipt.audioIncluded !== false ||
      receipt.speakerIdentifiersIncluded !== false ||
      receipt.demographicMetadataIncluded !== false) {
    fail("the receipt does not confirm text-only, privacy-minimized intake.");
  }
  if (!isRecord(catalog) || !Array.isArray(catalog.targets) || !(catalog.packages instanceof Map)) {
    fail("the canonical source-language catalog is required.");
  }
  let sourceRows;
  try {
    const rawText = new TextDecoder("utf-8", { fatal: true }).decode(rawBytes);
    sourceRows = parseTatoebaCc0Tsv(rawText, { datasetVersion: receipt.datasetVersion });
  } catch {
    fail("the private raw export is not a valid Tatoeba CC0 TSV snapshot.");
  }
  const sourceRowsById = new Map(sourceRows.map(row => [row.sourceRecordId, row]));
  if (sourceRowsById.size !== sourceRows.length) {
    fail("the raw export has duplicate sentence IDs.");
  }
  if (!Array.isArray(rows) || rows.length === 0 ||
      rows.length !== receipt.acceptedDocuments ||
      receipt.licenses?.["cc0-1.0"] !== rows.length ||
      Object.keys(receipt.licenses ?? {}).length !== 1) {
    fail("prepared document totals and CC0 license counts do not reconcile.");
  }
  if (!isRecord(targetVariantTagsByLanguage)) {
    fail("the canonical DATA-30 language/variant catalog is required.");
  }

  const ids = new Set();
  const languageTextKeys = new Set();
  const languages = new Set();
  for (const [index, row] of rows.entries()) {
    const line = index + 1;
    if (!isRecord(row) ||
        row.datasetId !== "tatoeba-cc0" ||
        row.datasetVersion !== receipt.datasetVersion ||
        row.license !== "cc0-1.0" ||
        row.textType !== "sentence" ||
        row.languageTagWasExplicit !== false ||
        typeof row.baseLanguage !== "string" ||
        row.languageTag !== row.baseLanguage ||
        !targetVariantTagsByLanguage[row.baseLanguage]?.includes(row.languageTag) ||
        typeof row.text !== "string" || !row.text.trim() ||
        row.audioIncluded !== false || row.speakerMetadataIncluded !== false ||
        hasLikelyDirectPersonalData(row.text) ||
        row.textSha256 !== sha256(row.text)) {
      fail("prepared row " + line + " violates CC0, text-only, language, privacy or text-integrity requirements.");
    }
    if (!/^\d+$/u.test(row.sourceRecordId ?? "") ||
        row.documentId !== "tatoeba-cc0-" + receipt.datasetVersion + "-" + row.sourceRecordId ||
        row.sourceUrl !== "https://tatoeba.org/en/sentences/show/" + row.sourceRecordId) {
      fail("prepared row " + line + " has invalid Tatoeba source identity or URL.");
    }
    const original = sourceRowsById.get(row.sourceRecordId);
    const mappedLanguage = original ? mapExternalLanguage(original.language, catalog) : null;
    if (!original || original.text !== row.text ||
        original.language !== row.sourceLanguageCode ||
        original.sourceUrl !== row.sourceUrl ||
        original.sourceDateModified !== row.sourceDateModified ||
        !mappedLanguage || mappedLanguage.exactTag !== false ||
        mappedLanguage.baseLanguage !== row.baseLanguage ||
        mappedLanguage.languageTag !== row.languageTag) {
      fail("prepared row " + line + " does not reproduce its exact source sentence and base-language mapping.");
    }
    if (ids.has(row.documentId)) fail("duplicate prepared document ID at row " + line + ".");
    ids.add(row.documentId);
    const textKey = row.baseLanguage + ":" + sha256(row.text.normalize("NFC"));
    if (languageTextKeys.has(textKey)) fail("duplicate language/text content at row " + line + ".");
    languageTextKeys.add(textKey);
    languages.add(row.baseLanguage);
  }
  if (receipt.languageCount !== languages.size) {
    fail("language totals do not reconcile with the prepared rows.");
  }
  return Object.freeze({
    datasetId: "tatoeba-cc0",
    datasetVersion: receipt.datasetVersion,
    license: "CC0-1.0",
    acceptedDocuments: rows.length,
    languageCount: languages.size,
    sourceSha256: receipt.sourceSha256,
    retrievedAt: receipt.retrievedAt,
    trainingOnly: true,
    regionalVariantInference: false
  });
}
