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
import { summarizeTrainingSourceCoverage } from "./training-source-coverage.mjs";
import { prepareMotV111TrainingCorpus, indexMotAssetArchiveHashes, MOT_V111_ASSETS, isAllowedMotSourceUrl } from "./audit-mot-v1-11-public-corpus.mjs";
import { prepareIndicCorpV2TrainingCorpus } from "./prepare-indiccorp-v2-training-corpus.mjs";
import { assertArea2IndicCorpV2PreparedRecords } from "./external-training-source-policy.mjs";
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
const motAcquisition = await prepareMotV111TrainingCorpus({
  maxDocumentsPerLanguage: 512
});
const motReport = motAcquisition.report;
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
    motReport.articleLanguageAndOfficialSourceUrlGatesPassed !== true ||
    motReport.license !== "CC-BY-4.0" ||
    motReport.targetLanguages.length !== 9 ||
    !motAcquisition.preparedTrainingPath) {
  throw new Error("MOT v1.11 no superó los controles de release, hash, licencia, idioma de sitio y host oficial de procedencia.");
}
const motAssetSha256 = indexMotAssetArchiveHashes(motReport.assets);
const motRows = parseJsonl(
  await readFile(motAcquisition.preparedTrainingPath, "utf8"),
  "MOT v1.11 train-only preparado"
);
if (motRows.length !== motReport.trainingDocumentsPrepared) {
  throw new Error("El número de artículos MOT preparados no coincide con su recibo agregado.");
}
const existingTrainingTextHashes = new Set(
  [...ownedTraining, ...tatoebaDocuments, ...externalDocuments].map(item => sha256(item.text))
);
const heldOutTextHashes = new Set(
  [...calibrationDocuments, ...heldOut].map(item => sha256(item.text))
);
const motDocuments = [];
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
      !isAllowedMotSourceUrl(item.sourceUrl, item.siteLanguageCode) ||
      item.siteLanguageCode !== MOT_V111_ASSETS.find(spec => spec.asset === item.sourceAsset)?.siteLanguageCode ||
      item.sourceUrlProtocol !== new URL(item.sourceUrl).protocol.slice(0, -1) ||
      item.sourceHost !== new URL(item.sourceUrl).hostname.toLowerCase() ||
      !motAssetSha256[item.sourceAsset] ||
      item.sourceArchiveSha256 !== motAssetSha256[item.sourceAsset] ||
      item.textSha256 !== sha256(item.text) ||
      typeof item.attribution !== "string" || !item.attribution.includes("CC BY 4.0")) {
    throw new Error("Un artículo MOT no conserva licencia, host oficial de procedencia, hash o separación train-only.");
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
const motMetadata = {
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
const indicAcquisition = await prepareIndicCorpV2TrainingCorpus({
  maxDocumentsPerLanguage: 1024
});
const indicReport = indicAcquisition.report;
const indicRows = indicAcquisition.documents;
assertArea2IndicCorpV2PreparedRecords(indicRows, { minDocumentsPerLanguage: 128 });
const preIndicTrainingTextHashes = new Set(
  [...ownedTraining, ...tatoebaDocuments, ...externalDocuments, ...motDocuments]
    .map(item => sha256(item.text))
);
const indicHeldOutTextHashes = new Set(
  [...calibrationDocuments, ...heldOut].map(item => sha256(item.text))
);
const indicDocuments = [];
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
  const textHash = item.textSha256;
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
const indicMetadata = {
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
const trainingDocuments = [...ownedTraining, ...tatoebaDocuments, ...externalDocuments, ...motDocuments, ...indicDocuments];

const outputDirectory = await preparePrivateNarrativeArtifactDirectory(artifactDirectory, root);

// Train the tokenizer only on training partitions and cap every exact locale equally.
const tokenizerTrainingDocuments = selectBalancedTokenizerDocuments(trainingDocuments, {
  // Reuse the full per-language budget already admitted for BPE training.
  // This improves script/variant representation without letting large languages dominate.
  maxPerLanguage: 192
});
const subwordTokenizer = trainMultilingualSubwordTokenizer(tokenizerTrainingDocuments, {
  maxVocabulary: 2048, maxMergeOperations: 256, minPairFrequency: 2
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

const subwordTrainingDocumentCapPerLanguage = 192;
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
if (Object.values(indicTokenizerDocumentsByLanguage).some(count => count <= 0) ||
    Object.values(indicSubwordTrainingDocumentsByLanguage).some(count => count <= 0)) {
  throw new Error("IndicCorpV2 no llegó al conjunto real del tokenizador y del entrenamiento subléxico en los cuatro idiomas.");
}
const subwordTrainingLanguages = new Set(subwordTrainingDocuments.map(item => item.language));
const subwordTrainingVariants = new Set(subwordTrainingDocuments.map(item => item.variant));
if (subwordTrainingLanguages.size !== 30 || subwordTrainingVariants.size !== 97) {
  throw new Error("El entrenamiento subléxico debe conservar cobertura de 30 idiomas y 97 variantes.");
}
const subwordModel = trainNeuralSubwordLanguageModel(subwordTokenizer, subwordTrainingDocuments, {
  embeddingSize: 8, hiddenSize: 16, contextLength: 4, epochs: 3,
  learningRate: 0.025, maxSamples: 48000, perDocumentLimit: 12,
  perLocaleSampleLimit: 512, seed: 30121026
});
// External BPE training must consume a materially larger sample set and both licensed sources.
if (tatoebaDocuments.length > 0 && externalDocuments.length > 0) {
  const sourceSamples = subwordModel.training.samplesBySource;
  if (subwordModel.training.samples < 5000 ||
      !(sourceSamples["tatoeba-cc0"] > 0) ||
      !(sourceSamples["wikimedia-wikisource"] > 0)) {
    throw new Error("El entrenamiento BPE externo requiere al menos 5.000 muestras reales y contribución de Tatoeba CC0 y Wikisource.");
  }
}
if (!(subwordModel.training.samplesBySource["multilingual-open-text-mot"] > 0)) {
  throw new Error("MOT fue admitido pero no aportó muestras reales al entrenamiento BPE-MLP.");
}
if (!(subwordModel.training.samplesBySource["ai4bharat-indiccorp-v2-5k"] > 0) ||
    ["bn", "hi", "ta", "ur"].some(language =>
      !(subwordModel.training.samplesByLocaleAndSource[language + "/" + language + "|ai4bharat-indiccorp-v2-5k"] > 0))) {
  throw new Error("IndicCorpV2 fue preparado pero no aportó muestras reales de sus cuatro idiomas al BPE-MLP.");
}
const subwordCalibrationByLanguage = evaluateNeuralSubwordLanguageModelGroups(
  subwordTokenizer, subwordModel, calibrationDocuments, item => item.language,
  { maxSamplesPerGroup: 256, perDocumentLimit: 8 }
);
const subwordCalibrationByVariant = evaluateNeuralSubwordLanguageModelGroups(
  subwordTokenizer, subwordModel, calibrationDocuments, item => item.variant,
  { maxSamplesPerGroup: 128, perDocumentLimit: 8 }
);
const subwordHeldOutByLanguage = evaluateNeuralSubwordLanguageModelGroups(
  subwordTokenizer, subwordModel, heldOut, item => item.language,
  { maxSamplesPerGroup: 256, perDocumentLimit: 8 }
);
const subwordHeldOutByVariant = evaluateNeuralSubwordLanguageModelGroups(
  subwordTokenizer, subwordModel, heldOut, item => item.variant,
  { maxSamplesPerGroup: 128, perDocumentLimit: 8 }
);
const subwordEvaluation = evaluateNeuralSubwordLanguageModel(subwordTokenizer, subwordModel, heldOut, {
  maxSamples: 5000, perDocumentLimit: 8, perLocaleSampleLimit: 64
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
    meanUnknownTargetRate: values.reduce((sum, item) => sum + item.unknownTargets / Math.max(1, item.samples), 0) / Math.max(1, values.length)
  };
}
const transformerModel = trainNeuralSubwordTransformer(subwordTokenizer, subwordTrainingDocuments, {
  embeddingSize: 8, hiddenSize: 16, contextLength: 4, epochs: 3,
  learningRate: 0.015, maxSamples: 48000, perDocumentLimit: 12,
  perLocaleSampleLimit: 512, seed: 30121026
});
const transformerCalibrationByLanguage = evaluateNeuralSubwordTransformerGroups(
  subwordTokenizer, transformerModel, calibrationDocuments, item => item.language,
  { maxSamplesPerGroup: 256, perDocumentLimit: 8 }
);
const transformerCalibrationByVariant = evaluateNeuralSubwordTransformerGroups(
  subwordTokenizer, transformerModel, calibrationDocuments, item => item.variant,
  { maxSamplesPerGroup: 128, perDocumentLimit: 8 }
);
const transformerHeldOutByLanguage = evaluateNeuralSubwordTransformerGroups(
  subwordTokenizer, transformerModel, heldOut, item => item.language,
  { maxSamplesPerGroup: 256, perDocumentLimit: 8 }
);
const transformerHeldOutByVariant = evaluateNeuralSubwordTransformerGroups(
  subwordTokenizer, transformerModel, heldOut, item => item.variant,
  { maxSamplesPerGroup: 128, perDocumentLimit: 8 }
);
const transformerEvaluation = evaluateNeuralSubwordTransformer(subwordTokenizer, transformerModel, heldOut, {
  maxSamples: 5000, perDocumentLimit: 8, perLocaleSampleLimit: 64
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
if (!(transformerModel.training.samplesBySource["multilingual-open-text-mot"] > 0)) {
  throw new Error("MOT fue admitido pero no aportó muestras reales al Transformer.");
}
if (!(transformerModel.training.samplesBySource["ai4bharat-indiccorp-v2-5k"] > 0) ||
    ["bn", "hi", "ta", "ur"].some(language =>
      !(transformerModel.training.samplesByLocaleAndSource[language + "/" + language + "|ai4bharat-indiccorp-v2-5k"] > 0))) {
  throw new Error("IndicCorpV2 fue preparado pero no aportó muestras reales de sus cuatro idiomas al Transformer BPE.");
}
const transformerTrainingEvidence = {
  status: "trained-and-evaluated-experimental-bpe-transformer",
  modelVersion: transformerModel.version,
  architecture: transformerModel.architecture,
  tokenizerVersion: transformerModel.tokenizerVersion,
  trainingDocuments: transformerModel.training.documents,
  trainingDocumentCapPerLanguage: subwordTrainingDocumentCapPerLanguage,
  trainingSamples: transformerModel.training.samples,
  trainingSamplesBySource: transformerModel.training.samplesBySource,
  trainingSamplesByLocale: transformerModel.training.samplesByLocale,
  trainingSamplesByLocaleAndSource: transformerModel.training.samplesByLocaleAndSource,
  trainingLanguages: transformerModel.training.languages.length,
  trainingVariants: transformerModel.training.variants.length,
  config: transformerModel.config,
  lossByEpoch: transformerModel.training.lossByEpoch,
  evaluation: transformerEvaluation,
  calibrationByLanguage: transformerCalibrationByLanguage,
  calibrationByVariant: transformerCalibrationByVariant,
  heldOutByLanguage: transformerHeldOutByLanguage,
  heldOutByVariant: transformerHeldOutByVariant,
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
  trainingSamplesBySource: subwordModel.training.samplesBySource,
  trainingSamplesByLocale: subwordModel.training.samplesByLocale,
  trainingSamplesByLocaleAndSource: subwordModel.training.samplesByLocaleAndSource,
  trainingLanguages: subwordModel.training.languages.length,
  trainingVariants: subwordModel.training.variants.length,
  config: subwordModel.config,
  lossByEpoch: subwordModel.training.lossByEpoch,
  evaluation: subwordEvaluation,
  calibrationByLanguage: subwordCalibrationByLanguage,
  calibrationByVariant: subwordCalibrationByVariant,
  heldOutByLanguage: subwordHeldOutByLanguage,
  heldOutByVariant: subwordHeldOutByVariant,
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
const transformerRobustEligible = transformerRegressionRate <= 0.2 &&
  transformerMaxRegression <= 0.25 && transformerWorstDecile <= mlpWorstDecile + 0.1;
const mlpCalibrationScore = (subwordMlpMacroCalibrationByLanguage.meanCrossEntropy +
  subwordMlpMacroCalibrationByVariant.meanCrossEntropy) / 2;
const transformerCalibrationScore = (transformerMacroCalibrationByLanguage.meanCrossEntropy +
  transformerMacroCalibrationByVariant.meanCrossEntropy) / 2;
const selectedBpeCandidateId = transformerRobustEligible && transformerCalibrationScore < mlpCalibrationScore
  ? "bpe-transformer" : "bpe-mlp";
const subwordCandidateSelection = {
  objective: "lowest equal-weight mean calibration cross-entropy over 30 languages and 97 variants, with a per-variant regression gate against BPE-MLP; held-out test is never used for selection",
  commonTrainingSamples: subwordModel.training.samples,
  commonSourceSamples: subwordModel.training.samplesBySource,
  commonLocaleSourceSamples: subwordModel.training.samplesByLocaleAndSource,
  sameSampleBudgetVerified: subwordModel.training.samples === transformerModel.training.samples &&
    JSON.stringify(subwordModel.training.samplesBySource) === JSON.stringify(transformerModel.training.samplesBySource) &&
    JSON.stringify(subwordModel.training.samplesByLocale) === JSON.stringify(transformerModel.training.samplesByLocale) &&
    JSON.stringify(subwordModel.training.samplesByLocaleAndSource) === JSON.stringify(transformerModel.training.samplesByLocaleAndSource),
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
    candidateId: "baseline-v0.2",
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 16, contextLength: 8, epochs: 2,
    learningRate: 0.035, maxSamples: 48000, perDocumentLimit: 96, perLocaleSampleLimit: 512, seed: 30120826
  },
  {
    candidateId: "lower-rate-third-epoch-v0.4",
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 16, contextLength: 8, epochs: 3,
    learningRate: 0.025, maxSamples: 48000, perDocumentLimit: 96, perLocaleSampleLimit: 512, seed: 30120826
  },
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
const baselineCandidate = candidateResults.find(item => item.candidateId === "baseline-v0.2");
if (!baselineCandidate) throw new Error("Falta el candidato de referencia obligatorio.");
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
  candidate.robustCalibration = {
    variantsCompared: deltas.length,
    variantRegressionCountVsBaseline: regressed.length,
    variantRegressionRateVsBaseline: regressed.length / Math.max(1, deltas.length),
    maxVariantRegressionVsBaseline: Math.max(0, ...deltas),
    worstDecileCrossEntropy,
    baselineWorstDecileCrossEntropy,
    maxAllowedVariantRegressionRate: 0.2,
    maxAllowedSingleVariantRegression: 0.25,
    maxAllowedWorstDecileRegression: 0.1,
    robustEligible: candidate.candidateId === "baseline-v0.2" ||
      (regressed.length / Math.max(1, deltas.length) <= 0.2 &&
       Math.max(0, ...deltas) <= 0.25 &&
       worstDecileCrossEntropy <= baselineWorstDecileCrossEntropy + 0.1)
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
const sampledSourceIds = new Set(Object.keys(model.training.samplesBySource ?? {}));
if (tatoebaDocuments.length > 0 && !sampledSourceIds.has("tatoeba-cc0")) {
  throw new Error("Tatoeba fue admitido pero no aportó ninguna muestra al entrenamiento del LM.");
}
if (externalDocuments.length > 0 && !sampledSourceIds.has("wikimedia-wikisource")) {
  throw new Error("Wikisource fue admitido pero no aportó ninguna muestra al entrenamiento del LM.");
}
if (!(model.training.samplesBySource["multilingual-open-text-mot"] > 0)) {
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
    macroByVariant: macroEvaluation(byVariant)
  };
});
const selectedHeldOut = heldOutCandidateResults.find(item => item.candidateId === selectedCandidate.candidateId);
const evaluation = selectedHeldOut.overall;
const evaluationByLanguage = selectedHeldOut.byLanguage;
const evaluationByVariant = selectedHeldOut.byVariant;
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
  externalUniqueTextDocuments: externalDocuments.length,
  externalSources: [...new Set([
    ...(tatoebaDocuments.length > 0 ? ["tatoeba-cc0"] : []),
    ...externalDocuments.map(item => item.sourceId)
  ])].sort(),
  externalSourceCount: new Set([
    ...(tatoebaDocuments.length > 0 ? ["tatoeba-cc0"] : []),
    ...externalDocuments.map(item => item.sourceId)
  ]).size,
  languageModelSources: [...new Set(trainingDocuments.map(item => item.sourceId))].sort(),
  languageModelSourceCount: new Set(trainingDocuments.map(item => item.sourceId)).size,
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
  indicModelSamplesBySource: {
    subwordMlp: subwordModel.training.samplesBySource["ai4bharat-indiccorp-v2-5k"] ?? 0,
    transformer: transformerModel.training.samplesBySource["ai4bharat-indiccorp-v2-5k"] ?? 0
  },
  indicModelSamplesByLanguage: Object.fromEntries(["bn", "hi", "ta", "ur"].map(language => [language, {
    subwordMlp: subwordModel.training.samplesByLocaleAndSource[language + "/" + language + "|ai4bharat-indiccorp-v2-5k"] ?? 0,
    transformer: transformerModel.training.samplesByLocaleAndSource[language + "/" + language + "|ai4bharat-indiccorp-v2-5k"] ?? 0
  }])),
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
  calibrationSelectionObjective: "lowest mean next-character cross-entropy averaged equally across 30 base languages and 97 exact variants among candidates passing a calibration-only locale-regression gate (<=20% variants regress by >0.02, no single regression >0.25, worst-decile mean regression <=0.1); unknown-target rate and accuracy are tie-breakers; held-out test is never used for selection",
  calibrationScore: selectedCandidate.score,
  calibrationByLanguage: selectedCandidate.calibrationByLanguage,
  calibrationByVariant: selectedCandidate.calibrationByVariant,
  calibrationMacroByLanguage: selectedCandidate.languageMacro,
  calibrationMacroByVariant: selectedCandidate.variantMacro,
  candidateModels: candidateResults.map(item => ({candidateId:item.candidateId,config:item.config,calibrationScore:item.score,calibrationMacroByLanguage:item.languageMacro,calibrationMacroByVariant:item.variantMacro,robustCalibration:item.robustCalibration,calibrationByVariant:item.calibrationByVariant})),
  heldOutCandidateResults,
  evaluationDocuments: heldOut.length,
  trainingCharacters: model.training.totalCharacters,
  trainingSamples: model.training.samples,
  trainingSamplesByLocale: model.training.samplesByLocale,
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
  dataSplit: "DATA-77 development=train; DATA-77 validation=calibration-only hyperparameter selection; DATA-77 test=held-out evaluation; Tatoeba, Wikisource, SHA-pinned MOT v1.11 and pinned CC0 IndicCorpV2-5K are train-only; exact text overlap with calibration/test is excluded",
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
