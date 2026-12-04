#!/usr/bin/env node
import { assertExternalCorpusOperationDisabled } from "./external-corpus-policy.mjs";
/**
 * Complete private workflow: acquire, audit, manifest, verify, then train
 * a hashed Unicode character n-gram profile. This is not a neural LM.
 */
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  parsePreparationOptions,
  preparePrivateExternalTrainingData
} from "./prepare-private-external-training-data.mjs";
import {
  parseCharacterNgramTrainingOptions,
  trainCharacterNgramProfiles
} from "./train-character-ngram-profiles.mjs";
import {
  parseExternalCorpusQualityOptions,
  auditExternalCorpusQuality
} from "./audit-external-corpus-quality.mjs";

export async function prepareAndTrainExternalCorpusProfiles(options, dependencies = {}) {
  const prepare = dependencies.preparePrivateExternalTrainingData ?? preparePrivateExternalTrainingData;
  const train = dependencies.trainCharacterNgramProfiles ?? trainCharacterNgramProfiles;

  const preparation = await prepare(options, {
    fetchImpl: dependencies.fetchImpl,
    capturedAt: dependencies.capturedAt,
    registryPath: dependencies.registryPath,
    requestTimeoutMs: dependencies.requestTimeoutMs,
    retryBudgetMs: dependencies.retryBudgetMs,
    onLanguageStart: dependencies.onLanguageStart,
    onPageComplete: dependencies.onPageComplete,
    onLanguageComplete: dependencies.onLanguageComplete
  });

  if (preparation.status === "help") {
    return Object.freeze({
      status: "help",
      usage: usageText(),
      preparation,
      quality: null,
      training: null,
      trainingExecuted: false
    });
  }

  if (preparation.status === "dry-run") {
    return Object.freeze({
      status: "dry-run",
      preparation,
      quality: null,
      training: null,
      trainingExecuted: false
    });
  }

  if (preparation.status !== "prepared-and-reader-verified" ||
      !preparation.manifest?.path ||
      !preparation.reader ||
      preparation.reader.recordsRead !== preparation.manifest.totalRecords ||
      preparation.reader.sha256 !== preparation.manifest.sha256) {
    return Object.freeze({
      status: "blocked-before-training",
      preparation,
      quality: null,
      training: null,
      trainingExecuted: false
    });
  }

  const qualityOptions = parseExternalCorpusQualityOptions([
    "--manifest=" + preparation.manifest.path,
    ...(options.overwrite || options.resume || options.reuseExistingTatoeba ? ["--overwrite"] : [])
  ]);
  const runQualityAudit = dependencies.auditExternalCorpusQuality ?? auditExternalCorpusQuality;
  const quality = await runQualityAudit(qualityOptions, {
    registryPath: dependencies.registryPath
  });

  if (quality.status !== "analyzed" ||
      quality.recordsAnalyzed !== preparation.reader.recordsRead ||
      quality.manifestSha256 !== preparation.manifest.sha256) {
    return Object.freeze({
      status: "blocked-before-training",
      preparation,
      quality,
      training: null,
      trainingExecuted: false
    });
  }

  const trainingOptions = parseCharacterNgramTrainingOptions([
    "--manifest=" + preparation.manifest.path,
    ...(Number.isSafeInteger(options.evaluationHoldoutPercent) && options.evaluationHoldoutPercent > 0
      ? ["--holdout-percent=" + options.evaluationHoldoutPercent]
      : []),
    ...(options.overwrite || options.resume || options.reuseExistingTatoeba ? ["--overwrite"] : [])
  ]);
  const training = await train(trainingOptions, {
    consumeExternalTrainingRecords: dependencies.consumeExternalTrainingRecords,
    registryPath: dependencies.registryPath,
    onTrainingProgress: dependencies.onTrainingProgress
  });

  if (training.status !== "trained" ||
      training.manifestSha256 !== preparation.manifest.sha256 ||
      training.readerRecordsVerified !== preparation.reader.recordsRead ||
      training.recordsUsedForTraining + (training.heldOutEvaluation?.recordsEvaluated ?? 0) !== preparation.reader.recordsRead ||
      training.modelSha256 === undefined ||
      !/^[a-f0-9]{64}$/u.test(training.modelSha256) ||
      training.neuralModelTrained !== false) {
    throw new Error("El entrenador no confirmó una lectura íntegra y completa del manifiesto preparado.");
  }

  const languagesTrained = Object.keys(training.recordsByLanguage ?? {}).length;
  const targetLanguageCount = preparation.acquisition?.targetLanguages ?? 30;
  const requestedCoverageComplete = languagesTrained === targetLanguageCount &&
    Object.values(training.recordsByLanguage).every((count) => count > 0);
  const full30LanguageCoverage = requestedCoverageComplete && targetLanguageCount === 30;
  const recordsPerLanguage = Object.values(training.recordsByLanguage ?? {})
    .filter((count) => Number.isSafeInteger(count) && count > 0)
    .sort((left, right) => left - right);
  const totalRecordsUsed = recordsPerLanguage.reduce((sum, count) => sum + count, 0);
  const medianRecordsPerLanguage = recordsPerLanguage.length === 0
    ? null
    : recordsPerLanguage.length % 2 === 0
      ? (recordsPerLanguage[recordsPerLanguage.length / 2 - 1] +
          recordsPerLanguage[recordsPerLanguage.length / 2]) / 2
      : recordsPerLanguage[Math.floor(recordsPerLanguage.length / 2)];
  const languagesAtLeast = (minimum) =>
    recordsPerLanguage.filter((count) => count >= minimum).length;
  const recordVolume = {
    minimumPerLanguage: recordsPerLanguage.length > 0 ? recordsPerLanguage[0] : null,
    medianPerLanguage: medianRecordsPerLanguage,
    maximumPerLanguage: recordsPerLanguage.length > 0
      ? recordsPerLanguage[recordsPerLanguage.length - 1]
      : null,
    averagePerLanguage: recordsPerLanguage.length > 0
      ? Math.round((totalRecordsUsed / recordsPerLanguage.length) * 100) / 100
      : null,
    languagesAtLeast100: languagesAtLeast(100),
    languagesAtLeast1000: languagesAtLeast(1000),
    languagesAtLeast2000: languagesAtLeast(2000),
    languagesAtLeast4000: languagesAtLeast(4000),
    note: "descriptive volume bands only; not linguistic acceptance thresholds"
  };
  const status = full30LanguageCoverage
    ? "prepared-and-trained"
    : requestedCoverageComplete
      ? "prepared-and-trained-requested-languages"
      : "prepared-and-trained-with-coverage-gaps";

  return Object.freeze({
    status,
    preparation,
    quality,
    training,
    coverage: {
      targetLanguages: targetLanguageCount,
      languagesTrained,
      requestedCoverageComplete,
      full30LanguageCoverage,
      recordVolume,
      recordsByLanguage: training.recordsByLanguage
    },
    trainingExecuted: true,
    neuralModelTrained: false,
    modelKind: "statistical-character-ngram-profile"
  });
}

