#!/usr/bin/env node
/**
 * DATA-30: SHA-pinned private acquisition and article audit for MOT v1.11.
 * Raw source text remains private. Training admission is conditional on the
 * exact release, asset hashes, article type, exact source language and HTTPS
 * provenance checks passing in the current run. Public output is aggregate-only.
 */
import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { lstat, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

const HERE = new URL(".", import.meta.url);
const ROOT = resolve(fileURLToPath(new URL("../..", HERE)));
const REGISTRY_PATH = join(ROOT, "2/data/external-training-sources/registry.json");
const API_RELEASE_URL = "https://api.github.com/repos/bltlab/mot/releases/tags/v1.11";
const EXPECTED_RELEASE_DATE = "2025-05-08T22:28:36Z";
const SOURCE_ID = "multilingual-open-text-mot";
const MAX_TOTAL_UNCOMPRESSED_BYTES = 10_000_000_000;
const MAX_JSON_BYTES = 32 * 1024 * 1024;
const MAX_ARCHIVE_BYTES = 1_000_000_000;
const ALLOWED_DOWNLOAD_HOSTS = new Set([
  "github.com",
  "release-assets.githubusercontent.com",
  "objects.githubusercontent.com"
]);

export const MOT_V111_ASSETS = Object.freeze([
  { asset: "ben_voabangla.tgz", siteLanguageCode: "ben", baseLanguage: "bn", languageTag: "bn", sizeBytes: 106095407, sha256: "e2d65f9552b3d77a415ad05f8051c4bd10033102629885216fab772edb40d956" },
  { asset: "cmn_voachinese.tgz", siteLanguageCode: "cmn", baseLanguage: "zh", languageTag: "zh", sizeBytes: 757528067, sha256: "c60b30efa873c022ea16956670b1a6f6f059ad1f9267a673cc785d6406c95f6d" },
  { asset: "ell_gr_voanews.tgz", siteLanguageCode: "ell", baseLanguage: "el", languageTag: "el", sizeBytes: 43205160, sha256: "df4347b532756c4671de4a866eeaa704793ef58e508c1d6cf49af0f816c3e50b" },
  { asset: "fas_ir_voanews.tgz", siteLanguageCode: "fas", baseLanguage: "fa", languageTag: "fa", sizeBytes: 384135156, sha256: "49550cbb367b3ad0c44742aefdd0638ce133dc58b3d15e6ad5930efbc2ee4779" },
  { asset: "kor_voakorea.tgz", siteLanguageCode: "kor", baseLanguage: "ko", languageTag: "ko", sizeBytes: 343095260, sha256: "4b1ba8d20a46e491dbc21daee8951b6868391994c16d4cee2a5f4d6fe0d569a0" },
  { asset: "por_voaportugues.tgz", siteLanguageCode: "por", baseLanguage: "pt", languageTag: "pt", sizeBytes: 90729276, sha256: "d50ec95631366b6e57f25e2ec438f19685b0cebab29d62f2fe0e2d6cd568d2ec" },
  { asset: "tha_voathai.tgz", siteLanguageCode: "tha", baseLanguage: "th", languageTag: "th", sizeBytes: 60610755, sha256: "69c26f7e4e3d2ed33e193a4e41f021bd3ecfba21a89d1080fcb4960c66a1f4ef" },
  { asset: "urd_urduvoa.tgz", siteLanguageCode: "urd", baseLanguage: "ur", languageTag: "ur", sizeBytes: 267439194, sha256: "58c268195acf04f656095b2a9df2b1c846fafa719512b00477216744754f5752" },
  { asset: "vie_voatiengviet.tgz", siteLanguageCode: "vie", baseLanguage: "vi", languageTag: "vi", sizeBytes: 356287673, sha256: "eb8f634d387b9659a0a7771881d11f5b29f8c13703729a225cae8dfc1cb75054" },
]);

export function sha256MotValue(value) {
  if (typeof value !== "string") throw new TypeError("MOT SHA-256 requiere una cadena UTF-8.");
  return createHash("sha256").update(value, "utf8").digest("hex");
}

/**
 * Build a trusted asset-name -> SHA-256 index from the current audited run.
 * Refuse missing, duplicated, substituted or size-mismatched archive receipts.
 */
export function buildMotAssetSha256Index(report) {
  invariant(report && Array.isArray(report.verifiedArchiveAssets) &&
    report.verifiedArchiveAssets.length === MOT_V111_ASSETS.length &&
    Array.isArray(report.assets) && report.assets.length >= 1 &&
    report.assets.length <= MOT_V111_ASSETS.length,
    "el recibo MOT debe probar los nueve hashes globales y contener al menos un asset apto para entrenamiento.");
  const verifiedByAsset = new Map();
  for (const item of report.verifiedArchiveAssets) {
    invariant(item && typeof item.asset === "string" && !verifiedByAsset.has(item.asset),
      "el recibo de hashes MOT contiene un asset ausente o duplicado.");
    verifiedByAsset.set(item.asset, item);
  }
  const verifiedHashes = {};
  for (const expected of MOT_V111_ASSETS) {
    const item = verifiedByAsset.get(expected.asset);
    invariant(item &&
      item.archiveSha256 === expected.sha256 &&
      item.compressedBytes === expected.sizeBytes &&
      item.siteLanguageCode === expected.siteLanguageCode &&
      item.baseLanguage === expected.baseLanguage &&
      item.languageTag === expected.languageTag &&
      item.license === "CC-BY-4.0",
      "no coinciden los nueve pins globales de integridad/licencia MOT para " + expected.asset + ".");
    verifiedHashes[expected.asset] = item.archiveSha256;
  }
  const trainingAssets = new Map();
  for (const item of report.assets) {
    const expected = MOT_V111_ASSETS.find(candidate => candidate.asset === item?.asset);
    invariant(item && typeof item.asset === "string" && !trainingAssets.has(item.asset) &&
      expected && verifiedHashes[item.asset] &&
      item.archiveSha256 === verifiedHashes[item.asset] &&
      item.compressedBytes === expected.sizeBytes &&
      item.siteLanguageCode === expected.siteLanguageCode &&
      item.baseLanguage === expected.baseLanguage &&
      item.languageTag === expected.languageTag &&
      item.license === "CC-BY-4.0",
      "el asset MOT seleccionado no coincide con su hash, tamaño, idioma y licencia del preflight global.");
    trainingAssets.set(item.asset, item);
  }
  return Object.fromEntries([...trainingAssets].map(([asset, item]) => [asset, item.archiveSha256]));
}

function invariant(value, message) {
  if (!value) throw new Error("MOT v1.11 audit: " + message);
}

export function validateMotReleaseMetadata(release, source) {
  invariant(release && release.tag_name === "v1.11" &&
    release.published_at === EXPECTED_RELEASE_DATE,
    "el tag o fecha de publicación no coincide con la release fijada v1.11.");
  invariant(source?.datasetId === SOURCE_ID &&
    source.pinnedRelease === "v1.11" &&
    source.status === "approved-public-source-sha256-pinned-article-validation-pending" &&
    source.license === "CC-BY-4.0" &&
    source.trainingEligibility === "conditional-train-only-after-runtime-gates",
    "la fuente no está registrada con la política audit-only y CC BY 4.0.");
  invariant(Array.isArray(source.expectedAssets) &&
    source.expectedAssets.length === MOT_V111_ASSETS.length,
    "el manifiesto de assets no coincide con el inventario fijado.");
  const listed = new Map((release.assets ?? []).map(asset => [asset.name, asset]));
  for (const expected of MOT_V111_ASSETS) {
    const registered = source.expectedAssets.find(item => item.asset === expected.asset);
    const actual = listed.get(expected.asset);
    invariant(registered &&
      registered.siteLanguageCode === expected.siteLanguageCode &&
      registered.baseLanguage === expected.baseLanguage &&
      registered.languageTag === expected.languageTag &&
      registered.sizeBytes === expected.sizeBytes &&
      registered.sha256 === expected.sha256 &&
      /^[a-f0-9]{64}$/u.test(registered.sha256),
      "el registro local no coincide con el mapeo de idioma/tamaño de " + expected.asset + ".");
    invariant(actual &&
      actual.size === expected.sizeBytes &&
      actual.browser_download_url ===
        "https://github.com/bltlab/mot/releases/download/v1.11/" + expected.asset,
      "los metadatos públicos de release no coinciden para " + expected.asset + ".");
  }
  return true;
}

export function validateSafeMotTarMember(name) {
  if (typeof name !== "string" || name.length === 0 || name.includes("\0") ||
      name.includes("\\") || name.startsWith("/") || /^[a-z]:/iu.test(name)) return false;
  const normalized = name.replace(/^\.\//u, "");
  const segments = normalized.split("/").filter(Boolean);
  return segments.length > 0 && segments.every(segment =>
    segment !== "." && segment !== ".." && !segment.includes(":"));
}

/**
 * Content-Length is advisory: some valid HTTPS responses use chunked transfer.
 * When present, reconcile it with the pinned release size; actual streamed byte
 * count and SHA-256 are still mandatory after the download.
 */
export function validateMotDeclaredContentLength(headerValue, expectedBytes) {
  invariant(Number.isSafeInteger(expectedBytes) && expectedBytes > 0,
    "el tamaño de release esperado no es válido.");
  if (headerValue === null || headerValue === undefined || headerValue === "") return null;
  invariant(typeof headerValue === "string" && /^\d+$/u.test(headerValue) &&
    Number(headerValue) === expectedBytes,
    "Content-Length no coincide con el tamaño de release.");
  return Number(headerValue);
}

export function validateMotArticleMetadata(data, expectedSiteLanguageCode) {
  if (!data || typeof data !== "object" || Array.isArray(data) ||
      data.content_type !== "article") {
    return { valid: false, reason: "not-an-article" };
  }
  if (data.site_language !== expectedSiteLanguageCode) {
    return { valid: false, reason: "site-language-mismatch" };
  }
  if (typeof data.url !== "string" || !data.url.trim()) {
    return { valid: false, reason: "missing-source-url" };
  }
  try {
    const sourceUrl = new URL(data.url);
    if (sourceUrl.protocol !== "https:" || sourceUrl.username || sourceUrl.password) {
      return { valid: false, reason: "invalid-source-url" };
    }
    return {
      valid: true,
      sourceUrl: sourceUrl.href,
      publishedDatePresent: typeof data.time_published === "string" && Boolean(data.time_published.trim())
    };
  } catch {
    return { valid: false, reason: "invalid-source-url" };
  }
}

export function parseMotTarVerboseListingLine(line) {
  invariant(typeof line === "string", "el listado verbose contiene una línea inválida.");
  const match = line.match(/^(\S+)\s+\S+\s+(\d+)\s+\S+\s+\S+\s+(.+)$/u);
  invariant(match, "no se pudo verificar el tipo, tamaño y ruta del miembro tar.");
  const mode = match[1];
  const size = Number(match[2]);
  const name = match[3];
  invariant(mode.startsWith("-") || mode.startsWith("d"),
    "el archivo comprimido contiene un tipo de miembro no permitido (symlink, hardlink, device u otro).");
  const type = mode.startsWith("-") ? "file" : "directory";
  const rootDirectoryEntry = type === "directory" && (name === "." || name === "./");
  invariant(rootDirectoryEntry || validateSafeMotTarMember(name),
    "el archivo comprimido contiene una ruta absoluta o traversal.");
  invariant(Number.isSafeInteger(size) && size >= 0,
    "el tamaño del miembro tar no es un entero válido.");
  return { name, size, type };
}

export function validateMotTarListing(names, verboseLines) {
  invariant(Array.isArray(names) && names.length > 0 &&
    Array.isArray(verboseLines) && verboseLines.length === names.length,
    "la lista tar vacía o sus listados simple/verbose no concilian.");
  let uncompressedBytes = 0;
  let regularFiles = 0;
  let directories = 0;
  for (let index = 0; index < names.length; index += 1) {
    const entry = parseMotTarVerboseListingLine(verboseLines[index]);
    invariant(names[index] === entry.name,
      "los listados simple y verbose no coinciden en la ruta de un miembro.");
    if (entry.type === "file") {
      regularFiles += 1;
      uncompressedBytes += entry.size;
    } else {
      directories += 1;
    }
    invariant(Number.isSafeInteger(uncompressedBytes) &&
      uncompressedBytes <= MAX_TOTAL_UNCOMPRESSED_BYTES,
      "el contenido descomprimido supera el límite de seguridad.");
  }
  return { archiveEntries: names.length, regularFiles, directories, uncompressedBytes };
}

function normalizeMotParagraphs(value) {
  if (!Array.isArray(value)) return null;
  const flat = value.flat(Infinity);
  if (flat.length === 0 || flat.some(item => typeof item !== "string")) return null;
  const paragraphs = flat.map(item => item.normalize("NFC")
    .replace(/\u0000/gu, "")
    .replace(/[ \t]+/gu, " ")
    .trim())
    .filter(Boolean);
  return paragraphs.length ? paragraphs : null;
}

export function summarizeMotParagraphs(value) {
  const paragraphs = normalizeMotParagraphs(value);
  if (!paragraphs) return null;
  const text = paragraphs.join("\n\n");
  const unicodeCodePoints = Array.from(text).length;
  if (unicodeCodePoints < 100) return null;
  return { paragraphs: paragraphs.length, unicodeCodePoints };
}

export function extractMotTrainingText(value, maxCodePoints = 8000) {
  invariant(Number.isSafeInteger(maxCodePoints) && maxCodePoints >= 100 && maxCodePoints <= 50000,
    "el límite de texto por artículo está fuera de rango.");
  const paragraphs = normalizeMotParagraphs(value);
  if (!paragraphs) return null;
  const joined = paragraphs.join("\n\n");
  const text = Array.from(joined).slice(0, maxCodePoints).join("").trim();
  return Array.from(text).length >= 100 ? text : null;
}

export async function validateMotTarArchiveListing(archivePath) {
  const child = spawn("tar", ["-tvzf", archivePath], {
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true
  });
  const closed = once(child, "close");
  let stderr = "";
  let buffered = "";
  let validationError = null;
  let timedOut = false;
  const summary = { archiveEntries: 0, regularFiles: 0, directories: 0, uncompressedBytes: 0 };
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", chunk => {
    stderr += chunk;
    if (stderr.length > 8192) stderr = stderr.slice(-8192);
  });

  const consumeLine = line => {
    if (!line) return;
    const entry = parseMotTarVerboseListingLine(line);
    summary.archiveEntries += 1;
    if (entry.type === "file") {
      summary.regularFiles += 1;
      summary.uncompressedBytes += entry.size;
    } else {
      summary.directories += 1;
    }
    invariant(Number.isSafeInteger(summary.uncompressedBytes) &&
      summary.uncompressedBytes <= MAX_TOTAL_UNCOMPRESSED_BYTES,
      "el contenido descomprimido supera el límite de seguridad.");
  };

  const timeout = setTimeout(() => {
    timedOut = true;
    child.kill("SIGTERM");
  }, 10 * 60 * 1000);
  timeout.unref?.();
  try {
    child.stdout.setEncoding("utf8");
    for await (const chunk of child.stdout) {
      if (validationError) continue;
      buffered += chunk;
      if (buffered.length > 64 * 1024 && !buffered.includes("\n")) {
        validationError = new Error("una ruta de miembro tar excede el límite de longitud.");
        child.kill("SIGTERM");
        continue;
      }
      const lines = buffered.split(/\r?\n/u);
      buffered = lines.pop() ?? "";
      for (const line of lines) {
        try {
          consumeLine(line);
        } catch (error) {
          validationError = error;
          child.kill("SIGTERM");
          break;
        }
      }
    }
    if (!validationError && buffered) {
      try {
        consumeLine(buffered);
      } catch (error) {
        validationError = error;
        child.kill("SIGTERM");
      }
    }
  } catch (error) {
    validationError ??= error;
    child.kill("SIGTERM");
  } finally {
    clearTimeout(timeout);
  }

  let exit;
  try {
    exit = await closed;
  } catch (error) {
    validationError ??= error;
  }
  if (validationError) throw validationError;
  invariant(!timedOut, "el listado tar superó el límite de diez minutos.");
  invariant(exit && exit[0] === 0,
    "tar falló al listar el archivo: " + stderr.slice(0, 1000));
  invariant(summary.archiveEntries > 0,
    "el archivo tar no contiene miembros.");
  return summary;
}

