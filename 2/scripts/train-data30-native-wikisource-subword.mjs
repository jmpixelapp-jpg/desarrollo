#!/usr/bin/env node
/**
 * DATA-30 native external-feed experiment.
 * Mixes the pinned CC0 IndicCorpV2 subset with the owned DATA-30 train split
 * directly in the Area 2 BPE MLP/Transformer optimizers. No Area 3 imports.
 * External records remain train-only; held-out evaluation uses owned test data.
 */
import { chmod, mkdir, realpath, lstat, readFile, rm, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, isAbsolute, relative, resolve, sep, join } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { loadData30OriginalDocuments, rebalanceData30OriginalWritingSplits } from "./train-data30-neural-motor.mjs";
import { prepareIndicCorpV2TrainingCorpus } from "./prepare-indiccorp-v2-training-corpus.mjs";
import { assertArea2ExternalDatasetAllowed } from "./external-training-source-policy.mjs";
import { prepareExternalTrainingRecords } from "./prepare-external-training-corpus.mjs";
import { admitNativeWikisourceTrainingRecords } from "./wikisource-native-training-intake.mjs";
import { selectBalancedTokenizerDocuments, trainMultilingualSubwordTokenizer, filterWellFormedUnicodeDocuments } from "./multilingual-subword-tokenizer.mjs";
import {
  encodeNeuralSubwordDocuments,
  trainNeuralSubwordLanguageModel, evaluateNeuralSubwordLanguageModel,
  evaluateNeuralSubwordLanguageModelGroups,
  trainNeuralSubwordTransformer, evaluateNeuralSubwordTransformer,
  evaluateNeuralSubwordTransformerGroups, serializeNeuralSubwordLanguageModel,
  serializeNeuralSubwordTransformer
} from "./neural-subword-language-model.mjs";
import { createNeuralTrainingCheckpointStore } from "./neural-training-checkpoint-store.mjs";
import { getNeuralCharacterSourceFamily } from "./neural-character-language-model.mjs";
import { loadData30OwnedTrainingSupplements } from "./data30-owned-training-supplements.mjs";
import { resolveData30NativeTrainingConfig } from "./data30-native-training-config.mjs";
import { buildMotAssetSha256Index, prepareMotV111TrainingCorpus, MOT_V111_ASSETS } from "./audit-mot-v1-11-public-corpus.mjs";
import { createData30NativeSubwordPairedReport } from "./data30-native-subword-paired-report.mjs";
import { isRetryableData30TransportFailure } from "./data30-transport-failure-policy.mjs";
import { createMotTrainOnlyAdmissionError } from "./training-source-coverage.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../..");
const SOURCE_ID = "ai4bharat-indiccorp-v2-5k";
const DATASET_VERSION = "cc702752758fc4ee2c62ce0bdd1e7a0acbb8b0eb";
const TREE_SHA = "ba983aa616ed26c2e59691043ad01b3cdb429e2f";
const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");
export function createData30NativeEvaluationIdentity(rows) {
  invariant(Array.isArray(rows) && rows.length >= 97,
    "el test propio debe contener al menos 97 documentos para identificar la evaluación.");
  const seen = new Set();
  const identityRows = rows.map(row => {
    invariant(row && typeof row.documentId === "string" && row.documentId.length > 0 &&
      typeof row.language === "string" && row.language.length > 0 &&
      typeof row.variant === "string" && row.variant.length > 0 &&
      typeof row.text === "string" && row.text.length > 0,
    "un documento del test carece de ID, idioma, variante o texto.");
    invariant(!seen.has(row.documentId), "el test propio contiene IDs de documento duplicados.");
    seen.add(row.documentId);
    return {
      documentId: row.documentId, language: row.language, variant: row.variant,
      textSha256: sha256(row.text.normalize("NFC"))
    };
  }).sort((a, b) => a.documentId.localeCompare(b.documentId));
  return Object.freeze({
    testSplitFingerprint: sha256(JSON.stringify(identityRows)),
    method: "sha256 of sorted held-out document IDs, exact locale tags and normalized text hashes",
    testDocuments: identityRows.length
  });
}

const invariant = (value, message) => { if (!value) throw new Error("DATA-30 native multi-source feed: " + message); };

const MOT_BASE_LANGUAGES = Object.freeze(["bn", "el", "fa", "ko", "pt", "th", "ur", "vi", "zh"]);
const MOT_ASSET_BY_LANGUAGE = new Map(MOT_V111_ASSETS.map(asset => [asset.baseLanguage, asset]));
export { isRetryableData30TransportFailure };
export function isRetryableData30MotAcquisitionFailure(error) {
  return isRetryableData30TransportFailure(error);
}

/** Re-admit MOT train-only records against owned train, external feeds and held-out. */
export function admitData30MotTrainingRecords(preparedText, {
  ownedTrainingDocuments = [], otherExternalTrainingDocuments = [], heldOutDocuments = [],
  minimumPerLanguage = 32, expectedAttribution
} = {}) {
  invariant(typeof preparedText === "string" && preparedText.trim().length > 0,
    "MOT prepared JSONL must be non-empty.");
  invariant([ownedTrainingDocuments, otherExternalTrainingDocuments, heldOutDocuments].every(Array.isArray),
    "MOT overlap inputs must be document arrays.");
  invariant(Number.isSafeInteger(minimumPerLanguage) && minimumPerLanguage >= 1,
    "MOT minimumPerLanguage must be a positive integer.");
  invariant(typeof expectedAttribution === "string" && expectedAttribution.trim().length > 0,
    "MOT collection attribution must be supplied from the audited release receipt.");
  const parseExisting = (rows, label) => {
    const hashes = new Set(), ids = new Set();
    for (const row of rows) {
      invariant(row && typeof row.documentId === "string" && row.documentId.length > 0 &&
        typeof row.text === "string" && row.text.trim().length > 0,
      label + " contains an incomplete document.");
      ids.add(row.documentId);
      hashes.add(sha256(row.text.normalize("NFC")));
    }
    return { hashes, ids };
  };
  const heldOut = parseExisting(heldOutDocuments, "held-out corpus");
  const owned = parseExisting(ownedTrainingDocuments, "owned train corpus");
  const external = parseExisting(otherExternalTrainingDocuments, "other external train corpus");
  const seenIds = new Set([...heldOut.ids, ...owned.ids, ...external.ids]);
  const seenTrainHashes = new Set([...owned.hashes, ...external.hashes]);
  const seenMotHashes = new Set();
  const lines = preparedText.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  invariant(lines.length > 0 && lines.every(line => line.trim().length > 0),
    "MOT prepared JSONL contains empty rows.");
  const documents = [];
  let duplicateTextsRejected = 0, heldOutOverlapRejected = 0;
  let duplicateTextsWithinSource = 0, duplicateTextsAgainstExistingTrain = 0;
  const zeroLanguageCounts = () => Object.fromEntries(MOT_BASE_LANGUAGES.map(language => [language, 0]));
  const preparedDocumentsByLanguage = zeroLanguageCounts();
  const duplicateTextsWithinSourceByLanguage = zeroLanguageCounts();
  const duplicateTextsAgainstExistingTrainByLanguage = zeroLanguageCounts();
  const heldOutOverlapsByLanguage = zeroLanguageCounts();
  for (let index = 0; index < lines.length; index += 1) {
    let row;
    try { row = JSON.parse(lines[index]); }
    catch { throw new SyntaxError("MOT prepared JSONL has invalid JSON at line " + (index + 1) + "."); }
    invariant(row && row.schemaVersion === "1.0.0" &&
      row.datasetId === "multilingual-open-text-mot" && row.sourceId === "multilingual-open-text-mot" &&
      row.datasetVersion === "v1.11" && row.license === "CC-BY-4.0" &&
      row.attribution === expectedAttribution && row.split === "train",
    "MOT record has an unapproved schema, source, release, license, attribution or split.");
    invariant(MOT_BASE_LANGUAGES.includes(row.language) && row.variant === row.language,
      "MOT record must map to one exact base-language tag; regional variants cannot be inferred.");
    const pin = MOT_ASSET_BY_LANGUAGE.get(row.language);
    invariant(pin && row.sourceAsset === pin.asset && row.sourceArchiveSha256 === pin.sha256,
      "MOT record does not reconcile with its immutable asset SHA-256 pin.");
    invariant(typeof row.documentId === "string" && row.documentId.length > 0 &&
      row.documentId === row.sourceRecordId && typeof row.sourceRecordId === "string" &&
      row.sourceRecordId.length > 0 && typeof row.title === "string" &&
      Array.isArray(row.authors) && row.authors.every(author => typeof author === "string") &&
      (row.timePublished === null || typeof row.timePublished === "string") &&
      typeof row.text === "string" && Array.from(row.text.trim()).length >= 100 &&
      row.text === row.text.normalize("NFC") && row.textSha256 === sha256(row.text),
    "MOT record identity, attribution metadata, NFC text or text SHA-256 is invalid.");
    let sourceUrl;
    try { sourceUrl = new URL(row.sourceUrl); }
    catch { throw new TypeError("MOT record source URL is invalid."); }
    invariant(sourceUrl.protocol === "https:" && !sourceUrl.username && !sourceUrl.password,
      "MOT record source URL must be HTTPS without embedded credentials.");
    invariant(!seenIds.has(row.documentId),
      "MOT record documentId collides with an existing train or held-out document.");
    const hash = sha256(row.text);
    preparedDocumentsByLanguage[row.language] += 1;
    if (heldOut.hashes.has(hash)) {
      heldOutOverlapRejected += 1;
      heldOutOverlapsByLanguage[row.language] += 1;
      seenIds.add(row.documentId);
      continue;
    }
    if (seenMotHashes.has(hash)) {
      duplicateTextsRejected += 1;
      duplicateTextsWithinSource += 1;
      duplicateTextsWithinSourceByLanguage[row.language] += 1;
      seenIds.add(row.documentId);
      continue;
    }
    if (seenTrainHashes.has(hash)) {
      duplicateTextsRejected += 1;
      duplicateTextsAgainstExistingTrain += 1;
      duplicateTextsAgainstExistingTrainByLanguage[row.language] += 1;
      seenIds.add(row.documentId);
      continue;
    }
    seenIds.add(row.documentId);
    seenMotHashes.add(hash);
    documents.push({
      text: row.text, language: row.language, variant: row.variant, split: "train",
      documentId: row.documentId, sourceId: "multilingual-open-text-mot",
      sourceVersion: "v1.11", sourceLicense: "CC-BY-4.0",
      sourceAttribution: row.attribution, sourceUrl: row.sourceUrl, sourceTitle: row.title,
      sourceAuthors: row.authors, sourcePublishedAt: row.timePublished,
      sourceAsset: row.sourceAsset, sourceArchiveSha256: row.sourceArchiveSha256,
      sourceRecordId: row.sourceRecordId, sourceSha256: row.textSha256, sampleLimit: 24
    });
  }
  const byLanguage = Object.fromEntries(MOT_BASE_LANGUAGES.map(language => [
    language, documents.filter(row => row.language === language).length
  ]));
  const underfilled = MOT_BASE_LANGUAGES.filter(language => byLanguage[language] < minimumPerLanguage);
  if (underfilled.length > 0) {
    throw createMotTrainOnlyAdmissionError({
      preparedDocuments: Object.values(preparedDocumentsByLanguage).reduce((sum, count) => sum + count, 0),
      admittedUniqueDocuments: documents.length,
      duplicateTrainingTextsRejected: duplicateTextsRejected,
      duplicateTextsWithinSource,
      duplicateTextsAgainstExistingTrain,
      calibrationOrTestOverlapRejected: heldOutOverlapRejected,
      duplicateTextsWithinSourceByLanguage,
      duplicateTextsAgainstExistingTrainByLanguage,
      calibrationOrTestOverlapRejectedByLanguage: heldOutOverlapsByLanguage,
      minimumDocumentsPerLanguage: minimumPerLanguage,
      targetLanguages: MOT_BASE_LANGUAGES,
      preparedDocumentsByLanguage,
      admittedDocumentsByLanguage: byLanguage
    });
  }
  return Object.freeze({
    documents: Object.freeze(documents), admittedDocuments: documents.length,
    preparedDocumentsByLanguage: Object.freeze(preparedDocumentsByLanguage),
    admittedByLanguage: Object.freeze(byLanguage),
    duplicateTextsRejected, duplicateTextsWithinSource, duplicateTextsAgainstExistingTrain,
    duplicateTextsWithinSourceByLanguage: Object.freeze(duplicateTextsWithinSourceByLanguage),
    duplicateTextsAgainstExistingTrainByLanguage: Object.freeze(duplicateTextsAgainstExistingTrainByLanguage),
    heldOutOverlapRejected,
    heldOutOverlapsByLanguage: Object.freeze(heldOutOverlapsByLanguage)
  });
}


