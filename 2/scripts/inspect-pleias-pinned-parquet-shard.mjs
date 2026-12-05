#!/usr/bin/env node
import { createHash } from "node:crypto";
import { PLEIAS_DATASET_API_URL, PLEIAS_DATASET_ID, PLEIAS_DATASET_REVISION } from "./acquire-pleias-common-corpus.mjs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

export const PLEIAS_PINNED_SHARD = Object.freeze({
  path: "common_corpus_8/subset_72_10.parquet",
  sizeBytes: 388062153,
  lfsOid: "ca6e32a445a4004f246ce03a8d2cc4a64573ed4fb1da7512af822ee92b620055"
});
export const PLEIAS_SHARD_RESOLVE_BASE =
  "https://huggingface.co/datasets/PleIAs/common_corpus/resolve/" +
  PLEIAS_DATASET_REVISION + "/";
export const MAX_RANGE_BYTES = 8 * 1024 * 1024;
export const MAX_TOTAL_RANGE_BYTES = 32 * 1024 * 1024;
export const MAX_RANGE_REQUESTS = 128;
export const MAX_FOLDER_TREE_PAGES = 32;
const USER_AGENT = "MotorLiterario-DATA-183-ParquetRangeProbe/0.1.0";
const ALLOWED_HOST = host =>
  host === "huggingface.co" ||
  host.endsWith(".huggingface.co") ||
  host.endsWith(".hf.co");

function fail(message) {
  throw new Error("DATA-183 Parquet shard probe: " + message);
}
function toSafeNumber(value, label) {
  if (typeof value === "bigint") {
    const number = Number(value);
    if (!Number.isSafeInteger(number)) fail(label + " excede el rango numérico seguro.");
    return number;
  }
  if (!Number.isSafeInteger(value) || value < 0) fail(label + " no es un entero no negativo seguro.");
  return value;
}
function getContentRange(value) {
  if (typeof value !== "string") return null;
  const match = value.match(/^bytes (\d+)-(\d+)\/(\d+)$/u);
  return match ? match.slice(1).map(Number) : null;
}
function nextLink(header, responseUrl, folderPath) {
  if (!header) return null;
  const part = header.split(/,\s*(?=<)/u)
    .find(item => /\brel\s*=\s*["']?next["']?/iu.test(item));
  const match = part?.match(/<([^>]+)>/u);
  if (!match) return null;
  const candidate = new URL(match[1], responseUrl);
  const expectedPath = "/api/datasets/PleIAs/common_corpus/tree/" +
    PLEIAS_DATASET_REVISION + "/" + folderPath;
  if (candidate.protocol !== "https:" ||
      candidate.hostname !== "huggingface.co" ||
      candidate.pathname !== expectedPath ||
      !candidate.searchParams.has("cursor")) {
    fail("el enlace de paginación del árbol no corresponde a la carpeta/revisión fijadas.");
  }
  return candidate.href;
}
async function getJson(fetchImpl, url, host, maxBytes = 4 * 1024 * 1024) {
  const response = await fetchImpl(url, {
    headers: { accept: "application/json", "user-agent": USER_AGENT },
    signal: AbortSignal.timeout(45_000)
  });
  if (!response.ok) {
    let detail = "";
    try {
      const body = await response.text();
      if (Buffer.byteLength(body, "utf8") <= 4096) {
        try {
          const parsed = JSON.parse(body);
          detail = parsed.error ?? parsed.message ?? parsed.detail ?? body;
        } catch { detail = body; }
      }
    } catch { detail = ""; }
    fail("HTTP " + response.status + " al consultar " + host +
      (detail ? ": " + String(detail).replace(/[\r\n\t]+/gu, " ").slice(0, 240) : "") + ".");
  }
  const finalUrl = new URL(response.url || url);
  if (finalUrl.protocol !== "https:" || finalUrl.hostname !== host) {
    fail("el endpoint de metadatos redirigió fuera del host oficial.");
  }
  const body = await response.text();
  if (Buffer.byteLength(body, "utf8") > maxBytes) fail("respuesta de metadatos demasiado grande.");
  let parsed;
  try { parsed = JSON.parse(body); } catch { fail("la respuesta no contiene JSON válido."); }
  return { parsed, response };
}

export function createRangeBackedAsyncBuffer({
  url,
  byteLength,
  fetchImpl = globalThis.fetch,
  maxRangeBytes = MAX_RANGE_BYTES,
  maxTotalBytes = MAX_TOTAL_RANGE_BYTES,
  maxRequests = MAX_RANGE_REQUESTS
} = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl debe ser una función.");
  if (typeof url !== "string" || new URL(url).protocol !== "https:") {
    throw new TypeError("url debe ser HTTPS.");
  }
  if (!Number.isSafeInteger(byteLength) || byteLength < 8) {
    throw new RangeError("byteLength debe representar un Parquet válido.");
  }
  let transferredBytes = 0;
  let requestCount = 0;
  const requests = [];
  return {
    byteLength,
    get transferredBytes() { return transferredBytes; },
    get requestCount() { return requestCount; },
    get requests() { return requests.map(item => ({ ...item })); },
    async slice(start, end = byteLength) {
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
          start < 0 || end < start || end > byteLength) {
        throw new RangeError("rango Parquet fuera de límites.");
      }
      const expectedLength = end - start;
      if (expectedLength === 0) return new ArrayBuffer(0);
      if (expectedLength > maxRangeBytes) fail("una lectura solicita " +
        expectedLength + " bytes, por encima del límite por rango.");
      if (requestCount + 1 > maxRequests) fail("se alcanzó el límite de peticiones de rango.");
      if (transferredBytes + expectedLength > maxTotalBytes) {
        fail("se alcanzó el presupuesto total de bytes de metadatos.");
      }
      const response = await fetchImpl(url, {
        headers: {
          accept: "application/octet-stream",
          range: "bytes=" + start + "-" + (end - 1),
          "user-agent": USER_AGENT
        },
        redirect: "follow",
        signal: AbortSignal.timeout(45_000)
      });
      if (response.status !== 206) {
        fail("el servidor no respetó Range (HTTP " + response.status +
          "); se rechaza cualquier descarga completa o respuesta parcial ambigua.");
      }
      const finalUrl = new URL(response.url || url);
      if (finalUrl.protocol !== "https:" || !ALLOWED_HOST(finalUrl.hostname)) {
        fail("la respuesta de rango redirigió a un host no permitido.");
      }
      const range = getContentRange(response.headers?.get?.("content-range"));
      if (!range || range[0] !== start || range[1] !== end - 1 || range[2] !== byteLength) {
        fail("Content-Range no coincide con el rango, tamaño y archivo fijados.");
      }
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.byteLength !== expectedLength) {
        fail("el cuerpo de rango no coincide con la longitud solicitada.");
      }
      requestCount += 1;
      transferredBytes += bytes.byteLength;
      requests.push({
        start, endExclusive: end, bytes: bytes.byteLength,
        status: response.status, host: finalUrl.hostname
      });
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    }
  };
}

