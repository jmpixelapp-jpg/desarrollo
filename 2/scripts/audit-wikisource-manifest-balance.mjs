#!/usr/bin/env node
/**
 * DATA-30: audita el equilibrio por idioma del manifiesto Wikisource aprobado.
 * Los conteos son páginas fijadas, no documentos consumidos ni variantes regionales.
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_MANIFEST = resolve(HERE, "../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json");
export const DEFAULT_REPORT = resolve(HERE, "../reports/wikisource-manifest-language-balance.json");

function invariant(value, message) {
  if (!value) throw new Error("DATA-30 Wikisource balance audit: " + message);
}

export function auditWikisourceManifestBalance(manifest, {
  expectedBaseLanguages,
  minimumPagesPerLanguage = 2,
  minimumWorksPerLanguage = 2
} = {}) {
  invariant(manifest && Array.isArray(manifest.pages) && manifest.pages.length > 0,
    "el manifiesto debe contener páginas.");
  invariant(Array.isArray(expectedBaseLanguages) && expectedBaseLanguages.length === 30 &&
    expectedBaseLanguages.every(code => typeof code === "string" && /^[a-z]{2,3}$/u.test(code)) &&
    new Set(expectedBaseLanguages).size === expectedBaseLanguages.length,
    "se requiere la lista única de 30 idiomas base.");
  invariant(Number.isSafeInteger(minimumPagesPerLanguage) && minimumPagesPerLanguage >= 1,
    "minimumPagesPerLanguage debe ser entero positivo.");
  invariant(Number.isSafeInteger(minimumWorksPerLanguage) && minimumWorksPerLanguage >= 1,
    "minimumWorksPerLanguage debe ser entero positivo.");

  const expected = new Set(expectedBaseLanguages);
  const pagesByLanguage = Object.fromEntries(expectedBaseLanguages.map(code => [code, 0]));
  const pagesByEdition = {};
  const worksByLanguage = Object.fromEntries(expectedBaseLanguages.map(code => [code, 0]));
  const pinnedWorks = new Set();
  const pinnedPages = new Set();
  const pinnedRevisions = new Set();
  for (const [index, page] of manifest.pages.entries()) {
    invariant(page && expected.has(page.baseLanguage), "idioma no esperado o ausente en página " + (index + 1) + ".");
    invariant(page.languageTag === page.baseLanguage,
      "esta auditoría de corpus base no acepta tags regionales sin revisión exacta.");
    invariant(typeof page.sourceEdition === "string" && /^[a-z]{2,3}$/u.test(page.sourceEdition),
      "sourceEdition inválida en página " + (index + 1) + ".");
    invariant(typeof page.pageTitle === "string" && page.pageTitle.trim().length > 0,
      "pageTitle ausente para agrupar obras en página " + (index + 1) + ".");
    invariant(Number.isSafeInteger(page.expectedPageId) && page.expectedPageId > 0 &&
      Number.isSafeInteger(page.expectedRevisionId) && page.expectedRevisionId > 0,
      "faltan pins de página/revisión en página " + (index + 1) + ".");
    const pagePin = page.sourceEdition + "/" + page.expectedPageId;
    const revisionPin = page.sourceEdition + "/" + page.expectedRevisionId;
    invariant(!pinnedPages.has(pagePin), "pin de página duplicado en página " + (index + 1) + ".");
    invariant(!pinnedRevisions.has(revisionPin), "pin de revisión duplicado en página " + (index + 1) + ".");
    pinnedPages.add(pagePin);
    pinnedRevisions.add(revisionPin);
    // Wikisource subpages such as Work/Chapter-I share the first title segment.
    // Count them as one work; page totals remain separately visible.
    const workRoot = page.pageTitle.split("/")[0].replaceAll("_", " ").normalize("NFC").trim().toLowerCase();
    const workPin = page.sourceEdition + "/" + workRoot;
    if (!pinnedWorks.has(workPin)) {
      pinnedWorks.add(workPin);
      worksByLanguage[page.baseLanguage] += 1;
    }
    invariant(page.rightsReview?.status === "approved" &&
      page.rightsReview?.reviewMethod === "assistant-ai-evidence-review",
      "la página no tiene revisión IA declarada en página " + (index + 1) + ".");
    pagesByLanguage[page.baseLanguage] += 1;
    pagesByEdition[page.sourceEdition] = (pagesByEdition[page.sourceEdition] ?? 0) + 1;
  }

  const representedLanguages = expectedBaseLanguages.filter(code => pagesByLanguage[code] > 0);
  const missingLanguages = expectedBaseLanguages.filter(code => pagesByLanguage[code] === 0);
  const belowMinimumLanguages = expectedBaseLanguages.filter(code => pagesByLanguage[code] < minimumPagesPerLanguage);
  const belowMinimumWorksLanguages = expectedBaseLanguages.filter(code => worksByLanguage[code] < minimumWorksPerLanguage);
  const counts = expectedBaseLanguages.map(code => pagesByLanguage[code]).sort((a, b) => a - b);
  const medianPagesPerLanguage = counts.length % 2
    ? counts[(counts.length - 1) / 2]
    : (counts[counts.length / 2 - 1] + counts[counts.length / 2]) / 2;
  const maxPagesPerLanguage = counts.at(-1);
  const workCounts = expectedBaseLanguages.map(code => worksByLanguage[code]).sort((a, b) => a - b);
  const medianWorksPerLanguage = workCounts.length % 2
    ? workCounts[(workCounts.length - 1) / 2]
    : (workCounts[workCounts.length / 2 - 1] + workCounts[workCounts.length / 2]) / 2;
  const maxWorksPerLanguage = workCounts.at(-1);
  const minWorksPerLanguageObserved = workCounts[0];
  const minPagesPerLanguageObserved = counts[0];

  return {
    schemaVersion: "1.0.0",
    datasetId: manifest.datasetId ?? "wikimedia-wikisource",
    datasetVersion: manifest.datasetVersion ?? null,
    status: missingLanguages.length ? "language-coverage-incomplete"
      : belowMinimumLanguages.length || belowMinimumWorksLanguages.length
        ? "language-coverage-present-but-imbalanced" : "minimum-page-and-work-floors-met",
    pageCount: manifest.pages.length,
    uniquePinnedPageCount: pinnedPages.size,
    uniquePinnedRevisionCount: pinnedRevisions.size,
    uniqueWorkCount: pinnedWorks.size,
    expectedBaseLanguageCount: expectedBaseLanguages.length,
    representedBaseLanguageCount: representedLanguages.length,
    missingBaseLanguages: missingLanguages,
    belowMinimumBaseLanguages: belowMinimumLanguages,
    pagesByBaseLanguage: pagesByLanguage,
    minimumPagesPerLanguage,
    belowMinimumWorksLanguages,
    worksByBaseLanguage: worksByLanguage,
    minimumWorksPerLanguage,
    minWorksPerLanguageObserved,
    medianWorksPerLanguage,
    maxWorksPerLanguage,
    workGrouping: "sourceEdition + first MediaWiki title path segment; subpages/chapters count as one work",
    pagesBySourceEdition: pagesByEdition,
    minPagesPerLanguageObserved,
    medianPagesPerLanguage,
    maxPagesPerLanguage,
    maxToMinRatio: minPagesPerLanguageObserved === 0 ? null : maxPagesPerLanguage / minPagesPerLanguageObserved,
    variantCoverage: "not-measured; base-language pages are not evidence for 97 regional variants",
    optimizerConsumption: "not-measured",
    trainingAuthorization: false,
    independentRightsCertification: false
  };
}

async function main() {
  const manifestPath = resolve(process.argv[2] ?? DEFAULT_MANIFEST);
  const reportPath = resolve(process.argv[3] ?? DEFAULT_REPORT);
  const expectedBaseLanguages = [
    "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
    "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
  ];
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  const report = auditWikisourceManifestBalance(manifest, { expectedBaseLanguages });
  await mkdir(dirname(reportPath), { recursive: true });
  await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", "utf8");
  process.stdout.write(JSON.stringify({
    status: report.status,
    pageCount: report.pageCount,
    representedBaseLanguageCount: report.representedBaseLanguageCount,
    belowMinimumBaseLanguages: report.belowMinimumBaseLanguages,
    reportPath
  }) + "\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  });
}
