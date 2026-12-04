#!/usr/bin/env node
/**
 * Extracts only Common Voice Scripted Speech 27.0 train.tsv from a local
 * Mozilla Data Collective .tar.gz archive, imports transcript text, and
 * deletes the temporary TSV (including speaker IDs and clip paths).
 *
 * Audio, dev/test/validated partitions and all other archive members are
 * streamed past without extraction or persistence.
 */
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { lstat, mkdtemp, open, readFile, realpath, rm, stat } from "node:fs/promises";
import { once } from "node:events";
import { finished, pipeline } from "node:stream/promises";
import { Transform } from "node:stream";
import { createGunzip } from "node:zlib";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  importCommonVoice,
  parseOptions as parseTranscriptImportOptions
} from "./import-common-voice-transcripts.mjs";
import {
  assertPrivateOutputDirectoryPhysical,
  ensurePrivateOutputDirectory
} from "./acquire-tatoeba-corpus.mjs";

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIRECTORY = path.resolve(SCRIPT_DIRECTORY, "..");
const REPOSITORY_ROOT = path.resolve(PROJECT_DIRECTORY, "..");
const PRIVATE_ACQUIRED_DIRECTORY = path.join(PROJECT_DIRECTORY, "data", "external-corpus", "acquired");
const DEFAULT_CATALOG_PATH = path.join(PROJECT_DIRECTORY, "data", "external-corpus", "common-voice-v27-availability.json");
const DEFAULT_OUTPUT_DIRECTORY = path.join(PRIVATE_ACQUIRED_DIRECTORY, "common-voice");
const RELEASE = "27.0";
const LICENSE = "CC0-1.0";
const MAX_ARCHIVE_BYTES = 120 * 1024 ** 3;
const MAX_TAR_EXPANDED_BYTES = 256 * 1024 ** 3;
const MAX_TRAIN_TSV_BYTES = 2 * 1024 ** 3;
const MAX_TAR_MEMBER_BYTES = 32 * 1024 ** 3;
const MAX_TAR_MEMBERS = 2_000_000;
const MAX_PAX_BYTES = 128 * 1024;
const DEFAULT_MAX_RECORDS = 1_000_000;
const MAX_RECORDS = 1_000_000;
const SHA256 = /^[a-f0-9]{64}$/u;

