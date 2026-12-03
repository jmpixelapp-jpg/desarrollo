import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { diagnoseCjkResidualContexts } from "../dist/index.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPORT = resolve(HERE, "../reports/cjk-residual-context-diagnostics-30-97.json");
const CORPUS_FILES = Object.freeze([
  "../data/original-written-corpus-30/written-corpus-30.jsonl",
  ...Array.from({ length: 14 }, (_, index) =>
    "../data/original-written-corpus-30/written-corpus-30-data" + (64 + index) + ".jsonl"),
  "../data/original-written-supplement-30/written-diary-supplement-30-data92.jsonl",
  "../data/original-written-dialogue-supplement-30/written-dialogue-supplement-30-data93.jsonl",
  "../data/original-written-procedure-supplement-30/written-procedure-supplement-30-data94.jsonl",
  "../data/original-written-microstory-supplement-30/written-microstory-supplement-30-data95.jsonl",
  "../data/original-written-letter-supplement-30/written-letter-supplement-30-data96.jsonl",
  "../data/original-written-argumentative-essay-supplement-30/written-argumentative-essay-supplement-30-data97.jsonl",
  "../data/original-written-interview-supplement-30/written-interview-supplement-30-data98.jsonl",
  "../data/original-written-memoir-supplement-30/written-memoir-supplement-30-data99.jsonl",
    "../data/original-written-base-supplement-30/written-base-supplement-30-data100.jsonl",
  "../data/original-written-cjk-residual-supplement-30/written-cjk-residual-supplement-data101.jsonl",
  "../data/original-written-cjk-regional-supplement-30/written-cjk-regional-supplement-data102.jsonl",
  "../data/original-written-field-investigation-supplement-30/written-field-investigation-supplement-data103.jsonl",
  "../data/original-written-regional-field-supplement-30/written-regional-field-supplement-data104.jsonl",
  "../data/original-written-oral-history-supplement-30/written-oral-history-supplement-data105.jsonl",
  "../data/original-written-field-case-supplement-30/written-field-case-supplement-30-data106.jsonl"
]);

async function readJsonl(relativePath) {
  const absolutePath = resolve(HERE, relativePath);
  const content = await readFile(absolutePath, "utf8");
  const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length === 0) throw new Error("Shard vacío: " + relativePath);
  return lines.map((line, index) => {
    try {
      const value = JSON.parse(line);
      if (!value || typeof value !== "object" || Array.isArray(value) ||
          typeof value.documentId !== "string" ||
          typeof value.baseLanguage !== "string" ||
          typeof value.text !== "string") {
        throw new TypeError("registro incompleto");
      }
      return value;
    } catch (error) {
      throw new Error("JSONL inválido en " + relativePath + ":" + (index + 1) + ": " + String(error));
    }
  });
}

async function main() {
  const shards = await Promise.all(CORPUS_FILES.map(readJsonl));
  const records = shards.flat();
  const snapshots = records
    .filter(record => ["zh", "ja", "th"].includes(record.baseLanguage))
    .map(record => ({
      projectId: "area2-original-written-corpus",
      documentId: record.documentId,
      revision: Number.isSafeInteger(record.revision) ? record.revision : 0,
      language: record.baseLanguage,
      text: record.text,
      sourceFormat: "txt"
    }));

  const result = diagnoseCjkResidualContexts(snapshots, {
    maxDocuments: 100_000,
    maxCodePointsPerDocument: 500_000,
    maxRecurringPatterns: 250,
    minDocumentFrequency: 2
  });

  const report = {
    schemaVersion: "1.0.0",
    reportId: "AREA2-CJK-RESIDUAL-CONTEXT-DIAGNOSTICS-DATA92-106",
    createdAt: new Date().toISOString(),
    corpusShardCount: CORPUS_FILES.length,
    sourceDocumentCount: records.length,
    targetDocumentCount: snapshots.length,
    sourceTextIncluded: false,
    documentIdentifiersIncluded: false,
    diagnostics: result
  };

  await mkdir(dirname(REPORT), { recursive: true });
  await writeFile(REPORT, JSON.stringify(report, null, 2) + "\n", "utf8");
  process.stdout.write(JSON.stringify({
    status: result.status,
    sourceDocuments: records.length,
    targetDocuments: snapshots.length,
    completeDocuments: result.completeDocuments,
    partialDocuments: result.partialDocuments,
    languages: result.languageMetrics,
    contextPatterns: result.contextPatterns.length,
    recurringResidualFingerprints: result.recurringResiduals.length,
    omittedRecurringPatterns: result.omittedRecurringPatterns,
    report: REPORT,
    sourceTextIncluded: false,
    documentIdentifiersIncluded: false
  }) + "\n");
}

main().catch(error => {
  process.stderr.write(String(error) + "\n");
  process.exitCode = 1;
});
