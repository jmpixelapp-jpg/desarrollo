#!/usr/bin/env node
/**
 * DATA-30 — credential-free metadata discovery for the official UNPC TEI archives.
 * Default execution reads only the official download page. An explicit private
 * acquisition mode can stream exact archive chunks and pin their hashes; no mode
 * extracts document text or admits records to training.
 */
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { lstat, mkdir, open, readFile, rename, unlink } from "node:fs/promises";
import { basename, resolve } from "node:path";

export const UNPC_DOWNLOAD_PAGE = "https://www.un.org/dgacm/en/content/uncorpus/Download";
export const UNPC_LANGUAGES = Object.freeze(["ar", "en", "es", "fr", "ru", "zh"]);
const ALLOWED_HOSTS = new Set(["www.un.org", "un.org"]);
const MAX_PAGE_BYTES = 8 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const MAX_ARCHIVE_CHUNK_BYTES = 1024 * 1024 * 1024;
const DEFAULT_MAX_TOTAL_ARCHIVE_BYTES = 8 * 1024 * 1024 * 1024;

function invariant(value, message) {
  if (!value) throw new Error("DATA-30 UNPC discovery: " + message);
}

function decodeHtmlAttribute(value) {
  return value.replace(/&amp;/giu, "&").replace(/&#x2f;/giu, "/")
    .replace(/&#47;/gu, "/").replace(/&quot;/giu, '"').replace(/&#39;/gu, "'");
}

export function parseUnpcTeiArchiveLinks(html, pageUrl = UNPC_DOWNLOAD_PAGE) {
  invariant(typeof html === "string" && html.length > 0 && Buffer.byteLength(html, "utf8") <= MAX_PAGE_BYTES,
    "la página HTML está vacía o supera el límite.");
  const page = new URL(pageUrl);
  invariant(page.protocol === "https:" && ALLOWED_HOSTS.has(page.hostname),
    "la página de descarga debe ser HTTPS en un host oficial de Naciones Unidas.");
  const found = new Map(UNPC_LANGUAGES.map(language => [language, new Map()]));
  const anchorPattern = /<a\b[^>]*href\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))[^>]*>/giu;
  for (const match of html.matchAll(anchorPattern)) {
    const rawHref = decodeHtmlAttribute(match[1] ?? match[2] ?? match[3] ?? "");
    let url;
    try { url = new URL(rawHref, page); } catch { continue; }
    if (url.protocol !== "https:" || !ALLOWED_HOSTS.has(url.hostname) || url.username || url.password ||
        url.search || url.hash) continue;
    let filename;
    try {
      filename = decodeURIComponent(url.pathname.split("/").at(-1) ?? "");
    } catch {
      // A malformed percent-encoded path is an invalid candidate, not a fatal page error.
      continue;
    }
    const fileMatch = /^UNv1\.0-TEI\.(ar|en|es|fr|ru|zh)\.tar\.gz\.(\d{2})$/u.exec(filename);
    if (!fileMatch) continue;
    const [, language, chunkText] = fileMatch;
    const chunk = Number(chunkText);
    const chunks = found.get(language);
    invariant(!chunks.has(chunk), "la página contiene un chunk duplicado: " + filename);
    chunks.set(chunk, { language, chunk, filename, url: url.href });
  }
  const missingLanguages = [];
  const invalidSequences = [];
  const archives = [];
  for (const language of UNPC_LANGUAGES) {
    const chunks = [...found.get(language).values()].sort((a,b) => a.chunk-b.chunk);
    if (!chunks.length) {
      missingLanguages.push(language);
      continue;
    }
    if (chunks.some((item,index) => item.chunk !== index)) {
      invalidSequences.push(language);
      continue;
    }
    archives.push({ language, chunkCount: chunks.length, chunks });
  }
  return {
    schemaVersion: "data30-unpc-tei-discovery/1.0.0",
    datasetId: "un-parallel-corpus-v1",
    release: "v1.0",
    sourcePage: page.href,
    status: "official-download-links-discovered-metadata-only",
    metadataOnly: true,
    downloadPerformed: false,
    textOrXmlRead: false,
    trainingAdmitted: false,
    expectedLanguages: [...UNPC_LANGUAGES],
    presentLanguages: archives.map(item => item.language),
    missingLanguages,
    invalidChunkSequences: invalidSequences,
    archiveCount: archives.length,
    chunkCount: archives.reduce((sum,item) => sum + item.chunkCount, 0),
    archives,
    limits: {
      maxPageBytes: MAX_PAGE_BYTES,
      maxArchiveChunkBytes: MAX_ARCHIVE_CHUNK_BYTES,
      eachChunkMustBeDownloadedAndSha256PinnedBeforeExtraction: true
    },
    disclaimer: "Acknowledge the United Nations and cite Ziemski, Junczys-Dowmunt and Pouliquen (2016).",
    exclusions: ["UNv1.0.testsets.tar.gz", "all non-TEI files", "all non-official hosts"],
    nextRequiredSteps: [
      "HEAD each exact discovered URL and record status, byte length, ETag and Last-Modified where available",
      "download all chunks of a selected language archive to private staging",
      "verify aggregate archive integrity and record per-chunk SHA-256",
      "extract TEI with path traversal, symlink and expansion-ratio limits",
      "validate document symbol, language, paragraph text, duplicate hashes and publication year",
      "exclude 2015 development/test documents from training",
      "admit only after a tested importer and actual optimizer-consumption receipt exist"
    ]
  };
}


