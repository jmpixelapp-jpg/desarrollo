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
import { validateTatoebaCc0TrainingReceipt, validateTatoebaCc0TrainingRows } from "./tatoeba-neural-training-receipt.mjs";
import { validateWikisourceNeuralTrainingRows, createWikisourceNeuralTrainingSegments } from "./wikisource-neural-training-receipt.mjs";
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
const wikisourcePreparedPath = process.env.COMPRENSION30_WIKISOURCE_PREPARED;
const wikisourceReportPath = process.env.COMPRENSION30_WIKISOURCE_REPORT;
if (tatoebaPreparedPath || tatoebaReportPath) {
  if (!tatoebaPreparedPath || !tatoebaReportPath) throw new Error("Tatoeba requiere el preparado y su recibo agregado.");
  const preparedPath = await resolvePrivateNarrativeCorpusFile(tatoebaPreparedPath, root);
  const reportPath = await resolvePrivateNarrativeCorpusFile(tatoebaReportPath, root);
  const receipt = JSON.parse(await readFile(reportPath, "utf8"));
  const receiptMetadata = validateTatoebaCc0TrainingReceipt(receipt);
  const rows = parseJsonl(await readFile(preparedPath, "utf8"), "Tatoeba CC0 preparado");
  const validatedRows = validateTatoebaCc0TrainingRows(
    rows, receipt, TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE
  );
  if (validatedRows.acceptedDocuments !== receiptMetadata.acceptedDocuments) {
    throw new Error("La validación de filas Tatoeba no coincide con el recibo de descarga.");
  }
  for (const item of rows) {
    tatoebaDocuments.push({
      text: item.text, language: item.baseLanguage, variant: item.languageTag, split: "train",
      documentId: item.documentId, sourceId: "tatoeba-cc0", sampleLimit: 8
    });
  }
  tatoebaMetadata = {
    datasetVersion: receiptMetadata.datasetVersion,
    license: receiptMetadata.license,
    sourceSha256: receiptMetadata.sourceSha256,
    acceptedDocuments: validatedRows.acceptedDocuments,
    languageCount: validatedRows.languageCount,
    representedBaseLanguages: validatedRows.representedBaseLanguages
  };
}


