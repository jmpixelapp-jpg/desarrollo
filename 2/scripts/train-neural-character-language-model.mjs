import { lstat, mkdtemp, readFile, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import {
  validateNarrativeNeuralRightsReviewedExternalPackage,
  TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE
} from "../../3/dist/index.js";
import { rebalanceArea2OriginalWritingSplits } from "../../3/dist/narrative-neural-corpus-supervision.js";
import { preparePrivateNarrativeArtifactDirectory, resolvePrivateNarrativeCorpusFile } from "../../3/scripts/narrative-neural-private-storage.mjs";
import { summarizeTrainingSourceCoverage } from "./training-source-coverage.mjs";
import { main as prepareExternalTrainingCorpus } from "./prepare-external-training-corpus.mjs";
import { runWikisourcePinnedPublicSeed, DEFAULT_MANIFEST as WIKISOURCE_DEFAULT_MANIFEST } from "./run-wikisource-pinned-public-seed.mjs";
import {
  trainMultilingualByteBpeTokenizer,
  evaluateMultilingualByteBpeCoverage
} from "./multilingual-byte-bpe-tokenizer.mjs";
import {
  trainNeuralCharacterLanguageModel,
  evaluateNeuralCharacterLanguageModel,
  generateNeuralCharacterText,
  serializeNeuralCharacterLanguageModel,
  summarizeNeuralCharacterVocabularyCoverage,
  makeNeuralCharacterSamples
} from "./neural-character-language-model.mjs";
import {
  trainTinyCausalTransformer,
  evaluateTinyCausalTransformer,
  generateTinyCausalTransformerText
} from "./neural-character-transformer.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const dataDirectory = join(root, "2/data/original-written-corpus-30");
const artifactDirectory = process.env.COMPRENSION30_PRIVATE_ARTIFACT_DIR;
const externalPackagePath = process.env.COMPRENSION30_EXTERNAL_PACKAGE;

function sha256(value) { return createHash("sha256").update(value, "utf8").digest("hex"); }
async function readPrivateStagingFile(path, privateRoot, label) {
  const rootPath = resolve(privateRoot);
  const candidate = resolve(path);
  const relativePath = relative(rootPath, candidate);
  if (!relativePath || relativePath === ".." || relativePath.startsWith(".." + sep) || isAbsolute(relativePath)) {
    throw new Error(label + " debe permanecer dentro de su raíz privada temporal.");
  }
  const rootInfo = await lstat(rootPath);
  if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory() || await realpath(rootPath) !== rootPath) {
    throw new Error(label + " tiene una raíz privada no regular.");
  }
  const segments = relativePath.split(sep);
  let current = rootPath;
  for (const [index, segment] of segments.entries()) {
    current = join(current, segment);
    const info = await lstat(current);
    const final = index === segments.length - 1;
    if (info.isSymbolicLink() || (final ? !info.isFile() : !info.isDirectory())) {
      throw new Error(label + " contiene rutas no regulares o enlaces simbólicos.");
    }
  }
  if (await realpath(candidate) !== candidate) throw new Error(label + " no coincide con su ruta real.");
  return readFile(candidate, "utf8");
}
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
const tatoebaVersion = process.env.COMPRENSION30_TATOEBA_VERSION ||
  (process.env.COMPRENSION30_TATOEBA_PREPARED ? "2026-12-08" : "2026-12-09");
