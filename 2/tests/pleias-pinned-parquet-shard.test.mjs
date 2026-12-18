import assert from "node:assert/strict";
import test from "node:test";
import {
  createRangeBackedAsyncBuffer,
  inspectPinnedPleiasParquetShard,
  PLEIAS_PINNED_SHARD
} from "../scripts/inspect-pleias-pinned-parquet-shard.mjs";
import { PLEIAS_DATASET_ID, PLEIAS_DATASET_REVISION } from "../scripts/acquire-pleias-common-corpus.mjs";

function response(url, payload, status = 200, headers = {}) {
  const body = payload instanceof Uint8Array ? payload : new TextEncoder().encode(
    typeof payload === "string" ? payload : JSON.stringify(payload)
  );
  const result = new Response(body, { status, headers });
  Object.defineProperty(result, "url", { value: url, configurable: true });
  return result;
}
function fakeMetadata() {
  return {
    metadata: {
      num_rows: 1200,
      row_groups: [
        { num_rows: 1200, total_byte_size: 500000000, columns: [
          { meta_data: { path_in_schema: ["identifier"], total_compressed_size: 1000, statistics: {} } },
          { meta_data: { path_in_schema: ["collection"], total_compressed_size: 1200, statistics: {} } },
          { meta_data: { path_in_schema: ["open_type"], total_compressed_size: 400n, total_uncompressed_size: 700n, statistics: { min_value: "Open Culture" } } },
          { meta_data: { path_in_schema: ["license"], total_compressed_size: 900, statistics: {} } },
          { meta_data: { path_in_schema: ["date"], total_compressed_size: 500, statistics: {} } },
          { meta_data: { path_in_schema: ["title"], total_compressed_size: 300, statistics: {} } },
          { meta_data: { path_in_schema: ["creator"], total_compressed_size: 200, statistics: {} } },
          { meta_data: { path_in_schema: ["language"], total_compressed_size: 600, statistics: {} } },
          { meta_data: { path_in_schema: ["language_type"], total_compressed_size: 100, statistics: {} } },
          { meta_data: { path_in_schema: ["word_count"], total_compressed_size: 50, statistics: {} } },
          { meta_data: { path_in_schema: ["token_count"], total_compressed_size: 50, statistics: {} } },
          { meta_data: { path_in_schema: ["text"], total_compressed_size: 490000000 } }
        ] }
      ]
    },
    schema: { children: [
      ...["identifier", "collection", "open_type", "license", "date", "title", "creator", "language", "language_type", "word_count", "token_count", "text"]
        .map(name => ({ element: { name } }))
    ] }
  };
}

test("DATA-183 refuses metadata scans beyond the pinned shard row count before network", async () => {
  let requests = 0;
  await assert.rejects(inspectPinnedPleiasParquetShard({
    fetchImpl: async () => { requests += 1; throw new Error("unexpected network access"); },
    sampleRowsLimit: 46375
  }), /sampleRowsLimit/u);
  assert.equal(requests, 0);
});

test("DATA-183 reads exact HTTP byte ranges and enforces response integrity", async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return response(url, new Uint8Array([1,2,3,4]), 206, {
      "content-range": "bytes 10-13/1000"
    });
  };
  const file = createRangeBackedAsyncBuffer({
    url: "https://huggingface.co/datasets/PleIAs/common_corpus/resolve/revision/path.parquet",
    byteLength: 1000, fetchImpl
  });
  const data = new Uint8Array(await file.slice(10,14));
  assert.deepEqual([...data], [1,2,3,4]);
  assert.equal(file.requestCount, 1);
  assert.equal(file.transferredBytes, 4);
  assert.equal(calls[0].options.headers.range, "bytes=10-13");
});

test("DATA-183 rejects a server that ignores Range and attempts a full download", async () => {
  const fetchImpl = async url => response(url, new Uint8Array(100), 200);
  const file = createRangeBackedAsyncBuffer({
    url: "https://huggingface.co/file.parquet", byteLength: 1000, fetchImpl
  });
  await assert.rejects(file.slice(0, 10), /no respetó Range/u);
});

