#!/usr/bin/env node
/**
 * DATA-30 private MASSIVE 1.1 pipeline.
 * Acquires the approved public release, then trains the BIO slot model from
 * the exact private staging produced by that acquisition. No secrets required.
 */
import { chmod, lstat, mkdir, realpath } from "node:fs/promises";
import { dirname, join, resolve, sep, relative, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { acquireMassive11 } from "./acquire-massive-1.1-auxiliary.mjs";
import { trainMassiveSlotHead } from "./train-massive-slot-neural-head.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const runId = process.env.AREA2_MASSIVE_RUN_ID || "manual-" + new Date().toISOString().replace(/[:.]/gu, "-");
if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/u.test(runId)) {
  throw new TypeError("AREA2_MASSIVE_RUN_ID solo admite letras, números, punto, guion y guion bajo.");
}
const defaultRoot = resolve(HERE, "../.private-training-corpus/massive-1.1/runs", runId);
const outputRoot = resolve(process.env.AREA2_MASSIVE_PRIVATE_ROOT || defaultRoot);
const epochs = Number(process.env.AREA2_MASSIVE_SLOT_EPOCHS || 2);
const learningRate = Number(process.env.AREA2_MASSIVE_SLOT_LEARNING_RATE || 0.035);
const maxTrainTokensPerLocale = Number(process.env.AREA2_MASSIVE_SLOT_TOKENS_PER_LOCALE || 16000);

function invariant(value, message) {
  if (!value) throw new Error("DATA-30 MASSIVE pipeline: " + message);
}
function within(root, path) {
  const rel = relative(root, path);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
}

invariant(Number.isInteger(epochs) && epochs >= 1 && epochs <= 3,
  "AREA2_MASSIVE_SLOT_EPOCHS debe estar entre 1 y 3.");
invariant(Number.isFinite(learningRate) && learningRate > 0 && learningRate <= 0.15,
  "AREA2_MASSIVE_SLOT_LEARNING_RATE fuera de rango.");
invariant(Number.isInteger(maxTrainTokensPerLocale) &&
  maxTrainTokensPerLocale >= 100 && maxTrainTokensPerLocale <= 100000,
"AREA2_MASSIVE_SLOT_TOKENS_PER_LOCALE debe estar entre 100 y 100000.");

await mkdir(outputRoot, { recursive: true, mode: 0o700 });
const rootInfo = await lstat(outputRoot);
invariant(rootInfo.isDirectory() && !rootInfo.isSymbolicLink(),
  "el workspace privado debe ser un directorio real, no un enlace simbólico.");
if (process.platform !== "win32") {
  await chmod(outputRoot, 0o700);
}
const privateRoot = await realpath(outputRoot);
invariant(within(privateRoot, resolve(privateRoot, "prepared-intent-slot-training.jsonl")),
  "el feed preparado debe permanecer dentro del workspace privado.");

const acquisition = await acquireMassive11({ outputRoot: privateRoot });
invariant(acquisition.status === "real-public-source-acquired-private-training-staging" &&
  acquisition.license === "CC-BY-4.0" && acquisition.datasetVersion === "1.1" &&
  acquisition.targetExactLocaleCount === 29 && acquisition.targetBaseLanguageCount === 28,
"la adquisición no produjo el release MASSIVE autorizado con el alcance esperado.");

const training = await trainMassiveSlotHead({
  inputPath: join(privateRoot, "prepared-intent-slot-training.jsonl"),
  outputRoot: privateRoot,
  epochs,
  learningRate,
  maxTrainTokensPerLocale
});
const report = training.report;
process.stdout.write(JSON.stringify({
  status: report.status,
  runId,
  dataset: {
    datasetId: report.sourceDataset,
    version: report.sourceVersion,
    license: report.sourceLicense,
    archiveSha256: report.sourceArchiveSha256,
    preparedFeedSha256: report.preparedFeedSha256,
    documents: report.sourceDocuments,
    exactLocales: report.localeCount,
    baseLanguages: report.baseLanguageCount,
    slotTypes: report.slotTypeCount
  },
  training: {
    documents: report.training.documents,
    availableTokens: report.training.tokens,
    selectedTokens: report.training.selectedTokens,
    selectedPositiveTokens: report.training.selectedPositiveTokens,
    selectedOutsideTokens: report.training.selectedOutsideTokens,
    selectedTokensByLocale: Object.keys(report.training.selectedTokensByLocale || {}).length,
    samplingStrategy: report.trainingSelection.strategy,
    maxTokensPerLocale: report.trainingSelection.maxTokensPerLocale,
    epochsCompleted: report.epochsCompleted,
    bestEpoch: report.bestEpoch
  },
  validation: {
    entityMicroF1: report.validationMetrics.f1,
    macroSlotF1: report.validationMetrics.macroSlotF1,
    tokenAccuracy: report.validationMetrics.tokenAccuracy,
    crossEntropy: report.validationMetrics.crossEntropy
  },
  heldOutTest: {
    entityMicroF1: report.testMetrics.f1,
    macroSlotF1: report.testMetrics.macroSlotF1,
    tokenAccuracy: report.testMetrics.tokenAccuracy,
    crossEntropy: report.testMetrics.crossEntropy,
    localesEvaluated: report.evaluatedLocaleCount,
    baseLanguagesEvaluated: report.evaluatedBaseLanguageCount
  },
  baselineAllO: report.allOutsideTokenBaseline,
  modelSha256: report.modelSha256,
  artifactsStayPrivate: true,
  rawTextPublished: false,
  humanGold: false,
  productionEligible: false
}, null, 2) + "\n");
