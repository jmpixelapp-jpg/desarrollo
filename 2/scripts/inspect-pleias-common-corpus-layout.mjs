#!/usr/bin/env node
import { assertExternalCorpusOperationDisabled } from "../../1/scripts/external-corpus-policy.mjs";
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { PLEIAS_DATASET_API_URL, PLEIAS_DATASET_ID, PLEIAS_DATASET_REVISION } from './acquire-pleias-common-corpus.mjs';

const USER_AGENT = 'MotorLiterario-DATA-183-layout-inspector/0.2.0';
const MAX_TREE_PAGES = 256;
const MAX_TREE_ENTRIES = 16000;
const TREE_URL = 'https://huggingface.co/api/datasets/PleIAs/common_corpus/tree/' + PLEIAS_DATASET_REVISION + '?recursive=true&expand=true';
const PARQUET_URL = 'https://datasets-server.huggingface.co/parquet?dataset=' + encodeURIComponent(PLEIAS_DATASET_ID);

function fail(message) { throw new Error('DATA-183 source layout: ' + message); }
async function getJson(fetchImpl, url, host, maxBytes = 16 * 1024 * 1024) {
  const response = await fetchImpl(url, {
    headers: { accept: 'application/json', 'user-agent': USER_AGENT },
    signal: AbortSignal.timeout(45_000)
  });
  if (!response.ok) {
    let detail = '';
    try {
      const body = await response.text();
      if (Buffer.byteLength(body, 'utf8') <= 4096) {
        try { const parsed = JSON.parse(body); detail = parsed.error ?? parsed.message ?? parsed.detail ?? body; }
        catch { detail = body; }
      }
    } catch { detail = ''; }
    fail('HTTP ' + response.status + ' al consultar ' + host + (detail ? ': ' + String(detail).slice(0, 240) : '') + '.');
  }
  const finalUrl = new URL(response.url || url);
  if (finalUrl.protocol !== 'https:' || finalUrl.hostname !== host) fail('redirección fuera del host oficial.');
  const body = await response.text();
  if (Buffer.byteLength(body, 'utf8') > maxBytes) fail('respuesta de metadatos demasiado grande.');
  let parsed;
  try { parsed = JSON.parse(body); } catch { fail('el endpoint no devolvió JSON válido.'); }
  const linkHeader = response.headers?.get?.('link') ?? response.headers?.get?.('Link') ?? '';
  const nextLinkPart = linkHeader.split(/,\s*(?=<)/u)
    .find(part => /\brel\s*=\s*["']?next["']?/iu.test(part));
  const nextMatch = nextLinkPart?.match(/<([^>]+)>/u) ?? null;
  let nextPage = null;
  if (nextMatch) {
    const candidate = new URL(nextMatch[1], response.url || url);
    const expectedPath = '/api/datasets/PleIAs/common_corpus/tree/' + PLEIAS_DATASET_REVISION;
    if (candidate.protocol !== 'https:' || candidate.hostname !== host ||
        candidate.pathname !== expectedPath || !candidate.searchParams.has('cursor')) {
      fail('el enlace de paginación no pertenece al árbol fijado del dataset.');
    }
    nextPage = candidate.href;
  }
  return {
    parsed,
    sha256: createHash('sha256').update(body).digest('hex'),
    nextPage,
    paginationLinkHeaderPresent: linkHeader.length > 0
  };
}

export async function inspectPleiasCommonCorpusLayout({ fetchImpl = globalThis.fetch } = {}) {
  if (typeof fetchImpl !== 'function') throw new TypeError('fetchImpl debe ser una función.');
  const hub = await getJson(fetchImpl, PLEIAS_DATASET_API_URL, 'huggingface.co', 2 * 1024 * 1024);
  if (hub.parsed.id !== PLEIAS_DATASET_ID || hub.parsed.sha !== PLEIAS_DATASET_REVISION) {
    fail('el SHA público del dataset no coincide con el snapshot aprobado.');
  }

  let viewerIndex = { status: 'unavailable', error: null, files: [] };
  try {
    const viewer = await getJson(fetchImpl, PARQUET_URL, 'datasets-server.huggingface.co');
    const files = Array.isArray(viewer.parsed.parquet_files) ? viewer.parsed.parquet_files : [];
    viewerIndex = {
      status: viewer.parsed.partial === true ? 'partial' : 'available',
      partial: viewer.parsed.partial === true,
      fileCount: files.length,
      files: files.map(item => ({
        config: item.config ?? null, split: item.split ?? null,
        filename: item.filename ?? null, sizeBytes: Number.isSafeInteger(item.size) ? item.size : null
      }))
    };
  } catch (error) {
    viewerIndex = { status: 'unavailable', error: String(error.message ?? error).slice(0, 300), files: [] };
  }

  const treeEntries = [];
  const visitedPages = new Set();
  let treeUrl = TREE_URL;
  let treePageCount = 0;
  let pagesWithPaginationHeader = 0;
  while (treeUrl) {
    if (visitedPages.has(treeUrl)) fail('el cursor de paginación repitió una página.');
    visitedPages.add(treeUrl);
    treePageCount += 1;
    if (treePageCount > MAX_TREE_PAGES) {
      fail('el inventario supera el límite seguro de ' + MAX_TREE_PAGES + ' páginas; no se contabiliza como completo.');
    }
    const page = await getJson(fetchImpl, treeUrl, 'huggingface.co');
    if (!Array.isArray(page.parsed)) fail('una página del índice del Hub no es una lista.');
    if (page.paginationLinkHeaderPresent) pagesWithPaginationHeader += 1;
    if (page.parsed.length >= 50 && !page.paginationLinkHeaderPresent) {
      fail('una página contiene 50 entradas pero no expone encabezado Link; no se puede certificar que el árbol esté completo.');
    }
    treeEntries.push(...page.parsed);
    if (treeEntries.length > MAX_TREE_ENTRIES) {
      fail('el inventario supera el límite seguro de ' + MAX_TREE_ENTRIES + ' entradas; no se contabiliza como completo.');
    }
    treeUrl = page.nextPage;
  }
  const parquetFiles = treeEntries.filter(item => item && item.type === 'file' &&
    typeof item.path === 'string' && item.path.toLowerCase().endsWith('.parquet'))
    .map(item => ({
      path: item.path,
      sizeBytes: Number.isSafeInteger(item.size) ? item.size :
        (Number.isSafeInteger(item.lfs?.size) ? item.lfs.size : null),
      lfsOid: typeof item.lfs?.oid === 'string' ? item.lfs.oid : null
    }))
    .sort((a, b) => (a.sizeBytes ?? Number.MAX_SAFE_INTEGER) - (b.sizeBytes ?? Number.MAX_SAFE_INTEGER));
  if (parquetFiles.length === 0) fail('no se encontró ningún archivo Parquet en la revisión fijada.');
  const knownSizes = parquetFiles.map(item => item.sizeBytes).filter(Number.isSafeInteger);
  const totalBytes = knownSizes.reduce((sum, value) => sum + value, 0);
  const directorySummaryMap = new Map();
  for (const file of parquetFiles) {
    const directory = file.path.includes('/') ? file.path.slice(0, file.path.lastIndexOf('/')) : '.';
    const item = directorySummaryMap.get(directory) ?? {
      directory, fileCount: 0, totalBytes: 0, smallestBytes: null, largestBytes: null
    };
    item.fileCount += 1;
    if (Number.isSafeInteger(file.sizeBytes)) {
      item.totalBytes += file.sizeBytes;
      item.smallestBytes = item.smallestBytes === null ? file.sizeBytes : Math.min(item.smallestBytes, file.sizeBytes);
      item.largestBytes = item.largestBytes === null ? file.sizeBytes : Math.max(item.largestBytes, file.sizeBytes);
    }
    directorySummaryMap.set(directory, item);
  }
  const directorySummary = [...directorySummaryMap.values()].sort((a,b) => a.directory.localeCompare(b.directory));
  const smallestFiles = parquetFiles.slice(0, 100);
  const smallestFilesByDirectory = [...directorySummaryMap.keys()].sort().map(directory => ({
    directory,
    files: parquetFiles.filter(file => {
      const fileDirectory = file.path.includes("/") ? file.path.slice(0, file.path.lastIndexOf("/")) : ".";
      return fileDirectory === directory;
    }).slice(0, 3)
  }));
  const secondHubCheck = await getJson(fetchImpl, PLEIAS_DATASET_API_URL, 'huggingface.co', 2 * 1024 * 1024);
  if (secondHubCheck.parsed.id !== PLEIAS_DATASET_ID || secondHubCheck.parsed.sha !== PLEIAS_DATASET_REVISION) {
    fail('el SHA del Hub cambió durante la inspección.');
  }
  return {
    reportId: 'AREA2-DATA183-PLEIAS-SNAPSHOT-LAYOUT',
    datasetId: PLEIAS_DATASET_ID,
    datasetRevision: PLEIAS_DATASET_REVISION,
    hubRevisionFence: 'matched-before-and-after',
    treePaginationComplete: true,
    treeCompletenessBasis: 'Link-next-chain-exhausted',
    treePageSize: 50,
    treePageCount,
    treeEntryCount: treeEntries.length,
    pagesWithPaginationHeader,
    parquetFileCount: parquetFiles.length,
    knownSizeFileCount: knownSizes.length,
    totalParquetBytes: knownSizes.length === parquetFiles.length ? totalBytes : null,
    smallestParquetBytes: knownSizes.length ? Math.min(...knownSizes) : null,
    largestParquetBytes: knownSizes.length ? Math.max(...knownSizes) : null,
    directorySummary,
    smallestFiles,
    smallestFilesByDirectory,
    datasetViewerParquetIndex: viewerIndex,
    rowViewerFailureObserved: {
      httpStatus: 422,
      reason: 'Scan size limit exceeded: one Parquet row group requires 808219040 bytes; service limit is 300000000 bytes.',
      usableForFullTextIntake: false
    },
    noDocumentsDownloaded: true,
    noSourceTextIncluded: true,
    data30InventoryEffect: 'none',
    nextDecision: 'select only a small shard/row-group path with exact revision and bounded memory; otherwise choose another source adapter'
  };
}

export async function main() {
  const report = await inspectPleiasCommonCorpusLayout();
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  return 0;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv.slice(2).some(argument => argument === "--help" || argument === "-h")) {
    assertExternalCorpusOperationDisabled("inspect-pleias-common-corpus-layout.mjs");
  }
  try { process.exitCode = await main(); }
  catch (error) { process.stderr.write(String(error.message ?? error) + '\n'); process.exitCode = 1; }
}