export function assertData30NativeEvaluationCoverage(rows, targets) {
  invariant(Array.isArray(rows) && targets && targets.packages instanceof Map &&
    Array.isArray(targets.targets),
  "el conjunto held-out o el catálogo DATA-30 no es válido.");
  const expected = targets.targets.map(target => target.baseLanguage + "/" + target.languageTag).sort();
  const counts = new Map();
  for (const row of rows) {
    invariant(row && typeof row.language === "string" && typeof row.variant === "string" &&
      typeof row.text === "string" && row.text.trim().length > 0 && row.split === "test",
    "el conjunto held-out contiene una fila sin idioma, variante, texto o partición test válida.");
    const locale = row.language + "/" + row.variant;
    counts.set(locale, (counts.get(locale) ?? 0) + 1);
  }
  const observed = [...counts.keys()].sort();
  const missing = expected.filter(locale => !counts.has(locale));
  const unexpected = observed.filter(locale => !expected.includes(locale));
  invariant(missing.length === 0 && unexpected.length === 0,
    "la evaluación held-out no cubre exactamente los locales del catálogo (" + expected.length + "); faltan: " +
    (missing.join(", ") || "ninguno") + "; inesperados: " + (unexpected.join(", ") || "ninguno") + ".");
  return Object.freeze({
    baseLanguagesPresent: new Set(rows.map(row => row.language)).size,
    targetLocalesPresent: observed.length,
    expectedBaseLanguages: targets.packages.size,
    expectedTargetLocales: expected.length,
    documentsByLocale: Object.freeze(Object.fromEntries([...counts].sort((a, b) => a[0].localeCompare(b[0]))))
  });
}

export function assertData30NativeTrainingInputCoverage(rows, targets) {
  invariant(Array.isArray(rows) && targets && targets.packages instanceof Map &&
    Array.isArray(targets.targets),
  "el feed de entrenamiento o el catálogo DATA-30 no es válido.");
  const expected = targets.targets.map(target => target.baseLanguage + "/" + target.languageTag).sort();
  const counts = new Map();
  for (const row of rows) {
    invariant(row && typeof row.language === "string" && typeof row.variant === "string" &&
      typeof row.text === "string" && row.text.trim().length > 0 && row.split === "train",
    "el feed contiene una fila sin idioma, variante, texto o partición train válida.");
    const locale = row.language + "/" + row.variant;
    counts.set(locale, (counts.get(locale) ?? 0) + 1);
  }
  const observed = [...counts.keys()].sort();
  const missing = expected.filter(locale => !counts.has(locale));
  const unexpected = observed.filter(locale => !expected.includes(locale));
  invariant(missing.length === 0 && unexpected.length === 0,
    "el corpus de entrada no cubre exactamente los locales del catálogo (" + expected.length + "); faltan: " +
    (missing.join(", ") || "ninguno") + "; inesperados: " + (unexpected.join(", ") || "ninguno") + ".");
  return Object.freeze({
    baseLanguagesPresent: new Set(rows.map(row => row.language)).size,
    targetLocalesPresent: observed.length,
    expectedBaseLanguages: targets.packages.size,
    expectedTargetLocales: expected.length,
    documentsByLocale: Object.freeze(Object.fromEntries([...counts].sort((a, b) => a[0].localeCompare(b[0]))))
  });
}

export function assertData30NativeOptimizerCoverage(model, targets, modelName = "optimizador") {
  invariant(model && model.training && targets && targets.packages instanceof Map &&
    Array.isArray(targets.targets),
  modelName + " no tiene métricas de entrenamiento o catálogo DATA-30 válido.");
  const expectedLanguages = [...targets.packages.keys()].sort();
  const expectedLocales = targets.targets
    .map(target => target.baseLanguage + "/" + target.languageTag).sort();
  const positiveEntries = (value, label) => {
    invariant(value && typeof value === "object" && !Array.isArray(value),
      modelName + " no incluye " + label + " como mapa válido.");
    const entries = Object.entries(value);
    invariant(entries.every(([key, count]) => typeof key === "string" && key.length > 0 &&
      Number.isSafeInteger(count) && count > 0),
    modelName + " contiene conteos no positivos o inválidos en " + label + ".");
    return entries.map(([key]) => key).sort();
  };
  const consumedLanguages = positiveEntries(model.training.samplesByLanguage, "samplesByLanguage");
  const consumedLocales = positiveEntries(model.training.samplesByLocale, "samplesByLocale");
  const languageTotalsFromLocales = new Map();
  for (const locale of consumedLocales) {
    const separator = locale.indexOf("/");
    invariant(separator > 0 && separator < locale.length - 1,
      modelName + " contiene una clave locale inválida en samplesByLocale: " + locale + ".");
    const language = locale.slice(0, separator);
    const count = model.training.samplesByLocale[locale];
    languageTotalsFromLocales.set(language, (languageTotalsFromLocales.get(language) ?? 0) + count);
  }
  const languageReceipt = new Map(Object.entries(model.training.samplesByLanguage));
  invariant(languageTotalsFromLocales.size === languageReceipt.size &&
    [...languageReceipt].every(([language, count]) => languageTotalsFromLocales.get(language) === count),
  modelName + " tiene samplesByLanguage que no concilia con la suma de sus variantes en samplesByLocale.");
  const localeSampleTotal = Object.values(model.training.samplesByLocale)
    .reduce((sum, count) => sum + count, 0);
  invariant(Number.isSafeInteger(model.training.samples) && model.training.samples === localeSampleTotal,
    modelName + " tiene samples que no concilia con el total por locale.");
  // Reconcile v2 sampler diagnostics with actual optimizer consumption.
  const samplingFields = ["availableSamplesByLanguage", "selectedSamplesByLanguage", "perLanguageSampleQuotas"];
  if (samplingFields.some(field => model.training[field] !== undefined)) {
    for (const field of samplingFields) {
      const map = model.training[field];
      invariant(map && typeof map === "object" && !Array.isArray(map),
        modelName + " no incluye " + field + " como mapa válido.");
      invariant(Object.keys(map).sort().join("|") === expectedLanguages.join("|") &&
        Object.values(map).every(count => Number.isSafeInteger(count) && count > 0),
      modelName + " tiene cobertura o conteos inválidos en " + field + ".");
    }
    const available = model.training.availableSamplesByLanguage;
    const selected = model.training.selectedSamplesByLanguage;
    const quotas = model.training.perLanguageSampleQuotas;
    const configuredLimit = model.training.configuredPerLanguageSampleLimit;
    const globalBudget = model.training.globalLanguageSampleBudget;
    const maxSamples = model.config?.maxSamples;
    invariant(Number.isSafeInteger(configuredLimit) && configuredLimit > 0 &&
      Number.isSafeInteger(globalBudget) &&
      globalBudget === Math.max(1, Math.floor(maxSamples / expectedLanguages.length)) &&
      Number.isSafeInteger(maxSamples) && maxSamples > 0,
    modelName + " no conserva los límites efectivos del muestreador.");
    for (const language of expectedLanguages) {
      const consumed = model.training.samplesByLanguage[language];
      const expectedQuota = Math.min(configuredLimit, globalBudget, available[language]);
      invariant(selected[language] === consumed && quotas[language] === expectedQuota &&
        selected[language] <= quotas[language] && quotas[language] <= available[language],
      modelName + " tiene una cuota o selección incoherente para " + language + ".");
    }
    invariant(Number.isSafeInteger(model.training.unusedSampleBudget) &&
      model.training.unusedSampleBudget >= 0 &&
      model.training.samples + model.training.unusedSampleBudget === maxSamples,
    modelName + " no concilia el presupuesto de muestras no utilizado.");
  }
  const missingLanguages = expectedLanguages.filter(language => !consumedLanguages.includes(language));
  const missingLocales = expectedLocales.filter(locale => !consumedLocales.includes(locale));
  const unexpectedLanguages = consumedLanguages.filter(language => !expectedLanguages.includes(language));
  const unexpectedLocales = consumedLocales.filter(locale => !expectedLocales.includes(locale));
  invariant(missingLanguages.length === 0 && unexpectedLanguages.length === 0,
    modelName + " no consumió muestras de todos los idiomas del catálogo (" + expectedLanguages.length + "); faltan: " +
    (missingLanguages.join(", ") || "ninguno") + "; inesperados: " +
    (unexpectedLanguages.join(", ") || "ninguno") + ".");
  invariant(missingLocales.length === 0 && unexpectedLocales.length === 0,
    modelName + " no consumió muestras de todas las variantes del catálogo (" + expectedLocales.length + "); faltan: " +
    (missingLocales.join(", ") || "ninguna") + "; inesperadas: " +
    (unexpectedLocales.join(", ") || "ninguna") + ".");
  return Object.freeze({
    baseLanguagesConsumed: consumedLanguages.length,
    targetLocalesConsumed: consumedLocales.length,
    expectedBaseLanguages: expectedLanguages.length,
    expectedTargetLocales: expectedLocales.length
  });
}