function readHeader(headers, name) {
  const value = headers?.get?.(name);
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function validateArchiveChunkUrl(value, language, chunk) {
  let url;
  try { url = new URL(value); } catch { throw new Error("UNPC archive URL is invalid."); }
  const expectedName = `UNv1.0-TEI.${language}.tar.gz.${String(chunk).padStart(2, "0")}`;
  const actualName = (() => {
    try { return decodeURIComponent(url.pathname.split("/").at(-1) ?? ""); }
    catch { return null; }
  })();
  invariant(url.protocol === "https:" && ALLOWED_HOSTS.has(url.hostname) &&
    !url.username && !url.password && !url.search && !url.hash && actualName === expectedName,
    "un chunk no coincide con el nombre esperado o no procede de HTTPS oficial.");
  return url;
}

/**
 * Probe exact discovered chunks using HEAD only. This records server metadata;
 * it never downloads or reads archive bytes and never creates SHA-256 pins.
 */
export async function probeUnpcArchiveMetadata(report, { fetchImpl = fetch } = {}) {
  invariant(report?.datasetId === "un-parallel-corpus-v1" &&
    Array.isArray(report.archives) && report.archives.length > 0,
    "se requiere un manifiesto UNPC descubierto y no vacío.");
  const results = [];
  for (const archive of report.archives) {
    invariant(UNPC_LANGUAGES.includes(archive.language) && Array.isArray(archive.chunks),
      "el manifiesto contiene un idioma o lista de chunks inválido.");
    for (const chunk of archive.chunks) {
      const initial = validateArchiveChunkUrl(chunk.url, archive.language, chunk.chunk);
      let current = initial;
      let response = null;
      for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
        invariant(current.protocol === "https:" && ALLOWED_HOSTS.has(current.hostname),
          "redirect fuera de los hosts oficiales de Naciones Unidas.");
        response = await fetchImpl(current.href, {
          method: "HEAD",
          redirect: "manual",
          headers: { Accept: "application/octet-stream", "User-Agent": "DATA-30-UNPC-metadata-probe/1.0" }
        });
        if ([301,302,303,307,308].includes(response.status)) {
          invariant(hop < MAX_REDIRECTS, "se excedió el límite de redirecciones al consultar un archivo.");
          const location = readHeader(response.headers, "location");
          invariant(location, "redirección de archivo sin Location.");
          current = new URL(location, current);
          continue;
        }
        break;
      }
      invariant(response, "no se recibió respuesta HEAD para el archivo.");
      const finalUrl = new URL(response.url || current.href);
      const expectedFilename = `UNv1.0-TEI.${archive.language}.tar.gz.${String(chunk.chunk).padStart(2, "0")}`;
      let finalFilename = null;
      try { finalFilename = decodeURIComponent(finalUrl.pathname.split("/").at(-1) ?? ""); }
      catch { /* malformed final path remains invalid */ }
      invariant(finalUrl.protocol === "https:" && ALLOWED_HOSTS.has(finalUrl.hostname) &&
        !finalUrl.username && !finalUrl.password && !finalUrl.search && !finalUrl.hash &&
        finalFilename === expectedFilename,
        "la respuesta HEAD final no conserva el archivo esperado en un host oficial.");
      const rawLength = readHeader(response.headers, "content-length");
      const validLength = rawLength !== null && /^\d+$/u.test(rawLength) &&
        Number.isSafeInteger(Number(rawLength));
      const contentLength = validLength ? Number(rawLength) : null;
      const status = response.status === 405 || response.status === 501
        ? "head-not-supported"
        : response.status === 206 ? "partial-content-untrusted"
          : response.status === 200 ? contentLength === null ? "available-size-unknown"
            : contentLength > MAX_ARCHIVE_CHUNK_BYTES ? "rejected-over-size-limit" : "available"
            : "http-error";
      results.push({
        language: archive.language, chunk: chunk.chunk, filename: chunk.filename,
        url: initial.href, finalUrl: finalUrl.href, httpStatus: response.status,
        status, contentLength,
        etag: readHeader(response.headers, "etag"),
        lastModified: readHeader(response.headers, "last-modified"),
        sha256: null, downloaded: false
      });
    }
  }
  return {
    schemaVersion: "data30-unpc-head-probe/1.0.0",
    datasetId: report.datasetId,
    release: report.release,
    status: results.every(item => item.status === "available") ? "all-chunks-head-available"
      : "head-probe-requires-follow-up",
    metadataOnly: true,
    downloadPerformed: false,
    archiveBytesRead: false,
    sha256Pinned: false,
    trainingAdmitted: false,
    checkedChunkCount: results.length,
    results
  };
}


