#!/usr/bin/env node
/**
 * DATA-30 — authenticated, text-only Common Voice acquisition through the official MDC API.
 * Never stores API credentials, download tokens, signed URLs, audio, speaker IDs or demographic fields.
 */
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { lstat, mkdir, readFile, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { execFile as execFileCallback } from "node:child_process";
import { promisify } from "node:util";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const execFile = promisify(execFileCallback);
const HERE = dirname(fileURLToPath(import.meta.url));
export const PRIVATE_ROOT = resolve(HERE, "../.private-training-corpus");
export const MDC_API_BASE = "https://mozilladatacollective.com/api";
export const MAX_ARCHIVE_BYTES = 20 * 1024 * 1024 * 1024;
export const MAX_TEXT_BYTES = 512 * 1024 * 1024;
const REGISTRY_PATH = resolve(HERE, "../data/external-training-sources/registry.json");
const sha256 = value => createHash("sha256").update(value).digest("hex");
const within = (root, candidate) => {
  const rel = relative(root, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
};
const safeTag = value => typeof value === "string" && /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u.test(value);
const safeDatasetId = value => typeof value === "string" && /^[a-z0-9]{20,40}$/iu.test(value);

export function validateCommonVoiceLocaleRecord(source, languageTag, datasetVersion = "v27.0") {
  if (!source || source.datasetId !== "mozilla-common-voice" ||
      source.status !== "approved-text-only-bulk-directory-import" ||
      source.verifiedRelease !== datasetVersion || source.license !== "CC0-1.0" ||
      source.requiresPerLocaleDatasetManifest !== true ||
      !Array.isArray(source.importFields) || source.importFields.length !== 1 || source.importFields[0] !== "sentence" ||
      !Array.isArray(source.excludedFields) ||
      !["audio", "client_id", "age", "gender"].every(field => source.excludedFields.includes(field))) {
    throw new Error("Common Voice no está autorizado para adquisición de texto en este registro.");
  }
  if (!safeTag(languageTag)) throw new Error("Tag de idioma inválido.");
  const item = source.releaseDiscovery?.verifiedPublishedLocales?.find(entry => entry.languageTag === languageTag);
  if (!item || item.license !== "CC0-1.0" || item.release !== datasetVersion ||
      !safeDatasetId(item.datasetId) || !safeTag(item.baseLanguage) ||
      !Number.isFinite(Date.parse(item.verifiedAt + "T00:00:00Z"))) {
    throw new Error("No existe una atestación CC0 exacta para el tag " + languageTag + ".");
  }
  const url = new URL(item.datasetUrl);
  if (url.protocol !== "https:" || url.hostname !== "mozilladatacollective.com" ||
      url.pathname !== "/datasets/" + item.datasetId || url.search || url.hash) {
    throw new Error("La ficha del dataset no es la URL oficial exacta de Mozilla Data Collective.");
  }
  return Object.freeze({
    languageTag, baseLanguage: item.baseLanguage, datasetId: item.datasetId,
    datasetUrl: url.href, license: item.license, release: item.release, verifiedAt: item.verifiedAt
  });
}

export function validateMdcDatasetDetails(details, attestation) {
  if (!details || typeof details !== "object" || Array.isArray(details)) throw new TypeError("Ficha pública MDC inválida.");
  if (details.id !== attestation.datasetId || details.datasetUrl !== attestation.datasetUrl ||
      details.locale !== attestation.languageTag || details.licenseAbbreviation !== "CC0-1.0" ||
      details.pricing?.isPaid !== false) {
    throw new Error("La ficha MDC no coincide exactamente con locale, ID, URL, licencia CC0 o condición gratuita del registro DATA-30.");
  }
  const description = [details.name, details.shortDescription, details.longDescription, details.slug, details.version]
    .filter(value => typeof value === "string").join(" ");
  if (!/27\.0/u.test(description)) throw new Error("La ficha MDC no confirma el release v27.0.");
  if (details.visibility && details.visibility !== "public") throw new Error("El dataset MDC no es público.");
  return Object.freeze({
    id: details.id, name: details.name, locale: details.locale,
    licenseAbbreviation: details.licenseAbbreviation, isPaid: false
  });
}

export function parseMdcDownloadMetadata(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError("Respuesta de descarga MDC inválida.");
  const url = new URL(value.downloadUrl);
  if (url.protocol !== "https:" || url.username || url.password) throw new Error("MDC debe entregar una URL de descarga HTTPS segura.");
  const sizeBytes = Number(value.sizeBytes);
  if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 1 || sizeBytes > MAX_ARCHIVE_BYTES) {
    throw new RangeError("Tamaño de archivo MDC fuera del límite permitido.");
  }
  if (typeof value.checksum !== "string" || !/^[a-f0-9]{64}$/iu.test(value.checksum)) {
    throw new Error("MDC no entregó un SHA-256 verificable.");
  }
  if (typeof value.filename !== "string" || value.filename !== basename(value.filename) ||
      !/^[A-Za-z0-9._ -]+\.(?:tar\.gz|tgz)$/iu.test(value.filename)) {
    throw new Error("Nombre de archivo MDC no válido.");
  }
  if (!["application/gzip", "application/x-gzip", "application/octet-stream"].includes(value.contentType)) {
    throw new Error("MDC no entregó un contentType gzip reconocido.");
  }
  if (typeof value.accessRecordId !== "string" || !value.accessRecordId.trim()) {
    throw new Error("MDC no devolvió accessRecordId.");
  }
  return Object.freeze({
    downloadUrl: url.href, sizeBytes, checksum: value.checksum.toLowerCase(),
    filename: value.filename, contentType: value.contentType, accessRecordId: value.accessRecordId
  });
}

export function selectValidatedSentencesMember(listing, verboseListing) {
  if (typeof listing !== "string" || typeof verboseListing !== "string") throw new TypeError("Listado tar inválido.");
  const candidates = listing.split(/\r?\n/u).map(line => line.trim()).filter(Boolean)
    .filter(name => /(?:^|\/)validated_sentences\.tsv$/u.test(name));
  if (candidates.length !== 1) throw new Error("El archivo debe contener exactamente un validated_sentences.tsv.");
  const member = candidates[0];
  if (member.startsWith("/") || member.includes("\\") ||
      member.split("/").some(part => part === ".." || part === "." || !part)) {
    throw new Error("Ruta de miembro tar no segura.");
  }
  const verbose = verboseListing.split(/\r?\n/u).filter(line => line.endsWith(" " + member));
  if (verbose.length !== 1 || verbose[0][0] !== "-") {
    throw new Error("validated_sentences.tsv debe ser un archivo regular único, no un enlace ni un dispositivo.");
  }
  return member;
}

export function validateCommonVoiceTsvHeader(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0 || buffer.length > MAX_TEXT_BYTES) {
    throw new RangeError("validated_sentences.tsv vacío o fuera del límite.");
  }
  const firstLine = buffer.subarray(0, Math.min(buffer.length, 64 * 1024)).toString("utf8").split(/\r?\n/u, 1)[0].replace(/^\uFEFF/u, "");
  const headers = new Set(firstLine.split("\t"));
  for (const field of ["sentence_id", "sentence", "is_used", "clips_count"]) {
    if (!headers.has(field)) throw new Error("Common Voice TSV no contiene la columna obligatoria " + field + ".");
  }
  return Object.freeze([...headers]);
}

