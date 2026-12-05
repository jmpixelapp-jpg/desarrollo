#!/usr/bin/env node
import { assertExternalCorpusOperationDisabled } from "./external-corpus-policy.mjs";
/**
 * Owner-authorized, training-only Tatoeba intake.
 * Uses Node built-ins only. It does not run inside the product runtime.
 */
import { createHash } from "node:crypto";
import { access, mkdir, readFile, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIRECTORY = path.resolve(SCRIPT_DIRECTORY, "..");
const REPOSITORY_ROOT = path.resolve(PROJECT_DIRECTORY, "..");
const PRIVATE_ACQUIRED_DIRECTORY = path.join(PROJECT_DIRECTORY, "data", "external-corpus", "acquired");
const REGISTRY_PATH = path.join(PROJECT_DIRECTORY, "data", "external-corpus", "sources.json");
const DEFAULT_OUTPUT_DIRECTORY = path.join(PRIVATE_ACQUIRED_DIRECTORY, "tatoeba");
const API_HOST = "api.tatoeba.org";
const API_PATH = "/v1/sentences";
const DEFAULT_REQUEST_TIMEOUT_MS = 30_000;
const MAX_TOTAL_RETRY_DELAY_MS = 120_000;
export const sourceLanguageCode = (language) => language.tatoebaCode ?? language.iso639_3;
const ALLOWED_LICENSES = Object.freeze(["CC0 1.0", "CC BY 2.0 FR"]);
export const LICENSE_URLS = Object.freeze({
  "CC0 1.0": "https://creativecommons.org/publicdomain/zero/1.0/",
  "CC BY 2.0 FR": "https://creativecommons.org/licenses/by/2.0/fr/"
});
const CONTACT_PATTERN = /(?:[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|https?:\/\/\S+|www\.\S+)/iu;

export async function loadSourceRegistry(filePath = REGISTRY_PATH) {
  const registry = JSON.parse(await readFile(filePath, "utf8"));
  if (registry?.schemaVersion !== "1.0.0" || registry?.registryId !== "EXTERNAL-CORPUS-SOURCES-30") {
    throw new Error("El registro de fuentes externas tiene una versión o ID no admitidos.");
  }
  const ownerAuthorization = registry?.authorization;
  const currentPolicy = "OWNER-LICENSED-EXTERNAL-DATA-2026-12-04";
  if (ownerAuthorization?.currentPolicyId !== currentPolicy ||
      ownerAuthorization.referenceUseAllowed !== true ||
      ownerAuthorization.externalDownloadAllowed !== true ||
      ownerAuthorization.externalImportAllowed !== true ||
      ownerAuthorization.trainingAllowed !== true ||
      ownerAuthorization.evaluationAllowed !== true ||
      ownerAuthorization.productIncorporationAuthorized !== false ||
      ownerAuthorization.redistributionAllowed !== false) {
    throw new Error("El registro no refleja la política de datos externos licenciados vigente.");
  }
  const tatoeba = registry.sources?.find((source) => source.id === "tatoeba");
  if (!tatoeba || !Array.isArray(tatoeba.languageCodes) || tatoeba.languageCodes.length !== 30) {
    throw new Error("El registro Tatoeba debe contener exactamente los 30 idiomas del proyecto.");
  }
  const requiredLicenses = ["CC0 1.0", "CC BY 2.0 FR"];
  if (JSON.stringify(tatoeba.licensesAllowed) !== JSON.stringify(requiredLicenses) ||
      JSON.stringify(tatoeba.trainingLicensePolicy?.allowed) !== JSON.stringify(requiredLicenses) ||
      tatoeba.projectOwnerTrainingAllowed !== true ||
      tatoeba.trainingLicensePolicy.projectOwnerTrainingAllowed !== true ||
      !/ACTIVE/u.test(tatoeba.trainingLicensePolicy.adapterStatus ?? "") ||
      tatoeba.productIncorporationAuthorized !== false ||
      tatoeba.redistributionAuthorized !== false ||
      tatoeba.audioIncluded !== false) {
    throw new Error("El registro Tatoeba no coincide con el allowlist de licencias y límites del adaptador.");
  }
  const bases = new Set();
  const isoCodes = new Set();
  const sourceCodes = new Set();
  for (const item of tatoeba.languageCodes) {
    if (!item || !/^[a-z]{2,3}$/u.test(item.base ?? "") ||
        !/^[a-z]{3}$/u.test(item.iso639_3 ?? "")) {
      throw new Error("El registro Tatoeba contiene un código base o ISO 639-3 inválido.");
    }
    const sourceCode = item.tatoebaCode ?? item.iso639_3;
    if (!/^[a-z]{3,4}$/u.test(sourceCode) ||
        (item.tatoebaCode && item.tatoebaCode !== item.iso639_3 &&
          (typeof item.mappingNote !== "string" || item.mappingNote.trim().length === 0))) {
      throw new Error("El registro Tatoeba contiene un código de fuente o una nota de mapeo inválidos.");
    }
    if (bases.has(item.base) || isoCodes.has(item.iso639_3) || sourceCodes.has(sourceCode)) {
      throw new Error("El registro Tatoeba contiene códigos base, ISO 639-3 o códigos de fuente duplicados.");
    }
    bases.add(item.base);
    isoCodes.add(item.iso639_3);
    sourceCodes.add(sourceCode);
  }
  return { registry, tatoeba };
}

export function buildTatoebaSearchUrl({ languageCode, license, limit = 500, after }) {
  if (!/^[a-z]{3,4}$/u.test(languageCode ?? "")) {
    throw new TypeError("Código ISO 639-3 de Tatoeba no válido.");
  }
  if (!ALLOWED_LICENSES.includes(license)) {
    throw new TypeError("Licencia Tatoeba no admitida.");
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 1000) {
    throw new RangeError("limit debe estar entre 1 y 1000.");
  }
  const url = new URL("https://" + API_HOST + API_PATH);
  url.searchParams.set("lang", languageCode);
  url.searchParams.set("license", license);
  url.searchParams.set("is_unapproved", "no");
  url.searchParams.set("is_orphan", "no");
  url.searchParams.set("sort", "created");
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("showtrans", "none");
  if (after !== undefined && after !== null && String(after).length > 0) {
    url.searchParams.set("after", String(after));
  }
  return url;
}

export function validateNextPageUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Tatoeba devolvió una URL de paginación inválida.");
  }
  if (url.protocol !== "https:" || url.hostname !== API_HOST || url.pathname !== API_PATH) {
    throw new Error("La paginación se rechazó porque no apunta al endpoint oficial estable de Tatoeba.");
  }
  return url;
}