export function assertData30NativeOptimizerReceiptIntegrity(model, trainingRows, modelName = "optimizador", { requireSourceFamilyReceipt = false } = {}) {
  invariant(model?.training && Array.isArray(trainingRows) && trainingRows.length > 0,
    modelName + " no tiene un recibo de consumo o entradas de entrenamiento válidas.");
  const positiveMap = (value, label) => {
    invariant(value && typeof value === "object" && !Array.isArray(value),
      modelName + " no incluye " + label + " como mapa válido.");
    const entries = Object.entries(value);
    invariant(entries.every(([key, count]) => typeof key === "string" && key.length > 0 &&
      Number.isSafeInteger(count) && count > 0),
    modelName + " contiene conteos no positivos o inválidos en " + label + ".");
    return new Map(entries);
  };
  const expectedSources = new Set(trainingRows.map(row => row.sourceId ?? "unspecified"));
  const expectedPairs = new Set(trainingRows.map(row => row.language + "/" + row.variant + "|" + (row.sourceId ?? "unspecified")));
  const expectedLanguageSourcePairs = new Set(trainingRows.map(row => row.language + "|" + (row.sourceId ?? "unspecified")));
  const bySource = positiveMap(model.training.samplesBySource, "samplesBySource");
  const byLocale = positiveMap(model.training.samplesByLocale, "samplesByLocale");
  const byLocaleAndSource = positiveMap(model.training.samplesByLocaleAndSource, "samplesByLocaleAndSource");
  const byLanguageAndSource = positiveMap(model.training.samplesByLanguageAndSource, "samplesByLanguageAndSource");
  const unexpectedSources = [...bySource.keys()].filter(source => !expectedSources.has(source));
  const missingSources = [...expectedSources].filter(source => !bySource.has(source));
  invariant(missingSources.length === 0 && unexpectedSources.length === 0,
    modelName + " no concilia las fuentes consumidas con las entradas; faltan: " +
    (missingSources.join(", ") || "ninguna") + "; inesperadas: " +
    (unexpectedSources.join(", ") || "ninguna") + ".");
  const sourceTotals = new Map(), localeTotals = new Map();
  for (const [pair, count] of byLocaleAndSource) {
    const separator = pair.lastIndexOf("|");
    invariant(separator > 0, modelName + " contiene una clave locale|source inválida.");
    const locale = pair.slice(0, separator), source = pair.slice(separator + 1);
    invariant(expectedPairs.has(pair), modelName + " registró consumo de un par locale/fuente ausente en las entradas: " + pair + ".");
    sourceTotals.set(source, (sourceTotals.get(source) ?? 0) + count);
    localeTotals.set(locale, (localeTotals.get(locale) ?? 0) + count);
  }
  const sameCounts = (actual, expected) => actual.size === expected.size && [...expected].every(([key, count]) => actual.get(key) === count);
  invariant(sameCounts(sourceTotals, bySource), modelName + " tiene samplesBySource que no concilia con samplesByLocaleAndSource.");
  invariant(sameCounts(localeTotals, byLocale), modelName + " tiene samplesByLocale que no concilia con samplesByLocaleAndSource.");
  const languageSourceTotals = new Map();
  for (const [pair, count] of byLanguageAndSource) {
    const separator = pair.lastIndexOf("|");
    invariant(separator > 0, modelName + " contiene una clave language|source inválida.");
    const language = pair.slice(0, separator), source = pair.slice(separator + 1);
    invariant(expectedLanguageSourcePairs.has(pair), modelName + " registró consumo de un par idioma/fuente ausente en las entradas: " + pair + ".");
    languageSourceTotals.set(source, (languageSourceTotals.get(source) ?? 0) + count);
  }
  const expectedLanguageTotals = new Map();
  for (const [localeSource, count] of byLocaleAndSource) {
    const separator = localeSource.lastIndexOf("|");
    const language = localeSource.slice(0, localeSource.indexOf("/"));
    const source = localeSource.slice(separator + 1);
    const key = language + "|" + source;
    expectedLanguageTotals.set(key, (expectedLanguageTotals.get(key) ?? 0) + count);
  }
  invariant(sameCounts(expectedLanguageTotals, byLanguageAndSource),
    modelName + " tiene samplesByLanguageAndSource que no concilia con samplesByLocaleAndSource.");
  invariant(sameCounts(languageSourceTotals, bySource),
    modelName + " tiene samplesByLanguageAndSource que no concilia con samplesBySource.");
  const total = [...bySource.values()].reduce((sum, count) => sum + count, 0);
  invariant(Number.isSafeInteger(model.training.samples) && model.training.samples === total,
    modelName + " tiene un total de muestras que no concilia con su desglose por fuente.");
  const hasSourceFamilyReceipt = model.training.samplesBySourceFamily !== undefined ||
    model.training.samplesByLocaleAndSourceFamily !== undefined;
  invariant(!requireSourceFamilyReceipt || hasSourceFamilyReceipt,
    modelName + " requiere un recibo de familias de fuente, pero no está presente.");
  if (hasSourceFamilyReceipt) {
    invariant(model.training.samplesBySourceFamily !== undefined &&
      model.training.samplesByLocaleAndSourceFamily !== undefined,
    modelName + " tiene un recibo de familias de fuente incompleto.");
    const byFamily = positiveMap(model.training.samplesBySourceFamily, "samplesBySourceFamily");
    const byLocaleAndFamily = positiveMap(model.training.samplesByLocaleAndSourceFamily,
      "samplesByLocaleAndSourceFamily");
    const expectedFamilyTotals = new Map(), expectedLocaleFamilyTotals = new Map();
    for (const [source, count] of bySource) {
      const family = getNeuralCharacterSourceFamily(source);
      expectedFamilyTotals.set(family, (expectedFamilyTotals.get(family) ?? 0) + count);
    }
    for (const [pair, count] of byLocaleAndSource) {
      const separator = pair.lastIndexOf("|");
      const locale = pair.slice(0, separator), source = pair.slice(separator + 1);
      const family = getNeuralCharacterSourceFamily(source);
      const key = locale + "|" + family;
      expectedLocaleFamilyTotals.set(key, (expectedLocaleFamilyTotals.get(key) ?? 0) + count);
    }
    invariant(sameCounts(expectedFamilyTotals, byFamily),
      modelName + " tiene samplesBySourceFamily que no concilia con las fuentes consumidas.");
    invariant(sameCounts(expectedLocaleFamilyTotals, byLocaleAndFamily),
      modelName + " tiene samplesByLocaleAndSourceFamily que no concilia con los pares consumidos.");
  }
  return Object.freeze({ samples: total, sourcesConsumed: bySource.size, localesConsumed: byLocale.size, localeSourcePairsConsumed: byLocaleAndSource.size });
}
export function admitTatoebaCc0TrainingRecords(input, { catalog } = {}) {
  invariant(typeof input === "string" && input.trim().length > 0,
    "el feed preparado Tatoeba está vacío.");
  invariant(catalog && Array.isArray(catalog.targets) && catalog.packages instanceof Map,
    "el catálogo de idiomas es obligatorio para admitir Tatoeba.");
  const records = input.split(/\r?\n/u).filter(line => line.trim()).map((line, index) => {
    let row;
    try { row = JSON.parse(line); } catch { throw new Error("Tatoeba JSONL inválido en línea " + (index + 1) + "."); }
    invariant(row && typeof row === "object" && !Array.isArray(row),
      "registro Tatoeba inválido en línea " + (index + 1) + ".");
    return row;
  });
  invariant(records.length > 0, "el feed preparado Tatoeba no contiene registros.");
  const versions = new Set(records.map(row => row.datasetVersion));
  invariant(versions.size === 1, "Tatoeba mezcla versiones de exportación.");
  const datasetVersion = records[0].datasetVersion;
  assertArea2ExternalDatasetAllowed("tatoeba-cc0", "training", { datasetVersion });
  const rawRows = records.map((row, index) => {
    const sourceRecordId = String(row.sourceRecordId ?? "");
    invariant(row.schemaVersion === "1.0.0" && row.datasetId === "tatoeba-cc0" &&
      row.datasetVersion === datasetVersion && row.license === "cc0-1.0" &&
      row.textType === "sentence" && row.audioIncluded === false &&
      row.speakerMetadataIncluded === false && row.attributionRequired === false &&
      row.attribution === null && row.languageTagWasExplicit === false &&
      row.languageTag === row.baseLanguage &&
      /^[1-9]\d{0,15}$/u.test(sourceRecordId) &&
      row.documentId === "tatoeba-cc0-" + datasetVersion + "-" + sourceRecordId &&
      row.sourceUrl === "https://tatoeba.org/en/sentences/show/" + sourceRecordId &&
      typeof row.sourceDateModified === "string" && /^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:?\d{2})?)?$/iu.test(row.sourceDateModified) &&
      Number.isFinite(Date.parse(row.sourceDateModified.replace(" ", "T"))) &&
      new Date(row.sourceDateModified.slice(0, 10) + "T00:00:00.000Z").toISOString().slice(0, 10) === row.sourceDateModified.slice(0, 10) &&
      typeof row.text === "string" && row.text.trim().length >= 4 &&
      row.textSha256 === sha256(row.text),
    "procedencia, licencia, idioma base, URL o SHA-256 inválido en Tatoeba línea " + (index + 1) + ".");
    return {
      language: row.sourceLanguageCode, text: row.text, license: "CC0-1.0",
      sourceUrl: row.sourceUrl, sourceRecordId, title: row.title, creator: row.creator,
      sourceDateModified: row.sourceDateModified
    };
  });
  const validated = prepareExternalTrainingRecords(rawRows, {
    datasetId: "tatoeba-cc0", datasetVersion, allowAttribution: false, catalog
  });
  invariant(validated.accepted.length === records.length &&
    validated.rejected.length === 0 && validated.duplicates.length === 0,
  "Tatoeba contiene filas que no superan la validación de importación CC0.");
  const documents = validated.accepted.map((row, index) => {
    const original = records[index];
    invariant(row.documentId === original.documentId &&
      row.baseLanguage === original.baseLanguage && row.languageTag === original.languageTag &&
      row.textSha256 === original.textSha256,
    "la normalización de Tatoeba no concilia con su recibo original.");
    return Object.freeze({
      text: row.text.normalize("NFC"), language: row.baseLanguage, variant: row.languageTag,
      split: "train", documentId: row.documentId, sourceId: "tatoeba-cc0",
      sourceVersion: datasetVersion, sourceLicense: "cc0-1.0",
      sourceRecordId: row.sourceRecordId, sourceSha256: row.textSha256
    });
  });
  const byLanguage = {}, byVariant = {};
  for (const row of documents) {
    byLanguage[row.language] = (byLanguage[row.language] ?? 0) + 1;
    byVariant[row.variant] = (byVariant[row.variant] ?? 0) + 1;
  }
  return Object.freeze({
    documents: Object.freeze(documents),
    metadata: Object.freeze({
      datasetId: "tatoeba-cc0", datasetVersion, license: "cc0-1.0",
      preparedDocuments: records.length, admittedDocuments: documents.length,
      byLanguage: Object.freeze(byLanguage), byVariant: Object.freeze(byVariant),
      explicitRegionalVariantDocuments: 0, baseLanguageTagsOnly: true,
      split: "train-only", rawTextPublished: false
    })
  });
}
const within = (root, candidate) => {
  const value = relative(root, candidate);
  return value === "" || (value !== ".." && !value.startsWith(".." + sep) && !isAbsolute(value));
};