function runTar(args, label) {
  const result = spawnSync("tar", args, {
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
    timeout: 10 * 60 * 1000
  });
  invariant(!result.error && result.status === 0,
    label + ": tar falló: " + String(result.stderr ?? result.error?.message ?? result.status).slice(0, 1500));
  return result.stdout;
}

async function requestJson(url) {
  const response = await fetch(url, {
    headers: { Accept: "application/vnd.github+json", "User-Agent": "DATA-30-MOT-v1.11-Audit/1.0" },
    signal: AbortSignal.timeout(60_000)
  });
  invariant(response.ok, "API pública de GitHub respondió HTTP " + response.status + ".");
  return response.json();
}

async function downloadAsset(asset, targetPath, expectedSha256) {
  const response = await fetch(asset.browser_download_url, {
    redirect: "follow",
    headers: { "User-Agent": "DATA-30-MOT-v1.11-Audit/1.0", Accept: "application/gzip" },
    signal: AbortSignal.timeout(20 * 60_000)
  });
  invariant(response.ok && response.body,
    "descarga de " + asset.name + " falló con HTTP " + response.status + ".");
  const finalUrl = new URL(response.url || asset.browser_download_url);
  invariant(finalUrl.protocol === "https:" && ALLOWED_DOWNLOAD_HOSTS.has(finalUrl.hostname) &&
    !finalUrl.username && !finalUrl.password,
    "la descarga de " + asset.name + " redirigió a un host no admitido.");
  validateMotDeclaredContentLength(response.headers.get("content-length"), asset.size);
  const hash = createHash("sha256");
  let bytes = 0;
  const meter = new Transform({
    transform(chunk, encoding, callback) {
      bytes += chunk.length;
      if (bytes > asset.size || bytes > MAX_ARCHIVE_BYTES) {
        callback(new Error("el asset superó el tamaño fijado"));
        return;
      }
      hash.update(chunk);
      callback(null, chunk);
    }
  });
  await pipeline(Readable.fromWeb(response.body), meter,
    (await import("node:fs")).createWriteStream(targetPath, { flags: "wx", mode: 0o600 }));
  invariant(bytes === asset.size, "el número de bytes descargados no coincide para " + asset.name + ".");
  const actualSha256 = hash.digest("hex");
  invariant(actualSha256 === expectedSha256,
    "SHA-256 del asset no coincide con el pin inmutable para " + asset.name + ".");
  return { bytes, sha256: actualSha256, finalHost: finalUrl.hostname };
}