export function normalizeTatoebaSentence(raw, language, capturedAt, queryUrl) {
  const skip = (reason) => ({ record: null, reason });
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return skip("invalid-record");
  if (!Number.isSafeInteger(raw.id) || raw.id < 1) return skip("invalid-id");
  if (raw.lang !== sourceLanguageCode(language)) return skip("language-mismatch");
  if (typeof raw.text !== "string" || raw.text.trim().length === 0 || raw.text.length > 20000) {
    return skip("invalid-text");
  }
  // Preserve source text verbatim; reject edge whitespace instead of silently trimming.
  if (raw.text.trim() !== raw.text) return skip("surrounding-whitespace");
  if (!ALLOWED_LICENSES.includes(raw.license)) return skip("license-not-allowed");
  if (raw.is_unapproved !== false) return skip("unapproved-or-unverified-status");
  if (typeof raw.owner !== "string" || raw.owner.length < 2) return skip("orphan-or-missing-owner");
  if (CONTACT_PATTERN.test(raw.text)) return skip("potential-contact-information");

  const sentenceUrl = "https://tatoeba.org/en/sentences/show/" + raw.id;
  const attributionRequired = raw.license === "CC BY 2.0 FR";
  const record = {
    schemaVersion: "external-training-record/1.0.0",
    recordId: "tatoeba:" + raw.id,
    source: "tatoeba",
    sourceSentenceId: raw.id,
    sourceSentenceUrl: sentenceUrl,
    sourceApiQueryUrl: String(queryUrl),
    languageBase: language.base,
    languageName: language.name,
    sourceLanguageCode: raw.lang,
    text: raw.text,
    license: raw.license,
    licenseUrl: LICENSE_URLS[raw.license],
    contributor: raw.owner,
    attributionRequired,
    attributionText: attributionRequired
      ? raw.owner + ", Tatoeba sentence " + raw.id + ", " + sentenceUrl + ", " + LICENSE_URLS[raw.license]
      : raw.owner + ", Tatoeba sentence " + raw.id + ", " + sentenceUrl + " (CC0 1.0)",
    capturedAt,
    textSha256: createHash("sha256").update(raw.text, "utf8").digest("hex"),
    usagePurpose: "source-specific licensed training/evaluation; exact per-sentence license and attribution verified",
    split: "train",
    reviewStatus: "external-source-not-human-adjudicated",
    privacyScreen: "contact-pattern-filter-passed; full privacy review pending"
  };
  return { record: Object.freeze(record), reason: null };
}

function isPathWithin(parentPath, candidatePath) {
  const relative = path.relative(path.resolve(parentPath), path.resolve(candidatePath));
  return relative === "" ||
    (!path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(".." + path.sep));
}

function assertPrivateOutputDirectory(candidatePath) {
  const resolved = path.resolve(candidatePath);
  if (isPathWithin(REPOSITORY_ROOT, resolved) &&
      !isPathWithin(PRIVATE_ACQUIRED_DIRECTORY, resolved)) {
    throw new TypeError(
      "El directorio Tatoeba debe estar fuera del repositorio o bajo data/external-corpus/acquired/ (excluido de Git)."
    );
  }
  return resolved;
}

export async function assertPrivateOutputDirectoryPhysical(candidatePath) {
  const resolved = assertPrivateOutputDirectory(candidatePath);
  let cursor = resolved;
  const missingSegments = [];
  while (true) {
    try {
      const physicalAncestor = await realpath(cursor);
      const physicalCandidate = path.resolve(physicalAncestor, ...missingSegments.reverse());
      if (isPathWithin(REPOSITORY_ROOT, physicalCandidate) &&
          !isPathWithin(PRIVATE_ACQUIRED_DIRECTORY, physicalCandidate)) {
        throw new TypeError(
          "El destino físico Tatoeba apunta a una carpeta versionada; use data/external-corpus/acquired/ o una ruta privada externa."
        );
      }
      return resolved;
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
      const parent = path.dirname(cursor);
      if (parent === cursor) throw error;
      missingSegments.push(path.basename(cursor));
      cursor = parent;
    }
  }
}

