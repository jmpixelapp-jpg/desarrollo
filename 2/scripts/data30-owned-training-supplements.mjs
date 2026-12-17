import { createHash } from "node:crypto";
import { lstat, readFile } from "node:fs/promises";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { admitOwnedOriginalSupplement } from "./owned-original-supplement-intake.mjs";

export const DATA30_OWNED_SUPPLEMENT_EXPECTED_DOCUMENTS = 1136;

const SUPPLEMENT_SOURCES = Object.freeze([
  { path: "2/data/original-written-argumentative-essay-supplement-30/written-argumentative-essay-supplement-30-data97.jsonl", datasetId: "AREA2-DATA97-ORIGINAL-ARGUMENTATIVE-ESSAY-SUPPLEMENT", documents: 97, tags: 97, partitions: { development: 97 } },
  { path: "2/data/original-written-base-supplement-30/written-base-supplement-30-data100.jsonl", datasetId: "AREA2-DATA100-ORIGINAL-WRITTEN-BASE-SUPPLEMENT", documents: 30, tags: 30, partitions: { development: 30 } },
  { path: "2/data/original-written-cjk-regional-supplement-30/written-cjk-regional-supplement-data102.jsonl", datasetId: "AREA2-DATA102-ORIGINAL-CJK-REGIONAL-VARIANT-SUPPLEMENT", documents: 10, tags: 10, partitions: { development: 8, validation: 2 } },
  { path: "2/data/original-written-cjk-residual-supplement-30/written-cjk-residual-supplement-data101.jsonl", datasetId: "AREA2-DATA101-ORIGINAL-CJK-RESIDUAL-SUPPLEMENT", documents: 9, tags: 3, partitions: { development: 7, validation: 2 } },
  { path: "2/data/original-written-community-archive-notes-30/community-archive-notes-data115.jsonl", datasetId: "AREA2-DATA115-ORIGINAL-COMMUNITY-ARCHIVE-NOTES-30", documents: 27, tags: 27, partitions: { development: 27 } },
  { path: "2/data/original-written-community-archive-restoration-notes-30/community-archive-restoration-notes-data136.jsonl", datasetId: "AREA2-DATA136-ORIGINAL-COMMUNITY-ARCHIVE-RESTORATION-NOTES-30", documents: 30, tags: 30, partitions: { development: 30 } },
  { path: "2/data/original-written-community-service-stories-30/community-service-stories-data110.jsonl", datasetId: "AREA2-DATA110-ORIGINAL-COMMUNITY-SERVICE-STORIES-30", documents: 30, tags: 30, partitions: { development: 30 } },
  { path: "2/data/original-written-dialogue-supplement-30/written-dialogue-supplement-30-data93.jsonl", datasetId: "AREA2-DATA93-ORIGINAL-DIALOGUE-SUPPLEMENT", documents: 97, tags: 97, partitions: { development: 97 } },
  { path: "2/data/original-written-field-investigation-supplement-30/written-field-investigation-supplement-data103.jsonl", datasetId: "AREA2-DATA103-ORIGINAL-FIELD-INVESTIGATION-SUPPLEMENT-30", documents: 30, tags: 30, partitions: { development: 30 } },
  { path: "2/data/original-written-interview-supplement-30/written-interview-supplement-30-data98.jsonl", datasetId: "AREA2-DATA98-ORIGINAL-INTERVIEW-SUPPLEMENT", documents: 97, tags: 97, partitions: { development: 97 } },
  { path: "2/data/original-written-letter-supplement-30/written-letter-supplement-30-data96.jsonl", datasetId: "AREA2-DATA96-ORIGINAL-LETTER-SUPPLEMENT", documents: 97, tags: 97, partitions: { development: 97 } },
  { path: "2/data/original-written-memoir-supplement-30/written-memoir-supplement-30-data99.jsonl", datasetId: "AREA2-DATA99-ORIGINAL-OBSERVATIONAL-MEMOIR-SUPPLEMENT", documents: 97, tags: 97, partitions: { development: 97 } },
  { path: "2/data/original-written-microstory-supplement-30/written-microstory-supplement-30-data95.jsonl", datasetId: "AREA2-DATA95-ORIGINAL-MICROSTORY-SUPPLEMENT", documents: 97, tags: 97, partitions: { development: 97 } },
  { path: "2/data/original-written-oral-history-supplement-30/written-oral-history-supplement-data105.jsonl", datasetId: "AREA2-DATA105-ORIGINAL-ORAL-HISTORY-SUPPLEMENT-30-97", documents: 97, tags: 97, partitions: { development: 97 } },
  { path: "2/data/original-written-procedure-supplement-30/written-procedure-supplement-30-data94.jsonl", datasetId: "AREA2-DATA94-ORIGINAL-PROCEDURE-SUPPLEMENT", documents: 97, tags: 97, partitions: { development: 97 } },
  { path: "2/data/original-written-regional-field-supplement-30/written-regional-field-supplement-data104.jsonl", datasetId: "AREA2-DATA104-ORIGINAL-REGIONAL-FIELD-WRITINGS-67", documents: 67, tags: 67, partitions: { development: 67 } },
  { path: "2/data/original-written-supplement-30/written-diary-supplement-30-data92.jsonl", datasetId: "AREA2-DATA92-ORIGINAL-DIARY-SUPPLEMENT", documents: 97, tags: 97, partitions: { development: 30, test: 67 } },
  { path: "2/data/original-written-water-infrastructure-fieldnotes-30/water-infrastructure-fieldnotes-data107.jsonl", datasetId: "AREA2-DATA107-ORIGINAL-WATER-INFRASTRUCTURE-FIELDNOTES-30", documents: 30, tags: 30, partitions: { development: 30 } }
]);