async function privateOutput(requested) {
  const path = resolve(requested ?? process.env.DATA30_INDICCORP_ARTIFACT_DIR ??
    join(homedir(), ".data30-native-multisource-artifacts"));
  await mkdir(path, { recursive: true, mode: 0o700 });
  await chmod(path, 0o700);
  const info = await lstat(path);
  invariant(info.isDirectory() && !info.isSymbolicLink(), "la salida debe ser un directorio privado real.");
  const actual = await realpath(path);
  invariant(!within(ROOT, actual), "los artefactos privados no pueden guardarse dentro del repositorio.");
  if (process.platform !== "win32") invariant(((await lstat(actual)).mode & 0o077) === 0,
    "el directorio de artefactos debe tener permisos privados.");
  return actual;
}

/**
 * Run the pinned IndicCorp intake as an optional independent feed.
 * A failed source may be skipped only when another admitted feed is configured;
 * without a fallback, the original error remains fatal.
 */
export function createData30SourceAcquisitionReceipt(feed) {
  invariant(feed && typeof feed === "object", "el resultado de adquisición es obligatorio.");
  invariant(Array.isArray(feed.documents), "los documentos de adquisición deben ser una lista.");
  const admitted = feed.report !== null && feed.report !== undefined;
  let preparedDocuments = 0;
  const admittedDocuments = admitted ? feed.documents.length : 0;
  if (admitted) {
    invariant(feed.documents.length > 0, "una fuente admitida debe aportar documentos.");
    const reportedCounts = [
      feed.report.preparedDocuments,
      feed.report.trainingDocumentsPrepared
    ].filter(value => value !== undefined);
    for (const count of reportedCounts) {
      invariant(Number.isSafeInteger(count) && count >= 0,
        "el conteo preparado del informe debe ser un entero no negativo.");
    }
    if (reportedCounts.length > 1) {
      invariant(reportedCounts.every(count => count === reportedCounts[0]),
        "los campos de documentos preparados del informe no concilian.");
    }
    preparedDocuments = reportedCounts[0] ?? feed.documents.length;
    invariant(preparedDocuments >= admittedDocuments,
      "el conteo admitido no puede superar los documentos preparados.");
    if (feed.report.admittedDocuments !== undefined) {
      invariant(Number.isSafeInteger(feed.report.admittedDocuments) &&
        feed.report.admittedDocuments === admittedDocuments,
      "el conteo de documentos admitidos del informe no concilia con el feed entregado.");
    }
    if (feed.report.trainingDocumentsPreparedByLanguage !== undefined) {
      const counts = feed.report.trainingDocumentsPreparedByLanguage;
      invariant(counts && typeof counts === "object" && !Array.isArray(counts) &&
        Object.values(counts).length > 0 &&
        Object.values(counts).every(count => Number.isSafeInteger(count) && count > 0) &&
        Object.values(counts).reduce((sum, count) => sum + count, 0) === preparedDocuments,
      "los subtotales IndicCorpV2 por idioma no concilian con los documentos preparados.");
    }
    invariant(feed.warning === null || feed.warning === undefined,
      "una fuente admitida no puede conservar una advertencia de omisión.");
  } else {
    invariant(feed.documents.length === 0, "una fuente omitida no puede aportar documentos.");
    invariant(typeof feed.warning === "string" && feed.warning.length > 0,
      "una fuente omitida debe conservar la advertencia.");
  }
  return Object.freeze({
    status: admitted ? "admitted-for-training" : "skipped-after-warning",
    preparedDocuments,
    admittedDocuments,
    warning: feed.warning ?? null
  });
}

export function hasData30NativeExternalFallbackSource({
  wikisourcePreparedPath = null,
  tatoebaPreparedPath = null,
  motTrainingEnabled = false
} = {}) {
  invariant(typeof motTrainingEnabled === "boolean",
    "motTrainingEnabled debe ser booleano.");
  return Boolean(wikisourcePreparedPath || tatoebaPreparedPath || motTrainingEnabled);
}

export async function prepareOptionalData30IndicCorpFeed({ prepare, hasFallbackSource, warn = () => {} }) {
  invariant(typeof prepare === "function", "prepare IndicCorp debe ser una función.");
  invariant(typeof hasFallbackSource === "boolean", "hasFallbackSource debe ser booleano.");
  invariant(typeof warn === "function", "warn debe ser una función.");
  let result;
  try {
    result = await prepare();
  } catch (error) {
    if (!hasFallbackSource || !isRetryableData30TransportFailure(error)) throw error;
    const warning = "DATA-30 source warning: IndicCorpV2 unavailable; continue with another admitted external source. " +
      String(error?.message ?? error);
    warn(warning);
    return { documents: [], report: null, warning };
  }
  invariant(result && Array.isArray(result.documents) && result.report,
    "IndicCorpV2 debe devolver documentos y un informe de adquisición.");
  return { documents: result.documents, report: result.report, warning: null };
}

export function compareData30NativeHeldOutGroups(mlpGroups, transformerGroups, expectedGroupCount, label) {
  invariant(mlpGroups && transformerGroups &&
    typeof mlpGroups === "object" && typeof transformerGroups === "object" &&
    Number.isSafeInteger(expectedGroupCount) && expectedGroupCount > 0 &&
    typeof label === "string" && label.length > 0,
  "La comparación held-out necesita mapas, cantidad y etiqueta válidos.");
  const mlpKeys = Object.keys(mlpGroups).sort();
  const transformerKeys = Object.keys(transformerGroups).sort();
  invariant(mlpKeys.length === expectedGroupCount &&
    transformerKeys.length === expectedGroupCount &&
    mlpKeys.every((key, index) => key === transformerKeys[index]),
  "La comparación held-out de " + label + " requiere cobertura idéntica de grupos.");
  let mlpWins = 0, transformerWins = 0, ties = 0, deltaTotal = 0;
  const groups = {};
  for (const key of mlpKeys) {
    const mlp = mlpGroups[key], transformer = transformerGroups[key];
    invariant(mlp && transformer && Number.isSafeInteger(mlp.samples) &&
      Number.isSafeInteger(transformer.samples) && mlp.samples > 0 &&
      mlp.samples === transformer.samples &&
      Number.isFinite(mlp.crossEntropy) && mlp.crossEntropy >= 0 &&
      Number.isFinite(transformer.crossEntropy) && transformer.crossEntropy >= 0,
    "Métricas held-out incompatibles para " + label + "/" + key + ".");
    const deltaCrossEntropy = mlp.crossEntropy - transformer.crossEntropy;
    const winner = Math.abs(deltaCrossEntropy) < 1e-12 ? "tie"
      : deltaCrossEntropy < 0 ? "mlp" : "transformer";
    if (winner === "mlp") mlpWins += 1;
    else if (winner === "transformer") transformerWins += 1;
    else ties += 1;
    deltaTotal += deltaCrossEntropy;
    groups[key] = Object.freeze({
      samples: mlp.samples, mlpCrossEntropy: mlp.crossEntropy,
      transformerCrossEntropy: transformer.crossEntropy,
      deltaCrossEntropy, winner
    });
  }
  return Object.freeze({
    groupType: label, groups: Object.freeze(groups),
    comparedGroups: mlpKeys.length, mlpWins, transformerWins, ties,
    meanMlpMinusTransformerCrossEntropy: deltaTotal / mlpKeys.length
  });
}