test("DATA-183 rejects mismatched Content-Range, non-HTTPS redirect and excess budgets", async () => {
  const wrongRange = createRangeBackedAsyncBuffer({
    url: "https://huggingface.co/file.parquet", byteLength: 100,
    fetchImpl: async url => response(url, new Uint8Array([1,2]), 206, {
      "content-range": "bytes 1-2/100"
    })
  });
  await assert.rejects(wrongRange.slice(0,2), /Content-Range no coincide/u);

  const badHost = createRangeBackedAsyncBuffer({
    url: "https://huggingface.co/file.parquet", byteLength: 100,
    fetchImpl: async url => {
      const result = response(url, new Uint8Array([1,2]), 206, { "content-range": "bytes 0-1/100" });
      Object.defineProperty(result, "url", { value: "https://example.invalid/file.parquet" });
      return result;
    }
  });
  await assert.rejects(badHost.slice(0,2), /host no permitido/u);

  const budget = createRangeBackedAsyncBuffer({
    url: "https://huggingface.co/file.parquet", byteLength: 100,
    maxTotalBytes: 2,
    fetchImpl: async url => response(url, new Uint8Array([1,2]), 206, {
      "content-range": "bytes 0-1/100"
    })
  });
  await budget.slice(0,2);
  await assert.rejects(budget.slice(2,4), /presupuesto total/u);
});

test("DATA-183 resolves the exact pinned shard and reports only schema/row-group metadata", async () => {
  const calls = [];
  const treeUrl = "https://huggingface.co/api/datasets/PleIAs/common_corpus/tree/" +
    PLEIAS_DATASET_REVISION + "/common_corpus_8?recursive=false&expand=true";
  const hubUrl = "https://huggingface.co/api/datasets/PleIAs/common_corpus";
  const fetchImpl = async (input, options = {}) => {
    const url = String(input); calls.push({ url, options });
    if (url === hubUrl) {
      return response(url, { id: PLEIAS_DATASET_ID, sha: PLEIAS_DATASET_REVISION });
    }
    if (url === "https://huggingface.co/datasets/PleIAs/common_corpus/resolve/" +
        PLEIAS_DATASET_REVISION + "/" + PLEIAS_PINNED_SHARD.path) {
      const range = options.headers.range.match(/^bytes=(\d+)-(\d+)$/u);
      const start = Number(range[1]), end = Number(range[2]);
      const bytes = new Uint8Array(end - start + 1);
      return response(url, bytes, 206, {
        "content-range": "bytes " + start + "-" + end + "/" + PLEIAS_PINNED_SHARD.sizeBytes
      });
    }
    return response(url, { error: "unexpected URL" }, 404);
  };
  let sampledOptions;
  const metadataRows = [
    { collection: "LiterarySourceA", open_type: "Open Culture", license: "Public Domain", language: "en", __index_level_0__: 0 },
    { collection: "LiterarySourceB", open_type: "Open Culture", license: "CC BY 4.0", language: "pt", __index_level_0__: 1 },
    { collection: "WebSource", open_type: "OpenWeb", license: "CC BY-NC 4.0", language: "xx", __index_level_0__: 2 }
  ];
  const report = await inspectPinnedPleiasParquetShard({
    fetchImpl,
    metadataReader: async file => {
      await file.slice(100,120);
      return fakeMetadata();
    },
    rowReader: async (file, options) => {
      sampledOptions = options;
      await file.slice(200,230);
      return metadataRows;
    }
  });
  assert.equal(report.sourceFile.path, PLEIAS_PINNED_SHARD.path);
  assert.equal(report.sourceFile.lfsOid, PLEIAS_PINNED_SHARD.lfsOid);
  assert.equal(report.sourceFile.treeSnapshotEvidence.treePaginationComplete, true);
  assert.equal(calls.filter(call => call.url.includes('/tree/')).length, 0);
  assert.equal(report.parquet.rowCount, 1200);
  assert.equal(report.parquet.rowGroupCount, 1);
  assert.equal(report.parquet.requiredColumnsPresent.collection, true);
  assert.equal(report.parquet.requiredColumnsPresent.license, true);
  assert.equal(report.parquet.requiredColumnsPresent.open_type, true);
  assert.equal(report.parquet.selectedColumnMetadata.open_type.compressedBytes, 400);
  assert.equal(report.parquet.selectedColumnMetadata.open_type.uncompressedBytes, 700);
  assert.equal(report.parquet.selectedColumnMetadata.open_type.chunksWithStatistics, 1);
  assert.equal(report.parquet.selectedColumnMetadata.collection.chunksWithStatistics, 0,
    "an empty statistics object must not be reported as usable column statistics");
  assert.equal(report.parquet.metadataColumnsCompressedBytes, 5300);
  assert.deepEqual(sampledOptions.columns, ["identifier", "collection", "open_type", "license", "date", "title", "creator", "language", "language_type", "word_count", "token_count", "__index_level_0__"]);
  assert.equal(sampledOptions.rowStart, 0);
  assert.equal(sampledOptions.rowEnd, 500);
  assert.equal(report.metadataSample.sampleRowCount, 3);
  assert.equal(report.metadataSample.requestedRowCount, 500);
  assert.equal(report.metadataSample.sampleRowEndExclusive, 500);
  assert.equal(report.metadataSample.sourceDataFrameIndex.count, 3);
  assert.equal(report.metadataSample.sourceDataFrameIndex.uniqueCount, 3);
  assert.equal(report.metadataSample.sourceDataFrameIndex.contiguousZeroBased, true);
  assert.equal(report.metadataSample.sourceDataFrameIndex.monotonic, true);
  assert.equal(report.metadataSample.openCultureRows, 2);
  assert.equal(report.metadataSample.openCulturePublicDomainOrCc0Rows, 1);
  assert.equal(report.metadataSample.requestedRowCount, 500);
  assert.equal(report.metadataSample.openCultureAttributionLicenseRows, 1);
  assert.deepEqual(report.metadataSample.languages, { en: 1, pt: 1, xx: 1 });
  assert.deepEqual(report.metadataSample.openCultureCollections, {
    LiterarySourceA: 1, LiterarySourceB: 1
  });
  assert.deepEqual(report.metadataSample.openCultureLanguages, { en: 1, pt: 1 });
  assert.deepEqual(report.metadataSample.openCultureLicenses, {
    "CC BY 4.0": 1, "Public Domain": 1
  });
  assert.deepEqual(report.metadataSample.openCultureSubcollectionLicensePairs, {
    "LiterarySourceA | Public Domain": 1,
    "LiterarySourceB | CC BY 4.0": 1
  });
  assert.equal(report.metadataSample.openCultureRejectedLicenseRows, 0);
  assert.equal(report.metadataSample.sampleRowStart, 0);
  assert.equal(report.metadataSample.samplingStrategy, "first-contiguous-rows-only; not statistically representative");
  assert.equal(report.metadataSample.sourceTextColumnRead, false);
  assert.equal(report.sourceTextColumnRequested, false);
  assert.equal(report.rangeRead.bytesTransferred, 50);
  assert.equal(report.fullShardDownloaded, false);
  assert.equal(report.sourceDocumentsRead, false);
  assert.equal(report.sourceTextIncluded, false);
  assert.equal(JSON.stringify(report).includes("full text"), false);
});

