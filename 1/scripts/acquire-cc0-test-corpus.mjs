#!/usr/bin/env node
import { assertExternalCorpusOperationDisabled } from "./external-corpus-policy.mjs";
/**
 * Real-world CC0 text corpus acquisition for RUNTIME-30 functional tests ONLY.
 * This is separate from legacy model-training ingestion. It accepts only original
 * Tatoeba sentences with an exact CC0 1.0 API label, excludes translations/audio,
 * tests the public TypeScript runtime, and writes source text only to a private
 * untracked directory. No training, embeddings, n-gram profiles or product content.
 */
import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  assertPrivateOutputDirectoryPhysical,
  buildTatoebaSearchUrl,
  ensurePrivateOutputDirectory,
  loadSourceRegistry,
  sourceLanguageCode,
  validateNextPageUrl
} from "./acquire-tatoeba-corpus.mjs";
import { processLanguageDocument } from "../dist/index.js";

const LICENSE = "CC0 1.0";
const LICENSE_URL = "https://creativecommons.org/publicdomain/zero/1.0/";
const MAX_PAGES_PER_LANGUAGE = 100;
const CONTACT_PATTERN = /(?:[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|https?:\/\/\S+|(?:\+?\d[\s().-]*){8,})/iu;

function positiveInteger(value, name, maximum) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > maximum) {
    throw new TypeError(name + " debe ser un entero entre 1 y " + maximum + ".");
  }
  return parsed;
}

export function parseOptions(args) {
  const values = new Map();
  let help = false;
  for (const arg of args) {
    if (arg === "--help") {
      if (help) throw new TypeError("Opción duplicada: --help");
      help = true;
      continue;
    }
    const match = /^--([a-z-]+)=(.*)$/u.exec(arg);
    if (!match) throw new TypeError("Argumento no reconocido: " + arg);
    if (values.has(match[1])) throw new TypeError("Opción duplicada: --" + match[1]);
    values.set(match[1], match[2]);
  }
  const allowed = new Set(["max-per-language", "page-size", "delay-ms", "timeout-ms", "output-dir"]);
  for (const key of values.keys()) {
    if (!allowed.has(key)) throw new TypeError("Opción no reconocida: --" + key);
  }
  const maxPerLanguage = positiveInteger(values.get("max-per-language") ?? "30", "max-per-language", 500);
  const pageSize = positiveInteger(values.get("page-size") ?? "250", "page-size", 1000);
  const delayMs = Number(values.get("delay-ms") ?? "150");
  if (!Number.isInteger(delayMs) || delayMs < 0 || delayMs > 60000) {
    throw new TypeError("delay-ms debe estar entre 0 y 60000.");
  }
  const timeoutMs = positiveInteger(values.get("timeout-ms") ?? "15000", "timeout-ms", 120000);
  const outputValue = values.get("output-dir");
  if (outputValue !== undefined && !outputValue.trim()) {
    throw new TypeError("--output-dir requiere una ruta no vacía.");
  }
  return Object.freeze({
    maxPerLanguage,
    pageSize,
    delayMs,
    timeoutMs,
    outputDirectory: outputValue ? path.resolve(outputValue) : null,
    help
  });
}

export function normalizeCC0TestSentence(raw, language, capturedAt, queryUrl) {
  const skip = (reason) => ({ record: null, reason });
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return skip("invalid-record");
  if (!Number.isSafeInteger(raw.id) || raw.id < 1) return skip("invalid-id");
  if (raw.lang !== sourceLanguageCode(language)) return skip("language-mismatch");
  let sourceQuery;
  try { sourceQuery = new URL(String(queryUrl)); } catch { return skip("invalid-source-query"); }
  if (sourceQuery.searchParams.get("origin") !== "original") return skip("original-filter-missing");
  if (raw.base !== undefined && raw.base !== null && raw.base !== 0 && raw.base !== "0") return skip("not-original-sentence");
  if (raw.license !== LICENSE) return skip("license-not-cc0");
  if (raw.is_unapproved !== false || raw.is_orphan === true) return skip("unapproved-or-orphan");
  if (typeof raw.text !== "string" || raw.text.length === 0 || raw.text.length > 20000) {
    return skip("invalid-text");
  }
  if (raw.text.trim() !== raw.text) return skip("surrounding-whitespace");
  if (CONTACT_PATTERN.test(raw.text)) return skip("potential-contact-information");

  const record = Object.freeze({
    schemaVersion: "runtime-30-external-test-record/1.0.0",
    recordId: "tatoeba:" + raw.id,
    source: "tatoeba",
    sourceSentenceId: raw.id,
    sourceSentenceUrl: "https://tatoeba.org/en/sentences/show/" + raw.id,
    sourceApiQueryUrl: String(queryUrl),
    languageBase: language.base,
    languageName: language.name,
    sourceLanguageCode: raw.lang,
    text: raw.text,
    license: LICENSE,
    licenseUrl: LICENSE_URL,
    capturedAt,
    textSha256: createHash("sha256").update(raw.text, "utf8").digest("hex"),
    usagePurpose: "runtime-functional-tests-only",
    split: "test",
    notForModelTraining: true,
    notForProductContent: true,
    notForRedistribution: true,
    reviewStatus: "external-source-not-human-adjudicated"
  });
  return { record, reason: null };
}

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

