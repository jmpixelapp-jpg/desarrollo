#!/usr/bin/env node
/**
 * DATA-200 — descubrimiento de metadatos Common Voice v27.0 para DATA-30.
 *
 * Consulta únicamente el catálogo público oficial de Mozilla Data Collective.
 * No descarga archivos, no acepta términos, no usa credenciales y no importa
 * contenido. Los resultados son candidatos de metadatos, nunca aprobaciones
 * automáticas de licencia/archivo ni recibos de adquisición.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, writeFile } from "node:fs/promises";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const PRIVATE_ROOT = resolve(HERE, "../.private-training-corpus");
const API_URL = "https://mozilladatacollective.com/api/datasets";
const RELEASE_PATTERN = /^Common Voice Scripted Speech 27\.0(?:\s|$)/iu;
const MAX_PAGES = 50;
const PAGE_SIZE = 100;

function sha256(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** Convert only exact, well-formed public catalog records into candidates. */
export function normalizeCommonVoiceCandidate(item) {
  if (!isPlainObject(item)) return null;
  const id = typeof item.id === "string" ? item.id : "";
  const name = typeof item.name === "string" ? item.name : "";
  const locale = typeof item.locale === "string" ? item.locale : "";
  const license = typeof item.licenseAbbreviation === "string" ? item.licenseAbbreviation : "";
  const datasetUrl = typeof item.datasetUrl === "string" ? item.datasetUrl : "";
  let parsed;
  try { parsed = new URL(datasetUrl); } catch { return null; }
  if (!/^[A-Za-z0-9_-]{8,100}$/u.test(id) ||
      !RELEASE_PATTERN.test(name) ||
      !locale ||
      license !== "CC0-1.0" ||
      parsed.protocol !== "https:" ||
      parsed.hostname !== "mozilladatacollective.com" ||
      parsed.pathname !== "/datasets/" + id ||
      parsed.search || parsed.hash) return null;
  return Object.freeze({
    datasetId: id,
    name,
    languageTag: locale,
    license,
    datasetUrl,
    format: typeof item.format === "string" ? item.format : null,
    sizeBytes: Number.isSafeInteger(item.sizeBytes) && item.sizeBytes >= 0 ? item.sizeBytes : null,
    filename: typeof item.filename === "string" ? item.filename : null,
    evidence: "mozilla-data-collective-public-catalog-api",
    status: "candidate-metadata-only-needs-dataset-page-and-file-review",
    textFilePresence: "not-verified"
  });
}

/** Require the public detail endpoint to agree with every catalog identity field. */
export function verifyCommonVoiceDatasetDetail(candidate, detail) {
  if (!candidate || !isPlainObject(detail)) return false;
  const detailUrl = typeof detail.datasetUrl === "string" ? detail.datasetUrl : "";
  let parsed;
  try { parsed = new URL(detailUrl); } catch { return false; }
  return detail.id === candidate.datasetId &&
    detail.name === candidate.name &&
    detail.locale === candidate.languageTag &&
    detail.licenseAbbreviation === "CC0-1.0" &&
    RELEASE_PATTERN.test(detail.name) &&
    parsed.protocol === "https:" &&
    parsed.hostname === "mozilladatacollective.com" &&
    parsed.pathname === "/datasets/" + candidate.datasetId &&
    !parsed.search && !parsed.hash;
}

/** Fetch public catalog pages and independently verify each candidate detail record. */
export async function fetchCommonVoiceCatalog({ fetchImpl = fetch, maxPages = MAX_PAGES, maxDetailChecks = 500 } = {}) {
  const records = [];
  const seen = new Set();
  let expectedTotal = null;
  for (let page = 1; page <= maxPages; page += 1) {
    const url = new URL(API_URL);
    url.searchParams.set("q", "Common Voice Scripted Speech 27.0");
    url.searchParams.set("license", "CC0-1.0");
    url.searchParams.set("limit", String(PAGE_SIZE));
    url.searchParams.set("page", String(page));
    const response = await fetchImpl(url, { method: "GET", headers: { accept: "application/json" } });
    if (!response || response.status !== 200) {
      throw new Error("Mozilla Data Collective catalog API returned HTTP " + (response?.status ?? "unknown") + ".");
    }
    const payload = await response.json();
    if (!isPlainObject(payload) || !Array.isArray(payload.items) ||
        !Number.isSafeInteger(payload.total) || payload.total < 0) {
      throw new Error("Mozilla Data Collective catalog response has an invalid schema.");
    }
    if (expectedTotal === null) expectedTotal = payload.total;
    if (payload.total !== expectedTotal) throw new Error("Catalog total changed during pagination; repeat discovery.");
    for (const item of payload.items) {
      const candidate = normalizeCommonVoiceCandidate(item);
      if (candidate && !seen.has(candidate.datasetId)) {
        seen.add(candidate.datasetId);
        records.push(candidate);
      }
    }
    if (payload.items.length === 0 || page * PAGE_SIZE >= expectedTotal) break;
    if (page === maxPages) throw new Error("Catalog exceeds the configured pagination safety limit.");
  }
  if (records.length > maxDetailChecks) {
    throw new Error("Common Voice candidate count exceeds the safe public-detail verification limit.");
  }
  const verifiedRecords = [];
  const rejectedDetails = [];
  for (const candidate of records) {
    const detailUrl = new URL(API_URL + "/" + encodeURIComponent(candidate.datasetId));
    const response = await fetchImpl(detailUrl, { method: "GET", headers: { accept: "application/json" } });
    if (!response || response.status !== 200) {
      rejectedDetails.push({ datasetId: candidate.datasetId, reason: "detail-endpoint-http-" + (response?.status ?? "unknown") });
      continue;
    }
    const detail = await response.json();
    if (!verifyCommonVoiceDatasetDetail(candidate, detail)) {
      rejectedDetails.push({ datasetId: candidate.datasetId, reason: "catalog-detail-mismatch" });
      continue;
    }
    verifiedRecords.push(Object.freeze({
      ...candidate,
      detailEvidenceUrl: detailUrl.toString(),
      detailVerified: true,
      status: "candidate-metadata-detail-crosschecked-needs-file-and-terms-review"
    }));
  }
  return {
    catalogTotal: expectedTotal ?? 0,
    candidateRecords: verifiedRecords,
    rejectedDetails
  };
}