async function walkArticleDirectories(root) {
  const found = [];
  async function visit(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
      const path = join(directory, entry.name);
      const info = await lstat(path);
      invariant(!info.isSymbolicLink(), "se detectó un symlink en el staging descomprimido.");
      if (info.isDirectory()) {
        if (entry.name.toLowerCase() === "article") found.push(path);
        await visit(path);
      } else {
        invariant(info.isFile(), "se detectó un miembro que no es un archivo regular.");
      }
    }
  }
  await visit(root);
  return found;
}

async function auditArticleDirectory(articleDirectory, expectedSiteLanguageCode, onValidArticle) {
  const counts = {
    articleFiles: 0,
    validArticleDocuments: 0,
    invalidArticleDocuments: 0,
    invalidJsonDocuments: 0,
    nonArticleJsonDocuments: 0,
    metadataReasonCounts: {},
    shortOrEmptyArticles: 0,
    siteLanguageMismatches: 0,
    missingSourceUrls: 0,
    invalidSourceUrls: 0,
    validHttpsSourceUrls: 0,
    publishedDatesPresent: 0,
    paragraphs: 0,
    unicodeCodePoints: 0
  };
  async function visit(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    entries.sort((left, right) => left.name.localeCompare(right.name));
    for (const entry of entries) {
      const path = join(directory, entry.name);
      const info = await lstat(path);
      invariant(!info.isSymbolicLink(), "se detectó symlink durante el recorrido de artículos.");
      if (info.isDirectory()) {
        await visit(path);
      } else if (info.isFile() && entry.name.toLowerCase().endsWith(".json")) {
        counts.articleFiles += 1;
        invariant(info.size > 0 && info.size <= MAX_JSON_BYTES,
          "JSON de artículo vacío o superior a 32 MiB.");
        let data;
        try {
          data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(await readFile(path)));
        } catch {
          counts.invalidArticleDocuments += 1;
          counts.invalidJsonDocuments += 1;
          continue;
        }
        const metadata = validateMotArticleMetadata(data, expectedSiteLanguageCode);
        if (!metadata.valid) {
          counts.metadataReasonCounts[metadata.reason] =
            (counts.metadataReasonCounts[metadata.reason] ?? 0) + 1;
          if (metadata.reason === "not-an-article") counts.nonArticleJsonDocuments += 1;
          if (metadata.reason === "site-language-mismatch") counts.siteLanguageMismatches += 1;
          if (metadata.reason === "missing-source-url") counts.missingSourceUrls += 1;
          if (metadata.reason === "invalid-source-url") counts.invalidSourceUrls += 1;
          counts.invalidArticleDocuments += 1;
          continue;
        }
        counts.validHttpsSourceUrls += 1;
        if (metadata.publishedDatePresent) counts.publishedDatesPresent += 1;
        const summary = summarizeMotParagraphs(data.paragraphs);
        if (!summary) {
          counts.shortOrEmptyArticles += 1;
          continue;
        }
        counts.validArticleDocuments += 1;
        counts.paragraphs += summary.paragraphs;
        counts.unicodeCodePoints += summary.unicodeCodePoints;
        onValidArticle?.(data);
      }
    }
  }
  await visit(articleDirectory);
  invariant(counts.articleFiles > 0 && counts.validArticleDocuments > 0,
    "el directorio article no contiene artículos JSON válidos.");
  invariant(counts.invalidArticleDocuments === 0 &&
    counts.siteLanguageMismatches === 0 && counts.missingSourceUrls === 0 &&
    counts.invalidSourceUrls === 0,
    "se detectaron metadatos MOT no admitidos: " + JSON.stringify({
      invalidJsonDocuments: counts.invalidJsonDocuments,
      nonArticleJsonDocuments: counts.nonArticleJsonDocuments,
      metadataReasonCounts: counts.metadataReasonCounts,
      siteLanguageMismatches: counts.siteLanguageMismatches,
      missingSourceUrls: counts.missingSourceUrls,
      invalidSourceUrls: counts.invalidSourceUrls
    }));
  return counts;
}