/** Crea cada nivel ausente con modo privado y no cambia permisos existentes. */
export async function ensurePrivateOutputDirectory(directoryPath) {
  const resolved = await assertPrivateOutputDirectoryPhysical(directoryPath);
  let cursor = resolved;
  const missingSegments = [];
  while (true) {
    try {
      const current = await stat(cursor);
      if (!current.isDirectory()) throw new TypeError("La ruta de salida privada no es un directorio.");
      break;
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
      const parent = path.dirname(cursor);
      if (parent === cursor) throw error;
      missingSegments.push(path.basename(cursor));
      cursor = parent;
    }
  }
  let createCursor = cursor;
  for (const segment of missingSegments.reverse()) {
    createCursor = path.join(createCursor, segment);
    await assertPrivateOutputDirectoryPhysical(createCursor);
    try {
      await mkdir(createCursor, { mode: 0o700 });
    } catch (error) {
      if (error?.code !== "EEXIST") throw error;
      if (!(await stat(createCursor)).isDirectory()) throw new TypeError("La ruta de salida privada existente no es un directorio.");
    }
    await assertPrivateOutputDirectoryPhysical(createCursor);
  }
  await assertPrivateOutputDirectoryPhysical(resolved);
  return resolved;
}

function positiveInteger(value, name, maximum) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > maximum) {
    throw new TypeError(name + " debe ser un entero entre 1 y " + maximum + ".");
  }
  return parsed;
}

export function parseOptions(args) {
  const values = new Map();
  const flags = new Set();
  for (const arg of args) {
    if (arg === "--dry-run" || arg === "--overwrite" || arg === "--cc0-only" || arg === "--resume" || arg === "--help") {
      if (flags.has(arg)) throw new TypeError("Opción duplicada: " + arg);
      flags.add(arg);
      continue;
    }
    const match = /^--([a-z-]+)=(.*)$/u.exec(arg);
    if (!match) throw new TypeError("Argumento no reconocido: " + arg);
    if (values.has(match[1])) throw new TypeError("Opción duplicada: --" + match[1]);
    values.set(match[1], match[2]);
  }
  const allowed = new Set(["languages", "max-per-language", "page-size", "delay-ms", "output-dir"]);
  for (const key of values.keys()) if (!allowed.has(key)) throw new TypeError("Opción no reconocida: --" + key);
  if (flags.has("--resume") && flags.has("--overwrite")) {
    throw new TypeError("--resume y --overwrite son opciones incompatibles.");
  }
  const languageSelection = values.get("languages") ?? "all";
  const languages = languageSelection === "all"
    ? "all"
    : languageSelection.split(",").map((item) => item.trim());
  if (Array.isArray(languages) && (languages.length === 0 || languages.some((item) => !/^[a-z]{2,3}$/u.test(item)))) {
    throw new TypeError("--languages debe ser all o una lista de códigos base separados por coma.");
  }
  if (Array.isArray(languages) && new Set(languages).size !== languages.length) {
    throw new TypeError("--languages no puede contener códigos de idioma duplicados.");
  }
  const maxPerLanguage = positiveInteger(values.get("max-per-language") ?? "2000", "max-per-language", 100000);
  const pageSize = positiveInteger(values.get("page-size") ?? "500", "page-size", 1000);
  const delayMs = Number(values.get("delay-ms") ?? "120");
  if (!Number.isInteger(delayMs) || delayMs < 0 || delayMs > 60000) {
    throw new TypeError("delay-ms debe estar entre 0 y 60000.");
  }
  return Object.freeze({
    languages,
    maxPerLanguage,
    pageSize,
    delayMs,
    outputDirectory: assertPrivateOutputDirectory(values.get("output-dir") ?? DEFAULT_OUTPUT_DIRECTORY),
    licenses: flags.has("--cc0-only") ? ["CC0 1.0"] : [...ALLOWED_LICENSES],
    dryRun: flags.has("--dry-run"),
    overwrite: flags.has("--overwrite"),
    resume: flags.has("--resume"),
    help: flags.has("--help")
  });
}

