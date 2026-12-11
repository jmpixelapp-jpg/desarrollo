import { createHash } from "node:crypto";

function invariant(condition, message) {
  if (!condition) throw new Error("Original supplement intake: " + message);
}

function normalizedTextHash(value) {
  return createHash("sha256").update(value.normalize("NFC"), "utf8").digest("hex");
}

/**
 * Admit one first-party original supplement only after reconciling its immutable
 * inventory, exact tags, partition split and per-record authorship/provenance.
 * Existing text hashes are supplied by the caller and shared across all files.
 */
export function admitOwnedOriginalSupplement(records, {
  datasetId,
  expectedDocuments,
  expectedTagCount,
  partitionCounts,
  targetVariantTagsByLanguage,
  seenDocumentIds = new Set(),
  seenSourceIds = new Set(),
  seenTextHashes = new Set()
} = {}) {
  invariant(Array.isArray(records) && records.length > 0,
    "se requiere un lote no vacío.");
  invariant(typeof datasetId === "string" && datasetId.length > 0 &&
    Number.isSafeInteger(expectedDocuments) && expectedDocuments > 0 &&
    Number.isSafeInteger(expectedTagCount) && expectedTagCount > 0 &&
    targetVariantTagsByLanguage && typeof targetVariantTagsByLanguage === "object" &&
    seenDocumentIds instanceof Set && seenSourceIds instanceof Set &&
    seenTextHashes instanceof Set,
    "el contrato del lote o sus conjuntos de integridad están incompletos.");
  invariant(records.length === expectedDocuments,
    datasetId + ": el número de filas no coincide con el inventario fijado.");

  const partitionActual = { development: 0, validation: 0, test: 0 };
  const tags = new Set();
  const languages = new Set();
  const trainingDocuments = [];
  const calibrationDocuments = [];
  const heldOutDocuments = [];
  let duplicateTextRecordsExcluded = 0;
  const duplicateTextRecordsExcludedByPartition = { development: 0, validation: 0, test: 0 };

  for (let index = 0; index < records.length; index += 1) {
    const item = records[index];
    invariant(item && item.schemaVersion === "1.0.0" &&
      item.datasetId === datasetId &&
      typeof item.documentId === "string" && item.documentId.trim() &&
      typeof item.sourceId === "string" && item.sourceId.trim() &&
      !item.sourceId.includes("|") &&
      typeof item.baseLanguage === "string" &&
      /^[a-z]{2,3}$/u.test(item.baseLanguage) &&
      typeof item.variantTag === "string" &&
      targetVariantTagsByLanguage[item.baseLanguage]?.includes(item.variantTag) === true &&
      typeof item.text === "string" && item.text.trim().length > 0 &&
      ["development", "validation", "test"].includes(item.partition),
      datasetId + ": registro, idioma, variante o partición inválidos en fila " + (index + 1) + ".");
    invariant(item.authorshipClass === "assistant-generated-original-project-writing" &&
      item.creatorReference === "assistant:openai-gpt-6" &&
      item.origin === "project-created" &&
      item.humanAuthored === false &&
      item.thirdPartyContentUsed === false &&
      item.translationSource == null &&
      item.sharedSeedReference == null &&
      item.goldStatus === "not-gold" &&
      item.productIntakeEligible === false,
      datasetId + ": el registro no conserva la procedencia original asistida por IA/no-gold.");

    invariant(!seenDocumentIds.has(item.documentId) && !seenSourceIds.has(item.sourceId),
      datasetId + ": ID de documento o fuente duplicado en el corpus integrado.");
    seenDocumentIds.add(item.documentId);
    seenSourceIds.add(item.sourceId);
    tags.add(item.variantTag);
    languages.add(item.baseLanguage);
    partitionActual[item.partition] += 1;

    const textHash = normalizedTextHash(item.text);
    if (seenTextHashes.has(textHash)) {
      duplicateTextRecordsExcluded += 1;
      duplicateTextRecordsExcludedByPartition[item.partition] += 1;
      continue;
    }
    seenTextHashes.add(textHash);

    const document = {
      text: item.text,
      language: item.baseLanguage,
      variant: item.variantTag,
      split: item.partition === "development" ? "train"
        : item.partition === "validation" ? "calibration" : "test",
      documentId: item.documentId,
      sourceId: datasetId,
      sourceRecordId: item.sourceId
    };
    if (item.partition === "development") trainingDocuments.push(document);
    else if (item.partition === "validation") calibrationDocuments.push(document);
    else heldOutDocuments.push(document);
  }

  invariant(tags.size === expectedTagCount,
    datasetId + ": las etiquetas exactas no concilian con el inventario.");
  for (const partition of ["development", "validation", "test"]) {
    const expected = partitionCounts?.[partition] ?? 0;
    invariant(Number.isSafeInteger(expected) && expected >= 0 &&
      partitionActual[partition] === expected,
      datasetId + ": el reparto development/validation/test no coincide con el snapshot.");
  }

  return {
    trainingDocuments,
    calibrationDocuments,
    heldOutDocuments,
    inventory: {
      datasetId,
      documents: records.length,
      baseLanguages: languages.size,
      exactVariantTags: tags.size,
      partitionDocuments: partitionActual,
      trainingDocuments: trainingDocuments.length,
      calibrationDocuments: calibrationDocuments.length,
      heldOutDocuments: heldOutDocuments.length,
      duplicateTextRecordsExcluded,
      duplicateTextRecordsExcludedByPartition
    }
  };
}