export function usageText() {
  return [
    "Adquisición privada + auditoría + entrenamiento de perfiles Unicode (no es un LLM):",
    "  npm run prepare:and-train:external-profiles --prefix 1 -- --languages=all --max-per-language=4000",
    "Opciones de adquisición: --languages=all|códigos, --max-per-language=N, --page-size=N,",
    "  --delay-ms=N, --cc0-only, --overwrite, --resume, --output-root=RUTA, --dry-run, --help",
    "La auditoría de calidad por idioma es obligatoria antes de entrenar.",
    "Corpus, manifiesto, informe y perfil quedan en almacenamiento privado excluido de Git o fuera del repositorio.",
    "No imprime transcripciones; entrena solo perfiles estadísticos de n-gramas de caracteres."
  ].join("\n");
}

async function main() {
  const options = parsePreparationOptions(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(usageText() + "\n");
    return;
  }
  assertExternalCorpusOperationDisabled("prepare-and-train-external-corpus-profiles.mjs");
  const result = await prepareAndTrainExternalCorpusProfiles(options, {
    onLanguageStart: (progress) => process.stderr.write(JSON.stringify(progress) + "\n"),
    onPageComplete: (progress) => process.stderr.write(JSON.stringify(progress) + "\n"),
    onLanguageComplete: (progress) => process.stderr.write(JSON.stringify(progress) + "\n"),
    onTrainingProgress: (progress) => process.stderr.write(JSON.stringify(progress) + "\n")
  });
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  if (!["dry-run", "prepared-and-trained", "prepared-and-trained-requested-languages", "prepared-and-trained-with-coverage-gaps"].includes(result.status)) {
    process.exitCode = 1;
  }
}

const isMain = process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  main().catch((error) => {
    process.stderr.write(JSON.stringify({
      code: error?.code ?? "external-corpus-profile-training-error",
      message: String(error?.message ?? error)
    }) + "\n");
    process.exitCode = 1;
  });
}