export function mergeCommonVoiceLicenseManifest(existing, attestation) {
  const manifest = existing ?? { schemaVersion: "1.0.0", provider: "Mozilla Data Collective", release: attestation.release, datasets: [] };
  if (manifest.schemaVersion !== "1.0.0" || manifest.provider !== "Mozilla Data Collective" ||
      manifest.release !== attestation.release || !Array.isArray(manifest.datasets)) {
    throw new Error("Manifiesto Common Voice privado incompatible.");
  }
  const datasets = manifest.datasets.filter(item => item.languageTag !== attestation.languageTag);
  datasets.push({
    languageTag: attestation.languageTag, datasetUrl: attestation.datasetUrl,
    license: attestation.license, verifiedAt: attestation.verifiedAt
  });
  datasets.sort((a,b) => a.languageTag.localeCompare(b.languageTag));
  return Object.freeze({ schemaVersion: "1.0.0", provider: "Mozilla Data Collective", release: attestation.release, datasets });
}

async function hashFile(path) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest("hex");
}

async function ensurePrivateDirectory(path, privateRootReal) {
  await mkdir(path, { recursive: true, mode: 0o700 });
  const info = await lstat(path);
  if (info.isSymbolicLink() || !info.isDirectory()) throw new Error("Directorio privado inseguro: " + path);
  const real = await realpath(path);
  if (!within(privateRootReal, real)) throw new Error("Directorio privado fuera del almacén DATA-30.");
  return real;
}

