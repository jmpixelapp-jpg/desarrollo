#!/usr/bin/env node
/** DATA-186: pinned OASST1 train-only acquisition; join IDs are transient and never persisted. */
import { createHash } from "node:crypto";
import { lstat, mkdir, realpath, writeFile } from "node:fs/promises";
import { dirname, resolve, relative, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import {
  PRIVATE_ROOT, parseOasst1DatasetRows, prepareExternalTrainingRecords
} from "./prepare-external-training-corpus.mjs";
import { assertArea2ExternalDatasetAllowed } from "./external-training-source-policy.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

export const OASST1_REVISION = "fdf72ae0827c1cda404aff25b6603abec9e3399b";
export const OASST1_TRAIN_FILE = "data/train-00000-of-00001-b42a775f407cee45.parquet";
export const OASST1_TRAIN_FILE_BYTES = 39516251;
export const OASST1_TRAIN_FILE_SHA256 = "bbfadf5ed1278ba2208c837fdcad865adf65f5df55d80abadab2745db13fcb5e";
export const OASST1_TRAIN_ROWS = 84437;
export const OASST1_DOWNLOAD_URL =
  "https://huggingface.co/datasets/OpenAssistant/oasst1/resolve/" +
  OASST1_REVISION + "/" + OASST1_TRAIN_FILE;
export const OASST1_SOURCE_PAGE =
  "https://huggingface.co/datasets/OpenAssistant/oasst1/blob/" +
  OASST1_REVISION + "/" + OASST1_TRAIN_FILE;

const HERE = dirname(fileURLToPath(import.meta.url));
const USER_AGENT = "MotorLiterario-DATA-186-OASST1-Intake/1.0";
const MAX_DOWNLOAD_BYTES = 60 * 1024 * 1024;
const REQUIRED_COLUMNS = Object.freeze([
  "message_id", "parent_id", "text", "role", "lang",
  "review_count", "review_result", "deleted", "synthetic", "rank", "labels"
]);
const ALLOWED_DOWNLOAD_HOST = hostname =>
  hostname === "huggingface.co" || hostname.endsWith(".huggingface.co") ||
  hostname === "hf.co" || hostname.endsWith(".hf.co");
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const within = (root, candidate) => {
  const value = relative(root, candidate);
  return value === "" || (value !== ".." && !value.startsWith(".." + sep) && !isAbsolute(value));
};
const fail = message => { throw new Error("DATA-186 OASST1 intake: " + message); };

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

export async function downloadPinnedOasst1Parquet({ fetchImpl = globalThis.fetch } = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl debe ser una función.");
  const response = await fetchImpl(OASST1_DOWNLOAD_URL, {
    redirect: "follow",
    headers: { accept: "application/octet-stream", "user-agent": USER_AGENT },
    signal: AbortSignal.timeout(180000)
  });
  if (!response.ok) fail("la descarga fijada devolvió HTTP " + response.status + ".");
  const finalUrl = new URL(response.url || OASST1_DOWNLOAD_URL);
  if (finalUrl.protocol !== "https:" || !ALLOWED_DOWNLOAD_HOST(finalUrl.hostname)) {
    fail("la descarga redirigió a un host no permitido.");
  }
  const declaredLengthHeader = response.headers?.get?.("content-length");
  const declaredLength = declaredLengthHeader === null || declaredLengthHeader === undefined
    ? null : Number(declaredLengthHeader);
  if (declaredLength !== null &&
      (!Number.isSafeInteger(declaredLength) || declaredLength !== OASST1_TRAIN_FILE_BYTES)) {
    fail("Content-Length no coincide con el tamaño del archivo fijado.");
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!bytes.length || bytes.length > MAX_DOWNLOAD_BYTES) fail("el Parquet está vacío o excede el límite.");
  if (bytes.length !== OASST1_TRAIN_FILE_BYTES) fail("el tamaño real del Parquet no coincide con el pin.");
  const actualHash = sha256(bytes);
  if (actualHash !== OASST1_TRAIN_FILE_SHA256) fail("SHA-256 del Parquet no coincide con la revisión fijada.");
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

export async function readPinnedOasst1TrainingRows(bytes, { parquetLibrary = null } = {}) {
  if (!Buffer.isBuffer(bytes) || bytes.length !== OASST1_TRAIN_FILE_BYTES ||
      sha256(bytes) !== OASST1_TRAIN_FILE_SHA256) {
    fail("el lector solo acepta el archivo Parquet con tamaño y SHA-256 fijados.");
  }
  const library = parquetLibrary ?? await import("hyparquet");
  const file = createMemoryParquetFile(bytes);
  const metadata = await library.parquetMetadataAsync(file);
  const rowCount = typeof metadata.num_rows === "bigint" ? Number(metadata.num_rows) : metadata.num_rows;
  if (!Number.isSafeInteger(rowCount) || rowCount !== OASST1_TRAIN_ROWS) {
    fail("el número de filas del Parquet no coincide con el manifiesto de la revisión.");
  }
  const schema = library.parquetSchema(metadata);
  const columns = Array.isArray(schema?.children)
    ? schema.children.map(child => child?.element?.name ?? child?.name).filter(name => typeof name === "string")
    : [];
  for (const name of REQUIRED_COLUMNS) if (!columns.includes(name)) {
    fail("falta la columna requerida " + name + " en el Parquet fijado.");
  }
  // user_id, created_date and descriptive metadata are never projected.
  // message_id and parent_id are used only in memory for pair reconstruction.
  const rows = await library.parquetReadObjects({
    file, columns: [...REQUIRED_COLUMNS], rowStart: 0, rowEnd: rowCount
  });
  if (!Array.isArray(rows) || rows.length !== rowCount) {
    fail("la lectura no devolvió todas las filas train fijadas.");
  }
  return {
    rows, rowCount, columnsRead: [...REQUIRED_COLUMNS],
    excludedColumns: ["user_id", "created_date", "message_tree_id", "labels", "detoxify", "emojis", "model_name"], transientReviewFields: ["labels"]
  };
}

export async function acquireOasst1DatasetTraining({ fetchImpl = globalThis.fetch, parquetLibrary = null } = {}) {
  const policy = assertArea2ExternalDatasetAllowed("oasst1-dataset", "text-import");
  if (policy.revision !== OASST1_REVISION || policy.license !== "Apache-2.0") {
    fail("la política de origen no coincide con el pin de este importador.");
  }
  const { bytes, finalHost, sha256: sourceSha256 } = await downloadPinnedOasst1Parquet({ fetchImpl });
  const { rows, rowCount, columnsRead, excludedColumns } =
    await readPinnedOasst1TrainingRows(bytes, { parquetLibrary });
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const sourceRows = parseOasst1DatasetRows(rows, {
    datasetVersion: OASST1_REVISION,
    sourceRevision: OASST1_REVISION,
    sourceUrl: OASST1_SOURCE_PAGE
  });
  const prepared = prepareExternalTrainingRecords(sourceRows, {
    datasetId: "oasst1-dataset",
    datasetVersion: OASST1_REVISION,
    allowAttribution: true,
    catalog
  });
  if (prepared.accepted.length === 0) fail("ningún par OASST1 superó los filtros de idioma, revisión, privacidad y esquema.");

  await ensurePrivateDirectory(PRIVATE_ROOT);
  const target = resolve(PRIVATE_ROOT, "oasst1-dataset", OASST1_REVISION);
  if (!within(resolve(PRIVATE_ROOT), target)) fail("ruta de salida fuera del almacenamiento privado.");
  await ensurePrivateDirectory(target);
  const preparedPath = resolve(target, "prepared-instruction-pairs.jsonl");
  const attributionPath = resolve(target, "attributions.json");
  const reportPath = resolve(target, "acquisition-report.json");
  await writePrivate(preparedPath,
    prepared.accepted.map(record => JSON.stringify(record)).join("\n") + "\n");
  await writePrivate(attributionPath, JSON.stringify({
    dataset: "OpenAssistant/oasst1",
    revision: OASST1_REVISION,
    license: "Apache-2.0",
    licenseUrl: "https://www.apache.org/licenses/LICENSE-2.0",
    sourceUrl: OASST1_SOURCE_PAGE,
    attribution: "OpenAssistant contributors",
    messageIdentifiersPersisted: false,
    userIdentifiersRead: false
  }, null, 2) + "\n");

  const languages = Object.fromEntries(Object.entries(prepared.report.languages).sort(([a],[b]) => a.localeCompare(b)));
  const report = {
    reportId: "AREA2-DATA186-OASST1-PINNED-INTAKE",
    datasetId: "oasst1-dataset",
    datasetVersion: OASST1_REVISION,
    sourceRevision: OASST1_REVISION,
    sourceFile: OASST1_TRAIN_FILE,
    sourceFileBytes: bytes.length,
    sourceFileSha256: sourceSha256,
    finalDownloadHost: finalHost,
    sourceRowCount: rowCount,
    columnsRead,
    excludedColumns,
    transientJoinFields: ["message_id", "parent_id"],
    transientReviewFields: ["labels"],
    userIdRead: false,
    userIdPersisted: false,
    sourceMessageIdsPersisted: false,
    preparedInstructionPairs: prepared.accepted.length,
    rejectedPairs: prepared.rejected.length,
    duplicatePairs: prepared.duplicates.length,
    languageCount: prepared.report.languageCount,
    languages,
    languageTags: prepared.report.languageTags,
    explicitRegionalVariantDocuments: prepared.report.explicitRegionalVariantDocuments,
    baseLanguageFallbackDocuments: prepared.report.baseLanguageFallbackDocuments,
    reviewPolicy: "positive assistant review; parent/child non-deleted and non-synthetic; same source lang code",
    license: "Apache-2.0",
    attributionRequired: true,
    privacy: {
      userIdRead: false,
      messageIdsPersisted: false,
      demographicsRead: false,
      likelyDirectEmailsOrPhonesFiltered: true,
      explicitPiiLabelFilterApplied: true
    },
    preparedPath,
    attributionPath,
    reportPath,
    trainingPayload: "supervised-human-reviewed-prompt-completion-pairs",
    neuralRuntimeIntegration: "prepared-private-payload; no RUNTIME-30 admission or neural training",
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
  const report = await acquireOasst1DatasetTraining();
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error de adquisición DATA-186.") + "\n");
    process.exitCode = 1;
  });
}
