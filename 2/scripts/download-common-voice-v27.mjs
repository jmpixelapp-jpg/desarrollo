#!/usr/bin/env node
/**
 * DATA-192 — official Mozilla Data Collective downloader for exact CC0 locales.
 * Requires the operator's own API key and accepted terms. Never scrapes pages,
 * bypasses access controls, stores credentials, or publishes downloaded data.
 */
import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, readFile, lstat, stat, realpath, rename, rm, writeFile } from "node:fs/promises";
import { dirname, relative, resolve, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { PRIVATE_ROOT } from "./prepare-external-training-corpus.mjs";
import { validateCommonVoiceLicenseManifest } from "./prepare-external-training-corpus.mjs";
import { assertArea2ExternalDatasetAllowed } from "./external-training-source-policy.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const API_BASE = "https://mozilladatacollective.com/api";
const RELEASE = "v27.0";
const sha256 = value => createHash("sha256").update(value).digest("hex");
const within = (root, candidate) => {
  const value = relative(root, candidate);
  return value === "" || (value !== ".." && !value.startsWith(".." + sep) && !isAbsolute(value));
};
const safeId = value => typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,80}$/u.test(value);

function parseArgs(argv) {
  const args = { tags: [], runId: "cv27-pilot-01", maxTotalBytes: 1_000_000_000 };
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    if (key === "--help" || key === "-h") { args.help = true; continue; }
    const value = argv[i + 1];
    if (!value || value.startsWith("--")) throw new Error("Falta valor para " + key + ".");
    if (key === "--tags") args.tags = value.split(",").map(x => x.trim()).filter(Boolean);
    else if (key === "--run-id") args.runId = value;
    else if (key === "--max-total-bytes") args.maxTotalBytes = Number(value);
    else throw new Error("Opción desconocida: " + key);
    i += 1;
  }
  if (args.help) return args;
  if (!args.tags.length || !safeId(args.runId) ||
      !Number.isSafeInteger(args.maxTotalBytes) || args.maxTotalBytes < 1 || args.maxTotalBytes > 100_000_000_000) {
    throw new Error("--tags, --run-id seguro y --max-total-bytes positivo son obligatorios.");
  }
  if (args.tags.length > 7 || new Set(args.tags).size !== args.tags.length) {
    throw new Error("Tags duplicados o más de 7 descargas por ejecución; MDC limita a 7 descargas por organización y día.");
  }
  return args;
}

export function buildDownloadPlan(tags, manifest, registry, catalog) {
  assertArea2ExternalDatasetAllowed("mozilla-common-voice", "text-import");
  if (!Array.isArray(tags) || tags.length < 1 || tags.length > 7 || new Set(tags).size !== tags.length) {
    throw new Error("La lista de tags debe ser no vacía, única y contener como máximo 7 elementos por la cuota diaria del proveedor.");
  }
  if (!registry || registry.registryId !== "AREA2-EXTERNAL-TRAINING-SOURCES" ||
      !Array.isArray(registry.sources)) throw new Error("Registro DATA-30 de fuentes externas inválido.");
  const source = registry.sources.find(item => item.datasetId === "mozilla-common-voice");
  if (!source || source.status !== "approved-text-only-bulk-directory-import" ||
      source.verifiedRelease !== RELEASE || source.license !== "CC0-1.0") {
    throw new Error("La política source-specific Common Voice no admite este release.");
  }
  const attestations = validateCommonVoiceLicenseManifest(manifest, {
    catalog, datasetVersion: RELEASE, requiredTags: tags
  });
  const discovered = new Map(source.releaseDiscovery.verifiedPublishedLocales
    .filter(item => item.datasetId && item.license === "CC0-1.0" && item.release === RELEASE)
    .map(item => [item.languageTag, item]));
  return Object.freeze(tags.map(languageTag => {
    const attestation = attestations.get(languageTag);
    const discoveredLocale = discovered.get(languageTag);
    if (!attestation || !discoveredLocale) throw new Error("No hay evidencia exacta registrada para " + languageTag + ".");
    const datasetId = new URL(attestation.datasetUrl).pathname.split("/").filter(Boolean).at(-1);
    if (datasetId !== discoveredLocale.datasetId || discoveredLocale.datasetUrl !== attestation.datasetUrl) {
      throw new Error("El ID del manifiesto no coincide con el registro verificado para " + languageTag + ".");
    }
    return Object.freeze({
      languageTag,
      datasetId,
      datasetUrl: attestation.datasetUrl,
      license: attestation.license,
      release: RELEASE
    });
  }));
}