/**
 * Download exact official archive chunks into private staging.
 * Streams to disk, enforces the real byte cap, and pins SHA-256 over received bytes.
 * It does not extract TEI or admit documents to training.
 */
export async function downloadUnpcArchiveChunks(report, {
  outputDirectory, fetchImpl = fetch, maxTotalBytes = DEFAULT_MAX_TOTAL_ARCHIVE_BYTES
} = {}) {
  invariant(typeof outputDirectory === "string" && outputDirectory.trim().length > 0,
    "se requiere un directorio privado de staging.");
  invariant(report?.datasetId === "un-parallel-corpus-v1" &&
    Array.isArray(report.archives) && report.archives.length > 0,
    "se requiere un manifiesto UNPC descubierto y no vacío.");
  invariant(Number.isSafeInteger(maxTotalBytes) && maxTotalBytes > 0,
    "maxTotalBytes debe ser un entero positivo seguro.");
  const seenChunks = new Set();
  for (const archive of report.archives) {
    invariant(UNPC_LANGUAGES.includes(archive.language) && Array.isArray(archive.chunks) &&
      archive.chunks.length > 0, "el manifiesto contiene un idioma o lista de chunks inválido.");
    invariant(!seenChunks.has(archive.language), "el manifiesto repite un idioma.");
    seenChunks.add(archive.language);
    const ordered = [...archive.chunks].sort((a, b) => a.chunk - b.chunk);
    invariant(ordered.every((chunk, index) => Number.isInteger(chunk.chunk) &&
      chunk.chunk === index && validateArchiveChunkUrl(chunk.url, archive.language, chunk.chunk)),
      "el manifiesto contiene chunks duplicados, discontinuos o con URL no canónica.");
  }
  const root = resolve(outputDirectory);
  await mkdir(root, { recursive: true, mode: 0o700 });
  const stagingInfo = await lstat(root);
  invariant(stagingInfo.isDirectory() && !stagingInfo.isSymbolicLink(),
    "el staging debe ser un directorio real, no un enlace simbólico.");
  invariant((stagingInfo.mode & 0o077) === 0,
    "el staging existente debe impedir acceso de grupo y otros (permisos 0700).");
  const results = [];
  const completedPaths = [];
  const receiptPath = resolve(root, "data30-unpc-download-receipt.json");
  let receiptHandle;
  let receipt;
  let receiptReserved = false;
  let aggregateBytes = 0;
  try {
  receiptHandle = await open(receiptPath, "wx", 0o600);
  receiptReserved = true;
  for (const archive of report.archives) {
    invariant(UNPC_LANGUAGES.includes(archive.language) && Array.isArray(archive.chunks),
      "el manifiesto contiene un idioma o lista de chunks inválido.");
    for (const chunk of archive.chunks) {
      const initial = validateArchiveChunkUrl(chunk.url, archive.language, chunk.chunk);
      let current = initial;
      let response = null;
      for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
        invariant(current.protocol === "https:" && ALLOWED_HOSTS.has(current.hostname),
          "redirect fuera de los hosts oficiales de Naciones Unidas.");
        response = await fetchImpl(current.href, {
          method: "GET", redirect: "manual",
          headers: { Accept: "application/octet-stream", "User-Agent": "DATA-30-UNPC-private-acquisition/1.0" }
        });
        if ([301,302,303,307,308].includes(response.status)) {
          invariant(hop < MAX_REDIRECTS, "se excedió el límite de redirecciones al descargar un archivo.");
          const location = readHeader(response.headers, "location");
          invariant(location, "redirección de descarga sin Location.");
          current = new URL(location, current);
          continue;
        }
        break;
      }
      invariant(response, "no se recibió respuesta para el archivo.");
      invariant(response.status === 200 && response.ok,
        "la descarga requiere HTTP 200 completo; se recibió " + response.status + ".");
      const finalUrl = new URL(response.url || current.href);
      const expectedFilename = "UNv1.0-TEI." + archive.language + ".tar.gz." + String(chunk.chunk).padStart(2, "0");
      let finalFilename = null;
      try { finalFilename = decodeURIComponent(finalUrl.pathname.split("/").at(-1) ?? ""); }
      catch { /* invalid final path */ }
      invariant(finalUrl.protocol === "https:" && ALLOWED_HOSTS.has(finalUrl.hostname) &&
        !finalUrl.username && !finalUrl.password && !finalUrl.search && !finalUrl.hash &&
        finalFilename === expectedFilename,
        "la URL final no conserva la identidad del chunk oficial esperado.");
      const declared = readHeader(response.headers, "content-length");
      if (declared !== null) {
        invariant(/^\d+$/u.test(declared) && Number.isSafeInteger(Number(declared)),
          "Content-Length inválido en la descarga.");
        invariant(Number(declared) <= MAX_ARCHIVE_CHUNK_BYTES,
          "Content-Length supera el límite de 1 GiB.");
      }
      invariant(response.body?.getReader, "la respuesta no ofrece un stream de bytes verificable.");
      if (declared !== null) invariant(aggregateBytes + Number(declared) <= maxTotalBytes,
        "el tamaño declarado acumulado supera el presupuesto total de descarga.");
      const destination = resolve(root, expectedFilename);
      invariant(destination.startsWith(root.endsWith("/") ? root : root + "/") &&
        basename(destination) === expectedFilename, "la ruta de destino sale del staging privado.");
      const temporary = destination + ".part";
      let handle;
      let reader;
      let destinationReserved = false;
      let total = 0;
      const hash = createHash("sha256");
      try {
        const reservation = await open(destination, "wx", 0o600);
        await reservation.close();
        destinationReserved = true;
        handle = await open(temporary, "wx", 0o600);
        reader = response.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          invariant(value instanceof Uint8Array, "el stream entregó un bloque que no es Uint8Array.");
          total += value.byteLength;
          if (total > MAX_ARCHIVE_CHUNK_BYTES) {
            await reader.cancel("UNPC archive exceeds DATA-30 byte limit");
            throw new Error("el stream supera el límite real de 1 GiB.");
          }
          if (aggregateBytes + total > maxTotalBytes) {
            await reader.cancel("UNPC archive batch exceeds DATA-30 aggregate byte budget");
            throw new Error("la descarga acumulada supera el presupuesto total configurado.");
          }
          hash.update(value);
          let offset = 0;
          while (offset < value.byteLength) {
            const written = await handle.write(value, offset, value.byteLength - offset);
            invariant(written.bytesWritten > 0, "la escritura privada no avanzó.");
            offset += written.bytesWritten;
          }
        }
        invariant(total > 0, "el archivo descargado está vacío.");
        if (declared !== null) invariant(total === Number(declared),
          "los bytes recibidos no coinciden con Content-Length.");
        await handle.sync();
        await handle.close();
        handle = null;
        await rename(temporary, destination);
        destinationReserved = false;
      } catch (error) {
        if (reader) {
          try { await reader.cancel("UNPC download rejected"); } catch { /* best effort */ }
        }
        if (handle) await handle.close().catch(() => {});
        await unlink(temporary).catch(() => {});
        if (destinationReserved) await unlink(destination).catch(() => {});
        throw error;
      }
      aggregateBytes += total;
      completedPaths.push(destination);
      results.push({
        language: archive.language, chunk: chunk.chunk, filename: expectedFilename,
        url: initial.href, finalUrl: finalUrl.href, bytes: total,
        sha256: hash.digest("hex"), downloaded: true,
        path: destination, trainingAdmitted: false, extracted: false
      });
    }
  }
    receipt = {
      schemaVersion: "data30-unpc-download-receipt/1.0.0",
      datasetId: report.datasetId, release: report.release,
      status: "chunks-downloaded-and-sha256-pinned",
      downloadPerformed: true, archiveBytesRead: true, sha256Pinned: true,
      extractionPerformed: false, trainingAdmitted: false,
      checkedChunkCount: results.length, aggregateBytes, maxTotalBytes,
      receiptPath, results
    };
    await receiptHandle.writeFile(JSON.stringify(receipt, null, 2) + "\n", "utf8");
    await receiptHandle.sync();
    await receiptHandle.close();
    receiptHandle = null;
  } catch (error) {
    if (receiptHandle) await receiptHandle.close().catch(() => {});
    if (receiptReserved) await unlink(receiptPath).catch(() => {});
    await Promise.all(completedPaths.map(path => unlink(path).catch(() => {})));
    throw error;
  }
  return receipt;
}

