#!/usr/bin/env node
/**
 * Read-only discovery of exact Common Voice Scripted Speech 27.0 packages.
 * Uses the public Mozilla Data Collective catalog API; never downloads data.
 */
import { pathToFileURL } from "node:url";
import { loadSourceRegistry } from "./acquire-tatoeba-corpus.mjs";

const API_URL = "https://mozilladatacollective.com/api/datasets";
const QUERY = null;
const DEFAULT_PAGE_SIZE = 100;
const MAX_PAGE_SIZE = 100;
const MAX_PAGES = 30;
const OFFICIAL_ORGANIZATION = "Mozilla Common Voice";
const NAME_PREFIX = "Common Voice Scripted Speech 27.0 -";
const LOCALE_ALIASES = new Map([["nb", "no"]]);

export function buildCatalogUrl(page, pageSize = DEFAULT_PAGE_SIZE) {
  if (!Number.isSafeInteger(page) || page < 1 || page > MAX_PAGES) {
    throw new RangeError("page debe estar entre 1 y " + MAX_PAGES + ".");
  }
  if (!Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new RangeError("pageSize debe estar entre 1 y " + MAX_PAGE_SIZE + ".");
  }
  const url = new URL(API_URL);
  if (QUERY) url.searchParams.set("q", QUERY);
  url.searchParams.set("task", "ASR");
  url.searchParams.set("license", "CC0-1.0");
  url.searchParams.set("limit", String(pageSize));
  url.searchParams.set("page", String(page));
  url.searchParams.set("sort", "newest");
  url.searchParams.set("sortDirection", "desc");
  return url;
}

function officialSource(item) {
  return item?.organization?.name === OFFICIAL_ORGANIZATION ||
    item?.organization?.slug === "mozilla-common-voice" ||
    item?.steward === OFFICIAL_ORGANIZATION;
}

function isExactRelease(item) {
  return typeof item?.name === "string" &&
    item.name.startsWith(NAME_PREFIX) &&
    item.task === "ASR" &&
    item.licenseAbbreviation === "CC0-1.0" &&
    officialSource(item);
}

function validDatasetItem(item) {
  if (!isExactRelease(item) ||
      typeof item.id !== "string" ||
      !/^[a-z0-9]{25}$/u.test(item.id) ||
      typeof item.locale !== "string" ||
      !/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u.test(item.locale) ||
      !Number.isSafeInteger(item.sizeBytes) || item.sizeBytes < 1 ||
      typeof item.datasetUrl !== "string") return false;
  try {
    const url = new URL(item.datasetUrl);
    return url.protocol === "https:" &&
      url.hostname === "mozilladatacollective.com" &&
      url.pathname === "/datasets/" + item.id;
  } catch {
    return false;
  }
}

function displaySize(bytes) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit++;
  }
  const digits = unit === 0 ? 0 : 2;
  return value.toFixed(digits) + " " + units[unit];
}

function targetBaseForLocale(locale, targetBases) {
  if (targetBases.has(locale)) return locale;
  const directBase = locale.split("-")[0];
  if (targetBases.has(directBase)) return directBase;
  const alias = LOCALE_ALIASES.get(locale);
  if (alias && targetBases.has(alias)) return alias;
  return null;
}

function normalizeCandidate(item, languageByBase, base, exact) {
  const language = languageByBase.get(base);
  return {
    languageBase: base,
    language: language?.name ?? base,
    locale: item.locale,
    matchKind: exact ? "exact-base-locale" : "regional-or-alias-locale",
    datasetId: item.id,
    datasetUrl: item.datasetUrl,
    datasetName: item.name,
    license: item.licenseAbbreviation,
    task: item.task,
    format: item.format ?? null,
    archiveSizeBytes: item.sizeBytes,
    archiveSize: displaySize(item.sizeBytes),
    filename: typeof item.filename === "string" ? item.filename : null,
    checksum: typeof item.checksum === "string" ? item.checksum : null,
    publishedAt: typeof item.createdAt === "string" ? item.createdAt : null
  };
}

async function fetchPage(url, fetchImpl, sleep, maxAttempts) {
  let lastError;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const response = await fetchImpl(url, {
        headers: {
          accept: "application/json",
          "user-agent": "MotorLiterario-CommonVoiceCatalogDiscovery/1.0"
        }
      });
      if (response.ok) {
        const payload = await response.json();
        if (!payload || !Array.isArray(payload.items) ||
            !Number.isSafeInteger(payload.total) || payload.total < 0) {
          throw new Error("Mozilla Data Collective devolvió una respuesta de catálogo inválida.");
        }
        return payload;
      }
      const retryable = response.status === 429 || response.status >= 500;
      lastError = new Error("Mozilla Data Collective API respondió HTTP " + response.status + ".");
      if (!retryable || attempt === maxAttempts - 1) throw lastError;
      const retryAfter = Number(response.headers?.get?.("retry-after"));
      const delay = Number.isFinite(retryAfter) && retryAfter >= 0
        ? Math.min(retryAfter * 1000, 30000)
        : Math.min(500 * (2 ** attempt), 5000);
      await sleep(delay);
    } catch (error) {
      if (error === lastError) throw error;
      lastError = error;
      if (attempt === maxAttempts - 1) throw error;
      await sleep(Math.min(500 * (2 ** attempt), 5000));
    }
  }
  throw lastError ?? new Error("No se pudo consultar el catálogo público.");
}

