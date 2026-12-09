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
import { prepareWikisourceNeuralTrainingDocuments } from "./prepare-wikisource-neural-training-documents.mjs";
import {
  trainNeuralCharacterLanguageModel,
  evaluateNeuralCharacterLanguageModel,
  generateNeuralCharacterText,
  serializeNeuralCharacterLanguageModel,
  summarizeNeuralCharacterVocabularyCoverage,
  filterNeuralCharacterLanguageModelDocuments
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
      documentId: item.documentId, sourceId: "tatoeba-cc0", sampleLimit: 2
    });
  }
  tatoebaMetadata = {
    datasetVersion: receipt.datasetVersion, license: "CC0-1.0",
    sourceSha256: receipt.sourceSha256, acceptedDocuments: rows.length,
    languageCount: new Set(rows.map(item => item.baseLanguage)).size
  };
}

let massiveDocuments = [];
let massiveMetadata = null;
const massivePreparedPath = process.env.COMPRENSION30_MASSIVE_PREPARED;
const massiveReportPath = process.env.COMPRENSION30_MASSIVE_REPORT;
if (massivePreparedPath || massiveReportPath) {
  if (!massivePreparedPath || !massiveReportPath) throw new Error("MASSIVE requiere el preparado y su recibo agregado.");
  const preparedPath = await resolvePrivateNarrativeCorpusFile(massivePreparedPath, root);
  const reportPath = await resolvePrivateNarrativeCorpusFile(massiveReportPath, root);
  const receipt = JSON.parse(await readFile(reportPath, "utf8"));
  if (receipt.datasetId !== "amazon-massive" || receipt.datasetVersion !== "1.1" ||
      receipt.license !== "CC-BY-4.0" || receipt.sourceArchiveSha256 !== "4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577" ||
      receipt.counts?.total !== 479109 || receipt.counts?.bySplit?.train !== 333906 ||
      receipt.coverage?.exactLocaleCount !== 29 || receipt.coverage?.baseLanguageCount !== 28 ||
      receipt.coverage?.missingLocales?.length !== 0 || receipt.coverage?.missingBaseLanguages?.length !== 0 ||
      receipt.rawTextPublished !== false || receipt.workerIdentifiersRetained !== false ||
      receipt.judgmentsRetained !== false) {
    throw new Error("El recibo MASSIVE no coincide con el release 1.1 CC-BY-4.0 aprobado.");
  }
  const rows = parseJsonl(await readFile(preparedPath, "utf8"), "MASSIVE 1.1 preparado");
  if (rows.length !== receipt.counts.total) throw new Error("El número de filas MASSIVE no coincide con el recibo.");
  const seenRecords = new Set();
  const splitCounts = { train: 0, validation: 0, test: 0 };
  const localeCounts = new Map();
  const languageCounts = new Map();
  let massiveShortDocumentsExcluded = 0;
  for (const item of rows) {
    if (item.datasetId !== "amazon-massive" || item.datasetVersion !== "1.1" ||
        item.license !== "CC-BY-4.0" ||
        item.attribution !== "FitzGerald et al. (2023), MASSIVE: A 1M-Example Multilingual Natural Language Understanding Dataset with 51 Typologically-Diverse Languages, ACL 2023; Amazon.com Inc. or its affiliates; CC BY 4.0." ||
        item.sourceUrl !== "https://github.com/alexa/massive" ||
        typeof item.sourceRecordId !== "string" || !item.sourceRecordId ||
        !["train", "validation", "test"].includes(item.split) ||
        typeof item.utterance !== "string" || !item.utterance.trim() ||
        item.locale !== item.languageTag || item.languageTagWasExplicit !== true ||
        !TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[item.baseLanguage]?.includes(item.languageTag)) {
      throw new Error("Registro MASSIVE sin procedencia, licencia, partición o locale exacto válido.");
    }
    const recordKey = item.locale + "|" + item.sourceRecordId;
    if (seenRecords.has(recordKey)) throw new Error("ID de registro MASSIVE duplicado dentro del locale.");
    seenRecords.add(recordKey);
    splitCounts[item.split] += 1;
    if (item.split === "train") {
      if (Array.from(item.utterance.normalize("NFC").trim()).length < 4) {
        massiveShortDocumentsExcluded += 1;
        continue;
      }
      localeCounts.set(item.languageTag, (localeCounts.get(item.languageTag) ?? 0) + 1);
      languageCounts.set(item.baseLanguage, (languageCounts.get(item.baseLanguage) ?? 0) + 1);
      massiveDocuments.push({
        text: item.utterance, language: item.baseLanguage, variant: item.languageTag, split: "train",
        documentId: item.sourceRecordId, sourceId: "amazon-massive", sampleLimit: 2
      });
    }
  }
  if (splitCounts.train !== 333906 || splitCounts.validation !== 58957 || splitCounts.test !== 86246 ||
      localeCounts.size !== 29 || languageCounts.size !== 28 ||
      Object.keys(receipt.coverage.recordsByLocale ?? {}).length !== 29) {
    throw new Error("Las particiones o la cobertura real de MASSIVE 1.1 no coinciden con el manifiesto.");
  }
  massiveMetadata = {
    datasetVersion: receipt.datasetVersion, license: receipt.license,
    sourceArchiveSha256: receipt.sourceArchiveSha256, totalRecords: rows.length,
    sourceTrainingDocuments: splitCounts.train,
    trainingDocuments: massiveDocuments.length, shortDocumentsExcluded: massiveShortDocumentsExcluded,
    localeCount: localeCounts.size,
    languageCount: languageCounts.size,
    documentsByLanguage: Object.fromEntries([...languageCounts].sort((a, b) => a[0].localeCompare(b[0]))),
    documentsByLocale: Object.fromEntries([...localeCounts].sort((a, b) => a[0].localeCompare(b[0])))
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

let wikisourceDocuments = [];
let wikisourceMetadata = null;
const wikisourcePreparedPath = process.env.COMPRENSION30_WIKISOURCE_PREPARED;
const wikisourceReportPath = process.env.COMPRENSION30_WIKISOURCE_REPORT;
if (wikisourcePreparedPath || wikisourceReportPath) {
  if (!wikisourcePreparedPath || !wikisourceReportPath) {
    throw new Error("Wikisource requiere el JSONL preparado y su recibo agregado.");
  }
  const preparedPath = await resolvePrivateNarrativeCorpusFile(wikisourcePreparedPath, root);
  const reportPath = await resolvePrivateNarrativeCorpusFile(wikisourceReportPath, root);
  const manifestPath = join(root, "2/data/source-corpus-intake/wikisource-data30-training-manifest-2026-12-09.json");
  const [preparedText, reportText, manifestText] = await Promise.all([
    readFile(preparedPath, "utf8"), readFile(reportPath, "utf8"), readFile(manifestPath, "utf8")
  ]);
  const adapted = prepareWikisourceNeuralTrainingDocuments({
    rows: parseJsonl(preparedText, "Wikisource preparado"),
    report: JSON.parse(reportText),
    manifest: JSON.parse(manifestText),
    targetVariantsByLanguage: TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE,
    preparedFileSha256: sha256(preparedText)
  });
  wikisourceDocuments = adapted.documents;
  wikisourceMetadata = adapted.metadata;
}
const candidateTrainingDocuments = [
  ...ownedTraining, ...tatoebaDocuments, ...massiveDocuments, ...externalDocuments, ...wikisourceDocuments
];
const shortDocumentFilter = filterNeuralCharacterLanguageModelDocuments(candidateTrainingDocuments);
const trainingDocuments = [...shortDocumentFilter.documents];
if (trainingDocuments.length < 100) {
  throw new Error("Tras excluir fragmentos inferiores a cuatro puntos de código, quedan menos de 100 documentos para entrenar.");
}
const trainingDocumentsBySource = Object.fromEntries([...trainingDocuments.reduce((counts, item) => {
  const source = item.sourceId ?? "unspecified";
  counts.set(source, (counts.get(source) ?? 0) + 1);
  return counts;
}, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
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
    candidateId: "multilingual-balanced-long-context-v0.4",
    maxVocabulary: 4096, embeddingSize: 12, hiddenSize: 24, contextLength: 16, epochs: 3,
    learningRate: 0.025, maxSamples: 24000, perDocumentLimit: 96, seed: 30120826
  },
  {
    candidateId: "cjk-expanded-vocabulary-v0.5",
    maxVocabulary: 8192, embeddingSize: 8, hiddenSize: 16, contextLength: 16, epochs: 3,
    learningRate: 0.025, maxSamples: 24000, perDocumentLimit: 96, seed: 30120826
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
    maxCharacters: 48, minCharacters: 8, temperature: 0.85, seed: 30120826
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
const report = {
  status: "trained-and-evaluated-experimental-autoregressive-model",
  modelVersion: model.version,
  architecture: model.architecture,
  trainingDocuments: trainingDocuments.length,
  candidateTrainingDocumentsBeforeLengthFilter: candidateTrainingDocuments.length,
  trainingDocumentsExcludedTooShort: shortDocumentFilter.excludedDocuments,
  trainingDocumentsExcludedTooShortBySource: shortDocumentFilter.excludedBySource,
  trainingDocumentsBySource,
  projectOriginalTrainingDocuments: ownedTraining.length,
  externalTrainingExamples: externalExamples.length,
  tatoebaTrainingDocuments: tatoebaDocuments.length,
  tatoebaTrainingDocumentsByLanguage: Object.fromEntries([...tatoebaDocuments.reduce((counts, item) => {
    counts.set(item.language, (counts.get(item.language) ?? 0) + 1);
    return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0]))),
  tatoebaLanguageCount: tatoebaMetadata?.languageCount ?? 0,
  tatoebaDatasetVersion: tatoebaMetadata?.datasetVersion ?? null,
  tatoebaLicense: tatoebaMetadata?.license ?? null,
  massiveTrainingDocuments: massiveDocuments.length,
  massiveSourceTrainingDocuments: massiveMetadata?.sourceTrainingDocuments ?? 0,
  massiveShortDocumentsExcluded: massiveMetadata?.shortDocumentsExcluded ?? 0,
  massiveTrainingDocumentsByLanguage: massiveMetadata?.documentsByLanguage ?? {},
  massiveTrainingDocumentsByLocale: massiveMetadata?.documentsByLocale ?? {},
  massiveTrainingLocaleTags: massiveMetadata?.localeCount ?? 0,
  massiveTrainingBaseLanguages: massiveMetadata?.languageCount ?? 0,
  massiveDatasetVersion: massiveMetadata?.datasetVersion ?? null,
  massiveLicense: massiveMetadata?.license ?? null,
  massiveSourceArchiveSha256: massiveMetadata?.sourceArchiveSha256 ?? null,
  tatoebaSourceSha256: tatoebaMetadata?.sourceSha256 ?? null,
  wikisourceTrainingDocuments: wikisourceDocuments.length,
  wikisourceTrainingDocumentsByLanguage: wikisourceMetadata?.documentsByLanguage ?? {},
  wikisourceLanguageCount: wikisourceMetadata?.languageCount ?? 0,
  wikisourceLicenseCounts: wikisourceMetadata?.licenseCounts ?? {},
  wikisourceAttributionRequiredDocuments: wikisourceMetadata?.attributionRequiredDocuments ?? 0,
  wikisourceAttributions: wikisourceMetadata?.attributions ?? [],
  wikisourceDatasetVersion: wikisourceMetadata?.datasetVersion ?? null,
  wikisourcePreparedSha256: wikisourceMetadata?.preparedFileSha256 ?? null,
  wikisourceRightsAssurance: wikisourceMetadata?.rightsAssurance ?? null,
  wikisourceSourceTextPublished: wikisourceMetadata?.sourceTextPublished ?? false,
  externalUniqueTextDocuments: externalDocuments.length,
  externalSources: [...new Set([...(tatoebaDocuments.length > 0 ? ["tatoeba-cc0"] : []), ...(massiveDocuments.length > 0 ? ["amazon-massive"] : []), ...(wikisourceDocuments.length > 0 ? ["wikimedia-wikisource"] : []), ...externalDocuments.map(item => item.sourceId)])].sort(),
  externalSourceCount: new Set([...(tatoebaDocuments.length > 0 ? ["tatoeba-cc0"] : []), ...(massiveDocuments.length > 0 ? ["amazon-massive"] : []), ...(wikisourceDocuments.length > 0 ? ["wikimedia-wikisource"] : []), ...externalDocuments.map(item => item.sourceId)]).size,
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
  trainingEndOfDocumentSamples: model.training.endOfDocumentSamples,
  trainingEndOfDocumentRate: model.training.endOfDocumentSamples / model.training.samples,
  trainingSamplesByLocale: model.training.samplesByLocale,
  trainingSamplesBySource: model.training.samplesBySource,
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
  minimumGeneratedCharactersRequired: 8,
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