export function validateDatasetMetadata(metadata, item) {
  if (!metadata || metadata.id !== item.datasetId ||
      metadata.locale !== item.languageTag ||
      metadata.licenseAbbreviation !== "CC0-1.0" ||
      typeof metadata.name !== "string" ||
      !metadata.name.includes("Common Voice Scripted Speech 27.0") ||
      metadata.datasetUrl !== item.datasetUrl ||
      metadata.task !== "ASR" ||
      (metadata.pricing?.isPaid === true) || metadata.isPaid === true) {
    throw new Error("La metadata API no coincide con la licencia, locale o release autorizado para " + item.languageTag + ".");
  }
  return true;
}


const RETRYABLE_HTTP_STATUSES = new Set([408, 425, 500, 502, 503, 504]);
const MAX_TRANSIENT_ATTEMPTS = 3;

export async function reserveCommonVoiceQuotaSlot({
  ledgerPath, lockPath, now = Date.now(), limit = 7,
  windowMs = 24 * 60 * 60 * 1000,
  sleep = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))
} = {}) {
  if (typeof ledgerPath !== "string" || !ledgerPath ||
      typeof lockPath !== "string" || !lockPath ||
      !Number.isSafeInteger(now) || !Number.isSafeInteger(limit) || limit < 1 || limit > 7 ||
      !Number.isSafeInteger(windowMs) || windowMs < 1000 || typeof sleep !== "function") {
    throw new TypeError("Configuración del límite local MDC inválida.");
  }
  await mkdir(dirname(ledgerPath), { recursive: true, mode: 0o700 });
  let locked = false;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      await mkdir(lockPath, { mode: 0o700 });
      locked = true;
      break;
    } catch (error) {
      if (error?.code !== "EEXIST") throw error;
      const lockInfo = await stat(lockPath).catch(() => null);
      if (!lockInfo || now - lockInfo.mtimeMs > 120_000) {
        await rm(lockPath, { recursive: true, force: true }).catch(() => {});
        continue;
      }
      await sleep(100);
    }
  }
  if (!locked) throw new Error("No se pudo obtener el bloqueo del registro de cuota MDC; no se inicia otra descarga.");
  try {
    let ledger = { schemaVersion: 1, reservations: [] };
    try {
      ledger = JSON.parse(await readFile(ledgerPath, "utf8"));
    } catch (error) {
      if (error?.code !== "ENOENT") throw new Error("El registro privado de cuota MDC está dañado; se bloquea la descarga por seguridad.");
    }
    if (!ledger || ledger.schemaVersion !== 1 || !Array.isArray(ledger.reservations) ||
        ledger.reservations.some(value => !Number.isSafeInteger(value) || value > now + 60_000)) {
      throw new Error("El registro privado de cuota MDC no tiene un formato válido; se bloquea la descarga.");
    }
    const recent = ledger.reservations.filter(value => value > now - windowMs);
    if (recent.length >= limit) {
      throw new Error("Límite local conservador: ya se reservaron siete paquetes Common Voice en las últimas 24 horas. Espera antes de solicitar más; la cuota oficial MDC sigue siendo la autoridad.");
    }
    recent.push(now);
    const next = JSON.stringify({ schemaVersion: 1, reservations: recent }, null, 2) + "\\n";
    const tempPath = ledgerPath + "." + process.pid + "." + now + ".tmp";
    await writeFile(tempPath, next, { encoding: "utf8", flag: "wx", mode: 0o600 });
    await rename(tempPath, ledgerPath);
    return Object.freeze({ reserved: recent.length, limit, windowMs });
  } finally {
    await rm(lockPath, { recursive: true, force: true }).catch(() => {});
  }
}