function addDeterministicMotCandidate(selectedByLanguage, spec, data, source, maxDocumentsPerLanguage) {
  const language = spec.baseLanguage;
  const selectionKey = sha256MotValue(data.url);
  const state = selectedByLanguage.get(language) ?? { documents: [], keys: new Set() };
  const selected = state.documents;
  if (state.keys.has(selectionKey)) return;
  if (selected.length >= maxDocumentsPerLanguage &&
      selectionKey >= selected[selected.length - 1].selectionKey) return;
  const text = extractMotTrainingText(data.paragraphs);
  if (!text) return;
  const textSha256 = sha256MotValue(text);
  const authors = Array.isArray(data.authors)
    ? data.authors.filter(item => typeof item === "string" && item.trim()).slice(0, 10).map(item => item.slice(0, 200))
    : [];
  const document = {
    schemaVersion: "1.0.0",
    datasetId: SOURCE_ID,
    datasetVersion: "v1.11",
    license: "CC-BY-4.0",
    attribution: source.attribution,
    sourceUrl: data.url,
    sourceArchiveSha256: spec.sha256,
    sourceAsset: spec.asset,
    sourceRecordId: sha256MotValue(SOURCE_ID + "|" + data.url),
    title: typeof data.title === "string" ? data.title.slice(0, 500) : "",
    authors,
    timePublished: typeof data.time_published === "string" ? data.time_published : null,
    language: language,
    variant: spec.languageTag,
    split: "train",
    sourceId: SOURCE_ID,
    documentId: sha256MotValue(SOURCE_ID + "|" + data.url),
    sampleLimit: 24,
    text,
    textSha256
  };
  selected.push({ selectionKey, document });
  state.keys.add(selectionKey);
  selected.sort((left, right) => left.selectionKey.localeCompare(right.selectionKey));
  if (selected.length > maxDocumentsPerLanguage) {
    const removed = selected.pop();
    state.keys.delete(removed.selectionKey);
  }
  selectedByLanguage.set(language, state);
}

