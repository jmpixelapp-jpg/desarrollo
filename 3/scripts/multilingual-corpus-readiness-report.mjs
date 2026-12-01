import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { auditMultilingualCorpusManifest } from "./multilingual-corpus-file-audit.mjs";
import {
  assessMultilingualCorpusReadiness,
  MULTILINGUAL_CORPUS_MIN_DOCUMENTS_PER_VARIANT,
  MULTILINGUAL_CORPUS_MIN_SOURCES_PER_VARIANT,
  TARGET_CORPUS_LANGUAGES
} from "../dist/multilingual-corpus-readiness.js";
import { createTargetCorpusVariantScope } from "../dist/multilingual-corpus-target-variants.js";

async function readManifest(manifestPath) {
  const bytes = await readFile(manifestPath);
  const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const lines = source.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  const records = [];
  const errors = [];
  const recordIds = new Set();
  for (let index = 0; index < lines.length; index += 1) {
    if (lines[index].trim() === "") { errors.push({ line: index + 1, reason: "blank-manifest-line" }); continue; }
    try {
      const record = JSON.parse(lines[index]);
      if (!record || typeof record !== "object" || Array.isArray(record)) throw new TypeError("record-must-be-object");
      if (typeof record.recordId === "string" && record.recordId.length > 0) {
        if (recordIds.has(record.recordId)) {
          errors.push({ line: index + 1, reason: "duplicate-record-id" });
          continue;
        }
        recordIds.add(record.recordId);
      }
      if (!TARGET_CORPUS_LANGUAGES.includes(record.language)) {
        errors.push({ line: index + 1, reason: "language-outside-target-scope" });
        continue;
      }
      records.push({ line: index + 1, record });
    } catch (error) { errors.push({ line: index + 1, reason: error instanceof SyntaxError ? "invalid-json" : String(error?.message ?? error) }); }
  }
  return { records, errors };
}

