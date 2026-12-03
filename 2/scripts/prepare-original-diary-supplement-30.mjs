#!/usr/bin/env node
/**
 * DATA-92: valida y procesa un suplemento original con un diario por tag,
 * separado del inventario DATA-30 base. El informe contiene métricas, nunca
 * texto fuente, superficies, IDs de documento o spans.
 */
import { createHash } from "node:crypto";
import { lstat, readFile, realpath, writeFile, mkdir } from "node:fs/promises";
import { basename, dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { acquireSourceText } from "./observe-source-text.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DATA_FILE = resolve(HERE, "../data/original-written-supplement-30/written-diary-supplement-30-data92.jsonl");
const DATA30_FILES = Object.freeze([
  resolve(HERE, "../data/original-written-corpus-30/written-corpus-30.jsonl"),
  ...Array.from({ length: 14 }, (_, index) => resolve(HERE, "../data/original-written-corpus-30/written-corpus-30-data" + (64 + index) + ".jsonl"))
]);
const DEFAULT_REPORT = resolve(HERE, "../reports/data92-original-diary-supplement-acquisition.json");
const DATASET_ID = "AREA2-DATA92-ORIGINAL-DIARY-SUPPLEMENT";
const EXPECTED_DOCUMENTS = 97;
const digest = value => createHash("sha256").update(value).digest("hex");
const fail = message => { throw new Error("DATA-92: " + message); };
const within = (root, candidate) => {
  const path = relative(root, candidate);
  return path === "" || (path !== ".." && !path.startsWith(".." + sep) && !isAbsolute(path));
};

async function readStrictJsonl(path, { maxBytes = 2 * 1024 * 1024 } = {}) {
  const root = await realpath(dirname(path));
  const absolute = resolve(root, basename(path));
  if (!within(root, absolute)) fail("la ruta del shard sale de su directorio.");
  const info = await lstat(absolute, { bigint: true });
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0n || info.size > BigInt(maxBytes)) {
    fail("el shard debe ser un archivo regular, no vacío y de tamaño permitido.");
  }
  const actual = await realpath(absolute);
  if (!within(root, actual)) fail("el shard resuelve fuera de su directorio.");
  const bytes = await readFile(actual);
  let text;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { fail("el shard no contiene UTF-8 válido."); }
  if (text.startsWith("\uFEFF")) fail("no se admite BOM UTF-8.");
  const lines = text.replace(/\n+$/, "").split("\n");
  if (lines.length === 0 || lines.some(line => line.trim() === "")) fail("el JSONL contiene líneas vacías.");
  const records = lines.map((line, index) => {
    try { return JSON.parse(line); }
    catch { fail("JSON inválido en la línea " + (index + 1) + "."); }
  });
  return { bytes, records };
}

function baseForTag(tag) {
  const primary = tag.split("-")[0].toLowerCase();
  return primary === "nb" || primary === "nn" ? "no" : primary;
}
function aggregate(items) {
  const total = (select) => items.reduce((sum, item) => sum + (Number.isFinite(select(item)) ? select(item) : 0), 0);
  const graphemes = total(item => item.signals.graphemes.clusterCount);
  const unresolvedGraphemes = total(item => item.signals.textUnits.unresolvedGraphemeCount);
  const unresolvedRuns = total(item => item.signals.textUnits.unresolvedRuns);
  return {
    documents: items.length,
    completeDocuments: items.filter(item => item.status === "complete").length,
    partialDocuments: items.filter(item => item.status === "partial").length,
    codePoints: total(item => item.signals.source.codePoints),
    graphemeClusters: graphemes,
    textUnits: total(item => item.signals.textUnits.units),
    unresolvedGraphemes,
    unresolvedGraphemesPer1000Graphemes: graphemes ? Number((unresolvedGraphemes * 1000 / graphemes).toFixed(2)) : 0,
    unresolvedRuns,
    unresolvedRunsPer1000Graphemes: graphemes ? Number((unresolvedRuns * 1000 / graphemes).toFixed(2)) : 0,
    scriptMismatches: items.filter(item => item.scriptFit === "mismatch").length,
    directionMismatches: items.filter(item => item.directionFit === "mismatch").length
  };
}