function retryDelayMs(response, attempt) {
  const retryAfter = response?.headers?.get?.("retry-after");
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds) && seconds >= 0) return Math.min(8_000, seconds * 1000);
    const date = Date.parse(retryAfter);
    if (Number.isFinite(date)) return Math.min(8_000, Math.max(0, date - Date.now()));
  }
  return Math.min(4_000, 500 * (2 ** (attempt - 1)));
}

/**
 * Retries only transient transport failures and gateway/server statuses.
 * Authentication, payment, terms, quota and other client errors fail fast.
 * The injected fetch/sleep functions make the retry policy deterministic in tests.
 */
export async function fetchWithTransientRetries(url, options = {}, {
  label = "Solicitud externa",
  fetchImpl = fetch,
  sleep = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds)),
  attempts = MAX_TRANSIENT_ATTEMPTS
} = {}) {
  const { timeoutMs = 60_000, ...requestOptions } = options;
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 30 * 60_000 ||
      typeof fetchImpl !== "function" || typeof sleep !== "function" ||
      !Number.isSafeInteger(attempts) || attempts < 1 || attempts > 5) {
    throw new TypeError("Configuración de reintentos transitorios inválida.");
  }
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    let response;
    try {
      response = await fetchImpl(url, {
        ...requestOptions,
        signal: requestOptions.signal ?? AbortSignal.timeout(timeoutMs)
      });
      if (response.ok || !RETRYABLE_HTTP_STATUSES.has(response.status) || attempt === attempts) {
        return response;
      }
      await response.body?.cancel?.().catch(() => {});
      await sleep(retryDelayMs(response, attempt));
    } catch (error) {
      lastError = error;
      const retryable = error instanceof TypeError ||
        error?.name === "AbortError" || error?.name === "TimeoutError" ||
        error?.code === "ECONNRESET" || error?.code === "ETIMEDOUT";
      if (!retryable || attempt === attempts) {
        const detail = error instanceof Error ? error.message : "fallo de transporte";
        throw new Error(label + ": " + detail);
      }
      await sleep(Math.min(4_000, 500 * (2 ** (attempt - 1))));
    }
  }
  throw new Error(label + ": se agotaron los reintentos transitorios.", { cause: lastError });
}

async function requestJson(url, options, label) {
  const response = await fetchWithTransientRetries(url, { ...options, timeoutMs: 60_000 }, { label });
  if (!response.ok) {
    if (response.status === 401) throw new Error(label + ": API key MDC ausente o inválida.");
    if (response.status === 402) throw new Error(label + ": el dataset requiere pago; no se continuará.");
    if (response.status === 403) throw new Error(label + ": completa perfil, aceptación de términos o solicitud de acceso en la interfaz MDC; el script no elude esos requisitos.");
    if (response.status === 429) throw new Error(label + ": límite de descargas MDC alcanzado; espera el reinicio indicado por el proveedor.");
    throw new Error(label + ": respuesta HTTP " + response.status + ".");
  }
  return response.json();
}

/**
 * Retries interrupted archive bodies, not just the initial HTTP response.
 * Every attempt starts a fresh private .part file and a fresh SHA-256 state.
 */
