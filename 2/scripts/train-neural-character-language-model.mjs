import { readFile, readdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { admitNativeWikisourceTrainingRecords } from "./wikisource-native-training-intake.mjs";
import { createData30NativeSubwordPairedReport } from "./data30-native-subword-paired-report.mjs";
import { resolveData30NativeTrainingConfig } from "./data30-native-training-config.mjs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import {
  validateNarrativeNeuralRightsReviewedExternalPackage,
  TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE
} from "../../3/dist/index.js";
import { rebalanceArea2OriginalWritingSplits } from "../../3/dist/narrative-neural-corpus-supervision.js";
import { preparePrivateNarrativeArtifactDirectory, resolvePrivateNarrativeCorpusFile } from "../../3/scripts/narrative-neural-private-storage.mjs";
import {
  summarizeTrainingSourceCoverage,
  summarizeTrainingSampleSourceCoverage,
  assertRequiredTrainingSources,
  resolveMotTrainingPolicy,
  classifyMotTrainingFailure,
  createMotTrainOnlyAdmissionError
} from "./training-source-coverage.mjs";
import {
  MOT_V111_ASSETS,
  prepareMotV111TrainingCorpus,
  buildMotAssetSha256Index
} from "./audit-mot-v1-11-public-corpus.mjs";
import {
  INDICCORP_V2_COMMIT,
  INDICCORP_V2_SOURCE_ID,
  prepareIndicCorpV2TrainingCorpus
} from "./prepare-indiccorp-v2-training-corpus.mjs";
import { isIndicCorpV2TrainingRequested } from "./indiccorp-v2-training-mode.mjs";
import { createNeuralTrainingCheckpointStore } from "./neural-training-checkpoint-store.mjs";
import { createNeuralTrainingEpochEvent } from "./neural-training-progress.mjs";
import { auditGlobalVoicesCandidate } from "./audit-global-voices-candidate.mjs";
import { createMultilingualTokenizerCheckpoint, restoreMultilingualTokenizerCheckpoint } from "./neural-subword-tokenizer-checkpoint.mjs";
import { hasSameNeuralTrainingSampleDistribution, shouldRunNeuralCapacityCandidate, verifyIntermediateExternalDose } from "./neural-training-candidate-policy.mjs";
import {
  assertArea2ExternalDatasetAllowed,
  assertArea2IndicCorpV2PreparedRecords,
  isTatoebaFreshRetrievalDate
} from "./external-training-source-policy.mjs";
import { admitOwnedOriginalSupplement } from "./owned-original-supplement-intake.mjs";
import { trainMultilingualSubwordTokenizer, encodeMultilingualSubwordText, decodeMultilingualSubwordTokens, selectBalancedTokenizerDocuments, filterWellFormedUnicodeDocuments } from "./multilingual-subword-tokenizer.mjs";
import { summarizeTokenizerLocaleCoverage } from "./tokenizer-locale-coverage.mjs";
import {
  trainNeuralCharacterLanguageModel,
  getNeuralCharacterSourceFamily,
  evaluateNeuralCharacterLanguageModel,
  generateNeuralCharacterText,
  serializeNeuralCharacterLanguageModel,
  summarizeNeuralCharacterVocabularyCoverage
} from "./neural-character-language-model.mjs";
import {
  encodeNeuralSubwordTrainingDocuments,
  trainNeuralSubwordLanguageModel,
  evaluateNeuralSubwordLanguageModel,
  evaluateNeuralSubwordLanguageModelGroups,
  generateNeuralSubwordText,
  serializeNeuralSubwordLanguageModel,
  trainNeuralSubwordTransformer,
  evaluateNeuralSubwordTransformer,
  evaluateNeuralSubwordTransformerGroups,
  generateNeuralSubwordTransformerText,
  serializeNeuralSubwordTransformer
} from "./neural-subword-language-model.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const dataDirectory = join(root, "2/data/original-written-corpus-30");
const artifactDirectory = process.env.COMPRENSION30_PRIVATE_ARTIFACT_DIR;
const externalPackagePath = process.env.COMPRENSION30_EXTERNAL_PACKAGE;

function sha256(value) { return createHash("sha256").update(value, "utf8").digest("hex"); }
function reportTrainingEpoch(phase, checkpoint) {
  console.log(JSON.stringify(createNeuralTrainingEpochEvent(phase, checkpoint)));
}
function summarizeMotValidationFailure(error) {
  if (error?.motFailureMetrics && typeof error.motFailureMetrics === "object" &&
      !Array.isArray(error.motFailureMetrics)) {
    const raw = error.motFailureMetrics;
    const numericKeys = [
      "preparedDocuments", "admittedUniqueDocuments", "duplicateTrainingTextsRejected",
      "duplicateTextsWithinSource", "duplicateTextsAgainstExistingTrain",
      "calibrationOrTestOverlapRejected", "minimumDocumentsPerLanguage"
    ];
    const summary = Object.fromEntries(numericKeys.map(key => [
      key, Number.isSafeInteger(raw[key]) && raw[key] >= 0 ? raw[key] : 0
    ]));
    const sanitizeLanguageCounts = value => value &&
      typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).filter(([language, count]) =>
          /^[a-z]{2,3}$/u.test(language) && Number.isSafeInteger(count) && count >= 0))
      : {};
    summary.preparedDocumentsByLanguage = sanitizeLanguageCounts(raw.preparedDocumentsByLanguage);
    summary.admittedDocumentsByLanguage = sanitizeLanguageCounts(raw.admittedDocumentsByLanguage);
    summary.duplicateTextsWithinSourceByLanguage = sanitizeLanguageCounts(raw.duplicateTextsWithinSourceByLanguage);
    summary.duplicateTextsAgainstExistingTrainByLanguage = sanitizeLanguageCounts(raw.duplicateTextsAgainstExistingTrainByLanguage);
    summary.calibrationOrTestOverlapRejectedByLanguage = sanitizeLanguageCounts(raw.calibrationOrTestOverlapRejectedByLanguage);
    summary.underfilledLanguages = Array.isArray(raw.underfilledLanguages)
      ? raw.underfilledLanguages.filter(language => typeof language === "string" && /^[a-z]{2,3}$/u.test(language))
      : [];
    return summary;
  }
  const prefix = "se detectaron metadatos MOT no admitidos: ";
  if (typeof error?.message !== "string" || !error.message.startsWith(prefix)) return null;
  try {
    const raw = JSON.parse(error.message.slice(prefix.length));
    const numericKeys = [
      "invalidJsonDocuments", "nonArticleJsonDocuments",
      "siteLanguageMismatches", "missingSourceUrls", "invalidSourceUrls"
    ];
    const summary = Object.fromEntries(numericKeys.map(key => [
      key, Number.isSafeInteger(raw[key]) && raw[key] >= 0 ? raw[key] : 0
    ]));
    summary.metadataReasonCounts = raw.metadataReasonCounts &&
      typeof raw.metadataReasonCounts === "object" && !Array.isArray(raw.metadataReasonCounts)
      ? Object.fromEntries(Object.entries(raw.metadataReasonCounts).filter(([key, value]) =>
          /^[a-z-]{1,40}$/u.test(key) && Number.isSafeInteger(value) && value >= 0))
      : {};
    return summary;
  } catch {
    return null;
  }
}
function parseJsonl(source, label) {
  const lines = source.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  if (lines.length === 0 || lines.some(line => !line.trim())) throw new TypeError(label + " está vacío o contiene líneas vacías.");
  return lines.map((line, index) => {
    try { return JSON.parse(line); }
    catch { throw new SyntaxError(label + " tiene JSON inválido en la línea " + (index + 1) + "."); }
  });
}

const shards = (await readdir(dataDirectory)).filter(name =>
  /^written-corpus-30(?:-data\d+)?\.jsonl$/u.test(name)).sort();
if (shards.length !== 15) throw new Error("DATA-77 requiere exactamente 15 shards.");
const ownedDocuments = [];
for (const shard of shards) {
  ownedDocuments.push(...parseJsonl(await readFile(join(dataDirectory, shard), "utf8"), shard));
}
if (ownedDocuments.length !== 1940 || new Set(ownedDocuments.map(item => item.documentId)).size !== 1940) {
  throw new Error("DATA-77 debe contener 1.940 documentos originales únicos.");
}
const splitDocuments = rebalanceArea2OriginalWritingSplits(ownedDocuments);
const ownedTraining = splitDocuments.filter(item => item.partition === "development").map(item => ({
  text: item.text, language: item.baseLanguage, variant: item.variantTag, split: "train",
  documentId: item.documentId, sourceId: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS"
}));
const calibrationDocuments = splitDocuments.filter(item => item.partition === "validation").map(item => ({
  text: item.text, language: item.baseLanguage, variant: item.variantTag, split: "calibration",
  documentId: item.documentId
}));
const heldOut = splitDocuments.filter(item => item.partition === "test").map(item => ({
  text: item.text, language: item.baseLanguage, variant: item.variantTag, split: "test",
  documentId: item.documentId
}));
const expectedLanguages = Object.keys(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE);
const expectedVariants = [...new Set(Object.values(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE).flat())];
const OWNED_ORIGINAL_SUPPLEMENT_SOURCES = [
  {
    "path": "2/data/original-written-argumentative-essay-supplement-30/written-argumentative-essay-supplement-30-data97.jsonl",
    "datasetId": "AREA2-DATA97-ORIGINAL-ARGUMENTATIVE-ESSAY-SUPPLEMENT",
    "expectedDocuments": 97,
    "expectedTagCount": 97,
    "partitionCounts": {
      "development": 97
    }
  },
  {
    "path": "2/data/original-written-base-supplement-30/written-base-supplement-30-data100.jsonl",
    "datasetId": "AREA2-DATA100-ORIGINAL-WRITTEN-BASE-SUPPLEMENT",
    "expectedDocuments": 30,
    "expectedTagCount": 30,
    "partitionCounts": {
      "development": 30
    }
  },
  {
    "path": "2/data/original-written-cjk-regional-supplement-30/written-cjk-regional-supplement-data102.jsonl",
    "datasetId": "AREA2-DATA102-ORIGINAL-CJK-REGIONAL-VARIANT-SUPPLEMENT",
    "expectedDocuments": 10,
    "expectedTagCount": 10,
    "partitionCounts": {
      "development": 8,
      "validation": 2
    }
  },
  {
    "path": "2/data/original-written-cjk-residual-supplement-30/written-cjk-residual-supplement-data101.jsonl",
    "datasetId": "AREA2-DATA101-ORIGINAL-CJK-RESIDUAL-SUPPLEMENT",
    "expectedDocuments": 9,
    "expectedTagCount": 3,
    "partitionCounts": {
      "development": 7,
      "validation": 2
    }
  },
  {
    "path": "2/data/original-written-community-archive-notes-30/community-archive-notes-data115.jsonl",
    "datasetId": "AREA2-DATA115-ORIGINAL-COMMUNITY-ARCHIVE-NOTES-30",
    "expectedDocuments": 27,
    "expectedTagCount": 27,
    "partitionCounts": {
      "development": 27
    }
  },
  {
    "path": "2/data/original-written-community-archive-restoration-notes-30/community-archive-restoration-notes-data136.jsonl",
    "datasetId": "AREA2-DATA136-ORIGINAL-COMMUNITY-ARCHIVE-RESTORATION-NOTES-30",
    "expectedDocuments": 30,
    "expectedTagCount": 30,
    "partitionCounts": {
      "development": 30
    }
  },
  {
    "path": "2/data/original-written-community-service-stories-30/community-service-stories-data110.jsonl",
    "datasetId": "AREA2-DATA110-ORIGINAL-COMMUNITY-SERVICE-STORIES-30",
    "expectedDocuments": 30,
    "expectedTagCount": 30,
    "partitionCounts": {
      "development": 30
    }
  },
  {
    "path": "2/data/original-written-dialogue-supplement-30/written-dialogue-supplement-30-data93.jsonl",
    "datasetId": "AREA2-DATA93-ORIGINAL-DIALOGUE-SUPPLEMENT",
    "expectedDocuments": 97,
    "expectedTagCount": 97,
    "partitionCounts": {
      "development": 97
    }
  },
  {
    "path": "2/data/original-written-field-investigation-supplement-30/written-field-investigation-supplement-data103.jsonl",
    "datasetId": "AREA2-DATA103-ORIGINAL-FIELD-INVESTIGATION-SUPPLEMENT-30",
    "expectedDocuments": 30,
    "expectedTagCount": 30,
    "partitionCounts": {
      "development": 30
    }
  },
  {
    "path": "2/data/original-written-interview-supplement-30/written-interview-supplement-30-data98.jsonl",
    "datasetId": "AREA2-DATA98-ORIGINAL-INTERVIEW-SUPPLEMENT",
    "expectedDocuments": 97,
    "expectedTagCount": 97,
    "partitionCounts": {
      "development": 97
    }
  },
  {
    "path": "2/data/original-written-letter-supplement-30/written-letter-supplement-30-data96.jsonl",
    "datasetId": "AREA2-DATA96-ORIGINAL-LETTER-SUPPLEMENT",
    "expectedDocuments": 97,
    "expectedTagCount": 97,
    "partitionCounts": {
      "development": 97
    }
  },
  {
    "path": "2/data/original-written-memoir-supplement-30/written-memoir-supplement-30-data99.jsonl",
    "datasetId": "AREA2-DATA99-ORIGINAL-OBSERVATIONAL-MEMOIR-SUPPLEMENT",
    "expectedDocuments": 97,
    "expectedTagCount": 97,
    "partitionCounts": {
      "development": 97
    }
  },
  {
    "path": "2/data/original-written-microstory-supplement-30/written-microstory-supplement-30-data95.jsonl",
    "datasetId": "AREA2-DATA95-ORIGINAL-MICROSTORY-SUPPLEMENT",
    "expectedDocuments": 97,
    "expectedTagCount": 97,
    "partitionCounts": {
      "development": 97
    }
  },
  {
    "path": "2/data/original-written-oral-history-supplement-30/written-oral-history-supplement-data105.jsonl",
    "datasetId": "AREA2-DATA105-ORIGINAL-ORAL-HISTORY-SUPPLEMENT-30-97",
    "expectedDocuments": 97,
    "expectedTagCount": 97,
    "partitionCounts": {
      "development": 97
    }
  },
  {
    "path": "2/data/original-written-procedure-supplement-30/written-procedure-supplement-30-data94.jsonl",
    "datasetId": "AREA2-DATA94-ORIGINAL-PROCEDURE-SUPPLEMENT",
    "expectedDocuments": 97,
    "expectedTagCount": 97,
    "partitionCounts": {
      "development": 97
    }
  },
  {
    "path": "2/data/original-written-regional-field-supplement-30/written-regional-field-supplement-data104.jsonl",
    "datasetId": "AREA2-DATA104-ORIGINAL-REGIONAL-FIELD-WRITINGS-67",
    "expectedDocuments": 67,
    "expectedTagCount": 67,
    "partitionCounts": {
      "development": 67
    }
  },
  {
    "path": "2/data/original-written-supplement-30/written-diary-supplement-30-data92.jsonl",
    "datasetId": "AREA2-DATA92-ORIGINAL-DIARY-SUPPLEMENT",
    "expectedDocuments": 97,
    "expectedTagCount": 97,
    "partitionCounts": {
      "development": 30,
      "test": 67
    }
  },
  {
    "path": "2/data/original-written-water-infrastructure-fieldnotes-30/water-infrastructure-fieldnotes-data107.jsonl",
    "datasetId": "AREA2-DATA107-ORIGINAL-WATER-INFRASTRUCTURE-FIELDNOTES-30",
    "expectedDocuments": 30,
    "expectedTagCount": 30,
    "partitionCounts": {
      "development": 30
    }
  }
];