test("DATA-183 reuses the exact path, size and LFS OID from the complete pinned-tree inventory", async () => {
  const hubUrl = "https://huggingface.co/api/datasets/PleIAs/common_corpus";
  const resolveUrl = "https://huggingface.co/datasets/PleIAs/common_corpus/resolve/" +
    PLEIAS_DATASET_REVISION + "/" + PLEIAS_PINNED_SHARD.path;
  const requests = [];
  const fetchImpl = async (input, options = {}) => {
    const url = String(input);
    if (url === hubUrl) {
      return response(url, { id: PLEIAS_DATASET_ID, sha: PLEIAS_DATASET_REVISION });
    }
    if (url === resolveUrl) {
      const match = options.headers.range.match(/^bytes=(\d+)-(\d+)$/u);
      const start = Number(match[1]), end = Number(match[2]);
      requests.push({ url, range: options.headers.range });
      return response(url, new Uint8Array(end - start + 1), 206, {
        "content-range": "bytes " + start + "-" + end + "/" + PLEIAS_PINNED_SHARD.sizeBytes
      });
    }
    throw new Error("unexpected URL " + url);
  };
  const report = await inspectPinnedPleiasParquetShard({
    fetchImpl,
    metadataReader: async file => {
      await file.slice(8, 16);
      return fakeMetadata();
    },
    rowReader: async (file, options) => {
      assert.deepEqual(options.columns, ["identifier", "collection", "open_type", "license", "date", "title", "creator", "language", "language_type", "word_count", "token_count", "__index_level_0__"]);
      assert.equal(options.rowEnd, 2);
      await file.slice(18, 26);
      return [{
        collection: "ArchiveA", open_type: "Open Culture",
        license: "CC0-1.0", language: "ta", __index_level_0__: 0
      }];
    },
    sampleRowsLimit: 2
  });
  assert.equal(report.sourceFile.path, PLEIAS_PINNED_SHARD.path);
  assert.equal(report.sourceFile.sizeBytes, PLEIAS_PINNED_SHARD.sizeBytes);
  assert.equal(report.sourceFile.lfsOid, PLEIAS_PINNED_SHARD.lfsOid);
  assert.equal(report.sourceFile.treeSnapshotEvidence.workflowRunId, 47457211294);
  assert.equal(report.sourceFile.treeSnapshotEvidence.treePaginationComplete, true);
  assert.equal(requests.length, 2);
  assert.equal(requests[0].url, resolveUrl);
  assert.equal(requests[0].range, "bytes=8-15");
  assert.equal(requests[1].range, "bytes=18-25");
  assert.equal(report.metadataSample.openCulturePublicDomainOrCc0Rows, 1);
  assert.equal(report.metadataSample.requestedRowCount, 2);
});