export async function verifyUnpcDownloadReceipt({ inputDirectory } = {}) {
  invariant(typeof inputDirectory === "string" && inputDirectory.trim().length > 0,
    "se requiere un directorio privado con recibo y chunks.");
  const root = resolve(inputDirectory);
  const rootInfo = await lstat(root);
  invariant(rootInfo.isDirectory() && !rootInfo.isSymbolicLink(),
    "el directorio de verificación debe ser real y no un enlace simbólico.");
  invariant((rootInfo.mode & 0o077) === 0,
    "el directorio de verificación debe tener permisos privados 0700.");
  const receiptPath = resolve(root, "data30-unpc-download-receipt.json");
  const receiptInfo = await lstat(receiptPath);
  invariant(receiptInfo.isFile() && !receiptInfo.isSymbolicLink() &&
    (receiptInfo.mode & 0o077) === 0 && receiptInfo.size > 0 && receiptInfo.size <= MAX_PAGE_BYTES,
    "el recibo debe ser un archivo regular privado de hasta 8 MiB.");
  const receipt = JSON.parse(await readFile(receiptPath, "utf8"));
  invariant(receipt?.schemaVersion === "data30-unpc-download-receipt/1.0.0" &&
    receipt.datasetId === "un-parallel-corpus-v1" &&
    receipt.status === "chunks-downloaded-and-sha256-pinned" &&
    receipt.downloadPerformed === true && receipt.archiveBytesRead === true &&
    receipt.sha256Pinned === true && receipt.extractionPerformed === false &&
    receipt.trainingAdmitted === false,
    "el recibo no corresponde a una adquisición íntegra todavía no admitida.");
  invariant(Array.isArray(receipt.results) && receipt.results.length > 0 &&
    receipt.checkedChunkCount === receipt.results.length &&
    Number.isSafeInteger(receipt.maxTotalBytes) && receipt.maxTotalBytes > 0,
    "el recibo no contiene un inventario de chunks válido.");
  let aggregateBytes = 0;
  const seen = new Set();
  const verified = [];
  for (const item of receipt.results) {
    invariant(UNPC_LANGUAGES.includes(item.language) && Number.isInteger(item.chunk) &&
      item.chunk >= 0, "el recibo contiene una identidad de chunk inválida.");
    const expectedFilename = "UNv1.0-TEI." + item.language + ".tar.gz." +
      String(item.chunk).padStart(2, "0");
    const identity = item.language + ":" + item.chunk;
    invariant(!seen.has(identity) && item.filename === expectedFilename &&
      /^[a-f0-9]{64}$/u.test(item.sha256) && Number.isSafeInteger(item.bytes) &&
      item.bytes > 0 && item.bytes <= MAX_ARCHIVE_CHUNK_BYTES &&
      item.downloaded === true && item.trainingAdmitted === false && item.extracted === false,
      "el recibo contiene un chunk duplicado o metadatos no válidos.");
    seen.add(identity);
    const expectedPath = resolve(root, expectedFilename);
    invariant(item.path === expectedPath &&
      expectedPath.startsWith(root.endsWith("/") ? root : root + "/"),
      "el recibo intenta verificar una ruta fuera del staging.");
    const fileInfo = await lstat(expectedPath);
    invariant(fileInfo.isFile() && !fileInfo.isSymbolicLink() &&
      fileInfo.size === item.bytes && (fileInfo.mode & 0o077) === 0,
      "el chunk no es un archivo privado regular o su tamaño cambió: " + expectedFilename);
    const handle = await open(expectedPath, "r");
    const hash = createHash("sha256");
    const buffer = Buffer.alloc(1024 * 1024);
    let bytesRead = 0;
    try {
      while (true) {
        const read = await handle.read(buffer, 0, buffer.length, null);
        if (read.bytesRead === 0) break;
        bytesRead += read.bytesRead;
        hash.update(buffer.subarray(0, read.bytesRead));
      }
    } finally { await handle.close(); }
    invariant(bytesRead === item.bytes && hash.digest("hex") === item.sha256,
      "el SHA-256 o el tamaño real no coincide con el recibo: " + expectedFilename);
    aggregateBytes += bytesRead;
    invariant(aggregateBytes <= receipt.maxTotalBytes,
      "el tamaño agregado verificado excede el presupuesto registrado.");
    verified.push({ language: item.language, chunk: item.chunk, filename: expectedFilename,
      bytes: bytesRead, sha256: item.sha256, verified: true, trainingAdmitted: false });
  }
  invariant(aggregateBytes === receipt.aggregateBytes,
    "el total de bytes verificado no coincide con el recibo.");
  return {
    schemaVersion: "data30-unpc-verification/1.0.0",
    datasetId: receipt.datasetId, release: receipt.release,
    status: "download-receipt-and-chunks-verified",
    receiptPath, checkedChunkCount: verified.length, aggregateBytes,
    extractionPerformed: false, trainingAdmitted: false, results: verified
  };
}

