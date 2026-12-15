#!/usr/bin/env node
/**
 * DATA-30 bounded metadata inspection for the small Czech-PD Parquet shard.
 * Downloads the complete pinned 7.94 MB Parquet shard into memory to verify its
 * whole-file SHA-256. The shard contains text bytes; the parser never selects
 * or decodes the text column, never persists the shard, and never admits rows.
 */
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const CZECH_PD_SOURCE = Object.freeze({
  datasetId: "PleIAs/Czech-PD",
  revision: "2733b9834c9a26131b2a1a3003c2d5022e0c2ace",
  path: "czech_pd_2.parquet",
  sizeBytes: 7944925,
  sha256: "7b263f8031155ce33b02d4f01ec8e2c4705ef7c63d9065b09b9241d4162a2991",
  licenseBasis: "dataset-card-public-domain-claim; publication cutoff before 1884",
  sourceUrl: "https://huggingface.co/datasets/PleIAs/Czech-PD"
});
export const CZECH_PD_METADATA_COLUMNS = Object.freeze([
  "identifier", "creator", "title", "publication_date",
  "language", "language_code", "word_count", "character_count"
]);
export const CZECH_PD_MAX_BYTES = 9 * 1024 * 1024;
export const CZECH_PD_DEFAULT_SAMPLE_ROWS = 100;

function fail(message) {
  throw new Error("DATA-30 Czech-PD metadata probe: " + message);
}
function countBy(values) {
  const result = Object.create(null);
  for (const value of values) {
    const key = typeof value === "string" && value.trim() ? value.trim() : "(missing)";
    result[key] = (result[key] ?? 0) + 1;
  }
  return Object.fromEntries(Object.entries(result).sort(([a], [b]) => a.localeCompare(b)));
}
function safeText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function publicationYear(value) {
  if (typeof value === "number") {
    return Number.isInteger(value) && value > 0 && value < 3000 ? value : null;
  }
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  if (!normalized) return null;
  const match = /^(\\d{4})(?:$|[-/T])/u.exec(normalized);
  if (!match) return null;
  const year = Number(match[1]);
  return year > 0 && year < 3000 ? year : null;
}

async function readResponseBodyBounded(response, maxBytes) {
  const reader = response.body?.getReader?.();
  if (!reader) fail("la respuesta no expone un stream legible; se rechaza para evitar una lectura sin límite.");
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunkLength = value?.byteLength;
      if (!Number.isSafeInteger(chunkLength) || chunkLength < 0 || total + chunkLength > maxBytes) {
        await reader.cancel("DATA-30 bounded download limit exceeded").catch(() => {});
        fail("el cuerpo descargado supera el límite de bytes.");
      }
      total += chunkLength;
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock?.();
  }
  return Buffer.concat(chunks, total);
}

export function verifyPinnedCzechPdBytes(bytes, {
  expectedSizeBytes = CZECH_PD_SOURCE.sizeBytes,
  expectedSha256 = CZECH_PD_SOURCE.sha256
} = {}) {
  const buffer = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes ?? []);
  if (buffer.byteLength !== expectedSizeBytes) {
    fail("tamaño del shard distinto del tamaño fijado; recibido " + buffer.byteLength + ".");
  }
  const sha256 = createHash("sha256").update(buffer).digest("hex");
  if (sha256 !== expectedSha256) fail("SHA-256 del shard no coincide con el artefacto fijado.");
  return Object.freeze({ sizeBytes: buffer.byteLength, sha256 });
}

export function summarizeCzechPdMetadataRows(rows) {
  if (!Array.isArray(rows)) throw new TypeError("rows debe ser una lista.");
  const years = [];
  const invalidYears = [];
  const missingIdentifiers = [];
  const missingTitles = [];
  const missingCreators = [];
  const languages = [];
  const languageCodes = [];
  let rowsBefore1884 = 0;
  let rowsAtOrAfter1884 = 0;
  let wordCountTotal = 0;
  let wordCountKnown = 0;
  let characterCountTotal = 0;
  let characterCountKnown = 0;
  for (const row of rows) {
    if (!row || typeof row !== "object" || Array.isArray(row)) continue;
    const year = publicationYear(row.publication_date);
    if (year !== null) {
      years.push(year);
      if (year < 1884) rowsBefore1884 += 1;
      else rowsAtOrAfter1884 += 1;
    } else invalidYears.push(true);
    if (!safeText(row.identifier)) missingIdentifiers.push(true);
    if (!safeText(row.title)) missingTitles.push(true);
    if (!safeText(row.creator)) missingCreators.push(true);
    languages.push(safeText(row.language));
    languageCodes.push(safeText(row.language_code));
    const words = row.word_count === null || row.word_count === undefined || row.word_count === ""
      ? Number.NaN : Number(row.word_count);
    if (Number.isSafeInteger(words) && words >= 0) {
      wordCountTotal += words;
      wordCountKnown += 1;
    }
    const characters = row.character_count === null || row.character_count === undefined || row.character_count === ""
      ? Number.NaN : Number(row.character_count);
    if (Number.isSafeInteger(characters) && characters >= 0) {
      characterCountTotal += characters;
      characterCountKnown += 1;
    }
  }
  return {
    sampleRowCount: rows.length,
    rowsBefore1884,
    rowsAtOrAfter1884,
    invalidOrMissingPublicationDate: invalidYears.length,
    publicationYearMin: years.length ? Math.min(...years) : null,
    publicationYearMax: years.length ? Math.max(...years) : null,
    missingIdentifierCount: missingIdentifiers.length,
    missingTitleCount: missingTitles.length,
    missingCreatorCount: missingCreators.length,
    languages: countBy(languages),
    languageCodes: countBy(languageCodes),
    wordCountKnownRows: wordCountKnown,
    sampledWordCountTotal: wordCountTotal,
    characterCountKnownRows: characterCountKnown,
    sampledCharacterCountTotal: characterCountTotal,
    samplingStrategy: "first-contiguous-rows-only; not statistically representative"
  };
}

