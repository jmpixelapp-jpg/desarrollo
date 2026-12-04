#!/usr/bin/env node
/**
 * Batch intake for official Common Voice Scripted Speech 27.0 packages.
 * Accepts only exact base-locale packages in the checked-in metadata allowlist.
 * Source archives/TSV files remain local; only train transcript text is imported.
 */
import { createHash } from "node:crypto";
import { access, readFile, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { importCommonVoice, parseOptions } from "./import-common-voice-transcripts.mjs";
import { ensurePrivateOutputDirectory } from "./acquire-tatoeba-corpus.mjs";

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIRECTORY = path.resolve(SCRIPT_DIRECTORY, "..");
const REPOSITORY_ROOT = path.resolve(PROJECT_DIRECTORY, "..");
const PRIVATE_ACQUIRED_DIRECTORY = path.join(
  PROJECT_DIRECTORY, "data", "external-corpus", "acquired"
);
const DEFAULT_CATALOG_PATH = path.join(
  PROJECT_DIRECTORY, "data", "external-corpus", "common-voice-v27-availability.json"
);
const DEFAULT_OUTPUT_DIRECTORY = path.join(
  PROJECT_DIRECTORY, "data", "external-corpus", "acquired", "common-voice"
);
const BATCH_SCHEMA = "common-voice-v27-intake-manifest/1.0.0";
const RELEASE = "27.0";
const LICENSE = "CC0-1.0";
const DATASET_ID = /^[a-z0-9]{25}$/u;
const SHA256 = (value) => createHash("sha256").update(value).digest("hex");

function isPathWithin(parentPath, candidatePath) {
  const relative = path.relative(parentPath, candidatePath);
  return relative === "" ||
    (!path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(".." + path.sep));
}

function assertPrivateInputPath(candidatePath, label) {
  const resolved = path.resolve(candidatePath);
  if (isPathWithin(REPOSITORY_ROOT, resolved) &&
      !isPathWithin(PRIVATE_ACQUIRED_DIRECTORY, resolved)) {
    throw new TypeError(label + " debe permanecer fuera del repositorio o dentro de data/external-corpus/acquired/ (excluido de Git).");
  }
  return resolved;
}


export async function assertPrivateOutputDirectoryPhysical(candidatePath, roots = {}) {
  const repositoryRoot = path.resolve(roots.repositoryRoot ?? REPOSITORY_ROOT);
  const privateAcquiredDirectory = path.resolve(
    roots.privateAcquiredDirectory ?? PRIVATE_ACQUIRED_DIRECTORY
  );
  const resolved = path.resolve(candidatePath);
  if (isPathWithin(repositoryRoot, resolved) &&
      !isPathWithin(privateAcquiredDirectory, resolved)) {
    throw new TypeError("La salida Common Voice debe estar fuera del repositorio o bajo data/external-corpus/acquired/.");
  }
  let cursor = resolved;
  const missingSegments = [];
  const privateRootPath = privateAcquiredDirectory;
  const resolvedPrivateRoot = await realpath(privateRootPath).catch(() => privateRootPath);
  if (isPathWithin(repositoryRoot, resolvedPrivateRoot) &&
      !isPathWithin(privateRootPath, resolvedPrivateRoot)) {
    throw new TypeError("La raíz privada Common Voice apunta físicamente a una carpeta versionable del repositorio.");
  }
  while (true) {
    try {
      const physicalAncestor = await realpath(cursor);
      const physicalCandidate = path.resolve(physicalAncestor, ...missingSegments.reverse());
      if (isPathWithin(repositoryRoot, physicalCandidate) &&
          !isPathWithin(resolvedPrivateRoot, physicalCandidate)) {
        throw new TypeError("La ruta física Common Voice apunta a una carpeta versionable del repositorio.");
      }
      return resolved;
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
      const parent = path.dirname(cursor);
      if (parent === cursor) throw error;
      missingSegments.push(path.basename(cursor));
      cursor = parent;
    }
  }
}

export function parseBatchOptions(args) {
  const values = new Map();
  const flags = new Set();
  for (const arg of args) {
    if (arg === "--help") return Object.freeze({ help: true });
    if (arg === "--overwrite") {
      if (flags.has(arg)) throw new TypeError("Opción duplicada: --overwrite");
      flags.add(arg);
      continue;
    }
    const match = /^--([a-z-]+)=(.*)$/u.exec(arg);
    if (!match) throw new TypeError("Argumento no reconocido: " + arg);
    if (values.has(match[1])) throw new TypeError("Opción duplicada: --" + match[1]);
    values.set(match[1], match[2]);
  }
  const allowed = new Set(["manifest", "output-dir", "max-records", "captured-at"]);
  for (const key of values.keys()) {
    if (!allowed.has(key)) throw new TypeError("Opción no reconocida: --" + key);
  }
  const manifestPath = values.get("manifest");
  if (!manifestPath) throw new TypeError("Se requiere --manifest=RUTA.");
  const maxRecords = Number(values.get("max-records") ?? "50000");
  if (!Number.isSafeInteger(maxRecords) || maxRecords < 1 || maxRecords > 250000) {
    throw new TypeError("max-records debe estar entre 1 y 250000.");
  }
  const capturedAt = values.get("captured-at") ?? new Date().toISOString();
  if (!Number.isFinite(Date.parse(capturedAt))) {
    throw new TypeError("captured-at debe ser una fecha ISO válida.");
  }
  return Object.freeze({
    help: false,
    manifestPath: path.resolve(manifestPath),
    outputDirectory: path.resolve(values.get("output-dir") ?? DEFAULT_OUTPUT_DIRECTORY),
    maxRecords,
    capturedAt,
    overwrite: flags.has("--overwrite")
  });
}

async function readCatalog(dependencies) {
  if (dependencies.catalog) return dependencies.catalog;
  const catalogPath = path.resolve(dependencies.catalogPath ?? DEFAULT_CATALOG_PATH);
  return JSON.parse(await readFile(catalogPath, "utf8"));
}

export async function validateBatchManifest(manifest, manifestPath, catalog) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest) ||
      manifest.schemaVersion !== BATCH_SCHEMA ||
      manifest.release !== RELEASE ||
      manifest.license !== LICENSE ||
      !Array.isArray(manifest.datasets) ||
      manifest.datasets.length < 1 ||
      manifest.datasets.length > 27) {
    throw new TypeError("El manifiesto debe usar el esquema, release 27.0 y licencia CC0-1.0 admitidos.");
  }
  if (!catalog || catalog.schemaVersion !== "common-voice-package-availability/1.0.0" ||
      catalog.release !== RELEASE || catalog.license !== LICENSE ||
      !Array.isArray(catalog.packages) ||
      catalog.verifiedPackageMatchCount !== catalog.packages.length) {
    throw new Error("La lista local de paquetes oficiales no supera la validación de integridad.");
  }

  const allowlist = new Map();
  for (const item of catalog.packages) {
    if (!item || typeof item.languageBase !== "string" ||
        !/^[a-z]{2,3}$/u.test(item.languageBase) ||
        typeof item.locale !== "string" || item.locale !== item.languageBase ||
        !DATASET_ID.test(item.datasetId ?? "") ||
        item.datasetUrl !== "https://mozilladatacollective.com/datasets/" + item.datasetId ||
        allowlist.has(item.languageBase)) {
      throw new Error("La lista local contiene una entrada de paquete inválida o duplicada.");
    }
    allowlist.set(item.languageBase, item);
  }

  const seenLanguages = new Set();
  const seenInputPaths = new Set();
  const baseDirectory = path.dirname(path.resolve(manifestPath));
  const datasets = [];
  for (let index = 0; index < manifest.datasets.length; index++) {
    const item = manifest.datasets[index];
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new TypeError("Cada entrada de datasets debe ser un objeto.");
    }
    const { languageBase, locale, datasetId, trainTsvPath } = item;
    if (typeof languageBase !== "string" || !/^[a-z]{2,3}$/u.test(languageBase) ||
        typeof locale !== "string" || !DATASET_ID.test(datasetId ?? "") ||
        typeof trainTsvPath !== "string" || trainTsvPath.trim() !== trainTsvPath ||
        trainTsvPath.length === 0) {
      throw new TypeError("La entrada " + (index + 1) + " carece de idioma, locale, ID o ruta TSV válidos.");
    }
    if (seenLanguages.has(languageBase)) {
      throw new TypeError("El manifiesto repite el idioma " + languageBase + ".");
    }
    seenLanguages.add(languageBase);

    const approved = allowlist.get(languageBase);
    if (!approved || approved.locale !== locale || approved.datasetId !== datasetId) {
      throw new Error("Paquete no autorizado o locale no exacto para " + languageBase + ".");
    }
    const inputPath = path.isAbsolute(trainTsvPath)
      ? path.resolve(trainTsvPath)
      : path.resolve(baseDirectory, trainTsvPath);
    assertPrivateInputPath(inputPath, "Cada TSV Common Voice");
    if (!["train.tsv", "train.tsv.gz"].includes(path.basename(inputPath))) {
      throw new TypeError("Solo se admiten rutas terminadas en train.tsv o train.tsv.gz.");
    }
    const pathKey = inputPath.toLocaleLowerCase("en-US");
    if (seenInputPaths.has(pathKey)) {
      throw new TypeError("El manifiesto reutiliza una misma ruta de entrada para más de un idioma.");
    }
    seenInputPaths.add(pathKey);
    datasets.push(Object.freeze({
      languageBase,
      locale,
      datasetId,
      datasetUrl: approved.datasetUrl,
      inputPath
    }));
  }
  return Object.freeze(datasets);
}

