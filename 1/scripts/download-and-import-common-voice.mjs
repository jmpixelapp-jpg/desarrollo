import { assertExternalCorpusOperationDisabled } from "./external-corpus-policy.mjs";
#!/usr/bin/env node
/**
 * Authenticated Mozilla Data Collective downloader + private Common Voice 27.0
 * transcript importer. The API key is read only from MDC_API_KEY and is never
 * written to a file, stdout, stderr, manifest, or GitHub Actions artifact.
 *
 * Dataset downloads require the user to complete Mozilla Data Collective
 * profile, terms and any access approval in the web UI. Only exact catalogued
 * CC0-1.0 Common Voice Scripted Speech 27.0 packages are accepted.
 */
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { access, lstat, mkdir, readFile, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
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
const API_BASE = "https://mozilladatacollective.com/api";
const RELEASE = "27.0";
const LICENSE = "CC0-1.0";
const DEFAULT_LANGUAGES = Object.freeze(["ta"]);
const MAX_ARCHIVE_BYTES_DEFAULT = 12 * 1024 ** 3;
const SHA256_PATTERN = /^[a-f0-9]{64}$/u;

function isWithin(parentPath, candidatePath) {
  const relative = path.relative(path.resolve(parentPath), path.resolve(candidatePath));
  return relative === "" ||
    (!path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(".." + path.sep));
}

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

function positiveInteger(value, name, maximum) {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) {
    throw new TypeError(name + " debe ser un entero entre 1 y " + maximum + ".");
  }
  return parsed;
}