const supplementTrainingDocuments = [];
const supplementCalibrationDocuments = [];
const supplementHeldOutDocuments = [];
const supplementInventory = [];
const seenSupplementDocumentIds = new Set(ownedDocuments.map(item => item.documentId));
const seenSupplementSourceIds = new Set(ownedDocuments.map(item => item.sourceId));
const seenSupplementTextHashes = new Set(
  ownedDocuments.map(item => sha256(String(item.text).normalize("NFC")))
);
for (const source of OWNED_ORIGINAL_SUPPLEMENT_SOURCES) {
  const rows = parseJsonl(
    await readFile(join(root, source.path), "utf8"),
    source.datasetId
  );
  const admitted = admitOwnedOriginalSupplement(rows, {
    datasetId: source.datasetId,
    expectedDocuments: source.expectedDocuments,
    expectedTagCount: source.expectedTagCount,
    partitionCounts: source.partitionCounts,
    targetVariantTagsByLanguage: TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE,
    seenDocumentIds: seenSupplementDocumentIds,
    seenSourceIds: seenSupplementSourceIds,
    seenTextHashes: seenSupplementTextHashes
  });
  supplementTrainingDocuments.push(...admitted.trainingDocuments);
  supplementCalibrationDocuments.push(...admitted.calibrationDocuments);
  supplementHeldOutDocuments.push(...admitted.heldOutDocuments);
  supplementInventory.push(admitted.inventory);
}
calibrationDocuments.push(...supplementCalibrationDocuments);

// Evaluation partitions are quarantined independently from training. Keep the
// original corpus arrays intact; only the in-memory model/evaluation feeds change.
const calibrationUnicodeIntegrity = filterWellFormedUnicodeDocuments(calibrationDocuments);
calibrationDocuments.splice(0, calibrationDocuments.length, ...calibrationUnicodeIntegrity.documents);
const heldOutUnicodeIntegrity = filterWellFormedUnicodeDocuments(heldOut);
heldOut.splice(0, heldOut.length, ...heldOutUnicodeIntegrity.documents);
const supplementHeldOutUnicodeIntegrity = filterWellFormedUnicodeDocuments(supplementHeldOutDocuments);
supplementHeldOutDocuments.splice(0, supplementHeldOutDocuments.length,
  ...supplementHeldOutUnicodeIntegrity.documents);

const supplementInventoryDocuments = supplementInventory.reduce((sum, item) => sum + item.documents, 0);
const supplementDuplicatesExcluded = supplementInventory.reduce((sum, item) =>
  sum + item.duplicateTextRecordsExcluded, 0);
if (supplementInventoryDocuments !== 1136 ||
    supplementTrainingDocuments.length + supplementCalibrationDocuments.length +
      supplementHeldOutUnicodeIntegrity.examinedDocuments + supplementDuplicatesExcluded !== supplementInventoryDocuments ||
    supplementTrainingDocuments.length <= 0) {
  throw new Error("El inventario de suplementos originales DATA-30 no concilia con sus particiones/duplicados.");
}

for (const [label, documents] of [["train", ownedTraining], ["calibration", calibrationDocuments], ["test", heldOut]]) {
  const languages = new Set(documents.map(item => item.language));
  const variants = new Set(documents.map(item => item.variant));
  if (languages.size !== 30 || expectedLanguages.some(language => !languages.has(language)) ||
      variants.size !== 97 || expectedVariants.some(variant => !variants.has(variant))) {
    throw new Error("La partición DATA-77 " + label + " no cubre los 30 idiomas y 97 tags.");
  }
}

let tatoebaDocuments = [];
let tatoebaMetadata = null;
const tatoebaPreparedPath = process.env.COMPRENSION30_TATOEBA_PREPARED;
const tatoebaReportPath = process.env.COMPRENSION30_TATOEBA_REPORT;
const indicRequested = isIndicCorpV2TrainingRequested(process.env);
const configuredBpeEpochs = Number(process.env.DATA30_INDICCORP_BPE_EPOCHS ?? 3);
if (indicRequested && (!Number.isSafeInteger(configuredBpeEpochs) || configuredBpeEpochs < 1 ||
    configuredBpeEpochs > 100)) {
  throw new Error("DATA30_INDICCORP_BPE_EPOCHS debe ser un entero entre 1 y 100.");
}
if (tatoebaPreparedPath || tatoebaReportPath) {
  if (!tatoebaPreparedPath || !tatoebaReportPath) throw new Error("Tatoeba requiere el preparado y su recibo agregado.");
  const preparedPath = await resolvePrivateNarrativeCorpusFile(tatoebaPreparedPath, root);
  const reportPath = await resolvePrivateNarrativeCorpusFile(tatoebaReportPath, root);
  const receipt = JSON.parse(await readFile(reportPath, "utf8"));
  if (receipt.datasetId !== "tatoeba-cc0" ||
      typeof receipt.datasetVersion !== "string" ||
      !isTatoebaFreshRetrievalDate(receipt.datasetVersion) ||
      !Number.isSafeInteger(receipt.acceptedDocuments) || receipt.acceptedDocuments <= 0 ||
      receipt.licenses?.["cc0-1.0"] !== receipt.acceptedDocuments ||
      typeof receipt.sourceSha256 !== "string" || !/^[a-f0-9]{64}$/u.test(receipt.sourceSha256) ||
      receipt.trainingOnly !== true || receipt.sourceTextIncludedInReport !== false ||
      receipt.audioIncluded !== false || receipt.speakerIdentifiersIncluded !== false) {
    throw new Error("El recibo Tatoeba no acredita un snapshot CC0 reciente, íntegro, privado y apto para entrenamiento.");
  }
  assertArea2ExternalDatasetAllowed("tatoeba-cc0", "training", {
    datasetVersion: receipt.datasetVersion
  });
  const rows = parseJsonl(await readFile(preparedPath, "utf8"), "Tatoeba CC0 preparado");
  if (rows.length !== receipt.acceptedDocuments) throw new Error("El número de filas Tatoeba no coincide con el recibo.");
  const seenTatoeba = new Set();
  for (const item of rows) {
    if (item.datasetId !== "tatoeba-cc0" || item.datasetVersion !== receipt.datasetVersion ||
        item.license !== "cc0-1.0" || item.languageTag !== item.baseLanguage ||
        item.languageTagWasExplicit !== false || !/^https:\/\//u.test(item.sourceUrl) ||
        typeof item.text !== "string" || sha256(item.text) !== item.textSha256 ||
        !TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[item.baseLanguage]?.includes(item.languageTag)) {
      throw new Error("Registro Tatoeba no cumple CC0, integridad, procedencia o mapeo base exacto.");
    }
    if (seenTatoeba.has(item.documentId)) throw new Error("Documento Tatoeba duplicado.");
    seenTatoeba.add(item.documentId);
    tatoebaDocuments.push({
      text: item.text, language: item.baseLanguage, variant: item.languageTag, split: "train",
      documentId: item.documentId, sourceId: "tatoeba-cc0", sampleLimit: 32
    });
  }
  tatoebaMetadata = {
    datasetVersion: receipt.datasetVersion, license: "CC0-1.0",
    sourceSha256: receipt.sourceSha256, acceptedDocuments: rows.length,
    languageCount: new Set(rows.map(item => item.baseLanguage)).size
  };
}

let externalExamples = [];
let externalDocuments = [];
let nativeWikisourceMetadata = null;
let nativeWikisourceRows = null;
const nativeWikisourcePreparedPath = process.env.DATA30_WIKISOURCE_PREPARED;
if (nativeWikisourcePreparedPath && externalPackagePath) {
  throw new Error("DATA-30 native Wikisource intake and legacy external package are mutually exclusive; do not route text through the Area 3 bridge.");
}
if (externalPackagePath) {
  const privatePath = await resolvePrivateNarrativeCorpusFile(externalPackagePath, root);
  const rows = parseJsonl(await readFile(privatePath, "utf8"), "Paquete externo");
  if (rows.every(item => item?.datasetId === "wikimedia-wikisource")) {
    // Compatibility with the existing Actions variable name: native Wikisource
    // records remain in Area 2 and are never passed to the disabled Area 3 bridge.
    nativeWikisourceRows = rows;
  } else {
    externalExamples = [...validateNarrativeNeuralRightsReviewedExternalPackage(rows)];
    if (externalExamples.some(item => item.provenance.split !== "train" || item.provenance.purpose !== "training")) {
      throw new Error("El paquete externo generativo solo puede aportar ejemplos train-only.");
    }
    const seen = new Set();
    for (const item of externalExamples) {
      const key = item.provenance.sourceId + "|" + item.provenance.workId + "|" + sha256(item.text);
      if (seen.has(key)) continue;
      seen.add(key);
      externalDocuments.push({
        text: item.text, language: item.language, variant: item.variant, split: "train",
        documentId: item.provenance.workId, sourceId: item.provenance.sourceId
      });
    }
  }
}
if (nativeWikisourcePreparedPath || nativeWikisourceRows) {
  let rows;
  if (nativeWikisourceRows) {
    rows = nativeWikisourceRows;
  } else {
    const preparedPath = await resolvePrivateNarrativeCorpusFile(nativeWikisourcePreparedPath, root);
    rows = parseJsonl(await readFile(preparedPath, "utf8"), "Wikisource DATA-30 nativo preparado");
  }
  const manifestPath = resolve(process.env.DATA30_WIKISOURCE_MANIFEST ||
    join(root, "2/data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json"));
  const manifestRelative = relative(root, manifestPath);
  if (manifestRelative === ".." || manifestRelative.startsWith(".." + sep) || isAbsolute(manifestRelative)) {
    throw new Error("El manifiesto Wikisource debe permanecer dentro del repositorio DATA-30.");
  }
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  assertArea2ExternalDatasetAllowed("wikimedia-wikisource", "training", {
    datasetVersion: manifest.datasetVersion
  });
  const admitted = admitNativeWikisourceTrainingRecords(rows, manifest, {
    targetTagsByLanguage: TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE
  });
  const existingHashes = new Set([
    ...ownedTraining, ...supplementTrainingDocuments, ...tatoebaDocuments
  ].map(item => sha256(item.text.normalize("NFC"))));
  const heldOutHashes = new Set([
    ...calibrationDocuments, ...heldOut, ...supplementHeldOutDocuments
  ].map(item => sha256(item.text.normalize("NFC"))));
  let duplicates = 0;
  let overlaps = 0;
  for (const item of admitted.documents) {
    const digest = sha256(item.text.normalize("NFC"));
    if (heldOutHashes.has(digest)) { overlaps += 1; continue; }
    if (existingHashes.has(digest)) { duplicates += 1; continue; }
    existingHashes.add(digest);
    externalDocuments.push(item);
  }
  nativeWikisourceMetadata = {
    ...admitted.metadata,
    admittedDocumentsBeforeCrossSourceDeduplication: admitted.metadata.admittedDocuments,
    admittedDocuments: externalDocuments.filter(item => item.sourceId === "wikimedia-wikisource").length,
    duplicateTrainingTextsRejected: admitted.metadata.duplicateTextRejected + duplicates,
    calibrationOrTestOverlapRejected: overlaps
  };
  if (nativeWikisourceMetadata.admittedDocuments <= 0) {
    throw new Error("Wikisource fue preparado pero no aportó ningún documento train-only único al feed DATA-30.");
  }
}

