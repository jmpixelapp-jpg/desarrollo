#!/usr/bin/env node
/**
 * DATA-199 — compare exact Common Voice v27.0 locale evidence with the 30/97
 * project target registry. Catalog metadata is never counted as imported text.
 */
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REGISTRY_PATH = resolve(HERE, "../data/external-training-sources/registry.json");
const MANIFEST_PATH = resolve(HERE, "../data/external-training-sources/common-voice-v27-cc0-manifest.json");

export function buildCommonVoiceLocaleCoverage({ catalog, registry, manifest }) {
  if (!catalog || !Array.isArray(catalog.targets) || catalog.targets.length !== 97 ||
      catalog.packages?.size !== 30) throw new Error("The exact 30/97 target catalog is required.");
  if (registry?.registryId !== "AREA2-EXTERNAL-TRAINING-SOURCES" || !Array.isArray(registry.sources)) {
    throw new Error("The external source registry is invalid.");
  }
  if (manifest?.schemaVersion !== "1.0.0" || manifest?.release !== "v27.0" ||
      manifest?.license !== "CC0-1.0" || !Array.isArray(manifest.datasets)) {
    throw new Error("The Common Voice v27.0 CC0 manifest is invalid.");
  }
  const source = registry.sources.find(item => item.datasetId === "mozilla-common-voice");
  const discovery = source?.releaseDiscovery;
  if (source?.status !== "approved-text-only-bulk-directory-import" ||
      discovery?.release !== "v27.0" || !Array.isArray(discovery.verifiedPublishedLocales)) {
    throw new Error("Common Voice v27.0 source approval/discovery evidence is missing.");
  }
  const published = new Map();
  for (const item of discovery.verifiedPublishedLocales) {
    if (!item || item.release !== "v27.0" || item.license !== "CC0-1.0" ||
        typeof item.languageTag !== "string" || typeof item.baseLanguage !== "string" ||
        typeof item.evidenceKind !== "string") {
      throw new Error("A published locale entry has incomplete release/license evidence.");
    }
    // Catalog-listing rows are discovery hints only. They lack a stable dataset
    // identifier and must never shadow or conflict with a verified detail page.
    if (item.evidenceKind === "catalog-listing") {
      if (item.datasetId !== null || typeof item.catalogUrl !== "string") {
        throw new Error("A catalog-listing locale entry has invalid preliminary evidence.");
      }
      continue;
    }
    if (item.evidenceKind !== "dataset-detail" || typeof item.datasetId !== "string" ||
        !/^[A-Za-z0-9_-]+$/u.test(item.datasetId) ||
        item.datasetUrl !== "https://mozilladatacollective.com/datasets/" + item.datasetId) {
      throw new Error("A dataset-detail locale entry has incomplete exact dataset evidence.");
    }
    const prior = published.get(item.languageTag);
    if (prior && (prior.datasetId !== item.datasetId || prior.datasetUrl !== item.datasetUrl ||
        prior.baseLanguage !== item.baseLanguage)) {
      throw new Error("Conflicting duplicate Common Voice locale evidence: " + item.languageTag);
    }
    published.set(item.languageTag, item);
  }
  const targetByTag = new Map(catalog.targets.map(item => [item.languageTag, item]));
  if (targetByTag.size !== catalog.targets.length || targetByTag.size !== 97) {
    throw new Error("The 97 target language tags must be unique.");
  }
  const attested = new Map();
  for (const item of manifest.datasets) {
    if (!item || item.license !== "CC0-1.0" || typeof item.languageTag !== "string" ||
        typeof item.datasetUrl !== "string" || attested.has(item.languageTag)) {
      throw new Error("The CC0 manifest contains invalid or duplicate locale attestations.");
    }
    const target = targetByTag.get(item.languageTag);
    const evidence = published.get(item.languageTag);
    if (!target || !evidence || target.baseLanguage !== evidence.baseLanguage ||
        item.datasetUrl !== evidence.datasetUrl) {
      throw new Error("Manifest locale does not match exact target and published source evidence: " + item.languageTag);
    }
    attested.set(item.languageTag, item);
  }
  const tags = [...targetByTag.keys()].sort();
  const publishedTags = [...published.keys()].filter(tag => targetByTag.has(tag)).sort();
  const attestedTags = [...attested.keys()].sort();
  const exactReady = attestedTags.filter(tag => published.has(tag));
  return Object.freeze({
    reportId: "DATA-199-COMMON-VOICE-LOCALE-EVIDENCE-COVERAGE",
    source: "mozilla-common-voice",
    release: "v27.0",
    license: "CC0-1.0",
    targetBaseLanguages: catalog.packages.size,
    targetVariantTags: tags.length,
    publishedUniqueTargetTags: publishedTags.length,
    manifestAttestedTargetTags: attestedTags.length,
    publishedAndAttestedTags: exactReady.length,
    targetTagsWithoutPublishedLocaleEvidence: tags.filter(tag => !published.has(tag)),
    publishedTagsMissingManifestAttestation: publishedTags.filter(tag => !attested.has(tag)),
    manifestTagsMissingPublishedEvidence: attestedTags.filter(tag => !published.has(tag)),
    publishedAndAttestedLanguageTags: exactReady,
    importedCorpusTags: [],
    corpusImportStatus: "no-import-receipt-provided; metadata-is-not-imported-corpus",
    coveragePercentOf97: Number((exactReady.length / tags.length * 100).toFixed(2)),
    limitations: [
      "Published locale metadata and CC0 manifest attestations are not downloaded sentence text.",
      "No corpus is counted as imported or trained without private acquisition/preparation receipts.",
      "Common Voice is scripted-speech sentence text, not a complete literary or reasoning corpus.",
      "Regional target variants are never inferred from base-language evidence."
    ]
  });
}

export async function main() {
  const [registryText, manifestText, catalog] = await Promise.all([
    readFile(REGISTRY_PATH, "utf8"),
    readFile(MANIFEST_PATH, "utf8"),
    loadArea2SourceCorpusTargetCatalog()
  ]);
  const report = buildCommonVoiceLocaleCoverage({
    catalog,
    registry: JSON.parse(registryText),
    manifest: JSON.parse(manifestText)
  });
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Common Voice locale coverage failed.") + "\n");
    process.exitCode = 1;
  });
}