async function atomicWrite(targetPath, value, overwrite) {
  await assertPrivateOutputDirectoryPhysical(path.dirname(targetPath));
  await ensurePrivateOutputDirectory(path.dirname(targetPath));
  await assertPrivateOutputDirectoryPhysical(path.dirname(targetPath));
  try {
    await access(targetPath);
    if (!overwrite) throw new Error("El recibo de lote ya existe; use --overwrite para reemplazarlo.");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  const temporary = targetPath + ".tmp-" + process.pid;
  try {
    await writeFile(temporary, value, { encoding: "utf8", flag: "wx", mode: 0o600 });
    await assertPrivateOutputDirectoryPhysical(path.dirname(targetPath));
    await rename(temporary, targetPath);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
}

export async function importCommonVoiceBatch(options, dependencies = {}) {
  if (!options || options.help || !options.manifestPath) {
    throw new TypeError("Se requieren opciones válidas de importación por lote.");
  }
  const declaredManifestPath = assertPrivateInputPath(options.manifestPath, "El manifiesto batch");
  const manifestPath = await realpath(declaredManifestPath);
  assertPrivateInputPath(manifestPath, "La ruta física del manifiesto batch");
  const outputDirectory = path.resolve(options.outputDirectory ?? DEFAULT_OUTPUT_DIRECTORY);
  if (isPathWithin(REPOSITORY_ROOT, outputDirectory) &&
      !isPathWithin(PRIVATE_ACQUIRED_DIRECTORY, outputDirectory)) {
    throw new TypeError("Las salidas con datos de entrenamiento dentro del repositorio solo pueden guardarse bajo data/external-corpus/acquired/; se recomienda una raíz privada externa.");
  }
  const manifestText = await readFile(manifestPath, "utf8");
  const manifest = JSON.parse(manifestText);
  const catalog = await readCatalog(dependencies);
  const datasets = await validateBatchManifest(manifest, manifestPath, catalog);

  // Resolve symlinks during preflight so a private-looking symlink cannot
  // redirect writes into a versioned directory or read a tracked input file.
  await assertPrivateOutputDirectoryPhysical(outputDirectory);
  await ensurePrivateOutputDirectory(outputDirectory);
  await assertPrivateOutputDirectoryPhysical(outputDirectory);
  const resolvedAcquiredDirectory = await realpath(PRIVATE_ACQUIRED_DIRECTORY).catch(() => PRIVATE_ACQUIRED_DIRECTORY);
  const resolvedOutputDirectory = await realpath(outputDirectory);
  if (isPathWithin(REPOSITORY_ROOT, resolvedOutputDirectory) &&
      !isPathWithin(resolvedAcquiredDirectory, resolvedOutputDirectory)) {
    throw new TypeError("La ruta física de salida apunta a un directorio versionable del repositorio.");
  }

  // Preflight every source before writing the first language file.
  for (const item of datasets) {
    const physicalInput = await realpath(item.inputPath);
    if (isPathWithin(REPOSITORY_ROOT, physicalInput) &&
        !isPathWithin(resolvedAcquiredDirectory, physicalInput)) {
      throw new TypeError("La ruta física de un TSV apunta a datos versionables del repositorio.");
    }
    const info = await stat(physicalInput);
    if (!info.isFile()) throw new TypeError("Cada train.tsv debe ser un archivo regular.");
  }
  const dateStamp = options.capturedAt.slice(0, 10);
  const receiptName = "common-voice-v27-batch-" + dateStamp + ".receipt.json";
  const receiptPath = path.join(outputDirectory, receiptName);
  const expectedOutputs = datasets.flatMap((item) => [
    path.join(outputDirectory, "common-voice-" + item.languageBase + "-27.0-" + dateStamp + ".training.jsonl"),
    path.join(outputDirectory, "common-voice-" + item.languageBase + "-27.0-" + dateStamp + ".summary.json")
  ]);
  if (!options.overwrite) {
    for (const existingPath of [...expectedOutputs, receiptPath]) {
      try {
        await access(existingPath);
        throw new Error("Ya existe una salida para la fecha seleccionada; use --overwrite tras revisar los datos.");
      } catch (error) {
        if (error?.code !== "ENOENT") throw error;
      }
    }
  }

  const results = [];
  for (const item of datasets) {
    try {
      const importOptions = parseOptions([
        "--input=" + item.inputPath,
        "--language=" + item.languageBase,
        "--locale=" + item.locale,
        "--release=" + RELEASE,
        "--license=" + LICENSE,
        "--dataset-id=" + item.datasetId,
        "--max-records=" + options.maxRecords,
        "--captured-at=" + options.capturedAt,
        "--output-dir=" + options.outputDirectory,
        ...(options.overwrite ? ["--overwrite"] : [])
      ]);
      const result = await importCommonVoice(importOptions, dependencies);
      results.push({
        languageBase: item.languageBase,
        locale: item.locale,
        datasetId: item.datasetId,
        datasetUrl: item.datasetUrl,
        status: result.status,
        acceptedRecords: result.acceptedRecords,
        inputFileSha256: result.inputFileSha256,
        outputFile: result.outputFile,
        outputFileSha256: result.outputFileSha256,
        summaryFile: path.basename(result.manifestPath)
      });
    } catch (error) {
      results.push({
        languageBase: item.languageBase,
        locale: item.locale,
        datasetId: item.datasetId,
        datasetUrl: item.datasetUrl,
        status: "failed",
        failureType: error?.name === "TypeError" ? "invalid-input" : "import-failed"
      });
    }
  }

  const imported = results.filter((item) => item.status === "acquired");
  const acceptedRecords = imported.reduce((total, item) => total + item.acceptedRecords, 0);
  const status = imported.length === datasets.length ? "acquired" : imported.length > 0 ? "partial" : "blocked";
  const receipt = {
    schemaVersion: "common-voice-v27-batch-receipt/1.0.0",
    status,
    release: RELEASE,
    license: LICENSE,
    trainingPurpose: "model-training-only",
    split: "train-only",
    packageCountRequested: datasets.length,
    packageCountImported: imported.length,
    acceptedRecords,
    overwriteUsed: options.overwrite,
    manifestSha256: SHA256(manifestText),
    packages: results,
    privacy: {
      transcriptTextIncluded: false,
      speakerIdentifiersIncluded: false,
      clipPathsIncluded: false,
      audioIncluded: false,
      demographicsIncluded: false,
      privateInputPathsIncluded: false
    },
    capturedAt: options.capturedAt
  };
  await atomicWrite(receiptPath, JSON.stringify(receipt, null, 2) + "\n", options.overwrite);
  return Object.freeze({ ...receipt, receiptPath });
}

export function usageText() {
  return [
    "Importación Common Voice v27.0 por manifiesto local (solo transcripciones train):",
    "  node scripts/import-common-voice-batch.mjs --manifest=RUTA\manifest.json",
    "Manifiesto JSON: common-voice-v27-intake-manifest/1.0.0 con release, license y datasets[].",
    "Cada entrada declara languageBase, locale, datasetId oficial y trainTsvPath.",
    "Opciones: --manifest=RUTA, --output-dir=RUTA, --max-records=50000, --captured-at=ISO, --overwrite, --help",
    "Los IDs y locales deben coincidir exactamente con common-voice-v27-availability.json."
  ].join("\n");
}

async function main() {
  const options = parseBatchOptions(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(usageText() + "\n");
    return;
  }
  const result = await importCommonVoiceBatch(options);
  const { receiptPath, ...publicResult } = result;
  process.stdout.write(JSON.stringify({ ...publicResult, receiptFile: path.basename(receiptPath) }, null, 2) + "\n");
  if (result.status !== "acquired") process.exitCode = 1;
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--help") {
    process.stdout.write("DESACTIVADO: la importación por lotes Common Voice está retirada para corpus externo. Solo se autoriza texto CC0 en memoria para pruebas RUNTIME-30.\n");
  } else {
    process.stderr.write("DESACTIVADO: la importación por lotes almacenaría corpus externo para entrenamiento. Use scripts/acquire-cc0-test-corpus.mjs para pruebas CC0 temporales.\n");
    process.exitCode = 2;
  }
}
