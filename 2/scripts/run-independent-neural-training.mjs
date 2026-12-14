#!/usr/bin/env node
/**
 * DATA-30 independent-source acquisition and neural training coordinator.
 *
 * Each public source has its own admission result. A source failure omits only
 * that source; available sources continue to the same DATA-77 train/calibration/
 * held-out evaluation split. Private source text and model artifacts stay in 2/.
 */
import { spawn } from "node:child_process";
import { access, chmod, lstat, mkdir, readFile, realpath, stat, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { isTatoebaFreshRetrievalDate } from "./external-training-source-policy.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const AREA2_ROOT = resolve(HERE, "..");
export const REPOSITORY_ROOT = resolve(AREA2_ROOT, "..");
export const PRIVATE_ROOT = resolve(AREA2_ROOT, ".private-training-corpus");
export const WIKISOURCE_MANIFEST_PATH = resolve(
  AREA2_ROOT, "data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json"
);
const EXTERNAL_PREPARER = join(HERE, "prepare-external-training-corpus.mjs");
const WIKISOURCE_RUNNER = join(HERE, "run-wikisource-pinned-public-seed.mjs");
const WIKISOURCE_PACKAGER = join(HERE, "build-wikisource-neural-training-package.mjs");
const NEURAL_TRAINER = join(HERE, "train-neural-character-language-model.mjs");
const EXPECTED_LANGUAGES = 30;
const EXPECTED_VARIANTS = 97;
const INDIC_LANGUAGES = ["bn", "hi", "ta", "ur"];
const MODEL_ARTIFACTS = [
  "data30-multilingual-subword-tokenizer.json",
  "data30-neural-subword-language-model.json",
  "data30-neural-subword-transformer.json",
  "data30-best-bpe-neural-model.json",
  "comprension30-neural-char-lm.json",
  "comprension30-neural-char-lm-report.json"
];

function invariant(value, message) {
  if (!value) throw new Error("DATA-30 independent-source training: " + message);
}

export function validateDatasetVersion(value) {
  invariant(typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/u.test(value),
    "dataset-version debe ser una fecha UTC YYYY-MM-DD.");
  const parsed = Date.parse(value + "T00:00:00.000Z");
  invariant(Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === value,
    "dataset-version no es una fecha ISO real.");
  return value;
}

export function validateTatoebaTrainingReceipt(receipt, preparedBytes) {
  invariant(receipt && receipt.datasetId === "tatoeba-cc0" &&
    typeof receipt.datasetVersion === "string" &&
    validateDatasetVersion(receipt.datasetVersion) === receipt.datasetVersion &&
    isTatoebaFreshRetrievalDate(receipt.datasetVersion),
    "recibo Tatoeba sin identificador o fecha de recuperación reciente.");
  invariant(Number.isSafeInteger(receipt.acceptedDocuments) && receipt.acceptedDocuments > 0,
    "Tatoeba no preparó documentos elegibles.");
  invariant(receipt.licenses?.["cc0-1.0"] === receipt.acceptedDocuments,
    "no todos los documentos Tatoeba declaran CC0-1.0.");
  invariant(typeof receipt.sourceSha256 === "string" && /^[a-f0-9]{64}$/u.test(receipt.sourceSha256),
    "Tatoeba no conserva SHA-256 del export fuente.");
  invariant(receipt.trainingOnly === true && receipt.sourceTextIncludedInReport === false &&
    receipt.audioIncluded === false && receipt.speakerIdentifiersIncluded === false,
    "el recibo Tatoeba no respeta el alcance train-only y la privacidad.");
  invariant(Number.isSafeInteger(preparedBytes) && preparedBytes > 0,
    "el JSONL Tatoeba preparado está vacío.");
  invariant(Number.isSafeInteger(receipt.languageCount) &&
    receipt.languageCount > 0 && receipt.languageCount <= EXPECTED_LANGUAGES,
    "el conteo de idiomas Tatoeba no es válido.");
  return Object.freeze({
    datasetVersion: receipt.datasetVersion,
    acceptedDocuments: receipt.acceptedDocuments,
    languageCount: receipt.languageCount,
    sourceSha256: receipt.sourceSha256,
    preparedBytes
  });
}

export function validateWikisourceTrainingReceipt(report, manifest, preparedBytes) {
  invariant(report && report.status === "prepared-external-candidates-not-independent-rights-certification",
    "Wikisource no terminó la preparación con el estado esperado.");
  invariant(manifest && manifest.datasetId === "wikimedia-wikisource" &&
    Array.isArray(manifest.pages) && manifest.pages.length > 0,
    "manifiesto Wikisource no válido.");
  const expectedByLanguage = {};
  for (const page of manifest.pages) {
    invariant(typeof page?.baseLanguage === "string" && page.baseLanguage.length > 0,
      "manifiesto Wikisource con idioma vacío.");
    expectedByLanguage[page.baseLanguage] = (expectedByLanguage[page.baseLanguage] ?? 0) + 1;
  }
  invariant(report.pagesPrepared === manifest.pages.length &&
    report.languageCount === Object.keys(expectedByLanguage).length,
    "el informe Wikisource no concilia páginas e idiomas.");
  for (const [language, count] of Object.entries(expectedByLanguage)) {
    invariant(report.byLanguage?.[language] === count,
      "Wikisource no concilia el conteo del idioma " + language + ".");
  }
  invariant(report.privacy?.sourceTextIncluded === false &&
    report.privacy?.individualDocumentIdsIncluded === false &&
    report.privacy?.individualHashesIncluded === false,
    "el informe agregado Wikisource contiene material privado.");
  invariant(Number.isSafeInteger(preparedBytes) && preparedBytes > 0,
    "el JSONL Wikisource preparado está vacío.");
  return Object.freeze({
    datasetVersion: manifest.datasetVersion,
    pagesPrepared: report.pagesPrepared,
    languageCount: report.languageCount,
    byLanguage: { ...report.byLanguage },
    licenseCounts: { ...report.licenseCounts },
    preparedBytes
  });
}

export function validateNeuralTrainingReport(report, { expectedSources = [] } = {}) {
  invariant(report?.status === "trained-and-evaluated-experimental-autoregressive-model",
    "el entrenador no terminó con un recibo neuronal experimental.");
  invariant(Number.isSafeInteger(report.trainingDocuments) && report.trainingDocuments > 0 &&
    Number.isSafeInteger(report.trainingSamples) && report.trainingSamples > 0,
    "el optimizador no consumió documentos y muestras.");
  invariant(report.calibrationLocalePairs === EXPECTED_VARIANTS &&
    report.evaluationLocalePairs === EXPECTED_VARIANTS &&
    Object.keys(report.calibrationByLanguage ?? {}).length === EXPECTED_LANGUAGES &&
    Object.keys(report.calibrationByVariant ?? {}).length === EXPECTED_VARIANTS &&
    Object.keys(report.evaluationByLanguage ?? {}).length === EXPECTED_LANGUAGES &&
    Object.keys(report.evaluationByVariant ?? {}).length === EXPECTED_VARIANTS,
    "la calibración y el holdout no cubren 30 idiomas y 97 variantes.");
  invariant(Number.isSafeInteger(report.evaluation?.samples) && report.evaluation.samples > 0 &&
    Number.isFinite(report.evaluation?.perplexity) &&
    Number.isFinite(report.evaluation?.bitsPerByte) &&
    Number.isFinite(report.evaluation?.crossEntropy) &&
    Number.isSafeInteger(report.evaluation?.targetUtf8Bytes) && report.evaluation.targetUtf8Bytes > 0,
    "las métricas held-out no son finitas o no tienen muestras.");
  invariant(Array.isArray(report.generationChecks) &&
    report.generationChecks.length === EXPECTED_LANGUAGES &&
    report.generationChecks.every(item => item.trained === true && item.generated === true),
    "la generación no fue comprobada en los 30 idiomas.");
  invariant(report.humanGold === false && report.productionEligible === false &&
    report.rawTextPublished === false,
    "el recibo no conserva sus límites de evaluación y publicación.");
  const samplesBySource = report.trainingSamplesBySource ?? {};
  for (const sourceId of expectedSources) {
    invariant(Number.isSafeInteger(samplesBySource[sourceId]) && samplesBySource[sourceId] > 0,
      "la fuente " + sourceId + " fue preparada pero no consumida por el optimizador.");
  }
  if (report.indicTrainingDocuments > 0) {
    invariant(report.indicTrainingStatus === "prepared-train-only" &&
      report.indicLanguageCount === INDIC_LANGUAGES.length,
      "IndicCorpV2 no conserva su estado de preparación y sus cuatro idiomas.");
    for (const modelName of ["characterLm", "subwordMlp", "transformer"]) {
      invariant(Number.isSafeInteger(report.indicModelSamplesBySource?.[modelName]) &&
        report.indicModelSamplesBySource[modelName] > 0,
        "IndicCorpV2 no aportó muestras al modelo " + modelName + ".");
      for (const language of INDIC_LANGUAGES) {
        invariant(Number.isSafeInteger(report.indicModelSamplesByLanguage?.[language]?.[modelName]) &&
          report.indicModelSamplesByLanguage[language][modelName] > 0,
          "IndicCorpV2 no aportó muestras de " + language + " al modelo " + modelName + ".");
      }
    }
  }
  if (report.indicTrainingStatus === "skipped-optional-source-gate") {
    invariant(report.indicTrainingDocuments === 0 &&
      Number.isSafeInteger(report.indicTrainingFailureErrorName?.length) &&
      report.indicTrainingFailureErrorName.length > 0,
      "el fallo opcional de IndicCorpV2 no quedó registrado de forma segura.");
  }
  return Object.freeze({
    trainingDocuments: report.trainingDocuments,
    trainingSamples: report.trainingSamples,
    trainingSamplesBySource: { ...samplesBySource },
    calibrationLocalePairs: report.calibrationLocalePairs,
    evaluationLocalePairs: report.evaluationLocalePairs,
    heldOutSamples: report.evaluation.samples,
    heldOutPerplexity: report.evaluation.perplexity,
    heldOutBitsPerByte: report.evaluation.bitsPerByte,
    generationLanguages: report.generationChecks.length,
    indicTrainingStatus: report.indicTrainingStatus ?? "unknown"
  });
}

function isWithin(root, target) {
  const path = relative(root, target);
  return path === "" || (path !== ".." && !path.startsWith(".." + sep));
}

async function ensurePrivateDirectory(directory) {
  const absolute = resolve(directory);
  await mkdir(absolute, { recursive: true, mode: 0o700 });
  const info = await lstat(absolute);
  invariant(info.isDirectory() && !info.isSymbolicLink(),
    "el staging debe ser una carpeta real, no un enlace simbólico.");
  await chmod(absolute, 0o700);
  const canonical = await realpath(absolute);
  invariant(canonical === absolute, "el staging privado resuelve fuera de su ruta.");
  return canonical;
}

function errorSummary(error) {
  return {
    errorName: typeof error?.name === "string" &&
      /^[A-Za-z][A-Za-z0-9]{0,39}$/u.test(error.name) ? error.name : "Error",
    errorCode: typeof error?.code === "string" &&
      /^[A-Z0-9_]{1,24}$/u.test(error.code) ? error.code : null,
    exitCode: Number.isSafeInteger(error?.exitCode) ? error.exitCode : null
  };
}


async function pathExists(path) {
  try {
    await access(path);
    return true;
  } catch (error) {
    if (error?.code === "ENOENT") return false;
    throw error;
  }
}

function runExternalProcess(command, args, { cwd = REPOSITORY_ROOT, env = process.env } = {}) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(command, args, { cwd, env, stdio: ["ignore", "ignore", "ignore"] });
    let settled = false;
    const rejectOnce = error => {
      if (settled) return;
      settled = true;
      rejectPromise(error);
    };
    child.once("error", error => rejectOnce(error));
    child.once("close", (exitCode, signal) => {
      if (settled) return;
      settled = true;
      if (exitCode === 0) resolvePromise({ exitCode: 0 });
      else {
        const error = new Error("El proceso de preparación de DATA-30 terminó sin éxito.");
        error.name = "SubprocessError";
        error.code = "SUBPROCESS_EXIT";
        error.exitCode = Number.isSafeInteger(exitCode) ? exitCode : null;
        error.signal = typeof signal === "string" ? signal : null;
        rejectPromise(error);
      }
    });
  });
}