async function readBoundedHtml(response) {
  const declaredLength = response.headers?.get?.("content-length");
  if (declaredLength && /^\d+$/u.test(declaredLength) && Number(declaredLength) > MAX_PAGE_BYTES) {
    throw new Error("DATA-30 UNPC discovery: Content-Length supera el límite de 8 MiB.");
  }
  if (response.body?.getReader) {
    const reader = response.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_PAGE_BYTES) {
          await reader.cancel("HTML exceeds DATA-30 page limit");
          throw new Error("DATA-30 UNPC discovery: HTML excede el límite de 8 MiB.");
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  }
  // Test doubles and non-streaming fetch adapters may expose text() only.
  const html = await response.text();
  invariant(Buffer.byteLength(html, "utf8") <= MAX_PAGE_BYTES,
    "HTML excede el límite de 8 MiB.");
  return html;
}

async function fetchOfficialPage(fetchImpl = fetch) {
  let current = new URL(UNPC_DOWNLOAD_PAGE);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    invariant(current.protocol === "https:" && ALLOWED_HOSTS.has(current.hostname),
      "redirect fuera de los hosts oficiales de Naciones Unidas.");
    const response = await fetchImpl(current.href, {
      redirect: "manual",
      headers: { Accept: "text/html", "User-Agent": "DATA-30-UNPC-metadata-discovery/1.0" }
    });
    if ([301,302,303,307,308].includes(response.status)) {
      invariant(hop < MAX_REDIRECTS, "se excedió el límite de redirecciones.");
      const location = response.headers.get("location");
      invariant(location, "redirección sin Location.");
      current = new URL(location, current);
      continue;
    }
    invariant(response.ok, "la página oficial respondió HTTP " + response.status + ".");
    const finalUrl = new URL(response.url || current.href);
    invariant(finalUrl.protocol === "https:" && ALLOWED_HOSTS.has(finalUrl.hostname),
      "la respuesta final no procede de un host oficial.");
    const html = await readBoundedHtml(response);
    return { html, finalUrl: finalUrl.href };
  }
  throw new Error("DATA-30 UNPC discovery: no se pudo resolver la página oficial.");
}

