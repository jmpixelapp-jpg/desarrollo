#!/usr/bin/env node
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { PLEIAS_DATASET_API_URL, PLEIAS_DATASET_ID, PLEIAS_DATASET_REVISION, PLEIAS_DATASET_URL } from "./acquire-pleias-common-corpus.mjs";
import { PLEIAS_PINNED_SHARD, PLEIAS_SHARD_RESOLVE_BASE } from "./inspect-pleias-pinned-parquet-shard.mjs";
import { preparePleiasRows } from "./acquire-pleias-common-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { assertArea2ExternalDatasetAllowed } from "./external-training-source-policy.mjs";

const USER_AGENT = "DATA-30-CC0-Parquet-Acquisition/1.0";
const OUT = resolve("2/.private-training-corpus/sources/pleias-cc0-parquet");
const MAX_DOWNLOAD_BYTES = 450 * 1024 * 1024;
const MAX_ROWS = 50_000;
const TASKS = ["language-recognition", "syntax", "context", "comprehension", "generation", "regional-variant"];
const hash = value => createHash("sha256").update(value).digest("hex");
const seedFor = value => Number.parseInt(hash(value).slice(0, 8), 16) >>> 0;
function fail(message) { throw new Error("DATA-30 PleIAs CC0 shard: " + message); }