async function getPinnedShardMetadata(fetchImpl) {
  const folderPath = "common_corpus_8";
  const startUrl = "https://huggingface.co/api/datasets/PleIAs/common_corpus/tree/" +
    PLEIAS_DATASET_REVISION + "/" + folderPath + "?recursive=false&expand=true";
  let url = startUrl;
  const visited = new Set();
  let pages = 0;
  let found = null;
  while (url) {
    if (visited.has(url)) fail("el cursor de la carpeta se repitió.");
    visited.add(url);
    pages += 1;
    if (pages > MAX_FOLDER_TREE_PAGES) fail("la carpeta excede el límite de páginas.");
    const result = await getJson(fetchImpl, url, "huggingface.co");
    if (!Array.isArray(result.parsed)) fail("la carpeta no devolvió una lista de archivos.");
    for (const item of result.parsed) {
      if (!item || item.type !== "file" || typeof item.path !== "string") continue;
      const itemPath = item.path.startsWith(folderPath + "/")
        ? item.path : folderPath + "/" + item.path.replace(/^\/+/u, "");
      if (itemPath !== PLEIAS_PINNED_SHARD.path) continue;
      const sizeBytes = Number.isSafeInteger(item.size) ? item.size :
        (Number.isSafeInteger(item.lfs?.size) ? item.lfs.size : null);
      const oid = typeof item.lfs?.oid === "string" ? item.lfs.oid : null;
      found = { path: itemPath, sizeBytes, lfsOid: oid };
    }
    const link = result.response.headers?.get?.("link") ?? "";
    url = nextLink(link, result.response.url || startUrl, folderPath);
  }
  if (!found) fail("el shard fijado no aparece en la carpeta de la revisión aprobada.");
  if (found.sizeBytes !== PLEIAS_PINNED_SHARD.sizeBytes ||
      found.lfsOid !== PLEIAS_PINNED_SHARD.lfsOid) {
    fail("el tamaño o LFS OID del shard ya no coincide con el pin revisado.");
  }
  return { ...found, treePages: pages };
}