export async function inspectCzechPdShard({
  fetchImpl = globalThis.fetch,
  metadataReader,
  rowReader,
  sampleRows = CZECH_PD_DEFAULT_SAMPLE_ROWS,
  expectedSizeBytes = CZECH_PD_SOURCE.sizeBytes,
  expectedSha256 = CZECH_PD_SOURCE.sha256,
  revision = CZECH_PD_SOURCE.revision
} = {}) {
  if (revision !== CZECH_PD_SOURCE.revision) {
    fail("la revisión debe coincidir exactamente con el commit inmutable fijado.");
  }
  if (!Number.isSafeInteger(sampleRows) || sampleRows < 1 || sampleRows > 2000) {
    throw new RangeError("sampleRows debe estar entre 1 y 2000.");
  }
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl debe ser una función.");
  const url = "https://huggingface.co/datasets/" + CZECH_PD_SOURCE.datasetId +
    "/resolve/" + revision + "/" + CZECH_PD_SOURCE.path;
  const response = await fetchImpl(url, {
    headers: { accept: "application/octet-stream", "user-agent": "DATA-30-CzechPD-MetadataProbe/1.0" },
    redirect: "follow",
    signal: AbortSignal.timeout(90_000)
  });
  if (!response.ok) fail("HTTP " + response.status + " al descargar el shard fijado.");
  const finalUrl = new URL(response.url || url);
  if (finalUrl.protocol !== "https:" ||
      !(finalUrl.hostname === "huggingface.co" || finalUrl.hostname.endsWith(".huggingface.co") ||
        finalUrl.hostname.endsWith(".hf.co") ||
        finalUrl.hostname.endsWith(".xethub.hf.co"))) {
    fail("la descarga redirigió fuera de los hosts oficiales permitidos.");
  }
  const declaredLength = Number(response.headers?.get?.("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > CZECH_PD_MAX_BYTES) {
    fail("Content-Length supera el límite de descarga.");
  }
  const bytes = await readResponseBodyBounded(response, CZECH_PD_MAX_BYTES);
  const integrity = verifyPinnedCzechPdBytes(bytes, { expectedSizeBytes, expectedSha256 });
  const file = {
    byteLength: bytes.byteLength,
    slice(start, end = bytes.byteLength) {
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
          start < 0 || end < start || end > bytes.byteLength) throw new RangeError("rango Parquet inválido.");
      return bytes.buffer.slice(bytes.byteOffset + start, bytes.byteOffset + end);
    }
  };
  let metadata;
  let schemaColumns;
  let selectedRowReader = rowReader;
  if (metadataReader && rowReader) {
    const parsed = await metadataReader(file);
    metadata = parsed?.metadata;
    schemaColumns = parsed?.schemaColumns;
  } else {
    const library = await import("hyparquet");
    metadata = await library.parquetMetadataAsync(file);
    const schema = library.parquetSchema(metadata);
    schemaColumns = Array.isArray(schema?.children)
      ? schema.children.map(item => item?.element?.name ?? item?.name).filter(name => typeof name === "string")
      : [];
    selectedRowReader ??= (rangeFile, options) => library.parquetReadObjects({ file: rangeFile, ...options });
  }
  if (!metadata || !Array.isArray(schemaColumns)) fail("no se pudieron leer metadatos/esquema Parquet.");
  const rowCount = Number(metadata.num_rows);
  if (!Number.isSafeInteger(rowCount) || rowCount < 1) fail("el shard no declara filas válidas.");
  for (const column of [...CZECH_PD_METADATA_COLUMNS, "text"]) {
    if (!schemaColumns.includes(column)) fail("falta la columna esperada: " + column + ".");
  }
  const columns = [...CZECH_PD_METADATA_COLUMNS];
  const requestedRows = Math.min(sampleRows, rowCount);
  const rows = selectedRowReader
    ? await selectedRowReader(file, { columns, rowStart: 0, rowEnd: requestedRows })
    : [];
  const summary = summarizeCzechPdMetadataRows(rows);
  if (summary.sampleRowCount > requestedRows) fail("el lector devolvió más filas de las solicitadas.");
  return {
    reportId: "DATA30-CZECH-PD-BOUNDED-METADATA-INSPECTION",
    dataset: { ...CZECH_PD_SOURCE, revision },
    artifactIntegrity: integrity,
    parquet: { rowCount, rowGroupCount: Array.isArray(metadata.row_groups) ? metadata.row_groups.length : null,
      schemaColumns, textColumnRequested: false, requestedColumns: columns },
    metadataSample: { ...summary, requestedRows },
    artifactContainsTextColumn: true,
    wholeShardBytesDownloadedForIntegrity: true,
    sourceTextColumnDecoded: false,
    sourceTextRead: false,
    fullTextPersisted: false,
    fullShardPersisted: false,
    trainingAdmission: "not-admitted; metadata inspection only",
    coverageEffect: "none",
    nextGate: "review sampled identifiers/titles and per-work rights evidence; then design separately gated text extraction"
  };
}

export async function main(argv = process.argv.slice(2)) {
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write("Usage: node scripts/inspect-pleias-czech-pd-shard.mjs [--sample-rows=100]\n");
    return 0;
  }
  const sampleArgument = argv.find(value => value.startsWith("--sample-rows="));
  const sampleRows = sampleArgument ? Number(sampleArgument.slice("--sample-rows=".length)) : undefined;
  const report = await inspectCzechPdShard({ ...(sampleRows === undefined ? {} : { sampleRows }) });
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
