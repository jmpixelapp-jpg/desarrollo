#!/usr/bin/env node
import { assertExternalCorpusOperationDisabled } from "../../1/scripts/external-corpus-policy.mjs";
import {
  PLEIAS_DATASET_API_URL, PLEIAS_DATASET_ID, PLEIAS_DATASET_REVISION,
  classifyPleiasLicense, mapPleiasLanguage
} from "./acquire-pleias-common-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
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
export const MAX_METADATA_SCAN_ROWS = 46374;
export const DEFAULT_METADATA_SAMPLE_ROWS = 500;
export const PLEIAS_METADATA_SAMPLE_COLUMNS = Object.freeze([
  "identifier", "collection", "open_type", "license", "date",
  "title", "creator", "language", "language_type", "word_count", "token_count",
  "__index_level_0__"
]);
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

function safeMetadataByteCount(value) {
  const number = typeof value === "bigint" ? Number(value) : value;
  return Number.isSafeInteger(number) && number >= 0 ? number : null;
}

function summarizeMetadata(metadata, schema) {
  const columns = Array.isArray(schema?.children)
    ? schema.children.map(child => child?.element?.name ?? child?.name).filter(name => typeof name === "string")
    : [];
  const rowGroups = Array.isArray(metadata?.row_groups) ? metadata.row_groups : [];
  const keyColumns = [...PLEIAS_METADATA_SAMPLE_COLUMNS, "text"];
  const columnStats = Object.create(null);
  for (const name of keyColumns) {
    let chunkCount = 0;
    let statsCount = 0;
    let compressedBytes = 0;
    let uncompressedBytes = 0;
    for (const group of rowGroups) {
      for (const chunk of group.columns ?? []) {
        const meta = chunk.meta_data ?? chunk.metaData ?? {};
        const path = Array.isArray(meta.path_in_schema) ? meta.path_in_schema : [];
        if (path[0] !== name) continue;
        chunkCount += 1;
        const statistics = meta.statistics ?? meta.statistics_data ?? null;
        if (statistics && typeof statistics === "object" && Object.keys(statistics).length > 0) {
          statsCount += 1;
        }
        const compressedSize = safeMetadataByteCount(meta.total_compressed_size);
        const uncompressedSize = safeMetadataByteCount(meta.total_uncompressed_size);
        if (compressedSize !== null) compressedBytes += compressedSize;
        if (uncompressedSize !== null) uncompressedBytes += uncompressedSize;
      }
    }
    columnStats[name] = {
      rowGroupColumnChunks: chunkCount,
      chunksWithStatistics: statsCount,
      compressedBytes,
      uncompressedBytes
    };
  }
  return {
    rowCount: toSafeNumber(metadata.num_rows, "num_rows"),
    rowGroupCount: rowGroups.length,
    schemaColumns: columns,
    requiredColumnsPresent: Object.fromEntries(
      ["identifier", "collection", "open_type", "license", "date", "title", "creator", "language", "text"]
        .map(name => [name, columns.includes(name)])
    ),
    selectedColumnMetadata: columnStats,
    metadataColumnsCompressedBytes: PLEIAS_METADATA_SAMPLE_COLUMNS
      .reduce((sum, name) => sum + (columnStats[name]?.compressedBytes ?? 0), 0),
    metadataColumnsUncompressedBytes: PLEIAS_METADATA_SAMPLE_COLUMNS
      .reduce((sum, name) => sum + (columnStats[name]?.uncompressedBytes ?? 0), 0),
    rowGroups: rowGroups.map((group, index) => ({
      index,
      rowCount: toSafeNumber(group.num_rows, "row group num_rows"),
      uncompressedBytes: safeMetadataByteCount(group.total_byte_size),
      columnChunkCount: Array.isArray(group.columns) ? group.columns.length : 0
    }))
  };
}

