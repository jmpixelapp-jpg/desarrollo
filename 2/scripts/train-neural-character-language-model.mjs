import { readFile, readdir, writeFile, mkdtemp, rm } from "node:fs/promises";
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
import {
  assertArea2ExternalDatasetAllowed,
  assertArea2IndicCorpV2PreparedRecords
} from "./external-training-source-policy.mjs";
import { prepareWikisourceTrainingCorpus } from "./prepare-wikisource-training-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { admitOwnedOriginalSupplement } from "./owned-original-supplement-intake.mjs";
import { trainMultilingualSubwordTokenizer, encodeMultilingualSubwordText, decodeMultilingualSubwordTokens, selectBalancedTokenizerDocuments } from "./multilingual-subword-tokenizer.mjs";
import {
  trainNeuralCharacterLanguageModel,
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
// Only the exact page/revision/work/transcription licenses reviewed in the pinned
// manifest are imported. Raw text remains in ephemeral private staging, never in git.
const WIKISOURCE_DATASET_ID = "wikimedia-wikisource";
const WIKISOURCE_MANIFEST_PATH = join(
  root, "2/data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json"
);
const WIKISOURCE_DATASET_VERSION =
  "2026-12-09-multilingual-wikisource-35-pages-30-languages-33-works";
const wikisourceRequested = Boolean(
  process.env.DATA30_INCLUDE_WIKISOURCE_TRAINING === "1" ||
  (process.env.GITHUB_ACTIONS === "true" &&
   process.env.DATA30_DISABLE_WIKISOURCE_TRAINING !== "1")
);
let wikisourceDocuments = [];
let wikisourceMetadata = {
  datasetVersion: null, preparedPages: 0, preparedLanguageCount: 0,
  admittedDocuments: 0, languageCount: 0, documentsByLanguage: {},
  licenseCounts: {}, duplicateTrainingTextsRejected: 0,
  calibrationOrTestOverlapRejected: 0
};
if (wikisourceRequested) {
  assertArea2ExternalDatasetAllowed(WIKISOURCE_DATASET_ID, "training");
  const manifest = JSON.parse(await readFile(WIKISOURCE_MANIFEST_PATH, "utf8"));
  if (manifest.schemaVersion !== "1.0.0" ||
      manifest.datasetId !== WIKISOURCE_DATASET_ID ||
      manifest.datasetVersion !== WIKISOURCE_DATASET_VERSION ||
      manifest.reviewPolicy !== "assistant-ai-evidence-review" ||
      manifest.reviewAssurance !== "assistant-ai-reviewed-not-human-or-legal-certification" ||
      !Array.isArray(manifest.pages) || manifest.pages.length !== 35 ||
      new Set(manifest.pages.map(page => page.baseLanguage)).size !== 30 ||
      manifest.pages.some(page => page.workLicense !== "public-domain" ||
        page.rightsReview?.status !== "approved" ||
        page.rightsReview?.reviewMethod !== "assistant-ai-evidence-review" ||
        !Number.isSafeInteger(page.expectedPageId) || page.expectedPageId <= 0 ||
        !Number.isSafeInteger(page.expectedRevisionId) || page.expectedRevisionId <= 0 ||
        !["cc-by-sa-3.0", "cc-by-sa-4.0", "cc-by-3.0", "cc-by-4.0", "cc0-1.0"]
          .includes(page.expectedTranscriptionLicenseId))) {
    throw new Error("El manifiesto Wikisource no coincide con los 35 pins aprobados para 30 idiomas.");
  }
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const stagingRoot = await mkdtemp(join(tmpdir(), "data30-wikisource-private-"));
  try {
    const acquisition = await prepareWikisourceTrainingCorpus({
      manifestPath: WIKISOURCE_MANIFEST_PATH,
      datasetVersion: manifest.datasetVersion,
      outputRoot: stagingRoot, catalog, delayMs: 3000, minCodePoints: 120, maxPages: 35
    });
    if (acquisition.status !== "prepared-external-candidates-not-independent-rights-certification" ||
        acquisition.pagesPrepared !== manifest.pages.length ||
        acquisition.languageCount !== 30 ||
        acquisition.completeBaseLanguageCoverage !== true ||
        acquisition.missingBaseLanguages.length !== 0 ||
        acquisition.privacy?.sourceTextIncluded !== false ||
        acquisition.privacy?.individualDocumentIdsIncluded !== false ||
        acquisition.privacy?.individualHashesIncluded !== false ||
        acquisition.gates?.data30InventoryEffect !== "none" ||
        acquisition.sourceAuthorization?.productRuntimeIntake !== false) {
      throw new Error("Wikisource no superó los gates de derechos, cobertura y privacidad.");
    }
    const preparedPath = join(stagingRoot, WIKISOURCE_DATASET_ID, manifest.datasetVersion, "prepared-training.jsonl");
    const rows = parseJsonl(await readFile(preparedPath, "utf8"), "Wikisource train-only");
    if (rows.length !== manifest.pages.length) throw new Error("El recuento de páginas Wikisource no coincide con el manifiesto.");
    const pins = new Map(manifest.pages.map(page => [
      page.sourceEdition + ":" + page.expectedPageId + ":" + page.expectedRevisionId, page
    ]));
    const existing = new Set([...ownedTraining, ...supplementTrainingDocuments, ...tatoebaDocuments, ...externalDocuments]
      .map(item => sha256(item.text.normalize("NFC"))));
    const heldOutHashes = new Set([...calibrationDocuments, ...heldOut, ...supplementHeldOutDocuments]
      .map(item => sha256(item.text.normalize("NFC"))));
    const seen = new Set();
    for (const item of rows) {
      const source = item.wikisource;
      const pin = source && pins.get(source.sourceEdition + ":" + source.pageId + ":" + source.revisionId);
      const attributionRequired = ["cc-by-sa-3.0", "cc-by-sa-4.0", "cc-by-3.0", "cc-by-4.0"].includes(item.license);
      if (!pin || item.datasetId !== WIKISOURCE_DATASET_ID ||
          item.datasetVersion !== manifest.datasetVersion ||
          item.baseLanguage !== pin.baseLanguage || item.languageTag !== pin.languageTag ||
          item.languageTag !== item.baseLanguage ||
          !TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[item.baseLanguage]?.includes(item.languageTag) ||
          item.languageTagWasExplicit !== true || item.textType !== "document" ||
          typeof item.text !== "string" || Array.from(item.text).length < 120 ||
          item.textSha256 !== sha256(item.text) ||
          typeof item.sourceUrl !== "string" ||
          !item.sourceUrl.startsWith("https://" + pin.sourceEdition + ".wikisource.org/") ||
          item.license !== pin.expectedTranscriptionLicenseId ||
          source.transcriptionLicense !== item.license || source.workLicense !== pin.workLicense ||
          source.reviewedSourcePin?.status !== "exact-match" ||
          source.reviewedSourcePin?.expectedPageId !== pin.expectedPageId ||
          source.reviewedSourcePin?.expectedRevisionId !== pin.expectedRevisionId ||
          source.reviewedSourcePin?.expectedTranscriptionLicenseId !== pin.expectedTranscriptionLicenseId ||
          source.rightsReview?.status !== "approved" ||
          source.rightsReview?.reviewMethod !== "assistant-ai-evidence-review" ||
          source.rightsReview?.assurance !== "assistant-ai-reviewed-not-human-or-legal-certification" ||
          source.rightsReview?.jurisdiction !== "Brazil" ||
          item.audioIncluded !== false || item.speakerMetadataIncluded !== false ||
          item.attributionRequired !== attributionRequired ||
          (attributionRequired && (
            item.attribution?.creator !== item.creator || item.attribution?.title !== item.title ||
            item.attribution?.sourceUrl !== item.sourceUrl || item.attribution?.license !== item.license
          ))) {
        throw new Error("Documento Wikisource inválido: pin, tag, derechos, licencia, atribución o integridad.");
      }
      const hash = sha256(item.text.normalize("NFC"));
      if (heldOutHashes.has(hash)) { wikisourceMetadata.calibrationOrTestOverlapRejected += 1; continue; }
      if (existing.has(hash) || seen.has(hash)) { wikisourceMetadata.duplicateTrainingTextsRejected += 1; continue; }
      seen.add(hash);
      wikisourceDocuments.push({
        text: item.text, language: item.baseLanguage, variant: item.languageTag, split: "train",
        documentId: item.documentId, sourceId: WIKISOURCE_DATASET_ID, sampleLimit: 96,
        sourceUrl: item.sourceUrl, sourceRecordId: item.sourceRecordId,
        license: item.license, attributionRequired: item.attributionRequired,
        attribution: item.attribution, datasetVersion: item.datasetVersion
      });
    }
    const langs = new Set(wikisourceDocuments.map(item => item.language));
    if (langs.size !== 30 || expectedLanguages.some(language => !langs.has(language)) ||
        wikisourceDocuments.length < 30) {
      throw new Error("Wikisource no aportó textos únicos train-only en los 30 idiomas base.");
    }
    wikisourceMetadata = {
      datasetVersion: manifest.datasetVersion, preparedPages: acquisition.pagesPrepared,
      preparedLanguageCount: acquisition.languageCount, admittedDocuments: wikisourceDocuments.length,
      languageCount: langs.size,
      documentsByLanguage: Object.fromEntries([...langs].sort().map(language => [
        language, wikisourceDocuments.filter(item => item.language === language).length
      ])),
      licenseCounts: wikisourceDocuments.reduce((counts, item) => {
        counts[item.license] = (counts[item.license] ?? 0) + 1; return counts;
      }, {}),
      duplicateTrainingTextsRejected: wikisourceMetadata.duplicateTrainingTextsRejected,
      calibrationOrTestOverlapRejected: wikisourceMetadata.calibrationOrTestOverlapRejected
    };
  } finally {
    await rm(stagingRoot, { recursive: true, force: true });
  }
}

// MOT is attempted automatically for external training runs. It remains optional
// in that mode so an unavailable MOT release cannot block Tatoeba/Wikisource.
const motTrainingPolicy = resolveMotTrainingPolicy({
  requestedValue: process.env.DATA30_INCLUDE_MOT_TRAINING,
  externalCorpusPresent: Boolean(tatoebaPreparedPath || externalPackagePath || wikisourceDocuments.length > 0)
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
  [...ownedTraining, ...supplementTrainingDocuments, ...tatoebaDocuments, ...externalDocuments, ...wikisourceDocuments]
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
// The pinned CC0 IndicCorpV2 subset is already explicitly approved for train-only use.
 // Enable it in GitHub Actions by default, without credentials; local runs may opt in
 // with DATA30_INCLUDE_INDICCORP_V2=1 or opt out in CI with DATA30_DISABLE_INDICCORP_V2=1.
const indicRequested = Boolean(tatoebaPreparedPath || externalPackagePath ||
  process.env.DATA30_INCLUDE_INDICCORP_V2 === "1" ||
  (process.env.GITHUB_ACTIONS === "true" && process.env.DATA30_DISABLE_INDICCORP_V2 !== "1"));
const emptyIndicLanguageCounts = () => Object.fromEntries(["bn", "hi", "ta", "ur"].map(language => [language, 0]));
let indicDocuments = [];
let indicMetadata = {
  datasetVersion: null,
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
  [...ownedTraining, ...supplementTrainingDocuments, ...tatoebaDocuments, ...externalDocuments, ...wikisourceDocuments, ...motDocuments]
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

function assertWikisourceTrainingSamples(training, modelName) {
  const sourceId = WIKISOURCE_DATASET_ID;
  const samplesBySource = training?.samplesBySource ?? {};
  const samplesByLocaleAndSource = training?.samplesByLocaleAndSource ?? {};
  const samplesByLanguage = Object.fromEntries(expectedLanguages.map(language => {
    const prefix = language + "/";
    const suffix = "|" + sourceId;
    return [language, Object.entries(samplesByLocaleAndSource)
      .filter(([key]) => key.startsWith(prefix) && key.endsWith(suffix))
      .reduce((sum, [, count]) => sum + count, 0)];
  }));
  const missing = Object.entries(samplesByLanguage)
    .filter(([, count]) => !(count > 0)).map(([language]) => language);
  if (!(samplesBySource[sourceId] > 0) || missing.length > 0) {
    throw new Error(modelName + " no consumió muestras Wikisource en los 30 idiomas: " + missing.join(", "));
  }
  return { samples: samplesBySource[sourceId], byLanguage: samplesByLanguage };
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

// Weight only the two approved sources with large admitted pools that are
// currently underrepresented by equal per-source interleaving. These weights
// reallocate fixed locale quotas; they never add optimizer steps or duplicate data.
const SOURCE_SAMPLE_WEIGHTS = Object.freeze({
  ...(indicDocuments.length > 0 ? { "ai4bharat-indiccorp-v2-5k": 4 } : {}),
  ...(tatoebaDocuments.length > 0 ? { "tatoeba-cc0": 4 } : {})
});

const trainingDocuments = [
  ...ownedTraining, ...supplementTrainingDocuments,
  ...tatoebaDocuments, ...externalDocuments, ...wikisourceDocuments, ...motDocuments, ...indicDocuments
];

const outputDirectory = await preparePrivateNarrativeArtifactDirectory(artifactDirectory, root);

// Train the tokenizer only on training partitions and cap every exact locale equally.
const tokenizerTrainingDocuments = selectBalancedTokenizerDocuments(trainingDocuments, {
  // Keep the per-language cap fixed while reserving more tokenizer examples
  // from the approved low-resource IndicCorpV2 and fresh Tatoeba pools.
  maxPerLanguage: 192,
  sourceDocumentWeights: SOURCE_SAMPLE_WEIGHTS
});
const tokenizerInputDiagnostics = tokenizerTrainingDocuments.reduce((summary, document) => {
  let codePoints = 0;
  for (const character of document.text) {
    if (character.length) codePoints += 1;
  }
  summary.documents += 1;
  summary.totalCodePoints += codePoints;
  summary.maxDocumentCodePoints = Math.max(summary.maxDocumentCodePoints, codePoints);
  return summary;
}, { documents: 0, totalCodePoints: 0, maxDocumentCodePoints: 0 });
const tokenizerTrainingDocumentsBySource = Object.fromEntries([...tokenizerTrainingDocuments.reduce((counts, item) => {
  const source = item.sourceId ?? "unspecified";
  counts.set(source, (counts.get(source) ?? 0) + 1);
  return counts;
}, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
const subwordTokenizer = trainMultilingualSubwordTokenizer(tokenizerTrainingDocuments, {
  // Expand direct Unicode coverage for CJK and other high-cardinality scripts.
  // Keep merge capacity fixed so the added budget primarily buys character IDs,
  // reducing UTF-8 byte fallback rather than simply growing longer merged tokens.
  maxVocabulary: 4096, maxMergeOperations: 256, minPairFrequency: 2,
  sourceDocumentWeights: SOURCE_SAMPLE_WEIGHTS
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
  maxPerLanguage: subwordTrainingDocumentCapPerLanguage,
  sourceDocumentWeights: SOURCE_SAMPLE_WEIGHTS
});
const subwordTrainingDocumentsBySource = Object.fromEntries([...subwordTrainingDocuments.reduce((counts, item) => {
  const source = item.sourceId ?? "unspecified";
  counts.set(source, (counts.get(source) ?? 0) + 1);
  return counts;
}, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
const wikisourceTokenizerDocuments = tokenizerTrainingDocuments.filter(item => item.sourceId === WIKISOURCE_DATASET_ID);
const wikisourceSubwordTrainingDocuments = subwordTrainingDocuments.filter(item => item.sourceId === WIKISOURCE_DATASET_ID);
const wikisourceTokenizerDocumentsByLanguage = Object.fromEntries(expectedLanguages.map(language => [
  language, wikisourceTokenizerDocuments.filter(item => item.language === language).length
]));
const wikisourceSubwordTrainingDocumentsByLanguage = Object.fromEntries(expectedLanguages.map(language => [
  language, wikisourceSubwordTrainingDocuments.filter(item => item.language === language).length
]));
if (wikisourceRequested && (
    Object.values(wikisourceTokenizerDocumentsByLanguage).some(count => count <= 0) ||
    Object.values(wikisourceSubwordTrainingDocumentsByLanguage).some(count => count <= 0))) {
  throw new Error("Wikisource no llegó al tokenizador y entrenamiento subléxico en los 30 idiomas.");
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
const subwordModel = trainNeuralSubwordLanguageModel(subwordTokenizer, subwordTrainingDocuments, {
  embeddingSize: 8, hiddenSize: 16, contextLength: 4, epochs: 3,
  learningRate: 0.025, maxSamples: 96000, perDocumentLimit: 96,
  perLocaleSampleLimit: 3200, perLanguageSampleLimit: 3200,
  sourceSampleWeights: SOURCE_SAMPLE_WEIGHTS, seed: 30121026
});
const subwordTrainingSourceCoverage = summarizeTrainingSampleSourceCoverage(
  subwordTrainingDocuments, subwordModel.training
);
const wikisourceMlpSamples = wikisourceRequested
  ? assertWikisourceTrainingSamples(subwordModel.training, "BPE-MLP")
  : { samples: 0, byLanguage: Object.fromEntries(expectedLanguages.map(language => [language, 0])) };
const indicMlpSamples = indicRequested
  ? assertIndicCorpTrainingSamples(subwordModel.training, "BPE-MLP")
  : { samples: 0, byLanguage: emptyIndicLanguageCounts() };
// External BPE training must consume a materially larger sample set and both licensed sources.
if (tatoebaDocuments.length > 0 && (externalDocuments.length > 0 || wikisourceDocuments.length > 0)) {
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
  learningRate: 0.015, maxSamples: 96000, perDocumentLimit: 96,
  perLocaleSampleLimit: 3200, perLanguageSampleLimit: 3200,
  sourceSampleWeights: SOURCE_SAMPLE_WEIGHTS, seed: 30121026
});
const transformerTrainingSourceCoverage = summarizeTrainingSampleSourceCoverage(
  subwordTrainingDocuments, transformerModel.training
);
const wikisourceTransformerSamples = wikisourceRequested
  ? assertWikisourceTrainingSamples(transformerModel.training, "BPE Transformer")
  : { samples: 0, byLanguage: Object.fromEntries(expectedLanguages.map(language => [language, 0])) };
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
  availableSamplesByLanguage: transformerModel.training.availableSamplesByLanguage,
  commonLanguageSampleQuota: transformerModel.training.commonLanguageSampleQuota,
  globalLanguageSampleBudget: transformerModel.training.globalLanguageSampleBudget,
  perLocaleSampleQuotasByLanguage: transformerModel.training.perLocaleSampleQuotasByLanguage,
  sourceSampleWeights: transformerModel.training.sourceSampleWeights,
  samplingStrategy: transformerModel.training.samplingStrategy,
  trainingDocumentsBySource: subwordTrainingDocumentsBySource,
  trainingSamplesBySource: transformerModel.training.samplesBySource,
  trainingSamplesByLocale: transformerModel.training.samplesByLocale,
  trainingSamplesByLocaleAndSource: transformerModel.training.samplesByLocaleAndSource,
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
  availableSamplesByLanguage: subwordModel.training.availableSamplesByLanguage,
  commonLanguageSampleQuota: subwordModel.training.commonLanguageSampleQuota,
  globalLanguageSampleBudget: subwordModel.training.globalLanguageSampleBudget,
  perLocaleSampleQuotasByLanguage: subwordModel.training.perLocaleSampleQuotasByLanguage,
  sourceSampleWeights: subwordModel.training.sourceSampleWeights,
  samplingStrategy: subwordModel.training.samplingStrategy,
  trainingDocumentsBySource: subwordTrainingDocumentsBySource,
  trainingSamplesBySource: subwordModel.training.samplesBySource,
  trainingSamplesByLocale: subwordModel.training.samplesByLocale,
  trainingSamplesByLocaleAndSource: subwordModel.training.samplesByLocaleAndSource,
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
    // The 96k unweighted challenger separates budget effects from source-allocation effects.
    candidateId: "expanded-external-feed-v0.5",
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 16, contextLength: 8, epochs: 2,
    learningRate: 0.035, maxSamples: 96000, perDocumentLimit: 96, perLocaleSampleLimit: 1024, seed: 30120826
  }
];
if (tatoebaDocuments.length > 0 || indicDocuments.length > 0) {
  candidateConfigs.push({
    // Controlled 96k challenger: four passes over only admitted CC0 sources
    // that are under-sampled. Global, language and locale budgets stay fixed.
    candidateId: "expanded-external-feed-weighted-v0.6",
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 16, contextLength: 8, epochs: 2,
    learningRate: 0.035, maxSamples: 96000, perDocumentLimit: 96, perLocaleSampleLimit: 1024,
    sourceSampleWeights: SOURCE_SAMPLE_WEIGHTS, seed: 30120826
  });
}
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
  if (candidateModel.training.samplingStrategy === "round-robin-by-base-language-exact-locale-and-source-v3") {
    const languageCounts = Object.values(candidateModel.training.samplesByLanguage ?? {});
    if (Object.keys(candidateModel.training.samplesByLanguage ?? {}).length !== 30 ||
        new Set(languageCounts).size !== 1 ||
        languageCounts.reduce((sum, count) => sum + count, 0) !== candidateModel.training.samples) {
      throw new Error("El candidato equilibrado debe consumir el mismo número de muestras por cada uno de los 30 idiomas base.");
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
const baselineCandidate = candidateResults.find(item => item.candidateId === "expanded-sample-budget-v0.3");
if (!baselineCandidate) throw new Error("Falta el candidato de referencia obligatorio.");
const sampleMap = value => JSON.stringify(Object.fromEntries(
  Object.entries(value ?? {}).sort(([left], [right]) => left.localeCompare(right))
));
const unweightedFeedCandidate = candidateResults.find(item =>
  item.candidateId === "expanded-external-feed-v0.5");
const weightedFeedCandidate = candidateResults.find(item =>
  item.candidateId === "expanded-external-feed-weighted-v0.6");
if (weightedFeedCandidate) {
  const sameFixedBudget = Boolean(unweightedFeedCandidate) &&
    weightedFeedCandidate.model.training.samples === unweightedFeedCandidate.model.training.samples &&
    sampleMap(weightedFeedCandidate.model.training.samplesByLanguage) ===
      sampleMap(unweightedFeedCandidate.model.training.samplesByLanguage) &&
    sampleMap(weightedFeedCandidate.model.training.samplesByLocale) ===
      sampleMap(unweightedFeedCandidate.model.training.samplesByLocale);
  weightedFeedCandidate.pairedBudgetVerified = sameFixedBudget;
  if (!sameFixedBudget) {
    throw new Error("La ablación de pesos de fuente debe mantener exactamente las actualizaciones globales, por idioma y por locale.");
  }
}
const capacityCandidate = candidateResults.find(item =>
  item.candidateId === "expanded-external-feed-capacity-v0.7");
if (capacityCandidate) {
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
candidateResults.sort((left, right) =>
  Number(right.robustCalibration.robustEligible) - Number(left.robustCalibration.robustEligible) ||
  left.score.macroCrossEntropy - right.score.macroCrossEntropy ||
  left.score.macroUnknownTargetRate - right.score.macroUnknownTargetRate ||
  right.score.macroNextCharacterAccuracy - left.score.macroNextCharacterAccuracy ||
  left.candidateId.localeCompare(right.candidateId)
);
const selectedCandidate = candidateResults[0];
const model = selectedCandidate.model;
const wikisourceCharacterSamples = wikisourceRequested
  ? assertWikisourceTrainingSamples(model.training, "autoregressive character LM")
  : { samples: 0, byLanguage: Object.fromEntries(expectedLanguages.map(language => [language, 0])) };
const indicCharacterSamples = indicRequested
  ? assertIndicCorpTrainingSamples(model.training, "autoregressive character LM")
  : { samples: 0, byLanguage: emptyIndicLanguageCounts() };
const sampledSourceIds = new Set(Object.keys(model.training.samplesBySource ?? {}));
if (tatoebaDocuments.length > 0 && !sampledSourceIds.has("tatoeba-cc0")) {
  throw new Error("Tatoeba fue admitido pero no aportó ninguna muestra al entrenamiento del LM.");
}
if ((externalDocuments.length > 0 || wikisourceDocuments.length > 0) && !sampledSourceIds.has(WIKISOURCE_DATASET_ID)) {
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
  [...tatoebaDocuments, ...externalDocuments, ...wikisourceDocuments, ...motDocuments, ...indicDocuments].map(item => item.sourceId)
)].sort();
const report = {
  status: "trained-and-evaluated-experimental-autoregressive-model",
  trainingSourceCoverage,
  sourceSampleWeights: SOURCE_SAMPLE_WEIGHTS,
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
  wikisourceDatasetVersion: wikisourceMetadata.datasetVersion,
  wikisourcePreparedPages: wikisourceMetadata.preparedPages,
  wikisourcePreparedLanguageCount: wikisourceMetadata.preparedLanguageCount,
  wikisourceTrainingDocuments: wikisourceMetadata.admittedDocuments,
  wikisourceTrainingLanguageCount: wikisourceMetadata.languageCount,
  wikisourceTrainingDocumentsByLanguage: wikisourceMetadata.documentsByLanguage,
  wikisourceLicenseCounts: wikisourceMetadata.licenseCounts,
  wikisourceDuplicateTrainingTextsRejected: wikisourceMetadata.duplicateTrainingTextsRejected,
  wikisourceCalibrationOrTestOverlapRejected: wikisourceMetadata.calibrationOrTestOverlapRejected,
  wikisourceTokenizerDocumentsSelected: wikisourceTokenizerDocuments.length,
  wikisourceTokenizerDocumentsSelectedByLanguage: wikisourceTokenizerDocumentsByLanguage,
  wikisourceSubwordTrainingDocumentsSelected: wikisourceSubwordTrainingDocuments.length,
  wikisourceSubwordTrainingDocumentsSelectedByLanguage: wikisourceSubwordTrainingDocumentsByLanguage,
  wikisourceModelSamplesBySource: {
    characterLm: wikisourceCharacterSamples.samples,
    subwordMlp: wikisourceMlpSamples.samples,
    transformer: wikisourceTransformerSamples.samples
  },
  wikisourceModelSamplesByLanguage: Object.fromEntries(expectedLanguages.map(language => [language, {
    characterLm: wikisourceCharacterSamples.byLanguage[language],
    subwordMlp: wikisourceMlpSamples.byLanguage[language],
    transformer: wikisourceTransformerSamples.byLanguage[language]
  }])) ,
  externalSources: [...new Set([
    ...(tatoebaDocuments.length > 0 ? ["tatoeba-cc0"] : []),
    ...externalDocuments.map(item => item.sourceId),
    ...wikisourceDocuments.map(item => item.sourceId),
    ...indicDocuments.map(item => item.sourceId)
  ])].sort(),
  externalSourceCount: new Set([
    ...(tatoebaDocuments.length > 0 ? ["tatoeba-cc0"] : []),
    ...externalDocuments.map(item => item.sourceId),
    ...wikisourceDocuments.map(item => item.sourceId),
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
    sourceDocumentWeights: subwordTokenizer.training.sourceDocumentWeights,
    documentsBySource: tokenizerTrainingDocumentsBySource,
    subwordTrainingDocumentsBySource,
    mergeApplication: subwordTokenizer.training.mergeApplication,
    characterAllocationByScript: subwordTokenizer.training.characterAllocationByScript,
    characterAllocationShares: subwordTokenizer.training.characterAllocationShares,
    inputDiagnostics: tokenizerInputDiagnostics,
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
  candidateModels: candidateResults.map(item => ({
    candidateId:item.candidateId,
    config:item.config,
    trainingSamples:item.model.training.samples,
    trainingSamplesBySource:item.model.training.samplesBySource,
    trainingSamplesByLocaleAndSource:item.model.training.samplesByLocaleAndSource,
    actualVocabularySize:item.model.vocabularySize,
    calibrationScore:item.score,
    calibrationMacroByLanguage:item.languageMacro,
    calibrationMacroByVariant:item.variantMacro,
    robustCalibration:item.robustCalibration,
    pairedTrainingDistributionVerified:item.pairedTrainingDistributionVerified ?? null,
    calibrationByVariant:item.calibrationByVariant
  })),
  heldOutCandidateResults,
  evaluationDocuments: heldOut.length,
  trainingCharacters: model.training.totalCharacters,
  trainingSamples: model.training.samples,
  trainingSamplesByLanguage: model.training.samplesByLanguage,
  trainingSamplesByLocale: model.training.samplesByLocale,
  trainingSamplingDiagnostics: model.training.samplingDiagnostics,
  trainingSamplesBySource: model.training.samplesBySource,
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
