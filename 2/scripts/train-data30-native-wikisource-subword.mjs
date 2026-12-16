#!/usr/bin/env node
/**
 * DATA-30 native external-feed experiment.
 * Mixes the pinned CC0 IndicCorpV2 subset with the owned DATA-30 train split
 * directly in the Area 2 BPE MLP/Transformer optimizers. No Area 3 imports.
 * External records remain train-only; held-out evaluation uses owned test data.
 */
import { chmod, mkdir, realpath, lstat, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, isAbsolute, relative, resolve, sep, join } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { loadData30OriginalDocuments, rebalanceData30OriginalWritingSplits } from "./train-data30-neural-motor.mjs";
import { prepareIndicCorpV2TrainingCorpus } from "./prepare-indiccorp-v2-training-corpus.mjs";
import { admitNativeWikisourceTrainingRecords } from "./wikisource-native-training-intake.mjs";
import { trainMultilingualSubwordTokenizer } from "./multilingual-subword-tokenizer.mjs";
import {
  trainNeuralSubwordLanguageModel, evaluateNeuralSubwordLanguageModel,
  trainNeuralSubwordTransformer, evaluateNeuralSubwordTransformer,
  evaluateNeuralSubwordTransformerGroups, serializeNeuralSubwordLanguageModel,
  serializeNeuralSubwordTransformer
} from "./neural-subword-language-model.mjs";
import { createNeuralTrainingCheckpointStore } from "./neural-training-checkpoint-store.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../..");
const SOURCE_ID = "ai4bharat-indiccorp-v2-5k";
const DATASET_VERSION = "cc702752758fc4ee2c62ce0bdd1e7a0acbb8b0eb";
const TREE_SHA = "ba983aa616ed26c2e59691043ad01b3cdb429e2f";
const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");
const invariant = (value, message) => { if (!value) throw new Error("DATA-30 native multi-source feed: " + message); };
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

