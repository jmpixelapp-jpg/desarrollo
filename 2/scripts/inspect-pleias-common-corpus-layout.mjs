#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { PLEIAS_DATASET_API_URL, PLEIAS_DATASET_ID, PLEIAS_DATASET_REVISION } from './acquire-pleias-common-corpus.mjs';

const USER_AGENT = 'MotorLiterario-DATA-183-layout-inspector/0.1.0';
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
  return { parsed, sha256: createHash('sha256').update(body).digest('hex') };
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

  const tree = await getJson(fetchImpl, TREE_URL, 'huggingface.co');
  if (!Array.isArray(tree.parsed)) fail('el índice de archivos del Hub no es una lista.');
  const parquetFiles = tree.parsed.filter(item => item && item.type === 'file' &&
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
  const secondHubCheck = await getJson(fetchImpl, PLEIAS_DATASET_API_URL, 'huggingface.co', 2 * 1024 * 1024);
  if (secondHubCheck.parsed.id !== PLEIAS_DATASET_ID || secondHubCheck.parsed.sha !== PLEIAS_DATASET_REVISION) {
    fail('el SHA del Hub cambió durante la inspección.');
  }
  return {
    reportId: 'AREA2-DATA183-PLEIAS-SNAPSHOT-LAYOUT',
    datasetId: PLEIAS_DATASET_ID,
    datasetRevision: PLEIAS_DATASET_REVISION,
    hubRevisionFence: 'matched-before-and-after',
    parquetFileCount: parquetFiles.length,
    knownSizeFileCount: knownSizes.length,
    totalParquetBytes: knownSizes.length === parquetFiles.length ? totalBytes : null,
    smallestParquetBytes: knownSizes.length ? Math.min(...knownSizes) : null,
    largestParquetBytes: knownSizes.length ? Math.max(...knownSizes) : null,
    parquetFiles,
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
  try { process.exitCode = await main(); }
  catch (error) { process.stderr.write(String(error.message ?? error) + '\n'); process.exitCode = 1; }
}
