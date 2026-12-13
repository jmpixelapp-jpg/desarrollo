#!/usr/bin/env node
/**
 * DATA-30 — public metadata discovery for Mozilla Common Voice Scripted Speech v27.0.
 * This is catalog-only: it never downloads archives or reads sentence/audio content.
 */
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { lstat, readFile } from "node:fs/promises";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { mapExternalLanguage } from "./prepare-external-training-corpus.mjs";

const SCRIPT_DIRECTORY = dirname(fileURLToPath(import.meta.url));

export const MDC_CATALOG_URL = "https://mozilladatacollective.com/api/datasets";
// MDC's API uses compact titles (e.g. "CV 22 Greek") as well as the long web title.
// Keep the release boundary exact: v26 and v27.1 must not pass as v27.0.
export const COMMON_VOICE_V27_TITLE = /^(?:Common Voice Scripted Speech 27\.0\s*-\s*|CV 27(?:\.0)?(?:\s+|\s*[-–:]\s*)\S)/u;
export const MAX_CATALOG_PAGES = 100;
export const PAGE_SIZE = 100;

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function normalizeCommonVoiceV27CatalogRows(rows, catalog) {
  if (!Array.isArray(rows)) throw new TypeError("MDC catalog items must be an array.");
  if (!catalog || !Array.isArray(catalog.targets) || !(catalog.packages instanceof Map)) {
    throw new TypeError("The exact DATA-30 target catalog is required.");
  }
  const candidates = [];
  const expectedFields = ["id", "name", "locale", "licenseAbbreviation", "task", "format", "datasetUrl"];
  const catalogFieldPresence = Object.fromEntries(expectedFields.map(field => [
    field, rows.filter(row => isRecord(row) && Object.hasOwn(row, field)).length
  ]));
  const excluded = { wrongReleaseOrTitle: 0, wrongLicense: 0, wrongTaskOrFormat: 0,
    invalidDatasetIdentity: 0, localeOutsideTargetCatalog: 0 };
  for (const row of rows) {
    if (!isRecord(row)) { excluded.invalidDatasetIdentity += 1; continue; }
    const name = typeof row.name === "string" ? row.name.trim() : "";
    if (!COMMON_VOICE_V27_TITLE.test(name)) { excluded.wrongReleaseOrTitle += 1; continue; }
    if (row.licenseAbbreviation !== "CC0-1.0") { excluded.wrongLicense += 1; continue; }
    if (row.task !== "ASR" || row.format !== "MP3") { excluded.wrongTaskOrFormat += 1; continue; }
    const id = typeof row.id === "string" ? row.id : "";
    const locale = typeof row.locale === "string" ? row.locale : "";
    const datasetUrl = typeof row.datasetUrl === "string" ? row.datasetUrl : "";
    let url;
    try { url = new URL(datasetUrl); } catch { excluded.invalidDatasetIdentity += 1; continue; }
    if (!/^[a-z0-9]{20,32}$/iu.test(id) || url.protocol !== "https:" ||
        url.hostname !== "mozilladatacollective.com" || url.pathname !== "/datasets/" + id ||
        url.search || url.hash || !locale) {
      excluded.invalidDatasetIdentity += 1; continue;
    }
    const mapped = mapExternalLanguage(locale, catalog);
    if (!mapped) { excluded.localeOutsideTargetCatalog += 1; continue; }
    candidates.push({
      datasetId: id, name, locale, baseLanguage: mapped.baseLanguage,
      exactTargetTag: mapped.languageTag, localeMatchesTargetTag: mapped.exactTag,
      datasetUrl: url.href, license: "CC0-1.0", release: "v27.0",
      sizeBytes: Number.isSafeInteger(row.sizeBytes) && row.sizeBytes >= 0 ? row.sizeBytes : null,
      filename: typeof row.filename === "string" ? row.filename : null
    });
  }
  candidates.sort((a,b) => a.exactTargetTag.localeCompare(b.exactTargetTag) || a.datasetId.localeCompare(b.datasetId));
  // Only an exact catalog locale can satisfy an exact DATA-30 tag. ISO aliases
  // may identify a base language, but must never fabricate a BCP-47 target tag.
  const byTag = {};
  for (const item of candidates) {
    if (item.localeMatchesTargetTag) (byTag[item.exactTargetTag] ??= []).push(item.datasetId);
  }
  const expectedTags = catalog.targets.map(item => item.languageTag).sort();
  const expectedLanguages = [...catalog.packages.keys()].sort();
  const presentTags = Object.keys(byTag).sort();
  const presentLanguages = [...new Set(candidates.map(item => item.baseLanguage))].sort();
  const aliasOnlyLanguages = presentLanguages.filter(language =>
    !candidates.some(item => item.baseLanguage === language && item.localeMatchesTargetTag));
  return {
    schemaVersion: "1.0.0",
    datasetId: "mozilla-common-voice",
    release: "v27.0",
    source: MDC_CATALOG_URL,
    status: "public-catalog-metadata-only",
    metadataOnly: true,
    downloadPerformed: false,
    textOrAudioRead: false,
    catalogRowCount: rows.length,
    candidateDatasetCount: candidates.length,
    candidateLanguageCount: presentLanguages.length,
    candidateTargetTagCount: presentTags.length,
    requiredLanguageCount: expectedLanguages.length,
    requiredVariantCount: expectedTags.length,
    presentLanguages,
    aliasOnlyLanguages,
    missingLanguages: expectedLanguages.filter(value => !presentLanguages.includes(value)),
    presentTargetTags: presentTags,
    missingTargetTags: expectedTags.filter(value => !presentTags.includes(value)),
    duplicateTargetTags: Object.entries(byTag).filter(([,ids]) => ids.length > 1).map(([tag]) => tag),
    byTargetTag: byTag,
    exclusions: excluded,
    catalogFieldPresence,
    catalogNameExamples: rows.filter(row => isRecord(row)).slice(0, 5).map(row => ({
      name: typeof row.name === "string" ? row.name.slice(0, 160) : null,
      locale: typeof row.locale === "string" ? row.locale.slice(0, 24) : null
    })),
    candidates,
    limitations: [
      "Catalog presence is not a download receipt or proof of sentence count.",
      "Regional tags are reported only when MDC locale exactly matches a registered target tag.",
      "MDC download requires the account API key and acceptance of dataset terms in the web interface.",
      "Common Voice is a speech-recognition sentence source, not a literary or narrative gold corpus."
    ]
  };
}