async function wait(milliseconds) {
  if (milliseconds > 0) await new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function fetchJson(url, options, fetchImpl) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs);
    try {
      const response = await fetchImpl(url, {
        signal: controller.signal,
        headers: {
          accept: "application/json",
          "user-agent": "MotorLiterario-RUNTIME30-CC0-Functional-Tests/1.0"
        }
      });
      if (!response.ok) {
        const error = new Error("Tatoeba API respondió HTTP " + response.status + ".");
        error.code = "http-" + response.status;
        if (response.status >= 500 || response.status === 429) throw error;
        throw Object.assign(error, { permanent: true });
      }
      return await response.json();
    } catch (error) {
      lastError = error;
      if (error?.permanent || attempt === 2) break;
      await wait(500 * (attempt + 1));
    } finally {
      clearTimeout(timer);
    }
  }
  const safeError = new Error("No se pudo consultar Tatoeba después de 3 intentos.");
  safeError.code = typeof lastError?.code === "string" ? lastError.code : "network-or-timeout";
  throw safeError;
}

async function testRecordWithRuntime(record, index) {
  const bytes = new TextEncoder().encode(record.text);
  const result = processLanguageDocument({
    projectId: "runtime-30-cc0-functional-tests",
    documentId: "tatoeba-" + record.sourceSentenceId + "-" + index,
    revision: 0,
    fileName: "cc0-" + record.languageBase + ".txt",
    bytes,
    encoding: "utf-8",
    languageTag: record.languageBase
  });
  const reconstructed = result.status !== "rejected" &&
    result.status !== "unavailable" &&
    result.document?.integrity?.reconstructionExact === true;
  return Object.freeze({
    status: result.status,
    reconstructed,
    rejected: result.status === "rejected" || result.status === "unavailable"
  });
}

async function acquireLanguage(language, options, dependencies, capturedAt) {
  const fetchImpl = dependencies.fetchImpl ?? globalThis.fetch;
  let pageUrl = buildTatoebaSearchUrl({
    languageCode: sourceLanguageCode(language),
    license: LICENSE,
    limit: options.pageSize
  });
  pageUrl.searchParams.set("origin", "original");
  let pages = 0;
  const records = [];
  const seenIds = new Set();
  const seenHashes = new Set();
  const skipped = Object.create(null);

  while (pageUrl && records.length < options.maxPerLanguage) {
    if (pages >= MAX_PAGES_PER_LANGUAGE) {
      throw Object.assign(new Error("Se alcanzó el límite de paginación."), { code: "page-limit" });
    }
    const payload = await fetchJson(pageUrl, options, fetchImpl);
    pages++;
    if (!Array.isArray(payload?.data) || !payload?.paging ||
        typeof payload.paging.has_next !== "boolean") {
      throw Object.assign(new Error("Respuesta Tatoeba incompleta."), { code: "invalid-api-response" });
    }
    for (const raw of payload.data) {
      const normalized = normalizeCC0TestSentence(raw, language, capturedAt, pageUrl);
      if (!normalized.record) {
        skipped[normalized.reason] = (skipped[normalized.reason] ?? 0) + 1;
        continue;
      }
      if (seenIds.has(normalized.record.sourceSentenceId)) {
        skipped.duplicateId = (skipped.duplicateId ?? 0) + 1;
        continue;
      }
      if (seenHashes.has(normalized.record.textSha256)) {
        skipped.duplicateText = (skipped.duplicateText ?? 0) + 1;
        continue;
      }
      seenIds.add(normalized.record.sourceSentenceId);
      seenHashes.add(normalized.record.textSha256);
      records.push(normalized.record);
      if (records.length >= options.maxPerLanguage) break;
    }
    if (!payload.paging.has_next || records.length >= options.maxPerLanguage) {
      pageUrl = null;
    } else {
      if (!payload.paging.next) {
        throw Object.assign(new Error("Tatoeba indicó otra página sin enlace siguiente."), { code: "missing-next-page" });
      }
      pageUrl = validateNextPageUrl(payload.paging.next);
      await wait(options.delayMs);
    }
  }
  return Object.freeze({ records, pages, skipped });
}

