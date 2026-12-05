import assert from 'node:assert/strict';
import test from 'node:test';
import { inspectPleiasCommonCorpusLayout } from '../scripts/inspect-pleias-common-corpus-layout.mjs';
import { PLEIAS_DATASET_ID, PLEIAS_DATASET_REVISION } from '../scripts/acquire-pleias-common-corpus.mjs';

function response(url, payload, status = 200, extraHeaders = {}) {
  const result = new Response(typeof payload === 'string' ? payload : JSON.stringify(payload), {
    status, headers: { 'content-type': 'application/json', ...extraHeaders }
  });
  Object.defineProperty(result, 'url', { value: url });
  return result;
}

test('DATA-183 inspects only Parquet metadata pinned to the approved Hub revision', async () => {
  const calls = [];
  const fetchImpl = async input => {
    const url = new URL(String(input)); calls.push(url.href);
    if (url.href === 'https://huggingface.co/api/datasets/PleIAs/common_corpus') {
      return response(url.href, { id: PLEIAS_DATASET_ID, sha: PLEIAS_DATASET_REVISION });
    }
    if (url.hostname === 'datasets-server.huggingface.co') {
      return response(url.href, { parquet_files: [{ config: 'default', split: 'train', filename: 'data/train.parquet', size: 1024 }], partial: false });
    }
    if (url.hostname === 'huggingface.co' && url.pathname.includes('/tree/')) {
      if (!url.searchParams.has('cursor')) {
        return response(url.href, [
          { type: 'file', path: 'common_corpus_1/subset_1.parquet', size: 1024,
            lfs: { size: 1024, oid: 'a'.repeat(64) } },
          { type: 'folder', path: 'common_corpus_2' }
        ], 200, {
          link: '<https://huggingface.co/api/datasets/PleIAs/common_corpus/tree/' +
            PLEIAS_DATASET_REVISION + '?recursive=true&expand=true&cursor=old-page>; rel="prev", ' +
            '<https://huggingface.co/api/datasets/PleIAs/common_corpus/tree/' +
            PLEIAS_DATASET_REVISION + '?recursive=true&expand=true&cursor=next-page>; rel="next"'
        });
      }
      return response(url.href, [
        { type: 'file', path: 'common_corpus_2/subset_1.parquet', size: 2048,
          lfs: { size: 2048, oid: 'b'.repeat(64) } },
        { type: 'file', path: 'README.md', size: 10 }
      ]);
    }
    return response(url.href, { error: 'unexpected URL' }, 404);
  };
  const report = await inspectPleiasCommonCorpusLayout({ fetchImpl });
  assert.equal(calls.length, 5);
  assert.equal(report.hubRevisionFence, 'matched-before-and-after');
  assert.equal(report.treePaginationComplete, true);
  assert.equal(report.treePageCount, 2);
  assert.equal(report.treeEntryCount, 4);
  assert.equal(report.parquetFileCount, 2);
  assert.equal(report.totalParquetBytes, 3072);
  assert.equal(report.directorySummary.length, 2);
  assert.equal(report.smallestFiles[0].path, 'common_corpus_1/subset_1.parquet');
  assert.equal(report.datasetViewerParquetIndex.fileCount, 1);
  assert.equal(report.noDocumentsDownloaded, true);
  assert.equal(report.noSourceTextIncluded, true);
});

test('DATA-183 refuses to report a 50-entry tree page as complete without a Link header', async () => {
  const fetchImpl = async input => {
    const url = new URL(String(input));
    if (url.href === 'https://huggingface.co/api/datasets/PleIAs/common_corpus') {
      return response(url.href, { id: PLEIAS_DATASET_ID, sha: PLEIAS_DATASET_REVISION });
    }
    if (url.hostname === 'datasets-server.huggingface.co') {
      return response(url.href, { parquet_files: [], partial: false });
    }
    if (url.hostname === 'huggingface.co' && url.pathname.includes('/tree/')) {
      return response(url.href, Array.from({ length: 50 }, (_, index) => ({
        type: 'file', path: 'common_corpus_1/file-' + index + '.parquet', size: 1024
      })));
    }
    return response(url.href, { error: 'unexpected URL' }, 404);
  };
  await assert.rejects(inspectPleiasCommonCorpusLayout({ fetchImpl }), /no expone encabezado Link/u);
});

test('DATA-183 blocks layout inspection when the Hub SHA differs from the pinned snapshot', async () => {
  const calls = [];
  const fetchImpl = async input => {
    const url = String(input); calls.push(url);
    return response(url, { id: PLEIAS_DATASET_ID, sha: 'f'.repeat(40) });
  };
  await assert.rejects(inspectPleiasCommonCorpusLayout({ fetchImpl }), /SHA público del dataset no coincide/u);
  assert.equal(calls.length, 1);
});
