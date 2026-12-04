#!/usr/bin/env node
/**
 * RUNTIME-30 real-corpus smoke audit.
 *
 * Reads only through the verified private training-manifest reader. A bounded
 * per-language sample is processed in memory; source text is never persisted,
 * printed, or included in the aggregate report.
 */
import { pathToFileURL } from "node:url";
import path from "node:path";
import {
  processLanguageDocumentimport { assertExternalCorpusOperationDisabled } from "./external-corpus-policy.mjs";

} from "../dist/index.js";
import {
  consumeExternalTrainingRecords
} from "./read-external-training-manifest.mjs";

export const RUNTIME_EXTERNAL_CORPUS_AUDIT_SCHEMA_VERSION = "1.0.0";
export const RUNTIME_EXTERNAL_CORPUS_AUDIT_EXPECTED_LANGUAGES = Object.freeze([
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
]);
export const RUNTIME_EXTERNAL_CORPUS_AUDIT_DICTIONARY_LANGUAGES = Object.freeze([
  "zh", "ja", "th", "vi"
]);
export const DEFAULT_RUNTIME_EXTERNAL_CORPUS_AUDIT_MAX_PER_LANGUAGE = 20;
export const MAX_RUNTIME_EXTERNAL_CORPUS_AUDIT_MAX_PER_LANGUAGE = 500;

function fail(code, message) {
  const error = new TypeError(message);
  error.code = code;
  return error;
}

export function parseRuntimeExternalCorpusAuditOptions(args) {
  const values = new Map();
  for (const arg of args) {
    const match = /^--(manifest|max-per-language)=(.*)$/u.exec(arg);
    if (!match || values.has(match[1])) {
      throw fail("invalid-arguments", "Use --manifest=RUTA y, opcionalmente, --max-per-language=N.");
    }
    values.set(match[1], match[2]);
  }
  const manifestPath = values.get("manifest");
  if (typeof manifestPath !== "string" || manifestPath.trim().length === 0) {
    throw fail("manifest-required", "Se requiere --manifest=RUTA.");
  }
  const maxValue = values.get("max-per-language");
  const maxPerLanguage = maxValue === undefined
    ? DEFAULT_RUNTIME_EXTERNAL_CORPUS_AUDIT_MAX_PER_LANGUAGE
    : Number(maxValue);
  if (!Number.isSafeInteger(maxPerLanguage) || maxPerLanguage < 1 ||
      maxPerLanguage > MAX_RUNTIME_EXTERNAL_CORPUS_AUDIT_MAX_PER_LANGUAGE) {
    throw fail("invalid-sample-limit",
      "max-per-language debe estar entre 1 y " + MAX_RUNTIME_EXTERNAL_CORPUS_AUDIT_MAX_PER_LANGUAGE + ".");
  }
  return Object.freeze({
    manifestPath: path.resolve(manifestPath),
    maxPerLanguage
  });
}

function createLanguageCounters() {
  return {
    recordsSampled: 0,
    completeDocuments: 0,
    partialDocuments: 0,
    rejectedDocuments: 0,
    reconstructionFailures: 0,
    nonProjectOwnedSegmentations: 0,
    wordComplete: 0,
    wordPartial: 0,
    sentenceComplete: 0,
    sentencePartial: 0,
    graphemeComplete: 0,
    graphemePartial: 0
  };
}

function countSegmentation(target, result, key) {
  if (!result || result.segmenter !== "project-owned") {
    target.nonProjectOwnedSegmentations++;
  }
  if (result?.status === "complete") target[key + "Complete"]++;
  else if (result?.status === "partial") target[key + "Partial"]++;
  else target.rejectedDocuments++;
  if (result?.coverage && result.coverage.uncoveredTextUnitsUtf16 !== 0) {
    target.reconstructionFailures++;
  }
}

