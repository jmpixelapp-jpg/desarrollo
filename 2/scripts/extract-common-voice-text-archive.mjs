#!/usr/bin/env node
/**
 * Stream-extract only Common Voice's validated_sentences.tsv from an official
 * locale archive. Audio and all other archive members are discarded in-stream.
 */
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { lstat, mkdir, open, realpath, rename, rm, writeFile } from "node:fs/promises";
import { basename, dirname, relative, resolve, sep, isAbsolute } from "node:path";
import { pathToFileURL } from "node:url";
import { createGunzip } from "node:zlib";
import { PRIVATE_ROOT, mapExternalLanguage } from "./prepare-external-training-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const MAX_ARCHIVE_BYTES = 16 * 1024 * 1024 * 1024;
const MAX_TAR_STREAM_BYTES = 64 * 1024 * 1024 * 1024;
const MAX_TEXT_BYTES = 512 * 1024 * 1024;
const TARGET_FILENAME = "validated_sentences.tsv";
const within = (root, candidate) => {
  const rel = relative(root, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
};

function tarString(header, start, length) {
  const field = header.subarray(start, start + length);
  const nul = field.indexOf(0);
  return field.subarray(0, nul < 0 ? field.length : nul).toString("utf8").trim();
}

function tarOctal(field, label) {
  if (field.length && (field[0] & 0x80) !== 0) {
    throw new Error("Tar " + label + " usa codificación base-256 no admitida.");
  }
  const value = field.toString("ascii").replace(/\0.*$/u, "").trim();
  if (!value) return 0;
  if (!/^[0-7]+$/u.test(value)) throw new Error("Tar contiene " + label + " octal inválido.");
  const parsed = Number.parseInt(value, 8);
  if (!Number.isSafeInteger(parsed)) throw new RangeError("Tar " + label + " fuera de rango.");
  return parsed;
}

function tarEntryPath(header) {
  const name = tarString(header, 0, 100);
  const prefix = tarString(header, 345, 155);
  const combined = prefix ? prefix + "/" + name : name;
  if (!combined || combined.startsWith("/") || combined.includes("\\")) {
    throw new Error("El archivo tar contiene una ruta insegura.");
  }
  const parts = combined.split("/");
  if (parts.some(part => part === "..")) {
    throw new Error("El archivo tar contiene una ruta insegura.");
  }
  const normalized = parts.filter(part => part && part !== ".").join("/");
  if (!normalized) throw new Error("El archivo tar contiene una ruta vacía.");
  return normalized;
}

function verifyTarHeader(header) {
  const expected = tarOctal(header.subarray(148, 156), "checksum");
  if (!expected) throw new Error("Cabecera tar sin checksum obligatorio.");
  let actual = 0;
  for (let index = 0; index < 512; index += 1) {
    actual += index >= 148 && index < 156 ? 32 : header[index];
  }
  if (actual !== expected) throw new Error("Checksum de cabecera tar incorrecto.");
}

async function writeAll(handle, chunk) {
  let offset = 0;
  while (offset < chunk.length) {
    const result = await handle.write(chunk, offset, chunk.length - offset, null);
    if (!result.bytesWritten) throw new Error("Escritura incompleta al extraer el TSV.");
    offset += result.bytesWritten;
  }
}

async function ensurePrivateDirectory(directory) {
  const absolute = resolve(directory);
  if (!within(PRIVATE_ROOT, absolute)) throw new Error("La extracción debe permanecer en 2/.private-training-corpus.");
  await mkdir(PRIVATE_ROOT, { recursive: true, mode: 0o700 });
  const rootInfo = await lstat(PRIVATE_ROOT);
  if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) throw new Error("Workspace privado inseguro.");
  const relativePath = relative(PRIVATE_ROOT, absolute);
  let current = PRIVATE_ROOT;
  for (const part of relativePath.split(sep).filter(Boolean)) {
    current = resolve(current, part);
    try {
      const info = await lstat(current);
      if (info.isSymbolicLink() || !info.isDirectory()) throw new Error("Ruta de extracción contiene un componente inseguro.");
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
      await mkdir(current, { mode: 0o700 });
    }
  }
}