export function parseOptions(args, environment = process.env) {
  const values = new Map();
  let dryRun = false;
  let overwrite = false;
  let reuseExisting = false;
  let help = false;
  for (const arg of args) {
    if (arg === "--dry-run") {
      if (dryRun) throw new TypeError("Opción duplicada: --dry-run");
      dryRun = true;
      continue;
    }
    if (arg === "--overwrite") {
      if (overwrite) throw new TypeError("Opción duplicada: --overwrite");
      overwrite = true;
      continue;
    }
    if (arg === "--reuse-existing") {
      if (reuseExisting) throw new TypeError("Opción duplicada: --reuse-existing");
      reuseExisting = true;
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
  const allowed = new Set(["languages", "output-root", "max-records", "max-archive-gib", "delay-ms"]);
  for (const key of values.keys()) if (!allowed.has(key)) throw new TypeError("Opción no reconocida: --" + key);

  const languagesValue = values.get("languages") ?? DEFAULT_LANGUAGES.join(",");
  const languages = languagesValue === "all"
    ? "all"
    : languagesValue.split(",").map((item) => item.trim());
  if (Array.isArray(languages) &&
      (languages.length === 0 || languages.some((item) => !/^[a-z]{2,3}$/u.test(item)))) {
    throw new TypeError("--languages debe ser all o una lista de códigos base válidos.");
  }
  if (Array.isArray(languages) && new Set(languages).size !== languages.length) {
    throw new TypeError("--languages no puede repetir códigos.");
  }
  if (overwrite && reuseExisting) throw new TypeError("--overwrite y --reuse-existing son incompatibles.");
  const outputRootValue = values.get("output-root");
  if (!help && !outputRootValue?.trim()) {
    throw new TypeError("Se requiere --output-root=RUTA_PRIVADA fuera del repositorio.");
  }
  const maxRecords = positiveInteger(values.get("max-records") ?? "50000", "max-records", 1_000_000);
  const maxArchiveGiB = Number(values.get("max-archive-gib") ?? "12");
  if (!Number.isFinite(maxArchiveGiB) || maxArchiveGiB < 0.1 || maxArchiveGiB > 200) {
    throw new TypeError("max-archive-gib debe estar entre 0.1 y 200.");
  }
  const delayMs = Number(values.get("delay-ms") ?? "1000");
  if (!Number.isInteger(delayMs) || delayMs < 0 || delayMs > 60_000) {
    throw new TypeError("delay-ms debe estar entre 0 y 60000.");
  }
  return Object.freeze({
    help,
    dryRun,
    overwrite,
    reuseExisting,
    languages: Array.isArray(languages) ? Object.freeze(languages) : languages,
    outputRoot: outputRootValue ? path.resolve(outputRootValue) : null,
    packageDirectory: outputRootValue ? path.join(path.resolve(outputRootValue), "common-voice-packages") : null,
    transcriptDirectory: outputRootValue ? path.join(path.resolve(outputRootValue), "common-voice") : null,
    reportPath: outputRootValue ? path.join(path.resolve(outputRootValue), "common-voice-download-import-report.json") : null,
    maxRecords,
    maxArchiveBytes: Math.floor(maxArchiveGiB * 1024 ** 3),
    delayMs,
    apiKey: typeof environment.MDC_API_KEY === "string" ? environment.MDC_API_KEY.trim() : ""
  });
}

async function assertPrivateRoot(candidatePath) {
  const resolved = path.resolve(candidatePath);
  if (isWithin(REPOSITORY_ROOT, resolved)) {
    throw new TypeError("La salida debe estar fuera del repositorio; no se permite guardar paquetes Common Voice en Git.");
  }
  await assertPrivateOutputDirectoryPhysical(resolved);
  await ensurePrivateOutputDirectory(resolved);
  await assertPrivateOutputDirectoryPhysical(resolved);
  return resolved;
}

function validateCatalog(catalog) {
  if (!catalog || catalog.schemaVersion !== "common-voice-package-availability/1.0.0" ||
      catalog.release !== RELEASE || catalog.license !== LICENSE ||
      !Array.isArray(catalog.packages) ||
      catalog.verifiedPackageMatchCount !== catalog.packages.length) {
    throw new Error("El catálogo Common Voice local no cumple release 27.0 / CC0-1.0.");
  }
  const seen = new Set();
  const result = new Map();
  for (const item of catalog.packages) {
    if (!item || !/^[a-z]{2,3}$/u.test(item.languageBase ?? "") ||
        item.locale !== item.languageBase ||
        !/^[a-z0-9]{25}$/u.test(item.datasetId ?? "") ||
        item.datasetUrl !== "https://mozilladatacollective.com/datasets/" + item.datasetId ||
        seen.has(item.languageBase)) {
      throw new Error("El catálogo contiene paquetes Common Voice inválidos o duplicados.");
    }
    seen.add(item.languageBase);
    result.set(item.languageBase, item);
  }
  return result;
}

async function requestJson(fetchImpl, url, init, label) {
  let response;
  try {
    response = await fetchImpl(url, init);
  } catch {
    throw new Error(label + ": error de red; no se registraron credenciales ni URL firmadas.");
  }
  if (!response.ok) {
    const status = response.status;
    if (status === 401) throw new Error(label + ": API key ausente o inválida (HTTP 401).");
    if (status === 402) throw new Error(label + ": el paquete requiere pago (HTTP 402); no se descargó.");
    if (status === 403) throw new Error(label + ": perfil, términos o aprobación de acceso pendientes en Mozilla Data Collective (HTTP 403).");
    if (status === 404) throw new Error(label + ": paquete no encontrado (HTTP 404).");
    if (status === 410) throw new Error(label + ": paquete retirado (HTTP 410).");
    if (status === 429) {
      const error = new Error(label + ": límite de API/descarga alcanzado (HTTP 429); se detendrán nuevas solicitudes. Retry-After: " + (response.headers?.get("Retry-After") ?? "no indicado") + ".");
      error.code = "mdc-download-rate-limited";
      error.retryAfter = response.headers?.get("Retry-After") ?? null;
      throw error;
    }
    throw new Error(label + ": respuesta HTTP " + status + ".");
  }
  try {
    return await response.json();
  } catch {
    throw new Error(label + ": la API no devolvió JSON válido.");
  }
}

function validateDatasetDetails(details, pkg, languageBase) {
  if (!details || details.id !== pkg.datasetId ||
      details.locale !== pkg.locale ||
      details.licenseAbbreviation !== LICENSE ||
      typeof details.name !== "string" ||
      !details.name.includes("Common Voice Scripted Speech 27.0") ||
      !details.datasetUrl?.startsWith("https://mozilladatacollective.com/datasets/")) {
    throw new Error("Los detalles públicos no coinciden con el paquete CC0 27.0 del catálogo para " + languageBase + ".");
  }
  if (details.datasetUrl !== pkg.datasetUrl) {
    throw new Error("La URL oficial del paquete no coincide con el catálogo para " + languageBase + ".");
  }
  return details;
}

async function hashExistingArchive(candidatePath, packageDirectory, maxArchiveBytes, receipt, packageInfo) {
  const declared = path.resolve(candidatePath);
  const info = await lstat(declared);
  if (!info.isFile() || info.isSymbolicLink()) {
    throw new TypeError("El paquete local existente debe ser un archivo regular sin symlink.");
  }
  const physical = await realpath(declared);
  if (!isWithin(packageDirectory, physical)) {
    throw new TypeError("El paquete local existente apunta fuera de la carpeta privada Common Voice.");
  }
  const fileInfo = await stat(physical);
  if (!Number.isSafeInteger(fileInfo.size) || fileInfo.size < 1 || fileInfo.size > maxArchiveBytes) {
    throw new Error("El paquete local existente está vacío o supera --max-archive-gib.");
  }
  const digest = createHash("sha256");
  for await (const chunk of createReadStream(physical)) digest.update(chunk);
  const actualSha256 = digest.digest("hex");
  if (!receipt ||
      receipt.datasetId !== packageInfo.datasetId ||
      receipt.languageBase !== packageInfo.languageBase ||
      receipt.archiveSha256 !== actualSha256 ||
      receipt.archiveBytesProcessed !== fileInfo.size) {
    throw new Error("El paquete local no coincide con el recibo privado anterior (dataset ID, tamaño o SHA-256); no se reutiliza.");
  }
  return {
    bytes: fileInfo.size,
    sha256: actualSha256,
    reused: true,
    sourceFileName: receipt.sourceFileName ?? path.basename(physical)
  };
}

async function readPreviousReport(reportPath) {
  try {
    const report = JSON.parse(await readFile(reportPath, "utf8"));
    if (report?.schemaVersion !== "common-voice-v27-authenticated-download-import/1.0.0" ||
        !Array.isArray(report.languages)) {
      throw new Error("El recibo anterior de Common Voice no cumple el esquema esperado.");
    }
    return report;
  } catch (error) {
    if (error?.code === "ENOENT") return null;
    throw error;
  }
}


async function downloadArchive(downloadUrl, destinationPath, metadata, options, dependencies = {}) {
  const fetchImpl = dependencies.fetchImpl ?? globalThis.fetch;
  const url = new URL(downloadUrl);
  if (url.protocol !== "https:") throw new Error("La URL firmada del paquete no usa HTTPS.");
  const expectedBytes = Number(metadata.sizeBytes);
  if (Number.isSafeInteger(expectedBytes) && expectedBytes > options.maxArchiveBytes) {
    throw new Error("El paquete supera --max-archive-gib; se detiene antes de descargar.");
  }
  if (metadata.checksum && !SHA256_PATTERN.test(String(metadata.checksum))) {
    throw new Error("El checksum anunciado por Mozilla no tiene formato SHA-256.");
  }
  const temporaryPath = destinationPath + ".part";
  await rm(temporaryPath, { force: true });
  let response;
  try {
    response = await fetchImpl(downloadUrl, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(6 * 60 * 60 * 1000)
    });
  } catch {
    throw new Error("No se pudo abrir la URL firmada del paquete; no se guardó la URL ni el token.");
  }
  if (!response.ok || !response.body) {
    throw new Error("La descarga del archivo Common Voice devolvió HTTP " + response.status + ".");
  }
  const digest = createHash("sha256");
  let bytesWritten = 0;
  const meter = new Transform({
    transform(chunk, encoding, callback) {
      bytesWritten += chunk.length;
      if (bytesWritten > options.maxArchiveBytes) {
        callback(new Error("La descarga superó el límite local --max-archive-gib."));
        return;
      }
      digest.update(chunk);
      callback(null, chunk);
    }
  });
  try {
    await pipeline(
      Readable.fromWeb(response.body),
      meter,
      createWriteStream(temporaryPath, { flags: "wx", mode: 0o600 })
    );
    const info = await stat(temporaryPath);
    const archiveSha256 = digest.digest("hex");
    if (info.size !== bytesWritten ||
        (Number.isSafeInteger(expectedBytes) && expectedBytes > 0 && info.size !== expectedBytes) ||
        (metadata.checksum && archiveSha256 !== metadata.checksum.toLowerCase())) {
      throw new Error("Tamaño o SHA-256 del paquete descargado no coincide con los metadatos oficiales.");
    }
    await rename(temporaryPath, destinationPath);
    return { bytes: info.size, sha256: archiveSha256 };
  } catch (error) {
    await rm(temporaryPath, { force: true }).catch(() => {});
    throw error;
  }
}

export async function downloadAndImportCommonVoice(options, dependencies = {}) {
  if (!options || options.help || !options.outputRoot) throw new TypeError("Use parseOptions() para crear opciones válidas.");
  const fetchImpl = dependencies.fetchImpl ?? globalThis.fetch;
  const { registry } = await (dependencies.loadSourceRegistry ?? loadSourceRegistry)(dependencies.registryPath);
  const ownerAuthorization = registry.projectOwnerAuthorization;
  const source = registry.sources?.find((item) => item.id === "mozilla-common-voice");
  if (ownerAuthorization?.status !== "active" ||
      !ownerAuthorization.allowedUses?.includes("training") ||
      source?.license !== LICENSE ||
      !source.trainingLicensePolicy?.allowed?.includes(LICENSE)) {
    throw new Error("BLOQUEADO POR PROJECT_PERMISSIONS.md: Mozilla Data Collective/Common Voice solo puede consultarse como referencia lícita; no está autorizada la descarga, importación ni el entrenamiento con el paquete.");
  }
  const catalog = dependencies.catalog ??
    JSON.parse(await readFile(dependencies.catalogPath ?? DEFAULT_CATALOG_PATH, "utf8"));
  const packages = validateCatalog(catalog);
  const selectedLanguages = options.languages === "all"
    ? [...packages.keys()].sort()
    : [...options.languages];
  for (const lang of selectedLanguages) {
    if (!packages.has(lang)) throw new Error("No hay paquete exacto CC0-1.0 en el catálogo para " + lang + ".");
  }
  if (options.dryRun) {
    return {
      status: "dry-run",
      languages: selectedLanguages,
      packageCount: selectedLanguages.length,
      downloadsPerformed: false,
      importsPerformed: false,
      apiKeyRequiredForLiveDownload: true
    };
  }
  if (!options.apiKey && !options.reuseExisting) throw new Error("Falta MDC_API_KEY. Créala en Profile > API de Mozilla Data Collective; nunca la escribas en el repositorio.");
  const outputRoot = await assertPrivateRoot(options.outputRoot);
  const packageDirectory = await assertPrivateRoot(options.packageDirectory);
  const transcriptDirectory = await assertPrivateRoot(options.transcriptDirectory);
  const reportPath = path.join(outputRoot, path.basename(options.reportPath));
  const previousReport = options.reuseExisting ? await readPreviousReport(reportPath) : null;
  const importArchive = dependencies.extractAndImportCommonVoiceArchive ?? extractAndImportCommonVoiceArchive;
  const results = [];
  let totalBytes = 0;
  let totalRecords = 0;
  let importedCount = 0;

  let rateLimitReached = false;
  let rateLimitRetryAfter = null;
  for (const languageBase of selectedLanguages) {
    const pkg = packages.get(languageBase);
    const targetPath = path.join(packageDirectory, languageBase + ".tar.gz");
    let download = null;
    let sourceFileName = languageBase + ".tar.gz";
    let imported = null;
    try {
      // Reuse a previously downloaded local package without consuming another
      // API request. Its exact dataset ID, size and SHA-256 must match the
      // private receipt; otherwise it is not trusted or imported.
      if (options.reuseExisting) {
        const previousPackageReceipt = previousReport?.languages?.find((item) =>
          item.languageBase === languageBase && item.datasetId === pkg.datasetId
        );
        try {
          download = await hashExistingArchive(
            targetPath,
            packageDirectory,
            options.maxArchiveBytes,
            previousPackageReceipt,
            { languageBase, datasetId: pkg.datasetId }
          );
          sourceFileName = download.sourceFileName;
        } catch (error) {
          if (error?.code !== "ENOENT") throw error;
        }
      }

      // After a 429, keep processing receipt-verified archives above, but do
      // not spend further API requests on missing packages in this run.
      if (!download && rateLimitReached) {
        results.push({
          languageBase,
          locale: pkg.locale,
          datasetId: pkg.datasetId,
          status: "deferred-rate-limit",
          retryAfter: rateLimitRetryAfter
        });
        continue;
      }

      if (!download) {
        validateDatasetDetails(
          await requestJson(
            fetchImpl,
            API_BASE + "/datasets/" + encodeURIComponent(pkg.datasetId),
            { method: "GET", headers: { Accept: "application/json" } },
            "Consulta pública de " + languageBase
          ),
          pkg,
          languageBase
        );

        if (!options.apiKey) {
          throw new Error("Falta MDC_API_KEY para descargar " + languageBase + "; defina una clave o importe un paquete local con recibo verificado.");
        }
        if (options.overwrite) await rm(targetPath, { force: true });
        if (!options.overwrite && !options.reuseExisting) {
          try {
            await access(targetPath);
            throw new Error("El archivo ya existe; use --reuse-existing con recibo verificado o --overwrite para reemplazarlo.");
          } catch (error) {
            if (error?.code !== "ENOENT") throw error;
          }
        }
        const downloadMetadata = await requestJson(
          fetchImpl,
          API_BASE + "/datasets/" + encodeURIComponent(pkg.datasetId) + "/download",
          {
            method: "POST",
            headers: {
              Authorization: "Bearer " + options.apiKey,
              Accept: "application/json"
            }
          },
          "Solicitud de descarga de " + languageBase
        );
        if (typeof downloadMetadata.downloadUrl !== "string" ||
            typeof downloadMetadata.filename !== "string" ||
            !downloadMetadata.filename.toLowerCase().endsWith(".tar.gz")) {
          throw new Error("La API no devolvió una URL firmada/archivo tar.gz válido para " + languageBase + ".");
        }
        sourceFileName = downloadMetadata.filename;
        download = await downloadArchive(
          downloadMetadata.downloadUrl,
          targetPath,
          downloadMetadata,
          options,
          { fetchImpl }
        );
        download.reused = false;
        download.sourceFileName = sourceFileName;
        totalBytes += download.bytes;
      }

      imported = await importArchive({
        archivePath: targetPath,
        languageBase,
        locale: pkg.locale,
        release: RELEASE,
        license: LICENSE,
        datasetId: pkg.datasetId,
        maxRecords: options.maxRecords,
        outputDirectory: transcriptDirectory,
        capturedAt: new Date().toISOString(),
        overwrite: options.overwrite || options.reuseExisting
      }, dependencies);
      const acceptedRecords = imported.importedTraining?.acceptedRecords ?? imported.acceptedRecords ?? 0;
      if (imported.status === "acquired") {
        importedCount++;
        totalRecords += acceptedRecords;
      }
      results.push({
        languageBase,
        locale: pkg.locale,
        datasetId: pkg.datasetId,
        status: imported.status,
        sourceFileName,
        downloadedBytes: download.reused ? 0 : download.bytes,
        archiveBytesProcessed: download.bytes,
        archiveSha256: download.sha256,
        reusedExistingArchive: download.reused === true,
        acceptedRecords,
        outputFileSha256: imported.importedTraining?.outputFileSha256 ?? imported.outputFileSha256 ?? null,
        speakerIdentifiersRetained: false,
        audioImported: false
      });
    } catch (error) {
      results.push({
        languageBase,
        locale: pkg.locale,
        datasetId: pkg.datasetId,
        status: "failed",
        ...(download ? {
          sourceFileName,
          downloadedBytes: download.reused ? 0 : download.bytes,
          archiveBytesProcessed: download.bytes,
          archiveSha256: download.sha256,
          reusedExistingArchive: download.reused === true
        } : {}),
        error: String(error?.message ?? "download-import-failed")
      });
      if (error?.code === "mdc-download-rate-limited") {
        rateLimitReached = true;
        rateLimitRetryAfter = error.retryAfter ?? null;
      }
    }
    if (options.delayMs > 0 && languageBase !== selectedLanguages.at(-1)) {
      await new Promise((resolve) => setTimeout(resolve, options.delayMs));
    }
  }

  const status = importedCount === selectedLanguages.length
    ? "acquired"
    : importedCount > 0 ? "partial" : "blocked";
  const mergedLanguages = new Map(
    (previousReport?.languages ?? []).map((item) => [item.languageBase, item])
  );
  for (const item of results) mergedLanguages.set(item.languageBase, item);
  const receiptLanguages = [...mergedLanguages.values()].sort((a, b) =>
    a.languageBase.localeCompare(b.languageBase)
  );
  const receiptImportedCount = receiptLanguages.filter((item) => item.status === "acquired").length;
  const receiptRecordCount = receiptLanguages.reduce((sum, item) =>
    sum + (item.acceptedRecords ?? 0), 0
  );
  const report = {
    schemaVersion: "common-voice-v27-authenticated-download-import/1.0.0",
    status,
    source: "mozilla-common-voice",
    release: RELEASE,
    license: LICENSE,
    ownerAuthorizationId: ownerAuthorization.decisionId,
    targetPackages: receiptLanguages.length,
    requestedPackagesThisRun: selectedLanguages.length,
    packagesImported: importedCount,
    packagesImportedThisRun: importedCount,
    packagesImportedTotal: receiptImportedCount,
    packagesFailed: results.filter((item) => item.status === "failed").map((item) => item.languageBase),
    packagesFailedThisRun: results.filter((item) => item.status === "failed").map((item) => item.languageBase),
    packagesDeferredByRateLimit: results.filter((item) => item.status === "deferred-rate-limit").map((item) => item.languageBase),
    rateLimitReached,
    rateLimitRetryAfter,
    totalDownloadedBytes: totalBytes,
    totalArchiveBytesProcessed: results.reduce((sum, item) => sum + (item.archiveBytesProcessed ?? 0), 0),
    totalRecords: totalRecords,
    totalRecordsThisRun: totalRecords,
    totalRecordsInVerifiedReceipt: receiptRecordCount,
    outputRoot,
    apiKeyPersisted: false,
    downloadUrlsPersisted: false,
    apiKeyPrinted: false,
    rawTranscriptTextPrinted: false,
    audioImported: false,
    speakerIdentifiersRetained: false,
    clipPathsRetained: false,
    demographicsRetained: false,
    dataUploadedAsArtifact: false,
    languages: receiptLanguages,
    capturedAt: new Date().toISOString()
  };
  const reportText = JSON.stringify(report, null, 2) + "\n";
  report.reportSha256 = sha256(reportText);
  await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", {
    encoding: "utf8",
    flag: options.overwrite || options.reuseExisting ? "w" : "wx",
    mode: 0o600
  });
  return Object.freeze({ ...report, reportPath });
}

export function usageText() {
  return [
    "Descarga autenticada y privada de Common Voice Scripted Speech 27.0 (CC0-1.0).",
    "  MDC_API_KEY=... npm run download:import:common-voice --prefix 1 -- --output-root=RUTA_PRIVADA --languages=ta",
    "  --languages=ko,ur,tr,fa,id,vi,el,ro,th,ta --max-archive-gib=12 --max-records=50000",
    "  Agregue --reuse-existing para reutilizar archivos privados ya descargados sin gastar cuota ni ancho de banda.",
    "Crea la API key en Mozilla Data Collective > Profile > API y acepta términos/accesos en el portal.",
    "La clave y las URLs firmadas nunca se escriben ni se muestran. No se suben corpus ni modelos."
  ].join("\n");
}

async function main() {
  const options = parseOptions(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(usageText() + "\n");
    return;
  }
  assertExternalCorpusOperationDisabled("download-and-import-common-voice");
  const result = await downloadAndImportCommonVoice(options);
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  if (!["dry-run", "acquired", "partial"].includes(result.status)) process.exitCode = 1;
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  main().catch((error) => {
    process.stderr.write(String(error?.message ?? "Mozilla Data Collective download/import failed.") + "\n");
    process.exitCode = 2;
  });
}
