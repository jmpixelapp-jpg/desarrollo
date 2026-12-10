import { readFile, readdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  validateNarrativeNeuralRightsReviewedExternalPackage,
  TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE
} from "../../3/dist/index.js";
import { rebalanceArea2OriginalWritingSplits } from "../../3/dist/narrative-neural-corpus-supervision.js";
import { preparePrivateNarrativeArtifactDirectory, resolvePrivateNarrativeCorpusFile } from "../../3/scripts/narrative-neural-private-storage.mjs";
import { summarizeTrainingSourceCoverage } from "./training-source-coverage.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { validateMultilingualClassicsTrainingRecords } from "./prepare-multilingual-classics-training-corpus.mjs";
import { validateRoDraCorTrainingRecords } from "./prepare-rodracor-training-corpus.mjs";
import { validateLibriVoxIndonesiaRecords } from "./prepare-librivox-indonesia-training-corpus.mjs";
import { validateWikisourceNeuralTrainingRecords } from "./wikisource-neural-training-adapter.mjs";
import {
  trainNeuralCharacterLanguageModel,
  evaluateNeuralCharacterLanguageModel,
  generateNeuralCharacterText,
  serializeNeuralCharacterLanguageModel,
  summarizeNeuralCharacterVocabularyCoverage
} from "./neural-character-language-model.mjs";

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
const exactTargetCatalog = await loadArea2SourceCorpusTargetCatalog();
const modelTargetPairs = new Set(Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE).flatMap(([baseLanguage, tags]) =>
  tags.map(languageTag => baseLanguage + "/" + languageTag)));