function fail(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function isPathWithin(parentPath, candidatePath) {
  const relative = path.relative(path.resolve(parentPath), path.resolve(candidatePath));
  return relative === "" ||
    (!path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(".." + path.sep));
}

export function parseArchiveOptions(args) {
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

  const allowed = new Set([
    "archive", "language", "locale", "release", "license",
    "dataset-id", "max-records", "output-dir", "captured-at"
  ]);
  for (const key of values.keys()) {
    if (!allowed.has(key)) throw new TypeError("Opción no reconocida: --" + key);
  }

  const archivePath = values.get("archive");
  const languageBase = values.get("language");
  const locale = values.get("locale");
  const release = values.get("release");
  const license = values.get("license");
  const datasetId = values.get("dataset-id");
  if (!archivePath || !languageBase || !locale || !release || !license || !datasetId) {
    throw new TypeError(
      "Se requieren --archive, --language, --locale, --release=27.0, --license=CC0-1.0 y --dataset-id."
    );
  }
  if (!/^[a-z]{2,3}$/u.test(languageBase)) throw new TypeError("language debe ser un código base de dos o tres letras.");
  if (release !== RELEASE) throw new TypeError("Solo se admite Common Voice Scripted Speech 27.0.");
  if (license !== LICENSE) throw new TypeError("Solo se admite la licencia oficial CC0-1.0.");
  if (!/^[a-z0-9]{25}$/u.test(datasetId)) throw new TypeError("dataset-id debe ser el ID oficial de 25 caracteres.");
  if (!/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u.test(locale)) throw new TypeError("locale debe ser un tag BCP 47 explícito.");
  const normalizedLocale = locale.toLowerCase();
  if (normalizedLocale !== languageBase && !normalizedLocale.startsWith(languageBase + "-")) {
    throw new TypeError("El locale no coincide con el idioma base.");
  }

  const maxRecords = Number(values.get("max-records") ?? String(DEFAULT_MAX_RECORDS));
  if (!Number.isSafeInteger(maxRecords) || maxRecords < 1 || maxRecords > MAX_RECORDS) {
    throw new TypeError("max-records debe estar entre 1 y " + MAX_RECORDS + ".");
  }
  const capturedAt = values.get("captured-at") ?? new Date().toISOString();
  if (!Number.isFinite(Date.parse(capturedAt))) throw new TypeError("captured-at debe ser una fecha ISO válida.");

  const resolvedArchivePath = path.resolve(archivePath);
  if (!/\.(?:tar\.gz|tgz)$/iu.test(resolvedArchivePath)) {
    throw new TypeError("archive debe ser un paquete .tar.gz o .tgz descargado del portal oficial.");
  }
  return Object.freeze({
    help: false,
    archivePath: resolvedArchivePath,
    languageBase,
    locale,
    release,
    license,
    datasetId,
    maxRecords,
    capturedAt,
    outputDirectory: path.resolve(values.get("output-dir") ?? DEFAULT_OUTPUT_DIRECTORY),
    overwrite: flags.has("--overwrite")
  });
}

async function resolvePrivateArchive(candidatePath) {
  const declaredPath = path.resolve(candidatePath);
  const declaredStat = await lstat(declaredPath);
  if (!declaredStat.isFile() || declaredStat.isSymbolicLink()) {
    throw fail("archive-not-regular-file", "El archivo de entrada debe ser un archivo regular sin symlink.");
  }
  const physicalPath = await realpath(declaredPath);
  if (isPathWithin(REPOSITORY_ROOT, physicalPath) &&
      !isPathWithin(PRIVATE_ACQUIRED_DIRECTORY, physicalPath)) {
    throw fail("archive-inside-versioned-repository", "El archivo Common Voice no puede estar en una ruta versionada del repositorio.");
  }
  const info = await stat(physicalPath);
  if (info.size < 1 || info.size > MAX_ARCHIVE_BYTES) {
    throw fail("archive-size-invalid", "El archivo comprimido está vacío o excede el límite de 120 GiB.");
  }
  return Object.freeze({ path: physicalPath, sizeBytes: info.size });
}

async function validateDatasetPackage(options, catalogPath) {
  const catalog = JSON.parse(await readFile(catalogPath, "utf8"));
  if (catalog?.schemaVersion !== "common-voice-package-availability/1.0.0" ||
      catalog?.source !== "mozilla-common-voice" ||
      catalog?.datasetType !== "Scripted Speech" ||
      catalog?.release !== RELEASE ||
      catalog?.license !== LICENSE ||
      !Array.isArray(catalog.packages)) {
    throw fail("common-voice-catalog-invalid", "El catálogo Common Voice no coincide con el contrato de release y licencia.");
  }
  const approved = catalog.packages.find(item =>
    item.languageBase === options.languageBase &&
    item.locale === options.locale &&
    item.datasetId === options.datasetId &&
    item.datasetUrl === "https://mozilladatacollective.com/datasets/" + options.datasetId
  );
  if (!approved) {
    throw fail("common-voice-package-not-approved", "El paquete no coincide con un locale base exacto del catálogo oficial revisado.");
  }
  return approved;
}

function decodeTarString(field) {
  const zero = field.indexOf(0);
  return field.subarray(0, zero < 0 ? field.length : zero).toString("utf8");
}

function parseTarOctal(field, label) {
  const raw = field.toString("ascii").replace(/\0.*$/u, "").trim();
  if (raw.length === 0) return 0;
  if (!/^[0-7]+$/u.test(raw)) throw fail("tar-numeric-field-invalid", "Campo numérico TAR inválido: " + label + ".");
  const value = Number.parseInt(raw, 8);
  if (!Number.isSafeInteger(value) || value < 0) throw fail("tar-size-invalid", "Tamaño TAR inválido.");
  return value;
}

function verifyTarHeaderChecksum(header) {
  const expected = parseTarOctal(header.subarray(148, 156), "checksum");
  let actual = 0;
  for (let index = 0; index < header.length; index++) {
    actual += index >= 148 && index < 156 ? 32 : header[index];
  }
  if (actual !== expected) throw fail("tar-header-checksum-mismatch", "Un encabezado TAR no supera su checksum.");
}

function validateTarMemberPath(value) {
  if (typeof value !== "string" || value.length === 0 ||
      value.startsWith("/") || value.includes("\\") || /^[A-Za-z]:/u.test(value)) {
    throw fail("tar-member-path-invalid", "El paquete contiene una ruta TAR absoluta o inválida.");
  }
  const parts = value.split("/");
  if (parts.includes("..")) throw fail("tar-member-path-traversal", "El paquete contiene una ruta TAR con traversal.");
  const normalized = path.posix.normalize(value);
  if (normalized === "." || normalized === ".." || normalized.startsWith("../")) {
    throw fail("tar-member-path-invalid", "El paquete contiene una ruta TAR no canónica.");
  }
  return normalized.replace(/^\.\//u, "");
}

function parsePaxRecords(buffer) {
  const records = Object.create(null);
  let offset = 0;
  while (offset < buffer.length) {
    const space = buffer.indexOf(0x20, offset);
    if (space < 0) throw fail("tar-pax-invalid", "Registro PAX sin longitud.");
    const lengthText = buffer.subarray(offset, space).toString("ascii");
    if (!/^[0-9]+$/u.test(lengthText)) throw fail("tar-pax-invalid", "Longitud PAX inválida.");
    const recordLength = Number(lengthText);
    const end = offset + recordLength;
    if (!Number.isSafeInteger(recordLength) || recordLength < space - offset + 3 || end > buffer.length) {
      throw fail("tar-pax-invalid", "Longitud PAX fuera del bloque.");
    }
    const record = buffer.subarray(space + 1, end - 1).toString("utf8");
    const equals = record.indexOf("=");
    if (equals > 0) records[record.slice(0, equals)] = record.slice(equals + 1);
    offset = end;
  }
  return records;
}

function createByteReader(stream, maxTotalBytes = MAX_TAR_EXPANDED_BYTES) {
  if (!Number.isSafeInteger(maxTotalBytes) || maxTotalBytes < 512) {
    throw fail("tar-expanded-size-limit-invalid", "El límite de expansión TAR debe ser un entero seguro de al menos 512 bytes.");
  }
  const iterator = stream[Symbol.asyncIterator]();
  let chunk = Buffer.alloc(0);
  let offset = 0;
  let ended = false;
  let totalBytesRead = 0;

  async function ensureChunk() {
    while (!ended && offset >= chunk.length) {
      const next = await iterator.next();
      if (next.done) {
        ended = true;
        chunk = Buffer.alloc(0);
        offset = 0;
        break;
      }
      totalBytesRead += next.value.byteLength;
      if (totalBytesRead > maxTotalBytes) {
        throw fail("tar-expanded-size-exceeded", "El TAR expandido supera el límite de " +
          Math.round(maxTotalBytes / 1024 ** 3) + " GiB.");
      }
      chunk = Buffer.from(next.value);
      offset = 0;
    }
  }

  return Object.freeze({
    async readExact(size, allowCleanEof = false) {
      const result = Buffer.alloc(size);
      let written = 0;
      while (written < size) {
        await ensureChunk();
        if (ended) {
          if (allowCleanEof && written === 0) return null;
          throw fail("tar-truncated", "El archivo TAR termina dentro de un bloque.");
        }
        const count = Math.min(size - written, chunk.length - offset);
        chunk.copy(result, written, offset, offset + count);
        written += count;
        offset += count;
      }
      return result;
    },
    async consumeExact(size, consume) {
      let remaining = size;
      while (remaining > 0) {
        await ensureChunk();
        if (ended) throw fail("tar-truncated", "Un miembro TAR termina antes de su tamaño declarado.");
        const count = Math.min(remaining, chunk.length - offset);
        const part = chunk.subarray(offset, offset + count);
        offset += count;
        remaining -= count;
        await consume(part);
      }
    },
    async skipExact(size) {
      await this.consumeExact(size, async () => {});
    },
    async drain() {
      while (!ended) {
        await ensureChunk();
        if (!ended) offset = chunk.length;
      }
    },
    get bytesRead() {
      return totalBytesRead;
    }
  });
}

async function writeChunk(output, chunk) {
  if (!output.write(chunk)) await once(output, "drain");
}

/** Extracts one ordinary train.tsv member; never writes other TAR members. */
export async function extractTrainTsvFromTarGz(archivePath, targetPath, dependencies = {}) {
  const sourcePath = path.resolve(archivePath);
  const outputPath = path.resolve(targetPath);
  const sourceStat = await lstat(sourcePath);
  if (!sourceStat.isFile() || sourceStat.isSymbolicLink()) {
    throw fail("archive-not-regular-file", "El archivo TAR.GZ debe ser regular y no ser un symlink.");
  }
  if (sourceStat.size < 1 || sourceStat.size > MAX_ARCHIVE_BYTES) {
    throw fail("archive-size-invalid", "El archivo comprimido está vacío o excede el límite de 120 GiB.");
  }
  const tempPath = outputPath;
  let output;
  let outputCreated = false;
  const archiveHash = createHash("sha256");
  const trainHash = createHash("sha256");
  let compressedBytes = 0;
  let extractedBytes = 0;
  let foundTrain = false;
  let longName = null;
  let localPaxPath = null;
  let globalPaxPath = null;
  let membersScanned = 0;

  const source = (dependencies.createReadStream ?? createReadStream)(sourcePath);
  const digestTransform = new Transform({
    transform(chunk, encoding, callback) {
      compressedBytes += chunk.byteLength;
      archiveHash.update(chunk);
      callback(null, chunk);
    }
  });
  const gunzip = createGunzip();
  const decompression = pipeline(source, digestTransform, gunzip);
  const reader = createByteReader(gunzip, dependencies.maxExpandedBytes ?? MAX_TAR_EXPANDED_BYTES);

  try {
    while (true) {
      const header = await reader.readExact(512, true);
      if (header === null) break;
      if (header.every(value => value === 0)) {
        await reader.drain();
        break;
      }
      membersScanned++;
      if (membersScanned > MAX_TAR_MEMBERS) {
        throw fail("tar-member-count-exceeded", "El archivo TAR supera el límite de 2.000.000 miembros.");
      }
      verifyTarHeaderChecksum(header);

      const rawName = decodeTarString(header.subarray(0, 100));
      const rawPrefix = decodeTarString(header.subarray(345, 500));
      const headerName = rawPrefix ? rawPrefix + "/" + rawName : rawName;
      const memberSize = parseTarOctal(header.subarray(124, 136), "size");
      if (memberSize > MAX_TAR_MEMBER_BYTES) {
        throw fail("tar-member-too-large", "Un miembro TAR individual excede el límite de 16 GiB.");
      }
      const typeFlag = String.fromCharCode(header[156] || 0);
      const padding = (512 - (memberSize % 512)) % 512;

      if (typeFlag === "x" || typeFlag === "g" || typeFlag === "L" || typeFlag === "K") {
        if (memberSize > MAX_PAX_BYTES) throw fail("tar-metadata-too-large", "Los metadatos TAR extendidos exceden 128 KiB.");
        const metadata = await reader.readExact(memberSize);
        await reader.skipExact(padding);
        if (typeFlag === "x" || typeFlag === "g") {
          const records = parsePaxRecords(metadata);
          if (typeof records.path === "string") {
            if (typeFlag === "g") globalPaxPath = records.path;
            else localPaxPath = records.path;
          }
        } else if (typeFlag === "L") {
          longName = metadata.toString("utf8").replace(/\0.*$/su, "").replace(/\n+$/u, "");
        }
        continue;
      }

      const rawMemberName = localPaxPath ?? longName ?? globalPaxPath ?? headerName;
      localPaxPath = null;
      longName = null;
      const memberName = validateTarMemberPath(rawMemberName);
      const isTrainTsv = path.posix.basename(memberName) === "train.tsv";
      const isRegularFile = typeFlag === "0" || typeFlag === "\0";

      if (isTrainTsv) {
        if (!isRegularFile) throw fail("train-tsv-not-regular-file", "train.tsv debe ser un miembro TAR regular, no un enlace.");
        if (foundTrain) throw fail("duplicate-train-tsv", "El paquete contiene más de un archivo train.tsv.");
        if (memberSize < 1 || memberSize > MAX_TRAIN_TSV_BYTES) {
          throw fail("train-tsv-size-invalid", "train.tsv está vacío o supera el límite de 2 GiB.");
        }
        const outputHandle = await open(tempPath, "wx", 0o600);
        outputCreated = true;
        output = outputHandle.createWriteStream();
        await reader.consumeExact(memberSize, async part => {
          extractedBytes += part.byteLength;
          trainHash.update(part);
          await writeChunk(output, part);
        });
        output.end();
        await finished(output);
        output = null;
        foundTrain = true;
      } else {
        await reader.skipExact(memberSize);
      }
      await reader.skipExact(padding);
    }

    await reader.drain();
    await decompression;
    if (!foundTrain) throw fail("train-tsv-not-found", "El archivo no contiene un miembro train.tsv.");
    const digest = trainHash.digest("hex");
    const compressedDigest = archiveHash.digest("hex");
    if (!SHA256.test(digest) || !SHA256.test(compressedDigest)) {
      throw fail("archive-digest-invalid", "No se pudo calcular un SHA-256 válido para la entrada.");
    }
    return Object.freeze({
      status: "extracted",
      outputPath: tempPath,
      compressedBytes,
      archiveSha256: compressedDigest,
      trainTsvBytes: extractedBytes,
      decompressedArchiveBytes: reader.bytesRead,
      membersScanned,
      trainTsvSha256: digest,
      onlyTrainTsvWritten: true,
      audioMembersWritten: 0,
      nonTrainMembersWritten: 0
    });
  } catch (error) {
    if (output) {
      output.destroy();
      await finished(output).catch(() => {});
    }
    source.destroy();
    gunzip.destroy();
    await decompression.catch(() => {});
    if (outputCreated) await rm(tempPath, { force: true }).catch(() => {});
    throw error;
  }
}

export async function extractAndImportCommonVoiceArchive(options, dependencies = {}) {
  if (!options || typeof options.archivePath !== "string" ||
      typeof options.languageBase !== "string" || typeof options.locale !== "string" ||
      typeof options.datasetId !== "string") {
    throw fail("archive-options-invalid", "Se requieren archivePath, languageBase, locale y datasetId.");
  }
  const catalogPath = path.resolve(dependencies.catalogPath ?? DEFAULT_CATALOG_PATH);
  const approved = await validateDatasetPackage(options, catalogPath);
  const archive = await resolvePrivateArchive(options.archivePath);
  await assertPrivateOutputDirectoryPhysical(options.outputDirectory ?? DEFAULT_OUTPUT_DIRECTORY);
  await ensurePrivateOutputDirectory(options.outputDirectory ?? DEFAULT_OUTPUT_DIRECTORY);
  await assertPrivateOutputDirectoryPhysical(options.outputDirectory ?? DEFAULT_OUTPUT_DIRECTORY);

  const stagingDirectory = await mkdtemp(path.join(os.tmpdir(), "common-voice-train-only-"));
  let extractedPath = null;
  try {
    await assertPrivateOutputDirectoryPhysical(stagingDirectory);
    const extracted = await extractTrainTsvFromTarGz(archive.path, path.join(stagingDirectory, "train.tsv"), dependencies);
    extractedPath = extracted.outputPath;

    const importerArgs = [
      "--input=" + extractedPath,
      "--language=" + options.languageBase,
      "--locale=" + options.locale,
      "--release=" + RELEASE,
      "--license=" + LICENSE,
      "--dataset-id=" + approved.datasetId,
      "--max-records=" + String(options.maxRecords ?? DEFAULT_MAX_RECORDS),
      "--captured-at=" + String(options.capturedAt ?? new Date().toISOString()),
      "--output-dir=" + path.resolve(options.outputDirectory ?? DEFAULT_OUTPUT_DIRECTORY)
    ];
    if (options.overwrite === true) importerArgs.push("--overwrite");
    const importerOptions = parseTranscriptImportOptions(importerArgs);
    const imported = await importCommonVoice(importerOptions);
    const outputDirectory = path.resolve(options.outputDirectory ?? DEFAULT_OUTPUT_DIRECTORY);
    const receipt = {
      schemaVersion: "common-voice-archive-intake-manifest/1.0.0",
      status: imported.status,
      createdAt: importerOptions.capturedAt,
      source: {
        dataset: "Common Voice Scripted Speech",
        datasetId: approved.datasetId,
        datasetUrl: "https://mozilladatacollective.com/datasets/" + approved.datasetId,
        languageBase: options.languageBase,
        locale: options.locale,
        release: RELEASE,
        license: LICENSE,
        archiveFileName: path.basename(archive.path),
        archiveBytes: extracted.compressedBytes,
        archiveSha256: extracted.archiveSha256
      },
      extractedTrainingInput: {
        memberName: "train.tsv",
        split: "train",
        bytes: extracted.trainTsvBytes,
        sha256: extracted.trainTsvSha256
      },
      importedTraining: {
        acceptedRecords: imported.acceptedRecords,
        inputRows: imported.inputRows,
        outputFile: path.basename(imported.outputPath),
        outputFileSha256: imported.outputFileSha256,
        summaryFile: path.basename(imported.manifestPath)
      },
      privacy: {
        audioExtracted: false,
        nonTrainSplitsExtracted: false,
        speakerIdentifiersRetained: false,
        clipPathsRetained: false,
        demographicsRetained: false,
        rawTrainTsvRetained: false,
        originalArchiveCopiedOrRehosted: false
      }
    };
    const receiptPath = path.join(
      outputDirectory,
      "common-voice-archive-intake-" + options.languageBase + "-" +
        approved.datasetId + "-" + importerOptions.capturedAt.slice(0, 10) + "-" +
        extracted.archiveSha256.slice(0, 12) + ".intake.json"
    );
    let receiptHandle;
    try {
      receiptHandle = await open(receiptPath, options.overwrite === true ? "w" : "wx", 0o600);
      await receiptHandle.writeFile(JSON.stringify(receipt, null, 2) + "\n", "utf8");
      await receiptHandle.sync();
    } catch (error) {
      if (receiptHandle) {
        await receiptHandle.close().catch(() => {});
        receiptHandle = undefined;
        await rm(receiptPath, { force: true }).catch(() => {});
      }
      throw error;
    } finally {
      if (receiptHandle) await receiptHandle.close().catch(() => {});
    }
    return Object.freeze({
      schemaVersion: "common-voice-archive-train-intake/1.0.0",
      status: imported.status,
      sourceDatasetId: approved.datasetId,
      languageBase: options.languageBase,
      locale: options.locale,
      release: RELEASE,
      license: LICENSE,
      receiptPath,
      archive: Object.freeze({
        compressedBytes: extracted.compressedBytes,
        sha256: extracted.archiveSha256
      }),
      trainTsv: Object.freeze({
        bytes: extracted.trainTsvBytes,
        sha256: extracted.trainTsvSha256
      }),
      import: Object.freeze({
        acceptedRecords: imported.acceptedRecords,
        inputRows: imported.inputRows,
        outputPath: imported.outputPath,
        manifestPath: imported.manifestPath,
        outputSha256: imported.outputFileSha256
      }),
      privacy: Object.freeze({
        audioExtracted: false,
        devExtracted: false,
        testExtracted: false,
        validatedExtracted: false,
        speakerIdentifiersRetained: false,
        clipPathsRetained: false,
        demographicsRetained: false,
        temporaryTrainTsvDeleted: true,
        datasetArchiveRehosted: false
      })
    });
  } finally {
    if (extractedPath) await rm(extractedPath, { force: true }).catch(() => {});
    await rm(stagingDirectory, { recursive: true, force: true });
  }
}

export function usageText() {
  return [
    "Importa únicamente transcripciones train desde un archivo Common Voice Scripted Speech 27.0 (.tar.gz).",
    "  node scripts/extract-common-voice-train-from-archive.mjs --archive=ARCHIVO.tar.gz --language=ta --locale=ta",
    "    --release=27.0 --license=CC0-1.0 --dataset-id=ID --output-dir=RUTA_PRIVADA",
    "Límites actuales: archivo TAR.GZ 120 GiB, expansión 256 GiB, train.tsv 2 GiB y hasta 1.000.000 transcripciones.",
    "Solo extrae train.tsv en un directorio temporal; omite audio y splits no train y elimina el TSV al terminar."
  ].join("\n");
}

async function main() {
  try {
    const options = parseArchiveOptions(process.argv.slice(2));
    if (options.help) {
      process.stdout.write(usageText() + "\n");
      return;
    }
    const result = await extractAndImportCommonVoiceArchive(options);
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  } catch (error) {
    process.stderr.write(JSON.stringify({
      status: "failed",
      errorCode: typeof error?.code === "string" ? error.code : "common-voice-archive-import-failed"
    }) + "\n");
    process.exitCode = 1;
  }
}

const isMain = process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--help") {
    process.stdout.write("DESACTIVADO: la extracción de paquetes Common Voice a disco no está permitida. Las pruebas RUNTIME-30 procesan texto CC0 solo en memoria.\n");
  } else {
    process.stderr.write("DESACTIVADO: no se permite extraer corpus externo ni conservar transcripciones para entrenamiento. Use el ejecutor CC0 de pruebas RUNTIME-30.\n");
    process.exitCode = 2;
  }
}
