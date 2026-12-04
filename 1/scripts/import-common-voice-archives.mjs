#!/usr/bin/env node
import { assertExternalCorpusOperationDisabled } from "./external-corpus-policy.mjs";
/**
 * Batch import of locally downloaded Common Voice Scripted Speech 27.0 archives.
 * Only exact catalogued CC0-1.0 packages are accepted. The extractor imports
 * train.tsv only, strips speaker IDs/clip paths/audio/demographics and writes
 * private training records that the existing audited Tatoeba/Common Voice
 * manifest builder can combine.
 */
import { createHash } from "node:crypto";
import { access, lstat, readFile, realpath, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  assertPrivateOutputDirectoryPhysical,
  ensurePrivateOutputDirectory,
  loadSourceRegistry
} from "./acquire-tatoeba-corpus.mjs";
import { extractAndImportCommonVoiceArchive } from "./extract-common-voice-train-from-archive.mjs";

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIRECTORY = path.resolve(SCRIPT_DIRECTORY, "..");
const REPOSITORY_ROOT = path.resolve(PROJECT_DIRECTORY, "..");
const DEFAULT_CATALOG_PATH = path.join(PROJECT_DIRECTORY, "data", "external-corpus", "common-voice-v27-availability.json");
const RELEASE = "27.0";
const LICENSE = "CC0-1.0";
const DEFAULT_LANGUAGE_SET = Object.freeze([
  "ko", "ur", "tr", "fa", "id", "vi", "el", "ro", "th", "ta"
]);

function isWithin(parentPath, candidatePath) {
  const relative = path.relative(path.resolve(parentPath), path.resolve(candidatePath));
  return relative === "" ||
    (!path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(".." + path.sep));
}

function positiveInteger(value, name, maximum) {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) {
    throw new TypeError(name + " debe ser un entero entre 1 y " + maximum + ".");
  }
  return parsed;
}

export function parseOptions(args) {
  const values = new Map();
  let overwrite = false;
  let allowPartial = false;
  let help = false;
  for (const arg of args) {
    if (arg === "--overwrite") {
      if (overwrite) throw new TypeError("Opción duplicada: --overwrite");
      overwrite = true;
      continue;
    }
    if (arg === "--allow-partial") {
      if (allowPartial) throw new TypeError("Opción duplicada: --allow-partial");
      allowPartial = true;
      continue;
    }
    if (arg === "--help") {
      if (help) throw new TypeError("Opción duplicada: --help");
      help = true;
      continue;
    }
    const match = /^--([a-z-]+)=(.*)$/u.exec(arg);
    if (!match) throw new TypeError("Argumento no reconocido: " + arg);
    if (values.has(match[1])) throw new TypeError("Opción duplicada: --" + match[1]);
    values.set(match[1], match[2]);
  }
  const allowed = new Set(["package-dir", "languages", "output-dir", "max-records", "delay-ms", "captured-at"]);
  for (const key of values.keys()) if (!allowed.has(key)) throw new TypeError("Opción no reconocida: --" + key);

  const packageDirectoryValue = values.get("package-dir");
  const outputDirectoryValue = values.get("output-dir");
  if (!help && (!packageDirectoryValue?.trim() || !outputDirectoryValue?.trim())) {
    throw new TypeError("Se requieren --package-dir=RUTA y --output-dir=RUTA.");
  }
  const languageValue = values.get("languages") ?? DEFAULT_LANGUAGE_SET.join(",");
  const languages = languageValue === "all" ? null : languageValue.split(",").map((item) => item.trim());
  if (languages && (languages.length === 0 || languages.some((item) => !/^[a-z]{2,3}$/u.test(item)))) {
    throw new TypeError("--languages debe ser all o una lista de códigos base.");
  }
  if (languages && new Set(languages).size !== languages.length) {
    throw new TypeError("--languages no puede repetir códigos.");
  }
  const maxRecords = positiveInteger(values.get("max-records") ?? "50000", "max-records", 1_000_000);
  const delayMs = Number(values.get("delay-ms") ?? "150");
  if (!Number.isInteger(delayMs) || delayMs < 0 || delayMs > 60000) {
    throw new TypeError("delay-ms debe estar entre 0 y 60000.");
  }
  const capturedAt = values.get("captured-at") ?? new Date().toISOString();
  if (!Number.isFinite(Date.parse(capturedAt))) throw new TypeError("captured-at debe ser ISO válido.");
  return Object.freeze({
    help,
    packageDirectory: packageDirectoryValue ? path.resolve(packageDirectoryValue) : null,
    languages: languages ? Object.freeze(languages) : "all",
    outputDirectory: outputDirectoryValue ? path.resolve(outputDirectoryValue) : null,
    maxRecords,
    delayMs,
    capturedAt,
    overwrite,
    allowPartial
  });
}

