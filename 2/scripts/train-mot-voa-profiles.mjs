#!/usr/bin/env node
/** Private MOT v1.11 preparation and project-owned auxiliary profile training. */
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import { prepareExternalTrainingRecords, trainCharacterNgramProfiles } from "./prepare-external-training-corpus.mjs";
import { assertArea2ExternalDatasetAllowed } from "./external-training-source-policy.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const PRIVATE_ROOT = resolve(HERE, "../.private-training-corpus/mot-voa-news/v1.11");
const DATASET_ID = "mot-voa-news";
const DATASET_VERSION = "v1.11";
const DATASET_URL = "https://github.com/bltlab/mot/releases/tag/v1.11";
const LICENSE = "cc-by-4.0";
const CITATION = "Palen-Michel, Chester; Kim, June; Lignos, Constantine (2022). Multilingual Open Text Release 1: Public Domain News in 44 Languages. LREC 2022, pp. 2080-2089.";
const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");
const within = (root, candidate) => {
  const rel = relative(root, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !rel.startsWith("/"));
};

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i], value = argv[i + 1];
    if (key === "--help") { args.help = true; continue; }
    if (!key.startsWith("--") || !value || value.startsWith("--")) throw new Error("Argumento MOT inválido: " + key);
    if (key === "--input") args.input = resolve(value);
    else if (key === "--acquisition-report") args.acquisitionReport = resolve(value);
    else if (key === "--report-output") args.reportOutput = resolve(value);
    else throw new Error("Argumento MOT desconocido: " + key);
    i += 1;
  }
  if (!args.help && (!args.input || !args.acquisitionReport || !args.reportOutput)) {
    throw new Error("MOT requiere --input, --acquisition-report y --report-output.");
  }
  return args;
}

async function readJsonLines(path) {
  const canonical = resolve(path);
  if (!within(PRIVATE_ROOT, canonical)) throw new Error("MOT solo puede leer JSONL del workspace privado.");
  const info = await stat(canonical);
  if (!info.isFile() || info.size <= 0 || info.size > 2 * 1024 * 1024 * 1024) {
    throw new Error("El JSONL MOT está vacío o supera el límite de 2 GiB.");
  }
  const rows = [];
  const stream = createInterface({ input: createReadStream(canonical, { encoding: "utf8" }), crlfDelay: Infinity });
  let lineNumber = 0;
  for await (const line of stream) {
    lineNumber += 1;
    if (!line.trim()) continue;
    let row;
    try { row = JSON.parse(line); } catch { throw new Error("JSONL MOT inválido en línea " + lineNumber + "."); }
    if (!row || typeof row !== "object" || Array.isArray(row) || row.license !== "CC BY 4.0" ||
        typeof row.text !== "string" || typeof row.sourceUrl !== "string") {
      throw new Error("Fila MOT fuera del esquema autorizado en línea " + lineNumber + ".");
    }
    rows.push(row);
    if (rows.length > 100000) throw new Error("Lote MOT supera el máximo de 100.000 documentos; dividirlo.");
  }
  return rows;
}

async function writePrivate(path, content) {
  const canonical = resolve(path);
  if (!within(PRIVATE_ROOT, canonical)) throw new Error("Salida MOT fuera del workspace privado.");
  await mkdir(dirname(canonical), { recursive: true, mode: 0o700 });
  await writeFile(canonical, content, { encoding: "utf8", mode: 0o600 });
  return canonical;
}