export async function extractCommonVoiceValidatedSentencesArchive(archivePath, {
  language, datasetVersion, catalog
} = {}) {
  if (typeof datasetVersion !== "string" || !/^[a-z0-9][a-z0-9._-]{0,100}$/iu.test(datasetVersion)) {
    throw new Error("datasetVersion no válida.");
  }
  const targetLanguage = mapExternalLanguage(language, catalog);
  if (!targetLanguage || !targetLanguage.exactTag) throw new Error("Locale Common Voice debe coincidir exactamente con el catálogo.");
  const inputCandidate = resolve(archivePath);
  const inputInfo = await lstat(inputCandidate);
  if (inputInfo.isSymbolicLink() || !inputInfo.isFile()) throw new Error("El archivo de entrada debe ser un archivo tar.gz real.");
  if (inputInfo.size < 1 || inputInfo.size > MAX_ARCHIVE_BYTES) throw new RangeError("El archivo tar.gz debe pesar entre 1 byte y 16 GiB.");
  const inputRealPath = await realpath(inputCandidate);

  const locale = targetLanguage.languageTag;
  const outputDirectory = resolve(PRIVATE_ROOT, "mozilla-common-voice", "source-" + datasetVersion, locale);
  await ensurePrivateDirectory(outputDirectory);
  const outputPath = resolve(outputDirectory, TARGET_FILENAME);
  const reportPath = resolve(outputDirectory, "extraction-report.json");
  const temporaryPath = outputPath + ".partial";
  if (!within(PRIVATE_ROOT, outputPath)) throw new Error("Ruta de salida Common Voice inválida.");
  try {
    await lstat(outputPath);
    throw new Error("El TSV ya existe; no se sobrescriben extracciones anteriores.");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }

  let fileHandle;
  let state = "header";
  let entry = null;
  let found = false;
  let extractedBytes = 0;
  let extractedEntryPath = null;
  let outputCreated = false;
  let reportCreated = false;
  const digest = createHash("sha256");
  try {
    fileHandle = await open(temporaryPath, "wx", 0o600);
    let pending = Buffer.alloc(0);
    let decompressedBytes = 0;
    let endPaddingBytes = 0;
    const archiveDigest = createHash("sha256");
    const archiveInput = createReadStream(inputRealPath);
    archiveInput.on("data", chunk => archiveDigest.update(chunk));
    const gunzip = archiveInput.pipe(createGunzip());
    for await (const incoming of gunzip) {
      decompressedBytes += incoming.byteLength;
      if (decompressedBytes > MAX_TAR_STREAM_BYTES) {
        throw new RangeError("El tar.gz supera el límite expandido de 64 GiB.");
      }
      pending = pending.length ? Buffer.concat([pending, incoming]) : incoming;
      while (true) {
        if (state === "header") {
          if (pending.length < 512) break;
          const header = pending.subarray(0, 512);
          pending = pending.subarray(512);
          if (header.every(byte => byte === 0)) {
            state = "end";
            continue;
          }
          verifyTarHeader(header);
          const path = tarEntryPath(header);
          const size = tarOctal(header.subarray(124, 136), "size");
          if (size > MAX_ARCHIVE_BYTES) throw new RangeError("Miembro tar supera el límite de tamaño.");
          const typeFlag = String.fromCharCode(header[156] || 0);
          const isRegularFile = typeFlag === "\0" || typeFlag === "0";
          const segments = path.split("/");
          const isTarget = isRegularFile && basename(path) === TARGET_FILENAME && segments.at(-2) === locale;
          if (isTarget) {
            if (found) throw new Error("El archivo tar contiene más de un validated_sentences.tsv para el locale solicitado.");
            if (size < 1 || size > MAX_TEXT_BYTES) throw new RangeError("validated_sentences.tsv vacío o superior a 512 MiB.");
            found = true;
            extractedEntryPath = path;
          }
          entry = {
            path, remaining: size, padding: (512 - (size % 512)) % 512, isTarget
          };
          state = size > 0 ? "data" : (entry.padding > 0 ? "padding" : "header");
          if (size === 0 && entry.padding === 0) entry = null;
        } else if (state === "data") {
          if (!pending.length) break;
          const count = Math.min(pending.length, entry.remaining);
          const part = pending.subarray(0, count);
          if (entry.isTarget) {
            await writeAll(fileHandle, part);
            digest.update(part);
            extractedBytes += count;
          }
          pending = pending.subarray(count);
          entry.remaining -= count;
          if (entry.remaining === 0) {
            state = entry.padding > 0 ? "padding" : "header";
            if (entry.padding === 0) entry = null;
          }
        } else if (state === "padding") {
          if (!pending.length) break;
          const count = Math.min(pending.length, entry.padding);
          pending = pending.subarray(count);
          entry.padding -= count;
          if (entry.padding === 0) {
            state = "header";
            entry = null;
          }
        } else if (state === "end") {
          if (pending.some(byte => byte !== 0)) throw new Error("El tar contiene datos no nulos después del bloque de fin.");
          endPaddingBytes += pending.length;
          pending = Buffer.alloc(0);
          break;
        } else {
          throw new Error("Estado interno del extractor tar desconocido.");
        }
      }
    }
    if (state === "data" || state === "padding" || (state === "header" && pending.length > 0)) {
      throw new Error("Archivo tar.gz truncado antes de completar un miembro o cabecera.");
    }
    if (state !== "end" || endPaddingBytes < 512 || endPaddingBytes % 512 !== 0) {
      throw new Error("El archivo tar no contiene los dos bloques de fin obligatorios completos y alineados.");
    }
    if (!found || !extractedEntryPath || extractedBytes < 1) {
      throw new Error("No se encontró " + TARGET_FILENAME + " dentro de la carpeta locale " + locale + ".");
    }
    await fileHandle.close();
    fileHandle = null;
    const report = {
      schemaVersion: "1.0.0",
      datasetId: "mozilla-common-voice",
      datasetVersion,
      release: "Scripted Speech " + datasetVersion,
      license: "CC0-1.0",
      languageTag: locale,
      baseLanguage: targetLanguage.baseLanguage,
      sourceArchiveFilename: basename(inputRealPath),
      sourceArchiveSha256: archiveDigest.digest("hex"),
      archiveBytes: inputInfo.size,
      extractedBytes,
      extractedFile: outputPath,
      tarEntryPath: extractedEntryPath,
      extractedSha256: digest.digest("hex"),
      extractionMethod: "streaming-tar-gzip-single-member",
      audioExtracted: false,
      speakerMetadataExtracted: false,
      datasetRehosted: false,
      gateEffect: "none",
      data30InventoryEffect: "none"
    };
    await rename(temporaryPath, outputPath);
    outputCreated = true;
    await writeFile(reportPath, JSON.stringify({ ...report, extractionReportPath: reportPath }, null, 2) + "\n", {
      encoding: "utf8", flag: "wx", mode: 0o600
    });
    reportCreated = true;
    return { ...report, extractionReportPath: reportPath };
  } catch (error) {
    if (fileHandle) await fileHandle.close().catch(() => {});
    await rm(temporaryPath, { force: true }).catch(() => {});
    if (outputCreated) await rm(outputPath, { force: true }).catch(() => {});
    if (reportCreated) await rm(reportPath, { force: true }).catch(() => {});
    throw error;
  }
}

async function main(argv = process.argv.slice(2)) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (flag === "--archive") args.archive = argv[++index];
    else if (flag === "--language") args.language = argv[++index];
    else if (flag === "--dataset-version") args.datasetVersion = argv[++index];
    else if (flag === "--help") {
      process.stdout.write("Extrae únicamente validated_sentences.tsv desde un tar.gz Common Voice.\n" +
        "Uso: node scripts/extract-common-voice-text-archive.mjs --archive ./locale.tar.gz --language ur --dataset-version v27.0\n");
      return 0;
    } else throw new Error("Opción no reconocida: " + flag);
  }
  if (!args.archive || !args.language || !args.datasetVersion) {
    throw new Error("Se requieren --archive, --language y --dataset-version.");
  }
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const result = await extractCommonVoiceValidatedSentencesArchive(args.archive, {
    language: args.language, datasetVersion: args.datasetVersion, catalog
  });
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write("Common Voice archive extraction: " + (error?.message ?? String(error)) + "\n");
    process.exitCode = 1;
  });
}