export async function discoverUnpcTeiArchives({ fetchImpl = fetch } = {}) {
  const { html, finalUrl } = await fetchOfficialPage(fetchImpl);
  return parseUnpcTeiArchiveLinks(html, finalUrl);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const cliArgs = process.argv.slice(2);
    const allowedFlags = new Set(["--probe", "--download", "--verify"]);
    for (const argument of cliArgs) {
      invariant(allowedFlags.has(argument) || argument.startsWith("--output-dir=") ||
        argument.startsWith("--input-dir=") || argument.startsWith("--max-total-bytes="),
      "argumento CLI desconocido: " + argument);
    }
    const occurrences = flag => cliArgs.filter(argument => argument === flag).length;
    const values = prefix => cliArgs.filter(argument => argument.startsWith(prefix));
    invariant(["--probe", "--download", "--verify"].every(flag => occurrences(flag) <= 1) &&
      values("--output-dir=").length <= 1 && values("--input-dir=").length <= 1 &&
      values("--max-total-bytes=").length <= 1, "se detectaron flags CLI duplicados.");
    const probeMode = occurrences("--probe") === 1;
    const downloadMode = occurrences("--download") === 1;
    const verifyMode = occurrences("--verify") === 1;
    invariant([probeMode, downloadMode, verifyMode].filter(Boolean).length <= 1,
      "--probe, --download y --verify son modos excluyentes.");
    const outputArgument = values("--output-dir=")[0];
    const inputArgument = values("--input-dir=")[0];
    const budgetArgument = values("--max-total-bytes=")[0];
    invariant(!outputArgument || downloadMode, "--output-dir solo se admite junto con --download.");
    invariant(!inputArgument || verifyMode, "--input-dir solo se admite junto con --verify.");
    invariant(!budgetArgument || downloadMode, "--max-total-bytes solo se admite junto con --download.");
    if (downloadMode) invariant(outputArgument && outputArgument.slice(13).trim().length > 0,
      "--download requiere --output-dir no vacío.");
    if (verifyMode) invariant(inputArgument && inputArgument.slice(12).trim().length > 0,
      "--verify requiere --input-dir no vacío.");
    let maxTotalBytes = DEFAULT_MAX_TOTAL_ARCHIVE_BYTES;
    if (budgetArgument) {
      const rawBudget = budgetArgument.slice("--max-total-bytes=".length);
      invariant(/^\d+$/u.test(rawBudget) && Number.isSafeInteger(Number(rawBudget)) && Number(rawBudget) > 0,
        "--max-total-bytes debe ser un entero positivo seguro expresado en bytes.");
      maxTotalBytes = Number(rawBudget);
    }
    const output = verifyMode
      ? await verifyUnpcDownloadReceipt({ inputDirectory: inputArgument.slice(12) })
      : await (async () => {
        const report = await discoverUnpcTeiArchives();
        return probeMode
          ? await probeUnpcArchiveMetadata(report)
          : downloadMode
            ? await downloadUnpcArchiveChunks(report, {
              outputDirectory: outputArgument.slice(13), maxTotalBytes
            })
            : report;
      })();
    process.stdout.write(JSON.stringify(output, null, 2) + "\n");
    if (output.status === "head-probe-requires-follow-up") process.exitCode = 2;
  } catch (error) {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  }
}