export async function trainMotBatch({ input, acquisitionReport, reportOutput }) {
  assertArea2ExternalDatasetAllowed(DATASET_ID, "training", { datasetVersion: DATASET_VERSION });
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const rows = await readJsonLines(input);
  const acquisition = JSON.parse(await readFile(acquisitionReport, "utf8"));
  if (acquisition?.datasetId !== DATASET_ID || acquisition?.datasetVersion !== DATASET_VERSION ||
      acquisition?.license !== "CC BY 4.0" || acquisition?.attributionRequired !== true ||
      acquisition?.sourceTextIncludedInReport !== false) {
    throw new Error("El informe de adquisición MOT no coincide con la aprobación de fuente.");
  }
  const result = prepareExternalTrainingRecords(rows, {
    datasetId: DATASET_ID, datasetVersion: DATASET_VERSION, allowAttribution: true, catalog
  });
  if (!result.accepted.length) throw new Error("No hay documentos MOT elegibles para entrenamiento.");
  if (result.accepted.some(item => item.license !== LICENSE || item.attributionRequired !== true ||
      item.languageTag !== item.baseLanguage || item.languageTagWasExplicit !== false)) {
    throw new Error("MOT produjo un registro fuera de la política CC BY / tag base explícito.");
  }
  const retrievedAt = new Date().toISOString();
  for (const item of result.accepted) {
    item.retrievedAt = retrievedAt;
    item.attribution = {
      ...item.attribution,
      dataset: "Multilingual Open Text v1.11",
      datasetCitation: CITATION,
      changes: "Article paragraphs extracted from the MOT JSON record, joined with blank lines, trimmed, filtered and deduplicated for private training."
    };
  }
  const model = trainCharacterNgramProfiles(result.accepted, {
    maxDocumentsPerLanguage: 5000,
    maxUniqueNgramsPerLanguage: 25000
  });
  model.datasets = [DATASET_ID + "@" + DATASET_VERSION];
  model.licenses = [LICENSE];
  model.trainingOnly = true;
  model.attributionRequired = true;
  model.sourcePurpose = "private-auxiliary-document-surface-training";
  const preparedPath = await writePrivate(resolve(PRIVATE_ROOT, "prepared-training.jsonl"),
    result.accepted.map(item => JSON.stringify(item)).join("\n") + "\n");
  const modelPath = await writePrivate(resolve(PRIVATE_ROOT, "character-ngram-profiles.json"),
    JSON.stringify(model, null, 2) + "\n");
  const languageMetrics = {};
  for (const [language, profile] of Object.entries(model.languages)) {
    languageMetrics[language] = {
      status: profile.status,
      trainDocuments: profile.trainDocuments,
      holdoutDocuments: profile.holdoutDocuments,
      trainCodePoints: profile.trainCodePoints,
      holdoutCodePoints: profile.holdoutCodePoints,
      uniqueNgrams: profile.uniqueNgrams
    };
  }
  const report = {
    status: "trained-private-auxiliary-profiles",
    datasetId: DATASET_ID,
    datasetVersion: DATASET_VERSION,
    datasetUrl: DATASET_URL,
    license: LICENSE,
    attributionRequired: true,
    datasetCitation: CITATION,
    acquisition: {
      acceptedArticles: acquisition.acceptedArticles,
      acceptedCodePoints: acquisition.acceptedCodePoints,
      languageCount: acquisition.languageCount,
      languages: acquisition.languages,
      sourceAssets: acquisition.sourceAssets.map(item => ({
        asset: item.asset, compressedBytes: item.compressedBytes, archiveSha256: item.archiveSha256,
        acceptedArticles: item.acceptedArticles
      }))
    },
    preparation: {
      inputRecords: rows.length,
      acceptedDocuments: result.accepted.length,
      rejectedDocuments: result.rejected.length,
      duplicateTexts: result.duplicates.length,
      languageCount: result.report.languageCount,
      languages: result.report.languages,
      attributionRequiredDocuments: result.report.attributionRequiredDocuments,
      rejectedReasons: Object.fromEntries([...new Set(result.rejected.map(item => item.reason))].sort().map(reason =>
        [reason, result.rejected.filter(item => item.reason === reason).length]))
    },
    training: {
      modelType: model.modelType,
      purpose: model.purpose,
      trainingDocuments: model.trainingDocuments,
      holdoutDocuments: model.holdoutDocuments,
      languages: languageMetrics,
      holdoutEvaluation: model.holdoutEvaluation,
      textIncludedInModelReport: false,
      modelPersistedOnlyInPrivateWorkspace: true
    },
    privacy: {
      sourceTextIncludedInReport: false,
      documentIdsIncluded: false,
      documentHashesIncluded: false,
      speakerIdentifiersIncluded: false,
      audioIncluded: false,
      demographicMetadataIncluded: false
    },
    exactRegionalTagsClaimed: false,
    data30InventoryEffect: "none",
    productRuntimeEffect: "none",
    scope: "auxiliary language-surface profile; not narrative understanding or supervised narrative labels"
  };
  const reportPath = resolve(reportOutput);
  await mkdir(dirname(reportPath), { recursive: true });
  await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", { encoding: "utf8", mode: 0o600 });
  return report;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    process.stdout.write("node scripts/train-mot-voa-profiles.mjs --input PRIVATE/raw-training.jsonl --acquisition-report PRIVATE/acquisition-report.json --report-output $RUNNER_TEMP/mot-report.json\n");
    return;
  }
  const report = await trainMotBatch(args);
  process.stdout.write(JSON.stringify({
    status: report.status,
    acceptedDocuments: report.preparation.acceptedDocuments,
    trainingDocuments: report.training.trainingDocuments,
    holdoutDocuments: report.training.holdoutDocuments,
    languages: report.training.languages,
    evaluation: report.training.holdoutEvaluation.overall,
    sourceTextIncludedInReport: false
  }, null, 2) + "\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error de entrenamiento MOT.") + "\n");
    process.exitCode = 1;
  });
}
