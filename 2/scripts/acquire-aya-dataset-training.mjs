#!/usr/bin/env node
/** DATA-184: pinned Aya instruction-pair intake; user identifiers/demographics are never read or persisted. */
import { createHash } from "node:crypto";
import { lstat, mkdir, realpath, writeFile } from "node:fs/promises";
import { dirname, resolve, relative, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import {
  PRIVATE_ROOT, parseAyaDatasetRows, prepareExternalTrainingRecords
} from "./prepare-external-training-corpus.mjs";
import { assertArea2ExternalDatasetAllowed } from "./external-training-source-policy.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

export const AYA_REVISION = "476abc28e9c61b77c600bd5239a3d007c583887d";
export const AYA_TRAIN_FILE = "data/train-00000-of-00001.parquet";
export const AYA_TRAIN_FILE_BYTES = 137195800;
export const AYA_TRAIN_FILE_SHA256 = "51baa85043b569ba117f41516b32d1b0e4e2647fb203a08933f98a556fb1fb06";
export const AYA_TRAIN_ROWS = 202362;
export const AYA_DOWNLOAD_URL =
  "https://huggingface.co/datasets/CohereLabs/aya_dataset/resolve/" +
  AYA_REVISION + "/" + AYA_TRAIN_FILE;
export const AYA_SOURCE_PAGE =
  "https://huggingface.co/datasets/CohereLabs/aya_dataset/tree/" +
  AYA_REVISION + "/data";

const HERE = dirname(fileURLToPath(import.meta.url));
const USER_AGENT = "MotorLiterario-DATA-184-Aya-Intake/1.0";
const MAX_DOWNLOAD_BYTES = 150 * 1024 * 1024;
const REQUIRED_COLUMNS = Object.freeze([
  "inputs", "targets", "language", "language_code", "annotation_type"
]);
const ALLOWED_DOWNLOAD_HOST = hostname =>
  hostname === "huggingface.co" || hostname.endsWith(".huggingface.co") ||
  hostname === "hf.co" || hostname.endsWith(".hf.co");

const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const within = (root, candidate) => {
  const value = relative(root, candidate);
  return value === "" || (value !== ".." && !value.startsWith(".." + sep) && !isAbsolute(value));
};
const fail = message => { throw new Error("DATA-184 Aya intake: " + message); };

async function ensurePrivateDirectory(path) {
  await mkdir(path, { recursive: true, mode: 0o700 });
  const info = await lstat(path);
  if (info.isSymbolicLink() || !info.isDirectory()) fail("el destino privado no es un directorio real.");
  const canonical = await realpath(path);
  const root = await realpath(PRIVATE_ROOT);
  if (!within(root, canonical)) fail("el destino resuelve fuera del almacenamiento privado.");
  return canonical;
}

async function writePrivate(path, content) {
  try {
    const info = await lstat(path);
    if (info.isSymbolicLink() || !info.isFile()) fail("el archivo privado existente no es regular.");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  await writeFile(path, content, { encoding: "utf8", mode: 0o600 });
}

export async function downloadPinnedAyaParquet({ fetchImpl = globalThis.fetch } = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl debe ser una función.");
  const response = await fetchImpl(AYA_DOWNLOAD_URL, {
    redirect: "follow",
    headers: { accept: "application/octet-stream", "user-agent": USER_AGENT },
    signal: AbortSignal.timeout(180000)
  });
  if (!response.ok) fail("la descarga fijada devolvió HTTP " + response.status + ".");
  const finalUrl = new URL(response.url || AYA_DOWNLOAD_URL);
  if (finalUrl.protocol !== "https:" || !ALLOWED_DOWNLOAD_HOST(finalUrl.hostname)) {
    fail("la descarga redirigió a un host no permitido.");
  }
  const declaredLengthHeader = response.headers?.get?.("content-length");
  const declaredLength = declaredLengthHeader === null || declaredLengthHeader === undefined
    ? null : Number(declaredLengthHeader);
  if (declaredLength !== null &&
      (!Number.isSafeInteger(declaredLength) || declaredLength !== AYA_TRAIN_FILE_BYTES)) {
    fail("Content-Length no coincide con el tamaño del archivo fijado.");
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!bytes.length || bytes.length > MAX_DOWNLOAD_BYTES) fail("el Parquet está vacío o excede el límite de descarga.");
  if (bytes.length !== AYA_TRAIN_FILE_BYTES) fail("el tamaño real del Parquet no coincide con el pin.");
  const actualHash = sha256(bytes);
  if (actualHash !== AYA_TRAIN_FILE_SHA256) fail("SHA-256 del Parquet no coincide con la revisión fijada.");
  return { bytes, finalHost: finalUrl.hostname, sha256: actualHash };
}

function createMemoryParquetFile(bytes) {
  return {
    byteLength: bytes.byteLength,
    slice(start, end = bytes.byteLength) {
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
          start < 0 || end < start || end > bytes.byteLength) {
        throw new RangeError("Rango de lectura Parquet fuera de límites.");
      }
      return bytes.buffer.slice(bytes.byteOffset + start, bytes.byteOffset + end);
    }
  };
}

export async function readPinnedAyaTrainingRows(bytes, { parquetLibrary = null } = {}) {
  if (!Buffer.isBuffer(bytes) || bytes.length !== AYA_TRAIN_FILE_BYTES ||
      sha256(bytes) !== AYA_TRAIN_FILE_SHA256) {
    fail("el lector solo acepta el archivo Parquet con tamaño y SHA-256 fijados.");
  }
  const library = parquetLibrary ?? await import("hyparquet");
  const file = createMemoryParquetFile(bytes);
  const metadata = await library.parquetMetadataAsync(file);
  const rowCount = typeof metadata.num_rows === "bigint" ? Number(metadata.num_rows) : metadata.num_rows;
  if (!Number.isSafeInteger(rowCount) || rowCount !== AYA_TRAIN_ROWS) {
    fail("el número de filas del Parquet no coincide con el manifiesto de la revisión.");
  }
  const schema = library.parquetSchema(metadata);
  const columns = Array.isArray(schema?.children)
    ? schema.children.map(child => child?.element?.name ?? child?.name).filter(name => typeof name === "string")
    : [];
  for (const name of REQUIRED_COLUMNS) if (!columns.includes(name)) {
    fail("falta la columna requerida " + name + " en el Parquet fijado.");
  }
  // user_id and the separate demographics configuration are deliberately not projected.
  const rows = await library.parquetReadObjects({
    file, columns: [...REQUIRED_COLUMNS], rowStart: 0, rowEnd: rowCount
  });
  if (!Array.isArray(rows) || rows.length !== rowCount) {
    fail("la lectura no devolvió todas las filas de entrenamiento fijadas.");
  }
  return { rows, rowCount, columnsRead: [...REQUIRED_COLUMNS], excludedColumns: ["user_id", "demographics"] };
}

export async function acquireAyaDatasetTraining({ fetchImpl = globalThis.fetch, parquetLibrary = null } = {}) {
  const policy = assertArea2ExternalDatasetAllowed("aya-dataset", "text-import");
  if (policy.revision !== AYA_REVISION || policy.license !== "Apache-2.0") {
    fail("la política de origen no coincide con el pin de este importador.");
  }
  const { bytes, finalHost, sha256: sourceSha256 } = await downloadPinnedAyaParquet({ fetchImpl });
  const { rows, rowCount, columnsRead, excludedColumns } =
    await readPinnedAyaTrainingRows(bytes, { parquetLibrary });
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const sourceRows = parseAyaDatasetRows(rows, {
    datasetVersion: AYA_REVISION,
    sourceRevision: AYA_REVISION,
    sourceUrl: AYA_SOURCE_PAGE
  });
  const prepared = prepareExternalTrainingRecords(sourceRows, {
    datasetId: "aya-dataset",
    datasetVersion: AYA_REVISION,
    allowAttribution: true,
    catalog
  });
  if (prepared.accepted.length === 0) fail("ningún par Aya superó los filtros de idioma, licencia, privacidad y esquema.");

  await ensurePrivateDirectory(PRIVATE_ROOT);
  const target = resolve(PRIVATE_ROOT, "aya-dataset", AYA_REVISION);
  if (!within(resolve(PRIVATE_ROOT), target)) fail("ruta de salida fuera del almacenamiento privado.");
  await ensurePrivateDirectory(target);
  const preparedPath = resolve(target, "prepared-instruction-pairs.jsonl");
  const attributionPath = resolve(target, "attributions.json");
  const reportPath = resolve(target, "acquisition-report.json");
  await writePrivate(preparedPath,
    prepared.accepted.map(record => JSON.stringify(record)).join("\n") + "\n");
  const attributions = prepared.accepted.map(record => record.attribution)
    .filter(Boolean);
  await writePrivate(attributionPath, JSON.stringify({
    dataset: "CohereLabs/aya_dataset",
    revision: AYA_REVISION,
    license: "Apache-2.0",
    licenseUrl: "https://www.apache.org/licenses/LICENSE-2.0",
    sourceUrl: AYA_SOURCE_PAGE,
    attributions
  }, null, 2) + "\n");

  const languages = Object.fromEntries(Object.entries(prepared.report.languages).sort(([a],[b]) => a.localeCompare(b)));
  const report = {
    reportId: "AREA2-DATA184-AYA-PINNED-INTAKE",
    datasetId: "aya-dataset",
    datasetVersion: AYA_REVISION,
    sourceRevision: AYA_REVISION,
    sourceFile: AYA_TRAIN_FILE,
    sourceFileBytes: bytes.length,
    sourceFileSha256: sourceSha256,
    finalDownloadHost: finalHost,
    sourceRowCount: rowCount,
    columnsRead,
    excludedColumns,
    acceptedInstructionPairs: prepared.accepted.length,
    rejectedRows: prepared.rejected.length,
    duplicateTexts: prepared.duplicates.length,
    languageCount: prepared.report.languageCount,
    languages,
    languageTags: prepared.report.languageTags,
    explicitRegionalVariantDocuments: prepared.report.explicitRegionalVariantDocuments,
    baseLanguageFallbackDocuments: prepared.report.baseLanguageFallbackDocuments,
    license: "Apache-2.0",
    attributionRequired: true,
    privacy: {
      userIdRead: false,
      userIdPersisted: false,
      demographicsRead: false,
      demographicsPersisted: false,
      likelyDirectEmailsOrPhonesFiltered: true
    },
    preparedPath,
    attributionPath,
    reportPath,
    trainingPayload: "supervised-prompt-completion-pairs",
    neuralRuntimeIntegration: "prepared-private-payload; runtime consumer adapter and training receipt still required",
    sourceTextIncludedInReport: false,
    data30InventoryEffect: "none",
    productRuntimeIntake: false,
    rejectedReasons: Object.fromEntries([...new Set(prepared.rejected.map(item => item.reason))]
      .sort().map(reason => [reason, prepared.rejected.filter(item => item.reason === reason).length]))
  };
  await writePrivate(reportPath, JSON.stringify(report, null, 2) + "\n");
  return report;
}

async function main() {
  const report = await acquireAyaDatasetTraining();
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error de adquisición DATA-184.") + "\n");
    process.exitCode = 1;
  });
}