// MOT v1.11 audits nine SHA-pinned archives (~2.8 GB) with bounded pairs of downloads.
// Do not make every IndicCorp-only smoke repeat that expensive acquisition.
// Keep the optional path available when a rights-reviewed narrative package is
// already present; operators can also request a mandatory MOT-only attempt.
const motTrainingPolicy = resolveMotTrainingPolicy({
  requestedValue: process.env.DATA30_INCLUDE_MOT_TRAINING,
  externalCorpusPresent: Boolean(externalPackagePath || nativeWikisourcePreparedPath)
});
const includeMotTraining = motTrainingPolicy.enabled;
let motDocuments = [];
let motMetadata = {
  status: "not-requested",
  datasetVersion: null,
  license: null,
  preparedDocuments: 0,
  admittedDocuments: 0,
  languageCount: 0,
  validArticleDocuments: 0,
  duplicateTrainingTextsRejected: 0,
  calibrationOrTestOverlapRejected: 0,
  assetSha256: {},
  admittedDocumentsByLanguage: {},
  downloadConcurrency: null,
  downloadStrategy: null,
  failureValidationCounts: null
};
if (includeMotTraining) {
try {
const motAcquisition = await prepareMotV111TrainingCorpus({
  maxDocumentsPerLanguage: 512
});
const motReport = motAcquisition.report;
motMetadata.downloadConcurrency = motReport.downloadConcurrency ?? null;
motMetadata.downloadStrategy = motReport.downloadStrategy ?? null;
if (motMetadata.downloadConcurrency !== 2 ||
    motMetadata.downloadStrategy !== "bounded-parallel-download-pairs; sequential-archive-validation-and-extraction") {
  throw new Error("MOT no acreditó la estrategia de descarga paralela acotada esperada.");
}
// Build the verified asset index before checking any prepared row. The old
// ordering consulted motMetadata.assetSha256 while it was still an empty
// placeholder and therefore rejected every otherwise-valid MOT article.
const motAssetSha256 = buildMotAssetSha256Index(motReport);
const motPrivateRoot = resolve(process.env.DATA30_MOT_PRIVATE_ROOT ||
  join(process.env.RUNNER_TEMP || tmpdir(), "area2-wikisource-private", "mot-v1.11"));
const motPreparedRelativePath = relative(motPrivateRoot, motAcquisition.preparedTrainingPath ?? "");
if (!motAcquisition.preparedTrainingPath ||
    motPreparedRelativePath === ".." || motPreparedRelativePath.startsWith(".." + sep) ||
    isAbsolute(motPreparedRelativePath)) {
  throw new Error("El texto MOT preparado debe permanecer dentro del staging privado que elimina CI.");
}
if (motReport.status !== "sha-pinned-article-audit-passed-train-only-sample-prepared" ||
    motReport.trainingEligibility !== "admitted-train-only-after-current-run-gates" ||
    motReport.articleLanguageAndHttpsGatesPassed !== true ||
    motReport.license !== "CC-BY-4.0" ||
    motReport.targetLanguages.length !== 9 ||
    !motAcquisition.preparedTrainingPath) {
  throw new Error("MOT v1.11 no superó los controles de release, hash, licencia, idioma de sitio y URL HTTPS.");
}
const motRows = parseJsonl(
  await readFile(motAcquisition.preparedTrainingPath, "utf8"),
  "MOT v1.11 train-only preparado"
);
if (motRows.length !== motReport.trainingDocumentsPrepared) {
  throw new Error("El número de artículos MOT preparados no coincide con su recibo agregado.");
}
const existingTrainingTextHashes = new Set(
  [...ownedTraining, ...supplementTrainingDocuments, ...tatoebaDocuments, ...externalDocuments]
    .map(item => sha256(item.text.normalize("NFC")))
);
const heldOutTextHashes = new Set(
  [...calibrationDocuments, ...heldOut, ...supplementHeldOutDocuments]
    .map(item => sha256(item.text.normalize("NFC")))
);
motDocuments = [];
const motSeenHashes = new Set();
let motDuplicateTrainingTextsRejected = 0;
let motDuplicateTextsWithinSource = 0;
let motDuplicateTextsAgainstExistingTrain = 0;
let motCalibrationOrTestOverlapRejected = 0;
const motEmptyLanguageCounts = () => Object.fromEntries(motReport.targetLanguages.map(language => [language, 0]));
const motDuplicateTextsWithinSourceByLanguage = motEmptyLanguageCounts();
const motDuplicateTextsAgainstExistingTrainByLanguage = motEmptyLanguageCounts();
const motCalibrationOrTestOverlapRejectedByLanguage = motEmptyLanguageCounts();
for (const item of motRows) {
  if (item.datasetId !== "multilingual-open-text-mot" ||
      item.datasetVersion !== "v1.11" ||
      item.license !== "CC-BY-4.0" ||
      item.sourceId !== "multilingual-open-text-mot" ||
      item.split !== "train" ||
      item.variant !== item.language ||
      !TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[item.language]?.includes(item.variant) ||
      typeof item.sourceUrl !== "string" || !item.sourceUrl.startsWith("https://") ||
      !motAssetSha256[item.sourceAsset] ||
      item.sourceArchiveSha256 !== motAssetSha256[item.sourceAsset] ||
      item.textSha256 !== sha256(item.text) ||
      typeof item.attribution !== "string" || !item.attribution.includes("CC BY 4.0")) {
    throw new Error("Un artículo MOT no conserva licencia, procedencia HTTPS, hash o separación train-only.");
  }
  const textHash = item.textSha256;
  if (heldOutTextHashes.has(textHash)) {
    motCalibrationOrTestOverlapRejected += 1;
    motCalibrationOrTestOverlapRejectedByLanguage[item.language] += 1;
    continue;
  }
  if (motSeenHashes.has(textHash)) {
    motDuplicateTrainingTextsRejected += 1;
    motDuplicateTextsWithinSource += 1;
    motDuplicateTextsWithinSourceByLanguage[item.language] += 1;
    continue;
  }
  if (existingTrainingTextHashes.has(textHash)) {
    motDuplicateTrainingTextsRejected += 1;
    motDuplicateTextsAgainstExistingTrain += 1;
    motDuplicateTextsAgainstExistingTrainByLanguage[item.language] += 1;
    continue;
  }
  motSeenHashes.add(textHash);
  motDocuments.push(item);
}
const motTrainingLanguages = new Set(motDocuments.map(item => item.language));
const motDocumentsByLanguage = Object.fromEntries(motReport.targetLanguages.map(language => [
  language, motDocuments.filter(item => item.language === language).length
]));
const motPreparedDocumentsByLanguage = Object.fromEntries(motReport.targetLanguages.map(language => [
  language, motRows.filter(item => item.language === language).length
]));
if (motTrainingLanguages.size !== 9 ||
    motReport.targetLanguages.some(language => !motTrainingLanguages.has(language)) ||
    motReport.targetLanguages.some(language => motDocumentsByLanguage[language] < 32)) {
  throw createMotTrainOnlyAdmissionError({
    preparedDocuments: motRows.length,
    admittedUniqueDocuments: motDocuments.length,
    duplicateTrainingTextsRejected: motDuplicateTrainingTextsRejected,
    duplicateTextsWithinSource: motDuplicateTextsWithinSource,
    duplicateTextsAgainstExistingTrain: motDuplicateTextsAgainstExistingTrain,
    calibrationOrTestOverlapRejected: motCalibrationOrTestOverlapRejected,
    duplicateTextsWithinSourceByLanguage: motDuplicateTextsWithinSourceByLanguage,
    duplicateTextsAgainstExistingTrainByLanguage: motDuplicateTextsAgainstExistingTrainByLanguage,
    calibrationOrTestOverlapRejectedByLanguage: motCalibrationOrTestOverlapRejectedByLanguage,
    minimumDocumentsPerLanguage: 32,
    targetLanguages: motReport.targetLanguages,
    preparedDocumentsByLanguage: motPreparedDocumentsByLanguage,
    admittedDocumentsByLanguage: motDocumentsByLanguage
  });
}
motMetadata = {
  status: "admitted-to-training-input",
  datasetVersion: motReport.datasetVersion,
  license: motReport.license,
  downloadConcurrency: motReport.downloadConcurrency,
  downloadStrategy: motReport.downloadStrategy,
  preparedDocuments: motRows.length,
  admittedDocuments: motDocuments.length,
  languageCount: motTrainingLanguages.size,
  validArticleDocuments: motReport.totals.validArticleDocuments,
  duplicateTrainingTextsRejected: motDuplicateTrainingTextsRejected,
  duplicateTextsWithinSource: motDuplicateTextsWithinSource,
  duplicateTextsAgainstExistingTrain: motDuplicateTextsAgainstExistingTrain,
  calibrationOrTestOverlapRejected: motCalibrationOrTestOverlapRejected,
  duplicateTextsWithinSourceByLanguage: motDuplicateTextsWithinSourceByLanguage,
  duplicateTextsAgainstExistingTrainByLanguage: motDuplicateTextsAgainstExistingTrainByLanguage,
  calibrationOrTestOverlapRejectedByLanguage: motCalibrationOrTestOverlapRejectedByLanguage,
  assetSha256: motAssetSha256,
  preparedDocumentsByLanguage: motPreparedDocumentsByLanguage,
  admittedDocumentsByLanguage: motDocumentsByLanguage
};
} catch (error) {
  motDocuments = [];
  if (motTrainingPolicy.required) throw error;
  motMetadata.status = "skipped-optional-source-gate";
  motMetadata.failureClass = classifyMotTrainingFailure(error);
  const allowedFailureStages = new Set([
    "staging", "download", "tar-listing", "archive-extraction",
    "article-directory-discovery", "article-validation", "train-only-admission"
  ]);
  motMetadata.failureStage = allowedFailureStages.has(error?.motStage) ? error.motStage : "unknown";
  motMetadata.failureAsset = MOT_V111_ASSETS.some(item => item.asset === error?.motAsset)
    ? error.motAsset : null;
  motMetadata.failureErrorName = typeof error?.name === "string" && /^[A-Za-z][A-Za-z0-9]{0,39}$/u.test(error.name)
    ? error.name : "Error";
  motMetadata.failureErrorCode = typeof error?.code === "string" && /^[A-Z0-9_]{1,24}$/u.test(error.code)
    ? error.code : null;
  motMetadata.failureValidationCounts = summarizeMotValidationFailure(error);
  process.stderr.write("MOT optional-source diagnostic: " + JSON.stringify({
    failureClass: motMetadata.failureClass,
    failureStage: motMetadata.failureStage,
    failureAsset: motMetadata.failureAsset,
    failureErrorName: motMetadata.failureErrorName,
    failureErrorCode: motMetadata.failureErrorCode,
    failureValidationCounts: motMetadata.failureValidationCounts
  }) + "\n");
}
}
if (indicRequested) {
  process.stderr.write("DATA-30: pinned CC0 IndicCorpV2 is enabled as an independent train-only source.\\n");
}
const emptyIndicLanguageCounts = () => Object.fromEntries(["bn", "hi", "ta", "ur"].map(language => [language, 0]));
let indicDocuments = [];
let indicMetadata = {
  datasetVersion: null,
  sourceTreeSha: null,
  integrityVerification: null,
  license: null,
  preparedDocuments: 0,
  admittedDocuments: 0,
  languageCount: 0,
  files: {},
  duplicateTrainingTextsRejected: 0,
  calibrationOrTestOverlapRejected: 0,
  admittedDocumentsByLanguage: {}
};
if (indicRequested) {
assertArea2ExternalDatasetAllowed(INDICCORP_V2_SOURCE_ID, "text-import", { datasetVersion: INDICCORP_V2_COMMIT });
const indicAcquisition = await prepareIndicCorpV2TrainingCorpus({
  maxDocumentsPerLanguage: 4096
});
const indicReport = indicAcquisition.report;
const indicRows = indicAcquisition.documents;
assertArea2IndicCorpV2PreparedRecords(indicRows, { minDocumentsPerLanguage: 128 });
const preIndicTrainingTextHashes = new Set(
  [...ownedTraining, ...supplementTrainingDocuments, ...tatoebaDocuments, ...externalDocuments, ...motDocuments]
    .map(item => sha256(item.text.normalize("NFC")))
);
const indicHeldOutTextHashes = new Set(
  [...calibrationDocuments, ...heldOut, ...supplementHeldOutDocuments].map(item => sha256(item.text.normalize("NFC")))
);
const indicSeenHashes = new Set();
let indicDuplicateTrainingTextsRejected = 0;
let indicCalibrationOrTestOverlapRejected = 0;
for (const item of indicRows) {
  if (item.datasetId !== "ai4bharat-indiccorp-v2-5k" ||
      item.datasetVersion !== indicReport.datasetVersion ||
      item.license !== "cc0-1.0" ||
      item.sourceId !== "ai4bharat-indiccorp-v2-5k" ||
      item.split !== "train" ||
      item.variant !== item.language ||
      !["bn", "hi", "ta", "ur"].includes(item.language) ||
      !TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[item.language]?.includes(item.variant) ||
      item.textSha256 !== sha256(item.text) ||
      item.sourceCommitSha !== indicReport.datasetVersion) {
    throw new Error("Un documento IndicCorpV2 no conserva CC0, commit, hash, idioma exacto o train-only.");
  }
  const textHash = sha256(item.text.normalize("NFC"));
  if (indicHeldOutTextHashes.has(textHash)) {
    indicCalibrationOrTestOverlapRejected += 1;
    continue;
  }
  if (indicSeenHashes.has(textHash) || preIndicTrainingTextHashes.has(textHash)) {
    indicDuplicateTrainingTextsRejected += 1;
    continue;
  }
  indicSeenHashes.add(textHash);
  indicDocuments.push({
    ...item
  });
}
const indicTrainingLanguages = new Set(indicDocuments.map(item => item.language));
if (indicTrainingLanguages.size !== 4 ||
    ["bn", "hi", "ta", "ur"].some(language =>
      indicDocuments.filter(item => item.language === language).length < 128)) {
  throw new Error("IndicCorpV2 no aportó al menos 128 documentos train-only únicos a cada uno de sus cuatro idiomas.");
}
indicMetadata = {
  datasetVersion: indicReport.datasetVersion,
  sourceTreeSha: indicReport.sourceTreeSha,
  integrityVerification: indicReport.integrityVerification,
  license: indicReport.license,
  preparedDocuments: indicRows.length,
  admittedDocuments: indicDocuments.length,
  languageCount: indicTrainingLanguages.size,
  files: Object.fromEntries(Object.entries(indicReport.files).map(([language, file]) => [language, {
    sourceBlobSha1: file.sourceBlobSha1,
    sourceFileSha256: file.sourceFileSha256,
    sourceFileBytes: file.sourceFileBytes,
    sourceNonemptyLines: file.sourceNonemptyLines,
    candidateDocumentsAfterQuality: file.candidateDocumentsAfterQuality,
    preparedDocuments: file.preparedDocuments,
    rejected: file.rejected
  }])),
  duplicateTrainingTextsRejected: indicDuplicateTrainingTextsRejected,
  calibrationOrTestOverlapRejected: indicCalibrationOrTestOverlapRejected,
  admittedDocumentsByLanguage: Object.fromEntries([...indicTrainingLanguages].sort()
    .map(language => [language, indicDocuments.filter(item => item.language === language).length]))
};
}

function assertIndicCorpTrainingSamples(training, modelName) {
  const sourceId = INDICCORP_V2_SOURCE_ID;
  const samplesBySource = training?.samplesBySource ?? {};
  const samplesByLocaleAndSource = training?.samplesByLocaleAndSource ?? {};
  const samplesByLanguage = Object.fromEntries(["bn", "hi", "ta", "ur"].map(language => {
    const key = language + "/" + language + "|" + sourceId;
    return [language, samplesByLocaleAndSource[key] ?? 0];
  }));
  const missing = Object.entries(samplesByLanguage).filter(([, count]) => !(count > 0)).map(([language]) => language);
  if (!(samplesBySource[sourceId] > 0) || missing.length > 0) {
    throw new Error(modelName + " did not consume real IndicCorpV2 samples for all four admitted languages: " + missing.join(", "));
  }
  return { samples: samplesBySource[sourceId], byLanguage: samplesByLanguage };
}

const trainingDocuments = [
  ...ownedTraining, ...supplementTrainingDocuments,
  ...tatoebaDocuments, ...externalDocuments, ...motDocuments, ...indicDocuments
];

const outputDirectory = await preparePrivateNarrativeArtifactDirectory(artifactDirectory, root);

const checkpointDirectory = resolve(process.env.DATA30_NEURAL_CHECKPOINT_DIR ||
  join(root, "2/.private-neural-checkpoints"));
const neuralCheckpointStore = createNeuralTrainingCheckpointStore(checkpointDirectory);

// Inspect one small, publicly listed Global Voices archive only in the full
// external-source training run (or when explicitly requested). This audit is
// diagnostic: it never contributes documents to the optimizer and failures
// never block Tatoeba/Wikisource/IndicCorpV2 training.
const shouldAuditGlobalVoices = process.env.DATA30_ENABLE_GLOBAL_VOICES_AUDIT === "1" ||
  (Boolean(process.env.COMPRENSION30_TATOEBA_PREPARED) &&
    process.env.DATA30_DISABLE_GLOBAL_VOICES_AUDIT !== "1");
const globalVoicesCandidateAudit = shouldAuditGlobalVoices
  ? await auditGlobalVoicesCandidate({ languageTag: "he", languageCode: "heb" })
  : null;

// Resolve the exact profile used by this BPE run before source selection, tokenization or training.
const nativeBpeTrainingConfig = resolveData30NativeTrainingConfig({
  ...process.env,
  DATA30_NATIVE_EXPERIMENT_ID: process.env.DATA30_NATIVE_EXPERIMENT_ID ?? "data30-bpe-multisource-v1"
}, {
  model: {
    embeddingSize: 8,
    hiddenSize: 16,
    contextLength: 4,
    epochs: configuredBpeEpochs,
    maxSamples: 48000,
    perDocumentLimit: 64,
    perLocaleSampleLimit: 1600,
    perLanguageSampleLimit: 1600
  },
  tokenizer: {
    maxVocabulary: 4096,
    maxMergeOperations: 256,
    minPairFrequency: 2
  },
  dataSelection: {
    tokenizerDocumentsPerLanguage: 192,
    subwordTrainingDocumentCapPerLanguage: 512
  },
  optimizer: {
    mlpSeed: 30121026,
    transformerSeed: 30121026,
    balanceSourceFamilies: true
  },
  mlpLearningRate: 0.025,
  transformerLearningRate: 0.015
});

// UTF-8 cannot represent lone UTF-16 surrogates. Keep malformed source
// records out of every neural optimizer (character LM, BPE-MLP and BPE-Transformer)
// instead of allowing replacement characters or tokenizer failures to corrupt training.
const neuralUnicodeIntegrity = filterWellFormedUnicodeDocuments(trainingDocuments);
const neuralTrainingDocuments = neuralUnicodeIntegrity.documents;
const tokenizerTrainingDocuments = selectBalancedTokenizerDocuments(neuralTrainingDocuments, {
  maxPerLanguage: nativeBpeTrainingConfig.dataSelection.tokenizerDocumentsPerLanguage
});
const summarizeTokenizerFamilyCoverage = documents => {
  const byLanguage = new Map();
  for (const document of documents) {
    const family = getNeuralCharacterSourceFamily(document.sourceId ?? "unspecified");
    if (!byLanguage.has(document.language)) byLanguage.set(document.language, new Map());
    const counts = byLanguage.get(document.language);
    counts.set(family, (counts.get(family) ?? 0) + 1);
  }
  return Object.fromEntries([...byLanguage].sort(([a], [b]) => a.localeCompare(b)).map(([language, counts]) =>
    [language, Object.fromEntries([...counts].sort(([a], [b]) => a.localeCompare(b)))]));
};
const tokenizerAvailableFamilyCoverage = summarizeTokenizerFamilyCoverage(neuralTrainingDocuments);
const tokenizerSelectedFamilyCoverage = summarizeTokenizerFamilyCoverage(tokenizerTrainingDocuments);