export async function ensureTrainingPrerequisites({
  runProcess = runExternalProcess,
  environment = process.env
} = {}) {
  if (!(await pathExists(join(AREA2_ROOT, "node_modules")))) {
    await runProcess("npm", [
      "install", "--prefix", "2", "--no-package-lock", "--no-audit", "--no-fund"
    ], { cwd: REPOSITORY_ROOT, env: environment });
  }
  if (!(await pathExists(join(REPOSITORY_ROOT, "3/node_modules")))) {
    await runProcess("npm", [
      "install", "--prefix", "3", "--no-package-lock", "--no-audit", "--no-fund"
    ], { cwd: REPOSITORY_ROOT, env: environment });
  }
  if (!(await pathExists(join(REPOSITORY_ROOT, "3/dist/index.js")))) {
    await runProcess("npm", ["run", "build", "--prefix", "3"], {
      cwd: REPOSITORY_ROOT, env: environment
    });
  }
  return Object.freeze({ area2DependenciesReady: true, area3ContractsBuilt: true });
}

function runNodeScript(scriptPath, args, { cwd = REPOSITORY_ROOT, env = process.env } = {}) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(process.execPath, [scriptPath, ...args], {
      cwd, env, stdio: ["ignore", "ignore", "ignore"]
    });
    let settled = false;
    const rejectOnce = error => {
      if (settled) return;
      settled = true;
      rejectPromise(error);
    };
    child.once("error", error => rejectOnce(error));
    child.once("close", (exitCode, signal) => {
      if (settled) return;
      settled = true;
      if (exitCode === 0) {
        resolvePromise({ exitCode: 0 });
      } else {
        const error = new Error("El subproceso DATA-30 terminó sin éxito.");
        error.name = "SubprocessError";
        error.code = "SUBPROCESS_EXIT";
        error.exitCode = Number.isSafeInteger(exitCode) ? exitCode : null;
        error.signal = typeof signal === "string" ? signal : null;
        rejectPromise(error);
      }
    });
  });
}