export async function discoverCommonVoiceV27(options = {}, dependencies = {}) {
  const { tatoeba } = await loadSourceRegistry(dependencies.registryPath);
  const languages = tatoeba.languageCodes;
  const languageByBase = new Map(languages.map((item) => [item.base, item]));
  const targetBases = new Set(languageByBase.keys());
  const pageSize = options.pageSize ?? DEFAULT_PAGE_SIZE;
  const maxPages = options.maxPages ?? MAX_PAGES;
  if (!Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new RangeError("pageSize debe estar entre 1 y " + MAX_PAGE_SIZE + ".");
  }
  if (!Number.isSafeInteger(maxPages) || maxPages < 1 || maxPages > MAX_PAGES) {
    throw new RangeError("maxPages debe estar entre 1 y " + MAX_PAGES + ".");
  }
  const capturedAt = options.capturedAt ?? new Date().toISOString();
  if (!Number.isFinite(Date.parse(capturedAt))) throw new TypeError("capturedAt debe ser una fecha ISO válida.");
  const fetchImpl = dependencies.fetchImpl ?? globalThis.fetch;
  const sleep = dependencies.sleep ?? ((milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)));
  if (typeof fetchImpl !== "function") throw new TypeError("No existe una implementación fetch disponible.");

  const seenIds = new Set();
  const exactByLanguage = new Map();
  const variants = [];
  let total = null;
  let pagesFetched = 0;
  let apiItemCount = 0;

  for (let page = 1; page <= maxPages; page++) {
    const payload = await fetchPage(buildCatalogUrl(page, pageSize), fetchImpl, sleep, options.maxAttempts ?? 4);
    pagesFetched++;
    if (total === null) total = payload.total;
    else if (payload.total !== total) throw new Error("El total del catálogo cambió durante la paginación; repita la consulta.");
    apiItemCount += payload.items.length;

    for (const item of payload.items) {
      if (!validDatasetItem(item) || seenIds.has(item.id)) continue;
      seenIds.add(item.id);
      const base = targetBaseForLocale(item.locale, targetBases);
      if (!base) continue;
      const exact = item.locale === base;
      const candidate = normalizeCandidate(item, languageByBase, base, exact);
      if (exact) {
        if (!exactByLanguage.has(base)) exactByLanguage.set(base, candidate);
        else variants.push({ ...candidate, matchKind: "additional-exact-package-review" });
      } else {
        variants.push(candidate);
      }
    }

    if (payload.items.length === 0) {
      if ((page - 1) * pageSize < total) {
        throw new Error("El catálogo devolvió una página vacía antes de alcanzar el total comunicado.");
      }
      break;
    }
    if (page * pageSize >= total) break;
    if (page === maxPages) throw new Error("El catálogo excedió el límite seguro de paginación.");
  }

  const exactMatches = [...exactByLanguage.values()].sort((a, b) => a.languageBase.localeCompare(b.languageBase));
  const variantCandidates = variants.sort((a, b) =>
    a.languageBase.localeCompare(b.languageBase) || a.locale.localeCompare(b.locale)
  );
  const unmatchedTargetLanguages = [...targetBases].filter((base) => !exactByLanguage.has(base)).sort();

  return Object.freeze({
    schemaVersion: "common-voice-catalog-discovery/1.0.0",
    status: "discovery-only",
    reviewedAt: capturedAt,
    apiEndpoint: API_URL,
    query: QUERY,
    searchMode: "unfiltered-public-catalog",
    authenticationRequiredForCatalog: false,
    authenticationRequiredForDownload: true,
    downloadPerformed: false,
    targetLanguageCount: targetBases.size,
    catalogReportedTotal: total ?? 0,
    apiItemCount,
    pagesFetched,
    exactMatchCount: exactMatches.length,
    exactMatches: Object.freeze(exactMatches),
    variantCandidateCount: variantCandidates.length,
    variantCandidates: Object.freeze(variantCandidates),
    // A missing locale means only that the locale was absent from this
    // filtered search result; it is not proof that no official page exists.
    searchScope: "unfiltered-public-catalog-results-filtered-by-task-ASR-and-license-CC0-1.0",
    unmatchedTargetLanguagesInSearchResults: Object.freeze(unmatchedTargetLanguages),
    unmatchedTargetLanguages: Object.freeze(unmatchedTargetLanguages),
    notes: Object.freeze([
      "Discovery reads public metadata only; it does not accept terms, request download URLs or download archives.",
      "The public catalog is paginated without a free-text q filter and narrowed only by ASR task and CC0-1.0 license.",
      "Only exact base-locale release matches count; regional variants require explicit linguistic review.",
      "A locale absent from the current public catalog snapshot is not proof that no package exists in other releases or data platforms.",
      "A catalog match is not a downloaded, imported, audited or trained corpus."
    ])
  });
}

export function usageText() {
  return [
    "Descubre paquetes Common Voice Scripted Speech 27.0 en el catálogo público.",
    "  node scripts/discover-common-voice-v27.mjs",
    "Solo consulta metadatos públicos. No descarga archivos ni requiere una clave API."
  ].join("\n");
}

async function main() {
  if (process.argv.slice(2).includes("--help")) {
    process.stdout.write(usageText() + "\n");
    return;
  }
  if (process.argv.length > 2) throw new TypeError("No se admiten opciones adicionales; use --help.");
  const result = await discoverCommonVoiceV27();
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  main().catch((error) => {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  });
}