function summarizeMetadata(metadata, schema) {
  const columns = Array.isArray(schema?.children)
    ? schema.children.map(child => child?.element?.name ?? child?.name).filter(name => typeof name === "string")
    : [];
  const rowGroups = Array.isArray(metadata?.row_groups) ? metadata.row_groups : [];
  const keyColumns = ["collection", "license", "language", "text"];
  const columnStats = Object.create(null);
  for (const name of keyColumns) {
    let chunkCount = 0;
    let statsCount = 0;
    for (const group of rowGroups) {
      for (const chunk of group.columns ?? []) {
        const meta = chunk.meta_data ?? chunk.metaData ?? {};
        const path = Array.isArray(meta.path_in_schema) ? meta.path_in_schema : [];
        if (path[0] !== name) continue;
        chunkCount += 1;
        if (meta.statistics || meta.statistics?.min_value || meta.statistics?.min) statsCount += 1;
      }
    }
    columnStats[name] = { rowGroupColumnChunks: chunkCount, chunksWithStatistics: statsCount };
  }
  return {
    rowCount: toSafeNumber(metadata.num_rows, "num_rows"),
    rowGroupCount: rowGroups.length,
    schemaColumns: columns,
    requiredColumnsPresent: Object.fromEntries(
      ["identifier", "collection", "license", "date", "title", "creator", "language", "text"]
        .map(name => [name, columns.includes(name)])
    ),
    selectedColumnMetadata: columnStats,
    rowGroups: rowGroups.map((group, index) => ({
      index,
      rowCount: toSafeNumber(group.num_rows, "row group num_rows"),
      uncompressedBytes: Number.isSafeInteger(group.total_byte_size) ? group.total_byte_size : null,
      columnChunkCount: Array.isArray(group.columns) ? group.columns.length : 0
    }))
  };
}

export async function inspectPinnedPleiasParquetShard({
  fetchImpl = globalThis.fetch,
  metadataReader
} = {}) {
  const hubUrl = PLEIAS_DATASET_API_URL;
  const hub = await getJson(fetchImpl, hubUrl, "huggingface.co", 2 * 1024 * 1024);
  if (hub.parsed.id !== PLEIAS_DATASET_ID || hub.parsed.sha !== PLEIAS_DATASET_REVISION) {
    fail("el SHA actual del Hub no coincide con la revisión fijada.");
  }
  const fileMetadata = await getPinnedShardMetadata(fetchImpl);
  const url = PLEIAS_SHARD_RESOLVE_BASE + PLEIAS_PINNED_SHARD.path;
  const file = createRangeBackedAsyncBuffer({
    url, byteLength: PLEIAS_PINNED_SHARD.sizeBytes, fetchImpl
  });
  let parsed;
  if (metadataReader) {
    parsed = await metadataReader(file);
  } else {
    const { parquetMetadataAsync, parquetSchema } = await import("hyparquet");
    const metadata = await parquetMetadataAsync(file);
    parsed = { metadata, schema: parquetSchema(metadata) };
  }
  if (!parsed || !parsed.metadata || !parsed.schema) {
    fail("el lector Parquet no devolvió metadatos y esquema válidos.");
  }
  const summary = summarizeMetadata(parsed.metadata, parsed.schema);
  if (!Number.isSafeInteger(summary.rowCount) || summary.rowCount < 1 ||
      summary.rowGroupCount < 1 || summary.schemaColumns.length === 0) {
    fail("el pie Parquet no contiene filas, grupos o esquema utilizables.");
  }
  const hubAfter = await getJson(fetchImpl, hubUrl, "huggingface.co", 2 * 1024 * 1024);
  if (hubAfter.parsed.id !== PLEIAS_DATASET_ID || hubAfter.parsed.sha !== PLEIAS_DATASET_REVISION) {
    fail("el SHA del Hub cambió durante la inspección del shard.");
  }
  return {
    reportId: "AREA2-DATA183-PLEIAS-PARQUET-FOOTER",
    datasetId: PLEIAS_DATASET_ID,
    datasetRevision: PLEIAS_DATASET_REVISION,
    hubRevisionFence: "matched-before-and-after",
    sourceFile: {
      path: fileMetadata.path,
      sizeBytes: fileMetadata.sizeBytes,
      lfsOid: fileMetadata.lfsOid,
      folderTreePages: fileMetadata.treePages,
      resolveUrlRevisionPinned: true
    },
    parquet: summary,
    rangeRead: {
      requestCount: file.requestCount,
      bytesTransferred: file.transferredBytes,
      maxRangeBytes: MAX_RANGE_BYTES,
      maxTotalBytes: MAX_TOTAL_RANGE_BYTES,
      requests: file.requests
    },
    fullShardDownloaded: false,
    sourceDocumentsRead: false,
    sourceTextIncluded: false,
    data30InventoryEffect: "none",
    coverageStatus: "incomplete",
    nextDecision: summary.requiredColumnsPresent.collection &&
      summary.requiredColumnsPresent.license && summary.requiredColumnsPresent.language &&
      summary.requiredColumnsPresent.text
      ? "inspect row-group column sizes and plan bounded collection/license metadata scan"
      : "resolve schema mismatch before any row scan"
  };
}

export async function main() {
  const report = await inspectPinnedPleiasParquetShard();
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  return 0;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = await main(); }
  catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  }
}