async function acquireTatoeba({ datasetVersion, privateRoot, runCommand = runNodeScript }) {
  const commandEnvironment = {
    ...process.env,
    AREA2_EXTERNAL_TRAINING_PRIVATE_ROOT: privateRoot
  };
  await runCommand(EXTERNAL_PREPARER, [
    "--mode", "download-tatoeba-cc0",
    "--dataset-version", datasetVersion,
    "--skip-profile"
  ], { cwd: REPOSITORY_ROOT, env: commandEnvironment });
  const releaseDirectory = join(privateRoot, "tatoeba-cc0", datasetVersion);
  const preparedPath = join(releaseDirectory, "prepared-training.jsonl");
  const reportPath = join(releaseDirectory, "preparation-report.json");
  const [receiptText, preparedInfo] = await Promise.all([
    readFile(reportPath, "utf8"),
    stat(preparedPath)
  ]);
  const receipt = JSON.parse(receiptText);
  const summary = validateTatoebaTrainingReceipt(receipt, preparedInfo.size);
  invariant(summary.datasetVersion === datasetVersion,
    "el release Tatoeba preparado no coincide con la fecha de esta ejecución.");
  return { preparedPath, reportPath, receipt, summary };
}

async function acquireWikisource({ privateRoot, runDirectory, runCommand = runNodeScript }) {
  const manifest = JSON.parse(await readFile(WIKISOURCE_MANIFEST_PATH, "utf8"));
  const reportPath = join(runDirectory, "wikisource-acquisition-report.json");
  await runCommand(WIKISOURCE_RUNNER, [
    "--manifest", WIKISOURCE_MANIFEST_PATH,
    "--report", reportPath
  ], { cwd: REPOSITORY_ROOT, env: process.env });
  const report = JSON.parse(await readFile(reportPath, "utf8"));
  const preparedPath = join(
    privateRoot, "wikimedia-wikisource", manifest.datasetVersion, "prepared-training.jsonl"
  );
  const preparedInfo = await stat(preparedPath);
  const summary = validateWikisourceTrainingReceipt(report, manifest, preparedInfo.size);
  const packagePath = join(runDirectory, "wikisource-neural-training-package-" + process.pid + "-" + Date.now() + ".jsonl");
  await runCommand(WIKISOURCE_PACKAGER, [
    "--input", preparedPath,
    "--output", packagePath,
    "--dataset-version", manifest.datasetVersion
  ], { cwd: REPOSITORY_ROOT, env: process.env });
  const packageInfo = await stat(packagePath);
  invariant(packageInfo.size > 0, "el paquete neuronal Wikisource quedó vacío.");
  return { preparedPath, reportPath, packagePath, report, manifest, summary, packageBytes: packageInfo.size };
}

