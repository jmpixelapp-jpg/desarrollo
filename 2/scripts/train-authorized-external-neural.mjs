#!/usr/bin/env node
/**
 * DATA-30: acquire the fresh official Tatoeba CC0 export and immediately train
 * the existing private neural candidates with that real text plus DATA-77.
 * Source files and checkpoints stay outside the repository; no API key is used.
 */
import { spawn } from "node:child_process";
import { lstat, mkdir, readFile, writeFile, realpath, rm, chmod } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep, join } from "node:path";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { prepareWikisourceTrainingCorpus } from "./prepare-wikisource-training-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import {
  TATOEBA_CC0_MINIMUM_SNAPSHOT_LABEL,
  validateTatoebaCc0TrainingReceipt
} from "./tatoeba-neural-training-receipt.mjs";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPOSITORY_ROOT = resolve(SCRIPT_DIR, "../..");
const NODE = process.execPath;

function fail(message) {
  throw new TypeError("DATA-30 external neural training: " + message);
}

function isIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isInside(parent, candidate) {
  const rel = relative(parent, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
}

export function parseExternalNeuralTrainingArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (!["--dataset-version", "--staging-root", "--artifact-dir", "--external-package"].includes(flag)) {
      fail("opción no reconocida: " + flag);
    }
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) fail("falta el valor de " + flag + ".");
    const key = flag.slice(2);
    if (args[key]) fail("opción duplicada: " + flag);
    args[key] = value;
    index += 1;
  }
  if (!isIsoDate(args["dataset-version"]) ||
      args["dataset-version"] < TATOEBA_CC0_MINIMUM_SNAPSHOT_LABEL) {
    fail("--dataset-version debe ser una fecha ISO desde " + TATOEBA_CC0_MINIMUM_SNAPSHOT_LABEL + ".");
  }
  for (const key of ["staging-root", "artifact-dir", "external-package"]) {
    if (args[key] && !isAbsolute(args[key])) fail("--" + key + " debe ser una ruta absoluta.");
  }
  return args;
}

function runNode(script, args, env) {
  return new Promise((resolveRun, rejectRun) => {
    const child = spawn(NODE, [script, ...args], {
      cwd: REPOSITORY_ROOT,
      env,
      stdio: "inherit",
      windowsHide: true
    });
    child.once("error", rejectRun);
    child.once("close", (code, signal) => {
      if (code === 0) resolveRun();
      else rejectRun(new Error(
        script + " terminó con código " + String(code) + (signal ? " (signal " + signal + ")" : "") + "."
      ));
    });
  });
}

async function createPrivateDirectory(path, label) {
  const requested = resolve(path);
  if (isInside(REPOSITORY_ROOT, requested)) fail(label + " debe permanecer fuera del repositorio.");
  await mkdir(requested, { recursive: false, mode: 0o700 });
  const canonical = await realpath(requested);
  if (isInside(REPOSITORY_ROOT, canonical)) {
    await rm(canonical, { recursive: true, force: true });
    fail(label + " resolvió dentro del repositorio y fue rechazado.");
  }
  if (process.platform !== "win32") await chmod(canonical, 0o700);
  const info = await lstat(canonical);
  if (info.isSymbolicLink() || !info.isDirectory() ||
      (process.platform !== "win32" && (info.mode & 0o077) !== 0)) {
    fail(label + " debe ser un directorio privado con permisos 0700.");
  }
  return canonical;
}

async function validatePreparedFiles(stagingRoot, datasetVersion) {
  const datasetRoot = resolve(stagingRoot, "tatoeba-cc0", datasetVersion);
  if (!isInside(stagingRoot, datasetRoot)) fail("la carpeta del corpus salió del staging privado.");
  const preparedPath = resolve(datasetRoot, "prepared-training.jsonl");
  const reportPath = resolve(datasetRoot, "preparation-report.json");
  for (const path of [preparedPath, reportPath]) {
    const info = await lstat(path);
    if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 ||
        (process.platform !== "win32" && (info.mode & 0o077) !== 0)) {
      fail("los archivos preparados deben ser regulares, no vacíos y privados (0600): " + path);
    }
  }
  const receipt = JSON.parse(await readFile(reportPath, "utf8"));
  const validated = validateTatoebaCc0TrainingReceipt(receipt, datasetVersion);
  return { preparedPath, reportPath, receipt, validated };
}

function requirePositiveSamples(model, label) {
  const samples = model?.trainingSamplesBySource?.["tatoeba-cc0"];
  if (!Number.isSafeInteger(samples) || samples <= 0) {
    fail(label + " no demostró muestras reales de Tatoeba en entrenamiento.");
  }
  return samples;
}