export function selectMotTrainingReadyAssets(assets, preparedByLanguage, minimumDocuments = 32) {
  invariant(Array.isArray(assets) && assets.length > 0 &&
    preparedByLanguage && typeof preparedByLanguage === "object" &&
    Number.isSafeInteger(minimumDocuments) && minimumDocuments >= 1,
    "la selección de idiomas MOT requiere assets y recuentos válidos.");
  const readyAssets = [];
  const insufficientAssets = [];
  for (const item of assets) {
    invariant(item && typeof item.asset === "string" &&
      typeof item.baseLanguage === "string" && typeof item.languageTag === "string",
      "el inventario de assets MOT contiene una identidad de idioma inválida.");
    const preparedDocuments = preparedByLanguage[item.baseLanguage] ?? 0;
    invariant(Number.isSafeInteger(preparedDocuments) && preparedDocuments >= 0,
      "el recuento preparado MOT no es válido para " + item.baseLanguage + ".");
    if (preparedDocuments >= minimumDocuments) {
      readyAssets.push(item);
    } else {
      insufficientAssets.push({
        asset: item.asset,
        baseLanguage: item.baseLanguage,
        languageTag: item.languageTag,
        stage: "training-sample",
        failureClass: "insufficient-training-documents",
        preparedDocuments,
        requiredDocuments: minimumDocuments
      });
    }
  }
  return { readyAssets, insufficientAssets };
}

function wrapMotAssetStageError(stage, error) {
  const wrapped = new Error("MOT asset failed during " + stage + ".");
  wrapped.name = "MotAssetStageError";
  wrapped.code = stage;
  wrapped.cause = error;
  return wrapped;
}