export async function loadPinnedCommonVoiceV27Locales(
  registryPath = resolve(SCRIPT_DIRECTORY, "../data/external-training-sources/registry.json")
) {
  const info = await lstat(registryPath);
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 || info.size > 8 * 1024 * 1024) {
    throw new Error("The external source registry must be a bounded regular file.");
  }
  const registry = JSON.parse(await readFile(registryPath, "utf8"));
  if (registry?.schemaVersion !== "1.0.0" ||
      registry?.registryId !== "AREA2-EXTERNAL-TRAINING-SOURCES") {
    throw new Error("The external source registry identity is invalid.");
  }
  const source = registry.sources?.find(item => item.datasetId === "mozilla-common-voice");
  const pinned = source?.releaseDiscovery?.verifiedPublishedLocales;
  if (source?.verifiedRelease !== "v27.0" || source?.license !== "CC0-1.0" ||
      !Array.isArray(pinned) || pinned.length === 0) {
    throw new Error("The pinned Common Voice v27.0 locale evidence is missing.");
  }
  const ids = new Set();
  for (const item of pinned) {
    if (!item || typeof item.languageTag !== "string" ||
        typeof item.title !== "string" || !COMMON_VOICE_V27_TITLE.test(item.title) ||
        typeof item.datasetId !== "string" || !/^[A-Za-z0-9_-]{12,64}$/u.test(item.datasetId) ||
        ids.has(item.datasetId) || item.license !== "CC0-1.0" || item.release !== "v27.0" ||
        item.datasetUrl !== "https://mozilladatacollective.com/datasets/" + item.datasetId) {
      throw new Error("The pinned Common Voice v27.0 registry contains invalid or duplicate metadata.");
    }
    ids.add(item.datasetId);
  }
  return pinned;
}

/** Revalidate pinned public dataset IDs against the live, unauthenticated detail endpoint. */
export async function discoverCommonVoiceV27({ fetchImpl = fetch, catalog, pinnedLocales } = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("fetch implementation required.");
  const targetCatalog = catalog ?? await loadArea2SourceCorpusTargetCatalog();
  const pinned = pinnedLocales ?? await loadPinnedCommonVoiceV27Locales();
  if (!Array.isArray(pinned) || pinned.length === 0) {
    throw new TypeError("The pinned Common Voice v27.0 locale list is required.");
  }
  const rows = [];
  const pinnedDatasetStatuses = [];
  for (const item of pinned) {
    const url = MDC_CATALOG_URL + "/" + encodeURIComponent(item.datasetId);
    const response = await fetchImpl(url, {
      headers: { "Accept": "application/json", "User-Agent": "DATA-30-Common-Voice-Catalog-Discovery/1.0" }
    });
    if (response.status === 404 || response.status === 410) {
      pinnedDatasetStatuses.push({ languageTag: item.languageTag, datasetId: item.datasetId, status: "not-currently-published" });
      continue;
    }
    if (response.status === 403) {
      pinnedDatasetStatuses.push({ languageTag: item.languageTag, datasetId: item.datasetId, status: "inaccessible-private-or-access-restricted" });
      continue;
    }
    if (!response.ok) {
      throw new Error("MDC dataset detail HTTP " + response.status + " for locale " + item.languageTag + ".");
    }
    const detail = await response.json();
    const matchesPinnedEvidence = isRecord(detail) &&
      detail.id === item.datasetId &&
      detail.name === item.title &&
      detail.locale === item.languageTag &&
      detail.licenseAbbreviation === "CC0-1.0" &&
      detail.task === "ASR" &&
      detail.format === "MP3" &&
      detail.datasetUrl === item.datasetUrl;
    if (!matchesPinnedEvidence) {
      pinnedDatasetStatuses.push({ languageTag: item.languageTag, datasetId: item.datasetId, status: "live-metadata-mismatch" });
      continue;
    }
    rows.push(detail);
    pinnedDatasetStatuses.push({ languageTag: item.languageTag, datasetId: item.datasetId, status: "live-metadata-verified" });
  }
  const report = normalizeCommonVoiceV27CatalogRows(rows, targetCatalog);
  return {
    ...report,
    catalogRowCount: rows.length,
    pinnedDatasetLookupCount: pinned.length,
    verifiedPinnedDatasetCount: rows.length,
    unavailablePinnedDatasetCount: pinnedDatasetStatuses.filter(item => item.status === "not-currently-published").length,
    mismatchedPinnedDatasetCount: pinnedDatasetStatuses.filter(item => item.status === "live-metadata-mismatch").length,
    inaccessiblePinnedDatasetCount: pinnedDatasetStatuses.filter(item => item.status === "inaccessible-private-or-access-restricted").length,
    pinnedDatasetStatuses,
    catalogTotal: pinned.length,
    pagesRead: 0,
    discoveryMethod: "live-public-dataset-detail-revalidation-of-pinned-v27-ids",
  };
}

async function main() {
  const report = await discoverCommonVoiceV27();
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
