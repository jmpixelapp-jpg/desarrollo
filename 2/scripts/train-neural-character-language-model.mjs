import { readFile, readdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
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
  resolveMotTrainingPolicy,
  classifyMotTrainingFailure
} from "./training-source-coverage.mjs";
import {
  prepareMotV111TrainingCorpus,
  buildMotAssetSha256Index
} from "./audit-mot-v1-11-public-corpus.mjs";
import {
  INDICCORP_V2_COMMIT,
  INDICCORP_V2_SOURCE_ID,
  prepareIndicCorpV2TrainingCorpus
} from "./prepare-indiccorp-v2-training-corpus.mjs";
import { isIndicCorpV2TrainingRequested } from "./indiccorp-v2-training-mode.mjs";
import {
  assertArea2ExternalDatasetAllowed,
  assertArea2IndicCorpV2PreparedRecords
} from "./external-training-source-policy.mjs";
import { admitOwnedOriginalSupplement } from "./owned-original-supplement-intake.mjs";
import { trainMultilingualSubwordTokenizer, encodeMultilingualSubwordText, decodeMultilingualSubwordTokens, selectBalancedTokenizerDocuments } from "./multilingual-subword-tokenizer.mjs";
import {
  trainNeuralCharacterLanguageModel,
  getNeuralCharacterSourceFamily,
  evaluateNeuralCharacterLanguageModel,
  generateNeuralCharacterText,
  serializeNeuralCharacterLanguageModel,
  summarizeNeuralCharacterVocabularyCoverage
} from "./neural-character-language-model.mjs";
import {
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
const supplementInventoryDocuments = supplementInventory.reduce((sum, item) => sum + item.documents, 0);
const supplementDuplicatesExcluded = supplementInventory.reduce((sum, item) =>
  sum + item.duplicateTextRecordsExcluded, 0);
if (supplementInventoryDocuments !== 1136 ||
    supplementTrainingDocuments.length + supplementCalibrationDocuments.length +
      supplementHeldOutDocuments.length + supplementDuplicatesExcluded !== supplementInventoryDocuments ||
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
if (tatoebaPreparedPath || tatoebaReportPath) {
  if (!tatoebaPreparedPath || !tatoebaReportPath) throw new Error("Tatoeba requiere el preparado y su recibo agregado.");
  const preparedPath = await resolvePrivateNarrativeCorpusFile(tatoebaPreparedPath, root);
  const reportPath = await resolvePrivateNarrativeCorpusFile(tatoebaReportPath, root);
  const receipt = JSON.parse(await readFile(reportPath, "utf8"));
  if (receipt.datasetId !== "tatoeba-cc0" || receipt.datasetVersion !== "2026-12-08" || receipt.licenses?.["cc0-1.0"] !== 86954 ||
      receipt.sourceSha256 !== "93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f" ||
      receipt.acceptedDocuments !== 86954 || receipt.sourceTextIncludedInReport !== false) {
    throw new Error("El recibo Tatoeba no coincide con la exportación CC0 aprobada y fijada del 2026-12-08.");
  }
  const rows = parseJsonl(await readFile(preparedPath, "utf8"), "Tatoeba CC0 preparado");
  if (rows.length !== receipt.acceptedDocuments) throw new Error("El número de filas Tatoeba no coincide con el recibo.");
  const seenTatoeba = new Set();
  for (const item of rows) {
    if (item.datasetId !== "tatoeba-cc0" || item.datasetVersion !== "2026-12-08" ||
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
      documentId: item.documentId, sourceId: "tatoeba-cc0", sampleLimit: 8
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
if (externalPackagePath) {
  const privatePath = await resolvePrivateNarrativeCorpusFile(externalPackagePath, root);
  const rows = parseJsonl(await readFile(privatePath, "utf8"), "Paquete externo");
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
// MOT is attempted automatically for external training runs. It remains optional
// in that mode so an unavailable MOT release cannot block Tatoeba/Wikisource.
const motTrainingPolicy = resolveMotTrainingPolicy({
  requestedValue: process.env.DATA30_INCLUDE_MOT_TRAINING,
  externalCorpusPresent: Boolean(tatoebaPreparedPath || externalPackagePath)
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
  admittedDocumentsByLanguage: {}
};
if (includeMotTraining) {
try {
const motAcquisition = await prepareMotV111TrainingCorpus({
  maxDocumentsPerLanguage: 512
});
const motReport = motAcquisition.report;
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
let motCalibrationOrTestOverlapRejected = 0;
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
    continue;
  }
  if (motSeenHashes.has(textHash) || existingTrainingTextHashes.has(textHash)) {
    motDuplicateTrainingTextsRejected += 1;
    continue;
  }
  motSeenHashes.add(textHash);
  motDocuments.push(item);
}
const motTrainingLanguages = new Set(motDocuments.map(item => item.language));
if (motTrainingLanguages.size !== 9 ||
    motReport.targetLanguages.some(language => !motTrainingLanguages.has(language)) ||
    motReport.targetLanguages.some(language =>
      motDocuments.filter(item => item.language === language).length < 32)) {
  throw new Error("MOT no aportó al menos 32 documentos únicos train-only en cada uno de sus nueve idiomas.");
}
motMetadata = {
  status: "admitted-to-training-input",
  datasetVersion: motReport.datasetVersion,
  license: motReport.license,
  preparedDocuments: motRows.length,
  admittedDocuments: motDocuments.length,
  languageCount: motTrainingLanguages.size,
  validArticleDocuments: motReport.totals.validArticleDocuments,
  duplicateTrainingTextsRejected: motDuplicateTrainingTextsRejected,
  calibrationOrTestOverlapRejected: motCalibrationOrTestOverlapRejected,
  assetSha256: motAssetSha256,
  admittedDocumentsByLanguage: Object.fromEntries([...motTrainingLanguages].sort()
    .map(language => [language, motDocuments.filter(item => item.language === language).length]))
};
} catch (error) {
  motDocuments = [];
  if (motTrainingPolicy.required) throw error;
  motMetadata.status = "skipped-optional-source-gate";
  motMetadata.failureClass = classifyMotTrainingFailure(error);
  process.stderr.write(
    "MOT opcional no superó sus controles de adquisición; el entrenamiento continúa con las demás fuentes autorizadas.\n"
  );
}
}
const indicRequested = isIndicCorpV2TrainingRequested(process.env);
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

// Train the tokenizer only on training partitions and cap every exact locale equally.
const tokenizerTrainingDocuments = selectBalancedTokenizerDocuments(trainingDocuments, {
  // Reuse the full per-language budget already admitted for BPE training.
  // This improves script/variant representation without letting large languages dominate.
  maxPerLanguage: 192
});
const subwordTokenizer = trainMultilingualSubwordTokenizer(tokenizerTrainingDocuments, {
  // Expand direct Unicode coverage for CJK and other high-cardinality scripts.
  // Keep merge capacity fixed so the added budget primarily buys character IDs,
  // reducing UTF-8 byte fallback rather than simply growing longer merged tokens.
  maxVocabulary: 4096, maxMergeOperations: 256, minPairFrequency: 2
});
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

const subwordTrainingDocumentCapPerLanguage = 512;
const subwordTrainingDocuments = selectBalancedTokenizerDocuments(trainingDocuments, {
  maxPerLanguage: subwordTrainingDocumentCapPerLanguage
});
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
const subwordModel = trainNeuralSubwordLanguageModel(subwordTokenizer, subwordTrainingDocuments, {
  embeddingSize: 8, hiddenSize: 16, contextLength: 4, epochs: 3,
  learningRate: 0.025, maxSamples: 48000, perDocumentLimit: 64,
  perLocaleSampleLimit: 1600, perLanguageSampleLimit: 1600, seed: 30121026,
  balanceSourceFamilies: true
});
const subwordTrainingSourceCoverage = summarizeTrainingSampleSourceCoverage(
  subwordTrainingDocuments, subwordModel.training
);
const indicMlpSamples = indicRequested
  ? assertIndicCorpTrainingSamples(subwordModel.training, "BPE-MLP")
  : { samples: 0, byLanguage: emptyIndicLanguageCounts() };
// External BPE training must consume a materially larger sample set and both licensed sources.
if (tatoebaDocuments.length > 0 && externalDocuments.length > 0) {
  const sourceSamples = subwordModel.training.samplesBySource;
  if (subwordModel.training.samples < 5000 ||
      !(sourceSamples["tatoeba-cc0"] > 0) ||
      !(sourceSamples["wikimedia-wikisource"] > 0)) {
    throw new Error("El entrenamiento BPE externo requiere al menos 5.000 muestras reales y contribución de Tatoeba CC0 y Wikisource.");
  }
}
if (motDocuments.length > 0 && !(subwordModel.training.samplesBySource["multilingual-open-text-mot"] > 0)) {
  throw new Error("MOT fue admitido pero no aportó muestras reales al entrenamiento BPE-MLP.");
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
const transformerModel = trainNeuralSubwordTransformer(subwordTokenizer, subwordTrainingDocuments, {
  embeddingSize: 8, hiddenSize: 16, contextLength: 4, epochs: 3,
  learningRate: 0.015, maxSamples: 48000, perDocumentLimit: 64,
  perLocaleSampleLimit: 1600, perLanguageSampleLimit: 1600, seed: 30121026,
  balanceSourceFamilies: true
});
const transformerTrainingSourceCoverage = summarizeTrainingSampleSourceCoverage(
  subwordTrainingDocuments, transformerModel.training
);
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
if (motDocuments.length > 0 && !(transformerModel.training.samplesBySource["multilingual-open-text-mot"] > 0)) {
  throw new Error("MOT fue admitido pero no aportó muestras reales al Transformer.");
}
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
    // v1.2 keeps per-language availability caps and limits licensed text
    // to at most 20% of actually selected samples when both families exist.
    // Scarce project-original supply reduces total samples instead of inflating
    // the external share to fill an aspirational language budget.
    candidateId: "family-weighted-external-feed-v1.2",
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 16, contextLength: 8, epochs: 2,
    learningRate: 0.035, maxSamples: 96000, perDocumentLimit: 96,
    perLocaleSampleLimit: 1024, perLanguageSampleLimit: 3200,
    samplingStrategy: "round-robin-by-base-language-weighted-source-family-across-variants-v7",
    licensedExternalSampleShare: 0.2,
    seed: 30120826
  });
}
if (tatoebaDocuments.length > 0 || externalDocuments.length > 0 || motDocuments.length > 0) {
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
  const candidateModel = trainNeuralCharacterLanguageModel(trainingDocuments, trainingConfig);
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
      candidateModel.training.samplingStrategy === "round-robin-by-base-language-weighted-source-family-across-variants-v7") {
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
      candidateModel.training.samplingStrategy === "round-robin-by-base-language-weighted-source-family-across-variants-v7" ||
      candidateModel.training.samplingStrategy === "round-robin-by-base-language-paired-budget-weighted-source-family-v8") {
    const familyCounts = candidateModel.training.samplesBySourceFamily ?? {};
    if (!(familyCounts["project-original"] > 0) || !(familyCounts["licensed-external"] > 0)) {
      throw new Error("El muestreador por familias debe consumir originales y datos externos autorizados.");
    }
    const requiredExternalSources = new Set([
      ...tatoebaDocuments, ...externalDocuments, ...motDocuments, ...indicDocuments
    ].map(item => item.sourceId));
    const missingExternalSources = [...requiredExternalSources]
      .filter(sourceId => !(candidateModel.training.samplesBySource?.[sourceId] > 0));
    if (missingExternalSources.length > 0) {
      throw new Error("El muestreador por familias omitió fuentes externas admitidas: " +
        missingExternalSources.join(", "));
    }
    const familyAvailabilityByLocale = new Map();
    for (const document of trainingDocuments) {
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
    if (candidateModel.training.samplingStrategy ===
        "round-robin-by-base-language-weighted-source-family-across-variants-v7" ||
        candidateModel.training.samplingStrategy ===
        "round-robin-by-base-language-paired-budget-weighted-source-family-v8") {
      const configuredShare = trainingConfig.licensedExternalSampleShare;
      const planned = candidateModel.training.samplingDiagnostics.sourceFamilySampleQuotasByLanguage ?? {};
      const actual = new Map();
      for (const [localeAndSource, count] of Object.entries(
        candidateModel.training.samplesByLocaleAndSource ?? {}
      )) {
        const separator = localeAndSource.indexOf("|");
        const locale = localeAndSource.slice(0, separator);
        const sourceId = localeAndSource.slice(separator + 1);
        const language = locale.slice(0, locale.indexOf("/"));
        const family = getNeuralCharacterSourceFamily(sourceId);
        if (!actual.has(language)) actual.set(language, { "project-original": 0, "licensed-external": 0 });
        if (family === "project-original" || family === "licensed-external") {
          actual.get(language)[family] += count;
        }
      }
      const languagesWithBoth = Object.entries(planned).filter(([, quotas]) =>
        quotas["project-original"] > 0 && quotas["licensed-external"] > 0
      );
      if (languagesWithBoth.length === 0) {
        throw new Error("El candidato ponderado no equilibró ningún idioma con ambas familias.");
      }
      for (const [language, quotas] of languagesWithBoth) {
        const observed = actual.get(language) ?? { "project-original": 0, "licensed-external": 0 };
        if (observed["project-original"] !== quotas["project-original"] ||
            observed["licensed-external"] !== quotas["licensed-external"]) {
          throw new Error("Las cuotas ponderadas reales no coinciden con el recibo por idioma: " + language);
        }
        const total = observed["project-original"] + observed["licensed-external"];
        const observedShare = observed["licensed-external"] / Math.max(1, total);
        if (observedShare > configuredShare + 1 / Math.max(1, total)) {
          throw new Error("La proporción externa supera el máximo ponderado en " + language);
        }
      }
    }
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
if (indicDocuments.length > 0) {
  const pairedReference = candidateResults.find(item =>
    item.candidateId === "expanded-external-feed-v0.5");
  if (!pairedReference) {
    throw new Error("El candidato emparejado v1.3 requiere expanded-external-feed-v0.5 como referencia.");
  }
  const pairedLanguageSampleQuotas = { ...pairedReference.model.training.samplesByLanguage };
  const pairedLocaleSampleQuotas = { ...pairedReference.model.training.samplesByLocale };
  const pairedCandidateId = "family-paired-weighted-external-feed-v1.3";
  const pairedTrainingConfig = {
    ...pairedReference.model.config,
    samplingStrategy: "round-robin-by-base-language-paired-budget-weighted-source-family-v8",
    licensedExternalSampleShare: 0.2,
    perLanguageSampleQuotasByLanguage: pairedLanguageSampleQuotas,
    perLocaleSampleQuotasByLocale: pairedLocaleSampleQuotas
  };
  const pairedModel = trainNeuralCharacterLanguageModel(trainingDocuments, pairedTrainingConfig);
  const pairedLanguageCountsMatch = JSON.stringify(pairedModel.training.samplesByLanguage) ===
    JSON.stringify(pairedLanguageSampleQuotas);
  const pairedLocaleCountsMatch = JSON.stringify(pairedModel.training.samplesByLocale) ===
    JSON.stringify(pairedLocaleSampleQuotas);
  if (!pairedLanguageCountsMatch || !pairedLocaleCountsMatch ||
      pairedModel.training.samples !== pairedReference.model.training.samples ||
      pairedModel.training.samples > pairedTrainingConfig.maxSamples) {
    throw new Error("El candidato v1.3 no conservó exactamente el presupuesto de v0.5 por cada idioma base.");
  }
  if (!(pairedModel.training.samplesBySource?.[INDICCORP_V2_SOURCE_ID] > 0) ||
      !(pairedModel.training.samplesBySourceFamily?.["project-original"] > 0) ||
      !(pairedModel.training.samplesBySourceFamily?.["licensed-external"] > 0)) {
    throw new Error("El candidato emparejado debe consumir originales y muestras IndicCorp CC0 reales.");
  }
  const pairedQuotas = pairedModel.training.samplingDiagnostics.sourceFamilySampleQuotasByLanguage ?? {};
  const actualFamilyCounts = new Map();
  for (const [localeAndSource, count] of Object.entries(pairedModel.training.samplesByLocaleAndSource ?? {})) {
    const separator = localeAndSource.indexOf("|");
    const locale = localeAndSource.slice(0, separator);
    const sourceId = localeAndSource.slice(separator + 1);
    const language = locale.slice(0, locale.indexOf("/"));
    const family = getNeuralCharacterSourceFamily(sourceId);
    if (!actualFamilyCounts.has(language)) {
      actualFamilyCounts.set(language, { "project-original": 0, "licensed-external": 0 });
    }
    if (family === "project-original" || family === "licensed-external") {
      actualFamilyCounts.get(language)[family] += count;
    }
  }
  for (const [language, expectedCount] of Object.entries(pairedLanguageSampleQuotas)) {
    const quota = pairedQuotas[language];
    const observed = actualFamilyCounts.get(language) ?? {
      "project-original": 0, "licensed-external": 0
    };
    const total = observed["project-original"] + observed["licensed-external"];
    if (!quota ||
        observed["project-original"] !== quota["project-original"] ||
        observed["licensed-external"] !== quota["licensed-external"] ||
        total !== expectedCount ||
        pairedModel.training.samplesByLanguage[language] !== expectedCount ||
        observed["licensed-external"] / total > 0.2 + 1 / total) {
      throw new Error("El recibo emparejado v1.3 no concilia las cuotas reales de " + language + ".");
    }
  }
  const pairedFamilyCoverageByLocale = new Map();
  for (const document of trainingDocuments) {
    const locale = document.language + "/" + document.variant;
    if (!pairedFamilyCoverageByLocale.has(locale)) pairedFamilyCoverageByLocale.set(locale, new Set());
    pairedFamilyCoverageByLocale.get(locale).add(getNeuralCharacterSourceFamily(document.sourceId));
  }
  let pairedLocalesWithBothFamilies = 0;
  for (const [locale, families] of pairedFamilyCoverageByLocale) {
    if (!families.has("project-original") || !families.has("licensed-external")) continue;
    const sampledFamilies = new Set(Object.entries(pairedModel.training.samplesByLocaleAndSource ?? {})
      .filter(([key, count]) => key.startsWith(locale + "|") && count > 0)
      .map(([key]) => getNeuralCharacterSourceFamily(key.slice(locale.length + 1))));
    if (!sampledFamilies.has("project-original") || !sampledFamilies.has("licensed-external")) {
      throw new Error("El candidato emparejado v1.3 omitió una familia disponible en " + locale + ".");
    }
    pairedLocalesWithBothFamilies += 1;
  }
  if (pairedLocalesWithBothFamilies === 0) {
    throw new Error("El candidato v1.3 no demuestra cobertura de variantes con ambas familias.");
  }
  pairedModel.training.sourceFamilyCoverage = {
    localesWithBothFamilies: pairedLocalesWithBothFamilies,
    verified: true
  };
  const pairedCalibrationByLanguage = evaluateGroups(
    pairedModel, calibrationDocuments, item => item.language, 128
  );
  const pairedCalibrationByVariant = evaluateGroups(
    pairedModel, calibrationDocuments, item => item.variant, 64
  );
  if (Object.keys(pairedCalibrationByLanguage).length !== 30 ||
      Object.keys(pairedCalibrationByVariant).length !== 97 ||
      [...Object.values(pairedCalibrationByLanguage), ...Object.values(pairedCalibrationByVariant)]
        .some(item => item.samples <= 0 || !Number.isFinite(item.crossEntropy) ||
          !Number.isFinite(item.perplexity) || !Number.isFinite(item.nextCharacterAccuracy))) {
    throw new Error("El candidato v1.3 requiere calibración finita en los 30 idiomas y 97 variantes.");
  }
  const pairedLanguageMacro = macroEvaluation(pairedCalibrationByLanguage);
  const pairedVariantMacro = macroEvaluation(pairedCalibrationByVariant);
  const pairedScore = {
    macroCrossEntropy: (pairedLanguageMacro.meanCrossEntropy + pairedVariantMacro.meanCrossEntropy) / 2,
    macroUnknownTargetRate: (pairedLanguageMacro.meanUnknownTargetRate + pairedVariantMacro.meanUnknownTargetRate) / 2,
    macroNextCharacterAccuracy: (pairedLanguageMacro.meanNextCharacterAccuracy + pairedVariantMacro.meanNextCharacterAccuracy) / 2
  };
  candidateResults.push({
    candidateId: pairedCandidateId,
    config: pairedTrainingConfig,
    model: pairedModel,
    score: pairedScore,
    calibrationByLanguage: pairedCalibrationByLanguage,
    calibrationByVariant: pairedCalibrationByVariant,
    languageMacro: pairedLanguageMacro,
    variantMacro: pairedVariantMacro,
    pairedWithCandidateId: "expanded-external-feed-v0.5",
    pairedTrainingDistributionVerified: true
  });

  // v1.4 follows calibration-only evidence: IndicCorp improved bn/ta variants
  // on average, while hi regressed consistently and ur was mixed. The held-out
  // test remains untouched until the standard post-selection evaluation.
  const targetedExternalShareByLanguage = Object.fromEntries(
    Object.keys(pairedLanguageSampleQuotas).sort().map(language => [
      language, language === "bn" || language === "ta" ? 0.2 : 0
    ])
  );
  const targetedCandidateId = "family-targeted-weighted-external-feed-v1.4";
  const targetedTrainingConfig = {
    ...pairedReference.model.config,
    samplingStrategy: "round-robin-by-base-language-paired-budget-weighted-source-family-v8",
    licensedExternalSampleShare: 0.2,
    licensedExternalSampleShareByLanguage: targetedExternalShareByLanguage,
    perLanguageSampleQuotasByLanguage: pairedLanguageSampleQuotas,
    perLocaleSampleQuotasByLocale: pairedLocaleSampleQuotas
  };
  const targetedModel = trainNeuralCharacterLanguageModel(trainingDocuments, targetedTrainingConfig);
  const targetedLanguageCountsMatch = JSON.stringify(targetedModel.training.samplesByLanguage) ===
    JSON.stringify(pairedLanguageSampleQuotas);
  const targetedLocaleCountsMatch = JSON.stringify(targetedModel.training.samplesByLocale) ===
    JSON.stringify(pairedLocaleSampleQuotas);
  if (!targetedLanguageCountsMatch || !targetedLocaleCountsMatch ||
      targetedModel.training.samples !== pairedReference.model.training.samples ||
      targetedModel.training.samples > targetedTrainingConfig.maxSamples) {
    throw new Error("El candidato v1.4 no conservó exactamente el presupuesto de v0.5 por idioma y variante.");
  }
  const targetedQuotas = targetedModel.training.samplingDiagnostics.sourceFamilySampleQuotasByLanguage ?? {};
  const targetedActualFamilyCounts = new Map();
  const targetedIndicSamplesByLanguage = Object.fromEntries(
    Object.keys(pairedLanguageSampleQuotas).map(language => [language, 0])
  );
  for (const [localeAndSource, count] of Object.entries(targetedModel.training.samplesByLocaleAndSource ?? {})) {
    const separator = localeAndSource.indexOf("|");
    const locale = localeAndSource.slice(0, separator);
    const sourceId = localeAndSource.slice(separator + 1);
    const language = locale.slice(0, locale.indexOf("/"));
    const family = getNeuralCharacterSourceFamily(sourceId);
    if (!targetedActualFamilyCounts.has(language)) {
      targetedActualFamilyCounts.set(language, { "project-original": 0, "licensed-external": 0 });
    }
    if (family === "project-original" || family === "licensed-external") {
      targetedActualFamilyCounts.get(language)[family] += count;
    }
    if (sourceId === INDICCORP_V2_SOURCE_ID) {
      targetedIndicSamplesByLanguage[language] += count;
    }
  }
  for (const [language, expectedCount] of Object.entries(pairedLanguageSampleQuotas)) {
    const quota = targetedQuotas[language];
    const observed = targetedActualFamilyCounts.get(language) ?? {
      "project-original": 0, "licensed-external": 0
    };
    const total = observed["project-original"] + observed["licensed-external"];
    const expectedShare = targetedExternalShareByLanguage[language];
    if (!quota ||
        observed["project-original"] !== quota["project-original"] ||
        observed["licensed-external"] !== quota["licensed-external"] ||
        total !== expectedCount ||
        targetedModel.training.samplesByLanguage[language] !== expectedCount ||
        observed["licensed-external"] / total > expectedShare + 1 / total ||
        (language === "bn" || language === "ta"
          ? targetedIndicSamplesByLanguage[language] <= 0
          : targetedIndicSamplesByLanguage[language] !== 0)) {
      throw new Error("El recibo de proporción externa dirigida v1.4 no concilia las cuotas reales de " + language + ".");
    }
  }
  if (!(targetedModel.training.samplesBySource?.[INDICCORP_V2_SOURCE_ID] > 0) ||
      targetedModel.training.sourceFamilyBalancing !== true) {
    throw new Error("El candidato v1.4 no consumió IndicCorp CC0 ni reportó balance real de familias.");
  }
  const targetedFamilyCoverageByLocale = new Map();
  for (const document of trainingDocuments) {
    const locale = document.language + "/" + document.variant;
    if (!targetedFamilyCoverageByLocale.has(locale)) targetedFamilyCoverageByLocale.set(locale, new Set());
    targetedFamilyCoverageByLocale.get(locale).add(getNeuralCharacterSourceFamily(document.sourceId));
  }
  let targetedLocalesWithBothFamilies = 0;
  for (const [locale, families] of targetedFamilyCoverageByLocale) {
    const language = locale.slice(0, locale.indexOf("/"));
    if (language !== "bn" && language !== "ta") continue;
    if (!families.has("project-original") || !families.has("licensed-external")) continue;
    const sampledFamilies = new Set(Object.entries(targetedModel.training.samplesByLocaleAndSource ?? {})
      .filter(([key, count]) => key.startsWith(locale + "|") && count > 0)
      .map(([key]) => getNeuralCharacterSourceFamily(key.slice(locale.length + 1))));
    if (!sampledFamilies.has("project-original") || !sampledFamilies.has("licensed-external")) {
      throw new Error("El candidato v1.4 omitió una familia disponible en " + locale + ".");
    }
    targetedLocalesWithBothFamilies += 1;
  }
  if (targetedLocalesWithBothFamilies < 2) {
    throw new Error("El candidato v1.4 no demuestra consumo de ambas familias en bengalí y tamil.");
  }
  targetedModel.training.sourceFamilyCoverage = {
    localesWithBothFamilies: targetedLocalesWithBothFamilies,
    verified: true
  };
  const targetedCalibrationByLanguage = evaluateGroups(
    targetedModel, calibrationDocuments, item => item.language, 128
  );
  const targetedCalibrationByVariant = evaluateGroups(
    targetedModel, calibrationDocuments, item => item.variant, 64
  );
  if (Object.keys(targetedCalibrationByLanguage).length !== 30 ||
      Object.keys(targetedCalibrationByVariant).length !== 97 ||
      [...Object.values(targetedCalibrationByLanguage), ...Object.values(targetedCalibrationByVariant)]
        .some(item => item.samples <= 0 || !Number.isFinite(item.crossEntropy) ||
          !Number.isFinite(item.perplexity) || !Number.isFinite(item.nextCharacterAccuracy))) {
    throw new Error("El candidato v1.4 requiere calibración finita en los 30 idiomas y 97 variantes.");
  }
  const targetedLanguageMacro = macroEvaluation(targetedCalibrationByLanguage);
  const targetedVariantMacro = macroEvaluation(targetedCalibrationByVariant);
  const targetedScore = {
    macroCrossEntropy: (targetedLanguageMacro.meanCrossEntropy + targetedVariantMacro.meanCrossEntropy) / 2,
    macroUnknownTargetRate: (targetedLanguageMacro.meanUnknownTargetRate + targetedVariantMacro.meanUnknownTargetRate) / 2,
    macroNextCharacterAccuracy: (targetedLanguageMacro.meanNextCharacterAccuracy + targetedVariantMacro.meanNextCharacterAccuracy) / 2
  };
  candidateResults.push({
    candidateId: targetedCandidateId,
    config: targetedTrainingConfig,
    model: targetedModel,
    score: targetedScore,
    calibrationByLanguage: targetedCalibrationByLanguage,
    calibrationByVariant: targetedCalibrationByVariant,
    languageMacro: targetedLanguageMacro,
    variantMacro: targetedVariantMacro,
    pairedWithCandidateId: "expanded-external-feed-v0.5",
    pairedTrainingDistributionVerified: true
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
for (const pairedCandidate of candidateResults.filter(item => item.pairedWithCandidateId)) {
  const pairedReference = candidateResults.find(item =>
    item.candidateId === pairedCandidate.pairedWithCandidateId);
  if (!pairedReference) {
    throw new Error("Falta la referencia emparejada de " + pairedCandidate.candidateId + ".");
  }
  const deltas = Object.entries(pairedCandidate.calibrationByVariant).map(([variant, metric]) =>
    metric.crossEntropy - pairedReference.calibrationByVariant[variant].crossEntropy);
  const regressed = deltas.filter(delta => delta > 0.02);
  const worstCount = Math.max(1, Math.ceil(deltas.length * 0.1));
  const worstDecileCrossEntropy = Object.values(pairedCandidate.calibrationByVariant)
    .map(metric => metric.crossEntropy).sort((a, b) => b - a).slice(0, worstCount)
    .reduce((sum, value) => sum + value, 0) / worstCount;
  const referenceWorstDecileCrossEntropy = Object.values(pairedReference.calibrationByVariant)
    .map(metric => metric.crossEntropy).sort((a, b) => b - a).slice(0, worstCount)
    .reduce((sum, value) => sum + value, 0) / worstCount;
  const nextCharacterAccuracyDelta =
    pairedCandidate.score.macroNextCharacterAccuracy - pairedReference.score.macroNextCharacterAccuracy;
  pairedCandidate.pairedRobustCalibration = {
    referenceCandidateId: pairedReference.candidateId,
    variantsCompared: deltas.length,
    variantRegressionCountVsPairedReference: regressed.length,
    variantRegressionRateVsPairedReference: regressed.length / Math.max(1, deltas.length),
    maxVariantRegressionVsPairedReference: Math.max(0, ...deltas),
    worstDecileCrossEntropy,
    referenceWorstDecileCrossEntropy,
    macroNextCharacterAccuracyDelta: nextCharacterAccuracyDelta,
    maxAllowedVariantRegressionRate: 0.2,
    maxAllowedSingleVariantRegression: 0.25,
    maxAllowedWorstDecileRegression: 0.1,
    maxAllowedMacroNextCharacterAccuracyRegression: 0.01,
    robustEligible: deltas.length === 97 &&
      regressed.length / Math.max(1, deltas.length) <= 0.2 &&
      Math.max(0, ...deltas) <= 0.25 &&
      worstDecileCrossEntropy <= referenceWorstDecileCrossEntropy + 0.1 &&
      nextCharacterAccuracyDelta >= -0.01
  };
  // Paired candidates may outrank the baseline only when they pass both the
  // official DATA-30 robustness gate and the exact-budget paired comparison.
  pairedCandidate.robustCalibration.robustEligible =
    pairedCandidate.robustCalibration.robustEligible &&
    pairedCandidate.pairedRobustCalibration.robustEligible;
}
port { readFile, readdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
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
  resolveMotTrainingPolicy,
  classifyMotTrainingFailure
} from "./training-source-coverage.mjs";
import {
  prepareMotV111TrainingCorpus,
  buildMotAssetSha256Index
} from "./audit-mot-v1-11-public-corpus.mjs";
import {
  INDICCORP_V2_COMMIT,
  INDICCORP_V2_SOURCE_ID,
  prepareIndicCorpV2TrainingCorpus
} from "./prepare-indiccorp-v2-training-corpus.mjs";
import { isIndicCorpV2TrainingRequested } from "./indiccorp-v2-training-mode.mjs";
import {
  assertArea2ExternalDatasetAllowed,
  assertArea2IndicCorpV2PreparedRecords
} from "./external-training-source-policy.mjs";
import { admitOwnedOriginalSupplement } from "./owned-original-supplement-intake.mjs";
import { trainMultilingualSubwordTokenizer, encodeMultilingualSubwordText, decodeMultilingualSubwordTokens, selectBalancedTokenizerDocuments } from "./multilingual-subword-tokenizer.mjs";
import {
  trainNeuralCharacterLanguageModel,
  getNeuralCharacterSourceFamily,
  evaluateNeuralCharacterLanguageModel,
  generateNeuralCharacterText,
  serializeNeuralCharacterLanguageModel,
  summarizeNeuralCharacterVocabularyCoverage
} from "./neural-character-language-model.mjs";
import {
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
const supplementInventoryDocuments = supplementInventory.reduce((sum, item) => sum + item.documents, 0);
const supplementDuplicatesExcluded = supplementInventory.reduce((sum, item) =>
  sum + item.duplicateTextRecordsExcluded, 0);
if (supplementInventoryDocuments !== 1136 ||
    supplementTrainingDocuments.length + supplementCalibrationDocuments.length +
      supplementHeldOutDocuments.length + supplementDuplicatesExcluded !== supplementInventoryDocuments ||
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
if (tatoebaPreparedPath || tatoebaReportPath) {
  if (!tatoebaPreparedPath || !tatoebaReportPath) throw new Error("Tatoeba requiere el preparado y su recibo agregado.");
  const preparedPath = await resolvePrivateNarrativeCorpusFile(tatoebaPreparedPath, root);
  const reportPath = await resolvePrivateNarrativeCorpusFile(tatoebaReportPath, root);
  const receipt = JSON.parse(await readFile(reportPath, "utf8"));
  if (receipt.datasetId !== "tatoeba-cc0" || receipt.datasetVersion !== "2026-12-08" || receipt.licenses?.["cc0-1.0"] !== 86954 ||
      receipt.sourceSha256 !== "93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f" ||
      receipt.acceptedDocuments !== 86954 || receipt.sourceTextIncludedInReport !== false) {
    throw new Error("El recibo Tatoeba no coincide con la exportación CC0 aprobada y fijada del 2026-12-08.");
  }
  const rows = parseJsonl(await readFile(preparedPath, "utf8"), "Tatoeba CC0 preparado");
  if (rows.length !== receipt.acceptedDocuments) throw new Error("El número de filas Tatoeba no coincide con el recibo.");
  const seenTatoeba = new Set();
  for (const item of rows) {
    if (item.datasetId !== "tatoeba-cc0" || item.datasetVersion !== "2026-12-08" ||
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
      documentId: item.documentId, sourceId: "tatoeba-cc0", sampleLimit: 8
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
if (externalPackagePath) {
  const privatePath = await resolvePrivateNarrativeCorpusFile(externalPackagePath, root);
  const rows = parseJsonl(await readFile(privatePath, "utf8"), "Paquete externo");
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
// MOT is attempted automatically for external training runs. It remains optional
// in that mode so an unavailable MOT release cannot block Tatoeba/Wikisource.
const motTrainingPolicy = resolveMotTrainingPolicy({
  requestedValue: process.env.DATA30_INCLUDE_MOT_TRAINING,
  externalCorpusPresent: Boolean(tatoebaPreparedPath || externalPackagePath)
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
  admittedDocumentsByLanguage: {}
};
if (includeMotTraining) {
try {
const motAcquisition = await prepareMotV111TrainingCorpus({
  maxDocumentsPerLanguage: 512
});
const motReport = motAcquisition.report;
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
let motCalibrationOrTestOverlapRejected = 0;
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
    continue;
  }
  if (motSeenHashes.has(textHash) || existingTrainingTextHashes.has(textHash)) {
    motDuplicateTrainingTextsRejected += 1;
    continue;
  }
  motSeenHashes.add(textHash);
  motDocuments.push(item);
}
const motTrainingLanguages = new Set(motDocuments.map(item => item.language));
if (motTrainingLanguages.size !== 9 ||
    motReport.targetLanguages.some(language => !motTrainingLanguages.has(language)) ||
    motReport.targetLanguages.some(language =>
      motDocuments.filter(item => item.language === language).length < 32)) {
  throw new Error("MOT no aportó al menos 32 documentos únicos train-only en cada uno de sus nueve idiomas.");
}
motMetadata = {
  status: "admitted-to-training-input",
  datasetVersion: motReport.datasetVersion,
  license: motReport.license,
  preparedDocuments: motRows.length,
  admittedDocuments: motDocuments.length,
  languageCount: motTrainingLanguages.size,
  validArticleDocuments: motReport.totals.validArticleDocuments,
  duplicateTrainingTextsRejected: motDuplicateTrainingTextsRejected,
  calibrationOrTestOverlapRejected: motCalibrationOrTestOverlapRejected,
  assetSha256: motAssetSha256,
  admittedDocumentsByLanguage: Object.fromEntries([...motTrainingLanguages].sort()
    .map(language => [language, motDocuments.filter(item => item.language === language).length]))
};
} catch (error) {
  motDocuments = [];
  if (motTrainingPolicy.required) throw error;
  motMetadata.status = "skipped-optional-source-gate";
  motMetadata.failureClass = classifyMotTrainingFailure(error);
  process.stderr.write(
    "MOT opcional no superó sus controles de adquisición; el entrenamiento continúa con las demás fuentes autorizadas.\n"
  );
}
}
const indicRequested = isIndicCorpV2TrainingRequested(process.env);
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

// Train the tokenizer only on training partitions and cap every exact locale equally.
const tokenizerTrainingDocuments = selectBalancedTokenizerDocuments(trainingDocuments, {
  // Reuse the full per-language budget already admitted for BPE training.
  // This improves script/variant representation without letting large languages dominate.
  maxPerLanguage: 192
});
const subwordTokenizer = trainMultilingualSubwordTokenizer(tokenizerTrainingDocuments, {
  // Expand direct Unicode coverage for CJK and other high-cardinality scripts.
  // Keep merge capacity fixed so the added budget primarily buys character IDs,
  // reducing UTF-8 byte fallback rather than simply growing longer merged tokens.
  maxVocabulary: 4096, maxMergeOperations: 256, minPairFrequency: 2
});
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

const subwordTrainingDocumentCapPerLanguage = 512;
const subwordTrainingDocuments = selectBalancedTokenizerDocuments(trainingDocuments, {
  maxPerLanguage: subwordTrainingDocumentCapPerLanguage
});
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
const subwordModel = trainNeuralSubwordLanguageModel(subwordTokenizer, subwordTrainingDocuments, {
  embeddingSize: 8, hiddenSize: 16, contextLength: 4, epochs: 3,
  learningRate: 0.025, maxSamples: 48000, perDocumentLimit: 64,
  perLocaleSampleLimit: 1600, perLanguageSampleLimit: 1600, seed: 30121026,
  balanceSourceFamilies: true
});
const subwordTrainingSourceCoverage = summarizeTrainingSampleSourceCoverage(
  subwordTrainingDocuments, subwordModel.training
);
const indicMlpSamples = indicRequested
  ? assertIndicCorpTrainingSamples(subwordModel.training, "BPE-MLP")
  : { samples: 0, byLanguage: emptyIndicLanguageCounts() };
// External BPE training must consume a materially larger sample set and both licensed sources.
if (tatoebaDocuments.length > 0 && externalDocuments.length > 0) {
  const sourceSamples = subwordModel.training.samplesBySource;
  if (subwordModel.training.samples < 5000 ||
      !(sourceSamples["tatoeba-cc0"] > 0) ||
      !(sourceSamples["wikimedia-wikisource"] > 0)) {
    throw new Error("El entrenamiento BPE externo requiere al menos 5.000 muestras reales y contribución de Tatoeba CC0 y Wikisource.");
  }
}
if (motDocuments.length > 0 && !(subwordModel.training.samplesBySource["multilingual-open-text-mot"] > 0)) {
  throw new Error("MOT fue admitido pero no aportó muestras reales al entrenamiento BPE-MLP.");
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
const transformerModel = trainNeuralSubwordTransformer(subwordTokenizer, subwordTrainingDocuments, {
  embeddingSize: 8, hiddenSize: 16, contextLength: 4, epochs: 3,
  learningRate: 0.015, maxSamples: 48000, perDocumentLimit: 64,
  perLocaleSampleLimit: 1600, perLanguageSampleLimit: 1600, seed: 30121026,
  balanceSourceFamilies: true
});
const transformerTrainingSourceCoverage = summarizeTrainingSampleSourceCoverage(
  subwordTrainingDocuments, transformerModel.training
);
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
if (motDocuments.length > 0 && !(transformerModel.training.samplesBySource["multilingual-open-text-mot"] > 0)) {
  throw new Error("MOT fue admitido pero no aportó muestras reales al Transformer.");
}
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
    // v1.2 keeps per-language availability caps and limits licensed text
    // to at most 20% of actually selected samples when both families exist.
    // Scarce project-original supply reduces total samples instead of inflating
    // the external share to fill an aspirational language budget.
    candidateId: "family-weighted-external-feed-v1.2",
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 16, contextLength: 8, epochs: 2,
    learningRate: 0.035, maxSamples: 96000, perDocumentLimit: 96,
    perLocaleSampleLimit: 1024, perLanguageSampleLimit: 3200,
    samplingStrategy: "round-robin-by-base-language-weighted-source-family-across-variants-v7",
    licensedExternalSampleShare: 0.2,
    seed: 30120826
  });
}
if (tatoebaDocuments.length > 0 || externalDocuments.length > 0 || motDocuments.length > 0) {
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
  const candidateModel = trainNeuralCharacterLanguageModel(trainingDocuments, trainingConfig);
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
      candidateModel.training.samplingStrategy === "round-robin-by-base-language-weighted-source-family-across-variants-v7") {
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
      candidateModel.training.samplingStrategy === "round-robin-by-base-language-weighted-source-family-across-variants-v7" ||
      candidateModel.training.samplingStrategy === "round-robin-by-base-language-paired-budget-weighted-source-family-v8") {
    const familyCounts = candidateModel.training.samplesBySourceFamily ?? {};
    if (!(familyCounts["project-original"] > 0) || !(familyCounts["licensed-external"] > 0)) {
      throw new Error("El muestreador por familias debe consumir originales y datos externos autorizados.");
    }
    const requiredExternalSources = new Set([
      ...tatoebaDocuments, ...externalDocuments, ...motDocuments, ...indicDocuments
    ].map(item => item.sourceId));
    const missingExternalSources = [...requiredExternalSources]
      .filter(sourceId => !(candidateModel.training.samplesBySource?.[sourceId] > 0));
    if (missingExternalSources.length > 0) {
      throw new Error("El muestreador por familias omitió fuentes externas admitidas: " +
        missingExternalSources.join(", "));
    }
    const familyAvailabilityByLocale = new Map();
    for (const document of trainingDocuments) {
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
    if (candidateModel.training.samplingStrategy ===
        "round-robin-by-base-language-weighted-source-family-across-variants-v7" ||
        candidateModel.training.samplingStrategy ===
        "round-robin-by-base-language-paired-budget-weighted-source-family-v8") {
      const configuredShare = trainingConfig.licensedExternalSampleShare;
      const planned = candidateModel.training.samplingDiagnostics.sourceFamilySampleQuotasByLanguage ?? {};
      const actual = new Map();
      for (const [localeAndSource, count] of Object.entries(
        candidateModel.training.samplesByLocaleAndSource ?? {}
      )) {
        const separator = localeAndSource.indexOf("|");
        const locale = localeAndSource.slice(0, separator);
        const sourceId = localeAndSource.slice(separator + 1);
        const language = locale.slice(0, locale.indexOf("/"));
        const family = getNeuralCharacterSourceFamily(sourceId);
        if (!actual.has(language)) actual.set(language, { "project-original": 0, "licensed-external": 0 });
        if (family === "project-original" || family === "licensed-external") {
          actual.get(language)[family] += count;
        }
      }
      const languagesWithBoth = Object.entries(planned).filter(([, quotas]) =>
        quotas["project-original"] > 0 && quotas["licensed-external"] > 0
      );
      if (languagesWithBoth.length === 0) {
        throw new Error("El candidato ponderado no equilibró ningún idioma con ambas familias.");
      }
      for (const [language, quotas] of languagesWithBoth) {
        const observed = actual.get(language) ?? { "project-original": 0, "licensed-external": 0 };
        if (observed["project-original"] !== quotas["project-original"] ||
            observed["licensed-external"] !== quotas["licensed-external"]) {
          throw new Error("Las cuotas ponderadas reales no coinciden con el recibo por idioma: " + language);
        }
        const total = observed["project-original"] + observed["licensed-external"];
        const observedShare = observed["licensed-external"] / Math.max(1, total);
        if (observedShare > configuredShare + 1 / Math.max(1, total)) {
          throw new Error("La proporción externa supera el máximo ponderado en " + language);
        }
      }
    }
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
if (indicDocuments.length > 0) {
  const pairedReference = candidateResults.find(item =>
    item.candidateId === "expanded-external-feed-v0.5");
  if (!pairedReference) {
    throw new Error("El candidato emparejado v1.3 requiere expanded-external-feed-v0.5 como referencia.");
  }
  const pairedLanguageSampleQuotas = { ...pairedReference.model.training.samplesByLanguage };
  const pairedLocaleSampleQuotas = { ...pairedReference.model.training.samplesByLocale };
  const pairedCandidateId = "family-paired-weighted-external-feed-v1.3";
  const pairedTrainingConfig = {
    ...pairedReference.model.config,
    samplingStrategy: "round-robin-by-base-language-paired-budget-weighted-source-family-v8",
    licensedExternalSampleShare: 0.2,
    perLanguageSampleQuotasByLanguage: pairedLanguageSampleQuotas,
    perLocaleSampleQuotasByLocale: pairedLocaleSampleQuotas
  };
  const pairedModel = trainNeuralCharacterLanguageModel(trainingDocuments, pairedTrainingConfig);
  const pairedLanguageCountsMatch = JSON.stringify(pairedModel.training.samplesByLanguage) ===
    JSON.stringify(pairedLanguageSampleQuotas);
  const pairedLocaleCountsMatch = JSON.stringify(pairedModel.training.samplesByLocale) ===
    JSON.stringify(pairedLocaleSampleQuotas);
  if (!pairedLanguageCountsMatch || !pairedLocaleCountsMatch ||
      pairedModel.training.samples !== pairedReference.model.training.samples ||
      pairedModel.training.samples > pairedTrainingConfig.maxSamples) {
    throw new Error("El candidato v1.3 no conservó exactamente el presupuesto de v0.5 por cada idioma base.");
  }
  if (!(pairedModel.training.samplesBySource?.[INDICCORP_V2_SOURCE_ID] > 0) ||
      !(pairedModel.training.samplesBySourceFamily?.["project-original"] > 0) ||
      !(pairedModel.training.samplesBySourceFamily?.["licensed-external"] > 0)) {
    throw new Error("El candidato emparejado debe consumir originales y muestras IndicCorp CC0 reales.");
  }
  const pairedQuotas = pairedModel.training.samplingDiagnostics.sourceFamilySampleQuotasByLanguage ?? {};
  const actualFamilyCounts = new Map();
  for (const [localeAndSource, count] of Object.entries(pairedModel.training.samplesByLocaleAndSource ?? {})) {
    const separator = localeAndSource.indexOf("|");
    const locale = localeAndSource.slice(0, separator);
    const sourceId = localeAndSource.slice(separator + 1);
    const language = locale.slice(0, locale.indexOf("/"));
    const family = getNeuralCharacterSourceFamily(sourceId);
    if (!actualFamilyCounts.has(language)) {
      actualFamilyCounts.set(language, { "project-original": 0, "licensed-external": 0 });
    }
    if (family === "project-original" || family === "licensed-external") {
      actualFamilyCounts.get(language)[family] += count;
    }
  }
  for (const [language, expectedCount] of Object.entries(pairedLanguageSampleQuotas)) {
    const quota = pairedQuotas[language];
    const observed = actualFamilyCounts.get(language) ?? {
      "project-original": 0, "licensed-external": 0
    };
    const total = observed["project-original"] + observed["licensed-external"];
    if (!quota ||
        observed["project-original"] !== quota["project-original"] ||
        observed["licensed-external"] !== quota["licensed-external"] ||
        total !== expectedCount ||
        pairedModel.training.samplesByLanguage[language] !== expectedCount ||
        observed["licensed-external"] / total > 0.2 + 1 / total) {
      throw new Error("El recibo emparejado v1.3 no concilia las cuotas reales de " + language + ".");
    }
  }
  const pairedFamilyCoverageByLocale = new Map();
  for (const document of trainingDocuments) {
    const locale = document.language + "/" + document.variant;
    if (!pairedFamilyCoverageByLocale.has(locale)) pairedFamilyCoverageByLocale.set(locale, new Set());
    pairedFamilyCoverageByLocale.get(locale).add(getNeuralCharacterSourceFamily(document.sourceId));
  }
  let pairedLocalesWithBothFamilies = 0;
  for (const [locale, families] of pairedFamilyCoverageByLocale) {
    if (!families.has("project-original") || !families.has("licensed-external")) continue;
    const sampledFamilies = new Set(Object.entries(pairedModel.training.samplesByLocaleAndSource ?? {})
      .filter(([key, count]) => key.startsWith(locale + "|") && count > 0)
      .map(([key]) => getNeuralCharacterSourceFamily(key.slice(locale.length + 1))));
    if (!sampledFamilies.has("project-original") || !sampledFamilies.has("licensed-external")) {
      throw new Error("El candidato emparejado v1.3 omitió una familia disponible en " + locale + ".");
    }
    pairedLocalesWithBothFamilies += 1;
  }
  if (pairedLocalesWithBothFamilies === 0) {
    throw new Error("El candidato v1.3 no demuestra cobertura de variantes con ambas familias.");
  }
  pairedModel.training.sourceFamilyCoverage = {
    localesWithBothFamilies: pairedLocalesWithBothFamilies,
    verified: true
  };
  const pairedCalibrationByLanguage = evaluateGroups(
    pairedModel, calibrationDocuments, item => item.language, 128
  );
  const pairedCalibrationByVariant = evaluateGroups(
    pairedModel, calibrationDocuments, item => item.variant, 64
  );
  if (Object.keys(pairedCalibrationByLanguage).length !== 30 ||
      Object.keys(pairedCalibrationByVariant).length !== 97 ||
      [...Object.values(pairedCalibrationByLanguage), ...Object.values(pairedCalibrationByVariant)]
        .some(item => item.samples <= 0 || !Number.isFinite(item.crossEntropy) ||
          !Number.isFinite(item.perplexity) || !Number.isFinite(item.nextCharacterAccuracy))) {
    throw new Error("El candidato v1.3 requiere calibración finita en los 30 idiomas y 97 variantes.");
  }
  const pairedLanguageMacro = macroEvaluation(pairedCalibrationByLanguage);
  const pairedVariantMacro = macroEvaluation(pairedCalibrationByVariant);
  const pairedScore = {
    macroCrossEntropy: (pairedLanguageMacro.meanCrossEntropy + pairedVariantMacro.meanCrossEntropy) / 2,
    macroUnknownTargetRate: (pairedLanguageMacro.meanUnknownTargetRate + pairedVariantMacro.meanUnknownTargetRate) / 2,
    macroNextCharacterAccuracy: (pairedLanguageMacro.meanNextCharacterAccuracy + pairedVariantMacro.meanNextCharacterAccuracy) / 2
  };
  candidateResults.push({
    candidateId: pairedCandidateId,
    config: pairedTrainingConfig,
    model: pairedModel,
    score: pairedScore,
    calibrationByLanguage: pairedCalibrationByLanguage,
    calibrationByVariant: pairedCalibrationByVariant,
    languageMacro: pairedLanguageMacro,
    variantMacro: pairedVariantMacro,
    pairedWithCandidateId: "expanded-external-feed-v0.5",
    pairedTrainingDistributionVerified: true
  });

  // v1.4 follows calibration-only evidence: IndicCorp improved bn/ta variants
  // on average, while hi regressed consistently and ur was mixed. The held-out
  // test remains untouched until the standard post-selection evaluation.
  const targetedExternalShareByLanguage = Object.fromEntries(
    Object.keys(pairedLanguageSampleQuotas).sort().map(language => [
      language, language === "bn" || language === "ta" ? 0.2 : 0
    ])
  );
  const targetedCandidateId = "family-targeted-weighted-external-feed-v1.4";
  const targetedTrainingConfig = {
    ...pairedReference.model.config,
    samplingStrategy: "round-robin-by-base-language-paired-budget-weighted-source-family-v8",
    licensedExternalSampleShare: 0.2,
    licensedExternalSampleShareByLanguage: targetedExternalShareByLanguage,
    perLanguageSampleQuotasByLanguage: pairedLanguageSampleQuotas,
    perLocaleSampleQuotasByLocale: pairedLocaleSampleQuotas
  };
  const targetedModel = trainNeuralCharacterLanguageModel(trainingDocuments, targetedTrainingConfig);
  const targetedLanguageCountsMatch = JSON.stringify(targetedModel.training.samplesByLanguage) ===
    JSON.stringify(pairedLanguageSampleQuotas);
  const targetedLocaleCountsMatch = JSON.stringify(targetedModel.training.samplesByLocale) ===
    JSON.stringify(pairedLocaleSampleQuotas);
  if (!targetedLanguageCountsMatch || !targetedLocaleCountsMatch ||
      targetedModel.training.samples !== pairedReference.model.training.samples ||
      targetedModel.training.samples > targetedTrainingConfig.maxSamples) {
    throw new Error("El candidato v1.4 no conservó exactamente el presupuesto de v0.5 por idioma y variante.");
  }
  const targetedQuotas = targetedModel.training.samplingDiagnostics.sourceFamilySampleQuotasByLanguage ?? {};
  const targetedActualFamilyCounts = new Map();
  const targetedIndicSamplesByLanguage = Object.fromEntries(
    Object.keys(pairedLanguageSampleQuotas).map(language => [language, 0])
  );
  for (const [localeAndSource, count] of Object.entries(targetedModel.training.samplesByLocaleAndSource ?? {})) {
    const separator = localeAndSource.indexOf("|");
    const locale = localeAndSource.slice(0, separator);
    const sourceId = localeAndSource.slice(separator + 1);
    const language = locale.slice(0, locale.indexOf("/"));
    const family = getNeuralCharacterSourceFamily(sourceId);
    if (!targetedActualFamilyCounts.has(language)) {
      targetedActualFamilyCounts.set(language, { "project-original": 0, "licensed-external": 0 });
    }
    if (family === "project-original" || family === "licensed-external") {
      targetedActualFamilyCounts.get(language)[family] += count;
    }
    if (sourceId === INDICCORP_V2_SOURCE_ID) {
      targetedIndicSamplesByLanguage[language] += count;
    }
  }
  for (const [language, expectedCount] of Object.entries(pairedLanguageSampleQuotas)) {
    const quota = targetedQuotas[language];
    const observed = targetedActualFamilyCounts.get(language) ?? {
      "project-original": 0, "licensed-external": 0
    };
    const total = observed["project-original"] + observed["licensed-external"];
    const expectedShare = targetedExternalShareByLanguage[language];
    if (!quota ||
        observed["project-original"] !== quota["project-original"] ||
        observed["licensed-external"] !== quota["licensed-external"] ||
        total !== expectedCount ||
        targetedModel.training.samplesByLanguage[language] !== expectedCount ||
        observed["licensed-external"] / total > expectedShare + 1 / total ||
        (language === "bn" || language === "ta"
          ? targetedIndicSamplesByLanguage[language] <= 0
          : targetedIndicSamplesByLanguage[language] !== 0)) {
      throw new Error("El recibo de proporción externa dirigida v1.4 no concilia las cuotas reales de " + language + ".");
    }
  }
  if (!(targetedModel.training.samplesBySource?.[INDICCORP_V2_SOURCE_ID] > 0) ||
      targetedModel.training.sourceFamilyBalancing !== true) {
    throw new Error("El candidato v1.4 no consumió IndicCorp CC0 ni reportó balance real de familias.");
  }
  const targetedFamilyCoverageByLocale = new Map();
  for (const document of trainingDocuments) {
    const locale = document.language + "/" + document.variant;
    if (!targetedFamilyCoverageByLocale.has(locale)) targetedFamilyCoverageByLocale.set(locale, new Set());
    targetedFamilyCoverageByLocale.get(locale).add(getNeuralCharacterSourceFamily(document.sourceId));
  }
  let targetedLocalesWithBothFamilies = 0;
  for (const [locale, families] of targetedFamilyCoverageByLocale) {
    const language = locale.slice(0, locale.indexOf("/"));
    if (language !== "bn" && language !== "ta") continue;
    if (!families.has("project-original") || !families.has("licensed-external")) continue;
    const sampledFamilies = new Set(Object.entries(targetedModel.training.samplesByLocaleAndSource ?? {})
      .filter(([key, count]) => key.startsWith(locale + "|") && count > 0)
      .map(([key]) => getNeuralCharacterSourceFamily(key.slice(locale.length + 1))));
    if (!sampledFamilies.has("project-original") || !sampledFamilies.has("licensed-external")) {
      throw new Error("El candidato v1.4 omitió una familia disponible en " + locale + ".");
    }
    targetedLocalesWithBothFamilies += 1;
  }
  if (targetedLocalesWithBothFamilies < 2) {
    throw new Error("El candidato v1.4 no demuestra consumo de ambas familias en bengalí y tamil.");
  }
  targetedModel.training.sourceFamilyCoverage = {
    localesWithBothFamilies: targetedLocalesWithBothFamilies,
    verified: true
  };
  const targetedCalibrationByLanguage = evaluateGroups(
    targetedModel, calibrationDocuments, item => item.language, 128
  );
  const targetedCalibrationByVariant = evaluateGroups(
    targetedModel, calibrationDocuments, item => item.variant, 64
  );
  if (Object.keys(targetedCalibrationByLanguage).length !== 30 ||
      Object.keys(targetedCalibrationByVariant).length !== 97 ||
      [...Object.values(targetedCalibrationByLanguage), ...Object.values(targetedCalibrationByVariant)]
        .some(item => item.samples <= 0 || !Number.isFinite(item.crossEntropy) ||
          !Number.isFinite(item.perplexity) || !Number.isFinite(item.nextCharacterAccuracy))) {
    throw new Error("El candidato v1.4 requiere calibración finita en los 30 idiomas y 97 variantes.");
  }
  const targetedLanguageMacro = macroEvaluation(targetedCalibrationByLanguage);
  const targetedVariantMacro = macroEvaluation(targetedCalibrationByVariant);
  const targetedScore = {
    macroCrossEntropy: (targetedLanguageMacro.meanCrossEntropy + targetedVariantMacro.meanCrossEntropy) / 2,
    macroUnknownTargetRate: (targetedLanguageMacro.meanUnknownTargetRate + targetedVariantMacro.meanUnknownTargetRate) / 2,
    macroNextCharacterAccuracy: (targetedLanguageMacro.meanNextCharacterAccuracy + targetedVariantMacro.meanNextCharacterAccuracy) / 2
  };
  candidateResults.push({
    candidateId: targetedCandidateId,
    config: targetedTrainingConfig,
    model: targetedModel,
    score: targetedScore,
    calibrationByLanguage: targetedCalibrationByLanguage,
    calibrationByVariant: targetedCalibrationByVariant,
    languageMacro: targetedLanguageMacro,
    variantMacro: targetedVariantMacro,
    pairedWithCandidateId: "expanded-external-feed-v0.5",
    pairedTrainingDistributionVerified: true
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
const pairedWeightedCandidate = candidateResults.find(item =>
  item.candidateId === "family-paired-weighted-external-feed-v1.3");
const pairedWeightedReference = candidateResults.find(item =>
  item.candidateId === "expanded-external-feed-v0.5");
if (pairedWeightedCandidate && pairedWeightedReference) {
  const deltas = Object.entries(pairedWeightedCandidate.calibrationByVariant).map(([variant, metric]) =>
    metric.crossEntropy - pairedWeightedReference.calibrationByVariant[variant].crossEntropy);
  const regressed = deltas.filter(delta => delta > 0.02);
  const worstCount = Math.max(1, Math.ceil(deltas.length * 0.1));
  const worstDecileCrossEntropy = Object.values(pairedWeightedCandidate.calibrationByVariant)
    .map(metric => metric.crossEntropy).sort((a, b) => b - a).slice(0, worstCount)
    .reduce((sum, value) => sum + value, 0) / worstCount;
  const referenceWorstDecileCrossEntropy = Object.values(pairedWeightedReference.calibrationByVariant)
    .map(metric => metric.crossEntropy).sort((a, b) => b - a).slice(0, worstCount)
    .reduce((sum, value) => sum + value, 0) / worstCount;
  const nextCharacterAccuracyDelta =
    pairedWeightedCandidate.score.macroNextCharacterAccuracy -
    pairedWeightedReference.score.macroNextCharacterAccuracy;
  pairedWeightedCandidate.pairedRobustCalibration = {
    referenceCandidateId: pairedWeightedReference.candidateId,
    variantsCompared: deltas.length,
    variantRegressionCountVsPairedReference: regressed.length,
    variantRegressionRateVsPairedReference: regressed.length / Math.max(1, deltas.length),
    maxVariantRegressionVsPairedReference: Math.max(0, ...deltas),
    worstDecileCrossEntropy,
    referenceWorstDecileCrossEntropy,
    macroNextCharacterAccuracyDelta: nextCharacterAccuracyDelta,
    maxAllowedVariantRegressionRate: 0.2,
    maxAllowedSingleVariantRegression: 0.25,
    maxAllowedWorstDecileRegression: 0.1,
    maxAllowedMacroNextCharacterAccuracyRegression: 0.01,
    robustEligible: deltas.length === 97 &&
      regressed.length / Math.max(1, deltas.length) <= 0.2 &&
      Math.max(0, ...deltas) <= 0.25 &&
      worstDecileCrossEntropy <= referenceWorstDecileCrossEntropy + 0.1 &&
      nextCharacterAccuracyDelta >= -0.01
  };
  // v1.3 may outrank v0.5 only if it passes both the official base gate
  // and its stricter paired comparison against the exact same training budget.
  pairedWeightedCandidate.robustCalibration.robustEligible =
    pairedWeightedCandidate.robustCalibration.robustEligible &&
    pairedWeightedCandidate.pairedRobustCalibration.robustEligible;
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
  const controlTrainingDocuments = trainingDocuments.filter(item =>
    item.sourceId !== INDICCORP_V2_SOURCE_ID
  );
  const controlLanguages = new Set(controlTrainingDocuments.map(item => item.language));
  const controlVariants = new Set(controlTrainingDocuments.map(item => item.variant));
  if (controlLanguages.size !== 30 || controlVariants.size !== 97) {
    throw new Error("IndicCorp ablation control no conserva cobertura base de 30 idiomas y 97 variantes.");
  }
  const controlModel = trainNeuralCharacterLanguageModel(
    controlTrainingDocuments, selectedCandidate.config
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
  const source = trainingDocuments.find(item => item.language === language);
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
const trainingSourceCoverage = summarizeTrainingSourceCoverage(trainingDocuments);
const trainOnlyExternalSources = [...new Set(
  [...tatoebaDocuments, ...externalDocuments, ...motDocuments, ...indicDocuments].map(item => item.sourceId)
)].sort();
const serializeCandidateResult = item => ({
  candidateId:item.candidateId,
  config:item.config,
  trainingSamples:item.model.training.samples,
  trainingSamplesByLanguage:item.model.training.samplesByLanguage,
  trainingSamplesByLocale:item.model.training.samplesByLocale,
  trainingSamplesBySource:item.model.training.samplesBySource,
  trainingSamplesBySourceFamily:item.model.training.samplesBySourceFamily,
  sourceFamilyCoverage:item.model.training.sourceFamilyCoverage ?? null,
  sourceFamilySampleQuotasByLanguage:
    item.model.training.samplingDiagnostics?.sourceFamilySampleQuotasByLanguage ?? {},
  trainingSamplesByLocaleAndSource:item.model.training.samplesByLocaleAndSource,
  actualVocabularySize:item.model.vocabularySize,
  calibrationScore:item.score,
  calibrationMacroByLanguage:item.languageMacro,
  calibrationMacroByVariant:item.variantMacro,
  robustCalibration:item.robustCalibration,
  pairedTrainingDistributionVerified:item.pairedTrainingDistributionVerified ?? null,
  pairedWithCandidateId:item.pairedWithCandidateId ?? null,
  pairedRobustCalibration:item.pairedRobustCalibration ?? null,
  calibrationByVariant:item.calibrationByVariant
});
const baseCandidateIds = new Set([
  "expanded-sample-budget-v0.3",
  "expanded-external-feed-v0.5"
]);
const report = {
  status: "trained-and-evaluated-experimental-autoregressive-model",
  trainingSourceCoverage,
  modelVersion: model.version,
  architecture: model.architecture,
  trainingDocuments: trainingDocuments.length,
  projectOriginalTrainingDocuments: ownedTraining.length,
  projectSupplementInventoryDocuments: supplementInventoryDocuments,
  projectSupplementTrainingDocuments: supplementTrainingDocuments.length,
  projectSupplementCalibrationDocuments: supplementCalibrationDocuments.length,
  projectSupplementHeldOutDocuments: supplementHeldOutDocuments.length,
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
  motDatasetVersion: motMetadata.datasetVersion,
  motLicense: motMetadata.license,
  motTrainingDocuments: motMetadata.admittedDocuments,
  motPreparedDocuments: motMetadata.preparedDocuments,
  motValidArticleDocumentsAvailable: motMetadata.validArticleDocuments,
  motLanguageCount: motMetadata.languageCount,
  motDuplicateTrainingTextsRejected: motMetadata.duplicateTrainingTextsRejected,
  motCalibrationOrTestOverlapRejected: motMetadata.calibrationOrTestOverlapRejected,
  motAssetSha256: motMetadata.assetSha256,
  motTrainingDocumentsByLanguage: motMetadata.admittedDocumentsByLanguage,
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