function summarizeCounters(counters) {
  const languages = RUNTIME_EXTERNAL_CORPUS_AUDIT_EXPECTED_LANGUAGES.map(languageBase => {
    const item = counters.get(languageBase);
    return Object.freeze({
      languageBase,
      ...item
    });
  });
  const sampledLanguages = languages.filter(item => item.recordsSampled > 0).length;
  const dictionaryLanguagesObserved = RUNTIME_EXTERNAL_CORPUS_AUDIT_DICTIONARY_LANGUAGES.filter(language =>
    languages.some(item => item.languageBase === language && item.wordPartial > 0)
  );
  const unexpectedPartialWordLanguages = languages.filter(item =>
    item.wordPartial > 0 &&
    !RUNTIME_EXTERNAL_CORPUS_AUDIT_DICTIONARY_LANGUAGES.includes(item.languageBase)
  ).map(item => item.languageBase);
  const missingLanguages = languages.filter(item => item.recordsSampled === 0)
    .map(item => item.languageBase);
  const totals = languages.reduce((result, item) => {
    for (const key of [
      "recordsSampled", "completeDocuments", "partialDocuments", "rejectedDocuments",
      "reconstructionFailures", "nonProjectOwnedSegmentations", "wordComplete",
      "wordPartial", "sentenceComplete", "sentencePartial", "graphemeComplete",
      "graphemePartial"
    ]) result[key] += item[key];
    return result;
  }, {
    recordsSampled: 0, completeDocuments: 0, partialDocuments: 0,
    rejectedDocuments: 0, reconstructionFailures: 0,
    nonProjectOwnedSegmentations: 0, wordComplete: 0, wordPartial: 0,
    sentenceComplete: 0, sentencePartial: 0, graphemeComplete: 0, graphemePartial: 0
  });
  return {
    languages,
    sampledLanguages,
    missingLanguages,
    dictionaryLanguagesObserved,
    unexpectedPartialWordLanguages,
    totals
  };
}