// A 30-language evaluation is not proof that the tokenizer actually saw all
// 97 target locales. Gate tokenizer fitting on exact train-split locale
// presence so absent regional variants cannot be hidden by base-language counts.
const tokenizerLocaleCoverage = summarizeTokenizerLocaleCoverage(
  tokenizerTrainingDocuments, TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE
);
const tokenizerTrainingDocumentsByVariant = tokenizerLocaleCoverage.documentsByVariant;
const missingTokenizerLocales = tokenizerLocaleCoverage.missingTargetLocales;
if (missingTokenizerLocales.length > 0) {
  throw new Error("El tokenizador no recibió documentos train para todos los locales objetivo: " +
    missingTokenizerLocales.join(", "));
}
for (const [language, availableFamilies] of Object.entries(tokenizerAvailableFamilyCoverage)) {
  const selectedFamilies = tokenizerSelectedFamilyCoverage[language] ?? {};
  if (availableFamilies["project-original"] > 0 && availableFamilies["licensed-external"] > 0 &&
      (!(selectedFamilies["project-original"] > 0) || !(selectedFamilies["licensed-external"] > 0))) {
    throw new Error("El muestreo del tokenizador omitió una familia disponible en " + language + ".");
  }
}
const tokenizerConfig = nativeBpeTrainingConfig.tokenizer;
const bpeProfileCheckpointSuffix = "-profile-" + nativeBpeTrainingConfig.profileFingerprint.slice(0, 12);
const tokenizerCheckpointId = "multilingual-bpe-tokenizer-v0-3" + bpeProfileCheckpointSuffix;
let subwordTokenizer = restoreMultilingualTokenizerCheckpoint(
  neuralCheckpointStore.load(tokenizerCheckpointId), tokenizerTrainingDocuments, tokenizerConfig
);
const tokenizerCacheStatus = subwordTokenizer ? "reused-fingerprint-match" : "trained-fresh";
if (!subwordTokenizer) {
  subwordTokenizer = trainMultilingualSubwordTokenizer(tokenizerTrainingDocuments, tokenizerConfig);
  neuralCheckpointStore.save(tokenizerCheckpointId,
    createMultilingualTokenizerCheckpoint(subwordTokenizer, tokenizerTrainingDocuments, tokenizerConfig));
}
if (subwordTokenizer.training.documents !== tokenizerTrainingDocuments.length) {
  throw new Error("El tokenizador BPE no conservó todos los documentos de entrenamiento seleccionados.");
}
function evaluateTokenizerGroups(tokenizer, documents, keyFor) {
  const groups = new Map();
  for (const document of documents) {
    const key = keyFor(document);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(document);
  }
  return Object.fromEntries([...groups].sort((a, b) => a[0].localeCompare(b[0])).map(([key, group]) => {
    let characters = 0, tokens = 0, byteFallbackTokens = 0, roundTripFailures = 0;
    for (const document of group) {
      const encoded = encodeMultilingualSubwordText(tokenizer, document.text, { addSpecialTokens: false });
      characters += Array.from(document.text).length;
      tokens += encoded.length;
      byteFallbackTokens += encoded.filter(id => tokenizer.vocabulary[id]?.startsWith("b:")).length;
      if (decodeMultilingualSubwordTokens(tokenizer, encoded) !== document.text) roundTripFailures += 1;
    }
    return [key, {
      documents: group.length, characters, tokens, byteFallbackTokens, roundTripFailures,
      tokensPerCharacter: tokens / Math.max(1, characters),
      byteFallbackRate: byteFallbackTokens / Math.max(1, tokens)
    }];
  }));
}
const tokenizerCalibrationByLanguage = evaluateTokenizerGroups(subwordTokenizer, calibrationDocuments, item => item.language);
const tokenizerCalibrationByVariant = evaluateTokenizerGroups(subwordTokenizer, calibrationDocuments, item => item.variant);
const tokenizerHeldOutByLanguage = evaluateTokenizerGroups(subwordTokenizer, heldOut, item => item.language);
const tokenizerHeldOutByVariant = evaluateTokenizerGroups(subwordTokenizer, heldOut, item => item.variant);

const subwordTrainingDocumentCapPerLanguage =
  nativeBpeTrainingConfig.dataSelection.subwordTrainingDocumentCapPerLanguage;
const subwordTrainingDocuments = subwordTrainingDocumentCapPerLanguage > 0
  ? selectBalancedTokenizerDocuments(neuralTrainingDocuments, {
      maxPerLanguage: subwordTrainingDocumentCapPerLanguage
    })
  : neuralTrainingDocuments;
const motTargetLanguages = ["bn", "el", "fa", "ko", "pt", "th", "ur", "vi", "zh"];
const countMotDocumentsByLanguage = documents => Object.fromEntries(motTargetLanguages.map(language => [
  language, documents.filter(item =>
    item.sourceId === "multilingual-open-text-mot" && item.language === language
  ).length
]));
const motTokenizerDocumentsByLanguage = countMotDocumentsByLanguage(tokenizerTrainingDocuments);
const motSubwordTrainingDocumentsByLanguage = countMotDocumentsByLanguage(subwordTrainingDocuments);
if (motDocuments.length > 0 &&
    [...Object.values(motTokenizerDocumentsByLanguage), ...Object.values(motSubwordTrainingDocumentsByLanguage)]
      .some(count => count <= 0)) {
  throw new Error("MOT debe llegar al tokenizador y al entrenamiento BPE con documentos de cada uno de sus nueve idiomas.");
}
const indicTokenizerDocuments = tokenizerTrainingDocuments.filter(item => item.sourceId === "ai4bharat-indiccorp-v2-5k");
const indicSubwordTrainingDocuments = subwordTrainingDocuments.filter(item => item.sourceId === "ai4bharat-indiccorp-v2-5k");
const indicTokenizerDocumentsByLanguage = Object.fromEntries(["bn", "hi", "ta", "ur"].map(language => [
  language, indicTokenizerDocuments.filter(item => item.language === language).length
]));
const indicSubwordTrainingDocumentsByLanguage = Object.fromEntries(["bn", "hi", "ta", "ur"].map(language => [
  language, indicSubwordTrainingDocuments.filter(item => item.language === language).length
]));
if (indicRequested && (Object.values(indicTokenizerDocumentsByLanguage).some(count => count <= 0) ||
    Object.values(indicSubwordTrainingDocumentsByLanguage).some(count => count <= 0))) {
  throw new Error("IndicCorpV2 no llegó al conjunto real del tokenizador y del entrenamiento subléxico en los cuatro idiomas.");
}

const subwordTrainingLanguages = new Set(subwordTrainingDocuments.map(item => item.language));
const subwordTrainingVariants = new Set(subwordTrainingDocuments.map(item => item.variant));
if (subwordTrainingLanguages.size !== 30 || subwordTrainingVariants.size !== 97) {
  throw new Error("El entrenamiento subléxico debe conservar cobertura de 30 idiomas y 97 variantes.");
}
// Encode the same train-only corpus once for both paired BPE architectures.
const encodedSubwordTrainingDocuments = encodeNeuralSubwordTrainingDocuments(
  subwordTokenizer, subwordTrainingDocuments
);
const subwordCheckpointId = "bpe-mlp-selected" + bpeProfileCheckpointSuffix;
const priorSubwordCheckpoint = neuralCheckpointStore.load(subwordCheckpointId);
const subwordModel = trainNeuralSubwordLanguageModel(subwordTokenizer, subwordTrainingDocuments, {
  ...nativeBpeTrainingConfig.model,
  learningRate: nativeBpeTrainingConfig.mlpLearningRate,
  seed: nativeBpeTrainingConfig.optimizer.mlpSeed,
  balanceSourceFamilies: nativeBpeTrainingConfig.optimizer.balanceSourceFamilies,
  encodedDocuments: encodedSubwordTrainingDocuments,
  checkpointId: subwordCheckpointId,
  resumeCheckpoint: priorSubwordCheckpoint,
  onEpochCheckpoint: checkpoint => { neuralCheckpointStore.save(subwordCheckpointId, checkpoint); reportTrainingEpoch("bpe-mlp", checkpoint); }
});
const subwordTrainingSourceCoverage = summarizeTrainingSampleSourceCoverage(
  subwordTrainingDocuments, subwordModel.training
);
const subwordRequiredExternalSources = [
  ...(tatoebaDocuments.length > 0 ? ["tatoeba-cc0"] : []),
  ...(externalDocuments.length > 0 ? ["wikimedia-wikisource"] : [])
];
const subwordExternalSourceSamples = assertRequiredTrainingSources(
  subwordModel.training, subwordRequiredExternalSources,
  { modelName: "BPE-MLP", minimumSamples: 1 }
);
const indicMlpSamples = indicRequested
  ? assertIndicCorpTrainingSamples(subwordModel.training, "BPE-MLP")
  : { samples: 0, byLanguage: emptyIndicLanguageCounts() };
// External BPE training must consume a materially larger sample set and both licensed sources.
if (tatoebaDocuments.length > 0 && externalDocuments.length > 0 &&
    subwordModel.training.samples < 5000) {
  throw new Error("El entrenamiento BPE externo requiere al menos 5.000 muestras reales y contribución de Tatoeba CC0 y Wikisource.");
}
const motMlpSamplesByLanguage =
  subwordTrainingSourceCoverage.bySource["multilingual-open-text-mot"]?.samplesByLanguage ?? {};
if (motDocuments.length > 0 && motTargetLanguages.some(language => !(motMlpSamplesByLanguage[language] > 0))) {
  throw new Error("MOT fue admitido, pero algún idioma no aportó muestras reales al optimizador BPE-MLP.");
}
const subwordCalibrationByLanguage = evaluateNeuralSubwordLanguageModelGroups(
  subwordTokenizer, subwordModel, calibrationDocuments, item => item.language,
  { maxSamplesPerGroup: 256, perDocumentLimit: 64 }
);
const subwordCalibrationByVariant = evaluateNeuralSubwordLanguageModelGroups(
  subwordTokenizer, subwordModel, calibrationDocuments, item => item.variant,
  { maxSamplesPerGroup: 128, perDocumentLimit: 64 }
);
const subwordHeldOutByLanguage = evaluateNeuralSubwordLanguageModelGroups(
  subwordTokenizer, subwordModel, heldOut, item => item.language,
  { maxSamplesPerGroup: 256, perDocumentLimit: 64 }
);
const subwordHeldOutByVariant = evaluateNeuralSubwordLanguageModelGroups(
  subwordTokenizer, subwordModel, heldOut, item => item.variant,
  { maxSamplesPerGroup: 128, perDocumentLimit: 64 }
);
const subwordEvaluation = evaluateNeuralSubwordLanguageModel(subwordTokenizer, subwordModel, heldOut, {
  maxSamples: 5000, perDocumentLimit: 64, perLocaleSampleLimit: 64
});
const subwordGenerationChecks = expectedLanguages.map(language => {
  const source = subwordTrainingDocuments.find(item => item.language === language);
  const prefix = source ? Array.from(source.text).slice(0, 32).join("") : "";
  const generated = source ? generateNeuralSubwordText(subwordTokenizer, subwordModel, prefix, {
    maxTokens: 24, temperature: 0.85, seed: 30121026
  }) : "";
  return {
    language, trained: Boolean(source),
    generatedTokens: source ? Math.max(0, encodeMultilingualSubwordText(subwordTokenizer, generated.slice(prefix.length), { addSpecialTokens: false }).length) : 0
  };
});
if (Object.keys(subwordCalibrationByLanguage).length !== 30 ||
    Object.keys(subwordCalibrationByVariant).length !== 97 ||
    Object.keys(subwordHeldOutByLanguage).length !== 30 ||
    Object.keys(subwordHeldOutByVariant).length !== 97 ||
    subwordGenerationChecks.length !== 30 ||
    subwordGenerationChecks.some(item => !item.trained || item.generatedTokens <= 0) ||
    subwordEvaluation.samples <= 0 || !Number.isFinite(subwordEvaluation.perplexity)) {
  throw new Error("El modelo neuronal BPE no completó evaluación y generación en 30 idiomas y 97 variantes.");
}
function subwordMacro(groups) {
  const values = Object.values(groups);
  return {
    groups: values.length,
    meanCrossEntropy: values.reduce((sum, item) => sum + item.crossEntropy, 0) / Math.max(1, values.length),
    meanPerplexity: values.reduce((sum, item) => sum + item.perplexity, 0) / Math.max(1, values.length),
    meanNextTokenAccuracy: values.reduce((sum, item) => sum + item.nextTokenAccuracy, 0) / Math.max(1, values.length),
    meanUnknownTargetRate: values.reduce((sum, item) => sum + item.unknownTargets / Math.max(1, item.samples), 0) / Math.max(1, values.length),
    meanBitsPerByte: values.filter(item => Number.isFinite(item.bitsPerByte) && item.targetUtf8Bytes > 0)
      .reduce((sum, item) => sum + item.bitsPerByte, 0) /
      Math.max(1, values.filter(item => Number.isFinite(item.bitsPerByte) && item.targetUtf8Bytes > 0).length),
    groupsWithByteMetrics: values.filter(item => Number.isFinite(item.bitsPerByte) && item.targetUtf8Bytes > 0).length
  };
}
const transformerCheckpointId = "bpe-transformer-selected" + bpeProfileCheckpointSuffix;
const priorTransformerCheckpoint = neuralCheckpointStore.load(transformerCheckpointId);
const transformerModel = trainNeuralSubwordTransformer(subwordTokenizer, subwordTrainingDocuments, {
  ...nativeBpeTrainingConfig.model,
  learningRate: nativeBpeTrainingConfig.transformerLearningRate,
  seed: nativeBpeTrainingConfig.optimizer.transformerSeed,
  balanceSourceFamilies: nativeBpeTrainingConfig.optimizer.balanceSourceFamilies,
  encodedDocuments: encodedSubwordTrainingDocuments,
  checkpointId: transformerCheckpointId,
  resumeCheckpoint: priorTransformerCheckpoint,
  onEpochCheckpoint: checkpoint => { neuralCheckpointStore.save(transformerCheckpointId, checkpoint); reportTrainingEpoch("bpe-transformer", checkpoint); }
});
const transformerTrainingSourceCoverage = summarizeTrainingSampleSourceCoverage(
  subwordTrainingDocuments, transformerModel.training
);
// External sources admitted into the shared train-only feed must reach every
// neural optimizer, not merely the character LM or the paired BPE-MLP.
// This closes a silent-omission gap in the BPE Transformer receipt.
const transformerRequiredExternalSources = [
  ...(tatoebaDocuments.length > 0 ? ["tatoeba-cc0"] : []),
  ...(externalDocuments.length > 0 ? ["wikimedia-wikisource"] : [])
];
const transformerExternalSourceSamples = assertRequiredTrainingSources(
  transformerModel.training, transformerRequiredExternalSources,
  { modelName: "BPE Transformer", minimumSamples: 1 }
);
if (tatoebaDocuments.length > 0 && externalDocuments.length > 0 &&
    transformerModel.training.samples < 5000) {
  throw new Error("El Transformer BPE externo requiere al menos 5.000 muestras reales cuando Tatoeba y Wikisource están habilitados.");
}
const indicTransformerSamples = indicRequested
  ? assertIndicCorpTrainingSamples(transformerModel.training, "BPE Transformer")
  : { samples: 0, byLanguage: emptyIndicLanguageCounts() };
const transformerCalibrationByLanguage = evaluateNeuralSubwordTransformerGroups(
  subwordTokenizer, transformerModel, calibrationDocuments, item => item.language,
  { maxSamplesPerGroup: 256, perDocumentLimit: 64 }
);
const transformerCalibrationByVariant = evaluateNeuralSubwordTransformerGroups(
  subwordTokenizer, transformerModel, calibrationDocuments, item => item.variant,
  { maxSamplesPerGroup: 128, perDocumentLimit: 64 }
);
const transformerHeldOutByLanguage = evaluateNeuralSubwordTransformerGroups(
  subwordTokenizer, transformerModel, heldOut, item => item.language,
  { maxSamplesPerGroup: 256, perDocumentLimit: 64 }
);
const transformerHeldOutByVariant = evaluateNeuralSubwordTransformerGroups(
  subwordTokenizer, transformerModel, heldOut, item => item.variant,
  { maxSamplesPerGroup: 128, perDocumentLimit: 64 }
);
const transformerEvaluation = evaluateNeuralSubwordTransformer(subwordTokenizer, transformerModel, heldOut, {
  maxSamples: 5000, perDocumentLimit: 64, perLocaleSampleLimit: 64
});
const transformerGenerationChecks = expectedLanguages.map(language => {
  const source = subwordTrainingDocuments.find(item => item.language === language);
  const prefix = source ? Array.from(source.text).slice(0, 32).join("") : "";
  const generated = source ? generateNeuralSubwordTransformerText(subwordTokenizer, transformerModel, prefix, {
    maxTokens: 24, temperature: 0.85, seed: 30121027
  }) : "";
  return {
    language, trained: Boolean(source),
    generatedTokens: source ? encodeMultilingualSubwordText(subwordTokenizer, generated.slice(prefix.length), {
      addSpecialTokens: false
    }).length : 0
  };
});
if (Object.keys(transformerCalibrationByLanguage).length !== 30 ||
    Object.keys(transformerCalibrationByVariant).length !== 97 ||
    Object.keys(transformerHeldOutByLanguage).length !== 30 ||
    Object.keys(transformerHeldOutByVariant).length !== 97 ||
    transformerGenerationChecks.length !== 30 ||
    transformerGenerationChecks.some(item => !item.trained || item.generatedTokens <= 0) ||
    transformerEvaluation.samples <= 0 || !Number.isFinite(transformerEvaluation.perplexity)) {
  throw new Error("El Transformer BPE no completó evaluación y generación en 30 idiomas y 97 variantes.");
}
const motTransformerSamplesByLanguage =
  transformerTrainingSourceCoverage.bySource["multilingual-open-text-mot"]?.samplesByLanguage ?? {};
