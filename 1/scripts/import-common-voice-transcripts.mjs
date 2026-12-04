#!/usr/bin/env node
/**
 * Common Voice v27.0 local transcript intake.
 * Reads only the validated train.tsv partition. Does not ingest audio or
 * retain speaker IDs, demographic metadata, clip paths, or raw TSV rows.
 */
import { createHash } from "node:crypto";
import { once } from "node:events";
import { createReadStream, createWriteStream } from "node:fs";
import { access, mkdtemp, open, readFile, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { PassThrough, Transform } from "node:stream";
import { finished, pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ensurePrivateOutputDirectory, loadSourceRegistry } from "./acquire-tatoeba-corpus.mjs";

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIRECTORY = path.resolve(SCRIPT_DIRECTORY, "..");
const REPOSITORY_ROOT = path.resolve(PROJECT_DIRECTORY, "..");
const PRIVATE_ACQUIRED_DIRECTORY = path.join(PROJECT_DIRECTORY, "data", "external-corpus", "acquired");
const DEFAULT_OUTPUT_DIRECTORY = path.join(PROJECT_DIRECTORY, "data", "external-corpus", "acquired", "common-voice");
const DEFAULT_CATALOG_PATH = path.join(PROJECT_DIRECTORY, "data", "external-corpus", "common-voice-v27-availability.json");
const SOURCE_ID = "mozilla-common-voice";
const RELEASE = "27.0";
const LICENSE = "CC0-1.0";
const LICENSE_URL = "https://creativecommons.org/publicdomain/zero/1.0/";
const DATASET_DOCUMENTATION_URL = "https://common-voice.github.io/common-voice-docs/en/datasets/";
const DATA_COLLECTIVE_URL = "https://mozilladatacollective.com/";
const CONTACT_PATTERN = /(?:[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|https?:\/\/\S+|www\.\S+)/iu;
const CONTROL_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u;
const MAX_LINE_LENGTH = 100_000;
const MAX_TEXT_LENGTH = 10_000;
const MAX_RECORDS = 1_000_000;

const sha256 = (value) => createHash("sha256").update(value).digest("hex");

function isPathWithin(parentPath, candidatePath) {
  const relative = path.relative(path.resolve(parentPath), path.resolve(candidatePath));
  return relative === "" ||
    (!path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(".." + path.sep));
}

function assertPrivateOutputDirectory(candidatePath) {
  const resolved = path.resolve(candidatePath);
  if (isPathWithin(REPOSITORY_ROOT, resolved) &&
      !isPathWithin(PRIVATE_ACQUIRED_DIRECTORY, resolved)) {
    throw new TypeError(
      "El directorio de salida debe estar fuera del repositorio o bajo data/external-corpus/acquired/ (excluido de Git)."
    );
  }
  return resolved;
}

async function assertPrivateOutputDirectoryPhysical(candidatePath) {
  const resolved = assertPrivateOutputDirectory(candidatePath);
  let cursor = resolved;
  const missingSegments = [];

  while (true) {
    try {
      const physicalAncestor = await realpath(cursor);
      const physicalCandidate = path.resolve(physicalAncestor, ...missingSegments.reverse());
      if (isPathWithin(REPOSITORY_ROOT, physicalCandidate) &&
          !isPathWithin(PRIVATE_ACQUIRED_DIRECTORY, physicalCandidate)) {
        throw new TypeError(
          "El destino físico Common Voice apunta a una carpeta versionada del repositorio; use data/external-corpus/acquired/ o una ruta privada externa."
        );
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



async function resolvePrivateInputFile(candidatePath) {
  const declaredPath = path.resolve(candidatePath);
  const physicalPath = await realpath(declaredPath);
  if (isPathWithin(REPOSITORY_ROOT, physicalPath) &&
      !isPathWithin(PRIVATE_ACQUIRED_DIRECTORY, physicalPath)) {
    throw new TypeError(
      "La ruta física del TSV Common Voice apunta a datos versionables del repositorio; " +
      "use una ubicación privada externa o data/external-corpus/acquired/."
    );
  }
  const info = await stat(physicalPath);
  if (!info.isFile()) {
    throw new TypeError("La entrada Common Voice debe resolver a un archivo regular.");
  }
  return Object.freeze({ path: physicalPath, info });
}

export function parseTsvRow(line) {
  const fields = [];
  let field = "";
  let quoted = false;
  let afterQuote = false;
  for (let index = 0; index < line.length; index++) {
    const char = line[index];
    if (quoted) {
      if (char === '"') {
        if (line[index + 1] === '"') {
          field += '"';
          index++;
        } else {
          quoted = false;
          afterQuote = true;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (afterQuote) {
      if (char === "\t") {
        fields.push(field);
        field = "";
        afterQuote = false;
      } else {
        throw new Error("TSV contiene caracteres después de cerrar un campo entrecomillado.");
      }
      continue;
    }
    if (char === "\t") {
      fields.push(field);
      field = "";
    } else if (char === '"' && field.length === 0) {
      quoted = true;
    } else if (char === '"') {
      throw new Error("TSV contiene una comilla no escapada.");
    } else {
      field += char;
    }
  }
  if (quoted) throw new Error("TSV contiene un campo entrecomillado sin cierre.");
  fields.push(field);
  return fields;
}

function validateLocale(languageBase, locale) {
  if (typeof locale !== "string" || !/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u.test(locale)) {
    throw new TypeError("locale debe ser un tag de idioma BCP 47 explícito.");
  }
  const normalized = locale.toLowerCase();
  if (normalized !== languageBase && !normalized.startsWith(languageBase + "-") &&
      !(languageBase === "no" && (normalized === "nb" || normalized.startsWith("nb-")))) {
    throw new TypeError("El locale no corresponde al idioma base seleccionado; use un mapeo explícito revisado.");
  }
  return locale;
}

export function parseOptions(args) {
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
  const allowed = new Set(["input", "language", "locale", "release", "license", "dataset-id", "max-records", "output-dir", "captured-at"]);
  for (const key of values.keys()) if (!allowed.has(key)) throw new TypeError("Opción no reconocida: --" + key);

  const inputPath = values.get("input");
  const languageBase = values.get("language");
  if (!inputPath || !languageBase) throw new TypeError("Se requieren --input=RUTA y --language=CODIGO.");
  if (!/^[a-z]{2,3}$/u.test(languageBase)) throw new TypeError("language debe ser un código base de dos o tres letras.");
  if (!values.has("release") || !values.has("license") || !values.has("locale")) {
    throw new TypeError("Debe confirmar explícitamente --release=27.0, --license=CC0-1.0 y --locale=BCP47 desde la ficha descargada.");
  }
  const release = values.get("release");
  const license = values.get("license");
  if (release !== RELEASE) throw new TypeError("Este importador solo admite Common Voice Scripted Speech 27.0.");
  if (license !== LICENSE) throw new TypeError("Solo se admite CC0-1.0 para este flujo de Common Voice.");
  const datasetId = values.get("dataset-id");
  if (!datasetId || !/^[a-z0-9]{25}$/u.test(datasetId)) {
    throw new TypeError("Se requiere --dataset-id con el identificador oficial de 25 caracteres del catálogo.");
  }
  const locale = validateLocale(languageBase, values.get("locale"));
  const maxRecords = Number(values.get("max-records") ?? "50000");
  if (!Number.isSafeInteger(maxRecords) || maxRecords < 1 || maxRecords > MAX_RECORDS) {
    throw new TypeError("max-records debe estar entre 1 y " + MAX_RECORDS + ".");
  }
  const capturedAt = values.get("captured-at") ?? new Date().toISOString();
  if (!Number.isFinite(Date.parse(capturedAt))) throw new TypeError("captured-at debe ser una fecha ISO válida.");
  const resolvedInputPath = path.resolve(inputPath);
  const filename = path.basename(resolvedInputPath);
  if (filename !== "train.tsv" && filename !== "train.tsv.gz") {
    throw new TypeError("Solo se admite train.tsv o train.tsv.gz; dev/test/validated/other quedan fuera de entrenamiento.");
  }
  return Object.freeze({
    help: false,
    inputPath: resolvedInputPath,
    languageBase,
    locale,
    release,
    license,
    datasetId,
    maxRecords,
    capturedAt,
    overwrite: flags.has("--overwrite"),
    outputDirectory: assertPrivateOutputDirectory(values.get("output-dir") ?? DEFAULT_OUTPUT_DIRECTORY)
  });
}

function streamTsv(inputPath) {
  const source = createReadStream(inputPath);
  const inputHash = createHash("sha256");
  let inputBytes = 0;
  const hashingStream = new Transform({
    transform(chunk, encoding, callback) {
      inputHash.update(chunk);
      inputBytes += chunk.length;
      callback(null, chunk);
    }
  });
  const decompressed = inputPath.endsWith(".gz") ? createGunzip() : new PassThrough();
  let pipelineDone;
  return {
    source,
    hashingStream,
    decompressed,
    readable: decompressed,
    inputHash,
    get inputBytes() { return inputBytes; },
    get pipelineDone() { return pipelineDone; },
    start() {
      if (pipelineDone) throw new Error("El stream TSV ya fue iniciado.");
      // pipeline() propagates failures from the source, hasher and optional
      // gzip decoder; start only after readline is attached to avoid losing
      // the first header line on fast local files.
      pipelineDone = pipeline(source, hashingStream, decompressed);
      pipelineDone.catch(() => {});
    }
  };
}

function safeText(text) {
  return typeof text === "string" &&
    text.length > 0 &&
    text.length <= MAX_TEXT_LENGTH &&
    text.trim() === text &&
    !CONTROL_PATTERN.test(text) &&
    !CONTACT_PATTERN.test(text) &&
    !/\p{Cc}/u.test(text);
}

function stableRecordId(locale, inputSha256, rowNumber) {
  return "common-voice-27:" + locale + ":" + sha256(locale + "|" + inputSha256 + "|" + rowNumber).slice(0, 24);
}


async function writeWithBackpressure(stream, content) {
  if (!stream.write(content)) await once(stream, "drain");
}

async function finalizeSpoolToJsonl(spoolPath, outputPath, options, inputSha256) {
  await assertPrivateOutputDirectoryPhysical(path.dirname(outputPath));
  await ensurePrivateOutputDirectory(path.dirname(outputPath));
  await assertPrivateOutputDirectoryPhysical(path.dirname(outputPath));
  try {
    await access(outputPath);
    if (!options.overwrite) {
      throw new Error("El archivo ya existe; use --overwrite tras verificar su contenido.");
    }
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }

  const temporary = outputPath + ".tmp-" + process.pid;
  const output = createWriteStream(temporary, { encoding: "utf8", flags: "wx", mode: 0o600 });
  const outputDone = finished(output);
  outputDone.catch(() => {});
  const outputHash = createHash("sha256");
  let outputBytes = 0;
  try {
    const spoolReader = createInterface({
      input: createReadStream(spoolPath),
      crlfDelay: Infinity
    });
    for await (const line of spoolReader) {
      if (line.length === 0) continue;
      const record = JSON.parse(line);
      record.recordId = stableRecordId(options.locale, inputSha256, record.sourceRowNumber);
      record.sourceFileSha256 = inputSha256;
      const serialized = JSON.stringify(record) + "\n";
      await writeWithBackpressure(output, serialized);
      outputHash.update(serialized, "utf8");
      outputBytes += Buffer.byteLength(serialized, "utf8");
    }
    output.end();
    await outputDone;
    await assertPrivateOutputDirectoryPhysical(path.dirname(outputPath));
    await rename(temporary, outputPath);
  } catch (error) {
    output.destroy();
    await outputDone.catch(() => {});
    await rm(temporary, { force: true });
    throw error;
  }
  return { outputFileSha256: outputHash.digest("hex"), outputBytes };
}

async function atomicWrite(targetPath, content, overwrite) {
  await assertPrivateOutputDirectoryPhysical(path.dirname(targetPath));
  await ensurePrivateOutputDirectory(path.dirname(targetPath));
  await assertPrivateOutputDirectoryPhysical(path.dirname(targetPath));
  try {
    await access(targetPath);
    if (!overwrite) throw new Error("El archivo ya existe; use --overwrite tras verificar su contenido.");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  const temporary = targetPath + ".tmp-" + process.pid;
  try {
    await writeFile(temporary, content, { encoding: "utf8", flag: "wx", mode: 0o600 });
    await assertPrivateOutputDirectoryPhysical(path.dirname(targetPath));
    await rename(temporary, targetPath);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
}

export async function importCommonVoice(options, dependencies = {}) {
  await assertPrivateOutputDirectoryPhysical(options.outputDirectory);
  const privateInput = await resolvePrivateInputFile(options.inputPath);
  const { registry, tatoeba } = await loadSourceRegistry(dependencies.registryPath);
  const ownerAuthorization = registry.projectOwnerAuthorization;
  const commonVoiceSource = registry.sources?.find((source) => source.id === SOURCE_ID);
  if (ownerAuthorization?.status !== "active" ||
      !ownerAuthorization.allowedUses?.includes("training") ||
      commonVoiceSource?.license !== LICENSE ||
      !commonVoiceSource.trainingLicensePolicy?.allowed?.includes(LICENSE)) {
    throw new Error("Importación Common Voice bloqueada: no hay permiso global de entrenamiento o licencia CC0-1.0 autorizada en el registro.");
  }
  const ownerAuthorization = registry.projectOwnerAuthorization;
  const commonVoiceSource = registry.sources?.find((source) => source.id === SOURCE_ID);
  if (ownerAuthorization?.status !== "active" ||
      !ownerAuthorization.allowedUses?.includes("training") ||
      commonVoiceSource?.status === "disabled" ||
      !commonVoiceSource?.trainingLicensePolicy?.allowed?.includes(LICENSE)) {
    throw new Error("Importación Common Voice bloqueada: falta autorización global activa o licencia CC0-1.0 en el registro de fuentes.");
  }
  const language = tatoeba.languageCodes.find((item) => item.base === options.languageBase);
  if (!language) throw new Error("Idioma base no incluido en el catálogo de 30 idiomas.");

  let catalog;
  try {
    catalog = dependencies.catalog ?? JSON.parse(await readFile(dependencies.catalogPath ?? DEFAULT_CATALOG_PATH, "utf8"));
  } catch {
    throw new Error("No se pudo cargar el catálogo oficial Common Voice para comprobar el ID del paquete.");
  }
  if (!catalog || catalog.schemaVersion !== "common-voice-package-availability/1.0.0" ||
      catalog.release !== RELEASE || catalog.license !== LICENSE ||
      !Array.isArray(catalog.packages) ||
      catalog.verifiedPackageMatchCount !== catalog.packages.length) {
    throw new Error("El catálogo local Common Voice no cumple el contrato oficial de release/licencia.");
  }
  const approvedPackage = catalog.packages.find((item) => item.languageBase === options.languageBase);
  if (!approvedPackage || approvedPackage.locale !== approvedPackage.languageBase ||
      approvedPackage.locale !== options.languageBase ||
      approvedPackage.locale !== options.locale ||
      approvedPackage.datasetId !== options.datasetId ||
      approvedPackage.datasetUrl !== "https://mozilladatacollective.com/datasets/" + options.datasetId) {
    throw new Error("El ID de paquete Common Voice no coincide con el locale exacto autorizado para " + options.languageBase + ".");
  }

  const fileInfo = privateInput.info;
  const startedAt = options.capturedAt ?? new Date().toISOString();
  const dateStamp = startedAt.slice(0, 10);
  const outputName = "common-voice-" + options.languageBase + "-" + options.release + "-" + dateStamp + ".training.jsonl";
  const outputPath = path.join(options.outputDirectory, outputName);
  const manifestPath = path.join(options.outputDirectory, "common-voice-" + options.languageBase + "-" + options.release + "-" + dateStamp + ".summary.json");
  const streamState = streamTsv(privateInput.path);
  const rl = createInterface({ input: streamState.readable, crlfDelay: Infinity });
  const seenHashes = new Set();
  const skipped = {};
  let headerMap;
  let inputRows = 0;
  let sourceLineNumber = 0;
  let accepted = 0;
  let rowsAfterLimit = 0;

  const skip = (reason) => { skipped[reason] = (skipped[reason] ?? 0) + 1; };
  const spoolDirectory = await mkdtemp(path.join(os.tmpdir(), "common-voice-import-spool-"));
  const spoolPath = path.join(spoolDirectory, "accepted-records.jsonl");
  const spool = createWriteStream(spoolPath, { encoding: "utf8", flags: "wx", mode: 0o600 });
  const spoolDone = finished(spool);
  spoolDone.catch(() => {});
  try {
    try {
    streamState.start();
    for await (const line of rl) {
      sourceLineNumber++;
      if (line.length > MAX_LINE_LENGTH) {
        skip("line-too-long");
        continue;
      }
      if (headerMap === undefined) {
        const headerLine = line.charCodeAt(0) === 0xFEFF ? line.slice(1) : line;
        const headers = parseTsvRow(headerLine);
        headerMap = new Map(headers.map((header, index) => [header, index]));
        for (const required of ["client_id", "path", "sentence", "locale"]) {
          if (!headerMap.has(required)) throw new Error("El TSV no contiene la columna obligatoria " + required + ".");
        }
        if (new Set(headers).size !== headers.length) throw new Error("El TSV contiene encabezados duplicados.");
        continue;
      }
      if (line.length === 0) { skip("blank-line"); continue; }
      inputRows++;
      const fields = parseTsvRow(line);
      if (fields.length !== headerMap.size) { skip("column-count-mismatch"); continue; }
      const get = (key) => fields[headerMap.get(key)];
      const speakerId = get("client_id");
      const clipPath = get("path");
      const sentence = get("sentence");
      if (!speakerId || !clipPath || !sentence) { skip("required-field-empty"); continue; }
      const rowLocale = get("locale");
      if (!rowLocale) {
        skip("locale-missing");
        continue;
      }
      if (rowLocale.toLowerCase() !== options.locale.toLowerCase()) {
        skip("locale-mismatch");
        continue;
      }
      if (!safeText(sentence)) { skip("text-rejected"); continue; }
      const digest = sha256(sentence);
      if (seenHashes.has(digest)) { skip("duplicate-text"); continue; }
      if (accepted >= options.maxRecords) { rowsAfterLimit++; continue; }
      seenHashes.add(digest);
      const record = {
        schemaVersion: "external-training-record/1.0.0",
        recordId: stableRecordId(options.locale, "pending", inputRows),
        source: SOURCE_ID,
        sourceDataset: "Common Voice Scripted Speech",
        sourceDatasetId: options.datasetId,
        sourceDatasetUrl: "https://mozilladatacollective.com/datasets/" + options.datasetId,
        sourceRelease: options.release,
        languageBase: options.languageBase,
        sourceLocale: options.locale,
        sourceLanguageCode: language.iso639_3,
        sourceDocumentationUrl: DATASET_DOCUMENTATION_URL,
        sourceDataPlatformUrl: DATA_COLLECTIVE_URL,
        sourceFileName: path.basename(options.inputPath),
        sourceFileSha256: "pending-until-stream-finished",
        sourceRowNumber: sourceLineNumber,
        text: sentence,
        license: options.license,
        licenseUrl: LICENSE_URL,
        contributor: "Mozilla Common Voice community (speaker identifiers intentionally discarded)",
        capturedAt: startedAt,
        textSha256: digest,
        trainingPurpose: "model-training-only",
        split: "train",
        reviewStatus: "externally-validated-training-partition; not-human-adjudicated-for-project",
        privacyScreen: "speaker-id, clip-path, audio and demographic fields discarded; no re-identification"
      };
      await writeWithBackpressure(spool, JSON.stringify(record) + "\n");
      accepted++;
    }
    } catch (error) {
      rl.close();
      streamState.source.destroy();
      streamState.hashingStream.destroy();
      streamState.decompressed.destroy();
      await streamState.pipelineDone?.catch(() => {});
      throw error;
    }
    if (!headerMap) throw new Error("TSV vacío: no se encontró una cabecera.");
    spool.end();
    await spoolDone;
    await streamState.pipelineDone;
    if (streamState.inputBytes !== fileInfo.size) {
      throw new Error("El tamaño del TSV cambió durante la lectura; se cancela la importación para evitar una procedencia inconsistente.");
    }
    const inputSha256 = streamState.inputHash.digest("hex");
    const output = await finalizeSpoolToJsonl(
      spoolPath,
      outputPath,
      { ...options, overwrite: options.overwrite === true || dependencies.overwrite === true },
      inputSha256
    );
    const outputSha256 = output.outputFileSha256;
    const summary = {
    schemaVersion: "external-corpus-acquisition-summary/1.0.0",
    status: accepted > 0 ? "acquired" : "empty",
    source: SOURCE_ID,
    sourceDataset: "Common Voice Scripted Speech",
    sourceDatasetId: options.datasetId,
    sourceDatasetUrl: "https://mozilladatacollective.com/datasets/" + options.datasetId,
    sourceRelease: options.release,
    sourceLocale: options.locale,
    languageBase: options.languageBase,
    sourceLanguageCode: language.iso639_3,
    sourceDocumentationUrl: DATASET_DOCUMENTATION_URL,
    sourceDataPlatformUrl: DATA_COLLECTIVE_URL,
    license: options.license,
    licenseUrl: LICENSE_URL,
    purpose: "model-training-only",
    split: "train-only",
    mediaImported: false,
    demographicsImported: false,
    speakerIdentifiersRetained: false,
    inputFileName: path.basename(options.inputPath),
    inputFileBytes: streamState.inputBytes,
    inputFileSha256: inputSha256,
    inputRows,
    acceptedRecords: accepted,
    duplicateTextCount: skipped["duplicate-text"] ?? 0,
    rowsBeyondLimit: rowsAfterLimit,
    maxRecords: options.maxRecords,
    skipped,
    outputFile: outputName,
    outputFileSha256: outputSha256,
    outputBytes: output.outputBytes,
    capturedAt: startedAt
  };
    await atomicWrite(manifestPath, JSON.stringify(summary, null, 2) + "\n", options.overwrite === true || dependencies.overwrite === true);
    return Object.freeze({ ...summary, outputPath, manifestPath });
  } finally {
    spool.destroy();
    await spoolDone.catch(() => {});
    await rm(spoolDirectory, { recursive: true, force: true });
  }
}

export function usageText() {
  return [
    "Importador local de Common Voice Scripted Speech 27.0 (transcripciones únicamente):",
    "  node scripts/import-common-voice-transcripts.mjs --input=/ruta/train.tsv --language=es --locale=es --dataset-id=ID_OFICIAL",
    "  node scripts/import-common-voice-transcripts.mjs --input=/ruta/train.tsv.gz --language=ta --locale=ta --dataset-id=ID_OFICIAL",
    "Opciones: --input=RUTA, --language=CODIGO, --locale=BCP47, --release=27.0, --license=CC0-1.0, --dataset-id=ID,",
    "          --max-records=50000, --output-dir=RUTA, --captured-at=ISO, --overwrite, --help",
    "No ingiere audio, identificadores de hablantes ni metadatos demográficos."
  ].join("\n");
}

async function main() {
  const options = parseOptions(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(usageText() + "\n");
    return;
  }
  const result = await importCommonVoice(options);
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  if (result.status !== "acquired") process.exitCode = 1;
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  main().catch((error) => {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  });
}