async function assertRegularFileOrAbsent(path, allowExisting = false) {
  try {
    const info = await lstat(path);
    if (info.isSymbolicLink() || !info.isFile()) throw new Error("Destino de archivo privado inseguro: " + path);
    if (!allowExisting) throw new Error("El destino privado ya existe y no se sobrescribe: " + path);
    return true;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

export async function writePrivate(path, content, allowExisting = false) {
  await assertRegularFileOrAbsent(path, allowExisting);
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  await writeFile(path, content, { encoding: "utf8", mode: 0o600, flag: allowExisting ? "w" : "wx" });
}

async function loadLocaleAttestation(languageTag, datasetVersion) {
  const registry = JSON.parse(await readFile(REGISTRY_PATH, "utf8"));
  if (registry?.schemaVersion !== "1.0.0" || registry?.registryId !== "AREA2-EXTERNAL-TRAINING-SOURCES") {
    throw new Error("Registro de fuentes externas DATA-30 inválido.");
  }
  const source = registry.sources.find(item => item.datasetId === "mozilla-common-voice");
  return validateCommonVoiceLocaleRecord(source, languageTag, datasetVersion);
}

export async function fetchWithTransientRetry(url, options = {}, { fetchImpl = fetch, sleep = ms => new Promise(resolve => setTimeout(resolve, ms)), maxAttempts = 3 } = {}) {
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 4) {
    throw new RangeError("maxAttempts debe estar entre 1 y 4.");
  }
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    let response;
    try {
      response = await fetchImpl(url, options);
    } catch (error) {
      lastError = error;
      if (attempt === maxAttempts || !(error instanceof TypeError)) throw error;
      await sleep(attempt * 500);
      continue;
    }
    if (![500, 502, 503, 504].includes(response.status) || attempt === maxAttempts) return response;
    const retryAfter = Number(response.headers?.get?.("retry-after"));
    const delay = Number.isFinite(retryAfter) && retryAfter > 0
      ? Math.min(5000, retryAfter * 1000)
      : attempt * 500;
    try { await response.body?.cancel?.(); } catch { /* transient response body is discarded */ }
    await sleep(delay);
  }
  throw lastError ?? new Error("Solicitud temporal fallida.");
}

async function downloadToFile(url, targetPath, expectedBytes) {
  const response = await fetchWithTransientRetry(url, { redirect: "follow", headers: { "User-Agent": "DATA-30-CommonVoice-Text-Intake/1.0" } });
  if (!response.ok || !response.body) throw new Error("Descarga MDC falló con HTTP " + response.status + ".");
  const finalUrl = new URL(response.url || url);
  if (finalUrl.protocol !== "https:") throw new Error("La descarga MDC terminó fuera de HTTPS.");
  await pipeline(Readable.fromWeb(response.body), createWriteStream(targetPath, { flags: "wx", mode: 0o600 }));
  const info = await stat(targetPath);
  if (info.size !== expectedBytes) throw new Error("El tamaño descargado no coincide con el tamaño publicado por MDC.");
}

async function requestDatasetDetails(attestation) {
  const response = await fetchWithTransientRetry(MDC_API_BASE + "/datasets/" + encodeURIComponent(attestation.datasetId), {
    method: "GET", headers: { Accept: "application/json" }
  });
  if (!response.ok) throw new Error("No se pudo verificar la ficha pública MDC (HTTP " + response.status + ").");
  return validateMdcDatasetDetails(await response.json(), attestation);
}