if (motDocuments.length > 0 && motTargetLanguages.some(language => !(motTransformerSamplesByLanguage[language] > 0))) {
  throw new Error("MOT fue admitido, pero algún idioma no aportó muestras reales al optimizador Transformer BPE.");
}
const motModelSamplesByLanguage = motDocuments.length > 0
  ? Object.fromEntries(motTargetLanguages.map(language => [language, {
      bpeMlp: motMlpSamplesByLanguage[language],
      transformer: motTransformerSamplesByLanguage[language]
    }]))
  : {};
function summarizeVariantEvaluationDepth(groups, minimumSamples = 32) {
  const values = Object.values(groups);
  const counts = values.map(item => item.samples).sort((a, b) => a - b);
  return {
    groups: values.length,
    minimumSamples: counts[0] ?? 0,
    medianSamples: counts.length ? counts[Math.floor(counts.length / 2)] : 0,
    maximumSamples: counts.at(-1) ?? 0,
    groupsAtOrAboveMinimum: counts.filter(count => count >= minimumSamples).length,
    requiredMinimumSamples: minimumSamples,
    adequate: values.length === 97 && counts.every(count => count >= minimumSamples)
  };
}
const mlpCalibrationVariantDepth = summarizeVariantEvaluationDepth(subwordCalibrationByVariant);
const transformerCalibrationVariantDepth = summarizeVariantEvaluationDepth(transformerCalibrationByVariant);
const mlpHeldOutVariantDepth = summarizeVariantEvaluationDepth(subwordHeldOutByVariant);
const transformerHeldOutVariantDepth = summarizeVariantEvaluationDepth(transformerHeldOutByVariant);


const transformerTrainingEvidence = {
  status: "trained-and-evaluated-experimental-bpe-transformer",
  modelVersion: transformerModel.version,
  architecture: transformerModel.architecture,
  tokenizerVersion: transformerModel.tokenizerVersion,
  trainingDocuments: transformerModel.training.documents,
  trainingDocumentCapPerLanguage: subwordTrainingDocumentCapPerLanguage,
  trainingSamples: transformerModel.training.samples,
  trainingSamplesByLanguage: transformerModel.training.samplesByLanguage,
  trainingSamplesBySource: transformerModel.training.samplesBySource,
  requiredExternalSourceSamples: transformerExternalSourceSamples,
  trainingSamplesBySourceFamily: transformerModel.training.samplesBySourceFamily ?? null,
  trainingSamplesByLocale: transformerModel.training.samplesByLocale,
  trainingSamplesByLocaleAndSource: transformerModel.training.samplesByLocaleAndSource,
  trainingSamplesByLocaleAndSourceFamily: transformerModel.training.samplesByLocaleAndSourceFamily ?? null,
  sourceFamilyBalancing: transformerModel.training.sourceFamilyBalancing === true,
  samplingStrategy: transformerModel.training.samplingStrategy,
  trainingSourceLocaleCoverage: transformerTrainingSourceCoverage,
  trainingLanguages: transformerModel.training.languages.length,
  trainingVariants: transformerModel.training.variants.length,
  config: transformerModel.config,
  checkpointingEnabled: transformerModel.training.checkpointingEnabled === true,
  resumedFromEpoch: transformerModel.training.resumedFromEpoch ?? 0,
  completedEpochs: transformerModel.training.completedEpochs ?? transformerModel.training.epochs,
  checkpointFingerprint: transformerModel.training.checkpointFingerprint ?? null,
  lossByEpoch: transformerModel.training.lossByEpoch,
  evaluation: transformerEvaluation,
  calibrationByLanguage: transformerCalibrationByLanguage,
  calibrationByVariant: transformerCalibrationByVariant,
  heldOutByLanguage: transformerHeldOutByLanguage,
  heldOutByVariant: transformerHeldOutByVariant,
  calibrationVariantEvaluationDepth: transformerCalibrationVariantDepth,
  heldOutVariantEvaluationDepth: transformerHeldOutVariantDepth,
  generationChecks: transformerGenerationChecks,
  selectedForProduction: false
};
const subwordTrainingEvidence = {
  status: "trained-and-evaluated-experimental-bpe-neural-model",
  modelVersion: subwordModel.version,
  architecture: subwordModel.architecture,
  tokenizerVersion: subwordModel.tokenizerVersion,
  trainingDocuments: subwordModel.training.documents,
  trainingDocumentCapPerLanguage: subwordTrainingDocumentCapPerLanguage,
  trainingSamples: subwordModel.training.samples,
  trainingSamplesByLanguage: subwordModel.training.samplesByLanguage,
  trainingSamplesBySource: subwordModel.training.samplesBySource,
  requiredExternalSourceSamples: subwordExternalSourceSamples,
  trainingSamplesBySourceFamily: subwordModel.training.samplesBySourceFamily ?? null,
  trainingSamplesByLocale: subwordModel.training.samplesByLocale,
  trainingSamplesByLocaleAndSource: subwordModel.training.samplesByLocaleAndSource,
  trainingSamplesByLocaleAndSourceFamily: subwordModel.training.samplesByLocaleAndSourceFamily ?? null,
  sourceFamilyBalancing: subwordModel.training.sourceFamilyBalancing === true,
  samplingStrategy: subwordModel.training.samplingStrategy,
  trainingSourceLocaleCoverage: subwordTrainingSourceCoverage,
  trainingLanguages: subwordModel.training.languages.length,
  trainingVariants: subwordModel.training.variants.length,
  config: subwordModel.config,
  checkpointingEnabled: subwordModel.training.checkpointingEnabled === true,
  resumedFromEpoch: subwordModel.training.resumedFromEpoch ?? 0,
  completedEpochs: subwordModel.training.completedEpochs ?? subwordModel.training.epochs,
  checkpointFingerprint: subwordModel.training.checkpointFingerprint ?? null,
  lossByEpoch: subwordModel.training.lossByEpoch,
  evaluation: subwordEvaluation,
  calibrationByLanguage: subwordCalibrationByLanguage,
  calibrationByVariant: subwordCalibrationByVariant,
  heldOutByLanguage: subwordHeldOutByLanguage,
  heldOutByVariant: subwordHeldOutByVariant,
  calibrationVariantEvaluationDepth: mlpCalibrationVariantDepth,
  heldOutVariantEvaluationDepth: mlpHeldOutVariantDepth,
  macroCalibrationByLanguage: subwordMacro(subwordCalibrationByLanguage),
  macroCalibrationByVariant: subwordMacro(subwordCalibrationByVariant),
  macroHeldOutByLanguage: subwordMacro(subwordHeldOutByLanguage),
  macroHeldOutByVariant: subwordMacro(subwordHeldOutByVariant),
  generationChecks: subwordGenerationChecks,
  selectedForProduction: false
};


const transformerMacroCalibrationByLanguage = subwordMacro(transformerCalibrationByLanguage);
const transformerMacroCalibrationByVariant = subwordMacro(transformerCalibrationByVariant);
const subwordMlpMacroCalibrationByLanguage = subwordMacro(subwordCalibrationByLanguage);
const subwordMlpMacroCalibrationByVariant = subwordMacro(subwordCalibrationByVariant);
const transformerVariantDeltas = Object.entries(transformerCalibrationByVariant).map(([variant, metric]) =>
  metric.crossEntropy - subwordCalibrationByVariant[variant].crossEntropy);
const transformerRegressions = transformerVariantDeltas.filter(delta => delta > 0.02);
const transformerWorstCount = Math.max(1, Math.ceil(transformerVariantDeltas.length * 0.1));
const transformerWorstDecile = Object.values(transformerCalibrationByVariant)
  .map(metric => metric.crossEntropy).sort((a, b) => b - a).slice(0, transformerWorstCount)
  .reduce((sum, value) => sum + value, 0) / transformerWorstCount;
const mlpWorstDecile = Object.values(subwordCalibrationByVariant)
  .map(metric => metric.crossEntropy).sort((a, b) => b - a).slice(0, transformerWorstCount)
  .reduce((sum, value) => sum + value, 0) / transformerWorstCount;
const transformerRegressionRate = transformerRegressions.length / Math.max(1, transformerVariantDeltas.length);
const transformerMaxRegression = Math.max(0, ...transformerVariantDeltas);
const transformerRobustEligible = transformerCalibrationVariantDepth.adequate &&
  transformerRegressionRate <= 0.2 && transformerMaxRegression <= 0.25 &&
  transformerWorstDecile <= mlpWorstDecile + 0.1;
const mlpCalibrationScore = (subwordMlpMacroCalibrationByLanguage.meanCrossEntropy +
  subwordMlpMacroCalibrationByVariant.meanCrossEntropy) / 2;
const transformerCalibrationScore = (transformerMacroCalibrationByLanguage.meanCrossEntropy +
  transformerMacroCalibrationByVariant.meanCrossEntropy) / 2;
const selectedBpeCandidateId = transformerRobustEligible && transformerCalibrationScore < mlpCalibrationScore
  ? "bpe-transformer" : "bpe-mlp";
const subwordCandidateSelection = {
  objective: "lowest equal-weight mean calibration cross-entropy over 30 languages and 97 variants, with a per-variant regression gate against BPE-MLP; held-out test is never used for selection",
  commonTrainingSamples: subwordModel.training.samples,
  commonBaseLanguageSamples: subwordModel.training.samplesByLanguage,
  commonSourceSamples: subwordModel.training.samplesBySource,
  commonLocaleSourceSamples: subwordModel.training.samplesByLocaleAndSource,
  calibrationVariantEvaluationDepth: transformerCalibrationVariantDepth,
  minimumVariantEvaluationSamples: 32,
  sameSampleBudgetVerified: subwordModel.training.samples === transformerModel.training.samples &&
    JSON.stringify(subwordModel.training.samplesByLanguage) === JSON.stringify(transformerModel.training.samplesByLanguage) &&
    JSON.stringify(subwordModel.training.samplesBySource) === JSON.stringify(transformerModel.training.samplesBySource) &&
    JSON.stringify(subwordModel.training.samplesByLocale) === JSON.stringify(transformerModel.training.samplesByLocale) &&
    JSON.stringify(subwordModel.training.samplesByLocaleAndSource) === JSON.stringify(transformerModel.training.samplesByLocaleAndSource),
  equalBaseLanguageTrainingBudget: Object.keys(subwordModel.training.samplesByLanguage).length === 30 &&
    Object.keys(transformerModel.training.samplesByLanguage).length === 30 &&
    new Set(Object.values(subwordModel.training.samplesByLanguage)).size === 1 &&
    new Set(Object.values(transformerModel.training.samplesByLanguage)).size === 1,
  completeLocaleTrainingCoverage: Object.keys(subwordModel.training.samplesByLocale).length === 97 &&
    Object.keys(transformerModel.training.samplesByLocale).length === 97 &&
    Object.values(subwordModel.training.samplesByLocale).every(count => count > 0) &&
    Object.values(transformerModel.training.samplesByLocale).every(count => count > 0),
  bpeMlp: {
    calibrationScore: mlpCalibrationScore,
    macroByLanguage: subwordMlpMacroCalibrationByLanguage,
    macroByVariant: subwordMlpMacroCalibrationByVariant
  },
  transformer: {
    calibrationScore: transformerCalibrationScore,
    calibrationVariantEvaluationDepth: transformerCalibrationVariantDepth,
    macroByLanguage: transformerMacroCalibrationByLanguage,
    macroByVariant: transformerMacroCalibrationByVariant,
    variantRegressionCount: transformerRegressions.length,
    variantRegressionRate: transformerRegressionRate,
    maxVariantRegression: transformerMaxRegression,
    worstDecileCrossEntropy: transformerWorstDecile,
    baselineWorstDecileCrossEntropy: mlpWorstDecile,
    robustEligible: transformerRobustEligible
  },
  selectedCandidateId: selectedBpeCandidateId,
  selectedForProduction: false
};
if (!subwordCandidateSelection.sameSampleBudgetVerified ||
    !subwordCandidateSelection.equalBaseLanguageTrainingBudget ||
    !subwordCandidateSelection.completeLocaleTrainingCoverage ||
    Object.keys(subwordCalibrationByLanguage).length !== 30 ||
    Object.keys(subwordCalibrationByVariant).length !== 97 ||
    Object.keys(transformerCalibrationByLanguage).length !== 30 ||
    Object.keys(transformerCalibrationByVariant).length !== 97) {
  throw new Error("La comparación BPE-MLP/Transformer requiere muestras comunes y calibración completa en 30 idiomas y 97 variantes.");
}
const selectedBpeCheckpoint = selectedBpeCandidateId === "bpe-transformer"
  ? serializeNeuralSubwordTransformer(transformerModel)
  : serializeNeuralSubwordLanguageModel(subwordModel);

