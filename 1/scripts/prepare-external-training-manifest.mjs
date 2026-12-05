#!/usr/bin/env node
import { assertExternalCorpusOperationDisabled } from "./external-corpus-policy.mjs";
/**
 * Builds a private, metadata-only index of audited external train corpora.
 * It never copies transcript text and never adds external rows to own/gold data.
 */
import { createHash } from "node:crypto";
import { access, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { auditTatoebaCorpus } from "./audit-tatoeba-corpus.mjs";
import { auditCommonVoiceCorpus } from "./audit-common-voice-corpus.mjs";
import { assertPrivateOutputDirectoryPhysical, ensurePrivateOutputDirectory, loadSourceRegistry } from "./acquire-tatoeba-corpus.mjs";

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIRECTORY = path.resolve(SCRIPT_DIRECTORY, "..");
const ACQUIRED_DIRECTORY = path.join(PROJECT_DIRECTORY, "data", "external-corpus", "acquired");
const DEFAULT_TATOEBA_DIRECTORY = path.join(ACQUIRED_DIRECTORY, "tatoeba");
const DEFAULT_COMMON_VOICE_DIRECTORY = path.join(ACQUIRED_DIRECTORY, "common-voice");
const DEFAULT_OUTPUT_DIRECTORY = path.join(ACQUIRED_DIRECTORY, "training-manifests");
const ACCEPTED_AUDIT_STATUSES = new Set(["pass", "pass-with-coverage-gaps"]);
const SHA256_PATTERN = /^[a-f0-9]{64}$/u;

const sha256 = (value) => createHash("sha256").update(value).digest("hex");

export function parseOptions(args) {
  const options = {
    tatoebaDirectory: DEFAULT_TATOEBA_DIRECTORY,
    commonVoiceDirectory: DEFAULT_COMMON_VOICE_DIRECTORY,
    outputDirectory: DEFAULT_OUTPUT_DIRECTORY,
    overwrite: false,
    help: false
  };
  const seen = new Set();
  for (const arg of args) {
    if (arg === "--help") {
      options.help = true;
      continue;
    }
    if (arg === "--overwrite") {
      if (seen.has("overwrite")) throw new TypeError("Opción duplicada: --overwrite");
      seen.add("overwrite");
      options.overwrite = true;
      continue;
    }
    const match = /^--(tatoeba-dir|common-voice-dir|output-dir)=(.*)$/u.exec(arg);
    if (!match) throw new TypeError("Argumento no reconocido: " + arg);
    if (seen.has(match[1])) throw new TypeError("Opción duplicada: --" + match[1]);
    seen.add(match[1]);
    if (match[1] === "tatoeba-dir") options.tatoebaDirectory = path.resolve(match[2]);
    else if (match[1] === "common-voice-dir") options.commonVoiceDirectory = path.resolve(match[2]);
    else options.outputDirectory = path.resolve(match[2]);
  }
  return Object.freeze(options);
}

function relativeArtifactPath(fromDirectory, sourceDirectory, filename) {
  if (typeof filename !== "string" || path.basename(filename) !== filename ||
      !filename.endsWith(".training.jsonl")) {
    throw new TypeError("El auditor devolvió un nombre de archivo de entrenamiento no seguro.");
  }
  return path.relative(fromDirectory, path.join(sourceDirectory, filename)).split(path.sep).join("/");
}

function normalizeTatoebaFiles(audit, manifestDirectory, sourceDirectory) {
  return audit.files.map((file) => {
    if (!SHA256_PATTERN.test(file.fileSha256) || !Number.isSafeInteger(file.recordCount) || file.recordCount < 1) {
      throw new Error("El auditor Tatoeba devolvió una huella o conteo inválido.");
    }
    if (!Array.isArray(file.licenses) || file.licenses.length === 0 ||
        file.licenses.some((license) => !["CC0 1.0", "CC BY 2.0 FR"].includes(license))) {
      throw new Error("El auditor Tatoeba no confirmó las licencias de un archivo.");
    }
    return {
      source: "tatoeba",
      sourceRecordSchema: "external-training-record/1.0.0",
      languageBase: file.languageBase,
      sourceLanguageCode: file.sourceLanguageCode,
      licenses: [...file.licenses].sort(),
      split: "train",
      purpose: "model-training-only",
      relativePath: relativeArtifactPath(manifestDirectory, sourceDirectory, file.file),
      fileSha256: file.fileSha256,
      recordCount: file.recordCount,
      sourceManifest: audit.summaryFile
    };
  });
}

function normalizeCommonVoiceFiles(audit, manifestDirectory, sourceDirectory) {
  return audit.files.map((file) => {
    if (!SHA256_PATTERN.test(file.outputFileSha256) || !SHA256_PATTERN.test(file.inputFileSha256) ||
        !Number.isSafeInteger(file.recordCount) || file.recordCount < 1 ||
        typeof file.languageBase !== "string" || !/^[a-z]{2,3}$/u.test(file.languageBase) ||
        file.locale !== file.languageBase ||
        typeof file.sourceLanguageCode !== "string" || !/^[a-z]{3}$/u.test(file.sourceLanguageCode) ||
        file.license !== "CC0-1.0" || file.release !== "27.0" ||
        typeof file.sourceDatasetId !== "string" || !/^[a-z0-9]{25}$/u.test(file.sourceDatasetId) ||
        file.sourceDatasetUrl !== "https://mozilladatacollective.com/datasets/" + file.sourceDatasetId) {
      throw new Error("El auditor Common Voice devolvió metadatos incompletos o una identidad de paquete inválida.");
    }
    return {
      source: "mozilla-common-voice",
      sourceRecordSchema: "external-training-record/1.0.0",
      release: file.release,
      languageBase: file.languageBase,
      locale: file.locale,
      sourceLanguageCode: file.sourceLanguageCode,
      sourceDatasetId: file.sourceDatasetId,
      sourceDatasetUrl: file.sourceDatasetUrl,
      licenses: [file.license],
      split: "train",
      purpose: "model-training-only",
      relativePath: relativeArtifactPath(manifestDirectory, sourceDirectory, file.outputFile),
      fileSha256: file.outputFileSha256,
      sourceArtifactSha256: file.inputFileSha256,
      recordCount: file.recordCount,
      sourceManifest: file.summaryFile
    };
  });
}

async function writeManifest(targetPath, contents, overwrite) {
  await assertPrivateOutputDirectoryPhysical(path.dirname(targetPath));
  await ensurePrivateOutputDirectory(path.dirname(targetPath));
  await assertPrivateOutputDirectoryPhysical(path.dirname(targetPath));
  try {
    await access(targetPath);
    if (!overwrite) throw new Error("El manifiesto ya existe; use --overwrite para reemplazarlo.");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  const temporaryPath = targetPath + ".tmp-" + process.pid;
  try {
    await writeFile(temporaryPath, contents, { encoding: "utf8", flag: "wx", mode: 0o600 });
    await assertPrivateOutputDirectoryPhysical(path.dirname(targetPath));
    await rename(temporaryPath, targetPath);
  } catch (error) {
    await rm(temporaryPath, { force: true });
    throw error;
  }
}

export async function prepareExternalTrainingManifest(options = {}, dependencies = {}) {
  const tatoebaDirectory = path.resolve(options.tatoebaDirectory ?? DEFAULT_TATOEBA_DIRECTORY);
  const commonVoiceDirectory = path.resolve(options.commonVoiceDirectory ?? DEFAULT_COMMON_VOICE_DIRECTORY);
  const outputDirectory = path.resolve(options.outputDirectory ?? DEFAULT_OUTPUT_DIRECTORY);
  if (options.write !== false) {
    await assertPrivateOutputDirectoryPhysical(outputDirectory);
  }
  const createdAt = options.createdAt ?? new Date().toISOString();
  if (!Number.isFinite(Date.parse(createdAt))) throw new TypeError("createdAt debe ser una fecha ISO válida.");

  const auditTatoeba = dependencies.auditTatoeba ?? auditTatoebaCorpus;
  const auditCommonVoice = dependencies.auditCommonVoice ?? auditCommonVoiceCorpus;
  const { registry, tatoeba } = await loadSourceRegistry(dependencies.registryPath);
  const commonVoiceSource = registry.sources.find((source) => source.id === "mozilla-common-voice");
  const commonVoiceTrainingEnabled = registry.authorization?.trainingAllowed === true &&
    commonVoiceSource?.projectOwnerTrainingAllowed === true &&
    Array.isArray(commonVoiceSource.trainingLicensePolicy?.allowed) &&
    commonVoiceSource.trainingLicensePolicy.allowed.length > 0;
  const [tatoebaAudit, commonVoiceAudit] = await Promise.all([
    auditTatoeba({ inputDirectory: tatoebaDirectory }),
    commonVoiceTrainingEnabled
      ? auditCommonVoice({ inputDirectory: commonVoiceDirectory })
      : Promise.resolve({ status: "not-enabled", totalRecords: 0, issueCount: 0, files: [] })
  ]);

  const audits = [
    { source: "tatoeba", status: tatoebaAudit.status, totalRecords: tatoebaAudit.totalRecords ?? 0, issueCount: tatoebaAudit.issueCount ?? tatoebaAudit.issues?.length ?? 0 },
    { source: "mozilla-common-voice", status: commonVoiceAudit.status, totalRecords: commonVoiceAudit.totalRecords ?? 0, issueCount: commonVoiceAudit.issueCount ?? commonVoiceAudit.issues?.length ?? 0 }
  ];
  const blockedSources = audits.filter((item) =>
    item.status !== "no-corpus-found" && item.status !== "not-enabled" && !ACCEPTED_AUDIT_STATUSES.has(item.status)
  );
  if (blockedSources.length > 0) {
    return {
      schemaVersion: "external-training-input-manifest/1.0.0",
      status: "blocked",
      createdAt,
      totalRecords: 0,
      fileCount: 0,
      audits,
      blockedSources,
      manifestPath: null
    };
  }

  const files = [];
  if (ACCEPTED_AUDIT_STATUSES.has(tatoebaAudit.status)) {
    files.push(...normalizeTatoebaFiles(tatoebaAudit, outputDirectory, tatoebaDirectory));
  }
  if (commonVoiceTrainingEnabled && ACCEPTED_AUDIT_STATUSES.has(commonVoiceAudit.status)) {
    files.push(...normalizeCommonVoiceFiles(commonVoiceAudit, outputDirectory, commonVoiceDirectory));
  }

  if (files.length === 0) {
    return {
      schemaVersion: "external-training-input-manifest/1.0.0",
      status: "no-corpus-found",
      createdAt,
      targetLanguageCount: tatoeba.languageCodes.length,
      totalRecords: 0,
      fileCount: 0,
      languagesWithDataCount: 0,
      languageCoveragePercent: 0,
      languagesWithoutData: tatoeba.languageCodes.map((item) => item.base),
      audits,
      manifestPath: null
    };
  }

  const registeredLanguages = new Set(tatoeba.languageCodes.map((item) => item.base));
  const recordsByLanguage = new Map();
  const recordsBySource = new Map();
  let totalRecords = 0;
  for (const file of files) {
    if (!registeredLanguages.has(file.languageBase)) {
      throw new Error("El auditor devolvió un idioma fuera del catálogo objetivo: " + file.languageBase);
    }
    recordsByLanguage.set(file.languageBase, (recordsByLanguage.get(file.languageBase) ?? 0) + file.recordCount);
    recordsBySource.set(file.source, (recordsBySource.get(file.source) ?? 0) + file.recordCount);
    totalRecords += file.recordCount;
  }
  const languagesWithData = [...recordsByLanguage.keys()].sort();
  const languagesWithoutData = [...registeredLanguages].filter((base) => !recordsByLanguage.has(base)).sort();
  const languageCoveragePercent = Number(((languagesWithData.length / registeredLanguages.size) * 100).toFixed(2));
  const status = languagesWithoutData.length > 0 ? "ready-with-coverage-gaps" : "ready";
  const dateStamp = createdAt.slice(0, 10);
  const filename = "external-training-input-" + dateStamp + ".manifest.json";
  const manifestPath = path.join(outputDirectory, filename);
  const manifest = {
    schemaVersion: "external-training-input-manifest/1.0.0",
    status,
    createdAt,
    purpose: "external-corpora-model-training-only",
    split: "train-only",
    targetLanguageCount: registeredLanguages.size,
    languagesWithDataCount: languagesWithData.length,
    languagesWithoutData,
    languageCoveragePercent,
    totalRecords,
    fileCount: files.length,
    recordsByLanguage: Object.fromEntries([...recordsByLanguage.entries()].sort(([a], [b]) => a.localeCompare(b))),
    recordsBySource: Object.fromEntries([...recordsBySource.entries()].sort(([a], [b]) => a.localeCompare(b))),
    audits,
    files,
    dataPolicy: {
      transcriptTextCopiedIntoManifest: false,
      externalDataMergedIntoOwnCorpus: false,
      validationOrTestRowsIncluded: false,
      commonVoiceAudioIncluded: false,
      commonVoiceSpeakerIdentifiersIncluded: false,
      commonVoiceDatasetMayBeRehostedOrReshared: false
    },
    integrationBoundary: "This manifest indexes audited training files only; it does not train a model or define validation/test data."
  };
  const serialized = JSON.stringify(manifest, null, 2) + "\n";
  const manifestSha256 = sha256(serialized);
  if (options.write !== false) {
    await writeManifest(manifestPath, serialized, options.overwrite === true);
  }
  return {
    schemaVersion: manifest.schemaVersion,
    status: manifest.status,
    createdAt,
    totalRecords,
    fileCount: files.length,
    languagesWithDataCount: languagesWithData.length,
    languagesWithoutData,
    languageCoveragePercent,
    recordsBySource: manifest.recordsBySource,
    manifestSha256,
    manifestPath: options.write === false ? null : manifestPath,
    audits
  };
}

export function usageText() {
  return [
    "Prepara un manifiesto privado a partir de corpus externos ya auditados:",
    "  node scripts/prepare-external-training-manifest.mjs",
    "Opciones: --tatoeba-dir=RUTA, --common-voice-dir=RUTA, --output-dir=RUTA, --overwrite, --help",
    "No copia oraciones, no incorpora corpus externos al paquete propio y no entrena un modelo."
  ].join("\n");
}

async function main() {
  const options = parseOptions(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(usageText() + "\n");
    return;
  }
  assertExternalCorpusOperationDisabled("prepare-external-training-manifest.mjs");
  const result = await prepareExternalTrainingManifest(options);
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  if (result.status !== "ready" && result.status !== "ready-with-coverage-gaps") {
    process.exitCode = 1;
  }
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  main().catch((error) => {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  });
}