let tatoebaPreparedPath = process.env.COMPRENSION30_TATOEBA_PREPARED;
let tatoebaReportPath = process.env.COMPRENSION30_TATOEBA_REPORT;
let autoAcquiredTatoeba = false;
if (!tatoebaPreparedPath && !tatoebaReportPath && process.env.COMPRENSION30_SKIP_AUTO_TATOEBA !== "1") {
  // Official Tatoeba CC0 export: direct HTTPS, no API key or account secret.
  // Freshly acquire it in the ephemeral runner; never reuse a historical prepared file.
  await prepareExternalTrainingCorpus([
    "--mode", "download-tatoeba-cc0",
    "--dataset-version", tatoebaVersion,
    "--skip-profile",
    "--run-id", "neural-lm-" + tatoebaVersion.replaceAll("-", "")
  ]);
  const privateSourceDirectory = join(root, "2/.private-training-corpus/tatoeba-cc0", tatoebaVersion);
  tatoebaPreparedPath = join(privateSourceDirectory, "prepared-training.jsonl");
  tatoebaReportPath = join(privateSourceDirectory, "preparation-report.json");
  autoAcquiredTatoeba = true;
}
if (tatoebaPreparedPath || tatoebaReportPath) {
  if (!tatoebaPreparedPath || !tatoebaReportPath) throw new Error("Tatoeba requiere el preparado y su recibo agregado.");
  let preparedText, reportText;
  if (autoAcquiredTatoeba) {
    preparedText = await readPrivateStagingFile(tatoebaPreparedPath, join(root, "2/.private-training-corpus"), "Tatoeba");
    reportText = await readPrivateStagingFile(tatoebaReportPath, join(root, "2/.private-training-corpus"), "Tatoeba");
  } else {
    const preparedPath = await resolvePrivateNarrativeCorpusFile(tatoebaPreparedPath, root);
    const reportPath = await resolvePrivateNarrativeCorpusFile(tatoebaReportPath, root);
    preparedText = await readFile(preparedPath, "utf8");
    reportText = await readFile(reportPath, "utf8");
  }
  const receipt = JSON.parse(reportText);
  if (receipt.datasetId !== "tatoeba-cc0" || receipt.datasetVersion !== tatoebaVersion ||
      receipt.downloadUrl !== "https://downloads.tatoeba.org/exports/sentences_CC0.csv" ||
      receipt.finalDownloadHost !== "downloads.tatoeba.org" ||
      !Number.isSafeInteger(receipt.sourceBytes) || receipt.sourceBytes <= 0 ||
      !/^[a-f0-9]{64}$/u.test(receipt.sourceSha256 || "") ||
      !Number.isSafeInteger(receipt.acceptedDocuments) || receipt.acceptedDocuments <= 0 ||
      receipt.licenses?.["cc0-1.0"] !== receipt.acceptedDocuments ||
      receipt.audioIncluded !== false || receipt.speakerIdentifiersIncluded !== false ||
      receipt.demographicMetadataIncluded !== false || receipt.sourceTextIncludedInReport !== false ||
      receipt.trainingOnly !== true || receipt.data30InventoryEffect !== "none" || receipt.gateEffect !== "none") {
    throw new Error("El recibo Tatoeba no cumple la política de importación fresca CC0 y procedencia oficial.");
  }
  const rows = parseJsonl(preparedText, "Tatoeba CC0 preparado");
  if (rows.length !== receipt.acceptedDocuments) throw new Error("El número de filas Tatoeba no coincide con el recibo.");
  const seenTatoeba = new Set();
  for (const item of rows) {
    if (item.datasetId !== "tatoeba-cc0" || item.datasetVersion !== tatoebaVersion ||
        item.license !== "cc0-1.0" || item.languageTag !== item.baseLanguage ||
        item.languageTagWasExplicit !== false ||
        item.sourceUrl !== "https://tatoeba.org/en/sentences/show/" + item.sourceRecordId ||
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
    sourceSha256: receipt.sourceSha256, sourceBytes: receipt.sourceBytes,
    acceptedDocuments: rows.length,
    languageCount: new Set(rows.map(item => item.baseLanguage)).size,
    freshImport: true
  };
  if (autoAcquiredTatoeba) {
    await rm(join(root, "2/.private-training-corpus/tatoeba-cc0", tatoebaVersion), { recursive: true, force: true });
  }
}

let wikisourceDocuments = [];
let wikisourceMetadata = null;
if (process.env.COMPRENSION30_SKIP_AUTO_WIKISOURCE !== "1") {
  const wikisourceRoot = await mkdtemp(join(tmpdir(), "data30-wikisource-"));
  try {
    const manifest = JSON.parse(await readFile(WIKISOURCE_DEFAULT_MANIFEST, "utf8"));
    if (manifest.datasetId !== "wikimedia-wikisource" ||
        manifest.reviewPolicy !== "assistant-ai-evidence-review" ||
        manifest.reviewAssurance !== "assistant-ai-reviewed-not-human-or-legal-certification" ||
        manifest.pages?.length !== 35 ||
        new Set(manifest.pages.map(page => page.baseLanguage)).size !== 30 ||
        manifest.pages.some(page => page.languageTag !== page.baseLanguage)) {
      throw new Error("El manifiesto Wikisource no coincide con la revisión por obra aprobada para los 30 idiomas base.");
    }
    const selectedPages = [...new Map(manifest.pages.map(page => [page.baseLanguage, page])).values()]
      .sort((left, right) => left.baseLanguage.localeCompare(right.baseLanguage));
    const selectedManifest = { ...manifest, pages: selectedPages };
    if (selectedManifest.pages.length !== 30) {
      throw new Error("Wikisource debe seleccionar exactamente una página fijada por cada idioma base.");
    }
    const selectedManifestPath = join(wikisourceRoot, "wikisource-manifest.json");
    await writeFile(selectedManifestPath, JSON.stringify(selectedManifest, null, 2) + "\n", { mode: 0o600 });
    const result = await runWikisourcePinnedPublicSeed({
      manifestPath: selectedManifestPath,
      reportPath: join(wikisourceRoot, "wikisource-report.json"),
      outputRoot: wikisourceRoot,
      delayMs: 5000
    });
    const preparedPath = resolve(wikisourceRoot, result.report.output);
    const preparedText = await readPrivateStagingFile(preparedPath, wikisourceRoot, "Wikisource");
    const rows = parseJsonl(preparedText, "Wikisource CC-BY-SA preparado");
    if (rows.length !== result.report.pagesPrepared || rows.length !== selectedManifest.pages.length ||
        result.report.languageCount !== 30 || result.report.missingBaseLanguages?.length !== 0 ||
        result.report.privacy?.sourceTextIncluded !== false) {
      throw new Error("El preparado Wikisource no cubre los 30 idiomas base o viola la política de privacidad.");
    }
    const expectedPins = new Map(selectedManifest.pages.map(page => [
      "ws-" + page.sourceEdition + "-" + page.expectedPageId + "-" + page.expectedRevisionId, page
    ]));
    const seenWikisource = new Set();
    for (const item of rows) {
      const page = expectedPins.get(item.sourceRecordId);
      const allowedLicense = ["cc0-1.0", "cc-by-3.0", "cc-by-4.0", "cc-by-sa-3.0", "cc-by-sa-4.0"].includes(item.license);
      const attributionRequired = ["cc-by-3.0", "cc-by-4.0", "cc-by-sa-3.0", "cc-by-sa-4.0"].includes(item.license);
      if (!page || item.datasetId !== "wikimedia-wikisource" ||
          item.datasetVersion !== manifest.datasetVersion ||
          item.baseLanguage !== page.baseLanguage || item.languageTag !== page.languageTag ||
          item.languageTagWasExplicit !== true || item.license !== page.expectedTranscriptionLicenseId ||
          !allowedLicense || item.wikisource?.pageId !== page.expectedPageId ||
          item.wikisource?.revisionId !== page.expectedRevisionId ||
          item.wikisource?.workLicense !== "public-domain" ||
          item.wikisource?.rightsReview?.status !== "approved" ||
          item.wikisource?.rightsReview?.reviewMethod !== "assistant-ai-evidence-review" ||
          item.wikisource?.rightsReview?.reviewerReference !== "assistant-ai" ||
          item.wikisource?.rightsReview?.confidence !== "high" ||
          !/^https:\/\//u.test(item.sourceUrl || "") ||
          typeof item.text !== "string" || sha256(item.text) !== item.textSha256 ||
          item.attributionRequired !== attributionRequired ||
          (attributionRequired && (!item.attribution || item.attribution.creator !== item.creator ||
            item.attribution.title !== item.title || item.attribution.sourceUrl !== item.sourceUrl ||
            item.attribution.license !== item.license))) {
        throw new Error("Registro Wikisource no cumple pin, revisión de derechos, licencia, atribución o integridad.");
      }
      if (seenWikisource.has(item.documentId)) throw new Error("Documento Wikisource duplicado.");
      seenWikisource.add(item.documentId);
      wikisourceDocuments.push({
        text: item.text, language: item.baseLanguage, variant: item.languageTag, split: "train",
        documentId: item.documentId, sourceId: "wikimedia-wikisource"
      });
    }
    wikisourceMetadata = {
      datasetVersion: manifest.datasetVersion,
      manifestPages: manifest.pages.length,
      pagesPrepared: rows.length,
      selectedPagePolicy: "first pinned page per base language",
      languageCount: result.report.languageCount,
      byLanguage: result.report.byLanguage,
      licenseCounts: result.report.licenseCounts,
      rightsReviewPolicy: manifest.reviewPolicy,
      reviewAssurance: manifest.reviewAssurance,
      attributionRequiredDocuments: rows.filter(item => item.attributionRequired).length,
      aggregateTextSha256: sha256(rows.map(item => item.textSha256).sort().join("\n")),
      sourceTextIncludedInReport: false,
      attribution: rows.map(item => ({
        languageTag: item.languageTag, title: item.title, creator: item.creator,
        sourceUrl: item.sourceUrl, license: item.license,
        pageId: item.wikisource.pageId, revisionId: item.wikisource.revisionId
      }))
    };
  } finally {
    await rm(wikisourceRoot, { recursive: true, force: true });
  }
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
function evaluateTransformerGroups(modelToEvaluate, documents, keyFor, maxSamples) {
  const groups = new Map();
  for (const document of documents) {
    const key = keyFor(document);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(document);
  }
  return Object.fromEntries([...groups].sort((a, b) => a[0].localeCompare(b[0])).map(([key, group]) => {
    const samples = makeNeuralCharacterSamples(group, modelToEvaluate.vocabulary, {
      maxSamples, perDocumentLimit: 64, contextLength: modelToEvaluate.contextLength
    });
    return [key, evaluateTinyCausalTransformer(modelToEvaluate, samples)];
  }));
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
    learningRate: 0.035, maxSamples: 16000, perDocumentLimit: 160, seed: 30120826
  },
  {
    candidateId: "expanded-vocabulary-context-v0.3",
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 16, contextLength: 12, epochs: 2,
    learningRate: 0.03, maxSamples: 16000, perDocumentLimit: 160, seed: 30120826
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
const evaluation = evaluateNeuralCharacterLanguageModel(model, heldOut, { maxSamples: 5000, perDocumentLimit: 160 });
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
const transformerTrainingSamples = makeNeuralCharacterSamples(trainingDocuments, model.vocabulary, {
  maxSamples: model.config.maxSamples,
  perDocumentLimit: model.config.perDocumentLimit,
  contextLength: model.contextLength
});
const transformerModel = trainTinyCausalTransformer(model.vocabulary, transformerTrainingSamples, {
  contextLength: model.contextLength, modelDimension: 16, feedForwardSize: 32,
  epochs: model.config.epochs, learningRate: 0.004, seed: model.config.seed
});
if (transformerModel.training.samples !== model.training.samples ||
    JSON.stringify(transformerModel.training.samplesByLocale) !== JSON.stringify(model.training.samplesByLocale) ||
    JSON.stringify(transformerModel.training.samplesBySource) !== JSON.stringify(model.training.samplesBySource) ||
    JSON.stringify(transformerModel.training.samplesByLocaleAndSource) !== JSON.stringify(model.training.samplesByLocaleAndSource)) {
  throw new Error("El Transformer y el modelo de referencia deben recibir exactamente las mismas muestras por locale y fuente.");
}
const transformerCalibration = evaluateTinyCausalTransformer(transformerModel,
  makeNeuralCharacterSamples(calibrationDocuments, model.vocabulary, {
    maxSamples: 5000, perDocumentLimit: 160, contextLength: model.contextLength
  }));
const transformerCalibrationByLanguage = evaluateTransformerGroups(
  transformerModel, calibrationDocuments, item => item.language, 128
);
const transformerCalibrationByVariant = evaluateTransformerGroups(
  transformerModel, calibrationDocuments, item => item.variant, 64
);
const transformerCalibrationMacroByLanguage = macroEvaluation(transformerCalibrationByLanguage);
const transformerCalibrationMacroByVariant = macroEvaluation(transformerCalibrationByVariant);
const transformerCalibrationScore = {
  macroCrossEntropy: (transformerCalibrationMacroByLanguage.meanCrossEntropy +
    transformerCalibrationMacroByVariant.meanCrossEntropy) / 2,
  macroUnknownTargetRate: (transformerCalibrationMacroByLanguage.meanUnknownTargetRate +
    transformerCalibrationMacroByVariant.meanUnknownTargetRate) / 2,
  macroNextCharacterAccuracy: (transformerCalibrationMacroByLanguage.meanNextCharacterAccuracy +
    transformerCalibrationMacroByVariant.meanNextCharacterAccuracy) / 2
};
const transformerEvaluation = evaluateTinyCausalTransformer(transformerModel,
  makeNeuralCharacterSamples(heldOut, model.vocabulary, {
    maxSamples: 5000, perDocumentLimit: 160, contextLength: model.contextLength
  }));
const transformerEvaluationByLanguage = evaluateTransformerGroups(
  transformerModel, heldOut, item => item.language, 128
);
const transformerEvaluationByVariant = evaluateTransformerGroups(
  transformerModel, heldOut, item => item.variant, 64
);
const transformerMacroEvaluationByLanguage = macroEvaluation(transformerEvaluationByLanguage);
const transformerMacroEvaluationByVariant = macroEvaluation(transformerEvaluationByVariant);
const referenceMacroTestByLanguage = macroEvaluation(evaluationByLanguage);
const referenceMacroTestByVariant = macroEvaluation(evaluationByVariant);
const referenceMacroTestCrossEntropy = (referenceMacroTestByLanguage.meanCrossEntropy +
  referenceMacroTestByVariant.meanCrossEntropy) / 2;
const transformerMacroTestCrossEntropy = (transformerMacroEvaluationByLanguage.meanCrossEntropy +
  transformerMacroEvaluationByVariant.meanCrossEntropy) / 2;
const transformerGenerationChecks = expectedLanguages.map(language => {
  const source = trainingDocuments.find(item => item.language === language);
  const prefix = source ? Array.from(source.text).slice(0, 24).join("") : "";
  const generatedText = source ? generateTinyCausalTransformerText(transformerModel, prefix, {
    maxCharacters: 24, temperature: 0.85, seed: 30120826
  }) : "";
  const generatedCharacters = Math.max(0, Array.from(generatedText).length - Array.from(prefix).length);
  return { language, trained: Boolean(source), generated: generatedCharacters > 0, generatedCharacters };
});
if (!Number.isFinite(transformerEvaluation.crossEntropy) || transformerEvaluation.samples !== evaluation.samples ||
    Object.keys(transformerEvaluationByLanguage).length !== 30 ||
    Object.keys(transformerEvaluationByVariant).length !== 97 ||
    [...Object.values(transformerEvaluationByLanguage), ...Object.values(transformerEvaluationByVariant)].some(item =>
      item.samples <= 0 || !Number.isFinite(item.crossEntropy) || !Number.isFinite(item.perplexity)) ||
    transformerGenerationChecks.length !== 30 ||
    transformerGenerationChecks.some(check => !check.trained || !check.generated)) {
  throw new Error("La evaluación Transformer no cubrió 30 idiomas y 97 variantes con métricas finitas y generación válida.");
}
const transformerExperiment = {
  status: "experimental-candidate-evaluated-not-selected",
  architecture: transformerModel.architecture,
  parameterCount: transformerModel.parameterCount,
  modelDimension: transformerModel.modelDimension,
  feedForwardSize: transformerModel.feedForwardSize,
  contextLength: transformerModel.contextLength,
  trainingConfig: transformerModel.config,
  trainingSamples: transformerModel.training.samples,
  trainingSamplesByLocale: transformerModel.training.samplesByLocale,
  trainingSamplesBySource: transformerModel.training.samplesBySource,
  trainingLossByEpoch: transformerModel.training.lossByEpoch,
  calibration: transformerCalibration,
  calibrationByLanguage: transformerCalibrationByLanguage,
  calibrationByVariant: transformerCalibrationByVariant,
  calibrationMacroByLanguage: transformerCalibrationMacroByLanguage,
  calibrationMacroByVariant: transformerCalibrationMacroByVariant,
  calibrationScore: transformerCalibrationScore,
  referenceCalibrationScore: selectedCandidate.score,
  calibrationCrossEntropyDeltaVsReference: transformerCalibrationScore.macroCrossEntropy -
    selectedCandidate.score.macroCrossEntropy,
  evaluation: transformerEvaluation,
  evaluationByLanguage: transformerEvaluationByLanguage,
  evaluationByVariant: transformerEvaluationByVariant,
  macroEvaluationByLanguage: transformerMacroEvaluationByLanguage,
  macroEvaluationByVariant: transformerMacroEvaluationByVariant,
  testComparisonVsReference: {
    crossEntropyDelta: transformerEvaluation.crossEntropy - evaluation.crossEntropy,
    perplexityDelta: transformerEvaluation.perplexity - evaluation.perplexity,
    nextCharacterAccuracyDelta: transformerEvaluation.nextCharacterAccuracy - evaluation.nextCharacterAccuracy,
    macroCrossEntropyDelta: transformerMacroTestCrossEntropy - referenceMacroTestCrossEntropy
  },
  generationChecks: transformerGenerationChecks,
  selectionPolicy: "same train/calibration/test splits, same locale/source sample set, same seed and epochs; calibration is reported, test is evaluated once; the Unicode-character RNN remains the reference until a separate review approves a reproducible improvement"
};
function macroByteBpeEvaluation(byLocale) {
  const values = Object.values(byLocale);
  return {
    exactLocalePairs: values.length,
    meanBytesPerToken: values.reduce((sum, item) => sum + item.bytesPerToken, 0) / Math.max(1, values.length),
    meanTokensPerCodePoint: values.reduce((sum, item) => sum + item.tokensPerCodePoint, 0) / Math.max(1, values.length),
    meanByteFallbackRate: values.reduce((sum, item) => sum + item.byteFallbackRate, 0) / Math.max(1, values.length)
  };
}
const byteBpeCandidates = [];
for (const maxMerges of [64, 256]) {
  const tokenizer = trainMultilingualByteBpeTokenizer(trainingDocuments, {
    maxMerges, minPairFrequency: 2, maxBytesPerLocale: 16384, maxBytesPerDocument: 16384
  });
  const calibrationByLocale = evaluateMultilingualByteBpeCoverage(tokenizer, calibrationDocuments);
  if (Object.keys(calibrationByLocale).length !== 97 ||
      Object.values(calibrationByLocale).some(item => item.tokens <= 0 ||
        item.byteFallbackRate < 0 || item.byteFallbackRate > 1)) {
    throw new Error("La calibración byte-BPE debe cubrir las 97 variantes con respaldo de bytes válido.");
  }
  byteBpeCandidates.push({
    maxMerges, tokenizer, calibrationByLocale,
    calibrationMacro: macroByteBpeEvaluation(calibrationByLocale)
  });
}
byteBpeCandidates.sort((left, right) =>
  left.calibrationMacro.meanTokensPerCodePoint - right.calibrationMacro.meanTokensPerCodePoint ||
  left.calibrationMacro.meanByteFallbackRate - right.calibrationMacro.meanByteFallbackRate ||
  right.calibrationMacro.meanBytesPerToken - left.calibrationMacro.meanBytesPerToken ||
  left.maxMerges - right.maxMerges
);
const selectedByteBpeCandidate = byteBpeCandidates[0];
const byteBpeTokenizer = selectedByteBpeCandidate.tokenizer;
const byteBpeEvaluationByLocale = evaluateMultilingualByteBpeCoverage(byteBpeTokenizer, heldOut);
if (Object.keys(byteBpeEvaluationByLocale).length !== 97 ||
    Object.values(byteBpeEvaluationByLocale).some(item => item.tokens <= 0 ||
      item.byteFallbackRate < 0 || item.byteFallbackRate > 1)) {
  throw new Error("El test byte-BPE debe cubrir las 97 variantes con respaldo de bytes válido.");
}
const byteBpeTokenizerExperiment = {
  tokenizerId: byteBpeTokenizer.tokenizerId,
  algorithm: byteBpeTokenizer.algorithm,
  byteFallback: byteBpeTokenizer.byteFallback,
  vocabularySize: byteBpeTokenizer.vocabularySize,
  selectedMaxMerges: selectedByteBpeCandidate.maxMerges,
  mergesLearned: byteBpeTokenizer.training.mergesLearned,
  trainingLocalePairs: byteBpeTokenizer.training.localeCount,
  trainingBytesByLocale: byteBpeTokenizer.training.bytesByLocale,
  trainingBytesByLocaleAndSource: byteBpeTokenizer.training.bytesByLocaleAndSource,
  candidates: byteBpeCandidates.map(item => ({
    maxMerges: item.maxMerges,
    vocabularySize: item.tokenizer.vocabularySize,
    mergesLearned: item.tokenizer.training.mergesLearned,
    calibrationMacro: item.calibrationMacro
  })),
  selectedCalibrationMacro: selectedByteBpeCandidate.calibrationMacro,
  evaluationByLocale: byteBpeEvaluationByLocale,
  evaluationMacro: macroByteBpeEvaluation(byteBpeEvaluationByLocale),
  selectionPolicy: "calibration-only selection by tokens per code point, byte fallback rate, then bytes per token; held-out test evaluated only for selected tokenizer",
  modelIntegration: "tokenizer-only experiment; neural model remains Unicode-codepoint baseline"
};
const trainingSourceCoverage = summarizeTrainingSourceCoverage(trainingDocuments);
const report = {
  status: "trained-and-evaluated-experimental-autoregressive-model",
  trainingSourceCoverage,
  tokenizerExperiment: byteBpeTokenizerExperiment,
  transformerExperiment,
  modelVersion: model.version,
  architecture: model.architecture,
  trainingDocuments: trainingDocuments.length,
  projectOriginalTrainingDocuments: ownedTraining.length,
  externalTrainingExamples: externalExamples.length,
  tatoebaTrainingDocuments: tatoebaDocuments.length,
  wikisourceTrainingDocuments: wikisourceDocuments.length,
  wikisourceLanguageCount: wikisourceMetadata?.languageCount ?? 0,
  wikisourceMetadata,
  tatoebaLanguageCount: tatoebaMetadata?.languageCount ?? 0,
  tatoebaDatasetVersion: tatoebaMetadata?.datasetVersion ?? null,
  tatoebaFreshImport: tatoebaMetadata?.freshImport ?? false,
  tatoebaSourceBytes: tatoebaMetadata?.sourceBytes ?? 0,
  tatoebaLicense: tatoebaMetadata?.license ?? null,
  tatoebaSourceSha256: tatoebaMetadata?.sourceSha256 ?? null,
  externalUniqueTextDocuments: externalDocuments.length,
  externalSources: [...new Set([...(tatoebaDocuments.length > 0 ? ["tatoeba-cc0"] : []), ...(wikisourceDocuments.length > 0 ? ["wikimedia-wikisource"] : []), ...externalDocuments.map(item => item.sourceId)])].sort(),
  externalSourceCount: new Set([...(tatoebaDocuments.length > 0 ? ["tatoeba-cc0"] : []), ...(wikisourceDocuments.length > 0 ? ["wikimedia-wikisource"] : []), ...externalDocuments.map(item => item.sourceId)]).size,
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
  trainingSamplesBySource: model.training.samplesBySource,
  trainingSamplesByLocaleAndSource: model.training.samplesByLocaleAndSource,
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