function evaluateGroups(modelToEvaluate, documents, keyFor, maxSamples) {
  const groups = new Map();
  for (const document of documents) {
    const key = keyFor(document);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(document);
  }
  return Object.fromEntries([...groups].sort((a, b) => a[0].localeCompare(b[0])).map(([key, group]) =>
    [key, evaluateNeuralCharacterLanguageModel(modelToEvaluate, group, { maxSamples, perDocumentLimit: 64 })]));
}
function macroEvaluation(groups) {
  const values = Object.values(groups);
  return {
    groups: values.length,
    meanCrossEntropy: values.reduce((sum, item) => sum + item.crossEntropy, 0) / Math.max(1, values.length),
    meanPerplexity: values.reduce((sum, item) => sum + item.perplexity, 0) / Math.max(1, values.length),
    meanNextCharacterAccuracy: values.reduce((sum, item) => sum + item.nextCharacterAccuracy, 0) / Math.max(1, values.length),
    meanUnknownTargetRate: values.reduce((sum, item) => sum + item.unknownTargets / Math.max(1, item.samples), 0) / Math.max(1, values.length)
  };
}
const candidateConfigs = [
  {
    // Legacy exact-locale sampler: retained as the same-corpus, same-seed reference.
    candidateId: "expanded-sample-budget-v0.3",
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 16, contextLength: 8, epochs: 2,
    learningRate: 0.035, maxSamples: 48000, perDocumentLimit: 96, perLocaleSampleLimit: 512, seed: 30120826
  },
  {
    // The 96k budget is the routine challenger, including DATA-77-only runs:
    // the measured corpus supplied 94,175 real samples and improved held-out bits/byte.
    candidateId: "expanded-external-feed-v0.5",
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 16, contextLength: 8, epochs: 2,
    learningRate: 0.035, maxSamples: 96000, perDocumentLimit: 96, perLocaleSampleLimit: 1024, seed: 30120826
  }
];
// Keep the equal-base-language sampler available as an explicit research ablation.
// On the current corpus it failed the exact-variant robustness gate (47/97 regressions),
// so it must not displace the measured robust candidate in every routine training run.
if (process.env.DATA30_RUN_EQUAL_BASE_LANGUAGE_ABLATION === "1") {
  candidateConfigs.push({
    candidateId: "equal-base-language-sample-budget-v0.8",
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 16, contextLength: 8, epochs: 2,
    learningRate: 0.035, maxSamples: 48000, perDocumentLimit: 96,
    perLocaleSampleLimit: 1024, perLanguageSampleLimit: 1600,
    samplingStrategy: "round-robin-by-base-language-exact-locale-and-source-v3",
    seed: 30120826
  });
}
if (tatoebaDocuments.length > 0 || externalDocuments.length > 0 ||
    motDocuments.length > 0 || indicDocuments.length > 0) {
  candidateConfigs.push({
    // Same model capacity, sample ceiling, seed and learning schedule as v0.5.
    // Only quota allocation changes: all AREA2 originals share one family;
    // admitted external corpora share the other while retaining source IDs.
    candidateId: "family-balanced-external-feed-v1.0",
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 16, contextLength: 8, epochs: 2,
    learningRate: 0.035, maxSamples: 96000, perDocumentLimit: 96,
    perLocaleSampleLimit: 1024,
    samplingStrategy: "round-robin-by-base-language-and-source-family-across-variants-v5",
    seed: 30120826
  });
  candidateConfigs.push({
    // v1.1 keeps v1.0's per-family variant pooling, but uses each language's
    // available samples up to its own 96k/30 ceiling instead of truncating all
    // 30 languages to the minimum-data language's count.
    candidateId: "family-balanced-external-feed-v1.1",
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 16, contextLength: 8, epochs: 2,
    learningRate: 0.035, maxSamples: 96000, perDocumentLimit: 96,
    perLocaleSampleLimit: 1024, perLanguageSampleLimit: 3200,
    samplingStrategy: "round-robin-by-base-language-family-with-available-sample-cap-v6",
    seed: 30120826
  });
  candidateConfigs.push({
    // Intermediate external-data dose: preserve the exact same architecture,
    // learning rate, epochs, seed and v6 sampler, but cap each base language
    // at 1,600 samples (half of v1.1's 3,200). This tests whether the
    // 11.6k-external-sample regression was caused by excessive source exposure.
    candidateId: "family-balanced-external-feed-dose-v1.3",
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 16, contextLength: 8, epochs: 2,
    learningRate: 0.035, maxSamples: 96000, perDocumentLimit: 96,
    perLocaleSampleLimit: 1024, perLanguageSampleLimit: 1600,
    samplingStrategy: "round-robin-by-base-language-family-with-available-sample-cap-v6",
    seed: 30120826
  });
  candidateConfigs.push({
    // Same full per-language budget, architecture, seed and optimizer as v1.1;
    // only the family schedule changes to 1 licensed-external : 9 originals.
    // This tests a lower external dose without discarding available training data.
    candidateId: "family-balanced-external-weighted-dose-v1.4",
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 16, contextLength: 8, epochs: 2,
    learningRate: 0.035, maxSamples: 96000, perDocumentLimit: 96,
    perLocaleSampleLimit: 1024, perLanguageSampleLimit: 3200,
    samplingStrategy: "round-robin-by-base-language-family-weighted-1-to-9-v7",
    seed: 30120826
  });
  candidateConfigs.push({
    // Paired architecture probe: exactly v1.1's family-balanced sample
    // distribution and schedule, with v0.7's doubled embedding/hidden widths.
    candidateId: "family-balanced-external-feed-capacity-v0.9",
    maxVocabulary: 4096, embeddingSize: 16, hiddenSize: 32, contextLength: 8, epochs: 2,
    learningRate: 0.035, maxSamples: 96000, perDocumentLimit: 96,
    perLocaleSampleLimit: 1024, perLanguageSampleLimit: 3200,
    samplingStrategy: "round-robin-by-base-language-family-with-available-sample-cap-v6",
    seed: 30120826
  });
  candidateConfigs.push({
    // Optimization-schedule ablation paired with v1.1: same architecture,
    // documents, source-family quotas, sample ceiling and seed; only the
    // learning rate is reduced to test whether v1.1's variant regressions
    // are caused by overly aggressive parameter updates.
    candidateId: "family-balanced-external-feed-lr-0.02-v1.2",
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 16, contextLength: 8, epochs: 2,
    learningRate: 0.02, maxSamples: 96000, perDocumentLimit: 96,
    perLocaleSampleLimit: 1024, perLanguageSampleLimit: 3200,
    samplingStrategy: "round-robin-by-base-language-family-with-available-sample-cap-v6",
    seed: 30120826
  });
}
if (shouldRunNeuralCapacityCandidate({ tatoebaDocuments, externalDocuments, motDocuments, indicDocuments })) {
  candidateConfigs.push({
    // Architectural capacity probe paired with v0.5: same documents, tokenizer,
    // exact sample limits, seed, epochs, learning rate and sampling strategy.
    candidateId: "expanded-external-feed-capacity-v0.7",
    maxVocabulary: 4096, embeddingSize: 16, hiddenSize: 32, contextLength: 8, epochs: 2,
    learningRate: 0.035, maxSamples: 96000, perDocumentLimit: 96, perLocaleSampleLimit: 1024, seed: 30120826
  });
}
const candidateResults = [];
for (const config of candidateConfigs) {
  const { candidateId, ...trainingConfig } = config;
  const priorCheckpoint = neuralCheckpointStore.load(candidateId);
  const candidateModel = trainNeuralCharacterLanguageModel(neuralTrainingDocuments, {
    ...trainingConfig,
    checkpointId: candidateId,
    resumeCheckpoint: priorCheckpoint,
    onEpochCheckpoint: checkpoint => { neuralCheckpointStore.save(candidateId, checkpoint); reportTrainingEpoch(candidateId, checkpoint); }
  });
  if (candidateModel.training.samplingStrategy === "round-robin-by-base-language-exact-locale-and-source-v3" ||
      candidateModel.training.samplingStrategy === "round-robin-by-base-language-and-source-family-across-variants-v5") {
    const languageCounts = Object.values(candidateModel.training.samplesByLanguage ?? {});
    if (Object.keys(candidateModel.training.samplesByLanguage ?? {}).length !== 30 ||
        new Set(languageCounts).size !== 1 ||
        languageCounts.reduce((sum, count) => sum + count, 0) !== candidateModel.training.samples) {
      throw new Error("El candidato v3/v5 debe consumir el mismo número de muestras por cada uno de los 30 idiomas base.");
    }
  }
  if (candidateModel.training.samplingStrategy === "round-robin-by-base-language-family-with-available-sample-cap-v6" ||
      candidateModel.training.samplingStrategy === "round-robin-by-base-language-family-weighted-1-to-9-v7") {
    const languageCounts = Object.values(candidateModel.training.samplesByLanguage ?? {});
    const languageCeiling = Math.min(
      Math.floor(trainingConfig.maxSamples / 30),
      trainingConfig.perLanguageSampleLimit ?? trainingConfig.maxSamples
    );
    if (Object.keys(candidateModel.training.samplesByLanguage ?? {}).length !== 30 ||
        languageCounts.some(count => !Number.isSafeInteger(count) || count < 1 || count > languageCeiling) ||
        languageCounts.reduce((sum, count) => sum + count, 0) !== candidateModel.training.samples ||
        candidateModel.training.samples > trainingConfig.maxSamples) {
      throw new Error("El candidato v6 debe cubrir los 30 idiomas dentro de su tope por idioma y presupuesto global.");
    }
  }
  if (candidateModel.training.samplingStrategy === "round-robin-by-base-language-and-source-family-across-variants-v5" ||
      candidateModel.training.samplingStrategy === "round-robin-by-base-language-family-with-available-sample-cap-v6" ||
      candidateModel.training.samplingStrategy === "round-robin-by-base-language-family-weighted-1-to-9-v7") {
    const familyCounts = candidateModel.training.samplesBySourceFamily ?? {};
    if (!(familyCounts["project-original"] > 0) || !(familyCounts["licensed-external"] > 0)) {
      throw new Error("El muestreador por familias debe consumir originales y datos externos autorizados.");
    }
    const requiredExternalSources = new Set([
      ...tatoebaDocuments, ...externalDocuments, ...motDocuments, ...indicDocuments
    ].filter(item => neuralTrainingDocuments.includes(item)).map(item => item.sourceId));
    const missingExternalSources = [...requiredExternalSources]
      .filter(sourceId => !(candidateModel.training.samplesBySource?.[sourceId] > 0));
    if (missingExternalSources.length > 0) {
      throw new Error("El muestreador por familias omitió fuentes externas admitidas: " +
        missingExternalSources.join(", "));
    }
    const familyAvailabilityByLocale = new Map();
    for (const document of neuralTrainingDocuments) {
      const locale = document.language + "/" + document.variant;
      if (!familyAvailabilityByLocale.has(locale)) familyAvailabilityByLocale.set(locale, new Set());
      familyAvailabilityByLocale.get(locale).add(getNeuralCharacterSourceFamily(document.sourceId));
    }
    let localesWithBothFamilies = 0;
    for (const [locale, availableFamilies] of familyAvailabilityByLocale) {
      if (!availableFamilies.has("project-original") || !availableFamilies.has("licensed-external")) continue;
      const sampledFamilies = new Set(Object.entries(candidateModel.training.samplesByLocaleAndSource ?? {})
        .filter(([key, count]) => key.startsWith(locale + "|") && count > 0)
        .map(([key]) => getNeuralCharacterSourceFamily(key.slice(locale.length + 1))));
      if (!sampledFamilies.has("project-original") || !sampledFamilies.has("licensed-external")) {
        throw new Error("Una variante con ambas familias disponibles no recibió muestras de ambas: " + locale);
      }
      localesWithBothFamilies += 1;
    }
    if (localesWithBothFamilies === 0) {
      throw new Error("No se verificó ninguna variante con datos originales y externos simultáneos.");
    }
    candidateModel.training.sourceFamilyCoverage = {
      localesWithBothFamilies,
      verified: true
    };
  }
  const calibrationByLanguage = evaluateGroups(candidateModel, calibrationDocuments, item => item.language, 128);
  const calibrationByVariant = evaluateGroups(candidateModel, calibrationDocuments, item => item.variant, 64);
  if (Object.keys(calibrationByLanguage).length !== 30 || Object.keys(calibrationByVariant).length !== 97 ||
      [...Object.values(calibrationByLanguage), ...Object.values(calibrationByVariant)].some(item =>
        item.samples <= 0 || !Number.isFinite(item.crossEntropy) || !Number.isFinite(item.perplexity) ||
        !Number.isFinite(item.nextCharacterAccuracy))) {
    throw new Error("La calibración autoregresiva debe cubrir 30 idiomas y 97 variantes con métricas finitas y muestras positivas.");
  }
  const languageMacro = macroEvaluation(calibrationByLanguage);
  const variantMacro = macroEvaluation(calibrationByVariant);
  const score = {
    macroCrossEntropy: (languageMacro.meanCrossEntropy + variantMacro.meanCrossEntropy) / 2,
    macroUnknownTargetRate: (languageMacro.meanUnknownTargetRate + variantMacro.meanUnknownTargetRate) / 2,
    macroNextCharacterAccuracy: (languageMacro.meanNextCharacterAccuracy + variantMacro.meanNextCharacterAccuracy) / 2
  };
  candidateResults.push({
    candidateId, config: trainingConfig, model: candidateModel, score,
    calibrationByLanguage, calibrationByVariant, languageMacro, variantMacro
  });
}
const baselineCandidate = candidateResults.find(item => item.candidateId === "expanded-sample-budget-v0.3");
if (!baselineCandidate) throw new Error("Falta el candidato de referencia obligatorio.");
const capacityCandidate = candidateResults.find(item =>
  item.candidateId === "expanded-external-feed-capacity-v0.7");
if (capacityCandidate) {
  const sampleMap = value => JSON.stringify(Object.fromEntries(
    Object.entries(value ?? {}).sort(([left], [right]) => left.localeCompare(right))
  ));
  const standardCandidate = candidateResults.find(item =>
    item.candidateId === "expanded-external-feed-v0.5");
  const pairedDistributionVerified = Boolean(standardCandidate) &&
    capacityCandidate.model.training.samples === standardCandidate.model.training.samples &&
    sampleMap(capacityCandidate.model.training.samplesBySource) === sampleMap(standardCandidate.model.training.samplesBySource) &&
    sampleMap(capacityCandidate.model.training.samplesByLocale) === sampleMap(standardCandidate.model.training.samplesByLocale) &&
    sampleMap(capacityCandidate.model.training.samplesByLocaleAndSource) ===
      sampleMap(standardCandidate.model.training.samplesByLocaleAndSource);
  capacityCandidate.pairedTrainingDistributionVerified = pairedDistributionVerified;
  if (!pairedDistributionVerified) {
    throw new Error("La prueba de capacidad requiere muestras y distribución exactas iguales a expanded-external-feed-v0.5.");
  }
}
const familyBalancedScheduleCandidate = candidateResults.find(item =>
  item.candidateId === "family-balanced-external-feed-lr-0.02-v1.2");
if (familyBalancedScheduleCandidate) {
  const familyBalancedReference = candidateResults.find(item =>
    item.candidateId === "family-balanced-external-feed-v1.1");
  const pairedDistributionVerified = Boolean(familyBalancedReference) &&
    hasSameNeuralTrainingSampleDistribution(
      familyBalancedScheduleCandidate.model.training,
      familyBalancedReference.model.training
    );
  familyBalancedScheduleCandidate.pairedTrainingDistributionVerified = pairedDistributionVerified;
  if (!pairedDistributionVerified) {
    throw new Error("La ablación de tasa de aprendizaje v1.2 requiere exactamente la misma distribución de muestras que family-balanced-external-feed-v1.1.");
  }
}
const familyBalancedCapacityCandidate = candidateResults.find(item =>
  item.candidateId === "family-balanced-external-feed-capacity-v0.9");
if (familyBalancedCapacityCandidate) {
  const familyBalancedReference = candidateResults.find(item =>
    item.candidateId === "family-balanced-external-feed-v1.1");
  const pairedDistributionVerified = Boolean(familyBalancedReference) &&
    hasSameNeuralTrainingSampleDistribution(
      familyBalancedCapacityCandidate.model.training,
      familyBalancedReference.model.training
    );
  familyBalancedCapacityCandidate.pairedTrainingDistributionVerified = pairedDistributionVerified;
  if (!pairedDistributionVerified) {
    throw new Error("La prueba de capacidad v0.9 requiere la misma distribución exacta que family-balanced-external-feed-v1.1.");
  }
}
const intermediateDoseCandidate = candidateResults.find(item =>
  item.candidateId === "family-balanced-external-feed-dose-v1.3");
if (intermediateDoseCandidate) {
  intermediateDoseCandidate.sampleDoseVerification = verifyIntermediateExternalDose(
    intermediateDoseCandidate.model.training,
    { expectedLanguages: 30, expectedLanguageCodes: expectedLanguages, perLanguageSampleLimit: 1600, globalSampleLimit: 48000 }
  );
}
const baselineVariantLoss = baselineCandidate.calibrationByVariant;
for (const candidate of candidateResults) {
  const deltas = Object.entries(candidate.calibrationByVariant).map(([variant, metric]) =>
    metric.crossEntropy - baselineVariantLoss[variant].crossEntropy);
  const regressed = deltas.filter(delta => delta > 0.02);
  const worstCount = Math.max(1, Math.ceil(deltas.length * 0.1));
  const worstDecileCrossEntropy = Object.values(candidate.calibrationByVariant)
    .map(metric => metric.crossEntropy).sort((a, b) => b - a).slice(0, worstCount)
    .reduce((sum, value) => sum + value, 0) / worstCount;
  const baselineWorstDecileCrossEntropy = Object.values(baselineVariantLoss)
    .map(metric => metric.crossEntropy).sort((a, b) => b - a).slice(0, worstCount)
    .reduce((sum, value) => sum + value, 0) / worstCount;
  const macroNextCharacterAccuracyDelta =
    candidate.score.macroNextCharacterAccuracy - baselineCandidate.score.macroNextCharacterAccuracy;
  candidate.robustCalibration = {
    variantsCompared: deltas.length,
    variantRegressionCountVsBaseline: regressed.length,
    variantRegressionRateVsBaseline: regressed.length / Math.max(1, deltas.length),
    maxVariantRegressionVsBaseline: Math.max(0, ...deltas),
    worstDecileCrossEntropy,
    baselineWorstDecileCrossEntropy,
    macroNextCharacterAccuracyDelta,
    maxAllowedVariantRegressionRate: 0.2,
    maxAllowedSingleVariantRegression: 0.25,
    maxAllowedWorstDecileRegression: 0.1,
    maxAllowedMacroNextCharacterAccuracyRegression: 0.01,
    robustEligible: candidate.candidateId === "expanded-sample-budget-v0.3" ||
      (regressed.length / Math.max(1, deltas.length) <= 0.2 &&
       Math.max(0, ...deltas) <= 0.25 &&
       worstDecileCrossEntropy <= baselineWorstDecileCrossEntropy + 0.1 &&
       macroNextCharacterAccuracyDelta >= -0.01)
  };
}
candidateResults.sort((left, right) =>
  Number(right.robustCalibration.robustEligible) - Number(left.robustCalibration.robustEligible) ||
  left.score.macroCrossEntropy - right.score.macroCrossEntropy ||
  left.score.macroUnknownTargetRate - right.score.macroUnknownTargetRate ||
  right.score.macroNextCharacterAccuracy - left.score.macroNextCharacterAccuracy ||
  left.candidateId.localeCompare(right.candidateId)
);
const selectedCandidate = candidateResults[0];
const model = selectedCandidate.model;
const indicCharacterSamples = indicRequested
  ? assertIndicCorpTrainingSamples(model.training, "autoregressive character LM")
  : { samples: 0, byLanguage: emptyIndicLanguageCounts() };