async function wait(milliseconds) {
  if (milliseconds > 0) await new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function fetchJson(url, fetchImpl, delayMs, requestTimeoutMs = DEFAULT_REQUEST_TIMEOUT_MS, retryBudget) {
  let lastError;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetchImpl(url, {
        headers: {
          accept: "application/json",
          "user-agent": "MotorLiterario-CorpusIntake/1.0 (owner-authorized training-data acquisition)"
        },
        signal: AbortSignal.timeout(requestTimeoutMs)
      });
      if (response.ok) return await response.json();
      const retryable = response.status === 429 || response.status >= 500;
      const error = new Error("Tatoeba API respondió HTTP " + response.status + ".");
      if (!retryable) throw error;
      if (attempt === 3) {
        if (retryBudget) retryBudget.blocked = true;
        error.code = "upstream-retries-exhausted";
        throw error;
      }
      const retryAfterHeader = response.headers?.get?.("retry-after");
      const retryAfterSeconds = Number(retryAfterHeader);
      const retryAfterDate = Date.parse(retryAfterHeader ?? "");
      const fallbackDelay = Math.max(delayMs, 500 * (attempt + 1));
      const retryAfterMs = Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
        ? retryAfterSeconds * 1000
        : Number.isFinite(retryAfterDate)
          ? Math.max(0, retryAfterDate - Date.now())
          : fallbackDelay;
      const remainingBudget = retryBudget?.remainingMs ?? 0;
      if (retryAfterMs > remainingBudget) {
        if (retryBudget) retryBudget.blocked = true;
        const boundedError = new Error(
          "Tatoeba indicó Retry-After/espera de " + retryAfterMs +
          " ms, superior al presupuesto total restante de " + remainingBudget +
          " ms (máximo por adquisición: " + MAX_TOTAL_RETRY_DELAY_MS +
          " ms); se detiene la adquisición para respetar el límite del proveedor."
        );
        boundedError.code = "retry-budget-exceeded";
        throw boundedError;
      }
      if (retryBudget) {
        retryBudget.remainingMs -= retryAfterMs;
        retryBudget.usedMs += retryAfterMs;
      }
      await wait(retryAfterMs);
      lastError = error;
    } catch (error) {
      lastError = error;
      if (error?.code === "retry-budget-exceeded") throw error;
      if (error?.name === "TimeoutError" || error?.name === "AbortError") {
        if (attempt >= 1) {
          if (retryBudget) retryBudget.blocked = true;
          const timeoutError = new Error("Tatoeba API superó el límite de espera de " + requestTimeoutMs + " ms; se detienen nuevas consultas para evitar agotar el tiempo de ejecución.");
          timeoutError.code = "upstream-timeout";
          throw timeoutError;
        }
        const retryDelayMs = Math.max(delayMs, 250);
        if (retryDelayMs > (retryBudget?.remainingMs ?? 0)) {
          if (retryBudget) retryBudget.blocked = true;
          const budgetError = new Error("El presupuesto total de reintentos de Tatoeba se agotó.");
          budgetError.code = "retry-budget-exceeded";
          throw budgetError;
        }
        if (retryBudget) {
          retryBudget.remainingMs -= retryDelayMs;
          retryBudget.usedMs += retryDelayMs;
        }
        await wait(retryDelayMs);
        continue;
      }
      const httpPrefix = "Tatoeba API respondió HTTP ";
      const httpMessage = String(error?.message ?? "");
      const httpCodeText = httpMessage.startsWith(httpPrefix) ? httpMessage.slice(httpPrefix.length).replace(/[.]$/u, "") : "";
      const httpCode = Number(httpCodeText);
      const nonRetryableClientError = Number.isInteger(httpCode) && httpCode >= 400 && httpCode < 500 && httpCode !== 429;
      if (attempt === 3 || nonRetryableClientError) {
        if (attempt === 3 && retryBudget) retryBudget.blocked = true;
        throw error;
      }
      const retryDelayMs = Math.max(delayMs, 500 * (attempt + 1));
      if (retryDelayMs > (retryBudget?.remainingMs ?? 0)) {
        if (retryBudget) retryBudget.blocked = true;
        const budgetError = new Error("El presupuesto total de reintentos de Tatoeba se agotó.");
        budgetError.code = "retry-budget-exceeded";
        throw budgetError;
      }
      if (retryBudget) {
        retryBudget.remainingMs -= retryDelayMs;
        retryBudget.usedMs += retryDelayMs;
      }
      await wait(retryDelayMs);
    }
  }
  throw lastError ?? new Error("No fue posible consultar Tatoeba.");
}

async function atomicWrite(filePath, content, overwrite) {
  // Re-check the physical parent before every corpus, checkpoint or summary write.
  await assertPrivateOutputDirectoryPhysical(path.dirname(filePath));
  if (!overwrite) {
    try {
      await access(filePath);
      throw new Error("El archivo ya existe; usa --overwrite o --resume: " + filePath);
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
    }
  }
  const temporaryPath = filePath + ".tmp-" + process.pid;
  const backupPath = filePath + ".backup-" + process.pid;
  // Create a fresh owner-only temporary file; never follow a pre-existing symlink.
  await writeFile(temporaryPath, content, { encoding: "utf8", flag: "wx", mode: 0o600 });
  try {
    await rename(temporaryPath, filePath);
  } catch (error) {
    if (!overwrite || !["EEXIST", "EPERM", "ENOTEMPTY"].includes(error?.code)) {
      await rm(temporaryPath, { force: true });
      throw error;
    }
    let movedExisting = false;
    try {
      await rename(filePath, backupPath);
      movedExisting = true;
      await rename(temporaryPath, filePath);
      await rm(backupPath, { force: true });
    } catch (replacementError) {
      if (movedExisting) await rename(backupPath, filePath).catch(() => {});
      await rm(temporaryPath, { force: true });
      throw replacementError;
    }
  }
}

async function readValidatedJsonl(filePath, language, options, kind) {
  let raw;
  try {
    raw = await readFile(filePath);
  } catch (error) {
    if (error?.code === "ENOENT") return null;
    throw error;
  }
  let content;
  try {
    content = new TextDecoder("utf-8", { fatal: true }).decode(raw);
  } catch {
    throw new Error("El archivo privado " + kind + " no contiene UTF-8 válido: " + path.basename(filePath));
  }
  if (!content.endsWith("\n")) {
    throw new Error("El archivo privado " + kind + " termina en una línea incompleta: " + path.basename(filePath));
  }
  const lines = content.slice(0, -1).split("\n");
  const records = [];
  const seenIds = new Set();
  const seenHashes = new Set();
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (!line) throw new Error("El archivo privado " + kind + " contiene una línea vacía.");
    let record;
    try {
      record = JSON.parse(line);
    } catch {
      throw new Error("El archivo privado " + kind + " contiene JSONL inválido en la línea " + (index + 1) + ".");
    }
    if (!record || typeof record !== "object" || Array.isArray(record) ||
        record.languageBase !== language.base ||
        !options.licenses.includes(record.license)) {
      throw new Error("El archivo privado " + kind + " contiene un registro de idioma/licencia inesperado.");
    }
    const normalized = normalizeTatoebaSentence({
      id: record.sourceSentenceId,
      lang: record.sourceLanguageCode,
      text: record.text,
      license: record.license,
      owner: record.contributor,
      is_unapproved: false
    }, language, record.capturedAt, record.sourceApiQueryUrl);
    if (!normalized.record || Object.keys(record).length !== Object.keys(normalized.record).length ||
        Object.entries(normalized.record).some(([key, value]) => record[key] !== value)) {
      throw new Error("El archivo privado " + kind + " no supera la validación de procedencia/hash en la línea " + (index + 1) + ".");
    }
    if (seenIds.has(record.sourceSentenceId) || seenHashes.has(record.textSha256)) {
      throw new Error("El archivo privado " + kind + " contiene IDs o textos duplicados.");
    }
    seenIds.add(record.sourceSentenceId);
    seenHashes.add(record.textSha256);
    records.push(Object.freeze(record));
    if (records.length > options.maxPerLanguage) {
      throw new Error("El archivo privado " + kind + " supera el máximo de registros por idioma.");
    }
  }
  return records;
}