export async function prepareOriginalDiarySupplement30({ writeReport = true, reportPath = DEFAULT_REPORT } = {}) {
  const { bytes, records } = await readStrictJsonl(DATA_FILE);
  if (records.length !== EXPECTED_DOCUMENTS) fail("se esperaban exactamente 97 escritos.");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const targets = new Map(catalog.targets.map(item => [item.languageTag, item]));
  const documentIds = new Set();
  const sourceIds = new Set();
  const supplementHashes = new Set();
  const existingHashes = new Set();

  for (const path of DATA30_FILES) {
    const existing = await readStrictJsonl(path, { maxBytes: 4 * 1024 * 1024 });
    for (const record of existing.records) {
      if (typeof record?.text !== "string") fail("un documento DATA-30 no contiene texto válido.");
      existingHashes.add(digest(Buffer.from(record.text, "utf8")));
    }
  }

  for (const record of records) {
    if (!record || typeof record !== "object" || Array.isArray(record)) fail("registro JSONL no plano.");
    const target = targets.get(record.variantTag);
    if (!target || target.baseLanguage !== record.baseLanguage || baseForTag(record.variantTag) !== record.baseLanguage) {
      fail("idioma/tag ausente o inconsistente: " + String(record.variantTag));
    }
    const regional = record.variantTag !== record.baseLanguage;
    const expectedGenre = regional ? "original-variant-diary-entry-3" : "original-diary-entry-3";
    if (record.schemaVersion !== "1.0.0" || record.datasetId !== DATASET_ID ||
        record.family !== "literary-corpus" || record.genre !== expectedGenre ||
        typeof record.text !== "string" || record.text.trim() !== record.text ||
        Array.from(record.text).length < 40) fail("esquema, género o superficie no válidos en " + String(record.documentId));
    if (record.text.split(/\r?\n\s*\r?\n/).filter(part => part.trim()).length !== 2) {
      fail("cada diario debe contener exactamente dos párrafos: " + String(record.documentId));
    }
    if (typeof record.documentId !== "string" || documentIds.has(record.documentId) ||
        typeof record.sourceId !== "string" || sourceIds.has(record.sourceId)) fail("ID ausente o duplicado.");
    documentIds.add(record.documentId);
    sourceIds.add(record.sourceId);
    if (record.authorshipClass !== "assistant-generated-original-project-writing" ||
        record.creatorReference !== "assistant:openai-gpt-6" ||
        record.origin !== "project-created" || record.humanAuthored !== false ||
        record.thirdPartyContentUsed !== false || record.translationSource !== null ||
        record.sharedSeedReference !== null || record.goldStatus !== "not-gold" ||
        record.productIntakeEligible !== false) fail("procedencia alterada en " + record.documentId);
    if (regional && record.variantWritingStatus !== "original-variant-specific-draft") {
      fail("falta la clasificación de redacción regional en " + record.documentId);
    }
    if (!regional && Object.hasOwn(record, "variantWritingStatus")) {
      fail("un tag base no debe declarar estado de variante.");
    }
    const hash = digest(Buffer.from(record.text, "utf8"));
    if (existingHashes.has(hash) || supplementHashes.has(hash)) fail("texto duplicado dentro de DATA-30 o DATA-92.");
    supplementHashes.add(hash);
  }

  if (documentIds.size !== EXPECTED_DOCUMENTS || sourceIds.size !== EXPECTED_DOCUMENTS ||
      new Set(records.map(item => item.variantTag)).size !== EXPECTED_DOCUMENTS ||
      new Set(records.map(item => item.baseLanguage)).size !== 30) fail("la cobertura debe ser exactamente 30 idiomas y 97 tags.");
  const baseCount = records.filter(item => item.variantTag === item.baseLanguage).length;
  const regionalCount = records.length - baseCount;
  if (baseCount !== 30 || regionalCount !== 67) fail("la cobertura base/regional debe ser 30/67.");

  const observations = [];
  for (const record of records) {
    const observation = await acquireSourceText({
      language: record.baseLanguage,
      variantTag: record.variantTag,
      projectId: "AREA2-DATA92-ORIGINAL-DIARY-SUPPLEMENT",
      documentId: record.documentId,
      revision: record.revision,
      text: record.text,
      includeSpans: false
    });
    if (observation.sourceTextIncluded !== false || observation.sourceSurfacesIncluded !== false) {
      fail("el informe de adquisición expuso texto fuente o superficies.");
    }
    if (observation.status !== "complete" || observation.languageFit.status === "mismatch" ||
        observation.languageFit.scriptStatus === "mismatch" ||
        observation.languageFit.directionStatus === "mismatch") {
      fail("la adquisición no quedó completa o presenta mismatch en " + record.variantTag);
    }
    if (record.direction !== observation.languageFit.expectedDirection) {
      fail("la dirección declarada no coincide con el perfil: " + record.variantTag);
    }
    observations.push({
      language: record.baseLanguage,
      variant: record.variantTag,
      status: observation.status,
      scriptFit: observation.languageFit.scriptStatus,
      directionFit: observation.languageFit.directionStatus,
      signals: observation.signals
    });
  }

  const languages = catalog.packages.keys();
  const languageBreakdown = [...languages].map(language => ({
    language,
    ...aggregate(observations.filter(item => item.language === language))
  }));
  const variantBreakdown = catalog.targets.map(target => ({
    language: target.baseLanguage,
    variant: target.languageTag,
    ...aggregate(observations.filter(item => item.variant === target.languageTag))
  }));
  const report = {
    schemaVersion: "1.0.0",
    reportId: "AREA2-DATA92-ORIGINAL-DIARY-SUPPLEMENT-ACQUISITION",
    datasetId: DATASET_ID,
    datasetSha256: digest(bytes),
    datasetBytes: bytes.byteLength,
    languageCount: 30,
    variantCount: 97,
    documentCount: records.length,
    baseDocumentCount: baseCount,
    regionalVariantDocumentCount: regionalCount,
    uniqueTextCount: supplementHashes.size,
    completeDocuments: observations.filter(item => item.status === "complete").length,
    partialDocuments: observations.filter(item => item.status === "partial").length,
    acquisitionSignals: aggregate(observations),
    languages: languageBreakdown,
    variants: variantBreakdown,
    provenance: {
      authorshipClass: "assistant-generated-original-project-writing",
      humanAuthored: false,
      thirdPartyContentUsed: false,
      goldStatus: "not-gold",
      productIntakeEligible: false
    },
    privacy: { sourceTextIncluded: false, sourceSurfacesIncluded: false, documentIdsIncluded: false },
    gateEffect: "none",
    interpretation: "not-started"
  };
  if (writeReport) {
    await mkdir(dirname(resolve(reportPath)), { recursive: true });
    await writeFile(resolve(reportPath), JSON.stringify(report, null, 2) + "\n", "utf8");
  }
  return report;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  prepareOriginalDiarySupplement30().then(report => {
    process.stdout.write(JSON.stringify({
      status: "processed",
      languages: report.languageCount,
      variants: report.variantCount,
      documents: report.documentCount,
      baseDocuments: report.baseDocumentCount,
      regionalVariantDocuments: report.regionalVariantDocumentCount,
      complete: report.completeDocuments,
      partial: report.partialDocuments,
      uniqueTexts: report.uniqueTextCount,
      unresolvedGraphemes: report.acquisitionSignals.unresolvedGraphemes,
      unresolvedGraphemesPer1000: report.acquisitionSignals.unresolvedGraphemesPer1000Graphemes,
      unresolvedRuns: report.acquisitionSignals.unresolvedRuns,
      report: DEFAULT_REPORT,
      gateEffect: "none"
    }) + "\n");
  }).catch(error => {
    process.stderr.write(JSON.stringify({ error: error instanceof Error ? error.message : String(error) }) + "\n");
    process.exitCode = 2;
  });
}