export async function downloadResponseToFileWithRetries(url, {
  partPath, expectedBytes, maxFileBytes, expectedHash, timeoutMs = 30 * 60_000
}, {
  fetchImpl = fetch,
  sleep = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds)),
  attempts = MAX_TRANSIENT_ATTEMPTS
} = {}) {
  if (typeof url !== "string" || !url.startsWith("https://") ||
      typeof partPath !== "string" || !partPath ||
      !Number.isSafeInteger(expectedBytes) || expectedBytes < 1 ||
      !Number.isSafeInteger(maxFileBytes) || maxFileBytes < expectedBytes ||
      !/^[a-f0-9]{64}$/u.test(expectedHash) ||
      !Number.isSafeInteger(timeoutMs) || timeoutMs < 1 ||
      !Number.isSafeInteger(attempts) || attempts < 1 || attempts > 5 ||
      typeof fetchImpl !== "function" || typeof sleep !== "function") {
    throw new TypeError("Configuración de descarga por stream inválida.");
  }
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    await rm(partPath, { force: true }).catch(() => {});
    let response;
    try {
      response = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (RETRYABLE_HTTP_STATUSES.has(response.status)) {
        await response.body?.cancel?.().catch(() => {});
        if (attempt === attempts) throw new Error("HTTP transitorio agotó los intentos: " + response.status);
        await sleep(retryDelayMs(response, attempt));
        continue;
      }
      if (!response.ok || !response.body) {
        throw new Error("Respuesta de archivo no válida (HTTP " + response.status + ").");
      }
      const hash = createHash("sha256");
      let receivedBytes = 0;
      const meter = new Transform({
        transform(chunk, encoding, callback) {
          receivedBytes += chunk.length;
          if (receivedBytes > expectedBytes || receivedBytes > maxFileBytes) {
            callback(new RangeError("La descarga superó el tamaño autorizado."));
            return;
          }
          hash.update(chunk);
          callback(null, chunk);
        }
      });
      await pipeline(Readable.fromWeb(response.body), meter,
        createWriteStream(partPath, { flags: "wx", mode: 0o600 }));
      if (receivedBytes < expectedBytes) {
        throw Object.assign(new Error("El stream terminó antes del tamaño esperado."), { code: "ETIMEDOUT" });
      }
      if (receivedBytes !== expectedBytes) throw new RangeError("La descarga superó el tamaño autorizado.");
      const actualHash = hash.digest("hex");
      if (actualHash !== expectedHash) throw new Error("SHA-256 de descarga no coincide.");
      return Object.freeze({ receivedBytes, actualHash });
    } catch (error) {
      await response?.body?.cancel?.().catch(() => {});
      await rm(partPath, { force: true }).catch(() => {});
      const retryable = error instanceof TypeError ||
        error?.name === "AbortError" || error?.name === "TimeoutError" ||
        error?.code === "ECONNRESET" || error?.code === "ETIMEDOUT" ||
        RETRYABLE_HTTP_STATUSES.has(response?.status);
      if (!retryable || attempt === attempts) throw error;
      await sleep(Math.min(4_000, 500 * (2 ** (attempt - 1))));
    }
  }
  throw new Error("Se agotaron los reintentos de stream.");
}