async function notifyProgress(callback, event, warnings) {
  if (typeof callback !== "function") return;
  try {
    await callback(Object.freeze(event));
  } catch (error) {
    warnings.push({
      event: event.event,
      languageBase: event.languageBase ?? null,
      errorType: typeof error?.name === "string" ? error.name : "Error"
    });
  }
}

function mergeInitialRecords(language, records) {
  const seenIds = new Set();
  const seenTextHashes = new Set();
  const accepted = [];
  for (const record of records) {
    if (record.languageBase !== language.base ||
        seenIds.has(record.sourceSentenceId) ||
        seenTextHashes.has(record.textSha256)) {
      throw new Error("Los registros iniciales del idioma " + language.base + " contienen duplicados o datos cruzados.");
    }
    seenIds.add(record.sourceSentenceId);
    seenTextHashes.add(record.textSha256);
    accepted.push(record);
  }
  return { accepted, seenIds, seenTextHashes };
}

async function collectLanguage(language, options, dependencies) {
  const fetchImpl = dependencies.fetchImpl ?? globalThis.fetch;
  const capturedAt = dependencies.capturedAt;
  const initial = mergeInitialRecords(language, dependencies.initialRecords ?? []);
  const accepted = initial.accepted;
  const seenIds = initial.seenIds;
  const seenTextHashes = initial.seenTextHashes;
  const skipped = {};
  const errors = [];
  let pageCount = 0;

  for (const license of options.licenses) {
    if (accepted.length >= options.maxPerLanguage) break;
    let pageUrl = buildTatoebaSearchUrl({
      languageCode: sourceLanguageCode(language),
      license,
      limit: options.pageSize
    });
    let hasMore = true;
    let pagesForLicense = 0;
    while (hasMore && accepted.length < options.maxPerLanguage) {
      try {
        if (dependencies.retryBudget?.blocked) {
          const budgetError = new Error("Se omitió la consulta porque el presupuesto de reintentos de Tatoeba ya está agotado.");
          budgetError.code = "retry-budget-exhausted";
          throw budgetError;
        }
        const payload = await fetchJson(
          pageUrl,
          fetchImpl,
          options.delayMs,
          dependencies.requestTimeoutMs,
          dependencies.retryBudget
        );
        pageCount++;
        pagesForLicense++;
        if (!Array.isArray(payload?.data) || !payload?.paging || typeof payload.paging.has_next !== "boolean") {
          throw new Error("Respuesta Tatoeba incompleta: faltan data o paging.has_next.");
        }
        const acceptedBeforePage = accepted.length;
        for (const raw of payload.data) {
          const normalized = normalizeTatoebaSentence(raw, language, capturedAt, String(pageUrl));
          if (!normalized.record) {
            skipped[normalized.reason] = (skipped[normalized.reason] ?? 0) + 1;
            continue;
          }
          if (seenIds.has(normalized.record.sourceSentenceId)) {
            skipped.duplicateId = (skipped.duplicateId ?? 0) + 1;
            continue;
          }
          seenIds.add(normalized.record.sourceSentenceId);
          // Exact text duplicates within the same language add volume but no
          // new linguistic evidence. Keep the first licensed, attributable row.
          if (seenTextHashes.has(normalized.record.textSha256)) {
            skipped.duplicateText = (skipped.duplicateText ?? 0) + 1;
            continue;
          }
          seenTextHashes.add(normalized.record.textSha256);
          accepted.push(normalized.record);
          if (accepted.length >= options.maxPerLanguage) break;
        }
        if (typeof dependencies.persistCheckpoint === "function") {
          await dependencies.persistCheckpoint(accepted);
        }
        await notifyProgress(dependencies.onPageComplete, {
          event: "tatoeba-page-complete",
          languageBase: language.base,
          sourceLanguageCode: sourceLanguageCode(language),
          license,
          pageNumber: pageCount,
          pagesForLicense,
          pageRecordCount: payload.data.length,
          newlyAcceptedRecords: accepted.length - acceptedBeforePage,
          acceptedRecordsInLanguage: accepted.length,
          targetRecordsPerLanguage: options.maxPerLanguage,
          hasNextPage: payload.paging.has_next
        }, dependencies.progressWarnings ?? []);
        hasMore = payload.paging.has_next;
        if (hasMore) {
          if (!payload.paging.next) throw new Error("Tatoeba indicó otra página sin proporcionar paging.next.");
          pageUrl = validateNextPageUrl(payload.paging.next);
          if (pagesForLicense > 10000) throw new Error("Se alcanzó el límite de seguridad de paginación.");
          await wait(options.delayMs);
        }
      } catch (error) {
        errors.push({
          languageBase: language.base,
          sourceLanguageCode: sourceLanguageCode(language),
          license,
          code: error?.code ?? null,
          message: String(error?.message ?? error)
        });
        hasMore = false;
      }
    }
  }
  return { records: accepted, skipped, errors, pageCount };
}

