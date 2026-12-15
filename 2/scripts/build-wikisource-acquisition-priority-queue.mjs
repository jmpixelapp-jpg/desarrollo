#!/usr/bin/env node
/**
 * DATA-30: convierte el inventario de Wikisource en una cola determinista
 * de adquisición. No busca, descarga ni autoriza textos automáticamente.
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  auditWikisourceManifestBalance,
  DEFAULT_MANIFEST
} from "./audit-wikisource-manifest-balance.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_REPORT = resolve(HERE, "../reports/wikisource-acquisition-priority-queue.json");
export const DATA30_BASE_LANGUAGES = Object.freeze([
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
]);

function invariant(value, message) {
  if (!value) throw new Error("DATA-30 Wikisource acquisition queue: " + message);
}

export function buildWikisourceAcquisitionPriorityQueue(report, {
  expectedBaseLanguages = DATA30_BASE_LANGUAGES,
  minimumPagesPerLanguage = 2,
  minimumWorksPerLanguage = 2
} = {}) {
  invariant(Array.isArray(expectedBaseLanguages) && expectedBaseLanguages.length === 30 &&
    expectedBaseLanguages.every(code => typeof code === "string" && /^[a-z]{2,3}$/u.test(code)) &&
    new Set(expectedBaseLanguages).size === expectedBaseLanguages.length,
    "el catálogo debe contener 30 códigos base únicos.");
  invariant(report && report.expectedBaseLanguageCount === expectedBaseLanguages.length &&
    Number.isSafeInteger(report.representedBaseLanguageCount) &&
    report.representedBaseLanguageCount >= 0 &&
    report.representedBaseLanguageCount <= expectedBaseLanguages.length,
    "el informe no coincide con el catálogo de idiomas esperado.");
  invariant(Number.isSafeInteger(minimumPagesPerLanguage) && minimumPagesPerLanguage >= 1 &&
    Number.isSafeInteger(minimumWorksPerLanguage) && minimumWorksPerLanguage >= 1,
    "los mínimos operativos deben ser enteros positivos.");
  invariant(report.pagesByBaseLanguage && report.worksByBaseLanguage &&
    typeof report.pagesByBaseLanguage === "object" && typeof report.worksByBaseLanguage === "object",
    "el informe debe contener conteos de páginas y obras.");
  const expectedCodes = new Set(expectedBaseLanguages);
  invariant(Object.keys(report.pagesByBaseLanguage).length === expectedCodes.size &&
    Object.keys(report.worksByBaseLanguage).length === expectedCodes.size &&
    Object.keys(report.pagesByBaseLanguage).every(code => expectedCodes.has(code)) &&
    Object.keys(report.worksByBaseLanguage).every(code => expectedCodes.has(code)),
    "los mapas de conteos deben contener exactamente los 30 idiomas esperados.");
  invariant(Number.isSafeInteger(report.pageCount) && report.pageCount >= 0 &&
    Number.isSafeInteger(report.uniqueWorkCount) && report.uniqueWorkCount >= 0,
    "el informe debe declarar totales enteros de páginas y obras.");
  const entries = expectedBaseLanguages.map((baseLanguage, index) => {
    const pageCount = report.pagesByBaseLanguage[baseLanguage];
    const workCount = report.worksByBaseLanguage[baseLanguage];
    invariant(Number.isSafeInteger(pageCount) && pageCount >= 0 &&
      Number.isSafeInteger(workCount) && workCount >= 0,
      "conteos ausentes o inválidos para " + baseLanguage + ".");
    invariant(workCount <= pageCount, "obras no pueden superar páginas para " + baseLanguage + ".");
    return {
      priority: 0,
      baseLanguage,
      pageCount,
      independentWorkCount: workCount,
      additionalPagesToFloor: Math.max(0, minimumPagesPerLanguage - pageCount),
      additionalWorksToFloor: Math.max(0, minimumWorksPerLanguage - workCount),
      status: workCount < minimumWorksPerLanguage ? "needs-independent-works"
        : pageCount < minimumPagesPerLanguage ? "needs-pages" : "minimums-met",
      catalogOrder: index
    };
  });
  const representedCount = entries.filter(item => item.pageCount > 0).length;
  invariant(representedCount === report.representedBaseLanguageCount,
    "los idiomas representados no coinciden con los conteos por idioma.");
  invariant(report.uniqueWorkCount <= report.pageCount,
    "el total de obras no puede superar el total de páginas.");
  invariant(entries.reduce((sum, item) => sum + item.pageCount, 0) === report.pageCount,
    "la suma de páginas por idioma no coincide con el total del informe.");
  invariant(entries.reduce((sum, item) => sum + item.independentWorkCount, 0) === report.uniqueWorkCount,
    "la suma de obras por idioma no coincide con el total del informe.");
  entries.sort((a, b) =>
    b.additionalWorksToFloor - a.additionalWorksToFloor ||
    b.additionalPagesToFloor - a.additionalPagesToFloor ||
    a.catalogOrder - b.catalogOrder
  );
  const queue = entries.map(({ catalogOrder, ...entry }, index) => ({
    ...entry,
    priority: index + 1
  }));
  return {
    schemaVersion: "1.0.0",
    datasetId: report.datasetId ?? "wikimedia-wikisource",
    sourceDatasetVersion: report.datasetVersion ?? null,
    expectedBaseLanguageCount: expectedBaseLanguages.length,
    minimumPagesPerLanguage,
    minimumWorksPerLanguage,
    languagesNeedingIndependentWorks: queue.filter(item => item.additionalWorksToFloor > 0).length,
    languagesNeedingPages: queue.filter(item => item.additionalPagesToFloor > 0).length,
    queue,
    semantics: {
      priority: "priority numbers ascend; deficits sort descending by independent works, then pages, then canonical language order",
      acquisition: "planning-only; no source discovery, rights review, download, or optimizer consumption is performed",
      regionalVariants: "not inferred from base-language coverage"
    }
  };
}

async function main() {
  const manifestPath = resolve(process.argv[2] ?? DEFAULT_MANIFEST);
  const reportPath = resolve(process.argv[3] ?? DEFAULT_REPORT);
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  const balance = auditWikisourceManifestBalance(manifest, {
    expectedBaseLanguages: DATA30_BASE_LANGUAGES,
    minimumPagesPerLanguage: 2,
    minimumWorksPerLanguage: 2
  });
  const queue = buildWikisourceAcquisitionPriorityQueue(balance);
  await mkdir(dirname(reportPath), { recursive: true });
  await writeFile(reportPath, JSON.stringify(queue, null, 2) + "\n", "utf8");
  process.stdout.write(JSON.stringify({
    status: "priority-queue-generated",
    languageCount: queue.queue.length,
    languagesNeedingIndependentWorks: queue.languagesNeedingIndependentWorks,
    languagesNeedingPages: queue.languagesNeedingPages,
    reportPath
  }) + "\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  });
}