function createTrainerEnvironment({ environment, privateRoot, artifactDirectory, tatoeba, wikisource, includeIndic, includeMotV111 }) {
  const trainerEnvironment = {
    ...environment,
    AREA2_EXTERNAL_TRAINING_PRIVATE_ROOT: privateRoot,
    COMPRENSION30_PRIVATE_ARTIFACT_DIR: artifactDirectory,
    DATA30_INCLUDE_MOT_TRAINING: includeMotV111 ? "optional" : "false",
    DATA30_ENABLE_INDICCORP_V2_TRAINING: includeIndic ? "1" : "0",
    DATA30_OPTIONAL_INDICCORP_V2_TRAINING: includeIndic ? "1" : "0"
  };
  delete trainerEnvironment.COMPRENSION30_TATOEBA_PREPARED;
  delete trainerEnvironment.COMPRENSION30_TATOEBA_REPORT;
  delete trainerEnvironment.COMPRENSION30_EXTERNAL_PACKAGE;
  if (tatoeba) {
    trainerEnvironment.COMPRENSION30_TATOEBA_PREPARED = tatoeba.preparedPath;
    trainerEnvironment.COMPRENSION30_TATOEBA_REPORT = tatoeba.reportPath;
  }
  if (wikisource) {
    trainerEnvironment.COMPRENSION30_EXTERNAL_PACKAGE = wikisource.packagePath;
  }
  return trainerEnvironment;
}