export function buildCoverageReport({ catalog, candidates, generatedAt = new Date().toISOString() }) {
  const byTag = new Map();
  for (const candidate of candidates) {
    if (candidate?.detailVerified !== true) continue;
    const list = byTag.get(candidate.languageTag) ?? [];
    list.push(candidate);
    byTag.set(candidate.languageTag, list);
  }
  const targets = catalog.targets.map(target => {
    const matches = byTag.get(target.languageTag) ?? [];
    return {
      baseLanguage: target.baseLanguage,
      languageTag: target.languageTag,
      candidateCount: matches.length,
      candidates: matches
    };
  });
  const coveredTags = targets.filter(item => item.candidateCount > 0).length;
  return {
    schemaVersion: "1.0.0",
    reportId: "DATA-200-COMMON-VOICE-V27-DISCOVERY",
    generatedAt,
    source: {
      provider: "Mozilla Data Collective",
      apiUrl: API_URL,
      release: "v27.0",
      licenseFilter: "CC0-1.0",
      accessMode: "public-metadata-only-no-authenticated-download",
      publicDetailCrossCheck: "performed-for-returned-candidates",
      rawDatasetContentAcquired: false
    },
    targetCoverage: {
      baseLanguageCount: catalog.baseLanguageCount,
      targetVariantCount: catalog.targetVariantCount,
      candidateTagsWithExactMatch: coveredTags,
      targetTagsWithoutExactMatch: targets.length - coveredTags
    },
    candidates: [...byTag.values()].reduce((sum, items) => sum + items.length, 0),
    targets,
    limitations: [
      "A catalog and detail match is still not an independent legal license attestation.",
      "A catalog match does not prove validated_sentences.tsv is present in the downloadable archive.",
      "No dataset archive or sentence text was downloaded or imported.",
      "No locale variant may be inferred from a base-language match.",
      "Terms acceptance and authenticated download remain an explicit operator step."
    ]
  };
}

async function ensurePrivateRoot() {
  try {
    const info = await lstat(PRIVATE_ROOT);
    if (info.isSymbolicLink() || !info.isDirectory()) throw new Error("DATA-30 private corpus workspace is unsafe.");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
    await mkdir(PRIVATE_ROOT, { recursive: true, mode: 0o700 });
  }
}

async function ensurePrivateDirectory(target) {
  const resolved = resolve(target);
  const relativePath = relative(PRIVATE_ROOT, resolved);
  if (relativePath === ".." || relativePath.startsWith(".." + sep) || relativePath === "" || relativePath.startsWith(sep)) {
    throw new Error("DATA-30 discovery output must remain below the private corpus workspace.");
  }
  let current = PRIVATE_ROOT;
  for (const part of relativePath.split(sep)) {
    current = resolve(current, part);
    try {
      const info = await lstat(current);
      if (info.isSymbolicLink() || !info.isDirectory()) throw new Error("DATA-30 private output path contains a non-directory or symbolic link.");
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
      await mkdir(current, { mode: 0o700 });
    }
  }
}

export async function main(argv = process.argv.slice(2)) {
  if (argv.includes("--help")) {
    process.stdout.write("DATA-200: node scripts/discover-common-voice-v27-candidates.mjs\n" +
      "Reads public MDC catalog metadata only; does not download datasets or accept terms.\n");
    return 0;
  }
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const { catalogTotal, candidateRecords, rejectedDetails } = await fetchCommonVoiceCatalog();
  const report = buildCoverageReport({ catalog, candidates: candidateRecords });
  report.source.catalogTotal = catalogTotal;
  report.source.rejectedDetailCount = rejectedDetails.length;
  report.source.detailCrossCheck = "public-detail-endpoint";
  report.rejectedDetails = rejectedDetails;
  const outputDirectory = resolve(PRIVATE_ROOT, "mozilla-common-voice", "v27-discovery");
  await ensurePrivateRoot();
  await ensurePrivateDirectory(outputDirectory);
  const outputPath = resolve(outputDirectory, "public-catalog-discovery-" + Date.now() + ".json");
  await writeFile(outputPath, JSON.stringify(report, null, 2) + "\n", { encoding: "utf8", flag: "wx", mode: 0o600 });
  const summary = {
    catalogTotal,
    candidateDatasets: candidateRecords.length,
    rejectedDetailRecords: rejectedDetails.length,
    targetLanguages: catalog.baseLanguageCount,
    targetTags: catalog.targetVariantCount,
    exactCandidateTags: report.targetCoverage.candidateTagsWithExactMatch,
    missingExactTags: report.targetCoverage.targetTagsWithoutExactMatch,
    rawDatasetContentAcquired: false,
    reportSha256: sha256(JSON.stringify(report)),
    reportPath: outputPath
  };
  process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write((error?.stack ?? String(error)) + "\n");
    process.exitCode = 1;
  });
}