export async function runData30NativeWikisourceTraining({ outputDirectory, trainingOptions = {},
  wikisourcePreparedPath = process.env.DATA30_WIKISOURCE_PREPARED,
  wikisourceManifestPath = process.env.DATA30_WIKISOURCE_MANIFEST } = {}) {
  const targets = await loadArea2SourceCorpusTargetCatalog();
  const owned = await loadData30OriginalDocuments({ root: ROOT, targetCatalog: targets });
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

  let indicCorpReport = null;
  let externalTrain = [];
  try {
    const external = await prepareIndicCorpV2TrainingCorpus({ maxDocumentsPerLanguage: 1024 });
    invariant(external.report.datasetVersion === DATASET_VERSION &&
      external.report.sourceTreeSha === TREE_SHA && external.report.license === "cc0-1.0",
    "el manifiesto de IndicCorpV2 no coincide con el pin CC0 aprobado.");
    invariant(external.documents.length >= 512, "la adquisición externa produjo menos de 512 documentos.");
    externalTrain = external.documents.map(row => ({
      text: row.text.normalize("NFC"), language: row.language, variant: row.variant,
      split: "train", documentId: row.documentId, sourceId: SOURCE_ID,
      sourceVersion: DATASET_VERSION, sourceLicense: "cc0-1.0",
      sourceRecordId: row.sourceRecordId, sourceSha256: row.textSha256
    }));
    indicCorpReport = external.report;
    invariant(new Set(externalTrain.map(row => row.language)).size === 4,
      "IndicCorpV2 debe conservar exactamente sus cuatro idiomas admitidos.");
  } catch (error) {
    externalTrain = [];
    indicCorpReport = null;
    if (!wikisourcePreparedPath) throw error;
    process.stderr.write("DATA-30 source warning: IndicCorpV2 unavailable; continue with admitted Wikisource. " +
      String(error?.message ?? error) + "\n");
  }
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
  const train = [...ownedTrain, ...externalTrain, ...wikisourceTrain];
  invariant(externalTrain.length + wikisourceTrain.length > 0,
    "ninguna fuente externa autorizada produjo documentos para el optimizador.");
  invariant(new Set(train.map(row => row.documentId)).size === train.length,
    "hay identificadores de documento duplicados entre fuentes.");

  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 768, maxMergeOperations: 128, minPairFrequency: 2,
    ...(trainingOptions.tokenizer ?? {})
  });
  invariant(tokenizer.training.observedLanguages.length === 30,
    "el tokenizador no observó los 30 idiomas base.");
  const common = {
    embeddingSize: 8, hiddenSize: 16, contextLength: 4, epochs: 2,
    maxSamples: 2400, perDocumentLimit: 20, perLocaleSampleLimit: 48,
    perLanguageSampleLimit: 120, ...(trainingOptions.model ?? {}), balanceSourceFamilies: true
  };
  const mlp = trainNeuralSubwordLanguageModel(tokenizer, train, {
    ...common, learningRate: 0.025, seed: 30121511
  });
  const transformer = trainNeuralSubwordTransformer(tokenizer, train, {
    ...common, learningRate: 0.015, seed: 30121512
  });
  for (const [name, model] of [["MLP", mlp], ["Transformer", transformer]]) {
    invariant(model.training.samples >= 100, name + " no alcanzó 100 muestras reales de optimizador.");
    invariant((model.training.samplesBySourceFamily?.["licensed-external"] ?? 0) > 0,
      name + " no registró consumo de la familia externa licenciada.");
    if (externalTrain.length > 0) invariant(
      (model.training.samplesBySource?.[SOURCE_ID] ?? 0) > 0,
      name + " no consumió muestras IndicCorpV2."
    );
    if (wikisourceTrain.length > 0) invariant(
      (model.training.samplesBySource?.["wikimedia-wikisource"] ?? 0) > 0,
      name + " no consumió muestras Wikisource en el optimizador."
    );
  }

  const mlpHeldOut = evaluateNeuralSubwordLanguageModel(tokenizer, mlp, ownedTest, {
    maxSamples: 6000, perDocumentLimit: 8, perLocaleSampleLimit: 64, perLanguageSampleLimit: 300
  });
  const transformerHeldOut = evaluateNeuralSubwordTransformer(tokenizer, transformer, ownedTest, {
    maxSamples: 6000, perDocumentLimit: 8, perLocaleSampleLimit: 64, perLanguageSampleLimit: 300
  });
  const byLanguage = evaluateNeuralSubwordTransformerGroups(tokenizer, transformer, ownedTest,
    row => row.language, { maxSamplesPerGroup: 128, perDocumentLimit: 8 });
  const byVariant = evaluateNeuralSubwordTransformerGroups(tokenizer, transformer, ownedTest,
    row => row.variant, { maxSamplesPerGroup: 64, perDocumentLimit: 8 });
  invariant(Object.keys(byLanguage).length === 30 && Object.keys(byVariant).length === 97,
    "la evaluación held-out propia no cubre los 30 idiomas y 97 variantes.");

  const output = await privateOutput(outputDirectory);
  const store = createNeuralTrainingCheckpointStore(output);
  const tokenizerText = JSON.stringify(tokenizer);
  await writeFile(join(output, "data30-native-multisource-tokenizer.json"), tokenizerText + "\n", { mode: 0o600 });
  store.save("data30-native-multisource-subword-mlp", JSON.parse(serializeNeuralSubwordLanguageModel(mlp)));
  store.save("data30-native-multisource-subword-transformer", JSON.parse(serializeNeuralSubwordTransformer(transformer)));
  const report = {
    schemaVersion: "1.0.0",
    runId: "DATA30-NATIVE-MULTISOURCE-SUBWORD-" + new Date().toISOString(),
    status: "experimental-native-area2-multisource-trained-and-held-out-evaluated",
    architectureScope: "DATA-30 native BPE MLP and Transformer; no Area 3 imports or bridge",
    source: indicCorpReport ? {
      datasetId: SOURCE_ID, datasetVersion: DATASET_VERSION, sourceTreeSha: TREE_SHA,
      license: "cc0-1.0", integrityVerification: indicCorpReport.integrityVerification,
      preparedDocuments: externalTrain.length,
      preparedDocumentsByLanguage: indicCorpReport.trainingDocumentsPreparedByLanguage,
      trainOnly: true, rawTextPublished: false, documentIdsPublished: false
    } : null,
    additionalSources: wikisourceAdmission ? [{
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
    }] : [],
    ownedCorpus: { trainDocuments: ownedTrain.length, heldOutDocuments: ownedTest.length,
      humanAuthored: false, goldEvaluation: false },
    combinedTrainingInputDocuments: train.length,
    optimizerConsumption: {
      mlp: { samples: mlp.training.samples, samplesBySource: mlp.training.samplesBySource,
        samplesBySourceFamily: mlp.training.samplesBySourceFamily,
        samplesByLanguage: mlp.training.samplesByLanguage },
      transformer: { samples: transformer.training.samples, samplesBySource: transformer.training.samplesBySource,
        samplesBySourceFamily: transformer.training.samplesBySourceFamily,
        samplesByLanguage: transformer.training.samplesByLanguage }
    },
    heldOutEvaluation: { source: "project-owned-test-split-only", externalExamplesUsed: 0,
      mlp: mlpHeldOut, transformer: transformerHeldOut,
      transformerByLanguage: byLanguage, transformerByVariant: byVariant },
    training: { epochs: common.epochs, sourceFamilyBalancing: true,
      strategy: transformer.training.samplingStrategy },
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
      evaluatedLanguages: Object.keys(result.report.heldOutEvaluation.transformerByLanguage).length,
      evaluatedVariants: Object.keys(result.report.heldOutEvaluation.transformerByVariant).length },
    humanGold: false, comprehensionProven: false, productionEligible: false }, null, 2) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { process.stderr.write(String(error?.stack ?? error) + "\n"); process.exitCode = 1; });
}