async function trainNeuralModel({ artifactDirectory, trainerEnvironment, runCommand = runNodeScript }) {
  await ensurePrivateDirectory(artifactDirectory);
  await runCommand(NEURAL_TRAINER, [], {
    cwd: REPOSITORY_ROOT,
    env: trainerEnvironment
  });
  const reportPath = join(artifactDirectory, "comprension30-neural-char-lm-report.json");
  const report = JSON.parse(await readFile(reportPath, "utf8"));
  const artifactSizes = {};
  for (const name of MODEL_ARTIFACTS) {
    const info = await stat(join(artifactDirectory, name));
    invariant(info.isFile() && info.size > 0, "falta el artefacto privado del modelo " + name + ".");
    artifactSizes[name] = info.size;
  }
  return { report, reportPath, artifactSizes };
}

function settledSourceResult(result) {
  if (result.status === "fulfilled") {
    return { status: "acquired-and-prepared", errorName: null, errorCode: null, exitCode: null, value: result.value };
  }
  return { status: "omitted-after-source-failure", ...errorSummary(result.reason), value: null };
}

export async function runIndependentNeuralTraining({
  datasetVersion = new Date().toISOString().slice(0, 10),
  runId = null,
  privateRoot = PRIVATE_ROOT,
  includeTatoeba = true,
  includeWikisource = true,
  includeIndicCorpV2 = true,
  includeMotV111 = true,
  environment = process.env,
  acquireTatoebaImpl = acquireTatoeba,
  acquireWikisourceImpl = acquireWikisource,
  runTrainerImpl = trainNeuralModel,
  runCommand = runNodeScript,
  ensurePrerequisites = ensureTrainingPrerequisites,
  progress = () => {}
} = {}) {
  validateDatasetVersion(datasetVersion);
  invariant(typeof includeTatoeba === "boolean" &&
    typeof includeWikisource === "boolean" && typeof includeIndicCorpV2 === "boolean" &&
    typeof includeMotV111 === "boolean",
    "las opciones de fuentes deben ser booleanas.");
  invariant(typeof progress === "function" && typeof runCommand === "function",
    "las dependencias de progreso/subproceso no son válidas.");
  const canonicalPrivateRoot = await ensurePrivateDirectory(privateRoot);
  const safeRunId = runId ?? (datasetVersion + "-run-" + String(Date.now()));
  invariant(typeof safeRunId === "string" && /^[a-z0-9][a-z0-9._-]{7,100}$/iu.test(safeRunId),
    "run-id no es un identificador seguro.");
  const runDirectory = resolve(canonicalPrivateRoot, "independent-neural", safeRunId);
  invariant(isWithin(canonicalPrivateRoot, runDirectory),
    "el directorio de ejecución debe permanecer dentro del staging privado.");
  await ensurePrivateDirectory(runDirectory);
  await ensurePrerequisites({ environment });
  const artifactDirectory = join(runDirectory, "model-artifacts");
  const emit = event => {
    try { progress(Object.freeze(event)); } catch { /* progress cannot change source admission */ }
  };

  emit({ event: "independent-source-acquisition-started", runId: safeRunId, datasetVersion });
  const attempts = await Promise.all([
    includeTatoeba
      ? Promise.resolve().then(() => acquireTatoebaImpl({
          datasetVersion, privateRoot: canonicalPrivateRoot, runDirectory, runCommand
        })).then(value => ({ status: "fulfilled", value }), reason => ({ status: "rejected", reason }))
      : Promise.resolve({ status: "skipped", value: null }),
    includeWikisource
      ? Promise.resolve().then(() => acquireWikisourceImpl({
          datasetVersion, privateRoot: canonicalPrivateRoot, runDirectory, runCommand
        })).then(value => ({ status: "fulfilled", value }), reason => ({ status: "rejected", reason }))
      : Promise.resolve({ status: "skipped", value: null })
  ]);
  const tatoebaResult = attempts[0];
  const wikisourceResult = attempts[1];
  const tatoebaOutcome = tatoebaResult.status === "fulfilled" && tatoebaResult.value
    ? { status: "acquired-and-prepared", errorName: null, errorCode: null, exitCode: null, value: tatoebaResult.value }
    : tatoebaResult.status === "skipped"
      ? { status: "not-requested", errorName: null, errorCode: null, exitCode: null, value: null }
      : settledSourceResult(tatoebaResult);
  const wikisourceOutcome = wikisourceResult.status === "fulfilled" && wikisourceResult.value
    ? { status: "acquired-and-prepared", errorName: null, errorCode: null, exitCode: null, value: wikisourceResult.value }
    : wikisourceResult.status === "skipped"
      ? { status: "not-requested", errorName: null, errorCode: null, exitCode: null, value: null }
      : settledSourceResult(wikisourceResult);
  const tatoeba = tatoebaOutcome.value;
  const wikisource = wikisourceOutcome.value;
  emit({
    event: "independent-source-acquisition-finished",
    runId: safeRunId,
    tatoebaStatus: tatoebaOutcome.status,
    wikisourceStatus: wikisourceOutcome.status
  });

  const trainerEnvironment = createTrainerEnvironment({
    environment,
    privateRoot: canonicalPrivateRoot,
    artifactDirectory,
    tatoeba,
    wikisource,
    includeIndic: includeIndicCorpV2,
    includeMotV111
  });
  emit({
    event: "neural-training-started",
    runId: safeRunId,
    sourceIds: [
      ...(tatoeba ? ["tatoeba-cc0"] : []),
      ...(wikisource ? ["wikimedia-wikisource"] : []),
      ...(includeIndicCorpV2 ? ["ai4bharat-indiccorp-v2-5k"] : []),
      ...(includeMotV111 ? ["multilingual-open-text-mot"] : [])
    ]
  });
  const training = await runTrainerImpl({
    artifactDirectory,
    trainerEnvironment,
    runCommand,
    runId: safeRunId
  });
  const motAdmitted = training.report.motTrainingStatus === "admitted-to-training-input";
  const expectedSources = [
    ...(tatoeba ? ["tatoeba-cc0"] : []),
    ...(wikisource ? ["wikimedia-wikisource"] : []),
    ...(motAdmitted ? ["multilingual-open-text-mot"] : [])
  ];
  const neuralSummary = validateNeuralTrainingReport(training.report, { expectedSources });
  const report = {
    schemaVersion: "1.0.0",
    status: "trained-and-evaluated-with-independent-source-fallback",
    runId: safeRunId,
    datasetVersion,
    sourceAcquisition: {
      tatoeba: {
        status: tatoebaOutcome.status,
        errorName: tatoebaOutcome.errorName,
        errorCode: tatoebaOutcome.errorCode,
        exitCode: tatoebaOutcome.exitCode,
        ...(tatoeba ? {
          datasetVersion: tatoeba.summary.datasetVersion,
          acceptedDocuments: tatoeba.summary.acceptedDocuments,
          languageCount: tatoeba.summary.languageCount,
          license: "CC0-1.0",
          sourceSha256: tatoeba.summary.sourceSha256,
          preparedBytes: tatoeba.summary.preparedBytes
        } : {})
      },
      wikimediaWikisource: {
        status: wikisourceOutcome.status,
        errorName: wikisourceOutcome.errorName,
        errorCode: wikisourceOutcome.errorCode,
        exitCode: wikisourceOutcome.exitCode,
        ...(wikisource ? {
          datasetVersion: wikisource.summary.datasetVersion,
          pagesPrepared: wikisource.summary.pagesPrepared,
          languageCount: wikisource.summary.languageCount,
          byLanguage: wikisource.summary.byLanguage,
          licenseCounts: wikisource.summary.licenseCounts,
          preparedBytes: wikisource.summary.preparedBytes,
          neuralPackageBytes: wikisource.packageBytes
        } : {})
      },
      indicCorpV2: {
        requested: includeIndicCorpV2,
        status: training.report.indicTrainingStatus ?? "unknown",
        errorName: training.report.indicTrainingFailureErrorName ?? null,
        errorCode: training.report.indicTrainingFailureErrorCode ?? null,
        documents: training.report.indicTrainingDocuments ?? 0,
        languageCount: training.report.indicLanguageCount ?? 0,
        documentsByLanguage: training.report.indicTrainingDocumentsByLanguage ?? {},
        optimizerSamplesByModel: training.report.indicModelSamplesBySource ?? {},
        optimizerSamplesByLanguage: training.report.indicModelSamplesByLanguage ?? {}
      },
      motV111: {
        requested: includeMotV111,
        policy: training.report.motTrainingPolicy ?? null,
        status: training.report.motTrainingStatus ?? (includeMotV111 ? "unknown" : "not-requested"),
        failureClass: training.report.motTrainingFailureClass ?? null,
        failureStage: training.report.motTrainingFailureStage ?? null,
        failureAsset: training.report.motTrainingFailureAsset ?? null,
        failureErrorName: training.report.motTrainingFailureErrorName ?? null,
        failureErrorCode: training.report.motTrainingFailureErrorCode ?? null,
        datasetVersion: training.report.motDatasetVersion ?? null,
        license: training.report.motLicense ?? null,
        documentsPrepared: training.report.motPreparedDocuments ?? 0,
        documentsAdmitted: training.report.motTrainingDocuments ?? 0,
        validArticlesAvailable: training.report.motValidArticleDocumentsAvailable ?? 0,
        languageCount: training.report.motLanguageCount ?? 0,
        documentsByLanguage: training.report.motTrainingDocumentsByLanguage ?? {},
        optimizerSamplesByLanguageAndModel: training.report.motModelSamplesByLanguage ?? {},
        characterOptimizerSamples: training.report.motCharacterSamplesTotal ?? 0,
        assetSha256: training.report.motAssetSha256 ?? {}
      }
    },
    neuralTraining: neuralSummary,
    selectedSamplingStrategy: training.report.samplingStrategy,
    selectedHyperparameters: training.report.selectedHyperparameters,
    candidateModels: (training.report.candidateModels ?? []).map(item => ({
      candidateId: item.candidateId,
      trainingSamples: item.trainingSamples,
      robustCalibration: item.robustCalibration
    })).concat((training.report.externalFeedCandidateModels ?? []).map(item => ({
      candidateId: item.candidateId,
      trainingSamples: item.trainingSamples,
      robustCalibration: item.robustCalibration
    }))),
    heldOutByLanguage: training.report.evaluationByLanguage,
    heldOutByVariant: training.report.evaluationByVariant,
    generationChecks: training.report.generationChecks,
    humanGold: false,
    productionEligible: false,
    rawTextPublished: false,
    sourceTextIncluded: false
  };
  const receiptPath = join(runDirectory, "data30-independent-neural-training-report.json");
  await writeFile(receiptPath, JSON.stringify(report, null, 2) + "\n", {
    encoding: "utf8", flag: "w", mode: 0o600
  });
  emit({
    event: "neural-training-completed",
    runId: safeRunId,
    trainingSamples: neuralSummary.trainingSamples,
    heldOutSamples: neuralSummary.heldOutSamples,
    evaluationLocalePairs: neuralSummary.evaluationLocalePairs
  });
  return { report, receiptPath, artifactDirectory };
}