export async function runAuthorizedExternalNeuralTraining(argv = process.argv.slice(2)) {
  const args = parseExternalNeuralTrainingArgs(argv);
  const version = args["dataset-version"];
  const stagingRequested = args["staging-root"] ||
    join(tmpdir(), "data30-tatoeba-staging-" + version + "-" + randomUUID());
  const artifactRequested = args["artifact-dir"] ||
    join(tmpdir(), "data30-neural-artifacts-" + version + "-" + randomUUID());
  const stagingRoot = await createPrivateDirectory(resolve(stagingRequested), "el staging del corpus");
  let artifactDirectory;
  try {
    artifactDirectory = await createPrivateDirectory(resolve(artifactRequested), "el directorio de modelos");
    const importEnv = {
      ...process.env,
      AREA2_EXTERNAL_TRAINING_PRIVATE_ROOT: stagingRoot
    };
    await runNode(join(SCRIPT_DIR, "prepare-external-training-corpus.mjs"), [
      "--mode", "download-tatoeba-cc0",
      "--dataset-version", version,
      "--skip-profile"
    ], importEnv);

    const prepared = await validatePreparedFiles(stagingRoot, version);

    const wikisourceManifestPath = join(
      REPOSITORY_ROOT,
      "2/data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json"
    );
    const wikisourceManifest = JSON.parse(await readFile(wikisourceManifestPath, "utf8"));
    if (wikisourceManifest.datasetId !== "wikimedia-wikisource" ||
        !Array.isArray(wikisourceManifest.pages) ||
        wikisourceManifest.pages.length < 30 ||
        new Set(wikisourceManifest.pages.map(page => page.baseLanguage)).size !== 30) {
      fail("el manifiesto Wikisource debe incluir obras revisadas de los 30 idiomas base.");
    }
    const wikisourceReport = await prepareWikisourceTrainingCorpus({
      manifestPath: wikisourceManifestPath,
      datasetVersion: wikisourceManifest.datasetVersion,
      outputRoot: stagingRoot,
      catalog: await loadArea2SourceCorpusTargetCatalog(),
      minCodePoints: 120,
      delayMs: 750,
      maxPages: 100
    });
    if (wikisourceReport.pagesPrepared !== wikisourceManifest.pages.length ||
        wikisourceReport.languageCount !== 30 ||
        wikisourceReport.privacy?.sourceTextIncluded !== false ||
        wikisourceReport.gates?.data30InventoryEffect !== "none") {
      fail("la adquisición Wikisource no concilia manifiesto, 30 idiomas y límites de privacidad.");
    }
    const wikisourcePreparedPath = join(
      stagingRoot,
      "wikimedia-wikisource",
      wikisourceManifest.datasetVersion,
      "prepared-training.jsonl"
    );
    const wikisourceAggregateReportPath = join(stagingRoot, "wikimedia-wikisource-report.json");
    await writeFile(wikisourceAggregateReportPath, JSON.stringify(wikisourceReport, null, 2) + "\n", {
      encoding: "utf8",
      mode: 0o600,
      flag: "wx"
    });

    const trainingEnv = {
      ...process.env,
      AREA2_EXTERNAL_TRAINING_PRIVATE_ROOT: stagingRoot,
      COMPRENSION30_PRIVATE_ARTIFACT_DIR: artifactDirectory,
      COMPRENSION30_TATOEBA_PREPARED: prepared.preparedPath,
      COMPRENSION30_TATOEBA_REPORT: prepared.reportPath,
      COMPRENSION30_WIKISOURCE_PREPARED: wikisourcePreparedPath,
      COMPRENSION30_WIKISOURCE_REPORT: wikisourceAggregateReportPath
    };
    if (args["external-package"]) {
      trainingEnv.COMPRENSION30_EXTERNAL_PACKAGE = resolve(args["external-package"]);
    }
    await runNode(join(SCRIPT_DIR, "train-neural-character-language-model.mjs"), [], trainingEnv);

    const trainingReportPath = resolve(artifactDirectory, "comprension30-neural-char-lm-report.json");
    const trainingReport = JSON.parse(await readFile(trainingReportPath, "utf8"));
    if (trainingReport.status !== "trained-and-evaluated-experimental-autoregressive-model" ||
        trainingReport.tatoebaDatasetVersion !== version ||
        trainingReport.tatoebaLicense !== "CC0-1.0" ||
        trainingReport.tatoebaSourceSha256 !== prepared.validated.sourceSha256 ||
        trainingReport.tatoebaTrainingDocuments !== prepared.validated.acceptedDocuments ||
        trainingReport.tatoebaLanguageCount !== prepared.validated.languageCount ||
        trainingReport.wikisourceTrainingDocuments !== wikisourceReport.pagesPrepared ||
        trainingReport.wikisourceLanguageCount !== 30 ||
        trainingReport.wikisourceTrainingSegments <= 0 ||
        trainingReport.subwordNeuralModel?.trainingVariants !== 97 ||
        trainingReport.subwordTransformer?.trainingVariants !== 97 ||
        trainingReport.subwordContext8NeuralModel?.trainingVariants !== 97 ||
        trainingReport.subwordContext8Transformer?.trainingVariants !== 97 ||
        trainingReport.subwordCandidateSelection?.sameSampleBudgetVerified !== true ||
        trainingReport.subwordCandidateSelection?.equalSamplesPerBaseLanguage !== true ||
        trainingReport.subwordCandidateSelection?.completeLocaleTrainingCoverage !== true) {
      fail("el informe final no concilia fuentes externas, muestras comunes y evaluación 30/97.");
    }
    const candidateModels = [
      ["BPE-MLP-context4", trainingReport.subwordNeuralModel],
      ["Transformer-context4", trainingReport.subwordTransformer],
      ["BPE-MLP-context8", trainingReport.subwordContext8NeuralModel],
      ["Transformer-context8", trainingReport.subwordContext8Transformer]
    ];
    const candidateSourceSamples = candidateModels.map(([label, model]) => ({
      label,
      tatoeba: requirePositiveSamples(model, label),
      wikisource: model?.trainingSamplesBySource?.["wikimedia-wikisource"] ?? 0
    }));
    if (candidateSourceSamples.some(item => !Number.isSafeInteger(item.wikisource) || item.wikisource <= 0)) {
      fail("las obras largas Wikisource deben aportar muestras a los cuatro candidatos BPE/Transformer.");
    }
    const bpeSamples = candidateSourceSamples[0].tatoeba;
    const transformerSamples = candidateSourceSamples[1].tatoeba;
    const bpeWikisourceSamples = candidateSourceSamples[0].wikisource;
    const transformerWikisourceSamples = candidateSourceSamples[1].wikisource;

    const summary = {
      status: "fresh-tatoeba-cc0-trained-in-private-neural-candidates",
      dataset: "tatoeba-cc0",
      datasetVersion: version,
      license: "CC0-1.0",
      sourceSha256: prepared.validated.sourceSha256,
      sourceBytes: prepared.validated.sourceBytes,
      acceptedDocuments: prepared.validated.acceptedDocuments,
      representedBaseLanguages: prepared.validated.languageCount,
      exactRegionalTagsInferred: 0,
      wikisourcePages: wikisourceReport.pagesPrepared,
      wikisourceBaseLanguages: wikisourceReport.languageCount,
      wikisourceTrainingSegments: trainingReport.wikisourceTrainingSegments,
      wikisourceLicenses: wikisourceReport.licenseCounts,
      wikisourceRightsAssurance: "assistant-ai-reviewed-not-human-or-legal-certification",
      originalProjectDocumentsRemainSeparate: trainingReport.projectOriginalTrainingDocuments,
      totalNeuralTrainingDocuments: trainingReport.trainingDocuments,
      bpeMlpTrainingSamplesFromTatoeba: bpeSamples,
      transformerTrainingSamplesFromTatoeba: transformerSamples,
      bpeMlpTrainingSamplesFromWikisource: bpeWikisourceSamples,
      transformerTrainingSamplesFromWikisource: transformerWikisourceSamples,
      candidateSourceSamples,
      tokenizer: trainingReport.tokenizerVersion,
      bpeCandidateSelection: trainingReport.subwordCandidateSelection?.selectedCandidateId ?? null,
      evaluationLanguages: Object.keys(trainingReport.evaluationByLanguage ?? {}).length,
      evaluationVariants: Object.keys(trainingReport.evaluationByVariant ?? {}).length,
      humanGold: false,
      productionEligible: false,
      privateArtifactDirectory: artifactDirectory,
      rawTextPublished: false
    };
    process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
    return { summary, trainingReportPath, artifactDirectory };
  } finally {
    await rm(stagingRoot, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runAuthorizedExternalNeuralTraining().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Fallo de entrenamiento externo DATA-30.") + "\n");
    process.exitCode = 1;
  });
}