export function classifyMotAssetFailure(error) {
  switch (error?.code) {
    case "download": return "source-download-failed";
    case "private-staging": return "private-staging-failed";
    case "archive-listing": return "archive-structure-validation-failed";
    case "extraction": return "archive-extraction-failed";
    case "article-discovery": return "article-layout-not-found";
    case "article-validation": return "article-content-validation-failed";
    default: return "unclassified-asset-failure";
  }
}

async function auditAsset(spec, privateRoot, onValidArticle, receipt) {
  const archivePath = join(privateRoot, spec.asset);
  const extractionPath = join(privateRoot, spec.asset.replace(/\.tgz$/u, ""));
  let stage = "private-staging";
  try {
    await mkdir(extractionPath, { recursive: true, mode: 0o700 });
    invariant(receipt && receipt.sha256 === spec.sha256 && receipt.bytes === spec.sizeBytes,
      "el asset no tiene un recibo de descarga con el pin exacto.");
    stage = "archive-listing";
    // Stream the verbose listing: full tar paths for millions of files can exceed
    // spawnSync's 256 MiB output buffer even when the archive itself is valid.
    const tar = await validateMotTarArchiveListing(archivePath);
    invariant(tar.uncompressedBytes <= MAX_TOTAL_UNCOMPRESSED_BYTES,
      "asset excede límite de descompresión.");
    stage = "extraction";
    runTar([
      "-xzf", archivePath, "-C", extractionPath,
      "--no-same-owner", "--no-same-permissions", "--no-overwrite-dir"
    ], "extracción de " + spec.asset);
    stage = "article-discovery";
    const articleDirectories = await walkArticleDirectories(extractionPath);
    invariant(articleDirectories.length > 0,
      "no se encontró directorio article en " + spec.asset + ".");
    stage = "article-validation";
    const aggregate = {
      articleFiles: 0,
      validArticleDocuments: 0,
      invalidArticleDocuments: 0,
      shortOrEmptyArticles: 0,
      siteLanguageMismatches: 0,
      missingSourceUrls: 0,
      invalidSourceUrls: 0,
      validHttpsSourceUrls: 0,
      publishedDatesPresent: 0,
      paragraphs: 0,
      unicodeCodePoints: 0
    };
    for (const directory of articleDirectories) {
      const result = await auditArticleDirectory(directory, spec.siteLanguageCode,
        data => onValidArticle?.(spec, data));
      for (const key of Object.keys(aggregate)) aggregate[key] += result[key];
    }
    invariant(aggregate.validArticleDocuments > 0,
      "el asset no aporta textos article útiles.");
    invariant(aggregate.validHttpsSourceUrls === aggregate.articleFiles - aggregate.invalidArticleDocuments,
      "el recuento de URL HTTPS no concilia con los artículos inspeccionados.");
    await rm(archivePath, { force: true });
    await rm(extractionPath, { recursive: true, force: true });
    return {
      asset: spec.asset,
      siteLanguageCode: spec.siteLanguageCode,
      baseLanguage: spec.baseLanguage,
      languageTag: spec.languageTag,
      license: "CC-BY-4.0",
      compressedBytes: receipt.bytes,
      archiveSha256: receipt.sha256,
      downloadHost: receipt.finalHost,
      ...tar,
      ...aggregate
    };
  } catch (error) {
    // The original exception remains available to internal debugging, while
    // public receipts expose only a stage code, never paths or source content.
    throw wrapMotAssetStageError(stage, error);
  }
}

