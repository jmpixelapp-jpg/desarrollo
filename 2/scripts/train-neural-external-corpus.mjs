#!/usr/bin/env node
/**
 * DATA-189 — real CC0 external-corpus acquisition -> private neural training.
 * Tatoeba is auxiliary training data, never DATA-30-owned writing or gold.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, relative, resolve, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { PRIVATE_ROOT, main as prepareExternalCorpus } from "./prepare-external-training-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { trainNeuralCharacterBigramModel } from "../dist/neural-character-bigram.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE_ID = "tatoeba-cc0";
const SOURCE_URL = "https://downloads.tatoeba.org/exports/sentences_CC0.csv";
const MAX_PREPARED_BYTES = 512 * 1024 * 1024;
const sha256 = value => createHash("sha256").update(value).digest("hex");
const within = (root, candidate) => {
  const value = relative(root, candidate);
  return value === "" || (value !== ".." && !value.startsWith(".." + sep) && !isAbsolute(value));
};
const safeId = value => typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/u.test(value);
const codePointLength = value => Array.from(value).length;

function parseArgs(argv) {
  const args = {
    datasetVersion: null,
    maxDocumentsPerLanguage: 300,
    maxCodePointsPerLanguage: 3000,
    embeddingSize: 8,
    maxVocabularySize: 256,
    epochs: 1
  };
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    if (key === "--help" || key === "-h") { args.help = true; continue; }
    const value = argv[i + 1];
    if (!value || value.startsWith("--")) throw new Error("Falta valor para " + key + ".");
    if (key === "--dataset-version") args.datasetVersion = value;
    else if (key === "--max-documents-per-language") args.maxDocumentsPerLanguage = Number(value);
    else if (key === "--max-code-points-per-language") args.maxCodePointsPerLanguage = Number(value);
    else if (key === "--embedding-size") args.embeddingSize = Number(value);
    else if (key === "--max-vocabulary-size") args.maxVocabularySize = Number(value);
    else if (key === "--epochs") args.epochs = Number(value);
    else throw new Error("Opción desconocida: " + key);
    i += 1;
  }
  if (args.help) return args;
  if (!safeId(args.datasetVersion)) throw new Error("--dataset-version es obligatorio y debe ser seguro.");
  for (const key of ["maxDocumentsPerLanguage", "maxCodePointsPerLanguage", "embeddingSize", "maxVocabularySize", "epochs"]) {
    if (!Number.isSafeInteger(args[key]) || args[key] < 1) throw new RangeError(key + " debe ser un entero positivo.");
  }
  if (args.maxDocumentsPerLanguage > 5000 || args.maxCodePointsPerLanguage > 100000 ||
      args.embeddingSize > 32 || args.maxVocabularySize < 16 || args.maxVocabularySize > 1024 || args.epochs > 8) {
    throw new RangeError("Los límites superan el presupuesto seguro de entrenamiento inicial.");
  }
  return args;
}

/**
 * Validate prepared Tatoeba records, deduplicate normalized text, and produce
 * deterministic train/holdout partitions per base language. Tatoeba has no
 * exact regional-tag evidence; it is never promoted to a regional variant.
 */
