#!/usr/bin/env node
/**
 * DATA-30 — public metadata discovery for Mozilla Common Voice Scripted Speech v27.0.
 * This is catalog-only: it never downloads archives or reads sentence/audio content.
 */
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdir, writeFile } from "node:fs/promises";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { mapExternalLanguage } from "./prepare-external-training-corpus.mjs";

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

export async function discoverCommonVoiceV27({ fetchImpl = fetch, catalog } = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("fetch implementation required.");
  const targetCatalog = catalog ?? await loadArea2SourceCorpusTargetCatalog();
  const allRows = [];
  let total = null;
  let pagesRead = 0;
  for (let page = 1; page <= MAX_CATALOG_PAGES; page += 1) {
    pagesRead = page;
    const url = new URL(MDC_CATALOG_URL);
    for (const target of targetCatalog.targets) url.searchParams.append("locale", target.languageTag);
    url.searchParams.set("task", "ASR");
    url.searchParams.set("format", "MP3");
    url.searchParams.set("limit", String(PAGE_SIZE));
    url.searchParams.set("page", String(page));
    url.searchParams.set("license", "CC0-1.0");
    url.searchParams.set("sort", "newest");
    const response = await fetchImpl(url, { headers: { "Accept": "application/json", "User-Agent": "DATA-30-Common-Voice-Catalog-Discovery/1.0" } });
    if (!response.ok) throw new Error("Mozilla Data Collective catalog HTTP " + response.status + ".");
    const payload = await response.json();
    if (!isRecord(payload) || !Array.isArray(payload.items)) {
      throw new Error("MDC catalog response does not match the documented { items, total } schema.");
    }
    allRows.push(...payload.items);
    if (Number.isSafeInteger(payload.total) && payload.total >= 0) total = payload.total;
    if ((total !== null && allRows.length >= total) || payload.items.length < PAGE_SIZE) break;
    if (page === MAX_CATALOG_PAGES) throw new RangeError("MDC catalog exceeded the configured page safety limit.");
  }
  const report = normalizeCommonVoiceV27CatalogRows(allRows, targetCatalog);
  return { ...report, catalogTotal: total, pagesRead };
}

async function main() {
  const report = await discoverCommonVoiceV27();
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