async function executeMotV111({
  fetchJson = requestJson,
  prepareTraining = false,
  maxDocumentsPerLanguage = 512
} = {}) {
  invariant(Number.isSafeInteger(maxDocumentsPerLanguage) &&
    maxDocumentsPerLanguage >= 32 && maxDocumentsPerLanguage <= 2048,
    "el límite de documentos por idioma debe estar entre 32 y 2048.");
  const registry = JSON.parse(await readFile(REGISTRY_PATH, "utf8"));
  const source = registry.sources.find(item => item.datasetId === SOURCE_ID);
  const release = await fetchJson(API_RELEASE_URL);
  validateMotReleaseMetadata(release, source);
  if (prepareTraining) {
    invariant(source.trainingEligibility === "conditional-train-only-after-runtime-gates",
      "la fuente MOT no está habilitada para admisión condicional train-only.");
  }
  const apiAssets = new Map(release.assets.map(asset => [asset.name, asset]));
  const basePrivate = resolve(process.env.DATA30_MOT_PRIVATE_ROOT ||
    join(process.env.RUNNER_TEMP || tmpdir(), "area2-wikisource-private", "mot-v1.11"));
  await mkdir(basePrivate, { recursive: true, mode: 0o700 });
  const privateRoot = await mkdtemp(join(basePrivate, "work-"));
  const selectedByLanguage = new Map();
  try {
    const collect = prepareTraining
      ? (spec, data) => addDeterministicMotCandidate(
          selectedByLanguage, spec, data, source, maxDocumentsPerLanguage)
      : undefined;
    const failedAssets = [];
    const verifiedReceipts = new Map();

    // Registry policy requires every immutable archive hash to pass before
    // any archive is extracted. Perform the complete nine-asset preflight first.
    for (const spec of MOT_V111_ASSETS) {
      try {
        const archivePath = join(privateRoot, spec.asset);
        const receipt = await downloadAsset(apiAssets.get(spec.asset), archivePath, spec.sha256);
        verifiedReceipts.set(spec.asset, receipt);
      } catch (error) {
        const wrapped = wrapMotAssetStageError("download", error);
        failedAssets.push({
          asset: spec.asset,
          baseLanguage: spec.baseLanguage,
          languageTag: spec.languageTag,
          stage: wrapped.code,
          failureClass: classifyMotAssetFailure(wrapped)
        });
      }
    }
    if (verifiedReceipts.size !== MOT_V111_ASSETS.length) {
      const error = new Error(
        "los nueve archivos MOT deben superar sus pins SHA-256 antes de iniciar cualquier extracción."
      );
      error.code = "all-nine-sha256-preflight-failed";
      error.failedAssets = failedAssets;
      error.motMetadata = {
        datasetVersion: "v1.11",
        license: "CC-BY-4.0",
        preparedDocuments: 0,
        admittedDocuments: 0,
        languageCount: 0,
        validArticleDocuments: 0,
        verifiedArchiveCount: verifiedReceipts.size,
        auditedAssetCount: 0,
        trainingAssetCount: 0,
        duplicateTrainingTextsRejected: 0,
        calibrationOrTestOverlapRejected: 0,
        assetSha256: {},
        admittedDocumentsByLanguage: {},
        failedAssets
      };
      throw error;
    }
    const verifiedArchiveAssets = MOT_V111_ASSETS.map(spec => ({
      asset: spec.asset,
      siteLanguageCode: spec.siteLanguageCode,
      baseLanguage: spec.baseLanguage,
      languageTag: spec.languageTag,
      license: "CC-BY-4.0",
      compressedBytes: verifiedReceipts.get(spec.asset).bytes,
      archiveSha256: verifiedReceipts.get(spec.asset).sha256,
      downloadHost: verifiedReceipts.get(spec.asset).finalHost
    }));

    const results = [];
    for (const spec of MOT_V111_ASSETS) {
      try {
        results.push(await auditAsset(
          spec, privateRoot, collect, verifiedReceipts.get(spec.asset)
        ));
      } catch (error) {
        // An asset may have yielded candidate paragraphs before a later file
        // failed validation. Never let those partial rows survive the asset gate.
        selectedByLanguage.delete(spec.baseLanguage);
        failedAssets.push({
          asset: spec.asset,
          baseLanguage: spec.baseLanguage,
          languageTag: spec.languageTag,
          stage: typeof error?.code === "string" ? error.code : "unknown",
          failureClass: classifyMotAssetFailure(error)
        });
      }
    }
    if (results.length === 0) {
      const error = new Error(
        "ninguno de los nueve assets MOT superó descarga, integridad, estructura y validación lingüística."
      );
      error.failedAssets = failedAssets;
      error.motMetadata = {
        datasetVersion: "v1.11",
        license: "CC-BY-4.0",
        preparedDocuments: 0,
        admittedDocuments: 0,
        languageCount: 0,
        validArticleDocuments: 0,
        verifiedArchiveCount: verifiedArchiveAssets.length,
        auditedAssetCount: 0,
        trainingAssetCount: 0,
        duplicateTrainingTextsRejected: 0,
        calibrationOrTestOverlapRejected: 0,
        assetSha256: {},
        admittedDocumentsByLanguage: {},
        failedAssets
      };
      throw error;
    }
    const total = results.reduce((sum, item) => ({
      compressedBytes: sum.compressedBytes + item.compressedBytes,
      uncompressedBytes: sum.uncompressedBytes + item.uncompressedBytes,
      articleFiles: sum.articleFiles + item.articleFiles,
      validArticleDocuments: sum.validArticleDocuments + item.validArticleDocuments,
      invalidArticleDocuments: sum.invalidArticleDocuments + item.invalidArticleDocuments,
      shortOrEmptyArticles: sum.shortOrEmptyArticles + item.shortOrEmptyArticles,
      siteLanguageMismatches: sum.siteLanguageMismatches + item.siteLanguageMismatches,
      missingSourceUrls: sum.missingSourceUrls + item.missingSourceUrls,
      invalidSourceUrls: sum.invalidSourceUrls + item.invalidSourceUrls,
      validHttpsSourceUrls: sum.validHttpsSourceUrls + item.validHttpsSourceUrls,
      publishedDatesPresent: sum.publishedDatesPresent + item.publishedDatesPresent,
      paragraphs: sum.paragraphs + item.paragraphs,
      unicodeCodePoints: sum.unicodeCodePoints + item.unicodeCodePoints
    }), {
      compressedBytes:0,uncompressedBytes:0,articleFiles:0,validArticleDocuments:0,
      invalidArticleDocuments:0,shortOrEmptyArticles:0,siteLanguageMismatches:0,
      missingSourceUrls:0,invalidSourceUrls:0,validHttpsSourceUrls:0,
      publishedDatesPresent:0,paragraphs:0,unicodeCodePoints:0
    });
    const languages = [...new Set(results.map(item => item.baseLanguage))].sort();
    invariant(languages.length === results.length && languages.length >= 1 &&
      results.every(item => item.validArticleDocuments > 0 &&
        item.invalidArticleDocuments === 0 &&
        item.siteLanguageMismatches === 0 &&
        item.invalidSourceUrls === 0 &&
        item.archiveSha256 === MOT_V111_ASSETS.find(pin => pin.asset === item.asset).sha256),
      "la cobertura, la procedencia o la integridad de los assets MOT admitidos está incompleta.");
    let preparedTrainingPath = null;
    let preparedDocuments = 0;
    let preparedByLanguage = {};
    let trainingAssets = results;
    let trainingLanguages = languages;
    if (prepareTraining) {
      const allLanguageRows = Object.fromEntries([...selectedByLanguage.entries()]
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([language, state]) => [language, state.documents.map(item => item.document)]));
      const allPreparedByLanguage = Object.fromEntries(Object.entries(allLanguageRows)
        .map(([language, documents]) => [language, documents.length]));
      const selection = selectMotTrainingReadyAssets(results, allPreparedByLanguage, 32);
      failedAssets.push(...selection.insufficientAssets);
      trainingAssets = selection.readyAssets;
      trainingLanguages = trainingAssets.map(item => item.baseLanguage).sort();
      if (trainingAssets.length === 0) {
        const error = new Error(
          "ningún idioma MOT alcanzó el mínimo de 32 documentos únicos train-only después de la validación."
        );
        error.failedAssets = failedAssets;
        error.motMetadata = {
          datasetVersion: "v1.11",
          license: "CC-BY-4.0",
          preparedDocuments: Object.values(allPreparedByLanguage).reduce((sum, count) => sum + count, 0),
          admittedDocuments: 0,
          languageCount: 0,
          validArticleDocuments: total.validArticleDocuments,
          verifiedArchiveCount: verifiedArchiveAssets.length,
          auditedAssetCount: results.length,
          trainingAssetCount: 0,
          duplicateTrainingTextsRejected: 0,
          calibrationOrTestOverlapRejected: 0,
          assetSha256: {},
          admittedDocumentsByLanguage: {},
          failedAssets
        };
        throw error;
      }
      const admittedLanguages = new Set(trainingLanguages);
      const documents = trainingAssets.flatMap(item => allLanguageRows[item.baseLanguage] ?? []);
      preparedByLanguage = Object.fromEntries(trainingLanguages.map(language =>
        [language, allPreparedByLanguage[language]]));
      const seenTextHashes = new Set();
      for (const document of documents) {
        invariant(document.split === "train" && document.sourceId === SOURCE_ID &&
          document.datasetVersion === "v1.11" && document.license === "CC-BY-4.0" &&
          document.textSha256 === sha256MotValue(document.text) &&
          document.language === document.variant &&
          admittedLanguages.has(document.language) &&
          typeof document.sourceUrl === "string" && document.sourceUrl.startsWith("https://"),
          "un documento MOT preparado no cumple train-only, licencia, locale o integridad.");
        invariant(!seenTextHashes.has(document.textSha256),
          "el muestreo MOT contiene documentos de texto duplicados.");
        seenTextHashes.add(document.textSha256);
      }
      preparedTrainingPath = join(basePrivate, "prepared-training.jsonl");
      await writeFile(preparedTrainingPath,
        documents.map(document => JSON.stringify(document)).join("\n") + "\n",
        { encoding: "utf8", mode: 0o600, flag: "w" });
      preparedDocuments = documents.length;
    }
    const report = {
      status: prepareTraining
        ? "sha-pinned-article-audit-passed-train-only-sample-prepared"
        : "sha-pinned-article-audit-passed",
      datasetId: SOURCE_ID,
      datasetVersion: "v1.11",
      releasePublishedAt: release.published_at,
      license: "CC-BY-4.0",
      attribution: source.attribution,
      rightsEvidence: source.rightsEvidence,
      contentTypesIncluded: ["article"],
      contentTypesExcluded: ["audio","photo","video"],
      targetLanguages: trainingLanguages,
      targetLanguageTags: trainingAssets.map(item => item.languageTag),
      expectedLanguageCount: MOT_V111_ASSETS.length,
      verifiedArchiveAssets,
      auditedAssets: results,
      assets: trainingAssets,
      failedAssets,
      totals: total,
      trainingDocumentsPrepared: preparedDocuments,
      trainingDocumentsPreparedByLanguage: preparedByLanguage,
      trainingPerformed: false,
      trainingEligibility: prepareTraining ? "admitted-train-only-after-current-run-gates" : "not-requested",
      sourceTextIncluded: false,
      sourceUrlsIncluded: false,
      individualDocumentIdsIncluded: false,
      individualTextHashesIncluded: false,
      sha256PinsRequiredBeforeTraining: true,
      articleLanguageAndHttpsGatesPassed: true
    };
    return { report, preparedTrainingPath };
  } finally {
    await rm(privateRoot, { recursive: true, force: true });
  }
}

export async function auditMotV111(options = {}) {
  const { report } = await executeMotV111({ ...options, prepareTraining: false });
  return report;
}

export async function prepareMotV111TrainingCorpus(options = {}) {
  return executeMotV111({ ...options, prepareTraining: true });
}

async function main() {
  const report = await auditMotV111();
  const outputPath = process.env.DATA30_MOT_AUDIT_REPORT ||
    join(tmpdir(), "data30-mot-v111-audit-report.json");
  await writeFile(outputPath, JSON.stringify(report, null, 2) + "\n",
    { encoding: "utf8", mode: 0o600 });
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  process.stdout.write("Reporte agregado: " + outputPath + "\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  });
}