export function buildNeuralCorpusPlans(records, {
  datasetVersion,
  catalog,
  maxDocumentsPerLanguage = 300,
  maxCodePointsPerLanguage = 3000
} = {}) {
  if (!Array.isArray(records)) throw new TypeError("records debe ser una lista.");
  if (!safeId(datasetVersion)) throw new TypeError("datasetVersion inválida.");
  if (!catalog || !(catalog.packages instanceof Map)) throw new TypeError("El catálogo 30/97 es obligatorio.");
  if (!Number.isSafeInteger(maxDocumentsPerLanguage) || maxDocumentsPerLanguage < 2 ||
      !Number.isSafeInteger(maxCodePointsPerLanguage) || maxCodePointsPerLanguage < 32) {
    throw new RangeError("Presupuesto de documentos/puntos de código inválido.");
  }

  const candidatesByLanguage = new Map();
  const seenIds = new Set();
  let rejectedRecords = 0;
  let duplicateTexts = 0;
  for (const record of records) {
    if (!record || record.schemaVersion !== "1.0.0" ||
        record.datasetId !== SOURCE_ID || record.datasetVersion !== datasetVersion ||
        record.license !== "cc0-1.0" || record.sourceUrl !== SOURCE_URL ||
        typeof record.documentId !== "string" || !record.documentId ||
        typeof record.sourceRecordId !== "string" || !record.sourceRecordId ||
        typeof record.baseLanguage !== "string" || !catalog.packages.has(record.baseLanguage) ||
        record.languageTag !== record.baseLanguage ||
        typeof record.text !== "string" || !record.text.trim() ||
        typeof record.textSha256 !== "string" || sha256(record.text) !== record.textSha256 ||
        record.audioIncluded !== false || record.speakerMetadataIncluded !== false) {
      rejectedRecords += 1;
      continue;
    }
    if (seenIds.has(record.documentId)) { rejectedRecords += 1; continue; }
    seenIds.add(record.documentId);
    const normalized = record.text.normalize("NFC").trim().toLocaleLowerCase("und");
    const normalizedHash = sha256(normalized);
    const language = record.baseLanguage;
    const bucket = candidatesByLanguage.get(language) ?? new Map();
    if (bucket.has(normalizedHash)) { duplicateTexts += 1; continue; }
    bucket.set(normalizedHash, { record, normalizedHash, normalized });
    candidatesByLanguage.set(language, bucket);
  }

  const plans = [];
  for (const [language, bucket] of [...candidatesByLanguage.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const ordered = [...bucket.values()].sort((a, b) => a.normalizedHash.localeCompare(b.normalizedHash));
    const trainingDocuments = [];
    const evaluationDocuments = [];
    let selectedCodePoints = 0;
    for (const item of ordered) {
      if (trainingDocuments.length + evaluationDocuments.length >= maxDocumentsPerLanguage) break;
      const length = codePointLength(item.normalized);
      if (selectedCodePoints + length > maxCodePointsPerLanguage) continue;
      selectedCodePoints += length;
      const document = Object.freeze({
        documentId: item.record.documentId,
        languageTag: language,
        corpusClass: "external-authorized",
        rightsOrAuthorshipReference: SOURCE_URL + " | CC0-1.0 | Tatoeba " + datasetVersion,
        text: item.normalized
      });
      const holdout = parseInt(item.normalizedHash.slice(0, 2), 16) % 5 === 0;
      (holdout ? evaluationDocuments : trainingDocuments).push(document);
    }
    if (trainingDocuments.length === 0 && evaluationDocuments.length > 1) {
      trainingDocuments.push(evaluationDocuments.pop());
    }
    if (evaluationDocuments.length === 0 && trainingDocuments.length > 1) {
      evaluationDocuments.push(trainingDocuments.pop());
    }
    if (trainingDocuments.length > 0) {
      plans.push(Object.freeze({
        language,
        trainingDocuments: Object.freeze(trainingDocuments),
        evaluationDocuments: Object.freeze(evaluationDocuments),
        selectedDocuments: trainingDocuments.length + evaluationDocuments.length,
        trainingCodePoints: trainingDocuments.reduce((sum, item) => sum + codePointLength(item.text), 0),
        evaluationCodePoints: evaluationDocuments.reduce((sum, item) => sum + codePointLength(item.text), 0)
      }));
    }
  }
  return Object.freeze({
    plans: Object.freeze(plans),
    rejectedRecords,
    duplicateTexts,
    acceptedInputRecords: records.length - rejectedRecords,
    representedLanguages: Object.freeze(plans.map(plan => plan.language))
  });
}

async function readPreparedRecords(path) {
  const absolute = resolve(path);
  if (!within(PRIVATE_ROOT, absolute)) throw new Error("La entrada debe permanecer en 2/.private-training-corpus.");
  const info = await lstat(absolute);
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 || info.size > MAX_PREPARED_BYTES) {
    throw new Error("El JSONL preparado debe ser un archivo regular, no vacío y dentro de 512 MiB.");
  }
  const canonical = await realpath(absolute);
  if (!within(await realpath(PRIVATE_ROOT), canonical)) throw new Error("La ruta real escapa del staging privado.");
  const content = new TextDecoder("utf-8", { fatal: true }).decode(await readFile(canonical));
  const records = [];
  for (const [index, line] of content.split(/\r?\n/u).entries()) {
    if (!line.trim()) continue;
    try { records.push(JSON.parse(line)); }
    catch { throw new Error("JSONL preparado inválido en línea " + (index + 1) + "."); }
  }
  return records;
}

async function writePrivate(path, content) {
  const absolute = resolve(path);
  const root = await realpath(PRIVATE_ROOT);
  if (!within(root, absolute)) throw new Error("La salida debe permanecer en 2/.private-training-corpus.");
  await mkdir(dirname(absolute), { recursive: true, mode: 0o700 });
  const parent = await lstat(dirname(absolute));
  if (parent.isSymbolicLink() || !parent.isDirectory()) throw new Error("Directorio privado inseguro.");
  await writeFile(absolute, content, { encoding: "utf8", flag: "wx", mode: 0o600 });
}

