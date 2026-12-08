#!/usr/bin/env node
/**
 * DATA-189/194 — train private neural language specialists from approved Common Voice
 * or freshly downloaded Tatoeba CC0 sentences. No audio, usernames or demographics.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, relative, resolve, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { PRIVATE_ROOT } from "./prepare-external-training-corpus.mjs";
import { assertArea2CommonVoicePreparedRecords, assertArea2TatoebaCc0PreparedRecords } from "./external-training-source-policy.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { trainNeuralCharacterBigramModel } from "../dist/neural-character-bigram.js";
import { trainBytePairTokenizer, encodeBytePairTokens } from "../dist/byte-pair-tokenizer.js";
import { trainNeuralRecurrentLanguageModel } from "../dist/neural-recurrent-language-model.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE_ID = "mozilla-common-voice";
const DATASET_VERSION = "v27.0";
const MAX_PREPARED_BYTES = 512 * 1024 * 1024;
const sha256 = value => createHash("sha256").update(value).digest("hex");
const within = (root, candidate) => {
  const value = relative(root, candidate);
  return value === "" || (value !== ".." && !value.startsWith(".." + sep) && !isAbsolute(value));
};
const safeId = value => typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/u.test(value);
const codePointLength = value => Array.from(value).length;
const compareText = (a, b) => a < b ? -1 : a > b ? 1 : 0;

function parseArgs(argv) {
  const args = {
    input: null,
    runId: "cv27-neural-01",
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
    if (key === "--input") args.input = value;
    else if (key === "--run-id") args.runId = value;
    else if (key === "--max-documents-per-language") args.maxDocumentsPerLanguage = Number(value);
    else if (key === "--max-code-points-per-language") args.maxCodePointsPerLanguage = Number(value);
    else if (key === "--embedding-size") args.embeddingSize = Number(value);
    else if (key === "--max-vocabulary-size") args.maxVocabularySize = Number(value);
    else if (key === "--epochs") args.epochs = Number(value);
    else throw new Error("Opción desconocida: " + key);
    i += 1;
  }
  if (args.help) return args;
  if (!args.input || !safeId(args.runId)) throw new Error("--input privado y --run-id seguro son obligatorios.");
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
 * Revalidates the source-specific CC0 prepared-record contract, deduplicates
 * normalized text, and splits train/holdout per exact catalog languageTag.
 */
