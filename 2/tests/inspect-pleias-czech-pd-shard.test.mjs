import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import {
  CZECH_PD_METADATA_COLUMNS,
  inspectCzechPdShard,
  summarizeCzechPdMetadataRows,
  verifyPinnedCzechPdBytes
} from "../scripts/inspect-pleias-czech-pd-shard.mjs";

const sampleRows = [
  { identifier: "book-1", creator: "Autor A", title: "Dílo", publication_date: 1870,
    language: "Czech", language_code: "cs", word_count: 1200, character_count: 7000 },
  { identifier: "book-2", creator: "", title: "Druhé dílo", publication_date: 1884,
    language: "Czech", language_code: "cs", word_count: 800, character_count: 5000 },
  { identifier: "", creator: "Autor C", title: "", publication_date: null,
    language: "Czech", language_code: "cs", word_count: null, character_count: null }
];

test("Czech-PD metadata summary reports missing provenance and the publication cutoff", () => {
  const report = summarizeCzechPdMetadataRows(sampleRows);
  assert.equal(report.sampleRowCount, 3);
  assert.equal(report.rowsBefore1884, 1);
  assert.equal(report.rowsAtOrAfter1884, 1);
  assert.equal(report.invalidOrMissingPublicationDate, 1);
  assert.equal(report.missingIdentifierCount, 1);
  assert.equal(report.missingTitleCount, 1);
  assert.equal(report.missingCreatorCount, 1);
  assert.deepEqual(report.languageCodes, { cs: 3 });
  assert.equal(report.wordCountKnownRows, 2);
  assert.equal(report.sampledWordCountTotal, 2000);
  assert.equal(report.characterCountKnownRows, 2);
  assert.equal(report.sampledCharacterCountTotal, 12000);
});

test("Czech-PD publication year parser accepts numeric and ISO-like dates but quarantines ambiguous values", () => {
  const report = summarizeCzechPdMetadataRows([
    { publication_date: 1883 },
    { publication_date: "1882" },
    { publication_date: "1879-04-12" },
    { publication_date: "1884-01-01T00:00:00Z" },
    { publication_date: null },
    { publication_date: "unknown" },
    { publication_date: "" }
  ]);
  assert.equal(report.rowsBefore1884, 3);
  assert.equal(report.rowsAtOrAfter1884, 1);
  assert.equal(report.invalidOrMissingPublicationDate, 3);
  assert.equal(report.publicationYearMin, 1879);
  assert.equal(report.publicationYearMax, 1884);
});

test("Czech-PD integrity verifier pins both byte length and SHA-256", () => {
  const bytes = Buffer.from("small deterministic parquet fixture");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  assert.deepEqual(verifyPinnedCzechPdBytes(bytes, {
    expectedSizeBytes: bytes.length, expectedSha256: sha256
  }), { sizeBytes: bytes.length, sha256 });
  assert.throws(() => verifyPinnedCzechPdBytes(bytes, {
    expectedSizeBytes: bytes.length + 1, expectedSha256: sha256
  }), /tamaño del shard/u);
  assert.throws(() => verifyPinnedCzechPdBytes(bytes, {
    expectedSizeBytes: bytes.length, expectedSha256: "0".repeat(64)
  }), /SHA-256/u);
});

test("Czech-PD inspector pins immutable URL and requests metadata columns only", async () => {
  const bytes = Buffer.from("test shard");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  let requestedUrl = "";
  let requestedOptions;
  const report = await inspectCzechPdShard({
    expectedSizeBytes: bytes.length,
    expectedSha256: sha256,
    sampleRows: 2,
    fetchImpl: async url => {
      requestedUrl = String(url);
      return new Response(bytes, { status: 200, headers: { "content-length": String(bytes.length) } });
    },
    metadataReader: async () => ({
      metadata: { num_rows: 2, row_groups: [{}] },
      schemaColumns: [...CZECH_PD_METADATA_COLUMNS, "text"]
    }),
    rowReader: async (file, options) => {
      requestedOptions = options;
      assert.equal(file.byteLength, bytes.length);
      return sampleRows.slice(0, 2);
    }
  });
  assert.match(requestedUrl, /2733b9834c9a26131b2a1a3003c2d5022e0c2ace/u);
  assert.deepEqual(requestedOptions.columns, [...CZECH_PD_METADATA_COLUMNS]);
  assert.equal(report.parquet.textColumnRequested, false);
  assert.equal(report.artifactContainsTextColumn, true);
  assert.equal(report.wholeShardBytesDownloadedForIntegrity, true);
  assert.equal(report.sourceTextColumnDecoded, false);
  assert.equal(report.sourceTextRead, false);
  assert.equal(report.fullTextPersisted, false);
  assert.equal(report.trainingAdmission, "not-admitted; metadata inspection only");
  assert.equal(report.metadataSample.rowsBefore1884, 1);
});

test("Czech-PD inspector cancels an oversized streamed response before copying the offending chunk", async () => {
  let cancelled = false;
  let offendingChunkCopied = false;
  const chunks = [
    new Uint8Array(6 * 1024 * 1024),
    new Uint8Array(4 * 1024 * 1024)
  ];
  let index = 0;
  const body = {
    getReader() {
      return {
        async read() {
          if (index >= chunks.length) return { done: true };
          return { done: false, value: chunks[index++] };
        },
        async cancel() { cancelled = true; },
        releaseLock() {}
      };
    }
  };
  const originalFrom = Buffer.from;
  Buffer.from = function(value, ...args) {
    if (value === chunks[1]) offendingChunkCopied = true;
    return originalFrom.call(Buffer, value, ...args);
  };
  try {
    await assert.rejects(inspectCzechPdShard({
      fetchImpl: async () => ({
        ok: true, status: 200, url: "https://huggingface.co/file",
        headers: { get: () => null }, body
      })
    }), /supera el límite de bytes/u);
  } finally {
    Buffer.from = originalFrom;
  }
  assert.equal(cancelled, true);
  assert.equal(offendingChunkCopied, false, "the over-limit chunk must be rejected before Buffer.from copies it");
});

test("Czech-PD inspector rejects mutable revisions before any network request", async () => {
  let networkCalled = false;
  await assert.rejects(inspectCzechPdShard({
    revision: "main",
    fetchImpl: async () => { networkCalled = true; throw new Error("network should not run"); }
  }), /revisión.*inmutable/u);
  assert.equal(networkCalled, false);
});

test("Czech-PD inspector rejects unexpected host redirects and oversized samples", async () => {
  await assert.rejects(inspectCzechPdShard({
    sampleRows: 2001,
    fetchImpl: async () => { throw new Error("network should not run"); }
  }), /sampleRows/u);
  const bytes = Buffer.from("test");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  await assert.rejects(inspectCzechPdShard({
    expectedSizeBytes: bytes.length, expectedSha256: sha256,
    fetchImpl: async () => {
      const response = new Response(bytes, { status: 200 });
      Object.defineProperty(response, "url", { value: "https://example.invalid/file.parquet" });
      return response;
    }
  }), /hosts oficiales/u);
});
