import assert from 'node:assert/strict';
import test from 'node:test';
import { inspectPleiasCommonCorpusLayout } from '../scripts/inspect-pleias-common-corpus-layout.mjs';
import { PLEIAS_DATASET_ID, PLEIAS_DATASET_REVISION } from '../scripts/acquire-pleias-common-corpus.mjs';

function response(url, payload, status = 200) {
  const result = new Response(typeof payload === 'string' ? payload : JSON.stringify(payload), {
    status, headers: { 'content-type': 'application/json' }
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
      return response(url.href, [
        { type: 'file', path: 'data/train.parquet', size: 1024 },
        { type: 'file', path: 'README.md', size: 10 }
      ]);
    }
    return response(url.href, { error: 'unexpected URL' }, 404);
  };
  const report = await inspectPleiasCommonCorpusLayout({ fetchImpl });
  assert.equal(calls.length, 4);
  assert.equal(report.hubRevisionFence, 'matched-before-and-after');
  assert.equal(report.parquetFileCount, 1);
  assert.equal(report.totalParquetBytes, 1024);
  assert.equal(report.datasetViewerParquetIndex.fileCount, 1);
  assert.equal(report.noDocumentsDownloaded, true);
  assert.equal(report.noSourceTextIncluded, true);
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