const registryTargetPairs = new Set(exactTargetCatalog.targets.map(item => item.baseLanguage + "/" + item.languageTag));
if (modelTargetPairs.size !== 97 || registryTargetPairs.size !== 97 ||
    [...modelTargetPairs].some(pair => !registryTargetPairs.has(pair))) {
  throw new Error("El mapa de variantes del motor neuronal no coincide exactamente con el catálogo DATA-30 30/97.");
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
const multilingualClassicsPreparedPath = process.env.COMPRENSION30_MULTILINGUAL_CLASSICS_PREPARED;
const multilingualClassicsReportPath = process.env.COMPRENSION30_MULTILINGUAL_CLASSICS_REPORT;
const rodracorPreparedPath = process.env.COMPRENSION30_RODRACOR_PREPARED;
const rodracorReportPath = process.env.COMPRENSION30_RODRACOR_REPORT;
const libriVoxIndonesiaPreparedPath = process.env.COMPRENSION30_LIBRIVOX_INDONESIA_PREPARED;
const libriVoxIndonesiaReportPath = process.env.COMPRENSION30_LIBRIVOX_INDONESIA_REPORT;
const wikisourcePreparedPath = process.env.COMPRENSION30_WIKISOURCE_PREPARED;
const wikisourceReportPath = process.env.COMPRENSION30_WIKISOURCE_REPORT;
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
      documentId: item.documentId, sourceId: "tatoeba-cc0", sampleLimit: 2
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

let multilingualClassicsRows = [];
let multilingualClassicsReceipt = null;
let multilingualClassicsDocuments = [];
let multilingualClassicsDuplicateDocumentsSkipped = 0;
if (multilingualClassicsPreparedPath || multilingualClassicsReportPath) {
  if (!multilingualClassicsPreparedPath || !multilingualClassicsReportPath) {
    throw new Error("El corpus clásico multilingüe requiere el preparado y su recibo agregado.");
  }
  const preparedPath = await resolvePrivateNarrativeCorpusFile(multilingualClassicsPreparedPath, root);
  const reportPath = await resolvePrivateNarrativeCorpusFile(multilingualClassicsReportPath, root);
  multilingualClassicsReceipt = JSON.parse(await readFile(reportPath, "utf8"));
  multilingualClassicsRows = parseJsonl(
    await readFile(preparedPath, "utf8"),
    "Multilingual Classics CC0 preparado"
  );
  validateMultilingualClassicsTrainingRecords(
    multilingualClassicsRows,
    multilingualClassicsReceipt,
    exactTargetCatalog
  );

  const existingTrainingTextKeys = new Set(
    [...ownedTraining, ...tatoebaDocuments, ...externalDocuments].map(document =>
      document.language + "|" + sha256(document.text.normalize("NFC")))
  );
  for (const item of multilingualClassicsRows) {
    const key = item.baseLanguage + "|" + sha256(item.text.normalize("NFC"));
    if (existingTrainingTextKeys.has(key)) {
      multilingualClassicsDuplicateDocumentsSkipped += 1;
      continue;
    }
    existingTrainingTextKeys.add(key);
    multilingualClassicsDocuments.push({
      text: item.text,
      language: item.baseLanguage,
      variant: item.languageTag,
      split: "train",
      documentId: item.documentId,
      sourceId: item.datasetId
    });
  }
}
let rodracorRows = [];
let rodracorReceipt = null;
let rodracorDocuments = [];
let rodracorDuplicateDocumentsSkipped = 0;
if (rodracorPreparedPath || rodracorReportPath) {
  if (!rodracorPreparedPath || !rodracorReportPath) {
    throw new Error("RoDraCor requiere el corpus preparado y su recibo agregado.");
  }
  const preparedPath = await resolvePrivateNarrativeCorpusFile(rodracorPreparedPath, root);
  const reportPath = await resolvePrivateNarrativeCorpusFile(rodracorReportPath, root);
  rodracorReceipt = JSON.parse(await readFile(reportPath, "utf8"));
  rodracorRows = parseJsonl(
    await readFile(preparedPath, "utf8"),
    "RoDraCor Romanian CC0 preparado"
  );
  validateRoDraCorTrainingRecords(rodracorRows, rodracorReceipt, exactTargetCatalog);
  const existingTrainingTextKeys = new Set(
    [...ownedTraining, ...tatoebaDocuments, ...externalDocuments, ...multilingualClassicsDocuments].map(document =>
      document.language + "|" + sha256(document.text.normalize("NFC")))
  );
  for (const item of rodracorRows) {
    const key = item.baseLanguage + "|" + sha256(item.text.normalize("NFC"));
    if (existingTrainingTextKeys.has(key)) {
      rodracorDuplicateDocumentsSkipped += 1;
      continue;
    }
    existingTrainingTextKeys.add(key);
    rodracorDocuments.push({
      text: item.text,
      language: item.baseLanguage,
      variant: item.languageTag,
      split: "train",
      documentId: item.documentId,
      sourceId: item.datasetId
    });
  }
}
// LibriVox Indonesia is a pinned CC0 transcript supplement; it remains strictly train-only.
let libriVoxIndonesiaRows = [];
let libriVoxIndonesiaReceipt = null;
let libriVoxIndonesiaDocuments = [];
let libriVoxIndonesiaDuplicateDocumentsSkipped = 0;
if (libriVoxIndonesiaPreparedPath || libriVoxIndonesiaReportPath) {
  if (!libriVoxIndonesiaPreparedPath || !libriVoxIndonesiaReportPath) {
    throw new Error("LibriVox Indonesia requiere el preparado y su recibo agregado.");
  }
  const preparedPath = await resolvePrivateNarrativeCorpusFile(libriVoxIndonesiaPreparedPath, root);
  const reportPath = await resolvePrivateNarrativeCorpusFile(libriVoxIndonesiaReportPath, root);
  libriVoxIndonesiaReceipt = JSON.parse(await readFile(reportPath, "utf8"));
  libriVoxIndonesiaRows = parseJsonl(await readFile(preparedPath, "utf8"), "LibriVox Indonesia CC0 preparado");
  validateLibriVoxIndonesiaRecords(libriVoxIndonesiaRows, libriVoxIndonesiaReceipt, exactTargetCatalog);
  const existingTrainingTextKeys = new Set([
    ...ownedTraining, ...tatoebaDocuments, ...externalDocuments,
    ...multilingualClassicsDocuments, ...rodracorDocuments
  ].map(document => document.language + "|" + sha256(document.text.normalize("NFC"))));
  for (const item of libriVoxIndonesiaRows) {
    const key = item.baseLanguage + "|" + sha256(item.text.normalize("NFC"));
    if (existingTrainingTextKeys.has(key)) { libriVoxIndonesiaDuplicateDocumentsSkipped += 1; continue; }
    existingTrainingTextKeys.add(key);
    libriVoxIndonesiaDocuments.push({ text: item.text, language: item.baseLanguage, variant: item.languageTag,
      split: "train", documentId: item.documentId, sourceId: item.datasetId });
  }
}
// Exact Wikisource revisions are an additional train-only document source; rights and transcription licenses are validated separately.
let wikisourceRows = [];
let wikisourceReceipt = null;
let wikisourceDocuments = [];
if (wikisourcePreparedPath || wikisourceReportPath) {
  if (!wikisourcePreparedPath || !wikisourceReportPath) throw new Error("Wikisource requiere el corpus preparado y su recibo agregado.");
  const preparedPath = await resolvePrivateNarrativeCorpusFile(wikisourcePreparedPath, root);
  const reportPath = await resolvePrivateNarrativeCorpusFile(wikisourceReportPath, root);
  wikisourceReceipt = JSON.parse(await readFile(reportPath, "utf8"));
  wikisourceRows = parseJsonl(await readFile(preparedPath, "utf8"), "Wikisource revisado y fijado");
  wikisourceDocuments = [...validateWikisourceNeuralTrainingRecords(wikisourceRows, wikisourceReceipt, exactTargetCatalog)];
  const existingTrainingTextKeys = new Set([
    ...ownedTraining, ...tatoebaDocuments, ...externalDocuments,
    ...multilingualClassicsDocuments, ...rodracorDocuments, ...libriVoxIndonesiaDocuments
  ].map(document => document.language + "|" + sha256(document.text.normalize("NFC"))));
  wikisourceDocuments = wikisourceDocuments.filter(document => {
    const key = document.language + "|" + sha256(document.text.normalize("NFC"));
    if (existingTrainingTextKeys.has(key)) return false;
    existingTrainingTextKeys.add(key);
    return true;
  });
  var wikisourceDuplicateDocumentsSkipped = wikisourceRows.length - wikisourceDocuments.length;
}
const trainingDocuments = [
  ...ownedTraining,
  ...tatoebaDocuments,
  ...externalDocuments,
  ...multilingualClassicsDocuments,
  ...rodracorDocuments,
  ...libriVoxIndonesiaDocuments,
  ...wikisourceDocuments
];
const outputDirectory = await preparePrivateNarrativeArtifactDirectory(artifactDirectory, root);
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
    candidateId: "baseline-v0.2",
    maxVocabulary: 2048, embeddingSize: 8, hiddenSize: 16, contextLength: 8, epochs: 2,
    learningRate: 0.035, maxSamples: 16000, perDocumentLimit: 96, seed: 30120826
  },
  {
    candidateId: "expanded-vocabulary-context-v0.3",
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 16, contextLength: 12, epochs: 2,
    learningRate: 0.03, maxSamples: 16000, perDocumentLimit: 96, seed: 30120826
  },
  {
    candidateId: "balanced-capacity-context-v0.4",
    maxVocabulary: 4096, embeddingSize: 12, hiddenSize: 24, contextLength: 16, epochs: 2,
    learningRate: 0.025, maxSamples: 20000, perDocumentLimit: 128, seed: 30120827
  }
];
const candidateResults = [];
for (const config of candidateConfigs) {
  const { candidateId, ...trainingConfig } = config;
  const candidateModel = trainNeuralCharacterLanguageModel(trainingDocuments, trainingConfig);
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
candidateResults.sort((left, right) =>
  left.score.macroCrossEntropy - right.score.macroCrossEntropy ||
  left.score.macroUnknownTargetRate - right.score.macroUnknownTargetRate ||
  right.score.macroNextCharacterAccuracy - left.score.macroNextCharacterAccuracy ||
  left.candidateId.localeCompare(right.candidateId)
);
const selectedCandidate = candidateResults[0];
const model = selectedCandidate.model;
const calibrationByLanguage = selectedCandidate.calibrationByLanguage;
const calibrationByVariant = selectedCandidate.calibrationByVariant;
const evaluation = evaluateNeuralCharacterLanguageModel(model, heldOut, { maxSamples: 5000, perDocumentLimit: 96 });
const evaluationByLanguage = evaluateGroups(model, heldOut, item => item.language, 128);
const evaluationByVariant = evaluateGroups(model, heldOut, item => item.variant, 64);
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
const report = {
  status: "trained-and-evaluated-experimental-autoregressive-model",
  trainingSourceCoverage,
  modelVersion: model.version,
  architecture: model.architecture,
  trainingDocuments: trainingDocuments.length,
  projectOriginalTrainingDocuments: ownedTraining.length,
  externalTrainingExamples: externalExamples.length,
  tatoebaTrainingDocuments: tatoebaDocuments.length,
  tatoebaLanguageCount: tatoebaMetadata?.languageCount ?? 0,
  tatoebaDatasetVersion: tatoebaMetadata?.datasetVersion ?? null,
  tatoebaLicense: tatoebaMetadata?.license ?? null,
  tatoebaSourceSha256: tatoebaMetadata?.sourceSha256 ?? null,
  tatoebaTrainingSamplePolicy: tatoebaDocuments.length > 0 ? "max-two-context-samples-per-CC0-sentence;train-only" : null,
  multilingualClassicsTrainingDocuments: multilingualClassicsDocuments.length,
  multilingualClassicsPreparedDocuments: multilingualClassicsRows.length,
  multilingualClassicsDuplicateDocumentsSkipped,
  multilingualClassicsDatasetVersion: multilingualClassicsReceipt?.datasetVersion ?? null,
  multilingualClassicsSourceCommit: multilingualClassicsReceipt?.sourceCommit ?? null,
  multilingualClassicsSourceArchiveSha256: multilingualClassicsReceipt?.sourceArchiveSha256 ?? null,
  multilingualClassicsContentLicense: multilingualClassicsReceipt?.licensing?.repositoryContentLicense ?? null,
  multilingualClassicsRepresentedBaseLanguageCount: multilingualClassicsReceipt?.representedBaseLanguageCount ?? 0,
  multilingualClassicsRepresentedExactTagCount: multilingualClassicsReceipt?.representedExactTagCount ?? 0,
  multilingualClassicsExcludedByReason: multilingualClassicsReceipt?.excludedByReason ?? null,
  rodracorTrainingDocuments: rodracorDocuments.length,
  rodracorPreparedDocuments: rodracorRows.length,
  rodracorDuplicateDocumentsSkipped,
  rodracorDatasetVersion: rodracorReceipt?.datasetVersion ?? null,
  rodracorSourceCommit: rodracorReceipt?.sourceCommit ?? null,
  rodracorSourceArchiveSha256: rodracorReceipt?.sourceArchiveSha256 ?? null,
  rodracorContentLicense: rodracorReceipt?.licensing?.corpusAndTeiEditionLicense ?? null,
  rodracorRepresentedBaseLanguageCount: rodracorReceipt?.representedBaseLanguageCount ?? 0,
  rodracorRepresentedExactTagCount: rodracorReceipt?.representedExactTagCount ?? 0,
  rodracorExcludedByReason: rodracorReceipt?.excludedByReason ?? null,
  libriVoxIndonesiaTrainingDocuments: libriVoxIndonesiaDocuments.length,
  libriVoxIndonesiaPreparedDocuments: libriVoxIndonesiaRows.length,
  libriVoxIndonesiaDuplicateDocumentsSkipped,
  libriVoxIndonesiaDatasetVersion: libriVoxIndonesiaReceipt?.datasetVersion ?? null,
  libriVoxIndonesiaSourceCommit: libriVoxIndonesiaReceipt?.sourceCommit ?? null,
  libriVoxIndonesiaSourceArchiveSha256: libriVoxIndonesiaReceipt?.sourceArchiveSha256 ?? null,
  libriVoxIndonesiaContentLicense: libriVoxIndonesiaRows.length > 0 ? "CC0-1.0" : null,
  libriVoxIndonesiaRepresentedBaseLanguageCount: libriVoxIndonesiaReceipt?.representedBaseLanguageCount ?? 0,
  libriVoxIndonesiaRepresentedExactTagCount: libriVoxIndonesiaReceipt?.representedExactTagCount ?? 0,
  wikisourceTrainingDocuments: wikisourceDocuments.length,
  wikisourceDuplicateDocumentsSkipped: wikisourceRows.length - wikisourceDocuments.length,
  wikisourcePreparedPages: wikisourceRows.length,
  wikisourceDatasetVersion: wikisourceReceipt?.datasetVersion ?? null,
  wikisourceLanguageCount: wikisourceReceipt?.languageCount ?? 0,
  wikisourceLicenseCounts: wikisourceReceipt?.licenseCounts ?? {},
  wikisourceRightsAssurance: wikisourceRows.length > 0 ? "assistant-ai-reviewed-not-human-or-legal-certification" : null,
  externalUniqueTextDocuments: externalDocuments.length + multilingualClassicsDocuments.length + rodracorDocuments.length + libriVoxIndonesiaDocuments.length + wikisourceDocuments.length,
  wikisourceExternalUniqueTextDocuments: externalDocuments.length,
  externalSources: [...new Set([
    ...(tatoebaDocuments.length > 0 ? ["tatoeba-cc0"] : []),
    ...externalDocuments.map(item => item.sourceId),
    ...(multilingualClassicsDocuments.length > 0 ? ["multilingual-classics-markdown"] : []),
    ...(rodracorDocuments.length > 0 ? ["rodracor"] : []),
    ...(libriVoxIndonesiaDocuments.length > 0 ? ["librivox-indonesia"] : []),
    ...(wikisourceDocuments.length > 0 ? ["wikimedia-wikisource"] : [])
  ])].sort(),
  externalSourceCount: new Set([
    ...(tatoebaDocuments.length > 0 ? ["tatoeba-cc0"] : []),
    ...externalDocuments.map(item => item.sourceId),
    ...(multilingualClassicsDocuments.length > 0 ? ["multilingual-classics-markdown"] : []),
    ...(rodracorDocuments.length > 0 ? ["rodracor"] : []),
    ...(libriVoxIndonesiaDocuments.length > 0 ? ["librivox-indonesia"] : []),
    ...(wikisourceDocuments.length > 0 ? ["wikimedia-wikisource"] : [])
  ]).size,
  calibrationDocuments: calibrationDocuments.length,
  calibrationLocalePairs,
  selectedHyperparameters: selectedCandidate.config,
  calibrationSelectionObjective: "lowest mean next-character cross-entropy averaged equally across 30 base languages and 97 exact variants; unknown-target rate and next-character accuracy are tie-breakers; held-out test is never used for selection",
  calibrationScore: selectedCandidate.score,
  calibrationByLanguage: selectedCandidate.calibrationByLanguage,
  calibrationByVariant: selectedCandidate.calibrationByVariant,
  calibrationMacroByLanguage: selectedCandidate.languageMacro,
  calibrationMacroByVariant: selectedCandidate.variantMacro,
  candidateModels: candidateResults.map(item => ({candidateId:item.candidateId,config:item.config,calibrationScore:item.score,calibrationMacroByLanguage:item.languageMacro,calibrationMacroByVariant:item.variantMacro})),
  evaluationDocuments: heldOut.length,
  trainingCharacters: model.training.totalCharacters,
  trainingSamples: model.training.samples,
  trainingSamplesByLocale: model.training.samplesByLocale,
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
    unknownTargets: evaluation.unknownTargets
  },
  evaluationByLanguage,
  evaluationByVariant,
  vocabularyCoverageByLanguage,
  vocabularyCoverageByVariant,
  evaluationLocalePairs,
  macroEvaluationByLanguage: macroEvaluation(evaluationByLanguage),
  macroEvaluationByVariant: macroEvaluation(evaluationByVariant),
  generationChecks,
  dataSplit: "DATA-77 development=train; DATA-77 validation=calibration-only hyperparameter selection; DATA-77 test=held-out evaluation; external rights-reviewed data=train-only",
  humanGold: false,
  productionEligible: false,
  rawTextPublished: false
};
await writeFile(join(outputDirectory, "comprension30-neural-char-lm.json"),
  serializeNeuralCharacterLanguageModel(model), { mode: 0o600 });
await writeFile(join(outputDirectory, "comprension30-neural-char-lm-report.json"),
  JSON.stringify(report, null, 2) + "\n", { mode: 0o600 });
console.log(JSON.stringify(report));