let wikisourceDocuments = [];
let wikisourceMetadata = null;
if (wikisourcePreparedPath || wikisourceReportPath) {
  if (!wikisourcePreparedPath || !wikisourceReportPath) {
    throw new Error("Wikisource requiere el preparado privado y su recibo de adquisición.");
  }
  const preparedPath = await resolvePrivateNarrativeCorpusFile(wikisourcePreparedPath, root);
  const reportPath = await resolvePrivateNarrativeCorpusFile(wikisourceReportPath, root);
  const preparedText = await readFile(preparedPath, "utf8");
  const receipt = JSON.parse(await readFile(reportPath, "utf8"));
  const rows = parseJsonl(preparedText, "Wikisource revisado preparado");
  const validated = validateWikisourceNeuralTrainingRows(
    rows, receipt, TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE
  );
  wikisourceDocuments = createWikisourceNeuralTrainingSegments(rows, {
    maxCodePointsPerSegment: 2048,
    maxSegmentsPerWork: 4,
    sampleLimit: 96
  });
  if (!wikisourceDocuments.length ||
      new Set(wikisourceDocuments.map(item => item.language)).size !== 30 ||
      new Set(wikisourceDocuments.map(item => item.variant)).size < 30) {
    throw new Error("Wikisource no generó segmentos train para los 30 idiomas base revisados.");
  }
  wikisourceMetadata = {
    ...validated,
    preparedSha256: sha256(preparedText),
    trainingSegments: wikisourceDocuments.length,
    maxCodePointsPerSegment: 2048,
    maxSegmentsPerWork: 4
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
const trainingDocuments = [...ownedTraining, ...tatoebaDocuments, ...wikisourceDocuments, ...externalDocuments];

const outputDirectory = await preparePrivateNarrativeArtifactDirectory(artifactDirectory, root);

// Train the tokenizer only on training partitions and cap every exact locale equally.
const tokenizerTrainingDocuments = selectBalancedTokenizerDocuments(trainingDocuments, {
  // Reuse the full per-language budget already admitted for BPE training.
  // This improves script/variant representation without letting large languages dominate.
  maxPerLanguage: 160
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

const subwordTrainingDocumentCapPerLanguage = 160;
const subwordTrainingDocuments = selectBalancedTokenizerDocuments(trainingDocuments, {
  maxPerLanguage: subwordTrainingDocumentCapPerLanguage
});
const subwordTrainingLanguages = new Set(subwordTrainingDocuments.map(item => item.language));
const subwordTrainingVariants = new Set(subwordTrainingDocuments.map(item => item.variant));
if (subwordTrainingLanguages.size !== 30 || subwordTrainingVariants.size !== 97) {
  throw new Error("El entrenamiento subléxico debe conservar cobertura de 30 idiomas y 97 variantes.");
}
const subwordModel = trainNeuralSubwordLanguageModel(subwordTokenizer, subwordTrainingDocuments, {
  embeddingSize: 8, hiddenSize: 16, contextLength: 4, epochs: 3,
  learningRate: 0.025, maxSamples: 5000, perDocumentLimit: 12,
  perLocaleSampleLimit: 64, seed: 30121026
});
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
  learningRate: 0.015, maxSamples: 5000, perDocumentLimit: 12,
  perLocaleSampleLimit: 64, seed: 30121026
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
for (const [label, candidateModel] of [["BPE-MLP", subwordModel], ["Transformer", transformerModel]]) {
  if (wikisourceDocuments.length > 0 &&
      !(candidateModel.training.samplesBySource?.["wikimedia-wikisource"] > 0)) {
    throw new Error("Las obras Wikisource revisadas no aportaron muestras al candidato " + label + ".");
  }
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
  trainingSamplesByLanguage: transformerModel.training.samplesByLanguage,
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
  trainingSamplesByLanguage: subwordModel.training.samplesByLanguage,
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


function evaluateBpeCandidate(modelToEvaluate, kind, seed) {
  const isTransformer = kind === "transformer";
  const evaluateGroups = isTransformer
    ? evaluateNeuralSubwordTransformerGroups
    : evaluateNeuralSubwordLanguageModelGroups;
  const evaluateOverall = isTransformer
    ? evaluateNeuralSubwordTransformer
    : evaluateNeuralSubwordLanguageModel;
  const generate = isTransformer
    ? generateNeuralSubwordTransformerText
    : generateNeuralSubwordText;
  const calibrationByLanguage = evaluateGroups(
    subwordTokenizer, modelToEvaluate, calibrationDocuments, item => item.language,
    { maxSamplesPerGroup: 256, perDocumentLimit: 8 }
  );
  const calibrationByVariant = evaluateGroups(
    subwordTokenizer, modelToEvaluate, calibrationDocuments, item => item.variant,
    { maxSamplesPerGroup: 128, perDocumentLimit: 8 }
  );
  const heldOutByLanguage = evaluateGroups(
    subwordTokenizer, modelToEvaluate, heldOut, item => item.language,
    { maxSamplesPerGroup: 256, perDocumentLimit: 8 }
  );
  const heldOutByVariant = evaluateGroups(
    subwordTokenizer, modelToEvaluate, heldOut, item => item.variant,
    { maxSamplesPerGroup: 128, perDocumentLimit: 8 }
  );
  const evaluation = evaluateOverall(subwordTokenizer, modelToEvaluate, heldOut, {
    maxSamples: 5000, perDocumentLimit: 8, perLocaleSampleLimit: 64
  });
  const generationChecks = expectedLanguages.map(language => {
    const source = subwordTrainingDocuments.find(item => item.language === language);
    const prefix = source ? Array.from(source.text).slice(0, 32).join("") : "";
    const generatedText = source ? generate(subwordTokenizer, modelToEvaluate, prefix, {
      maxTokens: 24, temperature: 0.85, seed
    }) : "";
    const generatedTokens = source
      ? encodeMultilingualSubwordText(subwordTokenizer, generatedText.slice(prefix.length), {
          addSpecialTokens: false
        }).length
      : 0;
    return { language, trained: Boolean(source), generatedTokens };
  });
  if (Object.keys(calibrationByLanguage).length !== 30 ||
      Object.keys(calibrationByVariant).length !== 97 ||
      Object.keys(heldOutByLanguage).length !== 30 ||
      Object.keys(heldOutByVariant).length !== 97 ||
      generationChecks.length !== 30 ||
      generationChecks.some(item => !item.trained || item.generatedTokens <= 0) ||
      evaluation.samples <= 0 || !Number.isFinite(evaluation.perplexity)) {
    throw new Error(kind + " context-length candidate did not complete 30/97 calibration, held-out evaluation and generation.");
  }
  return { calibrationByLanguage, calibrationByVariant, heldOutByLanguage, heldOutByVariant, evaluation, generationChecks };
}

const subwordContext8Model = trainNeuralSubwordLanguageModel(subwordTokenizer, subwordTrainingDocuments, {
  embeddingSize: 8, hiddenSize: 16, contextLength: 8, epochs: 3,
  learningRate: 0.025, maxSamples: 5000, perDocumentLimit: 12,
  perLocaleSampleLimit: 64, seed: 30121028
});
const subwordContext8Evaluation = evaluateBpeCandidate(subwordContext8Model, "mlp", 30121028);
const transformerContext8Model = trainNeuralSubwordTransformer(subwordTokenizer, subwordTrainingDocuments, {
  embeddingSize: 8, hiddenSize: 16, contextLength: 8, epochs: 3,
  learningRate: 0.015, maxSamples: 5000, perDocumentLimit: 12,
  perLocaleSampleLimit: 64, seed: 30121029
});
const transformerContext8Evaluation = evaluateBpeCandidate(transformerContext8Model, "transformer", 30121029);
for (const [label, candidateModel] of [
  ["BPE-MLP-context4", subwordModel],
  ["Transformer-context4", transformerModel],
  ["BPE-MLP-context8", subwordContext8Model],
  ["Transformer-context8", transformerContext8Model]
]) {
  if (tatoebaDocuments.length > 0 &&
      !(candidateModel.training.samplesBySource?.["tatoeba-cc0"] > 0)) {
    throw new Error("Tatoeba CC0 no aportó muestras al candidato " + label + ".");
  }
  if (wikisourceDocuments.length > 0 &&
      !(candidateModel.training.samplesBySource?.["wikimedia-wikisource"] > 0)) {
    throw new Error("Las obras Wikisource revisadas no aportaron muestras al candidato " + label + ".");
  }
}
const subwordContext8TrainingEvidence = {
  status: "trained-and-evaluated-experimental-bpe-neural-model",
  modelVersion: subwordContext8Model.version,
  architecture: subwordContext8Model.architecture,
  tokenizerVersion: subwordContext8Model.tokenizerVersion,
  trainingDocuments: subwordContext8Model.training.documents,
  trainingDocumentCapPerLanguage: subwordTrainingDocumentCapPerLanguage,
  trainingSamples: subwordContext8Model.training.samples,
  trainingSamplesBySource: subwordContext8Model.training.samplesBySource,
  trainingSamplesByLocale: subwordContext8Model.training.samplesByLocale,
  trainingSamplesByLocaleAndSource: subwordContext8Model.training.samplesByLocaleAndSource,
  trainingSamplesByLanguage: subwordContext8Model.training.samplesByLanguage,
  trainingLanguages: subwordContext8Model.training.languages.length,
  trainingVariants: subwordContext8Model.training.variants.length,
  config: subwordContext8Model.config,
  lossByEpoch: subwordContext8Model.training.lossByEpoch,
  evaluation: subwordContext8Evaluation.evaluation,
  calibrationByLanguage: subwordContext8Evaluation.calibrationByLanguage,
  calibrationByVariant: subwordContext8Evaluation.calibrationByVariant,
  heldOutByLanguage: subwordContext8Evaluation.heldOutByLanguage,
  heldOutByVariant: subwordContext8Evaluation.heldOutByVariant,
  generationChecks: subwordContext8Evaluation.generationChecks,
  selectedForProduction: false
};
const transformerContext8TrainingEvidence = {
  status: "trained-and-evaluated-experimental-bpe-transformer",
  modelVersion: transformerContext8Model.version,
  architecture: transformerContext8Model.architecture,
  tokenizerVersion: transformerContext8Model.tokenizerVersion,
  trainingDocuments: transformerContext8Model.training.documents,
  trainingDocumentCapPerLanguage: subwordTrainingDocumentCapPerLanguage,
  trainingSamples: transformerContext8Model.training.samples,
  trainingSamplesBySource: transformerContext8Model.training.samplesBySource,
  trainingSamplesByLocale: transformerContext8Model.training.samplesByLocale,
  trainingSamplesByLocaleAndSource: transformerContext8Model.training.samplesByLocaleAndSource,
  trainingSamplesByLanguage: transformerContext8Model.training.samplesByLanguage,
  trainingLanguages: transformerContext8Model.training.languages.length,
  trainingVariants: transformerContext8Model.training.variants.length,
  config: transformerContext8Model.config,
  lossByEpoch: transformerContext8Model.training.lossByEpoch,
  evaluation: transformerContext8Evaluation.evaluation,
  calibrationByLanguage: transformerContext8Evaluation.calibrationByLanguage,
  calibrationByVariant: transformerContext8Evaluation.calibrationByVariant,
  heldOutByLanguage: transformerContext8Evaluation.heldOutByLanguage,
  heldOutByVariant: transformerContext8Evaluation.heldOutByVariant,
  generationChecks: transformerContext8Evaluation.generationChecks,
  selectedForProduction: false
};

const subwordMlpMacroCalibrationByLanguage = subwordMacro(subwordCalibrationByLanguage);
const subwordMlpMacroCalibrationByVariant = subwordMacro(subwordCalibrationByVariant);
const transformerMacroCalibrationByLanguage = subwordMacro(transformerCalibrationByLanguage);
const transformerMacroCalibrationByVariant = subwordMacro(transformerCalibrationByVariant);
const subwordMlpContext8MacroCalibrationByLanguage = subwordMacro(subwordContext8Evaluation.calibrationByLanguage);
const subwordMlpContext8MacroCalibrationByVariant = subwordMacro(subwordContext8Evaluation.calibrationByVariant);
const transformerContext8MacroCalibrationByLanguage = subwordMacro(transformerContext8Evaluation.calibrationByLanguage);
const transformerContext8MacroCalibrationByVariant = subwordMacro(transformerContext8Evaluation.calibrationByVariant);

const candidateDefinitions = [
  {
    candidateId: "bpe-mlp-context4", kind: "mlp", contextLength: 4,
    model: subwordModel, calibrationByLanguage: subwordCalibrationByLanguage,
    calibrationByVariant: subwordCalibrationByVariant
  },
  {
    candidateId: "bpe-transformer-context4", kind: "transformer", contextLength: 4,
    model: transformerModel, calibrationByLanguage: transformerCalibrationByLanguage,
    calibrationByVariant: transformerCalibrationByVariant
  },
  {
    candidateId: "bpe-mlp-context8", kind: "mlp", contextLength: 8,
    model: subwordContext8Model,
    calibrationByLanguage: subwordContext8Evaluation.calibrationByLanguage,
    calibrationByVariant: subwordContext8Evaluation.calibrationByVariant
  },
  {
    candidateId: "bpe-transformer-context8", kind: "transformer", contextLength: 8,
    model: transformerContext8Model,
    calibrationByLanguage: transformerContext8Evaluation.calibrationByLanguage,
    calibrationByVariant: transformerContext8Evaluation.calibrationByVariant
  }
];
for (const candidate of candidateDefinitions) {
  if (Object.keys(candidate.calibrationByLanguage).length !== 30 ||
      Object.keys(candidate.calibrationByVariant).length !== 97 ||
      [...Object.values(candidate.calibrationByLanguage), ...Object.values(candidate.calibrationByVariant)].some(metric =>
        metric.samples <= 0 || !Number.isFinite(metric.crossEntropy) || !Number.isFinite(metric.perplexity) ||
        !Number.isFinite(metric.nextTokenAccuracy))) {
    throw new Error(candidate.candidateId + " no completó calibración finita en los 30 idiomas y 97 variantes.");
  }
}
const bpeBaselineCandidate = candidateDefinitions[0];
const bpeBaselineVariantLoss = bpeBaselineCandidate.calibrationByVariant;
const bpeBaselineWorstCount = Math.max(1, Math.ceil(Object.keys(bpeBaselineVariantLoss).length * 0.1));
const bpeBaselineWorstDecile = Object.values(bpeBaselineVariantLoss)
  .map(metric => metric.crossEntropy).sort((a, b) => b - a).slice(0, bpeBaselineWorstCount)
  .reduce((sum, value) => sum + value, 0) / bpeBaselineWorstCount;
const bpeCandidateResults = candidateDefinitions.map(candidate => {
  const languageMacro = subwordMacro(candidate.calibrationByLanguage);
  const variantMacro = subwordMacro(candidate.calibrationByVariant);
  const deltas = Object.entries(candidate.calibrationByVariant).map(([variant, metric]) =>
    metric.crossEntropy - bpeBaselineVariantLoss[variant].crossEntropy);
  const regressions = deltas.filter(delta => delta > 0.02);
  const worstDecile = Object.values(candidate.calibrationByVariant)
    .map(metric => metric.crossEntropy).sort((a, b) => b - a).slice(0, bpeBaselineWorstCount)
    .reduce((sum, value) => sum + value, 0) / bpeBaselineWorstCount;
  const regressionRate = regressions.length / Math.max(1, deltas.length);
  const maxRegression = Math.max(0, ...deltas);
  const robustEligible = candidate.candidateId === bpeBaselineCandidate.candidateId ||
    (regressionRate <= 0.2 && maxRegression <= 0.25 && worstDecile <= bpeBaselineWorstDecile + 0.1);
  return {
    candidateId: candidate.candidateId,
    kind: candidate.kind,
    contextLength: candidate.contextLength,
    calibrationScore: (languageMacro.meanCrossEntropy + variantMacro.meanCrossEntropy) / 2,
    macroByLanguage: languageMacro,
    macroByVariant: variantMacro,
    variantRegressionCountVsBaseline: regressions.length,
    variantRegressionRateVsBaseline: regressionRate,
    maxVariantRegressionVsBaseline: maxRegression,
    worstDecileCrossEntropy: worstDecile,
    baselineWorstDecileCrossEntropy: bpeBaselineWorstDecile,
    robustEligible
  };
});
const commonSampleModels = candidateDefinitions.map(item => item.model);
const referenceSamples = commonSampleModels[0].training;
const sameSampleBudgetVerified = commonSampleModels.every(model =>
  model.training.samples === referenceSamples.samples &&
  JSON.stringify(model.training.samplesBySource) === JSON.stringify(referenceSamples.samplesBySource) &&
  JSON.stringify(model.training.samplesByLocale) === JSON.stringify(referenceSamples.samplesByLocale) &&
  JSON.stringify(model.training.samplesByLocaleAndSource) === JSON.stringify(referenceSamples.samplesByLocaleAndSource) &&
  JSON.stringify(model.training.samplesByLanguage) === JSON.stringify(referenceSamples.samplesByLanguage)
);
const balancedBaseLanguageTraining = Object.keys(referenceSamples.samplesByLanguage ?? {}).length === 30 &&
  new Set(Object.values(referenceSamples.samplesByLanguage ?? {})).size === 1 &&
  Object.values(referenceSamples.samplesByLanguage ?? {}).every(count => Number.isSafeInteger(count) && count > 0) &&
  commonSampleModels.every(model => JSON.stringify(model.training.samplesByLanguage) ===
    JSON.stringify(referenceSamples.samplesByLanguage));
const completeLocaleTrainingCoverage = commonSampleModels.every(model =>
  Object.keys(model.training.samplesByLocale).length === 97 &&
  Object.values(model.training.samplesByLocale).every(count => count > 0) &&
  model.training.languages.length === 30 &&
  model.training.variants.length === 97
);
const selectedBpeCandidateResult = bpeCandidateResults
  .filter(item => item.robustEligible)
  .sort((left, right) =>
    left.calibrationScore - right.calibrationScore ||
    left.macroByLanguage.meanUnknownTargetRate - right.macroByLanguage.meanUnknownTargetRate ||
    right.macroByLanguage.meanNextTokenAccuracy - left.macroByLanguage.meanNextTokenAccuracy ||
    left.candidateId.localeCompare(right.candidateId)
  )[0];
if (!selectedBpeCandidateResult) throw new Error("No hay un candidato BPE que supere el gate robusto.");
const selectedBpeCandidateId = selectedBpeCandidateResult.candidateId;
const subwordCandidateSelection = {
  objective: "lowest equal-weight mean calibration cross-entropy over 30 languages and 97 exact variants among BPE-MLP/Transformer candidates at context lengths 4 and 8; candidate must pass a per-variant regression gate against BPE-MLP context 4; held-out test is never used for selection",
  commonTrainingSamples: referenceSamples.samples,
  commonSourceSamples: referenceSamples.samplesBySource,
  commonLocaleSourceSamples: referenceSamples.samplesByLocaleAndSource,
  samplesByBaseLanguage: referenceSamples.samplesByLanguage,
  equalSamplesPerBaseLanguage: balancedBaseLanguageTraining,
  sameSampleBudgetVerified,
  completeLocaleTrainingCoverage,
  gates: {
    maxAllowedVariantRegressionRate: 0.2,
    maxAllowedSingleVariantRegression: 0.25,
    maxAllowedWorstDecileRegression: 0.1
  },
  bpeMlp: {
    candidateId: "bpe-mlp-context4",
    calibrationScore: bpeCandidateResults.find(item => item.candidateId === "bpe-mlp-context4").calibrationScore,
    macroByLanguage: subwordMlpMacroCalibrationByLanguage,
    macroByVariant: subwordMlpMacroCalibrationByVariant
  },
  transformer: {
    candidateId: "bpe-transformer-context4",
    calibrationScore: bpeCandidateResults.find(item => item.candidateId === "bpe-transformer-context4").calibrationScore,
    macroByLanguage: transformerMacroCalibrationByLanguage,
    macroByVariant: transformerMacroCalibrationByVariant
  },
  bpeMlpContext8: {
    candidateId: "bpe-mlp-context8",
    calibrationScore: bpeCandidateResults.find(item => item.candidateId === "bpe-mlp-context8").calibrationScore,
    macroByLanguage: subwordMlpContext8MacroCalibrationByLanguage,
    macroByVariant: subwordMlpContext8MacroCalibrationByVariant
  },
  transformerContext8: {
    candidateId: "bpe-transformer-context8",
    calibrationScore: bpeCandidateResults.find(item => item.candidateId === "bpe-transformer-context8").calibrationScore,
    macroByLanguage: transformerContext8MacroCalibrationByLanguage,
    macroByVariant: transformerContext8MacroCalibrationByVariant
  },
  candidates: bpeCandidateResults,
  selectedCandidateId: selectedBpeCandidateId,
  selectedCandidateCalibrationScore: selectedBpeCandidateResult.calibrationScore,
  selectedForProduction: false
};
if (!sameSampleBudgetVerified || !balancedBaseLanguageTraining || !completeLocaleTrainingCoverage ||
    bpeCandidateResults.length !== 4 ||
    bpeCandidateResults.some(item =>
      !Number.isFinite(item.calibrationScore) ||
      !Number.isFinite(item.variantRegressionRateVsBaseline) ||
      !Number.isFinite(item.maxVariantRegressionVsBaseline)
    )) {
  throw new Error("La comparación 4/8 de BPE-MLP y Transformer requiere muestras comunes y cobertura de calibración 30/97.");
}
const selectedCandidateModel = candidateDefinitions.find(item => item.candidateId === selectedBpeCandidateId);
const selectedBpeCheckpoint = selectedCandidateModel.kind === "transformer"
  ? serializeNeuralSubwordTransformer(selectedCandidateModel.model)
  : serializeNeuralSubwordLanguageModel(selectedCandidateModel.model);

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
    learningRate: 0.035, maxSamples: 24000, perDocumentLimit: 96, perLocaleSampleLimit: 256, seed: 30120826
  },
  {
    candidateId: "lower-rate-third-epoch-v0.4",
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 16, contextLength: 8, epochs: 3,
    learningRate: 0.025, maxSamples: 24000, perDocumentLimit: 96, perLocaleSampleLimit: 256, seed: 30120826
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
if (wikisourceDocuments.length > 0 && !sampledSourceIds.has("wikimedia-wikisource")) {
  throw new Error("Las obras Wikisource revisadas fueron admitidas pero no aportaron muestras al entrenamiento del LM.");
}
if (externalDocuments.length > 0 && !sampledSourceIds.has("wikimedia-wikisource")) {
  throw new Error("Wikisource fue admitido pero no aportó ninguna muestra al entrenamiento del LM.");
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
const externalTrainingSourceIds = [...new Set([
  ...(tatoebaDocuments.length > 0 ? ["tatoeba-cc0"] : []),
  ...(wikisourceDocuments.length > 0 ? ["wikimedia-wikisource"] : []),
  ...externalDocuments.map(item => item.sourceId)
])].sort();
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
  wikisourceTrainingDocuments: wikisourceMetadata?.acceptedWorks ?? 0,
  wikisourceTrainingSegments: wikisourceDocuments.length,
  wikisourceLanguageCount: wikisourceMetadata?.representedBaseLanguageCount ?? 0,
  wikisourceDatasetVersion: wikisourceMetadata?.datasetVersion ?? null,
  wikisourceLicenseCounts: wikisourceMetadata?.licenseCounts ?? {},
  wikisourcePreparedSha256: wikisourceMetadata?.preparedSha256 ?? null,
  wikisourceExactTags: wikisourceMetadata?.representedExactTags ?? [],
  wikisourceSegmenting: wikisourceMetadata ? { maxCodePointsPerSegment: wikisourceMetadata.maxCodePointsPerSegment, maxSegmentsPerWork: wikisourceMetadata.maxSegmentsPerWork } : null,
  externalUniqueTextDocuments: externalDocuments.length,
  externalSources: externalTrainingSourceIds,
  externalSourceCount: externalTrainingSourceIds.length,
  calibrationDocuments: calibrationDocuments.length,
  calibrationLocalePairs,
  selectedHyperparameters: selectedCandidate.config,
  tokenizerVersion: subwordTokenizer.version,
  subwordNeuralModel: subwordTrainingEvidence,
  subwordTransformer: transformerTrainingEvidence,
  subwordContext8NeuralModel: subwordContext8TrainingEvidence,
  subwordContext8Transformer: transformerContext8TrainingEvidence,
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
  trainingSamplesByLanguage: model.training.samplesByLanguage,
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
  dataSplit: "DATA-77 development=train; DATA-77 validation=calibration-only hyperparameter selection; DATA-77 test=held-out evaluation; external rights-reviewed data=train-only",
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