function parseArguments(argv) {
  const args = { datasetVersion: null, runId: null, includeTatoeba: true, includeWikisource: true, includeIndicCorpV2: true, includeMotV111: true };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--dataset-version" || argument === "--run-id") {
      const value = argv[index + 1];
      invariant(value && !value.startsWith("--"), "falta valor para " + argument + ".");
      if (argument === "--dataset-version") args.datasetVersion = value;
      else args.runId = value;
      index += 1;
    } else if (argument === "--skip-tatoeba") args.includeTatoeba = false;
    else if (argument === "--skip-wikisource") args.includeWikisource = false;
    else if (argument === "--skip-indiccorp-v2") args.includeIndicCorpV2 = false;
    else if (argument === "--skip-mot-v1-11") args.includeMotV111 = false;
    else throw new Error("Argumento no reconocido: " + argument);
  }
  if (args.datasetVersion) validateDatasetVersion(args.datasetVersion);
  if (args.runId) invariant(/^[a-z0-9][a-z0-9._-]{7,100}$/iu.test(args.runId), "run-id inválido.");
  return args;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = parseArguments(process.argv.slice(2));
    const result = await runIndependentNeuralTraining({
      ...args,
      progress: event => process.stderr.write("DATA-30 independent training: " + JSON.stringify(event) + "\n")
    });
    process.stdout.write(JSON.stringify({
      status: result.report.status,
      runId: result.report.runId,
      datasetVersion: result.report.datasetVersion,
      sourceAcquisition: result.report.sourceAcquisition,
      neuralTraining: result.report.neuralTraining,
      selectedSamplingStrategy: result.report.selectedSamplingStrategy,
      receiptPath: result.receiptPath,
      privateArtifactDirectory: result.artifactDirectory,
      productionEligible: result.report.productionEligible,
      rawTextPublished: result.report.rawTextPublished
    }, null, 2) + "\n");
  } catch (error) {
    const summary = errorSummary(error);
    process.stderr.write("DATA-30 independent source training failed: " + JSON.stringify(summary) + "\n");
    process.exitCode = 1;
  }
}