async function verifyHubRevision() {
  const response = await fetch(PLEIAS_DATASET_API_URL, {
    headers: { accept: "application/json", "user-agent": USER_AGENT },
    signal: AbortSignal.timeout(30_000)
  });
  if (!response.ok) fail("Hub metadata HTTP " + response.status);
  const data = await response.json();
  if (data.id !== PLEIAS_DATASET_ID || data.sha !== PLEIAS_DATASET_REVISION) fail("la revisión actual del dataset no coincide con la revisión fijada.");
  return data.sha;
}
async function downloadAndVerifyShard() {
  const url = PLEIAS_SHARD_RESOLVE_BASE + PLEIAS_PINNED_SHARD.path;
  const response = await fetch(url, {
    headers: { accept: "application/octet-stream", "user-agent": USER_AGENT },
    redirect: "follow", signal: AbortSignal.timeout(30 * 60 * 1000)
  });
  if (!response.ok) fail("descarga del shard HTTP " + response.status);
  const finalUrl = new URL(response.url);
  if (finalUrl.protocol !== "https:" ||
      !(finalUrl.hostname === "huggingface.co" || finalUrl.hostname.endsWith(".huggingface.co") || finalUrl.hostname.endsWith(".hf.co"))) {
    fail("la descarga redirigió a un host no permitido.");
  }
  const contentLengthHeader = response.headers.get("content-length");
  const declared = contentLengthHeader ? Number(contentLengthHeader) : NaN;
  if (Number.isFinite(declared) && declared !== PLEIAS_PINNED_SHARD.sizeBytes) fail("Content-Length no coincide con el tamaño fijado.");
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.byteLength !== PLEIAS_PINNED_SHARD.sizeBytes || bytes.byteLength > MAX_DOWNLOAD_BYTES) fail("el tamaño descargado no coincide con el shard fijado.");
  const digest = hash(bytes);
  if (digest !== PLEIAS_PINNED_SHARD.lfsOid) fail("SHA-256 del shard no coincide con el LFS OID fijado; se descarta.");
  return { bytes, sha256: digest };
}
function splitForDocument(id) {
  const bucket = seedFor(id) % 100;
  return bucket < 90 ? "train" : bucket < 95 ? "dev" : "test";
}
function sentenceSegments(text, tag) {
  return [...new Intl.Segmenter(tag, { granularity: "sentence" }).segment(text)]
    .map(item => item.segment.trim()).filter(value => value.length >= 24 && value.length <= 2000);
}
function wordSegments(text, tag) {
  return [...new Intl.Segmenter(tag, { granularity: "word" }).segment(text)].filter(item => item.isWordLike);
}
function deterministicShuffle(items, seed) {
  const values = [...items]; let state = seedFor(seed) || 1;
  for (let i = values.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1); [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}
function exampleFromDocument(record, task, inputText, targetText, split, kind, reviewStatus, definition) {
  const tag = record.languageTag;
  if (!inputText?.trim() || !targetText?.trim()) return null;
  return {
    task, sourceLanguageTag: tag, targetLanguageTag: tag,
    inputText: inputText.trim().slice(0, 8192), targetText: targetText.trim().slice(0, 8192),
    provenance: {
      rightsBasis: record.license === "cc0-1.0" ? "CC0-1.0" : "public-domain",
      rightsEvidence: "Per-document license field explicitly " + record.licenseText + " (" + record.license + "); PleIAs dataset card classifies Public Domain as uncopyrighted and distinguishes US federal public domain; Open Culture; " +
        PLEIAS_DATASET_URL + "; original source " + record.sourceUrl + "; pinned dataset revision " +
        PLEIAS_DATASET_REVISION + "; complete Parquet shard SHA-256 " + PLEIAS_PINNED_SHARD.lfsOid,
      sourceUrl: record.sourceUrl,
      sourceId: "PleIAs-common-corpus-PD-CC0:" + PLEIAS_DATASET_REVISION + ":" + PLEIAS_PINNED_SHARD.path,
      documentId: record.documentId, sha256: record.textSha256, split
    },
    supervision: {
      kind, reviewStatus, definition,
      annotationSource: "Per-document Public Domain or CC0 source record and deterministic transformation of its original text; no external labels fabricated."
    }
  };
}
function makeTaskExamples(record, split) {
  const rows = [], tag = record.languageTag, text = record.text;
  rows.push(exampleFromDocument(record, "language-recognition", text.slice(0, 1200), tag, split,
    "language-label", "source-annotated", "Classify the source document using its explicit language metadata."));
  if (record.languageTagWasExact && tag !== record.baseLanguage) {
    rows.push(exampleFromDocument(record, "regional-variant", text.slice(0, 1200), tag, split,
      "regional-attestation", "source-annotated", "Classify only the exact BCP-47 tag explicitly present in the source metadata; no regional inference."));
  }
  const sentences = sentenceSegments(text, tag);
  const paragraphs = text.split(/\n{2,}/u).map(value => value.trim()).filter(value => value.length >= 40 && value.length <= 4000);
  const contextUnits = paragraphs.length >= 2 ? paragraphs : sentences;
  for (let i = 0; i < Math.min(contextUnits.length - 1, 5); i++) {
    const row = exampleFromDocument(record, "context", contextUnits[i], contextUnits[i + 1], split,
      "adjacent-segment-prediction", "machine-derived", "Predict the next adjacent paragraph or sentence from the same source document.");
    if (row) rows.push(row);
  }
  for (let i = 0; i < Math.min(sentences.length, 5); i++) {
    const sentence = sentences[i], words = wordSegments(sentence, tag);
    if (words.length < 6 || words.length > 40) continue;
    const shuffled = deterministicShuffle(words.map(item => item.segment), record.sourceRecordId + ":syntax:" + i);
    const syntaxRow = exampleFromDocument(record, "syntax", shuffled.join(" "), sentence, split,
      "word-order-reconstruction", "machine-derived", "Reconstruct the original source sentence from shuffled lexical tokens; weak self-supervision, not a gold parse.");
    if (syntaxRow) rows.push(syntaxRow);
    const maskStart = Math.max(1, Math.floor(words.length / 2) - 1);
    const maskEnd = Math.min(words.length - 1, maskStart + (words.length >= 12 ? 2 : 1));
    const first = words[maskStart], last = words[maskEnd - 1];
    const maskFrom = first.index, maskTo = last.index + last.segment.length;
    const answer = sentence.slice(maskFrom, maskTo);
    const masked = sentence.slice(0, maskFrom) + "〔MASK〕" + sentence.slice(maskTo);
    const comprehensionRow = exampleFromDocument(record, "comprehension", masked, answer, split,
      "cloze-completion", "machine-derived", "Recover a contiguous source span removed from its original sentence; weak cloze supervision, not expert QA.");
    if (comprehensionRow) rows.push(comprehensionRow);
    const splitWord = words[Math.floor(words.length / 2)];
    const prefix = sentence.slice(0, splitWord.index).trim(), continuation = sentence.slice(splitWord.index).trim();
    const generationRow = exampleFromDocument(record, "generation", prefix, continuation, split, "continuation",
      "machine-derived", "Continue the original source sentence from its preceding prefix.");
    if (generationRow) rows.push(generationRow);
  }
  return rows.filter(Boolean);
}
async function main() {
  if (process.argv.slice(2).includes("--help")) {
    process.stdout.write("DATA-30 PleIAs Public Domain/CC0 pinned Parquet shard acquisition; no Mozilla credentials.\n");
    return;
  }
  assertArea2ExternalDatasetAllowed("pleias-common-corpus", "training-pinned-shard");
  const revisionBefore = await verifyHubRevision();
  const { bytes, sha256 } = await downloadAndVerifyShard();
  const { parquetMetadataAsync, parquetSchema, parquetReadObjects } = await import("hyparquet");
  const file = {
    byteLength: bytes.byteLength,
    slice(start, end = bytes.byteLength) {
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end < start || end > bytes.byteLength) throw new RangeError("Parquet slice fuera de rango.");
      return Promise.resolve(bytes.buffer.slice(bytes.byteOffset + start, bytes.byteOffset + end));
    }
  };
  const metadata = await parquetMetadataAsync(file), schema = parquetSchema(metadata);
  const columns = Array.isArray(schema?.children) ? schema.children.map(child => child?.element?.name ?? child?.name).filter(Boolean) : [];
  const required = ["identifier", "collection", "open_type", "license", "date", "title", "creator", "language", "text"];
  for (const column of required) if (!columns.includes(column)) fail("falta la columna Parquet requerida: " + column);
  const rowCount = Number(metadata.num_rows);
  if (!Number.isSafeInteger(rowCount) || rowCount < 1 || rowCount > MAX_ROWS) fail("recuento de filas Parquet fuera de límites.");
  const rawRows = await parquetReadObjects({ file, columns: [...required, "__index_level_0__"], rowStart: 0, rowEnd: rowCount, includeRowIndex: true });
  if (!Array.isArray(rawRows) || rawRows.length !== rowCount) fail("la lectura Parquet no devolvió todas las filas del shard.");
  const revisionAfter = await verifyHubRevision();
  if (revisionAfter !== revisionBefore) fail("la revisión del dataset cambió durante la descarga.");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const prepared = preparePleiasRows(rawRows, { catalog, datasetVersion: "2026-05-06", allowAttribution: false });
  const eligibleRecords = prepared.accepted.filter(record => ["public-domain", "cc0-1.0"].includes(record.license));
  const excludedUnapprovedRows = prepared.accepted.length - eligibleRecords.length;
  const publicDomainRecords = eligibleRecords.filter(record => record.license === "public-domain");
  const cc0Records = eligibleRecords.filter(record => record.license === "cc0-1.0");
  if (eligibleRecords.length === 0) fail("el shard no contiene filas Open Culture con licencia individual Public Domain o CC0 y URL fuente verificable.");
  const output = { train: [], dev: [], test: [] };
  const documents = new Set(), baseLanguages = new Set(), exactRegionalTags = new Set();
  const splitOverrides = new Map();
  if (eligibleRecords.length >= 3 && eligibleRecords.length < 20) {
    const orderedDocuments = [...eligibleRecords].sort((a, b) =>
      createHash("sha256").update(a.documentId).digest("hex").localeCompare(
        createHash("sha256").update(b.documentId).digest("hex")
      )
    );
    for (let index = 0; index < orderedDocuments.length; index++) {
      splitOverrides.set(orderedDocuments[index].documentId, index === 0 ? "test" : index === 1 ? "dev" : "train");
    }
  }
  const taskCounts = Object.fromEntries(TASKS.map(task => [task, { train: 0, dev: 0, test: 0 }]));
  for (const record of eligibleRecords) {
    const split = splitOverrides.get(record.documentId) ?? splitForDocument(record.sourceRecordId);
    documents.add(record.documentId); baseLanguages.add(record.baseLanguage);
    if (record.languageTagWasExact && record.languageTag !== record.baseLanguage) exactRegionalTags.add(record.languageTag);
    for (const row of makeTaskExamples(record, split)) { output[split].push(row); taskCounts[row.task][split]++; }
  }
  const dir = join(OUT, "task-examples"); await mkdir(dir, { recursive: true, mode: 0o700 });
  for (const split of ["train", "dev", "test"]) {
    const body = output[split].map(row => JSON.stringify(row)).join("\n") + (output[split].length ? "\n" : "");
    await writeFile(join(dir, split + ".jsonl"), body, { mode: 0o600 });
  }
  const manifest = {
    status: "PLEIAS_PINNED_SHARD_PD_CC0_TASK_EXAMPLES_ACQUIRED",
    datasetId: PLEIAS_DATASET_ID, datasetUrl: PLEIAS_DATASET_URL,
    datasetRevision: PLEIAS_DATASET_REVISION, datasetRevisionVerifiedBeforeAndAfter: true,
    shardPath: PLEIAS_PINNED_SHARD.path, shardBytes: bytes.byteLength,
    shardSha256: sha256, shardLfsOidMatched: true, sourceRowsScanned: rawRows.length,
    openCultureRowsAcceptedByBaseFilter: prepared.accepted.length,
    individualPublicDomainOrCc0DocumentsAccepted: eligibleRecords.length,
    publicDomainDocumentsAccepted: publicDomainRecords.length,
    cc0DocumentsAccepted: cc0Records.length,
    unapprovedRowsExcluded: excludedUnapprovedRows,
    uniqueSourceDocuments: documents.size,
    baseLanguagesRepresented: [...baseLanguages].sort(),
    exactRegionalTagsRepresented: [...exactRegionalTags].sort(), taskCounts,
    supervision: { sourceAnnotated: ["language-recognition", "regional-variant"],
      machineDerived: ["syntax", "context", "comprehension", "generation"], goldAnnotationsClaimed: false },
    limitations: [
      "Only this pinned shard is acquired; its language coverage is not assumed to represent the full dataset.",
      "Regional labels are emitted only when the source row itself carries an exact target BCP-47 tag.",
      "Syntax is weak word-order reconstruction, not a dependency parse.",
      "Comprehension is source-span cloze, not expert-authored question answering.",
      "Only per-document Public Domain or CC0 source records are admitted; US federal Public Domain, typo labels, unknown and incompatible licenses are excluded.",
      "All derived examples inherit the exact source document split; no document crosses train/dev/test."
    ],
    sourceTextIncludedInManifest: false, rawRowsIncludedInManifest: false,
    sourceRevisionFence: { before: revisionBefore, after: revisionAfter }
  };
  await writeFile(join(OUT, "ACQUISITION-MANIFEST.json"), JSON.stringify(manifest, null, 2) + "\n", { mode: 0o600 });
  process.stdout.write(JSON.stringify({ ...manifest, outputDirectory: "private" }, null, 2) + "\n");
}
main().catch(error => {
  process.stderr.write("DATA-30 PLEIAS CC0 ACQUISITION FAILED: " + (error?.stack ?? String(error)) + "\n");
  process.exitCode = 1;
});