export async function auditRuntimeOnExternalCorpus(options, dependencies = {}) {
  assertExternalCorpusOperationDisabled("audit-runtime-on-external-corpus.mjs");
  if (!options || typeof options.manifestPath !== "string" || options.manifestPath.length === 0) {
    throw fail("manifest-required", "Se requiere la ruta del manifiesto de entrenamiento.");
  }
  const maxPerLanguage = options.maxPerLanguage ??
    DEFAULT_RUNTIME_EXTERNAL_CORPUS_AUDIT_MAX_PER_LANGUAGE;
  if (!Number.isSafeInteger(maxPerLanguage) || maxPerLanguage < 1 ||
      maxPerLanguage > MAX_RUNTIME_EXTERNAL_CORPUS_AUDIT_MAX_PER_LANGUAGE) {
    throw fail("invalid-sample-limit", "El límite por idioma está fuera del rango permitido.");
  }
  const consume = dependencies.consumeExternalTrainingRecords ?? consumeExternalTrainingRecords;
  const processDocument = dependencies.processLanguageDocument ?? processLanguageDocument;
  if (typeof consume !== "function" || typeof processDocument !== "function") {
    throw fail("invalid-dependency", "El lector y el runtime deben ser funciones.");
  }

  const counters = new Map(
    RUNTIME_EXTERNAL_CORPUS_AUDIT_EXPECTED_LANGUAGES.map(languageBase =>
      [languageBase, createLanguageCounters()]
    )
  );
  const documentsByLanguage = new Map(
    RUNTIME_EXTERNAL_CORPUS_AUDIT_EXPECTED_LANGUAGES.map(languageBase => [languageBase, 0])
  );
  let manifestRecordsRead = 0;
  let unknownLanguageRecords = 0;
  let processingExceptions = 0;

  const reader = await consume(
    { manifestPath: path.resolve(options.manifestPath) },
    async record => {
      manifestRecordsRead++;
      const languageBase = record?.languageBase;
      const target = counters.get(languageBase);
      if (!target) {
        unknownLanguageRecords++;
        return;
      }
      if (target.recordsSampled >= maxPerLanguage) return;

      const sampleIndex = (documentsByLanguage.get(languageBase) ?? 0) + 1;
      documentsByLanguage.set(languageBase, sampleIndex);
      target.recordsSampled++;
      let result;
      try {
        const bytes = new TextEncoder().encode(record.text);
        result = processDocument({
          projectId: "runtime-30-private-corpus-smoke",
          documentId: "external-" + languageBase + "-" + sampleIndex,
          revision: 1,
          fileName: languageBase + "-sample-" + sampleIndex + ".txt",
          bytes,
          encoding: "utf-8",
          languageTag: languageBase
        });
      } catch {
        processingExceptions++;
        target.rejectedDocuments++;
        return;
      }

      if (!result || !["complete", "partial"].includes(result.status)) {
        target.rejectedDocuments++;
        return;
      }
      if (result.status === "complete") target.completeDocuments++;
      else target.partialDocuments++;

      if (result.source?.reconstructionExact !== true ||
          result.document?.text !== record.text) {
        target.reconstructionFailures++;
      }
      const segmentation = result.segmentation;
      countSegmentation(target, segmentation?.grapheme, "grapheme");
      countSegmentation(target, segmentation?.word, "word");
      countSegmentation(target, segmentation?.sentence, "sentence");
    }
  );

  const summary = summarizeCounters(counters);
  const expectedDictionaryLanguages = [...RUNTIME_EXTERNAL_CORPUS_AUDIT_DICTIONARY_LANGUAGES];
  const dictionaryLanguageCoverageComplete = expectedDictionaryLanguages.every(language =>
    summary.dictionaryLanguagesObserved.includes(language)
  );
  const status =
    reader?.status === "consumed" &&
    summary.sampledLanguages === RUNTIME_EXTERNAL_CORPUS_AUDIT_EXPECTED_LANGUAGES.length &&
    summary.missingLanguages.length === 0 &&
    summary.unexpectedPartialWordLanguages.length === 0 &&
    dictionaryLanguageCoverageComplete &&
    summary.totals.rejectedDocuments === 0 &&
    summary.totals.reconstructionFailures === 0 &&
    summary.totals.nonProjectOwnedSegmentations === 0 &&
    unknownLanguageRecords === 0 &&
    processingExceptions === 0
      ? "passed"
      : "failed";

  return Object.freeze({
    schemaVersion: RUNTIME_EXTERNAL_CORPUS_AUDIT_SCHEMA_VERSION,
    status,
    operation: "audit-runtime-on-private-external-corpus",
    samplePolicy: "first-records-in-verified-manifest-stream-order-per-language",
    maxPerLanguage,
    expectedLanguageCount: RUNTIME_EXTERNAL_CORPUS_AUDIT_EXPECTED_LANGUAGES.length,
    manifestRecordsRead,
    reader: Object.freeze({
      status: reader?.status ?? "unavailable",
      recordCount: reader?.recordCount ?? 0,
      fileCount: reader?.fileCount ?? 0,
      verifiedBytes: reader?.totalVerifiedBytes ?? 0,
      manifestSha256: reader?.manifestSha256 ?? null
    }),
    coverage: Object.freeze({
      sampledLanguages: summary.sampledLanguages,
      missingLanguages: Object.freeze(summary.missingLanguages),
      dictionaryLanguagesExpected: expectedDictionaryLanguages.length,
      dictionaryLanguagesObserved: Object.freeze(summary.dictionaryLanguagesObserved),
      unexpectedPartialWordLanguages: Object.freeze(summary.unexpectedPartialWordLanguages)
    }),
    totals: Object.freeze(summary.totals),
    languages: Object.freeze(summary.languages),
    privacy: Object.freeze({
      rawTextsPersisted: false,
      rawTextsPrinted: false,
      externalRowsMergedIntoOwnCorpus: false,
      independentGoldValidation: false
    }),
    errors: Object.freeze({
      unknownLanguageRecords,
      processingExceptions
    })
  });
}

export function usageText() {
  return [
    "Audita RUNTIME-30 sobre una muestra acotada del corpus privado ya verificado.",
    "  node scripts/audit-runtime-on-external-corpus.mjs --manifest=RUTA/manifest.json",
    "  --max-per-language=20 (predeterminado; máximo 500; smoke técnico, no evaluación gold)",
    "Solo imprime métricas agregadas; nunca imprime ni persiste frases."
  ].join("\n");
}

async function main() {
  try {
    const options = parseRuntimeExternalCorpusAuditOptions(process.argv.slice(2));
    const result = await auditRuntimeOnExternalCorpus(options);
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    if (result.status !== "passed") process.exitCode = 1;
  } catch (error) {
    process.stderr.write(JSON.stringify({
      status: "failed",
      errorCode: typeof error?.code === "string" ? error.code : "runtime-external-corpus-audit-failed"
    }) + "\n");
    process.exitCode = 1;
  }
}

const isMain = process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) await main();