export async function runAcquisition(options, dependencies = {}) {
  const { registry, tatoeba } = await loadSourceRegistry(dependencies.registryPath ?? REGISTRY_PATH);
  const languageLookup = new Map(tatoeba.languageCodes.map((language) => [language.base, language]));
  const selectedLanguages = options.languages === "all"
    ? tatoeba.languageCodes
    : options.languages.map((code) => {
      const found = languageLookup.get(code);
      if (!found) throw new Error("Idioma no registrado para Tatoeba: " + code);
      return found;
    });
  let capturedAt = dependencies.capturedAt ?? new Date().toISOString();
  const requestTimeoutMs = dependencies.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
  if (!Number.isInteger(requestTimeoutMs) || requestTimeoutMs < 1 || requestTimeoutMs > 120000) {
    throw new TypeError("requestTimeoutMs debe estar entre 1 y 120000 milisegundos.");
  }
  const retryBudgetMs = dependencies.retryBudgetMs ?? MAX_TOTAL_RETRY_DELAY_MS;
  if (!Number.isInteger(retryBudgetMs) || retryBudgetMs < 0 || retryBudgetMs > MAX_TOTAL_RETRY_DELAY_MS) {
    throw new TypeError("retryBudgetMs debe ser un entero entre 0 y " + MAX_TOTAL_RETRY_DELAY_MS + ".");
  }
  const retryBudget = { remainingMs: retryBudgetMs, usedMs: 0, blocked: false };
  if (options.dryRun) {
    return {
      status: "dry-run",
      purpose: "training-only",
      source: tatoeba.id,
      selectedLanguageCount: selectedLanguages.length,
      requestedLicenses: options.licenses,
      maxPerLanguage: options.maxPerLanguage,
      requestTimeoutMs,
      queries: selectedLanguages.map((language) => ({
        languageBase: language.base,
        sourceLanguageCode: sourceLanguageCode(language),
        urls: options.licenses.map((license) => String(buildTatoebaSearchUrl({
          languageCode: sourceLanguageCode(language),
          license,
          limit: options.pageSize
        })))
      }))
    };
  }

  await assertPrivateOutputDirectoryPhysical(options.outputDirectory);
  await ensurePrivateOutputDirectory(options.outputDirectory);
  await assertPrivateOutputDirectoryPhysical(options.outputDirectory);
  const resumeStatePath = path.join(options.outputDirectory, "tatoeba-resume-state.json");
  const acquisitionContract = {
    schemaVersion: "tatoeba-resume-contract/1.0.0",
    sourceRegistry: registry.registryId,
    languages: selectedLanguages.map((language) => ({
      languageBase: language.base,
      sourceLanguageCode: sourceLanguageCode(language)
    })),
    maxPerLanguage: options.maxPerLanguage,
    pageSize: options.pageSize,
    licenses: [...options.licenses]
  };
  let resumeState;

  if (options.resume) {
    let stateRaw;
    try {
      stateRaw = await readFile(resumeStatePath, "utf8");
    } catch (error) {
      if (error?.code === "ENOENT") {
        throw new Error("--resume requiere un checkpoint de adquisición incompleta.");
      }
      throw error;
    }
    try {
      resumeState = JSON.parse(stateRaw);
    } catch {
      throw new Error("El estado privado de reanudación no contiene JSON válido.");
    }
    if (Array.isArray(resumeState.completedLanguages) &&
        !Array.isArray(resumeState.completedEmptyLanguages)) {
      resumeState.completedEmptyLanguages = [];
    }
    if (Array.isArray(resumeState.completedLanguages) &&
        !Array.isArray(resumeState.finalizingLanguages)) {
      resumeState.finalizingLanguages = [];
    }
    if (resumeState?.schemaVersion !== "tatoeba-acquisition-resume/1.0.0" ||
        !["in-progress", "completed"].includes(resumeState?.status) ||
        JSON.stringify(resumeState.contract) !== JSON.stringify(acquisitionContract) ||
        typeof resumeState.capturedAt !== "string" ||
        !Number.isFinite(Date.parse(resumeState.capturedAt)) ||
        !Array.isArray(resumeState.completedLanguages) ||
        !Array.isArray(resumeState.completedEmptyLanguages) ||
        !Array.isArray(resumeState.finalizingLanguages)) {
      throw new Error("El checkpoint no coincide con los idiomas, licencias, límites o versión del registro solicitados.");
    }
    if (dependencies.capturedAt && dependencies.capturedAt !== resumeState.capturedAt) {
      throw new Error("La fecha de captura indicada no coincide con la fecha guardada en el checkpoint.");
    }
    capturedAt = resumeState.capturedAt;
  } else {
    const dateStampForPreflight = capturedAt.slice(0, 10);
    const existingState = await readFile(resumeStatePath, "utf8").then(() => true).catch((error) => {
      if (error?.code === "ENOENT") return false;
      throw error;
    });
    const existingSummaryPath = path.join(
      options.outputDirectory,
      "tatoeba-" + dateStampForPreflight + ".summary.json"
    );
    const existingSummary = await readFile(existingSummaryPath, "utf8").then(() => true).catch((error) => {
      if (error?.code === "ENOENT") return false;
      throw error;
    });
    const existingLanguageFiles = [];
    for (const language of selectedLanguages) {
      const base = "tatoeba-" + language.base + "-" + dateStampForPreflight;
      for (const filename of [base + ".training.jsonl", base + ".partial.jsonl"]) {
        const exists = await readFile(path.join(options.outputDirectory, filename), "utf8")
          .then(() => true)
          .catch((error) => {
            if (error?.code === "ENOENT") return false;
            throw error;
          });
        if (exists) existingLanguageFiles.push(filename);
      }
    }
    if (options.overwrite) {
      await rm(resumeStatePath, { force: true });
      await rm(existingSummaryPath, { force: true });
      for (const filename of existingLanguageFiles) {
        await rm(path.join(options.outputDirectory, filename), { force: true });
      }
    } else if (existingState || existingSummary || existingLanguageFiles.length > 0) {
      throw new Error("Ya existen datos de esta fecha o un checkpoint incompleto. Usa --resume o --overwrite.");
    }
    resumeState = {
      schemaVersion: "tatoeba-acquisition-resume/1.0.0",
      status: "in-progress",
      capturedAt,
      contract: acquisitionContract,
      completedLanguages: [],
      completedEmptyLanguages: [],
      finalizingLanguages: []
    };
    await atomicWrite(resumeStatePath, JSON.stringify(resumeState, null, 2) + "\n", true);
  }

  const dateStamp = capturedAt.slice(0, 10);
  const fileSummaries = [];
  const partialFileSummaries = [];
  const languageSummaries = [];
  const errors = [];
  const progressWarnings = [];
  let languagesStarted = 0;

  for (const language of selectedLanguages) {
    languagesStarted++;
    await notifyProgress(dependencies.onLanguageStart, {
      event: "tatoeba-language-started",
      languageBase: language.base,
      sourceLanguageCode: sourceLanguageCode(language),
      languagesStarted,
      targetLanguages: selectedLanguages.length,
      targetRecordsPerLanguage: options.maxPerLanguage
    }, progressWarnings);
    const filename = "tatoeba-" + language.base + "-" + dateStamp + ".training.jsonl";
    const partialFilename = "tatoeba-" + language.base + "-" + dateStamp + ".partial.jsonl";
    const filePath = path.join(options.outputDirectory, filename);
    const partialPath = path.join(options.outputDirectory, partialFilename);
    const existingFinal = options.resume
      ? await readValidatedJsonl(filePath, language, options, "final")
      : null;
    let existingPartial = options.resume
      ? await readValidatedJsonl(partialPath, language, options, "checkpoint")
      : null;
    const hasFinalizationMarker = resumeState.finalizingLanguages.includes(language.base) ||
      resumeState.completedLanguages.includes(language.base);
    if (existingFinal && !hasFinalizationMarker) {
      throw new Error("Existe un archivo final sin marcador de finalización para " + language.base + "; no se reutilizará un estado ambiguo.");
    }
    if (existingFinal && existingPartial) {
      const sameSnapshot = existingFinal.length === existingPartial.length &&
        existingFinal.every((record, index) =>
          Object.keys(record).length === Object.keys(existingPartial[index]).length &&
          Object.entries(record).every(([key, value]) => existingPartial[index][key] === value)
        );
      if (!sameSnapshot || !hasFinalizationMarker) {
        throw new Error("Hay un archivo final y un checkpoint sin marcador/igualdad de snapshot para " + language.base + "; no se reanudará un estado ambiguo.");
      }
      // A crash may occur after the final rename but before checkpoint cleanup.
      await rm(partialPath, { force: true });
      existingPartial = null;
    }
    const alreadyCompletedEmpty = options.resume &&
      resumeState.completedEmptyLanguages.includes(language.base) &&
      !existingFinal && !existingPartial;

    const result = existingFinal
      ? { records: existingFinal, skipped: {}, errors: [], pageCount: 0 }
      : alreadyCompletedEmpty
        ? { records: [], skipped: {}, errors: [], pageCount: 0 }
        : await collectLanguage(language, options, {
        ...dependencies,
        progressWarnings,
        capturedAt,
        retryBudget,
        initialRecords: existingPartial ?? [],
        persistCheckpoint: async (records) => {
          if (records.length === 0) return;
          const checkpointJsonl = records.map((record) => JSON.stringify(record)).join("\n") + "\n";
          await atomicWrite(partialPath, checkpointJsonl, true);
        }
      });
    errors.push(...result.errors);

    const isCompleteForLanguage = result.errors.length === 0;
    if (isCompleteForLanguage && result.records.length > 0) {
      if (!existingFinal) {
        if (!resumeState.finalizingLanguages.includes(language.base)) {
          resumeState.finalizingLanguages.push(language.base);
          await atomicWrite(resumeStatePath, JSON.stringify(resumeState, null, 2) + "\n", true);
        }
        const jsonl = result.records.map((record) => JSON.stringify(record)).join("\n") + "\n";
        await atomicWrite(filePath, jsonl, false);
      }
      await rm(partialPath, { force: true });
      const finalContent = await readFile(filePath);
      fileSummaries.push({
        languageBase: language.base,
        sourceLanguageCode: sourceLanguageCode(language),
        recordCount: result.records.length,
        file: filename,
        fileSha256: createHash("sha256").update(finalContent).digest("hex")
      });
      resumeState.finalizingLanguages = resumeState.finalizingLanguages.filter((item) => item !== language.base);
    } else if (!isCompleteForLanguage && result.records.length > 0) {
      const checkpointContent = await readFile(partialPath);
      partialFileSummaries.push({
        languageBase: language.base,
        sourceLanguageCode: sourceLanguageCode(language),
        recordCount: result.records.length,
        file: partialFilename,
        fileSha256: createHash("sha256").update(checkpointContent).digest("hex")
      });
    }
    if (isCompleteForLanguage && !resumeState.completedLanguages.includes(language.base)) {
      resumeState.completedLanguages.push(language.base);
      if (result.records.length === 0 && !resumeState.completedEmptyLanguages.includes(language.base)) {
        resumeState.completedEmptyLanguages.push(language.base);
      }
      await atomicWrite(resumeStatePath, JSON.stringify(resumeState, null, 2) + "\n", true);
    } else if (isCompleteForLanguage && result.records.length === 0 &&
        !resumeState.completedEmptyLanguages.includes(language.base)) {
      resumeState.completedEmptyLanguages.push(language.base);
      await atomicWrite(resumeStatePath, JSON.stringify(resumeState, null, 2) + "\n", true);
    }

    const languageSummary = {
      languageBase: language.base,
      sourceLanguageCode: sourceLanguageCode(language),
      accepted: isCompleteForLanguage ? result.records.length : 0,
      checkpointRecords: isCompleteForLanguage ? 0 : result.records.length,
      skipped: result.skipped,
      pages: result.pageCount,
      errors: result.errors.length,
      reusedFinalFile: Boolean(existingFinal),
      resumedCheckpointRecords: existingPartial?.length ?? 0
    };
    languageSummaries.push(languageSummary);
    await notifyProgress(dependencies.onLanguageComplete, {
      event: "tatoeba-language-complete",
      languageBase: language.base,
      sourceLanguageCode: sourceLanguageCode(language),
      languagesCompleted: languageSummaries.length,
      targetLanguages: selectedLanguages.length,
      acceptedRecords: languageSummary.accepted,
      checkpointRecords: languageSummary.checkpointRecords,
      totalRecords: fileSummaries.reduce((total, item) => total + item.recordCount, 0),
      pages: result.pageCount,
      skippedCount: Object.values(result.skipped).reduce((sum, count) => sum + count, 0),
      acquisitionErrors: result.errors.length
    }, progressWarnings);
  }

  const languagesWithData = languageSummaries.filter((item) => item.accepted > 0);
  const languagesWithoutData = languageSummaries.filter((item) => item.accepted === 0);
  const status = errors.length > 0
    ? "partial-with-errors"
    : languagesWithData.length === 0
      ? "empty"
      : languagesWithoutData.length > 0
        ? "acquired-with-gaps"
        : "acquired";
  const summary = {
    schemaVersion: "external-corpus-acquisition-summary/1.0.0",
    status,
    source: "tatoeba",
    sourceApi: tatoeba.apiEndpoint,
    sourceApiStability: tatoeba.apiStability,
    sourceRegistry: registry.registryId,
    purpose: "source-specific licensed private acquisition, training and evaluation; per-sentence CC0/CC BY license, provenance and attribution enforced",
    split: "train-only",
    acquiredAt: capturedAt,
    licensesRequested: options.licenses,
    qualityFilters: tatoeba.qualityFilters,
    maxPerLanguage: options.maxPerLanguage,
    pageSize: options.pageSize,
    languageCountRequested: selectedLanguages.length,
    languagesWithDataCount: languagesWithData.length,
    languagesWithoutData: languagesWithoutData.map((item) => ({
      languageBase: item.languageBase,
      sourceLanguageCode: item.sourceLanguageCode
    })),
    languageCoveragePercent: selectedLanguages.length === 0
      ? 0
      : Number(((languagesWithData.length / selectedLanguages.length) * 100).toFixed(2)),
    totalRecords: fileSummaries.reduce((total, item) => total + item.recordCount, 0),
    partialRecords: partialFileSummaries.reduce((total, item) => total + item.recordCount, 0),
    retryBudget: {
      maximumDelayMs: retryBudgetMs,
      usedDelayMs: retryBudget.usedMs,
      remainingDelayMs: retryBudget.remainingMs,
      blocked: retryBudget.blocked
    },
    files: fileSummaries,
    partialFiles: partialFileSummaries,
    languages: languageSummaries,
    progressWarnings,
    errors
  };
  const summaryPath = path.join(options.outputDirectory, "tatoeba-" + dateStamp + ".summary.json");
  await atomicWrite(summaryPath, JSON.stringify(summary, null, 2) + "\n", true);
  if (errors.length === 0) {
    resumeState.status = "completed";
    await rm(resumeStatePath, { force: true });
    for (const partial of partialFileSummaries) {
      await rm(path.join(options.outputDirectory, partial.file), { force: true });
    }
  }
  return summary;
}

export function usageText() {
  return [
    "Adquisición Tatoeba, solo para entrenamiento:",
    "  npm run acquire:tatoeba -- --languages=all --max-per-language=2000",
    "  npm run acquire:tatoeba -- --languages=en,es,pt --cc0-only",
    "Opciones: --languages=all|códigos, --max-per-language=N, --page-size=N,",
    "          --delay-ms=N, --cc0-only, --output-dir=RUTA, --dry-run, --overwrite, --resume",
    "  Si una ejecución falla conserva checkpoints privados; reanudar con --resume y los mismos parámetros."
  ].join("\n");
}

async function main() {
  const options = parseOptions(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(usageText() + "\n");
    return;
  }
  assertExternalCorpusOperationDisabled("acquire-tatoeba-corpus.mjs");
  const result = await runAcquisition(options, {
    onLanguageStart: (progress) => process.stderr.write(JSON.stringify(progress) + "\n"),
    onPageComplete: (progress) => process.stderr.write(JSON.stringify(progress) + "\n"),
    onLanguageComplete: (progress) => process.stderr.write(JSON.stringify(progress) + "\n")
  });
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  if (result.status !== "acquired" && result.status !== "dry-run") process.exitCode = 1;
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  main().catch((error) => {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  });
}