export function buildNeuralCorpusPlans(records, {
  catalog,
  maxDocumentsPerLanguage = 300,
  maxCodePointsPerLanguage = 3000,
  datasetId = SOURCE_ID,
  datasetVersion = DATASET_VERSION
} = {}) {
  if (!Array.isArray(records)) throw new TypeError("records debe ser una lista.");
  if (!catalog || !(catalog.packages instanceof Map) || !Array.isArray(catalog.targets)) {
    throw new TypeError("El catálogo 30/97 es obligatorio.");
  }
  if (!Number.isSafeInteger(maxDocumentsPerLanguage) || maxDocumentsPerLanguage < 2 ||
      !Number.isSafeInteger(maxCodePointsPerLanguage) || maxCodePointsPerLanguage < 32) {
    throw new RangeError("Presupuesto de documentos/puntos de código inválido.");
  }
  if (datasetId === "mozilla-common-voice") assertArea2CommonVoicePreparedRecords(records);
  else if (datasetId === "tatoeba-cc0") assertArea2TatoebaCc0PreparedRecords(records);
  else throw new Error("Neural trainer source is not admitted.");
  const targetByTag = new Map(catalog.targets.map(item => [item.languageTag, item]));
  const candidatesByTag = new Map();
  const seenIds = new Set();
  let rejectedRecords = 0;
  let duplicateTexts = 0;

  for (const record of records) {
    const url = (() => { try { return new URL(record?.sourceUrl); } catch { return null; } })();
    const sourcePath = url?.pathname.split("/") ?? [];
    const sourceUrlValid = datasetId === "mozilla-common-voice"
      ? Boolean(url && url.protocol === "https:" && url.hostname === "mozilladatacollective.com" &&
        sourcePath.length === 3 && sourcePath[1] === "datasets" && /^[A-Za-z0-9_-]+$/u.test(sourcePath[2]) && !url.search && !url.hash)
      : Boolean(url && url.protocol === "https:" && url.hostname === "tatoeba.org" &&
        sourcePath.length === 5 && sourcePath[1] === "en" && sourcePath[2] === "sentences" &&
        sourcePath[3] === "show" && /^[0-9]+$/u.test(sourcePath[4]) && !url.search && !url.hash &&
        sourcePath[4] === String(record?.sourceRecordId));
    if (!record || record.schemaVersion !== "1.0.0" ||
        record.datasetId !== datasetId || record.datasetVersion !== datasetVersion ||
        record.license !== "cc0-1.0" || record.textType !== "sentence" ||
        typeof record.documentId !== "string" || !record.documentId ||
        typeof record.sourceRecordId !== "string" || !record.sourceRecordId ||
        typeof record.languageTag !== "string" || !targetByTag.has(record.languageTag) ||
        typeof record.baseLanguage !== "string" || !catalog.packages.has(record.baseLanguage) ||
        targetByTag.get(record.languageTag).baseLanguage !== record.baseLanguage ||
        (datasetId === "tatoeba-cc0" && (record.languageTag !== record.baseLanguage || record.languageTagWasExplicit !== false)) ||
        !sourceUrlValid ||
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
    const tag = record.languageTag;
    const bucket = candidatesByTag.get(tag) ?? new Map();
    if (bucket.has(normalizedHash)) { duplicateTexts += 1; continue; }
    bucket.set(normalizedHash, { record, normalizedHash, normalized });
    candidatesByTag.set(tag, bucket);
  }

  const plans = [];
  for (const [languageTag, bucket] of [...candidatesByTag.entries()].sort(([a], [b]) => compareText(a, b))) {
    const baseLanguage = targetByTag.get(languageTag).baseLanguage;
    const ordered = [...bucket.values()].sort((a, b) => compareText(a.normalizedHash, b.normalizedHash));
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
        languageTag,
        corpusClass: "external-authorized",
        rightsOrAuthorshipReference: item.record.sourceUrl + " | CC0-1.0 | " + datasetId + " " + datasetVersion,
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
        languageTag,
        baseLanguage,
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
    representedLanguageTags: Object.freeze(plans.map(plan => plan.languageTag)),
    targetLanguageTags: Object.freeze([...targetByTag.keys()].sort(compareText)),
    missingLanguageTags: Object.freeze([...targetByTag.keys()].filter(tag => !plans.some(plan => plan.languageTag === tag)).sort(compareText)),
    representedBaseLanguages: Object.freeze([...new Set(plans.map(plan => plan.baseLanguage))].sort())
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

export async function verifyTatoebaAcquisitionReceipt(inputPath, datasetVersion) {
  const input = resolve(inputPath);
  const root = await realpath(PRIVATE_ROOT);
  if (!within(root, input)) throw new Error("Tatoeba training input must remain in private Area 2 staging.");
  const directory = dirname(input);
  const receiptPath = resolve(directory, "preparation-report.json");
  const rawPath = resolve(directory, "sentences_CC0.tsv");
  for (const path of [receiptPath, rawPath]) {
    const info = await lstat(path);
    if (info.isSymbolicLink() || !info.isFile()) throw new Error("Tatoeba acquisition receipt/raw export must be regular private files.");
    if (!within(root, await realpath(path))) throw new Error("Tatoeba acquisition evidence escapes private staging.");
  }
  const receipt = JSON.parse(await readFile(receiptPath, "utf8"));
  if (receipt.datasetId !== "tatoeba-cc0" || receipt.datasetVersion !== datasetVersion ||
      receipt.license !== "CC0-1.0" ||
      receipt.downloadUrl !== "https://downloads.tatoeba.org/exports/sentences_CC0.csv" ||
      receipt.finalDownloadHost !== "downloads.tatoeba.org" ||
      typeof receipt.sourceLastModified !== "string" ||
      new Date(receipt.sourceLastModified).toISOString().slice(0, 10) !== datasetVersion ||
      !Number.isSafeInteger(receipt.sourceBytes) || receipt.sourceBytes < 1 ||
      typeof receipt.sourceSha256 !== "string" || !/^[a-f0-9]{64}$/u.test(receipt.sourceSha256) ||
      !Number.isSafeInteger(receipt.acceptedDocuments) || receipt.acceptedDocuments < 1 ||
      resolve(receipt.preparedPath) !== input) {
    throw new Error("Tatoeba fresh CC0 acquisition receipt is incomplete or does not match this training input.");
  }
  const raw = new TextDecoder("utf-8", { fatal: true }).decode(await readFile(rawPath));
  if (Buffer.byteLength(raw, "utf8") !== receipt.sourceBytes || sha256(raw) !== receipt.sourceSha256) {
    throw new Error("Tatoeba raw CC0 export size/SHA-256 does not match its private acquisition receipt.");
  }
  return Object.freeze({ datasetId: receipt.datasetId, datasetVersion, sourceSha256: receipt.sourceSha256, acceptedDocuments: receipt.acceptedDocuments });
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

/**
 * Encodes every token from each source document and splits long sequences into
 * bounded, ordered chunks. No suffix is discarded; chunk IDs retain the source
 * document ID and remain unique inside the train/evaluation partition.
 */
export function encodeNeuralTokenDocuments(documents, tokenizer, tokenToId, maxSequenceTokens = 512) {
  if (!Array.isArray(documents)) throw new TypeError("documents debe ser una lista.");
  if (!(tokenToId instanceof Map)) throw new TypeError("tokenToId debe ser un Map.");
  if (!Number.isSafeInteger(maxSequenceTokens) || maxSequenceTokens < 1 || maxSequenceTokens > 512) {
    throw new RangeError("maxSequenceTokens debe estar entre 1 y 512.");
  }
  const result = [];
  const seenChunkIds = new Set();
  for (const document of documents) {
    if (!document || typeof document.documentId !== "string" || !document.documentId ||
        typeof document.text !== "string" || !document.text.trim()) {
      throw new TypeError("Cada documento requiere documentId y text no vacíos.");
    }
    const tokenIds = encodeBytePairTokens(tokenizer, document.text)
      .map(token => tokenToId.get(token) ?? 2);
    if (tokenIds.length === 0) throw new Error("La tokenización produjo una secuencia vacía.");
    for (let offset = 0, chunkIndex = 0; offset < tokenIds.length; offset += maxSequenceTokens, chunkIndex += 1) {
      const chunkId = tokenIds.length <= maxSequenceTokens
        ? document.documentId
        : document.documentId + "::chunk-" + chunkIndex;
      if (chunkId.length > 256) throw new RangeError("El ID de documento más el sufijo de segmento supera 256 caracteres.");
      if (seenChunkIds.has(chunkId)) throw new Error("ID de segmento duplicado durante la tokenización.");
      seenChunkIds.add(chunkId);
      result.push(Object.freeze({
        documentId: chunkId,
        tokenIds: Object.freeze(tokenIds.slice(offset, offset + maxSequenceTokens))
      }));
    }
  }
  return Object.freeze(result);
}

export async function trainNeuralModelsFromPreparedRecords(records, {
  catalog,
  maxDocumentsPerLanguage = 300,
  maxCodePointsPerLanguage = 3000,
  datasetId = SOURCE_ID,
  datasetVersion = DATASET_VERSION,
  embeddingSize = 8,
  maxVocabularySize = 256,
  epochs = 1
} = {}) {
  const prepared = buildNeuralCorpusPlans(records, { catalog, maxDocumentsPerLanguage, maxCodePointsPerLanguage, datasetId, datasetVersion });
  const models = [];
  for (const plan of prepared.plans) {
    const seed = Number.parseInt(sha256(datasetId + ":" + datasetVersion + ":" + plan.languageTag).slice(0, 8), 16) >>> 0;
    const tokenizer = trainBytePairTokenizer(plan.trainingDocuments, {
      maxVocabularySize: 512,
      minPairFrequency: 2,
      maxCodePoints: Math.max(32, plan.trainingCodePoints)
    });
    const model = trainNeuralCharacterBigramModel({
      corpusId: datasetId + "-" + datasetVersion + "-" + plan.languageTag,
      corpusVersion: datasetVersion,
      trainingDocuments: plan.trainingDocuments,
      evaluationDocuments: plan.evaluationDocuments,
      embeddingSize,
      maxVocabularySize,
      epochs,
      learningRate: 0.08,
      seed
    });
    // BPE already reserves <unk>; filter it before adding the RNN control-token prefix.
    // This keeps <unk> at ID 2 exactly once, while all ordinary BPE tokens retain stable order.
    const rnnVocabulary = Object.freeze(["<bos>", "<eos>", "<unk>", ...tokenizer.vocabulary.filter(token => token !== "<unk>")]);
    const tokenToId = new Map(rnnVocabulary.map((token, index) => [token, index]));
    const encodeDocuments = documents =>
      encodeNeuralTokenDocuments(documents, tokenizer, tokenToId);
    const rnnModel = trainNeuralRecurrentLanguageModel({
      corpusId: datasetId + "-" + datasetVersion + "-" + plan.languageTag + "-rnn",
      corpusVersion: datasetVersion,
      vocabulary: rnnVocabulary,
      trainingSequences: encodeDocuments(plan.trainingDocuments),
      evaluationSequences: encodeDocuments(plan.evaluationDocuments),
      embeddingSize: 16,
      hiddenSize: 16,
      epochs,
      learningRate: 0.04,
      seed: (seed + 1) >>> 0
    });
    models.push(Object.freeze({
      languageTag: plan.languageTag,
      baseLanguage: plan.baseLanguage,
      model,
      tokenizer,
      rnnModel,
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
      "DATA-189/194 — private neural training from Common Voice v27.0 or fresh Tatoeba CC0 text",
      "Tatoeba acquisition: npm run download:tatoeba-cc0-training:area2 -- --dataset-version YYYY-MM-DD",
      "Tatoeba training: npm run train:neural-tatoeba-cc0 -- --input ./.private-training-corpus/tatoeba-cc0/YYYY-MM-DD/prepared-training.jsonl --run-id tatoeba-cc0-neural-01",
      "First prepare the official release using the approved source-specific intake:",
      "Desde 2/: npm run prepare:common-voice-30 -- --dataset-version v27.0 --input-dir ./.private-downloads/cv27 --license-manifest ./data/external-training-sources/common-voice-v27-cc0-manifest.json",
      "Then train:",
      "Desde 2/: npm run train:neural-common-voice -- --input ./.private-training-corpus/mozilla-common-voice/v27.0-multi/prepared-training.jsonl --run-id cv27-neural-01",
      "Common Voice requires exact per-locale attestations; Tatoeba requires a fresh CC0-only export and exact base-language tags."
    ].join("\n") + "\n");
    return 0;
  }
  const input = resolve(args.input);
  const records = await readPreparedRecords(input);
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const datasets = [...new Set(records.map(item => item.datasetId))];
  const versions = [...new Set(records.map(item => item.datasetVersion))];
  if (datasets.length !== 1 || versions.length !== 1) throw new Error("Training requires one source and one immutable dataset version per run.");
  const datasetId = datasets[0];
  const datasetVersion = versions[0];
  if (datasetId === "mozilla-common-voice") assertArea2CommonVoicePreparedRecords(records);
  else if (datasetId === "tatoeba-cc0") {
    assertArea2TatoebaCc0PreparedRecords(records);
    const receipt = await verifyTatoebaAcquisitionReceipt(input, datasetVersion);
    if (receipt.acceptedDocuments !== records.length) throw new Error("Tatoeba receipt accepted-document count does not match the prepared JSONL.");
  } else throw new Error("Only Common Voice v27.0 and freshly prepared Tatoeba CC0 records are admitted.");
  const result = await trainNeuralModelsFromPreparedRecords(records, {
    catalog, datasetId, datasetVersion,
    maxDocumentsPerLanguage: args.maxDocumentsPerLanguage,
    maxCodePointsPerLanguage: args.maxCodePointsPerLanguage,
    embeddingSize: args.embeddingSize,
    maxVocabularySize: args.maxVocabularySize,
    epochs: args.epochs
  });

  const target = resolve(PRIVATE_ROOT, "models", "neural-" + datasetId, args.runId);
  await mkdir(target, { recursive: true, mode: 0o700 });
  const languageReports = [];
  for (const item of result.models) {
    const modelPath = resolve(target, item.languageTag.replace(/[^A-Za-z0-9_-]/gu, "_") + ".model.json");
    await writePrivate(modelPath, JSON.stringify(item.model) + "\n");
    const tokenizerPath = resolve(target, item.languageTag.replace(/[^A-Za-z0-9_-]/gu, "_") + ".tokenizer.json");
    await writePrivate(tokenizerPath, JSON.stringify(item.tokenizer) + "\n");
    const rnnModelPath = resolve(target, item.languageTag.replace(/[^A-Za-z0-9_-]/gu, "_") + ".rnn.model.json");
    await writePrivate(rnnModelPath, JSON.stringify(item.rnnModel) + "\n");
    const last = item.model.metrics.at(-1);
    languageReports.push({
      languageTag: item.languageTag,
      baseLanguage: item.baseLanguage,
      status: item.model.trainingDocumentIds.length >= 20 && item.trainingCodePoints >= 1000
        ? "trained-provisional" : "trained-low-volume",
      selectedDocuments: item.selectedDocuments,
      trainingDocuments: item.model.trainingDocumentIds.length,
      evaluationDocuments: item.model.evaluationDocumentIds.length,
      trainingCodePoints: item.trainingCodePoints,
      evaluationCodePoints: item.evaluationCodePoints,
      vocabularySize: item.model.vocabulary.length,
      subwordVocabularySize: item.tokenizer.vocabulary.length,
      subwordMergeCount: item.tokenizer.merges.length,
      tokenizerPath,
      rnnArchitecture: item.rnnModel.kind,
      rnnHiddenSize: item.rnnModel.hiddenSize,
      rnnTrainingLoss: item.rnnModel.metrics.at(-1)?.trainingLoss ?? null,
      rnnEvaluationLoss: item.rnnModel.metrics.at(-1)?.evaluationLoss ?? null,
      rnnTrainingTokens: item.rnnModel.metrics.at(-1)?.trainingTokens ?? 0,
      rnnEvaluationTokens: item.rnnModel.metrics.at(-1)?.evaluationTokens ?? 0,
      rnnEpochs: item.rnnModel.metrics.length,
      rnnModelPath,
      epochs: item.model.metrics.length,
      trainingLoss: last?.trainingLoss ?? null,
      evaluationLoss: last?.evaluationLoss ?? null,
      modelPath
    });
  }
  const summary = {
    reportId: "DATA-194-EXTERNAL-CC0-NEURAL-TRAINING",
    datasetId,
    datasetVersion,
    sourceLicense: "CC0-1.0",
    trainingOnly: true,
    data30OwnedInventoryEffect: "none",
    productRuntimeEffect: "none",
    rawTextIncluded: false,
    audioIncluded: false,
    speakerIdentifiersIncluded: false,
    demographicMetadataIncluded: false,
    modelWeightsStoredPrivately: true,
    modelType: "vanilla-rnn-next-token-with-character-bigram-baseline",
    recurrentArchitectureVersion: "0.1.0",
    tokenizerType: "unicode-codepoint-bpe",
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
    targetLanguageTagCount: result.prepared.targetLanguageTags.length,
    trainedLanguageTagCount: result.models.length,
    languageTagCoveragePercent: result.prepared.targetLanguageTags.length
      ? Number((result.models.length / result.prepared.targetLanguageTags.length * 100).toFixed(2)) : 0,
    trainedLanguageTags: result.prepared.representedLanguageTags,
    missingLanguageTags: result.prepared.missingLanguageTags,
    representedBaseLanguages: result.prepared.representedBaseLanguages,
    languageReports,
    nextLimitations: [
      "Only exact target tags with source-specific CC0 attestations are accepted; no regional variants are inferred.",
      "The RNN predicts the next BPE token using a recurrent hidden state; the character bigram is a baseline. Neither demonstrates semantic comprehension or reasoning.",
      "Evaluation is a deterministic holdout from the same source release, not an independent human gold set.",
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