/** Build an evidence-aware report; byte verification overrides producer digest flags. */
export async function buildMultilingualCorpusReadinessReport(manifestPath) {
  const [parsed, fileAudit] = await Promise.all([
    readManifest(manifestPath),
    auditMultilingualCorpusManifest(manifestPath)
  ]);
  const byteAuditByLine = new Map(fileAudit.records.map(row => [row.line, row]));
  const targetVariantScope = createTargetCorpusVariantScope();
  const isTargetVariant = record =>
    Array.isArray(targetVariantScope[record.language]) &&
    targetVariantScope[record.language].includes(record.variantTag);
  const unassignedRows = parsed.records
    .filter(({ record }) => !isTargetVariant(record))
    .map(({ line, record }) => ({
      line,
      language: record.language,
      variantTag: record.variantTag ?? null,
      reason: "variant-outside-target-scope"
    }));
  const scopedRecords = parsed.records.filter(({ record }) => isTargetVariant(record));
  const evidenceRecords = scopedRecords.map(({ line, record }) => {
    const byteResult = byteAuditByLine.get(line);
    const verified = byteResult?.status === "verified-bytes";
    return {
      ...record,
      sourceDigestStatus: verified ? "verified" : "mismatch",
      canonicalDigestStatus: verified ? "verified" : "mismatch"
    };
  });
  const readiness = assessMultilingualCorpusReadiness({
    records: evidenceRecords,
    targetVariantTagsByLanguage: createTargetCorpusVariantScope()
  });
  const acceptedIdsByLanguage = new Map(readiness.languages.map(language => [
    language.language,
    new Set(language.acceptedRecordIds)
  ]));
  const variants = readiness.languages.flatMap(language => language.variantCoverage.variants.map(variant => {
    const rows = scopedRecords.filter(({ record }) =>
      record.language === language.language && record.variantTag === variant.variantTag
    );
    const acceptedIds = acceptedIdsByLanguage.get(language.language) ?? new Set();
    const byteVerifiedRows = rows.filter(({ line }) =>
      byteAuditByLine.get(line)?.status === "verified-bytes"
    ).length;
    const byteBlockedRows = rows.length - byteVerifiedRows;
    const acceptedRecordCount = rows.filter(({ record }) => acceptedIds.has(record.recordId)).length;
    const missing = {
      documents: Math.max(0, MULTILINGUAL_CORPUS_MIN_DOCUMENTS_PER_VARIANT - variant.acceptedDocumentCount),
      independentSources: Math.max(0, MULTILINGUAL_CORPUS_MIN_SOURCES_PER_VARIANT - variant.distinctSourceCount),
      sourceOwners: Math.max(0, 2 - variant.distinctSourceOwnerCount),
      genres: Math.max(0, 2 - variant.distinctGenreCount),
      partitions: ["development", "validation", "test"].filter(partition => !variant.partitions.includes(partition))
    };
    return {
      language: language.language,
      variantTag: variant.variantTag,
      status: variant.blockers.length === 0 ? "candidate-ready-for-independent-review" : "blocked",
      receivedRows: rows.length,
      byteVerifiedRows,
      byteBlockedRows,
      observedRows: rows.filter(({line})=>(byteAuditByLine.get(line)?.observations?.length??0)>0).length,
      observations: [...new Set(rows.flatMap(({line})=>byteAuditByLine.get(line)?.observations??[]))],
      structurallyAcceptedRecordCount: acceptedRecordCount,
      acceptedDocumentCount: variant.acceptedDocumentCount,
      distinctSourceCount: variant.distinctSourceCount,
      distinctSourceOwnerCount: variant.distinctSourceOwnerCount,
      distinctGenreCount: variant.distinctGenreCount,
      partitions: variant.partitions,
      missing,
      blockers: variant.blockers
    };
  }));
  const observedEvidenceRows=scopedRecords.filter(({line})=>(byteAuditByLine.get(line)?.observations?.length??0)>0).length;
  const observationCount=scopedRecords.reduce((sum,{line})=>sum+(byteAuditByLine.get(line)?.observations?.length??0),0);
  const byteVerifiedEvidenceRows = scopedRecords.filter(({ line }) => byteAuditByLine.get(line)?.status === "verified-bytes").length;
  const byteBlockedEvidenceRows = scopedRecords.length - byteVerifiedEvidenceRows;
  const structurallyAccepted = readiness.languages.reduce((sum, language) => sum + language.acceptedDocumentCount, 0);
  const languages = readiness.languages.map(language => {
    const rows = scopedRecords.filter(({ record }) => record.language === language.language);
    const languageVariants = variants.filter(variant => variant.language === language.language);
    return {
      language: language.language,
      targetVariantCount: language.variantCoverage.targetVariantTags.length,
      receivedRows: rows.length,
      byteVerifiedRows: rows.filter(({ line }) => byteAuditByLine.get(line)?.status === "verified-bytes").length,
      observedRows: rows.filter(({line})=>(byteAuditByLine.get(line)?.observations?.length??0)>0).length,
      observationCount: rows.reduce((sum,{line})=>sum+(byteAuditByLine.get(line)?.observations?.length??0),0),
      observations: [...new Set(rows.flatMap(({line})=>byteAuditByLine.get(line)?.observations??[]))],
      structurallyAcceptedDocuments: language.acceptedDocumentCount,
      rejectedRecordCount: language.rejectedRecords.length,
      candidateReadyVariantCount: languageVariants.filter(variant => variant.status === "candidate-ready-for-independent-review").length,
      blockedVariantCount: languageVariants.filter(variant => variant.status === "blocked").length,
      missingVariantTags: language.variantCoverage.missingVariantTags
    };
  });
  return {
    schemaVersion: "multilingual-corpus-readiness-audit-1.0.0",
    status: readiness.status,
    summary: {
      targetLanguageCount: readiness.languageCount,
      targetVariantCount: variants.length,
      manifestRows: parsed.records.length + parsed.errors.length,
      parseableEvidenceRows: parsed.records.length,
      malformedRows: parsed.errors.length,
      byteVerifiedRows: byteVerifiedEvidenceRows,
      byteBlockedRows: byteBlockedEvidenceRows,
      observedRows: observedEvidenceRows,
      observationCount,
      rawFileAuditObservedRows: fileAudit.observedRecordCount,
      rawFileAuditObservationCount: fileAudit.observationCount,
      rawFileAuditRows: fileAudit.manifestRecordCount,
      rawFileAuditVerifiedRows: fileAudit.verifiedRecordCount,
      rawFileAuditBlockedRows: fileAudit.blockedRecordCount,
      unassignedParseableRows: unassignedRows.length,
      structurallyAcceptedDocuments: structurallyAccepted,
      candidateReadyLanguages: readiness.candidateReadyLanguageCount,
      partialLanguages: readiness.partialLanguageCount,
      blockedLanguages: readiness.blockedLanguageCount,
      candidateReadyVariants: variants.filter(item => item.status === "candidate-ready-for-independent-review").length,
      blockedVariants: variants.filter(item => item.status === "blocked").length,
      languagesWithReceivedRows: languages.filter(item => item.receivedRows > 0).length,
      languagesWithByteVerifiedRows: languages.filter(item => item.byteVerifiedRows > 0).length
    },
    languages,
    variants,
    rejectedRecords: readiness.languages.flatMap(language => language.rejectedRecords.map(item => ({ language: language.language, ...item }))),
    malformedRows: parsed.errors,
    unassignedRows,
    fileAudit,
    readinessLimitations: readiness.limitations,
    interpretation: "candidate-ready-for-independent-review no es validación humana ni certificación de adquisición. Este informe no autentica autoría, permisos, privacidad, revisores ni calidad lingüística."
  };
}

const invokedPath = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : "";
if (invokedPath && import.meta.url === invokedPath) {
  const manifestPath = process.argv[2];
  if (!manifestPath) {
    process.stderr.write("Uso: node scripts/multilingual-corpus-readiness-report.mjs <manifest.jsonl>\n");
    process.exitCode = 2;
  } else {
    try {
      const report = await buildMultilingualCorpusReadinessReport(manifestPath);
      process.stdout.write(JSON.stringify(report, null, 2) + "\n");
      if (report.summary.blockedVariants > 0 || report.summary.malformedRows > 0) process.exitCode = 1;
    } catch (error) {
      process.stderr.write(String(error?.message ?? error) + "\n");
      process.exitCode = 2;
    }
  }
}
