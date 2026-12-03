#!/usr/bin/env node
/**
 * One-command private preparation of externally sourced training data.
 *
 * Stores external corpora only in the gitignored acquired/ directory (by
 * default) or in an explicitly selected directory outside the repository.
 * Audits the files, writes a metadata-only manifest and streams every record
 * through the verified reader. It never prints sentence text and never trains
 * model parameters.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseOptions as parseTatoebaOptions, runAcquisition } from "./acquire-tatoeba-corpus.mjs";
import { auditTatoebaCorpus } from "./audit-tatoeba-corpus.mjs";
import { prepareExternalTrainingManifest } from "./prepare-external-training-manifest.mjs";
import { consumeExternalTrainingRecords } from "./read-external-training-manifest.mjs";

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIRECTORY = path.resolve(SCRIPT_DIRECTORY, "..");
const REPOSITORY_ROOT = path.resolve(PROJECT_DIRECTORY, "..");
const DEFAULT_OUTPUT_ROOT = path.join(PROJECT_DIRECTORY, "data", "external-corpus", "acquired");
const DEFAULT_COMMON_VOICE_DIRECTORY = path.join(DEFAULT_OUTPUT_ROOT, "common-voice");
const DEFAULT_MANIFEST_DIRECTORY = path.join(DEFAULT_OUTPUT_ROOT, "training-manifests");
const ACCEPTED_AUDIT_STATUSES = new Set(["pass", "pass-with-coverage-gaps"]);

function isWithin(parent, candidate) {
  const relative = path.relative(path.resolve(parent), path.resolve(candidate));
  return relative === "" ||
    (relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative));
}

export function parsePreparationOptions(args) {
  let outputRoot = DEFAULT_OUTPUT_ROOT;
  const acquisitionArgs = [];

  for (const arg of args) {
    if (arg.startsWith("--output-root=")) {
      const value = arg.slice("--output-root=".length);
      if (!value.trim()) throw new TypeError("--output-root requiere una ruta no vacía.");
      outputRoot = path.resolve(value);
      continue;
    }
    if (["--overwrite", "--resume", "--cc0-only", "--dry-run", "--help"].includes(arg) ||
        /^--(?:languages|max-per-language|page-size|delay-ms)=/u.test(arg)) {
      acquisitionArgs.push(arg);
      continue;
    }
    throw new TypeError("Argumento no reconocido: " + arg);
  }

  const resolvedRoot = path.resolve(outputRoot);
  if (isWithin(REPOSITORY_ROOT, resolvedRoot) && !isWithin(DEFAULT_OUTPUT_ROOT, resolvedRoot)) {
    throw new Error(
      "Por seguridad, una ruta dentro del repositorio solo se admite bajo data/external-corpus/acquired/. " +
      "Elija esa carpeta o una ruta privada fuera del repositorio."
    );
  }

  const tatoebaDirectory = path.join(resolvedRoot, "tatoeba");
  const commonVoiceDirectory = path.join(resolvedRoot, "common-voice");
  const manifestDirectory = path.join(resolvedRoot, "training-manifests");
  const acquisitionOptions = parseTatoebaOptions([
    ...acquisitionArgs,
    "--output-dir=" + tatoebaDirectory
  ]);

  return Object.freeze({
    outputRoot: resolvedRoot,
    tatoebaDirectory,
    commonVoiceDirectory,
    manifestDirectory,
    overwrite: acquisitionOptions.overwrite,
    resume: acquisitionOptions.resume,
    dryRun: acquisitionOptions.dryRun,
    help: acquisitionOptions.help,
    acquisitionOptions
  });
}

function summarizeAcquisition(acquisition) {
  const languageSummaries = (acquisition.languages ?? []).map((item) => ({
    languageBase: item.languageBase,
    sourceLanguageCode: item.sourceLanguageCode,
    records: item.accepted,
    pages: item.pages,
    skippedByReason: item.skipped,
    acquisitionErrors: item.errors
  }));
  return {
    status: acquisition.status,
    targetLanguages: acquisition.languageCountRequested,
    languagesWithData: acquisition.languagesWithDataCount,
    languagesWithoutData: acquisition.languagesWithoutData.map((item) => item.languageBase),
    totalRecords: acquisition.totalRecords,
    partialRecords: acquisition.partialRecords ?? 0,
    partialFiles: acquisition.partialFiles ?? [],
    acquisitionErrors: acquisition.errors.length,
    retryBudget: acquisition.retryBudget ?? null,
    maxPerLanguage: acquisition.maxPerLanguage,
    recordsByLanguage: Object.fromEntries(languageSummaries.map((item) => [item.languageBase, item.records])),
    languages: languageSummaries
  };
}

export async function preparePrivateExternalTrainingData(options, dependencies = {}) {
  if (!options || !options.acquisitionOptions) {
    throw new TypeError("Las opciones deben proceder de parsePreparationOptions().");
  }

  const acquire = dependencies.runAcquisition ?? runAcquisition;
  const audit = dependencies.auditTatoeba ?? auditTatoebaCorpus;
  const prepareManifest = dependencies.prepareManifest ?? prepareExternalTrainingManifest;
  const consume = dependencies.consumeRecords ?? consumeExternalTrainingRecords;
  const capturedAt = dependencies.capturedAt;
  const registryPath = dependencies.registryPath;

  if (options.help) return { status: "help", usage: usageText() };

  if (options.dryRun) {
    const preview = await acquire(options.acquisitionOptions, {
      fetchImpl: dependencies.fetchImpl,
      capturedAt
    });
    return {
      status: "dry-run",
      source: "tatoeba",
      queryCount: preview.queries.length,
      targetLanguages: preview.queries.map((item) => ({
        languageBase: item.languageBase,
        sourceLanguageCode: item.sourceLanguageCode
      })),
      writesFiles: false,
      trainingExecuted: false
    };
  }

  await mkdir(options.outputRoot, { recursive: true });
  await mkdir(options.tatoebaDirectory, { recursive: true });
  await mkdir(options.manifestDirectory, { recursive: true });
  // The Common Voice directory may already contain a locally imported corpus.
  // Its absence is a valid no-corpus-found state and does not block Tatoeba.
  const acquisition = await acquire(options.acquisitionOptions, {
    fetchImpl: dependencies.fetchImpl,
    capturedAt,
    registryPath,
    requestTimeoutMs: dependencies.requestTimeoutMs,
    retryBudgetMs: dependencies.retryBudgetMs,
    onLanguageStart: dependencies.onLanguageStart,
    onPageComplete: dependencies.onPageComplete,
    onLanguageComplete: dependencies.onLanguageComplete
  });
  const acquisitionSummary = summarizeAcquisition(acquisition);

  if (acquisition.totalRecords < 1 || acquisition.errors.length > 0) {
    return {
      status: "blocked-acquisition",
      acquisition: acquisitionSummary,
      audit: null,
      manifest: null,
      reader: null,
      storage: storageSummary(options)
    };
  }

  const auditResult = await audit(
    { inputDirectory: options.tatoebaDirectory },
    { registryPath }
  );
  const auditIssueCount = auditResult.issueCount ?? auditResult.issues?.length ?? 0;
  if (!ACCEPTED_AUDIT_STATUSES.has(auditResult.status) || auditIssueCount !== 0 ||
      auditResult.totalRecords !== acquisition.totalRecords) {
    return {
      status: "blocked-audit",
      acquisition: acquisitionSummary,
      audit: {
        status: auditResult.status,
        totalRecords: auditResult.totalRecords ?? 0,
        issueCount: auditIssueCount,
        issueCodes: [...new Set((auditResult.issues ?? [])
          .map((issue) => typeof issue?.code === "string" ? issue.code : "unknown"))].sort(),
        issueFiles: [...new Set((auditResult.issues ?? [])
          .map((issue) => typeof issue?.file === "string" ? path.basename(issue.file) : "")
          .filter(Boolean))].sort()
      },
      manifest: null,
      reader: null,
      storage: storageSummary(options)
    };
  }

  const manifestResult = await prepareManifest({
    tatoebaDirectory: options.tatoebaDirectory,
    commonVoiceDirectory: options.commonVoiceDirectory,
    outputDirectory: options.manifestDirectory,
    createdAt: capturedAt,
    overwrite: options.overwrite || options.resume
  }, { registryPath });

  if (!manifestResult.manifestPath ||
      !["ready", "ready-with-coverage-gaps"].includes(manifestResult.status)) {
    return {
      status: "blocked-manifest",
      acquisition: acquisitionSummary,
      audit: {
        status: auditResult.status,
        totalRecords: auditResult.totalRecords,
        issueCount: auditIssueCount
      },
      manifest: {
        status: manifestResult.status,
        totalRecords: manifestResult.totalRecords ?? 0,
        fileCount: manifestResult.fileCount ?? 0,
        languagesWithoutData: manifestResult.languagesWithoutData ?? []
      },
      reader: null,
      storage: storageSummary(options)
    };
  }

  const recordsByLanguage = Object.create(null);
  const recordsByLicense = Object.create(null);
  const recordsBySource = Object.create(null);
  const readerResult = await consume(
    { manifestPath: manifestResult.manifestPath },
    async (record) => {
      recordsByLanguage[record.languageBase] = (recordsByLanguage[record.languageBase] ?? 0) + 1;
      recordsByLicense[record.license] = (recordsByLicense[record.license] ?? 0) + 1;
      recordsBySource[record.source] = (recordsBySource[record.source] ?? 0) + 1;
    },
    { registryPath }
  );

  if (readerResult.recordCount !== manifestResult.totalRecords ||
      readerResult.manifestSha256 !== manifestResult.manifestSha256) {
    throw new Error("El lector no confirmó el total o el SHA-256 del manifiesto.");
  }

  return {
    status: "prepared-and-reader-verified",
    source: "external-corpora",
    acquisition: acquisitionSummary,
    audit: {
      status: auditResult.status,
      totalRecords: auditResult.totalRecords,
      issueCount: auditIssueCount
    },
    manifest: {
      status: manifestResult.status,
      totalRecords: manifestResult.totalRecords,
      fileCount: manifestResult.fileCount,
      languagesWithDataCount: manifestResult.languagesWithDataCount,
      languagesWithoutData: manifestResult.languagesWithoutData,
      sha256: manifestResult.manifestSha256,
      path: manifestResult.manifestPath
    },
    reader: {
      status: readerResult.status,
      recordsRead: readerResult.recordCount,
      fileCount: readerResult.fileCount,
      verifiedBytes: readerResult.totalVerifiedBytes,
      sha256: readerResult.manifestSha256,
      recordsByLanguage: Object.fromEntries(Object.entries(recordsByLanguage).sort(([a], [b]) => a.localeCompare(b))),
      recordsByLicense: Object.fromEntries(Object.entries(recordsByLicense).sort(([a], [b]) => a.localeCompare(b))),
      recordsBySource: Object.fromEntries(Object.entries(recordsBySource).sort(([a], [b]) => a.localeCompare(b)))
    },
    storage: storageSummary(options),
    trainingExecuted: false,
    validationOrTestRowsIncluded: false
  };
}

function storageSummary(options) {
  const isGitIgnoredDefault = isWithin(DEFAULT_OUTPUT_ROOT, options.outputRoot);
  return {
    root: options.outputRoot,
    location: isGitIgnoredDefault ? "repository-gitignored-acquired-directory" :
      isWithin(REPOSITORY_ROOT, options.outputRoot) ? "repository-private-subdirectory" : "outside-repository",
    repositoryDataGitIgnored: isGitIgnoredDefault,
    textPrintedToConsole: false,
    audioIncluded: false,
    speakerIdentifiersPersisted: false
  };
}

export function usageText() {
  return [
    "Preparación privada de datos externos de entrenamiento (no entrena el modelo):",
    "  npm run prepare:external-training-data -- --languages=all --max-per-language=2000",
    "  npm run prepare:external-training-data -- --languages=all --max-per-language=2000 --cc0-only",
    "  npm run prepare:external-training-data -- --output-root=/ruta/privada --languages=all --max-per-language=2000",
    "  npm run prepare:external-training-data -- --languages=all --max-per-language=2000 --resume",
    "Opciones: --languages=all|códigos, --max-per-language=N, --page-size=N, --delay-ms=N,",
    "          --cc0-only, --overwrite, --resume, --output-root=RUTA, --dry-run, --help",
    "La salida predeterminada queda en data/external-corpus/acquired/, excluida de Git.",
    "El comando adquiere, audita, crea el manifiesto y comprueba el lector; no imprime textos ni entrena."
  ].join("\n");
}

async function main() {
  const options = parsePreparationOptions(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(usageText() + "\n");
    return;
  }
  const result = await preparePrivateExternalTrainingData(options, {
    onLanguageStart: (progress) => process.stderr.write(JSON.stringify(progress) + "\n"),
    onPageComplete: (progress) => process.stderr.write(JSON.stringify(progress) + "\n"),
    onLanguageComplete: (progress) => process.stderr.write(JSON.stringify(progress) + "\n")
  });
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  if (!["dry-run", "prepared-and-reader-verified"].includes(result.status)) {
    process.exitCode = 1;
  }
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  main().catch((error) => {
    process.stderr.write(JSON.stringify({
      code: error?.code ?? "private-external-training-preparation-error",
      message: String(error?.message ?? error)
    }) + "\n");
    process.exitCode = 1;
  });
}
