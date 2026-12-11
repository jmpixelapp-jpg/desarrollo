#!/usr/bin/env node
/**
 * DATA-30 / Área 2 — train the project-owned autoregressive character LM on
 * the public MASSIVE 1.1 utterances. The model is an auxiliary text model:
 * it does not replace the DATA-77 30-language/97-variant checkpoint.
 *
 * Inputs and model artifacts remain in the private runner. Only aggregate
 * measurements and learned weights are returned to the caller; raw utterances,
 * source IDs and text hashes are never written to the report/model artifact.
 */
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createInterface } from "node:readline";
import { LOCALE_TO_TARGET, MASSIVE_ATTRIBUTION, MASSIVE_LICENSE, MASSIVE_VERSION } from "./acquire-massive-1.1-auxiliary.mjs";
import {
  trainNeuralCharacterLanguageModel,
  evaluateNeuralCharacterLanguageModel,
  generateNeuralCharacterText,
  serializeNeuralCharacterLanguageModel
} from "./neural-character-language-model.mjs";

const DEFAULT_INPUT = new URL("../.private-training-corpus/massive-1.1/prepared-intent-slot-training.jsonl", import.meta.url);
const DEFAULT_ACQUISITION_REPORT = new URL("../.private-training-corpus/massive-1.1/massive-1.1-acquisition-report.json", import.meta.url);
const SPLIT_PRIORITY = Object.freeze({ train: 0, validation: 1, test: 2 });
const DEFAULT_CAPS = Object.freeze({ train: 256, validation: 96, test: 96 });
const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");

async function sha256File(path) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest("hex");
}

function invariant(condition, message) {
  if (!condition) throw new Error("MASSIVE autoregressive LM: " + message);
}