async function writePrivateFile(filePath, contents) {
  await writeFile(filePath, contents, { encoding: "utf8", flag: "wx", mode: 0o600 });
}

export async function acquireAndTestCC0Corpus(options, dependencies = {}) {
  if (!options || typeof options !== "object" || !options.outputDirectory) {
    throw new TypeError("Debe indicar un directorio privado --output-dir=RUTA.");
  }
  const { registry, tatoeba } = await loadSourceRegistry(dependencies.registryPath);
  const testAuthorization = registry.testOnlyAuthorization;
  if (testAuthorization?.purpose !== "runtime-functional-tests-only" ||
      JSON.stringify(testAuthorization.acceptedLicenses) !== JSON.stringify([LICENSE]) ||
      testAuthorization.modelTrainingAllowed !== false ||
      testAuthorization.productContentAllowed !== false ||
      testAuthorization.redistributionAllowed !== false ||
      JSON.stringify(tatoeba.testOnlyLicensesAllowed) !== JSON.stringify([LICENSE])) {
    throw new Error("El registro de fuentes no autoriza exactamente CC0 1.0 para pruebas funcionales; adquisición bloqueada.");
  }
  if (tatoeba.languageCodes.length !== 30) {
    throw new Error("El registro de idiomas no contiene exactamente las 30 lenguas objetivo.");
  }
  const outputDirectory = path.resolve(options.outputDirectory);
  await assertPrivateOutputDirectoryPhysical(outputDirectory);
  await ensurePrivateOutputDirectory(outputDirectory);
  await assertPrivateOutputDirectoryPhysical(outputDirectory);

  const capturedAt = dependencies.capturedAt ?? new Date().toISOString();
  const languageReports = [];
  const manifestLanguages = [];
  let totalRecords = 0;
  let totalRuntimeComplete = 0;
  let totalRuntimePartial = 0;
  let totalRuntimeRejected = 0;
  let totalReconstructionFailures = 0;
  let totalPages = 0;

  for (const language of tatoeba.languageCodes) {
    try {
      const acquired = await acquireLanguage(language, options, dependencies, capturedAt);
      const tested = [];
      for (let index = 0; index < acquired.records.length; index++) {
        const runtime = await testRecordWithRuntime(acquired.records[index], index);
        tested.push(runtime);
        if (runtime.status === "complete") totalRuntimeComplete++;
        else if (runtime.status === "partial") totalRuntimePartial++;
        if (runtime.rejected) totalRuntimeRejected++;
        if (!runtime.reconstructed) totalReconstructionFailures++;
      }

      const recordProvenance = acquired.records.map((record) => ({
        recordId: record.recordId,
        sourceSentenceUrl: record.sourceSentenceUrl,
        languageBase: record.languageBase,
        sourceLanguageCode: record.sourceLanguageCode,
        license: record.license,
        textSha256: record.textSha256
      }));
      manifestLanguages.push({
        languageBase: language.base,
        recordsAcquired: acquired.records.length,
        license: LICENSE,
        recordSetSha256: sha256(JSON.stringify(recordProvenance)),
        records: recordProvenance
      });

      totalPages += acquired.pages;
      totalRecords += acquired.records.length;
      languageReports.push({
        languageBase: language.base,
        sourceLanguageCode: sourceLanguageCode(language),
        recordsAcquired: acquired.records.length,
        pagesRead: acquired.pages,
        runtimeComplete: tested.filter((item) => item.status === "complete").length,
        runtimePartial: tested.filter((item) => item.status === "partial").length,
        runtimeRejected: tested.filter((item) => item.rejected).length,
        reconstructionFailures: tested.filter((item) => !item.reconstructed).length,
        skippedByReason: acquired.skipped,
        acquisitionError: null
      });
    } catch (error) {
      languageReports.push({
        languageBase: language.base,
        sourceLanguageCode: sourceLanguageCode(language),
        recordsAcquired: 0,
        pagesRead: 0,
        runtimeComplete: 0,
        runtimePartial: 0,
        runtimeRejected: 0,
        reconstructionFailures: 0,
        skippedByReason: {},
        acquisitionError: typeof error?.code === "string" ? error.code : "acquisition-failed"
      });
    }
  }

  const languagesWithData = languageReports.filter((item) => item.recordsAcquired > 0).length;
  const status = languagesWithData === 30 &&
    totalRecords > 0 &&
    totalRuntimeRejected === 0 &&
    totalReconstructionFailures === 0 &&
    languageReports.every((item) => item.acquisitionError === null)
    ? "complete"
    : "coverage-gap-or-runtime-failure";

  const manifest = {
    schemaVersion: "runtime-30-cc0-test-manifest/1.0.0",
    sourceRegistry: registry.registryId,
    source: "tatoeba",
    capturedAt,
    status,
    targetLanguageCount: 30,
    languagesWithData,
    totalRecords,
    licensePolicy: {
      accepted: [LICENSE],
      denied: ["CC BY 2.0 FR", "CC BY-SA 4.0", "CC BY-NC", "CC BY-ND", "PROBLEM", "unknown", "unverified"],
      exactApiLicenseRequired: true
    },
    usagePurpose: "runtime-functional-tests-only",
    modelTrainingPermitted: false,
    productContentPermitted: false,
    redistributionPermitted: false,
    rawTextIncludedInManifest: false,
    rawTextWrittenToDisk: false,
    languages: manifestLanguages,
    languageCount: manifestLanguages.length
  };
  const report = {
    schemaVersion: "runtime-30-cc0-test-report/1.0.0",
    status,
    source: "tatoeba",
    license: LICENSE,
    usagePurpose: "runtime-functional-tests-only",
    targetLanguages: 30,
    languagesWithData,
    languagesWithoutData: languageReports.filter((item) => item.recordsAcquired === 0).map((item) => item.languageBase),
    totalRecords,
    totalPages,
    runtimeComplete: totalRuntimeComplete,
    runtimePartial: totalRuntimePartial,
    runtimeRejected: totalRuntimeRejected,
    reconstructionFailures: totalReconstructionFailures,
    trainingExecuted: false,
    modelArtifactsCreated: false,
    productContentCreated: false,
    rawTextPrinted: false,
    rawTextPersistedToDisk: false,
    rawTextUploadedAsArtifact: false,
    rawTextStoredInRepository: false,
    runnerOrLocalPrivateDirectoryContainsMetadataOnly: true,
    manifestSha256: sha256(JSON.stringify(manifest, null, 2) + "\n"),
    languages: languageReports
  };

  await writePrivateFile(path.join(outputDirectory, "cc0-test-manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  await writePrivateFile(path.join(outputDirectory, "cc0-test-report.json"), JSON.stringify(report, null, 2) + "\n");
  return Object.freeze({ status, outputDirectory, report, manifest });
}

export function usageText() {
  return [
    "Adquisición real Tatoeba CC0 para pruebas funcionales RUNTIME-30 (no entrenamiento):",
    "  node scripts/acquire-cc0-test-corpus.mjs --output-dir=RUTA_PRIVADA --max-per-language=30",
    "Solo acepta licencia API exacta CC0 1.0; no descarga traducciones ni audio.",
    "Procesa cada texto con processLanguageDocument y conserva datos solo en la ruta privada.",
    "Opciones: --output-dir=RUTA, --max-per-language=1..500, --page-size=1..1000,",
    "          --delay-ms=0..60000, --timeout-ms=1..120000, --help"
  ].join("\n");
}

async function main() {
  const options = parseOptions(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(usageText() + "\n");
    return;
  }
  assertExternalCorpusOperationDisabled("acquire-cc0-test-corpus.mjs");
  if (!options.outputDirectory) {
    throw new TypeError("Debe indicar --output-dir=RUTA; no se permite una ruta de salida implícita.");
  }
  const result = await acquireAndTestCC0Corpus(options);
  process.stdout.write(JSON.stringify(result.report, null, 2) + "\n");
  if (result.status !== "complete") process.exitCode = 1;
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  main().catch((error) => {
    process.stderr.write(String(error?.message ?? "Error de adquisición CC0.") + "\n");
    process.exitCode = 1;
  });
}