function invariant(condition, message) {
  if (!condition) throw new Error("DATA-30 owned supplement intake: " + message);
}

function sha256(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function within(root, candidate) {
  const value = relative(root, candidate);
  return value === "" || (value !== ".." && !value.startsWith(".." + sep) && !isAbsolute(value));
}

function parseJsonl(text, label) {
  invariant(typeof text === "string" && text.length > 0, label + " está vacío.");
  const lines = text.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  invariant(lines.length > 0 && lines.every(line => line.trim().length > 0),
    label + " contiene líneas vacías o no contiene registros.");
  return lines.map((line, index) => {
    try {
      return JSON.parse(line);
    } catch {
      throw new SyntaxError(label + " contiene JSON inválido en la línea " + (index + 1) + ".");
    }
  });
}

/**
 * Admit only the fixed, project-owned original-writing supplements.
 * Development rows may enrich the optimizer; validation/test rows never do.
 * Existing IDs, source IDs and NFC text hashes are shared with the base corpus
 * and across every supplement, so overlap is excluded before optimizer intake.
 */
export async function loadData30OwnedTrainingSupplements({
  root,
  targetCatalog,
  targetVariantTagsByLanguage: suppliedVariantTagsByLanguage,
  existingDocuments = [],
  readFileImpl = readFile
} = {}) {
  invariant(typeof root === "string" && root.length > 0, "la raíz del repositorio es obligatoria.");
  const targetVariantTagsByLanguage = targetCatalog
    ? Object.fromEntries([...targetCatalog.packages].map(([language, item]) =>
      [language, item.targetVariantTags]))
    : suppliedVariantTagsByLanguage;
  invariant(targetVariantTagsByLanguage && typeof targetVariantTagsByLanguage === "object" &&
    !Array.isArray(targetVariantTagsByLanguage) &&
    Object.keys(targetVariantTagsByLanguage).length === 30 &&
    Object.values(targetVariantTagsByLanguage).reduce((sum, tags) =>
      sum + (Array.isArray(tags) ? tags.length : 0), 0) === 97 &&
    new Set(Object.values(targetVariantTagsByLanguage).flat()).size === 97,
  "se requiere el catálogo canónico de 30 idiomas y 97 variantes.");
  invariant(!targetCatalog || (Array.isArray(targetCatalog.targets) &&
    targetCatalog.targets.length === 97 && targetCatalog.packages instanceof Map &&
    targetCatalog.packages.size === 30),
  "el catálogo de objetivos no concilia con las 30 lenguas y 97 variantes.");
  invariant(Array.isArray(existingDocuments), "existingDocuments debe ser una lista.");
  invariant(typeof readFileImpl === "function", "readFileImpl debe ser una función.");

  const repositoryRoot = resolve(root);
  const seenDocumentIds = new Set();
  const seenSourceIds = new Set();
  const seenTextHashes = new Set();

  for (const document of existingDocuments) {
    invariant(document && typeof document === "object" &&
      typeof document.documentId === "string" && document.documentId.length > 0 &&
      typeof document.text === "string" && document.text.trim().length > 0,
    "el corpus existente contiene un documento sin identidad o texto.");
    invariant(!seenDocumentIds.has(document.documentId),
      "el corpus existente contiene IDs de documento duplicados.");
    seenDocumentIds.add(document.documentId);
    if (typeof document.sourceId === "string" && document.sourceId.length > 0) {
      invariant(!seenSourceIds.has(document.sourceId), "el corpus existente contiene IDs de fuente duplicados.");
      seenSourceIds.add(document.sourceId);
    }
    seenTextHashes.add(sha256(document.text.normalize("NFC")));
  }

  const trainingDocuments = [];
  const calibrationDocuments = [];
  const heldOutDocuments = [];
  const inventory = [];
  let preparedDocuments = 0;
  let duplicateCalibrationDocumentsExcluded = 0;
  let duplicateHeldOutDocumentsExcluded = 0;
  let duplicateTextRecordsExcluded = 0;

  for (const source of SUPPLEMENT_SOURCES) {
    const path = resolve(repositoryRoot, source.path);
    invariant(within(repositoryRoot, path), source.datasetId + " sale de la raíz autorizada.");
    const info = await lstat(path);
    invariant(info.isFile() && !info.isSymbolicLink() && info.size > 0,
      source.datasetId + " debe ser un archivo regular no vacío.");
    const bytes = await readFileImpl(path);
    const sourceFileSha256 = createHash("sha256").update(bytes).digest("hex");
    const sourceFileBytes = bytes.byteLength;
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    invariant(!text.startsWith("\uFEFF"), source.datasetId + " no admite BOM UTF-8.");
    const records = parseJsonl(text, source.datasetId);
    const admitted = admitOwnedOriginalSupplement(records, {
      datasetId: source.datasetId,
      expectedDocuments: source.documents,
      expectedTagCount: source.tags,
      partitionCounts: source.partitions,
      targetVariantTagsByLanguage,
      seenDocumentIds,
      seenSourceIds,
      seenTextHashes
    });
    invariant(admitted.inventory.documents === source.documents,
      source.datasetId + " no concilia con el inventario esperado.");

    const withSourceReceipt = row => ({
      ...row,
      text: row.text.normalize("NFC"),
      sourceVersion: "1.0.0",
      sourceLicense: "project-original-no-third-party"
    });
    trainingDocuments.push(...admitted.trainingDocuments.map(withSourceReceipt));
    calibrationDocuments.push(...admitted.calibrationDocuments.map(withSourceReceipt));
    heldOutDocuments.push(...admitted.heldOutDocuments.map(withSourceReceipt));
    preparedDocuments += admitted.inventory.documents;
    duplicateCalibrationDocumentsExcluded += admitted.inventory.duplicateTextRecordsExcludedByPartition.validation;
    duplicateHeldOutDocumentsExcluded += admitted.inventory.duplicateTextRecordsExcludedByPartition.test;
    duplicateTextRecordsExcluded += admitted.inventory.duplicateTextRecordsExcluded;
    inventory.push({
      ...admitted.inventory,
      path: source.path,
      sourceFileBytes,
      sourceFileSha256,
      expectedDocuments: source.documents,
      expectedVariantTags: source.tags
    });
  }

  invariant(preparedDocuments === DATA30_OWNED_SUPPLEMENT_EXPECTED_DOCUMENTS,
    "el total de suplementos no coincide con el inventario fijado de 1.136 documentos.");
  invariant(trainingDocuments.length > 0, "ningún suplemento original aportó filas development para entrenar.");
  invariant(trainingDocuments.every(row => row.split === "train" &&
    typeof row.documentId === "string" && typeof row.sourceRecordId === "string" &&
    typeof row.sourceId === "string" && row.sourceId.startsWith("AREA2-DATA")),
  "el feed suplementario contiene filas no originales o fuera de train.");

  invariant(trainingDocuments.length + calibrationDocuments.length +
    heldOutDocuments.length + duplicateTextRecordsExcluded === preparedDocuments,
  "las particiones admitidas y los duplicados excluidos no concilian con los bytes preparados.");
  invariant(calibrationDocuments.length + duplicateCalibrationDocumentsExcluded ===
    inventory.reduce((sum, row) => sum + row.partitionDocuments.validation, 0) &&
    heldOutDocuments.length + duplicateHeldOutDocumentsExcluded ===
    inventory.reduce((sum, row) => sum + row.partitionDocuments.test, 0),
  "las particiones de calibración/test admitidas no concilian con el inventario.");

  return Object.freeze({
    schemaVersion: "data30-owned-training-supplements/1.0.0",
    sourceCount: inventory.length,
    preparedDocuments,
    trainingDocuments: Object.freeze(trainingDocuments),
    trainingDocumentCount: trainingDocuments.length,
    calibrationDocuments: Object.freeze(calibrationDocuments),
    calibrationDocumentCount: calibrationDocuments.length,
    heldOutDocuments: Object.freeze(heldOutDocuments),
    heldOutDocumentCount: heldOutDocuments.length,
    duplicateCalibrationDocumentsExcluded,
    duplicateHeldOutDocumentsExcluded,
    duplicateTextRecordsExcluded,
    inventory: Object.freeze(inventory.map(row => Object.freeze(row)))
  });
}

export function listData30OwnedTrainingSupplementSources() {
  return SUPPLEMENT_SOURCES.map(source => ({ ...source, partitions: { ...source.partitions } }));
}