async function resolvePrivatePackageDirectory(candidatePath) {
  const declared = path.resolve(candidatePath);
  const info = await lstat(declared);
  if (!info.isDirectory() || info.isSymbolicLink()) {
    throw new TypeError("package-dir debe ser una carpeta regular, no un symlink.");
  }
  const physical = await realpath(declared);
  if (isWithin(REPOSITORY_ROOT, physical)) {
    throw new TypeError("Los archivos Common Voice descargados deben estar fuera del repositorio.");
  }
  return physical;
}

function validateCatalog(catalog) {
  if (!catalog || catalog.schemaVersion !== "common-voice-package-availability/1.0.0" ||
      catalog.release !== RELEASE || catalog.license !== LICENSE ||
      !Array.isArray(catalog.packages) ||
      catalog.verifiedPackageMatchCount !== catalog.packages.length) {
    throw new Error("El catálogo Common Voice local no cumple release 27.0 / CC0-1.0 verificado.");
  }
  const ids = new Set();
  const languages = new Set();
  for (const item of catalog.packages) {
    if (!item || !/^[a-z]{2,3}$/u.test(item.languageBase ?? "") ||
        item.locale !== item.languageBase ||
        !/^[a-z0-9]{25}$/u.test(item.datasetId ?? "") ||
        item.datasetUrl !== "https://mozilladatacollective.com/datasets/" + item.datasetId ||
        ids.has(item.datasetId) || languages.has(item.languageBase)) {
      throw new Error("El catálogo Common Voice contiene un paquete o locale inválido/duplicado.");
    }
    ids.add(item.datasetId);
    languages.add(item.languageBase);
  }
  return new Map(catalog.packages.map((item) => [item.languageBase, item]));
}

async function resolveArchive(packageDirectory, languageBase) {
  const candidates = [
    path.join(packageDirectory, languageBase + ".tar.gz"),
    path.join(packageDirectory, languageBase + ".tgz")
  ];
  for (const candidate of candidates) {
    try {
      const info = await lstat(candidate);
      if (!info.isFile() || info.isSymbolicLink()) {
        throw new TypeError("El paquete " + languageBase + " debe ser un archivo regular sin symlink.");
      }
      const physical = await realpath(candidate);
      if (!isWithin(packageDirectory, physical)) {
        throw new TypeError("El archivo del paquete Common Voice apunta fuera de package-dir.");
      }
      return physical;
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
    }
  }
  return null;
}

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