async function downloadArchive(item, apiKey, destinationDirectory, maxFileBytes, reserveQuota) {
  const metadata = await requestJson(
    API_BASE + "/datasets/" + encodeURIComponent(item.datasetId),
    { headers: { accept: "application/json" } },
    "Metadata " + item.languageTag
  );
  validateDatasetMetadata(metadata, item);

  await reserveQuota();
  const ticket = await requestJson(
    API_BASE + "/datasets/" + encodeURIComponent(item.datasetId) + "/download",
    { method: "POST", headers: { authorization: "Bearer " + apiKey, accept: "application/json", "content-type": "application/json" } },
    "Descarga " + item.languageTag
  );
  let signedUrl;
  try { signedUrl = new URL(ticket.downloadUrl); }
  catch { throw new Error("La API no devolvió una URL firmada válida para " + item.languageTag + "."); }
  if (signedUrl.protocol !== "https:" || signedUrl.username || signedUrl.password || signedUrl.hash) {
    throw new Error("La URL firmada del proveedor no supera la validación HTTPS.");
  }
  const filename = ticket.filename;
  if (typeof filename !== "string" || filename !== filename.split(/[\\/]/u).at(-1) ||
      !/^[A-Za-z0-9._-]+\.tar\.gz$/u.test(filename)) {
    throw new Error("Nombre de archivo de descarga no permitido para " + item.languageTag + ".");
  }
  const expectedBytes = Number(ticket.sizeBytes);
  if (!Number.isSafeInteger(expectedBytes) || expectedBytes < 1 || expectedBytes > maxFileBytes) {
    throw new RangeError("Tamaño de paquete inválido o superior al límite para " + item.languageTag + ".");
  }
  if (metadata.sizeBytes !== undefined && Number(metadata.sizeBytes) !== expectedBytes) {
    throw new Error("El tamaño del ticket no coincide con la metadata pública para " + item.languageTag + ".");
  }
  const expectedHash = String(ticket.checksum ?? "").toLowerCase();
  if (!/^[a-f0-9]{64}$/u.test(expectedHash)) throw new Error("La API no entregó checksum SHA-256 verificable para " + item.languageTag + ".");
  if (metadata.checksum && String(metadata.checksum).toLowerCase() !== expectedHash) {
    throw new Error("El checksum del ticket no coincide con la metadata pública para " + item.languageTag + ".");
  }

  await mkdir(destinationDirectory, { recursive: true, mode: 0o700 });
  const canonicalDirectory = await realpath(destinationDirectory);
  const baseRoot = await realpath(resolve(PRIVATE_ROOT, ".."));
  const downloadRoot = resolve(baseRoot, ".private-downloads");
  const downloadRootInfo = await lstat(downloadRoot);
  if (downloadRootInfo.isSymbolicLink() || !downloadRootInfo.isDirectory()) throw new Error("Raíz de descargas privada insegura.");
  const canonicalDownloadRoot = await realpath(downloadRoot);
  if (!within(baseRoot, canonicalDownloadRoot) || !within(canonicalDownloadRoot, canonicalDirectory)) {
    throw new Error("Directorio de descarga fuera del staging privado.");
  }
  const finalPath = resolve(canonicalDirectory, filename);
  const partPath = finalPath + ".part";
  const finalInfo = await lstat(finalPath).catch(() => null);
  const partInfo = await lstat(partPath).catch(() => null);
  if (finalInfo || partInfo) throw new Error("Ya existe el destino de descarga para " + item.languageTag + "; usa otro --run-id.");

  try {
    const downloaded = await downloadResponseToFileWithRetries(signedUrl.href, {
      partPath, expectedBytes, maxFileBytes, expectedHash, timeoutMs: 30 * 60_000
    });
    await rename(partPath, finalPath);
    const receipt = Object.freeze({
      languageTag: item.languageTag,
      datasetId: item.datasetId,
      filename,
      sizeBytes: downloaded.receivedBytes,
      sha256: downloaded.actualHash,
      license: item.license,
      release: item.release,
      datasetUrl: item.datasetUrl,
      archivePath: finalPath
    });
    await writeFile(resolve(canonicalDirectory, "receipt.json"), JSON.stringify(receipt, null, 2) + "\n", { encoding: "utf8", flag: "wx", mode: 0o600 });
    return receipt;
  } catch (error) {
    await rm(partPath, { force: true }).catch(() => {});
    throw error;
  }
}