const sampledSourceIds = new Set(Object.keys(model.training.samplesBySource ?? {}));
if (tatoebaDocuments.length > 0 && !sampledSourceIds.has("tatoeba-cc0")) {
  throw new Error("Tatoeba fue admitido pero no aportó ninguna muestra al entrenamiento del LM.");
}
if (externalDocuments.length > 0 && !sampledSourceIds.has("wikimedia-wikisource")) {
  throw new Error("Wikisource fue admitido pero no aportó ninguna muestra al entrenamiento del LM.");
}
if (motDocuments.length > 0 && !(model.training.samplesBySource["multilingual-open-text-mot"] > 0)) {
  throw new Error("MOT fue admitido pero no aportó muestras reales al modelo autoregresivo de caracteres.");
}
const motCharacterSamplesByLocale = motDocuments.length > 0
  ? Object.fromEntries(Object.entries(model.training.samplesByLocaleAndSource ?? {})
      .filter(([key]) =>
        key.endsWith("|multilingual-open-text-mot") &&
        motTargetLanguages.some(language => key.startsWith(`${language}/`))
      )
      .sort(([left], [right]) => left.localeCompare(right)))
  : {};
const motCharacterSamplesByLanguage = motDocuments.length > 0
  ? Object.fromEntries(motTargetLanguages.map(language => [
      language,
      Object.entries(motCharacterSamplesByLocale)
        .filter(([key]) => key.startsWith(`${language}/`))
        .reduce((sum, [, count]) => sum + count, 0)
    ]))
  : {};
const motCharacterSamplesTotal = Object.values(motCharacterSamplesByLanguage)
  .reduce((sum, count) => sum + count, 0);
if (motDocuments.length > 0 &&
    motTargetLanguages.some(language => !(motCharacterSamplesByLanguage[language] > 0))) {
  throw new Error("MOT fue admitido, pero algún idioma no aportó muestras al optimizador autoregresivo de caracteres.");
}
const calibrationByLanguage = selectedCandidate.calibrationByLanguage;
const calibrationByVariant = selectedCandidate.calibrationByVariant;
// Evaluate every calibrated candidate on the held-out test only after selection.
 // These test metrics are reported for generalization comparison and never feed candidate selection.