async function requestDownloadMetadata(datasetId, apiKey) {
  const response = await fetchWithTransientRetry(MDC_API_BASE + "/datasets/" + encodeURIComponent(datasetId) + "/download", {
    method: "POST",
    headers: { Authorization: "Bearer " + apiKey, Accept: "application/json" }
  });
  if (response.status === 401) throw new Error("MDC rechazó la API key (401). Configura una clave válida; nunca la pegues en GitHub.");
  if (response.status === 403) throw new Error("MDC no autorizó el acceso (403): completa el perfil, acepta los términos y solicita/aprueba acceso en su web.");
  if (response.status === 402) throw new Error("MDC exige pago para este dataset (402); se cancela sin intentar eludir el control.");
  if (response.status === 429) throw new Error("MDC aplicó el límite de descargas (429); espera el reinicio oficial.");
  if (!response.ok) throw new Error("MDC download API respondió HTTP " + response.status + ".");
  return parseMdcDownloadMetadata(await response.json());
}

export async function acquireCommonVoiceLocale({ languageTag, datasetVersion = "v27.0", apiKey = process.env.MDC_API_KEY, outputRoot = PRIVATE_ROOT } = {}) {
  if (typeof apiKey !== "string" || apiKey.length < 10) {
    throw new Error("Falta MDC_API_KEY. Crea la API key en Mozilla Data Collective y guárdala como secreto; no la incluyas en argumentos, archivos ni logs.");
  }
  const attestation = await loadLocaleAttestation(languageTag, datasetVersion);
  const root = resolve(outputRoot);
  if (!within(PRIVATE_ROOT, root)) throw new Error("La salida debe permanecer dentro de 2/.private-training-corpus.");
  await mkdir(PRIVATE_ROOT, { recursive: true, mode: 0o700 });
  const privateInfo = await lstat(PRIVATE_ROOT);
  if (privateInfo.isSymbolicLink() || !privateInfo.isDirectory()) throw new Error("El almacén privado DATA-30 no puede ser un enlace simbólico.");
  const privateRootReal = await realpath(PRIVATE_ROOT);
  const projectRootReal = await realpath(resolve(HERE, ".."));
  if (dirname(privateRootReal) !== projectRootReal || basename(privateRootReal) !== ".private-training-corpus") {
    throw new Error("El almacén privado DATA-30 debe ser un directorio local dentro de Folder 2.");
  }
  await ensurePrivateDirectory(root, privateRootReal);
  const commonRoot = resolve(root, "mozilla-common-voice");
  const versionRoot = resolve(commonRoot, datasetVersion);
  const sourceRoot = resolve(versionRoot, "source");
  const sourceDir = resolve(sourceRoot, languageTag);
  const archiveDir = resolve(versionRoot, "temporary-downloads");
  const receiptDir = resolve(versionRoot, "receipts");
  const tsvPath = resolve(sourceDir, "validated_sentences.tsv");
  const receiptPath = resolve(receiptDir, languageTag + ".acquisition-receipt.json");
  const manifestPath = resolve(versionRoot, "cv-v27-licenses.json");
  for (const directory of [commonRoot, versionRoot, sourceRoot, sourceDir, archiveDir, receiptDir]) {
    if (!within(privateRootReal, directory)) throw new Error("Ruta privada de adquisición inválida.");
    await ensurePrivateDirectory(directory, privateRootReal);
  }
  await assertRegularFileOrAbsent(tsvPath);
  await assertRegularFileOrAbsent(receiptPath);
  await assertRegularFileOrAbsent(manifestPath, true);
  const publicDataset = await requestDatasetDetails(attestation);
  const metadata = await requestDownloadMetadata(attestation.datasetId, apiKey);
  const archivePath = resolve(archiveDir, languageTag + ".tar.gz");
  const partialPath = archivePath + ".partial";
  await mkdir(archiveDir, { recursive: true, mode: 0o700 });
  await rm(partialPath, { force: true });
  let textWritten = false;
  try {
    await downloadToFile(metadata.downloadUrl, partialPath, metadata.sizeBytes);
    const archiveSha256 = await hashFile(partialPath);
    if (archiveSha256 !== metadata.checksum) throw new Error("SHA-256 del archivo MDC no coincide con el checksum oficial.");
    await rename(partialPath, archivePath);
    const listing = await execFile("tar", ["-tzf", archivePath], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
    const verbose = await execFile("tar", ["-tvzf", archivePath], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
    const member = selectValidatedSentencesMember(listing.stdout, verbose.stdout);
    const extracted = await execFile("tar", ["-xOzf", archivePath, "--", member], {
      encoding: "buffer", maxBuffer: MAX_TEXT_BYTES
    });
    validateCommonVoiceTsvHeader(extracted.stdout);
    await mkdir(sourceDir, { recursive: true, mode: 0o700 });
    await writeFile(tsvPath, extracted.stdout, { flag: "wx", mode: 0o600 });
    textWritten = true;
    const tsvSha256 = sha256(extracted.stdout);
    const existingManifest = await readFile(manifestPath, "utf8").then(text => JSON.parse(text)).catch(error => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    const manifest = mergeCommonVoiceLicenseManifest(existingManifest, attestation);
    // A single private manifest is incrementally extended as each locale is acquired.\n    await writePrivate(manifestPath, JSON.stringify(manifest, null, 2) + "\n", true);
    const receipt = {
      schemaVersion: "1.0.0", provider: "Mozilla Data Collective",
      datasetId: attestation.datasetId, datasetUrl: attestation.datasetUrl,
      languageTag: attestation.languageTag, baseLanguage: attestation.baseLanguage,
      release: attestation.release, license: attestation.license, verifiedAt: attestation.verifiedAt,
      retrievedAt: new Date().toISOString(), datasetTitle: publicDataset.name,
      publicDatasetVerifiedFree: publicDataset.isPaid === false, archiveFilename: metadata.filename,
      archiveSizeBytes: metadata.sizeBytes, archiveSha256,
      extractedMember: member, extractedTextBytes: extracted.stdout.byteLength, extractedTextSha256: tsvSha256,
      extractedTextPath: tsvPath, licenseManifestPath: manifestPath,
      audioRetained: false, speakerIdentifiersRetained: false, demographicFieldsRetained: false,
      apiKeyRetained: false, downloadTokenRetained: false, signedUrlRetained: false
    };
    await writePrivate(receiptPath, JSON.stringify(receipt, null, 2) + "\n");
    await rm(archivePath, { force: true });
    process.stdout.write(JSON.stringify({
      languageTag, datasetId: attestation.datasetId, release: attestation.release,
      license: attestation.license, extractedTextBytes: receipt.extractedTextBytes,
      extractedTextSha256: tsvSha256, extractedTextPath: tsvPath,
      licenseManifestPath: manifestPath, receiptPath, archiveDeleted: true,
      nextCommand: "npm --prefix 2 run prepare:common-voice-30 -- --dataset-version " + datasetVersion +
        " --input-dir " + resolve(root, "mozilla-common-voice", datasetVersion, "source") +
        " --license-manifest " + manifestPath
    }, null, 2) + "\n");
    return receipt;
  } catch (error) {
    await rm(partialPath, { force: true });
    if (textWritten) await rm(tsvPath, { force: true });
    throw error;
  } finally {
    await rm(archivePath, { force: true });
  }
}

async function main(argv = process.argv.slice(2)) {
  const args = Object.fromEntries(argv.filter(arg => arg.startsWith("--")).map(arg => {
    const index = arg.indexOf("=");
    return index < 0 ? [arg.slice(2), true] : [arg.slice(2, index), arg.slice(index + 1)];
  }));
  if (args.help) {
    process.stdout.write("Uso: MDC_API_KEY=... node 2/scripts/download-common-voice-mdc.mjs --tag=nl [--dataset-version=v27.0]\n");
    return 0;
  }
  if (!args.tag) throw new Error("Indica --tag=<tag exacto del catálogo DATA-30>.");
  const receipt = await acquireCommonVoiceLocale({ languageTag: args.tag, datasetVersion: args["dataset-version"] ?? "v27.0" });
  return receipt ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error de adquisición Common Voice.") + "\n");
    process.exitCode = 1;
  });
}