export async function runData30NativeWikisourceTraining({ outputDirectory, trainingOptions = {},
  wikisourcePreparedPath = process.env.DATA30_WIKISOURCE_PREPARED,
  wikisourceManifestPath = process.env.DATA30_WIKISOURCE_MANIFEST,
  tatoebaPreparedPath = process.env.DATA30_TATOEBA_PREPARED,
  indicCorpFetchImpl = fetch, onEpochCheckpoint,
  prepareMot = prepareMotV111TrainingCorpus } = {}) {
  invariant(onEpochCheckpoint === undefined || typeof onEpochCheckpoint === "function",
    "onEpochCheckpoint debe ser una función.");
  const targets = await loadArea2SourceCorpusTargetCatalog();
  const owned = await loadData30OriginalDocuments({ root: ROOT, targetCatalog: targets });
  const ownedSupplements = await loadData30OwnedTrainingSupplements({
    root: ROOT, targetCatalog: targets, existingDocuments: owned
  });
  const ownedSupplementTrainingDocuments = ownedSupplements.trainingDocuments;
  const ownedSplit = rebalanceData30OriginalWritingSplits(owned, targets);
  const ownedTrain = ownedSplit.filter(row => row.split === "train").map(row => ({
    text: row.text.normalize("NFC"), language: row.baseLanguage, variant: row.variantTag,
    split: "train", documentId: row.documentId, sourceId: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
    sourceVersion: "1.0.0", sourceLicense: "project-original-no-third-party"
  }));
  const ownedTest = ownedSplit.filter(row => row.split === "test").map(row => ({
    text: row.text.normalize("NFC"), language: row.baseLanguage, variant: row.variantTag,
    split: "test", documentId: row.documentId, sourceId: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS"
  }));
  const heldOutUnicodeIntegrity = filterWellFormedUnicodeDocuments(ownedTest);
  ownedTest.splice(0, ownedTest.length, ...heldOutUnicodeIntegrity.documents);
  const ownedEvaluationCoverage = assertData30NativeEvaluationCoverage(ownedTest, targets);
  const evaluationIdentity = createData30NativeEvaluationIdentity(ownedTest);

  const indicCorp = await prepareOptionalData30IndicCorpFeed({
    hasFallbackSource: hasData30NativeExternalFallbackSource({
      wikisourcePreparedPath,
      tatoebaPreparedPath,
      motTrainingEnabled: process.env.DATA30_ENABLE_MOT_V111_TRAINING === "1"
    }),
    warn: warning => process.stderr.write(warning + "\n"),
    prepare: async () => {
      const external = await prepareIndicCorpV2TrainingCorpus({
        fetchImpl: indicCorpFetchImpl, maxDocumentsPerLanguage: 1024
      });
      invariant(external.report.datasetVersion === DATASET_VERSION &&
        external.report.sourceTreeSha === TREE_SHA && external.report.license === "cc0-1.0",
      "el manifiesto de IndicCorpV2 no coincide con el pin CC0 aprobado.");
      invariant(external.documents.length >= 512, "la adquisición externa produjo menos de 512 documentos.");
      const documents = external.documents.map(row => ({
        text: row.text.normalize("NFC"), language: row.language, variant: row.variant,
        split: "train", documentId: row.documentId, sourceId: SOURCE_ID,
        sourceVersion: DATASET_VERSION, sourceLicense: "cc0-1.0",
        sourceRecordId: row.sourceRecordId, sourceSha256: row.textSha256
      }));
      invariant(new Set(documents.map(row => row.language)).size === 4,
        "IndicCorpV2 debe conservar exactamente sus cuatro idiomas admitidos.");
      return { documents, report: external.report };
    }
  });
  const externalTrain = indicCorp.documents;
  const indicCorpReport = indicCorp.report;
  const indicCorpAcquisitionReceipt = createData30SourceAcquisitionReceipt(indicCorp);
  let tatoebaAdmission = null;
  if (tatoebaPreparedPath) {
    tatoebaAdmission = admitTatoebaCc0TrainingRecords(
      await readFile(tatoebaPreparedPath, "utf8"), { catalog: targets }
    );
  }
  const tatoebaTrain = tatoebaAdmission?.documents ?? [];
  let wikisourceAdmission = null;
  if (wikisourcePreparedPath) {
    invariant(typeof wikisourceManifestPath === "string" && wikisourceManifestPath.length > 0,
      "DATA30_WIKISOURCE_MANIFEST es obligatorio cuando se proporciona el corpus Wikisource.");
    const manifest = JSON.parse(await readFile(wikisourceManifestPath, "utf8"));
    const preparedText = await readFile(wikisourcePreparedPath, "utf8");
    const targetTagsByLanguage = Object.fromEntries(
      [...targets.packages].map(([language, item]) => [language, item.targetVariantTags])
    );
    wikisourceAdmission = admitNativeWikisourceTrainingRecords(preparedText, manifest, {
      targetTagsByLanguage
    });
    invariant(wikisourceAdmission.documents.length > 0,
      "Wikisource no produjo documentos únicos admitidos para entrenamiento.");
    invariant(wikisourceAdmission.documents.every(row => row.split === "train" &&
      row.sourceId === "wikimedia-wikisource" &&
      row.sourceVersion === manifest.datasetVersion &&
      ["cc0-1.0", "cc-by-3.0", "cc-by-4.0", "cc-by-sa-3.0", "cc-by-sa-4.0"].includes(row.sourceLicense)),
    "Wikisource contiene un documento fuera de train-only o sin licencia aprobada.");
  }
  const wikisourceTrain = wikisourceAdmission?.documents ?? [];
  const tatoebaAcquisitionReceipt = createData30SourceAcquisitionReceipt({
    documents: tatoebaTrain,
    report: tatoebaAdmission?.metadata ?? null,
    warning: tatoebaAdmission ? null : (process.env.DATA30_TATOEBA_ACQUISITION_WARNING ??
      "No prepared Tatoeba CC0 feed was discovered for the current UTC retrieval date.")
  });
  const wikisourceAcquisitionReceipt = createData30SourceAcquisitionReceipt({
    documents: wikisourceTrain,
    report: wikisourceAdmission?.metadata ?? null,
    warning: wikisourceAdmission ? null : (process.env.DATA30_WIKISOURCE_ACQUISITION_WARNING ??
      "No prepared Wikisource feed was admitted for this native training run.")
  });
  // The owned corpus must independently cover the complete catalog; external feeds
  // may enrich it but must never conceal a missing project-authored locale.
  const ownedTrainingInputCoverage = assertData30NativeTrainingInputCoverage(ownedTrain, targets);
  const ownedCombinedTrainingDocuments = [...ownedTrain, ...ownedSupplementTrainingDocuments];
  const ownedProjectTrainingInputCoverage = assertData30NativeTrainingInputCoverage(
    ownedCombinedTrainingDocuments, targets
  );
  let motTrain = [];
  let motTrainingReport = null;
  let motAcquisitionWarning = "MOT v1.11 training was not requested for this run.";
  if (process.env.DATA30_ENABLE_MOT_V111_TRAINING === "1") {
    const previousMotPrivateRoot = process.env.DATA30_MOT_PRIVATE_ROOT;
    const motPrivateBase = resolve(previousMotPrivateRoot || join(homedir(), ".data30-mot-private"));
    const motRunPrivateRoot = join(motPrivateBase, "run-" + process.pid);
    invariant(!within(ROOT, motRunPrivateRoot), "MOT private staging must be outside the repository.");
    process.env.DATA30_MOT_PRIVATE_ROOT = motRunPrivateRoot;
    try {
      invariant(typeof prepareMot === "function", "prepareMot must be a function.");
      const configuredMaximum = Number(process.env.DATA30_MOT_MAX_DOCUMENTS_PER_LANGUAGE ?? 512);
      invariant(Number.isSafeInteger(configuredMaximum) && configuredMaximum >= 32 &&
        configuredMaximum <= 2048, "DATA30_MOT_MAX_DOCUMENTS_PER_LANGUAGE must be 32..2048.");
      const prepared = await prepareMot({ maxDocumentsPerLanguage: configuredMaximum });
      invariant(prepared && typeof prepared.preparedTrainingPath === "string" &&
        prepared.preparedTrainingPath.length > 0 && prepared.report,
      "MOT v1.11 preparation did not return a private train-only feed and receipt.");
      invariant(prepared.report.datasetId === "multilingual-open-text-mot" &&
        prepared.report.datasetVersion === "v1.11" && prepared.report.license === "CC-BY-4.0" &&
        prepared.report.trainingPerformed === false &&
        prepared.report.articleLanguageAndHttpsGatesPassed === true &&
        prepared.report.trainingEligibility === "admitted-train-only-after-current-run-gates" &&
        prepared.report.trainingDocumentsPrepared >= 32 * MOT_BASE_LANGUAGES.length &&
        MOT_BASE_LANGUAGES.every(language => prepared.report.trainingDocumentsPreparedByLanguage?.[language] >= 32),
      "MOT v1.11 acquisition receipt lacks the exact release, license, nine-language train-only and article-validation gates.");
      const motAssetPins = buildMotAssetSha256Index(prepared.report);
      const preparedText = await readFile(prepared.preparedTrainingPath, "utf8");
      const admitted = admitData30MotTrainingRecords(preparedText, {
        ownedTrainingDocuments: ownedCombinedTrainingDocuments,
        otherExternalTrainingDocuments: [...externalTrain, ...tatoebaTrain, ...wikisourceTrain],
        heldOutDocuments: ownedTest, minimumPerLanguage: 32,
        expectedAttribution: prepared.report.attribution
      });
      motTrain = [...admitted.documents];
      motTrainingReport = {
        datasetId: "multilingual-open-text-mot", datasetVersion: "v1.11",
        license: "CC-BY-4.0", attribution: prepared.report.attribution,
        rightsEvidence: prepared.report.rightsEvidence,
        datasetUrl: prepared.report.datasetUrl ?? "https://github.com/bltlab/mot",
        preparedDocuments: prepared.report.trainingDocumentsPrepared,
        admittedDocuments: admitted.admittedDocuments,
        preparedDocumentsByLanguage: admitted.preparedDocumentsByLanguage,
        admittedByLanguage: admitted.admittedByLanguage,
        duplicateTextsRejected: admitted.duplicateTextsRejected,
        duplicateTextsWithinSource: admitted.duplicateTextsWithinSource,
        duplicateTextsAgainstExistingTrain: admitted.duplicateTextsAgainstExistingTrain,
        duplicateTextsWithinSourceByLanguage: admitted.duplicateTextsWithinSourceByLanguage,
        duplicateTextsAgainstExistingTrainByLanguage: admitted.duplicateTextsAgainstExistingTrainByLanguage,
        heldOutOverlapRejected: admitted.heldOutOverlapRejected,
        heldOutOverlapsByLanguage: admitted.heldOutOverlapsByLanguage,
        quarantinedByAsset: prepared.report.assets.map(asset => ({
          asset: asset.asset, preparedValidArticles: asset.validArticleDocuments,
          malformedOrInvalidArticles: asset.invalidArticleDocuments, invalidJsonDocuments: asset.invalidJsonDocuments,
          nonArticleDocuments: asset.nonArticleJsonDocuments, invalidLanguageDocuments: asset.siteLanguageMismatches,
          invalidSourceUrls: asset.missingSourceUrls + asset.invalidSourceUrls,
          archiveSha256: asset.archiveSha256
        })),
        archiveIntegrity: MOT_V111_ASSETS.every(asset => motAssetPins[asset.asset] === asset.sha256),
        trainOnly: true, regionalVariantInference: false, rawTextPublished: false
      };
      invariant(motTrainingReport.archiveIntegrity === true,
        "MOT prepared report failed the nine immutable archive SHA-256 pins.");
      motAcquisitionWarning = null;
    } catch (error) {
      if (!isRetryableData30MotAcquisitionFailure(error)) throw error;
      motTrain = [];
      motTrainingReport = null;
      const diagnostic = error?.name === "TimeoutError" || /timeout|timed?\s*out/iu.test(String(error?.message ?? ""))
        ? "download-timeout" : "retryable-network-or-server-unavailable";
      motAcquisitionWarning = "MOT v1.11 omitted after retryable transport failure (" + diagnostic + ").";
      process.stderr.write("DATA-30 source warning: " + motAcquisitionWarning + "\n");
    } finally {
      if (previousMotPrivateRoot === undefined) delete process.env.DATA30_MOT_PRIVATE_ROOT;
      else process.env.DATA30_MOT_PRIVATE_ROOT = previousMotPrivateRoot;
      await rm(motRunPrivateRoot, { recursive: true, force: true });
    }
  }
  const motAcquisitionReceipt = createData30SourceAcquisitionReceipt({
    documents: motTrain,
    report: motTrainingReport ? {
      preparedDocuments: motTrainingReport.preparedDocuments,
      admittedDocuments: motTrainingReport.admittedDocuments
    } : null,
    warning: motTrainingReport ? null : motAcquisitionWarning
  });
  const train = [...ownedCombinedTrainingDocuments, ...externalTrain, ...tatoebaTrain, ...wikisourceTrain, ...motTrain];
  invariant(externalTrain.length + tatoebaTrain.length + wikisourceTrain.length + motTrain.length > 0,
    "ninguna fuente externa autorizada produjo documentos para el optimizador.");
  invariant(new Set(train.map(row => row.documentId)).size === train.length,
    "hay identificadores de documento duplicados entre fuentes.");
  const neuralUnicodeIntegrity = filterWellFormedUnicodeDocuments(train);
  train.splice(0, train.length, ...neuralUnicodeIntegrity.documents);
  const trainingInputCoverage = assertData30NativeTrainingInputCoverage(train, targets);
  const nativeTrainingConfig = resolveData30NativeTrainingConfig(process.env, trainingOptions);
  const maxTokenizerDocumentsPerLanguage =
    nativeTrainingConfig.dataSelection.tokenizerDocumentsPerLanguage;
  const tokenizerTrainingDocuments = selectBalancedTokenizerDocuments(train, {
    maxPerLanguage: maxTokenizerDocumentsPerLanguage
  });
  const tokenizerTrainingCoverage = assertData30NativeTrainingInputCoverage(tokenizerTrainingDocuments, targets);
  const subwordTrainingDocumentCapPerLanguage =
    nativeTrainingConfig.dataSelection.subwordTrainingDocumentCapPerLanguage;
  const optimizerTrainingDocuments = subwordTrainingDocumentCapPerLanguage > 0
    ? selectBalancedTokenizerDocuments(train, { maxPerLanguage: subwordTrainingDocumentCapPerLanguage })
    : train;
  const optimizerTrainingCoverage = assertData30NativeTrainingInputCoverage(
    optimizerTrainingDocuments, targets
  );
  const tokenizerTrainingDocumentsByLanguage = Object.fromEntries(
    [...tokenizerTrainingDocuments.reduce((counts, row) => {
      counts.set(row.language, (counts.get(row.language) ?? 0) + 1);
      return counts;
    }, new Map())].sort((left, right) => left[0].localeCompare(right[0]))
  );
  const tokenizerTrainingDocumentsByVariant = Object.fromEntries(
    [...tokenizerTrainingDocuments.reduce((counts, row) => {
      counts.set(row.variant, (counts.get(row.variant) ?? 0) + 1);
      return counts;
    }, new Map())].sort((left, right) => left[0].localeCompare(right[0]))
  );
  const tokenizerTrainingDocumentsBySourceFamily = Object.fromEntries(
    [...tokenizerTrainingDocuments.reduce((counts, row) => {
      const family = getNeuralCharacterSourceFamily(row.sourceId ?? "unspecified");
      counts.set(family, (counts.get(family) ?? 0) + 1);
      return counts;
    }, new Map())].sort((left, right) => left[0].localeCompare(right[0]))
  );
  const tokenizerTrainingDocumentsByLocaleAndSourceFamily = Object.fromEntries(
    [...tokenizerTrainingDocuments.reduce((counts, row) => {
      const family = getNeuralCharacterSourceFamily(row.sourceId ?? "unspecified");
      const key = row.language + "/" + row.variant + "|" + family;
      counts.set(key, (counts.get(key) ?? 0) + 1);
      return counts;
    }, new Map())].sort((left, right) => left[0].localeCompare(right[0]))
  );

  const tokenizer = trainMultilingualSubwordTokenizer(
    tokenizerTrainingDocuments, nativeTrainingConfig.tokenizer
  );
  // Encode each immutable partition once. MLP, Transformer and every grouped
  // held-out report share these validated token IDs instead of re-tokenizing
  // the same documents for each optimizer/evaluation pass.
  const encodedTrain = encodeNeuralSubwordDocuments(tokenizer, optimizerTrainingDocuments);
  const encodedOwnedTest = encodeNeuralSubwordDocuments(tokenizer, ownedTest);
  invariant(tokenizer.training.observedLanguages.length === 30 &&
    tokenizer.training.observedVariants.length === targets.targets.length,
  "el tokenizador no observó los 30 idiomas base y los 97 tags exactos.");
  const common = {
    ...nativeTrainingConfig.model,
    ...(trainingOptions.model ?? {}),
    balanceSourceFamilies: nativeTrainingConfig.optimizer.balanceSourceFamilies
  };
  const output = await privateOutput(outputDirectory);
  const store = createNeuralTrainingCheckpointStore(output);
  const checkpointSourceSuffix = motTrain.length > 0 ? "-mot-v111" : "";
  const mlpEpochCheckpointId = "data30-native-multisource-subword-mlp-epochs-owned-supplements-v1" + checkpointSourceSuffix;
  const transformerEpochCheckpointId = "data30-native-multisource-subword-transformer-epochs-owned-supplements-v1" + checkpointSourceSuffix;
  const mlp = trainNeuralSubwordLanguageModel(tokenizer, optimizerTrainingDocuments, {
    ...common, learningRate: nativeTrainingConfig.mlpLearningRate, seed: nativeTrainingConfig.optimizer.mlpSeed,
    encodedDocuments: encodedTrain,
    checkpointId: mlpEpochCheckpointId,
    resumeCheckpoint: store.load(mlpEpochCheckpointId),
    onEpochCheckpoint: checkpoint => {
      store.save(mlpEpochCheckpointId, checkpoint);
      onEpochCheckpoint?.({ modelType: "mlp", nextEpoch: checkpoint.nextEpoch,
        trainingFingerprint: checkpoint.trainingFingerprint });
    }
  });
  const transformer = trainNeuralSubwordTransformer(tokenizer, optimizerTrainingDocuments, {
    ...common, learningRate: nativeTrainingConfig.transformerLearningRate, seed: nativeTrainingConfig.optimizer.transformerSeed,
    encodedDocuments: encodedTrain,
    checkpointId: transformerEpochCheckpointId,
    resumeCheckpoint: store.load(transformerEpochCheckpointId),
    onEpochCheckpoint: checkpoint => {
      store.save(transformerEpochCheckpointId, checkpoint);
      onEpochCheckpoint?.({ modelType: "transformer", nextEpoch: checkpoint.nextEpoch,
        trainingFingerprint: checkpoint.trainingFingerprint });
    }
  });
  for (const [name, model] of [["MLP", mlp], ["Transformer", transformer]]) {
    invariant(model.training.samples >= 100, name + " no alcanzó 100 muestras reales de optimizador.");
    invariant((model.training.samplesBySourceFamily?.["licensed-external"] ?? 0) > 0,
      name + " no registró consumo de la familia externa licenciada.");
    for (const [sourceId, sourceRows] of [
      [SOURCE_ID, externalTrain], ["tatoeba-cc0", tatoebaTrain],
      ["wikimedia-wikisource", wikisourceTrain], ["multilingual-open-text-mot", motTrain]
    ]) {
      if (sourceRows.length > 0) invariant(
        (model.training.samplesBySource?.[sourceId] ?? 0) > 0,
        name + " no consumió muestras de " + sourceId + "."
      );
    }
    if (motTrain.length > 0) {
      const consumedLanguages = Object.entries(model.training.samplesByLanguageAndSource ?? {})
        .filter(([key, count]) => key.endsWith("|multilingual-open-text-mot") && count > 0)
        .map(([key]) => key.slice(0, key.lastIndexOf("|")));
      invariant(MOT_BASE_LANGUAGES.every(language => consumedLanguages.includes(language)),
        name + " no consumió MOT en los nueve idiomas base admitidos.");
    }
  }

  const mlpReceiptIntegrity = assertData30NativeOptimizerReceiptIntegrity(mlp, optimizerTrainingDocuments, "MLP");
  const transformerReceiptIntegrity = assertData30NativeOptimizerReceiptIntegrity(transformer, optimizerTrainingDocuments, "Transformer", { requireSourceFamilyReceipt: true });
  const mlpCoverage = assertData30NativeOptimizerCoverage(mlp, targets, "MLP");
  const transformerCoverage = assertData30NativeOptimizerCoverage(transformer, targets, "Transformer");

  const mlpHeldOut = evaluateNeuralSubwordLanguageModel(tokenizer, mlp, ownedTest, {
    encodedDocuments: encodedOwnedTest,
    maxSamples: 6000, perDocumentLimit: 8, perLocaleSampleLimit: 64, perLanguageSampleLimit: 300
  });
  const transformerHeldOut = evaluateNeuralSubwordTransformer(tokenizer, transformer, ownedTest, {
    encodedDocuments: encodedOwnedTest,
    maxSamples: 6000, perDocumentLimit: 8, perLocaleSampleLimit: 64, perLanguageSampleLimit: 300
  });
  const mlpByLanguage = evaluateNeuralSubwordLanguageModelGroups(tokenizer, mlp, ownedTest,
    row => row.language, { maxSamplesPerGroup: 128, perDocumentLimit: 8,
      encodedDocuments: encodedOwnedTest });
  const mlpByVariant = evaluateNeuralSubwordLanguageModelGroups(tokenizer, mlp, ownedTest,
    row => row.variant, { maxSamplesPerGroup: 64, perDocumentLimit: 8,
      encodedDocuments: encodedOwnedTest });
  const transformerByLanguage = evaluateNeuralSubwordTransformerGroups(tokenizer, transformer, ownedTest,
    row => row.language, { maxSamplesPerGroup: 128, perDocumentLimit: 8,
      encodedDocuments: encodedOwnedTest });
  const transformerByVariant = evaluateNeuralSubwordTransformerGroups(tokenizer, transformer, ownedTest,
    row => row.variant, { maxSamplesPerGroup: 64, perDocumentLimit: 8,
      encodedDocuments: encodedOwnedTest });
  for (const [name, byLanguage, byVariant] of [
    ["MLP", mlpByLanguage, mlpByVariant],
    ["Transformer", transformerByLanguage, transformerByVariant]
  ]) {
    invariant(Object.keys(byLanguage).length === 30 && Object.keys(byVariant).length === 97,
      "la evaluación held-out de " + name + " no cubre los 30 idiomas y 97 variantes.");
  }

  const heldOutComparison = {
    byLanguage: compareData30NativeHeldOutGroups(mlpByLanguage, transformerByLanguage, 30, "idioma"),
    byVariant: compareData30NativeHeldOutGroups(mlpByVariant, transformerByVariant, 97, "variante")
  };

  const tokenizerText = JSON.stringify(tokenizer);
  const finalCheckpointSourceSuffix = motTrain.length > 0 ? "-mot-v111" : "";
  await writeFile(join(output, "data30-native-multisource-tokenizer" + finalCheckpointSourceSuffix + ".json"), tokenizerText + "\n", { mode: 0o600 });
  store.save("data30-native-multisource-subword-mlp" + finalCheckpointSourceSuffix,
    JSON.parse(serializeNeuralSubwordLanguageModel(mlp)));
  store.save("data30-native-multisource-subword-transformer" + finalCheckpointSourceSuffix,
    JSON.parse(serializeNeuralSubwordTransformer(transformer)));
  const ownedSupplementSourceIds = new Set(ownedSupplements.inventory.map(item => item.datasetId));
  const summarizeOwnedSupplementOptimizerConsumption = model => {
    const samplesBySource = Object.fromEntries(Object.entries(model.training.samplesBySource)
      .filter(([sourceId]) => ownedSupplementSourceIds.has(sourceId))
      .sort(([left], [right]) => left.localeCompare(right)));
    return {
      declaredSupplementSources: ownedSupplementSourceIds.size,
      sourcesConsumed: Object.keys(samplesBySource).length,
      optimizerSamples: Object.values(samplesBySource).reduce((sum, count) => sum + count, 0),
      samplesBySource
    };
  };
  const ownedSupplementOptimizerConsumption = {
    mlp: summarizeOwnedSupplementOptimizerConsumption(mlp),
    transformer: summarizeOwnedSupplementOptimizerConsumption(transformer)
  };
  const optimizerDocumentsBySource = new Map();
  for (const document of optimizerTrainingDocuments) {
    optimizerDocumentsBySource.set(
      document.sourceId,
      (optimizerDocumentsBySource.get(document.sourceId) ?? 0) + 1
    );
  }
  const optimizerDocumentsForSource = sourceId => optimizerDocumentsBySource.get(sourceId) ?? 0;
  const externalSources = [
    ...(indicCorpReport ? [{
      sourceId: SOURCE_ID, documents: optimizerDocumentsForSource(SOURCE_ID), license: "CC0-1.0",
      release: DATASET_VERSION
    }] : []),
    ...(tatoebaAdmission ? [{
      sourceId: tatoebaAdmission.metadata.datasetId,
      documents: optimizerDocumentsForSource(tatoebaAdmission.metadata.datasetId),
      license: "CC0-1.0", release: tatoebaAdmission.metadata.datasetVersion
    }] : []),
    ...(wikisourceAdmission ? [{
      sourceId: wikisourceAdmission.metadata.datasetId,
      documents: optimizerDocumentsForSource(wikisourceAdmission.metadata.datasetId),
      license: wikisourceAdmission.metadata.licensePolicy,
      release: wikisourceAdmission.metadata.datasetVersion
    }] : []),
    ...(motTrainingReport ? [{
      sourceId: "multilingual-open-text-mot", documents: optimizerDocumentsForSource("multilingual-open-text-mot"),
      license: "CC-BY-4.0", release: "v1.11"
    }] : [])
  ];
  const externalTrainingDocuments = externalSources.reduce((sum, source) => sum + source.documents, 0);
  invariant(externalSources.length > 0 && externalTrainingDocuments > 0,
    "el recibo de fuentes externas no puede estar vacío.");
  const data30NativeSubwordPairedRun = createData30NativeSubwordPairedReport({
    heldOutDocuments: ownedTest,
    trainingDocuments: optimizerTrainingDocuments,
    tokenizerVersion: sha256(tokenizerText),
    mlp,
    transformer,
    mlpEvaluation: mlpHeldOut,
    mlpByLanguage,
    mlpByVariant,
    transformerEvaluation: transformerHeldOut,
    transformerByLanguage,
    transformerByVariant,
    trainingProfile: nativeTrainingConfig
  });
  invariant(data30NativeSubwordPairedRun.evaluationIdentity.testSplitFingerprint ===
    evaluationIdentity.testSplitFingerprint &&
    data30NativeSubwordPairedRun.evaluationIdentity.testDocuments === evaluationIdentity.testDocuments,
  "el sobre pareado nativo no conserva la identidad exacta del held-out del informe principal.");
  const report = {
    schemaVersion: "1.0.0",
    runId: "DATA30-NATIVE-MULTISOURCE-SUBWORD-" + new Date().toISOString(),
    status: "experimental-trained-owned-original-corpus-plus-approved-external-train-only",
    nativeRunStatus: "experimental-native-area2-multisource-trained-and-held-out-evaluated",
    evaluationIdentity,
    data30NativeSubwordPairedRun,
    trainingPolicy: {
      externalSourcesUsed: externalSources.map(source => source.sourceId),
      externalTrainingDocuments
    },
    externalTrainingData: {
      enabled: true, documents: externalTrainingDocuments, split: "train-only",
      evaluationUse: false, regionalVariantInference: false, sources: externalSources
    },
    sourceAcquisition: {
      indicCorpV2: indicCorpAcquisitionReceipt,
      tatoebaCc0: tatoebaAcquisitionReceipt,
      wikimediaWikisource: wikisourceAcquisitionReceipt,
      motV111: motAcquisitionReceipt
    },
    models: {
      subwordTransformer: {
        architecture: transformer.architecture,
        test: transformerHeldOut,
        testByLanguage: transformerByLanguage,
        testByVariant: transformerByVariant
      }
    },
    architectureScope: "DATA-30 native BPE MLP and Transformer; no Area 3 imports or bridge",
    source: indicCorpReport ? {
      datasetId: SOURCE_ID, datasetVersion: DATASET_VERSION, sourceTreeSha: TREE_SHA,
      license: "cc0-1.0", integrityVerification: indicCorpReport.integrityVerification,
      preparedDocuments: externalTrain.length,
      preparedDocumentsByLanguage: indicCorpReport.trainingDocumentsPreparedByLanguage,
      trainOnly: true, rawTextPublished: false, documentIdsPublished: false
    } : null,
    additionalSources: [
      ...(tatoebaAdmission ? [{
        ...tatoebaAdmission.metadata,
        rightsReviewAssurance: "fresh official CC0 export; validated against Area 2 source policy",
        preparationCountsAsTraining: false
      }] : []),
      ...(motTrainingReport ? [{
        datasetId: "multilingual-open-text-mot", datasetVersion: "v1.11",
        license: "CC-BY-4.0", attribution: motTrainingReport.attribution,
        rightsEvidence: motTrainingReport.rightsEvidence, datasetUrl: motTrainingReport.datasetUrl,
        preparedDocuments: motTrainingReport.preparedDocuments,
        preparedDocumentsByLanguage: motTrainingReport.preparedDocumentsByLanguage,
        admittedDocuments: motTrainingReport.admittedDocuments,
        byLanguage: motTrainingReport.admittedByLanguage,
        duplicateTextRejected: motTrainingReport.duplicateTextsRejected,
        duplicateTextsWithinSource: motTrainingReport.duplicateTextsWithinSource,
        duplicateTextsAgainstExistingTrain: motTrainingReport.duplicateTextsAgainstExistingTrain,
        duplicateTextsWithinSourceByLanguage: motTrainingReport.duplicateTextsWithinSourceByLanguage,
        duplicateTextsAgainstExistingTrainByLanguage: motTrainingReport.duplicateTextsAgainstExistingTrainByLanguage,
        heldOutOverlapRejected: motTrainingReport.heldOutOverlapRejected,
        heldOutOverlapsByLanguage: motTrainingReport.heldOutOverlapsByLanguage,
        quarantinedByAsset: motTrainingReport.quarantinedByAsset,
        split: "train-only", regionalVariantInference: false, rawTextPublished: false
      }] : []),
      ...(wikisourceAdmission ? [{
      datasetId: wikisourceAdmission.metadata.datasetId,
      datasetVersion: wikisourceAdmission.metadata.datasetVersion,
      licensePolicy: wikisourceAdmission.metadata.licensePolicy,
      rightsReviewAssurance: wikisourceAdmission.metadata.rightsReviewAssurance,
      preparedDocuments: wikisourceAdmission.metadata.preparedDocuments,
      admittedDocuments: wikisourceAdmission.metadata.admittedDocuments,
      byLanguage: wikisourceAdmission.metadata.byLanguage,
      byVariant: wikisourceAdmission.metadata.byVariant,
      textQualityStatusByAdmittedDocument: wikisourceAdmission.metadata.textQualityStatusByAdmittedDocument,
      allowedTextQualityStatuses: wikisourceAdmission.metadata.allowedTextQualityStatuses,
      excludedByTextQualityStatus: wikisourceAdmission.metadata.excludedByTextQualityStatus,
      excludedTextQualityStatuses: wikisourceAdmission.metadata.excludedTextQualityStatuses,
      duplicateTextRejected: wikisourceAdmission.metadata.duplicateTextRejected,
      split: "train-only",
      rawTextPublished: false
      }] : [])
    ],
    ownedCorpus: { trainDocuments: ownedTrain.length, heldOutDocuments: ownedTest.length,
      trainingInputCoverage: ownedTrainingInputCoverage,
      supplementalOriginalWriting: {
        sourceCount: ownedSupplements.sourceCount,
        preparedDocuments: ownedSupplements.preparedDocuments,
        trainingDocuments: ownedSupplements.trainingDocumentCount,
        excludedCalibrationDocuments: ownedSupplements.excludedCalibrationDocuments,
        excludedHeldOutDocuments: ownedSupplements.excludedHeldOutDocuments,
        duplicateTextRecordsExcluded: ownedSupplements.duplicateTextRecordsExcluded,
        optimizerConsumption: ownedSupplementOptimizerConsumption,
        inventory: ownedSupplements.inventory
      },
      combinedProjectOwnedTrainDocuments: ownedCombinedTrainingDocuments.length,
      combinedProjectOwnedTrainingCoverage: ownedProjectTrainingInputCoverage,
      heldOutEvaluationCoverage: ownedEvaluationCoverage,
      humanAuthored: false, goldEvaluation: false },
    neuralUnicodeIntegrity: {
      examinedDocuments: neuralUnicodeIntegrity.examinedDocuments,
      acceptedDocuments: neuralUnicodeIntegrity.acceptedDocuments,
      excludedDocuments: neuralUnicodeIntegrity.excludedDocuments,
      excludedByLanguage: neuralUnicodeIntegrity.excludedByLanguage,
      excludedByVariant: neuralUnicodeIntegrity.excludedByVariant,
      excludedBySource: neuralUnicodeIntegrity.excludedBySource,
      policy: "quarantine-ill-formed-utf16-before-native-tokenizer-and-mlp-transformer; preserve-original-source-records"
    },
    evaluationUnicodeIntegrity: {
      heldOut: {
        examinedDocuments: heldOutUnicodeIntegrity.examinedDocuments,
        acceptedDocuments: heldOutUnicodeIntegrity.acceptedDocuments,
        excludedDocuments: heldOutUnicodeIntegrity.excludedDocuments,
        excludedByLanguage: heldOutUnicodeIntegrity.excludedByLanguage,
        excludedByVariant: heldOutUnicodeIntegrity.excludedByVariant
      },
      policy: "quarantine-ill-formed-utf16-before-native-heldout-evaluation; preserve-original-source-records"
    },
    combinedTrainingInputDocuments: train.length,
    optimizerTrainingInputDocuments: optimizerTrainingDocuments.length,
    optimizerTrainingInputCoverage: optimizerTrainingCoverage,
    ownedTrainingInputCoverage,
    ownedProjectTrainingInputCoverage,
    trainingInputCoverage,
    tokenizerTraining: {
      documents: tokenizerTrainingDocuments.length,
      maxDocumentsPerLanguage: maxTokenizerDocumentsPerLanguage,
      subwordTrainingDocumentCapPerLanguage,
      optimizerTrainingDocuments: optimizerTrainingDocuments.length,
      optimizerTrainingCoverage,
      documentsByLanguage: tokenizerTrainingDocumentsByLanguage,
      documentsByVariant: tokenizerTrainingDocumentsByVariant,
      documentsBySourceFamily: tokenizerTrainingDocumentsBySourceFamily,
      documentsByLocaleAndSourceFamily: tokenizerTrainingDocumentsByLocaleAndSourceFamily,
      coverage: tokenizerTrainingCoverage,
      sampleSelection: "balanced-round-robin-by-base-language-exact-variant-and-source-family"
    },
    optimizerConsumption: {
      mlp: { samples: mlp.training.samples, samplesBySource: mlp.training.samplesBySource,
        samplesBySourceFamily: mlp.training.samplesBySourceFamily,
        samplesByLanguage: mlp.training.samplesByLanguage,
        samplesByLocale: mlp.training.samplesByLocale,
        availableSamplesByLanguage: mlp.training.availableSamplesByLanguage,
        selectedSamplesByLanguage: mlp.training.selectedSamplesByLanguage,
        perLanguageSampleQuotas: mlp.training.perLanguageSampleQuotas,
        unusedSampleBudget: mlp.training.unusedSampleBudget,
        coverage: mlpCoverage, receiptIntegrity: mlpReceiptIntegrity,
        samplesByLocaleAndSource: mlp.training.samplesByLocaleAndSource,
        samplesByLanguageAndSource: mlp.training.samplesByLanguageAndSource },
      transformer: { samples: transformer.training.samples, samplesBySource: transformer.training.samplesBySource,
        samplesBySourceFamily: transformer.training.samplesBySourceFamily,
        samplesByLanguage: transformer.training.samplesByLanguage,
        samplesByLocale: transformer.training.samplesByLocale,
        availableSamplesByLanguage: transformer.training.availableSamplesByLanguage,
        selectedSamplesByLanguage: transformer.training.selectedSamplesByLanguage,
        perLanguageSampleQuotas: transformer.training.perLanguageSampleQuotas,
        unusedSampleBudget: transformer.training.unusedSampleBudget,
        coverage: transformerCoverage, receiptIntegrity: transformerReceiptIntegrity,
        samplesByLocaleAndSource: transformer.training.samplesByLocaleAndSource,
        samplesByLanguageAndSource: transformer.training.samplesByLanguageAndSource }
    },
    heldOutEvaluation: { source: "project-owned-test-split-only", externalExamplesUsed: 0,
      mlp: mlpHeldOut, transformer: transformerHeldOut,
      mlpByLanguage, mlpByVariant,
      transformerByLanguage, transformerByVariant,
      candidateComparison: heldOutComparison },
    optimizerTraining: {
      mlp: { resumedFromEpoch: mlp.training.resumedFromEpoch,
        completedEpochs: mlp.training.completedEpochs,
        checkpointingEnabled: mlp.training.checkpointingEnabled,
        checkpointFingerprint: mlp.training.checkpointFingerprint },
      transformer: { resumedFromEpoch: transformer.training.resumedFromEpoch,
        completedEpochs: transformer.training.completedEpochs,
        checkpointingEnabled: transformer.training.checkpointingEnabled,
        checkpointFingerprint: transformer.training.checkpointFingerprint }
    },
    training: {
      ...common,
      mlpLearningRate: nativeTrainingConfig.mlpLearningRate,
      transformerLearningRate: nativeTrainingConfig.transformerLearningRate,
      experimentId: nativeTrainingConfig.experimentId,
      tokenizer: nativeTrainingConfig.tokenizer,
      optimizer: nativeTrainingConfig.optimizer,
      profileFingerprint: nativeTrainingConfig.profileFingerprint,
      sourceFamilyBalancing: nativeTrainingConfig.optimizer.balanceSourceFamilies,
      strategy: transformer.training.samplingStrategy
    },
    humanGold: false, comprehensionProven: false, productionEligible: false
  };
  await writeFile(join(output, "report.json"), JSON.stringify(report, null, 2) + "\n", { mode: 0o600 });
  return { outputDirectory: output, report };
}

async function main() {
  const result = await runData30NativeWikisourceTraining();
  process.stdout.write(JSON.stringify({ outputDirectory: result.outputDirectory,
    status: result.report.status, source: result.report.source, additionalSources: result.report.additionalSources,
    optimizerConsumption: result.report.optimizerConsumption,
    heldOutEvaluation: { mlp: result.report.heldOutEvaluation.mlp,
      transformer: result.report.heldOutEvaluation.transformer,
      mlpEvaluatedLanguages: Object.keys(result.report.heldOutEvaluation.mlpByLanguage).length,
      mlpEvaluatedVariants: Object.keys(result.report.heldOutEvaluation.mlpByVariant).length,
      transformerEvaluatedLanguages: Object.keys(result.report.heldOutEvaluation.transformerByLanguage).length,
      transformerEvaluatedVariants: Object.keys(result.report.heldOutEvaluation.transformerByVariant).length },
    humanGold: false, comprehensionProven: false, productionEligible: false }, null, 2) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { process.stderr.write(String(error?.stack ?? error) + "\n"); process.exitCode = 1; });
}
