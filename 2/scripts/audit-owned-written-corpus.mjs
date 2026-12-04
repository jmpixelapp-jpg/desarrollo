#!/usr/bin/env node
/**
 * Auditor transversal de escritos originales de Área 2.
 * Valida JSONL, procedencia declarada, cobertura 30/97 y unicidad entre lotes.
 * Con --acquire recorre además cada texto mediante acquireSourceText.
 * El informe excluye contenido, IDs de documento/fuente y hashes de texto.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { acquireSourceText } from "./observe-source-text.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_OWNED_WRITTEN_DATA_ROOT = resolve(HERE, "../data");
export const DEFAULT_OWNED_WRITTEN_REPORT = resolve(HERE, "../reports/owned-written-corpus-global-audit.json");
const PROVENANCE = Object.freeze({
  authorshipClass: "assistant-generated-original-project-writing",
  creatorReference: "assistant:openai-gpt-6",
  origin: "project-created",
  humanAuthored: false,
  thirdPartyContentUsed: false,
  translationSource: null,
  sharedSeedReference: null,
  goldStatus: "not-gold",
  productIntakeEligible: false
});
const DIRECTIONS = new Set(["ltr", "rtl", "mixed", "neutral", "partially-determined", "unclassified"]);
const RTL_MARK_FAMILIES = Object.freeze([
  "arabic-vocalization-candidate", "arabic-letter-modifier-candidate",
  "arabic-phonetic-mark-candidate", "arabic-quranic-annotation-candidate",
  "hebrew-vocalization-candidate", "hebrew-cantillation-candidate",
  "hebrew-consonantal-point-candidate", "hebrew-other-mark-candidate"
]);
const INDIC_MARK_FAMILIES = Object.freeze([
  "indic-vowel-sign-candidate", "indic-virama-linker-candidate",
  "indic-nasalization-candidate", "indic-visarga-candidate",
  "indic-nukta-modifier-candidate", "indic-vocalic-or-accent-mark-candidate"
]);

function fail(message) {
  throw new Error("Auditor global de escritos originales: " + message);
}

function isPlainRecord(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function within(root, candidate) {
  const path = relative(root, candidate);
  return path === "" || (path !== ".." && !path.startsWith(".." + sep) && !isAbsolute(path));
}

function wellFormedUnicode(value) {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code >= 0xd800 && code <= 0xdbff) {
      if (index + 1 >= value.length) return false;
      const next = value.charCodeAt(index + 1);
      if (next < 0xdc00 || next > 0xdfff) return false;
      index += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return false;
    }
  }
  return true;
}

async function discoverJsonlFiles(dataRoot) {
  const root = await realpath(resolve(dataRoot));
  const entries = await readdir(root, { withFileTypes: true });
  const candidates = entries.filter(entry => entry.name.startsWith("original-written-"));
  if (candidates.some(entry => entry.isSymbolicLink())) fail("no se admiten directorios de corpus que sean enlaces simbólicos.");
  const directories = candidates.filter(entry => entry.isDirectory())
    .map(entry => resolve(root, entry.name)).sort();
  const files = [];

  async function walk(directory) {
    const children = await readdir(directory, { withFileTypes: true });
    for (const child of children.sort((a, b) => a.name.localeCompare(b.name))) {
      const absolute = resolve(directory, child.name);
      const info = await lstat(absolute);
      if (info.isSymbolicLink()) fail("no se admiten enlaces simbólicos dentro del corpus.");
      if (child.isDirectory()) {
        await walk(absolute);
      } else if (child.isFile() && child.name.endsWith(".jsonl")) {
        const actual = await realpath(absolute);
        if (!within(root, actual)) fail("un JSONL resuelve fuera de data/.");
        files.push(actual);
      }
    }
  }

  for (const directory of directories) {
    const actual = await realpath(directory);
    if (!within(root, actual)) fail("un directorio de corpus resuelve fuera de data/.");
    await walk(actual);
  }
  return { root, files: files.sort() };
}

async function readJsonl(filePath, dataRoot) {
  const info = await lstat(filePath);
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 || info.size > 32 * 1024 * 1024) {
    fail("cada JSONL debe ser un archivo regular no vacío de hasta 32 MiB.");
  }
  const bytes = await readFile(filePath);
  let decoded;
  try {
    decoded = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    fail("un JSONL contiene bytes UTF-8 inválidos.");
  }
  if (decoded.startsWith("\uFEFF")) fail("no se admite BOM UTF-8 en JSONL.");
  const relativePath = relative(dataRoot, filePath).split(sep).join("/");
  const lines = decoded.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  if (lines.length === 0 || lines.some(line => line.trim() === "")) {
    fail("hay un JSONL vacío o con líneas en blanco: " + relativePath);
  }
  const records = lines.map((line, index) => {
    try {
      const value = JSON.parse(line);
      if (!isPlainRecord(value)) fail("registro JSON no plano en " + relativePath + ":" + (index + 1));
      return { value, line: index + 1 };
    } catch (error) {
      if (error instanceof SyntaxError) fail("JSON inválido en " + relativePath + ":" + (index + 1));
      throw error;
    }
  });
  return { records, byteLength: bytes.byteLength, relativePath, sha256: createHash("sha256").update(bytes).digest("hex") };
}

function emptyOrthographicEvidenceMetric() {
  return {
    byProcessingStatus: { complete: 0, partial: 0, unavailable: 0 },
    byEvidenceMode: {
      projectAuthoredCandidateSet: 0,
      scriptProfileOnly: 0,
      unavailable: 0
    },
    byAssessmentStatus: {
      markersObserved: 0,
      noMarkerObserved: 0,
      scriptProfileOnly: 0,
      unavailable: 0
    },
    observedMarkerCount: 0,
    distinctObservedMarkerCount: 0
  };
}

function emptyOrthographicMarkMetric(families) {
  return {
    byStatus: { complete: 0, partial: 0, notApplicable: 0, unavailable: 0 },
    markCount: 0,
    clusterCount: 0,
    attachedMarkCount: 0,
    unattachedMarkCount: 0,
    familyCounts: Object.fromEntries(families.map(name => [name, 0]))
  };
}

function addOrthographicMarkMetrics(metric, signals, property, families) {
  const counters = metric[property];
  const layer = signals?.[property];
  if (!layer || typeof layer !== "object" ||
      !["complete", "partial", "not-applicable"].includes(layer.status)) {
    counters.byStatus.unavailable += 1;
    return;
  }
  const numericFields = ["markCount", "clusterCount", "attachedMarkCount", "unattachedMarkCount"];
  if (typeof layer.version !== "string" ||
      !Number.isSafeInteger(layer.processedTextUnits) || layer.processedTextUnits < 0 ||
      numericFields.some(key => !Number.isSafeInteger(layer[key]) || layer[key] < 0) ||
      !layer.familyCounts || typeof layer.familyCounts !== "object" ||
      families.some(key => !Number.isSafeInteger(layer.familyCounts[key]) || layer.familyCounts[key] < 0) ||
      families.reduce((sum, key) => sum + layer.familyCounts[key], 0) !== layer.markCount ||
      layer.attachedMarkCount + layer.unattachedMarkCount !== layer.markCount ||
      layer.clusterCount > layer.markCount) {
    counters.byStatus.unavailable += 1;
    return;
  }
  if (layer.status === "not-applicable" &&
      (layer.processedTextUnits !== 0 || layer.markCount !== 0 || layer.clusterCount !== 0 ||
       layer.attachedMarkCount !== 0 || layer.unattachedMarkCount !== 0 ||
       families.some(key => layer.familyCounts[key] !== 0))) {
    counters.byStatus.unavailable += 1;
    return;
  }
  const statusKey = layer.status === "not-applicable" ? "notApplicable" : layer.status;
  counters.byStatus[statusKey] += 1;
  for (const key of numericFields) counters[key] += layer[key];
  for (const family of families) counters.familyCounts[family] += layer.familyCounts[family];
}

function emptyLanguageMetric(language) {
  return {
    language, documents: 0, completeDocuments: 0, partialDocuments: 0,
    codePoints: 0, graphemes: 0, textUnits: 0, unresolvedGraphemes: 0,
    scriptMismatches: 0, directionMismatches: 0,
    orthographicEvidence: emptyOrthographicEvidenceMetric(),
    rtlOrthographicMarks: emptyOrthographicMarkMetric(RTL_MARK_FAMILIES),
    indicOrthographicMarks: emptyOrthographicMarkMetric(INDIC_MARK_FAMILIES)
  };
}

function emptyTagMetric(tag) {
  return {
    tag, documents: 0, completeDocuments: 0, partialDocuments: 0,
    codePoints: 0, graphemes: 0, textUnits: 0, unresolvedGraphemes: 0,
    scriptMismatches: 0, directionMismatches: 0,
    orthographicEvidence: emptyOrthographicEvidenceMetric(),
    rtlOrthographicMarks: emptyOrthographicMarkMetric(RTL_MARK_FAMILIES),
    indicOrthographicMarks: emptyOrthographicMarkMetric(INDIC_MARK_FAMILIES),
    variantRuleCoverage: {
      projectAuthoredScriptSpecificRules: 0,
      baseLanguageRulesOnly: 0,
      unavailable: 0
    },
    variantAssessmentStatuses: {
      consistent: 0, mismatch: 0, mixed: 0, unverifiable: 0,
      notApplicable: 0, notProfiled: 0, unavailable: 0
    },
    variantMarkers: {
      observed: 0, matching: 0, contrary: 0, mixedEvidenceDocuments: 0
    }
  };
}

function addOrthographicEvidenceMetrics(metric, observation) {
  const counters = metric.orthographicEvidence;
  const evidence = observation?.signals?.orthographicEvidence;
  const assessment = evidence?.assessment;

  if (evidence?.processingStatus === "complete") counters.byProcessingStatus.complete += 1;
  else if (evidence?.processingStatus === "partial") counters.byProcessingStatus.partial += 1;
  else counters.byProcessingStatus.unavailable += 1;

  if (assessment?.evidenceMode === "project-authored-grapheme-candidate-set") {
    counters.byEvidenceMode.projectAuthoredCandidateSet += 1;
  } else if (assessment?.evidenceMode === "script-profile-only") {
    counters.byEvidenceMode.scriptProfileOnly += 1;
  } else {
    counters.byEvidenceMode.unavailable += 1;
  }

  if (assessment?.status === "markers-observed") counters.byAssessmentStatus.markersObserved += 1;
  else if (assessment?.status === "no-marker-observed") counters.byAssessmentStatus.noMarkerObserved += 1;
  else if (assessment?.status === "script-profile-only") counters.byAssessmentStatus.scriptProfileOnly += 1;
  else counters.byAssessmentStatus.unavailable += 1;

  if (Number.isSafeInteger(assessment?.observedMarkerCount) && assessment.observedMarkerCount >= 0) {
    counters.observedMarkerCount += assessment.observedMarkerCount;
  }
  if (Number.isSafeInteger(assessment?.distinctObservedMarkerCount) &&
      assessment.distinctObservedMarkerCount >= 0) {
    counters.distinctObservedMarkerCount += assessment.distinctObservedMarkerCount;
  }
}

function addAcquisitionMetrics(metric, observation) {
  const signals = observation?.signals ?? {};
  metric.codePoints += signals.source?.codePoints ?? 0;
  metric.graphemes += signals.graphemes?.clusterCount ?? 0;
  metric.textUnits += signals.textUnits?.units ?? 0;
  metric.unresolvedGraphemes += signals.textUnits?.unresolvedGraphemeCount ?? 0;
  if (observation?.status === "complete") metric.completeDocuments += 1;
  else metric.partialDocuments += 1;
  if (observation?.languageFit?.scriptStatus === "mismatch") metric.scriptMismatches += 1;
  if (observation?.languageFit?.directionStatus === "mismatch") metric.directionMismatches += 1;
}

export async function auditOwnedWrittenCorpus({
  dataRoot = DEFAULT_OWNED_WRITTEN_DATA_ROOT,
  reportPath = DEFAULT_OWNED_WRITTEN_REPORT,
  writeReport = false,
  acquireDocuments = false,
  catalog = null,
  acquire = acquireSourceText,
  requireCompleteCatalog = true
} = {}) {
  const discovered = await discoverJsonlFiles(dataRoot);
  const targetCatalog = catalog ?? await loadArea2SourceCorpusTargetCatalog();
  if (discovered.files.length === 0) fail("no se encontraron JSONL bajo data/original-written-*.");
  if (requireCompleteCatalog &&
      (targetCatalog.baseLanguageCount !== 30 || targetCatalog.targetVariantCount !== 97)) {
    fail("el catálogo debe contener exactamente 30 idiomas base y 97 tags.");
  }

  const languages = new Set(targetCatalog.packages.keys());
  const tagsByLowercase = new Map(targetCatalog.targets.map(item => [item.languageTag.toLowerCase(), item]));
  const languageMetrics = new Map([...languages].map(language => [language, emptyLanguageMetric(language)]));
  const tagMetrics = new Map(targetCatalog.targets.map(item =>
    [item.languageTag, emptyTagMetric(item.languageTag)]
  ));
  const seenDocumentIds = new Set();
  const seenSourceIds = new Set();
  const seenTextHashes = new Set();
  const tagCounts = new Map();
  const datasetCounts = new Map();
  const genreCounts = new Map();
  const fileSummaries = [];

  let totalDocuments = 0;
  let totalBytes = 0;
  let completeDocuments = 0;
  let partialDocuments = 0;
  let scriptMismatches = 0;
  let directionMismatches = 0;
  let codePoints = 0;
  let graphemes = 0;
  let textUnits = 0;
  let unresolvedGraphemes = 0;
  const orthographicMarkTotals = {
    rtlOrthographicMarks: emptyOrthographicMarkMetric(RTL_MARK_FAMILIES),
    indicOrthographicMarks: emptyOrthographicMarkMetric(INDIC_MARK_FAMILIES)
  };

  for (const filePath of discovered.files) {
    const input = await readJsonl(filePath, discovered.root);
    totalBytes += input.byteLength;
    fileSummaries.push({ path: input.relativePath, documents: input.records.length, bytes: input.byteLength, sha256: input.sha256 });

    for (const entry of input.records) {
      const record = entry.value;
      const context = input.relativePath + ":" + entry.line;
      if (record.schemaVersion !== "1.0.0" ||
          typeof record.datasetId !== "string" || !record.datasetId || record.datasetId.trim() !== record.datasetId) {
        fail("schemaVersion o datasetId inválido en " + context);
      }
      if (typeof record.documentId !== "string" || !record.documentId || record.documentId.trim() !== record.documentId ||
          seenDocumentIds.has(record.documentId)) {
        fail("documentId ausente o duplicado entre lotes en " + context);
      }
      if (typeof record.sourceId !== "string" || !record.sourceId || record.sourceId.trim() !== record.sourceId ||
          seenSourceIds.has(record.sourceId)) {
        fail("sourceId ausente o duplicado entre lotes en " + context);
      }
      if (typeof record.baseLanguage !== "string" || !languages.has(record.baseLanguage)) {
        fail("baseLanguage no pertenece al catálogo en " + context);
      }
      const registeredTag = typeof record.variantTag === "string"
        ? targetCatalog.packages.get(record.baseLanguage).targetVariantTags.find(tag =>
          tag.toLowerCase() === record.variantTag.toLowerCase())
        : null;
      if (!registeredTag || registeredTag !== record.variantTag) {
        fail("variantTag ausente, no canónico o no perteneciente al idioma en " + context);
      }
      if (typeof record.text !== "string" || record.text.length === 0 || record.text.trim() !== record.text ||
          Array.from(record.text).length < 16 || !wellFormedUnicode(record.text)) {
        fail("texto vacío, demasiado corto, con espacios externos o Unicode mal formado en " + context);
      }
      if (typeof record.scriptTag !== "string" || !record.scriptTag ||
          typeof record.family !== "string" || !record.family ||
          typeof record.genre !== "string" || !record.genre || !DIRECTIONS.has(record.direction)) {
        fail("scriptTag, family, genre o direction no válido en " + context);
      }
      for (const [key, expected] of Object.entries(PROVENANCE)) {
        if (record[key] !== expected) fail("procedencia " + key + " no conforme en " + context);
      }
      if (record.revision !== undefined && (!Number.isSafeInteger(record.revision) || record.revision < 0)) {
        fail("revision no válida en " + context);
      }

      const textHash = createHash("sha256").update(record.text, "utf8").digest("hex");
      if (seenTextHashes.has(textHash)) fail("texto duplicado exacto entre documentos en " + context);
      seenDocumentIds.add(record.documentId);
      seenSourceIds.add(record.sourceId);
      seenTextHashes.add(textHash);
      totalDocuments += 1;
      datasetCounts.set(record.datasetId, (datasetCounts.get(record.datasetId) ?? 0) + 1);
      genreCounts.set(record.genre, (genreCounts.get(record.genre) ?? 0) + 1);
      tagCounts.set(record.variantTag, (tagCounts.get(record.variantTag) ?? 0) + 1);

      if (acquireDocuments) {
        const observation = await acquire({
          language: record.baseLanguage,
          variantTag: record.variantTag,
          projectId: "AREA2-GLOBAL-OWNED-WRITTEN-CORPUS-AUDIT",
          documentId: record.documentId,
          revision: record.revision ?? 0,
          text: record.text,
          includeSpans: false,
          catalog: targetCatalog
        });
        if (!observation || !observation.signals || !observation.languageFit) {
          fail("adquisición sin informe válido para " + context);
        }
        const metric = languageMetrics.get(record.baseLanguage);
        metric.documents += 1;
        addAcquisitionMetrics(metric, observation);
        addOrthographicEvidenceMetrics(metric, observation);
        addOrthographicMarkMetrics(metric, observation.signals, "rtlOrthographicMarks", RTL_MARK_FAMILIES);
        addOrthographicMarkMetrics(metric, observation.signals, "indicOrthographicMarks", INDIC_MARK_FAMILIES);
        addOrthographicMarkMetrics(orthographicMarkTotals, observation.signals, "rtlOrthographicMarks", RTL_MARK_FAMILIES);
        addOrthographicMarkMetrics(orthographicMarkTotals, observation.signals, "indicOrthographicMarks", INDIC_MARK_FAMILIES);
        const tagMetric = tagMetrics.get(record.variantTag);
        if (!tagMetric) fail("el tag no tiene una fila de métricas registrada: " + record.variantTag);
        tagMetric.documents += 1;
        addAcquisitionMetrics(tagMetric, observation);
        addOrthographicEvidenceMetrics(tagMetric, observation);
        addOrthographicMarkMetrics(tagMetric, observation.signals, "rtlOrthographicMarks", RTL_MARK_FAMILIES);
        addOrthographicMarkMetrics(tagMetric, observation.signals, "indicOrthographicMarks", INDIC_MARK_FAMILIES);
        const variantAssessment = observation.variantAssessment;
        const variantProfile = variantAssessment?.profile;
        if (variantProfile?.ruleCoverage === "project-authored-script-specific-rules") {
          tagMetric.variantRuleCoverage.projectAuthoredScriptSpecificRules += 1;
        } else if (variantProfile?.ruleCoverage === "base-language-rules-only") {
          tagMetric.variantRuleCoverage.baseLanguageRulesOnly += 1;
        } else {
          tagMetric.variantRuleCoverage.unavailable += 1;
        }
        const assessmentStatus = variantAssessment?.status;
        const assessmentKey = assessmentStatus === "not-applicable" ? "notApplicable"
          : assessmentStatus === "not-profiled" ? "notProfiled"
            : assessmentStatus;
        if (assessmentKey && Object.hasOwn(tagMetric.variantAssessmentStatuses, assessmentKey)) {
          tagMetric.variantAssessmentStatuses[assessmentKey] += 1;
        } else {
          tagMetric.variantAssessmentStatuses.unavailable += 1;
        }
        if (variantAssessment) {
          tagMetric.variantMarkers.observed += variantAssessment.observedMarkerCount ?? 0;
          tagMetric.variantMarkers.matching += variantAssessment.matchingMarkerCount ?? 0;
          tagMetric.variantMarkers.contrary += variantAssessment.contraryMarkerCount ?? 0;
          if (variantAssessment.mixedEvidence === true) {
            tagMetric.variantMarkers.mixedEvidenceDocuments += 1;
          }
        }
        codePoints += observation.signals.source?.codePoints ?? 0;
        graphemes += observation.signals.graphemes?.clusterCount ?? 0;
        textUnits += observation.signals.textUnits?.units ?? 0;
        unresolvedGraphemes += observation.signals.textUnits?.unresolvedGraphemeCount ?? 0;
        if (observation.status === "complete") completeDocuments += 1;
        else partialDocuments += 1;
        if (observation.languageFit.scriptStatus === "mismatch") scriptMismatches += 1;
        if (observation.languageFit.directionStatus === "mismatch") directionMismatches += 1;
      }
    }
  }

  const missingLanguages = [...languages].filter(language =>
    ![...tagCounts.keys()].some(tag => tag.toLowerCase() === language.toLowerCase() ||
      tag.toLowerCase().startsWith(language.toLowerCase() + "-"))
  );
  const missingTags = [...tagsByLowercase.keys()].filter(tag =>
    ![...tagCounts.keys()].some(found => found.toLowerCase() === tag)
  );
  if (requireCompleteCatalog && (missingLanguages.length || missingTags.length)) {
    fail("cobertura incompleta: idiomas faltantes=" + missingLanguages.join(",") +
      "; tags faltantes=" + missingTags.join(","));
  }

  const rtlMarkUnavailableDocuments = orthographicMarkTotals.rtlOrthographicMarks.byStatus.unavailable;
  const indicMarkUnavailableDocuments = orthographicMarkTotals.indicOrthographicMarks.byStatus.unavailable;
  const orthographicMarkCoverageStatus = !acquireDocuments ? "not-run" :
    rtlMarkUnavailableDocuments === 0 && indicMarkUnavailableDocuments === 0 ? "complete" : "incomplete";
  const acquisitionStatus = !acquireDocuments ? "not-run" :
    (completeDocuments === totalDocuments && partialDocuments === 0 &&
      scriptMismatches === 0 && directionMismatches === 0 &&
      orthographicMarkCoverageStatus === "complete" ? "passed" : "needs-review");
  const report = {
    schemaVersion: "1.0.0",
    reportId: "AREA2-GLOBAL-OWNED-WRITTEN-CORPUS-AUDIT",
    createdAt: new Date().toISOString(),
    auditMode: acquireDocuments ? "structural-and-acquisition" : "structural-and-provenance",
    status: acquisitionStatus === "needs-review" ? "needs-review" : "passed",
    acquisitionStatus,
    totalDocuments,
    jsonlFileCount: discovered.files.length,
    totalSourceBytes: totalBytes,
    uniqueDocumentIds: seenDocumentIds.size,
    uniqueSourceIds: seenSourceIds.size,
    uniqueTexts: seenTextHashes.size,
    baseLanguageCount: languages.size,
    targetVariantCount: tagsByLowercase.size,
    representedLanguageCount: languages.size - missingLanguages.length,
    representedTagCount: tagsByLowercase.size - missingTags.length,
    missingLanguages,
    missingTags,
    datasets: [...datasetCounts].sort(([a], [b]) => a.localeCompare(b))
      .map(([datasetId, documents]) => ({ datasetId, documents })),
    genres: [...genreCounts].sort(([a], [b]) => a.localeCompare(b))
      .map(([genre, documents]) => ({ genre, documents })),
    tags: [...tagCounts].sort(([a], [b]) => a.localeCompare(b))
      .map(([tag, documents]) => ({ tag, documents })),
    acquisition: acquireDocuments ? {
      completeDocuments, partialDocuments, scriptMismatches, directionMismatches,
      codePoints, graphemes, textUnits, unresolvedGraphemes,
      orthographicMarks: orthographicMarkTotals,
      orthographicMarkCoverage: {
        status: orthographicMarkCoverageStatus,
        rtlUnavailableDocuments: rtlMarkUnavailableDocuments,
        indicUnavailableDocuments: indicMarkUnavailableDocuments
      },
      languages: [...languageMetrics.values()].filter(item => item.documents > 0)
        .sort((a, b) => a.language.localeCompare(b.language)),
      byTag: [...tagMetrics.values()].sort((a, b) => a.tag.localeCompare(b.tag))
    } : null,
    fileDigestAlgorithm: "SHA-256",
    files: fileSummaries.sort((a, b) => a.path.localeCompare(b.path)),
    provenance: {
      authorshipClass: PROVENANCE.authorshipClass,
      humanAuthored: false,
      thirdPartyContentUsed: false,
      goldStatus: "not-gold",
      nativeSpeakerReviewAuthenticated: false
    },
    privacy: {
      sourceTextIncluded: false,
      documentIdsIncluded: false,
      sourceIdsIncluded: false,
      textHashesIncluded: false,
      personReferencesIncluded: false
    },
    gateEffect: "none",
    interpretation: "not-started",
    productIntakeEligible: false
  };

  if (totalDocuments !== seenDocumentIds.size ||
      totalDocuments !== seenSourceIds.size || totalDocuments !== seenTextHashes.size) {
    fail("los contadores globales de unicidad no coinciden.");
  }
  if (writeReport) {
    await mkdir(dirname(resolve(reportPath)), { recursive: true });
    await writeFile(resolve(reportPath), JSON.stringify(report, null, 2) + "\n", { flag: "w" });
  }
  return report;
}

function parseArguments(argv) {
  const options = { acquireDocuments: false, reportPath: DEFAULT_OWNED_WRITTEN_REPORT, writeReport: true };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--acquire") options.acquireDocuments = true;
    else if (token === "--no-report") options.writeReport = false;
    else if (token === "--output") {
      const value = argv[index + 1];
      if (!value || value.startsWith("--")) throw new Error("Falta el valor de --output.");
      options.reportPath = resolve(value);
      index += 1;
    } else if (token === "--help") options.help = true;
    else throw new Error("Opción no admitida: " + token);
  }
  return options;
}

export async function runOwnedWrittenCorpusAuditCli(argv = process.argv.slice(2), io = process) {
  const options = parseArguments(argv);
  if (options.help) {
    io.stdout.write(
      "Auditor global de escritos originales (Área 2)\n" +
      "Uso: node scripts/audit-owned-written-corpus.mjs [--acquire] [--output PATH] [--no-report]\n\n" +
      "Sin --acquire valida JSONL, procedencia declarada, unicidad y cobertura 30/97.\n" +
      "Con --acquire ejecuta todos los escritos por acquireSourceText y requiere revisar parciales/mismatches.\n" +
      "El informe no contiene textos, IDs documentales/fuente ni hashes de contenido.\n"
    );
    return 0;
  }
  const report = await auditOwnedWrittenCorpus(options);
  io.stdout.write(JSON.stringify(report, null, 2) + "\n");
  return report.status === "passed" ? 0 : 2;
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : "";
if (invokedPath === fileURLToPath(import.meta.url)) {
  runOwnedWrittenCorpusAuditCli().then(code => { process.exitCode = code; }).catch(error => {
    const message = error instanceof Error ? error.message : "Error de auditoría desconocido.";
    process.stderr.write(JSON.stringify({ error: message }) + "\n");
    process.exitCode = 2;
  });
}
