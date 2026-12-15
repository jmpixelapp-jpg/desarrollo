import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

export const PLUG_SOURCE = Object.freeze({
  repository: "Dandelliony/pluperfect_grac",
  revision: "27e503ecc2b553d52bfc121b8320144bb25294d8",
  datasets: Object.freeze({
    plug: Object.freeze({
      metadataPath: "PluG_metadata.psv",
      expectedGitBlobSha1: "d3d4303030b5a0ddb0f5f42b519e8f1660daee67",
      maxBytes: 20 * 1024 * 1024
    }),
    plug2: Object.freeze({
      metadataPath: "PluG2_metadata.psv",
      expectedGitBlobSha1: "ba51dcc47c0ca5cda9cc6926ae5f32a6d62cb1d2",
      maxBytes: 20 * 1024 * 1024
    })
  })
});

export function parsePipeSeparatedRecords(input) {
  const records = [];
  let record = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (quoted) {
      if (char === '"' && input[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === "|") {
      record.push(field);
      field = "";
    } else if (char === "\n") {
      record.push(field.replace(/\r$/u, ""));
      if (record.some(value => value.length > 0)) records.push(record);
      record = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (quoted) throw new Error("PluG metadata contains an unterminated quoted field.");
  if (field.length > 0 || record.length > 0) {
    record.push(field.replace(/\r$/u, ""));
    if (record.some(value => value.length > 0)) records.push(record);
  }
  if (records.length < 1) throw new Error("PluG metadata is empty.");
  const headers = records[0];
  if (new Set(headers).size !== headers.length) {
    throw new Error("PluG metadata contains duplicate column names.");
  }
  return records.slice(1).map((values, rowIndex) => {
    if (values.length !== headers.length) {
      throw new Error(`PluG metadata row ${rowIndex + 2} has ${values.length} columns; expected ${headers.length}.`);
    }
    return Object.fromEntries(headers.map((header, index) => [header, values[index]]));
  });
}

function validYear(value) {
  if (!/^\d{4}$/u.test(String(value ?? "").trim())) return null;
  const year = Number(value);
  return year >= 1 && year <= 2100 ? year : null;
}

export function summarizePlugMetadata(rows, datasetId) {
  const dates = [];
  const publicationYears = [];
  const orthographies = new Map();
  let missingAuthorBirthdays = 0;
  let authorsBornAfter1900 = 0;
  let missingAuthorNames = 0;
  let missingSourcePath = 0;
  let nonUkrainianLanguageRows = 0;
  for (const row of rows) {
    const date = validYear(row.Date);
    const publicationYear = validYear(row["Publication Year"]);
    if (date !== null) dates.push(date);
    if (publicationYear !== null) publicationYears.push(publicationYear);
    const orthography = String(row["Ortography Code"] ?? "").trim() || "missing";
    orthographies.set(orthography, (orthographies.get(orthography) ?? 0) + 1);
    const authorName = String(row["Author 1 Name"] ?? "").trim();
    const authorBirthday = validYear(row["Author 1 Birthday"]);
    if (!authorName) missingAuthorNames += 1;
    if (authorBirthday === null) missingAuthorBirthdays += 1;
    if (authorBirthday !== null && authorBirthday > 1900) authorsBornAfter1900 += 1;
    if (!String(row.Path ?? "").trim()) missingSourcePath += 1;
    if (String(row["Language Code"] ?? "").trim() !== "UK") nonUkrainianLanguageRows += 1;
  }
  const range = values => values.length
    ? { min: Math.min(...values), max: Math.max(...values), known: values.length }
    : { min: null, max: null, known: 0 };
  return {
    datasetId,
    rowCount: rows.length,
    compositionDate: range(dates),
    publicationYear: range(publicationYears),
    missingAuthorNames,
    missingAuthorBirthdays,
    authorsBornAfter1900,
    missingSourcePath,
    nonUkrainianLanguageRows,
    orthographyCounts: Object.fromEntries([...orthographies.entries()].sort(([a], [b]) => a.localeCompare(b))),
    admission: "blocked-metadata-only-rights-review-required",
    textDownloaded: false,
    trainingEligible: false
  };
}

async function readBounded(response, maxBytes) {
  if (!response.ok) throw new Error(`PluG metadata request failed: HTTP ${response.status}.`);
  const declared = Number(response.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) {
    await response.body?.cancel();
    throw new Error(`PluG metadata exceeds the ${maxBytes}-byte limit.`);
  }
  if (!response.body) throw new Error("PluG metadata response has no body.");
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (total + value.byteLength > maxBytes) {
        await reader.cancel("PluG metadata byte limit exceeded.");
        throw new Error(`PluG metadata exceeds the ${maxBytes}-byte limit.`);
      }
      chunks.push(Buffer.from(value));
      total += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, total);
}

export async function inspectPlugMetadata({ datasetId = "plug", fetchImpl = fetch } = {}) {
  const config = PLUG_SOURCE.datasets[datasetId];
  if (!config) throw new Error(`Unknown PluG dataset: ${datasetId}`);
  const url = `https://raw.githubusercontent.com/${PLUG_SOURCE.repository}/${PLUG_SOURCE.revision}/${config.metadataPath}`;
  const bytes = await readBounded(await fetchImpl(url), config.maxBytes);
  const gitBlobSha1 = createHash("sha1")
    .update(Buffer.from(`blob ${bytes.length}\0`))
    .update(bytes)
    .digest("hex");
  if (gitBlobSha1 !== config.expectedGitBlobSha1) {
    throw new Error("PluG metadata Git blob SHA-1 does not match the pinned source revision.");
  }
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  let metadataText;
  try {
    metadataText = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("PluG metadata is not valid UTF-8.");
  }
  const rows = parsePipeSeparatedRecords(metadataText);
  return {
    sourceRevision: PLUG_SOURCE.revision,
    metadataPath: config.metadataPath,
    metadataBytes: bytes.length,
    gitBlobSha1,
    sha256,
    ...summarizePlugMetadata(rows, datasetId)
  };
}

async function main() {
  const args = process.argv.slice(2);
  const datasetArg = args.find(value => value.startsWith("--dataset="));
  const datasetIds = datasetArg ? [datasetArg.slice("--dataset=".length)] : ["plug", "plug2"];
  const reports = [];
  for (const datasetId of datasetIds) reports.push(await inspectPlugMetadata({ datasetId }));
  process.stdout.write(`${JSON.stringify({
    reportType: "metadata-only-no-text-acquisition",
    source: PLUG_SOURCE.repository,
    reports
  }, null, 2)}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write(`PluG metadata inspection failed: ${error.message}\n`);
    process.exitCode = 1;
  });
}