function splitBucketRandom(seed, key) {
  let state = Number.parseInt(sha256(String(seed) + "|" + key).slice(0, 8), 16) >>> 0;
  if (state === 0) state = 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

function normalizeTextKey(text) {
  return text.normalize("NFC").toLowerCase();
}

function validateReceipt(receipt) {
  invariant(receipt && receipt.datasetId === "amazon-massive" &&
    receipt.datasetVersion === MASSIVE_VERSION &&
    receipt.status === "real-public-source-acquired-private-training-staging" &&
    receipt.license === MASSIVE_LICENSE &&
    receipt.attribution === MASSIVE_ATTRIBUTION &&
    typeof receipt.sourceArchiveSha256 === "string" &&
    /^[a-f0-9]{64}$/u.test(receipt.sourceArchiveSha256) &&
    Number.isSafeInteger(receipt.preparedTrainingFileBytes) && receipt.preparedTrainingFileBytes > 0 &&
    typeof receipt.preparedTrainingFileSha256 === "string" &&
    /^[a-f0-9]{64}$/u.test(receipt.preparedTrainingFileSha256),
  "el recibo de adquisición no acredita MASSIVE 1.1, CC BY 4.0 y hashes de origen/preparación.");
  invariant(receipt.targetExactLocaleCount === Object.keys(LOCALE_TO_TARGET).length &&
    receipt.targetBaseLanguageCount === new Set(Object.values(LOCALE_TO_TARGET).map(pair => pair[0])).size,
  "el recibo no cubre los 29 locales y los 28 idiomas base del adaptador.");
  invariant(receipt.counts && Number.isSafeInteger(receipt.counts.total) &&
    receipt.counts.byLocale && receipt.counts.bySplit,
  "el recibo carece de conteos de procedencia reconciliables.");
}

function validateRow(row, lineNumber) {
  invariant(row && typeof row === "object" && !Array.isArray(row),
    "registro JSONL inválido en línea " + lineNumber + ".");
  const target = LOCALE_TO_TARGET[row.locale];
  invariant(row.datasetId === "amazon-massive" && row.datasetVersion === MASSIVE_VERSION &&
    row.license === MASSIVE_LICENSE && row.attribution === MASSIVE_ATTRIBUTION &&
    target && row.languageTag === row.locale && row.baseLanguage === target[0] &&
    row.languageTagWasExplicit === true,
  "procedencia, licencia o locale exacto no admitido en línea " + lineNumber + ".");
  invariant(typeof row.sourceRecordId === "string" && row.sourceRecordId.length > 0 &&
    typeof row.sourceUrl === "string" && row.sourceUrl.startsWith("https://") &&
    typeof row.utterance === "string" && row.utterance.trim().length > 0 &&
    Object.hasOwn(SPLIT_PRIORITY, row.split),
  "ID, URL, texto o partición inválidos en línea " + lineNumber + ".");
  return row;
}

async function forEachJsonl(inputPath, callback) {
  const reader = createInterface({
    input: createReadStream(inputPath, { encoding: "utf8" }),
    crlfDelay: Infinity
  });
  let lineNumber = 0;
  for await (const line of reader) {
    lineNumber += 1;
    if (!line.trim()) throw new Error("JSONL MASSIVE contiene una línea vacía en " + lineNumber + ".");
    let row;
    try { row = JSON.parse(line); }
    catch { throw new SyntaxError("JSON inválido en MASSIVE, línea " + lineNumber + "."); }
    await callback(validateRow(row, lineNumber));
  }
  invariant(lineNumber > 0, "el conjunto preparado está vacío.");
  return lineNumber;
}

function addReservoirSample(bucket, record, fingerprint, cap) {
  if (bucket.seen.has(fingerprint)) return;
  bucket.seen.add(fingerprint);
  bucket.available += 1;
  if (bucket.records.length < cap) {
    bucket.records.push(record);
    return;
  }
  const replacement = Math.floor(bucket.random() * bucket.available);
  if (replacement < cap) bucket.records[replacement] = record;
}

function round(value) {
  return Number.isFinite(value) ? Number(value.toFixed(8)) : null;
}

function summarizeMetrics(metricsByLocale) {
  const values = Object.values(metricsByLocale);
  const totalSamples = values.reduce((sum, item) => sum + item.samples, 0);
  const totalBytes = values.reduce((sum, item) => sum + item.targetUtf8Bytes, 0);
  const totalNats = values.reduce((sum, item) => sum + item.crossEntropy * item.samples, 0);
  return {
    localeCount: values.length,
    samples: totalSamples,
    targetUtf8Bytes: totalBytes,
    macroCrossEntropy: round(values.reduce((sum, item) => sum + item.crossEntropy, 0) / Math.max(1, values.length)),
    macroPerplexity: round(values.reduce((sum, item) => sum + item.perplexity, 0) / Math.max(1, values.length)),
    macroNextCharacterAccuracy: round(values.reduce((sum, item) => sum + item.nextCharacterAccuracy, 0) / Math.max(1, values.length)),
    macroBitsPerByte: round(values.reduce((sum, item) => sum + item.bitsPerByte, 0) / Math.max(1, values.length)),
    aggregateBitsPerByte: totalBytes > 0 ? round(totalNats / Math.LN2 / totalBytes) : null
  };
}

function evaluateByLocale(model, documents, options) {
  const grouped = new Map();
  for (const document of documents) {
    const key = document.variant;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(document);
  }
  return Object.fromEntries([...grouped.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([locale, group]) => [
    locale,
    evaluateNeuralCharacterLanguageModel(model, group, options)
  ]));
}

function chooseCandidate(baselineByLocale, candidateByLocale) {
  const deltas = Object.keys(baselineByLocale).sort().map(locale =>
    candidateByLocale[locale].crossEntropy - baselineByLocale[locale].crossEntropy
  );
  const regressed = deltas.filter(delta => delta > 0.02);
  const worstCount = Math.max(1, Math.ceil(deltas.length * 0.1));
  const candidateWorstDecile = Object.values(candidateByLocale)
    .map(item => item.crossEntropy).sort((a, b) => b - a).slice(0, worstCount)
    .reduce((sum, value) => sum + value, 0) / worstCount;
  const baselineWorstDecile = Object.values(baselineByLocale)
    .map(item => item.crossEntropy).sort((a, b) => b - a).slice(0, worstCount)
    .reduce((sum, value) => sum + value, 0) / worstCount;
  const regressionRate = regressed.length / Math.max(1, deltas.length);
  const maxRegression = Math.max(0, ...deltas);
  const baselineMacro = summarizeMetrics(baselineByLocale).macroCrossEntropy;
  const candidateMacro = summarizeMetrics(candidateByLocale).macroCrossEntropy;
  const robustEligible = regressionRate <= 0.2 &&
    maxRegression <= 0.25 && candidateWorstDecile <= baselineWorstDecile + 0.1;
  return {
    objective: "validation-only macro cross-entropy across exact MASSIVE locales with per-locale regression gate",
    baselineMacroCrossEntropy: baselineMacro,
    candidateMacroCrossEntropy: candidateMacro,
    variantCount: deltas.length,
    variantRegressionCount: regressed.length,
    variantRegressionRate: round(regressionRate),
    maxVariantRegression: round(maxRegression),
    worstDecileCrossEntropy: round(candidateWorstDecile),
    baselineWorstDecileCrossEntropy: round(baselineWorstDecile),
    robustEligible,
    selectedCandidateId: robustEligible && candidateMacro < baselineMacro ? "context-8" : "context-2",
    testUsedForSelection: false
  };
}

export async function trainMassiveAutoregressiveLanguageModel({
  inputPath = DEFAULT_INPUT,
  acquisitionReportPath = DEFAULT_ACQUISITION_REPORT,
  modelOptions = {},
  documentCaps = DEFAULT_CAPS,
  sampleLimit = 12,
  seed = 30121126
} = {}) {
  invariant(documentCaps && ["train", "validation", "test"].every(split =>
    Number.isSafeInteger(documentCaps[split]) && documentCaps[split] > 0 && documentCaps[split] <= 5000
  ), "los límites de muestreo por partición deben ser enteros entre 1 y 5000.");
  invariant(Number.isSafeInteger(sampleLimit) && sampleLimit >= 4 && sampleLimit <= 96,
    "sampleLimit debe estar entre 4 y 96.");

  const receipt = JSON.parse(await readFile(acquisitionReportPath, "utf8"));
  validateReceipt(receipt);
  const preparedInfo = await stat(inputPath);
  invariant(preparedInfo.isFile() && preparedInfo.size === receipt.preparedTrainingFileBytes &&
    await sha256File(inputPath) === receipt.preparedTrainingFileSha256,
  "el JSONL preparado no coincide con el tamaño/SHA-256 fijado en el recibo de adquisición.");

  // Pass one: validate every row, reconcile the acquisition receipt and reserve
  // duplicate surfaces for the strictest split (test > validation > train).
  const highestSplitByText = new Map();
  const inputCounts = { total: 0, byLocale: {}, bySplit: { train: 0, validation: 0, test: 0 } };
  let duplicateTextRows = 0;
  let crossSplitConflicts = 0;
  await forEachJsonl(inputPath, row => {
    inputCounts.total += 1;
    inputCounts.byLocale[row.locale] = (inputCounts.byLocale[row.locale] ?? 0) + 1;
    inputCounts.bySplit[row.split] += 1;
    const key = row.locale + ":" + sha256(normalizeTextKey(row.utterance));
    const previous = highestSplitByText.get(key);
    if (previous === undefined) highestSplitByText.set(key, row.split);
    else {
      duplicateTextRows += 1;
      if (SPLIT_PRIORITY[row.split] > SPLIT_PRIORITY[previous]) {
        if (row.split !== previous) crossSplitConflicts += 1;
        highestSplitByText.set(key, row.split);
      } else if (row.split !== previous) {
        crossSplitConflicts += 1;
      }
    }
  });

  invariant(inputCounts.total === receipt.counts.total,
    "el total de filas preparadas no coincide con el recibo de adquisición.");
  for (const locale of Object.keys(LOCALE_TO_TARGET)) {
    invariant(inputCounts.byLocale[locale] === receipt.counts.byLocale[locale] &&
      inputCounts.byLocale[locale] > 0,
    "el conteo de filas no coincide para el locale " + locale + ".");
  }
  for (const split of Object.keys(SPLIT_PRIORITY)) {
    invariant(inputCounts.bySplit[split] === receipt.counts.bySplit[split] &&
      inputCounts.bySplit[split] > 0,
    "el conteo de partición no coincide para " + split + ".");
  }
  invariant(Object.keys(inputCounts.byLocale).length === 29,
    "el conjunto preparado no contiene exactamente los 29 locales admitidos.");

  // Pass two: deterministic bounded reservoir sampling per exact locale/split.
  // Duplicate surfaces that also occur in a more conservative partition never
  // enter the training partition; no text is persisted outside private staging.
  const buckets = new Map();
  let splitPriorityRowsExcluded = 0;
  let duplicateRowsExcludedWithinSplit = 0;
  let shortUtteranceRowsExcluded = 0;
  await forEachJsonl(inputPath, row => {
    const fingerprint = sha256(normalizeTextKey(row.utterance));
    const key = row.locale + ":" + fingerprint;
    if (highestSplitByText.get(key) !== row.split) {
      splitPriorityRowsExcluded += 1;
      return;
    }
    if (Array.from(row.utterance.trim()).length < 4) {
      shortUtteranceRowsExcluded += 1;
      return;
    }
    const bucketKey = row.split + "|" + row.locale;
    let bucket = buckets.get(bucketKey);
    if (!bucket) {
      bucket = {
        records: [], seen: new Set(), available: 0,
        random: splitBucketRandom(seed, bucketKey)
      };
      buckets.set(bucketKey, bucket);
    }
    const before = bucket.seen.size;
    const record = {
      text: row.utterance.normalize("NFC"),
      language: row.baseLanguage,
      variant: row.languageTag,
      split: row.split,
      documentId: row.sourceRecordId,
      sourceId: "amazon-massive",
      sampleLimit
    };
    addReservoirSample(bucket, record, fingerprint, documentCaps[row.split]);
    if (bucket.seen.size === before) duplicateRowsExcludedWithinSplit += 1;
  });

  const selectedBySplit = { train: [], validation: [], test: [] };
  const selectedCountsByLocale = { train: {}, validation: {}, test: {} };
  const availableCountsBySplit = { train: {}, validation: {}, test: {} };
  for (const split of Object.keys(SPLIT_PRIORITY)) {
    for (const locale of Object.keys(LOCALE_TO_TARGET).sort()) {
      const bucket = buckets.get(split + "|" + locale);
      invariant(bucket && bucket.records.length > 0,
        "no hay documentos únicos seleccionables para " + split + "/" + locale + ".");
      selectedBySplit[split].push(...bucket.records);
      selectedCountsByLocale[split][locale] = bucket.records.length;
      availableCountsBySplit[split][locale] = bucket.available;
    }
  }

  const trainDocuments = selectedBySplit.train;
  const validationDocuments = selectedBySplit.validation;
  const testDocuments = selectedBySplit.test;
  const localeCount = Object.keys(LOCALE_TO_TARGET).length;
  const baseLanguageCount = new Set(Object.values(LOCALE_TO_TARGET).map(pair => pair[0])).size;
  const commonOptions = {
    maxVocabulary: modelOptions.maxVocabulary ?? 1024,
    embeddingSize: modelOptions.embeddingSize ?? 8,
    hiddenSize: modelOptions.hiddenSize ?? 16,
    epochs: modelOptions.epochs ?? 2,
    learningRate: modelOptions.learningRate ?? 0.025,
    maxSamples: modelOptions.maxSamples ?? localeCount * 150,
    perDocumentLimit: modelOptions.perDocumentLimit ?? sampleLimit,
    perLocaleSampleLimit: modelOptions.perLocaleSampleLimit ?? 150,
    seed: modelOptions.seed ?? seed
  };

  const baseline = trainNeuralCharacterLanguageModel(trainDocuments, {
    ...commonOptions, contextLength: 2
  });
  const candidate = trainNeuralCharacterLanguageModel(trainDocuments, {
    ...commonOptions, contextLength: 8
  });
  invariant(baseline.training.samples === candidate.training.samples &&
    JSON.stringify(baseline.training.samplesByLocale) === JSON.stringify(candidate.training.samplesByLocale) &&
    JSON.stringify(baseline.training.samplesBySource) === JSON.stringify(candidate.training.samplesBySource),
  "los candidatos no utilizaron exactamente las mismas muestras por locale y fuente.");
  invariant(Object.keys(baseline.training.samplesByLocale).length === localeCount &&
    Object.values(baseline.training.samplesByLocale).every(count => count > 0),
  "el entrenamiento neuronal no cubre los 29 locales exactos.");

  const validationOptions = { maxSamples: 512, perDocumentLimit: sampleLimit };
  const baselineValidation = evaluateByLocale(baseline, validationDocuments, validationOptions);
  const candidateValidation = evaluateByLocale(candidate, validationDocuments, validationOptions);
  invariant(Object.keys(baselineValidation).length === localeCount &&
    Object.keys(candidateValidation).length === localeCount &&
    [...Object.values(baselineValidation), ...Object.values(candidateValidation)].every(item =>
      item.samples > 0 && item.targetUtf8Bytes > 0 && Number.isFinite(item.bitsPerByte)),
  "la calibración independiente no cubre todos los locales.");

  const selection = chooseCandidate(baselineValidation, candidateValidation);
  const testOptions = { maxSamples: localeCount * sampleLimit * 2, perDocumentLimit: sampleLimit };
  const baselineTest = evaluateByLocale(baseline, testDocuments, { maxSamples: 512, perDocumentLimit: sampleLimit });
  const candidateTest = evaluateByLocale(candidate, testDocuments, { maxSamples: 512, perDocumentLimit: sampleLimit });
  const selected = selection.selectedCandidateId === "context-8" ? candidate : baseline;
  const selectedTestByLocale = selection.selectedCandidateId === "context-8" ? candidateTest : baselineTest;
  const baselineOverallTest = evaluateNeuralCharacterLanguageModel(baseline, testDocuments, testOptions);
  const candidateOverallTest = evaluateNeuralCharacterLanguageModel(candidate, testDocuments, testOptions);
  invariant(Object.keys(baselineTest).length === localeCount && Object.keys(candidateTest).length === localeCount &&
    Object.keys(selectedTestByLocale).length === localeCount &&
    Object.keys(baselineValidation).every(locale =>
      baselineTest[locale].targetUtf8Bytes === candidateTest[locale].targetUtf8Bytes &&
      baselineTest[locale].targetUtf8Bytes > 0),
  "la comparación test no usa bytes objetivo idénticos en todos los locales.");

  const baselineValidationSummary = summarizeMetrics(baselineValidation);
  const candidateValidationSummary = summarizeMetrics(candidateValidation);
  const baselineTestSummary = summarizeMetrics(baselineTest);
  const candidateTestSummary = summarizeMetrics(candidateTest);
  const generationChecks = [...new Set(Object.values(LOCALE_TO_TARGET).map(pair => pair[0]))].sort().map(language => {
    const source = trainDocuments.find(item => item.language === language);
    const prompt = source ? Array.from(source.text).slice(0, 12).join("") : "";
    const generated = source ? (selection.selectedCandidateId === "context-8" ? candidate : baseline) : null;
    const generatedText = generated ? (awaitableGenerate(generated, prompt, seed)) : "";
    return { baseLanguage: language, generatedCharacters: Math.max(0, Array.from(generatedText).length - Array.from(prompt).length) };
  });
  invariant(generationChecks.length === baseLanguageCount,
    "la comprobación de generación no cubre todos los idiomas base.");

  const selectedTraining = selected.training;
  const modelArtifact = {
    schemaVersion: "1.0.0",
    modelId: "data30-massive-autoregressive-character-lm-v1",
    modelType: "project-owned-unicode-character-embedding-tanh-softmax-autoregressive",
    purpose: "auxiliary-real-text-language-model",
    status: "trained-from-real-public-cc-by-4.0-text",
    sourceDataset: "amazon-massive",
    sourceVersion: MASSIVE_VERSION,
    sourceLicense: MASSIVE_LICENSE,
    attribution: MASSIVE_ATTRIBUTION,
    sourceArchiveSha256: receipt.sourceArchiveSha256,
    exactLocaleCount: localeCount,
    baseLanguageCount,
    selectedCandidateId: selection.selectedCandidateId,
    trainingSamples: selectedTraining.samples,
    trainingDocuments: trainDocuments.length,
    trainingSamplesByLocale: selectedTraining.samplesByLocale,
    trainingSamplesBySource: selectedTraining.samplesBySource,
    checkpoint: JSON.parse(serializeNeuralCharacterLanguageModel(selected))
  };

  const report = {
    schemaVersion: "1.0.0",
    status: "trained-and-held-out-evaluated-auxiliary-autoregressive-model",
    modelId: modelArtifact.modelId,
    sourceDataset: "amazon-massive",
    sourceVersion: MASSIVE_VERSION,
    sourceLicense: MASSIVE_LICENSE,
    attribution: MASSIVE_ATTRIBUTION,
    sourceArchiveSha256: receipt.sourceArchiveSha256,
    exactLocaleCount: localeCount,
    baseLanguageCount,
    targetCoverage: "29 exact MASSIVE locale tags / 28 base languages; not 97 DATA-30 variants",
    inputRecords: inputCounts.total,
    duplicateTextRowsObserved: duplicateTextRows,
    crossSplitDuplicateConflicts: crossSplitConflicts,
    splitPriorityRowsExcluded,
    duplicateRowsExcludedWithinSplit,
    shortUtteranceRowsExcluded,
    documentCapsPerLocale: documentCaps,
    sampleLimitPerDocument: sampleLimit,
    selectedDocumentsBySplitAndLocale: selectedCountsByLocale,
    availableUniqueDocumentsBySplitAndLocale: availableCountsBySplit,
    trainingSamples: selectedTraining.samples,
    trainingSamplesByLocale: selectedTraining.samplesByLocale,
    trainingSamplesBySource: selectedTraining.samplesBySource,
    trainingLossByEpoch: selectedTraining.lossByEpoch.map(round),
    trainingConfig: selected.config,
    candidateSelection: selection,
    validation: {
      context2ByLocale: baselineValidation,
      context8ByLocale: candidateValidation,
      context2Macro: baselineValidationSummary,
      context8Macro: candidateValidationSummary
    },
    independentTest: {
      context2Overall: baselineOverallTest,
      context8Overall: candidateOverallTest,
      context2ByLocale: baselineTest,
      context8ByLocale: candidateTest,
      context2Macro: baselineTestSummary,
      context8Macro: candidateTestSummary,
      selectedCandidateId: selection.selectedCandidateId,
      selectedMacro: selection.selectedCandidateId === "context-8" ? candidateTestSummary : baselineTestSummary,
      testUsedForOptimization: false
    },
    generationChecks,
    modelRole: "auxiliary-MASSIVE-utterance-model-not-the-primary-DATA-77-checkpoint",
    selectedForProduction: false,
    productionEligible: false,
    rawUtterancesPublished: false,
    sourceRecordIdsPublished: false,
    textHashesPublished: false,
    humanGold: false
  };

  return { modelArtifact, report };
}

function awaitableGenerate(model, prompt, seed) {
  return generateNeuralCharacterText(model, prompt, { maxCharacters: 16, temperature: 0.85, seed });
}

if (process.argv[1] && new URL(process.argv[1], "file:").href === import.meta.url) {
  const result = await trainMassiveAutoregressiveLanguageModel();
  process.stdout.write(JSON.stringify({ report: result.report, modelId: result.modelArtifact.modelId }) + "\n");
}