export async function main(argv = process.argv.slice(2), env = process.env) {
  const args = parseArgs(argv);
  if (args.help) {
    process.stdout.write([
      "DATA-192 — descarga oficial Common Voice v27.0 CC0 mediante API MDC",
      "Crea tu API key MDC, acepta los términos en la interfaz y define MDC_API_KEY.",
      "PowerShell: $env:MDC_API_KEY = '...'",
      "node scripts/download-common-voice-v27.mjs --tags he,nb-NO,nn-NO --max-total-bytes 1000000000",
      "Solo descarga los tags indicados. Los archivos se guardan en .private-downloads/ y no se versionan."
    ].join("\n") + "\n");
    return 0;
  }
  const apiKey = env.MDC_API_KEY;
  if (typeof apiKey !== "string" || apiKey.trim().length < 16) {
    throw new Error("Define MDC_API_KEY en tu entorno; no pegues ni guardes la clave en el repositorio.");
  }

  const manifestPath = resolve(HERE, "../data/external-training-sources/common-voice-v27-cc0-manifest.json");
  const registryPath = resolve(HERE, "../data/external-training-sources/registry.json");
  const [manifest, registry, catalog] = await Promise.all([
    readFile(manifestPath, "utf8").then(JSON.parse),
    readFile(registryPath, "utf8").then(JSON.parse),
    loadArea2SourceCorpusTargetCatalog()
  ]);
  const plan = buildDownloadPlan(args.tags, manifest, registry, catalog);
  const canonicalBase = await realpath(resolve(PRIVATE_ROOT, ".."));
  const downloadRoot = resolve(canonicalBase, ".private-downloads");
  const downloadRootInfo = await lstat(downloadRoot).catch(() => null);
  if (downloadRootInfo && (downloadRootInfo.isSymbolicLink() || !downloadRootInfo.isDirectory())) {
    throw new Error("La raíz .private-downloads existe pero no es un directorio privado seguro.");
  }
  if (!downloadRootInfo) await mkdir(downloadRoot, { mode: 0o700 });
  const canonicalDownloadRoot = await realpath(downloadRoot);
  if (!within(canonicalBase, canonicalDownloadRoot)) throw new Error("La raíz de descargas resuelve fuera del repositorio.");
  const apiRoot = resolve(downloadRoot, "cv27", "archives", args.runId);
  if (!within(canonicalDownloadRoot, apiRoot)) throw new Error("Ruta de descargas privada inválida.");
  for (const directory of [resolve(downloadRoot, "cv27"), resolve(downloadRoot, "cv27", "archives"), apiRoot]) {
    const info = await lstat(directory).catch(() => null);
    if (info && (info.isSymbolicLink() || !info.isDirectory())) throw new Error("Componente de ruta privada inseguro.");
    if (!info) await mkdir(directory, { mode: 0o700 });
  }
  const canonicalApiRoot = await realpath(apiRoot);
  if (!within(canonicalBase, canonicalDownloadRoot) || !within(canonicalDownloadRoot, canonicalApiRoot)) {
    throw new Error("La ruta de descarga resuelve fuera del workspace privado.");
  }
  const maxPerFile = args.maxTotalBytes;
  const results = [];
  let totalBytes = 0;
  for (const item of plan) {
    const result = await downloadArchive(
      item, apiKey, resolve(apiRoot, item.languageTag), maxPerFile - totalBytes,
      () => reserveCommonVoiceQuotaSlot({
        ledgerPath: resolve(downloadRoot, "cv27", "quota-ledger.json"),
        lockPath: resolve(downloadRoot, "cv27", "quota-ledger.lock")
      })
    );
    totalBytes += result.sizeBytes;
    if (totalBytes > args.maxTotalBytes) throw new RangeError("Se superó el presupuesto total de descarga.");
    results.push(result);
  }
  const report = {
    reportId: "DATA-192-COMMON-VOICE-V27-CC0-DOWNLOAD",
    provider: "Mozilla Data Collective",
    release: RELEASE,
    verifiedAt: new Date().toISOString().slice(0, 10),
    selectedTags: args.tags,
    downloadedTags: results.map(item => item.languageTag),
    totalBytes,
    files: results,
    rawTextIncluded: false,
    apiKeyStored: false,
    accessControlBypass: false,
    nextStep: "Extrae localmente los paquetes descargados a .private-downloads/cv27/<tag>/ y ejecuta prepare:common-voice-30 con el manifiesto CC0."
  };
  const reportPath = resolve(apiRoot, "download-report.json");
  await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", { encoding: "utf8", flag: "wx", mode: 0o600 });
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Common Voice download failed.") + "\n");
    process.exitCode = 1;
  });
}