export function summarizePleiasMetadataRows(rows, catalog = null) {
  if (!Array.isArray(rows)) throw new TypeError("metadata rows debe ser una lista.");
  const openTypes = Object.create(null);
  const collections = Object.create(null);
  const licenses = Object.create(null);
  const languages = Object.create(null);
  const openCultureCollections = Object.create(null);
  const openCultureLicenses = Object.create(null);
  const openCultureLanguages = Object.create(null);
  const openCultureSubcollectionLicensePairs = Object.create(null);
  const openCultureBaseLanguages = Object.create(null);
  const openCultureUnmappedLanguages = Object.create(null);
  const openCultureExactTags = Object.create(null);
  const openCulturePdByBaseLanguage = Object.create(null);
  const openCulturePdHttpsByBaseLanguage = Object.create(null);
  const openCulturePdOpaqueIdByBaseLanguage = Object.create(null);
  const openCulturePdBySubcollection = Object.create(null);
  const openCultureIdentifierKinds = Object.create(null);
  let openCultureExactTagRows = 0;
  let openCultureBaseFallbackRows = 0;
  let openCultureRows = 0;
  let sourceIdentifierCount = 0;
  let identifierLooksLikeUrlCount = 0;
  let identifierNonUrlCount = 0;
  let identifierMissingCount = 0;
  let titleMissingCount = 0;
  let creatorMissingCount = 0;
  let openCultureUrlIdentifierCount = 0;
  let openCultureNonUrlIdentifierCount = 0;
  let openCultureMissingIdentifierCount = 0;
  let openCultureMissingTitleCount = 0;
  let openCultureMissingCreatorCount = 0;
  let sourceDataFrameIndexCount = 0;
  let sourceDataFrameIndexMissingCount = 0;
  let sourceDataFrameIndexInvalidCount = 0;
  let previousSourceDataFrameIndex = null;
  let sourceDataFrameIndexMonotonic = true;
  let sourceDataFrameIndexMin = null;
  let sourceDataFrameIndexMax = null;
  const sourceDataFrameIndexSet = new Set();
  let openCulturePublicDomainOrCc0Rows = 0;
  let openCultureAttributionLicenseRows = 0;
  let openCultureRejectedLicenseRows = 0;
  let rowsMissingCollection = 0;
  let rowsMissingLicense = 0;
  let rowsMissingLanguage = 0;

  const count = (target, value) => {
    const key = typeof value === "string" && value.trim() ? value.trim() : "(missing)";
    target[key] = (target[key] ?? 0) + 1;
  };

  for (const row of rows) {
    if (!row || typeof row !== "object" || Array.isArray(row)) {
      count(openTypes, "(invalid-row)");
      continue;
    }
    const openTypeValue = row.open_type ?? row["open type"];
    const openType = typeof openTypeValue === "string" ? openTypeValue.trim() : "";
    const collection = typeof row.collection === "string" ? row.collection.trim() : "";
    const licenseText = typeof row.license === "string" ? row.license.trim() : "";
    const language = typeof row.language === "string" ? row.language.trim() : "";
    const identifier = typeof row.identifier === "string" ? row.identifier.trim() : "";
    const title = typeof row.title === "string" ? row.title.trim() : "";
    const creator = typeof row.creator === "string" ? row.creator.trim() : "";
    const sourceIndexValue = row.__index_level_0__;
    const sourceIndex = typeof sourceIndexValue === "bigint"
      ? Number(sourceIndexValue) : sourceIndexValue;
    if (sourceIndexValue === undefined || sourceIndexValue === null) {
      sourceDataFrameIndexMissingCount += 1;
    } else if (!Number.isSafeInteger(sourceIndex) || sourceIndex < 0) {
      sourceDataFrameIndexInvalidCount += 1;
    } else {
      sourceDataFrameIndexCount += 1;
      sourceDataFrameIndexSet.add(sourceIndex);
      sourceDataFrameIndexMin = sourceDataFrameIndexMin === null ? sourceIndex : Math.min(sourceDataFrameIndexMin, sourceIndex);
      sourceDataFrameIndexMax = sourceDataFrameIndexMax === null ? sourceIndex : Math.max(sourceDataFrameIndexMax, sourceIndex);
      if (previousSourceDataFrameIndex !== null && sourceIndex <= previousSourceDataFrameIndex) {
        sourceDataFrameIndexMonotonic = false;
      }
      previousSourceDataFrameIndex = sourceIndex;
    }
    if (identifier) {
      sourceIdentifierCount += 1;
      if (/^https:\/\//iu.test(identifier)) identifierLooksLikeUrlCount += 1;
      else identifierNonUrlCount += 1;
    } else {
      identifierMissingCount += 1;
    }
    if (!title) titleMissingCount += 1;
    if (!creator) creatorMissingCount += 1;
    count(openTypes, openType);
    count(collections, collection);
    count(licenses, licenseText);
    count(languages, language);
    if (!collection) rowsMissingCollection += 1;
    if (!licenseText) rowsMissingLicense += 1;
    if (!language) rowsMissingLanguage += 1;
    if (openType === "Open Culture") {
      openCultureRows += 1;
      count(openCultureCollections, collection);
      count(openCultureLicenses, licenseText);
      count(openCultureLanguages, language);
      const pair = collection + " | " + (licenseText || "(missing)");
      openCultureSubcollectionLicensePairs[pair] =
        (openCultureSubcollectionLicensePairs[pair] ?? 0) + 1;
      if (identifier) {
        let identifierUrl = false;
        try {
          const parsedIdentifier = new URL(identifier);
          identifierUrl = parsedIdentifier.protocol === "https:" &&
            Boolean(parsedIdentifier.hostname) && !parsedIdentifier.username && !parsedIdentifier.password;
        } catch {
          identifierUrl = false;
        }
        if (identifierUrl) openCultureUrlIdentifierCount += 1;
        else openCultureNonUrlIdentifierCount += 1;
      } else {
        openCultureMissingIdentifierCount += 1;
      }
      if (!title) openCultureMissingTitleCount += 1;
      if (!creator) openCultureMissingCreatorCount += 1;
      let mappedBaseLanguage = null;
      if (catalog && language) {
        const mapped = mapPleiasLanguage(language, catalog);
        if (mapped) {
          mappedBaseLanguage = mapped.baseLanguage;
          openCultureBaseLanguages[mapped.baseLanguage] =
            (openCultureBaseLanguages[mapped.baseLanguage] ?? 0) + 1;
          if (mapped.languageTagWasExact) {
            openCultureExactTagRows += 1;
            openCultureExactTags[mapped.languageTag] =
              (openCultureExactTags[mapped.languageTag] ?? 0) + 1;
          } else {
            openCultureBaseFallbackRows += 1;
          }
        } else {
          count(openCultureUnmappedLanguages, language);
        }
      }
      const acceptedPdLicense = classifyPleiasLicense(licenseText);
      if (acceptedPdLicense.accepted) {
        openCulturePublicDomainOrCc0Rows += 1;
        count(openCulturePdBySubcollection, collection);
        if (mappedBaseLanguage) {
          count(openCulturePdByBaseLanguage, mappedBaseLanguage);
        }
        let identifierKind = "opaque";
        if (identifier) {
          try {
            const parsed = new URL(identifier);
            if (parsed.protocol === "https:" && parsed.hostname &&
                !parsed.username && !parsed.password) {
              identifierKind = "https-url";
            } else if (/^urn:/iu.test(identifier)) {
              identifierKind = "urn";
            }
          } catch {
            if (/^urn:/iu.test(identifier)) identifierKind = "urn";
            else if (/^10\.\d{4,9}\//u.test(identifier)) identifierKind = "doi";
            else if (/^(?:97[89])?\d{9}[\dXx]$/u.test(identifier.replace(/[-\s]/gu, ""))) identifierKind = "isbn";
            else if (/^[0-9a-f]{8}-[0-9a-f-]{27,}$/iu.test(identifier)) identifierKind = "uuid";
          }
        } else {
          identifierKind = "missing";
        }
        count(openCultureIdentifierKinds, identifierKind);
        if (mappedBaseLanguage) {
          count(identifierKind === "https-url" ? openCulturePdHttpsByBaseLanguage : openCulturePdOpaqueIdByBaseLanguage, mappedBaseLanguage);
        }
      } else {
        const withAttribution = classifyPleiasLicense(licenseText, { allowAttribution: true });
        if (withAttribution.accepted && withAttribution.attributionRequired) {
          openCultureAttributionLicenseRows += 1;
        } else {
          openCultureRejectedLicenseRows += 1;
        }
      }
    }
  }

  const sortCounts = value => Object.fromEntries(
    Object.entries(value).sort(([left], [right]) => left.localeCompare(right))
  );
  return {
    sampleRowCount: rows.length,
    sampleRowStart: 0,
    samplingStrategy: "first-contiguous-rows-only; not statistically representative",
    columnsRead: [...PLEIAS_METADATA_SAMPLE_COLUMNS],
    sourceIdentifierCount,
    identifierLooksLikeUrlCount,
    identifierNonUrlCount,
    identifierMissingCount,
    titleMissingCount,
    creatorMissingCount,
    openCultureUrlIdentifierCount,
    openCultureNonUrlIdentifierCount,
    openCultureMissingIdentifierCount,
    openCultureMissingTitleCount,
    openCultureMissingCreatorCount,
    sourceDataFrameIndex: {
      count: sourceDataFrameIndexCount,
      missingCount: sourceDataFrameIndexMissingCount,
      invalidCount: sourceDataFrameIndexInvalidCount,
      uniqueCount: sourceDataFrameIndexSet.size,
      min: sourceDataFrameIndexMin,
      max: sourceDataFrameIndexMax,
      monotonic: sourceDataFrameIndexMonotonic,
      contiguousZeroBased: sourceDataFrameIndexSet.size === rows.length &&
        sourceDataFrameIndexMin === 0 && sourceDataFrameIndexMax === rows.length - 1
    },
    parquetFileRowPositions: {
      start: 0,
      endExclusive: rows.length,
      completeForPinnedShard: rows.length === 46374
    },
    sourceTextColumnRead: false,
    openCultureRows,
    openCulturePublicDomainOrCc0Rows,
    openCultureAttributionLicenseRows,
    openCultureRejectedLicenseRows,
    openCultureCollections: sortCounts(openCultureCollections),
    openCultureLicenses: sortCounts(openCultureLicenses),
    openCultureLanguages: sortCounts(openCultureLanguages),
    openCultureSubcollectionLicensePairs: sortCounts(openCultureSubcollectionLicensePairs),
    openCulturePdByBaseLanguage: sortCounts(openCulturePdByBaseLanguage),
    openCulturePdHttpsByBaseLanguage: sortCounts(openCulturePdHttpsByBaseLanguage),
    openCulturePdOpaqueIdByBaseLanguage: sortCounts(openCulturePdOpaqueIdByBaseLanguage),
    openCulturePdBySubcollection: sortCounts(openCulturePdBySubcollection),
    openCultureIdentifierKinds: sortCounts(openCultureIdentifierKinds),
    targetLanguageCatalog: catalog ? {
      baseLanguageCount: catalog.baseLanguageCount,
      targetVariantCount: catalog.targetVariantCount,
      representedBaseLanguageCount: Object.keys(openCultureBaseLanguages).length,
      representedBaseLanguages: sortCounts(openCultureBaseLanguages),
      missingBaseLanguages: [...catalog.packages.keys()].filter(code => !(code in openCultureBaseLanguages)),
      exactTagCount: Object.keys(openCultureExactTags).length,
      exactTagRows: openCultureExactTagRows,
      baseFallbackRows: openCultureBaseFallbackRows,
      representedExactTags: sortCounts(openCultureExactTags),
      unmappedLanguageNames: sortCounts(openCultureUnmappedLanguages),
      regionalVariantsInferred: false
    } : null,
    rowsMissingCollection,
    rowsMissingLicense,
    rowsMissingLanguage,
    openTypes: sortCounts(openTypes),
    collections: sortCounts(collections),
    licenses: sortCounts(licenses),
    languages: sortCounts(languages)
  };
}

export async function inspectPinnedPleiasParquetShard({
  fetchImpl = globalThis.fetch,
  metadataReader,
  rowReader,
  sampleRowsLimit = DEFAULT_METADATA_SAMPLE_ROWS
} = {}) {
  if (!Number.isSafeInteger(sampleRowsLimit) || sampleRowsLimit < 1 ||
      sampleRowsLimit > MAX_METADATA_SCAN_ROWS) {
    throw new RangeError("sampleRowsLimit debe estar entre 1 y " + MAX_METADATA_SCAN_ROWS + ".");
  }
  const hubUrl = PLEIAS_DATASET_API_URL;
  const hub = await getJson(fetchImpl, hubUrl, "huggingface.co", 2 * 1024 * 1024);
  if (hub.parsed.id !== PLEIAS_DATASET_ID || hub.parsed.sha !== PLEIAS_DATASET_REVISION) {
    fail("el SHA actual del Hub no coincide con la revisión fijada.");
  }
  const fileMetadata = {
    ...PLEIAS_PINNED_SHARD,
    treeSnapshotEvidence: {
      workflowRunId: 47457211294,
      verifiedCommit: "611b4f6784aef5b4f8b95c0efacc057f744cc843",
      treePaginationComplete: true,
      treePages: 201,
      totalParquetFiles: 10000,
      totalParquetBytes: 4489486652558
    }
  };
  const url = PLEIAS_SHARD_RESOLVE_BASE + PLEIAS_PINNED_SHARD.path;
  const file = createRangeBackedAsyncBuffer({
    url, byteLength: PLEIAS_PINNED_SHARD.sizeBytes, fetchImpl
  });
  let parsed;
  let parquetReadObjects = null;
  if (metadataReader || rowReader) {
    if (!metadataReader || !rowReader) {
      const library = await import("hyparquet");
      parquetReadObjects = library.parquetReadObjects;
      if (!metadataReader) {
        const metadata = await library.parquetMetadataAsync(file);
        parsed = { metadata, schema: library.parquetSchema(metadata) };
      } else {
        parsed = await metadataReader(file);
      }
    } else {
      parsed = await metadataReader(file);
    }
  } else {
    const library = await import("hyparquet");
    parquetReadObjects = library.parquetReadObjects;
    const metadata = await library.parquetMetadataAsync(file);
    parsed = { metadata, schema: library.parquetSchema(metadata) };
  }
  if (!parsed || !parsed.metadata || !parsed.schema) {
    fail("el lector Parquet no devolvió metadatos y esquema válidos.");
  }
  const summary = summarizeMetadata(parsed.metadata, parsed.schema);
  if (!Number.isSafeInteger(summary.rowCount) || summary.rowCount < 1 ||
      summary.rowGroupCount < 1 || summary.schemaColumns.length === 0) {
    fail("el pie Parquet no contiene filas, grupos o esquema utilizables.");
  }
  for (const required of ["collection", "open_type", "license", "language"]) {
    if (!summary.requiredColumnsPresent[required]) {
      fail("falta la columna requerida para el prefiltrado de derechos/idioma: " + required + ".");
    }
  }
  const requestedRows = Math.min(sampleRowsLimit, summary.rowCount);
  const selectedRowReader = rowReader ?? (async (rangeFile, options) =>
    parquetReadObjects({ file: rangeFile, ...options })
  );
  const metadataRows = await selectedRowReader(file, {
    columns: [...PLEIAS_METADATA_SAMPLE_COLUMNS],
    rowStart: 0,
    rowEnd: requestedRows,
    includeRowIndex: true
  });
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const metadataSample = summarizePleiasMetadataRows(metadataRows, catalog);
  if (metadataSample.sampleRowCount > requestedRows) {
    fail("el lector devolvió más filas de las solicitadas.");
  }
  metadataSample.requestedRowCount = requestedRows;
  metadataSample.sampleRowEndExclusive = requestedRows;
  if (requestedRows === summary.rowCount && metadataSample.sampleRowCount === summary.rowCount) {
    metadataSample.samplingStrategy = "complete-pinned-shard-metadata-scan";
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
      treeSnapshotEvidence: fileMetadata.treeSnapshotEvidence,
      resolveUrlRevisionPinned: true
    },
    parquet: summary,
    metadataSample,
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
    sourceTextColumnRequested: false,
    data30InventoryEffect: "none",
    coverageStatus: "incomplete",
    nextDecision: metadataSample.openCulturePublicDomainOrCc0Rows > 0
      ? "plan exact-row extraction only after verifying full-shard SHA-256 and a bounded row-group reader"
      : "select another pinned shard; no OpenCulture PD/CC0 metadata rows were present in the bounded sample"
  };
}

export async function main(argv = process.argv.slice(2)) {
  const allMetadataRows = argv.includes("--all-metadata-rows");
  const report = await inspectPinnedPleiasParquetShard({
    sampleRowsLimit: allMetadataRows ? MAX_METADATA_SCAN_ROWS : DEFAULT_METADATA_SAMPLE_ROWS
  });
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  return 0;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv.slice(2).some(argument => argument === "--help" || argument === "-h")) {
    assertExternalCorpusOperationDisabled("inspect-pleias-pinned-parquet-shard.mjs");
  }
  try { process.exitCode = await main(); }
  catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  }
}
