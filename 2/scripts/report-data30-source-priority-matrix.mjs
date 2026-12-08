#!/usr/bin/env node
/**
 * DATA-30 — actionable source-gap matrix for the exact 30/97 target catalogue.
 * Separates catalog candidates, acquired records and model scope.
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { MAX_ARCHIVE_BYTES } from "./acquire-common-voice-v27-private-batch.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_REGISTRY = resolve(HERE, "../data/external-training-sources/registry.json");
export const DEFAULT_COVERAGE_REPORT = resolve(HERE, "../reports/data30-external-corpus-union-coverage-2026-12-08.json");
export const DEFAULT_OUTPUT = resolve(HERE, "../reports/data30-source-priority-matrix.json");

function invariant(condition, message) {
  if (!condition) throw new Error("DATA-30 source priority matrix: " + message);
}
function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function uniqueStrings(values, label) {
  invariant(Array.isArray(values) && values.every(value => typeof value === "string" && value.length > 0),
    label + " debe ser una lista de cadenas no vacías.");
  invariant(new Set(values).size === values.length, label + " contiene duplicados.");
  return values;
}
function baseFromTag(tag) {
  const primary = tag.split("-")[0].toLowerCase();
  return primary === "nb" || primary === "nn" ? "no" : primary;
}
function priorityFor({ massiveLocaleCount, tatoebaStatus }) {
  if (massiveLocaleCount === 0 && tatoebaStatus !== "trained-provisional") {
    return { priority: "P0", rank: 0, reason: "sin locale MASSIVE exacto y sin perfil Tatoeba provisional" };
  }
  if (massiveLocaleCount === 0) {
    return { priority: "P1", rank: 1, reason: "sin locale MASSIVE exacto; Tatoeba solo aporta identificación provisional" };
  }
  if (tatoebaStatus === "absent") {
    return { priority: "P2", rank: 2, reason: "sin cobertura Tatoeba; MASSIVE solo aporta clasificación de intención" };
  }
  if (tatoebaStatus === "low-volume") {
    return { priority: "P3", rank: 3, reason: "volumen Tatoeba bajo; ampliar texto auténtico y diversidad de dominios" };
  }
  return { priority: "P4", rank: 4, reason: "hay perfil Tatoeba provisional; ampliar dominios y validar por separado" };
}

export function buildData30SourcePriorityMatrix({ catalog, registry, coverageReport }) {
  invariant(catalog && Array.isArray(catalog.targets) && catalog.packages instanceof Map,
    "falta el catálogo de 30 idiomas y 97 tags.");
  invariant(isRecord(registry) && registry.registryId === "AREA2-EXTERNAL-TRAINING-SOURCES" &&
    Array.isArray(registry.sources), "el registro de fuentes externas no es válido.");
  invariant(isRecord(coverageReport) && coverageReport.reportId === "DATA30-EXTERNAL-CORPUS-UNION-COVERAGE" &&
    coverageReport.interpretation?.variantCoverage97Proven === false &&
    coverageReport.interpretation?.narrativeTrainingCoverageProven === false,
  "el informe de cobertura no conserva los límites de interpretación.");

  const byId = new Map(registry.sources.map(source => [source.datasetId, source]));
  const massive = byId.get("amazon-massive");
  const tatoeba = byId.get("tatoeba-cc0");
  const commonVoice = byId.get("mozilla-common-voice");
  invariant(massive?.license === "CC-BY-4.0" &&
    massive.status === "approved-auxiliary-with-attribution" &&
    massive.lastImport?.workflowConclusion === "success",
  "falta el recibo MASSIVE aprobado y completado.");
  invariant(tatoeba?.license === "CC0-1.0" &&
    tatoeba.lastImport?.workflowConclusion === "success" &&
    tatoeba.lastImport.datasetVersion === coverageReport.sources?.["tatoeba-cc0"]?.datasetVersion,
  "falta el recibo Tatoeba CC0 coincidente con el informe.");
  invariant(commonVoice?.license === "CC0-1.0" &&
    commonVoice.status === "approved-text-only-bulk-directory-import" &&
    commonVoice.verifiedRelease === "v27.0",
  "falta el registro Common Voice v27 CC0.");

  const targetTags = uniqueStrings(catalog.targets.map(item => item.languageTag), "tags objetivo");
  const targetLanguages = [...catalog.packages.keys()];
  invariant(targetLanguages.length === 30 && targetTags.length === 97,
    "el catálogo operativo debe contener exactamente 30 idiomas y 97 tags.");
  const targetByTag = new Map(catalog.targets.map(item => [item.languageTag, item]));
  const massiveTags = uniqueStrings(massive.lastImport.exactLocaleTags ?? [], "locales MASSIVE");
  invariant(massiveTags.length === 29 && massiveTags.every(tag => massive.exactLocaleTags.includes(tag)),
    "los 29 locales MASSIVE no coinciden con el registro aprobado.");

  const cvRows = commonVoice.releaseDiscovery?.verifiedPublishedLocales;
  invariant(Array.isArray(cvRows), "falta la evidencia de catálogo Common Voice v27.");
  const cvByTag = new Map();
  for (const row of cvRows) {
    invariant(isRecord(row) && row.license === "CC0-1.0" && row.release === "v27.0" &&
      typeof row.languageTag === "string" && typeof row.baseLanguage === "string" &&
      row.imported === false && row.downloaded === false,
    "un locale Common Voice no conserva licencia, release o estado de adquisición.");
    invariant(targetByTag.has(row.languageTag) && targetByTag.get(row.languageTag).baseLanguage === row.baseLanguage,
      "un locale Common Voice no coincide exactamente con el catálogo DATA-30: " + row.languageTag);
    invariant(!cvByTag.has(row.languageTag), "locale Common Voice duplicado: " + row.languageTag);
    invariant(Number.isSafeInteger(row.packageSizeBytes) && row.packageSizeBytes > 0,
      "un locale Common Voice carece de tamaño de paquete verificable: " + row.languageTag);
    cvByTag.set(row.languageTag, { ...row, fitsImporterArchiveLimit: row.packageSizeBytes <= MAX_ARCHIVE_BYTES });
  }

  const perLanguage = coverageReport.union?.perLanguage;
  invariant(Array.isArray(perLanguage) && perLanguage.length === 30,
    "el informe no contiene las 30 filas de cobertura por idioma.");
  const coverageByLanguage = new Map(perLanguage.map(row => [row.baseLanguage, row]));
  invariant(coverageByLanguage.size === 30 && targetLanguages.every(language => coverageByLanguage.has(language)),
    "las filas del informe no concilian exactamente con los 30 idiomas.");

  const massiveByLanguage = new Map(targetLanguages.map(language => [language, []]));
  for (const tag of massiveTags) {
    const base = baseFromTag(tag);
    invariant(massiveByLanguage.has(base), "locale MASSIVE fuera del catálogo: " + tag);
    massiveByLanguage.get(base).push(tag);
  }

  const languageRows = targetLanguages.map(baseLanguage => {
    const coverage = coverageByLanguage.get(baseLanguage);
    const massiveLocales = massiveByLanguage.get(baseLanguage).sort();
    const tatoebaStatus = coverage.tatoebaVolumeStatus;
    invariant(["trained-provisional", "low-volume", "absent"].includes(tatoebaStatus),
      "estado Tatoeba desconocido para " + baseLanguage);
    const priority = priorityFor({ massiveLocaleCount: massiveLocales.length, tatoebaStatus });
    const cvCandidates = [...cvByTag.values()].filter(row => row.baseLanguage === baseLanguage);
    const cvTags = cvCandidates.map(row => row.languageTag).sort();
    const cvWithinLimit = cvCandidates.filter(row => row.fitsImporterArchiveLimit).map(row => row.languageTag).sort();
    const cvOverLimit = cvCandidates.filter(row => !row.fitsImporterArchiveLimit).map(row => row.languageTag).sort();
    return {
      baseLanguage,
      priority: priority.priority,
      priorityRank: priority.rank,
      priorityReason: priority.reason,
      massive: { exactLocaleCount: massiveLocales.length, exactLocaleTags: massiveLocales,
        taskScope: "60-class intent classification only; not narrative comprehension" },
      tatoeba: { volumeStatus: tatoebaStatus, exactRegionalTagEvidence: false,
        taskScope: "provisional language identification only" },
      commonVoice: { exactCatalogCandidateCount: cvTags.length, exactCatalogCandidateTags: cvTags,
        candidatesWithinImporterLimit: cvWithinLimit, candidatesOverImporterLimit: cvOverLimit,
        downloaded: false, imported: false,
        taskScope: "CC0 sentence text; surface-language exposure, not narrative gold" }
    };
  }).sort((a, b) => a.priorityRank - b.priorityRank || a.baseLanguage.localeCompare(b.baseLanguage));

  const variantRows = catalog.targets.map(target => {
    const massiveExact = massiveTags.includes(target.languageTag);
    const cv = cvByTag.get(target.languageTag);
    return {
      baseLanguage: target.baseLanguage,
      languageTag: target.languageTag,
      massiveExactLocalePresent: massiveExact,
      commonVoiceExactCatalogCandidate: Boolean(cv),
      commonVoiceDownloaded: cv?.downloaded ?? false,
      commonVoiceImported: cv?.imported ?? false,
      commonVoicePackageSizeBytes: cv?.packageSizeBytes ?? null,
      commonVoiceFitsImporterArchiveLimit: cv?.fitsImporterArchiveLimit ?? false,
      tatoebaExactVariantEvidence: false,
      evidenceStatus: massiveExact ? "exact-locale-intent-data-present" :
        cv?.fitsImporterArchiveLimit ? "catalog-candidate-within-importer-limit-not-downloaded" :
          cv ? "catalog-candidate-over-importer-limit" : "no-exact-locale-candidate-in-current-sources"
    };
  });

  const massiveExactTargetTags = massiveTags.filter(tag => targetByTag.has(tag)).sort();
  return {
    schemaVersion: "1.0.0",
    reportId: "DATA30-SOURCE-PRIORITY-MATRIX",
    sourceReportId: coverageReport.reportId,
    sourceDatasetVersions: {
      massive: massive.lastImport.datasetVersion,
      tatoeba: tatoeba.lastImport.datasetVersion,
      commonVoice: commonVoice.verifiedRelease
    },
    counts: {
      targetBaseLanguages: 30,
      targetVariants: 97,
      massiveExactTargetTags: massiveExactTargetTags.length,
      commonVoiceExactCatalogCandidates: cvByTag.size,
      commonVoiceCandidatesWithinImporterLimit: [...cvByTag.values()].filter(row => row.fitsImporterArchiveLimit).length,
      commonVoiceCandidatesOverImporterLimit: [...cvByTag.values()].filter(row => !row.fitsImporterArchiveLimit).length,
      commonVoiceCandidatesDownloaded: 0,
      commonVoiceCandidatesImported: 0,
      tagsWithExactLocaleIntentData: variantRows.filter(row => row.massiveExactLocalePresent).length,
      tagsWithoutExactLocaleIntentData: variantRows.filter(row => !row.massiveExactLocalePresent).length,
      tatoebaBaseLanguagesRepresented: perLanguage.filter(row => row.tatoebaVolumeStatus !== "absent").length,
      tatoebaBaseLanguagesAbsent: perLanguage.filter(row => row.tatoebaVolumeStatus === "absent").length
    },
    priorities: languageRows,
    variants: variantRows,
    interpretation: {
      exactVariantCoverageProven: false,
      narrativeTrainingCoverageProven: false,
      catalogPresenceIsNotAcquisition: true,
      sourceLocalePresenceIsNotEquivalentToLanguageCompetence: true,
      baseLanguageEvidenceDoesNotSatisfyRegionalVariant: true,
      nextActions: [
        "Acquire only Common Voice CC0 candidates whose package size fits the current private importer limit; count only validated import receipts.",
        "Add independently reviewed Czech (cs) material from an alternative permitted source: MASSIVE exact-locale coverage is absent, Tatoeba volume is low, and its Common Voice archive exceeds the current importer limit.",
        "Add Ukrainian (uk) intent and narrative material from an alternative permitted source: MASSIVE exact-locale coverage is absent, Tatoeba is only provisional, and its Common Voice archive exceeds the current importer limit.",
        "Expand the ten Tatoeba-absent base languages with licensed text sources; MASSIVE remains intent-only auxiliary data.",
        "Obtain exact-tag human/native evaluation before claiming competence for any of the 97 variants."
      ]
    }
  };
}

export async function createData30SourcePriorityMatrix({
  registryPath = DEFAULT_REGISTRY,
  coverageReportPath = DEFAULT_COVERAGE_REPORT,
  outputPath = DEFAULT_OUTPUT
} = {}) {
  const [registryText, reportText, catalog] = await Promise.all([
    readFile(registryPath, "utf8"),
    readFile(coverageReportPath, "utf8"),
    loadArea2SourceCorpusTargetCatalog()
  ]);
  const matrix = buildData30SourcePriorityMatrix({
    catalog, registry: JSON.parse(registryText), coverageReport: JSON.parse(reportText)
  });
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, JSON.stringify(matrix, null, 2) + "\n", { flag: "w", mode: 0o600 });
  return matrix;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = await createData30SourcePriorityMatrix();
    process.stdout.write(JSON.stringify({
      reportId: result.reportId,
      counts: result.counts,
      topPriorities: result.priorities.slice(0, 12).map(row => ({
        baseLanguage: row.baseLanguage, priority: row.priority,
        priorityReason: row.priorityReason,
        commonVoiceExactCatalogCandidateTags: row.commonVoice.exactCatalogCandidateTags
      })),
      output: DEFAULT_OUTPUT
    }, null, 2) + "\n");
  } catch (error) {
    process.stderr.write(JSON.stringify({ error: error instanceof Error ? error.message : "Error desconocido." }) + "\n");
    process.exitCode = 2;
  }
}
