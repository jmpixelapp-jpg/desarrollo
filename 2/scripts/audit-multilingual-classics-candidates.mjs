#!/usr/bin/env node
/** DATA-30 metadata-only audit for a pinned multilingual literary source catalog. */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_CATALOG = resolve(HERE, "../data/source-corpus-intake/multilingual-classics-metadata-candidate-catalog-2026-12-15.json");
export const DEFAULT_REPORT = resolve(HERE, "../reports/multilingual-classics-candidate-audit-2026-12-15.json");

function invariant(value, message) {
  if (!value) throw new Error("DATA-30 multilingual classics audit: " + message);
}

export function auditMultilingualClassicsCandidateCatalog(catalog, targetCatalog) {
  invariant(catalog?.schemaVersion === "1.0.0" &&
    catalog?.catalogId === "DATA30-MULTILINGUAL-CLASSICS-METADATA-CANDIDATES" &&
    catalog?.purpose === "metadata-only-discovery-not-training-corpus",
    "catalog metadata-only schema is invalid.");
  invariant(catalog.targetRegistryId === "AREA2-OWN-SOURCE-CORPUS-TARGETS-30-97" &&
    catalog.targetBaseLanguageCount === 30 && catalog.targetVariantCount === 97,
    "catalog must bind to the exact local 30/97 target registry.");
  invariant(catalog.upstream?.repository === "tideswellgroup/multilingual-classics-markdown" &&
    /^[a-f0-9]{40}$/u.test(catalog.upstream.immutableCommit ?? "") &&
    /^[a-f0-9]{40}$/u.test(catalog.upstream.manifestGitBlobSha1 ?? "") &&
    catalog.upstream.repositoryContentCollectionLicense === "CC0-1.0" &&
    catalog.upstream.declaredUnderlyingWorkRights === "Public domain in the United States; no assertion of public-domain status in Brazil is made by this catalog.",
    "upstream pin or distinct license layers are missing.");
  invariant(catalog.discovery?.textDownloaded === false &&
    catalog.discovery?.sourceTextDownloaded === false &&
    catalog.discovery?.trainingAuthorized === false &&
    catalog.discovery?.data30OwnedCorpusEffect === "none",
    "metadata discovery must not claim text acquisition, training, or owned-corpus admission.");
  invariant(catalog.rightsPolicy?.jurisdictionForNextReview === "Brazil" &&
    catalog.rightsPolicy?.defaultDecision === "hold-until-brazil-rights-and-editorial-layer-review" &&
    catalog.rightsPolicy?.assurance === "metadata-discovery-only; not human independent review or legal certification",
    "Brazil rights-review hold or assurance is missing.");
  invariant(Array.isArray(catalog.candidates) && catalog.candidates.length > 0,
    "candidate list must be non-empty.");

  const allowedTags = new Set(targetCatalog.targets.map(item => item.languageTag));
  const expectedBase = new Set(targetCatalog.packages.keys());
  const ids = new Set(), paths = new Set(), blobs = new Set(), tags = new Set();
  const perLanguage = Object.fromEntries([...expectedBase].map(code => [code, 0]));
  for (const [index, candidate] of catalog.candidates.entries()) {
    const where = "candidate " + (index + 1);
    invariant(candidate && typeof candidate.candidateId === "string" && candidate.candidateId.length > 0 &&
      !ids.has(candidate.candidateId), where + " has a missing or duplicate ID.");
    ids.add(candidate.candidateId);
    invariant(typeof candidate.languageTag === "string" && allowedTags.has(candidate.languageTag),
      where + " uses a locale not present as an exact target tag.");
    const base = candidate.languageTag.split("-")[0].toLowerCase();
    invariant(candidate.baseLanguage === base && expectedBase.has(base),
      where + " base language does not match the exact target locale.");
    invariant(typeof candidate.upstreamPath === "string" && candidate.upstreamPath.startsWith("books/") &&
      candidate.upstreamPath.endsWith(".md") && !candidate.upstreamPath.includes("..") &&
      !paths.has(candidate.upstreamPath),
      where + " has a missing, unsafe, or duplicate upstream path.");
    paths.add(candidate.upstreamPath);
    invariant(/^[a-f0-9]{40}$/u.test(candidate.upstreamGitBlobSha1 ?? "") &&
      !blobs.has(candidate.upstreamGitBlobSha1),
      where + " has a missing or duplicate pinned Git blob SHA-1.");
    blobs.add(candidate.upstreamGitBlobSha1);
    invariant(Number.isSafeInteger(candidate.upstreamFileBytes) && candidate.upstreamFileBytes > 0 &&
      Number.isSafeInteger(candidate.manifestWordCount) && candidate.manifestWordCount > 0,
      where + " has invalid upstream size or manifest word count.");
    invariant(typeof candidate.title === "string" && candidate.title.trim().length > 0 &&
      typeof candidate.author === "string" && candidate.author.trim().length > 0,
      where + " is missing title or author attribution.");
    let sourceUrl;
    try { sourceUrl = new URL(candidate.sourceUrl); } catch { sourceUrl = null; }
    invariant(sourceUrl?.protocol === "https:" && typeof candidate.source === "string" &&
      candidate.source.length > 0,
      where + " is missing an HTTPS source URL or source family.");
    invariant(candidate.upstreamDeclaredWorkRights === "Public domain in the United States",
      where + " has an unrecognized underlying-work rights declaration.");
    invariant(candidate.reviewStatus === "metadata-pinned-awaiting-brazil-work-and-edition-layer-review" &&
      candidate.trainingDecision === "hold-until-brazil-rights-and-editorial-layer-review" &&
      candidate.trainingAuthorized === false,
      where + " is not held behind the Brazil rights and edition review gate.");
    tags.add(candidate.languageTag);
    perLanguage[base] += 1;
  }

  const missingBaseLanguages = [...expectedBase].filter(code => perLanguage[code] === 0);
  const uncoveredTargetTags = targetCatalog.targets
    .map(item => item.languageTag)
    .filter(tag => !tags.has(tag));
  return {
    schemaVersion: "1.0.0",
    reportId: "DATA30-MULTILINGUAL-CLASSICS-CANDIDATE-AUDIT",
    status: "metadata-candidates-ready-rights-review-required",
    upstreamCommit: catalog.upstream.immutableCommit,
    manifestGitBlobSha1: catalog.upstream.manifestGitBlobSha1,
    candidateCount: catalog.candidates.length,
    representedBaseLanguageCount: expectedBase.size - missingBaseLanguages.length,
    representedBaseLanguages: [...expectedBase].filter(code => perLanguage[code] > 0),
    missingBaseLanguages,
    representedExactTargetTagCount: tags.size,
    targetVariantCount: targetCatalog.targetVariantCount,
    uncoveredExactTargetTagCount: uncoveredTargetTags.length,
    uncoveredExactTargetTags: uncoveredTargetTags,
    perLanguage: [...expectedBase].map(baseLanguage => ({
      baseLanguage,
      targetTags: targetCatalog.packages.get(baseLanguage).targetVariantTags.length,
      candidateBooks: perLanguage[baseLanguage],
      coveredTags: targetCatalog.packages.get(baseLanguage).targetVariantTags.filter(tag => tags.has(tag)).length
    })),
    sourceTextDownloaded: false,
    trainingAuthorized: false,
    data30OwnedCorpusEffect: "none"
  };
}

async function main() {
  const catalogPath = resolve(process.argv[2] ?? DEFAULT_CATALOG);
  const reportPath = resolve(process.argv[3] ?? DEFAULT_REPORT);
  const catalog = JSON.parse(await readFile(catalogPath, "utf8"));
  const targetCatalog = await loadArea2SourceCorpusTargetCatalog();
  const report = auditMultilingualClassicsCandidateCatalog(catalog, targetCatalog);
  await mkdir(dirname(reportPath), { recursive: true });
  await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", "utf8");
  process.stdout.write(JSON.stringify({
    status: report.status,
    candidateCount: report.candidateCount,
    representedBaseLanguageCount: report.representedBaseLanguageCount,
    representedExactTargetTagCount: report.representedExactTargetTagCount,
    uncoveredExactTargetTagCount: report.uncoveredExactTargetTagCount,
    missingBaseLanguages: report.missingBaseLanguages,
    reportPath
  }) + "\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  });
}