export async function importCommonVoiceArchiveBatch(options, dependencies = {}) {
  if (!options || options.help || !options.packageDirectory || !options.outputDirectory) {
    throw new TypeError("Se requieren opciones válidas de importación Common Voice.");
  }
  const { registry } = await (dependencies.loadSourceRegistry ?? loadSourceRegistry)(dependencies.registryPath);
  const authorization = registry.projectOwnerAuthorization;
  const source = registry.sources?.find((item) => item.id === "mozilla-common-voice");
  if (authorization?.status !== "active" ||
      !authorization.allowedUses?.includes("training") ||
      source?.license !== LICENSE ||
      !source.trainingLicensePolicy?.allowed?.includes(LICENSE)) {
    throw new Error("Importación bloqueada: no hay permiso activo ni licencia Common Voice CC0-1.0 en el registro del propietario.");
  }
  const catalog = dependencies.catalog ??
    JSON.parse(await readFile(dependencies.catalogPath ?? DEFAULT_CATALOG_PATH, "utf8"));
  const byLanguage = validateCatalog(catalog);
  const packageDirectory = await resolvePrivatePackageDirectory(options.packageDirectory);
  const outputDirectory = path.resolve(options.outputDirectory);
  if (isWithin(REPOSITORY_ROOT, outputDirectory) &&
      !isWithin(path.join(PROJECT_DIRECTORY, "data", "external-corpus", "acquired"), outputDirectory)) {
    throw new TypeError("output-dir debe estar fuera del repositorio o en acquired/ excluido de Git.");
  }
  await assertPrivateOutputDirectoryPhysical(outputDirectory);
  await ensurePrivateOutputDirectory(outputDirectory);
  await assertPrivateOutputDirectoryPhysical(outputDirectory);

  const selectedLanguages = options.languages === "all"
    ? [...byLanguage.keys()].sort()
    : [...options.languages];
  for (const lang of selectedLanguages) {
    if (!byLanguage.has(lang)) throw new Error("No existe paquete CC0-1.0 verificado para " + lang + ".");
  }

  const importArchive = dependencies.extractAndImportCommonVoiceArchive ?? extractAndImportCommonVoiceArchive;
  const results = [];
  let totalRecords = 0;
  let importedCount = 0;
  const missingArchives = [];
  for (const languageBase of selectedLanguages) {
    const pkg = byLanguage.get(languageBase);
    const archivePath = await resolveArchive(packageDirectory, languageBase);
    if (!archivePath) {
      missingArchives.push(languageBase);
      results.push({
        languageBase,
        locale: pkg.locale,
        datasetId: pkg.datasetId,
        status: "archive-missing"
      });
      continue;
    }
    try {
      const result = await importArchive({
        archivePath,
        languageBase,
        locale: pkg.locale,
        release: RELEASE,
        license: LICENSE,
        datasetId: pkg.datasetId,
        maxRecords: options.maxRecords,
        outputDirectory,
        capturedAt: options.capturedAt,
        overwrite: options.overwrite
      }, dependencies);
      if (result.status === "acquired") {
        importedCount++;
        totalRecords += result.importedTraining?.acceptedRecords ?? result.acceptedRecords ?? 0;
      }
      results.push({
        languageBase,
        locale: pkg.locale,
        datasetId: pkg.datasetId,
        status: result.status,
        acceptedRecords: result.importedTraining?.acceptedRecords ?? result.acceptedRecords ?? 0,
        sourceArchiveSha256: result.source?.archiveSha256 ?? result.archiveSha256 ?? null,
        outputFileSha256: result.importedTraining?.outputFileSha256 ?? result.outputFileSha256 ?? null
      });
    } catch (error) {
      results.push({
        languageBase,
        locale: pkg.locale,
        datasetId: pkg.datasetId,
        status: "failed",
        errorCode: typeof error?.code === "string" ? error.code : "import-failed"
      });
    }
    if (options.delayMs > 0) await new Promise((resolve) => setTimeout(resolve, options.delayMs));
  }

  const status = importedCount === selectedLanguages.length
    ? "acquired"
    : importedCount > 0 ? "partial" : "blocked";
  const report = {
    schemaVersion: "common-voice-v27-archive-batch-report/1.0.0",
    status,
    source: "mozilla-common-voice",
    release: RELEASE,
    license: LICENSE,
    usagePurpose: "model-training-only",
    targetPackages: selectedLanguages.length,
    packagesImported: importedCount,
    packagesMissing: missingArchives,
    packagesFailed: results.filter((item) => item.status === "failed").map((item) => item.languageBase),
    totalRecords: totalRecords,
    outputDirectory,
    sourceTextPrinted: false,
    audioImported: false,
    speakerIdentifiersRetained: false,
    clipPathsRetained: false,
    demographicsRetained: false,
    rawTsvRetained: false,
    dataUploadedAsArtifact: false,
    languages: results
  };
  const reportText = JSON.stringify(report, null, 2) + "\n";
  report.reportSha256 = sha256(reportText);
  const reportPath = path.join(outputDirectory, "common-voice-v27-archive-batch-report.json");
  await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", {
    encoding: "utf8",
    flag: options.overwrite ? "w" : "wx",
    mode: 0o600
  });
  return Object.freeze({ ...report, reportPath });
}

export function usageText() {
  return [
    "Importa lotes de paquetes Common Voice Scripted Speech 27.0 descargados localmente.",
    "  node scripts/import-common-voice-archives.mjs --package-dir=RUTA --output-dir=RUTA_PRIVADA",
    "  --languages=ko,ur,tr,fa,id,vi,el,ro,th,ta --max-records=50000",
    "Nombres esperados dentro de package-dir: ko.tar.gz, ur.tar.gz, ... o .tgz.",
    "Solo paquetes del catálogo oficial CC0-1.0/release 27.0; procesa train.tsv y no guarda audio/speaker IDs."
  ].join("\n");
}

async function main() {
  const options = parseOptions(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(usageText() + "\n");
    return;
  }
  assertExternalCorpusOperationDisabled("import-common-voice-archives.mjs");
  const result = await importCommonVoiceArchiveBatch(options);
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  if (result.status !== "acquired" && !(options.allowPartial && result.status === "partial")) process.exitCode = 1;
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  main().catch((error) => {
    process.stderr.write(String(error?.message ?? "Common Voice archive import failed.") + "\n");
    process.exitCode = 2;
  });
}