export async function trainNeuralModelsFromPreparedRecords(records, {
  datasetVersion,
  catalog,
  maxDocumentsPerLanguage = 300,
  maxCodePointsPerLanguage = 3000,
  embeddingSize = 8,
  maxVocabularySize = 256,
  epochs = 1
} = {}) {
  const prepared = buildNeuralCorpusPlans(records, {
    datasetVersion, catalog, maxDocumentsPerLanguage, maxCodePointsPerLanguage
  });
  const models = [];
  for (const plan of prepared.plans) {
    const seed = Number.parseInt(sha256(plan.language + ":" + datasetVersion).slice(0, 8), 16) >>> 0;
    const model = trainNeuralCharacterBigramModel({
      corpusId: SOURCE_ID + "-" + datasetVersion + "-" + plan.language,
      corpusVersion: datasetVersion,
      trainingDocuments: plan.trainingDocuments,
      evaluationDocuments: plan.evaluationDocuments,
      embeddingSize,
      maxVocabularySize,
      epochs,
      learningRate: 0.08,
      seed
    });
    models.push(Object.freeze({
      language: plan.language,
      model,
      selectedDocuments: plan.selectedDocuments,
      trainingCodePoints: plan.trainingCodePoints,
      evaluationCodePoints: plan.evaluationCodePoints
    }));
  }
  return Object.freeze({ prepared, models: Object.freeze(models) });
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.help) {
    process.stdout.write([
      "DATA-189 — acquire and train private neural specialists from Tatoeba CC0",
      "node scripts/train-neural-external-corpus.mjs --dataset-version 2026-12-07",
      "Downloads only Tatoeba's CC0-only sentence export, verifies source/license/provenance,",
      "then trains a bounded per-base-language character neural baseline in private storage.",
      "No raw corpus, text, model weights or per-document identifiers are written to Git."
    ].join("\n") + "\n");
    return 0;
  }

  await prepareExternalCorpus([
    "--mode", "download-tatoeba-cc0",
    "--dataset-version", args.datasetVersion
  ]);
  const preparedPath = resolve(PRIVATE_ROOT, SOURCE_ID, args.datasetVersion, "prepared-training.jsonl");
  const records = await readPreparedRecords(preparedPath);
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const result = await trainNeuralModelsFromPreparedRecords(records, {
    datasetVersion: args.datasetVersion,
    catalog,
    maxDocumentsPerLanguage: args.maxDocumentsPerLanguage,
    maxCodePointsPerLanguage: args.maxCodePointsPerLanguage,
    embeddingSize: args.embeddingSize,
    maxVocabularySize: args.maxVocabularySize,
    epochs: args.epochs
  });

  const target = resolve(PRIVATE_ROOT, "models", "neural-" + SOURCE_ID, args.datasetVersion);
  await mkdir(target, { recursive: true, mode: 0o700 });
  const languageReports = [];
  for (const item of result.models) {
    const modelPath = resolve(target, item.language + ".model.json");
    await writePrivate(modelPath, JSON.stringify(item.model) + "\n");
    const last = item.model.metrics.at(-1);
    languageReports.push({
      language: item.language,
      status: item.model.trainingDocumentIds.length >= 20 && item.trainingCodePoints >= 1000
        ? "trained-provisional" : "trained-low-volume",
      selectedDocuments: item.selectedDocuments,
      trainingDocuments: item.model.trainingDocumentIds.length,
      evaluationDocuments: item.model.evaluationDocumentIds.length,
      trainingCodePoints: item.trainingCodePoints,
      evaluationCodePoints: item.evaluationCodePoints,
      vocabularySize: item.model.vocabulary.length,
      epochs: item.model.metrics.length,
      trainingLoss: last?.trainingLoss ?? null,
      evaluationLoss: last?.evaluationLoss ?? null,
      modelPath
    });
  }
  const summary = {
    reportId: "DATA-189-TATOEBA-CC0-NEURAL-TRAINING",
    datasetId: SOURCE_ID,
    datasetVersion: args.datasetVersion,
    sourceUrl: SOURCE_URL,
    sourceLicense: "CC0-1.0",
    trainingOnly: true,
    data30OwnedInventoryEffect: "none",
    productRuntimeEffect: "none",
    rawTextIncluded: false,
    modelWeightsStoredPrivately: true,
    modelType: "character-embedding-softmax-bigram",
    architectureVersion: "0.1.0",
    hyperparameters: {
      maxDocumentsPerLanguage: args.maxDocumentsPerLanguage,
      maxCodePointsPerLanguage: args.maxCodePointsPerLanguage,
      embeddingSize: args.embeddingSize,
      maxVocabularySize: args.maxVocabularySize,
      epochs: args.epochs
    },
    inputRecordCount: records.length,
    rejectedRecords: result.prepared.rejectedRecords,
    duplicateTextsExcluded: result.prepared.duplicateTexts,
    trainedLanguageCount: result.models.length,
    trainedLanguages: result.prepared.representedLanguages,
    languageReports,
    nextLimitations: [
      "Tatoeba contributes base-language sentence material only; it does not certify regional variants.",
      "This model predicts the next character from the previous character; it does not demonstrate semantic comprehension or reasoning.",
      "Evaluation is a deterministic held-out subset of the same external source, not an independent human gold set.",
      "The next architecture step is a context-aware multilingual Transformer and source-separated specialist evaluation."
    ]
  };
  await writePrivate(resolve(target, "training-report.json"), JSON.stringify(summary, null, 2) + "\n");
  process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Neural corpus training failed.") + "\n");
    process.exitCode = 1;
  });
}