const heldOutCandidateResults = candidateResults.map(candidate => {
  const overall = evaluateNeuralCharacterLanguageModel(candidate.model, heldOut, { maxSamples: 5000, perDocumentLimit: 96 });
  const byLanguage = evaluateGroups(candidate.model, heldOut, item => item.language, 128);
  const byVariant = evaluateGroups(candidate.model, heldOut, item => item.variant, 64);
  return {
    candidateId: candidate.candidateId,
    overall,
    byLanguage,
    byVariant,
    macroByLanguage: macroEvaluation(byLanguage),
    macroByVariant: macroEvaluation(byVariant),
    vocabularySize: candidate.model.vocabularySize,
    vocabularyCoverageByLanguage: summarizeNeuralCharacterVocabularyCoverage(candidate.model, heldOut),
    vocabularyCoverageByVariant: Object.fromEntries(
      Object.entries(summarizeNeuralCharacterVocabularyCoverage(candidate.model, heldOut))
        .filter(([key]) => key.includes("/"))
    )
  };
});
const selectedHeldOut = heldOutCandidateResults.find(item => item.candidateId === selectedCandidate.candidateId);
const supplementHeldOutEvaluation = supplementHeldOutDocuments.length > 0 ? {
  documents: supplementHeldOutDocuments.length,
  overall: evaluateNeuralCharacterLanguageModel(model, supplementHeldOutDocuments, {
    maxSamples: 5000, perDocumentLimit: 96
  }),
  byLanguage: evaluateGroups(model, supplementHeldOutDocuments, item => item.language, 128),
  byVariant: evaluateGroups(model, supplementHeldOutDocuments, item => item.variant, 64),
  macroByLanguage: macroEvaluation(
    evaluateGroups(model, supplementHeldOutDocuments, item => item.language, 128)
  ),
  macroByVariant: macroEvaluation(
    evaluateGroups(model, supplementHeldOutDocuments, item => item.variant, 64)
  )
} : null;
if (supplementHeldOutEvaluation &&
    (!Number.isFinite(supplementHeldOutEvaluation.overall.crossEntropy) ||
      supplementHeldOutEvaluation.overall.samples <= 0)) {
  throw new Error("La evaluación supplement held-out no produjo métricas válidas.");
}
const evaluation = selectedHeldOut.overall;
const evaluationByLanguage = selectedHeldOut.byLanguage;
const evaluationByVariant = selectedHeldOut.byVariant;
let indicSourceAblation = null;
if (indicRequested) {
  // Controlled source ablation: identical selected hyperparameters and held-out
  // DATA-77 set; only the IndicCorpV2 training documents are removed.
  // The held-out test is used for measurement only, never for model selection.
  const controlTrainingDocuments = neuralTrainingDocuments.filter(item =>
    item.sourceId !== INDICCORP_V2_SOURCE_ID
  );
  const controlLanguages = new Set(controlTrainingDocuments.map(item => item.language));
  const controlVariants = new Set(controlTrainingDocuments.map(item => item.variant));
  if (controlLanguages.size !== 30 || controlVariants.size !== 97) {
    throw new Error("IndicCorp ablation control no conserva cobertura base de 30 idiomas y 97 variantes.");
  }
  const controlCheckpointId = "indiccorp-v2-ablation-without-source";
  const priorControlCheckpoint = neuralCheckpointStore.load(controlCheckpointId);
  const controlModel = trainNeuralCharacterLanguageModel(
    controlTrainingDocuments, {
      ...selectedCandidate.config,
      checkpointId: controlCheckpointId,
      resumeCheckpoint: priorControlCheckpoint,
      onEpochCheckpoint: checkpoint => { neuralCheckpointStore.save(controlCheckpointId, checkpoint); reportTrainingEpoch("indiccorp-ablation-control", checkpoint); }
    }
  );
  const controlEvaluation = evaluateNeuralCharacterLanguageModel(controlModel, heldOut, {
    maxSamples: 5000, perDocumentLimit: 96
  });
  const controlByLanguage = evaluateGroups(controlModel, heldOut, item => item.language, 128);
  const controlByVariant = evaluateGroups(controlModel, heldOut, item => item.variant, 64);
  const fullLanguageMacro = macroEvaluation(evaluationByLanguage);
  const controlLanguageMacro = macroEvaluation(controlByLanguage);
  const targetLanguages = ["bn", "hi", "ta", "ur"];
  const targetLanguageDeltas = Object.fromEntries(targetLanguages.map(language => {
    const withIndic = evaluationByLanguage[language];
    const withoutIndic = controlByLanguage[language];
    return [language, {
      withIndic: {
        samples: withIndic.samples,
        crossEntropy: withIndic.crossEntropy,
        bitsPerByte: withIndic.bitsPerByte,
        nextCharacterAccuracy: withIndic.nextCharacterAccuracy
      },
      withoutIndic: {
        samples: withoutIndic.samples,
        crossEntropy: withoutIndic.crossEntropy,
        bitsPerByte: withoutIndic.bitsPerByte,
        nextCharacterAccuracy: withoutIndic.nextCharacterAccuracy
      },
      crossEntropyImprovement: withoutIndic.crossEntropy - withIndic.crossEntropy
    }];
  }));
  const targetLanguageMacroImprovement = targetLanguages.reduce((sum, language) =>
    sum + targetLanguageDeltas[language].crossEntropyImprovement, 0
  ) / targetLanguages.length;
  const variantImprovements = Object.entries(evaluationByVariant).map(([variant, withIndic]) => ({
    variant,
    crossEntropyImprovement: controlByVariant[variant].crossEntropy - withIndic.crossEntropy
  }));
  indicSourceAblation = {
    status: "same-selected-hyperparameters-same-held-out-test-source-ablation",
    sourceId: INDICCORP_V2_SOURCE_ID,
    excludedTrainingDocuments: indicDocuments.length,
    withIndicTrainingDocuments: model.training.documents,
    withoutIndicTrainingDocuments: controlModel.training.documents,
    withIndicTrainingSamples: model.training.samples,
    withoutIndicTrainingSamples: controlModel.training.samples,
    selectedHyperparameters: selectedCandidate.config,
    heldOutSamples: evaluation.samples,
    withIndicHeldOut: evaluation,
    withoutIndicHeldOut: controlEvaluation,
    globalCrossEntropyImprovement: controlEvaluation.crossEntropy - evaluation.crossEntropy,
    globalBitsPerByteImprovement: controlEvaluation.bitsPerByte - evaluation.bitsPerByte,
    macroLanguageCrossEntropyImprovement: controlLanguageMacro.meanCrossEntropy - fullLanguageMacro.meanCrossEntropy,
    targetLanguages,
    targetLanguageDeltas,
    targetLanguageMacroCrossEntropyImprovement: targetLanguageMacroImprovement,
    targetLanguagesImproved: targetLanguages.filter(language =>
      targetLanguageDeltas[language].crossEntropyImprovement > 0
    ),
    targetLanguagesRegressed: targetLanguages.filter(language =>
      targetLanguageDeltas[language].crossEntropyImprovement < 0
    ),
    variantsEvaluated: variantImprovements.length,
    variantsImproved: variantImprovements.filter(item => item.crossEntropyImprovement > 0).length,
    variantsRegressed: variantImprovements.filter(item => item.crossEntropyImprovement < 0).length,
    perVariantCrossEntropyImprovement: Object.fromEntries(variantImprovements.map(item => [
      item.variant, item.crossEntropyImprovement
    ])),
    testUsedForHyperparameterSelection: false,
    selectedForProduction: false
  };
  if (controlEvaluation.samples !== evaluation.samples ||
      Object.keys(controlByLanguage).length !== 30 ||
      Object.keys(controlByVariant).length !== 97 ||
      !Number.isFinite(controlEvaluation.crossEntropy) ||
      !Number.isFinite(controlEvaluation.bitsPerByte)) {
    throw new Error("La ablación IndicCorpV2 no produjo una comparación válida sobre el mismo test 30/97.");
  }
}
const vocabularyCoverageByLanguage = summarizeNeuralCharacterVocabularyCoverage(model, heldOut);
const vocabularyCoverageByVariant = Object.fromEntries(Object.entries(vocabularyCoverageByLanguage).filter(([key]) => key.includes("/")));
const evaluationLocalePairs = new Set(heldOut.map(item => item.language + "/" + item.variant)).size;
const calibrationLocalePairs = new Set(calibrationDocuments.map(item => item.language + "/" + item.variant)).size;
const generationChecks = expectedLanguages.map(language => {
  const source = neuralTrainingDocuments.find(item => item.language === language);
  const prefix = source ? Array.from(source.text).slice(0, 24).join("") : "";
  const generatedText = source ? generateNeuralCharacterText(model, prefix, {
    maxCharacters: 48, temperature: 0.85, seed: 30120826
  }) : "";
  const generatedCharacters = Math.max(0, Array.from(generatedText).length - Array.from(prefix).length);
  return { language, trained: Boolean(source), generated: generatedCharacters > 0, generatedCharacters };
});
if (!Number.isFinite(evaluation.perplexity) || evaluation.samples <= 0 ||
    Object.keys(evaluationByLanguage).length !== 30 ||
    Object.keys(evaluationByVariant).length !== 97 || evaluationLocalePairs !== 97 || calibrationLocalePairs !== 97 ||
    [...Object.values(evaluationByLanguage), ...Object.values(evaluationByVariant)].some(item =>
      item.samples <= 0 || !Number.isFinite(item.perplexity) || !Number.isFinite(item.nextCharacterAccuracy)) ||
    generationChecks.length !== 30 || generationChecks.some(check => !check.trained || !check.generated)) {
  throw new Error("La evaluación autoregresiva o las pruebas de generación no produjeron resultados válidos.");
}
const trainingSourceCoverage = summarizeTrainingSourceCoverage(neuralTrainingDocuments);
const trainOnlyExternalSources = [...new Set(
  [...tatoebaDocuments, ...externalDocuments, ...motDocuments, ...indicDocuments].filter(item => neuralTrainingDocuments.includes(item)).map(item => item.sourceId)
)].sort();
const serializeCandidateResult = item => ({
  candidateId:item.candidateId,
  config:item.config,
  trainingSamples:item.model.training.samples,
  checkpointingEnabled:item.model.training.checkpointingEnabled === true,
  resumedFromEpoch:item.model.training.resumedFromEpoch ?? 0,
  completedEpochs:item.model.training.completedEpochs ?? item.model.training.epochs,
  trainingSamplesBySource:item.model.training.samplesBySource,
  trainingSamplesBySourceFamily:item.model.training.samplesBySourceFamily,
  sourceFamilyCoverage:item.model.training.sourceFamilyCoverage ?? null,
  trainingSamplesByLocaleAndSource:item.model.training.samplesByLocaleAndSource,
  actualVocabularySize:item.model.vocabularySize,
  calibrationScore:item.score,
  calibrationMacroByLanguage:item.languageMacro,
  calibrationMacroByVariant:item.variantMacro,
  robustCalibration:item.robustCalibration,
  pairedTrainingDistributionVerified:item.pairedTrainingDistributionVerified ?? null,
  calibrationByVariant:item.calibrationByVariant
});
const baseCandidateIds = new Set([
  "expanded-sample-budget-v0.3",
  "expanded-external-feed-v0.5"
]);
const pairedBpeTrainingDocuments = subwordTrainingDocuments.map(document => ({
  ...document,
  // Some upstream preparers keep the canonical fields as datasetVersion/license;
  // Tatoeba's compact training adapter keeps its version/license in the receipt.
  // Preserve per-document licenses: a single Wikisource release can combine
  // public-domain and distinct Creative Commons work licenses.
  sourceVersion: document.sourceVersion ?? document.datasetVersion ??
    (document.sourceId === "tatoeba-cc0" ? tatoebaMetadata?.datasetVersion : undefined),
  sourceLicense: document.sourceLicense ?? document.license ??
    (document.sourceId === "tatoeba-cc0" ? tatoebaMetadata?.license : undefined)
}));
const data30NativeSubwordPairedRun = createData30NativeSubwordPairedReport({
  heldOutDocuments: heldOut,
  trainingDocuments: pairedBpeTrainingDocuments,
  tokenizerVersion: subwordTokenizer.version,
  mlp: subwordModel,
  transformer: transformerModel,
  mlpEvaluation: subwordEvaluation,
  mlpByLanguage: subwordHeldOutByLanguage,
  mlpByVariant: subwordHeldOutByVariant,
  transformerEvaluation,
  transformerByLanguage: transformerHeldOutByLanguage,
  transformerByVariant: transformerHeldOutByVariant,
  trainingProfile: nativeBpeTrainingConfig
});
if (data30NativeSubwordPairedRun.trainingProfile?.profileFingerprint !==
    nativeBpeTrainingConfig.profileFingerprint) {
  throw new Error("El informe pareado BPE no conserva el fingerprint del perfil efectivo de entrenamiento.");
}
const report = {
  status: "trained-and-evaluated-experimental-autoregressive-model",
  trainingCheckpointing: {
    enabled: true,
    storage: "private-atomic-epoch-checkpoints",
    directoryMode: process.env.DATA30_NEURAL_CHECKPOINT_DIR
      ? "configured-private-directory"
      : "project-private-default",
    autoregressiveCandidates: candidateResults.map(item => ({
      candidateId: item.candidateId,
      resumedFromEpoch: item.model.training.resumedFromEpoch ?? 0,
      completedEpochs: item.model.training.completedEpochs ?? item.model.training.epochs
    })),
    bpeModels: [
      {
        model: "bpe-mlp-selected",
        checkpointId: subwordCheckpointId,
        profileFingerprint: nativeBpeTrainingConfig.profileFingerprint,
        resumedFromEpoch: subwordModel.training.resumedFromEpoch ?? 0,
        completedEpochs: subwordModel.training.completedEpochs ?? subwordModel.training.epochs,
        fingerprint: subwordModel.training.checkpointFingerprint ?? null
      },
      {
        model: "bpe-transformer-selected",
        checkpointId: transformerCheckpointId,
        profileFingerprint: nativeBpeTrainingConfig.profileFingerprint,
        resumedFromEpoch: transformerModel.training.resumedFromEpoch ?? 0,
        completedEpochs: transformerModel.training.completedEpochs ?? transformerModel.training.epochs,
        fingerprint: transformerModel.training.checkpointFingerprint ?? null
      }
    ]
  },
  trainingSourceCoverage,
  neuralUnicodeIntegrity: {
    examinedDocuments: neuralUnicodeIntegrity.examinedDocuments,
    acceptedDocuments: neuralUnicodeIntegrity.acceptedDocuments,
    excludedDocuments: neuralUnicodeIntegrity.excludedDocuments,
    excludedByLanguage: neuralUnicodeIntegrity.excludedByLanguage,
    excludedByVariant: neuralUnicodeIntegrity.excludedByVariant,
    excludedBySource: neuralUnicodeIntegrity.excludedBySource,
    policy: "quarantine-ill-formed-utf16-before-all-neural-optimizers; preserve-original-source-records"
  },
  evaluationUnicodeIntegrity: {
    calibration: {
      examinedDocuments: calibrationUnicodeIntegrity.examinedDocuments,
      acceptedDocuments: calibrationUnicodeIntegrity.acceptedDocuments,
      excludedDocuments: calibrationUnicodeIntegrity.excludedDocuments,
      excludedByLanguage: calibrationUnicodeIntegrity.excludedByLanguage,
      excludedByVariant: calibrationUnicodeIntegrity.excludedByVariant
    },
    heldOut: {
      examinedDocuments: heldOutUnicodeIntegrity.examinedDocuments,
      acceptedDocuments: heldOutUnicodeIntegrity.acceptedDocuments,
      excludedDocuments: heldOutUnicodeIntegrity.excludedDocuments,
      excludedByLanguage: heldOutUnicodeIntegrity.excludedByLanguage,
      excludedByVariant: heldOutUnicodeIntegrity.excludedByVariant
    },
    supplementHeldOut: {
      examinedDocuments: supplementHeldOutUnicodeIntegrity.examinedDocuments,
      acceptedDocuments: supplementHeldOutUnicodeIntegrity.acceptedDocuments,
      excludedDocuments: supplementHeldOutUnicodeIntegrity.excludedDocuments,
      excludedByLanguage: supplementHeldOutUnicodeIntegrity.excludedByLanguage,
      excludedByVariant: supplementHeldOutUnicodeIntegrity.excludedByVariant
    },
    policy: "quarantine-ill-formed-utf16-before-calibration-and-heldout-evaluation; preserve-original-source-records"
  },
  tokenizerTrainingDocuments: tokenizerTrainingDocuments.length,
  tokenizerTrainingDocumentsBySourceFamily: Object.fromEntries(
    [...tokenizerTrainingDocuments.reduce((counts, document) => {
      const family = getNeuralCharacterSourceFamily(document.sourceId ?? "unspecified");
      counts.set(family, (counts.get(family) ?? 0) + 1);
      return counts;
    }, new Map())].sort(([a], [b]) => a.localeCompare(b))
  ),
  tokenizerAvailableFamilyCoverage,
  tokenizerSelectedFamilyCoverage,
  tokenizerTrainingDocumentsByVariant,
  tokenizerTrainingLocalePairs: tokenizerLocaleCoverage.localePairs,
  tokenizerMissingTargetLocales: missingTokenizerLocales,
  modelVersion: model.version,
  architecture: model.architecture,
  trainingDocuments: neuralTrainingDocuments.length,
  sourceDocumentsBeforeUnicodeQuarantine: trainingDocuments.length,
  projectOriginalTrainingDocuments: ownedTraining.length,
  projectSupplementInventoryDocuments: supplementInventoryDocuments,
  projectSupplementTrainingDocuments: supplementTrainingDocuments.length,
  projectSupplementCalibrationDocuments: supplementCalibrationDocuments.length,
  projectSupplementHeldOutDocuments: supplementHeldOutDocuments.length,
  projectSupplementHeldOutDocumentsBeforeUnicodeQuarantine: supplementHeldOutUnicodeIntegrity.examinedDocuments,
  projectSupplementDuplicateTextsExcluded: supplementDuplicatesExcluded,
  projectSupplementInventory: supplementInventory,
  projectSupplementTrainingSamplesByDataset: Object.fromEntries(
    Object.entries(model.training.samplesBySource ?? {})
      .filter(([sourceId]) => sourceId.startsWith("AREA2-DATA"))
      .filter(([sourceId]) => sourceId !== "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS")
      .sort(([left], [right]) => left.localeCompare(right))
  ),
  supplementHeldOutEvaluation,
  externalTrainingExamples: externalExamples.length,
  nativeWikisourceTraining: nativeWikisourceMetadata,
  tatoebaTrainingDocuments: tatoebaDocuments.length,
  tatoebaLanguageCount: tatoebaMetadata?.languageCount ?? 0,
  tatoebaDatasetVersion: tatoebaMetadata?.datasetVersion ?? null,
  tatoebaLicense: tatoebaMetadata?.license ?? null,
  tatoebaSourceSha256: tatoebaMetadata?.sourceSha256 ?? null,
  externalUniqueTextDocuments: externalDocuments.length,
  externalSources: [...new Set([
    ...(tatoebaDocuments.length > 0 ? ["tatoeba-cc0"] : []),
    ...externalDocuments.map(item => item.sourceId),
    ...indicDocuments.map(item => item.sourceId)
  ])].sort(),
  externalSourceCount: new Set([
    ...(tatoebaDocuments.length > 0 ? ["tatoeba-cc0"] : []),
    ...externalDocuments.map(item => item.sourceId),
    ...indicDocuments.map(item => item.sourceId)
  ]).size,
  motTrainingPolicy: motTrainingPolicy.reason,
  motTrainingStatus: motMetadata.status,
  motTrainingFailureClass: motMetadata.failureClass ?? null,
  motTrainingFailureStage: motMetadata.failureStage ?? null,
  motTrainingFailureAsset: motMetadata.failureAsset ?? null,
  motTrainingFailureErrorName: motMetadata.failureErrorName ?? null,
  motTrainingFailureErrorCode: motMetadata.failureErrorCode ?? null,
  motTrainingFailureValidationCounts: motMetadata.failureValidationCounts ?? null,
  motDatasetVersion: motMetadata.datasetVersion,
  motLicense: motMetadata.license,
  motTrainingDocuments: motMetadata.admittedDocuments,
  motPreparedDocuments: motMetadata.preparedDocuments,
  motValidArticleDocumentsAvailable: motMetadata.validArticleDocuments,
  motLanguageCount: motMetadata.languageCount,
  motDuplicateTrainingTextsRejected: motMetadata.duplicateTrainingTextsRejected,
  motCalibrationOrTestOverlapRejected: motMetadata.calibrationOrTestOverlapRejected,
  motAssetSha256: motMetadata.assetSha256,
  motDownloadConcurrency: motMetadata.downloadConcurrency,
  motDownloadStrategy: motMetadata.downloadStrategy,
  motTrainingDocumentsByLanguage: motMetadata.admittedDocumentsByLanguage,
  motTokenizerDocumentsByLanguage,
  motSubwordTrainingDocumentsByLanguage,
  motModelSamplesByLanguage,
  motCharacterSamplesByLanguage,
  motCharacterSamplesByLocale,
  motCharacterSamplesTotal,
  indicDatasetVersion: indicMetadata.datasetVersion,
  indicSourceTreeSha: indicMetadata.sourceTreeSha,
  indicIntegrityVerification: indicMetadata.integrityVerification,
  indicLicense: indicMetadata.license,
  indicTrainingDocuments: indicMetadata.admittedDocuments,
  indicPreparedDocuments: indicMetadata.preparedDocuments,
  indicLanguageCount: indicMetadata.languageCount,
  indicFileIntegrity: indicMetadata.files,
  indicDuplicateTrainingTextsRejected: indicMetadata.duplicateTrainingTextsRejected,
  indicCalibrationOrTestOverlapRejected: indicMetadata.calibrationOrTestOverlapRejected,
  indicTrainingDocumentsByLanguage: indicMetadata.admittedDocumentsByLanguage,
  indicTokenizerDocumentsSelected: indicTokenizerDocuments.length,
  indicTokenizerDocumentsSelectedByLanguage: indicTokenizerDocumentsByLanguage,
  indicSubwordTrainingDocumentsSelected: indicSubwordTrainingDocuments.length,
  indicSubwordTrainingDocumentsSelectedByLanguage: indicSubwordTrainingDocumentsByLanguage,
  indicCharacterModelSamples: indicCharacterSamples,
  indicModelSamplesBySource: {
    characterLm: indicCharacterSamples.samples,
    subwordMlp: indicMlpSamples.samples,
    transformer: indicTransformerSamples.samples
  },
  indicModelSamplesByLanguage: Object.fromEntries(["bn", "hi", "ta", "ur"].map(language => [language, {
    characterLm: indicCharacterSamples.byLanguage[language],
    subwordMlp: indicMlpSamples.byLanguage[language],
    transformer: indicTransformerSamples.byLanguage[language]
  }])),
  indicSourceAblation,
  calibrationDocuments: calibrationDocuments.length,
  calibrationLocalePairs,
  selectedHyperparameters: selectedCandidate.config,
  tokenizerVersion: subwordTokenizer.version,
  tokenizerCache: {
    status: tokenizerCacheStatus,
    checkpointId: tokenizerCheckpointId,
    documents: tokenizerTrainingDocuments.length,
    vocabularySize: subwordTokenizer.vocabulary.length,
    mergeOperations: subwordTokenizer.merges.length
  },
  subwordNeuralModel: subwordTrainingEvidence,
  subwordTransformer: transformerTrainingEvidence,
  subwordCandidateSelection,
  subwordTokenizer: {
    format: subwordTokenizer.format,
    version: subwordTokenizer.version,
    tokenizerBudgetPolicy: subwordTokenizer.training.balancingStrategy,
    characterAllocationByScript: subwordTokenizer.training.characterAllocationByScript,
    characterAllocationShares: subwordTokenizer.training.characterAllocationShares,
    training: subwordTokenizer.training,
    calibrationByLanguage: tokenizerCalibrationByLanguage,
    calibrationByVariant: tokenizerCalibrationByVariant,
    heldOutByLanguage: tokenizerHeldOutByLanguage,
    heldOutByVariant: tokenizerHeldOutByVariant,
    heldOutRoundTripFailures: Object.values(tokenizerHeldOutByLanguage).reduce((sum, item) => sum + item.roundTripFailures, 0)
  },
  calibrationSelectionObjective: "lowest mean next-character cross-entropy averaged equally across 30 base languages and 97 exact variants among candidates passing a calibration-only locale-regression gate (<=20% variants regress by >0.02, no single regression >0.25, worst-decile mean regression <=0.1, macro next-character accuracy regression <=0.01); unknown-target rate and accuracy are tie-breakers; held-out test is never used for selection",
  calibrationScore: selectedCandidate.score,
  calibrationByLanguage: selectedCandidate.calibrationByLanguage,
  calibrationByVariant: selectedCandidate.calibrationByVariant,
  calibrationMacroByLanguage: selectedCandidate.languageMacro,
  calibrationMacroByVariant: selectedCandidate.variantMacro,
  candidateModels: candidateResults
    .filter(item => baseCandidateIds.has(item.candidateId))
    .map(serializeCandidateResult),
  externalFeedCandidateModels: candidateResults
    .filter(item => !baseCandidateIds.has(item.candidateId))
    .map(serializeCandidateResult),
  heldOutCandidateResults,
  evaluationDocuments: heldOut.length,
  trainingCharacters: model.training.totalCharacters,
  trainingSamples: model.training.samples,
  trainingSamplesByLanguage: model.training.samplesByLanguage,
  trainingSamplesByLocale: model.training.samplesByLocale,
  trainingSamplingDiagnostics: model.training.samplingDiagnostics,
  trainingSamplesBySource: model.training.samplesBySource,
  trainingSamplesBySourceFamily: model.training.samplesBySourceFamily,
  sourceFamilyCoverage: model.training.sourceFamilyCoverage ?? null,
  trainingSamplesByLocaleAndSource: model.training.samplesByLocaleAndSource,
  samplingStrategy: model.training.samplingStrategy,
  epochs: model.training.epochs,
  lossByEpoch: model.training.lossByEpoch,
  vocabularySize: model.vocabularySize,
  contextLength: model.contextLength,
  embeddingSize: model.embeddingSize,
  hiddenSize: model.hiddenSize,
  trainingLanguages: model.training.languages.length,
  trainingVariants: model.training.variants.length,
  evaluation: {
    samples: evaluation.samples,
    crossEntropy: evaluation.crossEntropy,
    perplexity: evaluation.perplexity,
    nextCharacterAccuracy: evaluation.nextCharacterAccuracy,
    unknownTargets: evaluation.unknownTargets,
    targetUtf8Bytes: evaluation.targetUtf8Bytes,
    bitsPerByte: evaluation.bitsPerByte
  },
  evaluationByLanguage,
  evaluationByVariant,
  vocabularyCoverageByLanguage,
  vocabularyCoverageByVariant,
  evaluationLocalePairs,
  macroEvaluationByLanguage: macroEvaluation(evaluationByLanguage),
  macroEvaluationByVariant: macroEvaluation(evaluationByVariant),
  generationChecks,
  globalVoicesCandidateAudit,
  globalVoicesCandidateAuditPolicy: {
    requested: shouldAuditGlobalVoices,
    languageTag: "he",
    languageCode: "heb",
    mode: "metadata-only-diagnostic",
    sourceRegistryAdmitted: false,
    sourceDocumentsAddedToTrainingFeed: false,
    sourceDocumentsAddedToCalibration: false,
    sourceDocumentsAddedToHeldOutTest: false,
    licenseEligibilityInferred: false,
    rawTextRetained: false,
    perDocumentMetadataRetained: false,
    failureBlocksOtherAuthorizedSources: false
  },
  nativeBpeTrainingProfile: nativeBpeTrainingConfig,
  nativeBpeTrainingProfileFingerprint: nativeBpeTrainingConfig.profileFingerprint,
  bpeTrainingDataSelection: {
    tokenizerDocumentsPerLanguage: nativeBpeTrainingConfig.dataSelection.tokenizerDocumentsPerLanguage,
    subwordTrainingDocumentCapPerLanguage:
      nativeBpeTrainingConfig.dataSelection.subwordTrainingDocumentCapPerLanguage,
    tokenizerDocumentsSelected: tokenizerTrainingDocuments.length,
    subwordTrainingDocumentsSelected: subwordTrainingDocuments.length
  },
  data30NativeSubwordPairedRun,
  trainOnlyExternalSources,
  dataSplit: "DATA-77 development=train; DATA-77 validation=calibration-only hyperparameter selection; DATA-77 test=held-out evaluation; " +
    trainOnlyExternalSources.join(", ") + " train-only; exact text overlap with calibration/test is excluded",
  humanGold: false,
  productionEligible: false,
  rawTextPublished: false
};
await writeFile(join(outputDirectory, "data30-multilingual-subword-tokenizer.json"),
  JSON.stringify(subwordTokenizer), { mode: 0o600 });
await writeFile(join(outputDirectory, "data30-neural-subword-language-model.json"),
  serializeNeuralSubwordLanguageModel(subwordModel), { mode: 0o600 });
await writeFile(join(outputDirectory, "data30-neural-subword-transformer.json"),
  serializeNeuralSubwordTransformer(transformerModel), { mode: 0o600 });
await writeFile(join(outputDirectory, "data30-best-bpe-neural-model.json"),
  selectedBpeCheckpoint, { mode: 0o600 });
await writeFile(join(outputDirectory, "comprension30-neural-char-lm.json"),
  serializeNeuralCharacterLanguageModel(model), { mode: 0o600 });
await writeFile(join(outputDirectory, "comprension30-neural-char-lm-report.json"),
  JSON.stringify(report, null, 2) + "\n", { mode: 0o600 });
console.log(JSON.stringify(report));
