import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { TARGET_CORPUS_LANGUAGES } from "../dist/multilingual-corpus-readiness.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";
import { auditMultilingualHumanResponseManifest } from "./multilingual-human-response-audit.mjs";

async function countManifestRows(manifestPath) {
  const bytes = await readFile(manifestPath);
  const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const lines = source.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  let parseable = 0;
  let malformed = 0;
  const rows = [];
  const ids = new Set();
  for (let index = 0; index < lines.length; index += 1) {
    if (!lines[index].trim()) { malformed += 1; continue; }
    try {
      const row = JSON.parse(lines[index]);
      if (!row || typeof row !== "object" || Array.isArray(row) ||
          !row.receipt || typeof row.receipt !== "object") {
        malformed += 1;
        continue;
      }
      const id = row.receipt.responseId;
      if (typeof id === "string" && ids.has(id)) { malformed += 1; continue; }
      if (typeof id === "string") ids.add(id);
      parseable += 1;
      rows.push({ line: index + 1, receipt: row.receipt });
    } catch { malformed += 1; }
  }
  return { rows, parseable, malformed };
}

/**
 * Joins private-byte audit outcomes to the closed 30-language/97-variant scope.
 * "Received" and "bytes verified" are operational counts, never corpus admission.
 */
export async function buildMultilingualHumanResponseCoverageReport(manifestPath) {
  const [parsed, audit] = await Promise.all([
    countManifestRows(manifestPath),
    auditMultilingualHumanResponseManifest(manifestPath)
  ]);
  const auditByLine = new Map(audit.records.map(record => [record.line, record]));
  const variants = TARGET_CORPUS_LANGUAGES.flatMap(language =>
    TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[language].map(variantTag => {
      const rows = parsed.rows.filter(({ receipt }) =>
        receipt.language === language && receipt.variantTag === variantTag
      );
      const verified = rows.filter(({ line }) =>
        auditByLine.get(line)?.status === "bytes-verified-awaiting-independent-review"
      ).length;
      return {
        language,
        variantTag,
        receivedResponses: rows.length,
        byteVerifiedAwaitingIndependentReview: verified,
        blockedResponses: rows.length - verified,
        independentlyReviewedResponses: 0,
        admittedHumanResponses: 0,
        status: verified > 0 ? "awaiting-independent-review" : rows.length > 0 ? "blocked" : "no-human-responses-received",
        countsAsHumanCorpus: false
      };
    })
  );
  const assignedRows = parsed.rows.filter(({ receipt }) =>
    TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[receipt.language]?.includes(receipt.variantTag)
  );
  const unassignedRows = parsed.rows.filter(({ receipt }) => !(
    TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[receipt.language]?.includes(receipt.variantTag)
  )).map(({ line, receipt }) => ({
    line,
    language: receipt.language ?? null,
    variantTag: receipt.variantTag ?? null,
    reason: "language-or-variant-outside-target-scope"
  }));
  const verifiedCount = variants.reduce((sum, row) => sum + row.byteVerifiedAwaitingIndependentReview, 0);
  const blockedCount = variants.reduce((sum, row) => sum + row.blockedResponses, 0);
  return Object.freeze({
    schemaVersion: "multilingual-human-response-coverage-0.1.0",
    status: parsed.malformed === 0 && blockedCount === 0 && unassignedRows.length === 0
      ? "no-blocked-in-scope-responses"
      : "review-required",
    summary: {
      targetLanguages: TARGET_CORPUS_LANGUAGES.length,
      targetVariants: variants.length,
      manifestRows: parsed.parseable + parsed.malformed,
      parseableResponses: parsed.parseable,
      malformedRows: parsed.malformed,
      unassignedResponses: unassignedRows.length,
      byteVerifiedAwaitingIndependentReview: verifiedCount,
      blockedResponses: blockedCount,
      independentlyReviewedResponses: 0,
      admittedHumanResponses: 0,
      variantsWithReceivedResponses: variants.filter(row => row.receivedResponses > 0).length,
      variantsWithByteVerifiedResponses: variants.filter(row => row.byteVerifiedAwaitingIndependentReview > 0).length
    },
    languages: TARGET_CORPUS_LANGUAGES.map(language => {
      const rows = variants.filter(row => row.language === language);
      return {
        language,
        targetVariants: rows.length,
        receivedResponses: rows.reduce((sum, row) => sum + row.receivedResponses, 0),
        byteVerifiedAwaitingIndependentReview: rows.reduce((sum, row) => sum + row.byteVerifiedAwaitingIndependentReview, 0),
        blockedResponses: rows.reduce((sum, row) => sum + row.blockedResponses, 0),
        variantsWithResponses: rows.filter(row => row.receivedResponses > 0).length
      };
    }),
    variants,
    unassignedRows,
    malformedRows: parsed.malformed,
    countsAsHumanCorpus: false,
    interpretation: "La verificación de bytes no equivale a revisión independiente ni a admisión. Este informe no certifica identidad, consentimiento legal, originalidad, calidad lingüística ni representatividad."
  });
}

const invokedPath = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : "";
if (invokedPath && import.meta.url === invokedPath) {
  const manifestPath = process.argv[2];
  if (!manifestPath) {
    process.stderr.write("Uso: node scripts/multilingual-human-response-coverage.mjs <manifest.jsonl>\n");
    process.exitCode = 2;
  } else {
    try {
      const report = await buildMultilingualHumanResponseCoverageReport(manifestPath);
      process.stdout.write(JSON.stringify(report, null, 2) + "\n");
      if (report.summary.malformedRows > 0 || report.summary.unassignedResponses > 0 ||
          report.summary.blockedResponses > 0) process.exitCode = 1;
    } catch (error) {
      process.stderr.write(String(error?.message ?? error) + "\n");
      process.exitCode = 2;
    }
  }
}
