#!/usr/bin/env node
/**
 * Creates a private Common Voice v27 intake manifest from the checked-in
 * exact-locale allowlist. It never downloads archives or reads transcript data.
 */
import { access, mkdir, readFile, realpath, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIRECTORY = path.resolve(SCRIPT_DIRECTORY, "..");
const REPOSITORY_ROOT = path.resolve(PROJECT_DIRECTORY, "..");
const DEFAULT_CATALOG_PATH = path.join(
  PROJECT_DIRECTORY, "data", "external-corpus", "common-voice-v27-availability.json"
);

export function parseTemplateOptions(args) {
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
  const allowed = new Set(["output", "languages"]);
  for (const key of values.keys()) {
    if (!allowed.has(key)) throw new TypeError("Opción no reconocida: --" + key);
  }
  const outputPath = values.get("output");
  if (!outputPath) throw new TypeError("Se requiere --output=RUTA fuera del repositorio.");
  const languageValue = values.get("languages");
  const languages = languageValue === undefined
    ? null
    : languageValue.split(",").map((item) => item.trim()).filter(Boolean);
  if (languages && (languages.length === 0 || languages.some((item) => !/^[a-z]{2,3}$/u.test(item)))) {
    throw new TypeError("languages debe ser una lista de códigos base separados por comas.");
  }
  if (languages && new Set(languages).size !== languages.length) {
    throw new TypeError("La lista de idiomas contiene duplicados.");
  }
  return Object.freeze({
    help: false,
    outputPath: path.resolve(outputPath),
    languages: languages ? Object.freeze(languages) : null,
    overwrite: flags.has("--overwrite")
  });
}

function assertValidCatalog(catalog) {
  if (!catalog || catalog.schemaVersion !== "common-voice-package-availability/1.0.0" ||
      catalog.release !== "27.0" || catalog.license !== "CC0-1.0" ||
      !Array.isArray(catalog.packages) ||
      catalog.verifiedPackageMatchCount !== catalog.packages.length) {
    throw new Error("El catálogo local Common Voice no cumple el contrato de release 27.0/CC0-1.0.");
  }
  const seen = new Set();
  for (const item of catalog.packages) {
    if (!item || typeof item.languageBase !== "string" ||
        !/^[a-z]{2,3}$/u.test(item.languageBase) ||
        item.locale !== item.languageBase ||
        !/^[a-z0-9]{25}$/u.test(item.datasetId ?? "") ||
        item.datasetUrl !== "https://mozilladatacollective.com/datasets/" + item.datasetId ||
        seen.has(item.languageBase)) {
      throw new Error("El catálogo local contiene un paquete base duplicado o no verificable.");
    }
    seen.add(item.languageBase);
  }
  return seen;
}

function isInsideRepository(candidatePath) {
  const relative = path.relative(REPOSITORY_ROOT, candidatePath);
  return relative === "" ||
    (!path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(".." + path.sep));
}

async function createPrivateOutputDirectory(directoryPath) {
  const resolved = path.resolve(directoryPath);
  let cursor = resolved;
  const missingSegments = [];

  while (true) {
    try {
      const physicalAncestor = await realpath(cursor);
      const missingInOrder = missingSegments.slice().reverse();
      const physicalCandidate = path.resolve(physicalAncestor, ...missingInOrder);
      if (isInsideRepository(physicalCandidate)) {
        throw new TypeError("La ruta física de salida del manifiesto apunta a una carpeta versionable del repositorio.");
      }

      let createCursor = cursor;
      for (const segment of missingInOrder) {
        createCursor = path.join(createCursor, segment);
        try {
          await mkdir(createCursor, { mode: 0o700 });
        } catch (error) {
          if (error?.code !== "EEXIST") throw error;
        }
      }

      const physicalDirectory = await realpath(resolved);
      if (isInsideRepository(physicalDirectory)) {
        throw new TypeError("La ruta física de salida del manifiesto apunta a una carpeta versionable del repositorio.");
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

async function atomicWrite(targetPath, content, overwrite) {
  await createPrivateOutputDirectory(path.dirname(targetPath));
  try {
    await access(targetPath);
    if (!overwrite) throw new Error("El manifiesto ya existe; use --overwrite solo para reemplazarlo expresamente.");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  const temporary = targetPath + ".tmp-" + process.pid;
  try {
    await writeFile(temporary, content, { encoding: "utf8", flag: "wx", mode: 0o600 });
    await rename(temporary, targetPath);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
}

export async function createCommonVoiceBatchManifest(options, dependencies = {}) {
  if (!options || options.help || !options.outputPath) {
    throw new TypeError("Se requieren opciones válidas para crear el manifiesto privado.");
  }
  if (isInsideRepository(options.outputPath)) {
    throw new TypeError("El manifiesto contiene rutas locales y debe guardarse fuera del repositorio.");
  }
  await createPrivateOutputDirectory(path.dirname(options.outputPath));
  const catalogPath = path.resolve(dependencies.catalogPath ?? DEFAULT_CATALOG_PATH);
  const catalog = dependencies.catalog ??
    JSON.parse(await readFile(catalogPath, "utf8"));
  const available = assertValidCatalog(catalog);
  const requested = options.languages ?? [...available];
  for (const language of requested) {
    if (!available.has(language)) {
      throw new Error("No existe un paquete exacto de locale base en el catálogo para " + language + ".");
    }
  }
  const byLanguage = new Map(catalog.packages.map((item) => [item.languageBase, item]));
  const datasets = requested.slice().sort().map((languageBase) => {
    const item = byLanguage.get(languageBase);
    return {
      languageBase,
      locale: item.locale,
      datasetId: item.datasetId,
      trainTsvPath: languageBase + "/train.tsv"
    };
  });
  const manifest = {
    schemaVersion: "common-voice-v27-intake-manifest/1.0.0",
    release: "27.0",
    license: "CC0-1.0",
    createdAt: new Date().toISOString(),
    sourceCatalog: "common-voice-v27-availability.json",
    datasets
  };
  await atomicWrite(options.outputPath, JSON.stringify(manifest, null, 2) + "\n", options.overwrite);
  return Object.freeze({
    status: "created",
    outputFile: path.basename(options.outputPath),
    packageCount: datasets.length,
    languages: datasets.map((item) => item.languageBase),
    archiveDownloadsPerformed: false,
    transcriptDataRead: false,
    manifest
  });
}

export function usageText() {
  return [
    "Crea un manifiesto privado desde los paquetes Common Voice 27.0 exactos del catálogo.",
    "  node scripts/create-common-voice-batch-manifest.mjs --output=D:/CV27/intake-manifest.json --languages=ta,ur",
    "  node scripts/create-common-voice-batch-manifest.mjs --output=D:/CV27/intake-manifest.json",
    "La segunda forma incluye los 27 idiomas exactos; elimina del manifiesto los que no hayas descargado.",
    "Opciones: --output=RUTA (obligatorio, fuera del repositorio), --languages=es,ta,ur, --overwrite, --help",
    "No descarga paquetes ni importa datos."
  ].join("\n");
}

async function main() {
  const options = parseTemplateOptions(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(usageText() + "\n");
    return;
  }
  const result = await createCommonVoiceBatchManifest(options);
  const { manifest, ...report } = result;
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  main().catch((error) => {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  });
}
